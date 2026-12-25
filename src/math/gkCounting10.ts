export type GkUnit1Tab = 'count-10' | 'subitize-5-10';
export type CountingArrangement = 'line' | 'array' | 'circle' | 'scatter';
export type CountingItemKind = 'star' | 'apple' | 'cube' | 'duck';
export type SubitizeFrameVariant = 'dots' | '5-frame' | '10-frame';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export interface DiagnosticFeedback {
  ok: boolean;
  kind: 'correct' | 'invalid' | 'off-by-one' | 'five-anchor' | 'wrong';
  message: string;
}

export interface CountingPreset {
  id: string;
  label: string;
  tab: GkUnit1Tab;
  count: number;
  start?: number;
  arrangement: CountingArrangement;
  item: CountingItemKind;
  frameVariant: SubitizeFrameVariant;
  note: string;
}

export const GK_COUNTING_PRESETS: readonly CountingPreset[] = [
  {
    id: 'line-5-stars',
    label: '5 Stars in a Line',
    tab: 'count-10',
    count: 5,
    arrangement: 'line',
    item: 'star',
    frameVariant: '5-frame',
    note: 'Touch and count each star from left to right.',
  },
  {
    id: 'array-8-apples',
    label: '8 Apples in 2 Rows',
    tab: 'count-10',
    count: 8,
    arrangement: 'array',
    item: 'apple',
    frameVariant: '10-frame',
    note: 'Count row by row: 4 on top and 4 on the bottom make 8.',
  },
  {
    id: 'circle-6-ducks',
    label: '6 Ducks in a Circle',
    tab: 'count-10',
    count: 6,
    arrangement: 'circle',
    item: 'duck',
    frameVariant: '10-frame',
    note: 'Mark where you start so you do not count any duck twice!',
  },
  {
    id: 'scatter-9-cubes',
    label: '9 Scattered Cubes',
    tab: 'count-10',
    count: 9,
    arrangement: 'scatter',
    item: 'cube',
    frameVariant: '10-frame',
    note: 'Count each cube one by one up to 9.',
  },
  {
    id: 'subitize-4-dots',
    label: '4 Dots (Quick Look)',
    tab: 'subitize-5-10',
    count: 4,
    arrangement: 'array',
    item: 'star',
    frameVariant: 'dots',
    note: 'See 4 corners right away without counting one by one!',
  },
  {
    id: 'subitize-7-frame',
    label: '7 on a 10-Frame',
    tab: 'subitize-5-10',
    count: 7,
    arrangement: 'array',
    item: 'cube',
    frameVariant: '10-frame',
    note: 'Full top row of 5 and 2 more on the bottom make 7.',
  },
];

export const COUNTING_ITEM_LABELS: Record<CountingItemKind, { singular: string; plural: string }> = {
  star: { singular: 'star', plural: 'stars' },
  apple: { singular: 'apple', plural: 'apples' },
  cube: { singular: 'cube', plural: 'cubes' },
  duck: { singular: 'duck', plural: 'ducks' },
};

export const NUMBER_WORDS_0_10: readonly string[] = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
];

export function formatCountingItemWord(count: number, item: CountingItemKind): string {
  const entry = COUNTING_ITEM_LABELS[item];
  return count === 1 ? `1 ${entry.singular}` : `${count} ${entry.plural}`;
}

export function formatNumberWithWord(n: number): string {
  const word = NUMBER_WORDS_0_10[n];
  return word ? `${n} (${word})` : String(n);
}

export function validateCounting10(count: number): ValidationResult {
  if (!Number.isInteger(count) || count < 1 || count > 10) {
    return { valid: false, error: 'Choose a whole number from 1 to 10.' };
  }
  return { valid: true };
}

export function validateCountForward(start: number, stepCount: number): ValidationResult {
  if (!Number.isInteger(start) || start < 1 || start > 9) {
    return { valid: false, error: 'Start at a number from 1 to 9.' };
  }
  if (!Number.isInteger(stepCount) || stepCount < 1 || start + stepCount > 10) {
    return { valid: false, error: 'Keep counting forward within 10.' };
  }
  return { valid: true };
}

export interface CountingStep {
  stepNumber: number;
  title: string;
  narration: string;
  promptTitle: string;
  promptTip: string;
  highlightedCount: number;
  revealAnswer: boolean;
}

export interface CountingSolution {
  count: number;
  arrangement: CountingArrangement;
  item: CountingItemKind;
  frameVariant: SubitizeFrameVariant;
  fiveAnchorPart: number;
  extraOverFive: number;
  equationText: string;
  guidedHint: string;
  steps: CountingStep[];
}

export function solveCounting10(
  count: number,
  arrangement: CountingArrangement = 'line',
  item: CountingItemKind = 'star',
  frameVariant: SubitizeFrameVariant = '10-frame'
): CountingSolution {
  const check = validateCounting10(count);
  if (!check.valid) {
    throw new Error(check.error ?? 'Invalid counting input.');
  }

  const fiveAnchorPart = Math.min(5, count);
  const extraOverFive = Math.max(0, count - 5);
  const itemText = formatCountingItemWord(count, item);
  const wordText = formatNumberWithWord(count);

  const arrangementCue =
    arrangement === 'circle'
      ? 'Start at the top object and go around once without recounting.'
      : arrangement === 'scatter'
        ? 'Touch each object in order from left to right so none are skipped.'
        : arrangement === 'array'
          ? 'Count across the top row first, then count the bottom row.'
          : 'Touch each object one by one from left to right.';

  const subitizeTip =
    count <= 5
      ? `Notice ${count} fits inside the top row of 5.`
      : `See the full row of 5 first, then count ${extraOverFive} more.`;

  const guidedHint =
    frameVariant === 'dots'
      ? `Look at the dot pattern. ${subitizeTip}`
      : count > 5
        ? `The top row holds 5. Count ${extraOverFive} more in the next spaces.`
        : arrangementCue;

  const steps: CountingStep[] = [
    {
      stepNumber: 1,
      title: 'Start counting at 1',
      narration: `${arrangementCue} Say 1 for the first ${COUNTING_ITEM_LABELS[item].singular}.`,
      promptTitle: 'Step 1: Touch the first object and say 1',
      promptTip: 'Say one number word for each object.',
      highlightedCount: 1,
      revealAnswer: false,
    },
    {
      stepNumber: 2,
      title: count > 5 ? 'Count past 5' : 'Keep counting in order',
      narration:
        count > 5
          ? `Count up to ${fiveAnchorPart}, then keep going ${extraOverFive} more.`
          : `Count each object in order up to ${fiveAnchorPart}.`,
      promptTitle: count > 5 ? 'Step 2: Use 5 and count more' : 'Step 2: Count each object once',
      promptTip: subitizeTip,
      highlightedCount: fiveAnchorPart,
      revealAnswer: false,
    },
    {
      stepNumber: 3,
      title: `Last number tells how many: ${count}`,
      narration: `The last number you say is ${wordText}. There ${count === 1 ? 'is' : 'are'} ${itemText} in all!`,
      promptTitle: 'Step 3: Say how many in all',
      promptTip: 'The last number counted tells the total amount.',
      highlightedCount: count,
      revealAnswer: true,
    },
  ];

  return {
    count,
    arrangement,
    item,
    frameVariant,
    fiveAnchorPart,
    extraOverFive,
    equationText: count > 5 ? `5 + ${extraOverFive} = ${count}` : `Total: ${count}`,
    guidedHint,
    steps,
  };
}

export interface CountForwardSolution {
  start: number;
  stepCount: number;
  target: number;
  sequence: number[];
  guidedHint: string;
  steps: CountingStep[];
}

export function solveCountForward(start: number, stepCount: number): CountForwardSolution {
  const check = validateCountForward(start, stepCount);
  if (!check.valid) {
    throw new Error(check.error ?? 'Invalid count-forward inputs.');
  }
  const target = start + stepCount;
  const sequence = Array.from({ length: stepCount + 1 }, (_, i) => start + i);
  const steps: CountingStep[] = [
    {
      stepNumber: 1,
      title: `Start at ${start}`,
      narration: `Begin at ${start} instead of going back to 1.`,
      promptTitle: `Step 1: Hold ${start} in your head`,
      promptTip: 'You do not need to recount from 1.',
      highlightedCount: start,
      revealAnswer: false,
    },
    {
      stepNumber: 2,
      title: `Count forward ${stepCount === 1 ? '1 number' : `${stepCount} numbers`}`,
      narration: `Count on ${stepCount} ${stepCount === 1 ? 'step' : 'steps'} from ${start}.`,
      promptTitle: `Step 2: Count forward ${stepCount}`,
      promptTip: `Say the next ${stepCount === 1 ? 'number' : `${stepCount} numbers`} in order after ${start}.`,
      highlightedCount: Math.max(start, target - 1),
      revealAnswer: false,
    },
    {
      stepNumber: 3,
      title: `Land on ${target}`,
      narration: `Counting forward ${stepCount} from ${start} lands on ${formatNumberWithWord(target)}.`,
      promptTitle: 'Step 3: Name the number you land on',
      promptTip: 'Check each number on the 0–10 line.',
      highlightedCount: target,
      revealAnswer: true,
    },
  ];

  return {
    start,
    stepCount,
    target,
    sequence,
    guidedHint: `Start at ${start} and say the next ${stepCount === 1 ? 'number' : `${stepCount} numbers`} in counting order.`,
    steps,
  };
}

export function getCounting10Feedback(raw: string, expected: number): DiagnosticFeedback {
  const trimmed = raw.trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Tap or type a number from 1 to 10.',
    };
  }
  const guess = Number.parseInt(trimmed, 10);
  if (guess === expected) {
    return {
      ok: true,
      kind: 'correct',
      message: `Yes! There ${expected === 1 ? 'is' : 'are'} ${formatNumberWithWord(expected)}.`,
    };
  }
  if (Math.abs(guess - expected) === 1) {
    return {
      ok: false,
      kind: 'off-by-one',
      message:
        guess > expected
          ? 'So close — off by 1! Be careful not to count any object twice.'
          : 'So close — off by 1! Make sure you did not skip an object.',
    };
  }
  if (expected > 5 && guess === expected - 5) {
    return {
      ok: false,
      kind: 'five-anchor',
      message: 'Do not forget the full group of 5! Count 5 first, then count the extras.',
    };
  }
  return {
    ok: false,
    kind: 'wrong',
    message: `Touch and count each counter one by one from 1 up to ${expected <= 5 ? '5' : '10'}.`,
  };
}

export function getCountForwardFeedback(
  raw: string,
  sol: CountForwardSolution
): DiagnosticFeedback {
  const trimmed = raw.trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Tap or type a number from 1 to 10.',
    };
  }
  const guess = Number.parseInt(trimmed, 10);
  if (guess === sol.target) {
    return {
      ok: true,
      kind: 'correct',
      message: `Awesome! ${sol.sequence.join(', ')} — you landed on ${sol.target}.`,
    };
  }
  if (guess === sol.start) {
    return {
      ok: false,
      kind: 'wrong',
      message: `You entered the starting number ${sol.start}. Count forward ${sol.stepCount}!`,
    };
  }
  if (Math.abs(guess - sol.target) === 1) {
    return {
      ok: false,
      kind: 'off-by-one',
      message: `Almost! Start at ${sol.start} and count ${sol.stepCount} ${sol.stepCount === 1 ? 'step' : 'steps'} forward.`,
    };
  }
  return {
    ok: false,
    kind: 'wrong',
    message: sol.guidedHint,
  };
}

export type GkUnit1SprintProblem =
  | {
      kind: 'count-objects';
      key: string;
      tab: 'count-10';
      solution: CountingSolution;
      prompt: string;
      answer: string;
    }
  | {
      kind: 'count-forward';
      key: string;
      tab: 'count-10';
      forwardSolution: CountForwardSolution;
      prompt: string;
      answer: string;
    }
  | {
      kind: 'subitize-frame';
      key: string;
      tab: 'subitize-5-10';
      solution: CountingSolution;
      prompt: string;
      answer: string;
    };

export function getGkUnit1SprintKey(p: GkUnit1SprintProblem): string {
  return p.key;
}

function pickInt(min: number, max: number, rng: () => number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function generateGkUnit1SprintProblem(
  filter: 'all' | GkUnit1Tab = 'all',
  rng: () => number = Math.random,
  prevKey?: string
): GkUnit1SprintProblem {
  const arrangements: readonly CountingArrangement[] = ['line', 'array', 'circle', 'scatter'];
  const items: readonly CountingItemKind[] = ['star', 'apple', 'cube', 'duck'];

  for (let attempt = 0; attempt < 30; attempt++) {
    const roll = rng();
    const useSubitize =
      filter === 'subitize-5-10' || (filter === 'all' && roll < 0.45);

    if (useSubitize) {
      const useDots = rng() < 0.4;
      const count = useDots ? pickInt(1, 6, rng) : pickInt(1, 10, rng);
      const frameVariant: SubitizeFrameVariant = useDots
        ? 'dots'
        : count <= 5 && rng() < 0.4
          ? '5-frame'
          : '10-frame';
      const sol = solveCounting10(count, 'array', 'cube', frameVariant);
      const key = `gk-u1-sub-${frameVariant}-${count}`;
      if (key === prevKey && attempt < 25) continue;
      return {
        kind: 'subitize-frame',
        key,
        tab: 'subitize-5-10',
        solution: sol,
        prompt:
          frameVariant === 'dots'
            ? 'How many dots do you see?'
            : `How many counters are on the ${frameVariant}?`,
        answer: String(count),
      };
    }

    if (rng() < 0.35) {
      const start = pickInt(1, 8, rng);
      const stepCount = pickInt(1, Math.min(3, 10 - start), rng);
      const forwardSol = solveCountForward(start, stepCount);
      const key = `gk-u1-fwd-${start}-${stepCount}`;
      if (key === prevKey && attempt < 25) continue;
      return {
        kind: 'count-forward',
        key,
        tab: 'count-10',
        forwardSolution: forwardSol,
        prompt:
          stepCount === 1
            ? `Count forward from ${start}. What number comes next?`
            : `Start at ${start} and count forward ${stepCount}. What number do you land on?`,
        answer: String(forwardSol.target),
      };
    }

    const count = pickInt(1, 10, rng);
    const arrangement = arrangements[pickInt(0, arrangements.length - 1, rng)];
    const item = items[pickInt(0, items.length - 1, rng)];
    const sol = solveCounting10(count, arrangement, item, count <= 5 ? '5-frame' : '10-frame');
    const key = `gk-u1-cnt-${arrangement}-${item}-${count}`;
    if (key === prevKey && attempt < 25) continue;
    return {
      kind: 'count-objects',
      key,
      tab: 'count-10',
      solution: sol,
      prompt: `How many ${COUNTING_ITEM_LABELS[item].plural} are there?`,
      answer: String(count),
    };
  }

  const fallback = solveCounting10(6, 'array', 'star', '10-frame');
  return {
    kind: 'count-objects',
    key: 'gk-u1-fallback-6',
    tab: 'count-10',
    solution: fallback,
    prompt: 'How many stars are there?',
    answer: '6',
  };
}
