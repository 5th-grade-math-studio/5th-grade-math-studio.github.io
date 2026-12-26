import type {
  K2WorksheetVisual,
  WorksheetProblem,
  WorksheetSpec,
} from '../../components/worksheet/types.ts';
import { applyWorksheetAntiAdjacency } from '../../math/antiAdjacency.ts';
import { solveMissingBalanceNumber, solveStoryBond } from '../../math/g1StoryProblems.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function buildG1StoryProblemsWorksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const usedKeys = new Set<string>();

  // 2 Put-Together story problems using Ten-Frame (addition only, hideCount: true)
  for (let i = 0; i < 2; i++) {
    let a = 7;
    let b = 6;
    for (let attempt = 0; attempt < 40; attempt++) {
      const ca = randInt(4, 9);
      const cb = randInt(3, Math.min(9, 18 - ca));
      const key = `pt-${ca}-${cb}`;
      if (usedKeys.has(key)) continue;
      usedKeys.add(key);
      a = ca;
      b = cb;
      break;
    }
    const sol = solveStoryBond('put-together', null, a, b);
    const visual: K2WorksheetVisual = {
      kind: 'ten-frame',
      frameSize: a + b <= 10 ? 10 : 20,
      filledA: a,
      filledB: b,
      hideCount: true,
    };
    problems.push({
      id: problems.length + 1,
      prompt: `${a} red apples and ${b} green apples are in a basket. How many apples are in all? (${a} + ${b} = ___)`,
      answer: String(sol.answer),
      stepsSummary: `Combine both parts: ${a} + ${b} = ${sol.answer}.`,
      visual,
    });
  }

  // 3 Unknown-addend / Take-apart Number Bond problems (unknown: 'partB')
  for (let i = 0; i < 3; i++) {
    let whole = 13;
    let partA = 8;
    for (let attempt = 0; attempt < 40; attempt++) {
      const w = randInt(9, 18);
      const p = randInt(3, w - 2);
      const key = `bond-${w}-${p}`;
      if (usedKeys.has(key)) continue;
      usedKeys.add(key);
      whole = w;
      partA = p;
      break;
    }
    const isTakeApart = i === 1;
    const sol = solveStoryBond(isTakeApart ? 'take-apart' : 'unknown-addend', whole, partA, null);
    const visual: K2WorksheetVisual = {
      kind: 'number-bond',
      whole,
      partA,
      partB: null,
      unknown: 'partB',
    };
    problems.push({
      id: problems.length + 1,
      prompt: isTakeApart
        ? `${whole} birds sit on a branch. ${partA} fly away. How many birds stay? (${whole} − ${partA} = ___)`
        : `Noah has ${partA} stickers and needs ${whole} in all. How many more stickers does Noah need? (${partA} + ___ = ${whole})`,
      answer: String(sol.answer),
      stepsSummary: `Whole is ${whole} and one part is ${partA}, so the missing part is ${sol.answer}.`,
      visual,
    });
  }

  // 2 Missing-number balance equations using Number Bond (whole = known side total, partA = other addend)
  for (let i = 0; i < 2; i++) {
    let leftA = 7;
    let leftB = 5;
    let rightA = 4;
    for (let attempt = 0; attempt < 40; attempt++) {
      const total = randInt(10, 16);
      const a = randInt(4, total - 3);
      const b = total - a;
      const rA = randInt(2, total - 2);
      if (rA === a || rA === b) continue;
      const key = `bal-${a}-${b}-${rA}`;
      if (usedKeys.has(key)) continue;
      usedKeys.add(key);
      leftA = a;
      leftB = b;
      rightA = rA;
      break;
    }
    const missing = solveMissingBalanceNumber(leftA, '+', leftB, rightA, '+', 0, 'right', 'B');
    const visual: K2WorksheetVisual = {
      kind: 'number-bond',
      whole: missing.knownSideVal,
      partA: rightA,
      partB: null,
      unknown: 'partB',
    };
    problems.push({
      id: problems.length + 1,
      prompt: `Balance both sides of the equal sign: ${leftA} + ${leftB} = ${rightA} + ___`,
      answer: String(missing.answer),
      stepsSummary: `${leftA} + ${leftB} = ${missing.knownSideVal}. Make the right side equal ${missing.knownSideVal} too: ${rightA} + ${missing.answer} = ${missing.knownSideVal}.`,
      visual,
    });
  }

  return {
    title: 'Addition & Subtraction Stories and Balance Equations',
    subtitle: 'Grade 1 · Unit 2 · 1.OA.A.1–2, 1.OA.B.4, 1.OA.D.7–8',
    directions:
      'Use the 10-frames and number bonds to solve story problems and balance both sides of the equal sign.',
    columns: 2,
    problems: applyWorksheetAntiAdjacency(problems),
  };
}
