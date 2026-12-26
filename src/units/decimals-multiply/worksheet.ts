import type { WorksheetProblem, WorksheetSpec } from '../../components/worksheet/types.ts';
import {
  solveAreaModelMultiply,
  solveOverlapMultiply,
  validateMultiplyProblem,
} from '../../math/decimalsMultiply.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function formatTenths(tenths: number): string {
  const w = Math.floor(tenths / 10);
  const t = tenths % 10;
  return t === 0 ? String(w) : `${w}.${t}`;
}

function buildOverlapProblem(id: number, usedKeys: Set<string>): WorksheetProblem {
  for (let attempt = 0; attempt < 80; attempt++) {
    const a = randInt(2, 9);
    const b = randInt(2, 9);
    const key = `ov|${a}|${b}`;
    if (usedKeys.has(key)) continue;
    usedKeys.add(key);

    const sol = solveOverlapMultiply(a, b);
    const overlapStems = [
      `Shade the 10×10 grid to find ${sol.aStr} × ${sol.bStr}.`,
      `Model ${sol.aStr} × ${sol.bStr} on the hundredths grid.`,
      `Find the overlap product for ${sol.aStr} × ${sol.bStr}.`,
    ];
    return {
      id,
      prompt: overlapStems[(id - 1) % overlapStems.length],
      answer: sol.productStr,
      stepsSummary: sol.narration,
      visual: {
        kind: 'decimals-multiply',
        variant: 'overlap',
        a: sol.aStr,
        b: sol.bStr,
      },
    };
  }

  const sol = solveOverlapMultiply(4, 6);
  return {
    id,
    prompt: 'Use the 10×10 grid to find 0.4 × 0.6.',
    answer: sol.productStr,
    stepsSummary: sol.narration,
    visual: { kind: 'decimals-multiply', variant: 'overlap', a: '0.4', b: '0.6' },
  };
}

function buildAreaProblem(id: number, usedKeys: Set<string>): WorksheetProblem {
  for (let attempt = 0; attempt < 100; attempt++) {
    const decByWhole = attempt % 3 === 0;
    let a = '';
    let b = '';

    if (decByWhole) {
      const whole = randInt(1, 5);
      const frac = randInt(11, 95);
      if (frac % 10 === 0) continue;
      a = `${whole}.${String(frac).padStart(2, '0')}`;
      b = String(randInt(2, 8));
    } else {
      const aT = randInt(11, 49);
      const bT = randInt(11, 39);
      if (aT % 10 === 0 || bT % 10 === 0) continue;
      a = formatTenths(aT);
      b = formatTenths(bT);
    }

    if (!validateMultiplyProblem(a, b).valid) continue;
    const key = `area|${a}|${b}`;
    if (usedKeys.has(key)) continue;
    usedKeys.add(key);

    const sol = solveAreaModelMultiply(a, b);
    if (sol.rowParts.length < 2 && sol.colParts.length < 2) continue;

    const areaStems = [
      `Break apart ${sol.aStr} × ${sol.bStr} with an area model.`,
      `Find the partial products for ${sol.aStr} × ${sol.bStr}.`,
      `Multiply ${sol.aStr} × ${sol.bStr} using place-value boxes.`,
    ];
    return {
      id,
      prompt: areaStems[(id - 1) % areaStems.length],
      answer: sol.productCompact,
      stepsSummary: `${sol.cells.map((c) => c.explanation).join('; ')} → Sum = ${sol.productCompact}.`,
      visual: {
        kind: 'decimals-multiply',
        variant: 'area',
        a: sol.aStr,
        b: sol.bStr,
        rowLabels: sol.rowParts.map((p) => p.label),
        colLabels: sol.colParts.map((p) => p.label),
      },
    };
  }

  const sol = solveAreaModelMultiply('2.4', '1.3');
  return {
    id,
    prompt: 'Use the area model to multiply 2.4 × 1.3.',
    answer: sol.productCompact,
    stepsSummary: `${sol.cells.map((c) => c.explanation).join('; ')} → Sum = ${sol.productCompact}.`,
    visual: {
      kind: 'decimals-multiply',
      variant: 'area',
      a: sol.aStr,
      b: sol.bStr,
      rowLabels: sol.rowParts.map((p) => p.label),
      colLabels: sol.colParts.map((p) => p.label),
    },
  };
}

export function buildDecimalsMultiplyWorksheet(): WorksheetSpec {
  const usedKeys = new Set<string>();
  // 6 freshly randomized problems: 3 overlap grid + 3 decimal area model
  const problems: WorksheetProblem[] = [
    buildOverlapProblem(1, usedKeys),
    buildOverlapProblem(2, usedKeys),
    buildOverlapProblem(3, usedKeys),
    buildAreaProblem(4, usedKeys),
    buildAreaProblem(5, usedKeys),
    buildAreaProblem(6, usedKeys),
  ];

  // Shuffle lightly while keeping a mix across columns
  if (Math.random() < 0.5) {
    const interleaved = [problems[0], problems[3], problems[1], problems[4], problems[2], problems[5]];
    interleaved.forEach((p, idx) => {
      p.id = idx + 1;
    });
    return {
      title: 'Multiply Decimals (Grid & Area Model)',
      subtitle: 'Unit 6 · 5.NBT.B.7',
      directions:
        'Shade rows and columns on the 10×10 grid to find hundredths overlap, or fill each partial-product box in the area model and add.',
      columns: 2,
      problems: interleaved,
    };
  }

  return {
    title: 'Multiply Decimals (Grid & Area Model)',
    subtitle: 'Unit 6 · 5.NBT.B.7',
    directions:
      'Shade rows and columns on the 10×10 grid to find hundredths overlap, or fill each partial-product box in the area model and add.',
    columns: 2,
    problems,
  };
}
