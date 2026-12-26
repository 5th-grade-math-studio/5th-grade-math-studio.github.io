import type {
  K2WorksheetVisual,
  WorksheetProblem,
  WorksheetSpec,
} from '../../components/worksheet/types.ts';
import { applyWorksheetAntiAdjacency } from '../../math/antiAdjacency.ts';
import {
  G1_DATA_DATASETS,
  buildG1DataQuestion,
  solveWithin10,
  type G1DataQuestionKind,
} from '../../math/g1AddSubData.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function buildG1AddSubDataWorksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const usedKeys = new Set<string>();

  // 4 Addition within-10 problems using 10-frame (hideCount: true)
  for (let i = 0; i < 4; i++) {
    let a = 6;
    let b = 4;
    for (let attempt = 0; attempt < 40; attempt++) {
      const candA = randInt(2, 8);
      const candB = randInt(1, Math.min(8, 10 - candA));
      const key = `add-${candA}-${candB}`;
      if (usedKeys.has(key)) continue;
      usedKeys.add(key);
      a = candA;
      b = candB;
      break;
    }
    const sol = solveWithin10('add', a, b);
    const visual: K2WorksheetVisual = {
      kind: 'ten-frame',
      frameSize: 10,
      filledA: a,
      filledB: b,
      hideCount: true,
    };
    const addStems = [
      `Use the 10-frame to add: ${a} + ${b} = ___`,
      `Fill the 10-frame to find ${a} + ${b} = ___`,
      `Count on with the 10-frame: ${a} + ${b} = ___`,
      `Put ${a} and ${b} together on the frame: ${a} + ${b} = ___`,
    ];
    problems.push({
      id: problems.length + 1,
      prompt: addStems[i % addStems.length],
      answer: String(sol.answer),
      stepsSummary: `Start at ${a} on the 10-frame and count on ${b}: ${a} + ${b} = ${sol.answer}.`,
      visual,
    });
  }

  // 2 Subtraction within-10 problems using Number Bond (never ten-frame with filledB!)
  for (let i = 0; i < 2; i++) {
    let whole = 9;
    let partA = 4;
    for (let attempt = 0; attempt < 40; attempt++) {
      const w = randInt(6, 10);
      const p = randInt(2, w - 1);
      const key = `sub-${w}-${p}`;
      if (usedKeys.has(key)) continue;
      usedKeys.add(key);
      whole = w;
      partA = p;
      break;
    }
    const sol = solveWithin10('sub', whole, partA);
    const visual: K2WorksheetVisual = {
      kind: 'number-bond',
      whole,
      partA,
      partB: null,
      unknown: 'partB',
    };
    problems.push({
      id: problems.length + 1,
      prompt: `Complete the number bond to subtract: ${whole} − ${partA} = ___`,
      answer: String(sol.answer),
      stepsSummary: `Start with whole ${whole} and take away part ${partA} to get ${sol.answer}.`,
      visual,
    });
  }

  // 1 3-category data question using Number Bond
  const ds = G1_DATA_DATASETS[randInt(0, G1_DATA_DATASETS.length - 1)];
  const idxA = randInt(0, 2);
  const idxB = (idxA + randInt(1, 2)) % 3;
  const gKind: G1DataQuestionKind = Math.random() < 0.5 ? 'how-many-more' : 'total-two';
  const q = buildG1DataQuestion(ds, gKind, idxA, idxB);
  const catA = q.catA;
  const catB = q.catB ?? ds.categories[1];
  const dataVisual: K2WorksheetVisual =
    gKind === 'total-two'
      ? {
          kind: 'number-bond',
          whole: null,
          partA: catA.count,
          partB: catB.count,
          unknown: 'whole',
        }
      : {
          kind: 'number-bond',
          whole: catA.count,
          partA: catB.count,
          partB: null,
          unknown: 'partB',
        };

  problems.push({
    id: problems.length + 1,
    prompt: `Read the counts. ${ds.title}: ${ds.categories.map((c) => `${c.label} ${c.count}`).join(', ')}. ${
      gKind === 'total-two'
        ? `How many ${catA.label} and ${catB.label} ${ds.itemPlural} in all?`
        : `How many more ${catA.label} than ${catB.label}?`
    }`,
    answer: q.answerLabel,
    stepsSummary:
      gKind === 'total-two'
        ? `Add ${catA.count} + ${catB.count} = ${q.answer}.`
        : `Compare ${catA.count} and ${catB.count}: ${catA.count} − ${catB.count} = ${q.answer}.`,
    visual: dataVisual,
  });

  return {
    title: 'Add, Subtract Within 10 & Class Data',
    subtitle: 'Grade 1 · Unit 1 · 1.OA.C.5–6, 1.MD.C.4',
    directions:
      'Use each 10-frame to add within 10, and complete each number bond to subtract or compare class data.',
    columns: 2,
    problems: applyWorksheetAntiAdjacency(problems),
  };
}
