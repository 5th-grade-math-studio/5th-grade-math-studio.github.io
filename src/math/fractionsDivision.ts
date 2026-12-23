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
    unitCopyLabel: `${w} copies of ${n}/${d} = ${w * n}/${d}${
      m.whole > 0 ? ` = ${mixedLabel}` : simplified.den !== d ? ` = ${formatFraction(simplified)}` : ''
    }`,
    narration: `Multiply the whole number by the numerator (keep the denominator ${d}): (${w} × ${n})/${d} = ${w * n}/${d}${
      mixedLabel !== `${w * n}/${d}` ? ` = ${mixedLabel}` : ''
    }.`,
  };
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
