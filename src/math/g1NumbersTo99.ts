export type G1Unit4Tab = 'tens-ones' | 'chart-120';
export type CompareSymbol = '<' | '=' | '>';
export type Chart120Move = '+1' | '-1' | '+10' | '-10';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export interface DiagnosticFeedback {
  ok: boolean;
  kind:
    | 'correct'
    | 'invalid'
    | 'swapped-digits'
    | 'tens-as-ones'
    | 'ones-before-tens'
    | 'wrong-equal'
    | 'wrong-direction'
    | 'off-by-one'
    | 'wrong';
  message: string;
}

export interface NumbersTo99Preset {
  id: string;
  label: string;
  value: number;
  tab: G1Unit4Tab;
  note: string;
}

export const NUMBERS_TO_99_PRESETS: readonly NumbersTo99Preset[] = [
  {
    id: 'pv-40',
    label: '40 (Multiple of 10)',
    value: 40,
    tab: 'tens-ones',
    note: '4 tens and 0 ones — the 0 shows there are no leftover ones.',
  },
  {
    id: 'pv-16',
    label: '16 (Teen Number)',
    value: 16,
    tab: 'tens-ones',
    note: '1 ten and 6 ones make 16.',
  },
  {
    id: 'pv-53',
    label: '53 (Tens & Ones)',
    value: 53,
    tab: 'tens-ones',
    note: '5 tens rods (50) and 3 ones cubes (3).',
  },
  {
    id: 'chart-89',
    label: '89 (Crosses to 90)',
    value: 89,
    tab: 'chart-120',
    note: 'Look at what happens at the end of a row when you add +1 or +10.',
  },
  {
    id: 'chart-99',
    label: '99 (Crosses 100)',
    value: 99,
    tab: 'chart-120',
    note: '+1 lands on 100; +10 jumps straight down to 109.',
  },
  {
    id: 'chart-114',
    label: '114 (Past 100)',
    value: 114,
    tab: 'chart-120',
    note: 'Practice counting and jumping by 1s and 10s past 100 up to 120.',
  },
];

export interface Compare99Preset {
  id: string;
  label: string;
  a: number;
  b: number;
  note: string;
}

export const COMPARE_99_PRESETS: readonly Compare99Preset[] = [
  {
    id: 'cmp-27-72',
    label: '27 vs 72 (Swapped Digits)',
    a: 27,
    b: 72,
    note: 'Same digits, different places! Compare tens first (2 tens vs 7 tens).',
  },
  {
    id: 'cmp-46-42',
    label: '46 vs 42 (Same Tens)',
    a: 46,
    b: 42,
    note: 'Both have 4 tens, so compare the ones (6 ones vs 2 ones).',
  },
  {
    id: 'cmp-41-39',
    label: '41 vs 39 (Tens Decide First)',
    a: 41,
    b: 39,
    note: 'Even though 9 > 1 in the ones place, 4 tens > 3 tens!',
  },
  {
    id: 'cmp-64-64',
    label: '64 vs 64 (Equal)',
    a: 64,
    b: 64,
    note: 'Same tens and same ones means both numbers are equal (=).',
  },
];

export interface TwoDigitStep {
  stepNumber: number;
  title: string;
  narration: string;
  promptTitle: string;
  promptTip: string;
  revealTens: boolean;
  revealOnes: boolean;
  revealTotal: boolean;
}

export interface TwoDigitDecomposition {
  value: number;
  tens: number;
  ones: number;
  expandedForm: string;
  unitForm: string;
  wordForm: string;
  steps: TwoDigitStep[];
}

export interface Chart120Step {
  stepNumber: number;
  title: string;
  narration: string;
  promptTitle: string;
  promptTip: string;
  revealTarget: boolean;
}

export interface Chart120NeighborResult {
  valid: boolean;
  from: number;
  move: Chart120Move;
  to: number | null;
  crossedTen: boolean;
  explanation: string;
  steps: Chart120Step[];
  error?: string;
}

export interface CompareTwoDigitStep {
  stepNumber: number;
  title: string;
  narration: string;
  promptTitle: string;
  promptTip: string;
  focusPlace: 'tens' | 'ones' | 'symbol';
  revealSymbol: boolean;
}

export interface CompareTwoDigitResult {
  a: number;
  b: number;
  symbol: CompareSymbol;
  explanation: string;
  steps: CompareTwoDigitStep[];
}

export type G1Unit4SprintProblem =
  | {
      kind: 'tens-ones';
      subKind: 'value' | 'tens' | 'ones';
      key: string;
      tab: 'tens-ones';
      value: number;
      decomposition: TwoDigitDecomposition;
      prompt: string;
      answer: string;
    }
  | {
      kind: 'compare';
      key: string;
      tab: 'tens-ones';
      a: number;
      b: number;
      comparison: CompareTwoDigitResult;
      prompt: string;
      answer: CompareSymbol;
    }
  | {
      kind: 'chart-120';
      key: string;
      tab: 'chart-120';
      from: number;
      move: Chart120Move;
      neighbor: Chart120NeighborResult;
      prompt: string;
      answer: string;
    };

const ONES_WORDS = [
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
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
] as const;

const TENS_WORDS = [
  '',
  '',
  'twenty',
  'thirty',
  'forty',
  'fifty',
  'sixty',
  'seventy',
  'eighty',
  'ninety',
] as const;

export function formatG1PlaceUnit(count: number, singular: string, plural?: string): string {
  const pluralForm = plural ?? `${singular}s`;
  return count === 1 ? `1 ${singular}` : `${count} ${pluralForm}`;
}

export function numberToWordFormG1(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 120) {
    throw new Error('Number must be a whole number from 0 to 120.');
  }
  if (n < 20) return ONES_WORDS[n];
  if (n < 100) {
    const t = Math.floor(n / 10);
    const o = n % 10;
    return o > 0 ? `${TENS_WORDS[t]}-${ONES_WORDS[o]}` : TENS_WORDS[t];
  }
  if (n === 100) return 'one hundred';
  const rem = n - 100;
  return `one hundred ${numberToWordFormG1(rem)}`;
}

export function validateNumberTo99(n: number): ValidationResult {
  if (!Number.isInteger(n) || n < 0 || n > 99) {
    return { valid: false, error: 'Enter a whole number from 0 to 99.' };
  }
  return { valid: true };
}

export function validateNumberTo120(n: number): ValidationResult {
  if (!Number.isInteger(n) || n < 1 || n > 120) {
    return { valid: false, error: 'Enter a whole number from 1 to 120 on the 120-chart.' };
  }
  return { valid: true };
}

export function decomposeTwoDigit(n: number): TwoDigitDecomposition {
  const check = validateNumberTo99(n);
  if (!check.valid) {
    throw new Error(check.error ?? 'Number must be an integer from 0 to 99.');
  }

  const tens = Math.floor(n / 10);
  const ones = n % 10;
  const expandedForm =
    tens > 0 && ones > 0
      ? `${tens * 10} + ${ones}`
      : tens > 0
        ? `${tens * 10}`
        : `${ones}`;

  const unitParts: string[] = [];
  if (tens > 0) unitParts.push(formatG1PlaceUnit(tens, 'ten'));
  if (ones > 0 || unitParts.length === 0) unitParts.push(formatG1PlaceUnit(ones, 'one'));
  const unitForm = unitParts.join(', ');
  const wordForm = numberToWordFormG1(n);

  const steps: TwoDigitStep[] = [
    {
      stepNumber: 1,
      title: 'Count the tens rods',
      narration: `Count ${formatG1PlaceUnit(tens, 'ten')}, worth ${tens * 10}.`,
      promptTitle: 'Step 1: How many tens rods are shown?',
      promptTip: 'Each tall ten-rod is a bundle of 10 ones.',
      revealTens: true,
      revealOnes: false,
      revealTotal: false,
    },
    {
      stepNumber: 2,
      title: 'Count the ones cubes',
      narration: `Count ${formatG1PlaceUnit(ones, 'one')}, worth ${ones}.`,
      promptTitle: 'Step 2: How many single ones cubes are shown?',
      promptTip: 'Count the single cubes in the ones column.',
      revealTens: true,
      revealOnes: true,
      revealTotal: false,
    },
    {
      stepNumber: 3,
      title: 'Write the 2-digit number',
      narration: `${unitForm} ${
        (tens === 1 && ones === 0) || (tens === 0 && ones === 1) ? 'makes' : 'make'
      } ${n} (${expandedForm} = ${n}).`,
      promptTitle: 'Step 3: What number do the tens and ones make?',
      promptTip: 'Write the tens digit first and the ones digit second.',
      revealTens: true,
      revealOnes: true,
      revealTotal: true,
    },
  ];

  return {
    value: n,
    tens,
    ones,
    expandedForm,
    unitForm,
    wordForm,
    steps,
  };
}

export function getChart120Neighbor(n: number, move: Chart120Move): Chart120NeighborResult {
  const check = validateNumberTo120(n);
  if (!check.valid) {
    return {
      valid: false,
      from: n,
      move,
      to: null,
      crossedTen: false,
      explanation: check.error ?? 'Start number must be between 1 and 120.',
      steps: [],
      error: check.error,
    };
  }

  const delta = move === '+1' ? 1 : move === '-1' ? -1 : move === '+10' ? 10 : -10;
  const to = n + delta;
  if (to < 1 || to > 120) {
    const err = `Moving ${move} from ${n} goes outside the 1–120 chart.`;
    return {
      valid: false,
      from: n,
      move,
      to: null,
      crossedTen: false,
      explanation: err,
      steps: [],
      error: err,
    };
  }

  const crossedTen = Math.floor((n - 1) / 10) !== Math.floor((to - 1) / 10);

  const explanation =
    move === '+1'
      ? crossedTen
        ? `Start at ${n} at the end of the row and wrap down to the start of the next row to land on ${to}.`
        : `Start at ${n} and move 1 square to the right to land on ${to}.`
      : move === '-1'
        ? crossedTen
          ? `Start at ${n} at the start of the row and wrap up to the end of the previous row to land on ${to}.`
          : `Start at ${n} and move 1 square to the left to land on ${to}.`
        : move === '+10'
          ? `Start at ${n} and move 1 row down (+10, keeping the ones digit the same) to land on ${to}.`
          : `Start at ${n} and move 1 row up (−10, keeping the ones digit the same) to land on ${to}.`;

  const step1Tip =
    move === '+10'
      ? 'Moving +10 jumps 1 row straight down while the ones digit stays the same.'
      : move === '-10'
        ? 'Moving −10 jumps 1 row straight up while the ones digit stays the same.'
        : move === '+1'
          ? crossedTen
            ? 'At the end of a row, +1 wraps down to the start of the next row.'
            : 'Moving +1 steps 1 square to the right along the same row.'
          : crossedTen
            ? 'At the start of a row, −1 wraps up to the end of the previous row.'
            : 'Moving −1 steps 1 square to the left along the same row.';

  const step2Tip =
    move === '+10'
      ? `Keep the ones digit (${n % 10}) and jump 1 row down (+1 ten).`
      : move === '-10'
        ? `Keep the ones digit (${n % 10}) and jump 1 row up (−1 ten).`
        : move === '+1'
          ? crossedTen
            ? 'Wrap down from the end of the row to the first square of the next row.'
            : 'Count 1 square to the right along the row.'
          : crossedTen
            ? 'Wrap up from the start of the row to the last square of the previous row.'
            : 'Count 1 square to the left along the row.';

  const steps: Chart120Step[] = [
    {
      stepNumber: 1,
      title: `Find ${n} on the 120-chart`,
      narration: `Locate ${n} on the chart before moving ${move}.`,
      promptTitle: `Step 1: Start at ${n}`,
      promptTip: step1Tip,
      revealTarget: false,
    },
    {
      stepNumber: 2,
      title: `Move ${move} to ${to}`,
      narration: explanation,
      promptTitle: `Step 2: What number is ${move} from ${n}?`,
      promptTip: step2Tip,
      revealTarget: true,
    },
  ];

  return {
    valid: true,
    from: n,
    move,
    to,
    crossedTen,
    explanation,
    steps,
  };
}

export function compareTwoDigit(a: number, b: number): CompareTwoDigitResult {
  if (!validateNumberTo99(a).valid || !validateNumberTo99(b).valid) {
    throw new Error('Both numbers must be whole numbers from 0 to 99.');
  }

  const aTens = Math.floor(a / 10);
  const aOnes = a % 10;
  const bTens = Math.floor(b / 10);
  const bOnes = b % 10;
  const symbol: CompareSymbol = a < b ? '<' : a > b ? '>' : '=';

  const explanation =
    a === b
      ? `${a} and ${b} have the same tens (${aTens}) and the same ones (${aOnes}), so ${a} = ${b}.`
      : aTens !== bTens
        ? `Compare tens first: ${formatG1PlaceUnit(aTens, 'ten')} vs ${formatG1PlaceUnit(bTens, 'ten')}, so ${a} ${symbol} ${b}.`
        : `Tens match (${aTens}), so compare ones: ${formatG1PlaceUnit(aOnes, 'one')} vs ${formatG1PlaceUnit(bOnes, 'one')}, so ${a} ${symbol} ${b}.`;

  const steps: CompareTwoDigitStep[] = [
    {
      stepNumber: 1,
      title: 'Compare the tens place first',
      narration: `${a} has ${formatG1PlaceUnit(aTens, 'ten')} and ${b} has ${formatG1PlaceUnit(bTens, 'ten')}.${
        aTens !== bTens ? ' The tens already decide!' : ' Tens are equal — check the ones next.'
      }`,
      promptTitle: `Step 1: Compare the tens in ${a} and ${b}`,
      promptTip: 'Always compare the tens place before looking at the ones place.',
      focusPlace: 'tens',
      revealSymbol: false,
    },
  ];

  if (aTens === bTens) {
    steps.push({
      stepNumber: 2,
      title: 'Compare the ones place',
      narration: `${a} has ${formatG1PlaceUnit(aOnes, 'one')} and ${b} has ${formatG1PlaceUnit(bOnes, 'one')}.`,
      promptTitle: `Step 2: Compare the ones in ${a} and ${b}`,
      promptTip: 'Since the tens are equal, look at the ones cubes.',
      focusPlace: 'ones',
      revealSymbol: false,
    });
  }

  steps.push({
    stepNumber: steps.length + 1,
    title: `Choose ${symbol}`,
    narration: explanation,
    promptTitle: `Step ${steps.length + 1}: Choose <, =, or > for ${a} ___ ${b}`,
    promptTip: 'The wide opening of < or > faces the greater number.',
    focusPlace: 'symbol',
    revealSymbol: true,
  });

  return {
    a,
    b,
    symbol,
    explanation,
    steps,
  };
}

export function getTensOnesFeedback(
  raw: string,
  target: number,
  mode: 'value' | 'tens' | 'ones' = 'value'
): DiagnosticFeedback {
  const trimmed = raw.trim();
  if (!trimmed || !/^-?\d+$/.test(trimmed)) {
    return { ok: false, kind: 'invalid', message: 'Enter a whole number.' };
  }
  const guess = Number.parseInt(trimmed, 10);
  if (guess === target) {
    return {
      ok: true,
      kind: 'correct',
      message: `Spot on! ${target} matches the tens and ones.`,
    };
  }

  if (mode === 'tens') {
    if (target > 0 && guess === target * 10) {
      return {
        ok: false,
        kind: 'tens-as-ones',
        message: 'That is the value of the tens! Count how many tens rods are in the tens place.',
      };
    }
    if (Math.abs(guess - target) === 1) {
      return {
        ok: false,
        kind: 'off-by-one',
        message: 'Off by 1! Recount the tens rods carefully.',
      };
    }
    return {
      ok: false,
      kind: 'wrong',
      message: 'Count only the groups of 10 (tens rods).',
    };
  }

  if (mode === 'ones') {
    if (Math.abs(guess - target) === 1) {
      return {
        ok: false,
        kind: 'off-by-one',
        message: 'Off by 1! Recount the single ones cubes.',
      };
    }
    return {
      ok: false,
      kind: 'wrong',
      message: 'Count only the leftover single ones cubes.',
    };
  }

  // mode === 'value'
  const tens = Math.floor(target / 10);
  const ones = target % 10;
  const swapped = ones * 10 + tens;
  if (tens !== ones && ones > 0 && target >= 10 && guess === swapped) {
    return {
      ok: false,
      kind: 'swapped-digits',
      message: 'Check the order of the digits! Write the number of tens first and the ones second.',
    };
  }

  if (
    (tens > 0 && ones === 0 && guess === tens) ||
    (tens > 0 && guess === tens + ones)
  ) {
    return {
      ok: false,
      kind: 'tens-as-ones',
      message: 'Each ten rod stands for 10, not 1! Count by 10s for the tens rods, then add the ones.',
    };
  }

  if (Math.abs(guess - target) === 1) {
    return {
      ok: false,
      kind: 'off-by-one',
      message: 'Off by 1! Recount the ones cubes carefully.',
    };
  }

  return {
    ok: false,
    kind: 'wrong',
    message: 'Count the tens by 10s first, then count on the single ones.',
  };
}

export function getCompare99Feedback(
  rawSymbol: string,
  a: number,
  b: number
): DiagnosticFeedback {
  const sym = rawSymbol.trim();
  if (sym !== '<' && sym !== '=' && sym !== '>') {
    return { ok: false, kind: 'invalid', message: 'Choose <, =, or >.' };
  }
  const cmp = compareTwoDigit(a, b);
  if (sym === cmp.symbol) {
    return { ok: true, kind: 'correct', message: cmp.explanation };
  }

  const aTens = Math.floor(a / 10);
  const bTens = Math.floor(b / 10);
  const aOnes = a % 10;
  const bOnes = b % 10;

  if (sym === '=' && a !== b) {
    return {
      ok: false,
      kind: 'wrong-equal',
      message: 'Look closely at both the tens and the ones — these two numbers are not equal.',
    };
  }

  if (aTens !== bTens && ((aTens > bTens && aOnes < bOnes) || (aTens < bTens && aOnes > bOnes))) {
    return {
      ok: false,
      kind: 'ones-before-tens',
      message: 'Compare the tens place FIRST before looking at the ones digits!',
    };
  }

  return {
    ok: false,
    kind: 'wrong-direction',
    message: 'Remember the wide opening of < or > always opens toward the greater number. Check tens first, then ones.',
  };
}

export function getG1Unit4SprintKey(p: G1Unit4SprintProblem): string {
  return p.key;
}

function pickInt(min: number, max: number, rng: () => number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function generateG1Unit4SprintProblem(
  filter: 'all' | G1Unit4Tab = 'all',
  rng: () => number = Math.random,
  prevKey?: string
): G1Unit4SprintProblem {
  const moves: readonly Chart120Move[] = ['+1', '-1', '+10', '-10'];

  for (let attempt = 0; attempt < 30; attempt++) {
    const useChart = filter === 'chart-120' || (filter === 'all' && rng() < 0.4);

    if (useChart) {
      const move = moves[pickInt(0, moves.length - 1, rng)];
      const minStart = move === '-10' ? 11 : move === '-1' ? 2 : 1;
      const maxStart = move === '+10' ? 110 : move === '+1' ? 119 : 120;
      const from = pickInt(minStart, maxStart, rng);
      const neighbor = getChart120Neighbor(from, move);
      if (!neighbor.valid || neighbor.to === null) continue;
      const key = `g1-120-${from}-${move}`;
      if (key === prevKey && attempt < 25) continue;
      return {
        kind: 'chart-120',
        key,
        tab: 'chart-120',
        from,
        move,
        neighbor,
        prompt: `On the 120-chart, what number is ${move} from ${from}?`,
        answer: String(neighbor.to),
      };
    }

    if (rng() < 0.45) {
      // Compare two-digit numbers
      const a = pickInt(11, 99, rng);
      let b = pickInt(11, 99, rng);
      if (rng() < 0.25) {
        const tens = Math.floor(a / 10);
        const ones = a % 10;
        if (tens !== ones && ones > 0) {
          b = ones * 10 + tens;
        }
      }
      const comparison = compareTwoDigit(a, b);
      const key = `g1-cmp-${a}-${b}`;
      if (key === prevKey && attempt < 25) continue;
      return {
        kind: 'compare',
        key,
        tab: 'tens-ones',
        a,
        b,
        comparison,
        prompt: `Compare: ${a} ___ ${b}`,
        answer: comparison.symbol,
      };
    }

    const value = pickInt(10, 99, rng);
    const decomposition = decomposeTwoDigit(value);
    const subRoll = rng();
    const subKind: 'value' | 'tens' | 'ones' =
      subRoll < 0.5 ? 'value' : subRoll < 0.75 ? 'tens' : 'ones';
    const expected =
      subKind === 'value' ? value : subKind === 'tens' ? decomposition.tens : decomposition.ones;
    const prompt =
      subKind === 'value'
        ? `What number has ${decomposition.unitForm}?`
        : subKind === 'tens'
          ? `How many tens are in ${value}?`
          : `How many ones are in ${value}?`;
    const key = `g1-pv-${subKind}-${value}`;
    if (key === prevKey && attempt < 25) continue;
    return {
      kind: 'tens-ones',
      subKind,
      key,
      tab: 'tens-ones',
      value,
      decomposition,
      prompt,
      answer: String(expected),
    };
  }

  const fallback = decomposeTwoDigit(40);
  return {
    kind: 'tens-ones',
    subKind: 'value',
    key: 'g1-pv-value-40-fallback',
    tab: 'tens-ones',
    value: 40,
    decomposition: fallback,
    prompt: `What number has ${fallback.unitForm}?`,
    answer: '40',
  };
}
