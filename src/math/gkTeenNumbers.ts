export type GkUnit6Tab = 'compose-teens' | 'count-to-20';
export type GkTeenModeKind = 'compose' | 'missing-ones' | 'count-forward';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export interface DiagnosticFeedback {
  ok: boolean;
  kind:
    | 'correct'
    | 'invalid'
    | 'digit-reversal'
    | 'forgot-the-ten'
    | 'whole-instead-of-ones'
    | 'counted-start-twice'
    | 'off-by-one'
    | 'wrong';
  message: string;
}

export interface GkTeenPreset {
  id: string;
  label: string;
  kind: GkTeenModeKind;
  ones: number;
  start?: number;
  step?: number;
  note: string;
}

export const GK_TEEN_PRESETS: readonly GkTeenPreset[] = [
  {
    id: 'teen-14',
    label: '10 + 4 = 14',
    kind: 'compose',
    ones: 4,
    note: '1 full 10-frame and 4 more ones make 14.',
  },
  {
    id: 'teen-17',
    label: '10 + 7 = 17',
    kind: 'compose',
    ones: 7,
    note: '1 full ten and 7 extra ones make 17.',
  },
  {
    id: 'teen-12',
    label: '10 + 2 = 12',
    kind: 'compose',
    ones: 2,
    note: 'Twelve means 1 ten and 2 ones!',
  },
  {
    id: 'missing-16',
    label: '16 = 10 + ?',
    kind: 'missing-ones',
    ones: 6,
    note: 'Take 10 from 16 to see the 6 extra ones.',
  },
  {
    id: 'count-11-to-15',
    label: 'Start at 11, count 4 more',
    kind: 'count-forward',
    ones: 5,
    start: 11,
    step: 4,
    note: 'Say 11, then count forward: 12, 13, 14, 15.',
  },
  {
    id: 'count-16-to-20',
    label: 'Start at 16, count 4 more',
    kind: 'count-forward',
    ones: 9,
    start: 16,
    step: 4,
    note: 'Count forward 4 steps from 16 to reach 20!',
  },
];

export interface GkTeenStep {
  stepNumber: number;
  title: string;
  narration: string;
  promptTitle: string;
  promptTip: string;
  revealTen: boolean;
  revealOnes: boolean;
  revealAnswer: boolean;
}

export interface GkTeenSolution {
  kind: GkTeenModeKind;
  ten: 10;
  ones: number;
  teenNumber: number;
  start: number;
  step: number;
  answer: number;
  rekenrekRows: [number, number];
  countSequence: number[];
  equationText: string;
  questionEquationText: string;
  summary: string;
  guidedHint: string;
  steps: GkTeenStep[];
}

export function formatGkOneWord(count: number, singular = 'one', plural = 'ones'): string {
  return count === 1 ? `1 ${singular}` : `${count} ${plural}`;
}

export function validateGkTeenCompose(ones: number): ValidationResult {
  if (!Number.isInteger(ones) || ones < 1 || ones > 9) {
    return { valid: false, error: 'Choose from 1 to 9 extra ones to build a teen number (11–19).' };
  }
  return { valid: true };
}

export function validateGkCountForward(start: number, step: number): ValidationResult {
  if (!Number.isInteger(start) || !Number.isInteger(step)) {
    return { valid: false, error: 'Use whole numbers only.' };
  }
  if (start < 1 || start > 19) {
    return { valid: false, error: 'Start between 1 and 19.' };
  }
  if (step < 1 || step > 5) {
    return { valid: false, error: 'Count forward by 1 to 5 steps.' };
  }
  if (start + step > 20) {
    return { valid: false, error: 'Keep the landing number within 20.' };
  }
  return { valid: true };
}

export function solveGkTeenNumber(
  kind: GkTeenModeKind,
  ones: number,
  start = 10,
  step = ones
): GkTeenSolution {
  if (kind === 'count-forward') {
    const check = validateGkCountForward(start, step);
    if (!check.valid) {
      throw new Error(check.error ?? 'Invalid count-forward inputs.');
    }
    const target = start + step;
    const countSequence = Array.from({ length: step + 1 }, (_, idx) => start + idx);
    const rekenrekRows: [number, number] = [Math.min(10, target), Math.max(0, target - 10)];
    const summary = `Start at ${start} and count forward ${formatGkOneWord(step, 'number', 'numbers')}: ${countSequence.slice(1).join(', ')}. You land on ${target}!`;
    const guidedHint = `Put ${start} in your head and count forward ${formatGkOneWord(step, 'step', 'steps')} (${start + 1}, ...). Do not count ${start} as a step!`;

    const steps: GkTeenStep[] = [
      {
        stepNumber: 1,
        title: `Start at ${start}`,
        narration: `Show ${start} on the double 10-frame and rekenrek.`,
        promptTitle: `Step 1: Start at ${start}`,
        promptTip: 'Say the starting number first before you count on.',
        revealTen: true,
        revealOnes: false,
        revealAnswer: false,
      },
      {
        stepNumber: 2,
        title: `Count forward ${formatGkOneWord(step, 'step', 'steps')}`,
        narration: `Count on ${formatGkOneWord(step, 'more counter', 'more counters')} past ${start}.`,
        promptTitle: `Step 2: Count ${step} more`,
        promptTip: guidedHint,
        revealTen: true,
        revealOnes: true,
        revealAnswer: false,
      },
      {
        stepNumber: 3,
        title: `Land on ${target}`,
        narration: summary,
        promptTitle: `Step 3: Say the landing number`,
        promptTip: 'Check the double 10-frame total.',
        revealTen: true,
        revealOnes: true,
        revealAnswer: true,
      },
    ];

    return {
      kind,
      ten: 10,
      ones: Math.max(0, target - 10),
      teenNumber: target,
      start,
      step,
      answer: target,
      rekenrekRows,
      countSequence,
      equationText: `${start} + ${step} = ${target}`,
      questionEquationText: `Start at ${start}, count ${step} more → ?`,
      summary,
      guidedHint,
      steps,
    };
  }

  const check = validateGkTeenCompose(ones);
  if (!check.valid) {
    throw new Error(check.error ?? 'Invalid teen ones input.');
  }
  const teenNumber = 10 + ones;
  const rekenrekRows: [number, number] = [10, ones];

  if (kind === 'missing-ones') {
    const summary = `${teenNumber} is 10 and ${formatGkOneWord(ones)} more: ${teenNumber} = 10 + ${ones}.`;
    const guidedHint = `The 1 in ${teenNumber} stands for 10. Count the extra ones in the second 10-frame!`;

    const steps: GkTeenStep[] = [
      {
        stepNumber: 1,
        title: `See the whole teen number ${teenNumber}`,
        narration: `${teenNumber} fills 1 full 10-frame and some extra ones.`,
        promptTitle: `Step 1: Start with ${teenNumber}`,
        promptTip: 'A teen number always has 1 full group of 10.',
        revealTen: true,
        revealOnes: false,
        revealAnswer: false,
      },
      {
        stepNumber: 2,
        title: 'Spot the full group of 10',
        narration: `The top 10-frame has 10 counters. How many extra ones sit in the second frame?`,
        promptTitle: 'Step 2: Look past 10',
        promptTip: guidedHint,
        revealTen: true,
        revealOnes: true,
        revealAnswer: false,
      },
      {
        stepNumber: 3,
        title: `Break ${teenNumber} into 10 + ${ones}`,
        narration: summary,
        promptTitle: `Step 3: Complete ${teenNumber} = 10 + ?`,
        promptTip: `10 + ${ones} = ${teenNumber}.`,
        revealTen: true,
        revealOnes: true,
        revealAnswer: true,
      },
    ];

    return {
      kind,
      ten: 10,
      ones,
      teenNumber,
      start: 10,
      step: ones,
      answer: ones,
      rekenrekRows,
      countSequence: [10, teenNumber],
      equationText: `${teenNumber} = 10 + ${ones}`,
      questionEquationText: `${teenNumber} = 10 + ?`,
      summary,
      guidedHint,
      steps,
    };
  }

  // compose: 10 + ones = teenNumber
  const summary = `10 and ${formatGkOneWord(ones)} more make ${teenNumber} (10 + ${ones} = ${teenNumber}).`;
  const guidedHint = `Start with 10 on the top 10-frame, then count on ${formatGkOneWord(ones)} more in the bottom frame.`;

  const steps: GkTeenStep[] = [
    {
      stepNumber: 1,
      title: 'Fill 1 full 10-frame',
      narration: 'Place 10 counters to fill the top 10-frame. That is 1 group of ten!',
      promptTitle: 'Step 1: Start with 10',
      promptTip: 'You do not need to recount 10 from 1 — a full frame is 10.',
      revealTen: true,
      revealOnes: false,
      revealAnswer: false,
    },
    {
      stepNumber: 2,
      title: `Add ${formatGkOneWord(ones)} more`,
      narration: `Place ${formatGkOneWord(ones)} in the second 10-frame.`,
      promptTitle: `Step 2: Add ${ones} more`,
      promptTip: guidedHint,
      revealTen: true,
      revealOnes: true,
      revealAnswer: false,
    },
    {
      stepNumber: 3,
      title: `Make ${teenNumber}`,
      narration: summary,
      promptTitle: `Step 3: Solve 10 + ${ones} = ?`,
      promptTip: `1 ten and ${formatGkOneWord(ones)} write as ${teenNumber}.`,
      revealTen: true,
      revealOnes: true,
      revealAnswer: true,
    },
  ];

  return {
    kind,
    ten: 10,
    ones,
    teenNumber,
    start: 10,
    step: ones,
    answer: teenNumber,
    rekenrekRows,
    countSequence: [10, teenNumber],
    equationText: `10 + ${ones} = ${teenNumber}`,
    questionEquationText: `10 + ${ones} = ?`,
    summary,
    guidedHint,
    steps,
  };
}

export function getGkTeenFeedback(raw: string, sol: GkTeenSolution): DiagnosticFeedback {
  const trimmed = raw.trim();
  if (!trimmed || !/^-?\d+$/.test(trimmed)) {
    return { ok: false, kind: 'invalid', message: 'Tap or type a whole number.' };
  }
  const guess = Number.parseInt(trimmed, 10);
  if (guess === sol.answer) {
    return { ok: true, kind: 'correct', message: `Great job! ${sol.equationText}.` };
  }

  if (sol.kind === 'compose') {
    const reversed = sol.ones * 10 + 1;
    if (guess === reversed && reversed !== sol.answer) {
      return {
        ok: false,
        kind: 'digit-reversal',
        message: `Check the order of the digits! 1 ten comes first, then ${sol.ones} ones: ${sol.teenNumber}, not ${reversed}.`,
      };
    }
    if (guess === sol.ones) {
      return {
        ok: false,
        kind: 'forgot-the-ten',
        message: `You counted the ${sol.ones} extra ones, but remember the full 10-frame! 10 + ${sol.ones} = ${sol.teenNumber}.`,
      };
    }
    if (Math.abs(guess - sol.answer) === 1) {
      return {
        ok: false,
        kind: 'off-by-one',
        message: 'So close — off by 1! Count the extra ones after 10 again.',
      };
    }
    return { ok: false, kind: 'wrong', message: sol.guidedHint };
  }

  if (sol.kind === 'missing-ones') {
    if (guess === sol.teenNumber) {
      return {
        ok: false,
        kind: 'whole-instead-of-ones',
        message: `${sol.teenNumber} is the whole teen number! Find just the extra ones added to 10.`,
      };
    }
    if (Math.abs(guess - sol.answer) === 1) {
      return {
        ok: false,
        kind: 'off-by-one',
        message: 'Off by 1! Count the counters in the second 10-frame.',
      };
    }
    return { ok: false, kind: 'wrong', message: sol.guidedHint };
  }

  // count-forward
  if (sol.step >= 2 && guess === sol.start + sol.step - 1) {
    return {
      ok: false,
      kind: 'counted-start-twice',
      message: `Careful not to count ${sol.start} as step 1! Say ${sol.start}, then count ${sol.step} numbers after it.`,
    };
  }
  const reversed = (sol.answer % 10) * 10 + Math.floor(sol.answer / 10);
  if (sol.answer >= 11 && sol.answer <= 19 && guess === reversed && reversed !== sol.answer) {
    return {
      ok: false,
      kind: 'digit-reversal',
      message: `Watch the digit order! Teen numbers start with 1 ten (${sol.answer}), not ${reversed}.`,
    };
  }
  if (Math.abs(guess - sol.answer) === 1) {
    return {
      ok: false,
      kind: 'off-by-one',
      message: `Off by 1! Count forward ${formatGkOneWord(sol.step, 'step', 'steps')} from ${sol.start}.`,
    };
  }
  return { ok: false, kind: 'wrong', message: sol.guidedHint };
}

export interface GkUnit6SprintProblem {
  kind: 'teen-numbers';
  key: string;
  tab: GkUnit6Tab;
  solution: GkTeenSolution;
  prompt: string;
  answer: string;
}

export function getGkUnit6SprintKey(p: GkUnit6SprintProblem): string {
  return p.key;
}

function pickInt(min: number, max: number, rng: () => number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function generateGkUnit6SprintProblem(
  filter: 'all' | GkUnit6Tab = 'all',
  rng: () => number = Math.random,
  prevKey?: string
): GkUnit6SprintProblem {
  for (let attempt = 0; attempt < 30; attempt++) {
    const useCount = filter === 'count-to-20' || (filter === 'all' && rng() < 0.45);
    let sol: GkTeenSolution;
    let tab: GkUnit6Tab;
    let key: string;
    let prompt: string;

    if (useCount) {
      tab = 'count-to-20';
      const start = pickInt(8, 18, rng);
      const maxStep = Math.min(4, 20 - start);
      const step = pickInt(1, Math.max(1, maxStep), rng);
      sol = solveGkTeenNumber('count-forward', Math.max(1, start + step - 10), start, step);
      key = `gk-u6-count-${start}-${step}`;
      prompt = `Start at ${start}. Count forward ${formatGkOneWord(step, 'step', 'steps')}. What number do you land on?`;
    } else {
      tab = 'compose-teens';
      const ones = pickInt(1, 9, rng);
      const kind: GkTeenModeKind = rng() < 0.6 ? 'compose' : 'missing-ones';
      sol = solveGkTeenNumber(kind, ones);
      key = `gk-u6-${kind}-${ones}`;
      prompt =
        kind === 'compose'
          ? `10 and ${formatGkOneWord(ones)} more: 10 + ${ones} = ?`
          : `Break apart ${10 + ones}: ${10 + ones} = 10 + ?`;
    }

    if (key === prevKey && attempt < 25) continue;
    return {
      kind: 'teen-numbers',
      key,
      tab,
      solution: sol,
      prompt,
      answer: String(sol.answer),
    };
  }

  const fallback = solveGkTeenNumber('compose', 4);
  return {
    kind: 'teen-numbers',
    key: 'gk-u6-compose-4-fallback',
    tab: 'compose-teens',
    solution: fallback,
    prompt: '10 and 4 ones more: 10 + 4 = ?',
    answer: '14',
  };
}
