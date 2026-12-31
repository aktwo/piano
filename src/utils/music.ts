import type { NoteNameInfo, Song } from '../types';

const NOTE_LETTERS = ['C', 'C', 'D', 'D', 'E', 'F', 'F', 'G', 'G', 'A', 'A', 'B'] as const;
const NOTE_ACCIDENTALS: Array<'' | '#'> = ['', '#', '', '#', '', '', '#', '', '#', '', '#', ''];
const IS_BLACK = [false, true, false, true, false, false, true, false, true, false, true, false];
const DIATONIC_OFFSET = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];

export function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function frequencyToMidiFloat(freq: number): number {
  return 69 + 12 * Math.log2(freq / 440);
}

export function getNoteInfo(midi: number): NoteNameInfo {
  const clamped = Math.round(midi);
  const semitone = ((clamped % 12) + 12) % 12;
  const octave = Math.floor(clamped / 12) - 1;
  const letter = NOTE_LETTERS[semitone];
  const accidental = NOTE_ACCIDENTALS[semitone];
  const label = `${letter}${accidental}`;
  return {
    midi: clamped,
    letter,
    accidental,
    label,
    octave,
    fullName: `${label}${octave}`,
    isBlack: IS_BLACK[semitone],
    frequency: midiToFrequency(clamped),
  };
}

export function isBlackKey(midi: number): boolean {
  const semitone = ((midi % 12) + 12) % 12;
  return IS_BLACK[semitone];
}

/**
 * Returns the diatonic step index where C0 = 0, D0 = 1, ..., C4 = 28, E4 = 30, F5 = 38.
 * Used to place noteheads vertically on treble or bass staff accurately.
 */
export function midiToDiatonicStep(midi: number): number {
  const semitone = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  return octave * 7 + DIATONIC_OFFSET[semitone];
}

/** Bottom line of treble staff is E4 (diatonic step 30). */
export const TREBLE_BOTTOM_STEP = 30;
/** Bottom line of bass staff is G2 (diatonic step 18). */
export const BASS_BOTTOM_STEP = 18;
/** Middle C is C4 (MIDI 60, diatonic step 28). */
export const MIDDLE_C_MIDI = 60;

export function getPitchSpan(song: Song): { minMidi: number; maxMidi: number } {
  let minMidi = Infinity;
  let maxMidi = -Infinity;
  for (const step of song.steps) {
    for (const p of step.pitches) {
      if (p < minMidi) minMidi = p;
      if (p > maxMidi) maxMidi = p;
    }
  }
  if (!Number.isFinite(minMidi)) {
    return { minMidi: 60, maxMidi: 72 };
  }
  return { minMidi, maxMidi };
}

/**
 * Selects a comfortable white-key keyboard range so beginners see big touch keys.
 * Default is C4 (60) to C6 (84); automatically expands down to C3 (48) for lower songs.
 */
export function getKeyboardRange(song: Song): { startMidi: number; endMidi: number } {
  const { minMidi, maxMidi } = getPitchSpan(song);
  let startMidi = 60; // C4
  let endMidi = 84;   // C6

  if (minMidi < 48) {
    startMidi = 36; // C2
  } else if (minMidi < 60) {
    startMidi = 48; // C3
  }

  if (maxMidi > 84) {
    endMidi = 96; // C7
  }

  // Keep range reasonably wide for visual comfort
  if (endMidi - startMidi > 36 && minMidi >= 48) {
    startMidi = 48;
    endMidi = 84;
  }

  return { startMidi, endMidi };
}

export function needsBassClef(song: Song): boolean {
  const { minMidi } = getPitchSpan(song);
  // Show grand staff only if there are notes notably below Middle C (below A3 = 57)
  return minMidi < 57;
}

export function formatDurationLabel(beats: number): string {
  if (beats >= 3.5) return 'Whole';
  if (beats >= 2.5) return 'Dotted half';
  if (beats >= 1.75) return 'Half';
  if (beats >= 1.25) return 'Dotted quarter';
  if (beats >= 0.75) return 'Quarter';
  return 'Eighth';
}

export function formatStepTargetLabel(pitches: number[]): string {
  if (pitches.length === 0) return '';
  if (pitches.length === 1) {
    const info = getNoteInfo(pitches[0]);
    return `${info.label}${info.octave === 4 && info.label === 'C' ? ' (Middle C)' : ''}`;
  }
  return pitches.map((p) => getNoteInfo(p).label).join(' + ');
}

export function formatRelativeTime(timestamp?: number): string {
  if (!timestamp) return 'Not yet played';
  const diffMs = Date.now() - timestamp;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/**
 * Helpful computer keyboard mapping for desktop practice (white keys C4..E5 on home row).
 */
export const COMPUTER_KEY_TO_MIDI: Record<string, number> = {
  a: 60, // C4
  w: 61, // C#4
  s: 62, // D4
  e: 63, // D#4
  d: 64, // E4
  f: 65, // F4
  t: 66, // F#4
  g: 67, // G4
  y: 68, // G#4
  h: 69, // A4
  u: 70, // A#4
  j: 71, // B4
  k: 72, // C5
  o: 73, // C#5
  l: 74, // D5
  p: 75, // D#5
  ';': 76, // E5
  "'": 77, // F5
};

export function simplifyStepsToMelody(steps: { pitches: number[]; durationBeats: number; startBeat: number; lyric?: string; finger?: number }[]) {
  return steps.map((step) => ({
    ...step,
    pitches: [Math.max(...step.pitches)],
  }));
}
