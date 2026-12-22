import type { WorksheetProblem, WorksheetSpec } from '../../components/worksheet/types.ts';
import { formatFraction } from '../../math/fractions.ts';
import { solveFairShare, solveWholeTimesFraction } from '../../math/fractionsDivision.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function buildFractionsDivisionWorksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const seenPrompts = new Set<string>();

  const fairShareFallbacks: Array<[number, number]> = [
    [3, 4],
    [5, 3],
    [2, 7],
  ];

  // 3 freshly randomized Fair-Share division problems (a <= 5 so all sandwich bars render accurately)
  for (let i = 0; i < 3; i++) {
    let a = fairShareFallbacks[i][0];
    let b = fairShareFallbacks[i][1];
    let prompt = `Share ${a} sandwiches equally among ${b} people: ${a} ÷ ${b} = ___`;
    for (let attempt = 0; attempt < 50; attempt++) {
      const candA = randInt(2, 5);
      const candB = randInt(2, 8);
      const candPrompt = `Share ${candA} sandwiches equally among ${candB} people: ${candA} ÷ ${candB} = ___`;
      if (candA !== candB && candA % candB !== 0 && !seenPrompts.has(candPrompt)) {
        a = candA;
        b = candB;
        prompt = candPrompt;
        break;
      }
    }
    seenPrompts.add(prompt);
    const sol = solveFairShare(a, b);
    const equivText =
      sol.simplified.num !== sol.rawFraction.num
        ? ` = ${formatFraction(sol.simplified)}`
        : sol.isGreaterThanOne
          ? ` = ${sol.mixedLabel}`
          : '';
    problems.push({
      id: problems.length + 1,
      prompt,
      answer: `${a}/${b}${equivText}`,
      stepsSummary: sol.unitShareLabel,
      visual: {
        kind: 'fractions-division',
        variant: 'fair-share',
        a,
        b,
      },
    });
  }

  const wholeFracFallbacks: Array<[number, number, number]> = [
    [3, 2, 5],
    [4, 1, 3],
    [5, 3, 4],
  ];

  // 3 freshly randomized Whole × Fraction problems
  for (let i = 0; i < 3; i++) {
    let w = wholeFracFallbacks[i][0];
    let n = wholeFracFallbacks[i][1];
    let d = wholeFracFallbacks[i][2];
    let prompt = `Shade ${w} copies of ${n}/${d} to find ${w} × ${n}/${d} = ___`;
    for (let attempt = 0; attempt < 50; attempt++) {
      const candW = randInt(2, 5);
      const candD = randInt(3, 8);
      const candN = randInt(1, candD - 1);
      const candPrompt = `Shade ${candW} copies of ${candN}/${candD} to find ${candW} × ${candN}/${candD} = ___`;
      if (!seenPrompts.has(candPrompt)) {
        w = candW;
        n = candN;
        d = candD;
        prompt = candPrompt;
        break;
      }
    }
    seenPrompts.add(prompt);
    const sol = solveWholeTimesFraction(w, n, d);
    problems.push({
      id: problems.length + 1,
      prompt,
      answer: sol.mixedLabel,
      stepsSummary: sol.unitCopyLabel,
      visual: {
        kind: 'fractions-division',
        variant: 'whole-frac',
        a: w,
        b: n,
        c: d,
      },
    });
  }

  return {
    title: 'Fractions as Division & Whole × Fraction',
    subtitle: 'Unit 2 · Elementary Math · Grade 5 (5.NF.B.3 & 5.NF.B.4)',
    directions: 'Use the segmented fraction bars to shade each fair share (a ÷ b = a/b) or repeated fraction group (w × n/d).',
    columns: 2,
    problems,
  };
}
