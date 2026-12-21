import type { WorksheetProblem, WorksheetSpec } from '../../components/worksheet/types.ts';
import {
  generateRandomUnlikeProblem,
  makeUnlikeProblemKey,
  solveUnlikeFractions,
  type MixedOperand,
  type UnlikeOp,
} from '../../math/fractionsUnlike.ts';

function pickProblemWithTarget(
  targetOp: UnlikeOp,
  filter: 'proper' | 'mixed',
  usedKeys: Set<string>
): { op: UnlikeOp; a: MixedOperand; b: MixedOperand; key: string } {
  for (let i = 0; i < 60; i += 1) {
    const candidate = generateRandomUnlikeProblem(filter);
    if (candidate.op !== targetOp) continue;
    if (usedKeys.has(candidate.key)) continue;
    usedKeys.add(candidate.key);
    return candidate;
  }

  // Fallback: flip op or pick any unused problem matching filter
  for (let i = 0; i < 60; i += 1) {
    const candidate = generateRandomUnlikeProblem(filter);
    if (usedKeys.has(candidate.key)) continue;
    usedKeys.add(candidate.key);
    return candidate;
  }

  const fallback = generateRandomUnlikeProblem(filter);
  const key = makeUnlikeProblemKey(fallback.op, fallback.a, fallback.b);
  usedKeys.add(key);
  return { ...fallback, key };
}

export function buildFractionsUnlikeWorksheet(): WorksheetSpec {
  const usedKeys = new Set<string>();
  const blueprint: Array<{ op: UnlikeOp; filter: 'proper' | 'mixed' }> = [
    { op: 'add', filter: 'proper' },
    { op: 'sub', filter: 'proper' },
    { op: 'add', filter: 'proper' },
    { op: 'sub', filter: 'proper' },
    { op: 'add', filter: 'mixed' },
    { op: 'sub', filter: 'mixed' },
  ];

  const problems: WorksheetProblem[] = blueprint.map((slot, idx) => {
    const item = pickProblemWithTarget(slot.op, slot.filter, usedKeys);
    const sol = solveUnlikeFractions(item.op, item.a, item.b);
    const opSym = item.op === 'add' ? '+' : '−';
    const aEquiv = item.a.whole > 0 ? `${item.a.whole} ${sol.aEquivNum}/${sol.lcd}` : `${sol.aEquivNum}/${sol.lcd}`;
    const bEquiv = item.b.whole > 0 ? `${item.b.whole} ${sol.bEquivNum}/${sol.lcd}` : `${sol.bEquivNum}/${sol.lcd}`;

    const stepsSummary = sol.needsBorrow
      ? `LCD = ${sol.lcd}: ${aEquiv} − ${bEquiv} → borrow 1 = ${sol.lcd}/${sol.lcd} → ${sol.aAfterBorrowWhole} ${sol.aAfterBorrowNum}/${sol.lcd} − ${bEquiv} = ${sol.formattedAnswer}`
      : `LCD = ${sol.lcd}: ${aEquiv} ${opSym} ${bEquiv} = ${sol.formattedAnswer}`;

    return {
      id: idx + 1,
      prompt: sol.equationLabel,
      answer: sol.formattedAnswer,
      stepsSummary,
      visual: {
        kind: 'fractions-unlike',
        op: item.op,
        w1: item.a.whole,
        n1: item.a.num,
        d1: item.a.den,
        w2: item.b.whole,
        n2: item.b.num,
        d2: item.b.den,
      },
    };
  });

  return {
    title: 'Add & Subtract Unlike Fractions',
    subtitle: 'Unit 6 · 5.NF.A.1 & 5.NF.A.2',
    directions:
      'Split the fraction bars to find a common denominator, rewrite each fraction with matching parts, then add or subtract and simplify.',
    columns: 2,
    problems,
  };
}
