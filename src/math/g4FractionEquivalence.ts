import {
  compareFractions,
  formatFraction,
  fractionsEqual,
  gcd,
  lcm,
  simplifyFraction,
  type Fraction,
} from './fractions.ts';

export type G4Unit2Tab = 'equivalent' | 'benchmarks' | 'compare';

export type BenchmarkClass =
  | 'zero'
  | 'less-than-half'
  | 'half'
  | 'between-half-and-one'
  | 'one'
  | 'greater-than-one';

export const G4_EQUIV_DENOMS = [2, 3, 4, 5, 6, 8, 10, 12] as const;
export const G4_BASE_DENOMS = [2, 3, 4, 5, 6] as const;
export const G4_SCALE_FACTORS = [2, 3, 4, 5, 6] as const;

export const EQUIV_PRESETS: Array<{ n: number; d: number; k: number }> = [
  { n: 1, d: 2, k: 3 },
  { n: 2, d: 3, k: 4 },
  { n: 3, d: 4, k: 3 },
  { n: 2, d: 5, k: 2 },
  { n: 3, d: 6, k: 2 },
  { n: 5, d: 6, k: 2 },
];

export const BENCHMARK_PRESETS: Array<{ n: number; d: number }> = [
  { n: 3, d: 8 },
  { n: 4, d: 8 },
  { n: 5, d: 8 },
  { n: 2, d: 5 },
  { n: 7, d: 10 },
  { n: 5, d: 12 },
];

export const COMPARE_PRESETS: Array<{ n1: number; d1: number; n2: number; d2: number }> = [
  { n1: 2, d1: 3, n2: 3, d2: 5 },
  { n1: 3, d1: 4, n2: 5, d2: 8 },
  { n1: 2, d1: 6, n2: 1, d2: 3 },
  { n1: 3, d1: 8, n2: 3, d2: 5 },
  { n1: 5, d1: 6, n2: 7, d2: 8 },
  { n1: 4, d1: 10, n2: 1, d2: 2 },
];

export interface ValidatedFraction {
  valid: boolean;
  num: number;
  den: number;
  error?: string;
}

export interface EquivalentFractionBuild {
  original: Fraction;
  scaled: Fraction;
  factor: number;
  equationLabel: string;
}

export interface EquivalentGuessFeedback {
  ok: boolean;
  kind:
    | 'exact'
    | 'invalid'
    | 'same-fraction'
    | 'additive-trap'
    | 'only-num-changed'
    | 'only-den-changed'
    | 'wrong-scale';
  message: string;
}

export interface BenchmarkFeedback {
  ok: boolean;
  actualSymbol: '<' | '=' | '>';
  classification: BenchmarkClass;
  message: string;
}

export interface FractionCompareSummary {
  symbol: '<' | '=' | '>';
  commonDen: number;
  scaledANum: number;
  scaledBNum: number;
  benchmarkA: BenchmarkClass;
  benchmarkB: BenchmarkClass;
  benchmarkHint: string;
  explanation: string;
}

export interface FractionCompareFeedback {
  ok: boolean;
  kind: 'exact' | 'larger-den-trap' | 'numerator-only-trap' | 'wrong';
  actualSymbol: '<' | '=' | '>';
  message: string;
}

export interface Unit2DemoStep {
  stepNumber: number;
  title: string;
  narration: string;
  showScaledStrip?: boolean;
  showAlignmentLine?: boolean;
  showBenchmarkHalf?: boolean;
  showFractionA?: boolean;
  showFractionB?: boolean;
  showCommonSplit?: boolean;
  showResult?: boolean;
}

export type G4Unit2SprintProblem =
  | {
      kind: 'equivalent-missing';
      id: string;
      tab: 'equivalent';
      baseNum: number;
      baseDen: number;
      targetDen: number;
      multiplier: number;
      answer: number;
      prompt: string;
      explanation: string;
    }
  | {
      kind: 'benchmark-sort';
      id: string;
      tab: 'benchmarks';
      num: number;
      den: number;
      answer: '<' | '=' | '>';
      prompt: string;
      explanation: string;
    }
  | {
      kind: 'compare-pair';
      id: string;
      tab: 'compare';
      a: Fraction;
      b: Fraction;
      answer: '<' | '=' | '>';
      prompt: string;
      explanation: string;
    };

export function validateFractionInput(
  num: number,
  den: number,
  maxDen = 24
): ValidatedFraction {
  if (!Number.isInteger(num) || !Number.isInteger(den)) {
    return { valid: false, num: 1, den: 2, error: 'Use whole numbers for numerator and denominator.' };
  }
  if (den <= 0) {
    return { valid: false, num: 1, den: 2, error: 'Denominator must be greater than 0.' };
  }
  if (den > maxDen) {
    return { valid: false, num: 1, den: 2, error: `Keep the denominator at or below ${maxDen}.` };
  }
  if (num < 0) {
    return { valid: false, num: 0, den, error: 'Numerator must be 0 or greater.' };
  }
  if (num > den) {
    return {
      valid: false,
      num: den,
      den,
      error: `Keep the numerator at or below ${den} for 0 to 1 fraction strips.`,
    };
  }
  return { valid: true, num, den };
}

export function buildEquivalentFraction(
  num: number,
  den: number,
  factor: number
): EquivalentFractionBuild {
  const safeDen = Number.isInteger(den) && den >= 1 ? den : 2;
  const safeNum = Number.isInteger(num) && num >= 0 ? num : 1;
  const safeFactor = Number.isInteger(factor) && factor >= 1 ? factor : 1;
  const scaledNum = safeNum * safeFactor;
  const scaledDen = safeDen * safeFactor;
  return {
    original: { num: safeNum, den: safeDen },
    scaled: { num: scaledNum, den: scaledDen },
    factor: safeFactor,
    equationLabel: `${safeNum}/${safeDen} = (${safeNum} × ${safeFactor})/(${safeDen} × ${safeFactor}) = ${scaledNum}/${scaledDen}`,
  };
}

export function getSimplificationDivisors(num: number, den: number): number[] {
  if (!Number.isInteger(num) || !Number.isInteger(den) || den <= 0 || num <= 0) return [];
  const g = gcd(num, den);
  const divs: number[] = [];
  for (let d = 2; d <= g; d += 1) {
    if (g % d === 0) divs.push(d);
  }
  return divs;
}

export function checkEquivalentGuess(
  baseNum: number,
  baseDen: number,
  guessNum: number,
  guessDen: number
): EquivalentGuessFeedback {
  if (
    !Number.isInteger(baseNum) ||
    !Number.isInteger(baseDen) ||
    baseDen <= 0 ||
    !Number.isInteger(guessNum) ||
    !Number.isInteger(guessDen) ||
    guessDen <= 0 ||
    guessNum < 0
  ) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Enter whole numbers with a denominator greater than 0.',
    };
  }

  if (guessNum === baseNum && guessDen === baseDen) {
    return {
      ok: false,
      kind: 'same-fraction',
      message: `${guessNum}/${guessDen} is the exact same fraction! Try multiplying or dividing both top and bottom by a whole number greater than 1.`,
    };
  }

  // Exact integer cross-multiplication (no floats)
  if (guessNum * baseDen === baseNum * guessDen) {
    if (guessDen > baseDen && guessDen % baseDen === 0 && guessNum % baseNum === 0) {
      const k = guessDen / baseDen;
      return {
        ok: true,
        kind: 'exact',
        message: `Exact match! ${baseNum}/${baseDen} × ${k}/${k} = ${guessNum}/${guessDen}. Both strips cover the exact same length.`,
      };
    }
    if (baseDen > guessDen && baseDen % guessDen === 0 && baseNum % guessNum === 0) {
      const k = baseDen / guessDen;
      return {
        ok: true,
        kind: 'exact',
        message: `Exact match! Dividing top and bottom of ${baseNum}/${baseDen} by ${k} gives ${guessNum}/${guessDen}.`,
      };
    }
    const simp = simplifyFraction({ num: baseNum, den: baseDen });
    return {
      ok: true,
      kind: 'exact',
      message: `Exact match! ${baseNum}/${baseDen} and ${guessNum}/${guessDen} both simplify to ${formatFraction(simp)}, so they name the exact same amount.`,
    };
  }

  // Additive misconception trap: added the same whole number to top & bottom
  const diffNum = guessNum - baseNum;
  const diffDen = guessDen - baseDen;
  if (diffNum === diffDen && guessNum !== baseNum) {
    return {
      ok: false,
      kind: 'additive-trap',
      message:
        'Watch out! Adding the same number to top and bottom changes the fraction\'s value. Multiply or divide BOTH numerator and denominator by the same number!',
    };
  }

  // Changed only numerator or only denominator
  if (guessNum === baseNum && guessDen !== baseDen) {
    return {
      ok: false,
      kind: 'only-den-changed',
      message: `You changed only the denominator (${baseDen} → ${guessDen}) and kept ${baseNum} on top! Cutting the whole into ${guessDen} ${guessDen === 1 ? 'piece' : 'pieces'} changes each piece's size, so the numerator must scale by the same factor too.`,
    };
  }

  if (guessDen === baseDen && guessNum !== baseNum) {
    return {
      ok: false,
      kind: 'only-num-changed',
      message: `You changed only the numerator (${baseNum} → ${guessNum}) while keeping denominator ${baseDen}. With the same piece size, ${guessNum}/${guessDen} is a different amount than ${baseNum}/${baseDen}.`,
    };
  }

  if (guessDen % baseDen === 0) {
    const k = guessDen / baseDen;
    return {
      ok: false,
      kind: 'wrong-scale',
      message: `To turn ${baseDen} into ${guessDen}, we multiply by ${k}. Multiply the numerator ${baseNum} by ${k} too (instead of ${guessNum})!`,
    };
  }

  return {
    ok: false,
    kind: 'wrong-scale',
    message: `${guessNum}/${guessDen} does not cover the same length as ${baseNum}/${baseDen}. Multiply or divide both top and bottom by the exact same whole number.`,
  };
}

export function classifyBenchmark(num: number, den: number): BenchmarkClass {
  if (!Number.isInteger(num) || !Number.isInteger(den) || den <= 0) {
    return 'zero';
  }
  if (num <= 0) return 'zero';
  if (num > den) return 'greater-than-one';
  if (num === den) return 'one';
  const twiceNum = 2 * num;
  if (twiceNum < den) return 'less-than-half';
  if (twiceNum === den) return 'half';
  return 'between-half-and-one';
}

export function benchmarkLabel(cls: BenchmarkClass): string {
  switch (cls) {
    case 'zero':
      return 'Equal to 0';
    case 'less-than-half':
      return 'Less than 1/2';
    case 'half':
      return 'Equal to 1/2';
    case 'between-half-and-one':
      return 'Between 1/2 and 1';
    case 'one':
      return 'Equal to 1 whole';
    case 'greater-than-one':
      return 'Greater than 1';
  }
}

export function compareToHalf(num: number, den: number): '<' | '=' | '>' {
  const lhs = 2 * num;
  if (lhs < den) return '<';
  if (lhs > den) return '>';
  return '=';
}

export function getBenchmarkCompareFeedback(
  num: number,
  den: number,
  guessSymbol: '<' | '=' | '>'
): BenchmarkFeedback {
  const actualSymbol = compareToHalf(num, den);
  const classification = classifyBenchmark(num, den);
  const halfNumLabel =
    den % 2 === 0
      ? `${den / 2}/${den}`
      : `halfway between ${Math.floor(den / 2)}/${den} and ${Math.ceil(den / 2)}/${den}`;

  if (guessSymbol === actualSymbol) {
    if (actualSymbol === '=') {
      return {
        ok: true,
        actualSymbol,
        classification,
        message: `Spot on! ${num}/${den} = 1/2 because ${num} is exactly half of ${den} (2 × ${num} = ${den}).`,
      };
    }
    if (actualSymbol === '<') {
      return {
        ok: true,
        actualSymbol,
        classification,
        message: `Correct! ${num}/${den} < 1/2 because half of ${den} parts is ${halfNumLabel}, and ${num} ${num === 1 ? 'part' : 'parts'} is less than half.`,
      };
    }
    return {
      ok: true,
      actualSymbol,
      classification,
      message: `Correct! ${num}/${den} > 1/2 because half of ${den} parts is ${halfNumLabel}, and ${num} ${num === 1 ? 'part' : 'parts'} is more than half.`,
    };
  }

  return {
    ok: false,
    actualSymbol,
    classification,
    message: `Compare ${num} to half of ${den} (${halfNumLabel}): check how 2 × ${num} = ${2 * num} compares to ${den} — is ${num}/${den} before, right on, or past the 1/2 mark?`,
  };
}

export function compareTwoFractions(a: Fraction, b: Fraction): FractionCompareSummary {
  const symbol = compareFractions(a, b);
  const commonDen = lcm(a.den, b.den);
  const factorA = commonDen / a.den;
  const factorB = commonDen / b.den;
  const scaledANum = a.num * factorA;
  const scaledBNum = b.num * factorB;
  const benchmarkA = classifyBenchmark(a.num, a.den);
  const benchmarkB = classifyBenchmark(b.num, b.den);

  const cmpAHalf = compareToHalf(a.num, a.den);
  const cmpBHalf = compareToHalf(b.num, b.den);

  let benchmarkHint = '';
  if (cmpAHalf !== cmpBHalf) {
    benchmarkHint = `Benchmark clue: ${a.num}/${a.den} is ${benchmarkLabel(benchmarkA).toLowerCase()}, while ${b.num}/${b.den} is ${benchmarkLabel(benchmarkB).toLowerCase()}.`;
  } else if (a.num === b.num && a.den !== b.den) {
    benchmarkHint = `Same numerator (${a.num})! More total parts (${Math.max(a.den, b.den)}) means each piece is smaller.`;
  } else {
    benchmarkHint = `Both are ${benchmarkLabel(benchmarkA).toLowerCase()}. Use common denominator ${commonDen}: ${scaledANum}/${commonDen} vs ${scaledBNum}/${commonDen}.`;
  }

  const explanation =
    symbol === '='
      ? `${a.num}/${a.den} = ${b.num}/${b.den} because both equal ${scaledANum}/${commonDen}.`
      : `${a.num}/${a.den} (${scaledANum}/${commonDen}) ${symbol} ${b.num}/${b.den} (${scaledBNum}/${commonDen}).`;

  return {
    symbol,
    commonDen,
    scaledANum,
    scaledBNum,
    benchmarkA,
    benchmarkB,
    benchmarkHint,
    explanation,
  };
}

export function getFractionCompareFeedback(
  a: Fraction,
  b: Fraction,
  guessSymbol: '<' | '=' | '>'
): FractionCompareFeedback {
  const summary = compareTwoFractions(a, b);
  const actualSymbol = summary.symbol;

  if (guessSymbol === actualSymbol) {
    return {
      ok: true,
      kind: 'exact',
      actualSymbol,
      message:
        actualSymbol === '='
          ? `Exact match! ${a.num}/${a.den} = ${b.num}/${b.den} (both are ${summary.scaledANum}/${summary.commonDen}).`
          : `Correct! ${a.num}/${a.den} ${actualSymbol} ${b.num}/${b.den}. ${summary.benchmarkHint}`,
    };
  }

  // Trap 1: "larger denominator = larger piece" (e.g., 3/8 > 3/5 or 1/6 > 1/3 or smaller-num larger-den)
  if (
    (a.den > b.den && a.num <= b.num && actualSymbol === '<' && guessSymbol === '>') ||
    (b.den > a.den && b.num <= a.num && actualSymbol === '>' && guessSymbol === '<')
  ) {
    const biggerDenFrac = a.den > b.den ? a : b;
    const smallerDenFrac = a.den > b.den ? b : a;
    if (a.num === b.num) {
      return {
        ok: false,
        kind: 'larger-den-trap',
        actualSymbol,
        message: `Watch out for the denominator trap! Cutting a whole into ${biggerDenFrac.den} pieces makes SMALLER pieces than cutting it into ${smallerDenFrac.den} pieces. Since both have ${a.num} ${a.num === 1 ? 'piece' : 'pieces'}, compare the piece sizes rather than the larger denominator!`,
      };
    }
    return {
      ok: false,
      kind: 'larger-den-trap',
      actualSymbol,
      message: `Careful — a larger denominator (${biggerDenFrac.den}) means smaller-sized pieces, not a larger fraction! Using common denominator ${summary.commonDen}: ${a.num}/${a.den} = ${summary.scaledANum}/${summary.commonDen} and ${b.num}/${b.den} = ${summary.scaledBNum}/${summary.commonDen}.`,
    };
  }

  // Trap 2: comparing only numerators when denominators differ
  if (
    (a.num > b.num && actualSymbol === '<' && guessSymbol === '>') ||
    (b.num > a.num && actualSymbol === '>' && guessSymbol === '<')
  ) {
    return {
      ok: false,
      kind: 'numerator-only-trap',
      actualSymbol,
      message: `Don't compare only the top numbers when piece sizes differ! Rewrite both with denominator ${summary.commonDen}: ${a.num}/${a.den} = ${summary.scaledANum}/${summary.commonDen} and ${b.num}/${b.den} = ${summary.scaledBNum}/${summary.commonDen}.`,
    };
  }

  // General larger-denominator trap when denominators differ and guess favors larger denominator
  if (
    (a.den > b.den && actualSymbol === '<' && guessSymbol === '>') ||
    (b.den > a.den && actualSymbol === '>' && guessSymbol === '<')
  ) {
    const biggerDenFrac = a.den > b.den ? a : b;
    return {
      ok: false,
      kind: 'larger-den-trap',
      actualSymbol,
      message: `Careful — a larger denominator (${biggerDenFrac.den}) means smaller-sized pieces, not a larger fraction! Using common denominator ${summary.commonDen}: ${a.num}/${a.den} = ${summary.scaledANum}/${summary.commonDen} and ${b.num}/${b.den} = ${summary.scaledBNum}/${summary.commonDen}.`,
    };
  }

  if (fractionsEqual(a, b)) {
    return {
      ok: false,
      kind: 'wrong',
      actualSymbol,
      message: `Look closely at the strips and number line: rewrite both fractions with common denominator ${summary.commonDen} (${a.num}/${a.den} = ${summary.scaledANum}/${summary.commonDen} and ${b.num}/${b.den} = ${summary.scaledBNum}/${summary.commonDen}) and check whether they cover the exact same length.`,
    };
  }

  return {
    ok: false,
    kind: 'wrong',
    actualSymbol,
    message: `Not quite. ${summary.benchmarkHint} Or compare using common denominator ${summary.commonDen}: ${a.num}/${a.den} = ${summary.scaledANum}/${summary.commonDen} and ${b.num}/${b.den} = ${summary.scaledBNum}/${summary.commonDen}.`,
  };
}

export function buildEquivalenceDemoSteps(
  num: number,
  den: number,
  factor: number
): Unit2DemoStep[] {
  const built = buildEquivalentFraction(num, den, factor);
  const { original, scaled } = built;

  return [
    {
      stepNumber: 1,
      title: `Start with ${original.num}/${original.den}`,
      narration: `Our top strip shows 1 whole split into ${original.den} equal parts, with ${original.num} shaded (${original.num}/${original.den}).`,
      showFractionA: true,
      showScaledStrip: false,
      showAlignmentLine: false,
      showResult: false,
    },
    {
      stepNumber: 2,
      title: `Split each part into ${built.factor} smaller parts`,
      narration: `Cut each of the ${original.den} parts into ${built.factor} equal pieces. Now the bottom strip has ${original.den} × ${built.factor} = ${scaled.den} total parts!`,
      showFractionA: true,
      showScaledStrip: true,
      showAlignmentLine: false,
      showResult: false,
    },
    {
      stepNumber: 3,
      title: `Count the shaded pieces: ${original.num} × ${built.factor} = ${scaled.num}`,
      narration: `Each shaded part also split into ${built.factor} pieces, giving ${original.num} × ${built.factor} = ${scaled.num} shaded parts out of ${scaled.den}.`,
      showFractionA: true,
      showScaledStrip: true,
      showAlignmentLine: true,
      showResult: false,
    },
    {
      stepNumber: 4,
      title: `Equivalent! ${original.num}/${original.den} = ${scaled.num}/${scaled.den}`,
      narration: `Look down the dashed alignment line: ${original.num}/${original.den} and ${scaled.num}/${scaled.den} cover the exact same amount of the whole!`,
      showFractionA: true,
      showScaledStrip: true,
      showAlignmentLine: true,
      showResult: true,
    },
  ];
}

export function buildBenchmarkDemoSteps(num: number, den: number): Unit2DemoStep[] {
  const cls = classifyBenchmark(num, den);
  const sym = compareToHalf(num, den);
  const halfText =
    den % 2 === 0
      ? `Half of ${den} parts is ${den / 2}/${den}.`
      : `Half of ${den} is halfway between ${Math.floor(den / 2)}/${den} and ${Math.ceil(den / 2)}/${den} — check 2 × ${num} = ${2 * num} against ${den}.`;

  return [
    {
      stepNumber: 1,
      title: `Place the 0, 1/2, and 1 benchmarks`,
      narration: `First mark 0, 1/2 (the amber halfway line), and 1 whole on the number line.`,
      showBenchmarkHalf: true,
      showFractionA: false,
      showResult: false,
    },
    {
      stepNumber: 2,
      title: `Compare ${num}/${den} to 1/2`,
      narration: `${halfText} Does ${num}/${den} fall before, right on, or past 1/2?`,
      showBenchmarkHalf: true,
      showFractionA: false,
      showResult: false,
    },
    {
      stepNumber: 3,
      title: `Plot ${num}/${den} on the strip and line`,
      narration: `Shade ${num} out of ${den} equal parts and place ${num}/${den} on the 0–1 number line.`,
      showBenchmarkHalf: true,
      showFractionA: true,
      showResult: false,
    },
    {
      stepNumber: 4,
      title: `Benchmark conclusion: ${num}/${den} ${sym} 1/2`,
      narration: `${num}/${den} is ${benchmarkLabel(cls).toLowerCase()} (${num}/${den} ${sym} 1/2).`,
      showBenchmarkHalf: true,
      showFractionA: true,
      showResult: true,
    },
  ];
}

export function buildCompareDemoSteps(a: Fraction, b: Fraction): Unit2DemoStep[] {
  const summary = compareTwoFractions(a, b);
  return [
    {
      stepNumber: 1,
      title: `Compare ${a.num}/${a.den} and ${b.num}/${b.den} with benchmarks`,
      narration: `Check both fractions against 1/2 first. ${summary.benchmarkHint}`,
      showBenchmarkHalf: true,
      showFractionA: true,
      showFractionB: true,
      showCommonSplit: false,
      showResult: false,
    },
    {
      stepNumber: 2,
      title: `Find a common denominator: ${summary.commonDen}`,
      narration: `The least common multiple of ${a.den} and ${b.den} is ${summary.commonDen}, so we can rewrite both fractions with size 1/${summary.commonDen}.`,
      showBenchmarkHalf: true,
      showFractionA: true,
      showFractionB: true,
      showCommonSplit: false,
      showResult: false,
    },
    {
      stepNumber: 3,
      title: `Rewrite both fractions out of ${summary.commonDen}`,
      narration: `${a.num}/${a.den} = ${summary.scaledANum}/${summary.commonDen} and ${b.num}/${b.den} = ${summary.scaledBNum}/${summary.commonDen}. Now both strips have matching piece sizes!`,
      showBenchmarkHalf: true,
      showFractionA: true,
      showFractionB: true,
      showCommonSplit: true,
      showResult: false,
    },
    {
      stepNumber: 4,
      title: `Compare numerators: ${a.num}/${a.den} ${summary.symbol} ${b.num}/${b.den}`,
      narration: summary.explanation,
      showBenchmarkHalf: true,
      showFractionA: true,
      showFractionB: true,
      showCommonSplit: true,
      showResult: true,
    },
  ];
}

function pick<T>(arr: readonly T[], rng: () => number): T {
  const idx = Math.floor(rng() * arr.length) % arr.length;
  return arr[idx < 0 ? 0 : idx];
}

const SPRINT_EQUIV_POOL: Array<{ baseNum: number; baseDen: number; multiplier: number }> = [
  { baseNum: 1, baseDen: 2, multiplier: 3 },
  { baseNum: 1, baseDen: 2, multiplier: 4 },
  { baseNum: 1, baseDen: 2, multiplier: 5 },
  { baseNum: 1, baseDen: 3, multiplier: 2 },
  { baseNum: 1, baseDen: 3, multiplier: 4 },
  { baseNum: 2, baseDen: 3, multiplier: 2 },
  { baseNum: 2, baseDen: 3, multiplier: 4 },
  { baseNum: 3, baseDen: 4, multiplier: 2 },
  { baseNum: 3, baseDen: 4, multiplier: 3 },
  { baseNum: 2, baseDen: 5, multiplier: 2 },
  { baseNum: 3, baseDen: 5, multiplier: 2 },
  { baseNum: 5, baseDen: 6, multiplier: 2 },
];

const SPRINT_BENCHMARK_POOL: Array<{ num: number; den: number }> = [
  { num: 3, den: 8 },
  { num: 5, den: 8 },
  { num: 4, den: 8 },
  { num: 2, den: 5 },
  { num: 3, den: 5 },
  { num: 5, den: 10 },
  { num: 7, den: 10 },
  { num: 5, den: 12 },
  { num: 7, den: 12 },
  { num: 6, den: 12 },
  { num: 1, den: 3 },
  { num: 2, den: 3 },
];

const SPRINT_COMPARE_POOL: Array<{ a: Fraction; b: Fraction }> = [
  { a: { num: 2, den: 3 }, b: { num: 3, den: 5 } },
  { a: { num: 3, den: 4 }, b: { num: 5, den: 8 } },
  { a: { num: 3, den: 8 }, b: { num: 3, den: 5 } },
  { a: { num: 2, den: 6 }, b: { num: 1, den: 3 } },
  { a: { num: 4, den: 10 }, b: { num: 2, den: 5 } },
  { a: { num: 5, den: 6 }, b: { num: 7, den: 8 } },
  { a: { num: 1, den: 4 }, b: { num: 1, den: 6 } },
  { a: { num: 2, den: 5 }, b: { num: 5, den: 8 } },
  { a: { num: 4, den: 6 }, b: { num: 3, den: 4 } },
  { a: { num: 5, den: 12 }, b: { num: 1, den: 2 } },
];

export function getG4Unit2SprintKey(p: G4Unit2SprintProblem): string {
  if (p.kind === 'equivalent-missing') return `eq-${p.baseNum}-${p.baseDen}-${p.targetDen}`;
  if (p.kind === 'benchmark-sort') return `bm-${p.num}-${p.den}`;
  const left = `${p.a.num}-${p.a.den}`;
  const right = `${p.b.num}-${p.b.den}`;
  return left <= right ? `cmp-${left}-${right}` : `cmp-${right}-${left}`;
}

function generateG4Unit2SprintCandidate(
  tab: G4Unit2Tab | undefined,
  rng: () => number
): G4Unit2SprintProblem {
  const chosenTab: G4Unit2Tab = tab ?? pick(['equivalent', 'benchmarks', 'compare'] as const, rng);
  const idSuffix = Math.floor(rng() * 1_000_000).toString(36);

  if (chosenTab === 'equivalent') {
    const item = pick(SPRINT_EQUIV_POOL, rng);
    const targetDen = item.baseDen * item.multiplier;
    const answer = item.baseNum * item.multiplier;
    return {
      kind: 'equivalent-missing',
      id: `eq-${item.baseNum}-${item.baseDen}-${targetDen}-${idSuffix}`,
      tab: 'equivalent',
      baseNum: item.baseNum,
      baseDen: item.baseDen,
      targetDen,
      multiplier: item.multiplier,
      answer,
      prompt: `Find the missing numerator: ${item.baseNum}/${item.baseDen} = ?/${targetDen}`,
      explanation: `${item.baseDen} × ${item.multiplier} = ${targetDen}, so multiply ${item.baseNum} × ${item.multiplier} = ${answer}.`,
    };
  }

  if (chosenTab === 'benchmarks') {
    const item = pick(SPRINT_BENCHMARK_POOL, rng);
    const answer = compareToHalf(item.num, item.den);
    return {
      kind: 'benchmark-sort',
      id: `bm-${item.num}-${item.den}-${idSuffix}`,
      tab: 'benchmarks',
      num: item.num,
      den: item.den,
      answer,
      prompt: `Compare ${item.num}/${item.den} to the 1/2 benchmark: ${item.num}/${item.den}  [ ? ]  1/2`,
      explanation: `2 × ${item.num} = ${2 * item.num} compared to ${item.den}, so ${item.num}/${item.den} ${answer} 1/2.`,
    };
  }

  const pair = pick(SPRINT_COMPARE_POOL, rng);
  const flip = rng() < 0.5;
  const a = flip ? pair.b : pair.a;
  const b = flip ? pair.a : pair.b;
  const summary = compareTwoFractions(a, b);
  return {
    kind: 'compare-pair',
    id: `cmp-${a.num}-${a.den}-${b.num}-${b.den}-${idSuffix}`,
    tab: 'compare',
    a,
    b,
    answer: summary.symbol,
    prompt: `Compare: ${a.num}/${a.den}  [ ? ]  ${b.num}/${b.den}`,
    explanation: summary.explanation,
  };
}

export function generateG4Unit2SprintProblem(
  tab?: G4Unit2Tab,
  rng: () => number = Math.random,
  prevKey?: string
): G4Unit2SprintProblem {
  let candidate = generateG4Unit2SprintCandidate(tab, rng);
  if (!prevKey) return candidate;

  for (let attempt = 0; attempt < 20; attempt++) {
    const key = getG4Unit2SprintKey(candidate);
    const cmpPrefixA =
      candidate.kind === 'compare-pair'
        ? `cmp-${candidate.a.num}-${candidate.a.den}-${candidate.b.num}-${candidate.b.den}-`
        : '';
    const cmpPrefixB =
      candidate.kind === 'compare-pair'
        ? `cmp-${candidate.b.num}-${candidate.b.den}-${candidate.a.num}-${candidate.a.den}-`
        : '';
    if (
      candidate.id !== prevKey &&
      key !== prevKey &&
      !prevKey.startsWith(`${key}-`) &&
      (!cmpPrefixA || (!prevKey.startsWith(cmpPrefixA) && !prevKey.startsWith(cmpPrefixB)))
    ) {
      return candidate;
    }
    candidate = generateG4Unit2SprintCandidate(tab, rng);
  }
  return candidate;
}
