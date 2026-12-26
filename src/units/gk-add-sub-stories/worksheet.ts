import type {
  K2WorksheetVisual,
  WorksheetProblem,
  WorksheetSpec,
} from '../../components/worksheet/types.ts';
import { GK_STORY_ITEMS, solveGkAddSub } from '../../math/gkAddSubStories.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function buildGkAddSubStoriesWorksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const usedKeys = new Set<string>();

  // 4 Addition story problems using 10-frame (hideCount: true)
  for (let i = 0; i < 4; i++) {
    let a = 3 + i;
    let b = 2;
    for (let attempt = 0; attempt < 30; attempt++) {
      const candA = randInt(1, 8);
      const candB = randInt(1, Math.min(7, 10 - candA));
      const key = `add-${candA}-${candB}`;
      if (usedKeys.has(key)) continue;
      usedKeys.add(key);
      a = candA;
      b = candB;
      break;
    }
    const item = GK_STORY_ITEMS[i % GK_STORY_ITEMS.length];
    const sol = solveGkAddSub('add', a, b, item.id);
    const visual: K2WorksheetVisual = {
      kind: 'ten-frame',
      frameSize: 10,
      filledA: a,
      filledB: b,
      hideCount: true,
    };
    const addNoun = b === 1 ? item.singular : item.plural;
    const addStems = [
      `${sol.storyPrompt} (${sol.questionEquationText})`,
      `Put both groups together: ${a} + ${b} ${addNoun}. (${sol.questionEquationText})`,
      `Count all ${item.plural}: start with ${a} and add ${b}. (${sol.questionEquationText})`,
      `Find the total ${item.plural} for ${a} and ${b}. (${sol.questionEquationText})`,
    ];
    problems.push({
      id: problems.length + 1,
      prompt: addStems[i % addStems.length],
      answer: String(sol.answer),
      stepsSummary: `Put ${a} and ${b} together on the 10-frame: ${sol.equationText}.`,
      visual,
    });
  }

  // 3 Subtraction story problems using Number Bond (never ten-frame with filledB!)
  for (let i = 0; i < 3; i++) {
    let whole = 7 + i;
    let partA = 3;
    for (let attempt = 0; attempt < 30; attempt++) {
      const candW = randInt(5, 10);
      const candP = randInt(1, candW - 1);
      const key = `sub-${candW}-${candP}`;
      if (usedKeys.has(key)) continue;
      usedKeys.add(key);
      whole = candW;
      partA = candP;
      break;
    }
    const item = GK_STORY_ITEMS[(i + 2) % GK_STORY_ITEMS.length];
    const sol = solveGkAddSub('sub', whole, partA, item.id);
    const visual: K2WorksheetVisual = {
      kind: 'number-bond',
      whole,
      partA,
      partB: null,
      unknown: 'partB',
    };
    const subStems = [
      `${sol.storyPrompt} (${sol.questionEquationText})`,
      `Start with ${whole} ${item.plural} and take away ${partA}. (${sol.questionEquationText})`,
      `Find how many ${item.plural} remain from ${whole} minus ${partA}. (${sol.questionEquationText})`,
    ];
    problems.push({
      id: problems.length + 1,
      prompt: subStems[i % subStems.length],
      answer: String(sol.answer),
      stepsSummary: `Start with ${whole} and take away ${partA} in the number bond: ${sol.equationText}.`,
      visual,
    });
  }

  return {
    title: 'Addition & Subtraction Stories Within 10',
    subtitle: 'Kindergarten · Unit 4 · K.OA.A.1–2',
    directions:
      'Use each 10-frame to put groups together (+) and each number bond to take away (−) within 10.',
    columns: 2,
    problems,
  };
}
