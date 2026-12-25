import type {
  K2WorksheetVisual,
  WorksheetProblem,
  WorksheetSpec,
} from '../../components/worksheet/types.ts';
import { solveCompareNumbers } from '../../math/gkCompareNumbers.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

const COMPARE_OBJECTS = ['bears', 'cubes', 'apples', 'stars', 'shells'] as const;

export function buildGkCompareNumbersWorksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const usedKeys = new Set<string>();
  const shuffledObjs = [...COMPARE_OBJECTS].sort(() => Math.random() - 0.5);

  // 4 Ten-frame compare problems (K.CC.C.6)
  for (let i = 0; i < 4; i++) {
    let a = 4 + i;
    let b = 5;
    for (let attempt = 0; attempt < 30; attempt++) {
      const candA = randInt(2, 9);
      const candB = i === 3 ? candA : randInt(2, 9);
      const key = `tf-${candA}-${candB}`;
      if (usedKeys.has(key)) continue;
      usedKeys.add(key);
      a = candA;
      b = candB;
      break;
    }
    const sol = solveCompareNumbers(a, b);
    const obj = shuffledObjs[i % shuffledObjs.length];
    const visual: K2WorksheetVisual = {
      kind: 'ten-frame',
      frameSize: 10,
      filledA: a,
      hideCount: true,
    };
    const answerLabel =
      sol.relation === 'more' ? 'More' : sol.relation === 'fewer' ? 'Fewer' : 'Same';
    problems.push({
      id: problems.length + 1,
      prompt: `Count the ${obj} in the 10-frame. Does the 10-frame have MORE, FEWER, or the SAME as ${b}?`,
      answer: answerLabel,
      stepsSummary: `The 10-frame has ${a}, and ${a} is ${
        sol.relation === 'same' ? `the same as ${b}` : `${sol.relation} than ${b}`
      }.`,
      visual,
    });
  }

  // 3 Numeral comparisons on 0–10 open number line (K.CC.C.7)
  for (let i = 0; i < 3; i++) {
    let a = 3 + i * 2;
    let b = 8 - i;
    for (let attempt = 0; attempt < 30; attempt++) {
      const candA = randInt(1, 9);
      const candB = randInt(1, 10);
      if (candA === candB && i < 2) continue;
      const key = `num-${candA}-${candB}`;
      if (usedKeys.has(key)) continue;
      usedKeys.add(key);
      a = candA;
      b = candB;
      break;
    }
    const sol = solveCompareNumbers(a, b);
    const askGreater = i === 0 && a !== b;
    const minVal = Math.min(a, b);
    const maxVal = Math.max(a, b);
    const visual: K2WorksheetVisual = askGreater
      ? {
          kind: 'open-number-line',
          min: 0,
          max: 10,
          start: minVal,
          jumps: maxVal > minVal ? [maxVal - minVal] : [],
          hideEnd: true,
        }
      : {
          kind: 'k2-compare',
          variant: 'number-line',
          valueA: a,
          valueB: b,
          hideComparison: true,
        };

    if (askGreater) {
      problems.push({
        id: problems.length + 1,
        prompt: `Compare ${a} and ${b} on the 0–10 line. Start at ${minVal} and jump +${maxVal - minVal}. Which number is greater?`,
        answer: String(maxVal),
        stepsSummary: `${maxVal} is farther right on the number line than ${minVal}, so ${maxVal} is greater.`,
        visual,
      });
    } else {
      problems.push({
        id: problems.length + 1,
        prompt: `Compare the numbers ${a} and ${b}. Write >, <, or =.`,
        answer: sol.symbol,
        stepsSummary: `${a} ${sol.symbol} ${b} because ${
          sol.relation === 'same'
            ? 'both numbers name the same spot'
            : sol.relation === 'more'
              ? `${a} is farther right than ${b}`
              : `${a} is closer to 0 than ${b}`
        }.`,
        visual,
      });
    }
  }

  return {
    title: 'Comparing Groups & Numbers 1–10',
    subtitle: 'Kindergarten · Unit 2 · K.CC.C.6–7',
    directions:
      'Count the counters in each 10-frame to compare More, Fewer, or Same. Use the 0–10 number line to compare numerals.',
    columns: 2,
    problems,
  };
}
