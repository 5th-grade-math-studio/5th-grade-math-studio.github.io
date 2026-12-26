import type {
  K2WorksheetVisual,
  WorksheetProblem,
  WorksheetSpec,
} from '../../components/worksheet/types.ts';
import { applyWorksheetAntiAdjacency } from '../../math/antiAdjacency.ts';
import { solveAddSub100 } from '../../math/g2AddSub100.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function buildG2AddSub100Worksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const used = new Set<string>();

  // 4 Base-ten addition bundling & two-digit value problems (non-spoiling hideTotal: true)
  for (let i = 0; i < 4; i++) {
    let a = 37;
    let b = 28;
    for (let attempt = 0; attempt < 50; attempt++) {
      const ca = randInt(16, 58);
      const cb = randInt(15, Math.min(42, 99 - ca));
      if ((ca % 10) + (cb % 10) < 10 && i % 2 === 0) continue; // Ensure regrouping practice on even items
      const key = `${ca}+${cb}`;
      if (used.has(key)) continue;
      used.add(key);
      a = ca;
      b = cb;
      break;
    }
    const sol = solveAddSub100('add', a, b);
    const visual: K2WorksheetVisual = {
      kind: 'base-ten-chart',
      hundreds: 0,
      tens: sol.combinedTensBeforeRegroup,
      ones: sol.combinedOnesBeforeRegroup,
      showValueBoxes: true,
      hideTotal: true,
    };
    problems.push({
      id: problems.length + 1,
      prompt: `Combine ${a} + ${b}. Bundle 10 ones into 1 ten if needed and write the total.`,
      answer: String(sol.answer),
      stepsSummary: sol.regroupingNeeded
        ? `Combined: ${sol.combinedTensBeforeRegroup} tens, ${sol.combinedOnesBeforeRegroup} ones. Bundle 10 ones → 1 ten to get ${sol.answer}.`
        : `Add ones (${sol.aOnes} + ${sol.bOnes} = ${sol.finalOnes}) and tens (${sol.aTens} + ${sol.bTens} = ${sol.finalTens}): ${sol.answer}.`,
      visual,
    });
  }

  // 2 Two-digit subtraction / story bond problems using Number Bond (unknown set)
  for (let i = 0; i < 2; i++) {
    let whole = 62;
    let partA = 27;
    for (let attempt = 0; attempt < 50; attempt++) {
      const w = randInt(44, 93);
      const p = randInt(16, w - 14);
      if (w % 10 >= p % 10) continue; // Practice unbundling 1 ten -> 10 ones
      const key = `sub-${w}-${p}`;
      if (used.has(key)) continue;
      used.add(key);
      whole = w;
      partA = p;
      break;
    }
    const sol = solveAddSub100('sub', whole, partA);
    const visual: K2WorksheetVisual = {
      kind: 'number-bond',
      whole,
      partA,
      partB: null,
      unknown: 'partB',
    };
    problems.push({
      id: problems.length + 1,
      prompt:
        i === 0
          ? `A library shelf has ${whole} books. ${partA} are checked out. How many books remain?`
          : `Find the missing part to solve ${whole} − ${partA} = ___`,
      answer: String(sol.answer),
      stepsSummary: `Unbundle 1 ten into 10 ones (${sol.unbundledTens} tens, ${sol.unbundledOnes} ones), then subtract: ${whole} − ${partA} = ${sol.answer}.`,
      visual,
    });
  }

  return {
    title: 'Add & Subtract Within 100',
    subtitle: 'Grade 2 · Unit 2 · 2.NBT.B.5, 2.OA.A.1',
    directions:
      'Use the base-ten blocks (bundle 10 ones into 1 ten when needed) and number bonds to add and subtract within 100.',
    columns: 2,
    problems: applyWorksheetAntiAdjacency(problems),
  };
}
