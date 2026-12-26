import { withIndefiniteArticle } from '../utils/grammar.ts';

export type G4Unit1Tab = 'factors' | 'prime' | 'multiples';

export type FactorPair = [number, number];

export const FACTOR_PRESETS: number[] = [12, 18, 24, 16, 20, 36];
export const PRIME_PRESETS: number[] = [2, 9, 13, 15, 17, 21, 25, 27];
export const MULTIPLE_PAIR_PRESETS: Array<[number, number]> = [
  [3, 4],
  [4, 6],
  [2, 5],
  [3, 5],
  [6, 8],
];

export interface FactorCheckFeedback {
  ok: boolean;
  kind: 'factor' | 'is-multiple-not-factor' | 'invalid' | 'not-factor';
  message: string;
}

export interface PrimeClassificationFeedback {
  ok: boolean;
  kind: 'correct' | 'odd-composite-trap' | 'even-two-trap' | 'wrong';
  message: string;
}

export interface MultipleCheckFeedback {
  ok: boolean;
  kind: 'correct' | 'is-factor-not-multiple' | 'invalid' | 'wrong';
  message: string;
}

export interface FactorsDemoStep {
  stepNumber: number;
  title: string;
  narration: string;
  focusPair?: FactorPair;
  revealedPairs?: FactorPair[];
  highlightPrime?: boolean;
  focusMultipleA?: boolean;
  focusMultipleB?: boolean;
  focusCommon?: boolean;
}

export type G4SprintProblem =
  | {
      kind: 'factor-pair';
      id: string;
      tab: 'factors';
      target: number;
      prompt: string;
      knownFactor: number;
      answer: number;
      expectedPairs: FactorPair[];
      validFactors: number[];
      explanation: string;
    }
  | {
      kind: 'prime-check';
      id: string;
      tab: 'prime';
      target: number;
      prompt: string;
      choices: ['prime', 'composite'];
      answer: 'prime' | 'composite';
      explanation: string;
    }
  | {
      kind: 'multiple-check';
      id: string;
      tab: 'multiples';
      base: number;
      multipleIndex: number;
      prompt: string;
      answer: number;
      explanation: string;
    }
  | {
      kind: 'common-multiple';
      id: string;
      tab: 'multiples';
      a: number;
      b: number;
      prompt: string;
      answer: number;
      commonMultiples: number[];
      explanation: string;
    };

export function getFactorPairs(n: number): FactorPair[] {
  if (!Number.isInteger(n) || n < 1) return [];
  const pairs: FactorPair[] = [];
  const limit = Math.floor(Math.sqrt(n));
  for (let a = 1; a <= limit; a++) {
    if (n % a === 0) {
      pairs.push([a, n / a]);
    }
  }
  return pairs;
}

export function getFactors(n: number): number[] {
  if (!Number.isInteger(n) || n < 1) return [];
  const set = new Set<number>();
  for (const [a, b] of getFactorPairs(n)) {
    set.add(a);
    set.add(b);
  }
  return Array.from(set).sort((x, y) => x - y);
}

export function isPrime(n: number): boolean {
  if (!Number.isInteger(n) || n <= 1) return false;
  if (n === 2) return true;
  if (n % 2 === 0) return false;
  const limit = Math.floor(Math.sqrt(n));
  for (let d = 3; d <= limit; d += 2) {
    if (n % d === 0) return false;
  }
  return true;
}

export function classifyPrimeComposite(n: number): 'prime' | 'composite' | 'neither' {
  if (!Number.isInteger(n) || n <= 1) return 'neither';
  return isPrime(n) ? 'prime' : 'composite';
}

export function getMultiplesUpTo(base: number, max = 100): number[] {
  if (!Number.isInteger(base) || base < 1 || !Number.isFinite(max) || max < base) return [];
  const limit = Math.floor(max);
  const multiples: number[] = [];
  for (let val = base; val <= limit; val += base) {
    multiples.push(val);
  }
  return multiples;
}

export function getCommonMultiples(a: number, b: number, max = 100): number[] {
  if (!Number.isInteger(a) || a < 1 || !Number.isInteger(b) || b < 1) return [];
  const multiplesB = new Set(getMultiplesUpTo(b, max));
  return getMultiplesUpTo(a, max).filter((val) => multiplesB.has(val));
}

export function getGcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

export function getLcm(a: number, b: number): number {
  if (!Number.isInteger(a) || a < 1 || !Number.isInteger(b) || b < 1) return 0;
  return (a / getGcd(a, b)) * b;
}

export function getFactorCheckFeedback(n: number, candidate: number): FactorCheckFeedback {
  if (!Number.isInteger(n) || n < 1 || !Number.isInteger(candidate) || candidate < 1) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Enter a whole number greater than or equal to 1.',
    };
  }
  if (n % candidate === 0) {
    const partner = n / candidate;
    return {
      ok: true,
      kind: 'factor',
      message: `Yes! ${candidate} is a factor of ${n} because ${candidate} × ${partner} = ${n}.`,
    };
  }
  if (candidate > n && candidate % n === 0) {
    const times = candidate / n;
    return {
      ok: false,
      kind: 'is-multiple-not-factor',
      message: `${candidate} is a MULTIPLE of ${n} (${n} × ${times} = ${candidate}), not a factor! Factors are smaller than or equal to ${n} and divide evenly into ${n}, whereas multiples are skip-counts larger than or equal to ${n}.`,
    };
  }
  const rem = n % candidate;
  const whole = Math.floor(n / candidate);
  return {
    ok: false,
    kind: 'not-factor',
    message: `${candidate} is not a factor of ${n}: ${n} ÷ ${candidate} = ${whole} with a remainder of ${rem}. Try a number that makes a full rectangle with no leftovers!`,
  };
}

export function getPrimeClassificationFeedback(
  n: number,
  guess: 'prime' | 'composite'
): PrimeClassificationFeedback {
  const actual = classifyPrimeComposite(n);
  if (actual === 'neither') {
    return {
      ok: false,
      kind: 'wrong',
      message: `${n} is neither prime nor composite. Prime and composite numbers are whole numbers greater than 1.`,
    };
  }

  const pairs = getFactorPairs(n);
  if (actual === guess) {
    if (actual === 'prime') {
      return {
        ok: true,
        kind: 'correct',
        message: `Spot on! ${n} is prime — its only factor pair is 1 × ${n} (only 1 rectangle).`,
      };
    }
    const pairList = pairs.map(([a, b]) => `${a} × ${b}`).join(', ');
    return {
      ok: true,
      kind: 'correct',
      message: `Yes! ${n} is composite — it builds ${pairs.length} rectangles: ${pairList}.`,
    };
  }

  if (n === 2 && guess === 'composite') {
    return {
      ok: false,
      kind: 'even-two-trap',
      message: 'Watch out! Even numbers greater than 2 share a factor of 2, so check whether 2 itself builds any rectangle besides 1 × 2 (test factor pairs of 2).',
    };
  }

  if (n % 2 === 1 && actual === 'composite' && guess === 'prime') {
    return {
      ok: false,
      kind: 'odd-composite-trap',
      message: `Careful! Not every odd number has only 1 × ${n} — test small divisors (2, 3, 5, 7) to see if ${n} builds more than 1 rectangle.`,
    };
  }

  if (actual === 'prime') {
    return {
      ok: false,
      kind: 'wrong',
      message: `Test small divisors (2, 3, 5, 7) up to the middle to check whether ${n} has any factor pairs besides 1 × ${n}.`,
    };
  }

  return {
    ok: false,
    kind: 'wrong',
    message: `Test factor pairs and small divisors (2, 3, 5, 7) — remember even numbers > 2 share factor 2, and odd numbers can still divide by 3, 5, or 7.`,
  };
}

export function getMultipleCheckFeedback(base: number, candidate: number): MultipleCheckFeedback {
  if (!Number.isInteger(base) || base < 1 || !Number.isInteger(candidate) || candidate < 1) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Enter a whole number greater than or equal to 1.',
    };
  }
  if (candidate % base === 0) {
    const times = candidate / base;
    return {
      ok: true,
      kind: 'correct',
      message: `Yes! ${candidate} is a multiple of ${base} (${base} × ${times} = ${candidate}).`,
    };
  }
  if (candidate < base && base % candidate === 0) {
    const times = base / candidate;
    return {
      ok: false,
      kind: 'is-factor-not-multiple',
      message: `${candidate} is a FACTOR of ${base} (${candidate} × ${times} = ${base}), not a multiple! Factors divide INTO ${base}, while multiples come from skip-counting BY ${base}: ${base}, ${base * 2}, ${base * 3}…`,
    };
  }
  const low = Math.floor(candidate / base) * base;
  const high = low + base;
  const nearby = low === 0 ? `${high}` : `${low} and ${high}`;
  return {
    ok: false,
    kind: 'wrong',
    message: `${candidate} is not a multiple of ${base}. When you skip-count by ${base}, you land on ${nearby} — right next to ${candidate}!`,
  };
}

export function buildFactorsDemoSteps(n: number): FactorsDemoStep[] {
  const safeN = Number.isInteger(n) && n >= 2 ? n : 12;
  const pairs = getFactorPairs(safeN);
  const steps: FactorsDemoStep[] = [
    {
      stepNumber: 1,
      title: `Goal: Build all rectangles for ${safeN}`,
      narration: `Every factor pair makes a rectangle with area ${safeN}. We will test rows starting from 1 and stop when pairs repeat.`,
      revealedPairs: [],
    },
  ];

  const revealed: FactorPair[] = [];
  pairs.forEach((pair, idx) => {
    revealed.push(pair);
    const [a, b] = pair;
    steps.push({
      stepNumber: steps.length + 1,
      title: `Pair ${idx + 1}: ${a} × ${b} = ${safeN}`,
      narration:
        a === 1
          ? `Every number greater than 0 starts with 1 row of ${b} tiles (${a} × ${b} = ${safeN}).`
          : a === b
            ? `${a} rows of ${b} makes a perfect square! Since both factors match, we know we found every pair.`
            : `${safeN} divides evenly by ${a}! That gives ${withIndefiniteArticle(a)} ${a} × ${b} rectangle.`,
      focusPair: pair,
      revealedPairs: [...revealed],
    });
  });

  const prime = isPrime(safeN);
  const factorsList = getFactors(safeN).join(', ');
  steps.push({
    stepNumber: steps.length + 1,
    title: prime ? `${safeN} is Prime!` : `${safeN} is Composite!`,
    narration: prime
      ? `Only 1 rectangle (1 × ${safeN}) exists! That means ${safeN} has exactly two factors (${factorsList}), so ${safeN} is prime.`
      : `${safeN} makes ${pairs.length} rectangles! Its factors are ${factorsList} (${getFactors(safeN).length} factors total), so ${safeN} is composite.`,
    revealedPairs: [...pairs],
    highlightPrime: true,
  });

  return steps;
}

export function buildMultiplesDemoSteps(a: number, b: number): FactorsDemoStep[] {
  const safeA = Number.isInteger(a) && a >= 2 ? a : 3;
  const safeB = Number.isInteger(b) && b >= 2 ? b : 4;
  const multiplesA = getMultiplesUpTo(safeA, 100);
  const multiplesB = getMultiplesUpTo(safeB, 100);
  const common = getCommonMultiples(safeA, safeB, 100);
  const lcm = getLcm(safeA, safeB);

  return [
    {
      stepNumber: 1,
      title: `Find common multiples of ${safeA} and ${safeB}`,
      narration: `Let's skip-count on the 1–100 chart by ${safeA} and by ${safeB} to see where the two patterns land on the same squares.`,
      focusMultipleA: false,
      focusMultipleB: false,
      focusCommon: false,
    },
    {
      stepNumber: 2,
      title: `Shade multiples of ${safeA} (Amber)`,
      narration: `Skip-counting by ${safeA} hits ${multiplesA.slice(0, 5).join(', ')}… (${multiplesA.length} multiples up to 100).`,
      focusMultipleA: true,
      focusMultipleB: false,
      focusCommon: false,
    },
    {
      stepNumber: 3,
      title: `Add multiples of ${safeB} (Indigo)`,
      narration: `Now skip-count by ${safeB}: ${multiplesB.slice(0, 5).join(', ')}… (${multiplesB.length} multiples up to 100).`,
      focusMultipleA: true,
      focusMultipleB: true,
      focusCommon: false,
    },
    {
      stepNumber: 4,
      title: `Spot the overlap! (Emerald Common Multiples)`,
      narration:
        common.length > 0
          ? `Squares shaded by both patterns are common multiples: ${common.slice(0, 4).join(', ')}${common.length > 4 ? '…' : ''}. The smallest one — the LCM — is ${lcm}!`
          : `The first common multiple of ${safeA} and ${safeB} is ${lcm} (past 100).`,
      focusMultipleA: true,
      focusMultipleB: true,
      focusCommon: true,
    },
  ];
}

function pick<T>(arr: readonly T[], rng: () => number): T {
  const idx = Math.floor(rng() * arr.length) % arr.length;
  return arr[idx < 0 ? 0 : idx];
}

const SPRINT_FACTOR_TARGETS = [12, 16, 18, 20, 24, 28, 30, 32, 36];
const SPRINT_PRIME_POOL = [2, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29, 33, 35];
const SPRINT_MULTIPLE_BASES = [3, 4, 5, 6, 7, 8, 9, 12];
const SPRINT_COMMON_PAIRS: Array<[number, number]> = [
  [2, 5],
  [3, 4],
  [3, 5],
  [4, 6],
  [4, 5],
  [6, 8],
  [3, 7],
  [6, 9],
];

export function getG4Unit1SprintKey(p: G4SprintProblem): string {
  if (p.kind === 'factor-pair') return `fp-${p.target}-${p.knownFactor}`;
  if (p.kind === 'prime-check') return `pc-${p.target}`;
  if (p.kind === 'multiple-check') return `mc-${p.base}-${p.multipleIndex}`;
  return `cm-${p.a}-${p.b}`;
}

function generateG4Unit1SprintCandidate(
  tab: G4Unit1Tab | undefined,
  rng: () => number
): G4SprintProblem {
  const chosenTab: G4Unit1Tab = tab ?? pick(['factors', 'prime', 'multiples'] as const, rng);
  const idSuffix = Math.floor(rng() * 1_000_000).toString(36);

  if (chosenTab === 'factors') {
    const target = pick(SPRINT_FACTOR_TARGETS, rng);
    const pairs = getFactorPairs(target);
    const nonTrivial = pairs.filter(([a]) => a > 1);
    const pair = pick(nonTrivial.length > 0 ? nonTrivial : pairs, rng);
    const flip = rng() < 0.5;
    const knownFactor = flip ? pair[1] : pair[0];
    const answer = flip ? pair[0] : pair[1];
    return {
      kind: 'factor-pair',
      id: `fp-${target}-${knownFactor}-${idSuffix}`,
      tab: 'factors',
      target,
      prompt: `Find the missing factor: ${knownFactor} × ___ = ${target}`,
      knownFactor,
      answer,
      expectedPairs: pairs,
      validFactors: getFactors(target),
      explanation: `${knownFactor} × ${answer} = ${target}. All factors of ${target}: ${getFactors(target).join(', ')}.`,
    };
  }

  if (chosenTab === 'prime') {
    const target = pick(SPRINT_PRIME_POOL, rng);
    const answer: 'prime' | 'composite' = isPrime(target) ? 'prime' : 'composite';
    const pairs = getFactorPairs(target);
    const middlePair = pairs.find(([a]) => a > 1);
    return {
      kind: 'prime-check',
      id: `pc-${target}-${idSuffix}`,
      tab: 'prime',
      target,
      prompt: `Is ${target} prime or composite?`,
      choices: ['prime', 'composite'],
      answer,
      explanation:
        answer === 'prime'
          ? `${target} is prime because its only factor pair is 1 × ${target}.`
          : `${target} is composite because ${middlePair ? `${middlePair[0]} × ${middlePair[1]} = ${target}` : `it has ${pairs.length} factor pairs`}.`,
    };
  }

  // multiples tab: alternate between single multiple & common multiple (LCM)
  if (rng() < 0.5) {
    const base = pick(SPRINT_MULTIPLE_BASES, rng);
    const multipleIndex = 3 + Math.floor(rng() * 6); // 3rd through 8th multiple
    const answer = base * multipleIndex;
    const seq = Array.from({ length: multipleIndex }, (_, i) => base * (i + 1)).join(', ');
    const ordinal =
      multipleIndex === 3 ? '3rd' : `${multipleIndex}th`;
    return {
      kind: 'multiple-check',
      id: `mc-${base}-${multipleIndex}-${idSuffix}`,
      tab: 'multiples',
      base,
      multipleIndex,
      prompt: `What is the ${ordinal} multiple of ${base}?`,
      answer,
      explanation: `Skip-count by ${base}: ${seq}. So ${base} × ${multipleIndex} = ${answer}.`,
    };
  }

  const [a, b] = pick(SPRINT_COMMON_PAIRS, rng);
  const answer = getLcm(a, b);
  const commonMultiples = getCommonMultiples(a, b, 100);
  return {
    kind: 'common-multiple',
    id: `cm-${a}-${b}-${idSuffix}`,
    tab: 'multiples',
    a,
    b,
    prompt: `What is the least common multiple (LCM) of ${a} and ${b}?`,
    answer,
    commonMultiples,
    explanation: `Multiples of ${a} and ${b} first meet at ${answer} (${commonMultiples.slice(0, 3).join(', ')}…).`,
  };
}

export function generateG4Unit1SprintProblem(
  tab?: G4Unit1Tab,
  rng: () => number = Math.random,
  prevKey?: string
): G4SprintProblem {
  let candidate = generateG4Unit1SprintCandidate(tab, rng);
  if (!prevKey) return candidate;

  for (let attempt = 0; attempt < 20; attempt++) {
    const key = getG4Unit1SprintKey(candidate);
    if (
      candidate.id !== prevKey &&
      key !== prevKey &&
      !prevKey.startsWith(`${key}-`)
    ) {
      return candidate;
    }
    candidate = generateG4Unit1SprintCandidate(tab, rng);
  }
  return candidate;
}

export type CustomFactorTargetValidation =
  | { valid: true; value: number }
  | { valid: false; error: string };

export type CustomMultiplePairValidation =
  | { valid: true; a: number; b: number }
  | { valid: false; error: string };

export function validateCustomFactorTarget(
  raw: string,
  min = 2,
  max = 36
): CustomFactorTargetValidation {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: `Enter a whole number from ${min} to ${max}.`,
    };
  }
  if (!/^\d+$/.test(trimmed)) {
    return {
      valid: false,
      error: `Enter a whole number from ${min} to ${max} (no decimals, signs, or letters).`,
    };
  }
  const value = Number.parseInt(trimmed, 10);
  if (value < min || value > max) {
    return {
      valid: false,
      error: `Choose a whole number between ${min} and ${max}.`,
    };
  }
  return { valid: true, value };
}

export function validateCustomMultiplePair(
  rawA: string,
  rawB: string,
  min = 2,
  max = 12
): CustomMultiplePairValidation {
  const trimmedA = rawA.trim();
  const trimmedB = rawB.trim();
  if (!trimmedA || !trimmedB) {
    return {
      valid: false,
      error: `Enter two whole numbers from ${min} to ${max}.`,
    };
  }
  if (!/^\d+$/.test(trimmedA)) {
    return {
      valid: false,
      error: `First number: enter a whole number from ${min} to ${max} (no decimals, signs, or letters).`,
    };
  }
  if (!/^\d+$/.test(trimmedB)) {
    return {
      valid: false,
      error: `Second number: enter a whole number from ${min} to ${max} (no decimals, signs, or letters).`,
    };
  }
  const a = Number.parseInt(trimmedA, 10);
  const b = Number.parseInt(trimmedB, 10);
  if (a < min || a > max) {
    return {
      valid: false,
      error: `First number must be between ${min} and ${max}.`,
    };
  }
  if (b < min || b > max) {
    return {
      valid: false,
      error: `Second number must be between ${min} and ${max}.`,
    };
  }
  if (a === b) {
    return {
      valid: false,
      error: 'Choose two different numbers so you can compare their multiples.',
    };
  }
  return { valid: true, a, b };
}
