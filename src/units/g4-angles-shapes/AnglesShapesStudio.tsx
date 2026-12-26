import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { withIndefiniteArticle } from '../../utils/grammar.ts';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  Dices,
  Eye,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { ExploreRevealToggle } from '../../components/ExploreRevealToggle.tsx';
import { ModeSwitcher, type ColorKeyItem, type StudioMode } from '../../components/ModeSwitcher.tsx';
import { QuickTipCard } from '../../components/QuickTipCard.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import { INITIAL_SPRINT_STATS, SprintScoreboard, type SprintStats } from '../../components/SprintScoreboard.tsx';
import { StoryContextCard } from '../../components/StoryContextCard.tsx';
import { useClassroom, type KeypadKey } from '../../context/ClassroomContext.tsx';
import { useStudioShell } from '../../hooks/useStudioShell.ts';
import { buildWordProblem, type WordProblemSpec } from '../../math/wordProblems.ts';
import {
  ANGLE_SUM_PRESETS,
  angleClassDisplayLabel,
  buildAngleSumDemoSteps,
  buildProtractorDemoSteps,
  buildShapesDemoSteps,
  circleTurnLabel,
  clampDegree,
  classifyAngle,
  G4_SHAPES,
  generateG4Unit7SprintProblem,
  getAngleMeasureFeedback,
  getAngleSumFeedback,
  getG4Unit7SprintKey,
  getShapeById,
  getShapeSymmetryFeedback,
  PROTRACTOR_PRESETS,
  solveAngleSum,
  type AngleSumContext,
  type AngleSumUnknown,
  type G4Unit7SprintProblem,
  type G4Unit7Tab,
  type ShapeFoldLine,
  type ShapeId,
} from '../../math/g4AnglesShapes.ts';
import { AngleSumSvg } from './components/AngleSumSvg.tsx';
import { ProtractorSvg } from './components/ProtractorSvg.tsx';
import { ShapeSymmetrySvg } from './components/ShapeSymmetrySvg.tsx';
import { buildG4AnglesShapesWorksheet } from './worksheet.ts';

interface AnglesShapesStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Base Ray / Shape', swatchClass: 'role-slate' },
  { label: 'Part A / Benchmark', swatchClass: 'role-amber' },
  { label: 'Verified / Symmetry', swatchClass: 'role-emerald' },
  { label: 'Trap / Non-Symmetry', swatchClass: 'role-rose' },
  { label: 'Target / Part B', swatchClass: 'role-indigo' },
];

const GUIDED_PROTRACTOR_POOL = [40, 125, 55, 140, 90, 30, 150, 75] as const;

const GUIDED_ANGLE_SUM_POOL: Array<{
  partA: number;
  partB: number;
  context: AngleSumContext;
  unknown: AngleSumUnknown;
}> = [
  { partA: 35, partB: 55, context: 'right-90', unknown: 'partB' },
  { partA: 65, partB: 115, context: 'straight-180', unknown: 'partB' },
  { partA: 40, partB: 75, context: 'custom', unknown: 'partA' },
  { partA: 45, partB: 60, context: 'custom', unknown: 'total' },
  { partA: 25, partB: 65, context: 'right-90', unknown: 'partA' },
  { partA: 130, partB: 50, context: 'straight-180', unknown: 'partB' },
];

const GUIDED_SHAPES_POOL: ShapeId[] = [
  'rectangle',
  'rhombus',
  'parallelogram',
  'trapezoid',
  'square',
  'equilateral-triangle',
  'isosceles-triangle',
  'regular-hexagon',
];

function parseTab(raw?: string): G4Unit7Tab {
  if (raw === 'protractor' || raw === 'angle-sums' || raw === 'shapes-symmetry') return raw;
  return 'protractor';
}

function parseClampedInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  if (!raw) return fallback;
  const n = Number.parseInt(raw, 10);
  if (!Number.isInteger(n) || n < min || n > max) return fallback;
  return n;
}

function parseContext(raw?: string): AngleSumContext {
  if (raw === 'right-90' || raw === 'straight-180' || raw === 'custom') return raw;
  return 'right-90';
}

function parseShapeId(raw?: string): ShapeId {
  const found = G4_SHAPES.find((s) => s.id === raw);
  return found ? found.id : 'rectangle';
}

export function AnglesShapesStudio({ params, updateParams }: AnglesShapesStudioProps) {
  const { setActiveSpeechText } = useClassroom();

  // Tab 1: Protractor state
  const [deg, setDeg] = useState<number>(() => parseClampedInt(params.deg, 60, 0, 180));
  const [guidedProtIdx, setGuidedProtIdx] = useState(0);
  const [protMeasureInput, setProtMeasureInput] = useState('');
  const [protMeasureDone, setProtMeasureDone] = useState(false);
  const [protClassGuess, setProtClassGuess] = useState<'acute' | 'right' | 'obtuse' | 'straight' | null>(null);
  const [protFeedback, setProtFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  // Tab 2: Angle-sums state
  const [sumContext, setSumContext] = useState<AngleSumContext>(() => parseContext(params.ctx));
  const [partA, setPartA] = useState<number>(() => parseClampedInt(params.partA, 35, 5, 170));
  const [partB, setPartB] = useState<number>(() => parseClampedInt(params.partB, 55, 5, 170));
  const [exploreHidePartB, setExploreHidePartB] = useState(false);
  const [exploreRevealPartB, setExploreRevealPartB] = useState(false);
  const [guidedSumIdx, setGuidedSumIdx] = useState(0);
  const [sumInput, setSumInput] = useState('');
  const [sumFeedback, setSumFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [sumSolved, setSumSolved] = useState(false);

  // Tab 3: Shapes & symmetry state
  const [shapeId, setShapeId] = useState<ShapeId>(() => parseShapeId(params.shape));
  const [showParallel, setShowParallel] = useState(true);
  const [showRightAngles, setShowRightAngles] = useState(true);
  const [showEqualTicks, setShowEqualTicks] = useState(true);
  const [showFoldLines, setShowFoldLines] = useState(true);
  const [testedFoldIds, setTestedFoldIds] = useState<string[]>([]);
  const [lastFoldResult, setLastFoldResult] = useState<{ ok: boolean; label: string; reason: string } | null>(null);
  const [guidedShapeIdx, setGuidedShapeIdx] = useState(0);
  const [shapeSymInput, setShapeSymInput] = useState('');
  const [shapeFeedback, setShapeFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [shapeSolved, setShapeSolved] = useState(false);

  // Sprint state
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState<G4Unit7SprintProblem>(() =>
    generateG4Unit7SprintProblem(parseTab(params.tab))
  );
  const [sprintInput, setSprintInput] = useState('');
  const [sprintFeedback, setSprintFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [sprintSolved, setSprintSolved] = useState(false);
  const sprintCheckLockRef = useRef(false);

  const currentTabFromParams = parseTab(params.tab);
  const demoStepCount = useMemo(() => {
    if (currentTabFromParams === 'protractor') return buildProtractorDemoSteps(deg).length;
    if (currentTabFromParams === 'angle-sums') {
      return buildAngleSumDemoSteps({ partA, partB, context: sumContext, unknown: 'partB' }).length;
    }
    return buildShapesDemoSteps(shapeId).length;
  }, [currentTabFromParams, deg, partA, partB, sumContext, shapeId]);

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
  } = useStudioShell<G4Unit7Tab>({
    grade: 4,
    params,
    updateParams,
    buildWorksheet: buildG4AnglesShapesWorksheet,
    defaultMode: 'explore',
    defaultTab: 'protractor',
    parseTab,
    demoStepCount,
    keypadHandler:
      activeModeFromParams === 'guided' || activeModeFromParams === 'sprint'
        ? stableKeypadHandler
        : null,
  });

  // Derived data
  const activeGuidedProtDeg = GUIDED_PROTRACTOR_POOL[guidedProtIdx];
  const currentProtDeg = mode === 'guided' ? activeGuidedProtDeg : deg;
  const currentAngleClass = useMemo(() => classifyAngle(currentProtDeg), [currentProtDeg]);
  const currentCircleTurn = useMemo(() => circleTurnLabel(currentProtDeg), [currentProtDeg]);

  const activeGuidedSum = GUIDED_ANGLE_SUM_POOL[guidedSumIdx];
  const currentAngleSum = useMemo(() => {
    if (mode === 'guided') {
      return solveAngleSum(activeGuidedSum);
    }
    return solveAngleSum({ partA, partB, context: sumContext, unknown: 'partB' });
  }, [mode, activeGuidedSum, partA, partB, sumContext]);

  const activeGuidedShapeId = GUIDED_SHAPES_POOL[guidedShapeIdx];
  const currentShapeId = mode === 'guided' ? activeGuidedShapeId : shapeId;
  const currentShape = useMemo(() => getShapeById(currentShapeId), [currentShapeId]);

  const demoSteps = useMemo(() => {
    if (tab === 'protractor') return buildProtractorDemoSteps(deg);
    if (tab === 'angle-sums') return buildAngleSumDemoSteps({ partA, partB, context: sumContext, unknown: 'partB' });
    return buildShapesDemoSteps(shapeId);
  }, [tab, deg, partA, partB, sumContext, shapeId]);

  const currentDemoStep = demoSteps[Math.min(demoStep, demoSteps.length - 1)];

  // Parameter switchers
  const switchProtractorDeg = useCallback(
    (nextDeg: number) => {
      const clamped = clampDegree(nextDeg, 0, 180);
      setDeg(clamped);
      resetDemo();
      updateParams({ deg: String(clamped) });
    },
    [resetDemo, updateParams]
  );

  const switchAngleSumValues = useCallback(
    (nextA: number, nextB: number, nextCtx: AngleSumContext) => {
      const solved = solveAngleSum({ partA: nextA, partB: nextB, context: nextCtx });
      setSumContext(nextCtx);
      setPartA(solved.partA);
      setPartB(solved.partB);
      setExploreRevealPartB(false);
      resetDemo();
      updateParams({
        ctx: nextCtx,
        partA: String(solved.partA),
        partB: String(solved.partB),
      });
    },
    [resetDemo, updateParams]
  );

  const switchShape = useCallback(
    (nextShapeId: ShapeId) => {
      setShapeId(nextShapeId);
      setTestedFoldIds([]);
      setLastFoldResult(null);
      resetDemo();
      updateParams({ shape: nextShapeId });
    },
    [resetDemo, updateParams]
  );

  // Guided Tab 1 handlers
  const handleCheckGuidedProtractor = useCallback(() => {
    if (protMeasureDone) return;
    const guess = Number.parseInt(protMeasureInput.trim(), 10);
    const fb = getAngleMeasureFeedback(activeGuidedProtDeg, guess);
    setProtFeedback({ ok: fb.ok, message: fb.message });
    playSound(fb.ok ? 'correct' : 'nudge');
    if (fb.ok) {
      setProtMeasureDone(true);
    }
  }, [protMeasureDone, protMeasureInput, activeGuidedProtDeg, playSound]);

  const handleGuidedProtClassify = useCallback(
    (choice: 'acute' | 'right' | 'obtuse' | 'straight') => {
      if (!protMeasureDone) return;
      const actual = classifyAngle(activeGuidedProtDeg);
      setProtClassGuess(choice);
      if (choice === actual) {
        setProtFeedback({
          ok: true,
          message: `Complete! ${activeGuidedProtDeg}° is ${withIndefiniteArticle(actual)} ${actual} angle (${circleTurnLabel(activeGuidedProtDeg)}).`,
        });
        playSound('correct');
      } else {
        setProtFeedback({
          ok: false,
          message: `Check the angle opening for ${activeGuidedProtDeg}°: compare it to a 90° square corner and a 180° flat straight line (acute is less than 90°, right is 90°, obtuse is 91°–179°, straight is 180°).`,
        });
        playSound('nudge');
      }
    },
    [protMeasureDone, activeGuidedProtDeg, playSound]
  );

  const handleShowStepProt = useCallback(() => {
    playSound('click');
    if (!protMeasureDone) {
      setProtMeasureInput(String(activeGuidedProtDeg));
      setProtMeasureDone(true);
      setProtFeedback({
        ok: true,
        message: `Revealed measure: follow 0° from the right ray to ${activeGuidedProtDeg}°. Now classify the angle type!`,
      });
      return;
    }
    const actual = classifyAngle(activeGuidedProtDeg) as 'acute' | 'right' | 'obtuse' | 'straight';
    setProtClassGuess(actual);
    setProtFeedback({
      ok: true,
      message: `Complete! ${activeGuidedProtDeg}° is ${actual} (${circleTurnLabel(activeGuidedProtDeg)}).`,
    });
  }, [protMeasureDone, activeGuidedProtDeg, playSound]);

  // Guided Tab 2 handlers
  const handleCheckGuidedSum = useCallback(() => {
    if (sumSolved) return;
    const guess = Number.parseInt(sumInput.trim(), 10);
    const known =
      currentAngleSum.unknown === 'partA' ? currentAngleSum.partB : currentAngleSum.partA;
    const fb = getAngleSumFeedback({
      total: currentAngleSum.total,
      known,
      expected: currentAngleSum.missingValue,
      guess,
      unknown: currentAngleSum.unknown,
    });
    setSumFeedback({ ok: fb.ok, message: fb.message });
    playSound(fb.ok ? 'correct' : 'nudge');
    if (fb.ok) {
      setSumSolved(true);
    }
  }, [sumSolved, sumInput, currentAngleSum, playSound]);

  const handleShowStepSum = useCallback(() => {
    playSound('click');
    const known =
      currentAngleSum.unknown === 'partA' ? currentAngleSum.partB : currentAngleSum.partA;
    setSumInput(String(currentAngleSum.missingValue));
    setSumSolved(true);
    setSumFeedback({
      ok: true,
      message:
        currentAngleSum.unknown === 'total'
          ? `Revealed: ${currentAngleSum.partA}° + ${currentAngleSum.partB}° = ${currentAngleSum.total}°.`
          : `Revealed: ${currentAngleSum.total}° − ${known}° = ${currentAngleSum.missingValue}°.`,
    });
  }, [currentAngleSum, playSound]);

  // Tab 3 Fold & Guided handlers
  const handleSelectFoldLine = useCallback(
    (line: ShapeFoldLine) => {
      setTestedFoldIds((prev) => (prev.includes(line.id) ? prev : [...prev, line.id]));
      setLastFoldResult({ ok: line.isSymmetry, label: line.label, reason: line.reason });
      playSound(line.isSymmetry ? 'correct' : 'nudge');
    },
    [playSound]
  );

  const handleCheckGuidedShape = useCallback(() => {
    if (shapeSolved) return;
    const guess = Number.parseInt(shapeSymInput.trim(), 10);
    const fb = getShapeSymmetryFeedback(currentShape.id, guess);
    setShapeFeedback({ ok: fb.ok, message: fb.message });
    playSound(fb.ok ? 'correct' : 'nudge');
    if (fb.ok) {
      setShapeSolved(true);
      const trueIds = currentShape.foldLines.filter((f) => f.isSymmetry).map((f) => f.id);
      setTestedFoldIds((prev) => Array.from(new Set([...prev, ...trueIds])));
    }
  }, [shapeSolved, shapeSymInput, currentShape, playSound]);

  const handleShowStepShape = useCallback(() => {
    playSound('click');
    const untestedTrue = currentShape.foldLines.find((f) => f.isSymmetry && !testedFoldIds.includes(f.id));
    if (untestedTrue) {
      setTestedFoldIds((prev) => [...prev, untestedTrue.id]);
      setLastFoldResult({ ok: true, label: untestedTrue.label, reason: untestedTrue.reason });
      setShapeFeedback({
        ok: true,
        message: `Found a symmetry line: ${untestedTrue.label}. Count all green symmetry lines!`,
      });
      return;
    }
    setShapeSymInput(String(currentShape.symmetryCount));
    setShapeSolved(true);
    setShapeFeedback({
      ok: true,
      message: `Revealed: ${currentShape.name} has ${currentShape.symmetryCount} ${
        currentShape.symmetryCount === 1 ? 'line' : 'lines'
      } of symmetry.`,
    });
  }, [currentShape, testedFoldIds, playSound]);

  // Sprint handlers
  const nextSprintProblem = useCallback(
    (nextTab?: G4Unit7Tab) => {
      sprintCheckLockRef.current = false;
      setSprintProblem(
        generateG4Unit7SprintProblem(nextTab ?? tab, Math.random, getG4Unit7SprintKey(sprintProblem))
      );
      setSprintInput('');
      setSprintFeedback(null);
      setSprintSolved(false);
    },
    [tab, sprintProblem]
  );

  const handleSprintSubmitNumeric = useCallback(() => {
    if (sprintCheckLockRef.current || sprintSolved || sprintProblem.kind === 'protractor-classify') return;
    const raw = sprintInput.trim();
    if (!raw) return;
    const val = Number.parseInt(raw, 10);
    if (!Number.isInteger(val)) return;

    let ok = false;
    let message = '';

    if (sprintProblem.kind === 'protractor-measure') {
      const fb = getAngleMeasureFeedback(sprintProblem.deg, val);
      ok = fb.ok;
      message = fb.message;
    } else if (sprintProblem.kind === 'angle-sum') {
      const known = sprintProblem.unknown === 'partA' ? sprintProblem.partB : sprintProblem.partA;
      const fb = getAngleSumFeedback({
        total: sprintProblem.total,
        known,
        expected: sprintProblem.answer,
        guess: val,
        unknown: sprintProblem.unknown,
      });
      ok = fb.ok;
      message = fb.message;
    } else if (sprintProblem.kind === 'shape-symmetry') {
      const fb = getShapeSymmetryFeedback(sprintProblem.shapeId, val);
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

  const handleSprintClassifyChoice = useCallback(
    (choice: 'acute' | 'right' | 'obtuse' | 'straight') => {
      if (sprintCheckLockRef.current || sprintSolved || sprintProblem.kind !== 'protractor-classify') return;
      const ok = choice === sprintProblem.answer;
      setSprintFeedback({
        ok,
        message: ok
          ? `Exact! ${sprintProblem.explanation}`
          : `Not quite — compare ${sprintProblem.deg}° against a 90° square corner and a 180° flat straight line (acute < 90°, right = 90°, obtuse between 90° and 180°, straight = 180°).`,
      });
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

  // On-screen keypad wiring
  useEffect(() => {
    if (mode === 'sprint' && !sprintSolved && sprintProblem.kind !== 'protractor-classify') {
      keypadActionRef.current = (key: KeypadKey) => {
        if (key === 'ENTER') handleSprintSubmitNumeric();
        else if (key === 'BACKSPACE') setSprintInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setSprintInput('');
        else if (key !== '.') setSprintInput((v) => (v.length < 3 ? v + key : v));
      };
      return;
    }
    if (mode === 'guided' && tab === 'protractor' && !protMeasureDone) {
      keypadActionRef.current = (key: KeypadKey) => {
        if (key === 'ENTER') handleCheckGuidedProtractor();
        else if (key === 'BACKSPACE') setProtMeasureInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setProtMeasureInput('');
        else if (key !== '.') setProtMeasureInput((v) => (v.length < 3 ? v + key : v));
      };
      return;
    }
    if (mode === 'guided' && tab === 'angle-sums' && !sumSolved) {
      keypadActionRef.current = (key: KeypadKey) => {
        if (key === 'ENTER') handleCheckGuidedSum();
        else if (key === 'BACKSPACE') setSumInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setSumInput('');
        else if (key !== '.') setSumInput((v) => (v.length < 3 ? v + key : v));
      };
      return;
    }
    if (mode === 'guided' && tab === 'shapes-symmetry' && !shapeSolved) {
      keypadActionRef.current = (key: KeypadKey) => {
        if (key === 'ENTER') handleCheckGuidedShape();
        else if (key === 'BACKSPACE') setShapeSymInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setShapeSymInput('');
        else if (key !== '.') setShapeSymInput((v) => (v.length < 2 ? v + key : v));
      };
      return;
    }
    keypadActionRef.current = null;
  }, [
    mode,
    tab,
    sprintSolved,
    sprintProblem.kind,
    protMeasureDone,
    sumSolved,
    shapeSolved,
    handleSprintSubmitNumeric,
    handleCheckGuidedProtractor,
    handleCheckGuidedSum,
    handleCheckGuidedShape,
  ]);

  // Active Speech text synchronization
  const activeSpeechText = useMemo(() => {
    if (mode === 'sprint') {
      return sprintFeedback?.message ?? sprintProblem.prompt;
    }
    if (mode === 'demo') {
      return currentDemoStep ? `${currentDemoStep.title}. ${currentDemoStep.narration}` : null;
    }
    if (mode === 'guided') {
      if (tab === 'protractor') {
        return (
          protFeedback?.message ??
          (protMeasureDone
            ? `Great! Now classify ${activeGuidedProtDeg} degrees as acute, right, obtuse, or straight.`
            : 'Read the protractor scale starting from 0 degrees on the right ray and enter the angle measure.')
        );
      }
      if (tab === 'angle-sums') {
        return (
          sumFeedback?.message ??
          `Find the missing angle in ${currentAngleSum.equationLabel}.`
        );
      }
      return (
        shapeFeedback?.message ??
        `Test fold lines on the ${currentShape.name} and enter how many lines of symmetry it has.`
      );
    }
    if (tab === 'protractor') {
      return `Explore angles on the protractor. Currently ${deg} degrees, ${withIndefiniteArticle(currentAngleClass)} ${currentAngleClass} angle, which is ${currentCircleTurn}.`;
    }
    if (tab === 'angle-sums') {
      if (exploreHidePartB && !exploreRevealPartB) {
        return `Part A is ${currentAngleSum.partA} degrees and the total angle is ${currentAngleSum.total} degrees. Find the missing Part B angle.`;
      }
      return `${currentAngleSum.partA} degrees plus ${currentAngleSum.partB} degrees equals ${currentAngleSum.total} degrees.`;
    }
    return `${currentShape.name}. ${currentShape.summary}`;
  }, [
    mode,
    tab,
    sprintFeedback,
    sprintProblem,
    currentDemoStep,
    protFeedback,
    protMeasureDone,
    activeGuidedProtDeg,
    sumFeedback,
    currentAngleSum,
    exploreHidePartB,
    exploreRevealPartB,
    shapeFeedback,
    currentShape,
    deg,
    currentAngleClass,
    currentCircleTurn,
  ]);

  useEffect(() => {
    setActiveSpeechText(activeSpeechText);
  }, [activeSpeechText, setActiveSpeechText]);

  const prevTabRef = useRef(tab);

  const handleModeChange = (nextMode: StudioMode) => {
    setMode(nextMode);
    resetDemo();
    setExploreRevealPartB(false);
    setProtFeedback(null);
    setProtMeasureDone(false);
    setProtMeasureInput('');
    setProtClassGuess(null);
    setSumFeedback(null);
    setSumSolved(false);
    setSumInput('');
    setShapeFeedback(null);
    setShapeSolved(false);
    setShapeSymInput('');
    setTestedFoldIds([]);
    setLastFoldResult(null);
    if (nextMode === 'sprint') {
      nextSprintProblem(tab);
    }
  };

  const handleTabChange = (nextTab: G4Unit7Tab) => {
    playSound('click');
    prevTabRef.current = nextTab;
    setTab(nextTab);
    resetDemo();
    setExploreRevealPartB(false);
    setProtFeedback(null);
    setSumFeedback(null);
    setShapeFeedback(null);
    setTestedFoldIds([]);
    setLastFoldResult(null);
    if (mode === 'sprint') {
      nextSprintProblem(nextTab);
    }
  };

  useEffect(() => {
    setExploreRevealPartB(false);
  }, [mode, tab]);

  useEffect(() => {
    if (prevTabRef.current === tab) return;
    prevTabRef.current = tab;
    resetDemo();
    setExploreRevealPartB(false);
    setProtFeedback(null);
    setSumFeedback(null);
    setShapeFeedback(null);
    setTestedFoldIds([]);
    setLastFoldResult(null);
    if (mode === 'sprint') {
      nextSprintProblem(tab);
    }
  }, [tab, mode, resetDemo, nextSprintProblem]);

  const showStoryCard = !(
    (mode === 'guided' && tab === 'protractor' && !protMeasureDone) ||
    (mode === 'sprint' && sprintProblem.kind === 'protractor-measure' && !sprintSolved)
  );

  const storySpec: WordProblemSpec = useMemo(() => {
    if (mode === 'sprint') {
      if (sprintProblem.kind === 'protractor-measure' || sprintProblem.kind === 'protractor-classify') {
        return { kind: 'g4-angles-shapes', sub: 'protractor', deg: sprintProblem.deg };
      }
      if (sprintProblem.kind === 'angle-sum') {
        return {
          kind: 'g4-angles-shapes',
          sub: 'angle-sums',
          partA: sprintProblem.partA,
          partB: sprintProblem.partB,
          total: sprintProblem.total,
          unknown: sprintSolved ? undefined : sprintProblem.unknown,
        };
      }
      return {
        kind: 'g4-angles-shapes',
        sub: 'shapes-symmetry',
        shapeName: sprintProblem.shapeName,
      };
    }
    if (tab === 'protractor') {
      return {
        kind: 'g4-angles-shapes',
        sub: 'protractor',
        deg: mode === 'demo' ? (currentDemoStep.highlightDeg ?? deg) : currentProtDeg,
      };
    }
    if (tab === 'angle-sums') {
      return {
        kind: 'g4-angles-shapes',
        sub: 'angle-sums',
        partA: currentAngleSum.partA,
        partB: currentAngleSum.partB,
        total: currentAngleSum.total,
        unknown:
          mode === 'guided' && !sumSolved
            ? activeGuidedSum.unknown
            : mode === 'demo' && currentDemoStep.stepNumber < 3
              ? 'partB'
              : mode === 'explore' && exploreHidePartB && !exploreRevealPartB
                ? 'partB'
                : undefined,
      };
    }
    return {
      kind: 'g4-angles-shapes',
      sub: 'shapes-symmetry',
      shapeName: currentShape.name,
    };
  }, [
    mode,
    tab,
    sprintProblem,
    sprintSolved,
    currentDemoStep,
    deg,
    currentProtDeg,
    currentAngleSum.partA,
    currentAngleSum.partB,
    currentAngleSum.total,
    sumSolved,
    activeGuidedSum.unknown,
    exploreHidePartB,
    exploreRevealPartB,
    currentShape.name,
  ]);

  return (
    <main className="@container mx-auto max-w-6xl px-3 py-4 sm:px-5 sm:py-6">
      <h1 className="sr-only">Grade 4 Unit 7: Angles, Protractors &amp; Properties of Shapes</h1>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="role-indigo inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-wide">
          <Compass className="h-3.5 w-3.5" aria-hidden="true" />
          Grade 4 · Unit 7 · 4.MD.C / 4.G.A
        </span>
        <span className="text-xs font-bold text-[var(--ink-soft)]">
          Angles, Protractors &amp; Properties of Shapes
        </span>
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
          title="How Angles, Protractors & Symmetry Work"
          steps={[
            {
              label: 'Read the 0° Scale',
              detail: 'Line up one ray at 0° and follow THAT same scale around the protractor. Compare to a 90° right corner first!',
              roleClass: 'role-indigo',
            },
            {
              label: 'Add or Subtract Angles',
              detail: 'Adjacent non-overlapping angles add together to form the whole angle (Part A + Part B = Total).',
              roleClass: 'role-amber',
            },
            {
              label: 'Fold for Symmetry',
              detail: 'A line of symmetry folds a shape in half so every corner and edge lands directly on its twin.',
              roleClass: 'role-emerald',
            },
          ]}
          commonMistake="Watch out for two common traps: reading the opposite protractor scale (like 140° for a 40° acute angle), and thinking a rectangle's diagonal is a line of symmetry (only its 2 midlines fold evenly!)."
        />
        {showStoryCard && <StoryContextCard className="mb-3" problem={buildWordProblem(storySpec)} />}
      </div>

      <section className="studio-card min-w-0 rounded-3xl p-4 sm:p-6">
        {/* 3-Tab Sub-Switcher */}
        <div
          role="tablist"
          aria-label="Angles and shapes studio tabs"
          className="mb-4 grid grid-cols-3 gap-1 rounded-2xl border border-indigo-200/80 bg-[var(--surface-strip)] p-1 @min-[640px]:flex @min-[640px]:flex-wrap @min-[640px]:gap-1.5"
        >
          {(
            [
              { id: 'protractor', label: 'Protractor & Circle Turns', short: 'Protractor' },
              { id: 'angle-sums', label: 'Additive Angle Sums', short: 'Angle Sums' },
              { id: 'shapes-symmetry', label: 'Shapes & Symmetry', short: 'Shapes' },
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
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-[var(--ink-muted)] hover:bg-white hover:text-indigo-900'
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

            <div className="rounded-2xl border-2 border-indigo-200 bg-[#fafaff] p-4 @min-[640px]:p-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'protractor', label: 'Protractor' },
                      { id: 'angle-sums', label: 'Angle Sums' },
                      { id: 'shapes-symmetry', label: 'Symmetry' },
                    ] as const
                  ).map((topic) => (
                    <button
                      key={topic.id}
                      type="button"
                      aria-pressed={tab === topic.id}
                      onClick={() => handleTabChange(topic.id)}
                      className={`min-h-[44px] rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition ${
                        tab === topic.id
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-indigo-200 bg-white text-indigo-900 hover:bg-indigo-50'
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

              <div className="mb-4 grid grid-cols-1 gap-4 @min-[900px]:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
                <div className="min-w-0">
                  {sprintProblem.kind === 'protractor-measure' || sprintProblem.kind === 'protractor-classify' ? (
                    <ProtractorSvg
                      deg={sprintProblem.deg}
                      hideAngleBadge={sprintProblem.kind === 'protractor-measure' && !sprintSolved}
                      showCircleTurn={sprintSolved}
                    />
                  ) : sprintProblem.kind === 'angle-sum' ? (
                    <AngleSumSvg
                      partA={sprintProblem.partA}
                      partB={sprintProblem.partB}
                      total={sprintProblem.total}
                      unknown={sprintSolved ? 'none' : sprintProblem.unknown}
                    />
                  ) : (
                    <ShapeSymmetrySvg
                      shape={getShapeById(sprintProblem.shapeId)}
                      showParallel={false}
                      showRightAngles={true}
                      showEqualTicks={true}
                      showFoldLines={sprintSolved}
                      revealAllTrueSymmetries={sprintSolved}
                    />
                  )}
                </div>

                <div className="flex min-w-0 flex-col justify-center gap-3">
                  {sprintProblem.kind === 'protractor-classify' ? (
                    <div className="grid grid-cols-2 gap-2.5">
                      {sprintProblem.choices.map((choice) => (
                        <button
                          key={choice}
                          type="button"
                          disabled={sprintSolved}
                          onClick={() => handleSprintClassifyChoice(choice)}
                          className="role-indigo min-h-[48px] rounded-2xl border-2 px-4 py-2.5 text-sm font-black capitalize transition hover:brightness-95 disabled:opacity-60"
                        >
                          {choice}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2.5">
                      <label className="sr-only" htmlFor="sprint-answer-input">
                        Enter numeric answer
                      </label>
                      <input
                        id="sprint-answer-input"
                        type="text"
                        inputMode="numeric"
                        value={sprintInput}
                        disabled={sprintSolved}
                        onChange={(e) => setSprintInput(e.target.value.replace(/[^\d]/g, ''))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSprintSubmitNumeric();
                        }}
                        aria-label="Enter numeric answer"
                        placeholder="Answer..."
                        className="tabular-nums h-12 w-32 rounded-xl border-2 border-indigo-300 bg-white px-3 text-center text-lg font-black text-[var(--ink)]"
                      />
                      {sprintProblem.kind !== 'shape-symmetry' && (
                        <span className="text-lg font-black text-[var(--ink-muted)]">°</span>
                      )}
                      <button
                        type="button"
                        disabled={sprintSolved || !sprintInput.trim()}
                        onClick={handleSprintSubmitNumeric}
                        className="min-h-[48px] rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-black text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-45"
                      >
                        Check Answer
                      </button>
                    </div>
                  )}

                  {sprintFeedback && (
                    <div
                      role="status"
                      aria-live="polite"
                      className={`animate-step-pop flex items-start justify-between gap-2.5 rounded-2xl border-2 p-3.5 text-sm font-bold ${
                        sprintFeedback.ok ? 'role-emerald' : 'role-rose'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                        <span>{sprintFeedback.message}</span>
                      </div>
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
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-[1.5px] border-indigo-300 bg-white px-4 py-2 text-sm font-extrabold text-indigo-900 transition hover:bg-indigo-50"
                    >
                      <Dices className="h-4 w-4" aria-hidden="true" />
                      <span>{sprintSolved ? 'Next Problem' : 'Skip / New'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : mode === 'demo' ? (
          /* DEMO MODE */
          <div className="space-y-4">
            {/* Presets per tab */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                Presets:
              </span>
              {tab === 'protractor' &&
                PROTRACTOR_PRESETS.map((presetDeg) => (
                  <button
                    key={presetDeg}
                    type="button"
                    onClick={() => {
                      playSound('click');
                      switchProtractorDeg(presetDeg);
                    }}
                    className={`tabular-nums min-h-[44px] rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition ${
                      deg === presetDeg
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400'
                    }`}
                  >
                    {presetDeg}°
                  </button>
                ))}
              {tab === 'angle-sums' &&
                ANGLE_SUM_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      playSound('click');
                      switchAngleSumValues(preset.partA, preset.partB, preset.context);
                    }}
                    className={`tabular-nums min-h-[44px] rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition ${
                      partA === preset.partA && partB === preset.partB && sumContext === preset.context
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              {tab === 'shapes-symmetry' &&
                G4_SHAPES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      playSound('click');
                      switchShape(s.id);
                    }}
                    className={`min-h-[44px] rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition ${
                      shapeId === s.id
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400'
                    }`}
                  >
                    {s.name}
                  </button>
                ))}
            </div>

            {/* Narration Banner */}
            <div className="role-indigo rounded-2xl border-2 p-3.5 @min-[640px]:p-4">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <div className="tabular-nums text-xs font-black uppercase tracking-wide text-indigo-800">
                  Step {currentDemoStep.stepNumber} of {demoSteps.length} · {currentDemoStep.title}
                </div>
                <SpeakButton text={`${currentDemoStep.title}. ${currentDemoStep.narration}`} />
              </div>
              <p className="text-sm font-bold leading-snug text-indigo-950 @min-[640px]:text-base">
                {currentDemoStep.narration}
              </p>
            </div>

            {/* Demo Visual Stage */}
            {tab === 'protractor' && (
              <div className="grid grid-cols-1 gap-4 @min-[900px]:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                <div className="min-w-0">
                  <ProtractorSvg
                    deg={currentDemoStep.highlightDeg ?? deg}
                    showCircleTurn={Boolean(currentDemoStep.showCircleFraction)}
                    highlightZeroRay={currentDemoStep.stepNumber === 1}
                  />
                </div>
                <div className="flex min-w-0 flex-col justify-center gap-3 rounded-2xl border border-[var(--border-warm)] bg-white p-4">
                  <div className="text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                    Angle Readout &amp; Circle Turn
                  </div>
                  <div className="role-indigo tabular-nums rounded-xl border p-3 text-base font-black">
                    {deg}° — {angleClassDisplayLabel(classifyAngle(deg))}
                  </div>
                  <div className="role-emerald tabular-nums rounded-xl border p-3 text-sm font-extrabold">
                    {circleTurnLabel(deg)}
                  </div>
                  <div className="rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/60 p-3">
                    <label className="mb-1.5 block text-xs font-extrabold text-[var(--ink)]">
                      Custom Angle: <span className="tabular-nums text-indigo-800">{deg}°</span>
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={180}
                      step={5}
                      value={deg}
                      aria-label="Custom angle degrees"
                      onChange={(e) => switchProtractorDeg(Number.parseInt(e.target.value, 10))}
                      className="w-full accent-indigo-600"
                    />
                  </div>
                </div>
              </div>
            )}

            {tab === 'angle-sums' && (
              <div className="grid grid-cols-1 gap-4 @min-[900px]:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                <div className="min-w-0">
                  <AngleSumSvg
                    partA={currentAngleSum.partA}
                    partB={currentAngleSum.partB}
                    total={currentAngleSum.total}
                    unknown={currentDemoStep.stepNumber < 3 ? 'partB' : 'none'}
                    highlightPartA={Boolean(currentDemoStep.highlightPartA)}
                    highlightPartB={Boolean(currentDemoStep.highlightPartB)}
                    highlightTotal={Boolean(currentDemoStep.highlightTotal)}
                  />
                </div>
                <div className="flex min-w-0 flex-col justify-center gap-3 rounded-2xl border border-[var(--border-warm)] bg-white p-4">
                  <div className="role-amber tabular-nums rounded-xl border p-3 text-sm font-extrabold">
                    Part A: {currentAngleSum.partA}°
                  </div>
                  <div className="role-indigo tabular-nums rounded-xl border p-3 text-sm font-extrabold">
                    Part B: {currentDemoStep.stepNumber < 3 ? '?°' : `${currentAngleSum.partB}°`}
                  </div>
                  <div className="role-emerald tabular-nums rounded-xl border p-3 text-sm font-black">
                    {currentAngleSum.total}° − {currentAngleSum.partA}° ={' '}
                    {currentDemoStep.stepNumber < 3 ? '?' : `${currentAngleSum.partB}°`}
                  </div>
                </div>
              </div>
            )}

            {tab === 'shapes-symmetry' && (
              <div className="grid grid-cols-1 gap-4 @min-[900px]:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
                <div className="min-w-0">
                  <ShapeSymmetrySvg
                    shape={currentShape}
                    showParallel={Boolean(currentDemoStep.showProperties)}
                    showRightAngles={Boolean(currentDemoStep.showProperties)}
                    showEqualTicks={Boolean(currentDemoStep.showProperties)}
                    showFoldLines={Boolean(currentDemoStep.revealSymmetryLines)}
                    revealAllTrueSymmetries={Boolean(currentDemoStep.revealSymmetryLines)}
                    testedFoldIds={currentDemoStep.focusFoldLineId ? [currentDemoStep.focusFoldLineId] : []}
                  />
                </div>
                <div className="flex min-w-0 flex-col justify-center gap-2.5 rounded-2xl border border-[var(--border-warm)] bg-white p-4">
                  <h3 className="text-base font-black text-[var(--ink)]">{currentShape.name}</h3>
                  <div className="role-slate rounded-xl border p-2.5 text-xs font-bold">
                    Sides: {currentShape.sideType}
                  </div>
                  <div className="role-amber rounded-xl border p-2.5 text-xs font-bold">
                    Angles: {currentShape.angleTypes}
                  </div>
                  <div className="role-emerald tabular-nums rounded-xl border p-2.5 text-sm font-black">
                    Lines of Symmetry: {currentShape.symmetryCount}
                  </div>
                </div>
              </div>
            )}

            {/* Demo Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={demoStep === 0}
                  onClick={stepDemoPrev}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2 text-xs font-extrabold text-[var(--ink)] disabled:opacity-40"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={demoStep >= demoSteps.length - 1}
                  onClick={stepDemoNext}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-indigo-700 disabled:opacity-40"
                >
                  Next Step
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-pressed={autoPlay}
                  onClick={() => {
                    playSound('click');
                    if (demoStep >= demoSteps.length - 1) setDemoStep(0);
                    setAutoPlay((v) => !v);
                  }}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-extrabold ${
                    autoPlay
                      ? 'border-amber-500 bg-amber-100 text-amber-950'
                      : 'border-indigo-300 bg-white text-indigo-900'
                  }`}
                >
                  {autoPlay ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
                  {autoPlay ? 'Pause' : 'Auto-Play'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    resetDemo();
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2 text-xs font-extrabold text-[var(--ink-muted)]"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Reset
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white p-1">
                  {(['slow', 'normal', 'fast'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={speed === s}
                      onClick={() => setSpeed(s)}
                      className={`min-h-[44px] min-w-[44px] rounded-lg px-2.5 py-1 text-xs font-extrabold capitalize transition ${
                        speed === s ? 'bg-indigo-600 text-white' : 'text-[var(--ink-muted)] hover:bg-[var(--surface-strip)]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-1 text-xs font-extrabold">
                  Step {demoStep + 1} / {demoSteps.length}
                </span>
                <span className="hidden text-[11px] font-semibold text-[var(--ink-soft)] @min-[640px]:inline">
                  Keys: ← →
                </span>
              </div>
            </div>
          </div>
        ) : tab === 'protractor' ? (
          /* TAB 1: PROTRACTOR (EXPLORE & GUIDED) */
          <div className="space-y-4">
            {mode === 'explore' ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                      Benchmarks:
                    </span>
                    {PROTRACTOR_PRESETS.map((presetDeg) => (
                      <button
                        key={presetDeg}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          switchProtractorDeg(presetDeg);
                        }}
                        className={`tabular-nums min-h-[44px] rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition ${
                          deg === presetDeg
                            ? 'border-indigo-600 bg-indigo-600 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400'
                        }`}
                      >
                        {presetDeg}°
                      </button>
                    ))}
                  </div>
                  <SpeakButton text={`Exploring ${deg} degrees. ${angleClassDisplayLabel(currentAngleClass)}. ${currentCircleTurn}.`} />
                </div>

                <div className="grid grid-cols-1 gap-4 @min-[900px]:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
                  <div className="min-w-0">
                    <ProtractorSvg deg={deg} showCircleTurn />
                  </div>

                  <div className="flex min-w-0 flex-col gap-3 rounded-2xl border border-[var(--border-warm)] bg-white p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                        Adjust Ray Angle
                      </span>
                      <span className="role-indigo tabular-nums rounded-full border px-3 py-1 text-sm font-black">
                        {deg}°
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {([-5, -1] as const).map((delta) => (
                        <button
                          key={delta}
                          type="button"
                          onClick={() => {
                            playSound('click');
                            switchProtractorDeg(deg + delta);
                          }}
                          className="tabular-nums min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-2.5 text-xs font-black text-[var(--ink)] hover:bg-indigo-50"
                        >
                          {delta}°
                        </button>
                      ))}
                      <input
                        type="range"
                        min={0}
                        max={180}
                        step={1}
                        value={deg}
                        aria-label="Angle degree slider"
                        onChange={(e) => switchProtractorDeg(Number.parseInt(e.target.value, 10))}
                        className="w-full accent-indigo-600"
                      />
                      {([1, 5] as const).map((delta) => (
                        <button
                          key={delta}
                          type="button"
                          onClick={() => {
                            playSound('click');
                            switchProtractorDeg(deg + delta);
                          }}
                          className="tabular-nums min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-2.5 text-xs font-black text-[var(--ink)] hover:bg-indigo-50"
                        >
                          +{delta}°
                        </button>
                      ))}
                    </div>

                    <div className="role-amber rounded-xl border p-3">
                      <div className="text-[11px] font-black uppercase tracking-wide">Classification</div>
                      <div className="mt-0.5 text-base font-black">{angleClassDisplayLabel(currentAngleClass)}</div>
                    </div>

                    <div className="role-emerald rounded-xl border p-3">
                      <div className="text-[11px] font-black uppercase tracking-wide">1/360 Circle Turn</div>
                      <div className="tabular-nums mt-0.5 text-base font-black">{currentCircleTurn}</div>
                      <p className="mt-1 text-xs font-semibold">
                        A full circle has 360 one-degree turns. This angle sweeps {deg} of those 360 turns.
                      </p>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              /* GUIDED PROTRACTOR */
              <div className="space-y-4">
                <div className="role-indigo flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3 text-sm font-bold">
                  <span>
                    Step 1: Enter the degree measure from the 0° right ray. Step 2: Classify the angle type.
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleShowStepProt}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-indigo-400 bg-white px-3.5 py-1.5 text-xs font-extrabold text-indigo-900"
                    >
                      <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                      Show Step
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setGuidedProtIdx((i) => (i + 1) % GUIDED_PROTRACTOR_POOL.length);
                        setProtMeasureInput('');
                        setProtMeasureDone(false);
                        setProtClassGuess(null);
                        setProtFeedback(null);
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-indigo-400 bg-white px-3.5 py-1.5 text-xs font-extrabold text-indigo-900"
                    >
                      <Dices className="h-3.5 w-3.5" aria-hidden="true" />
                      New Angle
                    </button>
                    <SpeakButton text="Read the protractor starting from 0 degrees on the right ray, enter the measure, and classify the angle." />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 @min-[900px]:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                  <div className="min-w-0">
                    <ProtractorSvg deg={activeGuidedProtDeg} hideAngleBadge={!protMeasureDone} showCircleTurn={protMeasureDone} />
                  </div>

                  <div className="flex min-w-0 flex-col justify-center gap-3 rounded-2xl border border-[var(--border-warm)] bg-white p-4">
                    <div>
                      <div className="mb-1.5 text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                        Step 1: Measure Angle (Degrees)
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          inputMode="numeric"
                          value={protMeasureInput}
                          disabled={protMeasureDone}
                          onChange={(e) => setProtMeasureInput(e.target.value.replace(/[^\d]/g, ''))}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleCheckGuidedProtractor();
                          }}
                          aria-label="Enter angle measure in degrees"
                          placeholder="e.g. 60"
                          className={`tabular-nums h-12 w-28 rounded-xl border-2 px-3 text-center text-lg font-black ${
                            protMeasureDone
                              ? 'role-emerald border-emerald-500'
                              : 'border-dashed border-emerald-400/80 bg-white text-[var(--ink)]'
                          }`}
                        />
                        <span className="text-lg font-black text-[var(--ink-muted)]">°</span>
                        <button
                          type="button"
                          disabled={protMeasureDone || !protMeasureInput.trim()}
                          onClick={handleCheckGuidedProtractor}
                          className="min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-black text-white hover:bg-indigo-700 disabled:opacity-45"
                        >
                          Check Measure
                        </button>
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                        Step 2: Classify Angle
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {(['acute', 'right', 'obtuse', 'straight'] as const).map((cls) => (
                          <button
                            key={cls}
                            type="button"
                            disabled={!protMeasureDone}
                            onClick={() => handleGuidedProtClassify(cls)}
                            className={`min-h-[44px] rounded-xl border-2 px-3 py-2 text-xs font-black capitalize transition ${
                              protClassGuess === cls && cls === classifyAngle(activeGuidedProtDeg)
                                ? 'role-emerald border-emerald-500'
                                : protMeasureDone
                                  ? 'border-indigo-300 bg-indigo-50 text-indigo-900 hover:bg-indigo-100'
                                  : 'border-slate-200 bg-slate-100 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            {cls}
                          </button>
                        ))}
                      </div>
                    </div>

                    {protFeedback && (
                      <div
                        role="status"
                        aria-live="polite"
                        className={`animate-step-pop flex items-start justify-between gap-2 rounded-xl border-2 p-3 text-xs font-bold leading-snug ${
                          protFeedback.ok ? 'role-emerald' : 'role-rose'
                        }`}
                      >
                        <span>{protFeedback.message}</span>
                        <SpeakButton text={protFeedback.message} />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : tab === 'angle-sums' ? (
          /* TAB 2: ADDITIVE ANGLE SUMS (EXPLORE & GUIDED) */
          <div className="space-y-4">
            {mode === 'explore' ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                      Whole Angle:
                    </span>
                    {(
                      [
                        { id: 'right-90', label: 'Right Angle (90°)' },
                        { id: 'straight-180', label: 'Straight Line (180°)' },
                        { id: 'custom', label: 'Custom Total' },
                      ] as const
                    ).map((ctx) => (
                      <button
                        key={ctx.id}
                        type="button"
                        aria-pressed={sumContext === ctx.id}
                        onClick={() => {
                          playSound('click');
                          switchAngleSumValues(partA, partB, ctx.id);
                        }}
                        className={`min-h-[44px] rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition ${
                          sumContext === ctx.id
                            ? 'border-indigo-600 bg-indigo-600 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400'
                        }`}
                      >
                        {ctx.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      aria-pressed={exploreHidePartB}
                      onClick={() => {
                        playSound('click');
                        setExploreHidePartB((v) => !v);
                        setExploreRevealPartB(false);
                      }}
                      className={`min-h-[44px] rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition ${
                        exploreHidePartB
                          ? 'border-rose-500 bg-rose-100 text-rose-950'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink)] hover:border-indigo-400'
                      }`}
                    >
                      {exploreHidePartB ? 'Missing Part B (?): On' : 'Hide Part B (?)'}
                    </button>
                    {exploreHidePartB && (
                      <ExploreRevealToggle
                        revealed={exploreRevealPartB}
                        onToggle={() => {
                          playSound('click');
                          setExploreRevealPartB((v) => !v);
                        }}
                        revealText="Reveal Part B"
                        hideText="Hide Part B"
                        accent="indigo"
                      />
                    )}
                    <SpeakButton
                      text={
                        exploreHidePartB && !exploreRevealPartB
                          ? `Part A is ${currentAngleSum.partA} degrees and the total angle is ${currentAngleSum.total} degrees. Find the missing Part B angle.`
                          : `${currentAngleSum.partA} degrees plus ${currentAngleSum.partB} degrees equals ${currentAngleSum.total} degrees.`
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 @min-[900px]:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                  <div className="min-w-0">
                    <AngleSumSvg
                      partA={currentAngleSum.partA}
                      partB={currentAngleSum.partB}
                      total={currentAngleSum.total}
                      unknown={exploreHidePartB && !exploreRevealPartB ? 'partB' : 'none'}
                    />
                  </div>

                  <div className="flex min-w-0 flex-col gap-3 rounded-2xl border border-[var(--border-warm)] bg-white p-4">
                    <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-3">
                      <div className="mb-1 flex items-center justify-between text-xs font-black text-amber-900">
                        <span>Part A (Amber)</span>
                        <span className="tabular-nums">{currentAngleSum.partA}°</span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={sumContext === 'right-90' ? 80 : sumContext === 'straight-180' ? 165 : 130}
                        step={5}
                        value={currentAngleSum.partA}
                        aria-label="Part A angle degrees"
                        onChange={(e) =>
                          switchAngleSumValues(Number.parseInt(e.target.value, 10), partB, sumContext)
                        }
                        className="w-full accent-indigo-600"
                      />
                    </div>

                    <div className="rounded-xl border border-indigo-300 bg-indigo-50/70 p-3">
                      <div className="mb-1 flex items-center justify-between text-xs font-black text-indigo-900">
                        <span>Part B (Indigo)</span>
                        {exploreHidePartB && !exploreRevealPartB ? (
                          <span className="inline-flex min-w-[1.75rem] items-center justify-center rounded-lg border-2 border-dashed border-indigo-500 bg-indigo-50 px-1.5 py-0.5 font-black text-indigo-950">
                            ?°
                          </span>
                        ) : exploreHidePartB && exploreRevealPartB ? (
                          <span className="role-indigo tabular-nums inline-flex min-w-[1.75rem] items-center justify-center rounded-lg border-2 px-1.5 py-0.5 font-black">
                            {currentAngleSum.partB}°
                          </span>
                        ) : (
                          <span className="tabular-nums">{currentAngleSum.partB}°</span>
                        )}
                      </div>
                      {exploreHidePartB && !exploreRevealPartB ? (
                        sumContext === 'custom' ? (
                          <p className="text-xs font-bold text-indigo-900">
                            Part B is hidden (?°). Click Reveal Part B to show or adjust it.
                          </p>
                        ) : (
                          <p className="tabular-nums text-xs font-bold text-indigo-800">
                            Locked to {currentAngleSum.total}° − {currentAngleSum.partA}° = ?°
                          </p>
                        )
                      ) : sumContext === 'custom' ? (
                        <input
                          type="range"
                          min={10}
                          max={Math.max(15, 180 - currentAngleSum.partA)}
                          step={5}
                          value={currentAngleSum.partB}
                          aria-label="Part B angle degrees"
                          onChange={(e) =>
                            switchAngleSumValues(
                              currentAngleSum.partA,
                              Number.parseInt(e.target.value, 10),
                              'custom'
                            )
                          }
                          className="w-full accent-indigo-600"
                        />
                      ) : (
                        <p className="tabular-nums text-xs font-bold text-indigo-800">
                          Locked to {sumContext === 'right-90' ? '90°' : '180°'} − {currentAngleSum.partA}° ={' '}
                          {currentAngleSum.partB}°
                        </p>
                      )}
                    </div>

                    <div className="role-emerald tabular-nums rounded-xl border p-3.5 text-center">
                      <div className="text-xs font-black uppercase tracking-wide">Angle Sum Equation</div>
                      {exploreHidePartB && !exploreRevealPartB ? (
                        <>
                          <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5 text-lg font-black">
                            <span>{currentAngleSum.partA}° +</span>
                            <span className="inline-flex min-w-[1.75rem] items-center justify-center rounded-lg border-2 border-dashed border-indigo-500 bg-indigo-50 px-1.5 py-0.5 font-black text-indigo-950">
                              ?°
                            </span>
                            <span>= {currentAngleSum.total}°</span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center justify-center gap-1 text-xs font-bold">
                            <span>
                              Missing Part Check: {currentAngleSum.total}° − {currentAngleSum.partA}° =
                            </span>
                            <span className="inline-flex min-w-[1.75rem] items-center justify-center rounded-lg border-2 border-dashed border-indigo-500 bg-indigo-50 px-1.5 py-0.5 font-black text-indigo-950">
                              ?°
                            </span>
                          </div>
                        </>
                      ) : exploreHidePartB && exploreRevealPartB ? (
                        <>
                          <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5 text-lg font-black">
                            <span>{currentAngleSum.partA}° +</span>
                            <span className="role-indigo inline-flex min-w-[1.75rem] items-center justify-center rounded-lg border-2 px-1.5 py-0.5 font-black">
                              {currentAngleSum.partB}°
                            </span>
                            <span>= {currentAngleSum.total}°</span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center justify-center gap-1 text-xs font-bold">
                            <span>
                              Missing Part Check: {currentAngleSum.total}° − {currentAngleSum.partA}° =
                            </span>
                            <span className="role-indigo inline-flex min-w-[1.75rem] items-center justify-center rounded-lg border-2 px-1.5 py-0.5 font-black">
                              {currentAngleSum.partB}°
                            </span>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="mt-1 text-lg font-black">
                            {currentAngleSum.partA}° + {currentAngleSum.partB}° = {currentAngleSum.total}°
                          </div>
                          <div className="mt-0.5 text-xs font-bold">
                            Missing Part Check: {currentAngleSum.total}° − {currentAngleSum.partA}° ={' '}
                            {currentAngleSum.partB}°
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              /* GUIDED ANGLE SUMS */
              <div className="space-y-4">
                <div className="role-indigo flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3 text-sm font-bold">
                  <span>
                    {currentAngleSum.unknown === 'total'
                      ? `Add the two adjacent angles (${currentAngleSum.partA}° and ${currentAngleSum.partB}°) to find the total.`
                      : `Use the whole angle (${currentAngleSum.total}°) and the known part to subtract and find ?°.`}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={sumSolved}
                      onClick={handleShowStepSum}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-indigo-400 bg-white px-3.5 py-1.5 text-xs font-extrabold text-indigo-900 disabled:opacity-45"
                    >
                      <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                      Show Step
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setGuidedSumIdx((i) => (i + 1) % GUIDED_ANGLE_SUM_POOL.length);
                        setSumInput('');
                        setSumFeedback(null);
                        setSumSolved(false);
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-indigo-400 bg-white px-3.5 py-1.5 text-xs font-extrabold text-indigo-900"
                    >
                      <Dices className="h-3.5 w-3.5" aria-hidden="true" />
                      New Angle Pair
                    </button>
                    <SpeakButton text={`Find the missing angle in ${currentAngleSum.equationLabel}.`} />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 @min-[900px]:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                  <div className="min-w-0">
                    <AngleSumSvg
                      partA={currentAngleSum.partA}
                      partB={currentAngleSum.partB}
                      total={currentAngleSum.total}
                      unknown={sumSolved ? 'none' : currentAngleSum.unknown}
                    />
                  </div>

                  <div className="flex min-w-0 flex-col justify-center gap-3 rounded-2xl border border-[var(--border-warm)] bg-white p-4">
                    <div className="role-slate tabular-nums rounded-xl border p-3 text-center text-base font-black">
                      {currentAngleSum.equationLabel}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={sumInput}
                        disabled={sumSolved}
                        onChange={(e) => setSumInput(e.target.value.replace(/[^\d]/g, ''))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleCheckGuidedSum();
                        }}
                        aria-label="Enter missing angle in degrees"
                        placeholder="?°"
                        className={`tabular-nums h-12 w-28 rounded-xl border-2 px-3 text-center text-lg font-black ${
                          sumSolved
                            ? 'role-emerald border-emerald-500'
                            : 'border-dashed border-emerald-400/80 bg-white text-[var(--ink)]'
                        }`}
                      />
                      <span className="text-lg font-black text-[var(--ink-muted)]">°</span>
                      <button
                        type="button"
                        disabled={sumSolved || !sumInput.trim()}
                        onClick={handleCheckGuidedSum}
                        className="min-h-[44px] rounded-xl bg-indigo-600 px-5 py-2 text-sm font-black text-white hover:bg-indigo-700 disabled:opacity-45"
                      >
                        Check Answer
                      </button>
                    </div>

                    {sumFeedback && (
                      <div
                        role="status"
                        aria-live="polite"
                        className={`animate-step-pop flex items-start justify-between gap-2 rounded-xl border-2 p-3 text-xs font-bold leading-snug ${
                          sumFeedback.ok ? 'role-emerald' : 'role-rose'
                        }`}
                      >
                        <span>{sumFeedback.message}</span>
                        <SpeakButton text={sumFeedback.message} />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* TAB 3: SHAPES & SYMMETRY (EXPLORE & GUIDED) */
          <div className="space-y-4">
            {mode === 'explore' && (
              <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3">
                {G4_SHAPES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      playSound('click');
                      switchShape(s.id);
                    }}
                    className={`min-h-[44px] rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition ${
                      shapeId === s.id
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400'
                    }`}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            )}

            {mode === 'guided' && (
              <div className="role-indigo flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3 text-sm font-bold">
                <span>
                  Click fold lines on the <span className="font-black">{currentShape.name}</span> to test symmetry, then enter the total number of symmetry lines!
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={shapeSolved}
                    onClick={handleShowStepShape}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-indigo-400 bg-white px-3.5 py-1.5 text-xs font-extrabold text-indigo-900 disabled:opacity-45"
                  >
                    <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                    Show Step
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setGuidedShapeIdx((i) => (i + 1) % GUIDED_SHAPES_POOL.length);
                      setShapeSymInput('');
                      setShapeFeedback(null);
                      setShapeSolved(false);
                      setTestedFoldIds([]);
                      setLastFoldResult(null);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-indigo-400 bg-white px-3.5 py-1.5 text-xs font-extrabold text-indigo-900"
                  >
                    <Dices className="h-3.5 w-3.5" aria-hidden="true" />
                    New Shape
                  </button>
                  <SpeakButton text={`Test fold lines on the ${currentShape.name} and enter how many lines of symmetry it has.`} />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 @min-[900px]:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
              <div className="min-w-0 space-y-3">
                <ShapeSymmetrySvg
                  shape={currentShape}
                  showParallel={showParallel}
                  showRightAngles={showRightAngles}
                  showEqualTicks={showEqualTicks}
                  showFoldLines={mode === 'guided' ? true : showFoldLines}
                  testedFoldIds={testedFoldIds}
                  onSelectFoldLine={handleSelectFoldLine}
                />

                {/* Marker toggles */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    aria-pressed={showParallel}
                    onClick={() => setShowParallel((v) => !v)}
                    className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-extrabold ${
                      showParallel ? 'role-indigo border-indigo-400' : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Parallel Arrows
                  </button>
                  <button
                    type="button"
                    aria-pressed={showRightAngles}
                    onClick={() => setShowRightAngles((v) => !v)}
                    className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-extrabold ${
                      showRightAngles ? 'role-emerald border-emerald-400' : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Right Angles
                  </button>
                  <button
                    type="button"
                    aria-pressed={showEqualTicks}
                    onClick={() => setShowEqualTicks((v) => !v)}
                    className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-extrabold ${
                      showEqualTicks ? 'role-slate border-slate-400' : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Equal-Side Ticks
                  </button>
                  {mode === 'explore' && (
                    <button
                      type="button"
                      aria-pressed={showFoldLines}
                      onClick={() => setShowFoldLines((v) => !v)}
                      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-extrabold ${
                        showFoldLines ? 'role-amber border-amber-400' : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      Fold Lines
                    </button>
                  )}
                </div>
              </div>

              <div className="flex min-w-0 flex-col gap-3 rounded-2xl border border-[var(--border-warm)] bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-black text-[var(--ink)]">{currentShape.name}</h2>
                  {mode === 'explore' && (
                    <span className="role-emerald tabular-nums rounded-full border px-3 py-1 text-xs font-black">
                      {currentShape.symmetryCount} {currentShape.symmetryCount === 1 ? 'Symmetry Line' : 'Symmetry Lines'}
                    </span>
                  )}
                </div>

                {/* Clickable fold test pills for easy touch/keyboard */}
                <div>
                  <div className="mb-1.5 text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                    Test a Fold Line
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {currentShape.foldLines.map((line) => {
                      const tested = testedFoldIds.includes(line.id);
                      const cls = tested
                        ? line.isSymmetry
                          ? 'role-emerald border-emerald-500'
                          : 'role-rose border-rose-400'
                        : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink)] hover:border-indigo-400';
                      return (
                        <button
                          key={line.id}
                          type="button"
                          onClick={() => handleSelectFoldLine(line)}
                          className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${cls}`}
                        >
                          {line.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {lastFoldResult && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`animate-step-pop rounded-xl border-2 p-2.5 text-xs font-bold leading-snug ${
                      lastFoldResult.ok ? 'role-emerald' : 'role-rose'
                    }`}
                  >
                    <span className="font-black">{lastFoldResult.label}: </span>
                    {lastFoldResult.reason}
                  </div>
                )}

                {mode === 'guided' && (
                  <div className="rounded-xl border border-indigo-200 bg-[#fafaff] p-3">
                    <div className="mb-1.5 text-xs font-black uppercase tracking-wide text-indigo-900">
                      How many lines of symmetry?
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={shapeSymInput}
                        disabled={shapeSolved}
                        onChange={(e) => setShapeSymInput(e.target.value.replace(/[^\d]/g, ''))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleCheckGuidedShape();
                        }}
                        aria-label="Number of lines of symmetry"
                        placeholder="0–6"
                        className={`tabular-nums h-12 w-24 rounded-xl border-2 px-3 text-center text-lg font-black ${
                          shapeSolved
                            ? 'role-emerald border-emerald-500'
                            : 'border-dashed border-emerald-400/80 bg-white text-[var(--ink)]'
                        }`}
                      />
                      <button
                        type="button"
                        disabled={shapeSolved || !shapeSymInput.trim()}
                        onClick={handleCheckGuidedShape}
                        className="min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-black text-white hover:bg-indigo-700 disabled:opacity-45"
                      >
                        Check Count
                      </button>
                    </div>
                    {shapeFeedback && (
                      <div
                        role="status"
                        aria-live="polite"
                        className={`animate-step-pop mt-2.5 flex items-start justify-between gap-2 rounded-xl border-2 p-2.5 text-xs font-bold leading-snug ${
                          shapeFeedback.ok ? 'role-emerald' : 'role-rose'
                        }`}
                      >
                        <span>{shapeFeedback.message}</span>
                        <SpeakButton text={shapeFeedback.message} />
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-2 text-xs font-bold @min-[640px]:grid-cols-2">
                  <div className="role-slate rounded-xl border p-2.5">
                    <div className="text-[10px] font-black uppercase">Sides</div>
                    <div className="mt-0.5">{currentShape.sideType}</div>
                  </div>
                  <div className="role-amber rounded-xl border p-2.5">
                    <div className="text-[10px] font-black uppercase">Angles</div>
                    <div className="mt-0.5">{currentShape.angleTypes}</div>
                  </div>
                  <div className="role-indigo rounded-xl border p-2.5">
                    <div className="text-[10px] font-black uppercase">Parallel Pairs</div>
                    <div className="tabular-nums mt-0.5">{currentShape.parallelPairs}</div>
                  </div>
                  <div className="role-emerald rounded-xl border p-2.5">
                    <div className="text-[10px] font-black uppercase">90° Corners</div>
                    <div className="tabular-nums mt-0.5">{currentShape.perpendicularCount}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {printOverlay}
    </main>
  );
}
