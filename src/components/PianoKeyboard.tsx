import { useMemo, useRef, useState } from 'react';
import { getNoteInfo, isBlackKey, MIDDLE_C_MIDI } from '../utils/music';

interface PianoKeyboardProps {
  startMidi: number;
  endMidi: number;
  targetMidis: number[];
  targetFinger?: number | null;
  showFingers: boolean;
  matchedMidis: number[];
  hintMidis: number[];
  showKeyLabels: boolean;
  compact: boolean;
  demoActiveMidis: number[];
  onKeyDown: (midi: number) => void;
  onKeyUp: (midi: number) => void;
}

const SHORT_FINGER_NAMES: Record<number, string> = {
  1: 'Thumb',
  2: 'Index',
  3: 'Middle',
  4: 'Ring',
  5: 'Pinky',
};

interface WhiteKeyEntry {
  midi: number;
  leftIndex: number;
}

interface BlackKeyEntry {
  midi: number;
  /** Positioned relative to the white key immediately to its left. */
  afterWhiteIndex: number;
}

export function PianoKeyboard({
  startMidi,
  endMidi,
  targetMidis,
  targetFinger,
  showFingers,
  matchedMidis,
  hintMidis,
  showKeyLabels,
  compact,
  demoActiveMidis,
  onKeyDown,
  onKeyUp,
}: PianoKeyboardProps) {
  const [pressedMidis, setPressedMidis] = useState<Set<number>>(new Set());
  const pointerToMidiRef = useRef<Map<number, number>>(new Map());

  const { whites, blacks } = useMemo(() => {
    const w: WhiteKeyEntry[] = [];
    const b: BlackKeyEntry[] = [];
    for (let midi = startMidi; midi <= endMidi; midi++) {
      if (isBlackKey(midi)) {
        b.push({ midi, afterWhiteIndex: w.length - 1 });
      } else {
        w.push({ midi, leftIndex: w.length });
      }
    }
    return { whites: w, blacks: b };
  }, [startMidi, endMidi]);

  const targetSet = useMemo(() => new Set(targetMidis), [targetMidis]);
  const matchedSet = useMemo(() => new Set(matchedMidis), [matchedMidis]);
  const hintSet = useMemo(() => new Set(hintMidis), [hintMidis]);
  const demoSet = useMemo(() => new Set(demoActiveMidis), [demoActiveMidis]);

  function handlePointerDown(midi: number, e: React.PointerEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if unsupported
    }
    pointerToMidiRef.current.set(e.pointerId, midi);
    setPressedMidis((prev) => {
      const next = new Set(prev);
      next.add(midi);
      return next;
    });
    onKeyDown(midi);
  }

  function releasePointer(e: React.PointerEvent<HTMLButtonElement>) {
    const midi = pointerToMidiRef.current.get(e.pointerId);
    if (midi === undefined) return;
    pointerToMidiRef.current.delete(e.pointerId);
    setPressedMidis((prev) => {
      const next = new Set(prev);
      next.delete(midi);
      return next;
    });
    onKeyUp(midi);
  }

  const whiteCount = whites.length;
  const whiteWidthPercent = 100 / Math.max(1, whiteCount);
  const blackWidthPercent = whiteWidthPercent * 0.62;

  return (
    <div className="wood-rail rounded-2xl p-2 sm:p-3 shadow-2xl border border-wood-line">
      {/* Classic upright piano burgundy felt strip */}
      <div className="h-1.5 w-full rounded-t-sm bg-felt mb-1.5 shadow-inner" aria-hidden="true" />

      <div
        className={`relative w-full select-none overflow-hidden rounded-b-lg bg-[#1c130d] ${
          compact ? 'h-[190px] sm:h-[220px]' : 'h-[260px] sm:h-[320px] lg:h-[360px]'
        }`}
        role="group"
        aria-label="Piano keyboard"
      >
        {/* White keys */}
        <div className="flex h-full w-full">
          {whites.map(({ midi }) => {
            const info = getNoteInfo(midi);
            const isMiddleC = midi === MIDDLE_C_MIDI;
            const isTarget = targetSet.has(midi);
            const isMatched = matchedSet.has(midi);
            const isHint = hintSet.has(midi);
            const isPressed = pressedMidis.has(midi) || demoSet.has(midi);

            let keyClass = 'ivory-key';
            if (isHint) keyClass = 'ivory-key ivory-key-hint';
            else if (isMatched) keyClass = 'ivory-key ivory-key-success';
            else if (isTarget && isPressed) keyClass = 'ivory-key ivory-key-success';
            else if (isPressed) keyClass = 'ivory-key ivory-key-active';
            else if (isTarget) keyClass = 'ivory-key ivory-key-target';

            return (
              <button
                key={midi}
                type="button"
                onPointerDown={(e) => handlePointerDown(midi, e)}
                onPointerUp={releasePointer}
                onPointerCancel={releasePointer}
                aria-label={`${info.fullName}${isMiddleC ? ' Middle C' : ''}${isTarget ? ` — next note to play${showFingers && targetFinger ? `, suggested finger ${targetFinger} (${SHORT_FINGER_NAMES[targetFinger] || ''})` : ''}` : ''}`}
                className={`${keyClass} relative flex-1 h-full border-r border-[#c8b8a1] last:border-r-0 rounded-b-md flex flex-col justify-end items-center pb-3 sm:pb-4 transition-transform duration-75 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:z-10 cursor-pointer`}
              >
                {isTarget && (
                  <div className="mb-2 sm:mb-3 flex flex-col items-center gap-1 leading-none">
                    {showFingers && targetFinger ? (
                      <>
                        <span
                          className={`inline-flex items-center justify-center rounded-full bg-accent text-parchment font-bold shadow-md ${
                            compact
                              ? 'h-8 w-8 sm:h-9 sm:w-9 text-base sm:text-lg'
                              : whiteCount > 18
                                ? 'h-8 w-8 text-base'
                                : 'h-11 w-11 sm:h-12 sm:w-12 text-xl sm:text-2xl'
                          }`}
                        >
                          {targetFinger}
                        </span>
                        {SHORT_FINGER_NAMES[targetFinger] && whiteCount <= 18 && (
                          <span className="text-[11px] sm:text-xs font-bold text-accent-hover leading-tight whitespace-nowrap">
                            {SHORT_FINGER_NAMES[targetFinger]}
                          </span>
                        )}
                      </>
                    ) : (
                      <span
                        className={`inline-flex items-center justify-center rounded-full bg-accent text-parchment font-bold leading-none ${
                          compact ? 'h-6 px-2 text-xs' : 'h-7 px-2.5 text-xs'
                        }`}
                      >
                        Play
                      </span>
                    )}
                  </div>
                )}
                {isMatched && !isTarget && (
                  <span className="mb-2 text-sm font-bold text-success leading-none" aria-hidden="true">
                    ✓
                  </span>
                )}
                {showKeyLabels && (
                  <div className="flex flex-col items-center leading-none">
                    <span
                      className={`font-bold ${
                        whiteCount > 18 ? 'text-sm sm:text-lg' : 'text-lg sm:text-2xl lg:text-3xl'
                      } ${isTarget ? 'text-accent-hover' : isMiddleC ? 'text-felt' : 'text-ink'}`}
                    >
                      {info.label}
                    </span>
                    {isMiddleC && (
                      <span className="mt-1 text-[10px] sm:text-xs font-bold text-felt tracking-tight whitespace-nowrap">
                        Mid C
                      </span>
                    )}
                    {!isMiddleC && info.label === 'C' && (
                      <span className="mt-1 text-[10px] sm:text-xs font-medium text-ink-faint tabular-nums">
                        C{info.octave}
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Black keys positioned accurately above white key seams */}
        {blacks.map(({ midi, afterWhiteIndex }) => {
          const info = getNoteInfo(midi);
          const isTarget = targetSet.has(midi);
          const isMatched = matchedSet.has(midi);
          const isHint = hintSet.has(midi);
          const isPressed = pressedMidis.has(midi) || demoSet.has(midi);

          let keyClass = 'ebony-key';
          if (isHint) keyClass = 'ebony-key ebony-key-hint';
          else if (isMatched) keyClass = 'ebony-key ebony-key-success';
          else if (isTarget && isPressed) keyClass = 'ebony-key ebony-key-success';
          else if (isPressed) keyClass = 'ebony-key ebony-key-active';
          else if (isTarget) keyClass = 'ebony-key ebony-key-target';

          const leftPercent = (afterWhiteIndex + 1) * whiteWidthPercent - blackWidthPercent / 2;

          return (
            <button
              key={midi}
              type="button"
              onPointerDown={(e) => handlePointerDown(midi, e)}
              onPointerUp={releasePointer}
              onPointerCancel={releasePointer}
              style={{
                left: `${leftPercent}%`,
                width: `${blackWidthPercent}%`,
              }}
              aria-label={`${info.fullName}${isTarget ? ` — next note to play${showFingers && targetFinger ? `, suggested finger ${targetFinger}` : ''}` : ''}`}
              className={`${keyClass} absolute top-0 z-10 h-[58%] rounded-b-md flex flex-col justify-end items-center pb-2 sm:pb-3 transition-transform duration-75 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-soft cursor-pointer`}
            >
              {isTarget && (
                showFingers && targetFinger ? (
                  <span
                    className={`mb-1.5 inline-flex items-center justify-center rounded-full bg-accent-soft text-accent-hover font-bold leading-none shadow-sm ${
                      compact ? 'h-6 w-6 text-xs' : 'h-8 w-8 text-base'
                    }`}
                  >
                    {targetFinger}
                  </span>
                ) : (
                  <span className="mb-1.5 text-xs font-bold text-accent-soft leading-none" aria-hidden="true">
                    ↓
                  </span>
                )
              )}
              {(showKeyLabels && (isTarget || whiteCount <= 16)) && (
                <span className="text-[11px] sm:text-sm font-semibold text-parchment/90 leading-none">
                  {info.label}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
