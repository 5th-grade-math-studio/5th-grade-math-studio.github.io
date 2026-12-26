export type GkUnit2Tab = 'compare-groups' | 'compare-numerals';
export type CompareRelation = 'more' | 'fewer' | 'same';
export type CompareSymbol = '>' | '<' | '=';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export interface DiagnosticFeedback {
  ok: boolean;
  kind: 'correct' | 'invalid' | 'reversed' | 'off-by-one' | 'length-trap' | 'wrong';
  message: string;
}

export interface ComparePreset {
  id: string;
  label: string;
  tab: GkUnit2Tab;
  a: number;
  b: number;
  itemA: string;
  itemB: string;
  spacedWiderB?: boolean;
  note: string;
}

export const GK_COMPARE_PRESETS: readonly ComparePreset[] = [
  {
    id: 'bears-frogs-6-4',
    label: '6 Bears vs. 4 Frogs',
    tab: 'compare-groups',
    a: 6,
    b: 4,
    itemA: 'bears',
    itemB: 'frogs',
    note: 'Match 4 pairs one-to-one; 2 bears are left over, so there are more bears.',
  },
  {
    id: 'apples-pears-3-7',
    label: '3 Apples vs. 7 Pears',
    tab: 'compare-groups',
    a: 3,
    b: 7,
    itemA: 'apples',
    itemB: 'pears',
    note: 'Apples run out after 3 matches, so Group A has fewer than Group B.',
  },
  {
    id: 'stars-moons-5-5',
    label: '5 Stars vs. 5 Moons',
    tab: 'compare-groups',
    a: 5,
    b: 5,
    itemA: 'stars',
    itemB: 'moons',
    note: 'Every star matches a moon with zero left over — the same amount!',
  },
  {
    id: 'spaced-trap-5-4',
    label: '5 Cubes vs. 4 Spread-Out Stars',
    tab: 'compare-groups',
    a: 5,
    b: 4,
    itemA: 'cubes',
    itemB: 'stars',
    spacedWiderB: true,
    note: 'Even though the 4 stars are spread wider, 5 cubes is still more!',
  },
  {
    id: 'numerals-8-5',
    label: 'Compare 8 and 5',
    tab: 'compare-numerals',
    a: 8,
    b: 5,
    itemA: 'red counters',
    itemB: 'blue counters',
    note: '8 comes after 5 on the 0–10 number line, so 8 > 5.',
  },
  {
    id: 'numerals-4-9',
    label: 'Compare 4 and 9',
    tab: 'compare-numerals',
    a: 4,
    b: 9,
    itemA: 'red counters',
    itemB: 'blue counters',
    note: '4 is closer to 0 than 9, so 4 < 9.',
  },
];

export interface CompareStep {
  stepNumber: number;
  title: string;
  narration: string;
  revealMatchLines: boolean;
  revealCounts: boolean;
  revealAnswer: boolean;
}

export interface CompareSolution {
  a: number;
  b: number;
  itemA: string;
  itemB: string;
  relation: CompareRelation;
  symbol: CompareSymbol;
  matchedPairs: number;
  extraCount: number;
  greaterValue: number;
  lesserValue: number;
  equationText: string;
  questionText: string;
  guidedHint: string;
  steps: CompareStep[];
}

export function formatCompareMoreWord(extra: number): string {
  return extra === 1 ? '1 more' : `${extra} more`;
}

export function validateComparePair(a: number, b: number): ValidationResult {
  if (!Number.isInteger(a) || !Number.isInteger(b)) {
    return { valid: false, error: 'Use whole numbers between 1 and 10.' };
  }
  if (a < 1 || a > 10 || b < 1 || b > 10) {
    return { valid: false, error: 'Keep both numbers from 1 to 10.' };
  }
  return { valid: true };
}

export function solveCompareNumbers(
  a: number,
  b: number,
  itemA = 'amber counters',
  itemB = 'indigo counters'
): CompareSolution {
  const check = validateComparePair(a, b);
  if (!check.valid) {
    throw new Error(check.error ?? 'Invalid compare numbers.');
  }

  const relation: CompareRelation = a > b ? 'more' : a < b ? 'fewer' : 'same';
  const symbol: CompareSymbol = a > b ? '>' : a < b ? '<' : '=';
  const matchedPairs = Math.min(a, b);
  const extraCount = Math.abs(a - b);
  const greaterValue = Math.max(a, b);
  const lesserValue = Math.min(a, b);

  const compareVerb = a === 1 ? 'is' : 'are';
  const relationPhrase =
    relation === 'more'
      ? `${a} ${itemA} ${compareVerb} more than ${b} ${itemB} (${formatCompareMoreWord(extraCount)}).`
      : relation === 'fewer'
        ? `${a} ${itemA} ${compareVerb} fewer than ${b} ${itemB}. That is ${extraCount} fewer.`
        : `${a} ${itemA} ${compareVerb} the same number as ${b} ${itemB}.`;

  const guidedHint =
    relation === 'same'
      ? `Both groups have ${a}. Every object has an exact partner!`
      : `Match ${matchedPairs} ${matchedPairs === 1 ? 'pair' : 'pairs'} one-to-one. Look at which group has ${extraCount} extra left over.`;

  const steps: CompareStep[] = [
    {
      stepNumber: 1,
      title: 'Count both groups',
      narration: `Count the first group (${a} ${itemA}) and the second group (${b} ${itemB}).`,
      revealMatchLines: false,
      revealCounts: true,
      revealAnswer: false,
    },
    {
      stepNumber: 2,
      title: 'Match one-to-one',
      narration: `Draw matching lines to pair ${matchedPairs} from each group. ${
        extraCount === 0
          ? 'Zero are left over!'
          : `${extraCount} ${extraCount === 1 ? 'object stays' : 'objects stay'} without a partner.`
      }`,
      revealMatchLines: true,
      revealCounts: true,
      revealAnswer: false,
    },
    {
      stepNumber: 3,
      title: `Compare: ${a} ${symbol} ${b}`,
      narration: relationPhrase,
      revealMatchLines: true,
      revealCounts: true,
      revealAnswer: true,
    },
  ];

  return {
    a,
    b,
    itemA,
    itemB,
    relation,
    symbol,
    matchedPairs,
    extraCount,
    greaterValue,
    lesserValue,
    equationText: `${a} ${symbol} ${b}`,
    questionText: `${a} ? ${b}`,
    guidedHint,
    steps,
  };
}

export function getCompareChoiceFeedback(
  rawChoice: string,
  sol: CompareSolution,
  spacedWiderB = false
): DiagnosticFeedback {
  const normalized = rawChoice.trim().toLowerCase();
  const mappedRelation: CompareRelation | null =
    normalized === 'more' || normalized === '>' || normalized === 'greater'
      ? 'more'
      : normalized === 'fewer' || normalized === '<' || normalized === 'less'
        ? 'fewer'
        : normalized === 'same' || normalized === '=' || normalized === 'equal'
          ? 'same'
          : null;

  if (!mappedRelation) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Pick More, Fewer, or Same (or >, <, =).',
    };
  }

  if (mappedRelation === sol.relation) {
    return {
      ok: true,
      kind: 'correct',
      message: `Correct! ${sol.equationText} — ${sol.a} is ${
        sol.relation === 'same'
          ? `the same as ${sol.b}`
          : sol.relation === 'more'
            ? `more than ${sol.b}`
            : `fewer than ${sol.b}`
      }.`,
    };
  }

  if (spacedWiderB && sol.a > sol.b && mappedRelation === 'fewer') {
    return {
      ok: false,
      kind: 'length-trap',
      message: `Watch out! The ${sol.itemB} are spread wider, not more. Count both groups: ${sol.a} is more than ${sol.b}.`,
    };
  }

  if (
    (sol.relation === 'more' && mappedRelation === 'fewer') ||
    (sol.relation === 'fewer' && mappedRelation === 'more')
  ) {
    return {
      ok: false,
      kind: 'reversed',
      message: `Check the order! Compare the first group (${sol.a}) to the second group (${sol.b}).`,
    };
  }

  return {
    ok: false,
    kind: 'wrong',
    message: sol.guidedHint,
  };
}

export function getCompareNumericFeedback(
  raw: string,
  expected: number,
  sol: CompareSolution,
  targetKind: 'greater' | 'lesser' | 'difference'
): DiagnosticFeedback {
  const trimmed = raw.trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Enter a whole number from 0 to 10.',
    };
  }
  const guess = Number.parseInt(trimmed, 10);
  if (guess === expected) {
    return {
      ok: true,
      kind: 'correct',
      message:
        targetKind === 'greater'
          ? `Yes! ${expected} is the greater number (${sol.a} vs. ${sol.b}).`
          : targetKind === 'lesser'
            ? `Yes! ${expected} is the smaller number (${sol.a} vs. ${sol.b}).`
            : `Yes! The difference is ${expected}.`,
    };
  }

  if (targetKind === 'greater' && guess === sol.lesserValue && sol.a !== sol.b) {
    return {
      ok: false,
      kind: 'reversed',
      message: `${guess} is the smaller number! Pick the number that is more.`,
    };
  }
  if (targetKind === 'lesser' && guess === sol.greaterValue && sol.a !== sol.b) {
    return {
      ok: false,
      kind: 'reversed',
      message: `${guess} is the greater number! Pick the number that is fewer/less.`,
    };
  }
  if (Math.abs(guess - expected) === 1) {
    return {
      ok: false,
      kind: 'off-by-one',
      message: 'So close — off by 1! Check the 10-frames or number line again.',
    };
  }
  return {
    ok: false,
    kind: 'wrong',
    message: sol.guidedHint,
  };
}

export type GkUnit2SprintProblem =
  | {
      kind: 'compare-groups-choice';
      key: string;
      tab: 'compare-groups';
      solution: CompareSolution;
      spacedWiderB: boolean;
      prompt: string;
      answer: CompareRelation;
    }
  | {
      kind: 'compare-numerals-symbol';
      key: string;
      tab: 'compare-numerals';
      solution: CompareSolution;
      prompt: string;
      answer: CompareSymbol;
    }
  | {
      kind: 'compare-greater-number';
      key: string;
      tab: 'compare-numerals';
      solution: CompareSolution;
      targetKind: 'greater' | 'lesser';
      prompt: string;
      answer: string;
    };

export function getGkUnit2SprintKey(p: GkUnit2SprintProblem): string {
  return p.key;
}

function pickInt(min: number, max: number, rng: () => number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

const GROUP_PAIRS: ReadonlyArray<[string, string]> = [
  ['bears', 'frogs'],
  ['apples', 'pears'],
  ['stars', 'moons'],
  ['cubes', 'beads'],
];

export function generateGkUnit2SprintProblem(
  filter: 'all' | GkUnit2Tab = 'all',
  rng: () => number = Math.random,
  prevKey?: string
): GkUnit2SprintProblem {
  for (let attempt = 0; attempt < 30; attempt++) {
    const useNumerals =
      filter === 'compare-numerals' || (filter === 'all' && rng() < 0.5);

    const a = pickInt(1, 10, rng);
    let b = pickInt(1, 10, rng);
    // Keep ~20% equal, ~80% distinct
    if (rng() < 0.18) {
      b = a;
    } else if (b === a) {
      b = a === 10 ? 9 : a + 1;
    }

    const [itemA, itemB] = GROUP_PAIRS[pickInt(0, GROUP_PAIRS.length - 1, rng)];
    const sol = solveCompareNumbers(a, b, itemA, itemB);

    if (!useNumerals) {
      const spacedWiderB = a > b && rng() < 0.3;
      const key = `gk-u2-grp-${a}-${b}-${spacedWiderB ? 'w' : 'n'}`;
      if (key === prevKey && attempt < 25) continue;
      return {
        kind: 'compare-groups-choice',
        key,
        tab: 'compare-groups',
        solution: sol,
        spacedWiderB,
        prompt: `Does Group A (${itemA}) have MORE, FEWER, or the SAME as Group B (${itemB})?`,
        answer: sol.relation,
      };
    }

    if (a !== b && rng() < 0.45) {
      const targetKind: 'greater' | 'lesser' = rng() < 0.5 ? 'greater' : 'lesser';
      const expected = targetKind === 'greater' ? sol.greaterValue : sol.lesserValue;
      const key = `gk-u2-pick-${targetKind}-${a}-${b}`;
      if (key === prevKey && attempt < 25) continue;
      return {
        kind: 'compare-greater-number',
        key,
        tab: 'compare-numerals',
        solution: sol,
        targetKind,
        prompt:
          targetKind === 'greater'
            ? `Which number is MORE (greater): ${a} or ${b}?`
            : `Which number is FEWER (less): ${a} or ${b}?`,
        answer: String(expected),
      };
    }

    const key = `gk-u2-sym-${a}-${b}`;
    if (key === prevKey && attempt < 25) continue;
    return {
      kind: 'compare-numerals-symbol',
      key,
      tab: 'compare-numerals',
      solution: sol,
      prompt: `Compare the numbers ${a} and ${b}. Pick >, <, or =.`,
      answer: sol.symbol,
    };
  }

  const fallback = solveCompareNumbers(7, 4, 'bears', 'frogs');
  return {
    kind: 'compare-groups-choice',
    key: 'gk-u2-fallback-7-4',
    tab: 'compare-groups',
    solution: fallback,
    spacedWiderB: false,
    prompt: 'Compare bears (7) to frogs (4). Does Group A have MORE, FEWER, or the SAME?',
    answer: 'more',
  };
}
