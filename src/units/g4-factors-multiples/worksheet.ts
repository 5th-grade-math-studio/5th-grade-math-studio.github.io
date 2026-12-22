import type { WorksheetProblem, WorksheetSpec } from '../../components/worksheet/types.ts';
import {
  FACTOR_PRESETS,
  getCommonMultiples,
  getFactorPairs,
  getFactors,
  getLcm,
  getMultiplesUpTo,
  isPrime,
  MULTIPLE_PAIR_PRESETS,
  PRIME_PRESETS,
} from '../../math/g4FactorsMultiples.ts';

function pickUnique<T>(pool: T[], count: number, keyOf: (item: T) => string, used: Set<string>): T[] {
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  const picked: T[] = [];
  for (const item of shuffled) {
    if (picked.length >= count) break;
    const key = keyOf(item);
    if (used.has(key)) continue;
    used.add(key);
    picked.push(item);
  }
  return picked;
}

export function buildG4FactorsMultiplesWorksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const usedKeys = new Set<string>();

  // 2 Factor Pair problems
  const factorNums = pickUnique(FACTOR_PRESETS, 2, (n) => `factor-${n}`, usedKeys);
  for (const n of factorNums) {
    const pairs = getFactorPairs(n);
    const factors = getFactors(n);
    const pairText = pairs.map(([a, b]) => `${a} × ${b}`).join(', ');
    problems.push({
      id: problems.length + 1,
      prompt: `List all factor pairs and all factors of ${n}.`,
      answer: `Factors: ${factors.join(', ')} (${pairs.length} pairs)`,
      stepsSummary: `Rectangles with area ${n}: ${pairText}.`,
      visual: {
        kind: 'g4-factors-multiples',
        variant: 'factors',
        number: n,
      },
    });
  }

  // 2 Prime vs. Composite problems (guarantee at least 1 odd composite or 2)
  const trickyPool = [...PRIME_PRESETS];
  const primeNums = pickUnique(trickyPool, 2, (n) => `prime-${n}`, usedKeys);
  for (const n of primeNums) {
    const prime = isPrime(n);
    const pairs = getFactorPairs(n);
    const pairText = pairs.map(([a, b]) => `${a} × ${b}`).join(', ');
    problems.push({
      id: problems.length + 1,
      prompt: `Is ${n} prime or composite? Explain using its factor pairs.`,
      answer: prime ? 'Prime' : 'Composite',
      stepsSummary: prime
        ? `Only 1 rectangle exists (${pairText}), so ${n} is prime.`
        : `Builds ${pairs.length} rectangles (${pairText}), so ${n} is composite.`,
      visual: {
        kind: 'g4-factors-multiples',
        variant: 'prime',
        number: n,
      },
    });
  }

  // 2 Multiples / Common Multiples problems
  const pairPool = pickUnique(MULTIPLE_PAIR_PRESETS, 2, ([a, b]) => `mult-${a}-${b}`, usedKeys);
  const [firstPair, secondPair] = pairPool;

  // Problem 5: first 6 multiples of firstPair[0]
  const base = firstPair[0];
  const firstSix = getMultiplesUpTo(base, base * 6);
  problems.push({
    id: problems.length + 1,
    prompt: `Skip-count to write the first 6 multiples of ${base}.`,
    answer: firstSix.join(', '),
    stepsSummary: `Multiply ${base} by 1, 2, 3, 4, 5, and 6: ${firstSix.join(', ')}.`,
    visual: {
      kind: 'g4-factors-multiples',
      variant: 'multiples',
      number: base,
    },
  });

  // Problem 6: common multiples & LCM of secondPair
  const [a, b] = secondPair;
  const common = getCommonMultiples(a, b, 100);
  const lcm = getLcm(a, b);
  problems.push({
    id: problems.length + 1,
    prompt: `Find the first 3 common multiples and the LCM of ${a} and ${b}.`,
    answer: `LCM = ${lcm} (Common: ${common.slice(0, 3).join(', ')})`,
    stepsSummary: `Skip-count by ${a} and by ${b}. The lists first meet at ${lcm}, then repeat every ${lcm}.`,
    visual: {
      kind: 'g4-factors-multiples',
      variant: 'multiples',
      number: a,
      secondNumber: b,
    },
  });

  return {
    title: 'Factors, Primes & Multiples Practice',
    subtitle: 'Unit 1 · Elementary Math · Grade 4 (4.OA.B.4)',
    directions:
      'Use factor rectangles to find pairs that divide evenly, decide if a number is prime or composite, and skip-count to find multiples and common multiples.',
    columns: 2,
    problems,
  };
}
