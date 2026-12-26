import type {
  K2WorksheetVisual,
  WorksheetProblem,
  WorksheetSpec,
} from '../../components/worksheet/types.ts';
import {
  GRAPH_DATASETS,
  buildGraphQuestion,
  solveWithin20,
  type GraphQuestionKind,
} from '../../math/g2AddSubData.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function buildG2AddSubDataWorksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const usedKeys = new Set<string>();

  // 4 Make-a-10 / within-20 problems with double 10-frame (hideCount: true)
  for (let i = 0; i < 4; i++) {
    let a = 8;
    let b = 5;
    for (let attempt = 0; attempt < 40; attempt++) {
      const candA = randInt(5, 9);
      const candB = randInt(3, Math.min(9, 20 - candA));
      const key = `${candA}+${candB}`;
      if (usedKeys.has(key)) continue;
      usedKeys.add(key);
      a = candA;
      b = candB;
      break;
    }
    const sol = solveWithin20('add', a, b);
    const visual: K2WorksheetVisual = {
      kind: 'ten-frame',
      frameSize: 20,
      filledA: a,
      filledB: b,
      hideCount: true,
    };
    const sumStems = [
      `Use the double 10-frame to find the sum: ${a} + ${b} = ___`,
      `Fill the double 10-frame to add ${a} + ${b} = ___`,
      `Find the total on the frames: ${a} + ${b} = ___`,
      `Make a 10 to solve: ${a} + ${b} = ___`,
    ];
    problems.push({
      id: problems.length + 1,
      prompt: sumStems[i % sumStems.length],
      answer: String(sol.answer),
      stepsSummary: sol.makeTenPlan.summary,
      visual,
    });
  }

  // 2 Missing-addend / take-from problems with Number Bond (unknown set)
  for (let i = 0; i < 2; i++) {
    let whole = 15;
    let partA = 8;
    for (let attempt = 0; attempt < 40; attempt++) {
      const w = randInt(12, 19);
      const p = randInt(4, 9);
      const key = `bond-${w}-${p}`;
      if (usedKeys.has(key)) continue;
      usedKeys.add(key);
      whole = w;
      partA = p;
      break;
    }
    const missing = whole - partA;
    const askSub = i === 1;
    const visual: K2WorksheetVisual = {
      kind: 'number-bond',
      whole,
      partA,
      partB: null,
      unknown: 'partB',
    };
    problems.push({
      id: problems.length + 1,
      prompt: askSub
        ? `Complete the number bond to subtract: ${whole} − ${partA} = ___`
        : `Find the missing part in the number bond: ${partA} + ___ = ${whole}`,
      answer: String(missing),
      stepsSummary: `Start at ${partA} and jump ${10 - partA} to 10, then ${whole - 10} more to ${whole}: ${missing}.`,
      visual,
    });
  }

  // 1 Data comparison problem from 1:1 graph datasets using Number Bond
  const ds = GRAPH_DATASETS[randInt(0, GRAPH_DATASETS.length - 1)];
  const idxA = randInt(0, ds.categories.length - 1);
  const idxB = (idxA + randInt(1, ds.categories.length - 1)) % ds.categories.length;
  const gKind: GraphQuestionKind = Math.random() < 0.5 ? 'how-many-more' : 'total-two';
  const gq = buildGraphQuestion(ds, gKind, idxA, idxB);
  const dataVisual: K2WorksheetVisual =
    gKind === 'total-two' && gq.catB
      ? {
          kind: 'number-bond',
          whole: null,
          partA: gq.catA.count,
          partB: gq.catB.count,
          unknown: 'whole',
        }
      : {
          kind: 'number-bond',
          whole: gq.catA.count,
          partA: gq.catB?.count ?? 0,
          partB: null,
          unknown: 'partB',
        };
  problems.push({
    id: problems.length + 1,
    prompt: `${ds.title} (${ds.graphType === 'picture' ? '1 symbol = 1' : '1 bar square = 1'}): ${gq.catA.label} has ${gq.catA.count} and ${gq.catB?.label ?? ''} has ${gq.catB?.count ?? 0}. ${
      gKind === 'total-two'
        ? `How many ${ds.itemWord} in all?`
        : `How many more does ${gq.catA.label} have?`
    }`,
    answer: gq.answerLabel,
    stepsSummary:
      gKind === 'total-two'
        ? `Add both parts: ${gq.catA.count} + ${gq.catB?.count ?? 0} = ${gq.answer}.`
        : `Find the missing part between ${gq.catB?.count ?? 0} and ${gq.catA.count}: ${gq.catA.count} − ${gq.catB?.count ?? 0} = ${gq.answer}.`,
    visual: dataVisual,
  });

  return {
    title: 'Add, Subtract Within 20 & Data Bonds',
    subtitle: 'Grade 2 · Unit 1 · 2.OA.A.1, 2.OA.B.2, 2.MD.D.10',
    directions:
      'Use the double 10-frames to make a 10, and complete each number bond to solve missing-part and data comparison problems.',
    columns: 2,
    problems,
  };
}
