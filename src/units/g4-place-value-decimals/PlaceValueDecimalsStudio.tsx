import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dices,
  Lightbulb,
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
import { buildWordProblem, type WordProblemSpec } from '../../math/wordProblems.ts';
import { isEditableEventTarget } from '../../utils/keyboard.ts';
import { stopSpeaking } from '../../utils/speech.ts';
import {
  addTenthsAndHundredths,
  buildDecimalsDemoSteps,
  buildPlaceValueDemoSteps,
  buildRoundWholeDemoSteps,
  compareHundredthsDecimals,
  compareWholeNumbers,
  DECIMAL_PAIR_PRESETS,
  decomposeWhole,
  formatHundredths,
  formatWholeComma,
  G4_WHOLE_PLACES,
  generateG4Unit4SprintProblem,
  getG4Unit4SprintKey,
  getHundredthsCompareFeedback,
  getTenthsHundredthsAddFeedback,
  getWholePlaceValueFeedback,
  getWholeRoundingFeedback,
  hundredthsEqual,
  parseHundredthsDecimal,
  parseWholeNumber,
  ROUND_PLACES,
  ROUND_PRESETS,
  roundWholeNumber,
  shiftWholeByTen,
  WHOLE_PRESETS,
  type G4Unit4SprintProblem,
  type G4Unit4Tab,
  type RoundPlace,
  type WholePlaceKey,
} from '../../math/g4PlaceValueDecimals.ts';
import { HundredthsGridSvg } from './components/HundredthsGridSvg.tsx';
import { SixPlaceChart } from './components/SixPlaceChart.tsx';
import { WholeRoundingLine } from './components/WholeRoundingLine.tsx';
import { buildG4PlaceValueDecimalsWorksheet } from './worksheet.ts';

interface PlaceValueDecimalsStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'HTh / TTh / Benchmark', swatchClass: 'role-indigo' },
  { label: 'Thousands / Tenths', swatchClass: 'role-amber' },
  { label: 'H / T Base', swatchClass: 'role-slate' },
  { label: 'Ones / Hundredths / Match', swatchClass: 'role-emerald' },
  { label: 'Watch Out / Trap', swatchClass: 'role-rose' },
];

type SpeedKey = 'slow' | 'normal' | 'fast';
const SPEED_MS: Record<SpeedKey, number> = {
  slow: 2600,
  normal: 1700,
  fast: 950,
};

type SprintFilter = 'mixed' | G4Unit4Tab;

const GUIDED_BUILD_POOL = [40_506, 70_209, 308_040, 502_018, 60_045, 904_302];
const GUIDED_ROUND_POOL: Array<{ value: number; roundTo: RoundPlace }> = [
  { value: 46_720, roundTo: 1000 },
  { value: 384_500, roundTo: 10000 },
  { value: 964_200, roundTo: 100000 },
  { value: 72_489, roundTo: 100 },
  { value: 5_362, roundTo: 10 },
];
const GUIDED_DEC_ADD_POOL: Array<[number, number]> = [
  [3, 27],
  [4, 15],
  [6, 8],
  [2, 49],
  [5, 34],
];
const GUIDED_DEC_CMP_POOL: Array<[string, string]> = [
  ['0.4', '0.38'],
  ['0.6', '0.60'],
  ['1.4', '1.35'],
  ['2.08', '2.8'],
  ['0.09', '0.9'],
];

function parseMode(raw?: string): StudioMode {
  if (raw === 'explore' || raw === 'demo' || raw === 'guided' || raw === 'sprint') return raw;
  return 'explore';
}

function parseTab(raw?: string): G4Unit4Tab {
  if (raw === 'place-value' || raw === 'round-whole' || raw === 'decimals') return raw;
  return 'place-value';
}

function parseRoundPlace(raw?: string): RoundPlace {
  const n = Number.parseInt(raw ?? '', 10);
  if (n === 10 || n === 100 || n === 1000 || n === 10000 || n === 100000) return n;
  return 1000;
}

export function PlaceValueDecimalsStudio({ params, updateParams }: PlaceValueDecimalsStudioProps) {
  const { playSound, registerKeypadHandler, setActiveSpeechText } = useClassroom();
  const { triggerPrint, triggerDownloadPdf, pdfLoading, pdfNotice, printOverlay } = useWorksheetPrint(buildG4PlaceValueDecimalsWorksheet);

  const [mode, setMode] = useState<StudioMode>(() => parseMode(params.mode));
  const [tab, setTab] = useState<G4Unit4Tab>(() => parseTab(params.tab));

  // Tab 1: Whole Place Value state (0..999,999)
  const initialWhole = useMemo(() => {
    const p = parseWholeNumber(params.n ?? '45326');
    return p.valid ? p.value : 45_326;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const [wholeN, setWholeN] = useState<number>(initialWhole);
  const [wholeDraft, setWholeDraft] = useState<string>(String(initialWhole));
  const [shiftDir, setShiftDir] = useState<'mul10' | 'div10' | null>(null);
  const [wholeMsg, setWholeMsg] = useState<string | null>(null);
  const [cmpWholeA, setCmpWholeA] = useState<number>(308_410);
  const [cmpWholeB, setCmpWholeB] = useState<number>(308_140);
  const [cmpWholeDraftA, setCmpWholeDraftA] = useState<string>('308410');
  const [cmpWholeDraftB, setCmpWholeDraftB] = useState<string>('308140');

  // Tab 2: Whole Rounding state
  const [roundVal, setRoundVal] = useState<number>(() => {
    const p = parseWholeNumber(params.n ?? '46720');
    return p.valid ? p.value : 46_720;
  });
  const [roundDraft, setRoundDraft] = useState<string>(() => String(roundVal));
  const [roundTo, setRoundTo] = useState<RoundPlace>(() => parseRoundPlace(params.r));

  // Tab 3: Decimals (Tenths + Hundredths & Compare)
  const [tenthsNum, setTenthsNum] = useState<number>(3);
  const [hundredthsNum, setHundredthsNum] = useState<number>(27);
  const [decA, setDecA] = useState<string>(() => {
    const p = parseHundredthsDecimal(params.decA ?? '0.4');
    return p.valid ? p.rawNormalized : '0.4';
  });
  const [decB, setDecB] = useState<string>(() => {
    const p = parseHundredthsDecimal(params.decB ?? '0.38');
    return p.valid ? p.rawNormalized : '0.38';
  });
  const [decDraftA, setDecDraftA] = useState<string>(decA);
  const [decDraftB, setDecDraftB] = useState<string>(decB);
  const [decErr, setDecErr] = useState<string | null>(null);
  const [demoTenthsDraft, setDemoTenthsDraft] = useState<string>('3');
  const [demoHundredthsDraft, setDemoHundredthsDraft] = useState<string>('27');
  const [demoCustomErr, setDemoCustomErr] = useState<string | null>(null);

  // Demo state
  const [demoStep, setDemoStep] = useState<number>(0);
  const [autoPlay, setAutoPlay] = useState<boolean>(false);
  const [speed, setSpeed] = useState<SpeedKey>('normal');

  // Guided state
  const [guidedBuildIdx, setGuidedBuildIdx] = useState<number>(0);
  const [guidedPvInput, setGuidedPvInput] = useState<string>('');
  const [guidedPvFeedback, setGuidedPvFeedback] = useState<{ tone: 'success' | 'error' | 'info'; message: string } | null>(null);
  const [guidedPvSolved, setGuidedPvSolved] = useState<boolean>(false);

  const [guidedRndIdx, setGuidedRndIdx] = useState<number>(0);
  const [guidedRndStep, setGuidedRndStep] = useState<0 | 1>(0);
  const [guidedRndInput, setGuidedRndInput] = useState<string>('');
  const [guidedRndFeedback, setGuidedRndFeedback] = useState<{ tone: 'success' | 'error' | 'info'; message: string } | null>(null);
  const [guidedRndSolved, setGuidedRndSolved] = useState<boolean>(false);
  const guidedRndInputRef = useRef<HTMLInputElement | null>(null);

  const [guidedDecMode, setGuidedDecMode] = useState<'add' | 'compare'>('add');
  const [guidedDecIdx, setGuidedDecIdx] = useState<number>(0);
  const [guidedDecStep, setGuidedDecStep] = useState<0 | 1>(0);
  const [guidedDecNumInput, setGuidedDecNumInput] = useState<string>('');
  const [guidedDecDenInput, setGuidedDecDenInput] = useState<string>('100');
  const [guidedDecInput, setGuidedDecInput] = useState<string>('');
  const [guidedDecFocusField, setGuidedDecFocusField] = useState<'num' | 'den' | 'dec'>('num');
  const [guidedDecFeedback, setGuidedDecFeedback] = useState<{ tone: 'success' | 'error' | 'info'; message: string } | null>(null);
  const [guidedDecSolved, setGuidedDecSolved] = useState<boolean>(false);

  // Sprint state
  const [sprintFilter, setSprintFilter] = useState<SprintFilter>('mixed');
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintProblem, setSprintProblem] = useState<G4Unit4SprintProblem>(() =>
    generateG4Unit4SprintProblem(parseTab(params.tab))
  );
  const [sprintInput, setSprintInput] = useState<string>('');
  const [sprintFeedback, setSprintFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [sprintSolved, setSprintSolved] = useState<boolean>(false);

  // Derived data
  const wholeDecomp = useMemo(() => decomposeWhole(wholeN), [wholeN]);
  const wholeCompare = useMemo(() => compareWholeNumbers(cmpWholeA, cmpWholeB), [cmpWholeA, cmpWholeB]);
  const roundResult = useMemo(() => roundWholeNumber(roundVal, roundTo), [roundVal, roundTo]);
  const tenthsSum = useMemo(() => addTenthsAndHundredths(tenthsNum, hundredthsNum), [tenthsNum, hundredthsNum]);
  const decCompare = useMemo(() => compareHundredthsDecimals(decA, decB), [decA, decB]);

  const guidedTargetWhole = GUIDED_BUILD_POOL[guidedBuildIdx];
  const guidedTargetDecomp = useMemo(() => decomposeWhole(guidedTargetWhole), [guidedTargetWhole]);
  const guidedRoundItem = GUIDED_ROUND_POOL[guidedRndIdx];
  const guidedRoundRes = useMemo(
    () => roundWholeNumber(guidedRoundItem.value, guidedRoundItem.roundTo),
    [guidedRoundItem]
  );
  const guidedDecPair = GUIDED_DEC_ADD_POOL[guidedDecIdx % GUIDED_DEC_ADD_POOL.length];
  const guidedDecSum = useMemo(
    () => addTenthsAndHundredths(guidedDecPair[0], guidedDecPair[1]),
    [guidedDecPair]
  );
  const guidedDecCmpPair = GUIDED_DEC_CMP_POOL[guidedDecIdx % GUIDED_DEC_CMP_POOL.length];
  const guidedDecCmpRes = useMemo(
    () => compareHundredthsDecimals(guidedDecCmpPair[0], guidedDecCmpPair[1]),
    [guidedDecCmpPair]
  );

  const demoSteps = useMemo(() => {
    if (tab === 'place-value') return buildPlaceValueDemoSteps(wholeN);
    if (tab === 'round-whole') return buildRoundWholeDemoSteps(roundVal, roundTo);
    return buildDecimalsDemoSteps(tenthsNum, hundredthsNum);
  }, [tab, wholeN, roundVal, roundTo, tenthsNum, hundredthsNum]);

  const currentDemoStep = demoSteps[Math.min(demoStep, demoSteps.length - 1)];

  // Handlers
  const selectWholeN = useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(999_999, Math.trunc(next)));
      setWholeN(clamped);
      setWholeDraft(String(clamped));
      setShiftDir(null);
      setWholeMsg(null);
      setDemoStep(0);
      setAutoPlay(false);
      updateParams({ n: String(clamped) });
    },
    [updateParams]
  );

  const handleStepDigit = useCallback(
    (place: WholePlaceKey, delta: 1 | -1) => {
      const meta = G4_WHOLE_PLACES.find((m) => m.key === place);
      if (!meta) return;
      const curDigit = wholeDecomp.allDigits[place];
      const nextDigit = (curDigit + delta + 10) % 10;
      const nextVal = wholeN + (nextDigit - curDigit) * meta.unitValue;
      playSound('click');
      selectWholeN(nextVal);
    },
    [wholeDecomp.allDigits, wholeN, playSound, selectWholeN]
  );

  const handleShiftWhole = useCallback(
    (op: 'mul10' | 'div10') => {
      const res = shiftWholeByTen(wholeN, op);
      if (!res.valid) {
        playSound('nudge');
        setWholeMsg(res.message);
        setShiftDir(null);
        return;
      }
      playSound('step');
      setWholeN(res.result);
      setWholeDraft(String(res.result));
      setShiftDir(op);
      setWholeMsg(res.message);
      updateParams({ n: String(res.result) });
    },
    [wholeN, playSound, updateParams]
  );

  const selectRoundProblem = useCallback(
    (nextVal: number, nextPlace: RoundPlace) => {
      const clamped = Math.max(0, Math.min(999_999, Math.trunc(nextVal)));
      setRoundVal(clamped);
      setRoundDraft(String(clamped));
      setRoundTo(nextPlace);
      setDemoStep(0);
      setAutoPlay(false);
      updateParams({ n: String(clamped), r: String(nextPlace) });
    },
    [updateParams]
  );

  const handleGridSquareToggle = useCallback(
    (squareIdx1Based: number) => {
      playSound('click');
      const currentGrid =
        tenthsSum.wholeUnits > 0
          ? tenthsSum.gridHundredths
          : Math.min(100, tenthsSum.totalHundredths);
      const nextGrid = currentGrid === squareIdx1Based ? squareIdx1Based - 1 : squareIdx1Based;
      const nextTotal = tenthsSum.wholeUnits * 100 + nextGrid;
      const nextTenths =
        nextTotal > 189
          ? Math.min(10, Math.ceil((nextTotal - 99) / 10))
          : Math.min(9, Math.floor(nextTotal / 10));
      const nextHundredths = Math.max(0, Math.min(99, nextTotal - nextTenths * 10));
      setTenthsNum(nextTenths);
      setHundredthsNum(nextHundredths);
    },
    [tenthsSum.wholeUnits, tenthsSum.gridHundredths, tenthsSum.totalHundredths, playSound]
  );

  // Guided handlers
  const handleGuidedPvCheck = useCallback(() => {
    if (guidedPvSolved || !guidedPvInput.trim()) return;
    const fb = getWholePlaceValueFeedback(guidedTargetWhole, guidedPvInput);
    setGuidedPvFeedback({ tone: fb.ok ? 'success' : 'error', message: fb.message });
    playSound(fb.ok ? 'complete' : 'nudge');
    if (fb.ok) setGuidedPvSolved(true);
  }, [guidedPvSolved, guidedPvInput, guidedTargetWhole, playSound]);

  const handleGuidedPvHint = useCallback(() => {
    if (guidedPvSolved) return;
    const targetStr = String(guidedTargetWhole);
    const cur = guidedPvInput.replace(/[^0-9]/g, '');
    // Reveal one more digit from the left
    const nextLen = Math.min(targetStr.length, cur.length + 1);
    setGuidedPvInput(targetStr.slice(0, nextLen));
    setGuidedPvFeedback({
      tone: 'info',
      message: `Step tip: Start with "${targetStr.slice(0, nextLen)}" — remember to put 0 in any empty place-value columns!`,
    });
    playSound('click');
  }, [guidedPvSolved, guidedTargetWhole, guidedPvInput, playSound]);

  const handleGuidedRoundCheck = useCallback(() => {
    if (guidedRndSolved || !guidedRndInput.trim()) return;
    if (guidedRndStep === 0) {
      const cleaned = guidedRndInput.trim();
      if (/^\d$/.test(cleaned) && Number(cleaned) === guidedRoundRes.deciderDigit) {
        playSound('correct');
        setGuidedRndStep(1);
        setGuidedRndInput('');
        setGuidedRndFeedback({
          tone: 'success',
          message: `Correct! The ${guidedRoundRes.deciderPlaceLabel} digit is ${guidedRoundRes.deciderDigit}. Now enter ${guidedRoundRes.formatted} rounded to the nearest ${formatWholeComma(guidedRoundRes.roundTo)}.`,
        });
        window.setTimeout(() => guidedRndInputRef.current?.focus(), 40);
      } else {
        playSound('nudge');
        setGuidedRndFeedback({
          tone: 'error',
          message: `Look one place to the RIGHT of ${guidedRoundRes.roundToLabel}: what digit is in the ${guidedRoundRes.deciderPlaceLabel} place?`,
        });
      }
      return;
    }

    const fb = getWholeRoundingFeedback(guidedRoundRes, guidedRndInput);
    setGuidedRndFeedback({ tone: fb.ok ? 'success' : 'error', message: fb.message });
    playSound(fb.ok ? 'complete' : 'nudge');
    if (fb.ok) setGuidedRndSolved(true);
  }, [guidedRndSolved, guidedRndInput, guidedRndStep, guidedRoundRes, playSound]);

  const handleGuidedRoundHint = useCallback(() => {
    if (guidedRndSolved) return;
    playSound('click');
    if (guidedRndStep === 0) {
      setGuidedRndInput(String(guidedRoundRes.deciderDigit));
      setGuidedRndFeedback({
        tone: 'info',
        message: `Step tip: The ${guidedRoundRes.deciderPlaceLabel} digit is ${guidedRoundRes.deciderDigit}. Click Check Step to lock it in!`,
      });
    } else {
      setGuidedRndInput(String(guidedRoundRes.rounded));
      setGuidedRndFeedback({
        tone: 'info',
        message: `Step tip: Since ${guidedRoundRes.deciderDigit} ${
          guidedRoundRes.direction === 'up' ? '≥ 5, round UP' : '< 5, round DOWN'
        } to ${guidedRoundRes.roundedFormatted} (keep all trailing zeros!).`,
      });
    }
  }, [guidedRndSolved, guidedRndStep, guidedRoundRes, playSound]);

  const handleGuidedDecAddCheck = useCallback(() => {
    if (guidedDecSolved) return;
    if (guidedDecStep === 0) {
      if (!guidedDecNumInput.trim()) return;
      const fb = getTenthsHundredthsAddFeedback(
        guidedDecSum.tenthsNum,
        guidedDecSum.hundredthsNum,
        guidedDecNumInput,
        guidedDecDenInput
      );
      if (fb.ok) {
        playSound('correct');
        setGuidedDecStep(1);
        setGuidedDecFocusField('dec');
        setGuidedDecFeedback({
          tone: 'success',
          message: `${fb.message} Now write ${guidedDecSum.fractionStr} as a decimal (0.xx).`,
        });
      } else {
        playSound('nudge');
        setGuidedDecFeedback({ tone: 'error', message: fb.message });
      }
      return;
    }

    if (!guidedDecInput.trim()) return;
    if (hundredthsEqual(guidedDecInput, guidedDecSum.decimalStr)) {
      playSound('complete');
      setGuidedDecSolved(true);
      setGuidedDecFeedback({
        tone: 'success',
        message: `Awesome! ${guidedDecSum.equationLabel}.`,
      });
    } else {
      playSound('nudge');
      setGuidedDecFeedback({
        tone: 'error',
        message: `Write ${guidedDecSum.totalHundredths} hundredths in decimal form (like 0.${String(
          guidedDecSum.totalHundredths
        ).padStart(2, '0')}).`,
      });
    }
  }, [guidedDecSolved, guidedDecStep, guidedDecNumInput, guidedDecDenInput, guidedDecSum, guidedDecInput, playSound]);

  const handleGuidedDecComparePick = useCallback(
    (choice: '<' | '=' | '>') => {
      if (guidedDecSolved) return;
      const fb = getHundredthsCompareFeedback(guidedDecCmpRes, choice);
      setGuidedDecFeedback({ tone: fb.ok ? 'success' : 'error', message: fb.message });
      playSound(fb.ok ? 'complete' : 'nudge');
      if (fb.ok) setGuidedDecSolved(true);
    },
    [guidedDecSolved, guidedDecCmpRes, playSound]
  );

  const handleGuidedDecHint = useCallback(() => {
    if (guidedDecSolved) return;
    playSound('click');
    if (guidedDecMode === 'compare') {
      setGuidedDecFeedback({
        tone: 'info',
        message: `Step tip: ${guidedDecCmpRes.aRaw} = ${guidedDecCmpRes.aScaled}/100 and ${guidedDecCmpRes.bRaw} = ${guidedDecCmpRes.bScaled}/100 on the 10×10 grid.`,
      });
      return;
    }
    if (guidedDecStep === 0) {
      setGuidedDecNumInput(String(guidedDecSum.totalHundredths));
      setGuidedDecDenInput('100');
      setGuidedDecFeedback({
        tone: 'info',
        message: `Step tip: ${guidedDecSum.tenthsNum}/10 = ${guidedDecSum.equivalentHundredths}/100, plus ${guidedDecSum.hundredthsNum}/100 = ${guidedDecSum.totalHundredths}/100.`,
      });
    } else {
      setGuidedDecInput(guidedDecSum.decimalStr);
      setGuidedDecFeedback({
        tone: 'info',
        message: `Step tip: ${guidedDecSum.totalHundredths}/100 is ${guidedDecSum.decimalStr}.`,
      });
    }
  }, [guidedDecSolved, guidedDecMode, guidedDecCmpRes, guidedDecStep, guidedDecSum, playSound]);

  // Sprint handlers
  const nextSprintProblem = useCallback(
    (filter: SprintFilter = sprintFilter) => {
      setSprintProblem(
        generateG4Unit4SprintProblem(
          filter === 'mixed' ? undefined : filter,
          Math.random,
          getG4Unit4SprintKey(sprintProblem)
        )
      );
      setSprintInput('');
      setSprintFeedback(null);
      setSprintSolved(false);
    },
    [sprintFilter, sprintProblem]
  );

  const recordSprintOutcome = useCallback(
    (ok: boolean, message: string) => {
      setSprintFeedback({ ok, message });
      playSound(ok ? 'correct' : 'nudge');
      if (ok) {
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
    [playSound]
  );

  const handleSprintSubmitNumeric = useCallback(() => {
    if (sprintSolved || sprintProblem.kind === 'whole-compare' || sprintProblem.kind === 'decimal-compare') return;
    if (!sprintInput.trim()) return;

    if (sprintProblem.kind === 'whole-build') {
      const fb = getWholePlaceValueFeedback(sprintProblem.targetValue, sprintInput);
      recordSprintOutcome(fb.ok, fb.ok ? `Correct! ${sprintProblem.explanation}` : fb.message);
      return;
    }

    if (sprintProblem.kind === 'whole-times-ten') {
      const parsed = parseWholeNumber(sprintInput, 1_000_000);
      const expected = Number(sprintProblem.answer);
      const ok = parsed.valid && parsed.value === expected;
      recordSprintOutcome(
        ok,
        ok
          ? `Correct! ${sprintProblem.explanation}`
          : `Shift every digit ${sprintProblem.op === 'mul10' ? '1 place LEFT (× 10)' : '1 place RIGHT (÷ 10)'}.`
      );
      return;
    }

    if (sprintProblem.kind === 'round-whole') {
      const fb = getWholeRoundingFeedback(sprintProblem.roundingResult, sprintInput);
      recordSprintOutcome(fb.ok, fb.ok ? `Correct! ${sprintProblem.explanation}` : fb.message);
      return;
    }

    if (sprintProblem.kind === 'tenths-hundredths-add') {
      const expected = sprintProblem.sumResult.decimalStr;
      const p = parseHundredthsDecimal(sprintInput);
      if (p.valid && hundredthsEqual(sprintInput, expected)) {
        recordSprintOutcome(true, `Correct! ${sprintProblem.explanation}`);
      } else if (
        p.valid &&
        p.scaledHundredths === sprintProblem.tenthsNum + sprintProblem.hundredthsNum
      ) {
        recordSprintOutcome(
          false,
          `Watch out! Change ${sprintProblem.tenthsNum}/10 into ${sprintProblem.tenthsNum * 10}/100 first, then add ${sprintProblem.hundredthsNum}/100 and write the total as a decimal (0.xx).`
        );
      } else {
        recordSprintOutcome(
          false,
          `Remember: ${sprintProblem.tenthsNum}/10 = ${sprintProblem.tenthsNum * 10}/100. Add ${sprintProblem.hundredthsNum}/100 and write as 0.xx.`
        );
      }
    }
  }, [sprintSolved, sprintProblem, sprintInput, recordSprintOutcome]);

  const handleSprintCompareChoice = useCallback(
    (choice: '<' | '=' | '>') => {
      if (sprintSolved) return;
      if (sprintProblem.kind === 'whole-compare') {
        const ok = choice === sprintProblem.answer;
        recordSprintOutcome(
          ok,
          ok ? `Correct! ${sprintProblem.explanation}` : `Compare left to right starting at the greatest place. ${sprintProblem.explanation}`
        );
      } else if (sprintProblem.kind === 'decimal-compare') {
        const fb = getHundredthsCompareFeedback(sprintProblem.cmpResult, choice);
        recordSprintOutcome(fb.ok, fb.message);
      }
    },
    [sprintSolved, sprintProblem, recordSprintOutcome]
  );

  // Auto-play demo timer (StrictMode-safe: playSound runs outside state updater)
  useEffect(() => {
    if (mode !== 'demo' || !autoPlay) return;
    if (demoStep >= demoSteps.length - 1) {
      setAutoPlay(false);
      return;
    }
    const timer = window.setTimeout(() => {
      const next = Math.min(demoStep + 1, demoSteps.length - 1);
      setDemoStep(next);
      playSound(next >= demoSteps.length - 1 ? 'complete' : 'step');
    }, SPEED_MS[speed]);
    return () => window.clearTimeout(timer);
  }, [mode, autoPlay, demoStep, demoSteps.length, speed, playSound]);

  // Demo keyboard arrows
  useEffect(() => {
    if (mode !== 'demo') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableEventTarget(e)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setAutoPlay(false);
        if (demoStep < demoSteps.length - 1) {
          const next = demoStep + 1;
          setDemoStep(next);
          playSound(next >= demoSteps.length - 1 ? 'complete' : 'step');
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setAutoPlay(false);
        if (demoStep > 0) {
          setDemoStep(demoStep - 1);
          playSound('click');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, demoStep, demoSteps.length, playSound]);

  // On-screen Touch Keypad Wiring
  useEffect(() => {
    if (
      mode === 'sprint' &&
      !sprintSolved &&
      sprintProblem.kind !== 'whole-compare' &&
      sprintProblem.kind !== 'decimal-compare'
    ) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') handleSprintSubmitNumeric();
        else if (key === 'BACKSPACE') setSprintInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setSprintInput('');
        else if (key === '.') {
          if (sprintProblem.kind === 'tenths-hundredths-add') {
            setSprintInput((v) => (v.includes('.') ? v : v + '.'));
          }
        } else {
          setSprintInput((v) => (v.length < 7 ? v + key : v));
        }
      });
      return () => registerKeypadHandler(null);
    }

    if (mode === 'guided' && tab === 'place-value' && !guidedPvSolved) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') handleGuidedPvCheck();
        else if (key === 'BACKSPACE') setGuidedPvInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setGuidedPvInput('');
        else if (key !== '.') setGuidedPvInput((v) => (v.length < 7 ? v + key : v));
      });
      return () => registerKeypadHandler(null);
    }

    if (mode === 'guided' && tab === 'round-whole' && !guidedRndSolved) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') handleGuidedRoundCheck();
        else if (key === 'BACKSPACE') setGuidedRndInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setGuidedRndInput('');
        else if (key !== '.') setGuidedRndInput((v) => (v.length < 7 ? v + key : v));
      });
      return () => registerKeypadHandler(null);
    }

    if (mode === 'guided' && tab === 'decimals' && guidedDecMode === 'add' && !guidedDecSolved) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') {
          handleGuidedDecAddCheck();
          return;
        }
        const setter =
          guidedDecStep === 1 || guidedDecFocusField === 'dec'
            ? setGuidedDecInput
            : guidedDecFocusField === 'den'
              ? setGuidedDecDenInput
              : setGuidedDecNumInput;
        if (key === 'BACKSPACE') setter((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setter('');
        else if (key === '.') {
          if (guidedDecStep === 1 || guidedDecFocusField === 'dec') {
            setter((v) => (v.includes('.') ? v : v + '.'));
          }
        } else {
          setter((v) => (v.length < 5 ? v + key : v));
        }
      });
      return () => registerKeypadHandler(null);
    }

    registerKeypadHandler(null);
  }, [
    mode,
    tab,
    sprintSolved,
    sprintProblem.kind,
    guidedPvSolved,
    guidedRndSolved,
    guidedDecMode,
    guidedDecSolved,
    guidedDecStep,
    guidedDecFocusField,
    handleSprintSubmitNumeric,
    handleGuidedPvCheck,
    handleGuidedRoundCheck,
    handleGuidedDecAddCheck,
    registerKeypadHandler,
  ]);

  // Read-aloud text sync
  const activeSpeechText = useMemo(() => {
    if (mode === 'sprint') return sprintFeedback?.message ?? sprintProblem.prompt;
    if (mode === 'demo') {
      return currentDemoStep ? `${currentDemoStep.title}. ${currentDemoStep.narration}` : null;
    }
    if (mode === 'guided') {
      if (tab === 'place-value') {
        return guidedPvFeedback?.message ?? `Build the standard form for ${guidedTargetDecomp.expandedForm}.`;
      }
      if (tab === 'round-whole') {
        return (
          guidedRndFeedback?.message ??
          `Round ${guidedRoundRes.formatted} to the nearest ${formatWholeComma(guidedRoundRes.roundTo)}.`
        );
      }
      return (
        guidedDecFeedback?.message ??
        (guidedDecMode === 'add'
          ? `Add ${guidedDecSum.tenthsNum}/10 plus ${guidedDecSum.hundredthsNum}/100.`
          : `Compare ${guidedDecCmpRes.aRaw} and ${guidedDecCmpRes.bRaw}.`)
      );
    }
    if (tab === 'place-value') {
      return wholeMsg ?? `Exploring ${wholeDecomp.formatted}: ${wholeDecomp.wordForm}.`;
    }
    if (tab === 'round-whole') {
      return roundResult.explanation;
    }
    return tenthsSum.explanation;
  }, [
    mode,
    tab,
    sprintFeedback,
    sprintProblem,
    currentDemoStep,
    guidedPvFeedback,
    guidedTargetDecomp.expandedForm,
    guidedRndFeedback,
    guidedRoundRes,
    guidedDecFeedback,
    guidedDecMode,
    guidedDecSum,
    guidedDecCmpRes,
    wholeMsg,
    wholeDecomp,
    roundResult.explanation,
    tenthsSum.explanation,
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

  const handleModeChange = (nextMode: StudioMode) => {
    setMode(nextMode);
    setDemoStep(0);
    setAutoPlay(false);
    setGuidedPvFeedback(null);
    setGuidedRndFeedback(null);
    setGuidedDecFeedback(null);
    if (nextMode === 'sprint') {
      nextSprintProblem(tab);
      setSprintFilter(tab);
    }
    updateParams({ mode: nextMode });
  };

  const handleTabChange = (nextTab: G4Unit4Tab) => {
    playSound('click');
    setTab(nextTab);
    setDemoStep(0);
    setAutoPlay(false);
    setGuidedPvFeedback(null);
    setGuidedRndFeedback(null);
    setGuidedDecFeedback(null);
    if (mode === 'sprint') {
      setSprintFilter(nextTab);
      nextSprintProblem(nextTab);
    }
    updateParams({ tab: nextTab });
  };

  const handleApplyWholeDraft = () => {
    const p = parseWholeNumber(wholeDraft);
    if (!p.valid) {
      playSound('nudge');
      setWholeMsg(p.error ?? 'Enter a whole number up to 999,999.');
      setDemoCustomErr(p.error ?? 'Enter a whole number up to 999,999.');
      return;
    }
    playSound('click');
    setDemoCustomErr(null);
    selectWholeN(p.value);
  };

  const handleApplyRoundDraft = () => {
    const p = parseWholeNumber(roundDraft);
    if (!p.valid) {
      playSound('nudge');
      setDemoCustomErr(p.error ?? 'Enter a whole number up to 999,999.');
      return;
    }
    playSound('click');
    setDemoCustomErr(null);
    selectRoundProblem(p.value, roundTo);
  };

  const handleApplyDemoDecimals = () => {
    const tTrim = demoTenthsDraft.trim();
    const hTrim = demoHundredthsDraft.trim();
    if (!/^\d+$/.test(tTrim) || !/^\d+$/.test(hTrim)) {
      playSound('nudge');
      setDemoCustomErr('Enter whole numbers: 0–9 for tenths and 0–99 for hundredths.');
      return;
    }
    const t = Number.parseInt(tTrim, 10);
    const h = Number.parseInt(hTrim, 10);
    if (t < 0 || t > 9 || h < 0 || h > 99) {
      playSound('nudge');
      setDemoCustomErr('Keep tenths between 0 and 9, and hundredths between 0 and 99.');
      return;
    }
    playSound('click');
    setDemoCustomErr(null);
    setTenthsNum(t);
    setHundredthsNum(h);
    setDemoStep(0);
    setAutoPlay(false);
  };

  const handleApplyCompareDecimals = () => {
    const pa = parseHundredthsDecimal(decDraftA);
    const pb = parseHundredthsDecimal(decDraftB);
    if (!pa.valid || !pb.valid) {
      playSound('nudge');
      setDecErr(pa.error ?? pb.error ?? 'Enter decimals from 0.01 to 9.99.');
      return;
    }
    playSound('click');
    setDecErr(null);
    setDecA(pa.rawNormalized);
    setDecB(pb.rawNormalized);
    updateParams({ decA: pa.rawNormalized, decB: pb.rawNormalized });
  };

  const tabRef = useRef(tab);
  tabRef.current = tab;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const nextSprintProblemRef = useRef(nextSprintProblem);
  nextSprintProblemRef.current = nextSprintProblem;

  useEffect(() => {
    const nextTab = parseTab(params.tab);
    if (nextTab === tabRef.current) return;
    setTab(nextTab);
    setDemoStep(0);
    setAutoPlay(false);
    setGuidedPvFeedback(null);
    setGuidedRndFeedback(null);
    setGuidedDecFeedback(null);
    if (modeRef.current === 'sprint') {
      setSprintFilter(nextTab);
      nextSprintProblemRef.current(nextTab);
    }
  }, [params.tab]);

  const showStoryCard = !(
    (mode === 'guided' && tab === 'place-value' && !guidedPvSolved) ||
    (mode === 'sprint' && sprintProblem.kind === 'whole-build' && !sprintSolved)
  );

  const storySpec: WordProblemSpec = useMemo(() => {
    if (mode === 'sprint') {
      if (sprintProblem.kind === 'whole-build') {
        return { kind: 'g4-place-value-decimals', sub: 'place-value', value: sprintProblem.targetValue };
      }
      if (sprintProblem.kind === 'whole-compare') {
        return { kind: 'g4-place-value-decimals', sub: 'place-value', value: sprintProblem.a };
      }
      if (sprintProblem.kind === 'whole-times-ten') {
        return { kind: 'g4-place-value-decimals', sub: 'place-value', value: sprintProblem.base };
      }
      if (sprintProblem.kind === 'round-whole') {
        return {
          kind: 'g4-place-value-decimals',
          sub: 'round-whole',
          value: sprintProblem.value,
          roundTo: sprintProblem.roundTo,
        };
      }
      if (sprintProblem.kind === 'tenths-hundredths-add') {
        return {
          kind: 'g4-place-value-decimals',
          sub: 'decimals',
          tenthsOrA: String(sprintProblem.tenthsNum),
          hundredthsOrB: String(sprintProblem.hundredthsNum),
          decKind: 'add',
        };
      }
      return {
        kind: 'g4-place-value-decimals',
        sub: 'decimals',
        tenthsOrA: sprintProblem.a,
        hundredthsOrB: sprintProblem.b,
        decKind: 'compare',
      };
    }
    if (mode === 'guided') {
      if (tab === 'place-value') {
        return { kind: 'g4-place-value-decimals', sub: 'place-value', value: guidedTargetWhole };
      }
      if (tab === 'round-whole') {
        return {
          kind: 'g4-place-value-decimals',
          sub: 'round-whole',
          value: guidedRoundItem.value,
          roundTo: guidedRoundItem.roundTo,
        };
      }
      if (guidedDecMode === 'add') {
        return {
          kind: 'g4-place-value-decimals',
          sub: 'decimals',
          tenthsOrA: String(guidedDecPair[0]),
          hundredthsOrB: String(guidedDecPair[1]),
          decKind: 'add',
        };
      }
      return {
        kind: 'g4-place-value-decimals',
        sub: 'decimals',
        tenthsOrA: guidedDecCmpPair[0],
        hundredthsOrB: guidedDecCmpPair[1],
        decKind: 'compare',
      };
    }
    if (tab === 'place-value') {
      return { kind: 'g4-place-value-decimals', sub: 'place-value', value: wholeN };
    }
    if (tab === 'round-whole') {
      return {
        kind: 'g4-place-value-decimals',
        sub: 'round-whole',
        value: roundVal,
        roundTo,
      };
    }
    return {
      kind: 'g4-place-value-decimals',
      sub: 'decimals',
      tenthsOrA: String(tenthsNum),
      hundredthsOrB: String(hundredthsNum),
      decKind: 'add',
    };
  }, [
    mode,
    tab,
    sprintProblem,
    guidedTargetWhole,
    guidedRoundItem,
    guidedDecMode,
    guidedDecPair,
    guidedDecCmpPair,
    wholeN,
    roundVal,
    roundTo,
    tenthsNum,
    hundredthsNum,
  ]);

  return (
    <main className="mx-auto max-w-6xl px-3 py-4 sm:px-5 sm:py-6">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="role-indigo inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-wide">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Grade 4 · Unit 4 · 4.NBT.A / 4.NF.C
        </span>
        <span className="text-xs font-bold text-[var(--ink-soft)]">
          From Hundredths to Hundred Thousands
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
          title="Place Value, Rounding & Tenths/Hundredths"
          steps={[
            {
              label: '10× Shift & Zero Placeholders',
              detail: 'Each place left is 10 times as much. Always write 0 in empty columns (40,506 ≠ 4,506).',
              roleClass: 'role-indigo',
            },
            {
              label: 'Round Using Midpoint',
              detail: 'Check the digit one place right: 5 or more rounds UP, 4 or less rounds DOWN — keep all trailing zeros!',
              roleClass: 'role-amber',
            },
            {
              label: 'Tenths & Hundredths',
              detail: '1 tenth = 10 hundredths (0.4 = 0.40). Convert a/10 to (10×a)/100 before adding hundredths!',
              roleClass: 'role-emerald',
            },
          ]}
          commonMistake="Watch out for 0.38 > 0.4! On a 10×10 grid, 0.4 fills 40 squares (4/10 = 40/100), which is MORE than 38 squares (0.38)."
        />
        {showStoryCard && <StoryContextCard className="mb-3" problem={buildWordProblem(storySpec)} />}
      </div>

      <section className="studio-card min-w-0 rounded-3xl p-3 sm:p-5">
        {/* 3-Tab Sub-Switcher */}
        <div
          role="tablist"
          aria-label="Grade 4 Unit 4 topics"
          className="mb-4 grid grid-cols-3 gap-1 rounded-2xl border border-indigo-200/80 bg-[var(--surface-strip)] p-1 sm:flex sm:flex-wrap sm:gap-1.5"
        >
          {(
            [
              { id: 'place-value', label: 'Place Value to 100,000', short: '100,000' },
              { id: 'round-whole', label: 'Round Whole Numbers', short: 'Round' },
              { id: 'decimals', label: 'Tenths & Hundredths', short: 'Decimals' },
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
                className={`min-h-[44px] rounded-xl px-2 py-2 text-xs font-extrabold transition sm:px-4 sm:text-sm ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-[var(--ink-muted)] hover:bg-white hover:text-indigo-900'
                }`}
              >
                <span className="sm:hidden">{item.short}</span>
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* ==================== SPRINT MODE ==================== */}
        {mode === 'sprint' ? (
          <div>
            <SprintScoreboard
              stats={sprintStats}
              onReset={() => {
                playSound('click');
                setSprintStats(INITIAL_SPRINT_STATS);
                nextSprintProblem(sprintFilter);
              }}
            />

            <div className="mb-4 flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'mixed', label: 'All Topics' },
                  { id: 'place-value', label: '6-Place & Compare' },
                  { id: 'round-whole', label: 'Round Whole' },
                  { id: 'decimals', label: 'Tenths & Hundredths' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={sprintFilter === f.id}
                  onClick={() => {
                    playSound('click');
                    setSprintFilter(f.id);
                    nextSprintProblem(f.id);
                  }}
                  className={`min-h-[44px] rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition ${
                    sprintFilter === f.id
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="rounded-2xl border-2 border-indigo-200 bg-[#fafaff] p-4 sm:p-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="role-indigo rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-wide">
                  {sprintProblem.kind === 'whole-build'
                    ? 'Standard Form'
                    : sprintProblem.kind === 'whole-compare'
                      ? 'Compare Whole #'
                      : sprintProblem.kind === 'whole-times-ten'
                        ? '×10 / ÷10 Value'
                        : sprintProblem.kind === 'round-whole'
                          ? 'Round Whole #'
                          : sprintProblem.kind === 'tenths-hundredths-add'
                            ? 'Tenths + Hundredths'
                            : 'Compare Decimals'}
                </span>
                <SpeakButton text={sprintProblem.prompt} />
              </div>

              <h2 className="tabular-nums mb-4 text-lg font-black text-[var(--ink)] sm:text-2xl">
                {sprintProblem.prompt}
              </h2>

              {sprintProblem.kind === 'round-whole' && (
                <div className="mb-4">
                  <WholeRoundingLine
                    result={sprintProblem.roundingResult}
                    revealBounds
                    revealMidpoint
                    revealMarker
                    revealRounded={sprintSolved}
                    revealDecider
                  />
                </div>
              )}

              {sprintProblem.kind === 'tenths-hundredths-add' && sprintSolved && (
                <div className="mb-4 flex justify-center">
                  <HundredthsGridSvg
                    tenthsSquares={sprintProblem.sumResult.equivalentHundredths}
                    hundredthsSquares={sprintProblem.sumResult.hundredthsNum}
                    wholeBlocks={sprintProblem.sumResult.wholeUnits}
                    label={sprintProblem.sumResult.equationLabel}
                    compact
                  />
                </div>
              )}

              {sprintProblem.kind === 'decimal-compare' && sprintSolved && (
                <div className="mb-4 grid gap-4 sm:grid-cols-2">
                  <HundredthsGridSvg
                    tenthsSquares={Math.floor((sprintProblem.cmpResult.aScaled % 100) / 10) * 10}
                    hundredthsSquares={sprintProblem.cmpResult.aScaled % 10}
                    wholeBlocks={Math.floor(sprintProblem.cmpResult.aScaled / 100)}
                    label={`${sprintProblem.cmpResult.aRaw} (${sprintProblem.cmpResult.aScaled}/100)`}
                    compact
                  />
                  <HundredthsGridSvg
                    tenthsSquares={Math.floor((sprintProblem.cmpResult.bScaled % 100) / 10) * 10}
                    hundredthsSquares={sprintProblem.cmpResult.bScaled % 10}
                    wholeBlocks={Math.floor(sprintProblem.cmpResult.bScaled / 100)}
                    label={`${sprintProblem.cmpResult.bRaw} (${sprintProblem.cmpResult.bScaled}/100)`}
                    compact
                  />
                </div>
              )}

              {sprintProblem.kind === 'whole-compare' || sprintProblem.kind === 'decimal-compare' ? (
                <div className="mb-4 flex flex-wrap items-center gap-3">
                  {(['<', '=', '>'] as const).map((sym) => (
                    <button
                      key={sym}
                      type="button"
                      disabled={sprintSolved}
                      onClick={() => handleSprintCompareChoice(sym)}
                      className="min-h-[52px] min-w-[64px] rounded-2xl border-2 border-indigo-300 bg-white px-5 py-2 text-2xl font-black text-indigo-900 shadow-xs transition hover:bg-indigo-50 disabled:opacity-55"
                    >
                      {sym}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="mb-4 flex flex-wrap items-center gap-2.5">
                  <input
                    type="text"
                    inputMode={sprintProblem.kind === 'tenths-hundredths-add' ? 'decimal' : 'numeric'}
                    value={sprintInput}
                    disabled={sprintSolved}
                    onChange={(e) => setSprintInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSprintSubmitNumeric();
                    }}
                    aria-label="Enter your answer"
                    placeholder={sprintProblem.kind === 'tenths-hundredths-add' ? 'e.g. 0.57' : 'Type number...'}
                    className="tabular-nums h-12 w-44 rounded-xl border-2 border-indigo-300 bg-white px-3 text-center text-lg font-black text-[var(--ink)]"
                  />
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
                  className={`animate-step-pop mb-4 flex items-start justify-between gap-2.5 rounded-2xl border-2 p-3.5 text-sm font-bold ${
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

              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  nextSprintProblem(sprintFilter);
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-[1.5px] border-indigo-300 bg-white px-4 py-2 text-sm font-extrabold text-indigo-900 transition hover:bg-indigo-50"
              >
                <Dices className="h-4 w-4" aria-hidden="true" />
                <span>{sprintSolved ? 'Next Problem' : 'Skip / New'}</span>
              </button>
            </div>
          </div>
        ) : mode === 'demo' ? (
          /* ==================== DEMO MODE ==================== */
          <div className="space-y-4">
            {/* Presets & Custom Loader */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                  Presets:
                </span>
                {tab === 'place-value' &&
                  WHOLE_PRESETS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setDemoCustomErr(null);
                        selectWholeN(n);
                      }}
                      className={`tabular-nums min-h-[44px] rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition ${
                        wholeN === n
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400'
                      }`}
                    >
                      {formatWholeComma(n)}
                    </button>
                  ))}
                {tab === 'round-whole' &&
                  ROUND_PRESETS.map((item) => (
                    <button
                      key={`${item.value}-${item.roundTo}`}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setDemoCustomErr(null);
                        selectRoundProblem(item.value, item.roundTo);
                      }}
                      className={`tabular-nums min-h-[44px] rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition ${
                        roundVal === item.value && roundTo === item.roundTo
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400'
                      }`}
                    >
                      {formatWholeComma(item.value)} → {formatWholeComma(item.roundTo)}
                    </button>
                  ))}
                {tab === 'decimals' &&
                  (
                    [
                      [3, 27],
                      [4, 15],
                      [6, 8],
                      [7, 45],
                    ] as Array<[number, number]>
                  ).map(([t, h]) => (
                    <button
                      key={`${t}-${h}`}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setDemoCustomErr(null);
                        setTenthsNum(t);
                        setHundredthsNum(h);
                        setDemoTenthsDraft(String(t));
                        setDemoHundredthsDraft(String(h));
                        setDemoStep(0);
                        setAutoPlay(false);
                      }}
                      className={`tabular-nums min-h-[44px] rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition ${
                        tenthsNum === t && hundredthsNum === h
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400'
                      }`}
                    >
                      {t}/10 + {h}/100
                    </button>
                  ))}
              </div>

              {/* Custom Demo Loader */}
              {tab === 'place-value' && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={wholeDraft}
                    onChange={(e) => setWholeDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleApplyWholeDraft();
                    }}
                    aria-label="Custom whole number for demo"
                    placeholder="0–999999"
                    className="tabular-nums h-11 w-28 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-center text-sm font-black"
                  />
                  <button
                    type="button"
                    onClick={handleApplyWholeDraft}
                    className="min-h-[44px] rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-indigo-700"
                  >
                    Load
                  </button>
                </div>
              )}

              {tab === 'round-whole' && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={roundDraft}
                    onChange={(e) => setRoundDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleApplyRoundDraft();
                    }}
                    aria-label="Custom number to round in demo"
                    placeholder="0–999999"
                    className="tabular-nums h-11 w-28 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 text-center text-sm font-black"
                  />
                  <button
                    type="button"
                    onClick={handleApplyRoundDraft}
                    className="min-h-[44px] rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-indigo-700"
                  >
                    Load
                  </button>
                </div>
              )}

              {tab === 'decimals' && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={demoTenthsDraft}
                    onChange={(e) => setDemoTenthsDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleApplyDemoDecimals();
                    }}
                    aria-label="Custom tenths numerator (0 to 9)"
                    className="tabular-nums h-11 w-14 rounded-xl border border-[var(--border-warm)] bg-white px-2 text-center text-sm font-black"
                  />
                  <span className="text-xs font-black text-[var(--ink-soft)]">/10 +</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={demoHundredthsDraft}
                    onChange={(e) => setDemoHundredthsDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleApplyDemoDecimals();
                    }}
                    aria-label="Custom hundredths numerator (0 to 99)"
                    className="tabular-nums h-11 w-16 rounded-xl border border-[var(--border-warm)] bg-white px-2 text-center text-sm font-black"
                  />
                  <span className="text-xs font-black text-[var(--ink-soft)]">/100</span>
                  <button
                    type="button"
                    onClick={handleApplyDemoDecimals}
                    className="min-h-[44px] rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-indigo-700"
                  >
                    Load
                  </button>
                </div>
              )}
            </div>

            {demoCustomErr && (
              <div role="status" aria-live="polite" className="role-rose rounded-xl border px-3 py-2 text-xs font-bold">
                {demoCustomErr}
              </div>
            )}

            {/* Narration Banner */}
            <div className="role-indigo rounded-2xl border-2 p-3.5 sm:p-4">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <div className="tabular-nums text-xs font-black uppercase tracking-wide text-indigo-800">
                  Step {currentDemoStep.stepNumber} of {demoSteps.length} · {currentDemoStep.title}
                </div>
                <SpeakButton text={`${currentDemoStep.title}. ${currentDemoStep.narration}`} />
              </div>
              <p className="text-sm font-bold leading-snug text-indigo-950 sm:text-base">
                {currentDemoStep.narration}
              </p>
            </div>

            {/* Demo Visual Stage */}
            <div className="rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 sm:p-5">
              {tab === 'place-value' && (
                <SixPlaceChart
                  value={
                    currentDemoStep.shiftDir
                      ? shiftWholeByTen(wholeN, currentDemoStep.shiftDir).result
                      : wholeN
                  }
                  highlightPlace={currentDemoStep.highlightPlace}
                  shiftDirection={currentDemoStep.shiftDir}
                  showForms={Boolean(currentDemoStep.showExpanded)}
                />
              )}

              {tab === 'round-whole' && (
                <WholeRoundingLine
                  result={roundResult}
                  revealBounds={Boolean(currentDemoStep.revealBounds)}
                  revealMidpoint={Boolean(currentDemoStep.revealMidpoint)}
                  revealMarker={Boolean(currentDemoStep.revealMarker)}
                  revealRounded={Boolean(currentDemoStep.revealRounded)}
                />
              )}

              {tab === 'decimals' && (
                <div className="flex flex-col items-center gap-4">
                  <HundredthsGridSvg
                    tenthsSquares={
                      currentDemoStep.showHundredthsAdded && tenthsSum.wholeUnits > 0
                        ? Math.floor(tenthsSum.gridHundredths / 10) * 10
                        : currentDemoStep.showTenthsConverted
                          ? tenthsSum.equivalentHundredths
                          : 0
                    }
                    hundredthsSquares={
                      currentDemoStep.showHundredthsAdded
                        ? tenthsSum.wholeUnits > 0
                          ? tenthsSum.gridHundredths % 10
                          : tenthsSum.hundredthsNum
                        : 0
                    }
                    wholeBlocks={currentDemoStep.showHundredthsAdded ? tenthsSum.wholeUnits : 0}
                    label={
                      currentDemoStep.showDecimalResult
                        ? tenthsSum.equationLabel
                        : `${tenthsSum.tenthsNum}/10 + ${tenthsSum.hundredthsNum}/100`
                    }
                  />
                </div>
              )}
            </div>

            {/* Demo Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={demoStep === 0}
                  onClick={() => {
                    playSound('click');
                    setAutoPlay(false);
                    setDemoStep((s) => Math.max(0, s - 1));
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2 text-xs font-extrabold text-[var(--ink)] disabled:opacity-40"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={demoStep >= demoSteps.length - 1}
                  onClick={() => {
                    setAutoPlay(false);
                    if (demoStep < demoSteps.length - 1) {
                      const next = demoStep + 1;
                      setDemoStep(next);
                      playSound(next >= demoSteps.length - 1 ? 'complete' : 'step');
                    }
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-extrabold text-white disabled:opacity-40"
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
                    setAutoPlay(false);
                    setDemoStep(0);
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
                      className={`min-h-[44px] rounded-lg px-2.5 py-1 text-xs font-extrabold capitalize transition ${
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
                <span className="hidden text-[11px] font-semibold text-[var(--ink-soft)] md:inline">
                  Keys: ← →
                </span>
              </div>
            </div>
          </div>
        ) : tab === 'place-value' ? (
          /* ==================== TAB 1: PLACE VALUE TO 100,000 ==================== */
          mode === 'guided' ? (
            <div className="space-y-4">
              <div className="role-indigo flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3.5 text-sm font-bold">
                <span>
                  Challenge: Build the standard form from expanded form! Watch out for empty places that need a{' '}
                  <strong className="font-black">0</strong>.
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={guidedPvSolved}
                    onClick={handleGuidedPvHint}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-indigo-400 bg-white px-3.5 py-1.5 text-xs font-extrabold text-indigo-900 disabled:opacity-45"
                  >
                    <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                    Show Step
                  </button>
                  <SpeakButton text={`Write the standard form for ${guidedTargetDecomp.expandedForm}.`} />
                </div>
              </div>

              <div className="rounded-2xl border-2 border-indigo-200 bg-[#fafaff] p-4 sm:p-5">
                <div className="mb-3 text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                  Expanded &amp; Word Form
                </div>
                <div className="tabular-nums text-lg font-black text-[var(--ink)] sm:text-2xl">
                  {guidedTargetDecomp.expandedForm}
                </div>
                <div className="mt-1 text-sm font-bold capitalize text-[var(--ink-muted)]">
                  “{guidedTargetDecomp.wordForm}”
                </div>

                <div className="mt-4">
                  <SixPlaceChart value={guidedTargetWhole} showForms={false} hideDigits={!guidedPvSolved} />
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={guidedPvInput}
                    disabled={guidedPvSolved}
                    onChange={(e) => setGuidedPvInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleGuidedPvCheck();
                    }}
                    aria-label="Enter standard form whole number"
                    placeholder="e.g. 40506"
                    className="tabular-nums h-12 w-44 rounded-xl border-2 border-indigo-300 bg-white px-3 text-center text-lg font-black text-[var(--ink)]"
                  />
                  <button
                    type="button"
                    disabled={guidedPvSolved || !guidedPvInput.trim()}
                    onClick={handleGuidedPvCheck}
                    className="min-h-[48px] rounded-xl bg-indigo-600 px-5 py-2 text-sm font-black text-white hover:bg-indigo-700 disabled:opacity-45"
                  >
                    Check Number
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setGuidedBuildIdx((i) => (i + 1) % GUIDED_BUILD_POOL.length);
                      setGuidedPvInput('');
                      setGuidedPvFeedback(null);
                      setGuidedPvSolved(false);
                    }}
                    className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-indigo-300 bg-white px-4 py-2 text-xs font-extrabold text-indigo-900"
                  >
                    <Dices className="h-4 w-4" aria-hidden="true" />
                    New Number
                  </button>
                </div>

                {guidedPvFeedback && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`animate-step-pop mt-3 flex items-start justify-between gap-2 rounded-2xl border-2 p-3 text-sm font-bold ${
                      guidedPvFeedback.tone === 'success'
                        ? 'role-emerald'
                        : guidedPvFeedback.tone === 'info'
                          ? 'role-indigo'
                          : 'role-rose'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {guidedPvFeedback.tone === 'info' ? (
                        <Lightbulb className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                      )}
                      <span>{guidedPvFeedback.message}</span>
                    </div>
                    <SpeakButton text={guidedPvFeedback.message} />
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Explore Tab 1 */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                    Presets:
                  </span>
                  {WHOLE_PRESETS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        selectWholeN(n);
                      }}
                      className={`tabular-nums min-h-[44px] rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition ${
                        wholeN === n
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400'
                      }`}
                    >
                      {formatWholeComma(n)}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={wholeDraft}
                    onChange={(e) => setWholeDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleApplyWholeDraft();
                    }}
                    aria-label="Whole number up to 999,999"
                    className="tabular-nums h-11 w-32 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-center text-sm font-black"
                  />
                  <button
                    type="button"
                    onClick={handleApplyWholeDraft}
                    className="min-h-[44px] rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-indigo-700"
                  >
                    Show
                  </button>
                  <button
                    type="button"
                    onClick={() => handleShiftWhole('div10')}
                    className="min-h-[44px] rounded-xl border border-indigo-300 bg-white px-3 py-2 text-xs font-extrabold text-indigo-900 hover:bg-indigo-50"
                  >
                    ÷ 10
                  </button>
                  <button
                    type="button"
                    disabled={wholeN >= 100_000}
                    onClick={() => handleShiftWhole('mul10')}
                    title={wholeN >= 100_000 ? 'HTh is already filled (max 999,999)' : 'Multiply by 10'}
                    className="role-amber min-h-[44px] rounded-xl border px-3 py-2 text-xs font-extrabold hover:brightness-95 disabled:opacity-45"
                  >
                    × 10
                  </button>
                </div>
              </div>

              {wholeN >= 100_000 && (
                <div className="role-amber rounded-xl border px-3 py-2 text-xs font-bold">
                  Boundary Guard: Hundred Thousands (HTh) is filled, so × 10 is paused to stay within the 6-column HTh–O chart.
                </div>
              )}

              {wholeMsg && (
                <div role="status" aria-live="polite" className="role-indigo rounded-xl border px-3.5 py-2 text-xs font-bold sm:text-sm">
                  {wholeMsg}
                </div>
              )}

              <SixPlaceChart
                value={wholeN}
                shiftDirection={shiftDir}
                interactive
                onStepDigit={handleStepDigit}
              />

              {/* Compare Two 5–6 Digit Numbers */}
              <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/60 p-3.5 sm:p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-black text-[var(--ink)]">
                    Compare Two 5–6 Digit Numbers
                  </h3>
                  <span className="role-emerald tabular-nums rounded-full border px-3 py-1 text-xs font-black">
                    {wholeCompare.aFormatted} {wholeCompare.relation} {wholeCompare.bFormatted}
                  </span>
                </div>
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={cmpWholeDraftA}
                    onChange={(e) => setCmpWholeDraftA(e.target.value)}
                    aria-label="First number to compare"
                    className="tabular-nums h-11 w-32 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-center text-sm font-black"
                  />
                  <span className="text-sm font-black text-[var(--ink-soft)]">vs</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={cmpWholeDraftB}
                    onChange={(e) => setCmpWholeDraftB(e.target.value)}
                    aria-label="Second number to compare"
                    className="tabular-nums h-11 w-32 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-center text-sm font-black"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const pa = parseWholeNumber(cmpWholeDraftA);
                      const pb = parseWholeNumber(cmpWholeDraftB);
                      if (pa.valid && pb.valid) {
                        playSound('click');
                        setCmpWholeA(pa.value);
                        setCmpWholeB(pb.value);
                      } else {
                        playSound('nudge');
                      }
                    }}
                    className="min-h-[44px] rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-indigo-700"
                  >
                    Compare
                  </button>
                </div>
                <SixPlaceChart
                  value={cmpWholeA}
                  compareValue={cmpWholeB}
                  compareDecidingPlace={wholeCompare.decidingPlace}
                  showForms={false}
                />
                <p className="mt-2.5 text-xs font-bold text-[var(--ink-muted)] sm:text-sm">
                  {wholeCompare.explanation}
                </p>
              </div>
            </div>
          )
        ) : tab === 'round-whole' ? (
          /* ==================== TAB 2: ROUND WHOLE NUMBERS ==================== */
          mode === 'guided' ? (
            <div className="space-y-4">
              <div className="role-indigo flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3.5 text-sm font-bold">
                <span>
                  {guidedRndStep === 0
                    ? `Step 1: Identify the decider digit (${guidedRoundRes.deciderPlaceLabel} place) in ${guidedRoundRes.formatted}.`
                    : `Step 2: Round ${guidedRoundRes.formatted} to the nearest ${formatWholeComma(guidedRoundRes.roundTo)} (keep trailing zeros!).`}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={guidedRndSolved}
                    onClick={handleGuidedRoundHint}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-indigo-400 bg-white px-3.5 py-1.5 text-xs font-extrabold text-indigo-900 disabled:opacity-45"
                  >
                    <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                    Show Step
                  </button>
                  <SpeakButton
                    text={`Round ${guidedRoundRes.formatted} to the nearest ${formatWholeComma(guidedRoundRes.roundTo)}.`}
                  />
                </div>
              </div>

              <div className="rounded-2xl border-2 border-indigo-200 bg-[#fafaff] p-4 sm:p-5">
                <WholeRoundingLine
                  result={guidedRoundRes}
                  revealBounds
                  revealMidpoint
                  revealMarker={guidedRndStep === 1 || guidedRndSolved}
                  revealRounded={guidedRndSolved}
                  revealDecider={guidedRndStep === 1 || guidedRndSolved}
                />

                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <input
                    ref={guidedRndInputRef}
                    type="text"
                    inputMode="numeric"
                    value={guidedRndInput}
                    disabled={guidedRndSolved}
                    onChange={(e) => setGuidedRndInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleGuidedRoundCheck();
                    }}
                    aria-label={guidedRndStep === 0 ? 'Enter decider digit' : 'Enter rounded whole number'}
                    placeholder={guidedRndStep === 0 ? '1 digit' : 'e.g. 47000'}
                    className="tabular-nums h-12 w-44 rounded-xl border-2 border-indigo-300 bg-white px-3 text-center text-lg font-black text-[var(--ink)]"
                  />
                  <button
                    type="button"
                    disabled={guidedRndSolved || !guidedRndInput.trim()}
                    onClick={handleGuidedRoundCheck}
                    className="min-h-[48px] rounded-xl bg-indigo-600 px-5 py-2 text-sm font-black text-white hover:bg-indigo-700 disabled:opacity-45"
                  >
                    {guidedRndStep === 0 ? 'Check Step' : 'Check Answer'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setGuidedRndIdx((i) => (i + 1) % GUIDED_ROUND_POOL.length);
                      setGuidedRndStep(0);
                      setGuidedRndInput('');
                      setGuidedRndFeedback(null);
                      setGuidedRndSolved(false);
                    }}
                    className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-indigo-300 bg-white px-4 py-2 text-xs font-extrabold text-indigo-900"
                  >
                    <Dices className="h-4 w-4" aria-hidden="true" />
                    New Problem
                  </button>
                </div>

                {guidedRndFeedback && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`animate-step-pop mt-3 flex items-start justify-between gap-2 rounded-2xl border-2 p-3 text-sm font-bold ${
                      guidedRndFeedback.tone === 'success'
                        ? 'role-emerald'
                        : guidedRndFeedback.tone === 'info'
                          ? 'role-indigo'
                          : 'role-rose'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {guidedRndFeedback.tone === 'info' ? (
                        <Lightbulb className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                      )}
                      <span>{guidedRndFeedback.message}</span>
                    </div>
                    <SpeakButton text={guidedRndFeedback.message} />
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Explore Tab 2 */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                    Round To:
                  </span>
                  {ROUND_PLACES.map((pl) => (
                    <button
                      key={pl}
                      type="button"
                      aria-pressed={roundTo === pl}
                      onClick={() => {
                        playSound('click');
                        selectRoundProblem(roundVal, pl);
                      }}
                      className={`tabular-nums min-h-[44px] rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition ${
                        roundTo === pl
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:border-indigo-400'
                      }`}
                    >
                      {formatWholeComma(pl)}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={roundDraft}
                    onChange={(e) => setRoundDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleApplyRoundDraft();
                    }}
                    aria-label="Whole number to round"
                    className="tabular-nums h-11 w-32 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-center text-sm font-black"
                  />
                  <button
                    type="button"
                    onClick={handleApplyRoundDraft}
                    className="min-h-[44px] rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-indigo-700"
                  >
                    Round
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                  Try:
                </span>
                {ROUND_PRESETS.map((item) => (
                  <button
                    key={`${item.value}-${item.roundTo}`}
                    type="button"
                    onClick={() => {
                      playSound('click');
                      selectRoundProblem(item.value, item.roundTo);
                    }}
                    className="tabular-nums min-h-[44px] rounded-full border border-[var(--border-warm)] bg-white px-3.5 py-1.5 text-xs font-bold text-[var(--ink-muted)] hover:border-indigo-400"
                  >
                    {formatWholeComma(item.value)} → {formatWholeComma(item.roundTo)}
                  </button>
                ))}
              </div>

              <div className="rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 sm:p-5">
                <WholeRoundingLine result={roundResult} />
                <div className="role-emerald mt-3 rounded-xl border px-4 py-2.5 text-center text-xs font-bold sm:text-sm">
                  {roundResult.explanation}
                </div>
              </div>
            </div>
          )
        ) : /* ==================== TAB 3: TENTHS & HUNDREDTHS ==================== */
        mode === 'guided' ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-pressed={guidedDecMode === 'add'}
                  onClick={() => {
                    playSound('click');
                    setGuidedDecMode('add');
                    setGuidedDecStep(0);
                    setGuidedDecFeedback(null);
                    setGuidedDecSolved(false);
                  }}
                  className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-xs font-extrabold ${
                    guidedDecMode === 'add'
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                  }`}
                >
                  Add Tenths + Hundredths
                </button>
                <button
                  type="button"
                  aria-pressed={guidedDecMode === 'compare'}
                  onClick={() => {
                    playSound('click');
                    setGuidedDecMode('compare');
                    setGuidedDecFeedback(null);
                    setGuidedDecSolved(false);
                  }}
                  className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-xs font-extrabold ${
                    guidedDecMode === 'compare'
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)]'
                  }`}
                >
                  Compare Decimals
                </button>
              </div>
              <button
                type="button"
                disabled={guidedDecSolved}
                onClick={handleGuidedDecHint}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-indigo-400 bg-white px-3.5 py-1.5 text-xs font-extrabold text-indigo-900 disabled:opacity-45"
              >
                <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                Show Step
              </button>
            </div>

            {guidedDecMode === 'add' ? (
              <div className="rounded-2xl border-2 border-indigo-200 bg-[#fafaff] p-4 sm:p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="tabular-nums text-lg font-black text-[var(--ink)] sm:text-xl">
                    Add {guidedDecSum.tenthsNum}/10 + {guidedDecSum.hundredthsNum}/100
                  </h2>
                  <SpeakButton text={`Add ${guidedDecSum.tenthsNum}/10 plus ${guidedDecSum.hundredthsNum}/100.`} />
                </div>

                <div className="grid items-center gap-4 md:grid-cols-2">
                  <HundredthsGridSvg
                    tenthsSquares={guidedDecSum.equivalentHundredths}
                    hundredthsSquares={guidedDecSum.hundredthsNum}
                    wholeBlocks={guidedDecSum.wholeUnits}
                    label={`${guidedDecSum.tenthsNum}/10 (Amber) + ${guidedDecSum.hundredthsNum}/100 (Emerald)`}
                  />

                  <div className="space-y-3">
                    {guidedDecStep === 0 ? (
                      <div className="space-y-2">
                        <p className="text-xs font-bold text-[var(--ink-muted)] sm:text-sm">
                          Step 1: Convert {guidedDecSum.tenthsNum}/10 to hundredths, then add! Enter the combined fraction:
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            value={guidedDecNumInput}
                            onFocus={() => setGuidedDecFocusField('num')}
                            onChange={(e) => setGuidedDecNumInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleGuidedDecAddCheck();
                            }}
                            aria-label="Fraction numerator"
                            placeholder="num"
                            className="tabular-nums h-12 w-24 rounded-xl border-2 border-indigo-300 bg-white px-2 text-center text-lg font-black"
                          />
                          <span className="text-xl font-black text-[var(--ink-soft)]">/</span>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={guidedDecDenInput}
                            onFocus={() => setGuidedDecFocusField('den')}
                            onChange={(e) => setGuidedDecDenInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleGuidedDecAddCheck();
                            }}
                            aria-label="Fraction denominator"
                            placeholder="100"
                            className="tabular-nums h-12 w-24 rounded-xl border-2 border-indigo-300 bg-white px-2 text-center text-lg font-black"
                          />
                          <button
                            type="button"
                            onClick={handleGuidedDecAddCheck}
                            className="min-h-[48px] rounded-xl bg-indigo-600 px-4 py-2 text-sm font-black text-white hover:bg-indigo-700"
                          >
                            Check Step
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <p className="text-xs font-bold text-[var(--ink-muted)] sm:text-sm">
                          Step 2: Write {guidedDecSum.fractionStr} as a decimal:
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            inputMode="decimal"
                            value={guidedDecInput}
                            disabled={guidedDecSolved}
                            onFocus={() => setGuidedDecFocusField('dec')}
                            onChange={(e) => setGuidedDecInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleGuidedDecAddCheck();
                            }}
                            aria-label="Decimal answer"
                            placeholder="0.xx"
                            className="tabular-nums h-12 w-32 rounded-xl border-2 border-indigo-300 bg-white px-3 text-center text-lg font-black"
                          />
                          <button
                            type="button"
                            disabled={guidedDecSolved}
                            onClick={handleGuidedDecAddCheck}
                            className="min-h-[48px] rounded-xl bg-indigo-600 px-4 py-2 text-sm font-black text-white hover:bg-indigo-700 disabled:opacity-45"
                          >
                            Check Answer
                          </button>
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setGuidedDecIdx((i) => i + 1);
                        setGuidedDecStep(0);
                        setGuidedDecNumInput('');
                        setGuidedDecDenInput('100');
                        setGuidedDecInput('');
                        setGuidedDecFocusField('num');
                        setGuidedDecFeedback(null);
                        setGuidedDecSolved(false);
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-indigo-300 bg-white px-4 py-2 text-xs font-extrabold text-indigo-900"
                    >
                      <Dices className="h-4 w-4" aria-hidden="true" />
                      New Problem
                    </button>
                  </div>
                </div>

                {guidedDecFeedback && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`animate-step-pop mt-4 flex items-start justify-between gap-2 rounded-2xl border-2 p-3 text-sm font-bold ${
                      guidedDecFeedback.tone === 'success'
                        ? 'role-emerald'
                        : guidedDecFeedback.tone === 'info'
                          ? 'role-indigo'
                          : 'role-rose'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {guidedDecFeedback.tone === 'info' ? (
                        <Lightbulb className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                      )}
                      <span>{guidedDecFeedback.message}</span>
                    </div>
                    <SpeakButton text={guidedDecFeedback.message} />
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-indigo-200 bg-[#fafaff] p-4 sm:p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="tabular-nums text-lg font-black text-[var(--ink)] sm:text-xl">
                    Compare {guidedDecCmpRes.aRaw} and {guidedDecCmpRes.bRaw}
                  </h2>
                  <SpeakButton text={`Compare ${guidedDecCmpRes.aRaw} and ${guidedDecCmpRes.bRaw}.`} />
                </div>

                <div className="mb-4 grid gap-4 sm:grid-cols-2">
                  <HundredthsGridSvg
                    tenthsSquares={Math.floor((guidedDecCmpRes.aScaled % 100) / 10) * 10}
                    hundredthsSquares={guidedDecCmpRes.aScaled % 10}
                    wholeBlocks={Math.floor(guidedDecCmpRes.aScaled / 100)}
                    label={
                      guidedDecSolved
                        ? `${guidedDecCmpRes.aRaw} (${guidedDecCmpRes.aScaled} hundredths)`
                        : guidedDecCmpRes.aRaw
                    }
                    compact
                  />
                  <HundredthsGridSvg
                    tenthsSquares={Math.floor((guidedDecCmpRes.bScaled % 100) / 10) * 10}
                    hundredthsSquares={guidedDecCmpRes.bScaled % 10}
                    wholeBlocks={Math.floor(guidedDecCmpRes.bScaled / 100)}
                    label={
                      guidedDecSolved
                        ? `${guidedDecCmpRes.bRaw} (${guidedDecCmpRes.bScaled} hundredths)`
                        : guidedDecCmpRes.bRaw
                    }
                    compact
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {(['<', '=', '>'] as const).map((sym) => (
                    <button
                      key={sym}
                      type="button"
                      disabled={guidedDecSolved}
                      onClick={() => handleGuidedDecComparePick(sym)}
                      className="min-h-[48px] min-w-[60px] rounded-2xl border-2 border-indigo-300 bg-white px-5 py-2 text-xl font-black text-indigo-900 hover:bg-indigo-50 disabled:opacity-55"
                    >
                      {sym}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setGuidedDecIdx((i) => i + 1);
                      setGuidedDecFeedback(null);
                      setGuidedDecSolved(false);
                    }}
                    className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-indigo-300 bg-white px-4 py-2 text-xs font-extrabold text-indigo-900"
                  >
                    <Dices className="h-4 w-4" aria-hidden="true" />
                    New Pair
                  </button>
                </div>

                {guidedDecFeedback && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`animate-step-pop mt-4 flex items-start justify-between gap-2 rounded-2xl border-2 p-3 text-sm font-bold ${
                      guidedDecFeedback.tone === 'success'
                        ? 'role-emerald'
                        : guidedDecFeedback.tone === 'info'
                          ? 'role-indigo'
                          : 'role-rose'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {guidedDecFeedback.tone === 'info' ? (
                        <Lightbulb className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                      )}
                      <span>{guidedDecFeedback.message}</span>
                    </div>
                    <SpeakButton text={guidedDecFeedback.message} />
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          /* Explore Tab 3: Interactive 10x10 Hundredths Grid + Decimal Comparison */
          <div className="space-y-5">
            <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
              <div className="rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 sm:p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-black text-[var(--ink)] sm:text-base">
                    Interactive 10×10 Hundredths Grid
                  </h2>
                  <span className="role-emerald tabular-nums rounded-full border px-3 py-1 text-xs font-black">
                    {tenthsSum.fractionStr} = {tenthsSum.decimalStr}
                  </span>
                </div>

                <div className="flex justify-center">
                  <HundredthsGridSvg
                    tenthsSquares={
                      tenthsSum.wholeUnits > 0
                        ? Math.floor(tenthsSum.gridHundredths / 10) * 10
                        : tenthsSum.equivalentHundredths
                    }
                    hundredthsSquares={
                      tenthsSum.wholeUnits > 0
                        ? tenthsSum.gridHundredths % 10
                        : Math.min(100 - tenthsSum.equivalentHundredths, tenthsSum.hundredthsNum)
                    }
                    wholeBlocks={tenthsSum.wholeUnits}
                    label={tenthsSum.equationLabel}
                    onToggleSquare={handleGridSquareToggle}
                  />
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setTenthsNum((t) => Math.min(9, t + 1));
                    }}
                    className="role-amber inline-flex min-h-[44px] items-center gap-1 rounded-xl border px-3 py-2 text-xs font-extrabold"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add 1 Tenth (10 sq)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setHundredthsNum((h) => Math.min(99, h + 1));
                    }}
                    className="role-emerald inline-flex min-h-[44px] items-center gap-1 rounded-xl border px-3 py-2 text-xs font-extrabold"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add 1 Hundredth
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setTenthsNum(0);
                      setHundredthsNum(0);
                    }}
                    className="min-h-[44px] rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3 py-2 text-xs font-extrabold text-[var(--ink-muted)]"
                  >
                    Clear
                  </button>
                </div>
              </div>

              <div className="space-y-4 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/60 p-3.5 sm:p-4">
                <h3 className="text-sm font-black text-[var(--ink)]">
                  Adjust Tenths &amp; Hundredths
                </h3>
                <label className="block rounded-xl border border-[var(--border-warm)] bg-white p-3">
                  <div className="mb-1 flex items-center justify-between text-xs font-extrabold">
                    <span>Tenths (a/10)</span>
                    <span className="tabular-nums text-amber-800">
                      {tenthsNum}/10 = {tenthsNum * 10}/100
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={9}
                    value={tenthsNum}
                    aria-label="Tenths numerator"
                    onChange={(e) => setTenthsNum(Number.parseInt(e.target.value, 10))}
                    className="w-full accent-indigo-600"
                  />
                </label>

                <label className="block rounded-xl border border-[var(--border-warm)] bg-white p-3">
                  <div className="mb-1 flex items-center justify-between text-xs font-extrabold">
                    <span>Hundredths (b/100)</span>
                    <span className="tabular-nums text-emerald-800">{hundredthsNum}/100</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={99}
                    value={hundredthsNum}
                    aria-label="Hundredths numerator"
                    onChange={(e) => setHundredthsNum(Number.parseInt(e.target.value, 10))}
                    className="w-full accent-indigo-600"
                  />
                </label>

                <div className="role-indigo rounded-xl border p-3 text-xs font-bold leading-snug sm:text-sm">
                  {tenthsSum.explanation}
                </div>
              </div>
            </div>

            {/* Decimal Comparison Panel */}
            <div className="rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-black text-[var(--ink)] sm:text-base">
                  Compare Decimals Visually (0.01 – 9.99)
                </h3>
                <span className="role-emerald tabular-nums rounded-full border px-3 py-1 text-xs font-black">
                  {decCompare.aRaw} {decCompare.relation} {decCompare.bRaw}
                </span>
              </div>

              <div className="mb-3 flex flex-wrap items-center gap-1.5">
                {DECIMAL_PAIR_PRESETS.map(([a, b]) => (
                  <button
                    key={`${a}-${b}`}
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setDecA(a);
                      setDecB(b);
                      setDecDraftA(a);
                      setDecDraftB(b);
                      setDecErr(null);
                      updateParams({ decA: a, decB: b });
                    }}
                    className={`tabular-nums min-h-[44px] rounded-full border px-3.5 py-1.5 text-xs font-extrabold ${
                      decA === a && decB === b
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-[var(--border-warm)] bg-[var(--surface-strip)] text-[var(--ink-muted)]'
                    }`}
                  >
                    {a} vs {b}
                  </button>
                ))}
              </div>

              <div className="mb-4 flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  inputMode="decimal"
                  value={decDraftA}
                  onChange={(e) => setDecDraftA(e.target.value)}
                  aria-label="First decimal to compare"
                  className="tabular-nums h-11 w-24 rounded-xl border border-[var(--border-warm)] bg-white px-2 text-center text-sm font-black"
                />
                <span className="text-xs font-black text-[var(--ink-soft)]">vs</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={decDraftB}
                  onChange={(e) => setDecDraftB(e.target.value)}
                  aria-label="Second decimal to compare"
                  className="tabular-nums h-11 w-24 rounded-xl border border-[var(--border-warm)] bg-white px-2 text-center text-sm font-black"
                />
                <button
                  type="button"
                  onClick={handleApplyCompareDecimals}
                  className="min-h-[44px] rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-indigo-700"
                >
                  Compare
                </button>
              </div>

              {decErr && (
                <div className="role-rose mb-3 rounded-xl border px-3 py-2 text-xs font-bold">
                  {decErr}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <HundredthsGridSvg
                  tenthsSquares={Math.floor((decCompare.aScaled % 100) / 10) * 10}
                  hundredthsSquares={decCompare.aScaled % 10}
                  wholeBlocks={Math.floor(decCompare.aScaled / 100)}
                  label={`${decCompare.aRaw} = ${formatHundredths(decCompare.aScaled, true)} (${decCompare.aScaled}/100)`}
                  compact
                />
                <HundredthsGridSvg
                  tenthsSquares={Math.floor((decCompare.bScaled % 100) / 10) * 10}
                  hundredthsSquares={decCompare.bScaled % 10}
                  wholeBlocks={Math.floor(decCompare.bScaled / 100)}
                  label={`${decCompare.bRaw} = ${formatHundredths(decCompare.bScaled, true)} (${decCompare.bScaled}/100)`}
                  compact
                />
              </div>

              <p className="mt-3 text-center text-xs font-bold text-[var(--ink-muted)] sm:text-sm">
                {decCompare.explanation}
              </p>
            </div>
          </div>
        )}
      </section>

      {printOverlay}
    </main>
  );
}
