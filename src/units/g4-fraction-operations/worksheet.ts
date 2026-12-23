import type { WorksheetProblem, WorksheetSpec } from '../../components/worksheet/types.ts';
import {
  solveAddSub,
  solveMixed,
  solveWholeTimes,
  type FracOp,
  type MixedFrac,
} from '../../math/g4FractionOperations.ts';

interface AddSubSpec {
  op: FracOp;
  aNum: number;
  bNum: number;
  den: number;
}

interface MixedSpec {
  op: FracOp;
  a: MixedFrac;
  b: MixedFrac;
}

interface WholeTimesSpec {
  k: number;
  num: number;
  den: number;
}

const ADD_POOL: AddSubSpec[] = [
  { op: 'add', aNum: 2, bNum: 3, den: 5 },
  { op: 'add', aNum: 3, bNum: 3, den: 4 },
  { op: 'add', aNum: 4, bNum: 5, den: 6 },
  { op: 'add', aNum: 5, bNum: 6, den: 8 },
  { op: 'add', aNum: 7, bNum: 5, den: 10 },
  { op: 'add', aNum: 5, bNum: 7, den: 12 },
];

const SUB_POOL: AddSubSpec[] = [
  { op: 'sub', aNum: 7, bNum: 3, den: 8 },
  { op: 'sub', aNum: 5, bNum: 2, den: 6 },
  { op: 'sub', aNum: 7, bNum: 4, den: 5 },
  { op: 'sub', aNum: 9, bNum: 4, den: 10 },
  { op: 'sub', aNum: 11, bNum: 5, den: 12 },
  { op: 'sub', aNum: 5, bNum: 2, den: 4 },
];

const MIXED_ADD_POOL: MixedSpec[] = [
  { op: 'add', a: { whole: 1, num: 3, den: 5 }, b: { whole: 1, num: 4, den: 5 } },
  { op: 'add', a: { whole: 1, num: 3, den: 4 }, b: { whole: 2, num: 2, den: 4 } },
  { op: 'add', a: { whole: 1, num: 5, den: 6 }, b: { whole: 1, num: 4, den: 6 } },
  { op: 'add', a: { whole: 2, num: 5, den: 8 }, b: { whole: 1, num: 6, den: 8 } },
  { op: 'add', a: { whole: 1, num: 3, den: 8 }, b: { whole: 2, num: 5, den: 8 } },
];

const MIXED_SUB_POOL: MixedSpec[] = [
  { op: 'sub', a: { whole: 3, num: 1, den: 4 }, b: { whole: 1, num: 3, den: 4 } },
  { op: 'sub', a: { whole: 3, num: 0, den: 4 }, b: { whole: 1, num: 3, den: 4 } },
  { op: 'sub', a: { whole: 3, num: 1, den: 5 }, b: { whole: 1, num: 4, den: 5 } },
  { op: 'sub', a: { whole: 3, num: 2, den: 6 }, b: { whole: 1, num: 5, den: 6 } },
  { op: 'sub', a: { whole: 3, num: 3, den: 8 }, b: { whole: 1, num: 7, den: 8 } },
];

const WHOLE_TIMES_POOL: WholeTimesSpec[] = [
  { k: 3, num: 2, den: 5 },
  { k: 4, num: 3, den: 4 },
  { k: 5, num: 2, den: 3 },
  { k: 3, num: 3, den: 8 },
  { k: 4, num: 3, den: 5 },
  { k: 6, num: 1, den: 4 },
  { k: 5, num: 3, den: 6 },
];

function pickOne<T>(pool: T[], used: Set<string>, keyOf: (x: T) => string): T {
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  for (const item of shuffled) {
    const key = keyOf(item);
    if (!used.has(key)) {
      used.add(key);
      return item;
    }
  }
  return shuffled[0];
}

export function buildG4FractionOperationsWorksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const used = new Set<string>();

  // 2 Like-denominator add/sub problems (1 add, 1 sub)
  const addSpec = pickOne(ADD_POOL, used, (p) => `as-${p.op}-${p.aNum}-${p.bNum}-${p.den}`);
  const subSpec = pickOne(SUB_POOL, used, (p) => `as-${p.op}-${p.aNum}-${p.bNum}-${p.den}`);
  for (const item of [addSpec, subSpec]) {
    const sol = solveAddSub(item.op, item.aNum, item.bNum, item.den);
    const opSym = item.op === 'add' ? '+' : '−';
    const ansText =
      sol.formattedSimplified !== sol.formattedLike
        ? `${sol.formattedLike} (or ${sol.formattedSimplified})`
        : sol.formattedLike;
    problems.push({
      id: problems.length + 1,
      prompt: `Find the ${item.op === 'add' ? 'sum' : 'difference'}: ${item.aNum}/${item.den} ${opSym} ${item.bNum}/${item.den}`,
      answer: ansText,
      stepsSummary: `Keep denominator ${item.den}: ${item.aNum} ${opSym} ${item.bNum} = ${sol.resultNum} ${sol.resultNum === 1 ? 'piece' : 'pieces'} of 1/${item.den} = ${sol.resultNum}/${item.den}${
        sol.resultNum >= item.den ? ` = ${sol.formattedLike}` : ''
      }.`,
      visual: {
        kind: 'g4-fraction-operations',
        variant: 'add-sub',
        op: item.op,
        w1: 0,
        n1: item.aNum,
        d1: item.den,
        w2: 0,
        n2: item.bNum,
        d2: item.den,
      },
    });
  }

  // 2 Mixed-number add/sub problems with regrouping/borrowing
  const mAdd = pickOne(
    MIXED_ADD_POOL,
    used,
    (p) => `mx-${p.op}-${p.a.whole}-${p.a.num}-${p.b.whole}-${p.b.num}-${p.a.den}`
  );
  const mSub = pickOne(
    MIXED_SUB_POOL,
    used,
    (p) => `mx-${p.op}-${p.a.whole}-${p.a.num}-${p.b.whole}-${p.b.num}-${p.a.den}`
  );
  for (const item of [mAdd, mSub]) {
    const sol = solveMixed(item.op, item.a, item.b);
    const opSym = item.op === 'add' ? '+' : '−';
    const ansText =
      sol.formattedSimplified !== sol.formattedLike
        ? `${sol.formattedLike} (or ${sol.formattedSimplified})`
        : sol.formattedLike;
    problems.push({
      id: problems.length + 1,
      prompt: `${item.op === 'add' ? 'Add' : 'Subtract'} and regroup: ${sol.aLabel} ${opSym} ${sol.bLabel}`,
      answer: ansText,
      stepsSummary:
        item.op === 'add'
          ? `Add fractions (${item.a.num}/${sol.den} + ${item.b.num}/${sol.den} = ${sol.rawFracSum}/${sol.den}), regroup 1 whole, then add wholes to get ${sol.formattedLike}.`
          : `Borrow 1 whole (${sol.den}/${sol.den}) so ${sol.aLabel} becomes ${sol.aAfterBorrow.whole} ${sol.aAfterBorrow.num}/${sol.den}, then subtract ${sol.bLabel} = ${sol.formattedLike}.`,
      visual: {
        kind: 'g4-fraction-operations',
        variant: 'mixed',
        op: item.op,
        w1: item.a.whole,
        n1: item.a.num,
        d1: item.a.den,
        w2: item.b.whole,
        n2: item.b.num,
        d2: item.b.den,
      },
    });
  }

  // 2 Whole × fraction problems
  const wt1 = pickOne(WHOLE_TIMES_POOL, used, (p) => `wt-${p.k}-${p.num}-${p.den}`);
  const wt2 = pickOne(WHOLE_TIMES_POOL, used, (p) => `wt-${p.k}-${p.num}-${p.den}`);
  for (const item of [wt1, wt2]) {
    const sol = solveWholeTimes(item.k, item.num, item.den);
    const ansText =
      sol.formattedSimplified !== sol.formattedLike
        ? `${sol.formattedLike} (or ${sol.formattedSimplified})`
        : sol.formattedLike;
    problems.push({
      id: problems.length + 1,
      prompt: `Multiply: ${item.k} × ${item.num}/${item.den}`,
      answer: `${sol.totalNum}/${item.den} = ${ansText}`,
      stepsSummary: `${item.k} groups of ${item.num}/${item.den} = (${item.k} × ${item.num})/${item.den} = ${sol.totalNum}/${item.den} = ${sol.formattedLike}.`,
      visual: {
        kind: 'g4-fraction-operations',
        variant: 'whole-times',
        op: 'mul',
        w1: item.k,
        n1: item.num,
        d1: item.den,
        w2: 0,
        n2: 0,
        d2: item.den,
        times: item.k,
      },
    });
  }

  return {
    title: 'Fraction Operations Practice',
    subtitle: 'Unit 3 · Elementary Math · Grade 4 (4.NF.B.3–4)',
    directions:
      'Keep like denominators the same when adding or subtracting, borrow or regroup whole bars with mixed numbers, and multiply only the numerator for whole × fraction.',
    columns: 2,
    problems,
  };
}
