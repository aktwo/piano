import { useMemo, useState } from 'react';
import { Check, Pencil, Play, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import type { Song, SongProgress } from '../types';
import { formatRelativeTime } from '../utils/music';

interface SongbookViewProps {
  songs: Song[];
  activeSongId: string;
  progressMap: Record<string, SongProgress>;
  onSelectSong: (songId: string, restart?: boolean) => void;
  onRenameCustomSong: (songId: string, newTitle: string) => void;
  onDeleteCustomSong: (songId: string) => void;
  onOpenImport: () => void;
}

type FilterOption = 'All' | 'Starter' | 'Easy' | 'Moderate' | 'Custom';

const FILTERS: FilterOption[] = ['All', 'Starter', 'Easy', 'Moderate', 'Custom'];

export function SongbookView({
  songs,
  activeSongId,
  progressMap,
  onSelectSong,
  onRenameCustomSong,
  onDeleteCustomSong,
  onOpenImport,
}: SongbookViewProps) {
  const [filter, setFilter] = useState<FilterOption>('All');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');

  function commitRename(songId: string) {
    const trimmed = editingTitle.trim();
    if (trimmed) {
      onRenameCustomSong(songId, trimmed);
    }
    setEditingId(null);
    setEditingTitle('');
  }

  const filteredSongs = useMemo(() => {
    if (filter === 'All') return songs;
    if (filter === 'Custom') return songs.filter((s) => s.source === 'custom');
    return songs.filter((s) => s.difficulty === filter);
  }, [songs, filter]);

  const customCount = useMemo(() => songs.filter((s) => s.source === 'custom').length, [songs]);
  const completedCount = useMemo(
    () => songs.filter((s) => progressMap[s.id]?.completed).length,
    [songs, progressMap]
  );

  return (
    <section className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-8">
      <div className="parchment-surface rounded-2xl border border-parchment-edge p-6 sm:p-8 shadow-xl text-ink">
        {/* Heading row */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-parchment-edge">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
              Songbook
            </h1>
            <p className="mt-1.5 text-sm sm:text-base text-ink-muted flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
              <span>{songs.length} songs</span>
              <span aria-hidden="true">·</span>
              <span>{completedCount} completed</span>
              {customCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{customCount} imported</span>
                </>
              )}
            </p>
          </div>

          {/* Interactive filter segmented control */}
          <div
            className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-parchment-soft border border-parchment-edge"
            role="tablist"
            aria-label="Filter songs"
          >
            {FILTERS.map((option) => {
              const active = filter === option;
              return (
                <button
                  key={option}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(option)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-parchment text-ink shadow-sm ring-1 ring-parchment-edge'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>
        </div>

        {/* Song shelf */}
        {filteredSongs.length === 0 ? (
          <div className="py-16 text-center">
            <p className="font-display text-2xl text-ink">No custom songs yet</p>
            <p className="mt-2 text-base text-ink-muted max-w-md mx-auto">
              Upload a MIDI or MusicXML file to add a favorite hymn, waltz, or family melody right onto this shelf.
            </p>
            <button
              type="button"
              onClick={onOpenImport}
              className="mt-6 inline-flex items-center gap-2 min-h-[48px] px-6 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-parchment text-base font-semibold transition-colors cursor-pointer"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Import a Song
            </button>
          </div>
        ) : (
          <div className="divide-y divide-parchment-edge">
            {filteredSongs.map((song) => {
              const progress = progressMap[song.id];
              const total = song.steps.length;
              const isCompleted = Boolean(progress?.completed);
              const stepIdx = progress ? Math.min(progress.currentStepIndex, total) : 0;
              const hasStarted = !isCompleted && stepIdx > 0;
              const percent = isCompleted ? 100 : Math.round((stepIdx / Math.max(1, total)) * 100);
              const isActive = song.id === activeSongId;

              return (
                <article
                  key={song.id}
                  className={`py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors ${
                    isActive ? 'bg-accent-soft/35 -mx-4 px-4 sm:-mx-6 sm:px-6 rounded-xl' : ''
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    {editingId === song.id ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          commitRename(song.id);
                        }}
                        className="flex flex-wrap items-center gap-2 mb-1"
                      >
                        <input
                          type="text"
                          autoFocus
                          value={editingTitle}
                          onChange={(e) => setEditingTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') {
                              setEditingId(null);
                              setEditingTitle('');
                            }
                          }}
                          aria-label="New song title"
                          className="min-h-[42px] w-full sm:w-80 rounded-lg border border-accent bg-parchment px-3 py-1.5 font-display text-xl text-ink focus:outline-none focus:ring-2 focus:ring-accent"
                        />
                        <button
                          type="submit"
                          disabled={!editingTitle.trim()}
                          className="inline-flex items-center gap-1 min-h-[42px] px-3.5 py-1.5 rounded-lg bg-accent hover:bg-accent-hover disabled:opacity-50 text-parchment text-sm font-semibold whitespace-nowrap cursor-pointer"
                        >
                          <Check className="h-4 w-4" aria-hidden="true" />
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(null);
                            setEditingTitle('');
                          }}
                          className="inline-flex items-center gap-1 min-h-[42px] px-3 py-1.5 rounded-lg border border-parchment-edge bg-parchment text-sm font-medium text-ink-muted hover:text-ink whitespace-nowrap cursor-pointer"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                          Cancel
                        </button>
                      </form>
                    ) : (
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <h2 className="font-display text-xl sm:text-2xl font-semibold text-ink">
                          {song.title}
                        </h2>
                        {isActive && (
                          <span className="text-xs font-semibold text-accent whitespace-nowrap">
                            Currently on stand
                          </span>
                        )}
                      </div>
                    )}

                    {song.subtitle && (
                      <p className="mt-0.5 text-sm text-ink-muted">{song.subtitle}</p>
                    )}

                    <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-ink-muted tabular-nums">
                      <span>{song.difficulty}</span>
                      <span aria-hidden="true">·</span>
                      <span>{song.keySignature}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {song.timeSignature.beatsPerMeasure}/{song.timeSignature.beatType}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{total} notes</span>
                      {song.source === 'custom' && song.originalFormat && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Imported {song.originalFormat.toUpperCase()}</span>
                        </>
                      )}
                      {progress?.lastPracticedAt && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{formatRelativeTime(progress.lastPracticedAt)}</span>
                        </>
                      )}
                    </div>

                    {/* Progress text & quiet hairline bar */}
                    <div className="mt-3 max-w-md flex items-center gap-3">
                      <div className="h-2 flex-1 rounded-full bg-parchment-deep overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            isCompleted ? 'bg-success' : 'bg-accent'
                          }`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                      <span
                        className={`text-xs font-semibold tabular-nums whitespace-nowrap inline-flex items-center gap-1 ${
                          isCompleted ? 'text-success' : hasStarted ? 'text-accent' : 'text-ink-faint'
                        }`}
                      >
                        {isCompleted && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                        {isCompleted
                          ? `Completed${progress && progress.completionCount > 1 ? ` · ${progress.completionCount}×` : ''}`
                          : hasStarted
                            ? `${stepIdx} / ${total} notes`
                            : 'Not started'}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onSelectSong(song.id, false)}
                      className={`inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'bg-accent hover:bg-accent-hover text-parchment'
                          : 'bg-wood-surface hover:bg-wood-trim text-parchment'
                      }`}
                    >
                      <Play className="h-4 w-4" aria-hidden="true" />
                      {hasStarted ? 'Resume' : isCompleted ? 'Open Song' : 'Start Playing'}
                    </button>

                    {(hasStarted || isCompleted) && (
                      <button
                        type="button"
                        onClick={() => onSelectSong(song.id, true)}
                        className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl border border-parchment-edge bg-parchment hover:bg-parchment-soft text-sm font-medium text-ink transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        Restart
                      </button>
                    )}

                    {song.source === 'custom' && (
                      <>
                        {editingId !== song.id && confirmDeleteId !== song.id && (
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(null);
                              setEditingId(song.id);
                              setEditingTitle(song.title);
                            }}
                            aria-label={`Rename ${song.title}`}
                            className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl border border-parchment-edge text-ink-muted hover:text-accent hover:border-accent/40 transition-colors cursor-pointer"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                        {confirmDeleteId === song.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteCustomSong(song.id);
                                setConfirmDeleteId(null);
                              }}
                              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-hint text-parchment text-sm font-semibold whitespace-nowrap cursor-pointer"
                            >
                              Remove
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[44px] px-3 py-2 rounded-xl border border-parchment-edge text-sm font-medium text-ink-muted hover:text-ink whitespace-nowrap cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(null);
                              setConfirmDeleteId(song.id);
                            }}
                            aria-label={`Remove ${song.title}`}
                            className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl border border-parchment-edge text-ink-muted hover:text-hint hover:border-hint/40 transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Quiet local persistence note */}
        <p className="mt-6 pt-5 border-t border-parchment-edge text-xs sm:text-sm text-ink-muted">
          Songs and progress are saved right in this browser so reloading the page on an iPad picks up exactly where you left off. Clearing browser site data will reset saved custom songs.
        </p>
      </div>
    </section>
  );
}
