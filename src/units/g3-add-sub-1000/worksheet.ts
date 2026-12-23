import type { WorksheetProblem, WorksheetSpec } from '../../components/worksheet/types.ts';
import {
  roundWithin1000,
  solveAddWithin1000,
  solveSubtractWithin1000,
} from '../../math/g3AddSub1000.ts';

function pickRandom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length) % items.length];
}

const ROUND_10_POOL = [467, 284, 745, 518, 632, 395, 814, 125];
const ROUND_100_POOL = [467, 350, 639, 964, 248, 850, 724, 581];

const ADD_POOL_A: Array<[number, number]> = [
  [348, 276],
  [425, 193],
  [279, 468],
  [534, 287],
  [395, 418],
];

const ADD_POOL_B: Array<[number, number]> = [
  [608, 295],
  [455, 545],
  [186, 654],
  [749, 251],
  [989, 11],
];

const SUB_REGULAR_POOL: Array<[number, number]> = [
  [642, 287],
  [814, 359],
  [721, 389],
  [536, 178],
  [912, 465],
];

const SUB_ACROSS_ZERO_POOL: Array<[number, number]> = [
  [500, 264],
  [703, 348],
  [1000, 437],
  [800, 356],
  [904, 478],
  [1000, 625],
];

export function buildG3AddSub1000Worksheet(): WorksheetSpec {
  const n10 = pickRandom(ROUND_10_POOL);
  const r10 = roundWithin1000(n10, 10);

  let n100 = pickRandom(ROUND_100_POOL);
  if (n100 === n10) {
    n100 = ROUND_100_POOL[(ROUND_100_POOL.indexOf(n100) + 1) % ROUND_100_POOL.length];
  }
  const r100 = roundWithin1000(n100, 100);

  const [addA1, addB1] = pickRandom(ADD_POOL_A);
  const addSol1 = solveAddWithin1000(addA1, addB1);

  const [addA2, addB2] = pickRandom(ADD_POOL_B);
  const addSol2 = solveAddWithin1000(addA2, addB2);

  const [subA1, subB1] = pickRandom(SUB_REGULAR_POOL);
  const subSol1 = solveSubtractWithin1000(subA1, subB1);

  const [subA2, subB2] = pickRandom(SUB_ACROSS_ZERO_POOL);
  const subSol2 = solveSubtractWithin1000(subA2, subB2);

  const problems: WorksheetProblem[] = [
    {
      id: 1,
      prompt: `Round ${n10} to the nearest 10. Plot it on the number line.`,
      answer: String(r10.rounded),
      stepsSummary: r10.explanation,
      visual: {
        kind: 'g3-add-sub-1000',
        variant: 'round-10',
        a: n10,
        lower: String(r10.lower),
        mid: String(r10.midpoint),
        upper: String(r10.upper),
      },
    },
    {
      id: 2,
      prompt: `Round ${n100} to the nearest 100. Plot it on the number line.`,
      answer: String(r100.rounded),
      stepsSummary: r100.explanation,
      visual: {
        kind: 'g3-add-sub-1000',
        variant: 'round-100',
        a: n100,
        lower: String(r100.lower),
        mid: String(r100.midpoint),
        upper: String(r100.upper),
      },
    },
    {
      id: 3,
      prompt: `Add vertically with place-value regrouping: ${addA1} + ${addB1}`,
      answer: String(addSol1.sum),
      stepsSummary: addSol1.steps.map((s) => s.narration).join(' '),
      visual: {
        kind: 'g3-add-sub-1000',
        variant: 'add',
        a: addA1,
        b: addB1,
      },
    },
    {
      id: 4,
      prompt: `Add vertically within 1,000: ${addA2} + ${addB2}`,
      answer: addSol2.sum.toLocaleString('en-US'),
      stepsSummary: addSol2.steps.map((s) => s.narration).join(' '),
      visual: {
        kind: 'g3-add-sub-1000',
        variant: 'add',
        a: addA2,
        b: addB2,
      },
    },
    {
      id: 5,
      prompt: `Subtract vertically using regrouping: ${subA1} − ${subB1}`,
      answer: String(subSol1.difference),
      stepsSummary: subSol1.steps.map((s) => s.narration).join(' '),
      visual: {
        kind: 'g3-add-sub-1000',
        variant: 'sub',
        a: subA1,
        b: subB1,
      },
    },
    {
      id: 6,
      prompt: `Subtract across zeros carefully: ${subA2.toLocaleString('en-US')} − ${subB2}`,
      answer: String(subSol2.difference),
      stepsSummary: subSol2.steps.map((s) => s.narration).join(' '),
      visual: {
        kind: 'g3-add-sub-1000',
        variant: 'sub',
        a: subA2,
        b: subB2,
      },
    },
  ];

  return {
    title: 'Rounding, Addition & Subtraction Within 1,000',
    subtitle: 'Grade 3 · Unit 3 · 3.NBT.A.1–2',
    directions:
      'Use benchmark number lines to round to the nearest 10 or 100. For addition and subtraction, work right to left (Ones → Tens → Hundreds) and show every carry or regroup across zeros.',
    columns: 2,
    problems,
  };
}
