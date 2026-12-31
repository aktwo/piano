import { midiToFrequency } from '../utils/music';

class ParlorPianoSynth {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeVoices = new Map<number, { gain: GainNode; stopAt: number }>();
  private volume = 0.72;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume * 0.42;

      // Soft parlor compressor prevents harsh clipping during chords
      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 18;
      compressor.ratio.value = 3;
      compressor.attack.value = 0.005;
      compressor.release.value = 0.18;

      this.masterGain.connect(compressor);
      compressor.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Ignore autoplay rejection until next user gesture
      });
    }
    return this.ctx;
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  public setVolume(volume: number, muted: boolean): void {
    this.volume = Math.max(0, Math.min(1, volume));
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume * 0.42, this.ctx.currentTime, 0.02);
    }
  }

  /**
   * Plays a warm upright/felt piano tone. Returns a release function to gently damp the note.
   */
  public playNote(midi: number, durationSec = 1.4, velocity = 0.85): () => void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) {
      return () => {};
    }

    const now = ctx.currentTime;
    const freq = midiToFrequency(midi);
    const safeVel = Math.max(0.15, Math.min(1, velocity));

    // Gently damp an older identical note if re-triggered rapidly
    const previous = this.activeVoices.get(midi);
    if (previous) {
      try {
        previous.gain.gain.cancelScheduledValues(now);
        previous.gain.gain.setTargetAtTime(0.0001, now, 0.025);
      } catch {
        // ignore
      }
    }

    const voiceGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    // Felt upright warmth: slightly brighter on higher notes and stronger attacks
    const brightness = Math.min(5200, Math.max(950, freq * (3.2 + safeVel * 2.2)));
    filter.frequency.setValueAtTime(brightness, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.65), now + Math.max(0.5, durationSec));
    filter.Q.value = 0.7;

    // Warm layered partials mimicking piano string resonance
    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, now);
    osc2.detune.value = 1.8;

    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 3, now);
    osc3.detune.value = -1.5;

    const g1 = ctx.createGain();
    const g2 = ctx.createGain();
    const g3 = ctx.createGain();
    g1.gain.value = 0.72;
    g2.gain.value = midi < 55 ? 0.28 : 0.16;
    g3.gain.value = midi < 55 ? 0.12 : 0.05;

    osc1.connect(g1);
    osc2.connect(g2);
    osc3.connect(g3);
    g1.connect(filter);
    g2.connect(filter);
    g3.connect(filter);

    // Subtle soft felt hammer thump
    const hammerOsc = ctx.createOscillator();
    const hammerGain = ctx.createGain();
    hammerOsc.type = 'sine';
    hammerOsc.frequency.setValueAtTime(Math.min(480, freq * 0.9 + 90), now);
    hammerOsc.frequency.exponentialRampToValueAtTime(75, now + 0.045);
    hammerGain.gain.setValueAtTime(0.08 * safeVel, now);
    hammerGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
    hammerOsc.connect(hammerGain);
    hammerGain.connect(voiceGain);

    // Piano envelope: quick attack, natural singing decay
    const peak = 0.55 * safeVel;
    const decayTime = Math.max(0.65, durationSec * 1.35);
    voiceGain.gain.setValueAtTime(0.0001, now);
    voiceGain.gain.linearRampToValueAtTime(peak, now + 0.011);
    voiceGain.gain.exponentialRampToValueAtTime(peak * 0.36, now + 0.22);
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + decayTime);

    filter.connect(voiceGain);
    voiceGain.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc3.start(now);
    hammerOsc.start(now);

    const stopAt = now + decayTime + 0.08;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    osc3.stop(stopAt);
    hammerOsc.stop(now + 0.06);

    const entry = { gain: voiceGain, stopAt };
    this.activeVoices.set(midi, entry);

    let released = false;
    return () => {
      if (released || !this.ctx) return;
      released = true;
      const t = this.ctx.currentTime;
      try {
        voiceGain.gain.cancelScheduledValues(t);
        voiceGain.gain.setTargetAtTime(0.0001, t, 0.08);
        const end = t + 0.35;
        osc1.stop(end);
        osc2.stop(end);
        osc3.stop(end);
      } catch {
        // Already stopped
      }
      if (this.activeVoices.get(midi) === entry) {
        this.activeVoices.delete(midi);
      }
    };
  }

  public playChord(pitches: number[], durationSec = 1.1, velocity = 0.8): void {
    const count = Math.max(1, pitches.length);
    const scaledVelocity = velocity * Math.min(1, 1.08 / Math.sqrt(count));
    for (const midi of pitches) {
      this.playNote(midi, durationSec, scaledVelocity);
    }
  }
}

export const pianoSynth = new ParlorPianoSynth();
