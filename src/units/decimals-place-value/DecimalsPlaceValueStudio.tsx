import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dices,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { ModeSwitcher, type ColorKeyItem, type StudioMode } from '../../components/ModeSwitcher.tsx';
import { QuickTipCard } from '../../components/QuickTipCard.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import { INITIAL_SPRINT_STATS, SprintScoreboard, type SprintStats } from '../../components/SprintScoreboard.tsx';
import { StoryContextCard } from '../../components/StoryContextCard.tsx';
import { useClassroom, type KeypadKey } from '../../context/ClassroomContext.tsx';
import { useStudioShell } from '../../hooks/useStudioShell.ts';
import { buildWordProblem, type WordProblemSpec } from '../../math/wordProblems.ts';
import { buildDecimalsPlaceValueWorksheet } from './worksheet.ts';
import {
  compareDecimals,
  DECIMAL_PLACES,
  decimalsEqual,
  generateCompareQuestion,
  generateIdentifyDigitQuestion,
  generateRoundQuestion,
  generateShiftQuestion,
  getDecimalCompareFeedback,
  getRoundingFeedback,
  parseDecimal,
  roundDecimal,
  shiftDecimalPowerOf10,
  type DecimalPlaceKey,
  type RoundingTarget,
} from '../../math/decimalsPlaceValue.ts';
import { ComparisonPlaceGrid } from './components/ComparisonPlaceGrid.tsx';
import { PlaceValueChart } from './components/PlaceValueChart.tsx';
import { RoundingNumberLine } from './components/RoundingNumberLine.tsx';

type SubTopic = 'place-value' | 'compare' | 'round';
type SprintTopic = 'mixed' | SubTopic;

const DECIMAL_COLOR_KEY: ColorKeyItem[] = [
  { label: 'Whole', swatchClass: 'role-slate' },
  { label: 'Tenths', swatchClass: 'role-amber' },
  { label: 'Hundredths', swatchClass: 'role-emerald' },
  { label: 'Thousandths', swatchClass: 'role-rose' },
  { label: 'Midpoint / Carry', swatchClass: 'role-indigo' },
];

interface DecimalsPlaceValueStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

interface DemoSlide {
  id: string;
  label: string;
  tag: string;
  topic: SubTopic;
  steps: Array<{
    narration: string;
    shiftVal?: string;
    shiftDir?: 'left' | 'right' | null;
    highlightPlace?: DecimalPlaceKey | null;
    compareA?: string;
    compareB?: string;
    annexZeros?: boolean;
    activeCol?: DecimalPlaceKey | null;
    revealRelation?: boolean;
    roundVal?: string;
    roundTarget?: RoundingTarget;
    revealBounds?: boolean;
    revealMidpoint?: boolean;
    revealMarker?: boolean;
    revealAnswer?: boolean;
  }>;
}

const DEMO_PRESETS: DemoSlide[] = [
  {
    id: 'shift-047',
    label: '0.47 × 10',
    tag: 'Digit Shift',
    topic: 'place-value',
    steps: [
      {
        narration: 'Start with 0.47 on the chart: 4 tenths (0.4) and 7 hundredths (0.07).',
        shiftVal: '0.47',
        shiftDir: null,
        highlightPlace: null,
      },
      {
        narration: 'Notice the decimal point is anchored! When we multiply by 10, every digit grows 10 times bigger.',
        shiftVal: '0.47',
        shiftDir: null,
        highlightPlace: 'tenths',
      },
      {
        narration: 'Shift every digit ONE place LEFT: 4 tenths becomes 4 ones, and 7 hundredths becomes 7 tenths. Result: 4.7!',
        shiftVal: '4.7',
        shiftDir: 'left',
        highlightPlace: 'ones',
      },
    ],
  },
  {
    id: 'compare-trap',
    label: '3.4 vs 3.38',
    tag: 'Length Trap',
    topic: 'compare',
    steps: [
      {
        narration: 'Watch out for the length trap! Many students guess 3.38 is bigger because it has more digits.',
        compareA: '3.4',
        compareB: '3.38',
        annexZeros: false,
        activeCol: null,
        revealRelation: false,
      },
      {
        narration: 'Step 1: Line up the decimal points and annex a trailing zero so 3.4 reads as 3.40.',
        compareA: '3.4',
        compareB: '3.38',
        annexZeros: true,
        activeCol: null,
        revealRelation: false,
      },
      {
        narration: 'Step 2: Compare left to right! Ones are tied (3 = 3), so move to the Tenths column.',
        compareA: '3.4',
        compareB: '3.38',
        annexZeros: true,
        activeCol: 'ones',
        revealRelation: false,
      },
      {
        narration: 'Step 3: In Tenths, 4 > 3! That decides it right away — 3.4 > 3.38.',
        compareA: '3.4',
        compareB: '3.38',
        annexZeros: true,
        activeCol: 'tenths',
        revealRelation: true,
      },
    ],
  },
  {
    id: 'round-4672',
    label: 'Round 4.672',
    tag: 'To Tenths',
    topic: 'round',
    steps: [
      {
        narration: 'We want to round 4.672 to the nearest Tenth. First find the two tenth benchmarks it sits between.',
        roundVal: '4.672',
        roundTarget: 'tenths',
        revealBounds: true,
        revealMidpoint: false,
        revealMarker: false,
        revealAnswer: false,
      },
      {
        narration: 'Add the midpoint halfway between 4.6 and 4.7: that is 4.65.',
        roundVal: '4.672',
        roundTarget: 'tenths',
        revealBounds: true,
        revealMidpoint: true,
        revealMarker: false,
        revealAnswer: false,
      },
      {
        narration: 'Plot 4.672 on the line. Notice the Hundredths decider digit is 7, which is past the midpoint!',
        roundVal: '4.672',
        roundTarget: 'tenths',
        revealBounds: true,
        revealMidpoint: true,
        revealMarker: true,
        revealAnswer: false,
      },
      {
        narration: 'Since 7 ≥ 5, 4.672 is closer to 4.7 — round UP to 4.7!',
        roundVal: '4.672',
        roundTarget: 'tenths',
        revealBounds: true,
        revealMidpoint: true,
        revealMarker: true,
        revealAnswer: true,
      },
    ],
  },
  {
    id: 'round-carry',
    label: 'Round 2.96',
    tag: 'Carry-Over 9',
    topic: 'round',
    steps: [
      {
        narration: 'Rounding a 9 can feel tricky! Between which two tenths does 2.96 lie?',
        roundVal: '2.96',
        roundTarget: 'tenths',
        revealBounds: true,
        revealMidpoint: false,
        revealMarker: false,
        revealAnswer: false,
      },
      {
        narration: 'One tenth above 2.9 is 3.0 (ten tenths regroup into 1 whole!). The midpoint is 2.95.',
        roundVal: '2.96',
        roundTarget: 'tenths',
        revealBounds: true,
        revealMidpoint: true,
        revealMarker: true,
        revealAnswer: false,
      },
      {
        narration: 'The decider digit is 6 (≥ 5), so 2.96 rounds UP to 3.0!',
        roundVal: '2.96',
        roundTarget: 'tenths',
        revealBounds: true,
        revealMidpoint: true,
        revealMarker: true,
        revealAnswer: true,
      },
    ],
  },
];

function parseTab(raw?: string): SubTopic {
  if (raw === 'place-value' || raw === 'compare' || raw === 'round') return raw;
  return 'place-value';
}

export function DecimalsPlaceValueStudio({ params, updateParams }: DecimalsPlaceValueStudioProps) {
  const { setActiveSpeechText } = useClassroom();

  // ---------- MODE 2: STEP-THROUGH DEMO STATE (needed before useStudioShell for demoStepCount) ----------
  const [demoPresetIdx, setDemoPresetIdx] = useState(0);
  const [customDemo, setCustomDemo] = useState<DemoSlide | null>(null);
  const [customTopic, setCustomTopic] = useState<SubTopic>('place-value');
  const [customShiftVal, setCustomShiftVal] = useState('0.47');
  const [customShiftFactor, setCustomShiftFactor] = useState<-2 | -1 | 1 | 2>(1);
  const [customCmpA, setCustomCmpA] = useState('3.4');
  const [customCmpB, setCustomCmpB] = useState('3.38');
  const [customRoundVal, setCustomRoundVal] = useState('4.672');
  const [customRoundTarget, setCustomRoundTarget] = useState<RoundingTarget>('tenths');
  const [customDemoErr, setCustomDemoErr] = useState<string | null>(null);
  const [customDemoShiftMeta, setCustomDemoShiftMeta] = useState<{
    input: string;
    factorLabel: string;
    shift: number;
  } | null>(null);

  const activeDemo = customDemo ?? DEMO_PRESETS[demoPresetIdx];

  const resolvedParamMode: StudioMode =
    params.mode === 'explore' || params.mode === 'demo' || params.mode === 'guided' || params.mode === 'sprint'
      ? params.mode
      : 'explore';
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
  } = useStudioShell<SubTopic>({
    grade: 5,
    params,
    updateParams,
    buildWorksheet: buildDecimalsPlaceValueWorksheet,
    defaultMode: 'explore',
    defaultTab: 'place-value',
    parseTab,
    demoStepCount: activeDemo.steps.length,
    keypadHandler:
      resolvedParamMode === 'guided' || resolvedParamMode === 'sprint'
        ? stableKeypadHandler
        : null,
  });

  // ---------- MODE 1: SANDBOX / EXPLORE ----------
  const initialN = useMemo(() => {
    const p = parseDecimal(params.n ?? '4.376');
    return p.valid ? p.canonical : '4.376';
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const [exploreVal, setExploreVal] = useState(initialN);
  const [exploreDraft, setExploreDraft] = useState(initialN);
  const [exploreShiftDir, setExploreShiftDir] = useState<'left' | 'right' | null>(null);
  const [exploreShiftMsg, setExploreShiftMsg] = useState<string | null>(null);
  const [exploreShowBlocks, setExploreShowBlocks] = useState(true);
  const [exploreAnimKey, setExploreAnimKey] = useState(0);

  // Compare sandbox
  const [cmpA, setCmpA] = useState('3.4');
  const [cmpB, setCmpB] = useState('3.38');
  const [cmpAnnex, setCmpAnnex] = useState(true);
  const [cmpCol, setCmpCol] = useState<DecimalPlaceKey | null | undefined>(undefined);

  // Round sandbox
  const [rndVal, setRndVal] = useState('4.672');
  const [rndDraft, setRndDraft] = useState('4.672');
  const [rndTarget, setRndTarget] = useState<RoundingTarget>('tenths');
  const [rndSliderErr, setRndSliderErr] = useState<string | null>(null);

  const cmpResult = useMemo(() => {
    const pa = parseDecimal(cmpA);
    const pb = parseDecimal(cmpB);
    return compareDecimals(pa.valid ? cmpA : '0', pb.valid ? cmpB : '0');
  }, [cmpA, cmpB]);

  const rndResult = useMemo(() => {
    const p = parseDecimal(rndVal);
    return roundDecimal(p.valid ? rndVal : '0', rndTarget);
  }, [rndVal, rndTarget]);

  const applyExploreShift = (shift: -2 | -1 | 1 | 2) => {
    const res = shiftDecimalPowerOf10(exploreVal, shift);
    if (!res.valid) {
      playSound('nudge');
      setExploreShiftMsg(res.error ?? 'Out of chart range.');
      return;
    }
    playSound('step');
    setExploreVal(res.result);
    setExploreDraft(res.result);
    setExploreShiftDir(shift > 0 ? 'left' : 'right');
    setExploreShiftMsg(`${res.original} ${res.factorLabel} = ${res.result} (${res.directionLabel})`);
    setExploreAnimKey((k) => k + 1);
    updateParams({ n: res.result });
  };

  const activeSlide = activeDemo.steps[Math.min(demoStep, activeDemo.steps.length - 1)] ?? activeDemo.steps[0];
  const demoAtEnd = demoStep >= activeDemo.steps.length - 1;

  const handleLoadCustomDemo = () => {
    if (customTopic === 'place-value') {
      const parsed = parseDecimal(customShiftVal);
      if (!parsed.valid) {
        playSound('nudge');
        setCustomDemoErr(parsed.error ?? 'Enter a valid decimal.');
        return;
      }
      const shifted = shiftDecimalPowerOf10(parsed.canonical, customShiftFactor);
      if (!shifted.valid) {
        playSound('nudge');
        setCustomDemoErr(shifted.error ?? 'Result is out of chart range.');
        return;
      }
      const dirWord = customShiftFactor > 0 ? 'LEFT' : 'RIGHT';
      const places = Math.abs(customShiftFactor);
      const slide: DemoSlide = {
        id: `custom-shift-${shifted.original}-${customShiftFactor}`,
        label: `${shifted.original} ${shifted.factorLabel}`,
        tag: 'Custom',
        topic: 'place-value',
        steps: [
          {
            narration: `Start with ${shifted.original} on the place-value chart.`,
            shiftVal: shifted.original,
            shiftDir: null,
            highlightPlace: null,
          },
          {
            narration: `The decimal point is anchored! ${shifted.factorLabel} shifts every digit ${places} place${places === 1 ? '' : 's'} ${dirWord}.`,
            shiftVal: shifted.original,
            shiftDir: null,
            highlightPlace: customShiftFactor > 0 ? 'ones' : 'tenths',
          },
          {
            narration: `Result: ${shifted.original} ${shifted.factorLabel} = ${shifted.result}. (${shifted.directionLabel})`,
            shiftVal: shifted.result,
            shiftDir: customShiftFactor > 0 ? 'left' : 'right',
            highlightPlace: null,
          },
        ],
      };
      playSound('step');
      setCustomDemoShiftMeta({ input: shifted.original, factorLabel: shifted.factorLabel, shift: customShiftFactor });
      setCustomDemo(slide);
      setCustomDemoErr(null);
      resetDemo();
      return;
    }

    if (customTopic === 'compare') {
      const pa = parseDecimal(customCmpA);
      if (!pa.valid) {
        playSound('nudge');
        setCustomDemoErr(pa.error ?? 'Enter a valid first decimal.');
        return;
      }
      const pb = parseDecimal(customCmpB);
      if (!pb.valid) {
        playSound('nudge');
        setCustomDemoErr(pb.error ?? 'Enter a valid second decimal.');
        return;
      }
      const res = compareDecimals(pa.rawNormalized, pb.rawNormalized);
      const slide: DemoSlide = {
        id: `custom-compare-${res.aRaw}-${res.bRaw}`,
        label: `${res.aRaw} vs ${res.bRaw}`,
        tag: 'Custom',
        topic: 'compare',
        steps: [
          {
            narration: `Compare ${res.aRaw} and ${res.bRaw}. First place both decimals on the aligned grid.`,
            compareA: res.aRaw,
            compareB: res.bRaw,
            annexZeros: false,
            activeCol: null,
            revealRelation: false,
          },
          {
            narration: `Step 1: Line up the decimal points and annex trailing zeros so both numbers reach the same place value.`,
            compareA: res.aRaw,
            compareB: res.bRaw,
            annexZeros: true,
            activeCol: null,
            revealRelation: false,
          },
          {
            narration:
              res.decidingPlace && res.decidingPlaceLabel
                ? `Step 2: Compare left to right — look at the ${res.decidingPlaceLabel} column first!`
                : `Step 2: Check every place from left to right — every column matches!`,
            compareA: res.aRaw,
            compareB: res.bRaw,
            annexZeros: true,
            activeCol: res.decidingPlace,
            revealRelation: false,
          },
          {
            narration: res.explanation,
            compareA: res.aRaw,
            compareB: res.bRaw,
            annexZeros: true,
            activeCol: res.decidingPlace,
            revealRelation: true,
          },
        ],
      };
      playSound('step');
      setCustomDemoShiftMeta(null);
      setCustomDemo(slide);
      setCustomDemoErr(null);
      resetDemo();
      return;
    }

    const p = parseDecimal(customRoundVal);
    if (!p.valid) {
      playSound('nudge');
      setCustomDemoErr(p.error ?? 'Enter a valid decimal to round.');
      return;
    }
    const res = roundDecimal(p.rawNormalized, customRoundTarget);
    const slide: DemoSlide = {
      id: `custom-round-${res.input}-${customRoundTarget}`,
      label: `Round ${res.input}`,
      tag: 'Custom',
      topic: 'round',
      steps: [
        {
          narration: `Round ${res.input} to the nearest ${res.targetLabel}. It sits between ${res.lowerBound} and ${res.upperBound}.`,
          roundVal: res.input,
          roundTarget: customRoundTarget,
          revealBounds: true,
          revealMidpoint: false,
          revealMarker: false,
          revealAnswer: false,
        },
        {
          narration: `Add the midpoint halfway between ${res.lowerBound} and ${res.upperBound}: ${res.midpoint}.`,
          roundVal: res.input,
          roundTarget: customRoundTarget,
          revealBounds: true,
          revealMidpoint: true,
          revealMarker: false,
          revealAnswer: false,
        },
        {
          narration: `Plot ${res.input} on the line. The ${res.deciderLabel} decider digit is ${res.deciderDigit}.`,
          roundVal: res.input,
          roundTarget: customRoundTarget,
          revealBounds: true,
          revealMidpoint: true,
          revealMarker: true,
          revealAnswer: false,
        },
        {
          narration: res.explanation,
          roundVal: res.input,
          roundTarget: customRoundTarget,
          revealBounds: true,
          revealMidpoint: true,
          revealMarker: true,
          revealAnswer: true,
        },
      ],
    };
    playSound('step');
    setCustomDemoShiftMeta(null);
    setCustomDemo(slide);
    setCustomDemoErr(null);
    resetDemo();
  };

  // ---------- MODE 3: GUIDED BUILDER ----------
  const [gShiftQ, setGShiftQ] = useState(() => generateShiftQuestion());
  const [gCmpQ, setGCmpQ] = useState(() => generateCompareQuestion());
  const [gRndQ, setGRndQ] = useState(() => generateRoundQuestion());
  const [gStep, setGStep] = useState(0);
  const [gInput, setGInput] = useState('');
  const [gFeedback, setGFeedback] = useState<{ kind: 'info' | 'error' | 'success'; text: string } | null>(null);
  const [gSolved, setGSolved] = useState(false);
  const guidedInputRef = useRef<HTMLInputElement | null>(null);

  const resetGuidedForNext = (targetTab: SubTopic = tab) => {
    setGStep(0);
    setGInput('');
    setGFeedback(null);
    setGSolved(false);
    if (targetTab === 'place-value') setGShiftQ((q) => generateShiftQuestion(q.key));
    if (targetTab === 'compare') setGCmpQ((q) => generateCompareQuestion(q.key));
    if (targetTab === 'round') setGRndQ((q) => generateRoundQuestion(q.key));
  };

  const handleGuidedCheck = useCallback(() => {
    if (gSolved) return;

    if (tab === 'place-value') {
      if (!gInput.trim()) return;
      const shiftPlaces = Math.abs(gShiftQ.shift);
      const shiftPlaceLabel = `${shiftPlaces} ${shiftPlaces === 1 ? 'place' : 'places'}`;
      if (decimalsEqual(gInput, gShiftQ.answer)) {
        playSound('complete');
        setGSolved(true);
        setGFeedback({
          kind: 'success',
          text: `Awesome! ${gShiftQ.number} ${gShiftQ.factorLabel} = ${gShiftQ.answer}. Digits shifted ${
            gShiftQ.shift > 0 ? `${shiftPlaceLabel} LEFT` : `${shiftPlaceLabel} RIGHT`
          }!`,
        });
      } else {
        playSound('nudge');
        const dir = gShiftQ.shift > 0 ? 'LEFT (number gets bigger)' : 'RIGHT (number gets smaller)';
        setGFeedback({
          kind: 'error',
          text: `Not quite! For ${gShiftQ.factorLabel}, shift every digit ${shiftPlaceLabel} ${dir}.`,
        });
      }
      return;
    }

    if (tab === 'compare') {
      if (gStep === 0) {
        playSound('step');
        setGStep(1);
        setGFeedback({
          kind: 'info',
          text: `Now compare left to right. Click the symbol (<, =, or >) that makes the statement true!`,
        });
      }
      return;
    }

    if (tab === 'round') {
      if (!gInput.trim()) return;
      if (gStep === 0) {
        // Step 0: identify decider digit
        const raw = gInput.trim();
        if (/^\d$/.test(raw) && Number(raw) === gRndQ.result.deciderDigit) {
          playSound('correct');
          setGStep(1);
          setGInput('');
          setGFeedback({
            kind: 'success',
            text: `Correct! The ${gRndQ.result.deciderLabel} digit is ${gRndQ.result.deciderDigit}. Now round ${gRndQ.value} to the nearest ${gRndQ.result.targetLabel}.`,
          });
          window.setTimeout(() => guidedInputRef.current?.focus(), 40);
        } else {
          playSound('nudge');
          setGFeedback({
            kind: 'error',
            text: `Look one place to the RIGHT of the ${gRndQ.result.targetLabel} digit — what digit is in the ${gRndQ.result.deciderLabel} place?`,
          });
        }
      } else {
        // Step 1: enter rounded decimal
        if (decimalsEqual(gInput, gRndQ.result.roundedStr)) {
          playSound('complete');
          setGSolved(true);
          setGFeedback({
            kind: 'success',
            text: gRndQ.result.explanation,
          });
        } else {
          playSound('nudge');
          setGFeedback({
            kind: 'error',
            text: getRoundingFeedback(gRndQ.result, gInput),
          });
        }
      }
    }
  }, [tab, gSolved, gInput, gShiftQ, gStep, gRndQ, playSound]);

  const handleGuidedComparePick = (choice: '<' | '=' | '>') => {
    if (gSolved) return;
    if (choice === gCmpQ.result.relation) {
      playSound('complete');
      setGSolved(true);
      setGStep(1);
      setGFeedback({ kind: 'success', text: gCmpQ.result.explanation });
    } else {
      playSound('nudge');
      setGFeedback({ kind: 'error', text: getDecimalCompareFeedback(gCmpQ.result, choice) });
    }
  };

  // ---------- MODE 4: SPRINT ----------
  const [sprintTopic, setSprintTopic] = useState<SprintTopic>('mixed');
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintInput, setSprintInput] = useState('');
  const [sprintStatus, setSprintStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [sprintRevealed, setSprintRevealed] = useState(false);

  type SprintQuestion =
    | { kind: 'shift'; data: ReturnType<typeof generateShiftQuestion> }
    | { kind: 'digit'; data: ReturnType<typeof generateIdentifyDigitQuestion> }
    | { kind: 'compare'; data: ReturnType<typeof generateCompareQuestion> }
    | { kind: 'round'; data: ReturnType<typeof generateRoundQuestion> };

  const makeSprintQuestion = useCallback((topic: SprintTopic, prev?: SprintQuestion): SprintQuestion => {
    const chosen: SubTopic =
      topic === 'mixed'
        ? (['place-value', 'compare', 'round'] as SubTopic[])[Math.floor(Math.random() * 3)]
        : topic;
    if (chosen === 'place-value') {
      const prevShiftKey = prev?.kind === 'shift' ? prev.data.key : undefined;
      const prevDigitKey = prev?.kind === 'digit' ? prev.data.key : undefined;
      return Math.random() < 0.5
        ? { kind: 'shift', data: generateShiftQuestion(prevShiftKey) }
        : { kind: 'digit', data: generateIdentifyDigitQuestion(prevDigitKey) };
    }
    if (chosen === 'compare') {
      const prevCompareKey = prev?.kind === 'compare' ? prev.data.key : undefined;
      return { kind: 'compare', data: generateCompareQuestion(prevCompareKey) };
    }
    const prevRoundKey = prev?.kind === 'round' ? prev.data.key : undefined;
    return { kind: 'round', data: generateRoundQuestion(prevRoundKey) };
  }, []);

  const [sprintQ, setSprintQ] = useState<SprintQuestion>(() => makeSprintQuestion('mixed'));

  const nextSprintQuestion = useCallback(
    (topic: SprintTopic = sprintTopic) => {
      playSound('click');
      setSprintQ((prev) => makeSprintQuestion(topic, prev));
      setSprintInput('');
      setSprintStatus(null);
      setSprintRevealed(false);
    },
    [sprintTopic, makeSprintQuestion, playSound]
  );

  const recordSprintOutcome = useCallback(
    (ok: boolean, message: string, pts = 25) => {
      if (ok) {
        playSound('correct');
        setSprintStats((prev) => ({
          score: prev.score + pts,
          streak: prev.streak + 1,
          attempts: prev.attempts + 1,
          correct: prev.correct + 1,
          solved: prev.solved + 1,
        }));
        setSprintStatus({ kind: 'ok', text: message });
        setSprintRevealed(true);
      } else {
        playSound('nudge');
        setSprintStats((prev) => ({
          ...prev,
          streak: 0,
          attempts: prev.attempts + 1,
        }));
        setSprintStatus({ kind: 'err', text: message });
      }
    },
    [playSound]
  );

  const handleSprintSubmit = useCallback(() => {
    if (sprintRevealed || !sprintInput.trim()) return;
    if (sprintQ.kind === 'shift') {
      const ok = decimalsEqual(sprintInput, sprintQ.data.answer);
      const shiftPlaces = Math.abs(sprintQ.data.shift);
      recordSprintOutcome(
        ok,
        ok
          ? `Correct! ${sprintQ.data.number} ${sprintQ.data.factorLabel} = ${sprintQ.data.answer}.`
          : `Try shifting digits ${sprintQ.data.shift > 0 ? 'LEFT' : 'RIGHT'} by ${shiftPlaces} ${shiftPlaces === 1 ? 'place' : 'places'}.`
      );
    } else if (sprintQ.kind === 'digit') {
      const ok = sprintInput.trim() === sprintQ.data.answer;
      recordSprintOutcome(
        ok,
        ok
          ? `Spot on! The ${sprintQ.data.placeLabel} digit in ${sprintQ.data.number} is ${sprintQ.data.answer}.`
          : `Check the ${sprintQ.data.placeLabel} column on the chart.`
      );
    } else if (sprintQ.kind === 'round') {
      const ok = decimalsEqual(sprintInput, sprintQ.data.result.roundedStr);
      recordSprintOutcome(
        ok,
        ok ? sprintQ.data.result.explanation : getRoundingFeedback(sprintQ.data.result, sprintInput)
      );
    }
  }, [sprintRevealed, sprintInput, sprintQ, recordSprintOutcome]);

  // Wire On-Screen Keypad to active Guided / Sprint input
  useEffect(() => {
    if (mode === 'guided' && !gSolved && (tab === 'place-value' || tab === 'round')) {
      keypadActionRef.current = (key: KeypadKey) => {
        if (key === 'ENTER') handleGuidedCheck();
        else if (key === 'BACKSPACE') setGInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setGInput('');
        else if (key === '.') setGInput((v) => (v.includes('.') ? v : v + '.'));
        else setGInput((v) => (v.length < 7 ? v + key : v));
      };
      return;
    }

    if (mode === 'sprint' && !sprintRevealed && sprintQ.kind !== 'compare') {
      keypadActionRef.current = (key: KeypadKey) => {
        if (key === 'ENTER') handleSprintSubmit();
        else if (key === 'BACKSPACE') setSprintInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setSprintInput('');
        else if (key === '.') setSprintInput((v) => (v.includes('.') ? v : v + '.'));
        else setSprintInput((v) => (v.length < 7 ? v + key : v));
      };
      return;
    }

    keypadActionRef.current = null;
  }, [mode, gSolved, tab, sprintRevealed, sprintQ.kind, handleGuidedCheck, handleSprintSubmit]);

  const prevTabRef = useRef(tab);
  useEffect(() => {
    if (prevTabRef.current === tab) return;
    prevTabRef.current = tab;
    setGStep(0);
    setGInput('');
    setGFeedback(null);
    setGSolved(false);
  }, [tab]);

  const handleModeChange = (nextMode: StudioMode) => {
    setMode(nextMode);
  };

  const handleTabChange = (nextTab: SubTopic) => {
    playSound('click');
    setTab(nextTab);
    setGStep(0);
    setGInput('');
    setGFeedback(null);
    setGSolved(false);
  };

  const renderSubTopicTabs = () => (
    <div className="mb-4 flex flex-wrap items-center gap-1.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1">
      {[
        { id: 'place-value' as SubTopic, label: 'Place Value & ×10 / ÷10' },
        { id: 'compare' as SubTopic, label: 'Compare Decimals' },
        { id: 'round' as SubTopic, label: 'Round Decimals' },
      ].map((item) => {
        const active = tab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleTabChange(item.id)}
            className={`min-h-[44px] flex-1 rounded-xl px-3 py-2 text-xs font-extrabold transition @min-[640px]:flex-none @min-[640px]:text-sm ${
              active
                ? 'bg-white text-teal-900 shadow-xs ring-1 ring-teal-600/20'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );

  // Slider helper for Round Sandbox (maps 0..100 integer offsets inside current benchmark interval)
  const sliderMinScaled = useMemo(() => {
    const step = rndTarget === 'ones' ? 1000 : rndTarget === 'tenths' ? 100 : 10;
    const p = parseDecimal(rndVal);
    return Math.floor((p.valid ? p.scaledThousandths : 0) / step) * step;
  }, [rndTarget, rndVal]);

  const sliderStepSize = rndTarget === 'ones' ? 100 : rndTarget === 'tenths' ? 10 : 1;
  const sliderSpan = rndTarget === 'ones' ? 1000 : rndTarget === 'tenths' ? 100 : 10;
  const sliderMaxScaled = Math.min(999999, sliderMinScaled + sliderSpan - sliderStepSize);

  const gCmpHasAnnexed = useMemo(
    () =>
      DECIMAL_PLACES.some(
        (m) => gCmpQ.result.alignedA[m.key].isAnnexed || gCmpQ.result.alignedB[m.key].isAnnexed
      ),
    [gCmpQ]
  );

  // Read Aloud speech registration (priority: feedback > demoNarration > guidedPrompt > exploreSummary)
  const feedbackSpeech =
    mode === 'guided' ? (gFeedback?.text ?? null) : mode === 'sprint' ? (sprintStatus?.text ?? null) : null;
  const demoNarration = mode === 'demo' ? activeSlide.narration : null;
  const guidedOrSprintPrompt = useMemo(() => {
    if (mode === 'guided') {
      if (tab === 'place-value') return gSolved ? null : `What is ${gShiftQ.number} ${gShiftQ.factorLabel}?`;
      if (tab === 'compare') return gSolved ? null : `Compare ${gCmpQ.a} and ${gCmpQ.b}.`;
      return gSolved
        ? null
        : gStep === 0
          ? `Step 1: What is the decider (${gRndQ.result.deciderLabel}) digit in ${gRndQ.value}?`
          : `Step 2: Round ${gRndQ.value} to the nearest ${gRndQ.result.targetLabel}.`;
    }
    if (mode === 'sprint') {
      if (sprintQ.kind === 'shift') return `${sprintQ.data.number} ${sprintQ.data.factorLabel} = ?`;
      if (sprintQ.kind === 'digit') return `Which digit is in the ${sprintQ.data.placeLabel} place of ${sprintQ.data.number}?`;
      if (sprintQ.kind === 'compare') return `Compare ${sprintQ.data.a} and ${sprintQ.data.b}.`;
      return `Round ${sprintQ.data.value} to the nearest ${sprintQ.data.result.targetLabel}.`;
    }
    return null;
  }, [mode, tab, gSolved, gShiftQ, gCmpQ, gStep, gRndQ, sprintQ]);

  const exploreSummary = useMemo(() => {
    if (mode !== 'explore') return null;
    if (tab === 'place-value') return exploreShiftMsg ?? `Exploring ${exploreVal} on the decimal place-value chart.`;
    if (tab === 'compare') return cmpResult.explanation;
    return rndResult.explanation;
  }, [mode, tab, exploreShiftMsg, exploreVal, cmpResult.explanation, rndResult.explanation]);

  const activeSpeechText = feedbackSpeech ?? demoNarration ?? guidedOrSprintPrompt ?? exploreSummary;

  useEffect(() => {
    setActiveSpeechText(activeSpeechText);
  }, [activeSpeechText, setActiveSpeechText]);

  const storySpec: WordProblemSpec = useMemo(() => {
    if (mode === 'demo') {
      if (activeDemo.topic === 'place-value') {
        if (customDemo && customDemoShiftMeta) {
          return {
            kind: 'decimals-place-value',
            sub: 'shift',
            input: customDemoShiftMeta.input,
            factorLabel: customDemoShiftMeta.factorLabel,
            shift: customDemoShiftMeta.shift,
          };
        }
        return { kind: 'decimals-place-value', sub: 'shift', input: '0.47', factorLabel: '× 10', shift: 1 };
      }
      if (activeDemo.topic === 'compare') {
        return {
          kind: 'decimals-place-value',
          sub: 'compare',
          a: activeSlide.compareA ?? '3.4',
          b: activeSlide.compareB ?? '3.38',
        };
      }
      const rt = activeSlide.roundTarget ?? 'tenths';
      return {
        kind: 'decimals-place-value',
        sub: 'round',
        value: activeSlide.roundVal ?? '4.672',
        targetLabel: rt === 'ones' ? 'Ones' : rt === 'hundredths' ? 'Hundredths' : 'Tenths',
      };
    }

    if (mode === 'guided') {
      if (tab === 'place-value') {
        return {
          kind: 'decimals-place-value',
          sub: 'shift',
          input: gShiftQ.number,
          factorLabel: gShiftQ.factorLabel,
          shift: gShiftQ.shift,
        };
      }
      if (tab === 'compare') {
        return { kind: 'decimals-place-value', sub: 'compare', a: gCmpQ.a, b: gCmpQ.b };
      }
      return {
        kind: 'decimals-place-value',
        sub: 'round',
        value: gRndQ.value,
        targetLabel: gRndQ.result.targetLabel,
      };
    }

    if (mode === 'sprint') {
      if (sprintQ.kind === 'shift') {
        return {
          kind: 'decimals-place-value',
          sub: 'shift',
          input: sprintQ.data.number,
          factorLabel: sprintQ.data.factorLabel,
          shift: sprintQ.data.shift,
        };
      }
      if (sprintQ.kind === 'digit') {
        return {
          kind: 'decimals-place-value',
          sub: 'digit',
          number: sprintQ.data.number,
          placeLabel: sprintQ.data.placeLabel,
        };
      }
      if (sprintQ.kind === 'compare') {
        return { kind: 'decimals-place-value', sub: 'compare', a: sprintQ.data.a, b: sprintQ.data.b };
      }
      return {
        kind: 'decimals-place-value',
        sub: 'round',
        value: sprintQ.data.value,
        targetLabel: sprintQ.data.result.targetLabel,
      };
    }

    if (tab === 'place-value') {
      return {
        kind: 'decimals-place-value',
        sub: 'shift',
        input: exploreVal,
        factorLabel: exploreShiftDir === 'right' ? '÷ 10' : exploreShiftDir === 'left' ? '× 10' : '× 1',
        shift: exploreShiftDir === 'right' ? -1 : exploreShiftDir === 'left' ? 1 : 0,
      };
    }
    if (tab === 'compare') {
      return { kind: 'decimals-place-value', sub: 'compare', a: cmpResult.aCanonical, b: cmpResult.bCanonical };
    }
    return { kind: 'decimals-place-value', sub: 'round', value: rndResult.input, targetLabel: rndResult.targetLabel };
  }, [
    mode,
    tab,
    activeDemo.topic,
    customDemo,
    customDemoShiftMeta,
    activeSlide.compareA,
    activeSlide.compareB,
    activeSlide.roundVal,
    activeSlide.roundTarget,
    gShiftQ,
    gCmpQ,
    gRndQ,
    sprintQ,
    exploreVal,
    exploreShiftDir,
    cmpResult.aCanonical,
    cmpResult.bCanonical,
    rndResult.input,
    rndResult.targetLabel,
  ]);

  return (
    <main className="@container mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6">
      <ModeSwitcher
        mode={mode}
        onChange={handleModeChange}
        colorKey={DECIMAL_COLOR_KEY}
        onPrintWorksheet={triggerPrint}
        onDownloadPdf={triggerDownloadPdf}
        pdfLoading={pdfLoading}
        pdfNotice={pdfNotice}
      />

      <section className="studio-card rounded-3xl p-3 sm:p-5">
        <div className="mb-1 flex flex-wrap items-start gap-2">
          <QuickTipCard
            title="Decimal Place Value, Compare & Round"
            steps={[
              {
                label: 'Value & ×10 / ÷10',
                detail: 'Each place left is 10× bigger; each place right is 1/10 as big.',
                roleClass: 'role-amber',
              },
              {
                label: 'Compare Left to Right',
                detail: 'Annex trailing zeros to match length, then compare the largest place first.',
                roleClass: 'role-indigo',
              },
              {
                label: 'Round Using Midpoint',
                detail: 'Check the next digit right: 5 or more rounds UP, 4 or less stays.',
                roleClass: 'role-emerald',
              },
            ]}
            commonMistake="3.4 is GREATER than 3.38 (3.40 > 3.38) — more digits after the decimal does NOT mean bigger!"
          />
          <StoryContextCard className="mb-3" problem={buildWordProblem(storySpec)} />
        </div>

        {/* ==================== MODE 1: SANDBOX / EXPLORE ==================== */}
        {mode === 'explore' && (
          <div>
            {renderSubTopicTabs()}

            {tab === 'place-value' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                      Number:
                    </span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={exploreDraft}
                      onChange={(e) => setExploreDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          const p = parseDecimal(exploreDraft);
                          if (!p.valid) {
                            setExploreShiftMsg(p.error ?? 'Enter a valid decimal.');
                          } else {
                            setExploreVal(p.canonical);
                            setExploreShiftDir(null);
                            setExploreShiftMsg(null);
                            updateParams({ n: p.canonical });
                          }
                        }
                      }}
                      aria-label="Decimal number to explore"
                      className="tabular-nums min-h-[44px] w-28 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-3 py-1.5 text-center text-sm font-black"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const p = parseDecimal(exploreDraft);
                        if (!p.valid) {
                          playSound('nudge');
                          setExploreShiftMsg(p.error ?? 'Enter a valid decimal.');
                          return;
                        }
                        playSound('click');
                        setExploreVal(p.canonical);
                        setExploreShiftDir(null);
                        setExploreShiftMsg(null);
                        updateParams({ n: p.canonical });
                      }}
                      className="min-h-[44px] rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-teal-800"
                    >
                      Show
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => applyExploreShift(-2)}
                      className="min-h-[44px] shrink-0 rounded-xl border border-indigo-300 bg-indigo-50 px-2.5 py-1.5 text-xs font-extrabold text-indigo-900 hover:bg-indigo-100"
                    >
                      ÷ 100
                    </button>
                    <button
                      type="button"
                      onClick={() => applyExploreShift(-1)}
                      className="min-h-[44px] shrink-0 rounded-xl border border-indigo-300 bg-indigo-50 px-2.5 py-1.5 text-xs font-extrabold text-indigo-900 hover:bg-indigo-100"
                    >
                      ÷ 10
                    </button>
                    <button
                      type="button"
                      onClick={() => applyExploreShift(1)}
                      className="min-h-[44px] shrink-0 rounded-xl border border-amber-400 bg-amber-100 px-2.5 py-1.5 text-xs font-extrabold text-amber-950 hover:bg-amber-200"
                    >
                      × 10
                    </button>
                    <button
                      type="button"
                      onClick={() => applyExploreShift(2)}
                      className="min-h-[44px] shrink-0 rounded-xl border border-amber-400 bg-amber-100 px-2.5 py-1.5 text-xs font-extrabold text-amber-950 hover:bg-amber-200"
                    >
                      × 100
                    </button>
                    <button
                      type="button"
                      onClick={() => setExploreShowBlocks((v) => !v)}
                      className={`min-h-[44px] shrink-0 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                        exploreShowBlocks
                          ? 'border-emerald-400 bg-emerald-50 text-emerald-900'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                      }`}
                    >
                      Blocks
                    </button>
                  </div>
                </div>

                {exploreShiftMsg ? (
                  <div role="status" aria-live="polite" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-xs font-bold text-indigo-900">
                    <span>{exploreShiftMsg}</span>
                    <SpeakButton text={exploreShiftMsg} />
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-muted)]">
                    <span>{exploreSummary}</span>
                    <SpeakButton text={exploreSummary} />
                  </div>
                )}

                <PlaceValueChart
                  value={exploreVal}
                  shiftDirection={exploreShiftDir}
                  showBlocks={exploreShowBlocks}
                  animationKey={exploreAnimKey}
                />
              </div>
            )}

            {tab === 'compare' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-extrabold uppercase text-[var(--ink-soft)]">A:</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={cmpA}
                      onChange={(e) => setCmpA(e.target.value)}
                      aria-label="First decimal to compare"
                      className="tabular-nums h-10 w-24 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-2.5 py-1.5 text-center text-sm font-black"
                    />
                    <span className="text-xs font-extrabold text-[var(--ink-soft)]">vs</span>
                    <span className="text-xs font-extrabold uppercase text-[var(--ink-soft)]">B:</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={cmpB}
                      onChange={(e) => setCmpB(e.target.value)}
                      aria-label="Second decimal to compare"
                      className="tabular-nums h-10 w-24 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-2.5 py-1.5 text-center text-sm font-black"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCmpAnnex((v) => !v)}
                      className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-xs font-bold ${
                        cmpAnnex
                          ? 'border-indigo-400 bg-indigo-100 text-indigo-950'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                      }`}
                    >
                      Annex Trailing Zeros
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = generateCompareQuestion();
                        setCmpA(next.a);
                        setCmpB(next.b);
                        setCmpCol(undefined);
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--ink)] hover:bg-[var(--surface-strip)]"
                    >
                      <Dices className="h-3.5 w-3.5 text-indigo-600" />
                      Random Pair
                    </button>
                  </div>
                </div>

                <ComparisonPlaceGrid
                  result={cmpResult}
                  annexZeros={cmpAnnex}
                  activeColumnPlace={cmpCol}
                  onSelectPlace={(p) => setCmpCol((prev) => (prev === p ? undefined : p))}
                />
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3 py-2 text-xs font-semibold text-[var(--ink-muted)]">
                  <span>{cmpResult.explanation}</span>
                  <SpeakButton text={cmpResult.explanation} />
                </div>
              </div>
            )}

            {tab === 'round' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-extrabold uppercase text-[var(--ink-soft)]">Number:</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={rndDraft}
                      onChange={(e) => setRndDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          const p = parseDecimal(rndDraft);
                          if (!p.valid) {
                            setRndSliderErr(p.error ?? 'Invalid decimal');
                          } else {
                            setRndVal(p.rawNormalized);
                            setRndSliderErr(null);
                          }
                        }
                      }}
                      aria-label="Number to round"
                      className="tabular-nums h-10 w-24 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-2.5 py-1.5 text-center text-sm font-black"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const p = parseDecimal(rndDraft);
                        if (!p.valid) {
                          setRndSliderErr(p.error ?? 'Invalid decimal');
                          return;
                        }
                        playSound('click');
                        setRndVal(p.rawNormalized);
                        setRndSliderErr(null);
                      }}
                      className="min-h-[44px] rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-teal-800"
                    >
                      Plot
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-0.5 text-xs font-bold">
                    {(['ones', 'tenths', 'hundredths'] as RoundingTarget[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setRndTarget(t);
                        }}
                        className={`min-h-[44px] rounded-lg px-2.5 py-1 capitalize ${
                          rndTarget === t ? 'bg-white text-[var(--ink)] shadow-xs' : 'text-[var(--ink-soft)]'
                        }`}
                      >
                        Nearest {t}
                      </button>
                    ))}
                  </div>
                </div>

                {rndSliderErr && (
                  <div role="status" aria-live="polite" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800">
                    {rndSliderErr}
                  </div>
                )}

                <RoundingNumberLine result={rndResult} />

                <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-4 py-3">
                  <div className="mb-1 flex items-center justify-between text-xs font-bold text-[var(--ink-muted)]">
                    <span>Slide marker along the number line:</span>
                    <span className="tabular-nums font-black text-teal-800">{rndResult.input}</span>
                  </div>
                  <input
                    type="range"
                    min={sliderMinScaled}
                    max={sliderMaxScaled}
                    step={sliderStepSize}
                    value={Math.min(
                      sliderMaxScaled,
                      parseDecimal(rndVal).valid ? parseDecimal(rndVal).scaledThousandths : sliderMinScaled
                    )}
                    onChange={(e) => {
                      const scaled = Number(e.target.value);
                      const places = rndTarget === 'ones' ? 1 : rndTarget === 'tenths' ? 2 : 3;
                      const whole = Math.floor(scaled / 1000);
                      const frac = String(scaled % 1000).padStart(3, '0').slice(0, places);
                      const nextStr = `${whole}.${frac}`;
                      setRndVal(nextStr);
                      setRndDraft(nextStr);
                    }}
                    aria-label="Slide value along rounding number line"
                    className="w-full accent-teal-700"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3 py-2 text-xs font-semibold text-[var(--ink-muted)]">
                  <span>{rndResult.explanation}</span>
                  <SpeakButton text={rndResult.explanation} />
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== MODE 2: STEP-THROUGH DEMO ==================== */}
        {mode === 'demo' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-0.5 shrink-0 text-[11px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)] @min-[640px]:text-xs">
                Worked:
              </span>
              {DEMO_PRESETS.map((preset, idx) => {
                const active = !customDemo && idx === demoPresetIdx;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setCustomDemo(null);
                      setCustomDemoShiftMeta(null);
                      setCustomDemoErr(null);
                      setDemoPresetIdx(idx);
                      resetDemo();
                    }}
                    className={`min-h-[44px] shrink-0 rounded-full border px-3 py-1 text-xs font-bold transition ${
                      active
                        ? 'border-teal-700 bg-teal-700 text-white'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-[var(--surface-strip)]'
                    }`}
                  >
                    {preset.label}{' '}
                    <span className={`text-[10px] ${active ? 'text-teal-100' : 'text-[var(--ink-soft)]'}`}>
                      ({preset.tag})
                    </span>
                  </button>
                );
              })}
            </div>

            {/* R5: Freeform Custom Problem Loader */}
            <div className="space-y-2.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3">
              <div className="flex flex-col gap-2 @min-[640px]:flex-row @min-[640px]:flex-wrap @min-[640px]:items-center @min-[640px]:justify-between">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-0.5 shrink-0 text-[11px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)] @min-[640px]:text-xs">
                    Custom Problem:
                  </span>
                  {(
                    [
                      { id: 'place-value', label: '×10 / ÷10 Shift' },
                      { id: 'compare', label: 'Compare' },
                      { id: 'round', label: 'Round' },
                    ] as Array<{ id: SubTopic; label: string }>
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={customTopic === item.id}
                      onClick={() => {
                        playSound('click');
                        setCustomTopic(item.id);
                        setCustomDemoErr(null);
                      }}
                      className={`min-h-[44px] rounded-xl border px-3 py-1 text-xs font-extrabold transition ${
                        customTopic === item.id
                          ? 'border-teal-700 bg-white text-teal-900 shadow-xs'
                          : 'border-transparent bg-transparent text-[var(--ink-muted)] hover:bg-white/60'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                {customTopic === 'place-value' && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={customShiftVal}
                      onChange={(e) => {
                        setCustomShiftVal(e.target.value);
                        if (customDemoErr) setCustomDemoErr(null);
                      }}
                      onKeyDown={(e) => e.key === 'Enter' && handleLoadCustomDemo()}
                      aria-label="Custom decimal to shift"
                      className="tabular-nums min-h-[44px] w-24 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-2 text-center text-sm font-black"
                    />
                    <select
                      value={String(customShiftFactor)}
                      onChange={(e) => {
                        setCustomShiftFactor(Number(e.target.value) as -2 | -1 | 1 | 2);
                        if (customDemoErr) setCustomDemoErr(null);
                      }}
                      aria-label="Power of 10 shift factor"
                      className="min-h-[44px] rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-2.5 text-xs font-extrabold text-[var(--ink)]"
                    >
                      <option value="1">× 10</option>
                      <option value="2">× 100</option>
                      <option value="-1">÷ 10</option>
                      <option value="-2">÷ 100</option>
                    </select>
                    <button
                      type="button"
                      onClick={handleLoadCustomDemo}
                      className="min-h-[44px] rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-teal-800"
                    >
                      Load
                    </button>
                  </div>
                )}

                {customTopic === 'compare' && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={customCmpA}
                      onChange={(e) => {
                        setCustomCmpA(e.target.value);
                        if (customDemoErr) setCustomDemoErr(null);
                      }}
                      onKeyDown={(e) => e.key === 'Enter' && handleLoadCustomDemo()}
                      aria-label="Custom first decimal to compare"
                      className="tabular-nums h-10 w-24 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-2 text-center text-sm font-black"
                    />
                    <span className="text-xs font-extrabold text-[var(--ink-soft)]">vs</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={customCmpB}
                      onChange={(e) => {
                        setCustomCmpB(e.target.value);
                        if (customDemoErr) setCustomDemoErr(null);
                      }}
                      onKeyDown={(e) => e.key === 'Enter' && handleLoadCustomDemo()}
                      aria-label="Custom second decimal to compare"
                      className="tabular-nums h-10 w-24 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-2 text-center text-sm font-black"
                    />
                    <button
                      type="button"
                      onClick={handleLoadCustomDemo}
                      className="min-h-[44px] rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-teal-800"
                    >
                      Load
                    </button>
                  </div>
                )}

                {customTopic === 'round' && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={customRoundVal}
                      onChange={(e) => {
                        setCustomRoundVal(e.target.value);
                        if (customDemoErr) setCustomDemoErr(null);
                      }}
                      onKeyDown={(e) => e.key === 'Enter' && handleLoadCustomDemo()}
                      aria-label="Custom decimal to round"
                      className="tabular-nums h-10 w-24 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-2 text-center text-sm font-black"
                    />
                    <select
                      value={customRoundTarget}
                      onChange={(e) => {
                        setCustomRoundTarget(e.target.value as RoundingTarget);
                        if (customDemoErr) setCustomDemoErr(null);
                      }}
                      aria-label="Custom rounding target place"
                      className="min-h-[44px] rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-2.5 text-xs font-extrabold text-[var(--ink)]"
                    >
                      <option value="ones">Nearest ones</option>
                      <option value="tenths">Nearest tenths</option>
                      <option value="hundredths">Nearest hundredths</option>
                    </select>
                    <button
                      type="button"
                      onClick={handleLoadCustomDemo}
                      className="min-h-[44px] rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-teal-800"
                    >
                      Load
                    </button>
                  </div>
                )}
              </div>

              {customDemoErr && (
                <div role="status" aria-live="polite" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800">
                  {customDemoErr}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={demoStep === 0}
                  onClick={stepDemoPrev}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-bold disabled:opacity-40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={demoAtEnd}
                  onClick={stepDemoNext}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-extrabold text-white disabled:opacity-40"
                >
                  Next Step
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-pressed={autoPlay}
                  onClick={() => {
                    if (demoAtEnd) {
                      setDemoStep(0);
                      setAutoPlay(true);
                    } else {
                      setAutoPlay((p) => !p);
                    }
                  }}
                  className={`inline-flex min-h-[44px] items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                    autoPlay ? 'border-amber-500 bg-amber-100 text-amber-950' : 'border-[var(--border-warm)] bg-white'
                  }`}
                >
                  {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {autoPlay ? 'Pause' : 'Auto-Play'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetDemo();
                    playSound('click');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 py-1.5 text-xs font-bold text-[var(--ink-muted)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex rounded-lg border border-[var(--border-warm)] bg-white p-0.5 text-[11px] font-bold">
                  {(['slow', 'normal', 'fast'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={speed === s}
                      onClick={() => setSpeed(s)}
                      className={`min-h-[44px] min-w-[44px] rounded-md px-2.5 py-1 capitalize ${
                        speed === s ? 'bg-slate-800 text-white' : 'text-[var(--ink-soft)]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-1 text-xs font-extrabold">
                  Step {demoStep + 1} / {activeDemo.steps.length}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-sm font-semibold text-teal-950">
              <span>{activeSlide.narration}</span>
              <SpeakButton text={activeSlide.narration} />
            </div>

            <div className="rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-4 @min-[640px]:p-6">
              {activeDemo.topic === 'place-value' && activeSlide.shiftVal && (
                <PlaceValueChart
                  value={activeSlide.shiftVal}
                  shiftDirection={activeSlide.shiftDir ?? null}
                  highlightPlace={activeSlide.highlightPlace ?? null}
                  animationKey={`${activeDemo.id}-${demoStep}`}
                />
              )}

              {activeDemo.topic === 'compare' && activeSlide.compareA && activeSlide.compareB && (
                <ComparisonPlaceGrid
                  result={compareDecimals(activeSlide.compareA, activeSlide.compareB)}
                  annexZeros={Boolean(activeSlide.annexZeros)}
                  activeColumnPlace={activeSlide.activeCol ?? null}
                  revealRelation={Boolean(activeSlide.revealRelation)}
                />
              )}

              {activeDemo.topic === 'round' && activeSlide.roundVal && activeSlide.roundTarget && (
                <RoundingNumberLine
                  result={roundDecimal(activeSlide.roundVal, activeSlide.roundTarget)}
                  revealBounds={activeSlide.revealBounds}
                  revealMidpoint={activeSlide.revealMidpoint}
                  revealMarker={activeSlide.revealMarker}
                  revealDecider={Boolean(activeSlide.revealMarker)}
                  revealAnswer={activeSlide.revealAnswer}
                />
              )}
            </div>
          </div>
        )}

        {/* ==================== MODE 3: GUIDED BUILDER ==================== */}
        {mode === 'guided' && (
          <div>
            {renderSubTopicTabs()}

            {tab === 'place-value' && (
              <div className="space-y-4">
                <PlaceValueChart
                  value={gSolved ? gShiftQ.answer : gShiftQ.number}
                  shiftDirection={gSolved ? (gShiftQ.shift > 0 ? 'left' : 'right') : null}
                  animationKey={gSolved ? `solved-${gShiftQ.key}` : `start-${gShiftQ.key}`}
                  showBlocks={false}
                  showForms={false}
                />
                <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-4">
                  <div className="flex flex-col gap-3 @min-[640px]:flex-row @min-[640px]:items-center @min-[640px]:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-base font-extrabold text-[var(--ink)]">
                        <span>
                          What is <span className="tabular-nums text-teal-800">{gShiftQ.number} {gShiftQ.factorLabel}</span>?
                        </span>
                        <SpeakButton text={`What is ${gShiftQ.number} ${gShiftQ.factorLabel}?`} />
                      </div>
                      <div className="text-xs font-medium text-[var(--ink-muted)]">
                        Tip: Each ×10 shifts digits 1 place LEFT; each ÷10 shifts digits 1 place RIGHT.
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {!gSolved ? (
                        <>
                          <input
                            ref={guidedInputRef}
                            type="text"
                            inputMode="decimal"
                            value={gInput}
                            onChange={(e) => setGInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleGuidedCheck()}
                            placeholder="Answer"
                            aria-label="Shifted decimal answer"
                            className="tabular-nums h-11 w-28 rounded-xl border-2 border-teal-600 bg-white text-center text-lg font-black"
                          />
                          <button
                            type="button"
                            onClick={handleGuidedCheck}
                            className="min-h-[44px] rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-extrabold text-white hover:bg-teal-800"
                          >
                            Check
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setGSolved(true);
                              setGFeedback({
                                kind: 'info',
                                text: `Solution: ${gShiftQ.number} ${gShiftQ.factorLabel} = ${gShiftQ.answer}.`,
                              });
                            }}
                            className="min-h-[44px] rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2.5 text-xs font-bold text-[var(--ink-muted)]"
                          >
                            Show Step
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => resetGuidedForNext('place-value')}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-extrabold text-white"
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
                      className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold @min-[640px]:text-sm ${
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

            {tab === 'compare' && (
              <div className="space-y-4">
                <ComparisonPlaceGrid
                  result={gCmpQ.result}
                  annexZeros={gStep >= 1 || gSolved}
                  revealRelation={gSolved}
                />

                <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-4">
                  <div className="flex flex-col gap-3 @min-[640px]:flex-row @min-[640px]:items-center @min-[640px]:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-base font-extrabold text-[var(--ink)]">
                        <span>
                          Compare <span className="tabular-nums">{gCmpQ.a}</span> and{' '}
                          <span className="tabular-nums">{gCmpQ.b}</span>
                        </span>
                        <SpeakButton text={`Compare ${gCmpQ.a} and ${gCmpQ.b}.`} />
                      </div>
                      <div className="text-xs font-medium text-[var(--ink-muted)]">
                        {gStep === 0 && gCmpHasAnnexed
                          ? 'Step 1: Click Annex Zeros to line up decimal places, or pick <, =, > when ready.'
                          : gCmpHasAnnexed
                            ? 'Step 2: Choose the symbol that compares the first differing place value!'
                            : 'Choose the symbol that compares the first differing place value!'}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {!gSolved && gStep === 0 && gCmpHasAnnexed && (
                        <button
                          type="button"
                          onClick={handleGuidedCheck}
                          className="min-h-[44px] rounded-xl border border-indigo-300 bg-indigo-100 px-3 py-2 text-xs font-extrabold text-indigo-950"
                        >
                          Annex Zeros
                        </button>
                      )}
                      {!gSolved ? (
                        (['<', '=', '>'] as const).map((sym) => (
                          <button
                            key={sym}
                            type="button"
                            onClick={() => handleGuidedComparePick(sym)}
                            className="h-11 w-12 rounded-xl border-2 border-teal-600 bg-white text-xl font-black text-teal-900 transition hover:bg-teal-50"
                          >
                            {sym}
                          </button>
                        ))
                      ) : (
                        <button
                          type="button"
                          onClick={() => resetGuidedForNext('compare')}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-extrabold text-white"
                        >
                          <Dices className="h-4 w-4" />
                          Next Pair
                        </button>
                      )}
                    </div>
                  </div>

                  {gFeedback && (
                    <div
                      role="status"
                      aria-live="polite"
                      className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold @min-[640px]:text-sm ${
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

            {tab === 'round' && (
              <div className="space-y-4">
                <RoundingNumberLine
                  result={gRndQ.result}
                  revealBounds={true}
                  revealMidpoint={gStep >= 1 || gSolved}
                  revealMarker={gStep >= 1 || gSolved}
                  revealDecider={gStep >= 1 || gSolved}
                  revealAnswer={gSolved}
                />

                <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-4">
                  <div className="flex flex-col gap-3 @min-[640px]:flex-row @min-[640px]:items-center @min-[640px]:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-base font-extrabold text-[var(--ink)]">
                        <span>
                          {gStep === 0
                            ? `Step 1: What is the decider (${gRndQ.result.deciderLabel}) digit in ${gRndQ.value}?`
                            : `Step 2: Round ${gRndQ.value} to the nearest ${gRndQ.result.targetLabel}.`}
                        </span>
                        <SpeakButton
                          text={
                            gStep === 0
                              ? `Step 1: What is the decider (${gRndQ.result.deciderLabel}) digit in ${gRndQ.value}?`
                              : `Step 2: Round ${gRndQ.value} to the nearest ${gRndQ.result.targetLabel}.`
                          }
                        />
                      </div>
                      <div className="text-xs font-medium text-[var(--ink-muted)]">
                        {gStep === 0
                          ? `The decider is the digit immediately to the right of the ${gRndQ.result.targetLabel} place.`
                          : `Check whether ${gRndQ.value} is below or at/above the midpoint ${gRndQ.result.midpoint}.`}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {!gSolved ? (
                        <>
                          <input
                            ref={guidedInputRef}
                            type="text"
                            inputMode="decimal"
                            value={gInput}
                            onChange={(e) => setGInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleGuidedCheck()}
                            placeholder={gStep === 0 ? 'Digit' : 'Rounded'}
                            aria-label={gStep === 0 ? 'Decider digit' : 'Rounded decimal answer'}
                            className="tabular-nums h-11 w-24 rounded-xl border-2 border-teal-600 bg-white text-center text-lg font-black"
                          />
                          <button
                            type="button"
                            onClick={handleGuidedCheck}
                            className="min-h-[44px] rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-extrabold text-white"
                          >
                            Check
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (gStep === 0) {
                                setGStep(1);
                                setGFeedback({
                                  kind: 'info',
                                  text: `The ${gRndQ.result.deciderLabel} digit is ${gRndQ.result.deciderDigit}. Now enter the rounded value.`,
                                });
                              } else {
                                setGSolved(true);
                                setGFeedback({ kind: 'info', text: gRndQ.result.explanation });
                              }
                            }}
                            className="min-h-[44px] rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2.5 text-xs font-bold text-[var(--ink-muted)]"
                          >
                            Show Step
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => resetGuidedForNext('round')}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-extrabold text-white"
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
                      className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold @min-[640px]:text-sm ${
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
          </div>
        )}

        {/* ==================== MODE 4: SPRINT ==================== */}
        {mode === 'sprint' && (
          <div className="space-y-4">
            <SprintScoreboard
              stats={sprintStats}
              onReset={() => {
                playSound('click');
                setSprintStats(INITIAL_SPRINT_STATS);
              }}
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-0.5 text-xs font-bold">
                {(
                  [
                    { id: 'mixed', label: 'Mixed' },
                    { id: 'place-value', label: 'Place Value' },
                    { id: 'compare', label: 'Compare' },
                    { id: 'round', label: 'Round' },
                  ] as Array<{ id: SprintTopic; label: string }>
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSprintTopic(item.id);
                      nextSprintQuestion(item.id);
                    }}
                    className={`min-h-[44px] rounded-lg px-2.5 py-1 ${
                      sprintTopic === item.id ? 'bg-white text-[var(--ink)] shadow-xs' : 'text-[var(--ink-soft)]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => nextSprintQuestion()}
                className="min-h-[44px] rounded-xl bg-slate-800 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-slate-900"
              >
                New Question
              </button>
            </div>

            <div className="rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-4 @min-[640px]:p-6">
              {sprintQ.kind === 'shift' && (
                <div className="space-y-4 text-center">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-amber-800">
                    Powers of 10 Shift
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2 text-3xl font-black text-[var(--ink)] @min-[640px]:text-4xl">
                    <span className="tabular-nums">
                      {sprintQ.data.number} {sprintQ.data.factorLabel} = ?
                    </span>
                    <SpeakButton text={`${sprintQ.data.number} ${sprintQ.data.factorLabel} = ?`} />
                  </div>
                  {!sprintRevealed && (
                    <div className="flex items-center justify-center gap-2">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={sprintInput}
                        onChange={(e) => setSprintInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSprintSubmit()}
                        placeholder="Answer"
                        aria-label="Shifted decimal answer"
                        autoFocus
                        className="tabular-nums h-12 w-32 rounded-xl border-2 border-teal-600 bg-white text-center text-xl font-black"
                      />
                      <button
                        type="button"
                        onClick={handleSprintSubmit}
                        className="h-12 rounded-xl bg-teal-700 px-5 text-sm font-extrabold text-white"
                      >
                        Check
                      </button>
                    </div>
                  )}
                  {sprintRevealed && (
                    <PlaceValueChart value={sprintQ.data.answer} showBlocks={false} showForms={false} />
                  )}
                </div>
              )}

              {sprintQ.kind === 'digit' && (
                <div className="space-y-4 text-center">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-teal-800">
                    Identify Place Value Digit
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2 text-xl font-black text-[var(--ink)] @min-[640px]:text-2xl">
                    <span>
                      Which digit is in the{' '}
                      <span className="rounded-lg bg-indigo-100 px-2 py-0.5 text-indigo-900">
                        {sprintQ.data.placeLabel}
                      </span>{' '}
                      place of <span className="tabular-nums">{sprintQ.data.number}</span>?
                    </span>
                    <SpeakButton text={`Which digit is in the ${sprintQ.data.placeLabel} place of ${sprintQ.data.number}?`} />
                  </div>
                  <PlaceValueChart
                    value={sprintQ.data.number}
                    highlightPlace={sprintRevealed ? sprintQ.data.place : null}
                    showBlocks={false}
                    showForms={false}
                  />
                  {!sprintRevealed && (
                    <div className="flex items-center justify-center gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={sprintInput}
                        onChange={(e) => setSprintInput(e.target.value.replace(/[^\d]/g, ''))}
                        onKeyDown={(e) => e.key === 'Enter' && handleSprintSubmit()}
                        placeholder="0–9"
                        aria-label="Place value digit"
                        autoFocus
                        className="tabular-nums h-12 w-20 rounded-xl border-2 border-teal-600 bg-white text-center text-xl font-black"
                      />
                      <button
                        type="button"
                        onClick={handleSprintSubmit}
                        className="h-12 rounded-xl bg-teal-700 px-5 text-sm font-extrabold text-white"
                      >
                        Check
                      </button>
                    </div>
                  )}
                  <div className="text-[11px] font-semibold text-[var(--ink-soft)]">
                    Tip: {DECIMAL_PLACES.map((p) => p.shortLabel).join(' · ')}
                  </div>
                </div>
              )}

              {sprintQ.kind === 'compare' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-center gap-2 text-sm font-extrabold text-[var(--ink)]">
                    <span>Compare {sprintQ.data.a} and {sprintQ.data.b}</span>
                    <SpeakButton text={`Compare ${sprintQ.data.a} and ${sprintQ.data.b}.`} />
                  </div>
                  <ComparisonPlaceGrid
                    result={sprintQ.data.result}
                    annexZeros={sprintRevealed}
                    revealRelation={sprintRevealed}
                  />
                  {!sprintRevealed && (
                    <div className="flex items-center justify-center gap-3">
                      {(['<', '=', '>'] as const).map((sym) => (
                        <button
                          key={sym}
                          type="button"
                          onClick={() => {
                            const ok = sym === sprintQ.data.result.relation;
                            recordSprintOutcome(
                              ok,
                              ok
                                ? sprintQ.data.result.explanation
                                : getDecimalCompareFeedback(sprintQ.data.result, sym)
                            );
                          }}
                          className="h-14 w-16 rounded-2xl border-2 border-teal-600 bg-white text-2xl font-black text-teal-900 shadow-xs transition hover:bg-teal-50"
                        >
                          {sym}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {sprintQ.kind === 'round' && (
                <div className="space-y-4 text-center">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-800">
                    Round Decimal
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2 text-2xl font-black text-[var(--ink)] @min-[640px]:text-3xl">
                    <span>
                      Round <span className="tabular-nums text-teal-800">{sprintQ.data.value}</span> to the nearest{' '}
                      <span className="underline decoration-amber-400 decoration-4">{sprintQ.data.result.targetLabel}</span>
                    </span>
                    <SpeakButton text={`Round ${sprintQ.data.value} to the nearest ${sprintQ.data.result.targetLabel}.`} />
                  </div>
                  {!sprintRevealed ? (
                    <div className="flex items-center justify-center gap-2">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={sprintInput}
                        onChange={(e) => setSprintInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSprintSubmit()}
                        placeholder="Rounded"
                        aria-label="Rounded decimal answer"
                        autoFocus
                        className="tabular-nums h-12 w-32 rounded-xl border-2 border-teal-600 bg-white text-center text-xl font-black"
                      />
                      <button
                        type="button"
                        onClick={handleSprintSubmit}
                        className="h-12 rounded-xl bg-teal-700 px-5 text-sm font-extrabold text-white"
                      >
                        Check
                      </button>
                    </div>
                  ) : (
                    <RoundingNumberLine result={sprintQ.data.result} />
                  )}
                </div>
              )}

              {sprintStatus && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 px-4 py-3 text-xs font-bold @min-[640px]:text-sm ${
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
                        onClick={() => nextSprintQuestion()}
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-emerald-700 px-3.5 py-1.5 text-xs font-extrabold text-white"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        Next Question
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
