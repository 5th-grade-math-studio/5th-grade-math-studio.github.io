import {
  divideFractions,
  formatFraction,
  formatMixed,
  fractionsEqual,
  gcd,
  multiplyFractions,
  type Fraction,
} from './fractions.ts';

export interface AreaFracSolution {
  a: Fraction;
  b: Fraction;
  aWhole: number; // grid width in wholes (>= 1)
  bWhole: number; // grid height in wholes (>= 1)
  overlapSquares: number;
  squaresPerWhole: number;
  rawProduct: Fraction;
  simplified: Fraction;
  mixedLabel: string;
  aLabel: string;
  bLabel: string;
  narration: string;
}

export interface ScalingSolution {
  startValue: string;
  factorLabel: string;
  factor: Fraction;
  relation: 'less' | 'equal' | 'greater';
  explanation: string;
}

export interface UnitFractionDivSolution {
  kind: 'whole-by-unit' | 'unit-by-whole';
  whole: number;
  unitDen: number;
  equationLabel: string;
  answer: Fraction;
  answerLabel: string;
  narration: string;
}

export const AREA_FRAC_PRESETS: Array<{ label: string; tag: string; a: Fraction; b: Fraction }> = [
  { label: '2/3 × 3/4', tag: 'Proper', a: { num: 2, den: 3 }, b: { num: 3, den: 4 } },
  { label: '1/2 × 3/5', tag: 'Proper', a: { num: 1, den: 2 }, b: { num: 3, den: 5 } },
  { label: '3/2 × 2/3', tag: 'Mixed 1 1/2', a: { num: 3, den: 2 }, b: { num: 2, den: 3 } },
  { label: '5/4 × 3/4', tag: '1 1/4 × 3/4', a: { num: 5, den: 4 }, b: { num: 3, den: 4 } },
];

export const SCALING_PRESETS: Array<{ startValue: string; factor: Fraction; label: string }> = [
  { startValue: '8', factor: { num: 3, den: 4 }, label: '8 × 3/4' },
  { startValue: '6', factor: { num: 4, den: 4 }, label: '6 × 4/4' },
  { startValue: '5', factor: { num: 3, den: 2 }, label: '5 × 3/2' },
  { startValue: '12', factor: { num: 2, den: 5 }, label: '12 × 2/5' },
  { startValue: '9', factor: { num: 5, den: 3 }, label: '9 × 5/3' },
  { startValue: '4.5', factor: { num: 3, den: 3 }, label: '4.5 × 3/3' },
];

export const UNIT_DIV_PRESETS: Array<{
  label: string;
  tag: string;
  kind: 'whole-by-unit' | 'unit-by-whole';
  whole: number;
  unitDen: number;
}> = [
  { label: '3 ÷ 1/4', tag: 'Whole ÷ Unit', kind: 'whole-by-unit', whole: 3, unitDen: 4 },
  { label: '1/4 ÷ 3', tag: 'Unit ÷ Whole', kind: 'unit-by-whole', whole: 3, unitDen: 4 },
  { label: '4 ÷ 1/3', tag: 'Whole ÷ Unit', kind: 'whole-by-unit', whole: 4, unitDen: 3 },
  { label: '1/2 ÷ 5', tag: 'Unit ÷ Whole', kind: 'unit-by-whole', whole: 5, unitDen: 2 },
];

function formatExactAreaLabel(f: Fraction): string {
  if (f.num < f.den || f.num % f.den === 0) return `${f.num}/${f.den}`;
  return `${Math.floor(f.num / f.den)} ${f.num % f.den}/${f.den}`;
}

export function solveAreaFractionMultiply(a: Fraction, b: Fraction): AreaFracSolution {
  const aWhole = Math.max(1, Math.ceil(a.num / a.den));
  const bWhole = Math.max(1, Math.ceil(b.num / b.den));
  const squaresPerWhole = a.den * b.den;
  const overlapSquares = a.num * b.num;
  const rawProduct: Fraction = { num: overlapSquares, den: squaresPerWhole };
  const simplified = multiplyFractions(a, b);
  const mixedLabel = formatMixed(simplified);
  const aLabel = formatExactAreaLabel(a);
  const bLabel = formatExactAreaLabel(b);
  const rawLabel = `${overlapSquares}/${squaresPerWhole}`;
  const eqSuffix = mixedLabel === rawLabel ? '' : ` = ${mixedLabel}`;

  return {
    a,
    b,
    aWhole,
    bWhole,
    overlapSquares,
    squaresPerWhole,
    rawProduct,
    simplified,
    mixedLabel,
    aLabel,
    bLabel,
    narration: `${aLabel} × ${bLabel}: ${a.num} × ${b.num} = ${overlapSquares} overlap squares out of ${squaresPerWhole} per whole = ${rawLabel}${eqSuffix}.`,
  };
}

export function solveScaling(startValue: string, factor: Fraction): ScalingSolution {
  const relation: 'less' | 'equal' | 'greater' =
    factor.num < factor.den ? 'less' : factor.num > factor.den ? 'greater' : 'equal';
  const factorLabel = formatFraction(factor, false);
  const explanation =
    relation === 'less'
      ? `Since ${factorLabel} < 1, multiplying ${startValue} by ${factorLabel} shrinks it — the product is LESS than ${startValue}!`
      : relation === 'greater'
        ? `Since ${factorLabel} > 1, multiplying ${startValue} by ${factorLabel} stretches it — the product is GREATER than ${startValue}!`
        : `Since ${factorLabel} = 1, multiplying ${startValue} by ${factorLabel} keeps it the SAME — EQUAL to ${startValue}!`;
  return { startValue, factorLabel, factor, relation, explanation };
}

export function solveUnitFractionDivision(
  kind: 'whole-by-unit' | 'unit-by-whole',
  whole: number,
  unitDen: number
): UnitFractionDivSolution {
  const w = Math.max(2, Math.min(6, Math.round(whole)));
  const d = Math.max(2, Math.min(6, Math.round(unitDen)));

  if (kind === 'whole-by-unit') {
    const answer = divideFractions({ num: w, den: 1 }, { num: 1, den: d });
    return {
      kind,
      whole: w,
      unitDen: d,
      equationLabel: `${w} ÷ 1/${d} = ${answer.num}`,
      answer,
      answerLabel: String(answer.num),
      narration: `How many 1/${d} pieces fit inside ${w} wholes? Each whole holds ${d} pieces, so ${w} × ${d} = ${w * d} pieces!`,
    };
  }

  const answer = divideFractions({ num: 1, den: d }, { num: w, den: 1 });
  const label = `1/${w * d}`;
  return {
    kind,
    whole: w,
    unitDen: d,
    equationLabel: `1/${d} ÷ ${w} = ${label}`,
    answer,
    answerLabel: label,
    narration: `Split 1/${d} into ${w} equal slices: each tiny slice is 1/(${d}×${w}) = ${label} of the whole.`,
  };
}

export function getAreaFractionFeedback(sol: AreaFracSolution, user: Fraction | null): string {
  if (!user) return 'Enter a numerator and denominator.';
  if (fractionsEqual(user, sol.simplified)) return 'Exact match!';
  if (user.num === sol.a.num + sol.b.num && user.den === sol.a.den + sol.b.den) {
    return 'Careful — multiply straight across (top × top, bottom × bottom), do NOT add!';
  }
  return `Multiply the numerators (${sol.a.num} × ${sol.b.num}) and the denominators (${sol.a.den} × ${sol.b.den}) straight across, then simplify if needed.`;
}

export function getUnitDivFeedback(sol: UnitFractionDivSolution, user: Fraction | null): string {
  if (!user) return 'Enter a whole number or fraction.';
  if (fractionsEqual(user, sol.answer)) return 'Exact match!';
  const opposite =
    sol.kind === 'whole-by-unit'
      ? { num: 1, den: sol.whole * sol.unitDen }
      : { num: sol.whole * sol.unitDen, den: 1 };
  if (fractionsEqual(user, opposite)) {
    return sol.kind === 'whole-by-unit'
      ? `Watch the order! ${sol.whole} ÷ 1/${sol.unitDen} asks how many tiny 1/${sol.unitDen} pieces fit inside ${sol.whole} wholes — that's a BIG whole number, not a fraction.`
      : `Watch the order! 1/${sol.unitDen} ÷ ${sol.whole} shares a small piece equally among ${sol.whole} — that makes a TINY fraction, not a whole number.`;
  }
  return sol.kind === 'whole-by-unit'
    ? `Count how many 1/${sol.unitDen} pieces fit inside ${sol.whole} wholes (each whole holds ${sol.unitDen} pieces).`
    : `Picture splitting one 1/${sol.unitDen} piece into ${sol.whole} equal slices — what fraction of the whole is one slice?`;
}

export function getScalingFeedback(sol: ScalingSolution, guess: 'less' | 'equal' | 'greater'): string {
  if (guess === sol.relation) return sol.explanation;
  if (sol.relation === 'less') {
    return `Look closely at the factor ${sol.factorLabel}: the numerator (${sol.factor.num}) is smaller than the denominator (${sol.factor.den}), so ${sol.factorLabel} < 1 — multiplying by less than 1 makes ${sol.startValue} SMALLER.`;
  }
  if (sol.relation === 'greater') {
    return `Look closely at the factor ${sol.factorLabel}: the numerator (${sol.factor.num}) is bigger than the denominator (${sol.factor.den}), so ${sol.factorLabel} > 1 — multiplying by more than 1 makes ${sol.startValue} BIGGER.`;
  }
  return `Look closely at the factor ${sol.factorLabel}: the numerator equals the denominator, so ${sol.factorLabel} = 1 — multiplying by 1 keeps ${sol.startValue} EQUAL.`;
}

export function generateRandomAreaFraction(): { a: Fraction; b: Fraction } {
  const dens = [2, 3, 4, 5];
  const dA = dens[Math.floor(Math.random() * dens.length)];
  const dB = dens[Math.floor(Math.random() * dens.length)];
  const numsA = Array.from({ length: dA - 1 }, (_, i) => i + 1).filter((n) => gcd(n, dA) === 1);
  const numsB = Array.from({ length: dB - 1 }, (_, i) => i + 1).filter((n) => gcd(n, dB) === 1);
  const nA = numsA[Math.floor(Math.random() * numsA.length)];
  const nB = numsB[Math.floor(Math.random() * numsB.length)];
  return { a: { num: nA, den: dA }, b: { num: nB, den: dB } };
}

export function generateRandomScaling(): { startValue: string; factor: Fraction } {
  const starts = ['4', '5', '6', '8', '9', '10', '12', '4.5'];
  const factors: Fraction[] = [
    { num: 2, den: 3 },
    { num: 3, den: 4 },
    { num: 2, den: 5 },
    { num: 3, den: 3 },
    { num: 4, den: 4 },
    { num: 3, den: 2 },
    { num: 5, den: 4 },
    { num: 5, den: 3 },
  ];
  return {
    startValue: starts[Math.floor(Math.random() * starts.length)],
    factor: factors[Math.floor(Math.random() * factors.length)],
  };
}

export function generateRandomUnitDiv(): {
  kind: 'whole-by-unit' | 'unit-by-whole';
  whole: number;
  unitDen: number;
} {
  const kind: 'whole-by-unit' | 'unit-by-whole' = Math.random() < 0.5 ? 'whole-by-unit' : 'unit-by-whole';
  const whole = Math.floor(Math.random() * 4) + 2; // 2..5
  const unitDen = Math.floor(Math.random() * 4) + 2; // 2..5
  return { kind, whole, unitDen };
}
