import type {
  K2WorksheetVisual,
  WorksheetProblem,
  WorksheetSpec,
} from '../../components/worksheet/types.ts';
import { solveCountForward, solveCounting10 } from '../../math/gkCounting10.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

const FIVE_FRAME_OBJECTS = ['gold stars', 'yellow ducks', 'sun stickers', 'bell counters'] as const;
const TEN_FRAME_OBJECTS = ['red apples', 'blue cubes', 'acorn counters', 'butterfly stickers', 'green beads'] as const;

export function buildGkCounting10Worksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const usedCounts = new Set<string>();
  const shuffledFive = [...FIVE_FRAME_OBJECTS].sort(() => Math.random() - 0.5);
  const shuffledTen = [...TEN_FRAME_OBJECTS].sort(() => Math.random() - 0.5);

  // 2 Five-frame counting problems (1–5)
  for (let i = 0; i < 2; i++) {
    let count = i === 0 ? 3 : 5;
    for (let attempt = 0; attempt < 25; attempt++) {
      const cand = randInt(1, 5);
      const key = `5-${cand}`;
      if (usedCounts.has(key)) continue;
      usedCounts.add(key);
      count = cand;
      break;
    }
    const sol = solveCounting10(count, 'line', 'star', '5-frame');
    const visual: K2WorksheetVisual = {
      kind: 'ten-frame',
      frameSize: 5,
      filledA: count,
      hideCount: true,
    };
    const objLabel = shuffledFive[i % shuffledFive.length];
    problems.push({
      id: problems.length + 1,
      prompt: `Count the ${objLabel} in the 5-frame. Write how many in all.`,
      answer: String(sol.count),
      stepsSummary: `Count each counter one by one from left to right: ${sol.count}.`,
      visual,
    });
  }

  // 3 Ten-frame counting problems (6–10)
  for (let i = 0; i < 3; i++) {
    let count = 6 + i;
    for (let attempt = 0; attempt < 25; attempt++) {
      const cand = randInt(6, 10);
      const key = `10-${cand}`;
      if (usedCounts.has(key)) continue;
      usedCounts.add(key);
      count = cand;
      break;
    }
    const sol = solveCounting10(count, 'array', 'cube', '10-frame');
    const visual: K2WorksheetVisual = {
      kind: 'ten-frame',
      frameSize: 10,
      filledA: count,
      hideCount: true,
    };
    const objLabel = shuffledTen[i % shuffledTen.length];
    problems.push({
      id: problems.length + 1,
      prompt: `Count the ${objLabel} in the 10-frame. Write the number.`,
      answer: String(sol.count),
      stepsSummary: `Top row has 5, plus ${sol.extraOverFive} more makes ${sol.count}.`,
      visual,
    });
  }

  // 2 Count-forward on 0–10 open number line
  for (let i = 0; i < 2; i++) {
    let start = 3 + i * 2;
    let stepCount = 2;
    for (let attempt = 0; attempt < 25; attempt++) {
      const candStart = randInt(2, 7);
      const candSteps = randInt(1, Math.min(3, 10 - candStart));
      const key = `fwd-${candStart}-${candSteps}`;
      if (usedCounts.has(key)) continue;
      usedCounts.add(key);
      start = candStart;
      stepCount = candSteps;
      break;
    }
    const sol = solveCountForward(start, stepCount);
    const jumps = Array.from({ length: stepCount }, () => 1);
    const visual: K2WorksheetVisual = {
      kind: 'open-number-line',
      min: 0,
      max: 10,
      start,
      jumps,
      hideEnd: true,
    };
    problems.push({
      id: problems.length + 1,
      prompt:
        stepCount === 1
          ? `Start at ${start} and count forward 1 step. What number comes next?`
          : `Start at ${start} and count forward ${stepCount} steps. What number do you land on?`,
      answer: String(sol.target),
      stepsSummary: `Count forward from ${start}: ${sol.sequence.join(', ')}.`,
      visual,
    });
  }

  return {
    title: 'Counting & Subitizing 1–10',
    subtitle: 'Kindergarten · Unit 1 · K.CC.A.1–3, K.CC.B.4–5',
    directions:
      'Count the counters in each 5-frame or 10-frame, then count forward on the number line to write each number.',
    columns: 2,
    problems,
  };
}
