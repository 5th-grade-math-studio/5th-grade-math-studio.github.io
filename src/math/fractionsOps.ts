import {
  divideFractions,
  formatFraction,
  formatMixed,
  fractionsEqual,
  gcd,
  multiplyFractions,
  parseFractionInput,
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

export type AreaOpsStepPhase = 'overlapNum' | 'wholeDen' | 'simplify';

export interface AreaOpsStep {
  phase: AreaOpsStepPhase;
  promptTitle: string;
  promptTip: string;
  narration: string;
  expectedValue?: number;
  expectedFraction?: Fraction;
  expectedDisplay: string;
}

export type ScalingStepPhase = 'compareOne' | 'predict';

export interface ScalingStep {
  phase: ScalingStepPhase;
  promptTitle: string;
  promptTip: string;
  narration: string;
  expectedRelation: 'less' | 'equal' | 'greater';
  expectedDisplay: string;
}

export type UnitDivStepPhase = 'sliceCount' | 'answer';

export interface UnitDivStep {
  phase: UnitDivStepPhase;
  promptTitle: string;
  promptTip: string;
  narration: string;
  expectedValue?: number;
  expectedFraction?: Fraction;
  expectedDisplay: string;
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
  const overlapWord = overlapSquares === 1 ? 'overlap square' : 'overlap squares';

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
    narration: `${aLabel} × ${bLabel}: ${a.num} × ${b.num} = ${overlapSquares} ${overlapWord} out of ${squaresPerWhole} per whole = ${rawLabel}${eqSuffix}.`,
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
  const needsSimplify =
    sol.rawProduct.num !== sol.simplified.num || sol.rawProduct.den !== sol.simplified.den;
  return `Multiply the numerators (${sol.a.num} × ${sol.b.num}) and the denominators (${sol.a.den} × ${sol.b.den}) straight across${needsSimplify ? ', then simplify' : ''}.`;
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

function parseStrictPositiveInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const val = Number.parseInt(trimmed, 10);
  return Number.isInteger(val) && val > 0 ? val : null;
}

export function normalizeScalingStart(raw: string): string | null {
  const trimmed = raw.trim();
  if (!/^\d+(?:\.\d{1,3})?$/.test(trimmed)) return null;
  const [rawInt, rawFrac = ''] = trimmed.split('.');
  const intNorm = rawInt.replace(/^0+(?=\d)/, '');
  const fracNorm = rawFrac.replace(/0+$/, '');
  if (intNorm.length > 4) return null;
  if (intNorm === '0' && fracNorm.length === 0) return null;
  return fracNorm ? `${intNorm}.${fracNorm}` : intNorm;
}

export function validateAreaFractions(
  anRaw: string,
  adRaw: string,
  bnRaw: string,
  bdRaw: string
): { valid: boolean; a?: Fraction; b?: Fraction; error?: string } {
  const an = parseStrictPositiveInt(anRaw);
  const ad = parseStrictPositiveInt(adRaw);
  const bn = parseStrictPositiveInt(bnRaw);
  const bd = parseStrictPositiveInt(bdRaw);

  if (an === null || ad === null || bn === null || bd === null) {
    return { valid: false, error: 'Enter positive whole numbers for both fractions.' };
  }
  if (ad < 2 || ad > 6 || bd < 2 || bd > 6) {
    return { valid: false, error: 'Use denominators from 2 to 6 so the grid stays clear.' };
  }
  if (an < 1 || an > 9 || bn < 1 || bn > 9 || Math.ceil(an / ad) * ad > 12 || Math.ceil(bn / bd) * bd > 12) {
    return { valid: false, error: 'Keep numerators small enough to fit inside a 12-part model.' };
  }
  return { valid: true, a: { num: an, den: ad }, b: { num: bn, den: bd } };
}

export function validateScalingInput(
  startRaw: string,
  fnRaw: string,
  fdRaw: string
): { valid: boolean; startValue?: string; factor?: Fraction; error?: string } {
  const startValue = normalizeScalingStart(startRaw);
  if (!startValue) {
    return { valid: false, error: 'Enter a positive starting number (up to 4 digits and 3 decimal places).' };
  }
  const fn = parseStrictPositiveInt(fnRaw);
  const fd = parseStrictPositiveInt(fdRaw);
  if (fn === null || fd === null) {
    return { valid: false, error: 'Enter positive whole numbers for the scaling numerator and denominator.' };
  }
  if (fd < 2 || fd > 8) {
    return { valid: false, error: 'Use a scaling denominator from 2 to 8.' };
  }
  if (fn < 1 || fn > 12) {
    return { valid: false, error: 'Use a scaling numerator from 1 to 12.' };
  }
  return { valid: true, startValue, factor: { num: fn, den: fd } };
}

export function validateUnitDivInput(
  kindRaw: string,
  wholeRaw: string,
  denRaw: string
): { valid: boolean; kind?: 'whole-by-unit' | 'unit-by-whole'; whole?: number; unitDen?: number; error?: string } {
  if (kindRaw !== 'whole-by-unit' && kindRaw !== 'unit-by-whole') {
    return { valid: false, error: 'Choose Whole ÷ Unit or Unit ÷ Whole.' };
  }
  const whole = parseStrictPositiveInt(wholeRaw);
  const unitDen = parseStrictPositiveInt(denRaw);
  if (whole === null || unitDen === null || whole < 2 || whole > 6 || unitDen < 2 || unitDen > 6) {
    return { valid: false, error: 'Use whole numbers and denominators from 2 to 6.' };
  }
  return { valid: true, kind: kindRaw, whole, unitDen };
}

export function buildAreaOpsSteps(sol: AreaFracSolution): AreaOpsStep[] {
  const overlappingWord = sol.overlapSquares === 1 ? 'overlapping square' : 'overlapping squares';
  const steps: AreaOpsStep[] = [
    {
      phase: 'overlapNum',
      promptTitle: `Step 1: How many overlapping squares (${sol.a.num} × ${sol.b.num}) are shaded by both fractions?`,
      promptTip: 'Multiply the numerators (shaded columns × shaded rows).',
      narration: `${sol.a.num} × ${sol.b.num} = ${sol.overlapSquares} ${overlappingWord}.`,
      expectedValue: sol.overlapSquares,
      expectedDisplay: String(sol.overlapSquares),
    },
    {
      phase: 'wholeDen',
      promptTitle: `Step 2: How many equal squares (${sol.a.den} × ${sol.b.den}) make one 1×1 whole?`,
      promptTip: 'Multiply the denominators to count all equal parts in 1 whole.',
      narration: `${sol.a.den} × ${sol.b.den} = ${sol.squaresPerWhole} parts per whole, making ${sol.overlapSquares}/${sol.squaresPerWhole}.`,
      expectedValue: sol.squaresPerWhole,
      expectedDisplay: String(sol.squaresPerWhole),
    },
  ];

  const needsSimplify =
    sol.simplified.num !== sol.rawProduct.num ||
    sol.simplified.den !== sol.rawProduct.den ||
    sol.rawProduct.num >= sol.rawProduct.den;

  if (needsSimplify) {
    steps.push({
      phase: 'simplify',
      promptTitle: `Step 3: Write ${sol.overlapSquares}/${sol.squaresPerWhole} in simplest form${
        sol.rawProduct.num >= sol.rawProduct.den ? ' (or as a whole / mixed number)' : ''
      }.`,
      promptTip:
        sol.rawProduct.num >= sol.rawProduct.den
          ? 'Pull out full wholes and simplify any leftover fraction.'
          : `Divide top and bottom by a common factor (${gcd(sol.overlapSquares, sol.squaresPerWhole)}).`,
      narration: sol.narration,
      expectedFraction: sol.simplified,
      expectedDisplay: sol.mixedLabel,
    });
  }

  return steps;
}

export function checkAreaStepAnswer(
  sol: AreaFracSolution,
  step: AreaOpsStep,
  userRaw: string
): boolean {
  const trimmed = userRaw.trim();
  if (!trimmed) return false;
  if (step.phase === 'overlapNum') {
    return parseStrictPositiveInt(trimmed) === sol.overlapSquares;
  }
  if (step.phase === 'wholeDen') {
    return parseStrictPositiveInt(trimmed) === sol.squaresPerWhole;
  }
  const parsed = parseFractionInput(trimmed);
  if (!parsed || !fractionsEqual(parsed, sol.simplified)) return false;
  if (parsed.den !== sol.simplified.den) return false;
  const alreadyIrreducibleImproper =
    sol.rawProduct.den === sol.simplified.den &&
    sol.rawProduct.num >= sol.rawProduct.den &&
    sol.simplified.den > 1;
  if (alreadyIrreducibleImproper && !trimmed.includes(' ')) {
    return false;
  }
  return true;
}

export function getAreaStepFeedback(sol: AreaFracSolution, step: AreaOpsStep, userRaw: string): string {
  const trimmed = userRaw.trim();
  if (!trimmed) return 'Type a number first, or tap a row in Area Helper.';

  if (step.phase === 'overlapNum') {
    const val = parseStrictPositiveInt(trimmed);
    if (val === sol.overlapSquares) return step.narration;
    if (val === sol.a.num + sol.b.num) {
      return `Careful — multiply the numerators (${sol.a.num} × ${sol.b.num}), do NOT add!`;
    }
    return `Count the rectangle of ${sol.a.num} shaded columns by ${sol.b.num} shaded rows: multiply ${sol.a.num} × ${sol.b.num}.`;
  }

  if (step.phase === 'wholeDen') {
    const val = parseStrictPositiveInt(trimmed);
    if (val === sol.squaresPerWhole) return step.narration;
    if (val === sol.a.den + sol.b.den) {
      return `Careful — multiply the denominators (${sol.a.den} × ${sol.b.den}), do NOT add!`;
    }
    return `Look inside one 1×1 whole box: ${sol.a.den} columns × ${sol.b.den} rows — multiply ${sol.a.den} × ${sol.b.den}.`;
  }

  const parsed = parseFractionInput(trimmed);
  if (!parsed) return 'Enter a whole number, fraction (like 1/2), or mixed number (like 1 1/4).';
  if (checkAreaStepAnswer(sol, step, trimmed)) return sol.narration;
  if (fractionsEqual(parsed, sol.simplified)) {
    if (parsed.den !== sol.simplified.den) {
      return `Equivalent value! Now divide top and bottom by their common factor to reach simplest form.`;
    }
    return `Equivalent value! Pull out full wholes to write ${sol.overlapSquares}/${sol.squaresPerWhole} as a mixed number.`;
  }
  if (parsed.num === sol.a.num + sol.b.num && parsed.den === sol.a.den + sol.b.den) {
    return 'Careful — multiply straight across, do NOT add!';
  }
  return `Start from ${sol.overlapSquares}/${sol.squaresPerWhole} and simplify${
    sol.rawProduct.num >= sol.rawProduct.den ? ' or convert into wholes and leftover parts' : ''
  }.`;
}

export function buildScalingSteps(sol: ScalingSolution): ScalingStep[] {
  const sym = sol.relation === 'less' ? '<' : sol.relation === 'greater' ? '>' : '=';
  return [
    {
      phase: 'compareOne',
      promptTitle: `Step 1: Compare the scaling factor ${sol.factorLabel} to 1.`,
      promptTip: `Compare the numerator (${sol.factor.num}) with the denominator (${sol.factor.den}).`,
      narration: `${sol.factor.num} ${sym} ${sol.factor.den}, so ${sol.factorLabel} ${sym} 1.`,
      expectedRelation: sol.relation,
      expectedDisplay: `${sym} 1`,
    },
    {
      phase: 'predict',
      promptTitle: `Step 2: Predict how ${sol.startValue} × ${sol.factorLabel} compares to ${sol.startValue}.`,
      promptTip: 'Factors < 1 shrink, factors = 1 keep it the same, and factors > 1 grow.',
      narration: sol.explanation,
      expectedRelation: sol.relation,
      expectedDisplay: sol.relation === 'less' ? 'Less than' : sol.relation === 'greater' ? 'Greater than' : 'Equal to',
    },
  ];
}

export function getScalingStepFeedback(
  sol: ScalingSolution,
  step: ScalingStep,
  guess: 'less' | 'equal' | 'greater'
): string {
  if (guess === step.expectedRelation) return step.narration;
  if (step.phase === 'compareOne') {
    return `Compare the numerator (${sol.factor.num}) and denominator (${sol.factor.den}) of ${sol.factorLabel}: if top < bottom it is < 1, if top = bottom it is = 1, and if top > bottom it is > 1.`;
  }
  return getScalingFeedback(sol, guess);
}

export function buildUnitDivSteps(sol: UnitFractionDivSolution): UnitDivStep[] {
  if (sol.kind === 'whole-by-unit') {
    return [
      {
        phase: 'sliceCount',
        promptTitle: `Step 1: Into how many 1/${sol.unitDen} pieces is each 1 whole bar cut?`,
        promptTip: `Look at the unit fraction 1/${sol.unitDen} — the denominator tells how many pieces fit in 1 whole.`,
        narration: `Each 1 whole bar splits into ${sol.unitDen} pieces of size 1/${sol.unitDen}.`,
        expectedValue: sol.unitDen,
        expectedDisplay: String(sol.unitDen),
      },
      {
        phase: 'answer',
        promptTitle: `Step 2: How many total 1/${sol.unitDen} pieces fit inside ${sol.whole} wholes?`,
        promptTip: `Count ${sol.whole} wholes × ${sol.unitDen} pieces per whole.`,
        narration: sol.narration,
        expectedFraction: sol.answer,
        expectedDisplay: sol.answerLabel,
      },
    ];
  }

  return [
    {
      phase: 'sliceCount',
      promptTitle: `Step 1: Into how many equal slices are we sharing the 1/${sol.unitDen} piece?`,
      promptTip: `We are dividing 1/${sol.unitDen} by ${sol.whole}.`,
      narration: `We split the 1/${sol.unitDen} amber piece into ${sol.whole} equal smaller slices.`,
      expectedValue: sol.whole,
      expectedDisplay: String(sol.whole),
    },
    {
      phase: 'answer',
      promptTitle: `Step 2: What fraction of 1 whole is a single green slice?`,
      promptTip: `All ${sol.unitDen} original parts split into ${sol.whole} slices each makes ${sol.unitDen} × ${sol.whole} total slices in 1 whole.`,
      narration: sol.narration,
      expectedFraction: sol.answer,
      expectedDisplay: sol.answerLabel,
    },
  ];
}

export function checkUnitDivStepAnswer(
  sol: UnitFractionDivSolution,
  step: UnitDivStep,
  userRaw: string
): boolean {
  const trimmed = userRaw.trim();
  if (!trimmed) return false;
  if (step.phase === 'sliceCount') {
    return parseStrictPositiveInt(trimmed) === step.expectedValue;
  }
  const parsed = parseFractionInput(trimmed);
  return Boolean(parsed && fractionsEqual(parsed, sol.answer));
}

export function getUnitDivStepFeedback(
  sol: UnitFractionDivSolution,
  step: UnitDivStep,
  userRaw: string
): string {
  const trimmed = userRaw.trim();
  if (!trimmed) return 'Type a number or tap a row in Division Helper.';

  if (step.phase === 'sliceCount') {
    const val = parseStrictPositiveInt(trimmed);
    if (val === step.expectedValue) return step.narration;
    return sol.kind === 'whole-by-unit'
      ? `Check the denominator of 1/${sol.unitDen}: each whole holds that many 1/${sol.unitDen} pieces.`
      : `We are dividing 1/${sol.unitDen} by ${sol.whole} — how many equal shares is the amber piece split into?`;
  }

  const parsed = parseFractionInput(trimmed);
  return getUnitDivFeedback(sol, parsed);
}
