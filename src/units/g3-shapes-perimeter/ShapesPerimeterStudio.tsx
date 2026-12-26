import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dices,
  Eye,
  Lightbulb,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Shapes,
} from 'lucide-react';
import { ExploreRevealToggle } from '../../components/ExploreRevealToggle.tsx';
import { ModeSwitcher, type ColorKeyItem } from '../../components/ModeSwitcher.tsx';
import { QuickTipCard } from '../../components/QuickTipCard.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import { INITIAL_SPRINT_STATS, SprintScoreboard, type SprintStats } from '../../components/SprintScoreboard.tsx';
import { StoryContextCard } from '../../components/StoryContextCard.tsx';
import { useClassroom, type KeypadKey } from '../../context/ClassroomContext.tsx';
import { useStudioShell } from '../../hooks/useStudioShell.ts';
import { buildWordProblem } from '../../math/wordProblems.ts';
import {
  buildAreaPerimDemoSteps,
  buildClassifyDemoSteps,
  buildPerimeterDemoSteps,
  compareRectPair,
  computePerimeter,
  computeRectMetrics,
  findMissingSide,
  G3_QUADRILATERALS,
  generateG3Unit7SprintProblem,
  getCategoryLabel,
  getMissingSideFeedback,
  getPerimeterFeedback,
  getQuadById,
  getQuadClassifyFeedback,
  getSameAreaPerimFeedback,
  PERIMETER_PRESETS,
  POLYGON_TEMPLATES,
  QUAD_CATEGORIES,
  RECT_COMPARE_PRESETS,
  validateRectDims,
  validateSides,
  type G3Unit7SprintProblem,
  type G3Unit7Tab,
  type PolygonKind,
  type QuadCategory,
  type QuadId,
} from '../../math/g3ShapesPerimeter.ts';
import { PerimeterPolygonSvg, RectCompareGridSvg } from './components/PerimeterPolygonSvg.tsx';
import { QuadAttributeSvg } from './components/QuadAttributeSvg.tsx';
import { buildG3ShapesPerimeterWorksheet } from './worksheet.ts';

interface ShapesPerimeterStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Side Ticks / Base', swatchClass: 'role-slate' },
  { label: 'Shape / Rect A', swatchClass: 'role-amber' },
  { label: 'Right Angle / Solved', swatchClass: 'role-emerald' },
  { label: 'Missing / Trap', swatchClass: 'role-rose' },
  { label: 'Parallel / Rect B', swatchClass: 'role-indigo' },
];

const GUIDED_QUAD_POOL: readonly QuadId[] = [
  'square',
  'rectangle',
  'rhombus',
  'parallelogram',
  'trapezoid',
  'general-quad',
];

const GUIDED_PERIMETER_POOL: ReadonlyArray<{
  kind: PolygonKind;
  sides: number[];
  missingIndex?: number;
}> = [
  { kind: 'rectangle', sides: [9, 5, 9, 5] },
  { kind: 'triangle', sides: [6, 8, 7], missingIndex: 2 },
  { kind: 'general-quad', sides: [7, 5, 9, 6] },
  { kind: 'rectangle', sides: [11, 4, 11, 4], missingIndex: 3 },
  { kind: 'pentagon', sides: [5, 5, 5, 5, 5] },
  { kind: 'hexagon', sides: [4, 4, 4, 4, 4, 4], missingIndex: 5 },
];

const GUIDED_CMP_POOL: ReadonlyArray<{
  rowsA: number;
  colsA: number;
  rowsB: number;
  colsB: number;
  targetMetric: 'area' | 'perimeter';
}> = [
  { rowsA: 1, colsA: 5, rowsB: 3, colsB: 3, targetMetric: 'area' },
  { rowsA: 2, colsA: 6, rowsB: 3, colsB: 4, targetMetric: 'perimeter' },
  { rowsA: 2, colsA: 4, rowsB: 3, colsB: 3, targetMetric: 'area' },
  { rowsA: 1, colsA: 12, rowsB: 3, colsB: 4, targetMetric: 'perimeter' },
  { rowsA: 2, colsA: 5, rowsB: 3, colsB: 4, targetMetric: 'area' },
  { rowsA: 2, colsA: 8, rowsB: 4, colsB: 4, targetMetric: 'perimeter' },
];

function parseTab(raw?: string): G3Unit7Tab {
  if (raw === 'classify' || raw === 'perimeter' || raw === 'area-perim') return raw;
  return 'classify';
}

function parseQuadId(raw?: string): QuadId {
  const found = G3_QUADRILATERALS.find((q) => q.id === raw);
  return found ? found.id : 'square';
}

function parsePolygonKind(raw?: string): PolygonKind {
  if (raw === 'triangle' || raw === 'rectangle' || raw === 'pentagon' || raw === 'hexagon' || raw === 'general-quad') {
    return raw;
  }
  return 'rectangle';
}

function parseSidesParam(raw: string | undefined, fallback: readonly number[]): number[] {
  if (!raw) return [...fallback];
  const nums = raw
    .split(',')
    .map((s) => Number.parseInt(s.trim(), 10))
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 50);
  if (nums.length !== fallback.length) return [...fallback];
  return validateSides(nums).valid ? nums : [...fallback];
}

function parseClampedInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  if (!raw) return fallback;
  const n = Number.parseInt(raw, 10);
  if (!Number.isInteger(n) || n < min || n > max) return fallback;
  return n;
}

export function ShapesPerimeterStudio({ params, updateParams }: ShapesPerimeterStudioProps) {
  const { setActiveSpeechText } = useClassroom();

  // Tab 1: Classify Quadrilaterals
  const [quadId, setQuadId] = useState<QuadId>(() => parseQuadId(params.shape));
  const [showRightAngles, setShowRightAngles] = useState(true);
  const [showParallel, setShowParallel] = useState(true);
  const [showEqualTicks, setShowEqualTicks] = useState(true);
  const [guidedQuadIdx, setGuidedQuadIdx] = useState(0);
  const [guidedSelectedCats, setGuidedSelectedCats] = useState<QuadCategory[]>([]);
  const [guidedQuadOverlayHint, setGuidedQuadOverlayHint] = useState(false);
  const [guidedQuadSolved, setGuidedQuadSolved] = useState(false);
  const [guidedQuadFeedback, setGuidedQuadFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  // Tab 2: Perimeter & Missing Sides
  const initialPoly = parsePolygonKind(params.poly);
  const [polyKind, setPolyKind] = useState<PolygonKind>(initialPoly);
  const [sides, setSides] = useState<number[]>(() =>
    parseSidesParam(params.sides, POLYGON_TEMPLATES[initialPoly].defaultSides)
  );
  const [exploreHideMissing, setExploreHideMissing] = useState(false);
  const [exploreRevealMissing, setExploreRevealMissing] = useState(false);
  const [demoUseMissing, setDemoUseMissing] = useState(false);
  const [customSidesText, setCustomSidesText] = useState(() =>
    parseSidesParam(params.sides, POLYGON_TEMPLATES[initialPoly].defaultSides).join(', ')
  );
  const [customSidesError, setCustomSidesError] = useState<string | null>(null);
  const [guidedPerimIdx, setGuidedPerimIdx] = useState(0);
  const [guidedPerimInput, setGuidedPerimInput] = useState('');
  const [guidedPerimStepHint, setGuidedPerimStepHint] = useState(false);
  const [guidedPerimSolved, setGuidedPerimSolved] = useState(false);
  const [guidedPerimFeedback, setGuidedPerimFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  // Tab 3: Same Perimeter vs Same Area
  const [rowsA, setRowsA] = useState<number>(() => parseClampedInt(params.ra, 1, 1, 12));
  const [colsA, setColsA] = useState<number>(() => parseClampedInt(params.ca, 5, 1, 12));
  const [rowsB, setRowsB] = useState<number>(() => parseClampedInt(params.rb, 3, 1, 12));
  const [colsB, setColsB] = useState<number>(() => parseClampedInt(params.cb, 3, 1, 12));
  const [rectDimError, setRectDimError] = useState<string | null>(null);
  const [draftRA, setDraftRA] = useState(String(parseClampedInt(params.ra, 1, 1, 12)));
  const [draftCA, setDraftCA] = useState(String(parseClampedInt(params.ca, 5, 1, 12)));
  const [draftRB, setDraftRB] = useState(String(parseClampedInt(params.rb, 3, 1, 12)));
  const [draftCB, setDraftCB] = useState(String(parseClampedInt(params.cb, 3, 1, 12)));
  const [guidedCmpIdx, setGuidedCmpIdx] = useState(0);
  const [guidedCmpInput, setGuidedCmpInput] = useState('');
  const [guidedCmpHint, setGuidedCmpHint] = useState(false);
  const [guidedCmpSolved, setGuidedCmpSolved] = useState(false);
  const [guidedCmpFeedback, setGuidedCmpFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  // Sprint state (strictly in-memory)
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState<G3Unit7SprintProblem>(() =>
    generateG3Unit7SprintProblem(parseTab(params.tab))
  );
  const [sprintInput, setSprintInput] = useState('');
  const [sprintFeedback, setSprintFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [sprintSolved, setSprintSolved] = useState(false);
  const sprintCheckLockRef = useRef(false);

  const tabFromParams = parseTab(params.tab);
  const demoStepCount = useMemo(() => {
    if (tabFromParams === 'classify') return buildClassifyDemoSteps(quadId).length;
    if (tabFromParams === 'perimeter') {
      return buildPerimeterDemoSteps(
        polyKind,
        sides,
        demoUseMissing ? sides.length - 1 : undefined
      ).length;
    }
    return buildAreaPerimDemoSteps(rowsA, colsA, rowsB, colsB).length;
  }, [tabFromParams, quadId, polyKind, sides, demoUseMissing, rowsA, colsA, rowsB, colsB]);

  const activeModeFromParams = params.mode ?? 'explore';
  const keypadActionRef = useRef<((key: KeypadKey) => void) | null>(null);
  const stableKeypadHandler = useCallback((key: KeypadKey) => {
    keypadActionRef.current?.(key);
  }, []);

  const {
    mode,
    setMode,
    tab,
    setTab,
    demoStep,
    setDemoStep,
    autoPlay,
    setAutoPlay,
    speed,
    setSpeed,
    stepDemoPrev,
    stepDemoNext,
    resetDemo,
    triggerPrint,
    triggerDownloadPdf,
    pdfLoading,
    pdfNotice,
    printOverlay,
    playSound,
  } = useStudioShell<G3Unit7Tab>({
    grade: 3,
    params,
    updateParams,
    buildWorksheet: buildG3ShapesPerimeterWorksheet,
    defaultMode: 'explore',
    defaultTab: 'classify',
    parseTab,
    demoStepCount,
    keypadHandler:
      activeModeFromParams === 'guided' || activeModeFromParams === 'sprint'
        ? stableKeypadHandler
        : null,
  });

  // Derived data
  const activeGuidedQuadId = GUIDED_QUAD_POOL[guidedQuadIdx];
  const currentQuad = useMemo(
    () => getQuadById(mode === 'guided' ? activeGuidedQuadId : quadId),
    [mode, activeGuidedQuadId, quadId]
  );

  const activeGuidedPerim = GUIDED_PERIMETER_POOL[guidedPerimIdx];
  const activePerimSides = mode === 'guided' ? activeGuidedPerim.sides : sides;
  const activeMissingIdx =
    mode === 'guided'
      ? activeGuidedPerim.missingIndex
      : mode === 'demo' && demoUseMissing
        ? activePerimSides.length - 1
        : mode === 'explore' && exploreHideMissing
          ? activePerimSides.length - 1
          : undefined;

  const perimSolution = useMemo(() => computePerimeter(activePerimSides), [activePerimSides]);
  const missingSolution = useMemo(() => {
    if (activeMissingIdx === undefined || !perimSolution.valid) return null;
    const known = activePerimSides.filter((_, i) => i !== activeMissingIdx);
    return findMissingSide(perimSolution.perimeter, known);
  }, [activeMissingIdx, perimSolution, activePerimSides]);

  const activeGuidedCmp = GUIDED_CMP_POOL[guidedCmpIdx];
  const activeRowsA = mode === 'guided' ? activeGuidedCmp.rowsA : rowsA;
  const activeColsA = mode === 'guided' ? activeGuidedCmp.colsA : colsA;
  const activeRowsB = mode === 'guided' ? activeGuidedCmp.rowsB : rowsB;
  const activeColsB = mode === 'guided' ? activeGuidedCmp.colsB : colsB;
  const rectComparison = useMemo(
    () => compareRectPair(activeRowsA, activeColsA, activeRowsB, activeColsB),
    [activeRowsA, activeColsA, activeRowsB, activeColsB]
  );

  const demoSteps = useMemo(() => {
    if (tab === 'classify') return buildClassifyDemoSteps(quadId);
    if (tab === 'perimeter') {
      return buildPerimeterDemoSteps(
        polyKind,
        sides,
        demoUseMissing ? sides.length - 1 : undefined
      );
    }
    return buildAreaPerimDemoSteps(rowsA, colsA, rowsB, colsB);
  }, [tab, quadId, polyKind, sides, demoUseMissing, rowsA, colsA, rowsB, colsB]);

  const currentDemoStep = demoSteps[Math.min(demoStep, demoSteps.length - 1)];

  // Switchers
  const switchQuad = useCallback(
    (nextId: QuadId) => {
      playSound('click');
      setQuadId(nextId);
      resetDemo();
      updateParams({ shape: nextId });
    },
    [playSound, resetDemo, updateParams]
  );

  const switchPolygon = useCallback(
    (nextKind: PolygonKind, nextSides?: number[]) => {
      playSound('click');
      const targetSides = nextSides ?? [...POLYGON_TEMPLATES[nextKind].defaultSides];
      setPolyKind(nextKind);
      setSides(targetSides);
      setCustomSidesText(targetSides.join(', '));
      setCustomSidesError(null);
      setExploreRevealMissing(false);
      resetDemo();
      updateParams({ poly: nextKind, sides: targetSides.join(',') });
    },
    [playSound, resetDemo, updateParams]
  );

  const handleAdjustExploreSide = (idx: number, delta: number) => {
    const next = [...sides];
    const proposed = next[idx] + delta;
    if (proposed < 1 || proposed > 50) return;
    next[idx] = proposed;
    const check = validateSides(next);
    if (!check.valid) {
      playSound('nudge');
      setCustomSidesError(check.error ?? 'Invalid side length.');
      return;
    }
    playSound('click');
    setCustomSidesError(null);
    setExploreRevealMissing(false);
    setSides(next);
    setCustomSidesText(next.join(', '));
    updateParams({ sides: next.join(',') });
  };

  const applyCustomDemoSides = () => {
    const parsed = customSidesText
      .split(',')
      .map((s) => Number.parseInt(s.trim(), 10));
    if (parsed.some((n) => !Number.isInteger(n))) {
      playSound('nudge');
      setCustomSidesError('Enter whole numbers separated by commas (for example: 6, 8, 7).');
      return;
    }
    const check = validateSides(parsed);
    if (!check.valid) {
      playSound('nudge');
      setCustomSidesError(check.error ?? 'Invalid polygon sides.');
      return;
    }
    const inferredKind: PolygonKind =
      parsed.length === 3
        ? 'triangle'
        : parsed.length === 4
          ? parsed[0] === parsed[2] && parsed[1] === parsed[3]
            ? 'rectangle'
            : 'general-quad'
          : parsed.length === 5
            ? 'pentagon'
            : parsed.length === 6
              ? 'hexagon'
              : 'general-quad';
    if (parsed.length > 6) {
      playSound('nudge');
      setCustomSidesError('Use 3 to 6 side lengths for the polygon stage.');
      return;
    }
    switchPolygon(inferredKind, parsed);
  };

  const applyRectDims = useCallback(
    (rA: number, cA: number, rB: number, cB: number) => {
      const checkA = validateRectDims(rA, cA);
      if (!checkA.valid) {
        playSound('nudge');
        setRectDimError(`Rect A: ${checkA.error}`);
        return;
      }
      const checkB = validateRectDims(rB, cB);
      if (!checkB.valid) {
        playSound('nudge');
        setRectDimError(`Rect B: ${checkB.error}`);
        return;
      }
      playSound('click');
      setRectDimError(null);
      setRowsA(rA);
      setColsA(cA);
      setRowsB(rB);
      setColsB(cB);
      setDraftRA(String(rA));
      setDraftCA(String(cA));
      setDraftRB(String(rB));
      setDraftCB(String(cB));
      resetDemo();
      updateParams({
        ra: String(rA),
        ca: String(cA),
        rb: String(rB),
        cb: String(cB),
      });
    },
    [playSound, resetDemo, updateParams]
  );

  // Guided Tab 1: Classify
  const toggleGuidedCat = (cat: QuadCategory) => {
    if (guidedQuadSolved) return;
    playSound('click');
    setGuidedSelectedCats((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleCheckGuidedQuad = useCallback(() => {
    if (guidedQuadSolved) return;
    if (guidedSelectedCats.length === 0) {
      playSound('nudge');
      setGuidedQuadFeedback({
        ok: false,
        message: 'Select at least one category name from the checklist first.',
      });
      return;
    }
    const fb = getQuadClassifyFeedback(currentQuad.id, guidedSelectedCats);
    setGuidedQuadFeedback({ ok: fb.ok, message: fb.message });
    playSound(fb.ok ? 'complete' : 'nudge');
    if (fb.ok) {
      setGuidedQuadSolved(true);
    }
  }, [guidedQuadSolved, guidedSelectedCats, currentQuad.id, playSound]);

  const handleShowStepQuad = useCallback(() => {
    playSound('click');
    if (!guidedQuadOverlayHint) {
      setGuidedQuadOverlayHint(true);
      setGuidedQuadFeedback({
        ok: true,
        message: `Step 1: Check the visual marks — ${currentQuad.sidesSummary}, ${currentQuad.anglesSummary}, ${currentQuad.parallelSummary}.`,
      });
      return;
    }
    setGuidedSelectedCats([...currentQuad.memberships]);
    setGuidedQuadSolved(true);
    setGuidedQuadFeedback({
      ok: true,
      message: `Revealed: ${currentQuad.name} belongs to ${currentQuad.memberships.map(getCategoryLabel).join(', ')}.`,
    });
  }, [guidedQuadOverlayHint, currentQuad, playSound]);

  const handleNextGuidedQuad = () => {
    playSound('click');
    setGuidedQuadIdx((i) => (i + 1) % GUIDED_QUAD_POOL.length);
    setGuidedSelectedCats([]);
    setGuidedQuadOverlayHint(false);
    setGuidedQuadSolved(false);
    setGuidedQuadFeedback(null);
  };

  // Guided Tab 2: Perimeter & Missing Side
  const handleCheckGuidedPerim = useCallback(() => {
    if (guidedPerimSolved) return;
    const guess = Number.parseInt(guidedPerimInput.trim(), 10);
    if (activeGuidedPerim.missingIndex !== undefined) {
      const total = activeGuidedPerim.sides.reduce((a, b) => a + b, 0);
      const known = activeGuidedPerim.sides.filter((_, i) => i !== activeGuidedPerim.missingIndex);
      const fb = getMissingSideFeedback(total, known, guess);
      setGuidedPerimFeedback({ ok: fb.ok, message: fb.message });
      playSound(fb.ok ? 'complete' : 'nudge');
      if (fb.ok) setGuidedPerimSolved(true);
    } else {
      const fb = getPerimeterFeedback(activeGuidedPerim.sides, guess, activeGuidedPerim.kind);
      setGuidedPerimFeedback({ ok: fb.ok, message: fb.message });
      playSound(fb.ok ? 'complete' : 'nudge');
      if (fb.ok) setGuidedPerimSolved(true);
    }
  }, [guidedPerimSolved, guidedPerimInput, activeGuidedPerim, playSound]);

  const handleShowStepPerim = useCallback(() => {
    playSound('click');
    const total = activeGuidedPerim.sides.reduce((a, b) => a + b, 0);
    if (activeGuidedPerim.missingIndex !== undefined) {
      const known = activeGuidedPerim.sides.filter((_, i) => i !== activeGuidedPerim.missingIndex);
      const knownSum = known.reduce((a, b) => a + b, 0);
      const missingVal = activeGuidedPerim.sides[activeGuidedPerim.missingIndex];
      if (!guidedPerimStepHint) {
        setGuidedPerimStepHint(true);
        setGuidedPerimFeedback({
          ok: true,
          message: `Step 1: Add the known sides (${known.join(' + ')} = ${knownSum}). Now subtract ${total} − ${knownSum}!`,
        });
        return;
      }
      setGuidedPerimInput(String(missingVal));
      setGuidedPerimSolved(true);
      setGuidedPerimFeedback({
        ok: true,
        message: `Revealed: ${total} − ${knownSum} = ${missingVal} units.`,
      });
      return;
    }

    if (!guidedPerimStepHint) {
      setGuidedPerimStepHint(true);
      setGuidedPerimFeedback({
        ok: true,
        message: `Step 1: Trace all ${activeGuidedPerim.sides.length} outside sides and add them: ${activeGuidedPerim.sides.join(' + ')}.`,
      });
      return;
    }
    setGuidedPerimInput(String(total));
    setGuidedPerimSolved(true);
    setGuidedPerimFeedback({
      ok: true,
      message: `Revealed: ${activeGuidedPerim.sides.join(' + ')} = ${total} units.`,
    });
  }, [activeGuidedPerim, guidedPerimStepHint, playSound]);

  const handleNextGuidedPerim = () => {
    playSound('click');
    setGuidedPerimIdx((i) => (i + 1) % GUIDED_PERIMETER_POOL.length);
    setGuidedPerimInput('');
    setGuidedPerimStepHint(false);
    setGuidedPerimSolved(false);
    setGuidedPerimFeedback(null);
  };

  // Guided Tab 3: Same Perimeter vs Same Area
  const handleCheckGuidedCmp = useCallback(() => {
    if (guidedCmpSolved) return;
    const guess = Number.parseInt(guidedCmpInput.trim(), 10);
    const fb = getSameAreaPerimFeedback({
      targetMetric: activeGuidedCmp.targetMetric,
      rows: activeGuidedCmp.rowsB,
      cols: activeGuidedCmp.colsB,
      guess,
    });
    setGuidedCmpFeedback({ ok: fb.ok, message: fb.message });
    playSound(fb.ok ? 'complete' : 'nudge');
    if (fb.ok) setGuidedCmpSolved(true);
  }, [guidedCmpSolved, guidedCmpInput, activeGuidedCmp, playSound]);

  const handleShowStepCmp = useCallback(() => {
    playSound('click');
    const mB = computeRectMetrics(activeGuidedCmp.rowsB, activeGuidedCmp.colsB);
    if (!guidedCmpHint) {
      setGuidedCmpHint(true);
      setGuidedCmpFeedback({
        ok: true,
        message:
          activeGuidedCmp.targetMetric === 'area'
            ? `Step 1: Area counts the unit squares inside Rect B: ${mB.rows} rows × ${mB.cols} columns.`
            : `Step 1: Perimeter adds all 4 outside edges of Rect B: ${mB.rows} + ${mB.cols} + ${mB.rows} + ${mB.cols}.`,
      });
      return;
    }
    const ans = activeGuidedCmp.targetMetric === 'area' ? mB.area : mB.perimeter;
    setGuidedCmpInput(String(ans));
    setGuidedCmpSolved(true);
    setGuidedCmpFeedback({
      ok: true,
      message:
        activeGuidedCmp.targetMetric === 'area'
          ? `Revealed: ${mB.rows} × ${mB.cols} = ${mB.area} square units.`
          : `Revealed: ${mB.rows} + ${mB.cols} + ${mB.rows} + ${mB.cols} = ${mB.perimeter} units.`,
    });
  }, [activeGuidedCmp, guidedCmpHint, playSound]);

  const handleNextGuidedCmp = () => {
    playSound('click');
    setGuidedCmpIdx((i) => (i + 1) % GUIDED_CMP_POOL.length);
    setGuidedCmpInput('');
    setGuidedCmpHint(false);
    setGuidedCmpSolved(false);
    setGuidedCmpFeedback(null);
  };

  // Sprint handlers
  const nextSprintProblem = useCallback(
    (nextTab?: G3Unit7Tab) => {
      sprintCheckLockRef.current = false;
      setSprintProblem((prev) =>
        generateG3Unit7SprintProblem(nextTab ?? tab, Math.random, prev.key)
      );
      setSprintInput('');
      setSprintFeedback(null);
      setSprintSolved(false);
    },
    [tab]
  );

  const handleSprintNumericSubmit = useCallback(() => {
    if (sprintCheckLockRef.current || sprintSolved || sprintProblem.kind === 'quad-classify') return;
    const raw = sprintInput.trim();
    if (!raw) return;
    const val = Number.parseInt(raw, 10);
    if (!Number.isInteger(val)) return;

    let ok = false;
    let message = '';

    if (sprintProblem.kind === 'perimeter') {
      const fb = getPerimeterFeedback(sprintProblem.sides, val, sprintProblem.polygonKind);
      ok = fb.ok;
      message = fb.message;
    } else if (sprintProblem.kind === 'missing-side') {
      const known = sprintProblem.sides.filter((_, i) => i !== sprintProblem.missingIndex);
      const fb = getMissingSideFeedback(sprintProblem.knownPerimeter, known, val);
      ok = fb.ok;
      message = fb.message;
    } else if (sprintProblem.kind === 'same-area-perim') {
      const fb = getSameAreaPerimFeedback({
        targetMetric: sprintProblem.targetMetric,
        rows: sprintProblem.rowsB,
        cols: sprintProblem.colsB,
        guess: val,
      });
      ok = fb.ok;
      message = fb.message;
    }

    setSprintFeedback({ ok, message });
    playSound(ok ? 'correct' : 'nudge');
    if (ok) {
      sprintCheckLockRef.current = true;
      setSprintSolved(true);
      setSprintStats((prev) => ({
        score: prev.score + 20,
        streak: prev.streak + 1,
        attempts: prev.attempts + 1,
        correct: prev.correct + 1,
        solved: prev.solved + 1,
      }));
    } else {
      setSprintStats((prev) => ({ ...prev, streak: 0, attempts: prev.attempts + 1 }));
    }
  }, [sprintSolved, sprintProblem, sprintInput, playSound]);

  const handleSprintTrueFalse = useCallback(
    (choice: boolean) => {
      if (sprintCheckLockRef.current || sprintSolved || sprintProblem.kind !== 'quad-classify') return;
      const ok = choice === sprintProblem.answer;
      setSprintFeedback({ ok, message: sprintProblem.explanation });
      playSound(ok ? 'correct' : 'nudge');
      if (ok) {
        sprintCheckLockRef.current = true;
        setSprintSolved(true);
        setSprintStats((prev) => ({
          score: prev.score + 20,
          streak: prev.streak + 1,
          attempts: prev.attempts + 1,
          correct: prev.correct + 1,
          solved: prev.solved + 1,
        }));
      } else {
        setSprintStats((prev) => ({ ...prev, streak: 0, attempts: prev.attempts + 1 }));
      }
    },
    [sprintSolved, sprintProblem, playSound]
  );

  // On-screen Keypad wiring
  useEffect(() => {
    if (mode === 'sprint' && !sprintSolved && sprintProblem.kind !== 'quad-classify') {
      keypadActionRef.current = (key: KeypadKey) => {
        if (key === 'ENTER') handleSprintNumericSubmit();
        else if (key === 'BACKSPACE') setSprintInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setSprintInput('');
        else if (key !== '.') setSprintInput((v) => (v.length < 3 ? v + key : v));
      };
      return;
    }
    if (mode === 'guided' && tab === 'perimeter' && !guidedPerimSolved) {
      keypadActionRef.current = (key: KeypadKey) => {
        if (key === 'ENTER') handleCheckGuidedPerim();
        else if (key === 'BACKSPACE') setGuidedPerimInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setGuidedPerimInput('');
        else if (key !== '.') setGuidedPerimInput((v) => (v.length < 3 ? v + key : v));
      };
      return;
    }
    if (mode === 'guided' && tab === 'area-perim' && !guidedCmpSolved) {
      keypadActionRef.current = (key: KeypadKey) => {
        if (key === 'ENTER') handleCheckGuidedCmp();
        else if (key === 'BACKSPACE') setGuidedCmpInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setGuidedCmpInput('');
        else if (key !== '.') setGuidedCmpInput((v) => (v.length < 3 ? v + key : v));
      };
      return;
    }
    keypadActionRef.current = null;
  }, [
    mode,
    tab,
    sprintSolved,
    sprintProblem.kind,
    guidedPerimSolved,
    guidedCmpSolved,
    handleSprintNumericSubmit,
    handleCheckGuidedPerim,
    handleCheckGuidedCmp,
  ]);

  // Speech text sync
  const activeSpeechText = useMemo(() => {
    if (mode === 'sprint') {
      return sprintFeedback?.message ?? sprintProblem.prompt;
    }
    if (mode === 'demo') {
      return currentDemoStep ? `${currentDemoStep.title}. ${currentDemoStep.narration}` : null;
    }
    if (mode === 'guided') {
      if (tab === 'classify') {
        return (
          guidedQuadFeedback?.message ??
          'Select every category name that describes this quadrilateral.'
        );
      }
      if (tab === 'perimeter') {
        if (guidedPerimFeedback?.message) return guidedPerimFeedback.message;
        return activeGuidedPerim.missingIndex !== undefined
          ? `This shape has perimeter ${perimSolution.perimeter} units. Find the missing side.`
          : `Add all ${activeGuidedPerim.sides.length} side lengths to find the perimeter.`;
      }
      return (
        guidedCmpFeedback?.message ??
        `Rect A is ${activeGuidedCmp.rowsA} by ${activeGuidedCmp.colsA}. Find the ${activeGuidedCmp.targetMetric} of Rect B.`
      );
    }
    if (tab === 'classify') {
      return `${currentQuad.name}. ${currentQuad.summary}`;
    }
    if (tab === 'perimeter') {
      if (exploreHideMissing && missingSolution && missingSolution.valid) {
        return exploreRevealMissing
          ? `Missing side equation: ${missingSolution.equation}.`
          : `Total perimeter is ${missingSolution.perimeter} units, and the known sides are ${missingSolution.knownSides.join(', ')}. Find the missing side length.`;
      }
      return perimSolution.valid
        ? `Perimeter equation: ${perimSolution.additionEquation} units.`
        : 'Adjust polygon side lengths.';
    }
    return `Rect A is ${rowsA} by ${colsA}, area ${rectComparison.rectA.area}, perimeter ${rectComparison.rectA.perimeter}. Rect B is ${rowsB} by ${colsB}, area ${rectComparison.rectB.area}, perimeter ${rectComparison.rectB.perimeter}.`;
  }, [
    mode,
    tab,
    sprintFeedback,
    sprintProblem,
    currentDemoStep,
    guidedQuadFeedback,
    currentQuad,
    guidedPerimFeedback,
    activeGuidedPerim,
    perimSolution,
    guidedCmpFeedback,
    activeGuidedCmp,
    exploreHideMissing,
    exploreRevealMissing,
    missingSolution,
    rowsA,
    colsA,
    rowsB,
    colsB,
    rectComparison,
  ]);

  useEffect(() => {
    setActiveSpeechText(activeSpeechText);
  }, [activeSpeechText, setActiveSpeechText]);

  useEffect(() => {
    setExploreRevealMissing(false);
  }, [mode, tab]);

  const handleModeChange = (nextMode: typeof mode) => {
    resetDemo();
    setExploreRevealMissing(false);
    setGuidedQuadFeedback(null);
    setGuidedQuadSolved(false);
    setGuidedQuadOverlayHint(false);
    setGuidedSelectedCats([]);
    setGuidedPerimFeedback(null);
    setGuidedPerimSolved(false);
    setGuidedPerimStepHint(false);
    setGuidedPerimInput('');
    setGuidedCmpFeedback(null);
    setGuidedCmpSolved(false);
    setGuidedCmpHint(false);
    setGuidedCmpInput('');
    if (nextMode === 'sprint') {
      nextSprintProblem(tab);
    }
    setMode(nextMode);
  };

  const handleTabChange = (nextTab: G3Unit7Tab) => {
    playSound('click');
    resetDemo();
    setExploreRevealMissing(false);
    setCustomSidesError(null);
    setRectDimError(null);
    if (mode === 'sprint') {
      nextSprintProblem(nextTab);
    }
    setTab(nextTab);
  };

  const showStoryCard = !(mode === 'guided' && tab === 'classify' && !guidedQuadSolved);

  return (
    <main className="@container mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="role-amber inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-wide">
          <Shapes className="h-3.5 w-3.5" aria-hidden="true" />
          Grade 3 · Unit 7 · 3.G.A.1, 3.MD.D.8
        </span>
      </div>

      <h1 className="mb-3 text-xl font-black tracking-tight text-[var(--ink)] sm:text-2xl">
        Two-Dimensional Shapes &amp; Perimeter
      </h1>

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
          title="How Shapes, Attributes & Perimeter Work"
          steps={[
            {
              label: 'Check Every Attribute',
              detail: 'Count 4 sides, right-angle corners (90°), equal sides, and parallel pairs. One shape can earn several category names!',
              roleClass: 'role-amber',
            },
            {
              label: 'Walk All Outside Edges',
              detail: 'Perimeter is the distance AROUND the outside. Add every side — or subtract known sides from total perimeter to find a missing side.',
              roleClass: 'role-emerald',
            },
            {
              label: 'Separate Area vs. Perimeter',
              detail: 'Same perimeter rectangles can hold different areas inside, and same-area rectangles can have different perimeters outside!',
              roleClass: 'role-indigo',
            },
          ]}
          commonMistake="Watch out for three classic traps: thinking a square is NOT a rectangle or rhombus, adding only two sides (l + w) on a rectangle perimeter, and confusing area (inside squares) with perimeter (outside edge)!"
        />
        {showStoryCard && (
          <StoryContextCard
            className="mb-3"
            problem={buildWordProblem(
              mode === 'sprint'
                ? sprintProblem.kind === 'quad-classify'
                  ? {
                      kind: 'g3-shapes-perimeter',
                      sub: 'classify',
                      shapeName: getQuadById(sprintProblem.quadId).name,
                    }
                  : sprintProblem.kind === 'perimeter'
                    ? {
                        kind: 'g3-shapes-perimeter',
                        sub: 'perimeter',
                        shapeName: POLYGON_TEMPLATES[sprintProblem.polygonKind].name,
                        sidesLabel: sprintProblem.sides.join(', '),
                      }
                    : sprintProblem.kind === 'missing-side'
                      ? {
                          kind: 'g3-shapes-perimeter',
                          sub: 'missing-side',
                          shapeName: POLYGON_TEMPLATES[sprintProblem.polygonKind].name,
                          knownPerimeter: sprintProblem.knownPerimeter,
                          knownSidesLabel: sprintProblem.sides
                            .filter((_, i) => i !== sprintProblem.missingIndex)
                            .join(', '),
                        }
                      : {
                          kind: 'g3-shapes-perimeter',
                          sub: 'area-perim',
                          rectALabel: `${sprintProblem.rowsA} × ${sprintProblem.colsA}`,
                          rectBLabel: `${sprintProblem.rowsB} × ${sprintProblem.colsB}`,
                        }
                : tab === 'classify'
                  ? {
                      kind: 'g3-shapes-perimeter',
                      sub: 'classify',
                      shapeName: currentQuad.name,
                    }
                  : tab === 'perimeter'
                    ? activeMissingIdx !== undefined && perimSolution.valid
                      ? {
                          kind: 'g3-shapes-perimeter',
                          sub: 'missing-side',
                          shapeName:
                            POLYGON_TEMPLATES[
                              mode === 'guided' ? activeGuidedPerim.kind : polyKind
                            ].name,
                          knownPerimeter: perimSolution.perimeter,
                          knownSidesLabel: activePerimSides
                            .filter((_, i) => i !== activeMissingIdx)
                            .join(', '),
                        }
                      : {
                          kind: 'g3-shapes-perimeter',
                          sub: 'perimeter',
                          shapeName:
                            POLYGON_TEMPLATES[
                              mode === 'guided' ? activeGuidedPerim.kind : polyKind
                            ].name,
                          sidesLabel: activePerimSides.join(', '),
                        }
                    : {
                        kind: 'g3-shapes-perimeter',
                        sub: 'area-perim',
                        rectALabel: `${activeRowsA} × ${activeColsA}`,
                        rectBLabel: `${activeRowsB} × ${activeColsB}`,
                      }
            )}
          />
        )}
      </div>

      <section className="studio-card min-w-0 rounded-3xl p-4 sm:p-6">
        {/* 3-Tab Sub-Switcher */}
        <div
          role="tablist"
          aria-label="Shapes and perimeter studio tabs"
          className="mb-4 grid grid-cols-3 gap-1 rounded-2xl border border-amber-200 bg-[var(--surface-strip)] p-1 @min-[640px]:flex @min-[640px]:flex-wrap @min-[640px]:gap-1.5"
        >
          {(
            [
              { id: 'classify', label: 'Classify Quadrilaterals', short: 'Quads' },
              { id: 'perimeter', label: 'Perimeter & Missing Sides', short: 'Perimeter' },
              { id: 'area-perim', label: 'Same Perimeter vs. Same Area', short: 'Area vs. P' },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleTabChange(item.id)}
                className={`min-h-[44px] rounded-xl px-2 py-2 text-xs font-extrabold transition @min-[640px]:px-4 @min-[640px]:text-sm ${
                  active
                    ? 'bg-amber-700 text-white shadow-sm'
                    : 'text-[var(--ink-muted)] hover:bg-white hover:text-amber-900'
                }`}
              >
                <span className="@min-[640px]:hidden">{item.short}</span>
                <span className="hidden @min-[640px]:inline">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* SPRINT MODE */}
        {mode === 'sprint' ? (
          <div>
            <SprintScoreboard
              stats={sprintStats}
              onReset={() => {
                playSound('click');
                setSprintStats(INITIAL_SPRINT_STATS);
                nextSprintProblem(tab);
              }}
            />

            <div className="rounded-2xl border-2 border-amber-200 bg-[#fffdf8] p-4 @min-[640px]:p-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'classify', label: 'Classify Quads' },
                      { id: 'perimeter', label: 'Perimeter' },
                      { id: 'area-perim', label: 'Area vs. Perimeter' },
                    ] as const
                  ).map((topic) => (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setTab(topic.id);
                        updateParams({ tab: topic.id });
                        nextSprintProblem(topic.id);
                      }}
                      className={`min-h-[44px] rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                        tab === topic.id
                          ? 'border-amber-700 bg-amber-700 text-white'
                          : 'border-amber-300 bg-white text-amber-900 hover:bg-amber-50'
                      }`}
                    >
                      {topic.label}
                    </button>
                  ))}
                </div>
                <SpeakButton text={sprintProblem.prompt} />
              </div>

              <h2 className="tabular-nums mb-4 text-lg font-black text-[var(--ink)] @min-[640px]:text-2xl">
                {sprintProblem.prompt}
              </h2>

              <div className="mb-4 grid grid-cols-1 gap-4 @min-[1024px]:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                <div className="min-w-0">
                  {sprintProblem.kind === 'quad-classify' ? (
                    <QuadAttributeSvg
                      quad={getQuadById(sprintProblem.quadId)}
                      showRightAngles={true}
                      showParallel={true}
                      showEqualTicks={true}
                      showMemberships={sprintSolved}
                    />
                  ) : sprintProblem.kind === 'perimeter' ? (
                    <PerimeterPolygonSvg
                      kind={sprintProblem.polygonKind}
                      sides={sprintProblem.sides}
                      showPerimeterBadge={sprintSolved}
                    />
                  ) : sprintProblem.kind === 'missing-side' ? (
                    <PerimeterPolygonSvg
                      kind={sprintProblem.polygonKind}
                      sides={sprintProblem.sides}
                      missingIndex={sprintProblem.missingIndex}
                      revealMissing={sprintSolved}
                      knownPerimeter={sprintProblem.knownPerimeter}
                    />
                  ) : (
                    <RectCompareGridSvg
                      rowsA={sprintProblem.rowsA}
                      colsA={sprintProblem.colsA}
                      rowsB={sprintProblem.rowsB}
                      colsB={sprintProblem.colsB}
                      hideMetricB={sprintProblem.targetMetric}
                      revealMetricB={sprintSolved}
                    />
                  )}
                </div>

                <div className="flex min-w-0 flex-col justify-center gap-3">
                  {sprintProblem.kind === 'quad-classify' ? (
                    <div className="grid grid-cols-2 gap-2.5">
                      {(
                        [
                          { val: true, label: 'True (Yes)' },
                          { val: false, label: 'False (No)' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={String(opt.val)}
                          type="button"
                          disabled={sprintSolved}
                          onClick={() => handleSprintTrueFalse(opt.val)}
                          className={`min-h-[48px] rounded-xl border-2 px-4 py-3 text-sm font-black transition ${
                            sprintSolved && opt.val === sprintProblem.answer
                              ? 'border-emerald-600 bg-emerald-100 text-emerald-950'
                              : 'border-amber-300 bg-white text-amber-950 hover:bg-amber-50 disabled:opacity-70'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <label htmlFor="sprint-u7-input" className="sr-only">
                        Your numeric answer
                      </label>
                      <input
                        id="sprint-u7-input"
                        type="text"
                        inputMode="numeric"
                        value={sprintInput}
                        disabled={sprintSolved}
                        onChange={(e) => setSprintInput(e.target.value.replace(/[^0-9]/g, '').slice(0, 3))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSprintNumericSubmit();
                        }}
                        placeholder="?"
                        className="tabular-nums min-h-[48px] w-28 rounded-xl border-2 border-dashed border-emerald-400/80 bg-white px-3 text-center text-xl font-black text-[var(--ink)] focus:border-amber-700 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                      />
                      <span className="text-sm font-bold text-[var(--ink-muted)]">
                        {sprintProblem.kind === 'same-area-perim' && sprintProblem.targetMetric === 'area'
                          ? 'sq units'
                          : 'units'}
                      </span>
                      <button
                        type="button"
                        disabled={sprintSolved || !sprintInput}
                        onClick={handleSprintNumericSubmit}
                        className="min-h-[48px] rounded-xl bg-amber-700 px-5 py-2.5 text-sm font-black text-white shadow-xs transition hover:bg-amber-800 disabled:opacity-40"
                      >
                        Check
                      </button>
                    </div>
                  )}

                  {sprintFeedback && (
                    <div
                      role="status"
                      aria-live="polite"
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-bold ${
                        sprintFeedback.ok ? 'role-emerald' : 'role-rose'
                      }`}
                    >
                      <span>{sprintFeedback.message}</span>
                      <SpeakButton text={sprintFeedback.message} />
                    </div>
                  )}

                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        nextSprintProblem(tab);
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-extrabold text-amber-950 transition hover:bg-amber-50"
                    >
                      <Dices className="h-4 w-4" aria-hidden="true" />
                      {sprintSolved ? 'Next Problem' : 'Skip / New'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : mode === 'demo' ? (
          /* DEMO MODE */
          <div className="space-y-4">
            {/* Curated presets & custom controls per tab */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3">
              {tab === 'classify' && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-xs font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                    Shape:
                  </span>
                  {G3_QUADRILATERALS.map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => switchQuad(q.id)}
                      className={`min-h-[44px] rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                        quadId === q.id
                          ? 'border-amber-700 bg-amber-700 text-white'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-amber-50'
                      }`}
                    >
                      {q.name}
                    </button>
                  ))}
                </div>
              )}

              {tab === 'perimeter' && (
                <div className="w-full space-y-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-xs font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                      Preset:
                    </span>
                    {PERIMETER_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => switchPolygon(p.kind, [...p.sides])}
                        className={`min-h-[44px] rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                          polyKind === p.kind && sides.join(',') === p.sides.join(',')
                            ? 'border-amber-700 bg-amber-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-amber-50'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      aria-pressed={demoUseMissing}
                      onClick={() => {
                        playSound('click');
                        setDemoUseMissing((v) => !v);
                        setDemoStep(0);
                        setAutoPlay(false);
                      }}
                      className={`min-h-[44px] rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                        demoUseMissing
                          ? 'border-rose-500 bg-rose-100 text-rose-950'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-amber-50'
                      }`}
                    >
                      {demoUseMissing ? 'Missing-Side Demo: On' : 'Missing-Side Demo: Off'}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label htmlFor="demo-custom-sides" className="text-xs font-extrabold text-[var(--ink-muted)]">
                      Custom sides (3–6):
                    </label>
                    <input
                      id="demo-custom-sides"
                      type="text"
                      value={customSidesText}
                      onChange={(e) => setCustomSidesText(e.target.value)}
                      className="tabular-nums min-h-[44px] w-44 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-sm font-bold text-[var(--ink)]"
                      placeholder="6, 8, 7"
                    />
                    <button
                      type="button"
                      onClick={applyCustomDemoSides}
                      className="min-h-[44px] rounded-xl bg-amber-700 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-amber-800"
                    >
                      Load Polygon
                    </button>
                    {customSidesError && (
                      <span role="alert" className="text-xs font-bold text-rose-700">
                        {customSidesError}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {tab === 'area-perim' && (
                <div className="w-full space-y-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-xs font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                      Preset:
                    </span>
                    {RECT_COMPARE_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => applyRectDims(p.rowsA, p.colsA, p.rowsB, p.colsB)}
                        className={`tabular-nums min-h-[44px] rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                          rowsA === p.rowsA &&
                          colsA === p.colsA &&
                          rowsB === p.rowsB &&
                          colsB === p.colsB
                            ? 'border-amber-700 bg-amber-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-amber-50'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[var(--ink-muted)]">
                    <span>Rect A:</span>
                    <input
                      aria-label="Rect A rows"
                      type="text"
                      inputMode="numeric"
                      value={draftRA}
                      onChange={(e) => setDraftRA(e.target.value.replace(/[^0-9]/g, '').slice(0, 2))}
                      className="tabular-nums min-h-[44px] w-12 rounded-lg border border-[var(--border-warm)] bg-white text-center font-black text-[var(--ink)]"
                    />
                    <span>×</span>
                    <input
                      aria-label="Rect A columns"
                      type="text"
                      inputMode="numeric"
                      value={draftCA}
                      onChange={(e) => setDraftCA(e.target.value.replace(/[^0-9]/g, '').slice(0, 2))}
                      className="tabular-nums min-h-[44px] w-12 rounded-lg border border-[var(--border-warm)] bg-white text-center font-black text-[var(--ink)]"
                    />
                    <span className="ml-2">Rect B:</span>
                    <input
                      aria-label="Rect B rows"
                      type="text"
                      inputMode="numeric"
                      value={draftRB}
                      onChange={(e) => setDraftRB(e.target.value.replace(/[^0-9]/g, '').slice(0, 2))}
                      className="tabular-nums min-h-[44px] w-12 rounded-lg border border-[var(--border-warm)] bg-white text-center font-black text-[var(--ink)]"
                    />
                    <span>×</span>
                    <input
                      aria-label="Rect B columns"
                      type="text"
                      inputMode="numeric"
                      value={draftCB}
                      onChange={(e) => setDraftCB(e.target.value.replace(/[^0-9]/g, '').slice(0, 2))}
                      className="tabular-nums min-h-[44px] w-12 rounded-lg border border-[var(--border-warm)] bg-white text-center font-black text-[var(--ink)]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        applyRectDims(
                          Number.parseInt(draftRA, 10),
                          Number.parseInt(draftCA, 10),
                          Number.parseInt(draftRB, 10),
                          Number.parseInt(draftCB, 10)
                        )
                      }
                      className="min-h-[44px] rounded-xl bg-amber-700 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-amber-800"
                    >
                      Compare Pair
                    </button>
                    {rectDimError && (
                      <span role="alert" className="text-xs font-bold text-rose-700">
                        {rectDimError}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Playback Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50/70 px-3 py-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={demoStep === 0}
                  onClick={stepDemoPrev}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-extrabold text-amber-950 hover:bg-amber-100 disabled:opacity-40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Prev Step
                </button>
                <button
                  type="button"
                  disabled={demoStep >= demoSteps.length - 1}
                  onClick={stepDemoNext}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-amber-700 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-amber-800 disabled:opacity-40"
                >
                  Next Step
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-pressed={autoPlay}
                  onClick={() => {
                    playSound('click');
                    if (demoStep >= demoSteps.length - 1) setDemoStep(0);
                    setAutoPlay((p) => !p);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-amber-400 bg-amber-100 px-3 py-1.5 text-xs font-extrabold text-amber-950 hover:bg-amber-200"
                >
                  {autoPlay ? (
                    <>
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" /> Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" aria-hidden="true" /> Auto-Play
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    resetDemo();
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 py-1.5 text-xs font-extrabold text-[var(--ink-muted)] hover:bg-amber-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(['slow', 'normal', 'fast'] as const).map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    aria-pressed={speed === sp}
                    onClick={() => {
                      playSound('click');
                      setSpeed(sp);
                    }}
                    className={`min-h-[44px] min-w-[44px] rounded-lg border px-2.5 py-1 text-[11px] font-extrabold capitalize transition ${
                      speed === sp
                        ? 'border-amber-700 bg-amber-700 text-white'
                        : 'border-amber-200 bg-white text-amber-900 hover:bg-amber-100'
                    }`}
                  >
                    {sp}
                  </button>
                ))}
                <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-1 text-xs font-extrabold text-[var(--ink)]">
                  Step {demoStep + 1} / {demoSteps.length}
                </span>
                <span className="hidden text-[11px] font-semibold text-[var(--ink-soft)] @min-[768px]:inline">
                  Keys: ← →
                </span>
              </div>
            </div>

            {/* Narration Banner */}
            {currentDemoStep && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-white px-4 py-3 shadow-2xs">
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-black uppercase tracking-wide text-amber-800">
                    Step {currentDemoStep.stepNumber}: {currentDemoStep.title}
                  </div>
                  <p className="tabular-nums mt-0.5 text-sm font-bold text-[var(--ink)]">
                    {currentDemoStep.narration}
                  </p>
                </div>
                <SpeakButton text={`${currentDemoStep.title}. ${currentDemoStep.narration}`} />
              </div>
            )}

            {/* Demo Visual Stage */}
            {tab === 'classify' && (
              <QuadAttributeSvg
                quad={currentQuad}
                showRightAngles={Boolean(currentDemoStep?.showRightAngles)}
                showParallel={Boolean(currentDemoStep?.showParallel)}
                showEqualTicks={Boolean(currentDemoStep?.showEqualTicks)}
                showMemberships={Boolean(currentDemoStep?.revealAnswer)}
              />
            )}

            {tab === 'perimeter' && (
              <PerimeterPolygonSvg
                kind={polyKind}
                sides={sides}
                missingIndex={demoUseMissing ? sides.length - 1 : undefined}
                revealMissing={Boolean(currentDemoStep?.revealAnswer)}
                highlightCount={currentDemoStep?.highlightSideCount ?? 0}
                showPerimeterBadge={demoUseMissing || Boolean(currentDemoStep?.revealAnswer)}
              />
            )}

            {tab === 'area-perim' && (
              <RectCompareGridSvg
                rowsA={rowsA}
                colsA={colsA}
                rowsB={rowsB}
                colsB={colsB}
                hideMetricB="none"
                revealMetricB={true}
              />
            )}
          </div>
        ) : mode === 'guided' ? (
          /* GUIDED MODE */
          <div className="space-y-4">
            {tab === 'classify' && (
              <div className="grid grid-cols-1 gap-4 @min-[1024px]:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
                <div className="min-w-0">
                  <QuadAttributeSvg
                    quad={currentQuad}
                    showRightAngles={guidedQuadOverlayHint || guidedQuadSolved}
                    showParallel={guidedQuadOverlayHint || guidedQuadSolved}
                    showEqualTicks={guidedQuadOverlayHint || guidedQuadSolved}
                    showMemberships={guidedQuadSolved}
                  />
                </div>

                <div className="min-w-0 space-y-3 rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-black text-[var(--ink)] @min-[640px]:text-lg">
                      Select ALL names that describe this quadrilateral:
                    </h2>
                    <SpeakButton
                      text="Select every category name that describes this quadrilateral."
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-2 @min-[640px]:grid-cols-2">
                    {QUAD_CATEGORIES.map((cat) => {
                      const checked = guidedSelectedCats.includes(cat.id);
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          disabled={guidedQuadSolved}
                          aria-pressed={checked}
                          onClick={() => toggleGuidedCat(cat.id)}
                          className={`flex min-h-[44px] items-center justify-between gap-2 rounded-xl border-2 px-3 py-2 text-left text-xs font-extrabold transition ${
                            checked
                              ? 'border-amber-700 bg-amber-100 text-amber-950'
                              : 'border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-amber-50'
                          }`}
                        >
                          <span>{cat.label}</span>
                          {checked && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={guidedQuadSolved}
                      onClick={handleCheckGuidedQuad}
                      className="min-h-[44px] rounded-xl bg-amber-700 px-5 py-2 text-sm font-black text-white shadow-xs hover:bg-amber-800 disabled:opacity-40"
                    >
                      Check
                    </button>
                    <button
                      type="button"
                      disabled={guidedQuadSolved}
                      onClick={handleShowStepQuad}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-extrabold text-amber-950 hover:bg-amber-50 disabled:opacity-40"
                    >
                      <Eye className="h-4 w-4" aria-hidden="true" />
                      Show Step
                    </button>
                    {guidedQuadSolved && (
                      <button
                        type="button"
                        onClick={handleNextGuidedQuad}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-black text-white hover:bg-emerald-800"
                      >
                        Next Problem
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  {guidedQuadFeedback && (
                    <div
                      role="status"
                      aria-live="polite"
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-bold ${
                        guidedQuadFeedback.ok ? 'role-emerald' : 'role-rose'
                      }`}
                    >
                      <span>{guidedQuadFeedback.message}</span>
                      <SpeakButton text={guidedQuadFeedback.message} />
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === 'perimeter' && (
              <div className="grid grid-cols-1 gap-4 @min-[1024px]:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
                <div className="min-w-0">
                  <PerimeterPolygonSvg
                    kind={activeGuidedPerim.kind}
                    sides={activeGuidedPerim.sides}
                    missingIndex={activeGuidedPerim.missingIndex}
                    revealMissing={guidedPerimSolved}
                    knownPerimeter={
                      activeGuidedPerim.missingIndex !== undefined ? perimSolution.perimeter : undefined
                    }
                    showPerimeterBadge={
                      activeGuidedPerim.missingIndex !== undefined || guidedPerimSolved
                    }
                  />
                </div>

                <div className="min-w-0 space-y-3 rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="tabular-nums text-base font-black text-[var(--ink)] @min-[640px]:text-lg">
                      {activeGuidedPerim.missingIndex !== undefined
                        ? `Perimeter = ${perimSolution.perimeter} units. Find the missing side (?).`
                        : `Find the total perimeter of this ${POLYGON_TEMPLATES[activeGuidedPerim.kind].name.toLowerCase()}.`}
                    </h2>
                    <SpeakButton
                      text={
                        activeGuidedPerim.missingIndex !== undefined
                          ? `Perimeter is ${perimSolution.perimeter} units. Find the missing side.`
                          : `Add all outside sides to find the perimeter.`
                      }
                    />
                  </div>

                  <div className="rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs font-bold text-[var(--ink-muted)]">
                    <Lightbulb className="mr-1 inline h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
                    {activeGuidedPerim.missingIndex !== undefined
                      ? 'Add all the known sides first, then subtract that sum from the total perimeter.'
                      : 'Trace around all outside edges and add every side length.'}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label htmlFor="guided-perim-input" className="sr-only">
                      Perimeter or missing side answer
                    </label>
                    <input
                      id="guided-perim-input"
                      type="text"
                      inputMode="numeric"
                      value={guidedPerimInput}
                      disabled={guidedPerimSolved}
                      onChange={(e) =>
                        setGuidedPerimInput(e.target.value.replace(/[^0-9]/g, '').slice(0, 3))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleCheckGuidedPerim();
                      }}
                      placeholder="?"
                      className="tabular-nums min-h-[48px] w-28 rounded-xl border-2 border-dashed border-emerald-400/80 bg-white px-3 text-center text-xl font-black text-[var(--ink)] focus:border-amber-700 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                    />
                    <span className="text-sm font-bold text-[var(--ink-muted)]">units</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={guidedPerimSolved || !guidedPerimInput}
                      onClick={handleCheckGuidedPerim}
                      className="min-h-[44px] rounded-xl bg-amber-700 px-5 py-2 text-sm font-black text-white shadow-xs hover:bg-amber-800 disabled:opacity-40"
                    >
                      Check
                    </button>
                    <button
                      type="button"
                      disabled={guidedPerimSolved}
                      onClick={handleShowStepPerim}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-extrabold text-amber-950 hover:bg-amber-50 disabled:opacity-40"
                    >
                      <Eye className="h-4 w-4" aria-hidden="true" />
                      Show Step
                    </button>
                    {guidedPerimSolved && (
                      <button
                        type="button"
                        onClick={handleNextGuidedPerim}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-black text-white hover:bg-emerald-800"
                      >
                        Next Problem
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  {guidedPerimFeedback && (
                    <div
                      role="status"
                      aria-live="polite"
                      className={`tabular-nums flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-bold ${
                        guidedPerimFeedback.ok ? 'role-emerald' : 'role-rose'
                      }`}
                    >
                      <span>{guidedPerimFeedback.message}</span>
                      <SpeakButton text={guidedPerimFeedback.message} />
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === 'area-perim' && (
              <div className="space-y-4">
                <RectCompareGridSvg
                  rowsA={activeGuidedCmp.rowsA}
                  colsA={activeGuidedCmp.colsA}
                  rowsB={activeGuidedCmp.rowsB}
                  colsB={activeGuidedCmp.colsB}
                  hideMetricB={activeGuidedCmp.targetMetric}
                  revealMetricB={guidedCmpSolved}
                />

                <div className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="tabular-nums text-base font-black text-[var(--ink)] @min-[640px]:text-lg">
                      Compare Rect A ({activeGuidedCmp.rowsA}×{activeGuidedCmp.colsA}) and Rect B (
                      {activeGuidedCmp.rowsB}×{activeGuidedCmp.colsB}). Find the{' '}
                      <span className="uppercase text-indigo-800">{activeGuidedCmp.targetMetric}</span>{' '}
                      of Rect B:
                    </h2>
                    <SpeakButton
                      text={`Find the ${activeGuidedCmp.targetMetric} of Rectangle B, which is ${activeGuidedCmp.rowsB} by ${activeGuidedCmp.colsB}.`}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label htmlFor="guided-cmp-input" className="sr-only">
                      Rect B metric answer
                    </label>
                    <input
                      id="guided-cmp-input"
                      type="text"
                      inputMode="numeric"
                      value={guidedCmpInput}
                      disabled={guidedCmpSolved}
                      onChange={(e) =>
                        setGuidedCmpInput(e.target.value.replace(/[^0-9]/g, '').slice(0, 3))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleCheckGuidedCmp();
                      }}
                      placeholder="?"
                      className="tabular-nums min-h-[48px] w-28 rounded-xl border-2 border-dashed border-emerald-400/80 bg-white px-3 text-center text-xl font-black text-[var(--ink)] focus:border-amber-700 focus-visible:ring-3 focus-visible:ring-teal-700/45"
                    />
                    <span className="text-sm font-bold text-[var(--ink-muted)]">
                      {activeGuidedCmp.targetMetric === 'area' ? 'sq units' : 'units'}
                    </span>
                    <button
                      type="button"
                      disabled={guidedCmpSolved || !guidedCmpInput}
                      onClick={handleCheckGuidedCmp}
                      className="min-h-[44px] rounded-xl bg-amber-700 px-5 py-2 text-sm font-black text-white shadow-xs hover:bg-amber-800 disabled:opacity-40"
                    >
                      Check
                    </button>
                    <button
                      type="button"
                      disabled={guidedCmpSolved}
                      onClick={handleShowStepCmp}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-extrabold text-amber-950 hover:bg-amber-50 disabled:opacity-40"
                    >
                      <Eye className="h-4 w-4" aria-hidden="true" />
                      Show Step
                    </button>
                    {guidedCmpSolved && (
                      <button
                        type="button"
                        onClick={handleNextGuidedCmp}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-black text-white hover:bg-emerald-800"
                      >
                        Next Problem
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  {guidedCmpFeedback && (
                    <div
                      role="status"
                      aria-live="polite"
                      className={`tabular-nums flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-bold ${
                        guidedCmpFeedback.ok ? 'role-emerald' : 'role-rose'
                      }`}
                    >
                      <span>{guidedCmpFeedback.message}</span>
                      <SpeakButton text={guidedCmpFeedback.message} />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* EXPLORE MODE */
          <div className="space-y-4">
            {tab === 'classify' && (
              <div className="grid grid-cols-1 gap-4 @min-[1024px]:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                <div className="min-w-0">
                  <QuadAttributeSvg
                    quad={currentQuad}
                    showRightAngles={showRightAngles}
                    showParallel={showParallel}
                    showEqualTicks={showEqualTicks}
                    showMemberships={true}
                    onToggleRightAngles={() => {
                      playSound('click');
                      setShowRightAngles((v) => !v);
                    }}
                    onToggleParallel={() => {
                      playSound('click');
                      setShowParallel((v) => !v);
                    }}
                    onToggleEqualTicks={() => {
                      playSound('click');
                      setShowEqualTicks((v) => !v);
                    }}
                  />
                </div>

                <div className="min-w-0 space-y-3">
                  <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3.5">
                    <div className="mb-2 text-xs font-extrabold uppercase tracking-wide text-amber-900">
                      Choose a Quadrilateral
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {G3_QUADRILATERALS.map((q) => (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => switchQuad(q.id)}
                          className={`min-h-[44px] rounded-xl border-2 px-3 py-2 text-left text-xs font-extrabold transition ${
                            quadId === q.id
                              ? 'border-amber-700 bg-amber-700 text-white shadow-xs'
                              : 'border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-amber-50'
                          }`}
                        >
                          {q.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-3.5">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="text-sm font-black text-amber-950">{currentQuad.name}</span>
                      <SpeakButton text={`${currentQuad.name}. ${currentQuad.summary}`} />
                    </div>
                    <p className="text-xs font-bold leading-relaxed text-[var(--ink-muted)]">
                      {currentQuad.summary}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {tab === 'perimeter' && (
              <div className="grid grid-cols-1 gap-4 @min-[1024px]:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                <div className="min-w-0">
                  <PerimeterPolygonSvg
                    kind={polyKind}
                    sides={sides}
                    missingIndex={exploreHideMissing ? sides.length - 1 : undefined}
                    revealMissing={exploreHideMissing && exploreRevealMissing}
                  />
                </div>

                <div className="min-w-0 space-y-3">
                  <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3.5">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-extrabold uppercase tracking-wide text-amber-900">
                        Polygon Shape
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          aria-pressed={exploreHideMissing}
                          onClick={() => {
                            playSound('click');
                            setExploreHideMissing((v) => !v);
                            setExploreRevealMissing(false);
                          }}
                          className={`min-h-[44px] rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                            exploreHideMissing
                              ? 'border-rose-500 bg-rose-100 text-rose-950'
                              : 'border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-amber-50'
                          }`}
                        >
                          {exploreHideMissing ? 'Missing Side (?): On' : 'Hide Last Side (?)'}
                        </button>
                        {exploreHideMissing && (
                          <ExploreRevealToggle
                            revealed={exploreRevealMissing}
                            onToggle={() => {
                              playSound('click');
                              setExploreRevealMissing((v) => !v);
                            }}
                            unknownLabel="Missing Side (?)"
                            accent="amber"
                          />
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(Object.keys(POLYGON_TEMPLATES) as PolygonKind[]).map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => switchPolygon(k)}
                          className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                            polyKind === k
                              ? 'border-amber-700 bg-amber-700 text-white'
                              : 'border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-amber-50'
                          }`}
                        >
                          {POLYGON_TEMPLATES[k].name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[var(--border-warm)] bg-white p-3.5">
                    <div className="mb-2 text-xs font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                      Adjust Side Lengths
                    </div>
                    <div className="grid grid-cols-2 gap-2 @min-[640px]:grid-cols-3">
                      {sides.map((val, idx) => {
                        const isLastSide = idx === sides.length - 1;
                        const isMaskedLastSide = isLastSide && exploreHideMissing && !exploreRevealMissing;
                        const isRevealedLastSide = isLastSide && exploreHideMissing && exploreRevealMissing;
                        return (
                          <div
                            key={idx}
                            className="flex items-center justify-between rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/50 px-2 py-1.5"
                          >
                            <span className="text-[11px] font-bold text-[var(--ink-muted)]">
                              S{idx + 1}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={isMaskedLastSide}
                                aria-label={`Decrease side ${idx + 1}`}
                                onClick={() => handleAdjustExploreSide(idx, -1)}
                                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              {isMaskedLastSide ? (
                                <span
                                  aria-label={`Side ${idx + 1} hidden`}
                                  className="inline-flex min-w-[1.75rem] items-center justify-center rounded-lg border-2 border-dashed border-indigo-500 bg-indigo-50 px-1.5 py-0.5 text-sm font-black text-indigo-950"
                                >
                                  ?
                                </span>
                              ) : isRevealedLastSide ? (
                                <span className="role-indigo tabular-nums inline-flex min-w-[1.75rem] items-center justify-center rounded-lg border-2 px-1.5 py-0.5 text-sm font-black">
                                  {val}
                                </span>
                              ) : (
                                <span className="tabular-nums w-6 text-center text-sm font-black text-[var(--ink)]">
                                  {val}
                                </span>
                              )}
                              <button
                                type="button"
                                disabled={isMaskedLastSide}
                                aria-label={`Increase side ${idx + 1}`}
                                onClick={() => handleAdjustExploreSide(idx, 1)}
                                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    {customSidesError && (
                      <p role="alert" className="mt-2 text-xs font-bold text-rose-700">
                        {customSidesError}
                      </p>
                    )}
                  </div>

                  <div className="rounded-2xl border border-emerald-300 bg-emerald-50/70 p-3.5">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="text-xs font-black uppercase tracking-wide text-emerald-900">
                        {exploreHideMissing ? 'Missing Side Equation' : 'Perimeter Equation'}
                      </span>
                      <SpeakButton
                        text={
                          exploreHideMissing && missingSolution && missingSolution.valid
                            ? exploreRevealMissing
                              ? `Missing side equation: ${missingSolution.equation}.`
                              : `Total perimeter is ${missingSolution.perimeter} units, and the known sides are ${missingSolution.knownSides.join(', ')}. Find the missing side length.`
                            : perimSolution.additionEquation
                        }
                      />
                    </div>
                    {exploreHideMissing && missingSolution && missingSolution.valid ? (
                      <p className="tabular-nums flex flex-wrap items-center gap-1.5 text-sm font-black text-emerald-950">
                        {exploreRevealMissing ? (
                          <>
                            <span>
                              {missingSolution.perimeter} − ({missingSolution.knownSides.join(' + ')}) ={' '}
                              {missingSolution.perimeter} − {missingSolution.knownSum} =
                            </span>
                            <span className="role-indigo inline-flex min-w-[1.75rem] items-center justify-center rounded-lg border-2 px-1.5 py-0.5 font-black">
                              {missingSolution.missingSide}
                            </span>
                          </>
                        ) : (
                          <>
                            <span>
                              {missingSolution.perimeter} − ({missingSolution.knownSides.join(' + ')}) =
                            </span>
                            <span className="inline-flex min-w-[1.75rem] items-center justify-center rounded-lg border-2 border-dashed border-indigo-500 bg-indigo-50 px-1.5 py-0.5 font-black text-indigo-950">
                              ?
                            </span>
                          </>
                        )}
                      </p>
                    ) : (
                      <p className="tabular-nums text-sm font-black text-emerald-950">
                        {`${perimSolution.additionEquation} units`}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {tab === 'area-perim' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/70 p-3">
                  <span className="mr-1 text-xs font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                    Compare Presets:
                  </span>
                  {RECT_COMPARE_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => applyRectDims(p.rowsA, p.colsA, p.rowsB, p.colsB)}
                      className={`tabular-nums min-h-[44px] rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                        rowsA === p.rowsA &&
                        colsA === p.colsA &&
                        rowsB === p.rowsB &&
                        colsB === p.colsB
                          ? 'border-amber-700 bg-amber-700 text-white'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-amber-50'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-3 @min-[640px]:grid-cols-2">
                  <div className="rounded-2xl border border-amber-300 bg-amber-50/40 p-3">
                    <div className="mb-2 text-xs font-black uppercase tracking-wide text-amber-900">
                      Rect A Dimensions (Area ≤ 36)
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
                      <div className="flex items-center gap-1.5">
                        <span>Rows:</span>
                        <button
                          type="button"
                          aria-label="Decrease Rect A rows"
                          onClick={() => applyRectDims(rowsA - 1, colsA, rowsB, colsB)}
                          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-amber-300 bg-white"
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <span className="tabular-nums w-6 text-center text-sm font-black">{rowsA}</span>
                        <button
                          type="button"
                          aria-label="Increase Rect A rows"
                          onClick={() => applyRectDims(rowsA + 1, colsA, rowsB, colsB)}
                          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-amber-300 bg-white"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span>Cols:</span>
                        <button
                          type="button"
                          aria-label="Decrease Rect A columns"
                          onClick={() => applyRectDims(rowsA, colsA - 1, rowsB, colsB)}
                          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-amber-300 bg-white"
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <span className="tabular-nums w-6 text-center text-sm font-black">{colsA}</span>
                        <button
                          type="button"
                          aria-label="Increase Rect A columns"
                          onClick={() => applyRectDims(rowsA, colsA + 1, rowsB, colsB)}
                          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-amber-300 bg-white"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-indigo-300 bg-indigo-50/40 p-3">
                    <div className="mb-2 text-xs font-black uppercase tracking-wide text-indigo-900">
                      Rect B Dimensions (Area ≤ 36)
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
                      <div className="flex items-center gap-1.5">
                        <span>Rows:</span>
                        <button
                          type="button"
                          aria-label="Decrease Rect B rows"
                          onClick={() => applyRectDims(rowsA, colsA, rowsB - 1, colsB)}
                          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-indigo-300 bg-white"
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <span className="tabular-nums w-6 text-center text-sm font-black">{rowsB}</span>
                        <button
                          type="button"
                          aria-label="Increase Rect B rows"
                          onClick={() => applyRectDims(rowsA, colsA, rowsB + 1, colsB)}
                          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-indigo-300 bg-white"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span>Cols:</span>
                        <button
                          type="button"
                          aria-label="Decrease Rect B columns"
                          onClick={() => applyRectDims(rowsA, colsA, rowsB, colsB - 1)}
                          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-indigo-300 bg-white"
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <span className="tabular-nums w-6 text-center text-sm font-black">{colsB}</span>
                        <button
                          type="button"
                          aria-label="Increase Rect B columns"
                          onClick={() => applyRectDims(rowsA, colsA, rowsB, colsB + 1)}
                          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-indigo-300 bg-white"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {rectDimError && (
                  <div role="alert" className="role-rose rounded-xl border px-3 py-2 text-xs font-bold">
                    {rectDimError}
                  </div>
                )}

                <RectCompareGridSvg rowsA={rowsA} colsA={colsA} rowsB={rowsB} colsB={colsB} />

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-300 bg-emerald-50/70 px-4 py-3">
                  <p className="tabular-nums text-sm font-black text-emerald-950">
                    {rectComparison.samePerimeter && rectComparison.sameArea
                      ? `Both rectangles share Area = ${rectComparison.rectA.area} sq units AND Perimeter = ${rectComparison.rectA.perimeter} units!`
                      : rectComparison.samePerimeter
                        ? `Same Perimeter (${rectComparison.rectA.perimeter} units), Different Area (${rectComparison.rectA.area} vs. ${rectComparison.rectB.area} sq units)!`
                        : rectComparison.sameArea
                          ? `Same Area (${rectComparison.rectA.area} sq units), Different Perimeter (${rectComparison.rectA.perimeter} vs. ${rectComparison.rectB.perimeter} units)!`
                          : `Rect A: A=${rectComparison.rectA.area}, P=${rectComparison.rectA.perimeter} · Rect B: A=${rectComparison.rectB.area}, P=${rectComparison.rectB.perimeter}.`}
                  </p>
                  <SpeakButton text={activeSpeechText ?? ''} />
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {printOverlay}
    </main>
  );
}
