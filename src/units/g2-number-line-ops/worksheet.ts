import type {
  K2WorksheetVisual,
  WorksheetProblem,
  WorksheetSpec,
} from '../../components/worksheet/types.ts';
import {
  solveNumberLineOp,
  type JumpStrategy,
  type NumberLineOp,
} from '../../math/g2NumberLineOps.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function buildG2NumberLineOpsWorksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const usedKeys = new Set<string>();

  const specs: Array<{ op: NumberLineOp; strategy: JumpStrategy }> = [
    { op: 'add', strategy: 'tens-then-ones' },
    { op: 'add', strategy: 'friendly-ten' },
    { op: 'sub', strategy: 'tens-then-ones' },
    { op: 'sub', strategy: 'friendly-ten' },
    { op: 'add', strategy: 'friendly-ten' },
    { op: 'sub', strategy: 'friendly-ten' },
  ];

  for (let i = 0; i < specs.length; i++) {
    const { op, strategy } = specs[i];
    let start = op === 'add' ? 28 : 63;
    let change = op === 'add' ? 34 : 27;

    for (let attempt = 0; attempt < 50; attempt++) {
      const s = op === 'add' ? randInt(14, 58) : randInt(42, 95);
      const c = op === 'add' ? randInt(15, Math.min(44, 99 - s)) : randInt(14, s - 12);
      if (strategy === 'friendly-ten' && s % 10 === 0) continue;
      const key = `${op}-${s}-${c}`;
      if (usedKeys.has(key)) continue;
      usedKeys.add(key);
      start = s;
      change = c;
      break;
    }

    const sol = solveNumberLineOp(op, start, change, strategy);
    const visual: K2WorksheetVisual = {
      kind: 'open-number-line',
      min: 0,
      max: 100,
      start: sol.start,
      jumps: sol.jumps,
      hideEnd: true,
    };

    const jumpStems = [
      `Follow the jumps on the open number line to solve: ${sol.questionText}`,
      `Trace each jump on the number line to find: ${sol.questionText}`,
      `Start at ${sol.start} and hop along the line to solve: ${sol.questionText}`,
      `Use the open number line jumps to find: ${sol.questionText}`,
      `Check the hops on the line and solve: ${sol.questionText}`,
      `Move along the open number line to find: ${sol.questionText}`,
    ];
    problems.push({
      id: i + 1,
      prompt: jumpStems[i % jumpStems.length],
      answer: String(sol.target),
      stepsSummary: sol.narration,
      visual,
    });
  }

  return {
    title: 'Add & Subtract on the Open Number Line',
    subtitle: 'Grade 2 · Unit 4 · 2.MD.B.6, 2.NBT.B.5',
    directions:
      'Start at the amber dot and follow each +10, −10, or ones jump along the 0–100 number line to find the landing number.',
    columns: 2,
    problems,
  };
}
