import type { Song, SongStep } from '../types';

interface RawNote {
  midi: number;
  beats: number;
  lyric?: string;
  finger?: number;
}

// MIDI helpers for crisp readability
const C4 = 60, D4 = 62, E4 = 64, F4 = 65, G4 = 67, A4 = 69, B4 = 71;
const C5 = 72, D5 = 74, E5 = 76;

function buildSteps(raw: RawNote[]): SongStep[] {
  let cursor = 0;
  return raw.map((note) => {
    const step: SongStep = {
      pitches: [note.midi],
      durationBeats: note.beats,
      startBeat: cursor,
      lyric: note.lyric,
      finger: note.finger,
    };
    cursor += note.beats;
    return step;
  });
}

export const BUILT_IN_SONGS: Song[] = [
  {
    id: 'builtin-hot-cross-buns',
    title: 'Hot Cross Buns',
    subtitle: 'Just three white keys — a gentle first song',
    source: 'built-in',
    difficulty: 'Starter',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatType: 4 },
    defaultBpm: 76,
    steps: buildSteps([
      { midi: E4, beats: 1, lyric: 'Hot', finger: 3 },
      { midi: D4, beats: 1, lyric: 'cross', finger: 2 },
      { midi: C4, beats: 2, lyric: 'buns!', finger: 1 },

      { midi: E4, beats: 1, lyric: 'Hot', finger: 3 },
      { midi: D4, beats: 1, lyric: 'cross', finger: 2 },
      { midi: C4, beats: 2, lyric: 'buns!', finger: 1 },

      { midi: C4, beats: 0.5, lyric: 'One', finger: 1 },
      { midi: C4, beats: 0.5, lyric: 'a', finger: 1 },
      { midi: C4, beats: 0.5, lyric: 'pen-', finger: 1 },
      { midi: C4, beats: 0.5, lyric: 'ny,', finger: 1 },
      { midi: D4, beats: 0.5, lyric: 'two', finger: 2 },
      { midi: D4, beats: 0.5, lyric: 'a', finger: 2 },
      { midi: D4, beats: 0.5, lyric: 'pen-', finger: 2 },
      { midi: D4, beats: 0.5, lyric: 'ny,', finger: 2 },

      { midi: E4, beats: 1, lyric: 'Hot', finger: 3 },
      { midi: D4, beats: 1, lyric: 'cross', finger: 2 },
      { midi: C4, beats: 2, lyric: 'buns!', finger: 1 },
    ]),
  },
  {
    id: 'builtin-twinkle-twinkle',
    title: 'Twinkle, Twinkle, Little Star',
    subtitle: 'Traditional nursery rhyme melody in C Major',
    source: 'built-in',
    difficulty: 'Easy',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatType: 4 },
    defaultBpm: 80,
    steps: buildSteps([
      { midi: C4, beats: 1, lyric: 'Twin-', finger: 1 },
      { midi: C4, beats: 1, lyric: 'kle,', finger: 1 },
      { midi: G4, beats: 1, lyric: 'twin-', finger: 4 },
      { midi: G4, beats: 1, lyric: 'kle,', finger: 4 },

      { midi: A4, beats: 1, lyric: 'lit-', finger: 5 },
      { midi: A4, beats: 1, lyric: 'tle', finger: 5 },
      { midi: G4, beats: 2, lyric: 'star,', finger: 4 },

      { midi: F4, beats: 1, lyric: 'How', finger: 3 },
      { midi: F4, beats: 1, lyric: 'I', finger: 3 },
      { midi: E4, beats: 1, lyric: 'won-', finger: 2 },
      { midi: E4, beats: 1, lyric: 'der', finger: 2 },

      { midi: D4, beats: 1, lyric: 'what', finger: 2 },
      { midi: D4, beats: 1, lyric: 'you', finger: 2 },
      { midi: C4, beats: 2, lyric: 'are!', finger: 1 },

      { midi: G4, beats: 1, lyric: 'Up', finger: 4 },
      { midi: G4, beats: 1, lyric: 'a-', finger: 4 },
      { midi: F4, beats: 1, lyric: 'bove', finger: 3 },
      { midi: F4, beats: 1, lyric: 'the', finger: 3 },

      { midi: E4, beats: 1, lyric: 'world', finger: 2 },
      { midi: E4, beats: 1, lyric: 'so', finger: 2 },
      { midi: D4, beats: 2, lyric: 'high,', finger: 1 },

      { midi: G4, beats: 1, lyric: 'Like', finger: 4 },
      { midi: G4, beats: 1, lyric: 'a', finger: 4 },
      { midi: F4, beats: 1, lyric: 'dia-', finger: 3 },
      { midi: F4, beats: 1, lyric: 'mond', finger: 3 },

      { midi: E4, beats: 1, lyric: 'in', finger: 2 },
      { midi: E4, beats: 1, lyric: 'the', finger: 2 },
      { midi: D4, beats: 2, lyric: 'sky.', finger: 1 },

      { midi: C4, beats: 1, lyric: 'Twin-', finger: 1 },
      { midi: C4, beats: 1, lyric: 'kle,', finger: 1 },
      { midi: G4, beats: 1, lyric: 'twin-', finger: 4 },
      { midi: G4, beats: 1, lyric: 'kle,', finger: 4 },

      { midi: A4, beats: 1, lyric: 'lit-', finger: 5 },
      { midi: A4, beats: 1, lyric: 'tle', finger: 5 },
      { midi: G4, beats: 2, lyric: 'star,', finger: 4 },

      { midi: F4, beats: 1, lyric: 'How', finger: 3 },
      { midi: F4, beats: 1, lyric: 'I', finger: 3 },
      { midi: E4, beats: 1, lyric: 'won-', finger: 2 },
      { midi: E4, beats: 1, lyric: 'der', finger: 2 },

      { midi: D4, beats: 1, lyric: 'what', finger: 2 },
      { midi: D4, beats: 1, lyric: 'you', finger: 2 },
      { midi: C4, beats: 2, lyric: 'are!', finger: 1 },
    ]),
  },
  {
    id: 'builtin-mary-lamb',
    title: 'Mary Had a Little Lamb',
    subtitle: 'Steady rhythms on five adjacent keys',
    source: 'built-in',
    difficulty: 'Easy',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatType: 4 },
    defaultBpm: 88,
    steps: buildSteps([
      { midi: E4, beats: 1, lyric: 'Ma-', finger: 3 },
      { midi: D4, beats: 1, lyric: 'ry', finger: 2 },
      { midi: C4, beats: 1, lyric: 'had', finger: 1 },
      { midi: D4, beats: 1, lyric: 'a', finger: 2 },

      { midi: E4, beats: 1, lyric: 'lit-', finger: 3 },
      { midi: E4, beats: 1, lyric: 'tle', finger: 3 },
      { midi: E4, beats: 2, lyric: 'lamb,', finger: 3 },

      { midi: D4, beats: 1, lyric: 'lit-', finger: 2 },
      { midi: D4, beats: 1, lyric: 'tle', finger: 2 },
      { midi: D4, beats: 2, lyric: 'lamb,', finger: 2 },

      { midi: E4, beats: 1, lyric: 'lit-', finger: 3 },
      { midi: G4, beats: 1, lyric: 'tle', finger: 5 },
      { midi: G4, beats: 2, lyric: 'lamb,', finger: 5 },

      { midi: E4, beats: 1, lyric: 'Ma-', finger: 3 },
      { midi: D4, beats: 1, lyric: 'ry', finger: 2 },
      { midi: C4, beats: 1, lyric: 'had', finger: 1 },
      { midi: D4, beats: 1, lyric: 'a', finger: 2 },

      { midi: E4, beats: 1, lyric: 'lit-', finger: 3 },
      { midi: E4, beats: 1, lyric: 'tle', finger: 3 },
      { midi: E4, beats: 1, lyric: 'lamb,', finger: 3 },
      { midi: E4, beats: 1, lyric: 'whose', finger: 3 },

      { midi: D4, beats: 1, lyric: 'fleece', finger: 2 },
      { midi: D4, beats: 1, lyric: 'was', finger: 2 },
      { midi: E4, beats: 1, lyric: 'white', finger: 3 },
      { midi: D4, beats: 1, lyric: 'as', finger: 2 },

      { midi: C4, beats: 4, lyric: 'snow.', finger: 1 },
    ]),
  },
  {
    id: 'builtin-row-your-boat',
    title: 'Row, Row, Row Your Boat',
    subtitle: 'A gentle swaying rhythm in 3/4 time',
    source: 'built-in',
    difficulty: 'Easy',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 3, beatType: 4 },
    defaultBpm: 76,
    steps: buildSteps([
      { midi: C4, beats: 1.5, lyric: 'Row,', finger: 1 },
      { midi: C4, beats: 1.5, lyric: 'row,', finger: 1 },

      { midi: C4, beats: 1, lyric: 'row', finger: 1 },
      { midi: D4, beats: 0.5, lyric: 'your', finger: 2 },
      { midi: E4, beats: 1.5, lyric: 'boat,', finger: 3 },

      { midi: E4, beats: 1, lyric: 'gent-', finger: 3 },
      { midi: D4, beats: 0.5, lyric: 'ly', finger: 2 },
      { midi: E4, beats: 1, lyric: 'down', finger: 3 },
      { midi: F4, beats: 0.5, lyric: 'the', finger: 4 },

      { midi: G4, beats: 3, lyric: 'stream.', finger: 5 },

      { midi: C5, beats: 0.5, lyric: 'Mer-', finger: 5 },
      { midi: C5, beats: 0.5, lyric: 'ri-', finger: 5 },
      { midi: C5, beats: 0.5, lyric: 'ly,', finger: 5 },
      { midi: G4, beats: 0.5, lyric: 'mer-', finger: 3 },
      { midi: G4, beats: 0.5, lyric: 'ri-', finger: 3 },
      { midi: G4, beats: 0.5, lyric: 'ly,', finger: 3 },

      { midi: E4, beats: 0.5, lyric: 'mer-', finger: 2 },
      { midi: E4, beats: 0.5, lyric: 'ri-', finger: 2 },
      { midi: E4, beats: 0.5, lyric: 'ly,', finger: 2 },
      { midi: C4, beats: 0.5, lyric: 'mer-', finger: 1 },
      { midi: C4, beats: 0.5, lyric: 'ri-', finger: 1 },
      { midi: C4, beats: 0.5, lyric: 'ly,', finger: 1 },

      { midi: G4, beats: 1, lyric: 'life', finger: 5 },
      { midi: F4, beats: 0.5, lyric: 'is', finger: 4 },
      { midi: E4, beats: 1, lyric: 'but', finger: 3 },
      { midi: D4, beats: 0.5, lyric: 'a', finger: 2 },

      { midi: C4, beats: 3, lyric: 'dream.', finger: 1 },
    ]),
  },
  {
    id: 'builtin-london-bridge',
    title: 'London Bridge Is Falling Down',
    subtitle: 'Cheerful stepping melody with one bright hop',
    source: 'built-in',
    difficulty: 'Easy',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatType: 4 },
    defaultBpm: 92,
    steps: buildSteps([
      { midi: G4, beats: 1.5, lyric: 'Lon-', finger: 4 },
      { midi: A4, beats: 0.5, lyric: 'don', finger: 5 },
      { midi: G4, beats: 1, lyric: 'bridge', finger: 4 },
      { midi: F4, beats: 1, lyric: 'is', finger: 3 },

      { midi: E4, beats: 1, lyric: 'fall-', finger: 2 },
      { midi: F4, beats: 1, lyric: 'ing', finger: 3 },
      { midi: G4, beats: 2, lyric: 'down,', finger: 4 },

      { midi: D4, beats: 1, lyric: 'fall-', finger: 1 },
      { midi: E4, beats: 1, lyric: 'ing', finger: 2 },
      { midi: F4, beats: 2, lyric: 'down,', finger: 3 },

      { midi: E4, beats: 1, lyric: 'fall-', finger: 2 },
      { midi: F4, beats: 1, lyric: 'ing', finger: 3 },
      { midi: G4, beats: 2, lyric: 'down.', finger: 4 },

      { midi: G4, beats: 1.5, lyric: 'Lon-', finger: 4 },
      { midi: A4, beats: 0.5, lyric: 'don', finger: 5 },
      { midi: G4, beats: 1, lyric: 'bridge', finger: 4 },
      { midi: F4, beats: 1, lyric: 'is', finger: 3 },

      { midi: E4, beats: 1, lyric: 'fall-', finger: 2 },
      { midi: F4, beats: 1, lyric: 'ing', finger: 3 },
      { midi: G4, beats: 2, lyric: 'down,', finger: 4 },

      { midi: D4, beats: 2, lyric: 'my', finger: 2 },
      { midi: G4, beats: 2, lyric: 'fair', finger: 5 },

      { midi: E4, beats: 1, lyric: 'la-', finger: 3 },
      { midi: C4, beats: 3, lyric: 'dy!', finger: 1 },
    ]),
  },
  {
    id: 'builtin-old-macdonald',
    title: 'Old MacDonald Had a Farm',
    subtitle: 'All white keys — warm, upbeat sing-along',
    source: 'built-in',
    difficulty: 'Moderate',
    keySignature: 'G Major',
    timeSignature: { beatsPerMeasure: 4, beatType: 4 },
    defaultBpm: 92,
    steps: buildSteps([
      { midi: G4, beats: 1, lyric: 'Old', finger: 3 },
      { midi: G4, beats: 1, lyric: 'Mac-', finger: 3 },
      { midi: G4, beats: 1, lyric: 'Don-', finger: 3 },
      { midi: D4, beats: 1, lyric: 'ald', finger: 1 },

      { midi: E4, beats: 1, lyric: 'had', finger: 2 },
      { midi: E4, beats: 1, lyric: 'a', finger: 2 },
      { midi: D4, beats: 2, lyric: 'farm,', finger: 1 },

      { midi: B4, beats: 1, lyric: 'E-', finger: 5 },
      { midi: B4, beats: 1, lyric: 'I-', finger: 5 },
      { midi: A4, beats: 1, lyric: 'E-', finger: 4 },
      { midi: A4, beats: 1, lyric: 'I-', finger: 4 },

      { midi: G4, beats: 3, lyric: 'O!', finger: 3 },
      { midi: D4, beats: 1, lyric: 'And', finger: 1 },

      { midi: G4, beats: 1, lyric: 'on', finger: 3 },
      { midi: G4, beats: 1, lyric: 'that', finger: 3 },
      { midi: G4, beats: 1, lyric: 'farm', finger: 3 },
      { midi: D4, beats: 1, lyric: 'he', finger: 1 },

      { midi: E4, beats: 1, lyric: 'had', finger: 2 },
      { midi: E4, beats: 1, lyric: 'a', finger: 2 },
      { midi: D4, beats: 2, lyric: 'cow,', finger: 1 },

      { midi: B4, beats: 1, lyric: 'E-', finger: 5 },
      { midi: B4, beats: 1, lyric: 'I-', finger: 5 },
      { midi: A4, beats: 1, lyric: 'E-', finger: 4 },
      { midi: A4, beats: 1, lyric: 'I-', finger: 4 },

      { midi: G4, beats: 4, lyric: 'O!', finger: 3 },
    ]),
  },
  {
    id: 'builtin-frere-jacques',
    title: 'Frère Jacques (Are You Sleeping)',
    subtitle: 'Set on all white keys from D4 to E5',
    source: 'built-in',
    difficulty: 'Moderate',
    keySignature: 'G Major',
    timeSignature: { beatsPerMeasure: 4, beatType: 4 },
    defaultBpm: 88,
    steps: buildSteps([
      { midi: G4, beats: 1, lyric: 'Are', finger: 1 },
      { midi: A4, beats: 1, lyric: 'you', finger: 2 },
      { midi: B4, beats: 1, lyric: 'sleep-', finger: 3 },
      { midi: G4, beats: 1, lyric: 'ing,', finger: 1 },

      { midi: G4, beats: 1, lyric: 'are', finger: 1 },
      { midi: A4, beats: 1, lyric: 'you', finger: 2 },
      { midi: B4, beats: 1, lyric: 'sleep-', finger: 3 },
      { midi: G4, beats: 1, lyric: 'ing,', finger: 1 },

      { midi: B4, beats: 1, lyric: 'bro-', finger: 2 },
      { midi: C5, beats: 1, lyric: 'ther', finger: 3 },
      { midi: D5, beats: 2, lyric: 'John,', finger: 4 },

      { midi: B4, beats: 1, lyric: 'bro-', finger: 2 },
      { midi: C5, beats: 1, lyric: 'ther', finger: 3 },
      { midi: D5, beats: 2, lyric: 'John?', finger: 4 },

      { midi: D5, beats: 0.5, lyric: 'Morn-', finger: 4 },
      { midi: E5, beats: 0.5, lyric: 'ing', finger: 5 },
      { midi: D5, beats: 0.5, lyric: 'bells', finger: 4 },
      { midi: C5, beats: 0.5, lyric: 'are', finger: 3 },
      { midi: B4, beats: 1, lyric: 'ring-', finger: 2 },
      { midi: G4, beats: 1, lyric: 'ing,', finger: 1 },

      { midi: D5, beats: 0.5, lyric: 'morn-', finger: 4 },
      { midi: E5, beats: 0.5, lyric: 'ing', finger: 5 },
      { midi: D5, beats: 0.5, lyric: 'bells', finger: 4 },
      { midi: C5, beats: 0.5, lyric: 'are', finger: 3 },
      { midi: B4, beats: 1, lyric: 'ring-', finger: 2 },
      { midi: G4, beats: 1, lyric: 'ing,', finger: 1 },

      { midi: G4, beats: 1, lyric: 'ding,', finger: 3 },
      { midi: D4, beats: 1, lyric: 'dang,', finger: 1 },
      { midi: G4, beats: 2, lyric: 'dong!', finger: 3 },

      { midi: G4, beats: 1, lyric: 'ding,', finger: 3 },
      { midi: D4, beats: 1, lyric: 'dang,', finger: 1 },
      { midi: G4, beats: 2, lyric: 'dong!', finger: 3 },
    ]),
  },
  {
    id: 'builtin-ode-to-joy',
    title: 'Ode to Joy',
    subtitle: 'Beethoven’s beloved melody in one hand position',
    source: 'built-in',
    difficulty: 'Moderate',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatType: 4 },
    defaultBpm: 88,
    steps: buildSteps([
      { midi: E4, beats: 1, lyric: 'Joy-', finger: 3 },
      { midi: E4, beats: 1, lyric: 'ful,', finger: 3 },
      { midi: F4, beats: 1, lyric: 'joy-', finger: 4 },
      { midi: G4, beats: 1, lyric: 'ful,', finger: 5 },

      { midi: G4, beats: 1, lyric: 'we', finger: 5 },
      { midi: F4, beats: 1, lyric: 'a-', finger: 4 },
      { midi: E4, beats: 1, lyric: 'dore', finger: 3 },
      { midi: D4, beats: 1, lyric: 'thee,', finger: 2 },

      { midi: C4, beats: 1, lyric: 'God', finger: 1 },
      { midi: C4, beats: 1, lyric: 'of', finger: 1 },
      { midi: D4, beats: 1, lyric: 'glo-', finger: 2 },
      { midi: E4, beats: 1, lyric: 'ry,', finger: 3 },

      { midi: E4, beats: 1.5, lyric: 'Lord', finger: 3 },
      { midi: D4, beats: 0.5, lyric: 'of', finger: 2 },
      { midi: D4, beats: 2, lyric: 'love.', finger: 2 },

      { midi: E4, beats: 1, lyric: 'Hearts', finger: 3 },
      { midi: E4, beats: 1, lyric: 'un-', finger: 3 },
      { midi: F4, beats: 1, lyric: 'fold', finger: 4 },
      { midi: G4, beats: 1, lyric: 'like', finger: 5 },

      { midi: G4, beats: 1, lyric: 'flow’rs', finger: 5 },
      { midi: F4, beats: 1, lyric: 'be-', finger: 4 },
      { midi: E4, beats: 1, lyric: 'fore', finger: 3 },
      { midi: D4, beats: 1, lyric: 'thee,', finger: 2 },

      { midi: C4, beats: 1, lyric: 'o-', finger: 1 },
      { midi: C4, beats: 1, lyric: 'p’ning', finger: 1 },
      { midi: D4, beats: 1, lyric: 'to', finger: 2 },
      { midi: E4, beats: 1, lyric: 'the', finger: 3 },

      { midi: D4, beats: 1.5, lyric: 'sun', finger: 2 },
      { midi: C4, beats: 0.5, lyric: 'a-', finger: 1 },
      { midi: C4, beats: 2, lyric: 'bove.', finger: 1 },
    ]),
  },
];
