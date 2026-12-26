import type { WorksheetProblem, WorksheetSpec } from '../../components/worksheet/types.ts';
import { generateRandomWholeMultiply, solveWholeMultiply } from '../../math/wholeMultiply.ts';

function formatWholeMultiplyPrompt(idx: number, a: number, b: number): string {
  const templates = [
    `Multiply ${a} × ${b} with the area model.`,
    `Find the product: ${a} × ${b}.`,
    `Use partial products to solve ${a} × ${b}.`,
    `Compute ${a} × ${b} using the box and algorithm.`,
    `Solve ${a} × ${b} by breaking apart tens and ones.`,
    `Work out ${a} × ${b} in the area boxes.`,
  ];
  return templates[idx % templates.length];
}

export function buildWholeMultiplyWorksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const seenPrompts = new Set<string>();

  const kinds: Array<'2x2' | '3x2'> = ['2x2', '2x2', '2x2', '3x2', '3x2', '3x2'];
  const fallbacks: Array<{ a: number; b: number }> = [
    { a: 34, b: 26 },
    { a: 47, b: 35 },
    { a: 58, b: 24 },
    { a: 342, b: 26 },
    { a: 218, b: 34 },
    { a: 415, b: 28 },
  ];

  kinds.forEach((kind, idx) => {
    let pair = fallbacks[idx];
    let prompt = formatWholeMultiplyPrompt(idx, pair.a, pair.b);
    for (let attempt = 0; attempt < 50; attempt++) {
      const cand = generateRandomWholeMultiply(kind);
      const candPrompt = formatWholeMultiplyPrompt(idx, cand.a, cand.b);
      if (cand.a % 10 !== 0 && cand.b % 10 !== 0 && !seenPrompts.has(candPrompt)) {
        pair = cand;
        prompt = candPrompt;
        break;
      }
    }

    seenPrompts.add(prompt);
    const sol = solveWholeMultiply(pair.a, pair.b);
    const partialSum = sol.cells.map((c) => `${c.rowVal}×${c.colVal}=${c.product.toLocaleString('en-US')}`).join(', ');
    problems.push({
      id: problems.length + 1,
      prompt,
      answer: sol.product.toLocaleString('en-US'),
      stepsSummary: `Ones: ${sol.onesRowProduct.toLocaleString('en-US')} + Tens: ${sol.tensRowProduct.toLocaleString('en-US')} = ${sol.product.toLocaleString('en-US')} (${partialSum})`,
      visual: {
        kind: 'whole-multiply',
        a: pair.a,
        b: pair.b,
        colLabels: sol.colParts.map((p) => p.label),
        rowLabels: sol.rowParts.map((p) => p.label),
      },
    });
  });

  return {
    title: 'Multi-Digit Multiplication Practice',
    subtitle: 'Unit 4 · Elementary Math · Grade 5 (5.NBT.B.5)',
    directions: 'Fill in each partial product box in the area model, then align ones and tens rows (with the 0 placeholder) in the standard algorithm.',
    columns: 2,
    problems,
  };
}
