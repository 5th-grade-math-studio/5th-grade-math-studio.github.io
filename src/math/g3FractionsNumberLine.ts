import {
  compareFractions,
  formatFraction,
  fractionsEqual,
  simplifyFraction,
  type Fraction,
} from './fractions.ts';

export type G3Unit5Tab = 'number-line' | 'equivalence' | 'compare';
export type G3MaxWhole = 1 | 2 | 3;

export const G3_DENOMINATORS = [2, 3, 4, 6, 8] as const;
export const G3_EQUIV_DENOMINATORS = [1, 2, 3, 4, 6, 8] as const;

export interface NumberLinePreset {
  label: string;
  num: number;
  den: number;
  maxWhole: G3MaxWhole;
}

export interface EquivalencePreset {
  label: string;
  numA: number;
  denA: number;
  numB: number;
  denB: number;
  maxWhole: G3MaxWhole;
}

export interface ComparePreset {
  label: string;
  a: Fraction;
  b: Fraction;
  reason: 'same-den' | 'same-num';
}

export const NUMBER_LINE_PRESETS: NumberLinePreset[] = [
  { label: '3/4 on 0–1', num: 3, den: 4, maxWhole: 1 },
  { label: '5/6 on 0–1', num: 5, den: 6, maxWhole: 1 },
  { label: '5/4 on 0–2', num: 5, den: 4, maxWhole: 2 },
  { label: '4/3 on 0–2', num: 4, den: 3, maxWhole: 2 },
  { label: '6/3 (= 2) on 0–3', num: 6, den: 3, maxWhole: 3 },
  { label: '7/4 on 0–3', num: 7, den: 4, maxWhole: 3 },
];

export const EQUIV_PRESETS: EquivalencePreset[] = [
  { label: '1/2 = 2/4', numA: 1, denA: 2, numB: 2, denB: 4, maxWhole: 1 },
  { label: '1/2 = 3/6', numA: 1, denA: 2, numB: 3, denB: 6, maxWhole: 1 },
  { label: '2/3 = 4/6', numA: 2, denA: 3, numB: 4, denB: 6, maxWhole: 1 },
  { label: '3/4 = 6/8', numA: 3, denA: 4, numB: 6, denB: 8, maxWhole: 1 },
  { label: '1 = 4/4', numA: 1, denA: 1, numB: 4, denB: 4, maxWhole: 1 },
  { label: '2 = 4/2', numA: 2, denA: 1, numB: 4, denB: 2, maxWhole: 2 },
  { label: '3 = 3/1 (= 6/2)', numA: 3, denA: 1, numB: 6, denB: 2, maxWhole: 3 },
];

export const COMPARE_PRESETS: ComparePreset[] = [
  { label: '3/4 vs 1/4', a: { num: 3, den: 4 }, b: { num: 1, den: 4 }, reason: 'same-den' },
  { label: '5/8 vs 3/8', a: { num: 5, den: 8 }, b: { num: 3, den: 8 }, reason: 'same-den' },
  { label: '1/3 vs 1/6', a: { num: 1, den: 3 }, b: { num: 1, den: 6 }, reason: 'same-num' },
  { label: '3/4 vs 3/8', a: { num: 3, den: 4 }, b: { num: 3, den: 8 }, reason: 'same-num' },
  { label: '2/3 vs 2/6', a: { num: 2, den: 3 }, b: { num: 2, den: 6 }, reason: 'same-num' },
  { label: '4/6 vs 5/6', a: { num: 4, den: 6 }, b: { num: 5, den: 6 }, reason: 'same-den' },
];

export interface ValidatedG3Fraction {
  valid: boolean;
  num: number;
  den: number;
  maxWhole: G3MaxWhole;
  error?: string;
}

export function isValidG3Denominator(den: number, allowWholeOne = false): boolean {
  if (!Number.isInteger(den)) return false;
  if (allowWholeOne && den === 1) return true;
  return (G3_DENOMINATORS as readonly number[]).includes(den);
}

export function requiredMaxWhole(num: number, den: number): G3MaxWhole {
  if (den <= 0 || num <= den) return 1;
  if (num <= 2 * den) return 2;
  return 3;
}

export function validateG3NumberLineFraction(
  num: number,
  den: number,
  maxWhole: G3MaxWhole = 1,
  allowWholeOne = false
): ValidatedG3Fraction {
  if (!Number.isInteger(num) || !Number.isInteger(den)) {
    return {
      valid: false,
      num: 1,
      den: 4,
      maxWhole,
      error: 'Use whole numbers for numerator and denominator.',
    };
  }
  if (!isValidG3Denominator(den, allowWholeOne)) {
    const allowed = allowWholeOne ? '1, 2, 3, 4, 6, or 8' : '2, 3, 4, 6, or 8';
    return {
      valid: false,
      num: 1,
      den: 4,
      maxWhole,
      error: `Grade 3 fractions use denominator ${allowed}.`,
    };
  }
  if (num < 0) {
    return {
      valid: false,
      num: 0,
      den,
      maxWhole,
      error: 'Numerator must be 0 or greater.',
    };
  }
  const limit = maxWhole * den;
  if (num > limit) {
    return {
      valid: false,
      num: limit,
      den,
      maxWhole,
      error: `On a 0–${maxWhole} number line split into 1/${den} spaces, numerator must be at most ${limit} (${maxWhole} wholes).`,
    };
  }
  return { valid: true, num, den, maxWhole };
}

export interface NumberLineModel {
  num: number;
  den: number;
  maxWhole: G3MaxWhole;
  totalIntervals: number;
  wholeValue: number | null;
  unitFractionLabel: string;
  fractionLabel: string;
  jumps: Array<{ index: number; label: string }>;
}

export function buildNumberLineModel(
  num: number,
  den: number,
  maxWhole: G3MaxWhole = 1
): NumberLineModel {
  const safeDen = isValidG3Denominator(den, true) ? den : 4;
  const safeMaxWhole: G3MaxWhole = maxWhole === 2 || maxWhole === 3 ? maxWhole : 1;
  const totalIntervals = safeMaxWhole * safeDen;
  const safeNum = Math.max(0, Math.min(totalIntervals, Math.round(num)));
  const wholeValue = safeNum % safeDen === 0 ? safeNum / safeDen : null;

  const jumps = Array.from({ length: safeNum }, (_, i) => ({
    index: i + 1,
    label: `${i + 1}/${safeDen}`,
  }));

  return {
    num: safeNum,
    den: safeDen,
    maxWhole: safeMaxWhole,
    totalIntervals,
    wholeValue,
    unitFractionLabel: `1/${safeDen}`,
    fractionLabel: `${safeNum}/${safeDen}`,
    jumps,
  };
}

export interface Unit5DemoStep {
  stepNumber: number;
  title: string;
  narration: string;
  jumpCount?: number;
  showPoint?: boolean;
  showBottomStrip?: boolean;
  showAlignmentLine?: boolean;
  showResult?: boolean;
}

export function buildNumberLineDemoSteps(
  num: number,
  den: number,
  maxWhole: G3MaxWhole = 1
): Unit5DemoStep[] {
  const model = buildNumberLineModel(num, den, maxWhole);
  const wholeNote =
    model.wholeValue !== null
      ? ` Notice ${model.fractionLabel} lands right on whole number ${model.wholeValue}!`
      : '';

  return [
    {
      stepNumber: 1,
      title: `Count Equal Spaces (Denominator = ${model.den})`,
      narration: `Each whole interval from 0 to 1 is split into ${model.den} equal spaces (not tick marks!). Each jump is 1/${model.den}.`,
      jumpCount: 0,
      showPoint: false,
    },
    {
      stepNumber: 2,
      title: `Make ${model.num} Unit Jump${model.num === 1 ? '' : 's'} of 1/${model.den}`,
      narration:
        model.num === 0
          ? `0/${model.den} means 0 jumps from 0, so we stay right at 0.`
          : `Start at 0 and hop ${model.num} equal 1/${model.den} space${model.num === 1 ? '' : 's'} to the right: ${model.jumps.map((j) => j.label).join(', ')}.`,
      jumpCount: model.num,
      showPoint: false,
    },
    {
      stepNumber: 3,
      title: `Land at ${model.fractionLabel}`,
      narration: `After ${model.num} jump${model.num === 1 ? '' : 's'} of 1/${model.den}, the point lands at ${model.fractionLabel}.${wholeNote}`,
      jumpCount: model.num,
      showPoint: true,
      showResult: true,
    },
  ];
}

export function buildEquivalenceDemoSteps(
  numA: number,
  denA: number,
  numB: number,
  denB: number
): Unit5DemoStep[] {
  const eq = fractionsEqual({ num: numA, den: denA }, { num: numB, den: denB });
  const wholeA = numA % denA === 0 ? numA / denA : null;

  return [
    {
      stepNumber: 1,
      title: `Build ${numA}/${denA} on the Top Strip`,
      narration: `Partition each whole into ${denA} equal part${denA === 1 ? '' : 's'} and shade ${numA} part${numA === 1 ? '' : 's'} to show ${numA}/${denA}${wholeA !== null ? ` (which is ${wholeA} whole${wholeA === 1 ? '' : 's'})` : ''}.`,
      showBottomStrip: false,
      showAlignmentLine: false,
      showResult: false,
    },
    {
      stepNumber: 2,
      title: `Align ${numB}/${denB} Directly Below`,
      narration: `Use the exact same whole size in the bottom strip, split into ${denB} equal part${denB === 1 ? '' : 's'} per whole, with ${numB} shaded.`,
      showBottomStrip: true,
      showAlignmentLine: true,
      showResult: false,
    },
    {
      stepNumber: 3,
      title: eq ? `${numA}/${denA} = ${numB}/${denB} (Equivalent!)` : `${numA}/${denA} ≠ ${numB}/${denB}`,
      narration: eq
        ? `Follow the vertical dashed guide: ${numA}/${denA} and ${numB}/${denB} reach the exact same spot, so they are equivalent fractions!`
        : `Follow the vertical dashed guide: ${numA}/${denA} and ${numB}/${denB} stop at different lengths, so they are not equivalent.`,
      showBottomStrip: true,
      showAlignmentLine: true,
      showResult: true,
    },
  ];
}

export interface G3CompareSummary {
  symbol: '<' | '=' | '>';
  strategy: 'same-den' | 'same-num' | 'equivalent-or-cross';
  explanation: string;
}

export function compareG3Fractions(a: Fraction, b: Fraction): G3CompareSummary {
  const symbol = compareFractions(a, b);
  const aLabel = `${a.num}/${a.den}`;
  const bLabel = `${b.num}/${b.den}`;
  const aPieces = `${a.num} ${a.num === 1 ? 'piece' : 'pieces'}`;
  const bPieces = `${b.num} ${b.num === 1 ? 'piece' : 'pieces'}`;

  if (a.den === b.den) {
    return {
      symbol,
      strategy: 'same-den',
      explanation:
        symbol === '='
          ? `Both fractions have denominator ${a.den} and ${aPieces}, so ${aLabel} = ${bLabel}.`
          : `Same denominator (${a.den}): each piece is 1/${a.den}. Since ${aPieces} ${symbol} ${bPieces}, ${aLabel} ${symbol} ${bLabel}.`,
    };
  }

  if (a.num === b.num) {
    return {
      symbol,
      strategy: 'same-num',
      explanation:
        symbol === '>'
          ? `Same numerator (${aPieces}): ${a.den} equal parts per whole means bigger pieces than ${b.den} parts per whole, so ${aLabel} > ${bLabel}.`
          : `Same numerator (${aPieces}): ${a.den} equal parts per whole means smaller pieces than ${b.den} parts per whole, so ${aLabel} < ${bLabel}.`,
    };
  }

  return {
    symbol,
    strategy: 'equivalent-or-cross',
    explanation:
      symbol === '='
        ? `${aLabel} and ${bLabel} cover the exact same length on the strip, so ${aLabel} = ${bLabel}.`
        : `${aLabel} ${symbol} ${bLabel} because ${aLabel} covers ${symbol === '>' ? 'more' : 'less'} of the whole than ${bLabel}.`,
  };
}

export function buildCompareDemoSteps(a: Fraction, b: Fraction): Unit5DemoStep[] {
  const summary = compareG3Fractions(a, b);
  const strategyLabel =
    summary.strategy === 'same-den'
      ? `Same Denominator (${a.den})`
      : summary.strategy === 'same-num'
        ? `Same Numerator (${a.num})`
        : 'Compare Strip Lengths';

  return [
    {
      stepNumber: 1,
      title: `Model ${a.num}/${a.den} First`,
      narration: `Shade ${a.num} out of ${a.den} equal parts on the top strip to show ${a.num}/${a.den}.`,
      showBottomStrip: false,
      showAlignmentLine: false,
      showResult: false,
    },
    {
      stepNumber: 2,
      title: `Compare Piece Sizes (${strategyLabel})`,
      narration:
        summary.strategy === 'same-num'
          ? `Both have ${a.num} shaded piece${a.num === 1 ? '' : 's'}, so compare piece size! Fewer parts in a whole = bigger pieces.`
          : summary.strategy === 'same-den'
            ? `Both strips use the same size pieces (1/${a.den}), so compare how many pieces are shaded!`
            : `Line up ${a.num}/${a.den} and ${b.num}/${b.den} with the same whole length.`,
      showBottomStrip: true,
      showAlignmentLine: true,
      showResult: false,
    },
    {
      stepNumber: 3,
      title: `${a.num}/${a.den} ${summary.symbol} ${b.num}/${b.den}`,
      narration: summary.explanation,
      showBottomStrip: true,
      showAlignmentLine: true,
      showResult: true,
    },
  ];
}

export type NumberLineDiagnosticKind =
  | 'exact'
  | 'equivalent'
  | 'invalid'
  | 'tick-count-trap'
  | 'swapped-num-den'
  | 'wrong';

export interface NumberLineFeedback {
  ok: boolean;
  kind: NumberLineDiagnosticKind;
  message: string;
}

export function checkNumberLineFractionAttempt(
  targetNum: number,
  targetDen: number,
  guessNumStr: string,
  guessDenStr: string,
  options?: { requireExactDenominator?: boolean }
): NumberLineFeedback {
  const rawN = guessNumStr.trim();
  const rawD = guessDenStr.trim();
  if (!rawN || !rawD) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Enter both a numerator (top) and a denominator (bottom).',
    };
  }
  if (!/^\d+$/.test(rawN) || !/^\d+$/.test(rawD)) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Use whole numbers for the numerator and denominator.',
    };
  }

  const guessNum = Number.parseInt(rawN, 10);
  const guessDen = Number.parseInt(rawD, 10);

  if (guessDen <= 0) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'The denominator cannot be 0. Count how many equal spaces make 1 whole.',
    };
  }

  // Exact match
  if (guessNum === targetNum && guessDen === targetDen) {
    return {
      ok: true,
      kind: 'exact',
      message: `Spot on! ${targetNum} jump${targetNum === 1 ? '' : 's'} of 1/${targetDen} lands right at ${targetNum}/${targetDen}.`,
    };
  }

  // Swapped numerator and denominator trap
  if (guessNum === targetDen && guessDen === targetNum && targetNum !== targetDen) {
    return {
      ok: false,
      kind: 'swapped-num-den',
      message: `You swapped the numerator and denominator! The denominator (${targetDen}) counts equal spaces in 1 whole, and the numerator (${targetNum}) counts how many jumps from 0.`,
    };
  }

  // Counting tick marks instead of spaces/jumps trap
  if (
    guessDen === targetDen + 1 ||
    (guessDen === targetDen && (guessNum === targetNum + 1 || (targetNum > 0 && guessNum === targetNum - 1)))
  ) {
    const denHint =
      guessDen === targetDen + 1
        ? `Careful — count the ${targetDen} equal SPACES between 0 and 1, not the ${targetDen + 1} tick marks!`
        : `Count the jumps/spaces starting from 0 (0 is 0 jumps, not 1!): there are ${targetNum} equal 1/${targetDen} jumps.`;
    return {
      ok: false,
      kind: 'tick-count-trap',
      message: denHint,
    };
  }

  // Equivalent fraction check
  if (fractionsEqual({ num: guessNum, den: guessDen }, { num: targetNum, den: targetDen })) {
    if (options?.requireExactDenominator) {
      return {
        ok: false,
        kind: 'equivalent',
        message: `${guessNum}/${guessDen} lands on the same spot, but this number line is partitioned into ${targetDen} equal parts per whole. Write it with denominator ${targetDen}!`,
      };
    }
    return {
      ok: true,
      kind: 'equivalent',
      message: `Exact location! ${guessNum}/${guessDen} is equivalent to ${targetNum}/${targetDen} on the number line.`,
    };
  }

  return {
    ok: false,
    kind: 'wrong',
    message: `Check both parts: count the equal spaces inside 1 whole for the denominator (${targetDen}), then count how many 1/${targetDen} jumps from 0 to reach the point.`,
  };
}

export type EquivalenceDiagnosticKind =
  | 'exact'
  | 'invalid'
  | 'same-fraction'
  | 'swapped-num-den'
  | 'wrong-whole'
  | 'wrong';

export interface EquivalenceAttemptFeedback {
  ok: boolean;
  kind: EquivalenceDiagnosticKind;
  message: string;
}

export function checkEquivalenceAttempt(
  baseNum: number,
  baseDen: number,
  guessNumStr: string,
  guessDenStr: string,
  options?: { targetDen?: number; allowSameFraction?: boolean }
): EquivalenceAttemptFeedback {
  const rawN = guessNumStr.trim();
  const rawD = guessDenStr.trim();
  if (!rawN || !rawD || !/^\d+$/.test(rawN) || !/^\d+$/.test(rawD)) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Enter whole numbers for both numerator and denominator.',
    };
  }

  const guessNum = Number.parseInt(rawN, 10);
  const guessDen = Number.parseInt(rawD, 10);
  if (guessDen <= 0) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Denominator must be greater than 0.',
    };
  }

  if (!options?.allowSameFraction && guessNum === baseNum && guessDen === baseDen) {
    return {
      ok: false,
      kind: 'same-fraction',
      message: `That's the same fraction ${baseNum}/${baseDen}! Find an equivalent fraction with a different denominator.`,
    };
  }

  if (options?.targetDen !== undefined && guessDen !== options.targetDen) {
    return {
      ok: false,
      kind: 'wrong',
      message: `Use denominator ${options.targetDen} to match the bottom strip's ${options.targetDen} equal parts per whole.`,
    };
  }

  if (fractionsEqual({ num: baseNum, den: baseDen }, { num: guessNum, den: guessDen })) {
    const simp = simplifyFraction({ num: baseNum, den: baseDen });
    return {
      ok: true,
      kind: 'exact',
      message:
        simp.den === 1
          ? `Great! ${guessNum}/${guessDen} equals ${simp.num} whole${simp.num === 1 ? '' : 's'} (${baseNum}/${baseDen}).`
          : `Equivalent! ${baseNum}/${baseDen} and ${guessNum}/${guessDen} reach the exact same spot on the strips.`,
    };
  }

  if (guessNum === baseDen && guessDen === baseNum && baseNum !== baseDen) {
    return {
      ok: false,
      kind: 'swapped-num-den',
      message: `Careful — ${guessNum}/${guessDen} swaps top and bottom! Check how many shaded pieces equal ${baseNum}/${baseDen}.`,
    };
  }

  if (baseNum % baseDen === 0 && guessDen === 1 && guessNum !== baseNum / baseDen) {
    return {
      ok: false,
      kind: 'wrong-whole',
      message: `How many groups of ${baseDen}/${baseDen} (1 whole) are in ${baseNum}/${baseDen}? Divide ${baseNum} ÷ ${baseDen} and write that whole number over 1.`,
    };
  }

  if (baseDen === 1 && guessDen > 1) {
    return {
      ok: false,
      kind: 'wrong-whole',
      message: `Each whole has ${guessDen} equal parts (${guessDen}/${guessDen}). Multiply the numerator (${baseNum}) by the same scale factor (${guessDen}) as the denominator to count all 1/${guessDen} parts.`,
    };
  }

  return {
    ok: false,
    kind: 'wrong',
    message: `${guessNum}/${guessDen} does not line up with ${baseNum}/${baseDen}. Use the aligned strips to match the exact shaded length.`,
  };
}

export interface G3CompareFeedback {
  ok: boolean;
  kind: 'exact' | 'larger-den-trap' | 'wrong';
  actualSymbol: '<' | '=' | '>';
  message: string;
}

export function checkG3CompareAttempt(
  a: Fraction,
  b: Fraction,
  guessSymbol: '<' | '=' | '>'
): G3CompareFeedback {
  const summary = compareG3Fractions(a, b);
  if (guessSymbol === summary.symbol) {
    return {
      ok: true,
      kind: 'exact',
      actualSymbol: summary.symbol,
      message: `Correct! ${summary.explanation}`,
    };
  }

  if (a.num === b.num && a.den !== b.den && guessSymbol !== '=') {
    return {
      ok: false,
      kind: 'larger-den-trap',
      actualSymbol: summary.symbol,
      message: `Watch out for the denominator trap! A larger denominator cuts the whole into MORE, SMALLER pieces. Since both have ${a.num} piece${a.num === 1 ? '' : 's'}, 1/${Math.min(a.den, b.den)} pieces are bigger than 1/${Math.max(a.den, b.den)} pieces.`,
    };
  }

  const wrongMsg =
    summary.strategy === 'same-den'
      ? `Not quite. Both fractions have denominator ${a.den} (same-size pieces of 1/${a.den}). Compare their numerators (${a.num} vs. ${b.num}) and position on the number line.`
      : summary.strategy === 'same-num'
        ? `Not quite. Both fractions have ${a.num} ${a.num === 1 ? 'piece' : 'pieces'}, so compare piece size (1/${a.den} vs. 1/${b.den}) and where each lands on the number line.`
        : `Not quite. Compare how much of the whole each fraction covers, or check whether ${a.num}/${a.den} and ${b.num}/${b.den} land at the same position on the number line.`;

  return {
    ok: false,
    kind: 'wrong',
    actualSymbol: summary.symbol,
    message: wrongMsg,
  };
}

export type G3Unit5SprintProblem =
  | {
      kind: 'number-line';
      id: string;
      key: string;
      tab: 'number-line';
      num: number;
      den: number;
      maxWhole: G3MaxWhole;
      prompt: string;
      answerLabel: string;
    }
  | {
      kind: 'equivalence';
      id: string;
      key: string;
      tab: 'equivalence';
      baseNum: number;
      baseDen: number;
      targetDen: number;
      answerNum: number;
      maxWhole: G3MaxWhole;
      isWholeNumberProblem: boolean;
      prompt: string;
      answerLabel: string;
    }
  | {
      kind: 'compare';
      id: string;
      key: string;
      tab: 'compare';
      a: Fraction;
      b: Fraction;
      answer: '<' | '=' | '>';
      prompt: string;
      answerLabel: string;
    };

const SPRINT_NL_POOL: Array<{ num: number; den: number; maxWhole: G3MaxWhole }> = [
  { num: 1, den: 2, maxWhole: 1 },
  { num: 2, den: 3, maxWhole: 1 },
  { num: 3, den: 4, maxWhole: 1 },
  { num: 5, den: 6, maxWhole: 1 },
  { num: 5, den: 8, maxWhole: 1 },
  { num: 7, den: 8, maxWhole: 1 },
  { num: 3, den: 2, maxWhole: 2 },
  { num: 4, den: 3, maxWhole: 2 },
  { num: 5, den: 4, maxWhole: 2 },
  { num: 7, den: 4, maxWhole: 2 },
  { num: 7, den: 3, maxWhole: 3 },
  { num: 6, den: 2, maxWhole: 3 },
  { num: 8, den: 4, maxWhole: 3 },
];

const SPRINT_EQUIV_POOL: Array<{
  baseNum: number;
  baseDen: number;
  targetDen: number;
  answerNum: number;
  maxWhole: G3MaxWhole;
  isWholeNumberProblem: boolean;
}> = [
  { baseNum: 1, baseDen: 2, targetDen: 4, answerNum: 2, maxWhole: 1, isWholeNumberProblem: false },
  { baseNum: 1, baseDen: 2, targetDen: 6, answerNum: 3, maxWhole: 1, isWholeNumberProblem: false },
  { baseNum: 1, baseDen: 2, targetDen: 8, answerNum: 4, maxWhole: 1, isWholeNumberProblem: false },
  { baseNum: 1, baseDen: 3, targetDen: 6, answerNum: 2, maxWhole: 1, isWholeNumberProblem: false },
  { baseNum: 2, baseDen: 3, targetDen: 6, answerNum: 4, maxWhole: 1, isWholeNumberProblem: false },
  { baseNum: 3, baseDen: 4, targetDen: 8, answerNum: 6, maxWhole: 1, isWholeNumberProblem: false },
  { baseNum: 1, baseDen: 4, targetDen: 8, answerNum: 2, maxWhole: 1, isWholeNumberProblem: false },
  { baseNum: 1, baseDen: 1, targetDen: 4, answerNum: 4, maxWhole: 1, isWholeNumberProblem: true },
  { baseNum: 1, baseDen: 1, targetDen: 6, answerNum: 6, maxWhole: 1, isWholeNumberProblem: true },
  { baseNum: 2, baseDen: 1, targetDen: 2, answerNum: 4, maxWhole: 2, isWholeNumberProblem: true },
  { baseNum: 2, baseDen: 1, targetDen: 4, answerNum: 8, maxWhole: 2, isWholeNumberProblem: true },
  { baseNum: 3, baseDen: 1, targetDen: 2, answerNum: 6, maxWhole: 3, isWholeNumberProblem: true },
  { baseNum: 6, baseDen: 2, targetDen: 1, answerNum: 3, maxWhole: 3, isWholeNumberProblem: true },
];

const SPRINT_COMPARE_POOL: Array<{ a: Fraction; b: Fraction }> = [
  { a: { num: 3, den: 4 }, b: { num: 1, den: 4 } },
  { a: { num: 2, den: 6 }, b: { num: 5, den: 6 } },
  { a: { num: 5, den: 8 }, b: { num: 3, den: 8 } },
  { a: { num: 1, den: 3 }, b: { num: 1, den: 6 } },
  { a: { num: 1, den: 8 }, b: { num: 1, den: 4 } },
  { a: { num: 2, den: 3 }, b: { num: 2, den: 6 } },
  { a: { num: 3, den: 4 }, b: { num: 3, den: 8 } },
  { a: { num: 4, den: 8 }, b: { num: 4, den: 6 } },
  { a: { num: 2, den: 4 }, b: { num: 1, den: 2 } },
  { a: { num: 4, den: 6 }, b: { num: 2, den: 3 } },
];

export function generateG3Unit5SprintProblem(
  filter?: G3Unit5Tab,
  rng: () => number = Math.random,
  prevKey?: string
): G3Unit5SprintProblem {
  const tabs: G3Unit5Tab[] = ['number-line', 'equivalence', 'compare'];
  const chosenTab = filter ?? tabs[Math.floor(rng() * tabs.length)];
  const matchesPrev = (candidateKey: string) =>
    prevKey !== undefined && (prevKey === candidateKey || prevKey.startsWith(`${candidateKey}-`));

  if (chosenTab === 'number-line') {
    const filtered = SPRINT_NL_POOL.filter(
      (item) => !matchesPrev(`nl-${item.num}-${item.den}-${item.maxWhole}`)
    );
    const pool = filtered.length > 0 ? filtered : SPRINT_NL_POOL;
    const item = pool[Math.floor(rng() * pool.length) % pool.length];
    const key = `nl-${item.num}-${item.den}-${item.maxWhole}`;
    return {
      kind: 'number-line',
      id: `${key}-${Math.floor(rng() * 10000)}`,
      key,
      tab: 'number-line',
      num: item.num,
      den: item.den,
      maxWhole: item.maxWhole,
      prompt: `What fraction is marked on the 0–${item.maxWhole} number line?`,
      answerLabel: `${item.num}/${item.den}`,
    };
  }

  if (chosenTab === 'equivalence') {
    const filtered = SPRINT_EQUIV_POOL.filter(
      (item) => !matchesPrev(`eq-${item.baseNum}-${item.baseDen}-${item.targetDen}`)
    );
    const pool = filtered.length > 0 ? filtered : SPRINT_EQUIV_POOL;
    const item = pool[Math.floor(rng() * pool.length) % pool.length];
    const key = `eq-${item.baseNum}-${item.baseDen}-${item.targetDen}`;
    const baseText = item.baseDen === 1 ? `${item.baseNum}` : `${item.baseNum}/${item.baseDen}`;
    return {
      kind: 'equivalence',
      id: `${key}-${Math.floor(rng() * 10000)}`,
      key,
      tab: 'equivalence',
      baseNum: item.baseNum,
      baseDen: item.baseDen,
      targetDen: item.targetDen,
      answerNum: item.answerNum,
      maxWhole: item.maxWhole,
      isWholeNumberProblem: item.isWholeNumberProblem,
      prompt: item.isWholeNumberProblem
        ? `Write an equivalent fraction for ${baseText} with denominator ${item.targetDen}: ${baseText} = ?/${item.targetDen}`
        : `Find the equivalent fraction: ${baseText} = ?/${item.targetDen}`,
      answerLabel: `${item.answerNum}/${item.targetDen}`,
    };
  }

  const filtered = SPRINT_COMPARE_POOL.filter(
    (item) => !matchesPrev(`cmp-${item.a.num}-${item.a.den}-${item.b.num}-${item.b.den}`)
  );
  const pool = filtered.length > 0 ? filtered : SPRINT_COMPARE_POOL;
  const item = pool[Math.floor(rng() * pool.length) % pool.length];
  const key = `cmp-${item.a.num}-${item.a.den}-${item.b.num}-${item.b.den}`;
  const symbol = compareFractions(item.a, item.b);
  return {
    kind: 'compare',
    id: `${key}-${Math.floor(rng() * 10000)}`,
    key,
    tab: 'compare',
    a: item.a,
    b: item.b,
    answer: symbol,
    prompt: `Compare ${formatFraction(item.a, false)} and ${formatFraction(item.b, false)} using <, =, or >.`,
    answerLabel: `${item.a.num}/${item.a.den} ${symbol} ${item.b.num}/${item.b.den}`,
  };
}
