import type {
  K2WorksheetVisual,
  WorksheetProblem,
  WorksheetSpec,
} from '../../components/worksheet/types.ts';
import { solveG1Within20 } from '../../math/g1Within20.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function buildG1Within20Worksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const usedKeys = new Set<string>();

  // 4 Make-a-10 addition problems using Double 10-Frame (addition only, hideCount: true)
  for (let i = 0; i < 4; i++) {
    let a = 8;
    let b = 5;
    for (let attempt = 0; attempt < 40; attempt++) {
      const ca = randInt(5, 9);
      const cb = randInt(Math.max(2, 11 - ca), Math.min(9, 20 - ca));
      const key = `add-${ca}-${cb}`;
      if (usedKeys.has(key)) continue;
      usedKeys.add(key);
      a = ca;
      b = cb;
      break;
    }
    const sol = solveG1Within20('add', a, b);
    const visual: K2WorksheetVisual = {
      kind: 'ten-frame',
      frameSize: 20,
      filledA: a,
      filledB: b,
      hideCount: true,
    };
    const makeTenStems = [
      `Use the double 10-frame to make a 10 and add: ${a} + ${b} = ___`,
      `Make a 10 first on the frames: ${a} + ${b} = ___`,
      `Fill the top 10-frame to find ${a} + ${b} = ___`,
      `Count on with the double 10-frame: ${a} + ${b} = ___`,
    ];
    problems.push({
      id: problems.length + 1,
      prompt: makeTenStems[i % makeTenStems.length],
      answer: String(sol.answer),
      stepsSummary: sol.makeTenPlan.summary,
      visual,
    });
  }

  // 3 Subtraction & Think-Addition problems using Number Bond (never ten-frame with filledB!)
  for (let i = 0; i < 3; i++) {
    let whole = 15;
    let partA = 7;
    for (let attempt = 0; attempt < 40; attempt++) {
      const w = randInt(12, 19);
      const p = randInt(4, 9);
      const key = `sub-${w}-${p}`;
      if (usedKeys.has(key)) continue;
      usedKeys.add(key);
      whole = w;
      partA = p;
      break;
    }
    const isThinkAdd = i === 1;
    const sol = isThinkAdd
      ? solveG1Within20('missing-addend', partA, whole)
      : solveG1Within20('sub', whole, partA);
    const visual: K2WorksheetVisual = {
      kind: 'number-bond',
      whole,
      partA,
      partB: null,
      unknown: 'partB',
    };
    problems.push({
      id: problems.length + 1,
      prompt: isThinkAdd
        ? `Think addition with the number bond: ${partA} + ___ = ${whole}`
        : `Get back to 10 with the number bond to subtract: ${whole} − ${partA} = ___`,
      answer: String(sol.answer),
      stepsSummary: sol.makeTenPlan.summary,
      visual,
    });
  }

  return {
    title: 'Add & Subtract Within 20',
    subtitle: 'Grade 1 · Unit 3 · 1.OA.B.3, 1.OA.C.6',
    directions:
      'Use the double 10-frames to make a 10 when adding, and complete each number bond to subtract or think addition within 20.',
    columns: 2,
    problems,
  };
}
