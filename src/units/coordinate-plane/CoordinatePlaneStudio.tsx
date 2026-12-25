import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dices,
  Eye,
  EyeOff,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { ModeSwitcher, type ColorKeyItem, type StudioMode } from '../../components/ModeSwitcher.tsx';
import { QuickTipCard } from '../../components/QuickTipCard.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import { INITIAL_SPRINT_STATS, SprintScoreboard, type SprintStats } from '../../components/SprintScoreboard.tsx';
import { StoryContextCard } from '../../components/StoryContextCard.tsx';
import { useWorksheetPrint } from '../../components/worksheet/PrintWorksheetButton.tsx';
import { useClassroom, type KeypadKey } from '../../context/ClassroomContext.tsx';
import { DEMO_SPEED_MS, type DemoSpeed } from '../../hooks/useStudioShell.ts';
import { isEditableEventTarget } from '../../utils/keyboard.ts';
import { stopSpeaking } from '../../utils/speech.ts';
import { buildCoordinatePlaneWorksheet } from './worksheet.ts';
import {
  buildPatternNextSteps,
  buildPlotSteps,
  buildShapeVertexSteps,
  decodePointsParam,
  encodePointsParam,
  findPatternPresetIndex,
  findShapePresetIndex,
  formatPair,
  generateRandomPoint,
  getCoordinateFeedback,
  getPatternFeedback,
  getPatternNextPoint,
  getStepCoordinateFeedback,
  parseCoordPoint,
  PATTERN_PRESETS,
  SHAPE_PRESETS,
  type CoordPoint,
} from '../../math/coordinatePlane.ts';
import { buildWordProblem } from '../../math/wordProblems.ts';
import { CoordinateGridSvg } from './components/CoordinateGridSvg.tsx';
import { OrderedPairHelper } from './components/OrderedPairHelper.tsx';

type SubTab = 'plot' | 'shapes' | 'patterns';
type SpeedKey = DemoSpeed;
const SPEED_MS: Record<SpeedKey, number> = DEMO_SPEED_MS;

const DEFAULT_PLOTTED: CoordPoint[] = [
  { x: 2, y: 3, label: 'A' },
  { x: 6, y: 7, label: 'B' },
];

function parseTab(raw?: string): SubTab {
  if (raw === 'shapes' || raw === 'patterns' || raw === 'plot') return raw;
  return 'plot';
}

function parseMode(raw?: string): StudioMode {
  if (raw === 'explore' || raw === 'demo' || raw === 'guided' || raw === 'sprint') return raw;
  return 'explore';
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

function buildTabParamsPatch(
  nextMode: StudioMode,
  nextTab: SubTab,
  nextPlotted: CoordPoint[],
  nextTargetPt: CoordPoint,
  nextShapeIdx: number,
  nextPatternIdx: number
): Record<string, string | undefined> {
  if (nextTab === 'shapes') {
    return {
      mode: nextMode,
      tab: nextTab,
      shape: SHAPE_PRESETS[nextShapeIdx].id,
      x: undefined,
      y: undefined,
      pts: undefined,
      pat: undefined,
    };
  }
  if (nextTab === 'patterns') {
    return {
      mode: nextMode,
      tab: nextTab,
      pat: PATTERN_PRESETS[nextPatternIdx].id,
      x: undefined,
      y: undefined,
      pts: undefined,
      shape: undefined,
    };
  }
  if (nextMode === 'explore') {
    return {
      mode: nextMode,
      tab: nextTab,
      pts: encodePointsParam(nextPlotted) || undefined,
      x: undefined,
      y: undefined,
      shape: undefined,
      pat: undefined,
    };
  }
  return {
    mode: nextMode,
    tab: nextTab,
    x: String(nextTargetPt.x),
    y: String(nextTargetPt.y),
    pts: undefined,
    shape: undefined,
    pat: undefined,
  };
}

export function CoordinatePlaneStudio({ params, updateParams }: CoordinatePlaneStudioProps) {
  const { playSound, registerKeypadHandler, setActiveSpeechText } = useClassroom();
  const { triggerPrint, triggerDownloadPdf, pdfLoading, pdfNotice, printOverlay } = useWorksheetPrint(buildCoordinatePlaneWorksheet);

  const initialMode = useMemo(() => parseMode(params.mode), []); // eslint-disable-line react-hooks/exhaustive-deps
  const initialTab = useMemo(() => parseTab(params.tab), []); // eslint-disable-line react-hooks/exhaustive-deps
  const initialPlotted = useMemo(() => {
    const decoded = decodePointsParam(params.pts);
    return decoded.length > 0 ? decoded : DEFAULT_PLOTTED;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const initialTargetPt = useMemo(() => {
    const parsed = parseCoordPoint(params.x, params.y);
    return parsed.valid && parsed.point ? parsed.point : generateRandomPoint();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const initialShapeIdx = useMemo(() => findShapePresetIndex(params.shape), []); // eslint-disable-line react-hooks/exhaustive-deps
  const initialPatternIdx = useMemo(() => findPatternPresetIndex(params.pat), []); // eslint-disable-line react-hooks/exhaustive-deps

  const [mode, setMode] = useState<StudioMode>(initialMode);
  const [tab, setTab] = useState<SubTab>(initialTab);
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const tabRef = useRef(tab);
  tabRef.current = tab;

  // Explore plot points & label/trace reveal state
  const [plotted, setPlotted] = useState<CoordPoint[]>(initialPlotted);
  const plottedRef = useRef(plotted);
  plottedRef.current = plotted;
  const [plotRevealedLabels, setPlotRevealedLabels] = useState<Set<number>>(
    () => new Set(initialPlotted.map((_, idx) => idx))
  );
  const [plotTraceIdx, setPlotTraceIdx] = useState<number | null>(
    () => (initialPlotted.length > 0 ? initialPlotted.length - 1 : null)
  );
  const [connectPoly, setConnectPoly] = useState(false);
  const [customX, setCustomX] = useState('');
  const [customY, setCustomY] = useState('');
  const [customError, setCustomError] = useState<string | null>(null);

  // Shapes & Patterns presets + Explore reveal state
  const [shapeIdx, setShapeIdx] = useState(initialShapeIdx);
  const shapeIdxRef = useRef(shapeIdx);
  shapeIdxRef.current = shapeIdx;
  const [patternIdx, setPatternIdx] = useState(initialPatternIdx);
  const patternIdxRef = useRef(patternIdx);
  patternIdxRef.current = patternIdx;

  const activeShape = SHAPE_PRESETS[shapeIdx];
  const activePattern = PATTERN_PRESETS[patternIdx];

  const [shapeRevealedVerts, setShapeRevealedVerts] = useState<Set<number>>(
    () => new Set(SHAPE_PRESETS[initialShapeIdx].vertices.map((_, idx) => idx))
  );
  const [shapeShowPoly, setShapeShowPoly] = useState(true);

  const [patternRevealedPts, setPatternRevealedPts] = useState<Set<number>>(
    () => new Set(PATTERN_PRESETS[initialPatternIdx].points.map((_, idx) => idx))
  );
  const [patternShowLine, setPatternShowLine] = useState(true);

  // Sidekick Helper & Spotlight state
  const [showHelper, setShowHelper] = useState(
    () => (typeof window !== 'undefined' ? window.innerWidth >= 1024 : true)
  );
  const [sprintPeek, setSprintPeek] = useState(false);
  const [spotlightX, setSpotlightX] = useState<number | null>(null);
  const [spotlightY, setSpotlightY] = useState<number | null>(null);
  const [spotlightPoint, setSpotlightPoint] = useState<CoordPoint | null>(null);

  // Demo step
  const [demoStep, setDemoStep] = useState(0);
  const [demoPlaying, setDemoPlaying] = useState(false);
  const [demoSpeed, setDemoSpeed] = useState<SpeedKey>('normal');

  // Guided / Sprint target point & multi-step state
  const [targetPt, setTargetPt] = useState<CoordPoint>(initialTargetPt);
  const targetPtRef = useRef(targetPt);
  targetPtRef.current = targetPt;

  const [guidedStepIdx, setGuidedStepIdx] = useState(0);
  const [guessX, setGuessX] = useState('');
  const [guessY, setGuessY] = useState('');
  const [activeField, setActiveField] = useState<'x' | 'y'>('x');
  const [lastGuess, setLastGuess] = useState<CoordPoint | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err' | 'info'; text: string } | null>(null);
  const [solved, setSolved] = useState(false);
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);

  const guessXRef = useRef<HTMLInputElement | null>(null);
  const guessYRef = useRef<HTMLInputElement | null>(null);

  const clearSpotlights = useCallback(() => {
    setSpotlightX(null);
    setSpotlightY(null);
    setSpotlightPoint(null);
  }, []);

  const resetChallengeState = useCallback(() => {
    setGuidedStepIdx(0);
    setGuessX('');
    setGuessY('');
    setActiveField('x');
    setLastGuess(null);
    setFeedback(null);
    setSolved(false);
    clearSpotlights();
  }, [clearSpotlights]);

  const resetChallenge = useCallback(
    (newTarget = false) => {
      resetChallengeState();
      if (!newTarget) return;
      if (tab === 'shapes') {
        const nextIdx = (shapeIdx + 1) % SHAPE_PRESETS.length;
        setShapeIdx(nextIdx);
        setShapeRevealedVerts(new Set(SHAPE_PRESETS[nextIdx].vertices.map((_, i) => i)));
        setShapeShowPoly(true);
        updateParams(buildTabParamsPatch(mode, tab, plotted, targetPt, nextIdx, patternIdx));
      } else if (tab === 'patterns') {
        const nextIdx = (patternIdx + 1) % PATTERN_PRESETS.length;
        setPatternIdx(nextIdx);
        setPatternRevealedPts(new Set(PATTERN_PRESETS[nextIdx].points.map((_, i) => i)));
        setPatternShowLine(true);
        updateParams(buildTabParamsPatch(mode, tab, plotted, targetPt, shapeIdx, nextIdx));
      } else {
        const nextPt = generateRandomPoint(targetPt);
        setTargetPt(nextPt);
        updateParams(buildTabParamsPatch(mode, tab, plotted, nextPt, shapeIdx, patternIdx));
      }
    },
    [mode, tab, plotted, targetPt, shapeIdx, patternIdx, resetChallengeState, updateParams]
  );

  // Mount-once initialization check for URL shareability
  const didInitSyncRef = useRef(false);
  useEffect(() => {
    if (didInitSyncRef.current) return;
    didInitSyncRef.current = true;
    const missingMode = parseMode(params.mode) !== params.mode;
    const missingTab = parseTab(params.tab) !== params.tab;
    let missingProblem = false;
    if (initialTab === 'plot') {
      if (initialMode === 'explore') {
        missingProblem = decodePointsParam(params.pts).length === 0;
      } else {
        missingProblem = !parseCoordPoint(params.x, params.y).valid;
      }
    } else if (initialTab === 'shapes') {
      missingProblem = !params.shape || SHAPE_PRESETS[findShapePresetIndex(params.shape)].id !== params.shape;
    } else if (initialTab === 'patterns') {
      missingProblem = !params.pat || PATTERN_PRESETS[findPatternPresetIndex(params.pat)].id !== params.pat;
    }
    if (missingMode || missingTab || missingProblem) {
      updateParams(
        buildTabParamsPatch(
          initialMode,
          initialTab,
          initialPlotted,
          initialTargetPt,
          initialShapeIdx,
          initialPatternIdx
        )
      );
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Required multi-tab params.tab sync guard (never calls updateParams or playSound)
  useEffect(() => {
    const nextTab = parseTab(params.tab);
    if (nextTab === tabRef.current) return;
    tabRef.current = nextTab;
    setTab(nextTab);
    setDemoPlaying(false);
    setDemoStep(0);
    resetChallengeState();
  }, [params.tab, resetChallengeState]);

  // External hashchange / Back-Forward params sync (never calls updateParams or playSound)
  useEffect(() => {
    const incomingMode = parseMode(params.mode);
    const incomingTab = parseTab(params.tab);

    if (incomingMode !== modeRef.current) {
      modeRef.current = incomingMode;
      setMode(incomingMode);
      setDemoPlaying(false);
      setDemoStep(0);
      resetChallengeState();
    }

    if (incomingTab === 'plot') {
      if (incomingMode === 'explore' && params.pts) {
        const decoded = decodePointsParam(params.pts);
        if (decoded.length > 0 && encodePointsParam(decoded) !== encodePointsParam(plottedRef.current)) {
          plottedRef.current = decoded;
          setPlotted(decoded);
          setPlotRevealedLabels(new Set(decoded.map((_, idx) => idx)));
          setPlotTraceIdx(decoded.length - 1);
        }
      } else if (incomingMode !== 'explore') {
        const parsed = parseCoordPoint(params.x, params.y);
        if (
          parsed.valid &&
          parsed.point &&
          (parsed.point.x !== targetPtRef.current.x || parsed.point.y !== targetPtRef.current.y)
        ) {
          targetPtRef.current = parsed.point;
          setTargetPt(parsed.point);
          resetChallengeState();
        }
      }
    } else if (incomingTab === 'shapes' && params.shape) {
      const idx = findShapePresetIndex(params.shape);
      if (SHAPE_PRESETS[idx].id === params.shape && idx !== shapeIdxRef.current) {
        shapeIdxRef.current = idx;
        setShapeIdx(idx);
        setShapeRevealedVerts(new Set(SHAPE_PRESETS[idx].vertices.map((_, i) => i)));
        setShapeShowPoly(true);
        setDemoPlaying(false);
        setDemoStep(0);
        resetChallengeState();
      }
    } else if (incomingTab === 'patterns' && params.pat) {
      const idx = findPatternPresetIndex(params.pat);
      if (PATTERN_PRESETS[idx].id === params.pat && idx !== patternIdxRef.current) {
        patternIdxRef.current = idx;
        setPatternIdx(idx);
        setPatternRevealedPts(new Set(PATTERN_PRESETS[idx].points.map((_, i) => i)));
        setPatternShowLine(true);
        setDemoPlaying(false);
        setDemoStep(0);
        resetChallengeState();
      }
    }
  }, [params, resetChallengeState]);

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

  // Guided / Sprint multi-step scaffold
  const guidedSteps = useMemo(() => {
    if (tab === 'shapes') return buildShapeVertexSteps(activeShape);
    if (tab === 'patterns') return buildPatternNextSteps(activePattern);
    return buildPlotSteps(targetPt);
  }, [tab, activeShape, activePattern, targetPt]);

  const currentStep = guidedSteps[Math.min(guidedStepIdx, guidedSteps.length - 1)];

  // StrictMode-safe Demo timer
  useEffect(() => {
    if (mode !== 'demo' || !demoPlaying) return;
    if (demoStep >= demoMaxStep) {
      setDemoPlaying(false);
      return;
    }
    const t = window.setTimeout(() => {
      const next = Math.min(demoMaxStep, demoStep + 1);
      setDemoStep(next);
      playSound(next >= demoMaxStep ? 'complete' : 'step');
    }, SPEED_MS[demoSpeed]);
    return () => window.clearTimeout(t);
  }, [mode, demoPlaying, demoStep, demoMaxStep, demoSpeed, playSound]);

  // Demo keyboard arrows
  useEffect(() => {
    if (mode !== 'demo') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableEventTarget(e)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setDemoPlaying(false);
        const next = Math.min(demoMaxStep, demoStep + 1);
        if (next !== demoStep) {
          setDemoStep(next);
          playSound(next >= demoMaxStep ? 'complete' : 'step');
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setDemoPlaying(false);
        const prev = Math.max(0, demoStep - 1);
        if (prev !== demoStep) {
          setDemoStep(prev);
          playSound('click');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, demoStep, demoMaxStep, playSound]);

  const plotStoryPt = mode === 'explore' ? plotted[plotted.length - 1] : targetPt;
  const showStoryCard =
    !(tab === 'shapes' && (mode === 'explore' || mode === 'demo')) &&
    !(tab === 'plot' && mode === 'explore' && !plotStoryPt);

  const completeChallenge = useCallback(
    (target: CoordPoint, customText?: string) => {
      setSolved(true);
      setGuidedStepIdx(guidedSteps.length);
      setGuessX(String(target.x));
      setGuessY(String(target.y));
      setLastGuess(null);
      clearSpotlights();
      setFeedback({
        kind: 'ok',
        text: customText ?? `Exact spot! ${formatPair(target)}.`,
      });
      playSound('complete');
      if (mode === 'sprint') {
        setSprintStats((p) => ({
          score: p.score + 25,
          streak: p.streak + 1,
          attempts: p.attempts + 1,
          correct: p.correct + 1,
          solved: p.solved + 1,
        }));
      }
    },
    [guidedSteps.length, clearSpotlights, playSound, mode]
  );

  const evaluateGuess = useCallback(
    (guess: CoordPoint) => {
      const target = currentStep.target;
      setLastGuess(guess);
      const ok = guess.x === target.x && guess.y === target.y;
      if (ok) {
        completeChallenge(
          target,
          tab === 'patterns' ? getPatternFeedback(activePattern, target, guess) : `Exact spot! ${formatPair(target)}.`
        );
      } else {
        playSound('nudge');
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
    [currentStep.target, completeChallenge, tab, activePattern, playSound, mode]
  );

  const handleCheckInputs = useCallback(() => {
    if (solved) return;
    const target = currentStep.target;

    if (currentStep.phase === 'plot') {
      completeChallenge(target);
      return;
    }

    const xTrim = guessX.trim();
    const yTrim = guessY.trim();

    if (currentStep.phase === 'x') {
      if (!xTrim) {
        playSound('nudge');
        setFeedback({ kind: 'err', text: 'Enter x (across →) first, or tap the grid.' });
        return;
      }
      const xParsed = parseCoordPoint(xTrim, '0');
      if (!xParsed.valid || !xParsed.point) {
        playSound('nudge');
        setFeedback({ kind: 'err', text: xParsed.error ?? 'Enter a whole number 0–10 for x.' });
        return;
      }
      const xVal = xParsed.point.x;

      if (yTrim) {
        const yParsed = parseCoordPoint(xTrim, yTrim);
        if (!yParsed.valid || !yParsed.point) {
          playSound('nudge');
          setFeedback({ kind: 'err', text: yParsed.error ?? 'Enter whole numbers 0–10 for x and y.' });
          return;
        }
        if (xVal === target.x && yParsed.point.y === target.y) {
          completeChallenge(target);
          return;
        }
        if (xVal === target.x) {
          playSound('step');
          setGuidedStepIdx(1);
          setActiveField('y');
          setLastGuess({ x: xVal, y: yParsed.point.y });
          setFeedback({
            kind: 'err',
            text:
              tab === 'patterns'
                ? getPatternFeedback(activePattern, target, yParsed.point)
                : getStepCoordinateFeedback(guidedSteps[1], yParsed.point.y, xVal),
          });
          if (mode === 'sprint') {
            setSprintStats((p) => ({ ...p, streak: 0, attempts: p.attempts + 1 }));
          }
          window.setTimeout(() => guessYRef.current?.focus(), 40);
          return;
        }
        evaluateGuess(yParsed.point);
        return;
      }

      if (xVal === target.x) {
        playSound('step');
        setGuidedStepIdx(1);
        setActiveField('y');
        setFeedback({
          kind: 'info',
          text: `${guidedSteps[0].narration} Now enter y (up ↑) or tap the grid!`,
        });
        window.setTimeout(() => guessYRef.current?.focus(), 40);
      } else {
        playSound('nudge');
        setFeedback({
          kind: 'err',
          text: getStepCoordinateFeedback(guidedSteps[0], xVal),
        });
        if (mode === 'sprint') {
          setSprintStats((p) => ({ ...p, streak: 0, attempts: p.attempts + 1 }));
        }
      }
      return;
    }

    // phase === 'y'
    if (!yTrim) {
      playSound('nudge');
      setFeedback({ kind: 'err', text: 'Enter y (up ↑) or tap the grid.' });
      return;
    }
    const xCheckStr = xTrim || String(target.x);
    const pairParsed = parseCoordPoint(xCheckStr, yTrim);
    if (!pairParsed.valid || !pairParsed.point) {
      playSound('nudge');
      setFeedback({ kind: 'err', text: pairParsed.error ?? 'Enter a whole number 0–10 for y.' });
      return;
    }

    const { x: xVal, y: yVal } = pairParsed.point;
    if (xVal === target.x && yVal === target.y) {
      completeChallenge(target);
    } else if (xVal !== target.x) {
      evaluateGuess(pairParsed.point);
    } else {
      playSound('nudge');
      setLastGuess({ x: xVal, y: yVal });
      setFeedback({
        kind: 'err',
        text:
          tab === 'patterns'
            ? getPatternFeedback(activePattern, target, { x: xVal, y: yVal })
            : getStepCoordinateFeedback(guidedSteps[1], yVal, xVal),
      });
      if (mode === 'sprint') {
        setSprintStats((p) => ({ ...p, streak: 0, attempts: p.attempts + 1 }));
      }
    }
  }, [solved, currentStep, guessX, guessY, completeChallenge, playSound, tab, activePattern, guidedSteps, mode, evaluateGuess]);

  const handleShowStep = useCallback(() => {
    if (solved) return;
    const target = currentStep.target;
    if (guidedStepIdx === 0) {
      playSound('step');
      setGuessX(String(target.x));
      setGuidedStepIdx(1);
      setActiveField('y');
      setFeedback({ kind: 'info', text: guidedSteps[0].narration });
      window.setTimeout(() => guessYRef.current?.focus(), 40);
    } else if (guidedStepIdx === 1) {
      playSound('step');
      setGuessX(String(target.x));
      setGuessY(String(target.y));
      setGuidedStepIdx(2);
      setFeedback({ kind: 'info', text: guidedSteps[1].narration });
    } else {
      completeChallenge(target, guidedSteps[2].narration);
    }
  }, [solved, currentStep.target, guidedStepIdx, playSound, guidedSteps, completeChallenge]);

  const handleHideStep = useCallback(() => {
    if (solved || guidedStepIdx <= 0) return;
    playSound('click');
    const prev = Math.max(0, guidedStepIdx - 1);
    setGuidedStepIdx(prev);
    if (prev === 0) {
      setGuessX('');
      setGuessY('');
      setActiveField('x');
    } else if (prev === 1) {
      setGuessY('');
      setActiveField('y');
    }
    setFeedback(null);
  }, [solved, guidedStepIdx, playSound]);

  // Wire global On-Screen Keypad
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

  // Explore handlers
  const handleAddCustomExplorePoint = useCallback(() => {
    const parsed = parseCoordPoint(customX, customY);
    if (!parsed.valid || !parsed.point) {
      playSound('nudge');
      setCustomError(parsed.error ?? 'Enter whole numbers 0 to 10.');
      return;
    }
    setCustomError(null);
    playSound('step');
    const pt = parsed.point;
    const existingIdx = plotted.findIndex((p) => p.x === pt.x && p.y === pt.y);
    if (existingIdx >= 0) {
      setPlotRevealedLabels((prev) => new Set(prev).add(existingIdx));
      setPlotTraceIdx(existingIdx);
      setSpotlightPoint(plotted[existingIdx]);
      setCustomX('');
      setCustomY('');
      return;
    }
    const label = String.fromCharCode(65 + (plotted.length % 26));
    const next = [...plotted, { ...pt, label }];
    setPlotted(next);
    setPlotRevealedLabels((prev) => new Set(prev).add(next.length - 1));
    setPlotTraceIdx(next.length - 1);
    setSpotlightPoint(next[next.length - 1]);
    setCustomX('');
    setCustomY('');
    updateParams(buildTabParamsPatch(mode, tab, next, targetPt, shapeIdx, patternIdx));
  }, [customX, customY, playSound, plotted, updateParams, mode, tab, targetPt, shapeIdx, patternIdx]);

  const handleRevealAllExplore = useCallback(() => {
    playSound('step');
    clearSpotlights();
    if (tab === 'plot') {
      setPlotRevealedLabels(new Set(plotted.map((_, i) => i)));
      setPlotTraceIdx(plotted.length > 0 ? plotted.length - 1 : null);
    } else if (tab === 'shapes') {
      setShapeRevealedVerts(new Set(activeShape.vertices.map((_, i) => i)));
      setShapeShowPoly(true);
    } else {
      setPatternRevealedPts(new Set(activePattern.points.map((_, i) => i)));
      setPatternShowLine(true);
    }
  }, [playSound, clearSpotlights, tab, plotted, activeShape.vertices, activePattern.points]);

  const handleHideAllExplore = useCallback(() => {
    playSound('click');
    clearSpotlights();
    if (tab === 'plot') {
      setPlotRevealedLabels(new Set());
      setPlotTraceIdx(null);
    } else if (tab === 'shapes') {
      setShapeRevealedVerts(new Set());
      setShapeShowPoly(false);
    } else {
      setPatternRevealedPts(new Set());
      setPatternShowLine(false);
    }
  }, [playSound, clearSpotlights, tab]);

  const handleToggleShapePoint = useCallback(
    (idx: number) => {
      playSound('click');
      setShapeRevealedVerts((prev) => {
        const next = new Set(prev);
        if (next.has(idx)) {
          next.delete(idx);
          setShapeShowPoly(false);
        } else {
          next.add(idx);
          if (next.size === activeShape.vertices.length) {
            setShapeShowPoly(true);
          }
        }
        return next;
      });
      setSpotlightPoint(activeShape.vertices[idx] ?? null);
    },
    [playSound, activeShape.vertices]
  );

  const handleTogglePatternPoint = useCallback(
    (idx: number) => {
      playSound('click');
      setPatternRevealedPts((prev) => {
        const next = new Set(prev);
        if (next.has(idx)) next.delete(idx);
        else next.add(idx);
        return next;
      });
      setSpotlightPoint(activePattern.points[idx] ?? null);
    },
    [playSound, activePattern.points]
  );

  // Sidekick Helper interaction callbacks
  const handleHelperSelectX = useCallback(
    (x: number) => {
      playSound('click');
      if (mode === 'guided' && !solved) {
        setGuessX(String(x));
        setActiveField('x');
        setFeedback({ kind: 'info', text: `Selected x = ${x}. Press Check!` });
      } else if (mode === 'explore' || mode === 'demo') {
        setSpotlightX((prev) => (prev === x ? null : x));
      }
    },
    [playSound, mode, solved]
  );

  const handleHelperSelectY = useCallback(
    (y: number) => {
      playSound('click');
      if (mode === 'guided' && !solved) {
        setGuessY(String(y));
        setActiveField('y');
        setFeedback({ kind: 'info', text: `Selected y = ${y}. Press Check!` });
      } else if (mode === 'explore' || mode === 'demo') {
        setSpotlightY((prev) => (prev === y ? null : y));
      }
    },
    [playSound, mode, solved]
  );

  const handleHelperSelectRow = useCallback(
    (pt: CoordPoint, idx: number) => {
      playSound('click');
      if (mode === 'explore') {
        if (tab === 'plot') {
          setPlotRevealedLabels((prev) => new Set(prev).add(idx));
          setPlotTraceIdx(idx);
          setSpotlightPoint((prev) => (prev && prev.x === pt.x && prev.y === pt.y ? null : pt));
        } else if (tab === 'shapes') {
          if (!shapeRevealedVerts.has(idx)) {
            handleToggleShapePoint(idx);
          } else {
            setSpotlightPoint((prev) => (prev && prev.x === pt.x && prev.y === pt.y ? null : pt));
          }
        } else {
          if (!patternRevealedPts.has(idx)) {
            handleTogglePatternPoint(idx);
          } else {
            setSpotlightPoint((prev) => (prev && prev.x === pt.x && prev.y === pt.y ? null : pt));
          }
        }
      } else if (mode === 'demo') {
        setSpotlightPoint((prev) => (prev && prev.x === pt.x && prev.y === pt.y ? null : pt));
      } else if (mode === 'guided' && !solved) {
        if (currentStep.phase === 'x') {
          setGuessX(String(pt.x));
          setActiveField('x');
          setFeedback({ kind: 'info', text: `Selected x = ${pt.x}. Press Check!` });
        } else if (currentStep.phase === 'y') {
          setGuessY(String(pt.y));
          setActiveField('y');
          setFeedback({ kind: 'info', text: `Selected y = ${pt.y}. Press Check!` });
        }
      }
    },
    [
      playSound,
      mode,
      tab,
      shapeRevealedVerts,
      patternRevealedPts,
      handleToggleShapePoint,
      handleTogglePatternPoint,
      solved,
      currentStep.phase,
    ]
  );

  const shapeVisibleVerts =
    mode === 'demo'
      ? demoStep === 0
        ? activeShape.vertices.slice(0, Math.max(1, activeShape.vertices.length - 1))
        : activeShape.vertices
      : mode === 'guided' || mode === 'sprint'
        ? activeShape.vertices.filter((_, idx) => idx !== activeShape.missingIndex || solved)
        : activeShape.vertices;

  // Read Aloud speech registration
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
      ? solved
        ? `Solved! ${formatPair(currentStep.target)}.`
        : `${currentStep.promptTitle} ${currentStep.promptTip}`
      : null;

  const exploreSummary =
    mode === 'explore'
      ? tab === 'plot'
        ? 'Tap any grid intersection to plot or remove a point, or use Hide All to quiz coordinates!'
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

  const xGuideOnly =
    (mode === 'guided' || mode === 'sprint') && !solved && guidedStepIdx === 1
      ? currentStep.target.x
      : null;
  const yGuidePoint =
    (mode === 'guided' || mode === 'sprint') && !solved && guidedStepIdx === 2
      ? currentStep.target
      : null;

  const helperVisible = mode === 'sprint' ? sprintPeek : showHelper;
  const helperMode: 'demo' | 'guided' | 'peek' =
    mode === 'sprint' ? 'peek' : mode === 'guided' ? 'guided' : 'demo';

  const renderChallengeControls = () => (
    <div className="space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3.5 sm:p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="text-xs font-extrabold uppercase tracking-wide text-teal-800">
            {solved ? 'Complete!' : currentStep.promptTitle}
          </div>
          {!solved && (
            <p className="mt-1 text-xs font-medium leading-snug text-[var(--ink-muted)]">
              {currentStep.promptTip}
            </p>
          )}
        </div>
        <SpeakButton text={guidedPrompt} />
      </div>

      {!solved && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-lg font-black">(</span>
            <input
              ref={guessXRef}
              type="text"
              inputMode="numeric"
              value={guessX}
              onFocus={() => setActiveField('x')}
              onChange={(e) => setGuessX(e.target.value.replace(/[^\d]/g, ''))}
              onKeyDown={(e) => e.key === 'Enter' && handleCheckInputs()}
              placeholder="x"
              aria-label="x coordinate"
              className={`tabular-nums h-11 w-12 rounded-xl border-2 border-amber-500 bg-white text-center text-base font-black ${
                activeField === 'x' || currentStep.phase === 'x' ? 'ring-2 ring-amber-400/50' : ''
              }`}
            />
            <span className="text-lg font-black">,</span>
            <input
              ref={guessYRef}
              type="text"
              inputMode="numeric"
              value={guessY}
              onFocus={() => setActiveField('y')}
              onChange={(e) => setGuessY(e.target.value.replace(/[^\d]/g, ''))}
              onKeyDown={(e) => e.key === 'Enter' && handleCheckInputs()}
              placeholder="y"
              aria-label="y coordinate"
              className={`tabular-nums h-11 w-12 rounded-xl border-2 border-indigo-500 bg-white text-center text-base font-black ${
                activeField === 'y' || currentStep.phase === 'y' ? 'ring-2 ring-indigo-400/50' : ''
              }`}
            />
            <span className="text-lg font-black">)</span>
            <button
              type="button"
              onClick={handleCheckInputs}
              className="min-h-[44px] rounded-xl bg-teal-700 px-3.5 text-xs font-extrabold text-white hover:bg-teal-800"
            >
              {currentStep.phase === 'plot' ? 'Plot Point' : 'Check'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {mode === 'guided' && (
              <>
                <button
                  type="button"
                  onClick={handleShowStep}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-amber-300 bg-white px-3 text-xs font-extrabold text-amber-900 hover:bg-amber-50"
                >
                  <Lightbulb className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                  Show Step
                </button>
                {guidedStepIdx > 0 && (
                  <button
                    type="button"
                    onClick={handleHideStep}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink-muted)] hover:bg-slate-50"
                  >
                    Hide Step
                  </button>
                )}
              </>
            )}

            {mode === 'sprint' && (
              <>
                <button
                  type="button"
                  aria-pressed={sprintPeek}
                  onClick={() => setSprintPeek((v) => !v)}
                  className={`inline-flex min-h-[44px] items-center gap-1 rounded-xl border px-3 text-xs font-extrabold ${
                    sprintPeek
                      ? 'border-amber-400 bg-amber-100 text-amber-950'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                  }`}
                >
                  {sprintPeek ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  Axis Peek
                </button>
                <button
                  type="button"
                  onClick={() => resetChallenge(true)}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-3.5 text-xs font-extrabold text-white hover:bg-slate-900"
                >
                  New Problem
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {solved && (
        <button
          type="button"
          onClick={() => resetChallenge(true)}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-700 text-sm font-extrabold text-white hover:bg-emerald-800"
        >
          <Dices className="h-4 w-4" />
          {tab === 'shapes' ? 'Next Shape →' : tab === 'patterns' ? 'Next Pattern →' : 'Next Point →'}
        </button>
      )}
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
          resetChallengeState();
          updateParams(buildTabParamsPatch(m, tab, plotted, targetPt, shapeIdx, patternIdx));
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
                resetChallengeState();
                updateParams(buildTabParamsPatch(mode, item.id, plotted, targetPt, shapeIdx, patternIdx));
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

        {/* Toolbar for Explore (Reveal All / Hide All + Pair Helper) & Presets */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {mode !== 'sprint' && tab === 'shapes' &&
              SHAPE_PRESETS.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setShapeIdx(i);
                    setShapeRevealedVerts(new Set(s.vertices.map((_, vi) => vi)));
                    setShapeShowPoly(true);
                    setDemoPlaying(false);
                    setDemoStep(0);
                    resetChallengeState();
                    updateParams(buildTabParamsPatch(mode, tab, plotted, targetPt, i, patternIdx));
                  }}
                  className={`min-h-[44px] shrink-0 rounded-full border px-3 py-1 text-xs font-bold ${
                    shapeIdx === i ? 'border-teal-700 bg-teal-700 text-white' : 'border-[var(--border-warm)] bg-white'
                  }`}
                >
                  {s.name}
                </button>
              ))}

            {mode !== 'sprint' && tab === 'patterns' &&
              PATTERN_PRESETS.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setPatternIdx(i);
                    setPatternRevealedPts(new Set(p.points.map((_, pi) => pi)));
                    setPatternShowLine(true);
                    setDemoPlaying(false);
                    setDemoStep(0);
                    resetChallengeState();
                    updateParams(buildTabParamsPatch(mode, tab, plotted, targetPt, shapeIdx, i));
                  }}
                  className={`min-h-[44px] shrink-0 rounded-full border px-3 py-1 text-xs font-bold ${
                    patternIdx === i ? 'border-teal-700 bg-teal-700 text-white' : 'border-[var(--border-warm)] bg-white'
                  }`}
                >
                  {p.label}
                </button>
              ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {mode === 'explore' && (
              <>
                <button
                  type="button"
                  onClick={handleRevealAllExplore}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Reveal All
                </button>
                <button
                  type="button"
                  onClick={handleHideAllExplore}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--ink-muted)] hover:bg-[var(--surface-strip)]"
                >
                  <EyeOff className="h-3.5 w-3.5" />
                  Hide All
                </button>
              </>
            )}

            {mode !== 'sprint' && (
              <button
                type="button"
                aria-pressed={showHelper}
                onClick={() => setShowHelper((v) => !v)}
                className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  showHelper
                    ? 'border-amber-400 bg-amber-100 text-amber-950'
                    : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                }`}
              >
                Pair Helper
              </button>
            )}
          </div>
        </div>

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
                  const next = Math.min(demoMaxStep, demoStep + 1);
                  setDemoStep(next);
                  playSound(next >= demoMaxStep ? 'complete' : 'step');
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
            <div className="flex flex-wrap items-center gap-2">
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

        <div className={`grid gap-4 ${helperVisible ? 'lg:grid-cols-[minmax(0,1fr)_228px]' : ''}`}>
          <div className="min-w-0">
            {/* TAB 1: PLOT & READ */}
            {tab === 'plot' && (
              <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_270px]">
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
                      ? plotTraceIdx !== null
                        ? plotted[plotTraceIdx] ?? null
                        : null
                      : mode === 'demo' && demoStep >= 1
                        ? targetPt
                        : null
                  }
                  xGuideOnly={xGuideOnly}
                  yGuidePoint={yGuidePoint}
                  revealedLabelIndices={mode === 'explore' ? plotRevealedLabels : undefined}
                  highlightPoint={(mode === 'guided' || mode === 'sprint') && !solved ? lastGuess : null}
                  spotlightX={spotlightX}
                  spotlightY={spotlightY}
                  spotlightPoint={spotlightPoint}
                  onGridClick={
                    mode === 'explore'
                      ? (pt) => {
                          playSound('click');
                          const existingIdx = plotted.findIndex((p) => p.x === pt.x && p.y === pt.y);
                          if (existingIdx >= 0) {
                            if (!plotRevealedLabels.has(existingIdx)) {
                              setPlotRevealedLabels((prev) => new Set(prev).add(existingIdx));
                              setPlotTraceIdx(existingIdx);
                              setSpotlightPoint(plotted[existingIdx]);
                              return;
                            }
                            const next = plotted.filter((_, i) => i !== existingIdx);
                            setPlotted(next);
                            setPlotRevealedLabels(new Set(next.map((_, i) => i)));
                            setPlotTraceIdx(next.length > 0 ? next.length - 1 : null);
                            clearSpotlights();
                            updateParams(buildTabParamsPatch(mode, tab, next, targetPt, shapeIdx, patternIdx));
                            return;
                          }
                          const label = String.fromCharCode(65 + (plotted.length % 26));
                          const next = [...plotted, { ...pt, label }];
                          setPlotted(next);
                          setPlotRevealedLabels((prev) => new Set(prev).add(next.length - 1));
                          setPlotTraceIdx(next.length - 1);
                          updateParams(buildTabParamsPatch(mode, tab, next, targetPt, shapeIdx, patternIdx));
                        }
                      : (mode === 'guided' || mode === 'sprint') && !solved
                        ? evaluateGuess
                        : undefined
                  }
                />

                <div className="min-w-0 space-y-3">
                  {mode === 'explore' && (
                    <>
                      <div className="flex items-start justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3 text-xs font-semibold text-[var(--ink-muted)]">
                        <span>
                          Tap any grid intersection to plot or remove a point! Use <strong>Hide All</strong> to hide labels, then tap a point to reveal its <strong>(x, y)</strong>.
                        </span>
                        <SpeakButton text={exploreSummary} />
                      </div>

                      {/* Custom (x, y) loader */}
                      <div className="space-y-1.5 rounded-2xl border border-[var(--border-warm)] bg-white p-2.5">
                        <div className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                          Plot Custom (x, y)
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-base font-black">(</span>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={customX}
                            onChange={(e) => {
                              setCustomX(e.target.value.replace(/[^\d]/g, ''));
                              setCustomError(null);
                            }}
                            onKeyDown={(e) => e.key === 'Enter' && handleAddCustomExplorePoint()}
                            placeholder="x"
                            aria-label="Custom x coordinate"
                            className="tabular-nums h-11 w-11 rounded-xl border border-amber-400 bg-white text-center text-sm font-black"
                          />
                          <span className="text-base font-black">,</span>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={customY}
                            onChange={(e) => {
                              setCustomY(e.target.value.replace(/[^\d]/g, ''));
                              setCustomError(null);
                            }}
                            onKeyDown={(e) => e.key === 'Enter' && handleAddCustomExplorePoint()}
                            placeholder="y"
                            aria-label="Custom y coordinate"
                            className="tabular-nums h-11 w-11 rounded-xl border border-indigo-400 bg-white text-center text-sm font-black"
                          />
                          <span className="text-base font-black">)</span>
                          <button
                            type="button"
                            onClick={handleAddCustomExplorePoint}
                            className="min-h-[44px] rounded-xl bg-teal-700 px-3 text-xs font-extrabold text-white hover:bg-teal-800"
                          >
                            Load
                          </button>
                        </div>
                        {customError && (
                          <div role="status" aria-live="polite" className="text-[11px] font-bold text-rose-700">
                            {customError}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          aria-pressed={connectPoly}
                          onClick={() => setConnectPoly((v) => !v)}
                          className={`min-h-[44px] rounded-xl border px-3 text-xs font-bold ${
                            connectPoly ? 'border-emerald-500 bg-emerald-100 text-emerald-950' : 'border-[var(--border-warm)] bg-white'
                          }`}
                        >
                          Connect Shape
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setPlotted([]);
                            setPlotRevealedLabels(new Set());
                            setPlotTraceIdx(null);
                            clearSpotlights();
                            updateParams(buildTabParamsPatch(mode, tab, [], targetPt, shapeIdx, patternIdx));
                          }}
                          className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-bold text-rose-800"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Clear
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {plotted.map((p, i) => {
                          const labelShown = plotRevealedLabels.has(i);
                          return (
                            <button
                              key={`${p.x}-${p.y}-${i}`}
                              type="button"
                              onClick={() => handleHelperSelectRow(p, i)}
                              className={`tabular-nums min-h-[44px] rounded-lg border px-2.5 py-1 text-xs font-extrabold ${
                                labelShown
                                  ? 'role-emerald'
                                  : 'border-dashed border-teal-400 bg-teal-50 text-teal-900'
                              }`}
                            >
                              {p.label}
                              {labelShown ? formatPair(p) : '(?, ?)'}
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}

                  {mode === 'demo' && (
                    <div className="flex items-start justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 p-4 text-sm font-semibold text-teal-950">
                      <span>{demoNarration}</span>
                      <SpeakButton text={demoNarration} />
                    </div>
                  )}

                  {(mode === 'guided' || mode === 'sprint') && renderChallengeControls()}
                </div>
              </div>
            )}

            {/* TAB 2: 2D SHAPES */}
            {tab === 'shapes' && (
              <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_270px]">
                <CoordinateGridSvg
                  points={shapeVisibleVerts}
                  connectPolygon={
                    mode === 'explore'
                      ? shapeShowPoly && shapeRevealedVerts.size === activeShape.vertices.length
                      : (mode === 'demo' && demoStep >= 2) || solved
                  }
                  revealedPointIndices={mode === 'explore' ? shapeRevealedVerts : undefined}
                  onPointClick={mode === 'explore' ? handleToggleShapePoint : undefined}
                  xGuideOnly={xGuideOnly}
                  yGuidePoint={yGuidePoint}
                  highlightPoint={(mode === 'guided' || mode === 'sprint') && !solved ? lastGuess : null}
                  spotlightX={spotlightX}
                  spotlightY={spotlightY}
                  spotlightPoint={spotlightPoint}
                  onGridClick={(mode === 'guided' || mode === 'sprint') && !solved ? evaluateGuess : undefined}
                />

                <div className="min-w-0 space-y-3">
                  <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-lg font-black text-[var(--ink)]">{activeShape.name}</div>
                      <SpeakButton text={mode === 'demo' ? demoNarration : `${activeShape.name}: ${activeShape.properties}`} />
                    </div>
                    <p className="mt-1 text-xs font-medium leading-relaxed text-[var(--ink-muted)] sm:text-sm">
                      {mode === 'demo' ? demoNarration : activeShape.properties}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {shapeVisibleVerts.map((v, idx) => {
                        const revealed = mode === 'explore' ? shapeRevealedVerts.has(idx) : true;
                        return (
                          <button
                            key={v.label}
                            type="button"
                            disabled={mode !== 'explore'}
                            onClick={() => mode === 'explore' && handleToggleShapePoint(idx)}
                            className={`tabular-nums min-h-[44px] rounded-lg border px-2.5 py-0.5 text-xs font-extrabold ${
                              revealed
                                ? 'role-emerald'
                                : 'border-dashed border-teal-400 bg-teal-50 text-teal-900'
                            }`}
                          >
                            {v.label}
                            {revealed ? formatPair(v) : '(?, ?)'}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {(mode === 'guided' || mode === 'sprint') && renderChallengeControls()}
                </div>
              </div>
            )}

            {/* TAB 3: NUMBER PATTERNS */}
            {tab === 'patterns' && (
              <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_270px]">
                <CoordinateGridSvg
                  points={mode === 'explore' ? activePattern.points : patternTablePoints}
                  connectPolyline={mode === 'explore' ? patternShowLine : true}
                  revealedPointIndices={mode === 'explore' ? patternRevealedPts : undefined}
                  onPointClick={mode === 'explore' ? handleTogglePatternPoint : undefined}
                  xGuideOnly={xGuideOnly}
                  yGuidePoint={yGuidePoint}
                  highlightPoint={(mode === 'guided' || mode === 'sprint') && !solved ? lastGuess : null}
                  spotlightX={spotlightX}
                  spotlightY={spotlightY}
                  spotlightPoint={spotlightPoint}
                  onGridClick={(mode === 'guided' || mode === 'sprint') && !solved ? evaluateGuess : undefined}
                />

                <div className="min-w-0 space-y-3">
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
                        {(mode === 'explore' ? activePattern.points : patternTablePoints).map((pt, idx) => {
                          const revealed = mode === 'explore' ? patternRevealedPts.has(idx) : true;
                          return (
                            <tr
                              key={idx}
                              onClick={() => mode === 'explore' && handleTogglePatternPoint(idx)}
                              className={`tabular-nums border-t border-[var(--border-warm)] ${
                                mode === 'explore' ? 'cursor-pointer hover:bg-teal-50/50' : ''
                              }`}
                            >
                              <td className="py-1.5 text-amber-800">{revealed ? pt.x : '?'}</td>
                              <td className="py-1.5 text-indigo-800">{revealed ? pt.y : '?'}</td>
                              <td className="py-1.5 font-black text-emerald-800">
                                {revealed ? formatPair(pt) : '(?, ?)'}
                              </td>
                            </tr>
                          );
                        })}
                        {(mode === 'guided' || mode === 'sprint') && !solved && (
                          <tr className="border-t-2 border-dashed border-teal-400 bg-teal-50/70">
                            <td className="py-1.5 text-teal-800">
                              {guidedStepIdx >= 1 ? currentStep.target.x : '?'}
                            </td>
                            <td className="py-1.5 text-teal-800">
                              {guidedStepIdx >= 2 ? currentStep.target.y : '?'}
                            </td>
                            <td className="py-1.5 font-black text-teal-900">
                              {guidedStepIdx >= 2 ? formatPair(currentStep.target) : '(?, ?)'}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {(mode === 'guided' || mode === 'sprint') && renderChallengeControls()}
                </div>
              </div>
            )}
          </div>

          {helperVisible && (
            <OrderedPairHelper
              tab={tab}
              mode={helperMode}
              activeShape={activeShape}
              activePattern={activePattern}
              plotted={mode === 'explore' ? plotted : []}
              revealedIndices={
                mode === 'explore'
                  ? tab === 'plot'
                    ? plotRevealedLabels
                    : tab === 'shapes'
                      ? shapeRevealedVerts
                      : patternRevealedPts
                  : undefined
              }
              solved={solved}
              activePhase={mode === 'guided' && !solved ? currentStep.phase : null}
              spotlightX={spotlightX}
              spotlightY={spotlightY}
              spotlightPoint={spotlightPoint}
              onSelectX={handleHelperSelectX}
              onSelectY={handleHelperSelectY}
              onSelectRow={handleHelperSelectRow}
              onHide={() => {
                if (mode === 'sprint') setSprintPeek(false);
                else setShowHelper(false);
              }}
            />
          )}
        </div>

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
