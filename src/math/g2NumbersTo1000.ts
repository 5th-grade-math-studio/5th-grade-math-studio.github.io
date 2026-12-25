export type G2Unit5Tab = 'place-value' | 'skip-count' | 'compare';
export type CompareSymbol = '<' | '=' | '>';
export type SkipStep = 5 | 10 | 100;
export type SkipDirection = 'up' | 'down';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export interface PlaceValue1000Decomposition {
  value: number;
  thousands: number;
  hundreds: number;
  tens: number;
  ones: number;
  /** Number of hundreds flats used in concrete 0..1000 display (1000 => 10 hundreds or 1 thousand). */
  displayHundreds: number;
  expandedForm: string;
  wordForm: string;
  unitForm: string;
}

export interface PlaceValue1000Preset {
  id: string;
  label: string;
  value: number;
  note: string;
}

export interface SkipCountPreset {
  id: string;
  label: string;
  start: number;
  step: SkipStep;
  direction: SkipDirection;
  count: number;
}

export interface Compare1000Preset {
  id: string;
  label: string;
  a: number;
  b: number;
  note: string;
}

export interface SkipCountSequenceResult {
  start: number;
  step: SkipStep;
  direction: SkipDirection;
  values: number[];
  jumps: number[];
  narration: string;
}

export interface DiagnosticFeedback {
  ok: boolean;
  kind: string;
  message: string;
}

export interface PlaceValue1000DemoStep {
  stepNumber: number;
  title: string;
  narration: string;
  revealHundreds: boolean;
  revealTens: boolean;
  revealOnes: boolean;
  revealExpanded: boolean;
  revealTotal: boolean;
}

export interface SkipCountDemoStep {
  stepNumber: number;
  title: string;
  narration: string;
  revealedJumps: number;
  revealEnd: boolean;
}

export interface Compare1000DemoStep {
  stepNumber: number;
  title: string;
  narration: string;
  focusPlace: 'hundreds' | 'tens' | 'ones' | 'symbol';
  revealSymbol: boolean;
}

export type G2Unit5SprintProblem =
  | {
      kind: 'place-value';
      subKind: 'value' | 'digit-value' | 'hundreds-count';
      id: string;
      key: string;
      tab: 'place-value';
      value: number;
      decomposition: PlaceValue1000Decomposition;
      prompt: string;
      expected: number;
      answer: string;
      explanation: string;
    }
  | {
      kind: 'skip-count';
      id: string;
      key: string;
      tab: 'skip-count';
      start: number;
      step: SkipStep;
      direction: SkipDirection;
      values: number[];
      missingIdx: number;
      prompt: string;
      expected: number;
      answer: string;
      explanation: string;
    }
  | {
      kind: 'compare';
      id: string;
      key: string;
      tab: 'compare';
      a: number;
      b: number;
      expected: CompareSymbol;
      prompt: string;
      answer: CompareSymbol;
      explanation: string;
    };

export const PLACE_VALUE_1000_PRESETS: readonly PlaceValue1000Preset[] = [
  { id: 'pv-342', label: '342', value: 342, note: 'All three places non-zero' },
  { id: 'pv-407', label: '407', value: 407, note: 'Zero tens placeholder' },
  { id: 'pv-580', label: '580', value: 580, note: 'Zero ones placeholder' },
  { id: 'pv-1000', label: '1,000', value: 1000, note: 'Ten hundreds make 1 thousand' },
  { id: 'pv-265', label: '265', value: 265, note: 'Everyday 3-digit value' },
];

export const SKIP_COUNT_PRESETS: readonly SkipCountPreset[] = [
  { id: 'sc-100-up', label: '240 by +100s', start: 240, step: 100, direction: 'up', count: 5 },
  { id: 'sc-10-roll', label: '275 by +10s', start: 275, step: 10, direction: 'up', count: 5 },
  { id: 'sc-5-up', label: '185 by +5s', start: 185, step: 5, direction: 'up', count: 5 },
  { id: 'sc-10-down', label: '520 by −10s', start: 520, step: 10, direction: 'down', count: 5 },
  { id: 'sc-100-down', label: '730 by −100s', start: 730, step: 100, direction: 'down', count: 5 },
];

export const COMPARE_1000_PRESETS: readonly Compare1000Preset[] = [
  { id: 'cmp-hundreds', label: '312 vs 289', a: 312, b: 289, note: 'Hundreds decide first' },
  { id: 'cmp-tens', label: '462 vs 439', a: 462, b: 439, note: 'Same hundreds — compare tens' },
  { id: 'cmp-ones', label: '745 vs 748', a: 745, b: 748, note: 'Same hundreds and tens' },
  { id: 'cmp-equal', label: '605 vs 605', a: 605, b: 605, note: 'Equal place values' },
];

export function formatPluralUnit(count: number, singular: string, plural: string): string {
  return count === 1 ? `1 ${singular}` : `${count} ${plural}`;
}

export function validateNumberTo1000(n: number): ValidationResult {
  if (!Number.isInteger(n) || n < 0 || n > 1000) {
    return {
      valid: false,
      error: 'Enter a whole number from 0 to 1,000.',
    };
  }
  return { valid: true };
}

export function validateNumberInputTo1000(
  raw: string,
  min = 0,
  max = 1000,
  label = 'Number'
): { valid: boolean; value: number; error?: string } {
  const cleaned = raw.trim().replace(/,/g, '');
  if (!cleaned) {
    return { valid: false, value: 0, error: `Enter a whole number for ${label}.` };
  }
  if (!/^\d+$/.test(cleaned)) {
    return { valid: false, value: 0, error: `${label} must use digits 0–9 only.` };
  }
  const n = Number.parseInt(cleaned, 10);
  if (!Number.isSafeInteger(n) || n < min || n > max) {
    return {
      valid: false,
      value: 0,
      error: `${label} must be between ${min.toLocaleString('en-US')} and ${max.toLocaleString('en-US')}.`,
    };
  }
  return { valid: true, value: n };
}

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

export function numberToWordForm(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 1000) {
    throw new Error('Number must be an integer from 0 to 1,000.');
  }
  if (n === 0) return 'zero';
  if (n === 1000) return 'one thousand';

  const parts: string[] = [];
  const h = Math.floor(n / 100);
  const rem = n % 100;
  if (h > 0) {
    parts.push(`${ONES_WORDS[h]} hundred`);
  }
  if (rem > 0) {
    if (rem < 20) {
      parts.push(ONES_WORDS[rem]);
    } else {
      const t = Math.floor(rem / 10);
      const o = rem % 10;
      parts.push(o > 0 ? `${TENS_WORDS[t]}-${ONES_WORDS[o]}` : TENS_WORDS[t]);
    }
  }
  return parts.join(' ');
}

export function decomposeNumberTo1000(n: number): PlaceValue1000Decomposition {
  const check = validateNumberTo1000(n);
  if (!check.valid) {
    throw new Error(check.error);
  }

  const thousands = n === 1000 ? 1 : 0;
  const hundreds = n === 1000 ? 0 : Math.floor(n / 100);
  const tens = Math.floor((n % 100) / 10);
  const ones = n % 10;
  const displayHundreds = Math.floor(n / 100);

  const expandedParts: string[] = [];
  if (thousands > 0) expandedParts.push('1,000');
  if (hundreds > 0) expandedParts.push(String(hundreds * 100));
  if (tens > 0) expandedParts.push(String(tens * 10));
  if (ones > 0 || expandedParts.length === 0) expandedParts.push(String(ones));

  const unitParts: string[] = [];
  if (thousands > 0) {
    unitParts.push(`${formatPluralUnit(thousands, 'thousand', 'thousands')} (10 hundreds)`);
  } else {
    if (hundreds > 0) unitParts.push(formatPluralUnit(hundreds, 'hundred', 'hundreds'));
    if (tens > 0) unitParts.push(formatPluralUnit(tens, 'ten', 'tens'));
    if (ones > 0 || unitParts.length === 0) unitParts.push(formatPluralUnit(ones, 'one', 'ones'));
  }

  return {
    value: n,
    thousands,
    hundreds,
    tens,
    ones,
    displayHundreds,
    expandedForm: expandedParts.join(' + '),
    wordForm: numberToWordForm(n),
    unitForm: unitParts.join(', '),
  };
}

export function buildPlaceValue1000DemoSteps(n: number): PlaceValue1000DemoStep[] {
  const d = decomposeNumberTo1000(n);
  const formatted = n.toLocaleString('en-US');

  if (n === 1000) {
    return [
      {
        stepNumber: 1,
        title: 'Bundle 10 Hundreds Flats',
        narration: '10 hundreds flats bundle together to make 1 thousand (1,000).',
        revealHundreds: true,
        revealTens: false,
        revealOnes: false,
        revealExpanded: false,
        revealTotal: false,
      },
      {
        stepNumber: 2,
        title: 'Check Zero Tens',
        narration: 'There are 0 tens rods left over, so the tens digit is 0.',
        revealHundreds: true,
        revealTens: true,
        revealOnes: false,
        revealExpanded: false,
        revealTotal: false,
      },
      {
        stepNumber: 3,
        title: 'Check Zero Ones',
        narration: 'There are 0 ones cubes left over, so the ones digit is 0.',
        revealHundreds: true,
        revealTens: true,
        revealOnes: true,
        revealExpanded: false,
        revealTotal: false,
      },
      {
        stepNumber: 4,
        title: 'Read All Forms of 1,000',
        narration: 'Standard form: 1,000. Word form: one thousand. 10 hundreds equal 1 thousand.',
        revealHundreds: true,
        revealTens: true,
        revealOnes: true,
        revealExpanded: true,
        revealTotal: true,
      },
    ];
  }

  return [
    {
      stepNumber: 1,
      title: 'Count the Hundreds Flats',
      narration: `Count ${formatPluralUnit(d.hundreds, 'hundred', 'hundreds')}, worth ${d.hundreds * 100}.`,
      revealHundreds: true,
      revealTens: false,
      revealOnes: false,
      revealExpanded: false,
      revealTotal: false,
    },
    {
      stepNumber: 2,
      title: 'Count the Tens Rods',
      narration: `Count ${formatPluralUnit(d.tens, 'ten', 'tens')}, worth ${d.tens * 10}.`,
      revealHundreds: true,
      revealTens: true,
      revealOnes: false,
      revealExpanded: false,
      revealTotal: false,
    },
    {
      stepNumber: 3,
      title: 'Count the Ones Cubes',
      narration: `Count ${formatPluralUnit(d.ones, 'one', 'ones')}, worth ${d.ones}.`,
      revealHundreds: true,
      revealTens: true,
      revealOnes: true,
      revealExpanded: false,
      revealTotal: false,
    },
    {
      stepNumber: 4,
      title: `Put Together ${formatted}`,
      narration: `${d.expandedForm} = ${formatted} (${d.wordForm}).`,
      revealHundreds: true,
      revealTens: true,
      revealOnes: true,
      revealExpanded: true,
      revealTotal: true,
    },
  ];
}

export function buildSkipCountSequence(
  start: number,
  step: SkipStep,
  count = 5,
  direction: SkipDirection = 'up'
): SkipCountSequenceResult {
  const safeCount = Math.max(2, Math.min(8, Math.round(count)));
  const signedStep = direction === 'up' ? step : -step;
  const values: number[] = [start];
  const jumps: number[] = [];

  for (let i = 1; i < safeCount; i++) {
    const next = values[i - 1] + signedStep;
    if (next < 0 || next > 1000) break;
    values.push(next);
    jumps.push(signedStep);
  }

  const end = values[values.length - 1];
  const actionWord = direction === 'up' ? 'forward' : 'backward';
  const narration = `Start at ${start} and skip-count ${actionWord} by ${step}s: ${values.join(', ')} (ending at ${end}).`;

  return {
    start,
    step,
    direction,
    values,
    jumps,
    narration,
  };
}

export function buildSkipCountDemoSteps(seq: SkipCountSequenceResult): SkipCountDemoStep[] {
  const steps: SkipCountDemoStep[] = [
    {
      stepNumber: 1,
      title: `Start at ${seq.start}`,
      narration: `Place the marker at ${seq.start}. Each hop will move ${
        seq.direction === 'up' ? `+${seq.step}` : `−${seq.step}`
      }.`,
      revealedJumps: 0,
      revealEnd: false,
    },
  ];

  for (let i = 0; i < seq.jumps.length; i++) {
    const from = seq.values[i];
    const to = seq.values[i + 1];
    const jumpLabel = seq.jumps[i] >= 0 ? `+${seq.jumps[i]}` : String(seq.jumps[i]);
    const isLast = i === seq.jumps.length - 1;
    steps.push({
      stepNumber: i + 2,
      title: `Hop ${jumpLabel} to ${to}`,
      narration: `From ${from}, hop ${jumpLabel} to land on ${to}.${
        Math.floor(from / 100) !== Math.floor(to / 100) ? ' Notice the hundreds digit changes!' : ''
      }`,
      revealedJumps: i + 1,
      revealEnd: isLast,
    });
  }

  return steps;
}

export function compareNumbersTo1000(a: number, b: number): { symbol: CompareSymbol; reason: string } {
  if (!validateNumberTo1000(a).valid || !validateNumberTo1000(b).valid) {
    throw new Error('Both numbers must be integers from 0 to 1,000.');
  }

  if (a === b) {
    return {
      symbol: '=',
      reason: `${a} and ${b} have the exact same hundreds, tens, and ones, so ${a} = ${b}.`,
    };
  }

  const symbol: CompareSymbol = a < b ? '<' : '>';
  const aH = Math.floor(a / 100);
  const bH = Math.floor(b / 100);
  const aT = Math.floor((a % 100) / 10);
  const bT = Math.floor((b % 100) / 10);
  const aO = a % 10;
  const bO = b % 10;

  if (aH !== bH) {
    return {
      symbol,
      reason: `Compare hundreds first: ${formatPluralUnit(aH, 'hundred', 'hundreds')} vs ${formatPluralUnit(
        bH,
        'hundred',
        'hundreds'
      )}, so ${a} ${symbol} ${b}.`,
    };
  }
  if (aT !== bT) {
    return {
      symbol,
      reason: `Hundreds match (${aH}), so compare tens: ${formatPluralUnit(aT, 'ten', 'tens')} vs ${formatPluralUnit(
        bT,
        'ten',
        'tens'
      )}, so ${a} ${symbol} ${b}.`,
    };
  }
  return {
    symbol,
    reason: `Hundreds and tens match, so compare ones: ${formatPluralUnit(aO, 'one', 'ones')} vs ${formatPluralUnit(
      bO,
      'one',
      'ones'
    )}, so ${a} ${symbol} ${b}.`,
  };
}

export function buildCompare1000DemoSteps(a: number, b: number): Compare1000DemoStep[] {
  const cmp = compareNumbersTo1000(a, b);
  const aH = Math.floor(a / 100);
  const bH = Math.floor(b / 100);
  const aT = Math.floor((a % 100) / 10);
  const bT = Math.floor((b % 100) / 10);
  const aO = a % 10;
  const bO = b % 10;

  const steps: Compare1000DemoStep[] = [
    {
      stepNumber: 1,
      title: 'Check the Hundreds Place First',
      narration: `${a} has ${formatPluralUnit(aH, 'hundred', 'hundreds')} and ${b} has ${formatPluralUnit(
        bH,
        'hundred',
        'hundreds'
      )}.${aH !== bH ? ' The hundreds already decide!' : ' They match — check the tens next.'}`,
      focusPlace: 'hundreds',
      revealSymbol: false,
    },
  ];

  if (aH === bH) {
    steps.push({
      stepNumber: 2,
      title: 'Compare the Tens Place',
      narration: `${a} has ${formatPluralUnit(aT, 'ten', 'tens')} and ${b} has ${formatPluralUnit(
        bT,
        'ten',
        'tens'
      )}.${aT !== bT ? ' The tens decide!' : ' Tens match too — check the ones next.'}`,
      focusPlace: 'tens',
      revealSymbol: false,
    });
  }

  if (aH === bH && aT === bT) {
    steps.push({
      stepNumber: 3,
      title: 'Compare the Ones Place',
      narration: `${a} has ${formatPluralUnit(aO, 'one', 'ones')} and ${b} has ${formatPluralUnit(
        bO,
        'one',
        'ones'
      )}.`,
      focusPlace: 'ones',
      revealSymbol: false,
    });
  }

  steps.push({
    stepNumber: steps.length + 1,
    title: `Write ${a} ${cmp.symbol} ${b}`,
    narration: cmp.reason,
    focusPlace: 'symbol',
    revealSymbol: true,
  });

  return steps;
}

export function getPlaceValue1000Feedback(
  guessRaw: string,
  expected: number,
  kind: 'value' | 'digit-value' | 'hundreds-count'
): DiagnosticFeedback {
  const cleaned = guessRaw.trim().replace(/,/g, '');
  if (!cleaned || !/^\d+$/.test(cleaned)) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Type a whole number using digits 0–9.',
    };
  }

  const guess = Number.parseInt(cleaned, 10);
  if (guess === expected) {
    return {
      ok: true,
      kind: 'correct',
      message: `Spot on! ${expected.toLocaleString('en-US')} matches the place-value blocks.`,
    };
  }

  if (kind === 'hundreds-count') {
    if (guess === expected * 100) {
      return {
        ok: false,
        kind: 'value-vs-count',
        message: 'That is the total value of the hundreds. Count how many hundred-flats make that amount.',
      };
    }
    return {
      ok: false,
      kind: 'wrong',
      message: 'Remember: 10 tens bundle to make 1 hundred, and 10 hundreds bundle to make 1,000.',
    };
  }

  if (kind === 'digit-value') {
    if (expected >= 100 && guess === Math.floor(expected / 100)) {
      return {
        ok: false,
        kind: 'digit-vs-value',
        message: 'You entered just the digit. Multiply that digit by 100 to give its hundreds value!',
      };
    }
    if (expected >= 10 && expected < 100 && guess === Math.floor(expected / 10)) {
      return {
        ok: false,
        kind: 'digit-vs-value',
        message: 'You entered just the digit. Because it sits in the tens place, it stands for groups of 10.',
      };
    }
    return {
      ok: false,
      kind: 'wrong',
      message: 'Check which column (Hundreds, Tens, or Ones) the digit sits in to find its value.',
    };
  }

  // kind === 'value': check zero-placeholder traps like 407 -> 47 or 470, or 580 -> 58
  const h = Math.floor(expected / 100);
  const t = Math.floor((expected % 100) / 10);
  const o = expected % 10;

  if (t === 0 && h > 0 && o > 0 && guess === h * 10 + o) {
    return {
      ok: false,
      kind: 'zero-placeholder-dropped',
      message: 'Keep a 0 in the tens place when there are 0 tens rods — otherwise the hundreds shrink into tens!',
    };
  }
  if (o === 0 && h > 0 && t > 0 && guess === h * 10 + t) {
    return {
      ok: false,
      kind: 'zero-placeholder-dropped',
      message: 'Keep a 0 in the ones place when there are 0 ones cubes so the hundreds stay in the hundreds place!',
    };
  }
  if (t === 0 && o > 0 && guess === h * 100 + o * 10) {
    return {
      ok: false,
      kind: 'zero-swapped-place',
      message: 'Check the tens and ones columns carefully — the single cubes belong in the ones place, not tens.',
    };
  }

  return {
    ok: false,
    kind: 'wrong',
    message: 'Count the Hundreds flats, Tens rods, and Ones cubes in each column, using 0 for any empty column.',
  };
}

export function getCompare1000Feedback(
  guess: CompareSymbol,
  a: number,
  b: number
): DiagnosticFeedback {
  const { symbol, reason } = compareNumbersTo1000(a, b);
  if (guess === symbol) {
    return {
      ok: true,
      kind: 'correct',
      message: reason,
    };
  }

  const aH = Math.floor(a / 100);
  const bH = Math.floor(b / 100);
  const aO = a % 10;
  const bO = b % 10;

  if (aH !== bH && ((aH > bH && aO < bO) || (aH < bH && aO > bO))) {
    return {
      ok: false,
      kind: 'ones-over-hundreds',
      message: 'Compare the hundreds place FIRST before looking at the tens or ones digits!',
    };
  }

  if (guess === '=' && a !== b) {
    return {
      ok: false,
      kind: 'wrong-equal',
      message: 'Look at every place value (hundreds, tens, and ones) — one number is larger.',
    };
  }

  return {
    ok: false,
    kind: 'wrong-direction',
    message: 'Remember the wide opening of < or > always opens toward the greater number. Check hundreds, then tens, then ones.',
  };
}

export function getSkipCountFeedback(
  guessRaw: string,
  seq: number[],
  missingIdx: number,
  step: SkipStep
): DiagnosticFeedback {
  const cleaned = guessRaw.trim().replace(/,/g, '');
  if (!cleaned || !/^\d+$/.test(cleaned)) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Enter a whole number using digits 0–9.',
    };
  }

  const guess = Number.parseInt(cleaned, 10);
  const expected = seq[missingIdx];
  if (guess === expected) {
    return {
      ok: true,
      kind: 'correct',
      message: `Yes! Skip-counting by ${step}s lands on ${expected}.`,
    };
  }

  const prev = missingIdx > 0 ? seq[missingIdx - 1] : null;
  const next = missingIdx < seq.length - 1 ? seq[missingIdx + 1] : null;
  const isUp = prev !== null ? expected > prev : next !== null ? next > expected : true;

  if (prev !== null) {
    const diff = guess - prev;
    if (step === 100 && Math.abs(diff) === 10) {
      return {
        ok: false,
        kind: 'wrong-step-10-vs-100',
        message: 'You counted by 10 instead of 100! Only the hundreds place should change by 1.',
      };
    }
    if (step === 10 && Math.abs(diff) === 1) {
      return {
        ok: false,
        kind: 'wrong-step-1-vs-10',
        message: 'You counted by 1 instead of 10! Look at the tens place.',
      };
    }
    if (step === 10 && Math.floor(prev / 100) !== Math.floor(expected / 100) && Math.floor(guess / 100) === Math.floor(prev / 100)) {
      return {
        ok: false,
        kind: 'century-rollover',
        message: 'Watch the century jump! When tens cross 90 (or 00 going down), the hundreds digit changes too.',
      };
    }
    if ((isUp && guess < prev) || (!isUp && guess > prev)) {
      return {
        ok: false,
        kind: 'wrong-direction',
        message: `Check whether the pattern is counting ${isUp ? 'forward (up)' : 'backward (down)'} by ${step}s.`,
      };
    }
  }

  return {
    ok: false,
    kind: 'wrong',
    message: `Count ${isUp ? 'forward' : 'backward'} by ${step} from the neighboring number in the pattern.`,
  };
}

export function getG2Unit5SprintKey(p: G2Unit5SprintProblem): string {
  return p.key;
}

function randIntRng(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function pickFrom<T>(arr: readonly T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)] ?? arr[0];
}

export function generateG2Unit5SprintProblem(
  filter: 'all' | G2Unit5Tab = 'all',
  rng: () => number = Math.random,
  prevKey?: string
): G2Unit5SprintProblem {
  const tabs: readonly G2Unit5Tab[] = ['place-value', 'skip-count', 'compare'];

  for (let attempt = 0; attempt < 25; attempt++) {
    const chosenTab = filter === 'all' ? pickFrom(tabs, rng) : filter;

    if (chosenTab === 'place-value') {
      const subKinds = ['value', 'digit-value', 'hundreds-count'] as const;
      const subKind = pickFrom(subKinds, rng);

      if (subKind === 'hundreds-count') {
        const hundredsCount = randIntRng(rng, 2, 10);
        const total = hundredsCount * 100;
        const dec = decomposeNumberTo1000(total);
        const key = `pv-hc-${total}`;
        if (key === prevKey && attempt < 24) continue;
        return {
          kind: 'place-value',
          subKind,
          id: key,
          key,
          tab: 'place-value',
          value: total,
          decomposition: dec,
          prompt: `How many hundreds make ${total.toLocaleString('en-US')}?`,
          expected: hundredsCount,
          answer: String(hundredsCount),
          explanation: `${hundredsCount} hundreds = ${total.toLocaleString('en-US')}.`,
        };
      }

      const h = randIntRng(rng, 1, 9);
      const t = attempt % 3 === 0 ? 0 : randIntRng(rng, 1, 9);
      const o = attempt % 4 === 1 ? 0 : randIntRng(rng, 1, 9);
      const n = h * 100 + t * 10 + o;
      const dec = decomposeNumberTo1000(n);

      if (subKind === 'digit-value') {
        const askHundreds = t === 0 || rng() < 0.55;
        const expected = askHundreds ? h * 100 : t * 10;
        const placeName = askHundreds ? 'hundreds' : 'tens';
        const digit = askHundreds ? h : t;
        const key = `pv-dv-${n}-${placeName}`;
        if (key === prevKey && attempt < 24) continue;
        return {
          kind: 'place-value',
          subKind,
          id: key,
          key,
          tab: 'place-value',
          value: n,
          decomposition: dec,
          prompt: `In ${n}, what is the VALUE of the digit ${digit} in the ${placeName} place?`,
          expected,
          answer: String(expected),
          explanation: `In ${n}, the ${digit} in the ${placeName} place has a value of ${expected}.`,
        };
      }

      const key = `pv-val-${n}`;
      if (key === prevKey && attempt < 24) continue;
      return {
        kind: 'place-value',
        subKind: 'value',
        id: key,
        key,
        tab: 'place-value',
        value: n,
        decomposition: dec,
        prompt: `What 3-digit number equals ${dec.expandedForm}?`,
        expected: n,
        answer: String(n),
        explanation: `${dec.expandedForm} = ${n} (${dec.unitForm}).`,
      };
    }

    if (chosenTab === 'skip-count') {
      const step = pickFrom([5, 10, 100] as const, rng);
      const direction: SkipDirection = rng() < 0.72 ? 'up' : 'down';
      const minStart = direction === 'up' ? 105 : step * 4 + 100;
      const maxStart = direction === 'up' ? 990 - step * 4 : 980;
      let start = randIntRng(rng, minStart, maxStart);
      if (step === 5) start = Math.round(start / 5) * 5;
      if (step === 10) start = Math.round(start / 10) * 10 + (rng() < 0.5 ? 5 : 0);
      if (step === 100) start = randIntRng(rng, direction === 'up' ? 1 : 5, direction === 'up' ? 5 : 9) * 100 + randIntRng(rng, 1, 9) * 10;

      const seq = buildSkipCountSequence(start, step, 5, direction);
      if (seq.values.length < 5) continue;
      const missingIdx = randIntRng(rng, 2, 4);
      const expected = seq.values[missingIdx];
      const key = `sc-${start}-${step}-${direction}-${missingIdx}`;
      if (key === prevKey && attempt < 24) continue;

      const displaySeq = seq.values.map((v, idx) => (idx === missingIdx ? '?' : String(v))).join(', ');
      return {
        kind: 'skip-count',
        id: key,
        key,
        tab: 'skip-count',
        start,
        step,
        direction,
        values: seq.values,
        missingIdx,
        prompt: `Skip-count by ${step}s (${direction === 'up' ? 'forward' : 'backward'}): ${displaySeq}`,
        expected,
        answer: String(expected),
        explanation: seq.narration,
      };
    }

    // Compare
    const modePick = randIntRng(rng, 0, 3);
    let a = randIntRng(rng, 120, 950);
    let b = randIntRng(rng, 120, 950);
    if (modePick === 0) {
      // Trap where one number has smaller hundreds but larger ones
      const hLow = randIntRng(rng, 2, 7);
      a = hLow * 100 + 89;
      b = (hLow + 1) * 100 + 12;
      if (rng() < 0.5) [a, b] = [b, a];
    } else if (modePick === 1) {
      // Same hundreds, different tens
      const h = randIntRng(rng, 1, 9);
      const t1 = randIntRng(rng, 1, 8);
      const t2 = t1 + randIntRng(rng, 1, 9 - t1);
      a = h * 100 + t1 * 10 + 9;
      b = h * 100 + t2 * 10 + 2;
      if (rng() < 0.5) [a, b] = [b, a];
    } else if (modePick === 2) {
      // Equal
      b = a;
    }

    const key = `cmp-${a}-${b}`;
    if (key === prevKey && attempt < 24) continue;
    const cmp = compareNumbersTo1000(a, b);
    return {
      kind: 'compare',
      id: key,
      key,
      tab: 'compare',
      a,
      b,
      expected: cmp.symbol,
      prompt: `Compare ${a} ___ ${b}. Choose <, =, or >.`,
      answer: cmp.symbol,
      explanation: cmp.reason,
    };
  }

  const fallbackDec = decomposeNumberTo1000(342);
  return {
    kind: 'place-value',
    subKind: 'value',
    id: 'pv-val-342',
    key: 'pv-val-342',
    tab: 'place-value',
    value: 342,
    decomposition: fallbackDec,
    prompt: `What 3-digit number equals ${fallbackDec.expandedForm}?`,
    expected: 342,
    answer: '342',
    explanation: `${fallbackDec.expandedForm} = 342.`,
  };
}
