import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Dices, Lightbulb, Pause, Play, RotateCcw, Trash2 } from 'lucide-react';
import { ModeSwitcher, type ColorKeyItem, type StudioMode } from '../../components/ModeSwitcher.tsx';
import { QuickTipCard } from '../../components/QuickTipCard.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import { INITIAL_SPRINT_STATS, SprintScoreboard, type SprintStats } from '../../components/SprintScoreboard.tsx';
import { StoryContextCard } from '../../components/StoryContextCard.tsx';
import { useWorksheetPrint } from '../../components/worksheet/PrintWorksheetButton.tsx';
import { useClassroom, type KeypadKey } from '../../context/ClassroomContext.tsx';
import { isEditableEventTarget } from '../../utils/keyboard.ts';
import { stopSpeaking } from '../../utils/speech.ts';
import { buildCoordinatePlaneWorksheet } from './worksheet.ts';
import {
  formatPair,
  generateRandomPoint,
  getCoordinateFeedback,
  getPatternFeedback,
  getPatternNextPoint,
  PATTERN_PRESETS,
  SHAPE_PRESETS,
  type CoordPoint,
} from '../../math/coordinatePlane.ts';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { CoordinateGridSvg } from './components/CoordinateGridSvg.tsx';

type SubTab = 'plot' | 'shapes' | 'patterns';
type SpeedKey = 'slow' | 'normal' | 'fast';
const SPEED_MS: Record<SpeedKey, number> = { slow: 2300, normal: 1500, fast: 850 };

function parseTab(raw?: string): SubTab {
  if (raw === 'shapes' || raw === 'patterns' || raw === 'plot') return raw;
  return 'plot';
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'x-axis (across)', swatchClass: 'role-amber' },
  { label: 'y-axis (up)', swatchClass: 'role-indigo' },
  { label: 'Point / Shape', swatchClass: 'role-emerald' },
  { label: 'Try Again', swatchClass: 'role-rose' },
];

interface CoordinatePlaneStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

function parseMode(raw?: string): StudioMode {
  if (raw === 'explore' || raw === 'demo' || raw === 'guided' || raw === 'sprint') return raw;
  return 'explore';
}

export function CoordinatePlaneStudio({ params, updateParams }: CoordinatePlaneStudioProps) {
  const { playSound, registerKeypadHandler, setActiveSpeechText } = useClassroom();
  const { triggerPrint, triggerDownloadPdf, pdfLoading, pdfNotice, printOverlay } = useWorksheetPrint(buildCoordinatePlaneWorksheet);
  const [mode, setMode] = useState<StudioMode>(() => parseMode(params.mode));
  const [tab, setTab] = useState<SubTab>(() => parseTab(params.tab));
  const tabRef = useRef(tab);
  tabRef.current = tab;

  // Explore plot points
  const [plotted, setPlotted] = useState<CoordPoint[]>([
    { x: 2, y: 3, label: 'A' },
    { x: 6, y: 7, label: 'B' },
  ]);
  const [connectPoly, setConnectPoly] = useState(false);

  // Shapes & Patterns presets
  const [shapeIdx, setShapeIdx] = useState(0);
  const [patternIdx, setPatternIdx] = useState(0);
  const activeShape = SHAPE_PRESETS[shapeIdx];
  const activePattern = PATTERN_PRESETS[patternIdx];

  // Demo step
  const [demoStep, setDemoStep] = useState(0);
  const [demoPlaying, setDemoPlaying] = useState(false);
  const [demoSpeed, setDemoSpeed] = useState<SpeedKey>('normal');

  // Guided / Sprint target point
  const [targetPt, setTargetPt] = useState<CoordPoint>(() => generateRandomPoint());
  const [guessX, setGuessX] = useState('');
  const [guessY, setGuessY] = useState('');
  const [activeField, setActiveField] = useState<'x' | 'y'>('x');
  const [lastGuess, setLastGuess] = useState<CoordPoint | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err' | 'info'; text: string } | null>(null);
  const [solved, setSolved] = useState(false);
  const [showShapeHint, setShowShapeHint] = useState(false);
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);

  const resetChallenge = (newTarget = false) => {
    setGuessX('');
    setGuessY('');
    setLastGuess(null);
    setFeedback(null);
    setSolved(false);
    setShowShapeHint(false);
    if (newTarget) {
      if (tab === 'shapes') setShapeIdx((i) => (i + 1) % SHAPE_PRESETS.length);
      else if (tab === 'patterns') setPatternIdx((i) => (i + 1) % PATTERN_PRESETS.length);
      else setTargetPt((p) => generateRandomPoint(p));
    }
  };

  const patternSplit = getPatternNextPoint(activePattern);
  const demoMaxStep = tab === 'patterns' ? Math.max(0, activePattern.points.length - 2) : 2;
  const demoPatternPoints = activePattern.points.slice(
    0,
    Math.min(activePattern.points.length, demoStep + 2)
  );
  const patternTablePoints =
    mode === 'demo'
      ? demoPatternPoints
      : (mode === 'guided' || mode === 'sprint') && !solved
        ? patternSplit.given
        : activePattern.points;

  useEffect(() => {
    const nextTab = parseTab(params.tab);
    if (nextTab === tabRef.current) return;
    setTab(nextTab);
    setDemoPlaying(false);
    setDemoStep(0);
    setGuessX('');
    setGuessY('');
    setLastGuess(null);
    setFeedback(null);
    setSolved(false);
    setShowShapeHint(false);
  }, [params.tab]);

  useEffect(() => {
    if (mode !== 'demo' || !demoPlaying) return;
    if (demoStep >= demoMaxStep) {
      setDemoPlaying(false);
      return;
    }
    const t = window.setTimeout(() => {
      const next = Math.min(demoMaxStep, demoStep + 1);
      setDemoStep(next);
      playSound(next === demoMaxStep ? 'complete' : 'step');
    }, SPEED_MS[demoSpeed]);
    return () => window.clearTimeout(t);
  }, [mode, demoPlaying, demoStep, demoMaxStep, demoSpeed, playSound]);

  useEffect(() => {
    if (mode !== 'demo') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableEventTarget(e)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setDemoPlaying(false);
        setDemoStep((p) => Math.min(demoMaxStep, p + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setDemoPlaying(false);
        setDemoStep((p) => Math.max(0, p - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, demoMaxStep]);
  const plotStoryPt = mode === 'explore' ? plotted[plotted.length - 1] : targetPt;
  const showStoryCard =
    !(tab === 'shapes' && (mode === 'explore' || mode === 'demo')) &&
    !(tab === 'plot' && mode === 'explore' && !plotStoryPt);

  const evaluateGuess = useCallback(
    (guess: CoordPoint) => {
      const target =
        tab === 'shapes'
          ? activeShape.vertices[activeShape.missingIndex]
          : tab === 'patterns'
            ? patternSplit.target
            : targetPt;
      setLastGuess(guess);
      const ok = guess.x === target.x && guess.y === target.y;
      playSound(ok ? 'correct' : 'nudge');
      if (ok) {
        setSolved(true);
        setFeedback({ kind: 'ok', text: `Exact spot! ${formatPair(target)}.` });
        if (mode === 'sprint') {
          setSprintStats((p) => ({ score: p.score + 25, streak: p.streak + 1, attempts: p.attempts + 1, correct: p.correct + 1, solved: p.solved + 1 }));
        }
      } else {
        setFeedback({
          kind: 'err',
          text:
            tab === 'patterns'
              ? getPatternFeedback(activePattern, target, guess)
              : getCoordinateFeedback(target, guess),
        });
        if (mode === 'sprint') {
          setSprintStats((p) => ({ ...p, streak: 0, attempts: p.attempts + 1 }));
        }
      }
    },
    [tab, activeShape, activePattern, patternSplit.target, targetPt, mode, playSound]
  );

  const handleCheckInputs = useCallback(() => {
    if (solved || !guessX.trim() || !guessY.trim()) return;
    const x = Number.parseInt(guessX.trim(), 10);
    const y = Number.parseInt(guessY.trim(), 10);
    if (Number.isInteger(x) && Number.isInteger(y)) {
      evaluateGuess({ x, y });
    }
  }, [solved, guessX, guessY, evaluateGuess]);

  useEffect(() => {
    if ((mode === 'guided' || mode === 'sprint') && !solved) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') handleCheckInputs();
        else if (key === 'BACKSPACE') {
          if (activeField === 'x') setGuessX((v) => v.slice(0, -1));
          else setGuessY((v) => v.slice(0, -1));
        } else if (key === 'CLEAR') {
          if (activeField === 'x') setGuessX('');
          else setGuessY('');
        } else if (key !== '.') {
          if (activeField === 'x') setGuessX((v) => (v.length < 2 ? v + key : v));
          else setGuessY((v) => (v.length < 2 ? v + key : v));
        }
      });
      return () => registerKeypadHandler(null);
    }
    registerKeypadHandler(null);
  }, [mode, solved, activeField, handleCheckInputs, registerKeypadHandler]);

  const shapeVisibleVerts =
    mode === 'demo'
      ? demoStep === 0
        ? activeShape.vertices.slice(0, Math.max(1, activeShape.vertices.length - 1))
        : activeShape.vertices
      : mode === 'guided' || mode === 'sprint'
        ? activeShape.vertices.filter((_, idx) => idx !== activeShape.missingIndex || solved)
        : activeShape.vertices;

  // Read Aloud speech registration (priority: feedback > demoNarration > guidedPrompt > exploreSummary)
  const feedbackSpeech = mode === 'guided' || mode === 'sprint' ? (feedback?.text ?? null) : null;
  const finalShapeVert = activeShape.vertices[activeShape.vertices.length - 1];
  const demoNarration =
    mode === 'demo'
      ? tab === 'plot'
        ? demoStep === 0
          ? `Let's plot ${formatPair(targetPt)} starting at the origin (0, 0).`
          : demoStep === 1
            ? `Go RIGHT ${targetPt.x} units along the amber x-axis, then UP ${targetPt.y} units along the indigo y-axis.`
            : `Drop the point right at the intersection: ${formatPair(targetPt)}!`
        : tab === 'shapes'
          ? demoStep === 0
            ? `Step 1: Plot the first ${activeShape.vertices.length - 1} corners of the ${activeShape.name.toLowerCase()}.`
            : demoStep === 1
              ? `Step 2: Add the final corner ${finalShapeVert.label}${formatPair(finalShapeVert)}.`
              : `${activeShape.name}: Connect the corners! ${activeShape.properties}`
          : `${activePattern.label}: Showing ${demoPatternPoints.length} of ${activePattern.points.length} ordered pairs. ${activePattern.description}`
      : null;
  const guidedPrompt =
    mode === 'guided' || mode === 'sprint'
      ? tab === 'plot'
        ? `Tap the grid at ${formatPair(targetPt)}, or type the ordered pair (x, y).`
        : tab === 'shapes'
          ? `Find the missing vertex ${activeShape.vertices[activeShape.missingIndex].label}! Tap its spot on the grid.${
              mode === 'guided' && showShapeHint ? ` Hint: ${activeShape.missingHint}` : ''
            }`
          : `Predict the next ordered pair in "${activePattern.label}" (x: ${activePattern.ruleXLabel}, y: ${activePattern.ruleYLabel}).`
      : null;
  const exploreSummary =
    mode === 'explore'
      ? tab === 'plot'
        ? 'Tap any grid intersection to plot or remove a point! Always read (x, y): across first, then up.'
        : tab === 'shapes'
          ? `${activeShape.name}: ${activeShape.properties}`
          : `${activePattern.label}: ${activePattern.description}`
      : null;

  const activeSpeechText = feedbackSpeech ?? demoNarration ?? guidedPrompt ?? exploreSummary;

  useEffect(() => {
    setActiveSpeechText(activeSpeechText);
  }, [activeSpeechText, setActiveSpeechText]);

  useEffect(() => {
    return () => {
      setActiveSpeechText(null);
      stopSpeaking();
    };
  }, [setActiveSpeechText]);

  return (
    <main className="mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6">
      <ModeSwitcher
        mode={mode}
        onChange={(m) => {
          setMode(m);
          setDemoPlaying(false);
          setDemoStep(0);
          resetChallenge(false);
          updateParams({ mode: m });
        }}
        colorKey={COLOR_KEY}
        onPrintWorksheet={triggerPrint}
        onDownloadPdf={triggerDownloadPdf}
        pdfLoading={pdfLoading}
        pdfNotice={pdfNotice}
      />

      <section className="studio-card min-w-0 rounded-3xl p-3 sm:p-5">
        <div className="mb-3 grid grid-cols-3 gap-1 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1 sm:flex sm:flex-wrap sm:gap-1.5">
          {(
            [
              { id: 'plot', label: 'Plot & Read (x, y)', short: 'Plot (x, y)' },
              { id: 'shapes', label: '2D Shapes', short: 'Shapes' },
              { id: 'patterns', label: 'Number Patterns', short: 'Patterns' },
            ] as Array<{ id: SubTab; label: string; short: string }>
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                playSound('click');
                setTab(item.id);
                setDemoPlaying(false);
                setDemoStep(0);
                resetChallenge(false);
                updateParams({ tab: item.id });
              }}
              className={`min-h-[44px] rounded-xl px-2 py-2 text-xs font-extrabold sm:px-3 sm:text-sm ${
                tab === item.id ? 'bg-white text-teal-900 shadow-xs ring-1 ring-teal-600/20' : 'text-[var(--ink-muted)]'
              }`}
            >
              <span className="sm:hidden">{item.short}</span>
              <span className="hidden sm:inline">{item.label}</span>
            </button>
          ))}
        </div>

        <div className="mb-1 flex flex-wrap items-start gap-2">
          <QuickTipCard
            title="Ordered Pairs (x, y) Guide"
            steps={[
              { label: 'Start at (0, 0)', detail: 'Always begin at the origin in the bottom-left corner.', roleClass: 'role-slate' },
              { label: 'Across First (x)', detail: 'Move RIGHT along the amber horizontal x-axis.', roleClass: 'role-amber' },
              { label: 'Then Up (y)', detail: 'Move UP along the indigo vertical y-axis to drop the point.', roleClass: 'role-indigo' },
            ]}
            commonMistake="(3, 7) is NOT the same as (7, 3) — walk across the hallway before riding the elevator up!"
          />
          {showStoryCard && (
            <StoryContextCard
              className="mb-3"
              problem={buildWordProblem(
                tab === 'plot'
                  ? { kind: 'coordinate-plane', sub: 'plot', x: plotStoryPt.x, y: plotStoryPt.y }
                  : tab === 'shapes'
                    ? {
                        kind: 'coordinate-plane',
                        sub: 'shapes',
                        shapeName: activeShape.name,
                        missingLabel: activeShape.vertices[activeShape.missingIndex].label ?? '?',
                      }
                    : {
                        kind: 'coordinate-plane',
                        sub: 'patterns',
                        ruleLabel: activePattern.label,
                        ruleX: activePattern.ruleXLabel,
                        ruleY: activePattern.ruleYLabel,
                      }
              )}
            />
          )}
        </div>

        {mode === 'sprint' && (
          <SprintScoreboard stats={sprintStats} onReset={() => setSprintStats(INITIAL_SPRINT_STATS)} />
        )}

        {/* Presets for shapes & patterns */}
        {mode !== 'sprint' && tab === 'shapes' && (
          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            {SHAPE_PRESETS.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setShapeIdx(i);
                  setDemoPlaying(false);
                  setDemoStep(0);
                  resetChallenge(false);
                }}
                className={`min-h-[44px] shrink-0 rounded-full border px-3 py-1 text-xs font-bold ${
                  shapeIdx === i ? 'border-teal-700 bg-teal-700 text-white' : 'border-[var(--border-warm)] bg-white'
                }`}
              >
                {s.name}
              </button>
            ))}
          </div>
        )}

        {mode !== 'sprint' && tab === 'patterns' && (
          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            {PATTERN_PRESETS.map((p, i) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setPatternIdx(i);
                  setDemoPlaying(false);
                  setDemoStep(0);
                  resetChallenge(false);
                }}
                className={`min-h-[44px] shrink-0 rounded-full border px-3 py-1 text-xs font-bold ${
                  patternIdx === i ? 'border-teal-700 bg-teal-700 text-white' : 'border-[var(--border-warm)] bg-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        )}

        {/* Demo controls */}
        {mode === 'demo' && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={demoStep === 0}
                onClick={() => {
                  setDemoPlaying(false);
                  setDemoStep((p) => Math.max(0, p - 1));
                }}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-bold disabled:opacity-40"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Previous
              </button>
              <button
                type="button"
                disabled={demoStep >= demoMaxStep}
                onClick={() => {
                  setDemoPlaying(false);
                  setDemoStep((p) => Math.min(demoMaxStep, p + 1));
                  playSound('step');
                }}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-teal-700 px-3.5 text-xs font-extrabold text-white disabled:opacity-40"
              >
                Next Step
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-pressed={demoPlaying}
                onClick={() => {
                  if (demoStep >= demoMaxStep) setDemoStep(0);
                  setDemoPlaying((p) => !p);
                }}
                className={`inline-flex min-h-[44px] items-center gap-1 rounded-xl border px-3 text-xs font-bold ${
                  demoPlaying ? 'border-amber-500 bg-amber-100 text-amber-950' : 'border-[var(--border-warm)] bg-white'
                }`}
              >
                {demoPlaying ? <Pause className="h-3.5 w-3.5" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
                {demoPlaying ? 'Pause' : 'Auto-Play'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setDemoPlaying(false);
                  setDemoStep(0);
                }}
                aria-label="Reset demo steps"
                className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-xs font-bold"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </button>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex rounded-lg border border-[var(--border-warm)] bg-white p-0.5 text-[11px] font-bold">
                {(['slow', 'normal', 'fast'] as SpeedKey[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={demoSpeed === s}
                    onClick={() => setDemoSpeed(s)}
                    className={`min-h-[44px] rounded-md px-2.5 py-1 capitalize ${
                      demoSpeed === s ? 'bg-slate-800 text-white' : 'text-[var(--ink-soft)]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-1 text-xs font-extrabold">
                Step {demoStep} / {demoMaxStep}
              </span>
            </div>
          </div>
        )}

        {/* TAB 1: PLOT & READ */}
        {tab === 'plot' && (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
            <CoordinateGridSvg
              points={
                mode === 'explore'
                  ? plotted
                  : mode === 'demo'
                    ? demoStep >= 2
                      ? [targetPt]
                      : []
                    : solved
                      ? [targetPt]
                      : []
              }
              connectPolygon={mode === 'explore' && connectPoly}
              tracePoint={
                mode === 'explore'
                  ? plotted[plotted.length - 1] ?? null
                  : mode === 'demo' && demoStep >= 1
                    ? targetPt
                    : null
              }
              highlightPoint={(mode === 'guided' || mode === 'sprint') && !solved ? lastGuess : null}
              onGridClick={
                mode === 'explore'
                  ? (pt) => {
                      playSound('click');
                      setPlotted((prev) => {
                        const exists = prev.findIndex((p) => p.x === pt.x && p.y === pt.y);
                        if (exists >= 0) return prev.filter((_, i) => i !== exists);
                        const label = String.fromCharCode(65 + (prev.length % 26));
                        return [...prev, { ...pt, label }];
                      });
                    }
                  : (mode === 'guided' || mode === 'sprint') && !solved
                    ? evaluateGuess
                    : undefined
              }
            />

            <div className="space-y-3">
              {mode === 'explore' && (
                <>
                  <div className="flex items-start justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3 text-xs font-semibold text-[var(--ink-muted)]">
                    <span>
                      Tap any grid intersection to plot or remove a point! Always read <strong>(x, y)</strong>: across first, then up.
                    </span>
                    <SpeakButton text={exploreSummary} />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setConnectPoly((v) => !v)}
                      className={`min-h-[44px] rounded-xl border px-3 text-xs font-bold ${connectPoly ? 'border-emerald-500 bg-emerald-100 text-emerald-950' : 'border-[var(--border-warm)] bg-white'}`}
                    >
                      Connect Shape
                    </button>
                    <button
                      type="button"
                      onClick={() => setPlotted([])}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-bold text-rose-800"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Clear
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {plotted.map((p, i) => (
                      <span key={i} className="role-emerald tabular-nums rounded-lg border px-2 py-1 text-xs font-extrabold">
                        {p.label}{formatPair(p)}
                      </span>
                    ))}
                  </div>
                </>
              )}

              {mode === 'demo' && (
                <div className="flex items-start justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 p-4 text-sm font-semibold text-teal-950">
                  <span>{demoNarration}</span>
                  <SpeakButton text={demoNarration} />
                </div>
              )}

              {(mode === 'guided' || mode === 'sprint') && (
                <div className="space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-base font-extrabold text-[var(--ink)]">
                    <span>
                      Tap the grid at <span className="tabular-nums text-teal-800">{formatPair(targetPt)}</span>
                    </span>
                    <SpeakButton text={`Tap the grid at ${formatPair(targetPt)}.`} />
                  </div>
                  <p className="text-xs font-medium text-[var(--ink-muted)]">
                    Or type the ordered pair (x, y) below:
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-lg font-black">(</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={guessX}
                      onFocus={() => setActiveField('x')}
                      onChange={(e) => setGuessX(e.target.value.replace(/[^\d]/g, ''))}
                      onKeyDown={(e) => e.key === 'Enter' && handleCheckInputs()}
                      placeholder="x"
                      aria-label="x coordinate"
                      className={`tabular-nums h-11 w-12 rounded-xl border-2 border-amber-500 bg-white text-center text-base font-black ${
                        activeField === 'x' ? 'ring-2 ring-amber-400/50' : ''
                      }`}
                    />
                    <span className="text-lg font-black">,</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={guessY}
                      onFocus={() => setActiveField('y')}
                      onChange={(e) => setGuessY(e.target.value.replace(/[^\d]/g, ''))}
                      onKeyDown={(e) => e.key === 'Enter' && handleCheckInputs()}
                      placeholder="y"
                      aria-label="y coordinate"
                      className={`tabular-nums h-11 w-12 rounded-xl border-2 border-indigo-500 bg-white text-center text-base font-black ${
                        activeField === 'y' ? 'ring-2 ring-indigo-400/50' : ''
                      }`}
                    />
                    <span className="text-lg font-black">)</span>
                    <button type="button" onClick={handleCheckInputs} className="min-h-[44px] rounded-xl bg-teal-700 px-3 text-xs font-extrabold text-white">Check</button>
                    {mode === 'guided' && !solved && (
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setFeedback({
                            kind: 'info',
                            text: `Hint: Start at (0, 0), move RIGHT ${targetPt.x} along x, then UP ${targetPt.y} along y.`,
                          });
                        }}
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink-muted)] hover:bg-amber-50"
                      >
                        <Lightbulb className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                        Show Step
                      </button>
                    )}
                  </div>
                  {mode === 'sprint' && !solved && (
                    <button
                      type="button"
                      onClick={() => resetChallenge(true)}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-3.5 text-xs font-extrabold text-white hover:bg-slate-900"
                    >
                      New Problem
                    </button>
                  )}
                  {solved && (
                    <button type="button" onClick={() => resetChallenge(true)} className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-700 text-sm font-extrabold text-white">
                      <Dices className="h-4 w-4" />
                      Next Point →
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: 2D SHAPES */}
        {tab === 'shapes' && (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
            <CoordinateGridSvg
              points={shapeVisibleVerts}
              connectPolygon={mode === 'explore' || (mode === 'demo' && demoStep >= 2) || solved}
              highlightPoint={(mode === 'guided' || mode === 'sprint') && !solved ? lastGuess : null}
              onGridClick={(mode === 'guided' || mode === 'sprint') && !solved ? evaluateGuess : undefined}
            />
            <div className="space-y-3">
              <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-lg font-black text-[var(--ink)]">{activeShape.name}</div>
                  <SpeakButton text={mode === 'demo' ? demoNarration : `${activeShape.name}: ${activeShape.properties}`} />
                </div>
                <p className="mt-1 text-xs font-medium leading-relaxed text-[var(--ink-muted)] sm:text-sm">
                  {mode === 'demo' ? demoNarration : activeShape.properties}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {shapeVisibleVerts.map((v) => (
                    <span key={v.label} className="role-emerald tabular-nums rounded-lg border px-2 py-0.5 text-xs font-extrabold">
                      {v.label}{formatPair(v)}
                    </span>
                  ))}
                </div>
              </div>

              {(mode === 'guided' || mode === 'sprint') && !solved && (
                <div className="space-y-2.5">
                  <div className="space-y-2 rounded-2xl border-2 border-teal-200 bg-teal-50/70 p-3.5 text-xs font-bold text-teal-950">
                    <div className="flex items-start justify-between gap-2">
                      <span>
                        <strong>Find the missing vertex {activeShape.vertices[activeShape.missingIndex].label}!</strong>{' '}
                        Tap its spot on the grid.
                      </span>
                      <SpeakButton text={guidedPrompt} />
                    </div>
                    {mode === 'guided' && (
                      <div className="space-y-1.5">
                        <button
                          type="button"
                          aria-pressed={showShapeHint}
                          onClick={() => {
                            playSound('click');
                            setShowShapeHint((v) => !v);
                          }}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 py-1 text-xs font-extrabold text-amber-900 hover:bg-amber-50"
                        >
                          <Lightbulb className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                          {showShapeHint ? 'Hide Step' : 'Show Step'}
                        </button>
                        {showShapeHint && (
                          <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950">
                            Hint: {activeShape.missingHint}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  {mode === 'sprint' && (
                    <button
                      type="button"
                      onClick={() => resetChallenge(true)}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-3.5 text-xs font-extrabold text-white hover:bg-slate-900"
                    >
                      New Problem
                    </button>
                  )}
                </div>
              )}

              {(mode === 'guided' || mode === 'sprint') && solved && (
                <button type="button" onClick={() => resetChallenge(true)} className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-700 text-sm font-extrabold text-white">
                  <Dices className="h-4 w-4" />
                  Next Shape →
                </button>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: NUMBER PATTERNS */}
        {tab === 'patterns' && (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
            <CoordinateGridSvg
              points={patternTablePoints}
              connectPolyline={true}
              highlightPoint={(mode === 'guided' || mode === 'sprint') && !solved ? lastGuess : null}
              onGridClick={(mode === 'guided' || mode === 'sprint') && !solved ? evaluateGuess : undefined}
            />
            <div className="space-y-3">
              <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-base font-black text-[var(--ink)]">{activePattern.label}</div>
                  <SpeakButton text={`${activePattern.label}: ${activePattern.description}`} />
                </div>
                <div className="mt-1 flex flex-wrap gap-1.5 text-[11px] font-bold">
                  <span className="role-amber rounded-md border px-2 py-0.5">x: {activePattern.ruleXLabel}</span>
                  <span className="role-indigo rounded-md border px-2 py-0.5">y: {activePattern.ruleYLabel}</span>
                </div>
                <p className="mt-2 text-xs font-medium text-[var(--ink-muted)]">{activePattern.description}</p>
              </div>
              <div className="overflow-hidden rounded-2xl border border-[var(--border-warm)] bg-white">
                <table className="w-full text-center text-xs font-bold">
                  <thead className="bg-[var(--surface-strip)] text-[var(--ink-soft)]">
                    <tr>
                      <th className="py-1.5">x</th>
                      <th className="py-1.5">y</th>
                      <th className="py-1.5">(x, y)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {patternTablePoints.map((pt, idx) => (
                      <tr key={idx} className="tabular-nums border-t border-[var(--border-warm)]">
                        <td className="py-1.5 text-amber-800">{pt.x}</td>
                        <td className="py-1.5 text-indigo-800">{pt.y}</td>
                        <td className="py-1.5 font-black text-emerald-800">{formatPair(pt)}</td>
                      </tr>
                    ))}
                    {(mode === 'guided' || mode === 'sprint') && !solved && (
                      <tr className="border-t-2 border-dashed border-teal-400 bg-teal-50/70">
                        <td className="py-1.5 text-teal-800">?</td>
                        <td className="py-1.5 text-teal-800">?</td>
                        <td className="py-1.5 font-black text-teal-900">(?, ?)</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {(mode === 'guided' || mode === 'sprint') && !solved && (
                <div className="space-y-2 rounded-2xl border border-teal-200 bg-teal-50/70 p-3">
                  <div className="text-xs font-extrabold text-teal-950">
                    Tap the next point on the grid or enter (x, y):
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-base font-black">(</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={guessX}
                      onFocus={() => setActiveField('x')}
                      onChange={(e) => setGuessX(e.target.value.replace(/[^\d]/g, ''))}
                      onKeyDown={(e) => e.key === 'Enter' && handleCheckInputs()}
                      placeholder="x"
                      aria-label="Next pattern x value"
                      className={`tabular-nums h-11 w-12 rounded-xl border-2 border-amber-500 bg-white text-center text-sm font-black ${
                        activeField === 'x' ? 'ring-2 ring-amber-400/50' : ''
                      }`}
                    />
                    <span className="text-base font-black">,</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={guessY}
                      onFocus={() => setActiveField('y')}
                      onChange={(e) => setGuessY(e.target.value.replace(/[^\d]/g, ''))}
                      onKeyDown={(e) => e.key === 'Enter' && handleCheckInputs()}
                      placeholder="y"
                      aria-label="Next pattern y value"
                      className={`tabular-nums h-11 w-12 rounded-xl border-2 border-indigo-500 bg-white text-center text-sm font-black ${
                        activeField === 'y' ? 'ring-2 ring-indigo-400/50' : ''
                      }`}
                    />
                    <span className="text-base font-black">)</span>
                    <button type="button" onClick={handleCheckInputs} className="min-h-[44px] rounded-xl bg-teal-700 px-3 text-xs font-extrabold text-white">
                      Check
                    </button>
                  </div>
                  {mode === 'sprint' && (
                    <button
                      type="button"
                      onClick={() => resetChallenge(true)}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-3.5 text-xs font-extrabold text-white hover:bg-slate-900"
                    >
                      New Problem
                    </button>
                  )}
                </div>
              )}

              {(mode === 'guided' || mode === 'sprint') && solved && (
                <button type="button" onClick={() => resetChallenge(true)} className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-700 text-sm font-extrabold text-white">
                  <Dices className="h-4 w-4" />
                  Next Pattern →
                </button>
              )}
            </div>
          </div>
        )}

        {(mode === 'guided' || mode === 'sprint') && feedback && (
          <div
            role="status"
            aria-live="polite"
            className={`mt-4 flex flex-wrap items-center justify-center gap-2 rounded-2xl border-2 px-4 py-3 text-center text-xs font-bold sm:text-sm ${
              feedback.kind === 'ok'
                ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                : feedback.kind === 'info'
                  ? 'border-amber-300 bg-amber-50 text-amber-950'
                  : 'border-rose-300 bg-rose-50 text-rose-900'
            }`}
          >
            <span>
              {feedback.kind === 'ok' && <CheckCircle2 className="mr-1 inline h-4 w-4 text-emerald-700" />}
              {feedback.text}
            </span>
            <SpeakButton text={feedback.text} />
          </div>
        )}
      </section>
      {printOverlay}
    </main>
  );
}
