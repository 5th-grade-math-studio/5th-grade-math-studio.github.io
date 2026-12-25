export type G1Unit3Tab = 'make-ten' | 'take-from-20';
export type G1Within20Op = 'add' | 'sub' | 'missing-addend';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export interface DiagnosticFeedback {
  ok: boolean;
  kind:
    | 'correct'
    | 'invalid'
    | 'double-count-bridge-trap'
    | 'wrong-operation'
    | 'off-by-one'
    | 'wrong';
  message: string;
}

export interface G1Within20Preset {
  id: string;
  label: string;
  op: G1Within20Op;
  a: number;
  b: number;
  note: string;
}

export const G1_WITHIN20_PRESETS: readonly G1Within20Preset[] = [
  {
    id: 'make-ten-8-5',
    label: '8 + 5 (Make a 10)',
    op: 'add',
    a: 8,
    b: 5,
    note: 'Move 2 from 5 to fill the first 10-frame: 10 + 3.',
  },
  {
    id: 'make-ten-9-7',
    label: '9 + 7 (Make a 10)',
    op: 'add',
    a: 9,
    b: 7,
    note: 'Move 1 from 7 to make 10, leaving 6 in the second frame.',
  },
  {
    id: 'make-ten-7-6',
    label: '7 + 6 (Make 10 / Doubles + 1)',
    op: 'add',
    a: 7,
    b: 6,
    note: 'Double 6 is 12 plus 1, or split 6 into 3 + 3 to make 10 + 3.',
  },
  {
    id: 'commutative-4-9',
    label: '4 + 9 (Flip to 9 + 4)',
    op: 'add',
    a: 4,
    b: 9,
    note: 'Use the commutative property: 4 + 9 = 9 + 4, then make 10 + 3.',
  },
  {
    id: 'sub-15-7',
    label: '15 − 7 (Back to 10)',
    op: 'sub',
    a: 15,
    b: 7,
    note: 'Take 5 to land on 10, then take 2 more from 10.',
  },
  {
    id: 'sub-13-5',
    label: '13 − 5 (Back to 10)',
    op: 'sub',
    a: 13,
    b: 5,
    note: 'Take 3 to get back to 10, then take 2 more.',
  },
  {
    id: 'think-add-8-14',
    label: '8 + ? = 14 (Think Addition)',
    op: 'missing-addend',
    a: 8,
    b: 14,
    note: 'Bridge through 10: jump 2 from 8 to 10, then 4 more to 14.',
  },
];

export interface G1MakeTenPlan {
  kind: 'make-ten-add' | 'back-to-ten-sub' | 'count-up-to-ten' | 'doubles-near' | 'direct';
  toTen: number;
  rest: number;
  summary: string;
  guidedHint: string;
}

export interface G1Within20Step {
  stepNumber: number;
  title: string;
  narration: string;
  promptTitle: string;
  promptTip: string;
  revealPartA: boolean;
  revealPartB: boolean;
  revealMakeTen: boolean;
  revealAnswer: boolean;
}

export interface G1Within20Solution {
  op: G1Within20Op;
  a: number;
  b: number;
  answer: number;
  whole: number;
  partA: number;
  partB: number;
  tenFrameA: number;
  tenFrameB: number;
  rekenrekRows: [number, number];
  makeTenPlan: G1MakeTenPlan;
  strategyLabel: string;
  commutativePairNote: string;
  equationText: string;
  questionEquationText: string;
  steps: G1Within20Step[];
}

export function formatG1Within20Word(count: number, singular = 'bead', plural = 'beads'): string {
  return count === 1 ? `1 ${singular}` : `${count} ${plural}`;
}

export function validateG1Within20(op: G1Within20Op, a: number, b: number): ValidationResult {
  if (!Number.isInteger(a) || !Number.isInteger(b)) {
    return { valid: false, error: 'Enter whole numbers between 0 and 20.' };
  }
  if (a < 0 || a > 20 || b < 0 || b > 20) {
    return { valid: false, error: 'Keep both numbers between 0 and 20.' };
  }
  if (op === 'add' && a + b > 20) {
    return { valid: false, error: 'Keep the sum within 20 (a + b ≤ 20).' };
  }
  if (op === 'sub' && a < b) {
    return { valid: false, error: 'For subtraction, the starting whole must be greater than or equal to the number taken away.' };
  }
  if (op === 'missing-addend' && b < a) {
    return { valid: false, error: 'The target total must be greater than or equal to the starting addend.' };
  }
  return { valid: true };
}

export function splitG1RekenrekRows(total: number): [number, number] {
  const clamped = Math.max(0, Math.min(20, Math.round(total)));
  const row1 = Math.min(10, clamped);
  const row2 = Math.max(0, clamped - 10);
  return [row1, row2];
}

export function solveG1Within20(op: G1Within20Op, a: number, b: number): G1Within20Solution {
  const check = validateG1Within20(op, a, b);
  if (!check.valid) {
    throw new Error(check.error ?? 'Invalid within-20 inputs.');
  }

  if (op === 'add') {
    const answer = a + b;
    const larger = Math.max(a, b);
    const smaller = Math.min(a, b);
    const flipped = a < b;
    const commutativePairNote =
      a === b
        ? `${a} + ${b} has two equal addends.`
        : `${a} + ${b} = ${b} + ${a} (commutative property: order does not change the sum).`;

    let makeTenPlan: G1MakeTenPlan;
    let strategyLabel = 'Count On';

    if (larger < 10 && a + b > 10 && !(a === b)) {
      const toTen = 10 - larger;
      const rest = smaller - toTen;
      makeTenPlan = {
        kind: 'make-ten-add',
        toTen,
        rest,
        summary: flipped
          ? `Flip ${a} + ${b} to ${b} + ${a}. Move ${toTen} from ${smaller} to make 10 (${larger} + ${toTen} = 10), then 10 + ${rest} = ${answer}.`
          : `Split ${smaller} into ${toTen} + ${rest}. Fill 10 (${larger} + ${toTen} = 10), then 10 + ${rest} = ${answer}.`,
        guidedHint: flipped
          ? `Start with the larger addend ${larger}. Split ${smaller} into ${toTen} + ${rest} to make 10 first, then add ${rest} more.`
          : `Split ${smaller} into ${toTen} + ${rest} so ${larger} + ${toTen} fills the first 10-frame, then count ${rest} more.`,
      };
      strategyLabel = flipped ? 'Flip & Make a 10' : 'Make a 10';
    } else if (a > 0 && a === b) {
      makeTenPlan = {
        kind: 'doubles-near',
        toTen: a,
        rest: 0,
        summary: `Double ${a}: ${a} beads on the top row and ${b} beads on the bottom row make ${answer}.`,
        guidedHint: `Use doubles: match ${a} on the top row with ${b} on the bottom row.`,
      };
      strategyLabel = 'Doubles';
    } else {
      makeTenPlan = {
        kind: 'direct',
        toTen: 0,
        rest: smaller,
        summary: `Start at ${larger} and count on ${formatG1Within20Word(smaller, 'step', 'steps')} to reach ${answer}.`,
        guidedHint: `Start at ${larger} and count on ${formatG1Within20Word(smaller, 'step', 'steps')}.`,
      };
    }

    const rekenrekRows: [number, number] =
      a <= 10 && b <= 10 ? [a, b] : splitG1RekenrekRows(answer);

    const steps: G1Within20Step[] = [
      {
        stepNumber: 1,
        title: `Show ${a} on the model`,
        narration: `Start with ${formatG1Within20Word(a, 'counter', 'counters')} on the double 10-frame and rekenrek.`,
        promptTitle: `Step 1: Start with ${a}`,
        promptTip: 'See how close the first addend is to 10.',
        revealPartA: true,
        revealPartB: false,
        revealMakeTen: false,
        revealAnswer: false,
      },
      {
        stepNumber: 2,
        title: `Bring in ${b} more`,
        narration: `Add ${formatG1Within20Word(b, 'counter', 'counters')} to model ${a} + ${b}.`,
        promptTitle: `Step 2: Add ${b} more`,
        promptTip: makeTenPlan.guidedHint,
        revealPartA: true,
        revealPartB: true,
        revealMakeTen: false,
        revealAnswer: false,
      },
      {
        stepNumber: 3,
        title: strategyLabel,
        narration: makeTenPlan.summary,
        promptTitle: `Step 3: Use ${strategyLabel}`,
        promptTip: makeTenPlan.guidedHint,
        revealPartA: true,
        revealPartB: true,
        revealMakeTen: true,
        revealAnswer: false,
      },
      {
        stepNumber: 4,
        title: 'Find the total within 20',
        narration: `${a} + ${b} = ${answer}. (${commutativePairNote})`,
        promptTitle: `Step 4: Solve ${a} + ${b} = ?`,
        promptTip: 'Count the full 10 first if you made 10, then add the extra ones.',
        revealPartA: true,
        revealPartB: true,
        revealMakeTen: true,
        revealAnswer: true,
      },
    ];

    return {
      op,
      a,
      b,
      answer,
      whole: answer,
      partA: a,
      partB: b,
      tenFrameA: a,
      tenFrameB: b,
      rekenrekRows,
      makeTenPlan,
      strategyLabel,
      commutativePairNote,
      equationText: `${a} + ${b} = ${answer}`,
      questionEquationText: `${a} + ${b} = ?`,
      steps,
    };
  }

  if (op === 'sub') {
    const answer = a - b;
    let makeTenPlan: G1MakeTenPlan;
    let strategyLabel = 'Take Away';

    if (a > 10 && answer < 10 && b > 0) {
      const toTen = a - 10;
      const rest = b - toTen;
      makeTenPlan = {
        kind: 'back-to-ten-sub',
        toTen,
        rest,
        summary: `Split ${b} into ${toTen} + ${rest}. Take ${toTen} from ${a} to land on 10, then take ${rest} more from 10 to get ${answer}.`,
        guidedHint: `Take ${toTen} from ${a} to land on 10, then take the remaining ${rest} away from 10.`,
      };
      strategyLabel = 'Get Back to 10';
    } else {
      makeTenPlan = {
        kind: 'direct',
        toTen: 0,
        rest: b,
        summary: `Start with ${a} and take away ${b} to leave ${answer}.`,
        guidedHint: `Start at ${a} and take away ${b}. Count how many stay.`,
      };
    }

    const commutativePairNote = `Related addition facts: ${answer} + ${b} = ${a} and ${b} + ${answer} = ${a}.`;

    const steps: G1Within20Step[] = [
      {
        stepNumber: 1,
        title: `Start with ${a}`,
        narration: `Place ${formatG1Within20Word(a, 'counter', 'counters')} across the double 10-frame.`,
        promptTitle: `Step 1: Start at ${a}`,
        promptTip: 'Notice 1 full 10-frame plus the extra ones when starting above 10.',
        revealPartA: true,
        revealPartB: false,
        revealMakeTen: false,
        revealAnswer: false,
      },
      {
        stepNumber: 2,
        title: `Plan taking away ${b}`,
        narration: makeTenPlan.summary,
        promptTitle: `Step 2: Take away ${b} using ${strategyLabel}`,
        promptTip: makeTenPlan.guidedHint,
        revealPartA: true,
        revealPartB: true,
        revealMakeTen: true,
        revealAnswer: false,
      },
      {
        stepNumber: 3,
        title: 'Check the related addition fact',
        narration: `Think addition: ${b} plus the leftover part equals ${a}.`,
        promptTitle: `Step 3: Check what adds with ${b} to make ${a}`,
        promptTip: 'Subtraction and addition undo each other!',
        revealPartA: true,
        revealPartB: true,
        revealMakeTen: true,
        revealAnswer: false,
      },
      {
        stepNumber: 4,
        title: 'State the difference',
        narration: `${a} − ${b} = ${answer}. ${commutativePairNote}`,
        promptTitle: `Step 4: Solve ${a} − ${b} = ?`,
        promptTip: 'Count the uncrossed counters remaining.',
        revealPartA: true,
        revealPartB: true,
        revealMakeTen: true,
        revealAnswer: true,
      },
    ];

    return {
      op,
      a,
      b,
      answer,
      whole: a,
      partA: answer,
      partB: b,
      tenFrameA: answer,
      tenFrameB: b,
      rekenrekRows: splitG1RekenrekRows(answer),
      makeTenPlan,
      strategyLabel,
      commutativePairNote,
      equationText: `${a} − ${b} = ${answer}`,
      questionEquationText: `${a} − ${b} = ?`,
      steps,
    };
  }

  // missing-addend: a + ? = b
  const answer = b - a;
  let makeTenPlan: G1MakeTenPlan;
  let strategyLabel = 'Think Addition';

  if (a < 10 && b > 10) {
    const toTen = 10 - a;
    const rest = b - 10;
    makeTenPlan = {
      kind: 'count-up-to-ten',
      toTen,
      rest,
      summary: `Start at ${a}. Jump ${toTen} to make 10, then jump ${rest} more to reach ${b}: ${toTen} + ${rest} = ${answer}.`,
      guidedHint: `Jump ${toTen} from ${a} to reach 10, then jump ${rest} more to ${b}. Add both jumps together.`,
    };
    strategyLabel = 'Bridge Through 10';
  } else {
    makeTenPlan = {
      kind: 'direct',
      toTen: 0,
      rest: answer,
      summary: `Start at ${a} and count on ${answer} to reach ${b}.`,
      guidedHint: `Start at ${a} and count forward until you land on ${b}.`,
    };
  }

  const commutativePairNote = `${a} + ${answer} = ${b} and ${answer} + ${a} = ${b}.`;
  const rekenrekRows: [number, number] =
    a <= 10 && answer <= 10 ? [a, answer] : splitG1RekenrekRows(b);

  const steps: G1Within20Step[] = [
    {
      stepNumber: 1,
      title: `Start at ${a}`,
      narration: `You already have ${formatG1Within20Word(a, 'counter', 'counters')} toward ${b}.`,
      promptTitle: `Step 1: Start with ${a}`,
      promptTip: `Goal total is ${b}.`,
      revealPartA: true,
      revealPartB: false,
      revealMakeTen: false,
      revealAnswer: false,
    },
    {
      stepNumber: 2,
      title: strategyLabel,
      narration: makeTenPlan.summary,
      promptTitle: `Step 2: Bridge from ${a} to ${b}`,
      promptTip: makeTenPlan.guidedHint,
      revealPartA: true,
      revealPartB: false,
      revealMakeTen: true,
      revealAnswer: false,
    },
    {
      stepNumber: 3,
      title: 'Combine the jumps',
      narration: `Put the missing counters together to reach ${b}.`,
      promptTitle: `Step 3: Solve ${a} + ? = ${b}`,
      promptTip: 'Think addition: what number fills the space to reach the goal?',
      revealPartA: true,
      revealPartB: true,
      revealMakeTen: true,
      revealAnswer: false,
    },
    {
      stepNumber: 4,
      title: 'Check the equation',
      narration: `${a} + ${answer} = ${b}. (${commutativePairNote})`,
      promptTitle: `Step 4: Confirm ${a} + ? = ${b}`,
      promptTip: 'Add both parts to verify they reach the whole.',
      revealPartA: true,
      revealPartB: true,
      revealMakeTen: true,
      revealAnswer: true,
    },
  ];

  return {
    op,
    a,
    b,
    answer,
    whole: b,
    partA: a,
    partB: answer,
    tenFrameA: a,
    tenFrameB: answer,
    rekenrekRows,
    makeTenPlan,
    strategyLabel,
    commutativePairNote,
    equationText: `${a} + ${answer} = ${b}`,
    questionEquationText: `${a} + ? = ${b}`,
    steps,
  };
}

export function getG1Within20Feedback(raw: string, sol: G1Within20Solution): DiagnosticFeedback {
  const trimmed = raw.trim();
  if (!trimmed || !/^-?\d+$/.test(trimmed)) {
    return { ok: false, kind: 'invalid', message: 'Enter a whole number.' };
  }
  const guess = Number.parseInt(trimmed, 10);
  if (guess === sol.answer) {
    return { ok: true, kind: 'correct', message: `Awesome! ${sol.equationText}.` };
  }

  if (sol.op === 'add') {
    if (sol.a !== sol.b && guess === Math.abs(sol.a - sol.b)) {
      return {
        ok: false,
        kind: 'wrong-operation',
        message: 'Check the + sign! Combine both addends instead of subtracting.',
      };
    }
    const smaller = Math.min(sol.a, sol.b);
    if (sol.makeTenPlan.kind === 'make-ten-add' && guess === 10 + smaller) {
      return {
        ok: false,
        kind: 'double-count-bridge-trap',
        message: `You already moved ${sol.makeTenPlan.toTen} from ${smaller} to make 10! Do not count those ${sol.makeTenPlan.toTen} again past 10.`,
      };
    }
    if (Math.abs(guess - sol.answer) === 1) {
      return {
        ok: false,
        kind: 'off-by-one',
        message: 'So close — off by 1! Check if you counted the starting number itself.',
      };
    }
    return {
      ok: false,
      kind: 'wrong',
      message: sol.makeTenPlan.guidedHint,
    };
  }

  if (sol.op === 'sub') {
    if (sol.b > 0 && guess === sol.a + sol.b) {
      return {
        ok: false,
        kind: 'wrong-operation',
        message: 'Watch the minus sign (−)! Take away instead of adding.',
      };
    }
    const onesA = sol.a % 10;
    const onesB = sol.b % 10;
    if (sol.a > 10 && onesB > onesA && guess === 10 + (onesB - onesA)) {
      return {
        ok: false,
        kind: 'double-count-bridge-trap',
        message: 'Careful not to flip the ones digits! Jump back to 10 first, then subtract the remaining part from 10.',
      };
    }
    if (Math.abs(guess - sol.answer) === 1) {
      return {
        ok: false,
        kind: 'off-by-one',
        message: 'Off by 1! Recount the counters left after taking away.',
      };
    }
    return {
      ok: false,
      kind: 'wrong',
      message: sol.makeTenPlan.guidedHint,
    };
  }

  // missing-addend: a + ? = b
  if (guess === sol.a + sol.b) {
    return {
      ok: false,
      kind: 'wrong-operation',
      message: `${sol.b} is already the total! Find the missing addend that pairs with ${sol.a}.`,
    };
  }
  if (sol.makeTenPlan.kind === 'count-up-to-ten' && guess === sol.b - 10) {
    return {
      ok: false,
      kind: 'double-count-bridge-trap',
      message: `You counted from 10 to ${sol.b}, but remember to also include the jump from ${sol.a} up to 10!`,
    };
  }
  if (Math.abs(guess - sol.answer) === 1) {
    return {
      ok: false,
      kind: 'off-by-one',
      message: 'Off by 1! Count the jumps from the starting number up to the total.',
    };
  }
  return {
    ok: false,
    kind: 'wrong',
    message: sol.makeTenPlan.guidedHint,
  };
}

export interface G1Unit3SprintProblem {
  kind: 'within-20';
  key: string;
  tab: G1Unit3Tab;
  solution: G1Within20Solution;
  prompt: string;
  answer: string;
}

export function getG1Unit3SprintKey(p: G1Unit3SprintProblem): string {
  return p.key;
}

function pickInt(min: number, max: number, rng: () => number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function generateG1Unit3SprintProblem(
  filter: 'all' | G1Unit3Tab = 'all',
  rng: () => number = Math.random,
  prevKey?: string
): G1Unit3SprintProblem {
  for (let attempt = 0; attempt < 30; attempt++) {
    const useTakeFrom20 =
      filter === 'take-from-20' || (filter === 'all' && rng() < 0.5);

    let op: G1Within20Op;
    let a: number;
    let b: number;
    let tab: G1Unit3Tab;

    if (useTakeFrom20) {
      tab = 'take-from-20';
      op = rng() < 0.65 ? 'sub' : 'missing-addend';
      if (op === 'sub') {
        a = pickInt(11, 20, rng);
        b = pickInt(2, Math.min(9, a - 1), rng);
      } else {
        a = pickInt(4, 9, rng);
        b = pickInt(Math.max(11, a + 2), 19, rng);
      }
    } else {
      tab = 'make-ten';
      op = 'add';
      a = pickInt(4, 9, rng);
      b = pickInt(Math.max(3, 11 - a), Math.min(9, 20 - a), rng);
    }

    const sol = solveG1Within20(op, a, b);
    const key = `g1-u3-${op}-${a}-${b}`;
    if (key === prevKey && attempt < 25) continue;
    return {
      kind: 'within-20',
      key,
      tab,
      solution: sol,
      prompt: `Solve: ${sol.questionEquationText}`,
      answer: String(sol.answer),
    };
  }

  const fallback = solveG1Within20('add', 8, 5);
  return {
    kind: 'within-20',
    key: 'g1-u3-add-8-5-fallback',
    tab: 'make-ten',
    solution: fallback,
    prompt: `Solve: ${fallback.questionEquationText}`,
    answer: String(fallback.answer),
  };
}
