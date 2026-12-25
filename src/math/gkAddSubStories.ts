export type GkUnit4Tab = 'add-stories' | 'sub-stories';
export type GkStoryOp = 'add' | 'sub';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export interface DiagnosticFeedback {
  ok: boolean;
  kind: 'correct' | 'invalid' | 'wrong-operation' | 'off-by-one' | 'echoed-part' | 'wrong';
  message: string;
}

export interface GkStoryItemSpec {
  id: 'apple' | 'duck' | 'block' | 'bird' | 'sticker';
  singular: string;
  plural: string;
}

export const GK_STORY_ITEMS: readonly GkStoryItemSpec[] = [
  { id: 'apple', singular: 'apple', plural: 'apples' },
  { id: 'duck', singular: 'duck', plural: 'ducks' },
  { id: 'block', singular: 'block', plural: 'blocks' },
  { id: 'bird', singular: 'bird', plural: 'birds' },
  { id: 'sticker', singular: 'sticker', plural: 'stickers' },
];

export interface GkAddSubPreset {
  id: string;
  label: string;
  op: GkStoryOp;
  a: number;
  b: number;
  itemId: GkStoryItemSpec['id'];
  note: string;
}

export const GK_ADD_SUB_PRESETS: readonly GkAddSubPreset[] = [
  {
    id: 'add-ducks-3-2',
    label: '3 Ducks + 2 Ducks',
    op: 'add',
    a: 3,
    b: 2,
    itemId: 'duck',
    note: '3 ducks in the pond and 2 more swim over to make 5.',
  },
  {
    id: 'add-apples-4-5',
    label: '4 Apples + 5 Apples',
    op: 'add',
    a: 4,
    b: 5,
    itemId: 'apple',
    note: 'Put 4 red apples and 5 green apples together in the basket.',
  },
  {
    id: 'add-blocks-6-4',
    label: '6 Blocks + 4 Blocks',
    op: 'add',
    a: 6,
    b: 4,
    itemId: 'block',
    note: '6 blocks and 4 more fill the whole 10-frame!',
  },
  {
    id: 'sub-birds-7-3',
    label: '7 Birds − 3 Fly Away',
    op: 'sub',
    a: 7,
    b: 3,
    itemId: 'bird',
    note: 'Start with 7 birds on a branch, and 3 fly away.',
  },
  {
    id: 'sub-stickers-8-5',
    label: '8 Stickers − 5 Given',
    op: 'sub',
    a: 8,
    b: 5,
    itemId: 'sticker',
    note: 'Start with 8 stickers and give 5 away to a friend.',
  },
  {
    id: 'sub-apples-10-4',
    label: '10 Apples − 4 Eaten',
    op: 'sub',
    a: 10,
    b: 4,
    itemId: 'apple',
    note: 'Start with a full 10-frame of apples and eat 4.',
  },
];

export interface GkAddSubStep {
  stepNumber: number;
  title: string;
  narration: string;
  revealPartA: boolean;
  revealPartB: boolean;
  revealAnswer: boolean;
}

export interface GkAddSubSolution {
  op: GkStoryOp;
  a: number;
  b: number;
  itemId: GkStoryItemSpec['id'];
  answer: number;
  tenFrameA: number;
  tenFrameB: number;
  storyPrompt: string;
  equationText: string;
  questionEquationText: string;
  guidedHint: string;
  steps: GkAddSubStep[];
}

export function formatStoryCountWord(
  count: number,
  itemId: GkStoryItemSpec['id'] = 'apple'
): string {
  const spec = GK_STORY_ITEMS.find((x) => x.id === itemId) ?? GK_STORY_ITEMS[0];
  return count === 1 ? `1 ${spec.singular}` : `${count} ${spec.plural}`;
}

export function validateGkAddSub(op: GkStoryOp, a: number, b: number): ValidationResult {
  if (!Number.isInteger(a) || !Number.isInteger(b)) {
    return { valid: false, error: 'Use whole numbers between 0 and 10.' };
  }
  if (a < 0 || a > 10 || b < 0 || b > 10) {
    return { valid: false, error: 'Keep both numbers from 0 to 10.' };
  }
  if (op === 'add' && a + b > 10) {
    return { valid: false, error: 'Keep the total within 10 (a + b ≤ 10).' };
  }
  if (op === 'sub' && a < b) {
    return {
      valid: false,
      error: 'Start with at least as many objects as you take away.',
    };
  }
  return { valid: true };
}

export function solveGkAddSub(
  op: GkStoryOp,
  a: number,
  b: number,
  itemId: GkStoryItemSpec['id'] = 'apple'
): GkAddSubSolution {
  const check = validateGkAddSub(op, a, b);
  if (!check.valid) {
    throw new Error(check.error ?? 'Invalid add/sub story inputs.');
  }

  const spec = GK_STORY_ITEMS.find((x) => x.id === itemId) ?? GK_STORY_ITEMS[0];

  if (op === 'add') {
    const answer = a + b;
    const storyPrompt = `There ${a === 1 ? 'is' : 'are'} ${formatStoryCountWord(a, itemId)}. ${b} more ${
      b === 1 ? `${spec.singular} joins` : `${spec.plural} join`
    }. How many ${spec.plural} are there in all?`;
    const guidedHint = `Put ${formatStoryCountWord(a, itemId)} on the mat, then add ${formatStoryCountWord(
      b,
      itemId
    )} and count all together.`;

    const steps: GkAddSubStep[] = [
      {
        stepNumber: 1,
        title: `Show ${a} first`,
        narration: `Place ${formatStoryCountWord(a, itemId)} on the story mat.`,
        revealPartA: true,
        revealPartB: false,
        revealAnswer: false,
      },
      {
        stepNumber: 2,
        title: `Put ${b} more together`,
        narration: `Add ${formatStoryCountWord(b, itemId)} to show + ${b}.`,
        revealPartA: true,
        revealPartB: true,
        revealAnswer: false,
      },
      {
        stepNumber: 3,
        title: `Find the total: ${a} + ${b} = ${answer}`,
        narration: `Counting all together makes ${formatStoryCountWord(answer, itemId)}: ${a} + ${b} = ${answer}.`,
        revealPartA: true,
        revealPartB: true,
        revealAnswer: true,
      },
    ];

    return {
      op,
      a,
      b,
      itemId,
      answer,
      tenFrameA: a,
      tenFrameB: b,
      storyPrompt,
      equationText: `${a} + ${b} = ${answer}`,
      questionEquationText: `${a} + ${b} = ?`,
      guidedHint,
      steps,
    };
  }

  const answer = a - b;
  const storyPrompt = `There ${a === 1 ? 'is' : 'are'} ${formatStoryCountWord(a, itemId)}. ${b} ${
    b === 1 ? `${spec.singular} goes` : `${spec.plural} go`
  } away. How many ${spec.plural} are left?`;
  const guidedHint = `Start with ${formatStoryCountWord(a, itemId)} and take away ${b}. Count how many stay!`;

  const steps: GkAddSubStep[] = [
    {
      stepNumber: 1,
      title: `Start with ${a}`,
      narration: `Put ${formatStoryCountWord(a, itemId)} on the story mat as the whole.`,
      revealPartA: true,
      revealPartB: false,
      revealAnswer: false,
    },
    {
      stepNumber: 2,
      title: `Take away ${b}`,
      narration: `Take ${formatStoryCountWord(b, itemId)} away to show − ${b}.`,
      revealPartA: true,
      revealPartB: true,
      revealAnswer: false,
    },
    {
      stepNumber: 3,
      title: `Count what is left: ${a} − ${b} = ${answer}`,
      narration: `${formatStoryCountWord(answer, itemId)} ${answer === 1 ? 'is' : 'are'} left: ${a} − ${b} = ${answer}.`,
      revealPartA: true,
      revealPartB: true,
      revealAnswer: true,
    },
  ];

  return {
    op,
    a,
    b,
    itemId,
    answer,
    tenFrameA: answer,
    tenFrameB: b,
    storyPrompt,
    equationText: `${a} − ${b} = ${answer}`,
    questionEquationText: `${a} − ${b} = ?`,
    guidedHint,
    steps,
  };
}

export function getGkAddSubFeedback(raw: string, sol: GkAddSubSolution): DiagnosticFeedback {
  const trimmed = raw.trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Tap or type a whole number from 0 to 10.',
    };
  }
  const guess = Number.parseInt(trimmed, 10);
  if (guess === sol.answer) {
    return {
      ok: true,
      kind: 'correct',
      message: `Great job! ${sol.equationText}.`,
    };
  }

  if (sol.op === 'add') {
    if (sol.b > 0 && sol.a !== sol.b && guess === Math.abs(sol.a - sol.b)) {
      return {
        ok: false,
        kind: 'wrong-operation',
        message: 'Check the plus sign (+)! Put both groups together instead of taking away.',
      };
    }
    if (guess === sol.a || guess === sol.b) {
      return {
        ok: false,
        kind: 'echoed-part',
        message: `That is just one part (${guess}). Count both groups together!`,
      };
    }
    if (Math.abs(guess - sol.answer) === 1) {
      return {
        ok: false,
        kind: 'off-by-one',
        message: 'So close — off by 1! Recount all counters on the story mat.',
      };
    }
    return {
      ok: false,
      kind: 'wrong',
      message: sol.guidedHint,
    };
  }

  if (sol.b > 0 && guess === sol.a + sol.b) {
    return {
      ok: false,
      kind: 'wrong-operation',
      message: 'Check the minus sign (−)! Some went away, so subtract instead of adding.',
    };
  }
  if (guess === sol.a && sol.b > 0) {
    return {
      ok: false,
      kind: 'echoed-part',
      message: `${sol.a} is how many you started with. Take away ${sol.b} to find how many are left!`,
    };
  }
  if (Math.abs(guess - sol.answer) === 1) {
    return {
      ok: false,
      kind: 'off-by-one',
      message: 'Almost! Off by 1. Recount how many stay on the mat.',
    };
  }
  return {
    ok: false,
    kind: 'wrong',
    message: sol.guidedHint,
  };
}

export interface GkUnit4SprintProblem {
  kind: 'story-op';
  key: string;
  tab: GkUnit4Tab;
  solution: GkAddSubSolution;
  prompt: string;
  answer: string;
}

export function getGkUnit4SprintKey(p: GkUnit4SprintProblem): string {
  return p.key;
}

function pickInt(min: number, max: number, rng: () => number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function generateGkUnit4SprintProblem(
  filter: 'all' | GkUnit4Tab = 'all',
  rng: () => number = Math.random,
  prevKey?: string
): GkUnit4SprintProblem {
  for (let attempt = 0; attempt < 30; attempt++) {
    const op: GkStoryOp =
      filter === 'add-stories'
        ? 'add'
        : filter === 'sub-stories'
          ? 'sub'
          : rng() < 0.55
            ? 'add'
            : 'sub';

    const a = op === 'add' ? pickInt(1, 9, rng) : pickInt(2, 10, rng);
    const b = op === 'add' ? pickInt(1, 10 - a, rng) : pickInt(1, a - 1, rng);
    const item = GK_STORY_ITEMS[pickInt(0, GK_STORY_ITEMS.length - 1, rng)];
    const sol = solveGkAddSub(op, a, b, item.id);
    const key = `gk-u4-${op}-${a}-${b}-${item.id}`;
    if (key === prevKey && attempt < 25) continue;

    return {
      kind: 'story-op',
      key,
      tab: op === 'add' ? 'add-stories' : 'sub-stories',
      solution: sol,
      prompt: `${sol.storyPrompt} (${sol.questionEquationText})`,
      answer: String(sol.answer),
    };
  }

  const fallback = solveGkAddSub('add', 4, 3, 'apple');
  return {
    kind: 'story-op',
    key: 'gk-u4-fallback-4-3',
    tab: 'add-stories',
    solution: fallback,
    prompt: `${fallback.storyPrompt} (${fallback.questionEquationText})`,
    answer: '7',
  };
}
