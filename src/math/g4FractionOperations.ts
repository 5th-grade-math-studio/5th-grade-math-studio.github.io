import {
  formatFraction,
  formatMixed,
  fractionsEqual,
  parseFractionInput,
  simplifyFraction,
  toMixedNumber,
  type Fraction,
  type MixedNumber,
} from './fractions.ts';

export const LIKE_DENOMS = [2, 3, 4, 5, 6, 8, 10, 12] as const;
export type LikeDenom = (typeof LIKE_DENOMS)[number];

export type G4Unit3Tab = 'add-sub' | 'mixed' | 'whole-times';
export type FracOp = 'add' | 'sub';

export interface MixedFrac {
  whole: number;
  num: number;
  den: number;
}

export interface AddSubValidation {
  valid: boolean;
  error?: string;
}

export interface FracOpsDemoStep {
  stepNumber: number;
  title: string;
  narration: string;
  showBorrow?: boolean;
  showRegroup?: boolean;
  showSecondOperand?: boolean;
  showResult?: boolean;
  revealedCopies?: number;
}

export interface AddSubSolution {
  op: FracOp;
  aNum: number;
  bNum: number;
  den: number;
  resultNum: number;
  equationLabel: string;
  unitDecompA: string[];
  unitDecompB: string[];
  unitDecompResult: string[];
  improperResult: Fraction;
  mixedLike: MixedFrac;
  simplified: Fraction;
  simplifiedMixed: MixedNumber;
  formattedLike: string;
  formattedSimplified: string;
  steps: FracOpsDemoStep[];
}

export interface MixedSolution {
  op: FracOp;
  a: MixedFrac;
  b: MixedFrac;
  den: number;
  aLabel: string;
  bLabel: string;
  equationLabel: string;
  needsBorrow: boolean;
  aAfterBorrow: MixedFrac;
  rawFracSum: number;
  needsRegroup: boolean;
  regroupCarry: number;
  regroupRem: number;
  resultLike: MixedFrac;
  improperResult: Fraction;
  simplified: Fraction;
  simplifiedMixed: MixedNumber;
  formattedLike: string;
  formattedSimplified: string;
  steps: FracOpsDemoStep[];
}

export interface WholeTimesSolution {
  k: number;
  num: number;
  den: number;
  totalNum: number;
  equationLabel: string;
  repeatedTerms: string[];
  improperResult: Fraction;
  mixedLike: MixedFrac;
  simplified: Fraction;
  simplifiedMixed: MixedNumber;
  formattedLike: string;
  formattedSimplified: string;
  steps: FracOpsDemoStep[];
}

export interface AddSubPreset {
  id: string;
  label: string;
  tag: string;
  op: FracOp;
  aNum: number;
  bNum: number;
  den: number;
}

export interface MixedPreset {
  id: string;
  label: string;
  tag: string;
  op: FracOp;
  a: MixedFrac;
  b: MixedFrac;
}

export interface WholeTimesPreset {
  id: string;
  label: string;
  tag: string;
  k: number;
  num: number;
  den: number;
}

export interface FracOpsAttemptFeedback {
  ok: boolean;
  kind:
    | 'correct'
    | 'denom-added'
    | 'mixed-borrow-forgot'
    | 'mixed-borrow-10-trap'
    | 'whole-times-denom'
    | 'invalid'
    | 'wrong';
  message: string;
}

export type G4Unit3SprintProblem =
  | {
      id: string;
      tab: 'add-sub';
      op: FracOp;
      aNum: number;
      bNum: number;
      den: number;
      prompt: string;
      expected: Fraction;
      formattedAnswer: string;
      explanation: string;
    }
  | {
      id: string;
      tab: 'mixed';
      op: FracOp;
      a: MixedFrac;
      b: MixedFrac;
      den: number;
      prompt: string;
      expected: Fraction;
      formattedAnswer: string;
      explanation: string;
    }
  | {
      id: string;
      tab: 'whole-times';
      k: number;
      num: number;
      den: number;
      prompt: string;
      expected: Fraction;
      formattedAnswer: string;
      explanation: string;
    };

export const ADD_SUB_PRESETS: AddSubPreset[] = [
  { id: 'add-fifths', label: '2/5 + 1/5', tag: 'Unit Combine', op: 'add', aNum: 2, bNum: 1, den: 5 },
  { id: 'add-fourths-over', label: '3/4 + 3/4', tag: 'Over 1 Whole', op: 'add', aNum: 3, bNum: 3, den: 4 },
  { id: 'sub-eighths', label: '7/8 − 3/8', tag: 'Subtract', op: 'sub', aNum: 7, bNum: 3, den: 8 },
  { id: 'sub-sixths-improper', label: '7/6 − 4/6', tag: 'From > 1', op: 'sub', aNum: 7, bNum: 4, den: 6 },
  { id: 'add-tenths', label: '7/10 + 5/10', tag: 'Regroup 10/10', op: 'add', aNum: 7, bNum: 5, den: 10 },
];

export const MIXED_PRESETS: MixedPreset[] = [
  {
    id: 'mixed-add-regroup',
    label: '1 3/5 + 1 4/5',
    tag: 'Regroup > 1',
    op: 'add',
    a: { whole: 1, num: 3, den: 5 },
    b: { whole: 1, num: 4, den: 5 },
  },
  {
    id: 'mixed-add-exact-whole',
    label: '1 3/8 + 2 5/8',
    tag: 'Makes Whole',
    op: 'add',
    a: { whole: 1, num: 3, den: 8 },
    b: { whole: 2, num: 5, den: 8 },
  },
  {
    id: 'mixed-sub-borrow',
    label: '3 1/4 − 1 3/4',
    tag: 'Borrow 1 Whole',
    op: 'sub',
    a: { whole: 3, num: 1, den: 4 },
    b: { whole: 1, num: 3, den: 4 },
  },
  {
    id: 'whole-minus-mixed',
    label: '3 − 1 3/4',
    tag: 'Whole − Mixed',
    op: 'sub',
    a: { whole: 3, num: 0, den: 4 },
    b: { whole: 1, num: 3, den: 4 },
  },
  {
    id: 'mixed-sub-sixths',
    label: '4 1/6 − 2 5/6',
    tag: 'Borrow 6/6',
    op: 'sub',
    a: { whole: 4, num: 1, den: 6 },
    b: { whole: 2, num: 5, den: 6 },
  },
];

export const WHOLE_TIMES_PRESETS: WholeTimesPreset[] = [
  { id: '3x2-5', label: '3 × 2/5', tag: 'Mixed > 1', k: 3, num: 2, den: 5 },
  { id: '4x3-4', label: '4 × 3/4', tag: 'Exact Whole', k: 4, num: 3, den: 4 },
  { id: '5x2-3', label: '5 × 2/3', tag: '3 1/3', k: 5, num: 2, den: 3 },
  { id: '3x3-8', label: '3 × 3/8', tag: '1 1/8', k: 3, num: 3, den: 8 },
  { id: '6x1-4', label: '6 × 1/4', tag: 'Unit Hop', k: 6, num: 1, den: 4 },
];

export function isLikeDenom(d: number): d is LikeDenom {
  return (LIKE_DENOMS as readonly number[]).includes(d);
}

export function toImproper(m: MixedFrac): Fraction {
  return { num: m.whole * m.den + m.num, den: m.den };
}

export function normalizeMixed(whole: number, num: number, den: number): MixedFrac {
  if (!Number.isInteger(den) || den <= 0) {
    throw new Error('Denominator must be a positive integer.');
  }
  const total = Math.round(whole) * den + Math.round(num);
  if (total < 0) {
    throw new Error('Fraction total cannot be negative.');
  }
  return {
    whole: Math.floor(total / den),
    num: total % den,
    den,
  };
}

export function formatMixedLike(m: MixedFrac): string {
  if (m.num === 0) return String(m.whole);
  if (m.whole === 0) return `${m.num}/${m.den}`;
  return `${m.whole} ${m.num}/${m.den}`;
}

export function buildUnitDecomposition(num: number, den: number): string[] {
  if (!Number.isInteger(num) || num <= 0 || !Number.isInteger(den) || den <= 0) return [];
  return Array.from({ length: num }, () => `1/${den}`);
}

export function validateAddSubProblem(
  op: FracOp,
  aNum: number,
  bNum: number,
  den: number
): AddSubValidation {
  if (!Number.isInteger(den) || !isLikeDenom(den)) {
    return { valid: false, error: `Choose a denominator from ${LIKE_DENOMS.join(', ')}.` };
  }
  if (!Number.isInteger(aNum) || !Number.isInteger(bNum)) {
    return { valid: false, error: 'Numerators must be whole numbers.' };
  }
  if (aNum < 0 || aNum > 2 * den || bNum < 0 || bNum > 2 * den) {
    return {
      valid: false,
      error: `Keep numerators between 0 and ${2 * den} for denominator ${den}.`,
    };
  }
  if (op === 'sub' && aNum < bNum) {
    return {
      valid: false,
      error: `For subtraction, the first numerator (${aNum}) must be at least as large as the second (${bNum}).`,
    };
  }
  return { valid: true };
}

export function solveAddSub(op: FracOp, aNum: number, bNum: number, den: number): AddSubSolution {
  const check = validateAddSubProblem(op, aNum, bNum, den);
  if (!check.valid) {
    throw new Error(check.error ?? 'Invalid add/subtract fraction problem.');
  }

  const resultNum = op === 'add' ? aNum + bNum : aNum - bNum;
  const improperResult: Fraction = { num: resultNum, den };
  const mixedLike = normalizeMixed(0, resultNum, den);
  const simplified = simplifyFraction(improperResult);
  const simplifiedMixed = toMixedNumber(improperResult);
  const opSym = op === 'add' ? '+' : '−';
  const equationLabel = `${aNum}/${den} ${opSym} ${bNum}/${den}`;

  const formattedLike = formatMixedLike(mixedLike);
  const formattedSimplified = formatMixed(improperResult);

  const unitDecompA = buildUnitDecomposition(aNum, den);
  const unitDecompB = buildUnitDecomposition(bNum, den);
  const unitDecompResult = buildUnitDecomposition(resultNum, den);

  const steps: FracOpsDemoStep[] = [
    {
      stepNumber: 1,
      title: `Count unit pieces of 1/${den}`,
      narration:
        aNum > 0
          ? `${aNum}/${den} is made of ${aNum} unit ${aNum === 1 ? 'piece' : 'pieces'} of 1/${den}. Both fractions share the same denominator ${den}, so the piece size stays 1/${den}!`
          : `We start at 0/${den}. Both fractions use denominator ${den}, so every piece has size 1/${den}.`,
      showSecondOperand: false,
      showResult: false,
    },
    {
      stepNumber: 2,
      title: op === 'add' ? `Join ${bNum}/${den}` : `Cross out ${bNum}/${den}`,
      narration:
        op === 'add'
          ? `Add ${bNum} more ${bNum === 1 ? 'piece' : 'pieces'} of 1/${den}: ${aNum} + ${bNum} = ${resultNum} ${resultNum === 1 ? 'piece' : 'pieces'} of 1/${den} (${resultNum}/${den}). Keep denominator ${den} unchanged!`
          : `Take away ${bNum} ${bNum === 1 ? 'piece' : 'pieces'} of 1/${den} from ${aNum}/${den}: ${aNum} − ${bNum} = ${resultNum} ${resultNum === 1 ? 'piece' : 'pieces'} of 1/${den} (${resultNum}/${den}). Keep denominator ${den} unchanged!`,
      showSecondOperand: true,
      showResult: false,
    },
    {
      stepNumber: 3,
      title: resultNum >= den ? 'Regroup into wholes & remainder' : 'Final fraction result',
      narration:
        resultNum >= den
          ? `Since ${den}/${den} makes 1 whole, ${resultNum}/${den} regroups to ${formattedLike}${
              formattedSimplified !== formattedLike ? ` (or simplified ${formattedSimplified})` : ''
            }.`
          : `${equationLabel} = ${formattedLike}${
              formattedSimplified !== formattedLike ? ` (equivalent to ${formattedSimplified})` : ''
            }.`,
      showSecondOperand: true,
      showResult: true,
      showRegroup: resultNum >= den,
    },
  ];

  return {
    op,
    aNum,
    bNum,
    den,
    resultNum,
    equationLabel,
    unitDecompA,
    unitDecompB,
    unitDecompResult,
    improperResult,
    mixedLike,
    simplified,
    simplifiedMixed,
    formattedLike,
    formattedSimplified,
    steps,
  };
}

export function validateMixedProblem(
  op: FracOp,
  a: MixedFrac,
  b: MixedFrac
): AddSubValidation {
  if (a.den !== b.den || !isLikeDenom(a.den)) {
    return {
      valid: false,
      error: `Both mixed numbers must use the same denominator from ${LIKE_DENOMS.join(', ')}.`,
    };
  }
  const den = a.den;
  if (
    !Number.isInteger(a.whole) ||
    !Number.isInteger(a.num) ||
    !Number.isInteger(b.whole) ||
    !Number.isInteger(b.num)
  ) {
    return { valid: false, error: 'Whole numbers and numerators must be integers.' };
  }
  if (a.whole < 0 || a.whole > 5 || b.whole < 0 || b.whole > 5) {
    return { valid: false, error: 'Whole parts must be between 0 and 5.' };
  }
  if (a.num < 0 || a.num >= den || b.num < 0 || b.num >= den) {
    return {
      valid: false,
      error: `Fraction numerators must be between 0 and ${den - 1}.`,
    };
  }
  if (a.whole === 0 && a.num === 0) {
    return { valid: false, error: 'First number must be greater than 0.' };
  }
  if (b.whole === 0 && b.num === 0) {
    return { valid: false, error: 'Second number must be greater than 0.' };
  }
  const totalA = a.whole * den + a.num;
  const totalB = b.whole * den + b.num;
  if (op === 'sub' && totalA < totalB) {
    return {
      valid: false,
      error: `First value (${formatMixedLike(a)}) must be greater than or equal to second value (${formatMixedLike(b)}).`,
    };
  }
  return { valid: true };
}

export function solveMixed(op: FracOp, a: MixedFrac, b: MixedFrac): MixedSolution {
  const check = validateMixedProblem(op, a, b);
  if (!check.valid) {
    throw new Error(check.error ?? 'Invalid mixed-number problem.');
  }

  const den = a.den;
  const aLabel = formatMixedLike(a);
  const bLabel = formatMixedLike(b);
  const opSym = op === 'add' ? '+' : '−';
  const equationLabel = `${aLabel} ${opSym} ${bLabel}`;

  const needsBorrow = op === 'sub' && a.num < b.num;
  const aAfterBorrow: MixedFrac = needsBorrow
    ? { whole: a.whole - 1, num: a.num + den, den }
    : { ...a };

  let rawFracSum = 0;
  let needsRegroup = false;
  let regroupCarry = 0;
  let regroupRem = 0;
  let resultLike: MixedFrac;

  if (op === 'add') {
    rawFracSum = a.num + b.num;
    needsRegroup = rawFracSum >= den;
    regroupCarry = Math.floor(rawFracSum / den);
    regroupRem = rawFracSum % den;
    resultLike = {
      whole: a.whole + b.whole + regroupCarry,
      num: regroupRem,
      den,
    };
  } else {
    const rawWhole = aAfterBorrow.whole - b.whole;
    const rawNum = aAfterBorrow.num - b.num;
    resultLike = normalizeMixed(rawWhole, rawNum, den);
  }

  const improperResult = toImproper(resultLike);
  const simplified = simplifyFraction(improperResult);
  const simplifiedMixed = toMixedNumber(improperResult);
  const formattedLike = formatMixedLike(resultLike);
  const formattedSimplified = formatMixed(improperResult);

  const steps: FracOpsDemoStep[] = [];

  if (op === 'add') {
    steps.push({
      stepNumber: 1,
      title: 'Model both mixed numbers',
      narration: `Start with ${aLabel} (${a.whole} ${a.whole === 1 ? 'whole' : 'wholes'} and ${a.num}/${den}) and ${bLabel} (${b.whole} ${b.whole === 1 ? 'whole' : 'wholes'} and ${b.num}/${den}).`,
      showSecondOperand: true,
      showRegroup: false,
      showResult: false,
    });
    steps.push({
      stepNumber: 2,
      title: 'Add the fraction parts',
      narration: `Combine the 1/${den} pieces: ${a.num}/${den} + ${b.num}/${den} = ${rawFracSum}/${den}.`,
      showSecondOperand: true,
      showRegroup: false,
      showResult: false,
    });
    if (needsRegroup) {
      steps.push({
        stepNumber: 3,
        title: `Regroup ${den}/${den} into 1 whole`,
        narration:
          regroupRem === 0
            ? `${rawFracSum}/${den} equals 1 exact whole! Add that 1 whole to ${a.whole} + ${b.whole} = ${resultLike.whole}.`
            : `${rawFracSum}/${den} = 1 whole + ${regroupRem}/${den}. Carry 1 whole to the wholes: ${a.whole} + ${b.whole} + 1 = ${resultLike.whole}, leaving ${regroupRem}/${den}.`,
        showSecondOperand: true,
        showRegroup: true,
        showResult: false,
      });
    }
    steps.push({
      stepNumber: steps.length + 1,
      title: 'Total sum',
      narration: `${equationLabel} = ${formattedLike}${
        formattedSimplified !== formattedLike ? ` (simplified: ${formattedSimplified})` : ''
      }.`,
      showSecondOperand: true,
      showRegroup: needsRegroup,
      showResult: true,
    });
  } else {
    steps.push({
      stepNumber: 1,
      title: 'Compare fraction parts first',
      narration: needsBorrow
        ? `Look at the fraction parts: ${a.num}/${den} is smaller than ${b.num}/${den}. We cannot subtract ${b.num} ${b.num === 1 ? 'piece' : 'pieces'} from ${a.num} ${a.num === 1 ? 'piece' : 'pieces'} without borrowing!`
        : `Look at the fraction parts: ${a.num}/${den} is at least ${b.num}/${den}, so no borrowing is needed.`,
      showSecondOperand: false,
      showBorrow: false,
      showResult: false,
    });
    if (needsBorrow) {
      steps.push({
        stepNumber: 2,
        title: `Borrow 1 whole (${den}/${den})`,
        narration: `Split 1 whole from ${a.whole} into ${den}/${den}. Now ${aLabel} becomes ${formatMixedLike(aAfterBorrow)} (${aAfterBorrow.whole} ${aAfterBorrow.whole === 1 ? 'whole' : 'wholes'} and ${aAfterBorrow.num}/${den}).`,
        showSecondOperand: false,
        showBorrow: true,
        showResult: false,
      });
    }
    steps.push({
      stepNumber: steps.length + 1,
      title: `Subtract ${bLabel}`,
      narration: `Subtract fractions (${aAfterBorrow.num}/${den} − ${b.num}/${den} = ${resultLike.num}/${den}) and subtract wholes (${aAfterBorrow.whole} − ${b.whole} = ${resultLike.whole}).`,
      showSecondOperand: true,
      showBorrow: needsBorrow,
      showResult: false,
    });
    steps.push({
      stepNumber: steps.length + 1,
      title: 'Remaining difference',
      narration: `${equationLabel} = ${formattedLike}${
        formattedSimplified !== formattedLike ? ` (simplified: ${formattedSimplified})` : ''
      }.`,
      showSecondOperand: true,
      showBorrow: needsBorrow,
      showResult: true,
    });
  }

  return {
    op,
    a,
    b,
    den,
    aLabel,
    bLabel,
    equationLabel,
    needsBorrow,
    aAfterBorrow,
    rawFracSum,
    needsRegroup,
    regroupCarry,
    regroupRem,
    resultLike,
    improperResult,
    simplified,
    simplifiedMixed,
    formattedLike,
    formattedSimplified,
    steps,
  };
}

export function validateWholeTimes(k: number, num: number, den: number): AddSubValidation {
  if (!Number.isInteger(k) || k < 2 || k > 6) {
    return { valid: false, error: 'Whole multiplier k must be between 2 and 6.' };
  }
  if (!Number.isInteger(den) || !isLikeDenom(den)) {
    return { valid: false, error: `Choose a denominator from ${LIKE_DENOMS.join(', ')}.` };
  }
  if (!Number.isInteger(num) || num < 1 || num >= den) {
    return { valid: false, error: `Numerator must be between 1 and ${den - 1}.` };
  }
  return { valid: true };
}

export function solveWholeTimes(k: number, num: number, den: number): WholeTimesSolution {
  const check = validateWholeTimes(k, num, den);
  if (!check.valid) {
    throw new Error(check.error ?? 'Invalid whole × fraction problem.');
  }

  const totalNum = k * num;
  const improperResult: Fraction = { num: totalNum, den };
  const mixedLike = normalizeMixed(0, totalNum, den);
  const simplified = simplifyFraction(improperResult);
  const simplifiedMixed = toMixedNumber(improperResult);
  const equationLabel = `${k} × ${num}/${den}`;
  const repeatedTerms = Array.from({ length: k }, () => `${num}/${den}`);
  const formattedLike = formatMixedLike(mixedLike);
  const formattedSimplified = formatMixed(improperResult);

  const steps: FracOpsDemoStep[] = [
    {
      stepNumber: 1,
      title: `Repeat ${num}/${den} ${k} times`,
      narration: `${k} × ${num}/${den} means ${k} equal groups of ${num}/${den}: ${repeatedTerms.join(' + ')}.`,
      revealedCopies: k,
      showResult: false,
    },
    {
      stepNumber: 2,
      title: `Multiply only the numerator`,
      narration: `Each group has ${num} ${num === 1 ? 'piece' : 'pieces'} of size 1/${den}. So ${k} × ${num} = ${totalNum} ${totalNum === 1 ? 'piece' : 'pieces'} of 1/${den} = ${totalNum}/${den}. Keep denominator ${den} the same!`,
      revealedCopies: k,
      showResult: false,
    },
    {
      stepNumber: 3,
      title: totalNum >= den ? 'Convert to a mixed number' : 'Final product',
      narration:
        totalNum >= den
          ? `${totalNum}/${den} makes ${formattedLike}${
              formattedSimplified !== formattedLike ? ` (simplified: ${formattedSimplified})` : ''
            } on the number line.`
          : `${equationLabel} = ${formattedLike}.`,
      revealedCopies: k,
      showResult: true,
    },
  ];

  return {
    k,
    num,
    den,
    totalNum,
    equationLabel,
    repeatedTerms,
    improperResult,
    mixedLike,
    simplified,
    simplifiedMixed,
    formattedLike,
    formattedSimplified,
    steps,
  };
}

export interface ParsedMixedInput {
  valid: boolean;
  whole: number;
  num: number;
  den: number;
  fraction: Fraction | null;
}

export function parseMixedFields(
  wholeRaw: string,
  numRaw: string,
  denRaw: string
): ParsedMixedInput {
  const wStr = wholeRaw.trim();
  const nStr = numRaw.trim();
  const dStr = denRaw.trim();

  if (!wStr && !nStr && !dStr) {
    return { valid: false, whole: 0, num: 0, den: 1, fraction: null };
  }

  const w = wStr ? Number.parseInt(wStr, 10) : 0;
  if (wStr && (!Number.isInteger(w) || w < 0 || !/^\d+$/.test(wStr))) {
    return { valid: false, whole: 0, num: 0, den: 1, fraction: null };
  }

  // Whole number only (e.g. "4")
  if (wStr && !nStr && !dStr) {
    return {
      valid: true,
      whole: w,
      num: 0,
      den: 1,
      fraction: { num: w, den: 1 },
    };
  }

  if (!nStr || !dStr || !/^\d+$/.test(nStr) || !/^\d+$/.test(dStr)) {
    return { valid: false, whole: w, num: 0, den: 1, fraction: null };
  }

  const n = Number.parseInt(nStr, 10);
  const d = Number.parseInt(dStr, 10);
  if (!Number.isInteger(n) || !Number.isInteger(d) || n < 0 || d <= 0) {
    return { valid: false, whole: w, num: n, den: d, fraction: null };
  }

  return {
    valid: true,
    whole: w,
    num: n,
    den: d,
    fraction: { num: w * d + n, den: d },
  };
}

export interface AttemptContext {
  tab: G4Unit3Tab;
  op: FracOp | 'mul';
  w1: number;
  n1: number;
  d: number;
  w2: number;
  n2: number;
  k?: number;
  expected: Fraction;
}

export function checkFractionOpsAttempt(
  ctx: AttemptContext,
  attempt: { wholeStr?: string; numStr?: string; denStr?: string; rawText?: string }
): FracOpsAttemptFeedback {
  let parsedWhole = 0;
  let parsedNum = 0;
  let parsedDen = 1;
  let guessFrac: Fraction | null = null;

  if (attempt.rawText !== undefined) {
    const trimmed = attempt.rawText.trim();
    const frac = parseFractionInput(trimmed);
    if (!frac || frac.den <= 0 || frac.num < 0) {
      return {
        ok: false,
        kind: 'invalid',
        message: 'Write your answer as a fraction (like 5/4), mixed number (like 1 1/4), or whole number.',
      };
    }
    guessFrac = frac;
    const mixedMatch = /^(\d+)\s+(\d+)\/(\d+)$/.exec(trimmed.replace(/\s+/g, ' '));
    if (mixedMatch) {
      parsedWhole = Number.parseInt(mixedMatch[1], 10);
      parsedNum = Number.parseInt(mixedMatch[2], 10);
      parsedDen = Number.parseInt(mixedMatch[3], 10);
    } else {
      parsedNum = frac.num;
      parsedDen = frac.den;
    }
  } else {
    const parsed = parseMixedFields(
      attempt.wholeStr ?? '',
      attempt.numStr ?? '',
      attempt.denStr ?? ''
    );
    if (!parsed.valid || !parsed.fraction) {
      return {
        ok: false,
        kind: 'invalid',
        message: 'Enter a valid whole number, fraction (numerator & denominator > 0), or mixed number.',
      };
    }
    parsedWhole = parsed.whole;
    parsedNum = parsed.num;
    parsedDen = parsed.den;
    guessFrac = parsed.fraction;
  }

  const expectedLabel = formatMixed(ctx.expected);

  if (fractionsEqual(guessFrac, ctx.expected)) {
    const rawLabel =
      parsedWhole > 0 && parsedNum > 0
        ? `${parsedWhole} ${parsedNum}/${parsedDen}`
        : formatFraction(guessFrac, false);
    const sameText = rawLabel === expectedLabel;
    return {
      ok: true,
      kind: 'correct',
      message: sameText
        ? `Spot on! The answer is ${expectedLabel}.`
        : `Correct! ${rawLabel} equals ${expectedLabel}.`,
    };
  }

  // Diagnostic 1: Multiplied denominator in k × a/d
  if (ctx.tab === 'whole-times' && ctx.k !== undefined) {
    const k = ctx.k;
    if (parsedNum === k * ctx.n1 && parsedDen === k * ctx.d) {
      return {
        ok: false,
        kind: 'whole-times-denom',
        message: `Multiply only the numerator (${k} × ${ctx.n1} = ${k * ctx.n1} pieces of 1/${ctx.d}), not the denominator!`,
      };
    }
    if (parsedDen !== ctx.d && parsedDen !== 1) {
      return {
        ok: false,
        kind: 'whole-times-denom',
        message: `Keep the denominator ${ctx.d} the same! ${k} × ${ctx.n1}/${ctx.d} means ${k * ctx.n1} pieces of size 1/${ctx.d}.`,
      };
    }
  }

  // Diagnostic 2: Upside-down mixed subtraction / forgot to borrow
  if (
    ctx.tab === 'mixed' &&
    ctx.op === 'sub' &&
    ctx.n1 < ctx.n2 &&
    parsedWhole === ctx.w1 - ctx.w2 &&
    parsedNum === ctx.n2 - ctx.n1 &&
    (parsedDen === ctx.d || (parsedNum === 0 && parsedDen === 1))
  ) {
    return {
      ok: false,
      kind: 'mixed-borrow-forgot',
      message: `Careful! ${ctx.n1}/${ctx.d} is smaller than ${ctx.n2}/${ctx.d}. Borrow 1 whole (${ctx.d}/${ctx.d}) from ${ctx.w1} to make ${ctx.w1 - 1} ${ctx.n1 + ctx.d}/${ctx.d} first!`,
    };
  }

  // Diagnostic 2b: Borrow-10 trap when borrowing from a whole number in subtraction
  if (
    ctx.tab === 'mixed' &&
    ctx.op === 'sub' &&
    ctx.n1 < ctx.n2 &&
    ctx.d !== 10 &&
    parsedNum === ctx.n1 + 10 - ctx.n2
  ) {
    return {
      ok: false,
      kind: 'mixed-borrow-10-trap',
      message: `Watch out for the borrow-10 trap! Borrowing 1 whole adds ${ctx.d}/${ctx.d} (not 10) because 1 whole = ${ctx.d}/${ctx.d}. Regroup ${ctx.w1} ${ctx.n1}/${ctx.d} to ${ctx.w1 - 1} ${ctx.n1 + ctx.d}/${ctx.d} before subtracting.`,
    };
  }

  // Diagnostic 3: Added or subtracted denominators in add/sub/mixed
  if ((ctx.op === 'add' || ctx.op === 'sub') && parsedDen !== ctx.d && parsedDen !== 1) {
    if (parsedDen === ctx.d + ctx.d) {
      return {
        ok: false,
        kind: 'denom-added',
        message: `Keep the denominator ${ctx.d} the same! We are combining pieces of size 1/${ctx.d}, so don't add ${ctx.d} + ${ctx.d}.`,
      };
    }
    return {
      ok: false,
      kind: 'denom-added',
      message: `Keep the denominator ${ctx.d} the same! We are combining pieces of size 1/${ctx.d}.`,
    };
  }

  const wrongMessage =
    ctx.tab === 'whole-times' && ctx.k !== undefined
      ? `Not quite. Multiply ${ctx.k} × ${ctx.n1} to count the 1/${ctx.d} pieces, and keep denominator ${ctx.d} the same.`
      : ctx.tab === 'mixed'
        ? `Not quite. Check both the whole numbers and the 1/${ctx.d} pieces (${
            ctx.op === 'add'
              ? 'regroup every ' + ctx.d + '/' + ctx.d + ' into 1 whole'
              : 'borrow 1 whole as ' + ctx.d + '/' + ctx.d + ' if needed'
          }).`
        : `Not quite. Keep denominator ${ctx.d} and ${
            ctx.op === 'add' ? 'add' : 'subtract'
          } the numerators (${ctx.n1} ${ctx.op === 'add' ? '+' : '−'} ${ctx.n2}).`;

  return {
    ok: false,
    kind: 'wrong',
    message: wrongMessage,
  };
}

function pickRandom<T>(arr: readonly T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)];
}

export function getG4Unit3SprintKey(p: G4Unit3SprintProblem): string {
  if (p.tab === 'add-sub') return `addsub-${p.op}-${p.aNum}-${p.bNum}-${p.den}`;
  if (p.tab === 'mixed') return `mixed-${p.op}-${p.a.whole}-${p.a.num}-${p.b.whole}-${p.b.num}-${p.den}`;
  return `mul-${p.k}-${p.num}-${p.den}`;
}

function generateG4Unit3SprintCandidate(
  tabFilter: G4Unit3Tab | undefined,
  rng: () => number
): G4Unit3SprintProblem {
  const tabs: G4Unit3Tab[] = tabFilter ? [tabFilter] : ['add-sub', 'mixed', 'whole-times'];
  const chosenTab = pickRandom(tabs, rng);

  if (chosenTab === 'add-sub') {
    const den = pickRandom(LIKE_DENOMS, rng);
    const op: FracOp = rng() < 0.55 ? 'add' : 'sub';
    let aNum: number;
    let bNum: number;
    if (op === 'add') {
      aNum = 1 + Math.floor(rng() * (den - 1));
      bNum = 1 + Math.floor(rng() * den);
    } else {
      aNum = 2 + Math.floor(rng() * (den + Math.max(1, Math.floor(den / 2)) - 1));
      bNum = 1 + Math.floor(rng() * (aNum - 1));
    }
    const sol = solveAddSub(op, aNum, bNum, den);
    const opSym = op === 'add' ? '+' : '−';
    return {
      id: `addsub-${op}-${aNum}-${bNum}-${den}-${Math.floor(rng() * 10000)}`,
      tab: 'add-sub',
      op,
      aNum,
      bNum,
      den,
      prompt: `${aNum}/${den} ${opSym} ${bNum}/${den} = ?`,
      expected: sol.improperResult,
      formattedAnswer: sol.formattedSimplified,
      explanation: `${aNum}/${den} ${opSym} ${bNum}/${den} = ${sol.resultNum}/${den} = ${sol.formattedSimplified}.`,
    };
  }

  if (chosenTab === 'mixed') {
    const den = pickRandom([3, 4, 5, 6, 8, 10, 12] as const, rng);
    const op: FracOp = rng() < 0.5 ? 'add' : 'sub';
    let a: MixedFrac;
    let b: MixedFrac;
    if (op === 'add') {
      const w1 = 1 + Math.floor(rng() * 3);
      const w2 = 1 + Math.floor(rng() * 2);
      const n1 = 1 + Math.floor(rng() * (den - 1));
      const minN2 = Math.max(1, den - n1);
      const n2 = minN2 + Math.floor(rng() * Math.max(1, den - minN2));
      a = { whole: w1, num: n1, den };
      b = { whole: w2, num: Math.min(den - 1, n2), den };
    } else {
      const w1 = 2 + Math.floor(rng() * 3);
      const w2 = 1 + Math.floor(rng() * (w1 - 1));
      const useZeroN1 = rng() < 0.25;
      const n1 = useZeroN1 ? 0 : 1 + Math.floor(rng() * Math.max(1, den - 2));
      const n2 = n1 + 1 + Math.floor(rng() * Math.max(1, den - n1 - 1));
      a = { whole: w1, num: n1, den };
      b = { whole: w2, num: Math.min(den - 1, n2), den };
    }
    const sol = solveMixed(op, a, b);
    const opSym = op === 'add' ? '+' : '−';
    return {
      id: `mixed-${op}-${a.whole}-${a.num}-${b.whole}-${b.num}-${den}-${Math.floor(rng() * 10000)}`,
      tab: 'mixed',
      op,
      a,
      b,
      den,
      prompt: `${sol.aLabel} ${opSym} ${sol.bLabel} = ?`,
      expected: sol.improperResult,
      formattedAnswer: sol.formattedSimplified,
      explanation: `${sol.aLabel} ${opSym} ${sol.bLabel} = ${sol.formattedLike}${
        sol.formattedSimplified !== sol.formattedLike ? ` = ${sol.formattedSimplified}` : ''
      }.`,
    };
  }

  // whole-times
  const den = pickRandom(LIKE_DENOMS, rng);
  const k = 2 + Math.floor(rng() * 5); // 2..6
  const num = 1 + Math.floor(rng() * (den - 1));
  const sol = solveWholeTimes(k, num, den);
  return {
    id: `mul-${k}-${num}-${den}-${Math.floor(rng() * 10000)}`,
    tab: 'whole-times',
    k,
    num,
    den,
    prompt: `${k} × ${num}/${den} = ?`,
    expected: sol.improperResult,
    formattedAnswer: sol.formattedSimplified,
    explanation: `${k} × ${num}/${den} = ${sol.totalNum}/${den} = ${sol.formattedSimplified}.`,
  };
}

export function generateG4Unit3SprintProblem(
  tabFilter?: G4Unit3Tab,
  rng: () => number = Math.random,
  prevKey?: string
): G4Unit3SprintProblem {
  let candidate = generateG4Unit3SprintCandidate(tabFilter, rng);
  if (!prevKey) return candidate;

  for (let attempt = 0; attempt < 20; attempt++) {
    const key = getG4Unit3SprintKey(candidate);
    if (
      candidate.id !== prevKey &&
      key !== prevKey &&
      !prevKey.startsWith(`${key}-`)
    ) {
      return candidate;
    }
    candidate = generateG4Unit3SprintCandidate(tabFilter, rng);
  }
  return candidate;
}
