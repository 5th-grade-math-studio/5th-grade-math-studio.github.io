import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dices,
  Pause,
  Play,
  RotateCcw,
  Scissors,
} from 'lucide-react';
import { ModeSwitcher, type ColorKeyItem, type StudioMode } from '../../components/ModeSwitcher.tsx';
import { QuickTipCard } from '../../components/QuickTipCard.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import { SprintScoreboard, INITIAL_SPRINT_STATS, type SprintStats } from '../../components/SprintScoreboard.tsx';
import { StoryContextCard } from '../../components/StoryContextCard.tsx';
import { useWorksheetPrint } from '../../components/worksheet/PrintWorksheetButton.tsx';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { useClassroom, type KeypadKey } from '../../context/ClassroomContext.tsx';
import { isEditableEventTarget } from '../../utils/keyboard.ts';
import {
  COMPOSITE_PRESETS,
  generateRandomComposite,
  generateRandomPrism,
  getCompositeDiagnosticFeedback,
  getVolumeDiagnosticFeedback,
  PRISM_PRESETS,
  solveCompositePrism,
  solveSinglePrism,
  type CompositePreset,
  type PrismDims,
} from '../../math/volume.ts';
import { stopSpeaking } from '../../utils/speech.ts';
import { IsometricPrismSvg } from './components/IsometricPrismSvg.tsx';
import { buildVolumeWorksheet } from './worksheet.ts';

type VolTab = 'prism' | 'composite';
type SpeedKey = 'slow' | 'normal' | 'fast';
const SPEED_MS: Record<SpeedKey, number> = { slow: 2000, normal: 1300, fast: 750 };

const VOL_COLOR_KEY: ColorKeyItem[] = [
  { label: 'Dimensions', swatchClass: 'role-slate' },
  { label: 'Prism A', swatchClass: 'role-emerald' },
  { label: 'Prism B', swatchClass: 'role-amber' },
  { label: 'Layer', swatchClass: 'role-indigo' },
];

interface VolumeStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

function parseMode(raw?: string): StudioMode {
  if (raw === 'explore' || raw === 'demo' || raw === 'guided' || raw === 'sprint') return raw;
  return 'explore';
}

function parseTab(raw?: string): VolTab {
  return raw === 'composite' ? 'composite' : 'prism';
}

export function VolumeStudio({ params, updateParams }: VolumeStudioProps) {
  const { playSound, registerKeypadHandler, setActiveSpeechText } = useClassroom();
  const { triggerPrint, triggerDownloadPdf, pdfLoading, pdfNotice, printOverlay } = useWorksheetPrint(buildVolumeWorksheet);
  const [mode, setMode] = useState<StudioMode>(() => parseMode(params.mode));
  const [tab, setTab] = useState<VolTab>(() => parseTab(params.tab));
  const tabRef = useRef(tab);
  tabRef.current = tab;

  // Single prism dims
  const [dims, setDims] = useState<PrismDims>({ l: 3, w: 2, h: 4 });
  const [visibleLayers, setVisibleLayers] = useState<number>(4);

  // Composite state
  const [compPreset, setCompPreset] = useState<CompositePreset>(COMPOSITE_PRESETS[0]);
  const [splitApart, setSplitApart] = useState(false);

  const prismSol = useMemo(() => solveSinglePrism(dims), [dims]);
  const compSol = useMemo(() => solveCompositePrism(compPreset), [compPreset]);

  // Demo state (layers animate 1..h, or composite steps 0..3)
  const [demoStep, setDemoStep] = useState(0);
  const [demoPlaying, setDemoPlaying] = useState(false);
  const [demoSpeed, setDemoSpeed] = useState<SpeedKey>('normal');
  const demoMax = tab === 'prism' ? dims.h : 3;

  useEffect(() => {
    if (mode !== 'demo' || !demoPlaying) return;
    if (demoStep >= demoMax) {
      setDemoPlaying(false);
      return;
    }
    const t = window.setTimeout(() => {
      setDemoStep((p) => {
        const next = Math.min(demoMax, p + 1);
        playSound(next === demoMax ? 'complete' : 'step');
        return next;
      });
    }, SPEED_MS[demoSpeed]);
    return () => window.clearTimeout(t);
  }, [mode, demoPlaying, demoStep, demoMax, demoSpeed, playSound]);

  useEffect(() => {
    if (mode !== 'demo') return;
    const onKey = (e: KeyboardEvent) => {
      if (isEditableEventTarget(e)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setDemoPlaying(false);
        setDemoStep((p) => Math.min(demoMax, p + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setDemoPlaying(false);
        setDemoStep((p) => Math.max(0, p - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, demoMax]);

  // Guided state
  const [gStep, setGStep] = useState(0); // prism: 0=baseArea, 1=volume; composite: 0=volA, 1=volB, 2=total
  const [gInput, setGInput] = useState('');
  const [gFeedback, setGFeedback] = useState<{ kind: 'info' | 'error' | 'success'; text: string } | null>(null);
  const [gSolved, setGSolved] = useState(false);
  const guidedInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const nextTab = parseTab(params.tab);
    if (nextTab === tabRef.current) return;
    setTab(nextTab);
    setDemoPlaying(false);
    setDemoStep(0);
    setGStep(0);
    setGInput('');
    setGFeedback(null);
    setGSolved(false);
  }, [params.tab]);

  const resetGuided = (randomize = false) => {
    setGStep(0);
    setGInput('');
    setGFeedback(null);
    setGSolved(false);
    if (randomize) {
      if (tab === 'prism') {
        const next = generateRandomPrism();
        setDims(next);
        setVisibleLayers(next.h);
      } else {
        setCompPreset((p) => generateRandomComposite(p.id));
        setSplitApart(false);
      }
    }
  };

  const handleGuidedCheck = useCallback(() => {
    if (gSolved || !gInput.trim()) return;
    const val = Number.parseInt(gInput.trim(), 10);

    if (tab === 'prism') {
      if (gStep === 0) {
        if (val === prismSol.baseArea) {
          playSound('correct');
          setGStep(1);
          setGInput('');
          setGFeedback({
            kind: 'success',
            text: `Yes! Bottom layer = ${dims.l} × ${dims.w} = ${prismSol.baseArea} cubes. Now multiply by ${dims.h} layer${dims.h === 1 ? '' : 's'}!`,
          });
          window.setTimeout(() => guidedInputRef.current?.focus(), 30);
        } else {
          playSound('nudge');
          setGFeedback({ kind: 'error', text: `Check the bottom layer: ${dims.l} × ${dims.w} = ?` });
        }
      } else {
        if (val === prismSol.volume) {
          playSound('complete');
          setGSolved(true);
          setGFeedback({ kind: 'success', text: `Exact! ${prismSol.formulaLabel} (${prismSol.baseFormulaLabel}).` });
        } else {
          playSound('nudge');
          setGFeedback({ kind: 'error', text: getVolumeDiagnosticFeedback(dims, val) });
        }
      }
      return;
    }

    // Composite guided
    if (gStep === 0) {
      if (val === compSol.volA) {
        playSound('correct');
        setGStep(1);
        setGInput('');
        setSplitApart(true);
        setGFeedback({ kind: 'success', text: `Prism A = ${compSol.volA} cubic units! Now find Prism B (amber).` });
      } else {
        playSound('nudge');
        setGFeedback({ kind: 'error', text: getVolumeDiagnosticFeedback(compSol.prismA, val) });
      }
    } else if (gStep === 1) {
      if (val === compSol.volB) {
        playSound('correct');
        setGStep(2);
        setGInput('');
        setGFeedback({ kind: 'success', text: `Prism B = ${compSol.volB}! Now add Prism A + Prism B for the total volume.` });
      } else {
        playSound('nudge');
        setGFeedback({ kind: 'error', text: getVolumeDiagnosticFeedback(compSol.prismB, val) });
      }
    } else {
      if (val === compSol.totalVolume) {
        playSound('complete');
        setGSolved(true);
        setGFeedback({ kind: 'success', text: `Solved! ${compSol.splitSummary}` });
      } else {
        playSound('nudge');
        setGFeedback({ kind: 'error', text: getCompositeDiagnosticFeedback(compSol, val) });
      }
    }
  }, [gSolved, gInput, tab, gStep, prismSol, dims, compSol, playSound]);

  // Sprint state
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintKind, setSprintKind] = useState<'mixed' | VolTab>('mixed');
  const [sprintQ, setSprintQ] = useState<{ kind: VolTab; dims?: PrismDims; comp?: CompositePreset }>(() => ({
    kind: 'prism',
    dims: generateRandomPrism(),
  }));
  const [sprintInput, setSprintInput] = useState('');
  const [sprintStatus, setSprintStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [sprintRevealed, setSprintRevealed] = useState(false);

  const sprintPrismSol = useMemo(() => (sprintQ.dims ? solveSinglePrism(sprintQ.dims) : null), [sprintQ]);
  const sprintCompSol = useMemo(() => (sprintQ.comp ? solveCompositePrism(sprintQ.comp) : null), [sprintQ]);

  const handleSprintCheck = useCallback(() => {
    if (sprintRevealed || !sprintInput.trim()) return;
    const val = Number.parseInt(sprintInput.trim(), 10);
    const expected = sprintQ.kind === 'prism' ? sprintPrismSol!.volume : sprintCompSol!.totalVolume;
    if (val === expected) {
      playSound('correct');
      setSprintStats((p) => ({
        score: p.score + 25,
        streak: p.streak + 1,
        attempts: p.attempts + 1,
        correct: p.correct + 1,
        solved: p.solved + 1,
      }));
      setSprintStatus({
        kind: 'ok',
        text: sprintQ.kind === 'prism' ? sprintPrismSol!.formulaLabel : sprintCompSol!.splitSummary,
      });
      setSprintRevealed(true);
    } else {
      playSound('nudge');
      setSprintStats((p) => ({ ...p, streak: 0, attempts: p.attempts + 1 }));
      setSprintStatus({
        kind: 'err',
        text:
          sprintQ.kind === 'prism'
            ? getVolumeDiagnosticFeedback(sprintQ.dims!, val)
            : getCompositeDiagnosticFeedback(sprintCompSol!, val),
      });
    }
  }, [sprintRevealed, sprintInput, sprintQ, sprintPrismSol, sprintCompSol, playSound]);

  const nextSprintQ = (filter: 'mixed' | VolTab = sprintKind) => {
    playSound('click');
    const chosen: VolTab = filter === 'mixed' ? (Math.random() < 0.65 ? 'prism' : 'composite') : filter;
    setSprintQ(
      chosen === 'prism' ? { kind: 'prism', dims: generateRandomPrism() } : { kind: 'composite', comp: generateRandomComposite() }
    );
    setSprintInput('');
    setSprintStatus(null);
    setSprintRevealed(false);
  };

  useEffect(() => {
    if (mode === 'guided' && !gSolved) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') handleGuidedCheck();
        else if (key === 'BACKSPACE') setGInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setGInput('');
        else if (key !== '.') setGInput((v) => (v.length < 4 ? v + key : v));
      });
      return () => registerKeypadHandler(null);
    }
    if (mode === 'sprint' && !sprintRevealed) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') handleSprintCheck();
        else if (key === 'BACKSPACE') setSprintInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setSprintInput('');
        else if (key !== '.') setSprintInput((v) => (v.length < 4 ? v + key : v));
      });
      return () => registerKeypadHandler(null);
    }
    registerKeypadHandler(null);
  }, [mode, gSolved, sprintRevealed, handleGuidedCheck, handleSprintCheck, registerKeypadHandler]);

  const demoNarration =
    mode === 'demo'
      ? tab === 'prism'
        ? demoStep === 0
          ? `Start with an empty ${dims.l} × ${dims.w} footprint. Press Next Step to stack layers of ${prismSol.baseArea} unit cubes!`
          : `${demoStep} of ${dims.h} layer${dims.h === 1 ? '' : 's'} stacked: Base (${dims.l} × ${dims.w} = ${prismSol.baseArea}) × ${demoStep} = ${demoStep * prismSol.baseArea} cubic units.`
        : demoStep === 0
          ? `Composite figure: ${compSol.label}. Click Next Step to split into two rectangular prisms!`
          : demoStep === 1
            ? `Split apart! Green is Prism A (${compSol.prismA.l}×${compSol.prismA.w}×${compSol.prismA.h}) and amber is Prism B (${compSol.prismB.l}×${compSol.prismB.w}×${compSol.prismB.h}).`
            : demoStep === 2
              ? `Find each prism's volume: Prism A = ${compSol.volA} cubic units, Prism B = ${compSol.volB} cubic units.`
              : `Add them together! ${compSol.splitSummary}.`
      : null;

  const guidedPromptText =
    mode === 'guided'
      ? gSolved
        ? tab === 'prism'
          ? prismSol.formulaLabel
          : compSol.splitSummary
        : tab === 'prism'
          ? gStep === 0
            ? `Step 1: How many unit cubes are in the bottom layer (${dims.l} × ${dims.w})?`
            : `Step 2: Multiply base (${prismSol.baseArea}) × ${dims.h} layer${dims.h === 1 ? '' : 's'} for total volume!`
          : gStep === 0
            ? `Step 1: Find the volume of green Prism A (${compSol.prismA.l}×${compSol.prismA.w}×${compSol.prismA.h}).`
            : gStep === 1
              ? `Step 2: Find the volume of amber Prism B (${compSol.prismB.l}×${compSol.prismB.w}×${compSol.prismB.h}).`
              : `Step 3: Add Prism A (${compSol.volA}) + Prism B (${compSol.volB})!`
      : mode === 'sprint'
        ? sprintQ.kind === 'prism'
          ? `Find the volume of the ${sprintQ.dims!.l} × ${sprintQ.dims!.w} × ${sprintQ.dims!.h} rectangular prism.`
          : `Find the total volume of Prism A (${sprintCompSol?.prismA.l}×${sprintCompSol?.prismA.w}×${sprintCompSol?.prismA.h}) plus Prism B (${sprintCompSol?.prismB.l}×${sprintCompSol?.prismB.w}×${sprintCompSol?.prismB.h}).`
        : null;

  const exploreSummary =
    mode === 'explore'
      ? tab === 'prism'
        ? `${dims.l} × ${dims.w} × ${dims.h}: Base layer ${prismSol.baseArea} cubes, Volume ${prismSol.volume} cubic units.`
        : `Split the composite shape into two non-overlapping rectangular prisms: ${compSol.splitSummary}.`
      : null;

  const activeFeedbackText =
    mode === 'guided' ? gFeedback?.text ?? null : mode === 'sprint' ? sprintStatus?.text ?? null : null;

  const activeSpeechText = activeFeedbackText ?? demoNarration ?? guidedPromptText ?? exploreSummary;

  useEffect(() => {
    setActiveSpeechText(activeSpeechText);
  }, [activeSpeechText, setActiveSpeechText]);

  useEffect(() => {
    return () => {
      setActiveSpeechText(null);
      stopSpeaking();
    };
  }, [setActiveSpeechText]);

  const renderTabs = () => (
    <div className="mb-3 flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1">
      {(
        [
          { id: 'prism', label: 'Rectangular Prism' },
          { id: 'composite', label: 'Composite Figures' },
        ] as Array<{ id: VolTab; label: string }>
      ).map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => {
            playSound('click');
            setTab(item.id);
            setDemoStep(0);
            setDemoPlaying(false);
            setGStep(0);
            setGInput('');
            setGFeedback(null);
            setGSolved(false);
            updateParams({ tab: item.id });
          }}
          className={`min-h-[44px] flex-1 rounded-xl px-3 py-2 text-xs font-extrabold transition sm:flex-none sm:text-sm ${
            tab === item.id ? 'bg-white text-teal-900 shadow-xs ring-1 ring-teal-600/20' : 'text-[var(--ink-muted)]'
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );

  return (
    <main className="mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6">
      <ModeSwitcher
        mode={mode}
        onChange={(m) => {
          setMode(m);
          setDemoPlaying(false);
          setDemoStep(0);
          updateParams({ mode: m });
        }}
        colorKey={VOL_COLOR_KEY}
        onPrintWorksheet={triggerPrint}
        onDownloadPdf={triggerDownloadPdf}
        pdfLoading={pdfLoading}
        pdfNotice={pdfNotice}
      />

      <section className="studio-card min-w-0 rounded-3xl p-3 sm:p-5">
        {mode !== 'sprint' && renderTabs()}

        <div className="mb-1 flex flex-wrap items-start gap-2">
          <QuickTipCard
            title="Volume of Rectangular Prisms"
            steps={[
              { label: 'Find Base Area (B)', detail: 'Count the cubes in the bottom layer: length × width.', roleClass: 'role-indigo' },
              { label: 'Multiply by Height (h)', detail: 'Stack h equal layers: V = l × w × h = B × h.', roleClass: 'role-emerald' },
              { label: 'Split Composite Shapes', detail: 'Break composite shapes into Prism A + Prism B, find each volume, and add!', roleClass: 'role-amber' },
            ]}
            commonMistake="Add composite volumes, don't multiply them! And never count hidden back cubes as zero."
          />
          <StoryContextCard
            className="mb-3"
            problem={buildWordProblem(
              mode === 'sprint'
                ? sprintQ.kind === 'prism' && sprintQ.dims
                  ? { kind: 'volume', l: sprintQ.dims.l, w: sprintQ.dims.w, h: sprintQ.dims.h }
                  : sprintCompSol
                    ? {
                        kind: 'volume',
                        l: sprintCompSol.prismA.l,
                        w: sprintCompSol.prismA.w,
                        h: sprintCompSol.prismA.h,
                        isComposite: true,
                        secondLabel: `${sprintCompSol.prismB.l} × ${sprintCompSol.prismB.w} × ${sprintCompSol.prismB.h}`,
                      }
                    : { kind: 'volume', l: dims.l, w: dims.w, h: dims.h }
                : tab === 'prism'
                  ? { kind: 'volume', l: dims.l, w: dims.w, h: dims.h }
                  : {
                      kind: 'volume',
                      l: compPreset.prismA.l,
                      w: compPreset.prismA.w,
                      h: compPreset.prismA.h,
                      isComposite: true,
                      secondLabel: `${compPreset.prismB.l} × ${compPreset.prismB.w} × ${compPreset.prismB.h}`,
                    }
            )}
          />
        </div>

        {/* Preset Strip */}
        {mode !== 'sprint' && tab === 'prism' && (
          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            <span className="shrink-0 text-[11px] font-extrabold uppercase text-[var(--ink-soft)]">Presets:</span>
            {PRISM_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  playSound('click');
                  setDims(p.dims);
                  setVisibleLayers(p.dims.h);
                  setDemoStep(0);
                  setGStep(0);
                  setGInput('');
                  setGFeedback(null);
                  setGSolved(false);
                }}
                className={`tabular-nums min-h-[44px] shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold ${
                  dims.l === p.dims.l && dims.w === p.dims.w && dims.h === p.dims.h
                    ? 'border-teal-700 bg-teal-700 text-white'
                    : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        )}

        {mode !== 'sprint' && tab === 'composite' && (
          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            <span className="shrink-0 text-[11px] font-extrabold uppercase text-[var(--ink-soft)]">Figures:</span>
            {COMPOSITE_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  playSound('click');
                  setCompPreset(p);
                  setSplitApart(false);
                  setDemoStep(0);
                  setGStep(0);
                  setGInput('');
                  setGFeedback(null);
                  setGSolved(false);
                }}
                className={`min-h-[44px] shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold ${
                  compPreset.id === p.id
                    ? 'border-teal-700 bg-teal-700 text-white'
                    : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        )}

        {/* ==================== EXPLORE ==================== */}
        {mode === 'explore' && tab === 'prism' && (
          <div className="space-y-4">
            <div className="grid gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3 sm:grid-cols-3">
              {[
                { key: 'l' as const, label: 'Length (l)', val: dims.l, max: 6 },
                { key: 'w' as const, label: 'Width (w)', val: dims.w, max: 5 },
                { key: 'h' as const, label: 'Height (h)', val: dims.h, max: 6 },
              ].map((ctrl) => (
                <div key={ctrl.key}>
                  <div className="mb-1 flex justify-between text-xs font-extrabold text-[var(--ink)]">
                    <span>{ctrl.label}</span>
                    <span className="tabular-nums text-teal-800">{ctrl.val}</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={ctrl.max}
                    value={ctrl.val}
                    aria-label={ctrl.label}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setDims((d) => {
                        const updated = { ...d, [ctrl.key]: next };
                        setVisibleLayers(updated.h);
                        return updated;
                      });
                    }}
                    className="w-full accent-teal-700"
                  />
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-3 sm:p-5">
              <IsometricPrismSvg
                cubes={prismSol.cubes}
                visibleLayers={visibleLayers}
                highlightLayer={visibleLayers < dims.h ? visibleLayers - 1 : null}
                dimensionBadge={`${dims.l} × ${dims.w} × ${dims.h}`}
              />
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <span className="text-xs font-bold text-[var(--ink-muted)]">Slice layers:</span>
                <input
                  type="range"
                  min={1}
                  max={dims.h}
                  value={visibleLayers}
                  onChange={(e) => setVisibleLayers(Number(e.target.value))}
                  aria-label="Visible layers"
                  className="w-36 accent-indigo-600"
                />
                <span className="role-indigo tabular-nums rounded-full border px-2.5 py-0.5 text-xs font-extrabold">
                  {visibleLayers} / {dims.h} layer{dims.h === 1 ? '' : 's'}
                </span>
              </div>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <div className="role-indigo rounded-2xl border px-4 py-3 text-center">
                <div className="text-[10px] font-extrabold uppercase tracking-wider">Base Layer (B = l × w)</div>
                <div className="tabular-nums text-lg font-black">{dims.l} × {dims.w} = {prismSol.baseArea} cubes</div>
              </div>
              <div className="role-emerald rounded-2xl border px-4 py-3 text-center">
                <div className="text-[10px] font-extrabold uppercase tracking-wider">Volume (V = l × w × h)</div>
                <div className="tabular-nums text-lg font-black">{prismSol.volume} cubic units</div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-2.5 text-xs font-bold text-teal-950 sm:text-sm">
              <span>{exploreSummary}</span>
              <SpeakButton text={exploreSummary} />
            </div>
          </div>
        )}

        {mode === 'explore' && tab === 'composite' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-muted)] sm:text-sm">
                <span>Split the composite shape into two non-overlapping rectangular prisms, find each volume, and add!</span>
                <SpeakButton text={exploreSummary} />
              </div>
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setSplitApart((v) => !v);
                }}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 px-3.5 py-1.5 text-xs font-extrabold transition ${
                  splitApart ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-indigo-300 bg-indigo-50 text-indigo-900'
                }`}
              >
                <Scissors className="h-4 w-4" />
                {splitApart ? 'Join Back Together' : 'Split Into Prism A + B'}
              </button>
            </div>

            <div className="rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-3 sm:p-5">
              <IsometricPrismSvg cubes={compSol.cubes} splitApart={splitApart} dimensionBadge={compSol.label} />
            </div>

            <div className="grid gap-2.5 sm:grid-cols-3">
              <div className="role-emerald rounded-2xl border px-3 py-2.5 text-center">
                <div className="text-[10px] font-extrabold uppercase">Prism A</div>
                <div className="tabular-nums text-base font-black">
                  {compSol.prismA.l}×{compSol.prismA.w}×{compSol.prismA.h} = {compSol.volA}
                </div>
              </div>
              <div className="role-amber rounded-2xl border px-3 py-2.5 text-center">
                <div className="text-[10px] font-extrabold uppercase">Prism B</div>
                <div className="tabular-nums text-base font-black">
                  {compSol.prismB.l}×{compSol.prismB.w}×{compSol.prismB.h} = {compSol.volB}
                </div>
              </div>
              <div className="role-slate rounded-2xl border px-3 py-2.5 text-center">
                <div className="text-[10px] font-extrabold uppercase">Total Volume</div>
                <div className="tabular-nums text-base font-black">{compSol.totalVolume} cubic units</div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== DEMO ==================== */}
        {mode === 'demo' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={demoStep === 0}
                  onClick={() => {
                    setDemoPlaying(false);
                    setDemoStep((p) => Math.max(0, p - 1));
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-bold disabled:opacity-40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={demoStep >= demoMax}
                  onClick={() => {
                    setDemoPlaying(false);
                    setDemoStep((p) => Math.min(demoMax, p + 1));
                    playSound('step');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-extrabold text-white disabled:opacity-40"
                >
                  Next Step
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (demoStep >= demoMax) setDemoStep(0);
                    setDemoPlaying((p) => !p);
                  }}
                  className={`inline-flex min-h-[44px] items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                    demoPlaying ? 'border-amber-500 bg-amber-100 text-amber-950' : 'border-[var(--border-warm)] bg-white'
                  }`}
                >
                  {demoPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {demoPlaying ? 'Pause' : 'Auto-Play'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDemoPlaying(false);
                    setDemoStep(0);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 py-1.5 text-xs font-bold"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex rounded-lg border border-[var(--border-warm)] bg-white p-0.5 text-[11px] font-bold">
                  {(['slow', 'normal', 'fast'] as SpeedKey[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setDemoSpeed(s)}
                      className={`min-h-[44px] rounded-md px-2.5 py-0.5 capitalize ${demoSpeed === s ? 'bg-slate-800 text-white' : 'text-[var(--ink-soft)]'}`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-1 text-xs font-extrabold">
                  Step {demoStep} / {demoMax}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-sm font-semibold text-teal-950">
              <span>{demoNarration}</span>
              <SpeakButton text={demoNarration} />
            </div>

            <div className="rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-3 sm:p-5">
              {tab === 'prism' ? (
                <IsometricPrismSvg
                  cubes={prismSol.cubes}
                  visibleLayers={demoStep}
                  highlightLayer={demoStep > 0 ? demoStep - 1 : null}
                  footprintDims={{ l: dims.l, w: dims.w }}
                  dimensionBadge={
                    demoStep === dims.h
                      ? `${dims.l} × ${dims.w} × ${dims.h}`
                      : `${dims.l} × ${dims.w} × ${demoStep} shown (target ${dims.l} × ${dims.w} × ${dims.h})`
                  }
                />
              ) : (
                <IsometricPrismSvg
                  cubes={compSol.cubes}
                  splitApart={demoStep >= 1 && demoStep < 3}
                  dimensionBadge={demoStep >= 3 ? `Total = ${compSol.totalVolume} cu. units` : compSol.label}
                />
              )}
            </div>
          </div>
        )}

        {/* ==================== GUIDED ==================== */}
        {mode === 'guided' && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-3 sm:p-5">
              {tab === 'prism' ? (
                <IsometricPrismSvg
                  cubes={prismSol.cubes}
                  visibleLayers={gStep === 0 && !gSolved ? 1 : dims.h}
                  highlightLayer={gStep === 0 && !gSolved ? 0 : null}
                  dimensionBadge={`l = ${dims.l}, w = ${dims.w}, h = ${dims.h}`}
                />
              ) : (
                <IsometricPrismSvg
                  cubes={compSol.cubes}
                  splitApart={splitApart || gStep >= 1}
                  dimensionBadge={`A: ${compSol.prismA.l}×${compSol.prismA.w}×${compSol.prismA.h} | B: ${compSol.prismB.l}×${compSol.prismB.w}×${compSol.prismB.h}`}
                />
              )}
            </div>

            <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3 sm:p-4">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <div className="text-sm font-extrabold text-[var(--ink)] sm:text-base">
                    {guidedPromptText}
                  </div>
                  <SpeakButton text={guidedPromptText} />
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {!gSolved ? (
                    <>
                      <input
                        ref={guidedInputRef}
                        type="text"
                        inputMode="numeric"
                        value={gInput}
                        onChange={(e) => setGInput(e.target.value.replace(/[^\d]/g, ''))}
                        onKeyDown={(e) => e.key === 'Enter' && handleGuidedCheck()}
                        placeholder="?"
                        aria-label={guidedPromptText ?? 'Volume answer'}
                        className="tabular-nums h-11 w-20 rounded-xl border-2 border-teal-600 bg-white text-center text-lg font-black"
                      />
                      <button
                        type="button"
                        onClick={handleGuidedCheck}
                        className="min-h-[44px] flex-1 rounded-xl bg-teal-700 px-4 py-2 text-sm font-extrabold text-white sm:flex-none"
                      >
                        Check
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('step');
                          if (tab === 'prism') {
                            if (gStep === 0) {
                              setGStep(1);
                              setGFeedback({ kind: 'info', text: `Bottom layer has ${prismSol.baseArea} cubes.` });
                            } else {
                              setGSolved(true);
                              setGFeedback({ kind: 'info', text: prismSol.formulaLabel });
                            }
                          } else {
                            if (gStep === 0) {
                              setGStep(1);
                              setSplitApart(true);
                              setGFeedback({ kind: 'info', text: `Prism A = ${compSol.volA}.` });
                            } else if (gStep === 1) {
                              setGStep(2);
                              setGFeedback({ kind: 'info', text: `Prism B = ${compSol.volB}.` });
                            } else {
                              setGSolved(true);
                              setGFeedback({ kind: 'info', text: compSol.splitSummary });
                            }
                          }
                          setGInput('');
                        }}
                        className="min-h-[44px] rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-bold"
                      >
                        Show Step
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => resetGuided(true)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 text-sm font-extrabold text-white"
                    >
                      <Dices className="h-4 w-4" />
                      Next Problem
                    </button>
                  )}
                </div>
              </div>
              {gFeedback && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`mt-2.5 flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold sm:text-sm ${
                    gFeedback.kind === 'error'
                      ? 'border-rose-300 bg-rose-50 text-rose-900'
                      : gFeedback.kind === 'success'
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                        : 'border-indigo-200 bg-indigo-50 text-indigo-900'
                  }`}
                >
                  <span>{gFeedback.text}</span>
                  <SpeakButton text={gFeedback.text} />
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== SPRINT ==================== */}
        {mode === 'sprint' && (
          <div className="space-y-4">
            <SprintScoreboard stats={sprintStats} onReset={() => setSprintStats(INITIAL_SPRINT_STATS)} />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-0.5 text-xs font-bold">
                {(
                  [
                    { id: 'mixed', label: 'Mixed' },
                    { id: 'prism', label: 'Prisms' },
                    { id: 'composite', label: 'Composite' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSprintKind(item.id);
                      nextSprintQ(item.id);
                    }}
                    className={`min-h-[44px] rounded-lg px-2.5 py-1 ${
                      sprintKind === item.id ? 'bg-white text-[var(--ink)] shadow-xs' : 'text-[var(--ink-soft)]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => nextSprintQ()}
                className="min-h-[44px] rounded-xl bg-slate-800 px-3.5 text-xs font-extrabold text-white"
              >
                New Problem
              </button>
            </div>

            <div className="space-y-4 rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-3 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50/70 px-3.5 py-2.5 text-xs font-extrabold text-teal-950 sm:text-sm">
                <span className="tabular-nums">
                  Sprint:{' '}
                  {sprintQ.kind === 'prism' && sprintQ.dims
                    ? `Find the volume of the ${sprintQ.dims.l} × ${sprintQ.dims.w} × ${sprintQ.dims.h} rectangular prism.`
                    : sprintCompSol
                      ? `Find the total volume of Prism A (${sprintCompSol.prismA.l}×${sprintCompSol.prismA.w}×${sprintCompSol.prismA.h}) + Prism B (${sprintCompSol.prismB.l}×${sprintCompSol.prismB.w}×${sprintCompSol.prismB.h}).`
                      : ''}
                </span>
                <SpeakButton text={guidedPromptText} />
              </div>

              {sprintQ.kind === 'prism' && sprintPrismSol ? (
                <IsometricPrismSvg
                  cubes={sprintPrismSol.cubes}
                  dimensionBadge={`${sprintQ.dims!.l} × ${sprintQ.dims!.w} × ${sprintQ.dims!.h}`}
                />
              ) : sprintCompSol ? (
                <IsometricPrismSvg
                  cubes={sprintCompSol.cubes}
                  splitApart={sprintRevealed}
                  dimensionBadge={`A: ${sprintCompSol.prismA.l}×${sprintCompSol.prismA.w}×${sprintCompSol.prismA.h} | B: ${sprintCompSol.prismB.l}×${sprintCompSol.prismB.w}×${sprintCompSol.prismB.h}`}
                />
              ) : null}

              {!sprintRevealed && (
                <div className="flex flex-wrap justify-center gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={sprintInput}
                    onChange={(e) => setSprintInput(e.target.value.replace(/[^\d]/g, ''))}
                    onKeyDown={(e) => e.key === 'Enter' && handleSprintCheck()}
                    placeholder="Volume"
                    aria-label="Total volume answer"
                    autoFocus
                    className="tabular-nums h-12 w-28 rounded-xl border-2 border-teal-600 bg-white text-center text-xl font-black"
                  />
                  <button
                    type="button"
                    onClick={handleSprintCheck}
                    className="h-12 rounded-xl bg-teal-700 px-5 text-sm font-extrabold text-white"
                  >
                    Check
                  </button>
                </div>
              )}

              {sprintStatus && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 px-4 py-3 text-xs font-bold sm:text-sm ${
                    sprintStatus.kind === 'ok'
                      ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                      : 'border-rose-300 bg-rose-50 text-rose-900'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    {sprintStatus.kind === 'ok' && <CheckCircle2 className="h-4 w-4 text-emerald-700" />}
                    {sprintStatus.text}
                  </span>
                  <div className="flex items-center gap-2">
                    <SpeakButton text={sprintStatus.text} />
                    {sprintRevealed && (
                      <button
                        type="button"
                        onClick={() => nextSprintQ()}
                        className="min-h-[44px] rounded-xl bg-emerald-700 px-3.5 text-xs font-extrabold text-white"
                      >
                        Next Problem →
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </section>
      {printOverlay}
    </main>
  );
}
