import {
  formatFraction,
  formatMixed,
  fractionsEqual,
  multiplyFractions,
  simplifyFraction,
  toMixedNumber,
  type Fraction,
} from './fractions.ts';

export interface FairShareSolution {
  sandwiches: number; // dividend a
  people: number; // divisor b
  rawFraction: Fraction; // a/b
  simplified: Fraction;
  mixedLabel: string;
  isGreaterThanOne: boolean;
  isWhole: boolean;
  unitShareLabel: string; // e.g., "Each person gets 1/4 of each sandwich = 3/4"
  narration: string;
}

export interface WholeTimesFractionSolution {
  whole: number;
  frac: Fraction;
  rawProduct: Fraction; // (whole * frac.num) / frac.den
  simplified: Fraction;
  mixedLabel: string;
  unitCopyLabel: string; // e.g., "3 copies of 2/5 = 6/5 = 1 1/5"
  narration: string;
}

export type FairSharePhase = 'bars' | 'slice' | 'simplify';

export interface FairShareStep {
  phase: FairSharePhase;
  expectedValue?: number;
  expectedFrac: Fraction;
  expectedLabel: string;
  promptTitle: string;
  promptTip: string;
  narration: string;
}

export type WholeFracPhase = 'pieces' | 'denominator' | 'simplify';

export interface WholeFracStep {
  phase: WholeFracPhase;
  expectedValue?: number;
  expectedFrac: Fraction;
  expectedLabel: string;
  promptTitle: string;
  promptTip: string;
  narration: string;
}

export const FAIR_SHARE_PRESETS: Array<{ label: string; tag: string; a: number; b: number }> = [
  { label: '3 ÷ 4', tag: '< 1', a: 3, b: 4 },
  { label: '5 ÷ 3', tag: 'Mixed', a: 5, b: 3 },
  { label: '2 ÷ 6', tag: 'Simplify', a: 2, b: 6 },
  { label: '7 ÷ 4', tag: 'Mixed', a: 7, b: 4 },
  { label: '6 ÷ 3', tag: 'Exact', a: 6, b: 3 },
];

export const WHOLE_FRAC_PRESETS: Array<{ label: string; tag: string; w: number; n: number; d: number }> = [
  { label: '3 × 2/5', tag: 'Improper', w: 3, n: 2, d: 5 },
  { label: '4 × 1/3', tag: 'Unit', w: 4, n: 1, d: 3 },
  { label: '2 × 3/8', tag: 'Simplify', w: 2, n: 3, d: 8 },
  { label: '5 × 3/4', tag: 'Mixed', w: 5, n: 3, d: 4 },
];

function parseStrictInt(raw: string | number): number | null {
  if (typeof raw === 'number') {
    return Number.isInteger(raw) ? raw : null;
  }
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number.parseInt(trimmed, 10);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

export function validateFairShare(
  aRaw: string | number,
  bRaw: string | number
): { valid: boolean; a?: number; b?: number; error?: string } {
  const a = parseStrictInt(aRaw);
  const b = parseStrictInt(bRaw);
  if (a === null || b === null) {
    return { valid: false, error: 'Enter whole numbers for both sandwiches and people.' };
  }
  if (a < 1 || a > 8) {
    return { valid: false, error: 'Sandwiches (a) must be between 1 and 8.' };
  }
  if (b < 2 || b > 8) {
    return { valid: false, error: 'People sharing (b) must be between 2 and 8.' };
  }
  return { valid: true, a, b };
}

export function validateWholeFrac(
  wRaw: string | number,
  nRaw: string | number,
  dRaw: string | number
): { valid: boolean; w?: number; n?: number; d?: number; error?: string } {
  const w = parseStrictInt(wRaw);
  const n = parseStrictInt(nRaw);
  const d = parseStrictInt(dRaw);
  if (w === null || n === null || d === null) {
    return { valid: false, error: 'Enter whole numbers for whole, numerator, and denominator.' };
  }
  if (w < 1 || w > 6) {
    return { valid: false, error: 'Whole number (w) must be between 1 and 6.' };
  }
  if (d < 2 || d > 8) {
    return { valid: false, error: 'Denominator (d) must be between 2 and 8.' };
  }
  if (n < 1 || n >= d) {
    return { valid: false, error: `Numerator (n) must be between 1 and ${d - 1} (smaller than ${d}).` };
  }
  return { valid: true, w, n, d };
}

export function solveFairShare(sandwiches: number, people: number): FairShareSolution {
  const a = Math.max(1, Math.min(8, Math.round(sandwiches)));
  const b = Math.max(2, Math.min(8, Math.round(people)));
  const rawFraction: Fraction = { num: a, den: b };
  const simplified = simplifyFraction(rawFraction);
  const mixedLabel = formatMixed(rawFraction);
  const isWhole = simplified.den === 1;
  const isGreaterThanOne = a > b;

  const mixedPart =
    !isWhole && isGreaterThanOne ? ` (which is ${mixedLabel})` : simplified.num !== a ? ` (simplifies to ${formatFraction(simplified)})` : '';

  return {
    sandwiches: a,
    people: b,
    rawFraction,
    simplified,
    mixedLabel,
    isGreaterThanOne,
    isWhole,
    unitShareLabel: `1/${b} from each of ${a} sandwich${a === 1 ? '' : 'es'} = ${a}/${b}`,
    narration: `Sharing ${a} sandwich${a === 1 ? '' : 'es'} equally among ${b} people gives ${a}/${b} each${mixedPart}.`,
  };
}

export function solveWholeTimesFraction(whole: number, num: number, den: number): WholeTimesFractionSolution {
  const w = Math.max(1, Math.min(8, Math.round(whole)));
  const d = Math.max(2, Math.min(10, Math.round(den)));
  const n = Math.max(1, Math.min(d - 1, Math.round(num)));
  const frac: Fraction = { num: n, den: d };
  const rawProduct: Fraction = { num: w * n, den: d };
  const simplified = multiplyFractions({ num: w, den: 1 }, frac);
  const mixedLabel = formatMixed(simplified);
  const m = toMixedNumber(simplified);

  return {
    whole: w,
    frac,
    rawProduct,
    simplified,
    mixedLabel,
    unitCopyLabel: `${w} ${w === 1 ? 'copy' : 'copies'} of ${n}/${d} = ${w * n}/${d}${
      m.whole > 0 ? ` = ${mixedLabel}` : simplified.den !== d ? ` = ${formatFraction(simplified)}` : ''
    }`,
    narration: `Multiply the whole number by the numerator (keep the denominator ${d}): (${w} × ${n})/${d} = ${w * n}/${d}${
      mixedLabel !== `${w * n}/${d}` ? ` = ${mixedLabel}` : ''
    }.`,
  };
}

export function buildFairShareSteps(sol: FairShareSolution): FairShareStep[] {
  const steps: FairShareStep[] = [
    {
      phase: 'bars',
      expectedValue: sol.sandwiches,
      expectedFrac: sol.rawFraction,
      expectedLabel: String(sol.sandwiches),
      promptTitle: 'Step 1: How many wholes are shared (numerator)?',
      promptTip: 'Count the whole sandwich bars being shared — that dividend goes on TOP.',
      narration: `${sol.sandwiches} whole sandwich${sol.sandwiches === 1 ? ' is' : 'es are'} shared, so ${sol.sandwiches} goes on TOP (numerator).`,
    },
    {
      phase: 'slice',
      expectedValue: sol.people,
      expectedFrac: sol.rawFraction,
      expectedLabel: String(sol.people),
      promptTitle: 'Step 2: How many equal parts per bar (denominator)?',
      promptTip: 'Count how many equal shares each bar is sliced into — that divisor goes on BOTTOM.',
      narration: `Each bar is sliced into ${sol.people} equal parts, so ${sol.people} goes on BOTTOM (denominator) → ${sol.sandwiches}/${sol.people}.`,
    },
  ];

  if (sol.isGreaterThanOne || sol.simplified.num !== sol.rawFraction.num) {
    if (sol.isWhole) {
      steps.push({
        phase: 'simplify',
        expectedValue: sol.simplified.num,
        expectedFrac: sol.simplified,
        expectedLabel: sol.mixedLabel,
        promptTitle: `Step 3: Write ${sol.sandwiches}/${sol.people} as a whole number`,
        promptTip: `How many whole bars does ${sol.sandwiches} ÷ ${sol.people} equal?`,
        narration: `${sol.sandwiches}/${sol.people} simplifies to the whole number ${sol.mixedLabel}.`,
      });
    } else if (sol.isGreaterThanOne) {
      steps.push({
        phase: 'simplify',
        expectedFrac: sol.simplified,
        expectedLabel: sol.mixedLabel,
        promptTitle: `Step 3: Write ${sol.sandwiches}/${sol.people} as a mixed number`,
        promptTip: `Group ${sol.people}/${sol.people} into whole sandwiches first, then write the leftover fraction in simplest form.`,
        narration: `${sol.sandwiches}/${sol.people} regrouped as a mixed number is ${sol.mixedLabel}.`,
      });
    } else {
      steps.push({
        phase: 'simplify',
        expectedFrac: sol.simplified,
        expectedLabel: formatFraction(sol.simplified),
        promptTitle: `Step 3: Simplify ${sol.sandwiches}/${sol.people}`,
        promptTip: 'Divide top and bottom by their common factor to write the fraction in simplest form.',
        narration: `${sol.sandwiches}/${sol.people} simplifies to ${formatFraction(sol.simplified)}.`,
      });
    }
  }

  return steps;
}

export function buildWholeFracSteps(sol: WholeTimesFractionSolution): WholeFracStep[] {
  const steps: WholeFracStep[] = [
    {
      phase: 'pieces',
      expectedValue: sol.rawProduct.num,
      expectedFrac: sol.rawProduct,
      expectedLabel: String(sol.rawProduct.num),
      promptTitle: `Step 1: Multiply ${sol.whole} × ${sol.frac.num} for total shaded pieces`,
      promptTip: `Count all shaded 1/${sol.frac.den} pieces across ${sol.whole} ${sol.whole === 1 ? 'copy' : 'copies'} (whole × numerator).`,
      narration: `${sol.whole} × ${sol.frac.num} = ${sol.rawProduct.num} total shaded ${
        sol.rawProduct.num === 1 ? 'piece goes' : 'pieces go'
      } on TOP (numerator).`,
    },
    {
      phase: 'denominator',
      expectedValue: sol.frac.den,
      expectedFrac: sol.rawProduct,
      expectedLabel: String(sol.frac.den),
      promptTitle: 'Step 2: What stays on the bottom (piece size)?',
      promptTip: 'The size of each piece does not change when you make equal copies.',
      narration: `Each piece is still 1/${sol.frac.den}, so ${sol.frac.den} stays on BOTTOM → ${sol.rawProduct.num}/${sol.frac.den}.`,
    },
  ];

  const isWholeResult = sol.simplified.den === 1;
  const isMixedResult = sol.rawProduct.num >= sol.rawProduct.den && !isWholeResult;
  const needsSimplify = sol.rawProduct.num >= sol.rawProduct.den || sol.simplified.den !== sol.rawProduct.den;

  if (needsSimplify) {
    if (isWholeResult) {
      steps.push({
        phase: 'simplify',
        expectedValue: sol.simplified.num,
        expectedFrac: sol.simplified,
        expectedLabel: sol.mixedLabel,
        promptTitle: `Step 3: Write ${sol.rawProduct.num}/${sol.rawProduct.den} as a whole number`,
        promptTip: `Group every ${sol.rawProduct.den}/${sol.rawProduct.den} into 1 whole bar.`,
        narration: `${sol.rawProduct.num}/${sol.rawProduct.den} makes ${sol.mixedLabel} whole ${
          sol.simplified.num === 1 ? 'bar' : 'bars'
        }.`,
      });
    } else if (isMixedResult) {
      steps.push({
        phase: 'simplify',
        expectedFrac: sol.simplified,
        expectedLabel: sol.mixedLabel,
        promptTitle: `Step 3: Write ${sol.rawProduct.num}/${sol.rawProduct.den} as a mixed number`,
        promptTip: `Count how many full wholes (${sol.rawProduct.den}/${sol.rawProduct.den}) are filled, plus the leftover fraction.`,
        narration: `${sol.rawProduct.num}/${sol.rawProduct.den} equals ${sol.mixedLabel}.`,
      });
    } else {
      steps.push({
        phase: 'simplify',
        expectedFrac: sol.simplified,
        expectedLabel: formatFraction(sol.simplified),
        promptTitle: `Step 3: Simplify ${sol.rawProduct.num}/${sol.rawProduct.den}`,
        promptTip: 'Divide top and bottom by a common factor to write the simplest fraction.',
        narration: `${sol.rawProduct.num}/${sol.rawProduct.den} simplifies to ${formatFraction(sol.simplified)}.`,
      });
    }
  }

  return steps;
}

export function getFairShareStepFeedback(
  sol: FairShareSolution,
  step: FairShareStep,
  userWhole: number | null,
  userNum: number | null,
  userDen: number | null
): string {
  if (step.phase === 'bars') {
    if (userNum === null) return 'Enter a whole number for the numerator (top).';
    if (userNum === sol.people && sol.people !== sol.sandwiches) {
      return `Careful — ${sol.people} is the number of people (divisor). Put the number of sandwiches being shared on TOP.`;
    }
    return `Count the whole ${
      sol.sandwiches === 1 ? 'bar labeled Bar 1' : `bars labeled Bar 1 through Bar ${sol.sandwiches}`
    } — that count goes on top.`;
  }

  if (step.phase === 'slice') {
    if (userDen === null) return 'Enter a whole number for the denominator (bottom).';
    if (userDen === sol.sandwiches && sol.sandwiches !== sol.people) {
      return `Careful — ${sol.sandwiches} is the number of sandwiches (top). Count how many equal slices each bar is cut into for the bottom.`;
    }
    return `Look at one whole bar: count how many equal slices it is partitioned into for the denominator.`;
  }

  // simplify phase
  if (sol.isWhole) {
    if (userWhole === null) return 'Enter a whole number.';
    return `Divide ${sol.sandwiches} by ${sol.people}: how many whole bars do ${sol.sandwiches} pieces of size 1/${sol.people} make?`;
  }

  if (sol.isGreaterThanOne) {
    if (userWhole === null || userNum === null || userDen === null || userDen <= 0) {
      return 'Fill in the whole number, numerator, and denominator for the mixed number.';
    }
    const m = toMixedNumber(sol.simplified);
    const userFrac: Fraction = { num: userWhole * userDen + userNum, den: userDen };
    if (fractionsEqual(userFrac, sol.simplified) && (userWhole !== m.whole || userDen !== m.den)) {
      return 'Equivalent value! Make sure the fraction part is less than 1 and in simplest form.';
    }
    return `Group ${sol.people}/${sol.people} into 1 whole first, then write the leftover pieces over ${m.den}.`;
  }

  if (userNum === null || userDen === null || userDen <= 0) {
    return 'Enter both the numerator and denominator in simplest form.';
  }
  const userFrac: Fraction = { num: userNum, den: userDen };
  if (fractionsEqual(userFrac, sol.simplified)) {
    return `Equivalent value! Now divide both top and bottom by their common factor to reach simplest form.`;
  }
  return `Find a number that divides evenly into both ${sol.sandwiches} and ${sol.people} to simplify the fraction.`;
}

export function getWholeFracStepFeedback(
  sol: WholeTimesFractionSolution,
  step: WholeFracStep,
  userWhole: number | null,
  userNum: number | null,
  userDen: number | null
): string {
  if (step.phase === 'pieces') {
    if (userNum === null) return 'Enter a whole number for the total shaded pieces.';
    if (userNum === sol.whole + sol.frac.num && sol.whole * sol.frac.num !== sol.whole + sol.frac.num) {
      return `Multiply instead of adding! Count ${sol.whole} equal ${
        sol.whole === 1 ? 'group' : 'groups'
      } of ${sol.frac.num} shaded ${sol.frac.num === 1 ? 'piece' : 'pieces'}.`;
    }
    return `Multiply the whole number (${sol.whole}) by the numerator (${sol.frac.num}) to count all shaded pieces.`;
  }

  if (step.phase === 'denominator') {
    if (userDen === null) return 'Enter a whole number for the denominator.';
    if (userDen === sol.whole * sol.frac.den) {
      return `Don't multiply the denominator! Only the number of pieces changes — the size of each piece stays the same.`;
    }
    return `Look at one whole bar (W 1): how many equal parts make 1 whole? Keep that denominator!`;
  }

  const isWholeResult = sol.simplified.den === 1;
  const isMixedResult = sol.rawProduct.num >= sol.rawProduct.den && !isWholeResult;

  if (isWholeResult) {
    if (userWhole === null) return 'Enter a whole number.';
    return `Every ${sol.rawProduct.den}/${sol.rawProduct.den} makes 1 whole bar. How many full bars are shaded?`;
  }

  if (isMixedResult) {
    if (userWhole === null || userNum === null || userDen === null || userDen <= 0) {
      return 'Fill in the whole number, numerator, and denominator for the mixed number.';
    }
    const m = toMixedNumber(sol.simplified);
    const userFrac: Fraction = { num: userWhole * userDen + userNum, den: userDen };
    if (fractionsEqual(userFrac, sol.simplified) && (userWhole !== m.whole || userDen !== m.den)) {
      return 'Equivalent value! Make sure the leftover fraction is less than 1 and in simplest form.';
    }
    return `Check the model bars: count the completely filled whole bars first, then write the remaining shaded part.`;
  }

  if (userNum === null || userDen === null || userDen <= 0) {
    return 'Enter both numerator and denominator in simplest form.';
  }
  const userFrac: Fraction = { num: userNum, den: userDen };
  if (fractionsEqual(userFrac, sol.simplified)) {
    return 'Equivalent value! Divide both top and bottom by their common factor to write simplest form.';
  }
  return `Divide ${sol.rawProduct.num} and ${sol.rawProduct.den} by a common factor to simplify.`;
}

export function getFairShareFeedback(sol: FairShareSolution, user: Fraction | null): string {
  if (!user) return 'Enter a fraction using the numerator and denominator boxes.';
  if (fractionsEqual(user, sol.rawFraction)) return 'Exact match!';
  if (fractionsEqual(user, { num: sol.people, den: sol.sandwiches })) {
    return `Careful — flipped! The number being shared (${sol.sandwiches}) goes on TOP (numerator), and the number of people (${sol.people}) goes on BOTTOM (denominator).`;
  }
  return `Think: ${sol.sandwiches} divided by ${sol.people} puts the dividend (${sol.sandwiches}) on top as the numerator and the divisor (${sol.people}) on bottom as the denominator.`;
}

export function getWholeTimesFractionFeedback(sol: WholeTimesFractionSolution, user: Fraction | null): string {
  if (!user) return 'Enter a numerator and denominator.';
  if (fractionsEqual(user, sol.simplified)) return 'Exact match!';
  if (user.num === sol.whole * sol.frac.num && user.den === sol.whole * sol.frac.den) {
    return `Remember: only multiply the whole number by the NUMERATOR! The size of each piece (denominator ${sol.frac.den}) stays the same.`;
  }
  return `Add ${sol.frac.num}/${sol.frac.den} ${sol.whole} times: (${sol.whole} × ${sol.frac.num})/${sol.frac.den}.`;
}

export function generateFairShareProblem(prevKey?: string): { key: string; a: number; b: number } {
  const pool = FAIR_SHARE_PRESETS.filter((p) => `${p.a}/${p.b}` !== prevKey);
  const pick = (pool.length ? pool : FAIR_SHARE_PRESETS)[Math.floor(Math.random() * (pool.length || FAIR_SHARE_PRESETS.length))];
  return { key: `${pick.a}/${pick.b}`, a: pick.a, b: pick.b };
}

export function generateWholeFracProblem(prevKey?: string): { key: string; w: number; n: number; d: number } {
  const pool = WHOLE_FRAC_PRESETS.filter((p) => `${p.w}x${p.n}/${p.d}` !== prevKey);
  const pick = (pool.length ? pool : WHOLE_FRAC_PRESETS)[Math.floor(Math.random() * (pool.length || WHOLE_FRAC_PRESETS.length))];
  return { key: `${pick.w}x${pick.n}/${pick.d}`, w: pick.w, n: pick.n, d: pick.d };
}
