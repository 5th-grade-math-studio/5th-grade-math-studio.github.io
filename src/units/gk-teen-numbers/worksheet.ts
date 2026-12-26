import type {
  K2WorksheetVisual,
  WorksheetProblem,
  WorksheetSpec,
} from '../../components/worksheet/types.ts';
import { formatGkOneWord, solveGkTeenNumber } from '../../math/gkTeenNumbers.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function buildGkTeenNumbersWorksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const usedOnes = new Set<number>();

  // 3 Double 10-frame teen composition problems (10 + ones = ___)
  for (let i = 0; i < 3; i++) {
    let ones = 4;
    for (let attempt = 0; attempt < 30; attempt++) {
      const candidate = randInt(1, 9);
      if (!usedOnes.has(candidate)) {
        usedOnes.add(candidate);
        ones = candidate;
        break;
      }
    }
    const sol = solveGkTeenNumber('compose', ones);
    const visual: K2WorksheetVisual = {
      kind: 'ten-frame',
      frameSize: 20,
      filledA: 10,
      filledB: ones,
      hideCount: true,
    };
    const teenStems = [
      `Count 10 and ${formatGkOneWord(ones)} more on the double 10-frame: 10 + ${ones} = ___`,
      `See 10 and ${formatGkOneWord(ones)} on the frames. Write the total: 10 + ${ones} = ___`,
      `Add ${formatGkOneWord(ones)} to the full 10-frame: 10 + ${ones} = ___`,
    ];
    problems.push({
      id: problems.length + 1,
      prompt: teenStems[i % teenStems.length],
      answer: String(sol.answer),
      stepsSummary: `1 full ten (10) and ${formatGkOneWord(ones)} make ${sol.answer}.`,
      visual,
    });
  }

  // 2 Base-ten chart teen composition problems (1 ten and X ones = ___)
  for (let i = 0; i < 2; i++) {
    let ones = 7;
    for (let attempt = 0; attempt < 30; attempt++) {
      const candidate = randInt(1, 9);
      if (!usedOnes.has(candidate)) {
        usedOnes.add(candidate);
        ones = candidate;
        break;
      }
    }
    const sol = solveGkTeenNumber('compose', ones);
    const visual: K2WorksheetVisual = {
      kind: 'base-ten-chart',
      tens: 1,
      ones,
      hideTotal: true,
    };
    problems.push({
      id: problems.length + 1,
      prompt: `Write the teen number for 1 ten and ${formatGkOneWord(ones)}.`,
      answer: String(sol.answer),
      stepsSummary: `1 ten (10) + ${formatGkOneWord(ones)} = ${sol.answer}.`,
      visual,
    });
  }

  // 1 Number-bond decompose teen problem (teen = 10 + ___)
  let missingOnes = 6;
  for (let attempt = 0; attempt < 30; attempt++) {
    const candidate = randInt(1, 9);
    if (!usedOnes.has(candidate)) {
      usedOnes.add(candidate);
      missingOnes = candidate;
      break;
    }
  }
  const missSol = solveGkTeenNumber('missing-ones', missingOnes);
  problems.push({
    id: problems.length + 1,
    prompt: `Break ${missSol.teenNumber} into 10 and some more: ${missSol.teenNumber} = 10 + ___`,
    answer: String(missSol.answer),
    stepsSummary: `${missSol.teenNumber} = 10 + ${missSol.answer}.`,
    visual: {
      kind: 'number-bond',
      whole: missSol.teenNumber,
      partA: 10,
      partB: null,
      unknown: 'partB',
    },
  });

  // 1 Open number line count forward to 20 problem
  const start = randInt(11, 16);
  const step = randInt(2, Math.min(4, 20 - start));
  const cfSol = solveGkTeenNumber('count-forward', Math.max(1, start + step - 10), start, step);
  problems.push({
    id: problems.length + 1,
    prompt: `Start at ${start} and count forward ${formatGkOneWord(step, 'step', 'steps')}. Where do you land?`,
    answer: String(cfSol.answer),
    stepsSummary: cfSol.summary,
    visual: {
      kind: 'open-number-line',
      min: 0,
      max: 20,
      start,
      jumps: [step],
      hideEnd: true,
    },
  });

  return {
    title: 'Teen Numbers (11–19) & Counting to 20',
    subtitle: 'Kindergarten · Unit 6 · K.NBT.A.1, K.CC.A.1–3',
    directions:
      'See each teen number as 10 and some more ones using double 10-frames, base-ten blocks, number bonds, and the 0–20 number line.',
    columns: 2,
    problems,
  };
}
