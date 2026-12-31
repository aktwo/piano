import { useEffect, useMemo, useRef } from 'react';
import type { Song } from '../types';
import {
  BASS_BOTTOM_STEP,
  TREBLE_BOTTOM_STEP,
  getNoteInfo,
  midiToDiatonicStep,
  needsBassClef,
} from '../utils/music';

interface SheetMusicProps {
  song: Song;
  currentStepIndex: number;
  completedSong: boolean;
  showLetters: boolean;
  showLyrics: boolean;
  showFingers: boolean;
  largeNotes: boolean;
  lastMissStepIndex: number | null;
  onJumpToStep: (index: number) => void;
}

interface PositionedStep {
  index: number;
  x: number;
  measureNumber: number;
  barlineBeforeX: number | null;
  isNewMeasure: boolean;
}

const TREBLE_CLEF_PATH =
  'M13.5 34.5c-4.2 0-7.3-2.9-7.3-6.8 0-3.2 2.2-5.7 5.2-6.1 2.7-.3 4.8 1.5 5.1 4 .2 1.8-.8 3.6-2.5 4.2 1.2 1.1 3.1 1.4 4.6.5 2.4-1.4 2.7-4.8 1.9-7.4l-4.7-15.6c-1.8 1.4-3.7 3.7-3.7 6.8 0 2.7 1.3 5 3.1 6.7m1.2 20.3c1.6 3.7 3.8 5.2 6.4 4.8 2.4-.4 3.9-2.5 3.5-4.8-.3-1.9-1.7-3.4-3.5-3.6-2.4-.3-4.6 1.2-5.4 3.6m1.8-38.4C14.8 10.6 16.5 5 18.8 2.2c.9-1.1 2.4-.8 2.7.5 1.1 4.8-.5 11.4-4.7 15.6l4.6 15.2c4.4.8 7.5 4.7 7.1 9.2-.4 4.8-4.5 8.5-9.4 8.5-1.1 0-2.1-.2-3-.5l1.6 5.6c1 3.6-.8 7.3-4.3 8.1-3.1.7-6.1-1.3-6.6-4.4-.4-2.5 1.4-4.8 3.9-5.1 1.8-.2 3.4.8 4.1 2.3';

export function SheetMusic({
  song,
  currentStepIndex,
  completedSong,
  showLetters,
  showLyrics,
  showFingers,
  largeNotes,
  lastMissStepIndex,
  onJumpToStep,
}: SheetMusicProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const grandStaff = useMemo(() => needsBassClef(song), [song]);

  // Balanced default scale so the large piano keyboard stays front and center; Large Notes expands the staff when toggled
  const lineGap = largeNotes ? 18 : 13;
  const halfStep = lineGap / 2;
  const stepSpacingBase = largeNotes ? 84 : 64;
  const clefAreaWidth = largeNotes ? 118 : 94;
  const topPadding = showFingers ? (largeNotes ? 66 : 56) : largeNotes ? 48 : 40;
  const trebleTopY = topPadding;
  const trebleBottomY = trebleTopY + lineGap * 4;
  const bassTopY = trebleBottomY + lineGap * 4.4;
  const bassBottomY = bassTopY + lineGap * 4;
  const staffBottomY = grandStaff ? bassBottomY : trebleBottomY;

  const lettersY = staffBottomY + (grandStaff ? 38 : 44) + (largeNotes ? 8 : 0);
  const lyricsY = lettersY + (showLetters ? (largeNotes ? 34 : 28) : 0);
  const svgHeight =
    (showLyrics ? lyricsY + 26 : showLetters ? lettersY + 26 : staffBottomY + 46);

  const layout = useMemo(() => {
    const beatsPerMeasure = song.timeSignature.beatsPerMeasure || 4;
    const positions: PositionedStep[] = [];
    const barlines: Array<{ x: number; measureNumber: number }> = [];

    let x = clefAreaWidth + 26;
    let currentMeasure = 1;
    let lastBarMeasure = 1;

    song.steps.forEach((step, index) => {
      const measureNum = Math.floor(step.startBeat / beatsPerMeasure + 0.001) + 1;
      let barlineBeforeX: number | null = null;
      const isNewMeasure = index > 0 && measureNum > lastBarMeasure;

      if (isNewMeasure) {
        barlineBeforeX = x - stepSpacingBase * 0.42;
        barlines.push({ x: barlineBeforeX, measureNumber: measureNum });
        x += largeNotes ? 20 : 16;
        lastBarMeasure = measureNum;
      } else if (index === 0) {
        barlines.push({ x: clefAreaWidth - 4, measureNumber: 1 });
      }

      positions.push({
        index,
        x,
        measureNumber: measureNum,
        barlineBeforeX,
        isNewMeasure,
      });

      const durFactor =
        step.durationBeats >= 3 ? 1.48 : step.durationBeats >= 2 ? 1.24 : step.durationBeats <= 0.5 ? 0.88 : 1;
      x += Math.round(stepSpacingBase * durFactor);
      currentMeasure = measureNum;
    });

    const totalWidth = Math.max(640, x + 56);
    const endBarX = x - stepSpacingBase * 0.2;
    return { positions, barlines, totalWidth, endBarX, measureCount: currentMeasure };
  }, [song, clefAreaWidth, stepSpacingBase, largeNotes]);

  // Smoothly auto-scroll so active note stays around 32% from left edge
  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    const target = layout.positions[Math.min(currentStepIndex, layout.positions.length - 1)];
    if (!target) return;

    const viewWidth = container.clientWidth;
    const desiredLeft = Math.max(0, target.x - viewWidth * 0.34);
    container.scrollTo({
      left: desiredLeft,
      behavior: 'smooth',
    });
  }, [currentStepIndex, layout.positions, song.id]);

  function pitchToStaffInfo(midi: number): { y: number; staff: 'treble' | 'bass'; diatonicFromBottom: number } {
    const diatonic = midiToDiatonicStep(midi);
    const useBass = grandStaff && midi < 60;
    if (useBass) {
      const fromBottom = diatonic - BASS_BOTTOM_STEP;
      return { y: bassBottomY - fromBottom * halfStep, staff: 'bass', diatonicFromBottom: fromBottom };
    }
    const fromBottom = diatonic - TREBLE_BOTTOM_STEP;
    return { y: trebleBottomY - fromBottom * halfStep, staff: 'treble', diatonicFromBottom: fromBottom };
  }

  function getLedgerLines(staff: 'treble' | 'bass', diatonicFromBottom: number): number[] {
    const baseBottomY = staff === 'treble' ? trebleBottomY : bassBottomY;
    const lines: number[] = [];
    if (diatonicFromBottom <= -2) {
      for (let d = -2; d >= diatonicFromBottom; d -= 2) {
        lines.push(baseBottomY - d * halfStep);
      }
    } else if (diatonicFromBottom >= 10) {
      for (let d = 10; d <= diatonicFromBottom; d += 2) {
        lines.push(baseBottomY - d * halfStep);
      }
    }
    return lines;
  }

  const rx = largeNotes ? 10 : 7.6;
  const ry = largeNotes ? 7.2 : 5.5;

  return (
    <div
      ref={scrollRef}
      className="sheet-scroll relative w-full overflow-x-auto overflow-y-hidden rounded-xl border border-parchment-edge parchment-surface shadow-inner"
      role="region"
      aria-label={`Sheet music for ${song.title}. Tap any note to jump to it.`}
    >
      <svg
        width={layout.totalWidth}
        height={svgHeight}
        viewBox={`0 0 ${layout.totalWidth} ${svgHeight}`}
        className="block select-none"
      >
        {/* Soft horizontal paper rule accents for active target area */}
        {!completedSong && layout.positions[currentStepIndex] && (
          <g>
            <rect
              x={layout.positions[currentStepIndex].x - (largeNotes ? 30 : 24)}
              y={6}
              width={largeNotes ? 60 : 48}
              height={svgHeight - 12}
              rx={10}
              fill="#fdecc8"
              fillOpacity={0.8}
              stroke="#d99a43"
              strokeWidth={1.35}
              strokeOpacity={0.68}
            />
            {/* Downward brass pointer cue — never color-only */}
            <polygon
              points={`${layout.positions[currentStepIndex].x - 7},13 ${layout.positions[currentStepIndex].x + 7},13 ${layout.positions[currentStepIndex].x},23`}
              fill="#b4650e"
            />
          </g>
        )}

        {/* Treble staff lines */}
        {[0, 1, 2, 3, 4].map((lineIdx) => {
          const y = trebleTopY + lineIdx * lineGap;
          return (
            <line
              key={`tr-${lineIdx}`}
              x1={18}
              y1={y}
              x2={layout.endBarX + 8}
              y2={y}
              stroke="#5c4634"
              strokeWidth={1.15}
              strokeOpacity={0.65}
            />
          );
        })}

        {/* Bass staff lines (shown only when imported song goes below A3) */}
        {grandStaff &&
          [0, 1, 2, 3, 4].map((lineIdx) => {
            const y = bassTopY + lineIdx * lineGap;
            return (
              <line
                key={`bs-${lineIdx}`}
                x1={18}
                y1={y}
                x2={layout.endBarX + 8}
                y2={y}
                stroke="#5c4634"
                strokeWidth={1.15}
                strokeOpacity={0.65}
              />
            );
          })}

        {/* Left grand staff bracket */}
        <line
          x1={18}
          y1={trebleTopY}
          x2={18}
          y2={grandStaff ? bassBottomY : trebleBottomY}
          stroke="#2b1e14"
          strokeWidth={grandStaff ? 2.5 : 1.8}
        />

        {/* Treble clef */}
        <g
          transform={`translate(22, ${trebleTopY - lineGap * 1.12}) scale(${(lineGap / 13) * 0.96})`}
          fill="none"
          stroke="#2b1e14"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d={TREBLE_CLEF_PATH} />
        </g>

        {/* Bass clef */}
        {grandStaff && (
          <g transform={`translate(25, ${bassTopY})`} fill="#2b1e14">
            <circle cx={9} cy={lineGap * 0.95} r={largeNotes ? 4.4 : 3.8} />
            <path
              d={`M 9 ${lineGap * 0.95} C 16 ${lineGap * -0.15}, 27 ${lineGap * 0.3}, 27 ${lineGap * 1.45} C 27 ${lineGap * 2.6}, 18 ${lineGap * 3.55}, 9 ${lineGap * 3.95}`}
              fill="none"
              stroke="#2b1e14"
              strokeWidth={largeNotes ? 3.2 : 2.7}
              strokeLinecap="round"
            />
            <circle cx={33} cy={lineGap * 0.5} r={2.3} />
            <circle cx={33} cy={lineGap * 1.5} r={2.3} />
          </g>
        )}

        {/* Time signature */}
        <g
          fontFamily="Fraunces, Georgia, serif"
          fontWeight={700}
          fill="#2b1e14"
          textAnchor="middle"
          fontSize={largeNotes ? 26 : 22}
        >
          <text x={clefAreaWidth - 26} y={trebleTopY + lineGap * 1.75}>
            {song.timeSignature.beatsPerMeasure}
          </text>
          <text x={clefAreaWidth - 26} y={trebleTopY + lineGap * 3.6}>
            {song.timeSignature.beatType}
          </text>
          {grandStaff && (
            <>
              <text x={clefAreaWidth - 26} y={bassTopY + lineGap * 1.75}>
                {song.timeSignature.beatsPerMeasure}
              </text>
              <text x={clefAreaWidth - 26} y={bassTopY + lineGap * 3.6}>
                {song.timeSignature.beatType}
              </text>
            </>
          )}
        </g>

        {/* Barlines & subtle measure numbers */}
        {layout.barlines.map((bar) => (
          <g key={`bar-${bar.measureNumber}`}>
            <line
              x1={bar.x}
              y1={trebleTopY}
              x2={bar.x}
              y2={grandStaff ? bassBottomY : trebleBottomY}
              stroke="#4b3526"
              strokeWidth={1.15}
              strokeOpacity={0.55}
            />
            <text
              x={bar.x + 6}
              y={trebleTopY - (showFingers ? 22 : 12)}
              fontSize={11}
              fontWeight={600}
              fill="#8a7259"
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {bar.measureNumber}
            </text>
          </g>
        ))}

        {/* Ending double barline */}
        <g>
          <line
            x1={layout.endBarX}
            y1={trebleTopY}
            x2={layout.endBarX}
            y2={grandStaff ? bassBottomY : trebleBottomY}
            stroke="#2b1e14"
            strokeWidth={1.2}
          />
          <line
            x1={layout.endBarX + 7}
            y1={trebleTopY}
            x2={layout.endBarX + 7}
            y2={grandStaff ? bassBottomY : trebleBottomY}
            stroke="#2b1e14"
            strokeWidth={3.5}
          />
        </g>

        {/* Note columns */}
        {song.steps.map((step, index) => {
          const pos = layout.positions[index];
          const isCurrent = !completedSong && index === currentStepIndex;
          const isPast = completedSong || index < currentStepIndex;
          const isMiss = isCurrent && lastMissStepIndex === index;

          const noteColor = isMiss
            ? '#a83e2e'
            : isCurrent
              ? '#b4650e'
              : isPast
                ? '#286640'
                : '#2b1e14';

          const isHollow = step.durationBeats >= 1.75;
          const isWhole = step.durationBeats >= 3.5;
          const isDotted = Math.abs(step.durationBeats - 1.5) < 0.05 || Math.abs(step.durationBeats - 3) < 0.05;
          const isEighth = step.durationBeats <= 0.6;

          const infos = step.pitches.map((p) => ({
            midi: p,
            info: getNoteInfo(p),
            ...pitchToStaffInfo(p),
          }));

          // Calculate stem direction using average pitch distance from middle line
          const trebleNotes = infos.filter((i) => i.staff === 'treble');
          const bassNotes = infos.filter((i) => i.staff === 'bass');

          const renderStemGroup = (group: typeof infos, keyPrefix: string) => {
            if (group.length === 0 || isWhole) return null;
            const ys = group.map((g) => g.y);
            const minY = Math.min(...ys);
            const maxY = Math.max(...ys);
            const avgDiatonic = group.reduce((acc, g) => acc + g.diatonicFromBottom, 0) / group.length;
            const stemUp = avgDiatonic < 4;
            const stemLength = lineGap * 3.15;
            const stemX = stemUp ? pos.x + rx - 1 : pos.x - rx + 1;
            const stemStartY = stemUp ? maxY - 1 : minY + 1;
            const stemEndY = stemUp ? minY - stemLength : maxY + stemLength;

            return (
              <g key={`${keyPrefix}-stem`}>
                <line
                  x1={stemX}
                  y1={stemStartY}
                  x2={stemX}
                  y2={stemEndY}
                  stroke={noteColor}
                  strokeWidth={isCurrent ? 2.4 : 1.9}
                  strokeLinecap="round"
                />
                {isEighth && (
                  <path
                    d={
                      stemUp
                        ? `M ${stemX} ${stemEndY} Q ${stemX + 12} ${stemEndY + 6} ${stemX + 9} ${stemEndY + 19}`
                        : `M ${stemX} ${stemEndY} Q ${stemX + 12} ${stemEndY - 6} ${stemX + 9} ${stemEndY - 19}`
                    }
                    fill="none"
                    stroke={noteColor}
                    strokeWidth={2.2}
                    strokeLinecap="round"
                  />
                )}
              </g>
            );
          };

          const letterLabel =
            step.pitches.length === 1
              ? getNoteInfo(step.pitches[0]).label
              : step.pitches.length === 2
                ? step.pitches.map((p) => getNoteInfo(p).label).join('/')
                : `${getNoteInfo(step.pitches[step.pitches.length - 1]).label}+`;

          return (
            <g
              key={`step-${index}`}
              onClick={() => onJumpToStep(index)}
              className="cursor-pointer group"
              role="button"
              tabIndex={0}
              aria-label={`Note ${index + 1}: ${letterLabel}${step.lyric ? `, lyric ${step.lyric}` : ''}`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onJumpToStep(index);
                }
              }}
            >
              {/* Generous invisible hit column for easy iPad tapping */}
              <rect
                x={pos.x - stepSpacingBase * 0.44}
                y={0}
                width={stepSpacingBase * 0.88}
                height={svgHeight}
                fill="transparent"
              />

              {/* Subtle check dot above completed noteheads so progress is never hue-only */}
              {isPast && !completedSong && (
                <path
                  d={`M ${pos.x - 4} ${trebleTopY - 10} l 2.8 3 l 5.2 -6`}
                  fill="none"
                  stroke="#286640"
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={0.75}
                />
              )}

              {/* Suggested finger number */}
              {showFingers && step.finger && (
                <g>
                  {isCurrent && (
                    <circle
                      cx={pos.x}
                      cy={trebleTopY - (largeNotes ? 26 : 22)}
                      r={largeNotes ? 10.5 : 9}
                      fill="#b4650e"
                    />
                  )}
                  <text
                    x={pos.x}
                    y={trebleTopY - (largeNotes ? 21 : 17.5)}
                    textAnchor="middle"
                    fontSize={largeNotes ? 14.5 : 12.5}
                    fontWeight={700}
                    fill={isCurrent ? '#fbf6ec' : '#7b624b'}
                  >
                    {step.finger}
                  </text>
                </g>
              )}

              {/* Ledger lines */}
              {infos.map((n) =>
                getLedgerLines(n.staff, n.diatonicFromBottom).map((ly) => (
                  <line
                    key={`ldg-${index}-${n.midi}-${ly}`}
                    x1={pos.x - rx - 6}
                    y1={ly}
                    x2={pos.x + rx + 6}
                    y2={ly}
                    stroke="#5c4634"
                    strokeWidth={1.25}
                  />
                ))
              )}

              {/* Stems & eighth-note flags */}
              {renderStemGroup(trebleNotes, `t-${index}`)}
              {renderStemGroup(bassNotes, `b-${index}`)}

              {/* Noteheads + accidentals + dots */}
              {infos.map((n) => (
                <g key={`nh-${index}-${n.midi}`}>
                  {n.info.accidental === '#' && (
                    <text
                      x={pos.x - rx - 9}
                      y={n.y + 5}
                      textAnchor="middle"
                      fontSize={largeNotes ? 19 : 15}
                      fontWeight={700}
                      fill={noteColor}
                    >
                      ♯
                    </text>
                  )}
                  <ellipse
                    cx={pos.x}
                    cy={n.y}
                    rx={rx}
                    ry={ry}
                    transform={isWhole ? undefined : `rotate(-18 ${pos.x} ${n.y})`}
                    fill={isHollow ? (isCurrent ? '#fdecc8' : '#fbf6ec') : noteColor}
                    stroke={noteColor}
                    strokeWidth={isHollow ? (isCurrent ? 2.9 : 2.3) : isCurrent ? 1.5 : 0}
                  />
                  {isDotted && (
                    <circle
                      cx={pos.x + rx + 6}
                      cy={n.y - (n.diatonicFromBottom % 2 === 0 ? 3 : 0)}
                      r={largeNotes ? 3 : 2.4}
                      fill={noteColor}
                    />
                  )}
                </g>
              ))}

              {/* Large easy-to-read letter note underneath */}
              {showLetters && (
                <g>
                  {isCurrent && (
                    <rect
                      x={pos.x - (letterLabel.length > 2 ? 22 : largeNotes ? 19 : 16)}
                      y={lettersY - (largeNotes ? 20 : 16)}
                      width={letterLabel.length > 2 ? 44 : largeNotes ? 38 : 32}
                      height={largeNotes ? 28 : 22}
                      rx={6}
                      fill="#b4650e"
                    />
                  )}
                  <text
                    x={pos.x}
                    y={lettersY}
                    textAnchor="middle"
                    fontSize={largeNotes ? (letterLabel.length > 2 ? 14 : 19) : letterLabel.length > 2 ? 12 : 15}
                    fontWeight={700}
                    fill={isCurrent ? '#fbf6ec' : isPast ? '#286640' : '#2b1e14'}
                  >
                    {letterLabel}
                  </text>
                </g>
              )}

              {/* Optional lyric syllable */}
              {showLyrics && step.lyric && (
                <text
                  x={pos.x}
                  y={lyricsY}
                  textAnchor="middle"
                  fontSize={largeNotes ? 16 : 13.5}
                  fontWeight={isCurrent ? 700 : 500}
                  fill={isCurrent ? '#2b1e14' : '#6b5642'}
                >
                  {step.lyric}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
