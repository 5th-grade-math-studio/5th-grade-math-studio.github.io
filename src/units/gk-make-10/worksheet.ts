import type {
  K2WorksheetVisual,
  WorksheetProblem,
  WorksheetSpec,
} from '../../components/worksheet/types.ts';
import { solveGkMake10 } from '../../math/gkMake10.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function buildGkMake10Worksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const usedKeys = new Set<string>();

  // 2 Make-10 ten-frame problems (show partA only, hideCount: true, ask how many more to fill 10)
  for (let i = 0; i < 2; i++) {
    let partA = 6;
    for (let attempt = 0; attempt < 30; attempt++) {
      const candidate = randInt(2, 9);
      const key = `tf-make10-${candidate}`;
      if (!usedKeys.has(key)) {
        usedKeys.add(key);
        partA = candidate;
        break;
      }
    }
    const sol = solveGkMake10('make-10', 10, partA);
    const visual: K2WorksheetVisual = {
      kind: 'ten-frame',
      frameSize: 10,
      filledA: partA,
      hideCount: true,
    };
    problems.push({
      id: problems.length + 1,
      prompt: `Look at the 10-frame. How many more counters make 10? (${partA} + ___ = 10)`,
      answer: String(sol.answer),
      stepsSummary: `${partA} + ${sol.answer} = 10 (${partA} and ${sol.answer} are Friends of 10).`,
      visual,
    });
  }

  // 3 Shake & Spill / Make-10 number-bond problems (unknown: 'partB')
  for (let i = 0; i < 3; i++) {
    let whole = 9;
    let partA = 4;
    for (let attempt = 0; attempt < 40; attempt++) {
      const w = i === 0 ? 10 : randInt(6, 9);
      const p = randInt(1, w - 1);
      const key = `nb-decomp-${w}-${p}`;
      if (!usedKeys.has(key)) {
        usedKeys.add(key);
        whole = w;
        partA = p;
        break;
      }
    }
    const sol = solveGkMake10(whole === 10 ? 'make-10' : 'decompose', whole, partA);
    const visual: K2WorksheetVisual = {
      kind: 'number-bond',
      whole,
      partA,
      partB: null,
      unknown: 'partB',
    };
    const nbStems = [
      `Finish the number bond: ${whole} = ${partA} + ___`,
      `Find the missing part: ${whole} = ${partA} + ___`,
      `Complete the bond for ${whole}: ${partA} + ___ = ${whole}`,
    ];
    problems.push({
      id: problems.length + 1,
      prompt: nbStems[i % nbStems.length],
      answer: String(sol.answer),
      stepsSummary: `${whole} breaks apart into ${partA} and ${sol.answer}.`,
      visual,
    });
  }

  // 1 Fluency within 5 addition problem (5-frame, hideCount: true)
  const addA = randInt(1, 4);
  const addB = randInt(1, 5 - addA);
  const addSol = solveGkMake10('fluency-add', addA + addB, addA);
  problems.push({
    id: problems.length + 1,
    prompt: `Fast fact within 5: ${addA} + ${addB} = ___`,
    answer: String(addSol.answer),
    stepsSummary: `${addA} + ${addB} = ${addSol.answer}.`,
    visual: {
      kind: 'ten-frame',
      frameSize: 5,
      filledA: addA,
      filledB: addB,
      hideCount: true,
    },
  });

  // 1 Fluency within 5 subtraction problem (number-bond, unknown: 'partB')
  const subWhole = randInt(3, 5);
  const subPart = randInt(1, subWhole - 1);
  const subSol = solveGkMake10('fluency-sub', subWhole, subPart);
  problems.push({
    id: problems.length + 1,
    prompt: `Take away within 5: ${subWhole} − ${subPart} = ___`,
    answer: String(subSol.answer),
    stepsSummary: `${subWhole} − ${subPart} = ${subSol.answer}.`,
    visual: {
      kind: 'number-bond',
      whole: subWhole,
      partA: subPart,
      partB: null,
      unknown: 'partB',
    },
  });

  return {
    title: 'Composing & Making 10',
    subtitle: 'Kindergarten · Unit 5 · K.OA.A.3–5',
    directions:
      'Use the 10-frames, 5-frame, and number bonds to make 10, break numbers apart, and solve fast facts within 5.',
    columns: 2,
    problems,
  };
}
