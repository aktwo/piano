interface GuideViewProps {
  onStartPractice: () => void;
}

export function GuideView({ onStartPractice }: GuideViewProps) {
  return (
    <section className="mx-auto w-full max-w-4xl px-4 sm:px-6 py-8">
      <div className="parchment-surface rounded-2xl border border-parchment-edge p-6 sm:p-8 shadow-xl text-ink space-y-8">
        <div className="pb-6 border-b border-parchment-edge">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
            Getting Started at the Piano
          </h1>
          <p className="mt-2 text-base text-ink-muted max-w-2xl leading-relaxed">
            No sheet music experience needed. Parlor Piano connects every note on the page to a plain letter name and the exact key to press.
          </p>
        </div>

        {/* Finding Middle C */}
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink">
            1. Find Middle C on your piano
          </h2>
          <p className="mt-2 text-base text-ink-muted leading-relaxed">
            Look near the center of the keyboard (usually right under the brand name on a real piano). Find a group of <strong className="text-ink">two black keys</strong>—the white key sitting immediately to the left of that pair is <strong className="text-felt">Middle C (C4)</strong>.
          </p>

          {/* Clean inline SVG Middle C finder diagram */}
          <div className="mt-4 rounded-xl border border-parchment-edge bg-parchment-soft p-5 flex justify-center">
            <svg viewBox="0 0 350 110" className="w-full max-w-md h-auto" aria-label="Diagram showing Middle C immediately left of the group of two black keys">
              {['C', 'D', 'E', 'F', 'G', 'A', 'B'].map((letter, idx) => {
                const isC = idx === 0;
                return (
                  <g key={letter}>
                    <rect
                      x={idx * 50}
                      y={6}
                      width={48}
                      height={96}
                      rx={5}
                      fill={isC ? '#fdecc8' : '#fffdf9'}
                      stroke={isC ? '#b4650e' : '#bfa888'}
                      strokeWidth={isC ? 2.5 : 1.5}
                    />
                    <text
                      x={idx * 50 + 24}
                      y={88}
                      textAnchor="middle"
                      fontSize={16}
                      fontWeight={700}
                      fill={isC ? '#b4650e' : '#2b1e14'}
                    >
                      {letter}
                    </text>
                  </g>
                );
              })}
              {/* Pair of 2 black keys */}
              <rect x={33} y={6} width={32} height={58} rx={4} fill="#231b17" />
              <rect x={85} y={6} width={32} height={58} rx={4} fill="#231b17" />
              {/* Group of 3 black keys */}
              <rect x={183} y={6} width={32} height={58} rx={4} fill="#231b17" />
              <rect x={234} y={6} width={32} height={58} rx={4} fill="#231b17" />
              <rect x={285} y={6} width={32} height={58} rx={4} fill="#231b17" />
              <text x={75} y={24} textAnchor="middle" fontSize={10} fontWeight={600} fill="#fbf6ec">
                Pair of 2
              </text>
            </svg>
          </div>
        </div>

        {/* Reading the cues */}
        <div className="pt-6 border-t border-parchment-edge">
          <h2 className="font-display text-2xl font-semibold text-ink">
            2. Follow the amber highlight
          </h2>
          <div className="mt-3 grid gap-5 sm:grid-cols-3 text-sm sm:text-base text-ink-muted leading-relaxed">
            <div>
              <p className="font-semibold text-accent">Amber note · Play next</p>
              <p className="mt-1">
                The highlighted note with a downward pointer is the key Parlor Piano is patiently waiting for.
              </p>
            </div>
            <div>
              <p className="font-semibold text-success">Green check · Played</p>
              <p className="mt-1">
                Once you play the matching key, it turns green with a small check and the sheet scrolls gently ahead.
              </p>
            </div>
            <div>
              <p className="font-semibold text-hint">Soft red · Try again</p>
              <p className="mt-1">
                No buzzers or lost progress. You’ll simply see a calm reminder showing which key to try next.
              </p>
            </div>
          </div>
        </div>

        {/* Real Piano Setup */}
        <div className="pt-6 border-t border-parchment-edge">
          <h2 className="font-display text-2xl font-semibold text-ink">
            3. Playing on a real piano with an iPad
          </h2>
          <ul className="mt-3 space-y-2.5 text-sm sm:text-base text-ink-muted leading-relaxed list-disc pl-5">
            <li>
              Rest the iPad on the piano’s music desk and switch the toolbar to <strong className="text-ink">Real Piano Mic</strong>. Allow microphone access when Safari asks.
            </li>
            <li>
              Keep your foot off the sustain (right) pedal while practicing so each note rings cleanly and repeated notes like <strong className="text-ink">C → C</strong> register clearly.
            </li>
            <li>
              Use the <strong className="text-ink">Room Sensitivity</strong> slider if the microphone seems too shy in a quiet room or reacts to talking in a lively room.
            </li>
            <li>
              Tap <strong className="text-ink">Listen Demo</strong> anytime—Parlor Piano automatically pauses listening so it won’t trigger itself.
            </li>
            <li>
              If a very soft note is ever missed, just tap the highlighted key on screen or press <strong className="text-ink">Next Note</strong> to keep moving smoothly.
            </li>
          </ul>
        </div>

        {/* Saving & iPad Home Screen */}
        <div className="pt-6 border-t border-parchment-edge">
          <h2 className="font-display text-2xl font-semibold text-ink">
            4. Keeping progress on your iPad
          </h2>
          <p className="mt-2 text-sm sm:text-base text-ink-muted leading-relaxed">
            Every custom song, tempo choice, and practice position saves automatically in this browser. Refreshing or reopening the page brings you right back to your last note. On an iPad, tap Safari’s <strong className="text-ink">Share</strong> button and choose <strong className="text-ink">Add to Home Screen</strong> so it opens like a single book icon.
          </p>
        </div>

        <div className="pt-4 border-t border-parchment-edge">
          <button
            type="button"
            onClick={onStartPractice}
            className="min-h-[48px] px-6 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-parchment text-base font-semibold transition-colors cursor-pointer"
          >
            Back to Practice Stand
          </button>
        </div>
      </div>
    </section>
  );
}
