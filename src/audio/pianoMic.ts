import type { MicPermissionState, MicTelemetry } from '../types';
import { frequencyToMidiFloat } from '../utils/music';

interface PitchResult {
  frequency: number;
  clarity: number;
}

/**
 * YIN-inspired cumulative mean normalized difference pitch detector.
 * Tuned for acoustic piano fundamentals between C2 (~65 Hz) and C7 (~2093 Hz).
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

  // Find first strong local minimum below threshold
  const threshold = 0.2;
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

  // Fallback to global minimum if clarity is still usable
  if (bestLag === -1) {
    let minVal = 1;
    for (let lag = minLag; lag <= maxLag; lag++) {
      if (cmndf[lag] < minVal) {
        minVal = cmndf[lag];
        bestLag = lag;
      }
    }
    if (minVal > 0.52 || bestLag === -1) return null;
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

/** Converts preamp-scaled RMS (0..1) into a perceptual 0..1 meter position. */
export function rmsToMeterLevel(rms: number): number {
  return Math.min(1, Math.sqrt(Math.max(0, rms)) * 2.5);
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
  private preamp: GainNode | null = null;
  private buffer: Float32Array<ArrayBuffer> | null = null;
  private rafId: number | null = null;
  private callbacks: PianoMicCallbacks | null = null;

  private permission: MicPermissionState = 'idle';
  private paused = false;
  private sensitivity = 0.008;
  private boostGain = 12.0;

  // Stability + onset tracking to avoid double-triggering & handle repeated keys (e.g. C -> C)
  private recentMidi: number | null = null;
  private stableFrames = 0;
  private lastEmittedMidi: number | null = null;
  private lastEmittedAt = 0;
  private prevRms = 0;
  private noteReleasedSinceLastEmit = true;
  private smoothedLevel = 0;

  public setSensitivity(threshold: number): void {
    this.sensitivity = Math.max(0.001, Math.min(0.12, threshold));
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

  public async start(
    callbacks: PianoMicCallbacks,
    initialSensitivity: number,
    options?: { allowAutoGain?: boolean; preampGain?: number }
  ): Promise<boolean> {
    this.callbacks = callbacks;
    this.sensitivity = initialSensitivity;
    this.boostGain = options?.preampGain ?? 12.0;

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
      // Disable echoCancellation & noiseSuppression so Safari does not treat piano tones as background noise.
      // allowAutoGain lets iPad hardware boost quiet built-in mic capsules when needed.
      const useAutoGain = options?.allowAutoGain ?? false;
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: useAutoGain,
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
      const preamp = ctx.createGain();
      preamp.gain.value = this.boostGain;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 4096;
      analyser.smoothingTimeConstant = 0;

      // IMPORTANT: Never connect to ctx.destination (avoids howling speaker feedback)
      source.connect(preamp);
      preamp.connect(analyser);

      this.stream = stream;
      this.ctx = ctx;
      this.source = source;
      this.preamp = preamp;
      this.analyser = analyser;
      this.buffer = new Float32Array(new ArrayBuffer(analyser.fftSize * 4));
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
          ? 'Microphone permission was turned off. In iPad Safari, tap “aA” (or the page menu) in the address bar → Website Settings → Microphone → Allow, or play on the touch keys below.'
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
    if (this.preamp) {
      try {
        this.preamp.disconnect();
      } catch {
        // ignore
      }
      this.preamp = null;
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

    // Auto-resume suspended AudioContext after iPad app switch/lock
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
      return;
    }

    this.analyser.getFloatTimeDomainData(this.buffer);
    const rms = computeRms(this.buffer);
    const meter = rmsToMeterLevel(rms);
    this.smoothedLevel = this.smoothedLevel * 0.65 + meter * 0.35;

    const now = performance.now();
    const isAboveGate = rms >= this.sensitivity;

    // Detect when previous piano note decays enough (or a new louder strike occurs) for repeated keys
    if (
      rms < this.sensitivity * 0.7 ||
      (this.prevRms > 0 && rms > this.prevRms * 1.5 && rms >= this.sensitivity * 1.1)
    ) {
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

    // Use a 2048-sample slice centered on the latest audio for snappy latency while keeping low-note coverage
    const slice = this.buffer.subarray(this.buffer.length - 2048);
    const pitch = detectPitchYIN(slice, this.ctx.sampleRate);
    if (!pitch || pitch.clarity < 0.46) {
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

    // Slightly wider window (+-44 cents) accommodates real acoustic piano tuning drift
    if (Math.abs(cents) <= 44) {
      if (this.recentMidi === nearestMidi) {
        this.stableFrames++;
      } else {
        this.recentMidi = nearestMidi;
        this.stableFrames = 1;
      }

      const cooldownElapsed = now - this.lastEmittedAt > 220;
      const isDifferentNote = nearestMidi !== this.lastEmittedMidi;
      const isReAttackOnSameNote =
        nearestMidi === this.lastEmittedMidi &&
        cooldownElapsed &&
        this.noteReleasedSinceLastEmit;

      // Trigger after 2 steady frames (~33ms) so gentle or fast notes register effortlessly
      if (this.stableFrames === 2 && (isDifferentNote || isReAttackOnSameNote)) {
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
