import { useRef, useState } from 'react';
import { AlertCircle, Check, FileMusic, Upload } from 'lucide-react';
import type { ParsedSongDraft, Song } from '../types';
import { getNoteInfo, simplifyStepsToMelody } from '../utils/music';
import { parseSongFile } from '../utils/songImporter';

interface ImportViewProps {
  inputModeIsMic: boolean;
  onSaveSong: (song: Song) => void;
  onCancel: () => void;
}

export function ImportView({ inputModeIsMic, onSaveSong, onCancel }: ImportViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<ParsedSongDraft | null>(null);

  async function handleFile(file: File | null | undefined) {
    if (!file) return;
    setError(null);
    setLoading(true);
    try {
      const parsed = await parseSongFile(file);
      // If the grandparent is using Real Piano Mic mode, default to Melody Only for cleaner single-note listening
      if (inputModeIsMic && parsed.tracks[parsed.selectedTrackIndex]?.chordCount > 0) {
        parsed.melodyOnly = true;
      }
      setDraft(parsed);
    } catch (err) {
      setDraft(null);
      setError(
        err instanceof Error
          ? err.message
          : 'Could not read that file. Please try another MIDI or MusicXML file.'
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSave() {
    if (!draft) return;
    const track = draft.tracks[draft.selectedTrackIndex];
    if (!track) return;

    const finalSteps = draft.melodyOnly ? simplifyStepsToMelody(track.steps) : track.steps;
    const song: Song = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: draft.title.trim() || 'Imported Song',
      subtitle: draft.melodyOnly
        ? `Melody simplified from ${track.name}`
        : `Imported from ${track.name}`,
      source: 'custom',
      difficulty: 'Custom',
      keySignature: draft.keySignature,
      timeSignature: draft.timeSignature,
      defaultBpm: draft.defaultBpm,
      steps: finalSteps,
      createdAt: Date.now(),
      originalFormat: draft.originalFormat,
      melodyOnly: draft.melodyOnly,
    };
    onSaveSong(song);
  }

  const selectedTrack = draft ? draft.tracks[draft.selectedTrackIndex] : null;
  const wideSpan = selectedTrack ? selectedTrack.maxMidi - selectedTrack.minMidi > 24 : false;
  const lowNote = selectedTrack ? selectedTrack.minMidi < 48 : false;

  return (
    <section className="mx-auto w-full max-w-4xl px-4 sm:px-6 py-8">
      <div className="parchment-surface rounded-2xl border border-parchment-edge p-6 sm:p-8 shadow-xl text-ink">
        <div className="pb-6 border-b border-parchment-edge">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
            Import a Song
          </h1>
          <p className="mt-2 text-sm sm:text-base text-ink-muted max-w-2xl">
            Add your own sheet music directly on this device using a MIDI file (.mid, .midi) or MusicXML file (.xml, .musicxml, .mxl). Nothing leaves your browser.
          </p>
        </div>

        {!draft ? (
          <div className="mt-6">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                handleFile(e.dataTransfer.files?.[0]);
              }}
              className={`rounded-2xl border-2 border-dashed p-10 sm:p-14 text-center transition-colors ${
                dragging
                  ? 'border-accent bg-accent-soft/50'
                  : 'border-parchment-edge bg-parchment-soft/55 hover:border-ink-faint'
              }`}
            >
              <FileMusic className="h-11 w-11 mx-auto text-accent" aria-hidden="true" />
              <p className="mt-4 font-display text-2xl text-ink">
                {loading ? 'Reading sheet music…' : 'Drop a MIDI or MusicXML file here'}
              </p>
              <p className="mt-2 text-sm text-ink-muted">
                Supports .mid, .midi, .xml, .musicxml, and compressed .mxl files
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept=".mid,.midi,.xml,.musicxml,.mxl"
                className="sr-only"
                onChange={(e) => {
                  handleFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />

              <button
                type="button"
                disabled={loading}
                onClick={() => fileInputRef.current?.click()}
                className="mt-6 inline-flex items-center gap-2 min-h-[48px] px-6 py-2.5 rounded-xl bg-accent hover:bg-accent-hover disabled:opacity-60 text-parchment text-base font-semibold transition-colors cursor-pointer"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                {loading ? 'Parsing…' : 'Choose File'}
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-hint/35 bg-hint-soft p-4 flex items-start gap-3 text-hint"
              >
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-sm sm:text-base">{error}</div>
              </div>
            )}

            <div className="mt-8 pt-6 border-t border-parchment-edge grid gap-6 sm:grid-cols-2 text-sm text-ink-muted">
              <div>
                <h2 className="font-semibold text-ink">Best files for beginners</h2>
                <p className="mt-1.5 leading-relaxed">
                  Look for single-line melody or “easy piano” MIDI/MusicXML files. If a file has chords or two hands, we will offer a one-tap <strong className="text-ink">Melody Only</strong> option.
                </p>
              </div>
              <div>
                <h2 className="font-semibold text-ink">Using with a real piano?</h2>
                <p className="mt-1.5 leading-relaxed">
                  Single-note melodies detect far more accurately through an iPad microphone than full chords. You can always keep lyrics and large letter notes switched on.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            {/* Editable song title */}
            <div>
              <label htmlFor="import-song-title" className="block text-sm font-semibold text-ink mb-2">
                Song Title
              </label>
              <input
                id="import-song-title"
                type="text"
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                className="w-full min-h-[48px] rounded-xl border border-parchment-edge bg-parchment px-4 py-2.5 text-lg font-display text-ink focus:outline-none focus:ring-2 focus:ring-accent"
              />
              <p className="mt-2 text-sm text-ink-muted flex flex-wrap items-center gap-x-2 tabular-nums">
                <span>{draft.originalFormat.toUpperCase()}</span>
                <span aria-hidden="true">·</span>
                <span>{draft.keySignature}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {draft.timeSignature.beatsPerMeasure}/{draft.timeSignature.beatType}
                </span>
                <span aria-hidden="true">·</span>
                <span>{draft.defaultBpm} BPM</span>
              </p>
            </div>

            {/* Track selector when multiple parts are present */}
            {draft.tracks.length > 1 && (
              <div>
                <h2 className="text-sm font-semibold text-ink mb-2">
                  Choose which part to learn ({draft.tracks.length} parts found)
                </h2>
                <div className="divide-y divide-parchment-edge rounded-xl border border-parchment-edge overflow-hidden bg-parchment">
                  {draft.tracks.map((track) => {
                    const selected = track.index === draft.selectedTrackIndex;
                    const rangeLabel = `${getNoteInfo(track.minMidi).fullName}–${getNoteInfo(track.maxMidi).fullName}`;
                    return (
                      <button
                        key={track.index}
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            selectedTrackIndex: track.index,
                            melodyOnly: track.chordCount > 0 ? true : draft.melodyOnly,
                          })
                        }
                        className={`w-full min-h-[56px] px-4 py-3 flex items-center justify-between gap-4 text-left transition-colors cursor-pointer ${
                          selected ? 'bg-accent-soft/75' : 'hover:bg-parchment-soft/70'
                        }`}
                      >
                        <div>
                          <p className="font-semibold text-ink">{track.name}</p>
                          <p className="text-xs sm:text-sm text-ink-muted tabular-nums">
                            {track.steps.length} steps · Range {rangeLabel}
                            {track.chordCount > 0 ? ` · ${track.chordCount} chords` : ' · Single-note melody'}
                          </p>
                        </div>
                        <span
                          className={`text-xs font-semibold whitespace-nowrap ${
                            selected ? 'text-accent' : 'text-ink-faint'
                          }`}
                        >
                          {selected ? (
                            <span className="inline-flex items-center gap-1">
                              <Check className="h-4 w-4" aria-hidden="true" /> Selected
                            </span>
                          ) : (
                            'Select'
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Melody only simplification toggle */}
            {selectedTrack && selectedTrack.chordCount > 0 && (
              <div className="rounded-xl border border-parchment-edge bg-parchment-soft p-4 flex items-start justify-between gap-4">
                <div>
                  <label htmlFor="melody-only-toggle" className="font-semibold text-ink cursor-pointer">
                    Melody Only (Recommended)
                  </label>
                  <p className="mt-1 text-sm text-ink-muted">
                    This part has {selectedTrack.chordCount} chords (2+ keys together). Keeping only the highest note turns it into an approachable single-note melody that works best with a real piano microphone.
                  </p>
                </div>
                <input
                  id="melody-only-toggle"
                  type="checkbox"
                  checked={draft.melodyOnly}
                  onChange={(e) => setDraft({ ...draft, melodyOnly: e.target.checked })}
                  className="mt-1 h-6 w-6 accent-[#b4650e] cursor-pointer shrink-0"
                />
              </div>
            )}

            {/* Friendly range summary warning */}
            {selectedTrack && (wideSpan || lowNote) && (
              <div className="rounded-xl border border-accent/35 bg-accent-soft/55 p-4 text-sm text-ink flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-accent shrink-0 mt-0.5" aria-hidden="true" />
                <p>
                  This part spans{' '}
                  <strong className="tabular-nums">
                    {getNoteInfo(selectedTrack.minMidi).fullName} to{' '}
                    {getNoteInfo(selectedTrack.maxMidi).fullName}
                  </strong>
                  . Parlor Piano will automatically widen the keyboard and add the bass staff if needed.
                </p>
              </div>
            )}

            {/* First few notes preview */}
            {selectedTrack && (
              <div className="pt-2">
                <h2 className="text-sm font-semibold text-ink mb-2">
                  Opening notes preview ({selectedTrack.steps.length} total steps)
                </h2>
                <p className="font-sans text-base font-semibold tracking-wide text-ink-muted">
                  {selectedTrack.steps
                    .slice(0, 14)
                    .map((step) => {
                      const pitches = draft.melodyOnly
                        ? [Math.max(...step.pitches)]
                        : step.pitches;
                      return pitches.map((p) => getNoteInfo(p).label).join('+');
                    })
                    .join('  ·  ')}
                  {selectedTrack.steps.length > 14 ? '  …' : ''}
                </p>
              </div>
            )}

            {/* Action bar */}
            <div className="pt-4 border-t border-parchment-edge flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-2 min-h-[48px] px-6 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-parchment text-base font-semibold transition-colors cursor-pointer"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                Save & Practice Now
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraft(null);
                  setError(null);
                }}
                className="min-h-[48px] px-5 py-2.5 rounded-xl border border-parchment-edge bg-parchment hover:bg-parchment-soft text-sm font-medium text-ink transition-colors cursor-pointer"
              >
                Choose Another File
              </button>
              <button
                type="button"
                onClick={onCancel}
                className="min-h-[48px] px-4 py-2.5 text-sm font-medium text-ink-muted hover:text-ink transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
