import type { WorksheetProblem, WorksheetSpec } from '../../components/worksheet/types.ts';
import {
  buildEquivalentFraction,
  compareToHalf,
  compareTwoFractions,
} from '../../math/g4FractionEquivalence.ts';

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

const WORKSHEET_EQUIV_POOL: Array<{ aNum: number; aDen: number; k: number }> = [
  { aNum: 1, aDen: 2, k: 3 },
  { aNum: 1, aDen: 2, k: 4 },
  { aNum: 1, aDen: 3, k: 4 },
  { aNum: 2, aDen: 3, k: 2 },
  { aNum: 2, aDen: 3, k: 4 },
  { aNum: 3, aDen: 4, k: 3 },
  { aNum: 2, aDen: 5, k: 2 },
  { aNum: 3, aDen: 5, k: 2 },
  { aNum: 5, aDen: 6, k: 2 },
];

const WORKSHEET_BENCHMARK_POOL: Array<{ num: number; den: number }> = [
  { num: 3, den: 8 },
  { num: 5, den: 8 },
  { num: 4, den: 8 },
  { num: 2, den: 5 },
  { num: 3, den: 5 },
  { num: 7, den: 10 },
  { num: 5, den: 12 },
  { num: 7, den: 12 },
  { num: 2, den: 3 },
];

const WORKSHEET_COMPARE_POOL: Array<{
  aNum: number;
  aDen: number;
  bNum: number;
  bDen: number;
}> = [
  { aNum: 2, aDen: 3, bNum: 3, bDen: 5 },
  { aNum: 3, aDen: 4, bNum: 5, bDen: 8 },
  { aNum: 3, aDen: 8, bNum: 3, bDen: 5 },
  { aNum: 2, aDen: 6, bNum: 1, bDen: 3 },
  { aNum: 4, aDen: 10, bNum: 2, bDen: 5 },
  { aNum: 5, aDen: 6, bNum: 7, bDen: 8 },
  { aNum: 1, aDen: 4, bNum: 1, bDen: 6 },
  { aNum: 4, aDen: 6, bNum: 3, bDen: 4 },
];

export function buildG4FractionEquivalenceWorksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const usedKeys = new Set<string>();

  // 2 Equivalent Fraction Strip problems
  const equivItems = pickUnique(
    WORKSHEET_EQUIV_POOL,
    2,
    (item) => `eq-${item.aNum}-${item.aDen}-${item.k}`,
    usedKeys
  );
  for (const item of equivItems) {
    const built = buildEquivalentFraction(item.aNum, item.aDen, item.k);
    problems.push({
      id: problems.length + 1,
      prompt: `Shade the bottom strip and find the missing numerator: ${item.aNum}/${item.aDen} = ?/${built.scaled.den}`,
      answer: `${built.scaled.num}/${built.scaled.den} (missing numerator = ${built.scaled.num})`,
      stepsSummary: `Multiply both top and bottom by ${item.k}: (${item.aNum} × ${item.k})/(${item.aDen} × ${item.k}) = ${built.scaled.num}/${built.scaled.den}.`,
      visual: {
        kind: 'g4-fraction-equivalence',
        variant: 'equivalent',
        aNum: item.aNum,
        aDen: item.aDen,
        bDen: built.scaled.den,
        multiplier: item.k,
      },
    });
  }

  // 2 Benchmark 1/2 comparison problems
  const benchmarkItems = pickUnique(
    WORKSHEET_BENCHMARK_POOL,
    2,
    (item) => `bm-${item.num}-${item.den}`,
    usedKeys
  );
  for (const item of benchmarkItems) {
    const symbol = compareToHalf(item.num, item.den);
    problems.push({
      id: problems.length + 1,
      prompt: `Mark ${item.num}/${item.den} on the 0–1 line and compare with <, =, or >: ${item.num}/${item.den} ___ 1/2`,
      answer: `${item.num}/${item.den} ${symbol} 1/2`,
      stepsSummary: `Check 2 × ${item.num} = ${2 * item.num} against ${item.den}: ${item.num}/${item.den} ${symbol} 1/2.`,
      visual: {
        kind: 'g4-fraction-equivalence',
        variant: 'benchmark',
        aNum: item.num,
        aDen: item.den,
      },
    });
  }

  // 2 Fraction pair <, =, > comparison problems
  const compareItems = pickUnique(
    WORKSHEET_COMPARE_POOL,
    2,
    (item) => `cmp-${item.aNum}-${item.aDen}-${item.bNum}-${item.bDen}`,
    usedKeys
  );
  for (const item of compareItems) {
    const summary = compareTwoFractions(
      { num: item.aNum, den: item.aDen },
      { num: item.bNum, den: item.bDen }
    );
    problems.push({
      id: problems.length + 1,
      prompt: `Use the fraction strips to compare (<, =, >): ${item.aNum}/${item.aDen} ___ ${item.bNum}/${item.bDen}`,
      answer: `${item.aNum}/${item.aDen} ${summary.symbol} ${item.bNum}/${item.bDen}`,
      stepsSummary: `${summary.explanation} ${summary.benchmarkHint}`,
      visual: {
        kind: 'g4-fraction-equivalence',
        variant: 'compare',
        aNum: item.aNum,
        aDen: item.aDen,
        bNum: item.bNum,
        bDen: item.bDen,
      },
    });
  }

  return {
    title: 'Fraction Equivalence & Comparison Practice',
    subtitle: 'Unit 2 · Elementary Math · Grade 4 (4.NF.A.1–2)',
    directions:
      'Shade equivalent fraction strips by multiplying top and bottom by the same factor, mark benchmark fractions against 1/2, and compare fraction pairs using <, =, or >.',
    columns: 2,
    problems,
  };
}
