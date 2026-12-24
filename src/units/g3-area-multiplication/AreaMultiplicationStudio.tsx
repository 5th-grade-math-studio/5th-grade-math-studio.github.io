import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dices,
  Eraser,
  Grid2x2,
  Lightbulb,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { ModeSwitcher, type ColorKeyItem, type StudioMode } from '../../components/ModeSwitcher.tsx';
import { QuickTipCard } from '../../components/QuickTipCard.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import { INITIAL_SPRINT_STATS, SprintScoreboard, type SprintStats } from '../../components/SprintScoreboard.tsx';
import { StoryContextCard } from '../../components/StoryContextCard.tsx';
import { useWorksheetPrint } from '../../components/worksheet/PrintWorksheetButton.tsx';
import { useClassroom, type KeypadKey } from '../../context/ClassroomContext.tsx';
import { buildWordProblem } from '../../math/wordProblems.ts';
import {
  COMPOSITE_PRESETS,
  DISTRIBUTIVE_PRESETS,
  TILING_PRESETS,
  buildCompositeDemoSteps,
  buildDistributiveDemoSteps,
  buildTilingDemoSteps,
  generateG3Unit2SprintProblem,
  getCompositeFeedback,
  getDistributiveFeedback,
  getTilingFeedback,
  solveCompositeLShape,
  solveDistributiveArea,
  solveTilingArea,
  validateCompositeLShape,
  validateDistributiveSplit,
  validateTilingDims,
  type CompositeCutMode,
  type G3Unit2SprintFilter,
  type G3Unit2SprintProblem,
  type G3Unit2Tab,
} from '../../math/g3AreaMultiplication.ts';
import { isEditableEventTarget } from '../../utils/keyboard.ts';
import { stopSpeaking } from '../../utils/speech.ts';
import { AreaGridSvg } from './components/AreaGridSvg.tsx';
import { buildG3AreaMultiplicationWorksheet } from './worksheet.ts';

interface AreaMultiplicationStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

type SpeedKey = 'slow' | 'normal' | 'fast';
type GuidedStep = 1 | 2 | 3;

const SPEED_MS: Record<SpeedKey, number> = {
  slow: 2500,
  normal: 1600,
  fast: 900,
};

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Side / Outer', swatchClass: 'role-slate' },
  { label: 'Rows / Part A', swatchClass: 'role-amber' },
  { label: 'Total Area', swatchClass: 'role-emerald' },
  { label: 'Part B / Split', swatchClass: 'role-indigo' },
  { label: 'Trap / Cutout', swatchClass: 'role-rose' },
];

const TAB_ITEMS: Array<{ id: G3Unit2Tab; label: string }> = [
  { id: 'tiling', label: 'Tiling & Side Lengths' },
  { id: 'distributive', label: 'Distributive Split' },
  { id: 'composite', label: 'Composite L-Shapes' },
];

function parseMode(raw?: string): StudioMode {
  if (raw === 'explore' || raw === 'demo' || raw === 'guided' || raw === 'sprint') return raw;
  return 'explore';
}

function parseTab(raw?: string): G3Unit2Tab {
  if (raw === 'tiling' || raw === 'distributive' || raw === 'composite') return raw;
  return 'tiling';
}

function clampInt(raw: string | undefined, min: number, max: number, fallback: number): number {
  if (!raw || !/^\d+$/.test(raw)) return fallback;
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function createFullCellSet(rows: number, cols: number): Set<string> {
  const set = new Set<string>();
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      set.add(`${r}-${c}`);
    }
  }
  return set;
}

export function AreaMultiplicationStudio({ params, updateParams }: AreaMultiplicationStudioProps) {
  const { playSound, registerKeypadHandler, setActiveSpeechText } = useClassroom();
  const { triggerPrint, triggerDownloadPdf, pdfLoading, pdfNotice, printOverlay } = useWorksheetPrint(buildG3AreaMultiplicationWorksheet);

  const [mode, setMode] = useState<StudioMode>(() => parseMode(params.mode));
  const [tab, setTab] = useState<G3Unit2Tab>(() => parseTab(params.tab));

  const initialRows = clampInt(params.r, 2, 9, 4);
  const initialCols = clampInt(params.c, 2, 9, 7);
  const initialDistCols = Math.max(3, initialCols);
  const initialSplit = clampInt(params.s, 1, initialDistCols - 1, Math.min(5, initialDistCols - 1));
  const initialOuterRows = clampInt(params.or, 4, 9, 6);
  const initialOuterCols = clampInt(params.oc, 4, 9, 7);
  const initialCutRows = clampInt(params.cr, 1, initialOuterRows - 2, Math.min(2, initialOuterRows - 2));
  const initialCutCols = clampInt(params.cc, 1, initialOuterCols - 2, Math.min(3, initialOuterCols - 2));

  // Tiling & Distributive shared dimensions
  const [rows, setRows] = useState(initialRows);
  const [cols, setCols] = useState(initialCols);
  const [splitCol, setSplitCol] = useState(initialSplit);

  // Composite L-shape dimensions
  const [outerRows, setOuterRows] = useState(initialOuterRows);
  const [outerCols, setOuterCols] = useState(initialOuterCols);
  const [cutRows, setCutRows] = useState(initialCutRows);
  const [cutCols, setCutCols] = useState(initialCutCols);
  const [cutMode, setCutMode] = useState<CompositeCutMode>('horizontal');

  // Explore interactive tiling cells
  const [tiledCells, setTiledCells] = useState<Set<string>>(() =>
    createFullCellSet(initialRows, initialCols)
  );

  // Demo custom input drafts + playback
  const [draftR, setDraftR] = useState(() => String(initialRows));
  const [draftC, setDraftC] = useState(() => String(initialCols));
  const [draftSplit, setDraftSplit] = useState(() => String(initialSplit));
  const [draftOR, setDraftOR] = useState(() => String(initialOuterRows));
  const [draftOC, setDraftOC] = useState(() => String(initialOuterCols));
  const [draftCR, setDraftCR] = useState(() => String(initialCutRows));
  const [draftCC, setDraftCC] = useState(() => String(initialCutCols));
  const [demoError, setDemoError] = useState<string | null>(null);
  const [demoStepIdx, setDemoStepIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [speed, setSpeed] = useState<SpeedKey>('normal');

  // Guided state
  const [guidedStep, setGuidedStep] = useState<GuidedStep>(1);
  const [guidedInput, setGuidedInput] = useState('');
  const [guidedFeedback, setGuidedFeedback] = useState<{ ok: boolean; info?: boolean; text: string } | null>(null);
  const [guidedDone, setGuidedDone] = useState(false);
  const guidedInputRef = useRef<HTMLInputElement | null>(null);

  // Sprint state (strictly in-memory)
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintFilter, setSprintFilter] = useState<G3Unit2SprintFilter>('all');
  const [sprintProblem, setSprintProblem] = useState<G3Unit2SprintProblem>(() =>
    generateG3Unit2SprintProblem('all')
  );
  const [sprintInput, setSprintInput] = useState('');
  const [sprintFeedback, setSprintFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [sprintSolved, setSprintSolved] = useState(false);
  const [sprintCutMode, setSprintCutMode] = useState<CompositeCutMode>('horizontal');
  const sprintInputRef = useRef<HTMLInputElement | null>(null);

  // Computed math solutions
  const tilingSol = useMemo(() => solveTilingArea(rows, cols), [rows, cols]);
  const safeDistCols = Math.max(3, cols);
  const safeSplitCol = Math.max(1, Math.min(safeDistCols - 1, splitCol));
  const distSol = useMemo(
    () => solveDistributiveArea(rows, safeDistCols, safeSplitCol),
    [rows, safeDistCols, safeSplitCol]
  );
  const compSol = useMemo(
    () => solveCompositeLShape(outerRows, outerCols, cutRows, cutCols),
    [outerRows, outerCols, cutRows, cutCols]
  );

  const demoSteps = useMemo(() => {
    if (tab === 'tiling') return buildTilingDemoSteps(tilingSol);
    if (tab === 'distributive') return buildDistributiveDemoSteps(distSol);
    return buildCompositeDemoSteps(compSol);
  }, [tab, tilingSol, distSol, compSol]);

  const currentDemoStep = demoSteps[demoStepIdx] ?? demoSteps[0];

  const sprintCompSol = useMemo(() => {
    if (sprintProblem.kind !== 'composite') return null;
    return solveCompositeLShape(
      sprintProblem.outerRows,
      sprintProblem.outerCols,
      sprintProblem.cutRows,
      sprintProblem.cutCols
    );
  }, [sprintProblem]);

  const resetGuided = useCallback(() => {
    setGuidedStep(1);
    setGuidedInput('');
    setGuidedFeedback(null);
    setGuidedDone(false);
  }, []);

  const tabRef = useRef(tab);
  tabRef.current = tab;
  const rowsRef = useRef(rows);
  rowsRef.current = rows;
  const colsRef = useRef(cols);
  colsRef.current = cols;

  useEffect(() => {
    const nextTab = parseTab(params.tab);
    if (nextTab === tabRef.current) return;
    setTab(nextTab);
    setAutoPlay(false);
    setDemoStepIdx(0);
    setDemoError(null);
    if (nextTab === 'distributive' && colsRef.current < 3) {
      const r = Math.max(2, Math.min(9, rowsRef.current));
      setRows(r);
      setCols(5);
      setSplitCol(3);
      setDraftR(String(r));
      setDraftC('5');
      setDraftSplit('3');
      setTiledCells(createFullCellSet(r, 5));
    }
    resetGuided();
  }, [params.tab, resetGuided]);

  const syncTilingDims = useCallback(
    (nextR: number, nextC: number, nextSplit?: number) => {
      const r = Math.max(2, Math.min(9, nextR));
      const c = Math.max(2, Math.min(9, nextC));
      const maxSplit = Math.max(1, c - 1);
      const s = Math.max(1, Math.min(maxSplit, nextSplit ?? splitCol));
      setRows(r);
      setCols(c);
      setSplitCol(s);
      setDraftR(String(r));
      setDraftC(String(c));
      setDraftSplit(String(s));
      setTiledCells(createFullCellSet(r, c));
      setDemoError(null);
      setDemoStepIdx(0);
      setAutoPlay(false);
      updateParams({ r: String(r), c: String(c), s: String(s) });
    },
    [splitCol, updateParams]
  );

  const syncCompositeDims = useCallback(
    (nextOR: number, nextOC: number, nextCR: number, nextCC: number) => {
      const oR = Math.max(4, Math.min(9, nextOR));
      const oC = Math.max(4, Math.min(9, nextOC));
      const cR = Math.max(1, Math.min(oR - 2, nextCR));
      const cC = Math.max(1, Math.min(oC - 2, nextCC));
      setOuterRows(oR);
      setOuterCols(oC);
      setCutRows(cR);
      setCutCols(cC);
      setDraftOR(String(oR));
      setDraftOC(String(oC));
      setDraftCR(String(cR));
      setDraftCC(String(cC));
      setDemoError(null);
      setDemoStepIdx(0);
      setAutoPlay(false);
      updateParams({ or: String(oR), oc: String(oC), cr: String(cR), cc: String(cC) });
    },
    [updateParams]
  );

  const handleModeChange = (nextMode: StudioMode) => {
    setMode(nextMode);
    setAutoPlay(false);
    setDemoStepIdx(0);
    setDemoError(null);
    resetGuided();
    setSprintInput('');
    setSprintFeedback(null);
    setSprintSolved(false);
    updateParams({ mode: nextMode, tab });
  };

  const handleTabChange = (nextTab: G3Unit2Tab) => {
    playSound('click');
    setTab(nextTab);
    setAutoPlay(false);
    setDemoStepIdx(0);
    setDemoError(null);
    if (nextTab === 'distributive' && cols < 3) {
      syncTilingDims(rows, 5, 3);
    }
    resetGuided();
    updateParams({ tab: nextTab });
  };

  // Demo Auto-Play timer (StrictMode-safe: playSound outside state updater)
  useEffect(() => {
    if (mode !== 'demo' || !autoPlay) return;
    if (demoStepIdx >= demoSteps.length - 1) {
      setAutoPlay(false);
      return;
    }
    const timer = window.setTimeout(() => {
      const next = Math.min(demoSteps.length - 1, demoStepIdx + 1);
      playSound(next >= demoSteps.length - 1 ? 'complete' : 'step');
      setDemoStepIdx(next);
    }, SPEED_MS[speed]);
    return () => window.clearTimeout(timer);
  }, [mode, autoPlay, demoStepIdx, demoSteps.length, speed, playSound]);

  // Demo keyboard shortcuts (ArrowLeft / ArrowRight)
  useEffect(() => {
    if (mode !== 'demo') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableEventTarget(e)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setAutoPlay(false);
        const next = Math.min(demoSteps.length - 1, demoStepIdx + 1);
        if (next !== demoStepIdx) {
          playSound(next >= demoSteps.length - 1 ? 'complete' : 'step');
          setDemoStepIdx(next);
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setAutoPlay(false);
        const prev = Math.max(0, demoStepIdx - 1);
        if (prev !== demoStepIdx) {
          playSound('click');
          setDemoStepIdx(prev);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, demoStepIdx, demoSteps.length, playSound]);

  const applyCustomDemo = () => {
    if (tab === 'tiling') {
      const res = validateTilingDims(draftR, draftC);
      if (!res.valid || !res.value) {
        playSound('nudge');
        setDemoError(res.error ?? 'Check your rectangle dimensions.');
        return;
      }
      playSound('click');
      syncTilingDims(res.value.rows, res.value.cols);
      return;
    }

    if (tab === 'distributive') {
      const res = validateDistributiveSplit(draftR, draftC, draftSplit);
      if (!res.valid || !res.value) {
        playSound('nudge');
        setDemoError(res.error ?? 'Check your split dimensions.');
        return;
      }
      playSound('click');
      syncTilingDims(res.value.rows, res.value.cols, res.value.splitCol);
      return;
    }

    const res = validateCompositeLShape(draftOR, draftOC, draftCR, draftCC);
    if (!res.valid || !res.value) {
      playSound('nudge');
      setDemoError(res.error ?? 'Check your L-shape dimensions.');
      return;
    }
    playSound('click');
    syncCompositeDims(
      res.value.outerRows,
      res.value.outerCols,
      res.value.cutRows,
      res.value.cutCols
    );
  };

  // Guided Builder logic
  const activeCompSplit = cutMode === 'horizontal' ? compSol.horizontal : compSol.vertical;

  const guidedPromptText = useMemo(() => {
    if (guidedDone) {
      if (tab === 'tiling') return `Completed! ${tilingSol.rows} × ${tilingSol.cols} = ${tilingSol.area} square units.`;
      if (tab === 'distributive') return `Completed! ${distSol.fullEquation} square units.`;
      return `Completed! ${activeCompSplit.equation} square units.`;
    }
    if (tab === 'tiling') {
      if (guidedStep === 1) return 'Step 1: How many unit squares fit across 1 row (columns)?';
      if (guidedStep === 2) return 'Step 2: How many rows tall is the rectangle?';
      return `Step 3: Multiply ${tilingSol.rows} rows × ${tilingSol.cols} columns to find the total area.`;
    }
    if (tab === 'distributive') {
      if (guidedStep === 1) {
        return `Step 1: Find the area of the amber Left part (${distSol.rows} × ${distSol.leftCols}).`;
      }
      if (guidedStep === 2) {
        return `Step 2: Find the area of the indigo Right part (${distSol.rows} × ${distSol.rightCols}).`;
      }
      return `Step 3: Add both parts (${distSol.leftArea} + ${distSol.rightArea}) to get the total area.`;
    }
    // composite
    if (guidedStep === 1) {
      return `Step 1: Find the area of the amber ${activeCompSplit.rectA.label} (${activeCompSplit.rectA.rows} × ${activeCompSplit.rectA.cols}).`;
    }
    if (guidedStep === 2) {
      return `Step 2: Find the area of the indigo ${activeCompSplit.rectB.label} (${activeCompSplit.rectB.rows} × ${activeCompSplit.rectB.cols}).`;
    }
    return `Step 3: Add ${activeCompSplit.rectA.area} + ${activeCompSplit.rectB.area} to find the total L-shape area.`;
  }, [guidedDone, tab, guidedStep, tilingSol, distSol, activeCompSplit]);

  const handleGuidedCheck = useCallback(() => {
    if (guidedDone) return;
    const trimmed = guidedInput.trim();
    if (!trimmed || !/^\d+$/.test(trimmed)) {
      playSound('nudge');
      setGuidedFeedback({ ok: false, text: 'Enter a whole number first.' });
      return;
    }
    const val = Number.parseInt(trimmed, 10);

    if (tab === 'tiling') {
      if (guidedStep === 1) {
        if (val === tilingSol.cols) {
          playSound('correct');
          setGuidedFeedback({ ok: true, text: `Yes! Each row holds ${tilingSol.cols} unit squares.` });
          setGuidedStep(2);
          setGuidedInput('');
        } else {
          playSound('nudge');
          setGuidedFeedback({
            ok: false,
            text:
              val === tilingSol.rows
                ? `${val} is the number of rows (height). Count the squares across ONE horizontal row!`
                : `Look at the top bracket — how many unit squares wide is one row?`,
          });
        }
        return;
      }
      if (guidedStep === 2) {
        if (val === tilingSol.rows) {
          playSound('correct');
          setGuidedFeedback({
            ok: true,
            text: `Great! There are ${tilingSol.rows} rows of ${tilingSol.cols}. Now multiply to find the total area!`,
          });
          setGuidedStep(3);
          setGuidedInput('');
        } else {
          playSound('nudge');
          setGuidedFeedback({
            ok: false,
            text:
              val === tilingSol.cols
                ? `${val} is the number of columns. Count the rows going down the side!`
                : `Look at the left bracket — how many rows tall is the rectangle?`,
          });
        }
        return;
      }
      const fb = getTilingFeedback(trimmed, tilingSol.rows, tilingSol.cols);
      if (fb.ok) {
        playSound('complete');
        setGuidedDone(true);
        setGuidedFeedback({ ok: true, text: fb.message });
      } else {
        playSound('nudge');
        setGuidedFeedback({ ok: false, text: fb.message });
      }
      return;
    }

    if (tab === 'distributive') {
      if (guidedStep === 1) {
        if (val === distSol.leftArea) {
          playSound('correct');
          setGuidedFeedback({
            ok: true,
            text: `Right! Left part: ${distSol.rows} × ${distSol.leftCols} = ${distSol.leftArea} sq units.`,
          });
          setGuidedStep(2);
          setGuidedInput('');
        } else {
          playSound('nudge');
          const trap = getTilingFeedback(trimmed, distSol.rows, distSol.leftCols);
          setGuidedFeedback({ ok: false, text: trap.message });
        }
        return;
      }
      if (guidedStep === 2) {
        if (val === distSol.rightArea) {
          playSound('correct');
          setGuidedFeedback({
            ok: true,
            text: `Nice! Right part: ${distSol.rows} × ${distSol.rightCols} = ${distSol.rightArea} sq units. Now add both parts!`,
          });
          setGuidedStep(3);
          setGuidedInput('');
        } else {
          playSound('nudge');
          const trap = getTilingFeedback(trimmed, distSol.rows, distSol.rightCols);
          setGuidedFeedback({ ok: false, text: trap.message });
        }
        return;
      }
      const fb = getDistributiveFeedback(trimmed, distSol.rows, distSol.cols, distSol.splitCol);
      if (fb.ok) {
        playSound('complete');
        setGuidedDone(true);
        setGuidedFeedback({ ok: true, text: fb.message });
      } else {
        playSound('nudge');
        setGuidedFeedback({ ok: false, text: fb.message });
      }
      return;
    }

    // composite
    if (guidedStep === 1) {
      if (val === activeCompSplit.rectA.area) {
        playSound('correct');
        setGuidedFeedback({
          ok: true,
          text: `Yes! ${activeCompSplit.rectA.label} = ${activeCompSplit.rectA.rows} × ${activeCompSplit.rectA.cols} = ${activeCompSplit.rectA.area}.`,
        });
        setGuidedStep(2);
        setGuidedInput('');
      } else {
        playSound('nudge');
        const trap = getTilingFeedback(trimmed, activeCompSplit.rectA.rows, activeCompSplit.rectA.cols);
        setGuidedFeedback({ ok: false, text: trap.message });
      }
      return;
    }
    if (guidedStep === 2) {
      if (val === activeCompSplit.rectB.area) {
        playSound('correct');
        setGuidedFeedback({
          ok: true,
          text: `Got it! ${activeCompSplit.rectB.label} = ${activeCompSplit.rectB.rows} × ${activeCompSplit.rectB.cols} = ${activeCompSplit.rectB.area}. Now add them!`,
        });
        setGuidedStep(3);
        setGuidedInput('');
      } else {
        playSound('nudge');
        const trap = getTilingFeedback(trimmed, activeCompSplit.rectB.rows, activeCompSplit.rectB.cols);
        setGuidedFeedback({ ok: false, text: trap.message });
      }
      return;
    }
    const fb = getCompositeFeedback(trimmed, compSol);
    if (fb.ok) {
      playSound('complete');
      setGuidedDone(true);
      setGuidedFeedback({ ok: true, text: fb.message });
    } else {
      playSound('nudge');
      setGuidedFeedback({ ok: false, text: fb.message });
    }
  }, [guidedDone, guidedInput, tab, guidedStep, tilingSol, distSol, activeCompSplit, compSol, playSound]);

  const handleGuidedShowStep = () => {
    if (guidedDone) return;
    playSound('step');
    if (tab === 'tiling') {
      if (guidedStep === 1) {
        setGuidedFeedback({
          ok: true,
          info: true,
          text: `Shown Step 1: 1 row has ${tilingSol.cols} unit squares across.`,
        });
        setGuidedStep(2);
        setGuidedInput('');
      } else if (guidedStep === 2) {
        setGuidedFeedback({
          ok: true,
          info: true,
          text: `Shown Step 2: There are ${tilingSol.rows} rows down the side.`,
        });
        setGuidedStep(3);
        setGuidedInput('');
      } else {
        setGuidedDone(true);
        setGuidedFeedback({
          ok: true,
          info: true,
          text: `Shown Step 3: ${tilingSol.rows} × ${tilingSol.cols} = ${tilingSol.area} square units.`,
        });
        setGuidedInput('');
      }
      return;
    }

    if (tab === 'distributive') {
      if (guidedStep === 1) {
        setGuidedFeedback({
          ok: true,
          info: true,
          text: `Shown Step 1: Left part is ${distSol.rows} × ${distSol.leftCols} = ${distSol.leftArea}.`,
        });
        setGuidedStep(2);
        setGuidedInput('');
      } else if (guidedStep === 2) {
        setGuidedFeedback({
          ok: true,
          info: true,
          text: `Shown Step 2: Right part is ${distSol.rows} × ${distSol.rightCols} = ${distSol.rightArea}.`,
        });
        setGuidedStep(3);
        setGuidedInput('');
      } else {
        setGuidedDone(true);
        setGuidedFeedback({
          ok: true,
          info: true,
          text: `Shown Step 3: ${distSol.leftArea} + ${distSol.rightArea} = ${distSol.totalArea} square units.`,
        });
        setGuidedInput('');
      }
      return;
    }

    if (guidedStep === 1) {
      setGuidedFeedback({
        ok: true,
        info: true,
        text: `Shown Step 1: ${activeCompSplit.rectA.label} is ${activeCompSplit.rectA.rows} × ${activeCompSplit.rectA.cols} = ${activeCompSplit.rectA.area}.`,
      });
      setGuidedStep(2);
      setGuidedInput('');
    } else if (guidedStep === 2) {
      setGuidedFeedback({
        ok: true,
        info: true,
        text: `Shown Step 2: ${activeCompSplit.rectB.label} is ${activeCompSplit.rectB.rows} × ${activeCompSplit.rectB.cols} = ${activeCompSplit.rectB.area}.`,
      });
      setGuidedStep(3);
      setGuidedInput('');
    } else {
      setGuidedDone(true);
      setGuidedFeedback({
        ok: true,
        info: true,
        text: `Shown Step 3: ${activeCompSplit.rectA.area} + ${activeCompSplit.rectB.area} = ${compSol.totalArea} square units.`,
      });
      setGuidedInput('');
    }
  };

  const handleNextGuidedProblem = () => {
    playSound('click');
    const next = generateG3Unit2SprintProblem(tab);
    if (next.kind === 'tiling') {
      syncTilingDims(next.rows, next.cols);
    } else if (next.kind === 'distributive') {
      syncTilingDims(next.rows, next.cols, next.splitCol);
    } else {
      syncCompositeDims(next.outerRows, next.outerCols, next.cutRows, next.cutCols);
    }
    resetGuided();
  };

  // Sprint logic
  const handleSprintCheck = useCallback(() => {
    if (sprintSolved) return;
    let fb;
    if (sprintProblem.kind === 'tiling') {
      fb = getTilingFeedback(sprintInput, sprintProblem.rows, sprintProblem.cols);
    } else if (sprintProblem.kind === 'distributive') {
      fb = getDistributiveFeedback(
        sprintInput,
        sprintProblem.rows,
        sprintProblem.cols,
        sprintProblem.splitCol
      );
    } else {
      const sol = solveCompositeLShape(
        sprintProblem.outerRows,
        sprintProblem.outerCols,
        sprintProblem.cutRows,
        sprintProblem.cutCols
      );
      fb = getCompositeFeedback(sprintInput, sol);
    }

    if (fb.ok) {
      playSound('correct');
      setSprintSolved(true);
      setSprintFeedback({ ok: true, text: fb.message });
      setSprintStats((prev) => ({
        score: prev.score + 20,
        streak: prev.streak + 1,
        attempts: prev.attempts + 1,
        correct: prev.correct + 1,
        solved: prev.solved + 1,
      }));
    } else {
      playSound('nudge');
      setSprintFeedback({ ok: false, text: fb.message });
      setSprintStats((prev) => ({
        ...prev,
        streak: 0,
        attempts: prev.attempts + 1,
      }));
    }
  }, [sprintSolved, sprintProblem, sprintInput, playSound]);

  const handleNextSprintProblem = (filterOverride?: G3Unit2SprintFilter) => {
    playSound('click');
    const next = generateG3Unit2SprintProblem(
      filterOverride ?? sprintFilter,
      Math.random,
      sprintProblem.key
    );
    setSprintProblem(next);
    if (next.kind === 'composite') {
      setSprintCutMode(next.cutMode);
    }
    setSprintInput('');
    setSprintFeedback(null);
    setSprintSolved(false);
    window.setTimeout(() => sprintInputRef.current?.focus(), 0);
  };

  // On-screen keypad handler
  useEffect(() => {
    if (mode === 'guided' && !guidedDone) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') handleGuidedCheck();
        else if (key === 'BACKSPACE') setGuidedInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setGuidedInput('');
        else if (key !== '.') setGuidedInput((v) => (v.length < 3 ? v + key : v));
      });
      return () => registerKeypadHandler(null);
    }
    if (mode === 'sprint' && !sprintSolved) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') handleSprintCheck();
        else if (key === 'BACKSPACE') setSprintInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setSprintInput('');
        else if (key !== '.') setSprintInput((v) => (v.length < 3 ? v + key : v));
      });
      return () => registerKeypadHandler(null);
    }
    registerKeypadHandler(null);
  }, [mode, guidedDone, sprintSolved, handleGuidedCheck, handleSprintCheck, registerKeypadHandler]);

  // Speech text
  const activeSpeechText = useMemo(() => {
    if (mode === 'explore') {
      if (tab === 'tiling') {
        return `${tilingSol.rows} rows of ${tilingSol.cols} unit squares. ${tilingSol.rows} times ${tilingSol.cols} equals ${tilingSol.area} square units.`;
      }
      if (tab === 'distributive') {
        return `Distributive split: ${distSol.rows} times ${distSol.cols} split into ${distSol.rows} times ${distSol.leftCols} plus ${distSol.rows} times ${distSol.rightCols}, equals ${distSol.leftArea} plus ${distSol.rightArea}, equals ${distSol.totalArea} square units.`;
      }
      return `Composite L-shape with total area ${compSol.totalArea} square units. ${cutMode === 'horizontal' ? 'Horizontal' : 'Vertical'} cut splits it into ${activeCompSplit.rectA.area} plus ${activeCompSplit.rectB.area}.`;
    }
    if (mode === 'demo') {
      return `Step ${currentDemoStep.stepNumber}: ${currentDemoStep.title}. ${currentDemoStep.narration}`;
    }
    if (mode === 'guided') {
      return guidedFeedback?.text ? guidedFeedback.text : guidedPromptText;
    }
    if (sprintFeedback?.text) return sprintFeedback.text;
    return sprintProblem.prompt;
  }, [
    mode,
    tab,
    tilingSol,
    distSol,
    compSol,
    cutMode,
    activeCompSplit,
    currentDemoStep,
    guidedFeedback,
    guidedPromptText,
    sprintFeedback,
    sprintProblem,
  ]);

  useEffect(() => {
    setActiveSpeechText(activeSpeechText);
  }, [activeSpeechText, setActiveSpeechText]);

  useEffect(() => {
    return () => {
      setActiveSpeechText(null);
      stopSpeaking();
    };
  }, [setActiveSpeechText]);

  const handleToggleCell = (r: number, c: number) => {
    playSound('click');
    const key = `${r}-${c}`;
    setTiledCells((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  // Determine Demo visual highlight settings
  const demoCutMode: CompositeCutMode =
    mode === 'demo' && currentDemoStep.cutMode ? currentDemoStep.cutMode : cutMode;

  return (
    <main className="mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wide text-amber-900">
            Grade 3 · Unit 2
          </span>
          <span className="rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[var(--ink-muted)]">
            3.MD.C.5–7
          </span>
          <h1 className="text-lg font-black tracking-tight text-[var(--ink)] sm:text-xl">
            Area and Multiplication
          </h1>
        </div>
      </div>

      <ModeSwitcher
        mode={mode}
        onChange={handleModeChange}
        colorKey={COLOR_KEY}
        onPrintWorksheet={triggerPrint}
        onDownloadPdf={triggerDownloadPdf}
        pdfLoading={pdfLoading}
        pdfNotice={pdfNotice}
      />

      <div className="mb-1 flex flex-wrap items-start gap-2">
        <QuickTipCard
          title="How to Find Area"
          steps={[
            {
              label: 'Tile with unit squares',
              detail: 'Count how many unit squares fit in 1 row and how many rows cover the rectangle without gaps.',
              roleClass: 'role-amber',
            },
            {
              label: 'Multiply side lengths',
              detail: 'Multiply rows × columns (or split a big rectangle into two friendly parts using the distributive property).',
              roleClass: 'role-emerald',
            },
            {
              label: 'Split L-shapes',
              detail: 'Cut composite shapes into two rectangles (horizontally or vertically), find each area, then add them.',
              roleClass: 'role-indigo',
            },
          ]}
          commonMistake="Area measures the square units INSIDE a shape (rows × cols). Don't add the outer edge lengths (perimeter)!"
        />
        <StoryContextCard
          className="mb-3"
          problem={buildWordProblem(
            mode === 'sprint'
              ? sprintProblem.kind === 'tiling'
                ? { kind: 'g3-area-multiplication', sub: 'tiling', rows: sprintProblem.rows, cols: sprintProblem.cols }
                : sprintProblem.kind === 'distributive'
                  ? {
                      kind: 'g3-area-multiplication',
                      sub: 'distributive',
                      rows: sprintProblem.rows,
                      cols: sprintProblem.cols,
                      splitCol: sprintProblem.splitCol,
                    }
                  : {
                      kind: 'g3-area-multiplication',
                      sub: 'composite',
                      outerRows: sprintProblem.outerRows,
                      outerCols: sprintProblem.outerCols,
                      cutRows: sprintProblem.cutRows,
                      cutCols: sprintProblem.cutCols,
                    }
              : tab === 'tiling'
                ? { kind: 'g3-area-multiplication', sub: 'tiling', rows, cols }
                : tab === 'distributive'
                  ? {
                      kind: 'g3-area-multiplication',
                      sub: 'distributive',
                      rows,
                      cols: safeDistCols,
                      splitCol: safeSplitCol,
                    }
                  : {
                      kind: 'g3-area-multiplication',
                      sub: 'composite',
                      outerRows,
                      outerCols,
                      cutRows,
                      cutCols,
                    }
          )}
        />
      </div>

      <section className="studio-card min-w-0 rounded-3xl p-3 sm:p-5">
        {mode === 'sprint' && (
          <SprintScoreboard
            stats={sprintStats}
            onReset={() => {
              playSound('click');
              setSprintStats(INITIAL_SPRINT_STATS);
            }}
          />
        )}

        {/* Sub-tab bar + Speak button */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          {mode !== 'sprint' ? (
            <div
              role="tablist"
              aria-label="Area and multiplication topics"
              className="flex flex-wrap gap-1 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1"
            >
              {TAB_ITEMS.map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleTabChange(item.id)}
                    className={`min-h-[44px] rounded-xl px-3 py-1.5 text-xs font-extrabold transition sm:text-sm ${
                      active
                        ? 'bg-amber-700 text-white shadow-sm'
                        : 'text-[var(--ink-muted)] hover:bg-white/70 hover:text-[var(--ink)]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                Topic:
              </span>
              {(
                [
                  { id: 'all', label: 'All Topics' },
                  { id: 'tiling', label: 'Tiling' },
                  { id: 'distributive', label: 'Distributive' },
                  { id: 'composite', label: 'L-Shapes' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={sprintFilter === opt.id}
                  onClick={() => {
                    setSprintFilter(opt.id);
                    handleNextSprintProblem(opt.id);
                  }}
                  className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                    sprintFilter === opt.id
                      ? 'border-amber-700 bg-amber-700 text-white shadow-xs'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-amber-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          <SpeakButton text={activeSpeechText} />
        </div>

        {/* Main workspace grid (controls/prompt + visual SVG board) */}
        <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
          {/* Left column: Mode-specific controls & prompts */}
          <div className="min-w-0 space-y-3">
            {mode === 'explore' && tab === 'tiling' && (
              <div className="space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/80 p-3">
                <div className="rounded-xl border border-amber-300/80 bg-white p-2.5">
                  <div className="mb-1 flex items-center justify-between">
                    <label htmlFor="tiling-rows" className="text-xs font-extrabold text-amber-900">
                      Rows / Height (2–9)
                    </label>
                    <span className="tabular-nums rounded-md border border-amber-300 bg-amber-100 px-2 py-0.5 text-sm font-black text-amber-950">
                      {rows}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Decrease rows"
                      disabled={rows <= 2}
                      onClick={() => {
                        playSound('click');
                        syncTilingDims(rows - 1, cols);
                      }}
                      className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white hover:bg-amber-50 disabled:opacity-40"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <input
                      id="tiling-rows"
                      type="range"
                      min={2}
                      max={9}
                      value={rows}
                      onChange={(e) => syncTilingDims(Number(e.target.value), cols)}
                      className="w-full accent-amber-700"
                    />
                    <button
                      type="button"
                      aria-label="Increase rows"
                      disabled={rows >= 9}
                      onClick={() => {
                        playSound('click');
                        syncTilingDims(rows + 1, cols);
                      }}
                      className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white hover:bg-amber-50 disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-300/80 bg-white p-2.5">
                  <div className="mb-1 flex items-center justify-between">
                    <label htmlFor="tiling-cols" className="text-xs font-extrabold text-slate-800">
                      Columns / Width (2–9)
                    </label>
                    <span className="tabular-nums rounded-md border border-slate-300 bg-slate-100 px-2 py-0.5 text-sm font-black text-slate-900">
                      {cols}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Decrease columns"
                      disabled={cols <= 2}
                      onClick={() => {
                        playSound('click');
                        syncTilingDims(rows, cols - 1);
                      }}
                      className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white hover:bg-slate-100 disabled:opacity-40"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <input
                      id="tiling-cols"
                      type="range"
                      min={2}
                      max={9}
                      value={cols}
                      onChange={(e) => syncTilingDims(rows, Number(e.target.value))}
                      className="w-full accent-slate-700"
                    />
                    <button
                      type="button"
                      aria-label="Increase columns"
                      disabled={cols >= 9}
                      onClick={() => {
                        playSound('click');
                        syncTilingDims(rows, cols + 1);
                      }}
                      className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white hover:bg-slate-100 disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setTiledCells(createFullCellSet(rows, cols));
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-700 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-amber-800"
                  >
                    <Grid2x2 className="h-3.5 w-3.5" />
                    Fill All Squares
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setTiledCells(new Set());
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3.5 py-2 text-xs font-extrabold text-[var(--ink-muted)] hover:bg-slate-100"
                  >
                    <Eraser className="h-3.5 w-3.5" />
                    Clear Tiles
                  </button>
                  <span className="text-[11px] font-semibold text-[var(--ink-soft)]">
                    Tap squares on the grid to tile or untile!
                  </span>
                </div>

                <div className="rounded-xl border border-emerald-300 bg-emerald-50/80 p-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wide text-emerald-800">
                      Area Equation
                    </span>
                    <span className="tabular-nums text-xl font-black text-emerald-950">
                      {tilingSol.equation} sq units
                    </span>
                  </div>
                  <div className="tabular-nums mt-1 text-xs font-bold text-emerald-900">
                    Tiled now: {tiledCells.size} / {tilingSol.area} · Repeated addition: {tilingSol.repeatedAddition}
                  </div>
                </div>
              </div>
            )}

            {mode === 'explore' && tab === 'distributive' && (
              <div className="space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/80 p-3">
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-300/80 bg-white p-2.5">
                    <div className="mb-1 flex items-center justify-between">
                      <span className="text-xs font-extrabold text-slate-800">Rows (2–9)</span>
                      <span className="tabular-nums rounded border border-slate-300 bg-slate-100 px-2 py-0.5 text-sm font-black">
                        {rows}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="Decrease rows"
                        disabled={rows <= 2}
                        onClick={() => {
                          playSound('click');
                          syncTilingDims(rows - 1, safeDistCols, safeSplitCol);
                        }}
                        className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white hover:bg-slate-100 disabled:opacity-40"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <input
                        type="range"
                        aria-label="Rows"
                        min={2}
                        max={9}
                        value={rows}
                        onChange={(e) => syncTilingDims(Number(e.target.value), safeDistCols, safeSplitCol)}
                        className="w-full accent-slate-700"
                      />
                      <button
                        type="button"
                        aria-label="Increase rows"
                        disabled={rows >= 9}
                        onClick={() => {
                          playSound('click');
                          syncTilingDims(rows + 1, safeDistCols, safeSplitCol);
                        }}
                        className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white hover:bg-slate-100 disabled:opacity-40"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-300/80 bg-white p-2.5">
                    <div className="mb-1 flex items-center justify-between">
                      <span className="text-xs font-extrabold text-slate-800">Total Cols (3–9)</span>
                      <span className="tabular-nums rounded border border-slate-300 bg-slate-100 px-2 py-0.5 text-sm font-black">
                        {safeDistCols}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="Decrease columns"
                        disabled={safeDistCols <= 3}
                        onClick={() => {
                          playSound('click');
                          syncTilingDims(rows, safeDistCols - 1, safeSplitCol);
                        }}
                        className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white hover:bg-slate-100 disabled:opacity-40"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <input
                        type="range"
                        aria-label="Total columns"
                        min={3}
                        max={9}
                        value={safeDistCols}
                        onChange={(e) => syncTilingDims(rows, Number(e.target.value), safeSplitCol)}
                        className="w-full accent-slate-700"
                      />
                      <button
                        type="button"
                        aria-label="Increase columns"
                        disabled={safeDistCols >= 9}
                        onClick={() => {
                          playSound('click');
                          syncTilingDims(rows, safeDistCols + 1, safeSplitCol);
                        }}
                        className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white hover:bg-slate-100 disabled:opacity-40"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-amber-300 bg-white p-2.5">
                  <div className="mb-1 flex items-center justify-between">
                    <label htmlFor="explore-split-col" className="text-xs font-extrabold text-amber-900">
                      Split Column ({distSol.leftCols} amber + {distSol.rightCols} indigo)
                    </label>
                    <span className="tabular-nums rounded border border-amber-300 bg-amber-100 px-2 py-0.5 text-xs font-black text-amber-950">
                      Cut at {distSol.leftCols}
                    </span>
                  </div>
                  <input
                    id="explore-split-col"
                    type="range"
                    min={1}
                    max={safeDistCols - 1}
                    value={distSol.splitCol}
                    onChange={(e) => {
                      playSound('click');
                      syncTilingDims(rows, safeDistCols, Number(e.target.value));
                    }}
                    className="w-full accent-amber-700"
                  />
                </div>

                <div className="space-y-1.5 rounded-xl border border-emerald-300 bg-emerald-50/80 p-3">
                  <div className="tabular-nums text-sm font-black text-amber-950">
                    Left Part: {distSol.rows} × {distSol.leftCols} = {distSol.leftArea}
                  </div>
                  <div className="tabular-nums text-sm font-black text-indigo-950">
                    Right Part: {distSol.rows} × {distSol.rightCols} = {distSol.rightArea}
                  </div>
                  <div className="tabular-nums border-t border-emerald-300 pt-1.5 text-base font-black text-emerald-950">
                    Total: {distSol.fullEquation} sq units
                  </div>
                </div>
              </div>
            )}

            {mode === 'explore' && tab === 'composite' && (
              <div className="space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/80 p-3">
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-300/80 bg-white p-2.5">
                    <div className="mb-1 flex items-center justify-between text-xs font-extrabold text-slate-800">
                      <span>Outer Height (4–9)</span>
                      <span className="tabular-nums rounded bg-slate-100 px-2 py-0.5 font-black">{outerRows}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Decrease outer height"
                        disabled={outerRows <= 4}
                        onClick={() => {
                          playSound('click');
                          syncCompositeDims(outerRows - 1, outerCols, cutRows, cutCols);
                        }}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white hover:bg-slate-100 disabled:opacity-40"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Increase outer height"
                        disabled={outerRows >= 9}
                        onClick={() => {
                          playSound('click');
                          syncCompositeDims(outerRows + 1, outerCols, cutRows, cutCols);
                        }}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white hover:bg-slate-100 disabled:opacity-40"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-300/80 bg-white p-2.5">
                    <div className="mb-1 flex items-center justify-between text-xs font-extrabold text-slate-800">
                      <span>Outer Width (4–9)</span>
                      <span className="tabular-nums rounded bg-slate-100 px-2 py-0.5 font-black">{outerCols}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Decrease outer width"
                        disabled={outerCols <= 4}
                        onClick={() => {
                          playSound('click');
                          syncCompositeDims(outerRows, outerCols - 1, cutRows, cutCols);
                        }}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white hover:bg-slate-100 disabled:opacity-40"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Increase outer width"
                        disabled={outerCols >= 9}
                        onClick={() => {
                          playSound('click');
                          syncCompositeDims(outerRows, outerCols + 1, cutRows, cutCols);
                        }}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white hover:bg-slate-100 disabled:opacity-40"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="rounded-xl border border-rose-300/80 bg-white p-2.5">
                    <div className="mb-1 flex items-center justify-between text-xs font-extrabold text-rose-900">
                      <span>Cutout Height</span>
                      <span className="tabular-nums rounded bg-rose-50 px-2 py-0.5 font-black">{cutRows}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Decrease cutout height"
                        disabled={cutRows <= 1}
                        onClick={() => {
                          playSound('click');
                          syncCompositeDims(outerRows, outerCols, cutRows - 1, cutCols);
                        }}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white hover:bg-rose-50 disabled:opacity-40"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Increase cutout height"
                        disabled={cutRows >= outerRows - 2}
                        onClick={() => {
                          playSound('click');
                          syncCompositeDims(outerRows, outerCols, cutRows + 1, cutCols);
                        }}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white hover:bg-rose-50 disabled:opacity-40"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="rounded-xl border border-rose-300/80 bg-white p-2.5">
                    <div className="mb-1 flex items-center justify-between text-xs font-extrabold text-rose-900">
                      <span>Cutout Width</span>
                      <span className="tabular-nums rounded bg-rose-50 px-2 py-0.5 font-black">{cutCols}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Decrease cutout width"
                        disabled={cutCols <= 1}
                        onClick={() => {
                          playSound('click');
                          syncCompositeDims(outerRows, outerCols, cutRows, cutCols - 1);
                        }}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white hover:bg-rose-50 disabled:opacity-40"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Increase cutout width"
                        disabled={cutCols >= outerCols - 2}
                        onClick={() => {
                          playSound('click');
                          syncCompositeDims(outerRows, outerCols, cutRows, cutCols + 1);
                        }}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white hover:bg-rose-50 disabled:opacity-40"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 rounded-xl border border-emerald-300 bg-emerald-50/80 p-3">
                  <div className="text-xs font-extrabold uppercase tracking-wide text-emerald-800">
                    Both Splits Match!
                  </div>
                  <div className="tabular-nums text-xs font-bold text-[var(--ink)]">
                    Horizontal: {compSol.horizontal.equation}
                  </div>
                  <div className="tabular-nums text-xs font-bold text-[var(--ink)]">
                    Vertical: {compSol.vertical.equation}
                  </div>
                  <div className="tabular-nums border-t border-emerald-300 pt-1 text-base font-black text-emerald-950">
                    Total L-Shape Area = {compSol.totalArea} sq units
                  </div>
                </div>
              </div>
            )}

            {mode === 'demo' && (
              <div className="space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/80 p-3">
                {/* Presets */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                    Presets:
                  </span>
                  {tab === 'tiling' &&
                    TILING_PRESETS.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          syncTilingDims(p.rows, p.cols);
                        }}
                        className={`min-h-[44px] rounded-lg border px-3 py-1.5 text-xs font-extrabold tabular-nums transition ${
                          rows === p.rows && cols === p.cols
                            ? 'border-amber-600 bg-amber-100 text-amber-950'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-amber-50'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  {tab === 'distributive' &&
                    DISTRIBUTIVE_PRESETS.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          syncTilingDims(p.rows, p.cols, p.splitCol);
                        }}
                        className={`min-h-[44px] rounded-lg border px-3 py-1.5 text-xs font-extrabold tabular-nums transition ${
                          rows === p.rows && safeDistCols === p.cols && safeSplitCol === p.splitCol
                            ? 'border-amber-600 bg-amber-100 text-amber-950'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-amber-50'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  {tab === 'composite' &&
                    COMPOSITE_PRESETS.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          syncCompositeDims(p.outerRows, p.outerCols, p.cutRows, p.cutCols);
                        }}
                        className={`min-h-[44px] rounded-lg border px-3 py-1.5 text-xs font-extrabold tabular-nums transition ${
                          outerRows === p.outerRows &&
                          outerCols === p.outerCols &&
                          cutRows === p.cutRows &&
                          cutCols === p.cutCols
                            ? 'border-amber-600 bg-amber-100 text-amber-950'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-amber-50'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                </div>

                {/* Custom Loader */}
                <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white p-2">
                  {tab !== 'composite' ? (
                    <>
                      <label htmlFor="demo-rows" className="text-[11px] font-bold text-[var(--ink-soft)]">
                        Rows
                      </label>
                      <input
                        id="demo-rows"
                        type="text"
                        inputMode="numeric"
                        value={draftR}
                        onChange={(e) => setDraftR(e.target.value)}
                        className="min-h-[44px] w-12 rounded-lg border border-[var(--border-warm)] bg-white px-2 py-1 text-center text-xs font-black tabular-nums"
                      />
                      <label htmlFor="demo-cols" className="text-[11px] font-bold text-[var(--ink-soft)]">
                        Cols
                      </label>
                      <input
                        id="demo-cols"
                        type="text"
                        inputMode="numeric"
                        value={draftC}
                        onChange={(e) => setDraftC(e.target.value)}
                        className="min-h-[44px] w-12 rounded-lg border border-[var(--border-warm)] bg-white px-2 py-1 text-center text-xs font-black tabular-nums"
                      />
                      {tab === 'distributive' && (
                        <>
                          <label htmlFor="demo-split" className="text-[11px] font-bold text-[var(--ink-soft)]">
                            Split
                          </label>
                          <input
                            id="demo-split"
                            type="text"
                            inputMode="numeric"
                            value={draftSplit}
                            onChange={(e) => setDraftSplit(e.target.value)}
                            className="min-h-[44px] w-12 rounded-lg border border-[var(--border-warm)] bg-white px-2 py-1 text-center text-xs font-black tabular-nums"
                          />
                        </>
                      )}
                    </>
                  ) : (
                    <>
                      <label htmlFor="demo-or" className="text-[11px] font-bold text-[var(--ink-soft)]">
                        H
                      </label>
                      <input
                        id="demo-or"
                        type="text"
                        inputMode="numeric"
                        value={draftOR}
                        onChange={(e) => setDraftOR(e.target.value)}
                        className="min-h-[44px] w-11 rounded-lg border border-[var(--border-warm)] bg-white px-1.5 py-1 text-center text-xs font-black tabular-nums"
                      />
                      <label htmlFor="demo-oc" className="text-[11px] font-bold text-[var(--ink-soft)]">
                        W
                      </label>
                      <input
                        id="demo-oc"
                        type="text"
                        inputMode="numeric"
                        value={draftOC}
                        onChange={(e) => setDraftOC(e.target.value)}
                        className="min-h-[44px] w-11 rounded-lg border border-[var(--border-warm)] bg-white px-1.5 py-1 text-center text-xs font-black tabular-nums"
                      />
                      <label htmlFor="demo-cr" className="text-[11px] font-bold text-[var(--ink-soft)]">
                        CutH
                      </label>
                      <input
                        id="demo-cr"
                        type="text"
                        inputMode="numeric"
                        value={draftCR}
                        onChange={(e) => setDraftCR(e.target.value)}
                        className="min-h-[44px] w-11 rounded-lg border border-[var(--border-warm)] bg-white px-1.5 py-1 text-center text-xs font-black tabular-nums"
                      />
                      <label htmlFor="demo-cc" className="text-[11px] font-bold text-[var(--ink-soft)]">
                        CutW
                      </label>
                      <input
                        id="demo-cc"
                        type="text"
                        inputMode="numeric"
                        value={draftCC}
                        onChange={(e) => setDraftCC(e.target.value)}
                        className="min-h-[44px] w-11 rounded-lg border border-[var(--border-warm)] bg-white px-1.5 py-1 text-center text-xs font-black tabular-nums"
                      />
                    </>
                  )}
                  <button
                    type="button"
                    onClick={applyCustomDemo}
                    className="ml-auto min-h-[44px] rounded-lg bg-amber-700 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-amber-800"
                  >
                    Load
                  </button>
                </div>

                {demoError && (
                  <div role="status" aria-live="polite" className="role-rose rounded-xl border px-3 py-2 text-xs font-bold">{demoError}</div>
                )}

                {/* Narration Banner */}
                <div className="animate-step-pop rounded-xl border border-indigo-200 bg-white p-3">
                  <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-indigo-800">
                      Step {currentDemoStep.stepNumber} of {demoSteps.length}: {currentDemoStep.title}
                    </span>
                    <span className="tabular-nums rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-xs font-black text-emerald-900 sm:text-sm">
                      {currentDemoStep.equationDisplay}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[var(--ink)]">{currentDemoStep.narration}</p>
                </div>

                {/* Playback Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={demoStepIdx === 0}
                      onClick={() => {
                        playSound('click');
                        setAutoPlay(false);
                        setDemoStepIdx((i) => Math.max(0, i - 1));
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-extrabold text-[var(--ink)] hover:bg-slate-100 disabled:opacity-40"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Prev Step
                    </button>
                    <button
                      type="button"
                      disabled={demoStepIdx >= demoSteps.length - 1}
                      onClick={() => {
                        const next = Math.min(demoSteps.length - 1, demoStepIdx + 1);
                        playSound(next >= demoSteps.length - 1 ? 'complete' : 'step');
                        setAutoPlay(false);
                        setDemoStepIdx(next);
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-amber-700 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-amber-800 disabled:opacity-40"
                    >
                      Next Step
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-pressed={autoPlay}
                      onClick={() => {
                        playSound('click');
                        if (demoStepIdx >= demoSteps.length - 1) setDemoStepIdx(0);
                        setAutoPlay((v) => !v);
                      }}
                      className={`inline-flex min-h-[44px] items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-extrabold ${
                        autoPlay
                          ? 'border-amber-500 bg-amber-100 text-amber-950'
                          : 'border-teal-700 bg-teal-700 text-white hover:bg-teal-800'
                      }`}
                    >
                      {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      {autoPlay ? 'Pause' : 'Auto-Play'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setAutoPlay(false);
                        setDemoStepIdx(0);
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--ink-muted)] hover:bg-slate-100"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white p-1">
                      {(['slow', 'normal', 'fast'] as const).map((s) => (
                        <button
                          key={s}
                          type="button"
                          aria-pressed={speed === s}
                          onClick={() => setSpeed(s)}
                          className={`min-h-[44px] rounded-lg px-2.5 py-1.5 text-[11px] font-bold capitalize transition ${
                            speed === s
                              ? 'bg-indigo-100 text-indigo-900'
                              : 'text-[var(--ink-soft)] hover:bg-slate-100'
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                    <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-1 text-xs font-extrabold">
                      Step {demoStepIdx + 1} / {demoSteps.length}
                    </span>
                    <span className="hidden rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-1 text-[11px] font-bold text-[var(--ink-soft)] sm:inline-flex">
                      Keys: ← →
                    </span>
                  </div>
                </div>
              </div>
            )}

            {mode === 'guided' && (
              <div className="space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/80 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {([1, 2, 3] as const).map((st) => (
                      <span
                        key={st}
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-black ${
                          guidedDone || guidedStep > st
                            ? 'border-emerald-400 bg-emerald-100 text-emerald-900'
                            : guidedStep === st
                              ? 'border-amber-500 bg-amber-100 text-amber-950'
                              : 'border-slate-200 bg-white text-[var(--ink-soft)]'
                        }`}
                      >
                        Step {st}
                      </span>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleNextGuidedProblem}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-extrabold text-[var(--ink)] hover:bg-amber-50"
                  >
                    <Dices className="h-3.5 w-3.5 text-amber-700" />
                    Next Problem
                  </button>
                </div>

                <div className="text-sm font-extrabold text-[var(--ink)] sm:text-base">{guidedPromptText}</div>

                {!guidedDone && (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={guidedInputRef}
                      type="text"
                      inputMode="numeric"
                      value={guidedInput}
                      onChange={(e) => setGuidedInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleGuidedCheck();
                      }}
                      placeholder="Answer"
                      aria-label="Guided step answer"
                      className="min-h-[44px] w-32 rounded-xl border-2 border-[var(--border-warm)] bg-white px-3 text-base font-black tabular-nums text-[var(--ink)] focus:border-amber-700"
                    />
                    <button
                      type="button"
                      onClick={handleGuidedCheck}
                      className="min-h-[44px] rounded-xl bg-amber-700 px-4 text-sm font-extrabold text-white shadow-xs hover:bg-amber-800"
                    >
                      Check
                    </button>
                    <button
                      type="button"
                      onClick={handleGuidedShowStep}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 text-xs font-extrabold text-amber-950 hover:bg-amber-100"
                    >
                      <Lightbulb className="h-3.5 w-3.5" />
                      Show Step
                    </button>
                  </div>
                )}

                {guidedFeedback && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold sm:text-sm ${
                      guidedFeedback.info
                        ? 'role-indigo'
                        : guidedFeedback.ok
                          ? 'role-emerald'
                          : 'role-rose'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {guidedFeedback.ok && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
                      <span>{guidedFeedback.text}</span>
                    </div>
                    <SpeakButton text={guidedFeedback.text} />
                  </div>
                )}
              </div>
            )}

            {mode === 'sprint' && (
              <div className="space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/80 p-3">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wide text-amber-900">
                  <Sparkles className="h-3 w-3" />
                  {sprintProblem.kind === 'tiling'
                    ? 'Tiling & Side Lengths'
                    : sprintProblem.kind === 'distributive'
                      ? 'Distributive Split'
                      : 'Composite L-Shape'}
                </div>

                <div className="text-base font-extrabold text-[var(--ink)] sm:text-lg">
                  {sprintProblem.prompt}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!sprintSolved ? (
                    <>
                      <input
                        ref={sprintInputRef}
                        type="text"
                        inputMode="numeric"
                        value={sprintInput}
                        onChange={(e) => setSprintInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSprintCheck();
                        }}
                        placeholder="sq units"
                        aria-label="Sprint area answer"
                        className="min-h-[44px] w-32 rounded-xl border-2 border-[var(--border-warm)] bg-white px-3 text-base font-black tabular-nums text-[var(--ink)] focus:border-amber-700"
                      />
                      <button
                        type="button"
                        onClick={handleSprintCheck}
                        className="min-h-[44px] rounded-xl bg-amber-700 px-4 text-sm font-extrabold text-white shadow-xs hover:bg-amber-800"
                      >
                        Check
                      </button>
                      <button
                        type="button"
                        onClick={() => handleNextSprintProblem()}
                        className="min-h-[44px] rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink-muted)] hover:bg-slate-100"
                      >
                        Skip / New
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleNextSprintProblem()}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-700 px-4 text-sm font-extrabold text-white shadow-xs hover:bg-amber-800"
                    >
                      <Dices className="h-4 w-4" />
                      Next Problem
                    </button>
                  )}
                </div>

                {sprintFeedback && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold sm:text-sm ${
                      sprintFeedback.ok ? 'role-emerald' : 'role-rose'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {sprintFeedback.ok && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
                      <span>{sprintFeedback.text}</span>
                    </div>
                    <SpeakButton text={sprintFeedback.text} />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right column: Reusable SVG Manipulative */}
          <div className="min-w-0">
            {mode === 'sprint' ? (
              sprintProblem.kind === 'tiling' ? (
                <AreaGridSvg
                  variant="tiling"
                  rows={sprintProblem.rows}
                  cols={sprintProblem.cols}
                  showAllFilled={sprintSolved}
                  showAreaLabel={sprintSolved}
                />
              ) : sprintProblem.kind === 'distributive' ? (
                <AreaGridSvg
                  variant="distributive"
                  rows={sprintProblem.rows}
                  cols={sprintProblem.cols}
                  splitCol={sprintProblem.splitCol}
                  highlightPart="both"
                  showPartAreas={sprintSolved}
                />
              ) : sprintCompSol ? (
                <AreaGridSvg
                  variant="composite"
                  solution={sprintCompSol}
                  cutMode={sprintCutMode}
                  showCutLine={true}
                  showPartAreas={sprintSolved}
                  showCutToggle={true}
                  onCutModeChange={(next) => {
                    playSound('click');
                    setSprintCutMode(next);
                  }}
                />
              ) : null
            ) : tab === 'tiling' ? (
              <AreaGridSvg
                variant="tiling"
                rows={rows}
                cols={cols}
                interactive={mode === 'explore'}
                tiledCells={mode === 'explore' ? tiledCells : undefined}
                highlightedRows={
                  mode === 'demo'
                    ? (currentDemoStep.highlightedRows ?? 0)
                    : mode === 'guided'
                      ? guidedDone
                        ? rows
                        : guidedStep >= 2
                          ? 1
                          : 0
                      : 0
                }
                showAllFilled={
                  mode === 'demo'
                    ? currentDemoStep.highlightMode === 'all'
                    : mode === 'guided'
                      ? guidedDone
                      : false
                }
                showAreaLabel={
                  mode === 'demo'
                    ? Boolean(currentDemoStep.showAnswer)
                    : mode === 'guided'
                      ? guidedDone
                      : tiledCells.size === rows * cols
                }
                onToggleCell={handleToggleCell}
              />
            ) : tab === 'distributive' ? (
              <AreaGridSvg
                variant="distributive"
                rows={rows}
                cols={safeDistCols}
                splitCol={safeSplitCol}
                highlightPart={
                  mode === 'demo'
                    ? currentDemoStep.highlightMode === 'left'
                      ? 'left'
                      : currentDemoStep.highlightMode === 'both-parts'
                        ? 'both'
                        : 'none'
                    : 'both'
                }
                showPartAreas={
                  mode === 'explore'
                    ? true
                    : mode === 'demo'
                      ? currentDemoStep.stepNumber >= 3
                      : guidedDone
                }
                showSplitSlider={mode === 'explore'}
                onSplitChange={(nextSplit) => {
                  playSound('click');
                  syncTilingDims(rows, safeDistCols, nextSplit);
                }}
              />
            ) : (
              <AreaGridSvg
                variant="composite"
                solution={compSol}
                cutMode={demoCutMode}
                showCutLine={mode === 'demo' ? currentDemoStep.stepNumber >= 2 : true}
                showPartAreas={
                  mode === 'explore'
                    ? true
                    : mode === 'demo'
                      ? Boolean(currentDemoStep.showAnswer)
                      : guidedDone
                }
                showCutToggle={mode === 'explore' || mode === 'guided'}
                onCutModeChange={(next) => {
                  playSound('click');
                  setCutMode(next);
                  if (mode === 'guided') resetGuided();
                }}
              />
            )}
          </div>
        </div>
      </section>

      {printOverlay}
    </main>
  );
}
