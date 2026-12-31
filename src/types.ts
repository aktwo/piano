export type AppView = 'practice' | 'songbook' | 'import' | 'guide';

export type InputMode = 'touch' | 'mic';

export type SongDifficulty = 'Starter' | 'Easy' | 'Moderate' | 'Custom';

export interface SongStep {
  /** MIDI pitches to play simultaneously (sorted ascending). Single-note melodies have length 1. */
  pitches: number[];
  /** Duration in quarter-note beats (e.g., 4=whole, 2=half, 1=quarter, 0.5=eighth). */
  durationBeats: number;
  /** Starting beat position in the song (0-indexed). Computed or supplied directly. */
  startBeat: number;
  /** Optional lyric syllable shown below the staff. */
  lyric?: string;
  /** Optional suggested right-hand finger number (1=thumb ... 5=pinky). */
  finger?: number;
}

export interface Song {
  id: string;
  title: string;
  subtitle?: string;
  source: 'built-in' | 'custom';
  difficulty: SongDifficulty;
  keySignature: string;
  timeSignature: {
    beatsPerMeasure: number;
    beatType: number;
  };
  defaultBpm: number;
  steps: SongStep[];
  createdAt?: number;
  originalFormat?: 'midi' | 'musicxml';
  /** True if the song was simplified to a single-note melody on import. */
  melodyOnly?: boolean;
}

export interface SongProgress {
  currentStepIndex: number;
  completed: boolean;
  completionCount: number;
  mistakeCount: number;
  lastPracticedAt: number;
}

export interface UserPreferences {
  activeSongId: string;
  tempoBpm: number;
  inputMode: InputMode;
  /** Normalized RMS threshold (0.004 to 0.08, post-preamp) for acoustic piano onset detection. */
  micSensitivity: number;
  /** Enables hardware auto-gain + stronger software preamp for quiet iPad microphones. */
  micBoost: boolean;
  /** Shrink vertical height of the on-screen keyboard in mic mode so sheet music gets larger. */
  compactKeyboardInMic: boolean;
  showLetters: boolean;
  showLyrics: boolean;
  showFingers: boolean;
  showKeyLabels: boolean;
  largeNotes: boolean;
  volume: number;
  muted: boolean;
}

export type MicPermissionState = 'idle' | 'requesting' | 'active' | 'denied' | 'unsupported' | 'error';

export interface MicTelemetry {
  permission: MicPermissionState;
  errorMessage: string | null;
  level: number;
  detectedMidi: number | null;
  detectedFrequency: number | null;
  detectedCents: number | null;
  status: 'quiet' | 'listening' | 'matched' | 'wrong';
}

export interface ParsedTrack {
  index: number;
  name: string;
  noteCount: number;
  chordCount: number;
  minMidi: number;
  maxMidi: number;
  steps: SongStep[];
}

export interface ParsedSongDraft {
  title: string;
  originalFormat: 'midi' | 'musicxml';
  keySignature: string;
  timeSignature: {
    beatsPerMeasure: number;
    beatType: number;
  };
  defaultBpm: number;
  tracks: ParsedTrack[];
  selectedTrackIndex: number;
  melodyOnly: boolean;
}

export interface NoteNameInfo {
  midi: number;
  letter: string;
  accidental: '' | '#';
  label: string;
  octave: number;
  fullName: string;
  isBlack: boolean;
  frequency: number;
}
