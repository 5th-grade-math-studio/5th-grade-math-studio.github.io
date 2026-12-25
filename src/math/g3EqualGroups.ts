export type EqualGroupsTheme = 'apples' | 'markers' | 'stickers' | 'cookies' | 'books';

export interface ThemeMeta {
  id: EqualGroupsTheme;
  label: string;
  singular: string;
  plural: string;
  containerSingular: string;
  containerPlural: string;
  dotFill: string;
  dotStroke: string;
  dotHighlight: string;
}

export const EQUAL_GROUPS_THEMES: Record<EqualGroupsTheme, ThemeMeta> = {
  apples: {
    id: 'apples',
    label: 'Apples',
    singular: 'apple',
    plural: 'apples',
    containerSingular: 'bag',
    containerPlural: 'bags',
    dotFill: '#fb7185',
    dotStroke: '#9f1239',
    dotHighlight: '#e11d48',
  },
  markers: {
    id: 'markers',
    label: 'Markers',
    singular: 'marker',
    plural: 'markers',
    containerSingular: 'box',
    containerPlural: 'boxes',
    dotFill: '#818cf8',
    dotStroke: '#3730a3',
    dotHighlight: '#4f46e5',
  },
  stickers: {
    id: 'stickers',
    label: 'Stickers',
    singular: 'sticker',
    plural: 'stickers',
    containerSingular: 'sheet',
    containerPlural: 'sheets',
    dotFill: '#fbbf24',
    dotStroke: '#92400e',
    dotHighlight: '#d97706',
  },
  cookies: {
    id: 'cookies',
    label: 'Cookies',
    singular: 'cookie',
    plural: 'cookies',
    containerSingular: 'plate',
    containerPlural: 'plates',
    dotFill: '#f59e0b',
    dotStroke: '#78350f',
    dotHighlight: '#b45309',
  },
  books: {
    id: 'books',
    label: 'Books',
    singular: 'book',
    plural: 'books',
    containerSingular: 'stack',
    containerPlural: 'stacks',
    dotFill: '#34d399',
    dotStroke: '#065f46',
    dotHighlight: '#059669',
  },
};

export const THEME_LIST: readonly ThemeMeta[] = [
  EQUAL_GROUPS_THEMES.apples,
  EQUAL_GROUPS_THEMES.markers,
  EQUAL_GROUPS_THEMES.stickers,
  EQUAL_GROUPS_THEMES.cookies,
  EQUAL_GROUPS_THEMES.books,
];

export interface EqualGroupsProblem {
  groups: number;
  size: number;
  product: number;
  repeatedAddition: string;
  skipCounts: number[];
  commutativeLabel: string;
  itemLabel: string;
  containerLabel: string;
  storyPrompt: string;
}

export interface EqualGroupsPreset {
  label: string;
  groups: number;
  size: number;
  theme: EqualGroupsTheme;
}

export const EQUAL_GROUPS_PRESETS: readonly EqualGroupsPreset[] = [
  { label: '3 × 4', groups: 3, size: 4, theme: 'apples' },
  { label: '4 × 6', groups: 4, size: 6, theme: 'markers' },
  { label: '5 × 7', groups: 5, size: 7, theme: 'stickers' },
  { label: '6 × 8', groups: 6, size: 8, theme: 'cookies' },
  { label: '7 × 6', groups: 7, size: 6, theme: 'books' },
];

export interface DemoStep {
  stepNumber: number;
  title: string;
  narration: string;
  highlightedGroups: number;
  showArrayFlip: boolean;
  showProduct: boolean;
  equationDisplay: string;
}

export interface EqualGroupsFeedback {
  ok: boolean;
  kind: 'correct' | 'addition-trap' | 'off-by-one-group' | 'invalid' | 'wrong';
  message: string;
}

export type EqualGroupsQuestionKind = 'groups' | 'array' | 'story';

export interface EqualGroupsSprintProblem extends EqualGroupsProblem {
  key: string;
  questionKind: EqualGroupsQuestionKind;
  theme: EqualGroupsTheme;
}

function clampFactor(raw: number): number {
  if (!Number.isFinite(raw)) return 2;
  const rounded = Math.round(raw);
  if (rounded < 2) return 2;
  if (rounded > 10) return 10;
  return rounded;
}

export function resolveThemeByItemLabel(itemLabel: string): EqualGroupsTheme {
  const normalized = itemLabel.trim().toLowerCase();
  const match = THEME_LIST.find((t) => t.plural === normalized || t.singular === normalized);
  return match ? match.id : 'apples';
}

export function buildEqualGroupsProblem(
  groups: number,
  size: number,
  theme: EqualGroupsTheme = 'apples'
): EqualGroupsProblem {
  const g = clampFactor(groups);
  const s = clampFactor(size);
  const meta = EQUAL_GROUPS_THEMES[theme] ?? EQUAL_GROUPS_THEMES.apples;
  const product = g * s;
  const repeatedAddition = Array.from({ length: g }, () => String(s)).join(' + ');
  const skipCounts = Array.from({ length: g }, (_, idx) => (idx + 1) * s);
  const commutativeLabel = `${g} × ${s} = ${s} × ${g} = ${product}`;
  const storyPrompt = `There are ${g} ${meta.containerPlural} with ${s} ${meta.plural} in each ${meta.containerSingular}. How many ${meta.plural} are there in all?`;

  return {
    groups: g,
    size: s,
    product,
    repeatedAddition,
    skipCounts,
    commutativeLabel,
    itemLabel: meta.plural,
    containerLabel: meta.containerPlural,
    storyPrompt,
  };
}

export function flipProblem(p: EqualGroupsProblem): EqualGroupsProblem {
  const theme = resolveThemeByItemLabel(p.itemLabel);
  return buildEqualGroupsProblem(p.size, p.groups, theme);
}

export type EqualGroupsView = 'groups' | 'array' | 'both';

export function buildEqualGroupsDemoSteps(
  p: EqualGroupsProblem,
  view: EqualGroupsView = 'both'
): DemoStep[] {
  const skipText = p.skipCounts.join(', ');
  const meta = EQUAL_GROUPS_THEMES[resolveThemeByItemLabel(p.itemLabel)];

  const step1Title =
    view === 'array'
      ? 'Count the rows'
      : view === 'groups'
        ? 'Count the equal groups'
        : 'Count the equal groups and rows';

  const step1Narration =
    view === 'array'
      ? `Start by counting the horizontal rows. We see ${p.groups} equal rows.`
      : view === 'groups'
        ? `Start by counting the equal groups. We see ${p.groups} equal ${p.containerLabel}.`
        : `Start by counting the equal groups and rows. We see ${p.groups} equal ${p.containerLabel} and ${p.groups} rows.`;

  const step2Title =
    view === 'array'
      ? 'Count tiles in each row'
      : view === 'groups'
        ? 'Count inside each group'
        : 'Count inside each group and row';

  const step2Narration =
    view === 'array'
      ? `Count the tiles across the first row: there are ${p.size} tiles (${p.size} columns). Every row holds the exact same amount (${p.size}).`
      : view === 'groups'
        ? `Look inside the first ${meta.containerSingular}: there are ${p.size} ${p.itemLabel}. Every ${meta.containerSingular} holds the exact same amount (${p.size}).`
        : `Look inside the first ${meta.containerSingular} and across the first row: there are ${p.size} ${p.itemLabel}. Every group and row holds the exact same amount (${p.size}).`;

  const step3Narration =
    view === 'array'
      ? `Skip-count by ${p.size} for all ${p.groups} rows: ${skipText}. The total is ${p.product} tiles!`
      : view === 'groups'
        ? `Skip-count by ${p.size} for all ${p.groups} ${p.containerLabel}: ${skipText}. The total is ${p.product} ${p.itemLabel}!`
        : `Skip-count by ${p.size} for all ${p.groups} groups and rows: ${skipText}. The total is ${p.product} ${p.itemLabel}!`;

  const step4Narration =
    view === 'groups'
      ? `Flip the groups and size! ${p.groups} ${p.containerLabel} of ${p.size} equals ${p.size} ${p.containerLabel} of ${p.groups}. Both give ${p.product}.`
      : view === 'array'
        ? `Flip the rows and columns! ${p.groups} rows of ${p.size} equals ${p.size} rows of ${p.groups}. Both give ${p.product}.`
        : `Flip the groups, rows, and columns! ${p.groups} rows of ${p.size} equals ${p.size} rows of ${p.groups}. Both give ${p.product}.`;

  return [
    {
      stepNumber: 1,
      title: step1Title,
      narration: step1Narration,
      highlightedGroups: 0,
      showArrayFlip: false,
      showProduct: false,
      equationDisplay: `${p.groups} × ? = ?`,
    },
    {
      stepNumber: 2,
      title: step2Title,
      narration: step2Narration,
      highlightedGroups: 1,
      showArrayFlip: false,
      showProduct: false,
      equationDisplay: `${p.groups} × ${p.size} = ${p.repeatedAddition}`,
    },
    {
      stepNumber: 3,
      title: 'Skip-count to the total',
      narration: step3Narration,
      highlightedGroups: p.groups,
      showArrayFlip: false,
      showProduct: true,
      equationDisplay: `${p.repeatedAddition} = ${p.product}`,
    },
    {
      stepNumber: 4,
      title: 'Commutative check (flip!)',
      narration: step4Narration,
      highlightedGroups: p.groups,
      showArrayFlip: true,
      showProduct: true,
      equationDisplay: p.commutativeLabel,
    },
  ];
}

export function getEqualGroupsFeedback(
  userAnswer: string,
  groups: number,
  size: number
): EqualGroupsFeedback {
  const g = clampFactor(groups);
  const s = clampFactor(size);
  const product = g * s;
  const trimmed = userAnswer.trim();

  if (!trimmed || !/^\d+$/.test(trimmed)) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Please enter a whole number for the total.',
    };
  }

  const guess = Number.parseInt(trimmed, 10);

  if (guess === product) {
    return {
      ok: true,
      kind: 'correct',
      message: `Spot on! ${g} equal groups of ${s} equals ${product}.`,
    };
  }

  if (guess === g + s) {
    return {
      ok: false,
      kind: 'addition-trap',
      message: `You added instead of multiplying! ${g} + ${s} = ${g + s}, but ${g} × ${s} counts ${g} equal groups of ${s}. Try skip-counting by ${s}.`,
    };
  }

  if (guess === product - s) {
    return {
      ok: false,
      kind: 'off-by-one-group',
      message: `So close — you stopped one group too early! ${guess} is ${g - 1} groups of ${s}. Add one more group of ${s}.`,
    };
  }

  if (guess === product + s) {
    return {
      ok: false,
      kind: 'off-by-one-group',
      message: `So close — you counted one extra group! ${guess} is ${g + 1} groups of ${s}. Take away one group of ${s}.`,
    };
  }

  const firstFew = Array.from({ length: Math.min(3, g) }, (_, i) => (i + 1) * s).join(', ');
  return {
    ok: false,
    kind: 'wrong',
    message: `Not quite. Try skip-counting by ${s} for ${g} groups: ${firstFew}${g > 3 ? ', …' : ''}.`,
  };
}

export function generateEqualGroupsSprintProblem(
  rng: () => number = Math.random,
  prevKey?: string
): EqualGroupsSprintProblem {
  const randInt = (min: number, max: number) =>
    Math.floor(rng() * (max - min + 1)) + min;
  const kinds: readonly EqualGroupsQuestionKind[] = ['groups', 'array', 'story'];

  const buildOne = (bump: number): EqualGroupsSprintProblem => {
    const groups = randInt(2, 9);
    const rawSize = randInt(2, 9);
    const size = bump === 0 ? rawSize : ((rawSize - 2 + bump) % 8) + 2;
    const theme = THEME_LIST[randInt(0, THEME_LIST.length - 1)].id;
    const questionKind = kinds[(randInt(0, kinds.length - 1) + bump) % kinds.length];
    const key = `${questionKind}-${groups}x${size}`;

    return {
      ...buildEqualGroupsProblem(groups, size, theme),
      key,
      questionKind,
      theme,
    };
  };

  let candidate = buildOne(0);
  for (let attempt = 1; attempt <= 12 && prevKey !== undefined && candidate.key === prevKey; attempt += 1) {
    candidate = buildOne(attempt > 8 ? attempt - 8 : 0);
  }
  return candidate;
}
