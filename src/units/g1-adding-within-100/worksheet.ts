import type {
  K2WorksheetVisual,
  WorksheetProblem,
  WorksheetSpec,
} from '../../components/worksheet/types.ts';
import {
  formatG1TenOneWord,
  solveAddingWithin100,
  type G1Add100Mode,
} from '../../math/g1AddingWithin100.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function buildG1AddingWithin100Worksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const usedKeys = new Set<string>();

  // 4 Make-a-new-ten & add-within-100 base-ten chart problems (CCSS 1.NBT.C.4: 2-digit + 1-digit or 2-digit + multiple of 10; non-spoiling hideTotal: true)
  for (let i = 0; i < 4; i++) {
    let a = 28;
    let b = 5;
    let mode: G1Add100Mode = 'add-within-100';
    for (let attempt = 0; attempt < 50; attempt++) {
      if (i < 3) {
        // 2-digit + 1-digit (first two bundle 10 ones into a new ten)
        const ca = randInt(14, 88);
        const minB = i < 2 ? Math.max(1, 10 - (ca % 10)) : 1;
        const maxB = Math.min(9, 100 - ca);
        if (minB > maxB) continue;
        const cb = randInt(minB, maxB);
        if (ca + cb > 100) continue;
        const key = `add1d-${ca}+${cb}`;
        if (usedKeys.has(key)) continue;
        usedKeys.add(key);
        a = ca;
        b = cb;
        mode = 'add-within-100';
        break;
      } else {
        // 2-digit + multiple of 10 within 100
        const ca = randInt(14, 79);
        const maxTens = Math.floor((100 - ca) / 10);
        if (maxTens < 1) continue;
        const cb = randInt(1, maxTens) * 10;
        const key = `add10m-${ca}+${cb}`;
        if (usedKeys.has(key)) continue;
        usedKeys.add(key);
        a = ca;
        b = cb;
        mode = 'add-multiple-10';
        break;
      }
    }

    const sol = solveAddingWithin100(mode, a, b);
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
      prompt: `Add ${a} + ${b}. Bundle 10 ones into 1 new ten if needed and write the sum.`,
      answer: String(sol.answer),
      stepsSummary: sol.makesNewTen
        ? `Combine ${formatG1TenOneWord(sol.combinedTensBeforeRegroup, 'ten')} and ${formatG1TenOneWord(
            sol.combinedOnesBeforeRegroup,
            'one'
          )}, bundle 10 ones → 1 ten to get ${sol.answer}.`
        : `Add ${a} + ${b} = ${sol.answer}.`,
      visual,
    });
  }

  // 4 Open-number-line problems for adding/subtracting multiples of 10 & 10 more/less (non-spoiling hideEnd: true)
  const lineSpecs: ReadonlyArray<{ mode: G1Add100Mode }> = [
    { mode: 'add-multiple-10' },
    { mode: 'add-multiple-10' },
    { mode: 'ten-more-less' },
    { mode: 'sub-multiple-10' },
  ];

  for (let idx = 0; idx < lineSpecs.length; idx++) {
    const spec = lineSpecs[idx];
    for (let attempt = 0; attempt < 50; attempt++) {
      let a = 34;
      let b = 20;
      if (spec.mode === 'add-multiple-10') {
        a = randInt(12, 68);
        const maxTens = Math.floor((100 - a) / 10);
        b = randInt(2, Math.max(2, maxTens)) * 10;
      } else if (spec.mode === 'ten-more-less') {
        const isLess = idx % 2 === 0;
        a = isLess ? randInt(24, 96) : randInt(14, 88);
        b = isLess ? -10 : 10;
      } else {
        const aTens = randInt(5, 9);
        const bTens = randInt(2, aTens - 1);
        a = aTens * 10;
        b = bTens * 10;
      }

      const key = `${spec.mode}-${a}-${b}`;
      if (usedKeys.has(key)) continue;
      usedKeys.add(key);

      const sol = solveAddingWithin100(spec.mode, a, b);
      const jumps =
        spec.mode === 'ten-more-less'
          ? [b]
          : spec.mode === 'sub-multiple-10'
            ? Array.from({ length: Math.floor(b / 10) }, () => -10)
            : Array.from({ length: Math.floor(b / 10) }, () => 10);

      const prompt =
        spec.mode === 'ten-more-less'
          ? b < 0
            ? `Find 10 less than ${a} using the open number line (${a} − 10 = ___).`
            : `Find 10 more than ${a} using the open number line (${a} + 10 = ___).`
          : spec.mode === 'sub-multiple-10'
            ? `Subtract multiples of 10 on the number line: ${a} − ${b} = ___`
            : `Add multiples of 10 on the number line: ${a} + ${b} = ___`;

      const visual: K2WorksheetVisual = {
        kind: 'open-number-line',
        min: 0,
        max: 100,
        start: a,
        jumps,
        hideEnd: true,
      };

      problems.push({
        id: problems.length + 1,
        prompt,
        answer: String(sol.answer),
        stepsSummary: sol.equationText,
        visual,
      });
      break;
    }
  }

  return {
    title: 'Adding & Subtracting Within 100',
    subtitle: 'Grade 1 · Unit 5 · 1.NBT.C.4–6',
    directions:
      'Use the base-ten blocks (bundle 10 ones into 1 new ten when needed) and open number lines to add and subtract within 100.',
    columns: 2,
    problems,
  };
}
