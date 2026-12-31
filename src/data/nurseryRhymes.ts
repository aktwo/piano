import type { Song, SongStep } from '../types';

interface RawNote {
  midi: number;
  beats: number;
  lyric?: string;
  finger?: number;
}

// MIDI note constants
const C4 = 60, D4 = 62, E4 = 64, F4 = 65, G4 = 67, A4 = 69, Bb4 = 70, B4 = 71;
const C5 = 72, D5 = 74, E5 = 76, F5 = 77, G5 = 79;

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
    id: 'builtin-twinkle-twinkle',
    title: 'Twinkle, Twinkle, Little Star',
    subtitle: 'Classic nursery rhyme on all white keys',
    source: 'built-in',
    difficulty: 'Starter',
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
    id: 'builtin-baa-baa-black-sheep',
    title: 'Baa, Baa, Black Sheep',
    subtitle: 'Friendly sister tune to Twinkle on white keys',
    source: 'built-in',
    difficulty: 'Easy',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatType: 4 },
    defaultBpm: 84,
    steps: buildSteps([
      { midi: C4, beats: 1, lyric: 'Baa,', finger: 1 },
      { midi: C4, beats: 1, lyric: 'baa,', finger: 1 },
      { midi: G4, beats: 1, lyric: 'black', finger: 3 },
      { midi: G4, beats: 1, lyric: 'sheep,', finger: 3 },

      { midi: A4, beats: 0.5, lyric: 'have', finger: 3 },
      { midi: B4, beats: 0.5, lyric: 'you', finger: 4 },
      { midi: C5, beats: 0.5, lyric: 'a-', finger: 5 },
      { midi: A4, beats: 0.5, lyric: 'ny', finger: 3 },
      { midi: G4, beats: 2, lyric: 'wool?', finger: 2 },

      { midi: F4, beats: 1, lyric: 'Yes,', finger: 3 },
      { midi: F4, beats: 1, lyric: 'sir,', finger: 3 },
      { midi: E4, beats: 1, lyric: 'yes,', finger: 2 },
      { midi: E4, beats: 1, lyric: 'sir,', finger: 2 },

      { midi: D4, beats: 1, lyric: 'three', finger: 2 },
      { midi: D4, beats: 1, lyric: 'bags', finger: 2 },
      { midi: C4, beats: 2, lyric: 'full.', finger: 1 },

      { midi: G4, beats: 1, lyric: 'One', finger: 5 },
      { midi: G4, beats: 0.5, lyric: 'for', finger: 5 },
      { midi: G4, beats: 0.5, lyric: 'the', finger: 5 },
      { midi: F4, beats: 1, lyric: 'mas-', finger: 4 },
      { midi: F4, beats: 1, lyric: 'ter,', finger: 4 },

      { midi: E4, beats: 1, lyric: 'and', finger: 3 },
      { midi: E4, beats: 0.5, lyric: 'one', finger: 3 },
      { midi: E4, beats: 0.5, lyric: 'for', finger: 3 },
      { midi: D4, beats: 2, lyric: 'dame,', finger: 2 },

      { midi: G4, beats: 1, lyric: 'One', finger: 5 },
      { midi: G4, beats: 0.5, lyric: 'for', finger: 5 },
      { midi: G4, beats: 0.5, lyric: 'the', finger: 5 },
      { midi: F4, beats: 0.5, lyric: 'lit-', finger: 4 },
      { midi: F4, beats: 0.5, lyric: 'tle', finger: 4 },
      { midi: F4, beats: 1, lyric: 'boy', finger: 4 },

      { midi: E4, beats: 0.5, lyric: 'who', finger: 3 },
      { midi: E4, beats: 0.5, lyric: 'lives', finger: 3 },
      { midi: E4, beats: 0.5, lyric: 'down', finger: 3 },
      { midi: E4, beats: 0.5, lyric: 'the', finger: 3 },
      { midi: D4, beats: 2, lyric: 'lane.', finger: 2 },

      { midi: C4, beats: 1, lyric: 'Baa,', finger: 1 },
      { midi: C4, beats: 1, lyric: 'baa,', finger: 1 },
      { midi: G4, beats: 1, lyric: 'black', finger: 3 },
      { midi: G4, beats: 1, lyric: 'sheep,', finger: 3 },

      { midi: A4, beats: 0.5, lyric: 'have', finger: 3 },
      { midi: B4, beats: 0.5, lyric: 'you', finger: 4 },
      { midi: C5, beats: 0.5, lyric: 'a-', finger: 5 },
      { midi: A4, beats: 0.5, lyric: 'ny', finger: 3 },
      { midi: G4, beats: 2, lyric: 'wool?', finger: 2 },

      { midi: F4, beats: 1, lyric: 'Yes,', finger: 3 },
      { midi: F4, beats: 1, lyric: 'sir,', finger: 3 },
      { midi: E4, beats: 1, lyric: 'yes,', finger: 2 },
      { midi: E4, beats: 1, lyric: 'sir,', finger: 2 },

      { midi: D4, beats: 1, lyric: 'three', finger: 2 },
      { midi: D4, beats: 1, lyric: 'bags', finger: 2 },
      { midi: C4, beats: 2, lyric: 'full!', finger: 1 },
    ]),
  },
  {
    id: 'builtin-itsy-bitsy-spider',
    title: 'Itsy Bitsy Spider',
    subtitle: 'Cheerful climbing tune on all white keys',
    source: 'built-in',
    difficulty: 'Easy',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 3, beatType: 4 },
    defaultBpm: 90,
    steps: buildSteps([
      { midi: G4, beats: 1, lyric: 'The', finger: 1 },
      { midi: C5, beats: 1, lyric: 'it-', finger: 2 },
      { midi: C5, beats: 0.5, lyric: 'sy', finger: 2 },
      { midi: C5, beats: 0.5, lyric: 'bit-', finger: 2 },

      { midi: D5, beats: 1, lyric: 'sy', finger: 3 },
      { midi: E5, beats: 1, lyric: 'spi-', finger: 4 },
      { midi: E5, beats: 1, lyric: 'der', finger: 4 },

      { midi: E5, beats: 1, lyric: 'climbed', finger: 4 },
      { midi: D5, beats: 0.5, lyric: 'up', finger: 3 },
      { midi: C5, beats: 1, lyric: 'the', finger: 2 },
      { midi: D5, beats: 0.5, lyric: 'wa-', finger: 3 },

      { midi: E5, beats: 1.5, lyric: 'ter', finger: 4 },
      { midi: C5, beats: 1.5, lyric: 'spout.', finger: 2 },

      { midi: E5, beats: 1.5, lyric: 'Down', finger: 3 },
      { midi: E5, beats: 0.5, lyric: 'came', finger: 3 },
      { midi: F5, beats: 1, lyric: 'the', finger: 4 },

      { midi: G5, beats: 1.5, lyric: 'rain', finger: 5 },
      { midi: G5, beats: 0.5, lyric: 'and', finger: 5 },
      { midi: F5, beats: 1, lyric: 'washed', finger: 4 },

      { midi: E5, beats: 0.5, lyric: 'the', finger: 3 },
      { midi: F5, beats: 1, lyric: 'spi-', finger: 4 },
      { midi: G5, beats: 0.5, lyric: 'der', finger: 5 },
      { midi: E5, beats: 1, lyric: 'out.', finger: 3 },

      { midi: C5, beats: 1.5, lyric: 'Out', finger: 1 },
      { midi: C5, beats: 0.5, lyric: 'came', finger: 1 },
      { midi: D5, beats: 1, lyric: 'the', finger: 2 },

      { midi: E5, beats: 1.5, lyric: 'sun', finger: 3 },
      { midi: E5, beats: 0.5, lyric: 'and', finger: 3 },
      { midi: D5, beats: 1, lyric: 'dried', finger: 2 },

      { midi: C5, beats: 0.5, lyric: 'up', finger: 1 },
      { midi: D5, beats: 1, lyric: 'all', finger: 2 },
      { midi: E5, beats: 0.5, lyric: 'the', finger: 3 },
      { midi: C5, beats: 1, lyric: 'rain,', finger: 1 },

      { midi: G4, beats: 0.5, lyric: 'And', finger: 1 },
      { midi: G4, beats: 0.5, lyric: 'the', finger: 1 },
      { midi: C5, beats: 1, lyric: 'it-', finger: 2 },
      { midi: C5, beats: 0.5, lyric: 'sy', finger: 2 },
      { midi: C5, beats: 0.5, lyric: 'bit-', finger: 2 },

      { midi: D5, beats: 1, lyric: 'sy', finger: 3 },
      { midi: E5, beats: 1, lyric: 'spi-', finger: 4 },
      { midi: E5, beats: 1, lyric: 'der', finger: 4 },

      { midi: E5, beats: 1, lyric: 'climbed', finger: 4 },
      { midi: D5, beats: 0.5, lyric: 'up', finger: 3 },
      { midi: C5, beats: 1, lyric: 'the', finger: 2 },
      { midi: D5, beats: 0.5, lyric: 'spout', finger: 3 },

      { midi: E5, beats: 1, lyric: 'a-', finger: 4 },
      { midi: C5, beats: 2, lyric: 'gain!', finger: 2 },
    ]),
  },
  {
    id: 'builtin-happy-birthday',
    title: 'Happy Birthday to You',
    subtitle: 'Classic celebration waltz on all white keys',
    source: 'built-in',
    difficulty: 'Easy',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 3, beatType: 4 },
    defaultBpm: 92,
    steps: buildSteps([
      { midi: G4, beats: 0.5, lyric: 'Hap-', finger: 1 },
      { midi: G4, beats: 0.5, lyric: 'py', finger: 1 },
      { midi: A4, beats: 1, lyric: 'Birth-', finger: 2 },
      { midi: G4, beats: 1, lyric: 'day', finger: 1 },

      { midi: C5, beats: 1, lyric: 'to', finger: 4 },
      { midi: B4, beats: 2, lyric: 'you,', finger: 3 },

      { midi: G4, beats: 0.5, lyric: 'Hap-', finger: 1 },
      { midi: G4, beats: 0.5, lyric: 'py', finger: 1 },
      { midi: A4, beats: 1, lyric: 'Birth-', finger: 2 },
      { midi: G4, beats: 1, lyric: 'day', finger: 1 },

      { midi: D5, beats: 1, lyric: 'to', finger: 5 },
      { midi: C5, beats: 2, lyric: 'you,', finger: 4 },

      { midi: G4, beats: 0.5, lyric: 'Hap-', finger: 1 },
      { midi: G4, beats: 0.5, lyric: 'py', finger: 1 },
      { midi: G5, beats: 1, lyric: 'Birth-', finger: 5 },
      { midi: E5, beats: 1, lyric: 'day', finger: 3 },

      { midi: C5, beats: 1, lyric: 'dear', finger: 2 },
      { midi: B4, beats: 1, lyric: 'friend,', finger: 2 },
      { midi: A4, beats: 1, lyric: '...', finger: 1 },

      { midi: F5, beats: 0.5, lyric: 'Hap-', finger: 4 },
      { midi: F5, beats: 0.5, lyric: 'py', finger: 4 },
      { midi: E5, beats: 1, lyric: 'Birth-', finger: 3 },
      { midi: C5, beats: 1, lyric: 'day', finger: 1 },

      { midi: D5, beats: 1, lyric: 'to', finger: 2 },
      { midi: C5, beats: 2, lyric: 'you!', finger: 1 },
    ]),
  },
  {
    id: 'builtin-are-you-sleeping',
    title: 'Are You Sleeping, Brother John?',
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
    id: 'builtin-re-mama-re',
    title: 'Re Mama Re Mama Re',
    subtitle: 'Playful Andaz classic on all white keys',
    source: 'built-in',
    difficulty: 'Moderate',
    keySignature: 'G Major',
    timeSignature: { beatsPerMeasure: 4, beatType: 4 },
    defaultBpm: 96,
    steps: buildSteps([
      { midi: A4, beats: 1, lyric: 'Re', finger: 2 },
      { midi: C5, beats: 1, lyric: 'ma-', finger: 4 },
      { midi: C5, beats: 1, lyric: 'ma', finger: 4 },
      { midi: A4, beats: 1, lyric: 're,', finger: 2 },

      { midi: A4, beats: 1, lyric: 're', finger: 2 },
      { midi: C5, beats: 1, lyric: 'ma-', finger: 4 },
      { midi: C5, beats: 1, lyric: 'ma', finger: 4 },
      { midi: A4, beats: 1, lyric: 're,', finger: 2 },

      { midi: G4, beats: 1, lyric: 'Sun', finger: 1 },
      { midi: B4, beats: 1, lyric: 'lo', finger: 3 },
      { midi: G4, beats: 0.5, lyric: 'su-', finger: 1 },
      { midi: B4, beats: 0.5, lyric: 'na-', finger: 3 },
      { midi: G4, beats: 1, lyric: 'ta', finger: 1 },

      { midi: B4, beats: 0.5, lyric: 'hoon', finger: 3 },
      { midi: C5, beats: 0.5, lyric: 'tum-', finger: 4 },
      { midi: B4, beats: 0.5, lyric: 'ko', finger: 3 },
      { midi: A4, beats: 0.5, lyric: 'ka-', finger: 2 },
      { midi: A4, beats: 1, lyric: 'haa-', finger: 2 },
      { midi: A4, beats: 1, lyric: 'ni,', finger: 2 },

      { midi: F4, beats: 1, lyric: 'Roo-', finger: 1 },
      { midi: A4, beats: 1, lyric: 'tho', finger: 3 },
      { midi: A4, beats: 1, lyric: 'na', finger: 3 },
      { midi: F4, beats: 1, lyric: 'hum-', finger: 1 },

      { midi: A4, beats: 1, lyric: 'se', finger: 3 },
      { midi: A4, beats: 0.5, lyric: 'o', finger: 3 },
      { midi: F4, beats: 0.5, lyric: 'gu-', finger: 1 },
      { midi: A4, beats: 0.5, lyric: 'di-', finger: 3 },
      { midi: B4, beats: 0.5, lyric: 'yon', finger: 4 },
      { midi: A4, beats: 0.5, lyric: 'ki', finger: 3 },
      { midi: G4, beats: 1.5, lyric: 'raa-', finger: 2 },
      { midi: G4, beats: 1, lyric: 'ni!', finger: 2 },

      { midi: A4, beats: 1, lyric: 'Re', finger: 2 },
      { midi: C5, beats: 1, lyric: 'ma-', finger: 4 },
      { midi: C5, beats: 1, lyric: 'ma', finger: 4 },
      { midi: A4, beats: 1, lyric: 're,', finger: 2 },

      { midi: A4, beats: 1, lyric: 're', finger: 2 },
      { midi: C5, beats: 1, lyric: 'ma-', finger: 4 },
      { midi: C5, beats: 1, lyric: 'ma', finger: 4 },
      { midi: A4, beats: 1, lyric: 're!', finger: 2 },
    ]),
  },
  {
    id: 'builtin-lakdi-ki-kathi',
    title: 'Lakdi Ki Kathi',
    subtitle: 'Bouncy Masoom classic on all white keys',
    source: 'built-in',
    difficulty: 'Moderate',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatType: 4 },
    defaultBpm: 98,
    steps: buildSteps([
      { midi: C4, beats: 0.5, lyric: 'Lak-', finger: 1 },
      { midi: C4, beats: 0.5, lyric: 'di', finger: 1 },
      { midi: D4, beats: 0.5, lyric: 'ki', finger: 2 },
      { midi: E4, beats: 0.5, lyric: 'kaa-', finger: 3 },
      { midi: G4, beats: 1, lyric: 'thi,', finger: 5 },
      { midi: E4, beats: 0.5, lyric: 'kaa-', finger: 3 },
      { midi: D4, beats: 0.5, lyric: 'thi', finger: 2 },

      { midi: C4, beats: 0.5, lyric: 'pe', finger: 1 },
      { midi: D4, beats: 0.5, lyric: 'gho-', finger: 2 },
      { midi: E4, beats: 0.5, lyric: 'da,', finger: 3 },
      { midi: G4, beats: 1, lyric: '...', finger: 5 },
      { midi: E4, beats: 0.5, lyric: 'gho-', finger: 3 },
      { midi: D4, beats: 1, lyric: 'de', finger: 2 },

      { midi: C4, beats: 0.5, lyric: 'ki', finger: 1 },
      { midi: D4, beats: 0.5, lyric: 'dum', finger: 2 },
      { midi: E4, beats: 0.5, lyric: 'pe', finger: 3 },
      { midi: G4, beats: 1, lyric: 'jo', finger: 5 },
      { midi: E4, beats: 0.5, lyric: 'maa-', finger: 3 },
      { midi: D4, beats: 0.5, lyric: 'ra', finger: 2 },
      { midi: C4, beats: 0.5, lyric: 'ha-', finger: 1 },

      { midi: D4, beats: 0.5, lyric: 'tho-', finger: 2 },
      { midi: E4, beats: 0.5, lyric: 'da!', finger: 3 },
      { midi: G4, beats: 1, lyric: '...', finger: 5 },
      { midi: G4, beats: 2, lyric: '...', finger: 5 },

      { midi: A4, beats: 0.5, lyric: 'Dau-', finger: 5 },
      { midi: A4, beats: 0.5, lyric: 'da', finger: 5 },
      { midi: A4, beats: 0.5, lyric: 'dau-', finger: 5 },
      { midi: A4, beats: 0.5, lyric: 'da', finger: 5 },
      { midi: G4, beats: 0.5, lyric: 'dau-', finger: 4 },
      { midi: G4, beats: 0.5, lyric: 'da', finger: 4 },
      { midi: F4, beats: 0.5, lyric: 'dau-', finger: 3 },
      { midi: F4, beats: 0.5, lyric: 'da', finger: 3 },

      { midi: E4, beats: 0.5, lyric: 'dum', finger: 3 },
      { midi: E4, beats: 0.5, lyric: 'u-', finger: 3 },
      { midi: D4, beats: 0.5, lyric: 'tha', finger: 2 },
      { midi: D4, beats: 0.5, lyric: 'ke', finger: 2 },
      { midi: C4, beats: 1, lyric: 'dau-', finger: 1 },
      { midi: C4, beats: 1, lyric: 'da!', finger: 1 },

      { midi: G4, beats: 1, lyric: 'Gho-', finger: 2 },
      { midi: G4, beats: 0.5, lyric: 'da', finger: 2 },
      { midi: C5, beats: 1, lyric: 'pahun-', finger: 5 },
      { midi: A4, beats: 0.5, lyric: 'cha', finger: 3 },
      { midi: A4, beats: 1, lyric: 'chowk', finger: 3 },

      { midi: G4, beats: 1, lyric: 'mein,', finger: 2 },
      { midi: G4, beats: 0.5, lyric: 'chowk', finger: 2 },
      { midi: C5, beats: 1, lyric: 'mein', finger: 5 },
      { midi: A4, beats: 0.5, lyric: 'tha', finger: 3 },
      { midi: A4, beats: 1, lyric: 'naa-yi,', finger: 3 },

      { midi: A4, beats: 0.5, lyric: 'Dau-', finger: 5 },
      { midi: A4, beats: 0.5, lyric: 'da', finger: 5 },
      { midi: A4, beats: 0.5, lyric: 'dau-', finger: 5 },
      { midi: A4, beats: 0.5, lyric: 'da', finger: 5 },
      { midi: G4, beats: 0.5, lyric: 'dau-', finger: 4 },
      { midi: G4, beats: 0.5, lyric: 'da', finger: 4 },
      { midi: F4, beats: 0.5, lyric: 'dau-', finger: 3 },
      { midi: F4, beats: 0.5, lyric: 'da', finger: 3 },

      { midi: E4, beats: 0.5, lyric: 'dum', finger: 3 },
      { midi: E4, beats: 0.5, lyric: 'u-', finger: 3 },
      { midi: D4, beats: 0.5, lyric: 'tha', finger: 2 },
      { midi: D4, beats: 0.5, lyric: 'ke', finger: 2 },
      { midi: C4, beats: 1, lyric: 'dau-', finger: 1 },
      { midi: C4, beats: 1, lyric: 'da!', finger: 1 },
    ]),
  },
  {
    id: 'builtin-aha-tamatar',
    title: 'Aha Tamatar Bade Mazedar',
    subtitle: 'Popular Hindi children’s rhyme (uses one black key: A#)',
    source: 'built-in',
    difficulty: 'Easy',
    keySignature: 'C Major',
    timeSignature: { beatsPerMeasure: 4, beatType: 4 },
    defaultBpm: 94,
    steps: buildSteps([
      { midi: G4, beats: 0.5, lyric: 'Aa-', finger: 1 },
      { midi: G4, beats: 0.5, lyric: 'ha', finger: 1 },
      { midi: C5, beats: 0.5, lyric: 'ta-', finger: 2 },
      { midi: C5, beats: 0.5, lyric: 'maa-', finger: 2 },
      { midi: C5, beats: 0.5, lyric: 'tar', finger: 2 },
      { midi: D5, beats: 0.5, lyric: 'ba-', finger: 3 },
      { midi: E5, beats: 0.5, lyric: 'de', finger: 4 },
      { midi: D5, beats: 0.5, lyric: 'ma-', finger: 3 },

      { midi: C5, beats: 1, lyric: 'ze-', finger: 2 },
      { midi: D5, beats: 1, lyric: 'daar!', finger: 3 },
      { midi: G4, beats: 1, lyric: 'Wah', finger: 1 },
      { midi: C5, beats: 0.5, lyric: 'ta-', finger: 2 },
      { midi: C5, beats: 0.5, lyric: 'maa-', finger: 2 },

      { midi: C5, beats: 0.5, lyric: 'tar', finger: 3 },
      { midi: Bb4, beats: 0.5, lyric: 'ba-', finger: 2 },
      { midi: A4, beats: 0.5, lyric: 'de', finger: 1 },
      { midi: Bb4, beats: 0.5, lyric: 'ma-', finger: 2 },
      { midi: C5, beats: 1, lyric: 'ze-', finger: 3 },
      { midi: C5, beats: 1, lyric: 'daar!', finger: 3 },

      { midi: E5, beats: 0.5, lyric: 'Ek', finger: 3 },
      { midi: E5, beats: 0.5, lyric: 'din', finger: 3 },
      { midi: E5, beats: 0.5, lyric: 'is-', finger: 3 },
      { midi: E5, beats: 0.5, lyric: 'ko', finger: 3 },
      { midi: G5, beats: 0.5, lyric: 'choo-', finger: 5 },
      { midi: F5, beats: 0.5, lyric: 'he', finger: 4 },
      { midi: F5, beats: 0.5, lyric: 'ne', finger: 4 },
      { midi: F5, beats: 0.5, lyric: 'khaa-', finger: 4 },

      { midi: F5, beats: 2, lyric: 'ya,', finger: 4 },
      { midi: D5, beats: 0.5, lyric: 'bil-', finger: 2 },
      { midi: D5, beats: 0.5, lyric: 'li', finger: 2 },
      { midi: D5, beats: 0.5, lyric: 'ko', finger: 2 },
      { midi: F5, beats: 0.5, lyric: 'bhi', finger: 4 },

      { midi: E5, beats: 0.5, lyric: 'maar', finger: 3 },
      { midi: E5, beats: 0.5, lyric: 'bha-', finger: 3 },
      { midi: E5, beats: 1, lyric: 'gaa-', finger: 3 },
      { midi: E5, beats: 2, lyric: 'ya!', finger: 3 },

      { midi: G4, beats: 0.5, lyric: 'Aa-', finger: 1 },
      { midi: G4, beats: 0.5, lyric: 'ha', finger: 1 },
      { midi: C5, beats: 0.5, lyric: 'ta-', finger: 2 },
      { midi: C5, beats: 0.5, lyric: 'maa-', finger: 2 },
      { midi: C5, beats: 0.5, lyric: 'tar', finger: 2 },
      { midi: D5, beats: 0.5, lyric: 'ba-', finger: 3 },
      { midi: E5, beats: 0.5, lyric: 'de', finger: 4 },
      { midi: D5, beats: 0.5, lyric: 'ma-', finger: 3 },

      { midi: C5, beats: 1, lyric: 'ze-', finger: 2 },
      { midi: D5, beats: 1, lyric: 'daar!', finger: 3 },
      { midi: G4, beats: 1, lyric: 'Wah', finger: 1 },
      { midi: C5, beats: 0.5, lyric: 'ta-', finger: 2 },
      { midi: C5, beats: 0.5, lyric: 'maa-', finger: 2 },

      { midi: C5, beats: 0.5, lyric: 'tar', finger: 3 },
      { midi: Bb4, beats: 0.5, lyric: 'ba-', finger: 2 },
      { midi: A4, beats: 0.5, lyric: 'de', finger: 1 },
      { midi: Bb4, beats: 0.5, lyric: 'ma-', finger: 2 },
      { midi: C5, beats: 1, lyric: 'ze-', finger: 3 },
      { midi: C5, beats: 1, lyric: 'daar!', finger: 3 },
    ]),
  },
];
