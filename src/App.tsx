import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronRight,
  Hand,
  Mic,
  MicOff,
  Pencil,
  Play,
  RotateCcw,
  Square,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { PianoMicListener, rmsToMeterLevel } from './audio/pianoMic';
import { pianoSynth } from './audio/pianoSynth';
import { GuideView } from './components/GuideView';
import { ImportView } from './components/ImportView';
import { PianoKeyboard } from './components/PianoKeyboard';
import { SheetMusic } from './components/SheetMusic';
import { SongbookView } from './components/SongbookView';
import { BUILT_IN_SONGS } from './data/nurseryRhymes';
import type {
  AppView,
  InputMode,
  MicTelemetry,
  Song,
  SongProgress,
  UserPreferences,
} from './types';
import {
  COMPUTER_KEY_TO_MIDI,
  formatStepTargetLabel,
  getKeyboardRange,
  getNoteInfo,
} from './utils/music';
import {
  loadCustomSongs,
  loadPreferences,
  loadProgressMap,
  saveCustomSongs,
  savePreferences,
  saveProgressMap,
} from './utils/storage';

const INITIAL_MIC_TELEMETRY: MicTelemetry = {
  permission: 'idle',
  errorMessage: null,
  level: 0,
  detectedMidi: null,
  detectedFrequency: null,
  detectedCents: null,
  status: 'quiet',
};

const FINGER_NAMES: Record<number, string> = {
  1: 'Thumb (1)',
  2: 'Index (2)',
  3: 'Middle (3)',
  4: 'Ring (4)',
  5: 'Pinky (5)',
};

export default function App() {
  // Hydrate persisted state from localStorage immediately on load
  const [customSongs, setCustomSongs] = useState<Song[]>(() => loadCustomSongs());
  const [progressMap, setProgressMap] = useState<Record<string, SongProgress>>(() => loadProgressMap());
  const [prefs, setPrefs] = useState<UserPreferences>(() => loadPreferences());
  const [activeView, setActiveView] = useState<AppView>('practice');
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  // Ephemeral interactive feedback states
  const [isDemoPlaying, setIsDemoPlaying] = useState(false);
  const [demoActiveMidis, setDemoActiveMidis] = useState<number[]>([]);
  const [matchedMidis, setMatchedMidis] = useState<number[]>([]);
  const [hintMidis, setHintMidis] = useState<number[]>([]);
  const [feedbackMessage, setFeedbackMessage] = useState<{
    tone: 'neutral' | 'success' | 'hint';
    text: string;
  } | null>(null);
  const [lastMissStepIndex, setLastMissStepIndex] = useState<number | null>(null);
  const [chordHits, setChordHits] = useState<number[]>([]);
  const [micTelemetry, setMicTelemetry] = useState<MicTelemetry>(INITIAL_MIC_TELEMETRY);
  const [isTestingMicNote, setIsTestingMicNote] = useState(false);
  const [isEditingActiveTitle, setIsEditingActiveTitle] = useState(false);
  const [activeTitleDraft, setActiveTitleDraft] = useState('');

  const micRef = useRef<PianoMicListener | null>(null);
  const demoTimerRef = useRef<number | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const keyReleaseMapRef = useRef<Map<number, () => void>>(new Map());

  // Combined library
  const allSongs = useMemo(() => [...BUILT_IN_SONGS, ...customSongs], [customSongs]);

  // Ensure active song always resolves safely even if a custom song was deleted
  const activeSong = useMemo(() => {
    return allSongs.find((s) => s.id === prefs.activeSongId) || BUILT_IN_SONGS[0];
  }, [allSongs, prefs.activeSongId]);

  const activeProgress: SongProgress = useMemo(() => {
    return (
      progressMap[activeSong.id] || {
        currentStepIndex: 0,
        completed: false,
        completionCount: 0,
        mistakeCount: 0,
        lastPracticedAt: 0,
      }
    );
  }, [progressMap, activeSong.id]);

  const currentStepIndex = Math.min(activeProgress.currentStepIndex, Math.max(0, activeSong.steps.length - 1));
  const currentStep = activeProgress.completed ? null : activeSong.steps[currentStepIndex] || null;
  const keyboardRange = useMemo(() => getKeyboardRange(activeSong), [activeSong]);

  const totalMeasures = useMemo(() => {
    const beatsPerMeasure = activeSong.timeSignature.beatsPerMeasure || 4;
    const last = activeSong.steps[activeSong.steps.length - 1];
    if (!last) return 1;
    return Math.floor(last.startBeat / beatsPerMeasure + 0.001) + 1;
  }, [activeSong]);

  const currentMeasure = useMemo(() => {
    const beatsPerMeasure = activeSong.timeSignature.beatsPerMeasure || 4;
    const step = currentStep || activeSong.steps[activeSong.steps.length - 1];
    if (!step) return 1;
    return Math.floor(step.startBeat / beatsPerMeasure + 0.001) + 1;
  }, [activeSong, currentStep]);

  // Sync volume & mute into Web Audio synth
  useEffect(() => {
    pianoSynth.setVolume(prefs.volume, prefs.muted);
  }, [prefs.volume, prefs.muted]);

  // Persist preferences, custom songs, and progress immediately on changes
  useEffect(() => {
    const res = savePreferences(prefs);
    if (!res.ok && res.error) setStorageWarning(res.error);
  }, [prefs]);

  useEffect(() => {
    const res = saveCustomSongs(customSongs);
    if (!res.ok && res.error) setStorageWarning(res.error);
  }, [customSongs]);

  useEffect(() => {
    const res = saveProgressMap(progressMap);
    if (!res.ok && res.error) setStorageWarning(res.error);
  }, [progressMap]);

  // Update active progress helper
  const updateSongProgress = useCallback((songId: string, updater: (prev: SongProgress) => SongProgress) => {
    setProgressMap((prevMap) => {
      const existing: SongProgress = prevMap[songId] || {
        currentStepIndex: 0,
        completed: false,
        completionCount: 0,
        mistakeCount: 0,
        lastPracticedAt: Date.now(),
      };
      return {
        ...prevMap,
        [songId]: updater(existing),
      };
    });
  }, []);

  const clearFeedbackSoon = useCallback((ms = 1400) => {
    if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedbackMessage(null);
      setLastMissStepIndex(null);
    }, ms);
  }, []);

  const flashKeys = useCallback((midis: number[], kind: 'matched' | 'hint', ms = 360) => {
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    if (kind === 'matched') {
      setMatchedMidis(midis);
      setHintMidis([]);
    } else {
      setHintMidis(midis);
      setMatchedMidis([]);
    }
    flashTimerRef.current = window.setTimeout(() => {
      setMatchedMidis([]);
      setHintMidis([]);
    }, ms);
  }, []);

  // Stop any running Listen Demo
  const stopDemo = useCallback(() => {
    if (demoTimerRef.current) {
      window.clearTimeout(demoTimerRef.current);
      demoTimerRef.current = null;
    }
    setIsDemoPlaying(false);
    setDemoActiveMidis([]);
    // Resume mic listening if user is still in Real Piano Mic mode
    if (micRef.current && prefs.inputMode === 'mic') {
      micRef.current.setPaused(false);
    }
  }, [prefs.inputMode]);

  // Ref for latest note evaluation handler so mic & keyboard callbacks never read stale closures
  const evaluatePlayedMidiRef = useRef<(midi: number, source: 'touch' | 'mic') => void>(() => {});

  evaluatePlayedMidiRef.current = (midi: number, source: 'touch' | 'mic') => {
    // Handle quick mic calibration test first
    if (source === 'mic' && isTestingMicNote) {
      const info = getNoteInfo(midi);
      setIsTestingMicNote(false);
      flashKeys([midi], 'matched', 650);
      setFeedbackMessage({
        tone: 'success',
        text: `Microphone heard ${info.fullName} clearly! You are ready to play.`,
      });
      clearFeedbackSoon(3200);
      return;
    }

    if (isDemoPlaying || activeView !== 'practice') return;
    if (!currentStep) return;

    const targets = currentStep.pitches;
    const isMicSingleFallback = source === 'mic' && targets.length > 1;
    const targetTop = Math.max(...targets);
    const info = getNoteInfo(midi);

    const hitMatches =
      targets.includes(midi) ||
      (isMicSingleFallback && midi === targetTop);

    if (hitMatches) {
      const nextHits =
        targets.length === 1 || isMicSingleFallback
          ? targets
          : Array.from(new Set([...chordHits, midi]));

      const allSatisfied = nextHits.length >= targets.length || isMicSingleFallback;
      flashKeys([midi], 'matched', 320);

      if (!allSatisfied) {
        setChordHits(nextHits);
        setFeedbackMessage({
          tone: 'success',
          text: `Nice ${info.label}! Keep holding or tap the remaining note in the chord.`,
        });
        return;
      }

      setChordHits([]);
      setLastMissStepIndex(null);

      const nextIndex = currentStepIndex + 1;
      const reachedEnd = nextIndex >= activeSong.steps.length;

      if (reachedEnd) {
        updateSongProgress(activeSong.id, (prev) => ({
          ...prev,
          currentStepIndex: activeSong.steps.length,
          completed: true,
          completionCount: prev.completionCount + 1,
          lastPracticedAt: Date.now(),
        }));
        setFeedbackMessage({
          tone: 'success',
          text: `Wonderful playing! You finished ${activeSong.title}.`,
        });
      } else {
        updateSongProgress(activeSong.id, (prev) => ({
          ...prev,
          currentStepIndex: nextIndex,
          completed: false,
          lastPracticedAt: Date.now(),
        }));
        setFeedbackMessage({
          tone: 'success',
          text: `Well played (${info.label})!`,
        });
        clearFeedbackSoon(900);
      }
    } else {
      flashKeys([midi], 'hint', 420);
      setLastMissStepIndex(currentStepIndex);
      const targetLabel = formatStepTargetLabel(isMicSingleFallback ? [targetTop] : targets);
      setFeedbackMessage({
        tone: 'hint',
        text: `${source === 'mic' ? 'Heard' : 'You pressed'} ${info.label} — try ${targetLabel} next.`,
      });
      updateSongProgress(activeSong.id, (prev) => ({
        ...prev,
        mistakeCount: prev.mistakeCount + 1,
        lastPracticedAt: Date.now(),
      }));
      clearFeedbackSoon(1900);
    }
  };

  // Manage Real Piano Mic lifecycle cleanly
  useEffect(() => {
    if (prefs.inputMode !== 'mic') {
      if (micRef.current) {
        micRef.current.stop();
        micRef.current = null;
      }
      setMicTelemetry(INITIAL_MIC_TELEMETRY);
      setIsTestingMicNote(false);
      return;
    }

    const listener = new PianoMicListener();
    micRef.current = listener;
    listener.start(
      {
        onTelemetry: (t) => setMicTelemetry(t),
        onNoteOnset: (midi) => evaluatePlayedMidiRef.current(midi, 'mic'),
      },
      prefs.micSensitivity,
      {
        allowAutoGain: prefs.micBoost,
        preampGain: prefs.micBoost ? 12.0 : 4.5,
      }
    );

    return () => {
      listener.stop();
      if (micRef.current === listener) micRef.current = null;
    };
    // Restart listener when switching input mode or toggling hardware mic boost
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefs.inputMode, prefs.micBoost]);

  useEffect(() => {
    micRef.current?.setSensitivity(prefs.micSensitivity);
  }, [prefs.micSensitivity]);

  useEffect(() => {
    micRef.current?.setPaused(isDemoPlaying || activeView !== 'practice');
  }, [isDemoPlaying, activeView]);

  // Listen Demo sequencer (pauses mic so iPad doesn't hear itself!)
  const startDemo = useCallback(() => {
    pianoSynth.unlock();
    if (isDemoPlaying) {
      stopDemo();
      return;
    }

    let index = activeProgress.completed ? 0 : currentStepIndex;
    if (index >= activeSong.steps.length) index = 0;

    if (activeProgress.completed) {
      updateSongProgress(activeSong.id, (prev) => ({
        ...prev,
        completed: false,
        currentStepIndex: 0,
      }));
    }

    setIsDemoPlaying(true);
    setFeedbackMessage({ tone: 'neutral', text: 'Listening to demo… tap Stop anytime to play.' });
    micRef.current?.setPaused(true);

    const playNext = () => {
      if (index >= activeSong.steps.length) {
        setIsDemoPlaying(false);
        setDemoActiveMidis([]);
        setFeedbackMessage({ tone: 'neutral', text: 'Demo finished. Your turn to play!' });
        clearFeedbackSoon(2600);
        if (micRef.current && prefs.inputMode === 'mic') {
          micRef.current.setPaused(false);
        }
        return;
      }

      const step = activeSong.steps[index];
      const secPerBeat = 60 / Math.max(40, prefs.tempoBpm);
      const durationSec = Math.max(0.24, step.durationBeats * secPerBeat);

      updateSongProgress(activeSong.id, (prev) => ({
        ...prev,
        currentStepIndex: index,
        completed: false,
      }));

      setDemoActiveMidis(step.pitches);
      pianoSynth.playChord(step.pitches, durationSec * 1.15, 0.78);

      index++;
      demoTimerRef.current = window.setTimeout(playNext, durationSec * 1000);
    };

    playNext();
  }, [
    isDemoPlaying,
    stopDemo,
    activeProgress.completed,
    currentStepIndex,
    activeSong,
    prefs.tempoBpm,
    prefs.inputMode,
    updateSongProgress,
    clearFeedbackSoon,
  ]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (demoTimerRef.current) window.clearTimeout(demoTimerRef.current);
      if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
      micRef.current?.stop();
    };
  }, []);

  // On-screen piano key handlers
  const handleVirtualKeyDown = useCallback((midi: number) => {
    pianoSynth.unlock();
    const release = pianoSynth.playNote(midi, 1.5, 0.85);
    keyReleaseMapRef.current.set(midi, release);
    evaluatePlayedMidiRef.current(midi, 'touch');
  }, []);

  const handleVirtualKeyUp = useCallback((midi: number) => {
    const release = keyReleaseMapRef.current.get(midi);
    if (release) {
      release();
      keyReleaseMapRef.current.delete(midi);
    }
  }, []);

  // Computer keyboard playback for desktop convenience
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (activeView !== 'practice' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const midi = COMPUTER_KEY_TO_MIDI[e.key.toLowerCase()];
      if (midi !== undefined) {
        e.preventDefault();
        handleVirtualKeyDown(midi);
      }
    }
    function onKeyUp(e: KeyboardEvent) {
      const midi = COMPUTER_KEY_TO_MIDI[e.key.toLowerCase()];
      if (midi !== undefined) {
        handleVirtualKeyUp(midi);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [activeView, handleVirtualKeyDown, handleVirtualKeyUp]);

  // Song & view handlers
  const handleSelectSong = useCallback(
    (songId: string, restart = false) => {
      stopDemo();
      const targetSong = allSongs.find((s) => s.id === songId);
      if (!targetSong) return;

      setChordHits([]);
      setLastMissStepIndex(null);
      setFeedbackMessage(null);
      setIsEditingActiveTitle(false);

      setPrefs((prev) => ({
        ...prev,
        activeSongId: songId,
        tempoBpm: targetSong.defaultBpm,
      }));

      if (restart) {
        updateSongProgress(songId, (prev) => ({
          ...prev,
          currentStepIndex: 0,
          completed: false,
          mistakeCount: 0,
          lastPracticedAt: Date.now(),
        }));
      }

      setActiveView('practice');
    },
    [allSongs, stopDemo, updateSongProgress]
  );

  const handleRestartSong = useCallback(() => {
    stopDemo();
    setChordHits([]);
    setLastMissStepIndex(null);
    setFeedbackMessage({ tone: 'neutral', text: 'Started back at note 1.' });
    clearFeedbackSoon(1500);
    updateSongProgress(activeSong.id, (prev) => ({
      ...prev,
      currentStepIndex: 0,
      completed: false,
      mistakeCount: 0,
      lastPracticedAt: Date.now(),
    }));
  }, [stopDemo, activeSong.id, updateSongProgress, clearFeedbackSoon]);

  const handleJumpToStep = useCallback(
    (index: number) => {
      stopDemo();
      setChordHits([]);
      setLastMissStepIndex(null);
      setFeedbackMessage(null);
      updateSongProgress(activeSong.id, (prev) => ({
        ...prev,
        currentStepIndex: index,
        completed: false,
        lastPracticedAt: Date.now(),
      }));
    },
    [stopDemo, activeSong.id, updateSongProgress]
  );

  const handleSkipOneNote = useCallback(() => {
    stopDemo();
    if (!currentStep) return;
    setChordHits([]);
    setLastMissStepIndex(null);
    const nextIndex = currentStepIndex + 1;
    if (nextIndex >= activeSong.steps.length) {
      updateSongProgress(activeSong.id, (prev) => ({
        ...prev,
        currentStepIndex: activeSong.steps.length,
        completed: true,
        completionCount: prev.completionCount + 1,
        lastPracticedAt: Date.now(),
      }));
    } else {
      updateSongProgress(activeSong.id, (prev) => ({
        ...prev,
        currentStepIndex: nextIndex,
        completed: false,
        lastPracticedAt: Date.now(),
      }));
    }
  }, [stopDemo, currentStep, currentStepIndex, activeSong, updateSongProgress]);

  const handleSaveImportedSong = useCallback(
    (song: Song) => {
      setCustomSongs((prev) => [song, ...prev]);
      setPrefs((prev) => ({
        ...prev,
        activeSongId: song.id,
        tempoBpm: song.defaultBpm,
      }));
      updateSongProgress(song.id, () => ({
        currentStepIndex: 0,
        completed: false,
        completionCount: 0,
        mistakeCount: 0,
        lastPracticedAt: Date.now(),
      }));
      setActiveView('practice');
      setFeedbackMessage({ tone: 'success', text: `Added “${song.title}” to your Songbook.` });
      clearFeedbackSoon(2600);
    },
    [updateSongProgress, clearFeedbackSoon]
  );

  const handleRenameCustomSong = useCallback(
    (songId: string, newTitle: string) => {
      const trimmed = newTitle.trim();
      if (!trimmed) return;
      setCustomSongs((prev) =>
        prev.map((s) => (s.id === songId ? { ...s, title: trimmed } : s))
      );
      setFeedbackMessage({ tone: 'success', text: `Renamed to “${trimmed}”.` });
      clearFeedbackSoon(1800);
    },
    [clearFeedbackSoon]
  );

  const handleDeleteCustomSong = useCallback(
    (songId: string) => {
      setCustomSongs((prev) => prev.filter((s) => s.id !== songId));
      setProgressMap((prev) => {
        const next = { ...prev };
        delete next[songId];
        return next;
      });
      if (prefs.activeSongId === songId) {
        setPrefs((prev) => ({
          ...prev,
          activeSongId: BUILT_IN_SONGS[0].id,
          tempoBpm: BUILT_IN_SONGS[0].defaultBpm,
        }));
      }
    },
    [prefs.activeSongId]
  );

  const handleNextSong = useCallback(() => {
    const idx = allSongs.findIndex((s) => s.id === activeSong.id);
    const next = allSongs[(idx + 1) % allSongs.length];
    if (next) handleSelectSong(next.id, true);
  }, [allSongs, activeSong.id, handleSelectSong]);

  const switchInputMode = useCallback(
    (mode: InputMode) => {
      stopDemo();
      pianoSynth.unlock();
      setPrefs((prev) => ({ ...prev, inputMode: mode }));
      setFeedbackMessage(null);
    },
    [stopDemo]
  );

  const navItems: Array<{ id: AppView; label: string }> = [
    { id: 'practice', label: 'Practice' },
    { id: 'songbook', label: 'Songbook' },
    { id: 'import', label: 'Import' },
    { id: 'guide', label: 'Guide' },
  ];

  const targetMidis = isDemoPlaying
    ? []
    : activeProgress.completed || !currentStep
      ? []
      : prefs.inputMode === 'mic' && currentStep.pitches.length > 1
        ? [Math.max(...currentStep.pitches)]
        : currentStep.pitches;

  return (
    <div className="min-h-screen flex flex-col bg-wood-deep text-parchment">
      {/* Three-Zone Single-Row Top Bar Contract */}
      <header className="w-full border-b border-wood-line bg-[#22160f]/95 backdrop-blur-sm sticky top-0 z-30">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveView('practice')}
            className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-parchment whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-md"
          >
            Parlor Piano
          </button>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden sm:flex items-center gap-6 lg:gap-8 text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id !== 'practice') stopDemo();
                    setActiveView(item.id);
                  }}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-accent text-parchment'
                      : 'border-transparent text-parchment/70 hover:text-parchment hover:border-parchment/30'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => {
                stopDemo();
                setActiveView('import');
              }}
              className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-parchment text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Import Song
            </button>
          </div>
        </div>

        {/* Compact mobile navigation row */}
        <nav
          aria-label="Mobile navigation"
          className="sm:hidden flex items-center justify-around border-t border-wood-line/70 px-2 h-11 text-xs font-medium"
        >
          {navItems.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id !== 'practice') stopDemo();
                  setActiveView(item.id);
                }}
                className={`min-h-[40px] px-3 whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'text-accent-soft underline underline-offset-4 decoration-accent' : 'text-parchment/70'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Optional subtle storage warning */}
      {storageWarning && (
        <div
          role="alert"
          className="mx-auto mt-3 max-w-5xl px-4 w-full"
        >
          <div className="rounded-xl bg-hint-soft text-hint px-4 py-2.5 text-sm flex items-center justify-between gap-4">
            <span>{storageWarning}</span>
            <button
              type="button"
              onClick={() => setStorageWarning(null)}
              className="text-xs font-semibold underline whitespace-nowrap cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col">
        {activeView === 'practice' && (
          <div className="flex-1 mx-auto w-full max-w-[1440px] px-3 sm:px-6 lg:px-8 py-4 sm:py-5 flex flex-col gap-4 justify-between">
            {/* Upper Zone: Parchment Music Stand */}
            <section className="parchment-surface rounded-2xl border border-parchment-edge p-4 sm:p-6 shadow-2xl text-ink flex flex-col gap-4">
              {/* Song Header & Unboxed Metadata */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  {isEditingActiveTitle && activeSong.source === 'custom' ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (activeTitleDraft.trim()) {
                          handleRenameCustomSong(activeSong.id, activeTitleDraft);
                        }
                        setIsEditingActiveTitle(false);
                      }}
                      className="flex flex-wrap items-center gap-2"
                    >
                      <input
                        type="text"
                        autoFocus
                        value={activeTitleDraft}
                        onChange={(e) => setActiveTitleDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            setIsEditingActiveTitle(false);
                          }
                        }}
                        aria-label="Edit song title"
                        className="min-h-[42px] w-full sm:w-80 rounded-lg border border-accent bg-parchment px-3 py-1 font-display text-2xl text-ink focus:outline-none focus:ring-2 focus:ring-accent"
                      />
                      <button
                        type="submit"
                        disabled={!activeTitleDraft.trim()}
                        className="inline-flex items-center gap-1 min-h-[42px] px-3.5 py-1.5 rounded-lg bg-accent hover:bg-accent-hover disabled:opacity-50 text-parchment text-sm font-semibold whitespace-nowrap cursor-pointer"
                      >
                        <Check className="h-4 w-4" aria-hidden="true" />
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsEditingActiveTitle(false)}
                        className="inline-flex items-center gap-1 min-h-[42px] px-3 py-1.5 rounded-lg border border-parchment-edge bg-parchment text-sm font-medium text-ink-muted hover:text-ink whitespace-nowrap cursor-pointer"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                        Cancel
                      </button>
                    </form>
                  ) : (
                    <div className="flex items-center gap-2 min-w-0">
                      <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-ink truncate">
                        {activeSong.title}
                      </h1>
                      {activeSong.source === 'custom' && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTitleDraft(activeSong.title);
                            setIsEditingActiveTitle(true);
                          }}
                          aria-label={`Rename ${activeSong.title}`}
                          title="Rename song"
                          className="inline-flex items-center justify-center min-h-[38px] min-w-[38px] rounded-lg border border-transparent hover:border-parchment-edge hover:bg-parchment-soft text-ink-muted hover:text-accent transition-colors shrink-0 cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  )}
                  <p className="mt-1 text-xs sm:text-sm text-ink-muted flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                    <span>{activeSong.keySignature}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeSong.difficulty}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Measure {currentMeasure} of {totalMeasures}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {activeProgress.completed
                        ? `${activeSong.steps.length} / ${activeSong.steps.length} notes complete`
                        : `Note ${currentStepIndex + 1} of ${activeSong.steps.length}`}
                    </span>
                  </p>
                </div>

                {/* Input Mode Segmented Switch: Touch Keys vs Real Piano Mic */}
                <div
                  className="inline-flex items-center p-1 rounded-xl bg-parchment-soft border border-parchment-edge self-start lg:self-auto shrink-0"
                  role="group"
                  aria-label="How you are playing"
                >
                  <button
                    type="button"
                    onClick={() => switchInputMode('touch')}
                    className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      prefs.inputMode === 'touch'
                        ? 'bg-parchment text-ink shadow-sm ring-1 ring-parchment-edge'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    <Hand className="h-4 w-4" aria-hidden="true" />
                    Touch Keys
                  </button>
                  <button
                    type="button"
                    onClick={() => switchInputMode('mic')}
                    className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      prefs.inputMode === 'mic'
                        ? 'bg-accent text-parchment shadow-sm'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    <Mic className="h-4 w-4" aria-hidden="true" />
                    Real Piano Mic
                  </button>
                </div>
              </div>

              {/* Playback & Display Controls Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 py-3 border-y border-parchment-edge">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={startDemo}
                    className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isDemoPlaying
                        ? 'bg-wood-surface hover:bg-wood-trim text-parchment'
                        : 'bg-accent hover:bg-accent-hover text-parchment'
                    }`}
                  >
                    {isDemoPlaying ? (
                      <>
                        <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        Stop Demo
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4" aria-hidden="true" />
                        Listen Demo
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleRestartSong}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl border border-parchment-edge bg-parchment hover:bg-parchment-soft text-sm font-medium text-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    Restart
                  </button>

                  {!activeProgress.completed && (
                    <button
                      type="button"
                      onClick={handleSkipOneNote}
                      className="inline-flex items-center gap-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-parchment-edge bg-parchment hover:bg-parchment-soft text-sm font-medium text-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Next Note
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}

                  {/* Tempo slider */}
                  <div className="flex items-center gap-2.5 pl-2 pr-1">
                    <label
                      htmlFor="tempo-slider"
                      className="text-xs sm:text-sm font-medium text-ink-muted whitespace-nowrap tabular-nums"
                    >
                      Speed {prefs.tempoBpm} BPM
                    </label>
                    <input
                      id="tempo-slider"
                      type="range"
                      min={40}
                      max={140}
                      step={2}
                      value={prefs.tempoBpm}
                      onChange={(e) => setPrefs((p) => ({ ...p, tempoBpm: Number(e.target.value) }))}
                      className="parlor-slider w-24 sm:w-28"
                    />
                  </div>
                </div>

                {/* Display toggles + Audio mute */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { key: 'showLetters' as const, label: 'Letters' },
                    { key: 'showLyrics' as const, label: 'Lyrics' },
                    { key: 'showFingers' as const, label: 'Fingers' },
                    { key: 'largeNotes' as const, label: 'Large Notes' },
                  ].map((toggle) => {
                    const active = prefs[toggle.key];
                    return (
                      <button
                        key={toggle.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setPrefs((p) => ({ ...p, [toggle.key]: !p[toggle.key] }))}
                        className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-wood-surface text-parchment border-wood-surface'
                            : 'bg-parchment text-ink-muted border-parchment-edge hover:text-ink'
                        }`}
                      >
                        {toggle.label}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    aria-label={prefs.muted ? 'Unmute piano sound' : 'Mute piano sound'}
                    onClick={() => setPrefs((p) => ({ ...p, muted: !p.muted }))}
                    className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-lg border border-parchment-edge bg-parchment hover:bg-parchment-soft text-ink transition-colors cursor-pointer"
                  >
                    {prefs.muted ? (
                      <VolumeX className="h-4 w-4 text-hint" aria-hidden="true" />
                    ) : (
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {/* Real Piano Microphone Status & Calibration Strip */}
              {prefs.inputMode === 'mic' && (
                <div className="rounded-xl bg-parchment-soft border border-parchment-edge px-4 py-3 flex flex-col gap-2.5">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {micTelemetry.permission === 'active' ? (
                        <Mic className="h-5 w-5 text-success shrink-0" aria-hidden="true" />
                      ) : (
                        <MicOff className="h-5 w-5 text-hint shrink-0" aria-hidden="true" />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink truncate">
                          {micTelemetry.permission === 'requesting'
                            ? 'Waiting for microphone permission…'
                            : micTelemetry.permission === 'active'
                              ? isDemoPlaying
                                ? 'Paused while demo plays'
                                : isTestingMicNote
                                  ? 'Play any single key on your piano to test…'
                                  : micTelemetry.detectedMidi !== null
                                    ? `Hearing ${getNoteInfo(micTelemetry.detectedMidi).fullName} (${Math.round(micTelemetry.detectedFrequency || 0)} Hz)`
                                    : 'Listening for your piano…'
                              : 'Microphone not active'}
                        </p>
                        {micTelemetry.errorMessage ? (
                          <p className="text-xs text-hint mt-0.5 leading-snug">
                            {micTelemetry.errorMessage}
                          </p>
                        ) : (
                          <div className="mt-1.5 flex items-center gap-2">
                            <div className="relative h-2.5 w-40 sm:w-52 rounded-full bg-parchment-deep overflow-hidden">
                              <div
                                className="h-full rounded-full bg-accent transition-all duration-75"
                                style={{ width: `${Math.min(100, Math.round(micTelemetry.level * 100))}%` }}
                              />
                              {/* Vertical threshold marker showing when a note triggers */}
                              <div
                                className="absolute top-0 bottom-0 w-0.5 bg-ink/75"
                                style={{
                                  left: `${Math.min(98, Math.max(2, Math.round(rmsToMeterLevel(prefs.micSensitivity) * 100)))}%`,
                                }}
                                title="Trigger threshold"
                              />
                            </div>
                            <span className="text-xs text-ink-muted tabular-nums">
                              Level {Math.round(micTelemetry.level * 100)}%
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <div className="flex items-center gap-2">
                        <label htmlFor="mic-sens" className="text-xs font-medium text-ink-muted whitespace-nowrap">
                          Sensitivity
                        </label>
                        <input
                          id="mic-sens"
                          type="range"
                          min={0.001}
                          max={0.06}
                          step={0.001}
                          value={0.061 - Math.min(0.06, Math.max(0.001, prefs.micSensitivity))}
                          onChange={(e) => {
                            const inverted = Number(e.target.value);
                            setPrefs((p) => ({
                              ...p,
                              micSensitivity: Math.max(0.001, Math.min(0.06, 0.061 - inverted)),
                            }));
                          }}
                          className="parlor-slider w-24"
                        />
                      </div>

                      <button
                        type="button"
                        aria-pressed={prefs.micBoost}
                        onClick={() => setPrefs((p) => ({ ...p, micBoost: !p.micBoost }))}
                        className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                          prefs.micBoost
                            ? 'bg-wood-surface text-parchment border-wood-surface'
                            : 'bg-parchment text-ink-muted border-parchment-edge hover:text-ink'
                        }`}
                      >
                        {prefs.micBoost ? 'Mic Boost: On' : 'Mic Boost: Off'}
                      </button>

                      {micTelemetry.permission !== 'active' && (
                        <button
                          type="button"
                          onClick={() => {
                            micRef.current?.stop();
                            const listener = new PianoMicListener();
                            micRef.current = listener;
                            listener.start(
                              {
                                onTelemetry: (t) => setMicTelemetry(t),
                                onNoteOnset: (midi) => evaluatePlayedMidiRef.current(midi, 'mic'),
                              },
                              prefs.micSensitivity,
                              {
                                allowAutoGain: prefs.micBoost,
                                preampGain: prefs.micBoost ? 12.0 : 4.5,
                              }
                            );
                          }}
                          className="min-h-[38px] px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-parchment text-xs font-semibold whitespace-nowrap cursor-pointer"
                        >
                          Enable Mic
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={micTelemetry.permission !== 'active'}
                        onClick={() => {
                          setIsTestingMicNote(true);
                          setFeedbackMessage({ tone: 'neutral', text: 'Play one key loudly on your piano to verify the mic.' });
                        }}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg border border-parchment-edge bg-parchment hover:bg-parchment-soft disabled:opacity-50 text-xs font-semibold text-ink whitespace-nowrap cursor-pointer"
                      >
                        Test One Note
                      </button>

                      <button
                        type="button"
                        aria-pressed={prefs.compactKeyboardInMic}
                        onClick={() => setPrefs((p) => ({ ...p, compactKeyboardInMic: !p.compactKeyboardInMic }))}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg border border-parchment-edge bg-parchment hover:bg-parchment-soft text-xs font-medium text-ink whitespace-nowrap cursor-pointer"
                      >
                        {prefs.compactKeyboardInMic ? 'Taller Keys' : 'Compact Keys'}
                      </button>
                    </div>
                  </div>
                  <p className="text-[11px] sm:text-xs text-ink-muted">
                    iPad tip: Open Control Center while listening and set <strong>Mic Mode</strong> to <strong>Standard</strong> (Voice Isolation filters out piano notes). Slide <strong>Sensitivity</strong> right until the bar crosses the dark tick mark when you play.
                  </p>
                </div>
              )}

              {/* Guided Cue Banner or Completion Banner */}
              {activeProgress.completed ? (
                <div className="rounded-xl bg-success-soft border border-success/30 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-success text-parchment shrink-0">
                      <Check className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-display text-xl sm:text-2xl font-semibold text-ink">
                        Wonderful playing!
                      </p>
                      <p className="text-sm text-ink-muted tabular-nums">
                        You finished all {activeSong.steps.length} notes of {activeSong.title}
                        {activeProgress.mistakeCount > 0
                          ? ` with ${activeProgress.mistakeCount} gentle ${activeProgress.mistakeCount === 1 ? 'retry' : 'retries'}`
                          : ' cleanly on the first try'}.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleRestartSong}
                      className="min-h-[44px] px-4 py-2 rounded-xl border border-success/35 bg-parchment hover:bg-parchment-soft text-sm font-semibold text-ink whitespace-nowrap cursor-pointer"
                    >
                      Play Again
                    </button>
                    <button
                      type="button"
                      onClick={handleNextSong}
                      className="min-h-[44px] px-5 py-2 rounded-xl bg-success hover:bg-[#1f5233] text-parchment text-sm font-semibold whitespace-nowrap cursor-pointer"
                    >
                      Next Song
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  className={`rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 border transition-colors ${
                    feedbackMessage?.tone === 'hint'
                      ? 'bg-hint-soft border-hint/35 text-hint'
                      : feedbackMessage?.tone === 'success'
                        ? 'bg-success-soft border-success/30 text-success'
                        : 'bg-accent-soft/65 border-accent/30 text-ink'
                  }`}
                  aria-live="polite"
                >
                  <div className="text-sm sm:text-base font-semibold">
                    {feedbackMessage?.text || (
                      currentStep && (
                        <span>
                          Next note:{' '}
                          <span className="text-accent font-bold">
                            {formatStepTargetLabel(
                              prefs.inputMode === 'mic' && currentStep.pitches.length > 1
                                ? [Math.max(...currentStep.pitches)]
                                : currentStep.pitches
                            )}
                          </span>
                          {prefs.showFingers && currentStep.finger
                            ? ` · ${FINGER_NAMES[currentStep.finger] || `Finger ${currentStep.finger}`}`
                            : ''}
                          {currentStep.lyric ? ` · “${currentStep.lyric}”` : ''}
                        </span>
                      )
                    )}
                  </div>
                  <span className="text-xs text-ink-muted whitespace-nowrap">
                    {prefs.inputMode === 'mic'
                      ? 'Play on your real piano or tap a key below'
                      : 'Tap any note on the sheet to jump there'}
                  </span>
                </div>
              )}

              {/* Traditional SVG Sheet Music Stage */}
              <SheetMusic
                song={activeSong}
                currentStepIndex={currentStepIndex}
                completedSong={activeProgress.completed}
                showLetters={prefs.showLetters}
                showLyrics={prefs.showLyrics}
                showFingers={prefs.showFingers}
                largeNotes={prefs.largeNotes}
                lastMissStepIndex={lastMissStepIndex}
                onJumpToStep={handleJumpToStep}
              />
            </section>

            {/* Lower Zone: Tactile Walnut & Ivory Piano Keyboard */}
            <section aria-label="Interactive piano keyboard">
              <div className="mb-2 flex items-center justify-between px-1 text-xs text-parchment/70">
                <span>
                  Range {getNoteInfo(keyboardRange.startMidi).fullName}–{getNoteInfo(keyboardRange.endMidi).fullName}
                  {prefs.inputMode === 'mic' ? ' · Visual key guide & touch fallback' : ''}
                </span>
                <button
                  type="button"
                  onClick={() => setPrefs((p) => ({ ...p, showKeyLabels: !p.showKeyLabels }))}
                  className="hover:text-parchment underline underline-offset-2 cursor-pointer"
                >
                  {prefs.showKeyLabels ? 'Hide key labels' : 'Show key labels'}
                </button>
              </div>
              <PianoKeyboard
                startMidi={keyboardRange.startMidi}
                endMidi={keyboardRange.endMidi}
                targetMidis={targetMidis}
                targetFinger={isDemoPlaying || activeProgress.completed ? null : currentStep?.finger ?? null}
                showFingers={prefs.showFingers}
                matchedMidis={matchedMidis}
                hintMidis={hintMidis}
                showKeyLabels={prefs.showKeyLabels}
                compact={prefs.inputMode === 'mic' && prefs.compactKeyboardInMic}
                demoActiveMidis={demoActiveMidis}
                onKeyDown={handleVirtualKeyDown}
                onKeyUp={handleVirtualKeyUp}
              />
            </section>
          </div>
        )}

        {activeView === 'songbook' && (
          <SongbookView
            songs={allSongs}
            activeSongId={activeSong.id}
            progressMap={progressMap}
            onSelectSong={handleSelectSong}
            onRenameCustomSong={handleRenameCustomSong}
            onDeleteCustomSong={handleDeleteCustomSong}
            onOpenImport={() => setActiveView('import')}
          />
        )}

        {activeView === 'import' && (
          <ImportView
            inputModeIsMic={prefs.inputMode === 'mic'}
            onSaveSong={handleSaveImportedSong}
            onCancel={() => setActiveView('practice')}
          />
        )}

        {activeView === 'guide' && (
          <GuideView onStartPractice={() => setActiveView('practice')} />
        )}
      </main>
    </div>
  );
}
