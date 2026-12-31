import type { MicPermissionState, MicTelemetry } from '../types';
import { frequencyToMidiFloat } from '../utils/music';

interface PitchResult {
  frequency: number;
  clarity: number;
}

/**
 * YIN-inspired cumulative mean normalized difference pitch detector.
 * Tuned for acoustic piano fundamentals between C2 (~65 Hz) and C7 (~2093 Hz).
 * Far steadier than zero-crossing or raw FFT peaks on rich piano harmonics.
 */
function detectPitchYIN(buffer: Float32Array, sampleRate: number, minFreq = 65, maxFreq = 2100): PitchResult | null {
  const halfLen = Math.floor(buffer.length / 2);
  const minLag = Math.max(2, Math.floor(sampleRate / maxFreq));
  const maxLag = Math.min(halfLen - 1, Math.floor(sampleRate / minFreq));
  if (maxLag <= minLag) return null;

  const diff = new Float32Array(maxLag + 1);
  for (let lag = minLag; lag <= maxLag; lag++) {
    let sum = 0;
    for (let i = 0; i < halfLen; i++) {
      const delta = buffer[i] - buffer[i + lag];
      sum += delta * delta;
    }
    diff[lag] = sum;
  }

  // Cumulative mean normalized difference
  const cmndf = new Float32Array(maxLag + 1);
  cmndf[0] = 1;
  let runningSum = 0;
  for (let lag = 1; lag <= maxLag; lag++) {
    runningSum += diff[lag];
    cmndf[lag] = runningSum > 0 ? (diff[lag] * lag) / runningSum : 1;
  }

  // Find the first strong local minimum below the threshold
  const threshold = 0.16;
  let bestLag = -1;
  for (let lag = minLag; lag <= maxLag; lag++) {
    if (cmndf[lag] < threshold) {
      while (lag + 1 <= maxLag && cmndf[lag + 1] < cmndf[lag]) {
        lag++;
      }
      bestLag = lag;
      break;
    }
  }

  // Fallback to global minimum if clarity is still decent
  if (bestLag === -1) {
    let minVal = 1;
    for (let lag = minLag; lag <= maxLag; lag++) {
      if (cmndf[lag] < minVal) {
        minVal = cmndf[lag];
        bestLag = lag;
      }
    }
    if (minVal > 0.28 || bestLag === -1) return null;
  }

  // Parabolic interpolation around bestLag for sub-sample frequency precision
  let betterLag = bestLag;
  if (bestLag > minLag && bestLag < maxLag) {
    const x0 = cmndf[bestLag - 1];
    const x1 = cmndf[bestLag];
    const x2 = cmndf[bestLag + 1];
    const denom = 2 * (2 * x1 - x2 - x0);
    if (Math.abs(denom) > 1e-6) {
      const shift = (x2 - x0) / denom;
      if (Math.abs(shift) < 1) {
        betterLag = bestLag + shift;
      }
    }
  }

  const frequency = sampleRate / betterLag;
  const clarity = Math.max(0, Math.min(1, 1 - cmndf[bestLag]));
  if (frequency < minFreq || frequency > maxFreq) return null;
  return { frequency, clarity };
}

function computeRms(buffer: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < buffer.length; i++) {
    const v = buffer[i];
    sum += v * v;
  }
  return Math.sqrt(sum / buffer.length);
}

export interface PianoMicCallbacks {
  onTelemetry: (telemetry: MicTelemetry) => void;
  onNoteOnset: (midi: number, frequency: number) => void;
}

export class PianoMicListener {
  private ctx: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private analyser: AnalyserNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private buffer: Float32Array<ArrayBuffer> | null = null;
  private rafId: number | null = null;
  private callbacks: PianoMicCallbacks | null = null;

  private permission: MicPermissionState = 'idle';
  private paused = false;
  private sensitivity = 0.022;

  // Stability + onset tracking to avoid double-triggering & handle repeated keys (e.g. C -> C)
  private recentMidi: number | null = null;
  private stableFrames = 0;
  private lastEmittedMidi: number | null = null;
  private lastEmittedAt = 0;
  private prevRms = 0;
  private noteReleasedSinceLastEmit = true;
  private smoothedLevel = 0;

  public setSensitivity(threshold: number): void {
    this.sensitivity = Math.max(0.004, Math.min(0.1, threshold));
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      this.recentMidi = null;
      this.stableFrames = 0;
      this.noteReleasedSinceLastEmit = true;
      this.callbacks?.onTelemetry({
        permission: this.permission,
        errorMessage: null,
        level: 0,
        detectedMidi: null,
        detectedFrequency: null,
        detectedCents: null,
        status: 'quiet',
      });
    }
  }

  public async start(callbacks: PianoMicCallbacks, initialSensitivity: number): Promise<boolean> {
    this.callbacks = callbacks;
    this.sensitivity = initialSensitivity;

    if (typeof window === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.permission = 'unsupported';
      callbacks.onTelemetry({
        permission: 'unsupported',
        errorMessage: 'Microphone access is not available in this browser. You can still play using the on-screen keys.',
        level: 0,
        detectedMidi: null,
        detectedFrequency: null,
        detectedCents: null,
        status: 'quiet',
      });
      return false;
    }

    this.permission = 'requesting';
    callbacks.onTelemetry({
      permission: 'requesting',
      errorMessage: null,
      level: 0,
      detectedMidi: null,
      detectedFrequency: null,
      detectedCents: null,
      status: 'quiet',
    });

    try {
      // Critical for acoustic piano: disable browser voice processing so Safari doesn't filter sustained notes!
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
            channelCount: 1,
          },
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 4096;
      analyser.smoothingTimeConstant = 0;
      source.connect(analyser);

      this.stream = stream;
      this.ctx = ctx;
      this.source = source;
      this.analyser = analyser;
      this.buffer = new Float32Array(new ArrayBuffer(2048 * 4));
      this.permission = 'active';
      this.paused = false;
      this.noteReleasedSinceLastEmit = true;

      this.tick();
      return true;
    } catch (err) {
      const domErr = err as DOMException | undefined;
      const denied = domErr?.name === 'NotAllowedError' || domErr?.name === 'PermissionDeniedError';
      this.permission = denied ? 'denied' : 'error';
      callbacks.onTelemetry({
        permission: this.permission,
        errorMessage: denied
          ? 'Microphone permission was turned off. In iPad Safari, tap the “AA” button in the address bar → Website Settings → Microphone → Allow, or play on the touch keys below.'
          : 'Could not open the microphone right now. Check that no other app is using it, or continue with Touch Keys.',
        level: 0,
        detectedMidi: null,
        detectedFrequency: null,
        detectedCents: null,
        status: 'quiet',
      });
      return false;
    }
  }

  public stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.source) {
      try {
        this.source.disconnect();
      } catch {
        // ignore
      }
      this.source = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.analyser = null;
    this.buffer = null;
    this.permission = 'idle';
    this.recentMidi = null;
    this.stableFrames = 0;
    this.lastEmittedMidi = null;
    this.callbacks?.onTelemetry({
      permission: 'idle',
      errorMessage: null,
      level: 0,
      detectedMidi: null,
      detectedFrequency: null,
      detectedCents: null,
      status: 'quiet',
    });
  }

  private tick = (): void => {
    this.rafId = requestAnimationFrame(this.tick);
    if (!this.analyser || !this.buffer || !this.ctx || !this.callbacks) return;
    if (this.paused) return;

    this.analyser.getFloatTimeDomainData(this.buffer);
    const rms = computeRms(this.buffer);
    this.smoothedLevel = this.smoothedLevel * 0.72 + Math.min(1, rms * 8) * 0.28;

    const now = performance.now();
    const isAboveGate = rms >= this.sensitivity;

    // Detect when the previous piano note decays low enough to allow a fresh re-strike
    if (rms < this.sensitivity * 0.65 || (this.prevRms > 0 && rms > this.prevRms * 1.65 && rms >= this.sensitivity * 1.15)) {
      this.noteReleasedSinceLastEmit = true;
    }

    if (!isAboveGate) {
      this.recentMidi = null;
      this.stableFrames = 0;
      this.prevRms = rms;
      this.callbacks.onTelemetry({
        permission: this.permission,
        errorMessage: null,
        level: this.smoothedLevel,
        detectedMidi: null,
        detectedFrequency: null,
        detectedCents: null,
        status: 'quiet',
      });
      return;
    }

    const pitch = detectPitchYIN(this.buffer, this.ctx.sampleRate);
    if (!pitch || pitch.clarity < 0.72) {
      this.prevRms = rms;
      this.callbacks.onTelemetry({
        permission: this.permission,
        errorMessage: null,
        level: this.smoothedLevel,
        detectedMidi: null,
        detectedFrequency: null,
        detectedCents: null,
        status: 'listening',
      });
      return;
    }

    const midiFloat = frequencyToMidiFloat(pitch.frequency);
    const nearestMidi = Math.round(midiFloat);
    const cents = Math.round((midiFloat - nearestMidi) * 100);

    // Require pitch to stay within +-38 cents of a piano key
    if (Math.abs(cents) <= 38) {
      if (this.recentMidi === nearestMidi) {
        this.stableFrames++;
      } else {
        this.recentMidi = nearestMidi;
        this.stableFrames = 1;
      }

      const cooldownElapsed = now - this.lastEmittedAt > 260;
      const isDifferentNote = nearestMidi !== this.lastEmittedMidi;
      const isReAttackOnSameNote =
        nearestMidi === this.lastEmittedMidi &&
        cooldownElapsed &&
        this.noteReleasedSinceLastEmit;

      // Trigger after ~3 steady frames (~50ms) so transient overtones don't false-fire
      if (this.stableFrames === 3 && (isDifferentNote || isReAttackOnSameNote)) {
        this.lastEmittedMidi = nearestMidi;
        this.lastEmittedAt = now;
        this.noteReleasedSinceLastEmit = false;
        this.callbacks.onNoteOnset(nearestMidi, pitch.frequency);
      }
    }

    this.prevRms = rms;
    this.callbacks.onTelemetry({
      permission: this.permission,
      errorMessage: null,
      level: this.smoothedLevel,
      detectedMidi: nearestMidi,
      detectedFrequency: pitch.frequency,
      detectedCents: cents,
      status: 'listening',
    });
  };
}
