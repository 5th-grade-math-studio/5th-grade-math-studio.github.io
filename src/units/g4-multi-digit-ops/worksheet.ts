import type { WorksheetProblem, WorksheetSpec } from '../../components/worksheet/types.ts';
import {
  formatInt,
  generateDivide1dProblem,
  generateMultiply1dProblem,
  generateMultiply2dProblem,
  solveDivide1d,
  solveMultiply1d,
  solveMultiply2d,
} from '../../math/g4MultiDigitOps.ts';

export function buildG4MultiDigitOpsWorksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const seenPrompts = new Set<string>();

  // 2 problems: 3-digit / 4-digit × 1-digit
  const mult1dFallbacks = [
    { a: 342, b: 4 },
    { a: 1248, b: 3 },
  ];
  const mult1dKinds: Array<'3x1' | '4x1'> = ['3x1', '4x1'];
  mult1dKinds.forEach((kind, idx) => {
    let pair = mult1dFallbacks[idx];
    let prompt = `Multiply using the area model: ${formatInt(pair.a)} × ${pair.b}`;
    for (let attempt = 0; attempt < 40; attempt++) {
      const cand = generateMultiply1dProblem(kind);
      const candPrompt = `Multiply using the area model: ${formatInt(cand.a)} × ${cand.b}`;
      if (!seenPrompts.has(candPrompt)) {
        pair = cand;
        prompt = candPrompt;
        break;
      }
    }
    seenPrompts.add(prompt);
    const sol = solveMultiply1d(pair.a, pair.b);
    problems.push({
      id: problems.length + 1,
      prompt,
      answer: formatInt(sol.product),
      stepsSummary: `Partial products: ${sol.sumEquation}.`,
      visual: {
        kind: 'g4-multi-digit-ops',
        variant: 'area-1d',
        a: pair.a,
        b: pair.b,
        colLabels: sol.colParts.map((p) => p.label),
        rowLabels: sol.rowParts.map((p) => p.label),
      },
    });
  });

  // 2 problems: 2-digit × 2-digit
  const mult2dFallbacks = [
    { a: 24, b: 36 },
    { a: 47, b: 28 },
  ];
  mult2dFallbacks.forEach((fb) => {
    let pair = fb;
    let prompt = `Multiply using the 2×2 area model: ${pair.a} × ${pair.b}`;
    for (let attempt = 0; attempt < 40; attempt++) {
      const cand = generateMultiply2dProblem();
      const candPrompt = `Multiply using the 2×2 area model: ${cand.a} × ${cand.b}`;
      if (!seenPrompts.has(candPrompt)) {
        pair = cand;
        prompt = candPrompt;
        break;
      }
    }
    seenPrompts.add(prompt);
    const sol = solveMultiply2d(pair.a, pair.b);
    problems.push({
      id: problems.length + 1,
      prompt,
      answer: formatInt(sol.product),
      stepsSummary: `Add 4 boxes: ${sol.sumEquation}.`,
      visual: {
        kind: 'g4-multi-digit-ops',
        variant: 'area-2d',
        a: pair.a,
        b: pair.b,
        colLabels: sol.colParts.map((p) => p.label),
        rowLabels: sol.rowParts.map((p) => p.label),
      },
    });
  });

  // 2 problems: 3/4-digit ÷ 1-digit (1 exact, 1 with remainder)
  const divSpecs: Array<{
    digits: '3' | '4';
    remainderMode: 'exact' | 'remainders';
    fallback: { dividend: number; divisor: number };
  }> = [
    { digits: '3', remainderMode: 'exact', fallback: { dividend: 372, divisor: 3 } },
    { digits: '4', remainderMode: 'remainders', fallback: { dividend: 2549, divisor: 6 } },
  ];

  divSpecs.forEach((spec) => {
    let prob = spec.fallback;
    let prompt = `Divide using place-value boxes: ${formatInt(prob.dividend)} ÷ ${prob.divisor}`;
    for (let attempt = 0; attempt < 40; attempt++) {
      const cand = generateDivide1dProblem({ digits: spec.digits, remainderMode: spec.remainderMode });
      const candPrompt = `Divide using place-value boxes: ${formatInt(cand.dividend)} ÷ ${cand.divisor}`;
      if (!seenPrompts.has(candPrompt)) {
        prob = cand;
        prompt = candPrompt;
        break;
      }
    }
    seenPrompts.add(prompt);
    const sol = solveDivide1d(prob.dividend, prob.divisor);
    problems.push({
      id: problems.length + 1,
      prompt,
      answer: sol.answerLabel,
      stepsSummary: `${sol.expandedSumLabel}. Check: ${sol.checkFormula}.`,
      visual: {
        kind: 'g4-multi-digit-ops',
        variant: 'box-div-1d',
        a: prob.dividend,
        b: prob.divisor,
        digitParts: String(prob.dividend).split('').map(Number),
      },
    });
  });

  return {
    title: 'Multiplying & Dividing Multi-Digit Numbers',
    subtitle: 'Unit 6 · Elementary Math · Grade 4 (4.NBT.B.5–6)',
    directions:
      'Break apart factors by place value to fill each area box and add the partial products. For division, work left to right across place-value boxes and write any leftover as a remainder (Q R r).',
    columns: 2,
    problems,
  };
}
