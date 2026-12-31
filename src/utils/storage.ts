import type { Song, SongProgress, UserPreferences } from '../types';

const STORAGE_KEYS = {
  customSongs: 'parlor_piano_v1_custom_songs',
  progress: 'parlor_piano_v1_progress',
  preferences: 'parlor_piano_v1_preferences',
} as const;

export const DEFAULT_PREFERENCES: UserPreferences = {
  activeSongId: 'builtin-twinkle-twinkle',
  tempoBpm: 80,
  inputMode: 'touch',
  micSensitivity: 0.008,
  micBoost: true,
  compactKeyboardInMic: false,
  showLetters: true,
  showLyrics: true,
  showFingers: true,
  showKeyLabels: true,
  largeNotes: false,
  volume: 0.72,
  muted: false,
};

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function safeWriteJson(key: string, value: unknown): { ok: boolean; error?: string } {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return { ok: true };
  } catch (err) {
    const isQuota =
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED');
    return {
      ok: false,
      error: isQuota
        ? 'Browser storage is full. Try removing an older custom song to free space.'
        : 'Could not save to this browser. Check if private browsing is blocking local storage.',
    };
  }
}

export function loadCustomSongs(): Song[] {
  const data = safeReadJson<Song[]>(STORAGE_KEYS.customSongs, []);
  if (!Array.isArray(data)) return [];
  return data.filter(
    (s) => s && typeof s.id === 'string' && typeof s.title === 'string' && Array.isArray(s.steps) && s.steps.length > 0
  );
}

export function saveCustomSongs(songs: Song[]) {
  return safeWriteJson(STORAGE_KEYS.customSongs, songs);
}

export function loadProgressMap(): Record<string, SongProgress> {
  const data = safeReadJson<Record<string, SongProgress>>(STORAGE_KEYS.progress, {});
  return data && typeof data === 'object' ? data : {};
}

export function saveProgressMap(progress: Record<string, SongProgress>) {
  return safeWriteJson(STORAGE_KEYS.progress, progress);
}

export function loadPreferences(): UserPreferences {
  const stored = safeReadJson<Partial<UserPreferences>>(STORAGE_KEYS.preferences, {});
  return {
    ...DEFAULT_PREFERENCES,
    ...stored,
    tempoBpm:
      typeof stored.tempoBpm === 'number' && stored.tempoBpm >= 40 && stored.tempoBpm <= 160
        ? stored.tempoBpm
        : DEFAULT_PREFERENCES.tempoBpm,
    micSensitivity:
      typeof stored.micSensitivity === 'number' && stored.micSensitivity >= 0.001 && stored.micSensitivity <= 0.1
        ? stored.micSensitivity
        : DEFAULT_PREFERENCES.micSensitivity,
    micBoost: typeof stored.micBoost === 'boolean' ? stored.micBoost : DEFAULT_PREFERENCES.micBoost,
    volume:
      typeof stored.volume === 'number' && stored.volume >= 0 && stored.volume <= 1
        ? stored.volume
        : DEFAULT_PREFERENCES.volume,
    inputMode: stored.inputMode === 'mic' ? 'mic' : 'touch',
  };
}

export function savePreferences(prefs: UserPreferences) {
  return safeWriteJson(STORAGE_KEYS.preferences, prefs);
}
