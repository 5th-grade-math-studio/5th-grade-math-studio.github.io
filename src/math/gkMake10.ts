export type GkUnit5Tab = 'make-10' | 'fluency-5';
export type GkMake10Op = 'make-10' | 'decompose' | 'fluency-add' | 'fluency-sub';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export interface DiagnosticFeedback {
  ok: boolean;
  kind:
    | 'correct'
    | 'invalid'
    | 'wrong-operation'
    | 'part-whole-confusion'
    | 'off-by-one'
    | 'wrong';
  message: string;
}

export interface GkMake10Preset {
  id: string;
  label: string;
  op: GkMake10Op;
  whole: number;
  partA: number;
  note: string;
}

export const GK_MAKE10_PRESETS: readonly GkMake10Preset[] = [
  {
    id: 'make10-6',
    label: '6 + ? = 10',
    op: 'make-10',
    whole: 10,
    partA: 6,
    note: '6 amber counters and 4 open spots fill the 10-frame.',
  },
  {
    id: 'make10-7',
    label: '7 + ? = 10',
    op: 'make-10',
    whole: 10,
    partA: 7,
    note: '7 and 3 are Friends of 10.',
  },
  {
    id: 'make10-5',
    label: '5 + ? = 10',
    op: 'make-10',
    whole: 10,
    partA: 5,
    note: 'Top row full (5) + bottom row full (5) = 10.',
  },
  {
    id: 'shake-8-5',
    label: 'Shake & Spill 8 (5 + 3)',
    op: 'decompose',
    whole: 8,
    partA: 5,
    note: 'Break 8 counters into 5 amber and 3 rose counters.',
  },
  {
    id: 'shake-9-4',
    label: 'Shake & Spill 9 (4 + 5)',
    op: 'decompose',
    whole: 9,
    partA: 4,
    note: 'Break 9 counters into 4 amber and 5 rose counters.',
  },
  {
    id: 'fluency-3-2',
    label: '3 + 2 = 5',
    op: 'fluency-add',
    whole: 5,
    partA: 3,
    note: '5-frame is full: 3 amber + 2 rose = 5.',
  },
  {
    id: 'fluency-4-1',
    label: '4 + 1 = 5',
    op: 'fluency-add',
    whole: 5,
    partA: 4,
    note: '4 counters and 1 more makes 5.',
  },
  {
    id: 'fluency-sub-5-2',
    label: '5 − 2 = 3',
    op: 'fluency-sub',
    whole: 5,
    partA: 2,
    note: 'Start with 5 and take away 2 to leave 3.',
  },
];

export interface GkMake10Step {
  stepNumber: number;
  title: string;
  narration: string;
  promptTitle: string;
  promptTip: string;
  revealPartA: boolean;
  revealPartB: boolean;
  revealAnswer: boolean;
}

export interface GkMake10Solution {
  op: GkMake10Op;
  whole: number;
  partA: number;
  partB: number;
  answer: number;
  frameSize: 5 | 10;
  equationText: string;
  questionEquationText: string;
  pairSummary: string;
  guidedHint: string;
  steps: GkMake10Step[];
}

export function formatGkCounterWord(count: number, singular = 'counter', plural = 'counters'): string {
  return count === 1 ? `1 ${singular}` : `${count} ${plural}`;
}

export function validateGkMake10(op: GkMake10Op, whole: number, partA: number): ValidationResult {
  if (!Number.isInteger(whole) || !Number.isInteger(partA)) {
    return { valid: false, error: 'Use whole numbers only.' };
  }
  if (op === 'make-10') {
    if (whole !== 10) {
      return { valid: false, error: 'Making 10 always uses a whole of 10.' };
    }
    if (partA < 0 || partA > 10) {
      return { valid: false, error: 'Keep the starting part between 0 and 10.' };
    }
    return { valid: true };
  }
  if (op === 'decompose') {
    if (whole < 1 || whole > 10) {
      return { valid: false, error: 'Choose a whole from 1 to 10 to break apart.' };
    }
    if (partA < 0 || partA > whole) {
      return { valid: false, error: `Keep the first part between 0 and ${whole}.` };
    }
    return { valid: true };
  }
  // fluency-add or fluency-sub within 5
  if (whole < 0 || whole > 5) {
    return { valid: false, error: 'Fluency within 5 keeps the whole between 0 and 5.' };
  }
  if (partA < 0 || partA > whole) {
    return { valid: false, error: `Keep the part between 0 and ${whole}.` };
  }
  return { valid: true };
}

export function solveGkMake10(op: GkMake10Op, whole: number, partA: number): GkMake10Solution {
  const check = validateGkMake10(op, whole, partA);
  if (!check.valid) {
    throw new Error(check.error ?? 'Invalid Make 10 inputs.');
  }

  const partB = whole - partA;

  if (op === 'make-10') {
    const answer = partB;
    const equationText = `${partA} + ${partB} = 10`;
    const questionEquationText = `${partA} + ? = 10`;
    const pairSummary = `${partA} and ${partB} make 10!`;
    const guidedHint = `Count the empty boxes in the 10-frame after ${partA} to see how many make 10.`;

    const steps: GkMake10Step[] = [
      {
        stepNumber: 1,
        title: `Show ${partA} on the 10-frame`,
        narration: `Place ${formatGkCounterWord(partA)} on the 10-frame.`,
        promptTitle: `Step 1: Start with ${partA}`,
        promptTip: 'A full 10-frame holds 10 counters (5 on top, 5 on bottom).',
        revealPartA: true,
        revealPartB: false,
        revealAnswer: false,
      },
      {
        stepNumber: 2,
        title: 'Look at the open spaces',
        narration: `Count the empty spots left in the 10-frame to fill all 10.`,
        promptTitle: 'Step 2: Count empty spots to 10',
        promptTip: guidedHint,
        revealPartA: true,
        revealPartB: true,
        revealAnswer: false,
      },
      {
        stepNumber: 3,
        title: 'Name the Friend of 10',
        narration: `${partA} + ${partB} = 10. ${partA} and ${partB} are Friends of 10!`,
        promptTitle: `Step 3: Complete ${partA} + ? = 10`,
        promptTip: 'Check both parts in the number bond add up to 10.',
        revealPartA: true,
        revealPartB: true,
        revealAnswer: true,
      },
    ];

    return {
      op,
      whole: 10,
      partA,
      partB,
      answer,
      frameSize: 10,
      equationText,
      questionEquationText,
      pairSummary,
      guidedHint,
      steps,
    };
  }

  if (op === 'decompose') {
    const answer = partB;
    const equationText = `${whole} = ${partA} + ${partB}`;
    const questionEquationText = `${whole} = ${partA} + ?`;
    const pairSummary = `${whole} breaks apart into ${partA} and ${partB}.`;
    const guidedHint = `Start with ${whole} counters total. ${partA} are amber, so count how many more reach ${whole}.`;

    const steps: GkMake10Step[] = [
      {
        stepNumber: 1,
        title: `Spill ${whole} counters`,
        narration: `Shake and spill ${formatGkCounterWord(whole)} into the 10-frame.`,
        promptTitle: `Step 1: Start with ${whole} total`,
        promptTip: `The whole in the number bond is ${whole}.`,
        revealPartA: false,
        revealPartB: false,
        revealAnswer: false,
      },
      {
        stepNumber: 2,
        title: `Sort ${partA} amber counters`,
        narration: `We see ${formatGkCounterWord(partA, 'amber counter', 'amber counters')}. How many rose counters finish ${whole}?`,
        promptTitle: `Step 2: See part ${partA}`,
        promptTip: guidedHint,
        revealPartA: true,
        revealPartB: false,
        revealAnswer: false,
      },
      {
        stepNumber: 3,
        title: `Show ${whole} = ${partA} + ${partB}`,
        narration: `${whole} = ${partA} + ${partB}. Both parts together make ${whole}!`,
        promptTitle: `Step 3: Finish ${whole} = ${partA} + ?`,
        promptTip: `Add ${partA} and ${partB} to check they equal ${whole}.`,
        revealPartA: true,
        revealPartB: true,
        revealAnswer: true,
      },
    ];

    return {
      op,
      whole,
      partA,
      partB,
      answer,
      frameSize: 10,
      equationText,
      questionEquationText,
      pairSummary,
      guidedHint,
      steps,
    };
  }

  if (op === 'fluency-add') {
    const answer = whole;
    const equationText = `${partA} + ${partB} = ${whole}`;
    const questionEquationText = `${partA} + ${partB} = ?`;
    const pairSummary = `${partA} and ${partB} together make ${whole}.`;
    const guidedHint = `Start with ${formatGkCounterWord(partA)} on the 5-frame and put ${formatGkCounterWord(partB)} more.`;

    const steps: GkMake10Step[] = [
      {
        stepNumber: 1,
        title: `Place ${partA} on the 5-frame`,
        narration: `Put ${formatGkCounterWord(partA)} in the 5-frame.`,
        promptTitle: `Step 1: Start with ${partA}`,
        promptTip: 'A 5-frame holds 5 counters in one neat row.',
        revealPartA: true,
        revealPartB: false,
        revealAnswer: false,
      },
      {
        stepNumber: 2,
        title: `Add ${partB} more`,
        narration: `Add ${formatGkCounterWord(partB, 'rose counter', 'rose counters')} to the 5-frame.`,
        promptTitle: `Step 2: Add ${partB}`,
        promptTip: guidedHint,
        revealPartA: true,
        revealPartB: true,
        revealAnswer: false,
      },
      {
        stepNumber: 3,
        title: 'Say the sum fast',
        narration: `${partA} + ${partB} = ${whole}.`,
        promptTitle: `Step 3: Solve ${partA} + ${partB} = ?`,
        promptTip: 'Subitize the 5-frame without recounting from 1!',
        revealPartA: true,
        revealPartB: true,
        revealAnswer: true,
      },
    ];

    return {
      op,
      whole,
      partA,
      partB,
      answer,
      frameSize: 5,
      equationText,
      questionEquationText,
      pairSummary,
      guidedHint,
      steps,
    };
  }

  // fluency-sub: whole - partA = partB (within 5)
  const answer = partB;
  const equationText = `${whole} − ${partA} = ${partB}`;
  const questionEquationText = `${whole} − ${partA} = ?`;
  const pairSummary = `Take ${partA} from ${whole} to leave ${partB}.`;
  const guidedHint = `Start with ${formatGkCounterWord(whole)} on the 5-frame and take away ${partA}. Count what stays!`;

  const steps: GkMake10Step[] = [
    {
      stepNumber: 1,
      title: `Start with ${whole}`,
      narration: `Fill ${formatGkCounterWord(whole)} in the 5-frame.`,
      promptTitle: `Step 1: Start with ${whole}`,
      promptTip: `The whole is ${whole}.`,
      revealPartA: true,
      revealPartB: false,
      revealAnswer: false,
    },
    {
      stepNumber: 2,
      title: `Take away ${partA}`,
      narration: `Take ${formatGkCounterWord(partA)} away from ${whole}.`,
      promptTitle: `Step 2: Take away ${partA}`,
      promptTip: guidedHint,
      revealPartA: true,
      revealPartB: true,
      revealAnswer: false,
    },
    {
      stepNumber: 3,
      title: 'Count what is left',
      narration: `${whole} − ${partA} = ${partB}.`,
      promptTitle: `Step 3: Solve ${whole} − ${partA} = ?`,
      promptTip: `Check with addition: ${partA} + ${partB} = ${whole}.`,
      revealPartA: true,
      revealPartB: true,
      revealAnswer: true,
    },
  ];

  return {
    op,
    whole,
    partA,
    partB,
    answer,
    frameSize: 5,
    equationText,
    questionEquationText,
    pairSummary,
    guidedHint,
    steps,
  };
}

export function getGkMake10Feedback(raw: string, sol: GkMake10Solution): DiagnosticFeedback {
  const trimmed = raw.trim();
  if (!trimmed || !/^-?\d+$/.test(trimmed)) {
    return { ok: false, kind: 'invalid', message: 'Tap or type a whole number.' };
  }
  const guess = Number.parseInt(trimmed, 10);
  if (guess === sol.answer) {
    return { ok: true, kind: 'correct', message: `Way to go! ${sol.equationText}.` };
  }

  if (sol.op === 'make-10' || sol.op === 'decompose') {
    if (guess === sol.whole) {
      return {
        ok: false,
        kind: 'part-whole-confusion',
        message: `${sol.whole} is the whole! We already have ${sol.partA} — count the missing part that finishes ${sol.whole}.`,
      };
    }
    if (guess === sol.whole + sol.partA) {
      return {
        ok: false,
        kind: 'wrong-operation',
        message: `Do not add ${sol.whole} and ${sol.partA}! ${sol.whole} is the total whole.`,
      };
    }
    if (Math.abs(guess - sol.answer) === 1) {
      return {
        ok: false,
        kind: 'off-by-one',
        message: `So close — off by 1! Recount the missing spots up to ${sol.whole}.`,
      };
    }
    return { ok: false, kind: 'wrong', message: sol.guidedHint };
  }

  if (sol.op === 'fluency-add') {
    if (sol.partA !== sol.partB && guess === Math.abs(sol.partA - sol.partB)) {
      return {
        ok: false,
        kind: 'wrong-operation',
        message: `Watch the + sign! Put ${sol.partA} and ${sol.partB} together.`,
      };
    }
    if (Math.abs(guess - sol.answer) === 1) {
      return {
        ok: false,
        kind: 'off-by-one',
        message: 'Almost! Off by 1 — look closely at the 5-frame.',
      };
    }
    return { ok: false, kind: 'wrong', message: sol.guidedHint };
  }

  // fluency-sub
  if (sol.partA > 0 && guess === sol.whole + sol.partA) {
    return {
      ok: false,
      kind: 'wrong-operation',
      message: `Watch the minus sign (−)! Take ${sol.partA} away from ${sol.whole}.`,
    };
  }
  if (Math.abs(guess - sol.answer) === 1) {
    return {
      ok: false,
      kind: 'off-by-one',
      message: 'Off by 1! Count the counters still left on the 5-frame.',
    };
  }
  return { ok: false, kind: 'wrong', message: sol.guidedHint };
}

export interface GkUnit5SprintProblem {
  kind: 'make-10';
  key: string;
  tab: GkUnit5Tab;
  solution: GkMake10Solution;
  prompt: string;
  answer: string;
}

export function getGkUnit5SprintKey(p: GkUnit5SprintProblem): string {
  return p.key;
}

function pickInt(min: number, max: number, rng: () => number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function generateGkUnit5SprintProblem(
  filter: 'all' | GkUnit5Tab = 'all',
  rng: () => number = Math.random,
  prevKey?: string
): GkUnit5SprintProblem {
  for (let attempt = 0; attempt < 30; attempt++) {
    const useFluency = filter === 'fluency-5' || (filter === 'all' && rng() < 0.45);
    let op: GkMake10Op;
    let whole: number;
    let partA: number;
    let tab: GkUnit5Tab;

    if (useFluency) {
      tab = 'fluency-5';
      op = rng() < 0.55 ? 'fluency-add' : 'fluency-sub';
      whole = pickInt(2, 5, rng);
      partA = pickInt(1, whole - 1, rng);
    } else {
      tab = 'make-10';
      if (rng() < 0.65) {
        op = 'make-10';
        whole = 10;
        partA = pickInt(1, 9, rng);
      } else {
        op = 'decompose';
        whole = pickInt(5, 10, rng);
        partA = pickInt(1, whole - 1, rng);
      }
    }

    const sol = solveGkMake10(op, whole, partA);
    const key = `gk-u5-${op}-${whole}-${partA}`;
    if (key === prevKey && attempt < 25) continue;

    const prompt =
      op === 'make-10'
        ? `Make 10: ${partA} + ? = 10`
        : op === 'decompose'
          ? `Break ${whole} apart: ${whole} = ${partA} + ?`
          : `Fast fact: ${sol.questionEquationText}`;

    return {
      kind: 'make-10',
      key,
      tab,
      solution: sol,
      prompt,
      answer: String(sol.answer),
    };
  }

  const fallback = solveGkMake10('make-10', 10, 6);
  return {
    kind: 'make-10',
    key: 'gk-u5-make-10-10-6-fallback',
    tab: 'make-10',
    solution: fallback,
    prompt: 'Make 10: 6 + ? = 10',
    answer: '4',
  };
}
