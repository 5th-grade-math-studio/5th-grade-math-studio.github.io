export type G3Unit4Tab = 'fact-family' | 'share-group' | 'unknown-factor';
export type DivisionKind = 'share' | 'group';
export type UnknownRole = 'factorA' | 'factorB' | 'product';
export type ShareGroupThemeId = 'apples' | 'stickers' | 'marbles' | 'cookies' | 'books';

export const FACTOR_MIN = 2;
export const FACTOR_MAX = 10;

export interface ShareGroupTheme {
  id: ShareGroupThemeId;
  label: string;
  singular: string;
  plural: string;
  containerSingular: string;
  containerPlural: string;
  dotFill: string;
  dotStroke: string;
}

export const SHARE_GROUP_THEMES: Record<ShareGroupThemeId, ShareGroupTheme> = {
  apples: {
    id: 'apples',
    label: 'Apples',
    singular: 'apple',
    plural: 'apples',
    containerSingular: 'bag',
    containerPlural: 'bags',
    dotFill: '#fb7185',
    dotStroke: '#9f1239',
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
  },
  marbles: {
    id: 'marbles',
    label: 'Marbles',
    singular: 'marble',
    plural: 'marbles',
    containerSingular: 'jar',
    containerPlural: 'jars',
    dotFill: '#818cf8',
    dotStroke: '#3730a3',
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
  },
  books: {
    id: 'books',
    label: 'Books',
    singular: 'book',
    plural: 'books',
    containerSingular: 'box',
    containerPlural: 'boxes',
    dotFill: '#34d399',
    dotStroke: '#065f46',
  },
};

export const SHARE_GROUP_THEME_LIST: readonly ShareGroupTheme[] = [
  SHARE_GROUP_THEMES.apples,
  SHARE_GROUP_THEMES.stickers,
  SHARE_GROUP_THEMES.marbles,
  SHARE_GROUP_THEMES.cookies,
  SHARE_GROUP_THEMES.books,
];

export interface FactEquation {
  id: string;
  kind: 'mul' | 'div';
  left: number;
  op: '×' | '÷';
  right: number;
  result: number;
  text: string;
}

export interface FactFamily {
  factorA: number;
  factorB: number;
  product: number;
  isSquare: boolean;
  equations: FactEquation[];
  uniqueEquations: FactEquation[];
  uniqueCount: 2 | 4;
  squareNote: string | null;
}

export interface DivisionInterpretation {
  kind: DivisionKind;
  product: number;
  divisor: number;
  quotient: number;
  containerCount: number;
  itemsPerContainer: number;
  unknownRole: 'per-container' | 'container-count';
  theme: ShareGroupTheme;
  equation: string;
  multiplicationLink: string;
  completedLink: string;
  summary: string;
  questionPrompt: string;
}

export interface UnknownFactorProblem {
  factorA: number;
  factorB: number;
  product: number;
  missing: UnknownRole;
  answer: number;
  knownFactor: number;
  multiplicationEquation: string;
  divisionEquation: string;
  completedMultiplication: string;
  completedDivision: string;
  thinkPrompt: string;
  skipCounts: number[];
}

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string };

export interface FactFamilyDemoStep {
  stepNumber: number;
  title: string;
  narration: string;
  highlightEquations: number[];
  showDivision: boolean;
  unknownCorner: UnknownRole | null;
}

export interface ShareGroupDemoStep {
  stepNumber: number;
  title: string;
  narration: string;
  revealedItems: number;
  revealedContainers: number;
  showQuotient: boolean;
  showArray: boolean;
}

export interface UnknownFactorDemoStep {
  stepNumber: number;
  title: string;
  narration: string;
  showTriangle: boolean;
  showMultiplicationBridge: boolean;
  skipCountStep: number;
  revealed: boolean;
}

export interface MultiplicationDivisionFeedback {
  ok: boolean;
  kind:
    | 'correct'
    | 'invalid'
    | 'multiplied-instead'
    | 'subtracted-instead'
    | 'added-instead'
    | 'group-confusion'
    | 'off-by-one'
    | 'wrong';
  message: string;
}

export interface FactFamilyPreset {
  label: string;
  factorA: number;
  factorB: number;
}

export interface ShareGroupPreset {
  label: string;
  product: number;
  divisor: number;
  kind: DivisionKind;
  theme: ShareGroupThemeId;
}

export interface UnknownFactorPreset {
  label: string;
  factorA: number;
  factorB: number;
  missing: UnknownRole;
}

export const FACT_FAMILY_PRESETS: readonly FactFamilyPreset[] = [
  { label: '3 × 4 = 12', factorA: 3, factorB: 4 },
  { label: '6 × 7 = 42', factorA: 6, factorB: 7 },
  { label: '8 × 9 = 72', factorA: 8, factorB: 9 },
  { label: '6 × 6 = 36 (Square)', factorA: 6, factorB: 6 },
  { label: '4 × 8 = 32', factorA: 4, factorB: 8 },
];

export const SHARE_GROUP_PRESETS: readonly ShareGroupPreset[] = [
  { label: '24 ÷ 6 (Share)', product: 24, divisor: 6, kind: 'share', theme: 'apples' },
  { label: '24 ÷ 6 (Group)', product: 24, divisor: 6, kind: 'group', theme: 'apples' },
  { label: '35 ÷ 5 (Share)', product: 35, divisor: 5, kind: 'share', theme: 'stickers' },
  { label: '28 ÷ 4 (Group)', product: 28, divisor: 4, kind: 'group', theme: 'marbles' },
  { label: '36 ÷ 9 (Share)', product: 36, divisor: 9, kind: 'share', theme: 'cookies' },
];

export const UNKNOWN_FACTOR_PRESETS: readonly UnknownFactorPreset[] = [
  { label: '? × 6 = 42', factorA: 7, factorB: 6, missing: 'factorA' },
  { label: '8 × ? = 56', factorA: 8, factorB: 7, missing: 'factorB' },
  { label: '? × 9 = 54', factorA: 6, factorB: 9, missing: 'factorA' },
  { label: '4 × ? = 36', factorA: 4, factorB: 9, missing: 'factorB' },
  { label: '7 × 8 = ?', factorA: 7, factorB: 8, missing: 'product' },
];

export type SprintTopicFilter = 'all' | G3Unit4Tab;

export interface MultiplicationDivisionSprintProblem {
  id: string;
  key: string;
  topic: G3Unit4Tab;
  variant: 'fact-triangle' | 'equal-share' | 'equal-group' | 'unknown-factor';
  factorA: number;
  factorB: number;
  product: number;
  divisor: number;
  unknown: UnknownRole;
  theme: ShareGroupThemeId;
  prompt: string;
  expected: number;
  knownValue: number;
  oppositeAnswer?: number;
  equationHint: string;
}

export function clampFactor(raw: number): number {
  if (!Number.isFinite(raw)) return FACTOR_MIN;
  const rounded = Math.round(raw);
  if (rounded < FACTOR_MIN) return FACTOR_MIN;
  if (rounded > FACTOR_MAX) return FACTOR_MAX;
  return rounded;
}

function parseIntegerStrict(raw: number | string): number | null {
  if (typeof raw === 'number') {
    return Number.isInteger(raw) ? raw : null;
  }
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) return null;
  const parsed = Number.parseInt(trimmed, 10);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

export function validateFactors(
  rawA: number | string,
  rawB: number | string
): ValidationResult<{ factorA: number; factorB: number; product: number }> {
  const a = parseIntegerStrict(rawA);
  const b = parseIntegerStrict(rawB);
  if (a === null || b === null) {
    return {
      ok: false,
      error: `Enter whole numbers from ${FACTOR_MIN} to ${FACTOR_MAX} for both factors.`,
    };
  }
  if (a < FACTOR_MIN || a > FACTOR_MAX || b < FACTOR_MIN || b > FACTOR_MAX) {
    return {
      ok: false,
      error: `Factors must stay between ${FACTOR_MIN} and ${FACTOR_MAX} (for example, 3 and 7).`,
    };
  }
  return {
    ok: true,
    value: { factorA: a, factorB: b, product: a * b },
  };
}

export function validateDivisionPair(
  rawProduct: number | string,
  rawDivisor: number | string
): ValidationResult<{ product: number; divisor: number; quotient: number }> {
  const product = parseIntegerStrict(rawProduct);
  const divisor = parseIntegerStrict(rawDivisor);
  if (product === null || divisor === null) {
    return {
      ok: false,
      error: 'Enter whole numbers for both the total items and the divisor.',
    };
  }
  if (divisor < FACTOR_MIN || divisor > FACTOR_MAX) {
    return {
      ok: false,
      error: `Choose a divisor between ${FACTOR_MIN} and ${FACTOR_MAX}.`,
    };
  }
  if (product < FACTOR_MIN * FACTOR_MIN || product > FACTOR_MAX * FACTOR_MAX) {
    return {
      ok: false,
      error: `Total items must be between ${FACTOR_MIN * FACTOR_MIN} and ${FACTOR_MAX * FACTOR_MAX}.`,
    };
  }
  if (product % divisor !== 0) {
    return {
      ok: false,
      error: `${product} does not divide evenly by ${divisor}. Try a multiple of ${divisor} like ${divisor * 3} or ${divisor * 4}.`,
    };
  }
  const quotient = product / divisor;
  if (quotient < FACTOR_MIN || quotient > FACTOR_MAX) {
    return {
      ok: false,
      error: `Keep the quotient between ${FACTOR_MIN} and ${FACTOR_MAX} (try totals from ${divisor * FACTOR_MIN} to ${divisor * FACTOR_MAX}).`,
    };
  }
  return {
    ok: true,
    value: { product, divisor, quotient },
  };
}

export function buildFactFamily(a: number, b: number): FactFamily {
  const factorA = clampFactor(a);
  const factorB = clampFactor(b);
  const product = factorA * factorB;
  const isSquare = factorA === factorB;

  const equations: FactEquation[] = [
    {
      id: 'mul-1',
      kind: 'mul',
      left: factorA,
      op: '×',
      right: factorB,
      result: product,
      text: `${factorA} × ${factorB} = ${product}`,
    },
    {
      id: 'mul-2',
      kind: 'mul',
      left: factorB,
      op: '×',
      right: factorA,
      result: product,
      text: `${factorB} × ${factorA} = ${product}`,
    },
    {
      id: 'div-1',
      kind: 'div',
      left: product,
      op: '÷',
      right: factorA,
      result: factorB,
      text: `${product} ÷ ${factorA} = ${factorB}`,
    },
    {
      id: 'div-2',
      kind: 'div',
      left: product,
      op: '÷',
      right: factorB,
      result: factorA,
      text: `${product} ÷ ${factorB} = ${factorA}`,
    },
  ];

  const uniqueEquations = isSquare ? [equations[0], equations[2]] : equations;

  return {
    factorA,
    factorB,
    product,
    isSquare,
    equations,
    uniqueEquations,
    uniqueCount: isSquare ? 2 : 4,
    squareNote: isSquare
      ? `Both factors are ${factorA}, so this square fact has 2 unique equations instead of 4.`
      : null,
  };
}

export function buildDivisionInterpretation(
  product: number,
  divisor: number,
  kind: DivisionKind,
  themeId: ShareGroupThemeId = 'apples'
): DivisionInterpretation {
  const safeDivisor = clampFactor(divisor);
  const rawQuotient = Number.isFinite(product) ? Math.round(product / safeDivisor) : FACTOR_MIN;
  const quotient = clampFactor(rawQuotient);
  const exactProduct = safeDivisor * quotient;
  const theme = SHARE_GROUP_THEMES[themeId] ?? SHARE_GROUP_THEMES.apples;

  if (kind === 'share') {
    return {
      kind,
      product: exactProduct,
      divisor: safeDivisor,
      quotient,
      containerCount: safeDivisor,
      itemsPerContainer: quotient,
      unknownRole: 'per-container',
      theme,
      equation: `${exactProduct} ÷ ${safeDivisor} = ${quotient}`,
      multiplicationLink: `${safeDivisor} × ? = ${exactProduct}`,
      completedLink: `${safeDivisor} × ${quotient} = ${exactProduct}`,
      summary: `${exactProduct} ${theme.plural} shared equally into ${safeDivisor} ${theme.containerPlural} → ${quotient} ${theme.plural} in each ${theme.containerSingular}.`,
      questionPrompt: `${exactProduct} ${theme.plural} are shared equally into ${safeDivisor} ${theme.containerPlural}. How many ${theme.plural} go in each ${theme.containerSingular}?`,
    };
  }

  return {
    kind,
    product: exactProduct,
    divisor: safeDivisor,
    quotient,
    containerCount: quotient,
    itemsPerContainer: safeDivisor,
    unknownRole: 'container-count',
    theme,
    equation: `${exactProduct} ÷ ${safeDivisor} = ${quotient}`,
    multiplicationLink: `? × ${safeDivisor} = ${exactProduct}`,
    completedLink: `${quotient} × ${safeDivisor} = ${exactProduct}`,
    summary: `${exactProduct} ${theme.plural} put into ${theme.containerPlural} of ${safeDivisor} each → ${quotient} ${theme.containerPlural}.`,
    questionPrompt: `${exactProduct} ${theme.plural} are packed with ${safeDivisor} in each ${theme.containerSingular}. How many ${theme.containerPlural} are filled?`,
  };
}

export function buildUnknownFactorProblem(
  a: number,
  b: number,
  missing: UnknownRole = 'factorA'
): UnknownFactorProblem {
  const factorA = clampFactor(a);
  const factorB = clampFactor(b);
  const product = factorA * factorB;
  const answer = missing === 'factorA' ? factorA : missing === 'factorB' ? factorB : product;
  const knownFactor = missing === 'factorA' ? factorB : factorA;
  const countTimes = missing === 'factorA' ? factorA : factorB;
  const skipCounts = Array.from({ length: countTimes }, (_, idx) => (idx + 1) * knownFactor);

  if (missing === 'factorA') {
    return {
      factorA,
      factorB,
      product,
      missing,
      answer,
      knownFactor,
      multiplicationEquation: `? × ${factorB} = ${product}`,
      divisionEquation: `${product} ÷ ${factorB} = ?`,
      completedMultiplication: `${factorA} × ${factorB} = ${product}`,
      completedDivision: `${product} ÷ ${factorB} = ${factorA}`,
      thinkPrompt: `Think multiplication: What number times ${factorB} equals ${product}?`,
      skipCounts,
    };
  }

  if (missing === 'factorB') {
    return {
      factorA,
      factorB,
      product,
      missing,
      answer,
      knownFactor,
      multiplicationEquation: `${factorA} × ? = ${product}`,
      divisionEquation: `${product} ÷ ${factorA} = ?`,
      completedMultiplication: `${factorA} × ${factorB} = ${product}`,
      completedDivision: `${product} ÷ ${factorA} = ${factorB}`,
      thinkPrompt: `Think multiplication: ${factorA} times what number equals ${product}?`,
      skipCounts,
    };
  }

  return {
    factorA,
    factorB,
    product,
    missing: 'product',
    answer,
    knownFactor: factorA,
    multiplicationEquation: `${factorA} × ${factorB} = ?`,
    divisionEquation: `? ÷ ${factorA} = ${factorB}`,
    completedMultiplication: `${factorA} × ${factorB} = ${product}`,
    completedDivision: `${product} ÷ ${factorA} = ${factorB}`,
    thinkPrompt: `Multiply the two known factors: ${factorA} × ${factorB} = ?`,
    skipCounts,
  };
}

export function buildFactFamilyDemoSteps(a: number, b: number): FactFamilyDemoStep[] {
  const family = buildFactFamily(a, b);
  const { factorA, factorB, product, isSquare } = family;

  return [
    {
      stepNumber: 1,
      title: 'Place the three numbers on the triangle',
      narration: `The total product ${product} goes at the emerald apex. The two factors ${factorA} and ${factorB} sit at the bottom corners.`,
      highlightEquations: [],
      showDivision: false,
      unknownCorner: null,
    },
    {
      stepNumber: 2,
      title: 'Write the multiplication facts',
      narration: isSquare
        ? `Multiply the two bottom factors: ${factorA} × ${factorB} = ${product}. Because both factors are ${factorA}, flipping gives the same equation!`
        : `Multiply the two bottom corners in either order: ${factorA} × ${factorB} = ${product} and ${factorB} × ${factorA} = ${product}.`,
      highlightEquations: isSquare ? [0] : [0, 1],
      showDivision: false,
      unknownCorner: null,
    },
    {
      stepNumber: 3,
      title: 'Undo with division from the apex',
      narration: isSquare
        ? `Start at the top product ${product} and divide by ${factorA} to land on the other corner: ${product} ÷ ${factorA} = ${factorB}.`
        : `Start at the top product ${product} and divide by one factor to find the other: ${product} ÷ ${factorA} = ${factorB} and ${product} ÷ ${factorB} = ${factorA}.`,
      highlightEquations: isSquare ? [2] : [2, 3],
      showDivision: true,
      unknownCorner: null,
    },
    {
      stepNumber: 4,
      title: 'Complete the fact family',
      narration: isSquare
        ? `All done! Square fact ${factorA} × ${factorA} = ${product} creates a 2-equation fact family.`
        : `All 4 equations use the exact same three numbers (${factorA}, ${factorB}, and ${product}).`,
      highlightEquations: isSquare ? [0, 2] : [0, 1, 2, 3],
      showDivision: true,
      unknownCorner: null,
    },
  ];
}

export function buildShareGroupDemoSteps(
  product: number,
  divisor: number,
  kind: DivisionKind,
  themeId: ShareGroupThemeId = 'apples'
): ShareGroupDemoStep[] {
  const interp = buildDivisionInterpretation(product, divisor, kind, themeId);
  const { theme, quotient, containerCount, itemsPerContainer } = interp;

  if (kind === 'share') {
    const firstRound = containerCount;
    return [
      {
        stepNumber: 1,
        title: 'Spot the number of equal containers',
        narration: `Equal Sharing: We have ${interp.product} ${theme.plural} to deal evenly into ${containerCount} ${theme.containerPlural}. We do not know how many go in each ${theme.containerSingular} yet.`,
        revealedItems: 0,
        revealedContainers: containerCount,
        showQuotient: false,
        showArray: false,
      },
      {
        stepNumber: 2,
        title: 'Deal 1 item to each container at a time',
        narration: `Deal one ${theme.singular} into each of the ${containerCount} ${theme.containerPlural}. That uses ${firstRound} ${theme.plural} in the first round.`,
        revealedItems: firstRound,
        revealedContainers: containerCount,
        showQuotient: false,
        showArray: false,
      },
      {
        stepNumber: 3,
        title: 'Keep dealing until all items are shared',
        narration: `Keep dealing round by round until all ${interp.product} ${theme.plural} are placed. Each ${theme.containerSingular} ends up with ${itemsPerContainer} ${theme.plural}!`,
        revealedItems: interp.product,
        revealedContainers: containerCount,
        showQuotient: true,
        showArray: false,
      },
      {
        stepNumber: 4,
        title: 'Connect to the array & multiplication',
        narration: `${interp.equation} because ${containerCount} ${theme.containerPlural} of ${quotient} equals ${interp.product} (${interp.completedLink}).`,
        revealedItems: interp.product,
        revealedContainers: containerCount,
        showQuotient: true,
        showArray: true,
      },
    ];
  }

  return [
    {
      stepNumber: 1,
      title: 'Spot the size of each group',
      narration: `Equal Grouping: We have ${interp.product} ${theme.plural} and put ${itemsPerContainer} ${theme.plural} in each ${theme.containerSingular}. We need to find how many ${theme.containerPlural} we can fill.`,
      revealedItems: 0,
      revealedContainers: 0,
      showQuotient: false,
      showArray: false,
    },
    {
      stepNumber: 2,
      title: 'Pack the first container with the group size',
      narration: `Count out ${itemsPerContainer} ${theme.plural} to fill ${theme.containerSingular} 1. Subtracting ${itemsPerContainer} leaves ${interp.product - itemsPerContainer} ${theme.plural}.`,
      revealedItems: itemsPerContainer,
      revealedContainers: 1,
      showQuotient: false,
      showArray: false,
    },
    {
      stepNumber: 3,
      title: 'Keep making groups of the same size',
      narration: `Keep packing groups of ${itemsPerContainer} until all ${interp.product} ${theme.plural} are used. That fills ${containerCount} ${theme.containerPlural}!`,
      revealedItems: interp.product,
      revealedContainers: containerCount,
      showQuotient: true,
      showArray: false,
    },
    {
      stepNumber: 4,
      title: 'Connect to the array & multiplication',
      narration: `${interp.equation} because ${quotient} ${theme.containerPlural} of ${itemsPerContainer} equals ${interp.product} (${interp.completedLink}).`,
      revealedItems: interp.product,
      revealedContainers: containerCount,
      showQuotient: true,
      showArray: true,
    },
  ];
}

export function buildUnknownFactorDemoSteps(
  a: number,
  b: number,
  missing: UnknownRole = 'factorA'
): UnknownFactorDemoStep[] {
  const prob = buildUnknownFactorProblem(a, b, missing);
  const skipStr = prob.skipCounts.join(', ');

  if (missing === 'product') {
    return [
      {
        stepNumber: 1,
        title: 'Place the known factors on the triangle',
        narration: `We know both bottom factors: ${prob.factorA} and ${prob.factorB}. The top product is missing (${prob.divisionEquation}).`,
        showTriangle: true,
        showMultiplicationBridge: false,
        skipCountStep: 0,
        revealed: false,
      },
      {
        stepNumber: 2,
        title: 'Think multiplication',
        narration: `Rewrite ${prob.divisionEquation} as a multiplication fact: ${prob.multiplicationEquation}.`,
        showTriangle: true,
        showMultiplicationBridge: true,
        skipCountStep: 0,
        revealed: false,
      },
      {
        stepNumber: 3,
        title: 'Skip-count to find the total',
        narration: `Skip-count by ${prob.factorA} (${prob.factorB} times): ${skipStr}.`,
        showTriangle: true,
        showMultiplicationBridge: true,
        skipCountStep: prob.skipCounts.length,
        revealed: false,
      },
      {
        stepNumber: 4,
        title: 'Verify both equations',
        narration: `The missing product is ${prob.answer}! ${prob.completedMultiplication} and ${prob.completedDivision}.`,
        showTriangle: true,
        showMultiplicationBridge: true,
        skipCountStep: prob.skipCounts.length,
        revealed: true,
      },
    ];
  }

  return [
    {
      stepNumber: 1,
      title: 'Read the division problem on the triangle',
      narration: `We know the top product (${prob.product}) and one factor (${prob.knownFactor}), so we want ${prob.divisionEquation}.`,
      showTriangle: true,
      showMultiplicationBridge: false,
      skipCountStep: 0,
      revealed: false,
    },
    {
      stepNumber: 2,
      title: 'Think multiplication!',
      narration: `Flip division into a missing-factor puzzle: ${prob.multiplicationEquation}. ${prob.thinkPrompt}`,
      showTriangle: true,
      showMultiplicationBridge: true,
      skipCountStep: 0,
      revealed: false,
    },
    {
      stepNumber: 3,
      title: `Skip-count by ${prob.knownFactor} to reach ${prob.product}`,
      narration: `Count jumps of ${prob.knownFactor}: ${skipStr}. It took ${prob.answer} jumps to hit ${prob.product}!`,
      showTriangle: true,
      showMultiplicationBridge: true,
      skipCountStep: prob.skipCounts.length,
      revealed: false,
    },
    {
      stepNumber: 4,
      title: 'Verify both equations',
      narration: `Since ${prob.completedMultiplication}, we know ${prob.completedDivision}. The missing factor is ${prob.answer}!`,
      showTriangle: true,
      showMultiplicationBridge: true,
      skipCountStep: prob.skipCounts.length,
      revealed: true,
    },
  ];
}

export function getMultiplicationDivisionFeedback(args: {
  userInput: string;
  expected: number;
  product: number;
  knownValue: number;
  mode: 'fact-family' | 'share' | 'group' | 'unknown-factor';
  isFindingProduct?: boolean;
}): MultiplicationDivisionFeedback {
  const { userInput, expected, product, knownValue, mode, isFindingProduct = false } = args;
  const trimmed = userInput.trim();

  if (!trimmed || !/^\d+$/.test(trimmed)) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Please enter a whole number.',
    };
  }

  const guess = Number.parseInt(trimmed, 10);

  if (guess === expected) {
    return {
      ok: true,
      kind: 'correct',
      message: `Exact match! ${expected} completes the fact.`,
    };
  }

  // If solving a division / unknown-factor problem (expected < product)
  if (!isFindingProduct) {
    if (guess === product * knownValue) {
      return {
        ok: false,
        kind: 'multiplied-instead',
        message: `Careful! You multiplied ${product} × ${knownValue} = ${guess}. The product ${product} is already the total at the top of the triangle — divide ${product} ÷ ${knownValue} instead!`,
      };
    }

    if (guess === product - knownValue) {
      return {
        ok: false,
        kind: 'subtracted-instead',
        message: `You subtracted ${product} − ${knownValue} = ${guess}. Division splits ${product} into equal groups of ${knownValue}, rather than subtracting ${knownValue} just once.`,
      };
    }

    if (guess === product + knownValue) {
      return {
        ok: false,
        kind: 'added-instead',
        message: `You added ${product} + ${knownValue} = ${guess}. Look at the Fact Triangle: ${product} is already the total! Think: ? × ${knownValue} = ${product}.`,
      };
    }

    if ((mode === 'share' || mode === 'group') && guess === knownValue && knownValue !== expected) {
      return {
        ok: false,
        kind: 'group-confusion',
        message:
          mode === 'share'
            ? `Wait — ${knownValue} is the number of groups given in the problem! We need how many items are in EACH group (${product} ÷ ${knownValue}).`
            : `Wait — ${knownValue} is the size of each group given in the problem! We need how many GROUPS are filled (${product} ÷ ${knownValue}).`,
      };
    }
  } else {
    // Finding the product
    if (guess === product / knownValue + knownValue || guess === Math.round(product / knownValue) + knownValue) {
      const other = Math.round(product / knownValue);
      return {
        ok: false,
        kind: 'added-instead',
        message: `You added ${other} + ${knownValue} = ${guess}! Multiply ${other} × ${knownValue} to get the total product.`,
      };
    }
  }

  if (Math.abs(guess - expected) === 1) {
    return {
      ok: false,
      kind: 'off-by-one',
      message: isFindingProduct
        ? `Very close! Skip-count by ${knownValue} carefully to check your product.`
        : `Very close (off by 1)! Check what number times ${knownValue} equals ${product}.`,
    };
  }

  return {
    ok: false,
    kind: 'wrong',
    message: isFindingProduct
      ? `Not quite. Multiply the two factors at the bottom of the triangle to get the top product.`
      : `Not quite. Think multiplication: What number times ${knownValue} equals ${product}?`,
  };
}

export function generateG3Unit4SprintProblem(
  filter: SprintTopicFilter = 'all',
  rng: () => number = Math.random,
  prevKey?: string
): MultiplicationDivisionSprintProblem {
  const randInt = (min: number, max: number) =>
    Math.floor(rng() * (max - min + 1)) + min;
  const topics: G3Unit4Tab[] = ['fact-family', 'share-group', 'unknown-factor'];

  const buildOne = (bump: number): MultiplicationDivisionSprintProblem => {
    const factorA = randInt(2, 9);
    const rawB = randInt(2, 9);
    const factorB = bump === 0 ? rawB : ((rawB - 2 + bump) % 8) + 2;
    const product = factorA * factorB;
    const theme = SHARE_GROUP_THEME_LIST[randInt(0, SHARE_GROUP_THEME_LIST.length - 1)];

    const topic: G3Unit4Tab =
      filter === 'all' ? topics[(randInt(0, topics.length - 1) + bump) % topics.length] : filter;

    if (topic === 'fact-family') {
      const unknownRoll = (randInt(0, 2) + bump) % 3;
      const unknown: UnknownRole =
        unknownRoll === 0 ? 'product' : unknownRoll === 1 ? 'factorA' : 'factorB';
      const expected = unknown === 'product' ? product : unknown === 'factorA' ? factorA : factorB;
      const knownValue = unknown === 'factorA' ? factorB : factorA;
      const prompt =
        unknown === 'product'
          ? `Complete the Fact Triangle: ${factorA} × ${factorB} = ?`
          : unknown === 'factorA'
            ? `Use the Fact Triangle to complete: ${product} ÷ ${factorB} = ?`
            : `Use the Fact Triangle to complete: ${product} ÷ ${factorA} = ?`;
      const key = `ff-${factorA}-${factorB}-${unknown}`;

      return {
        id: key,
        key,
        topic,
        variant: 'fact-triangle',
        factorA,
        factorB,
        product,
        divisor: knownValue,
        unknown,
        theme: theme.id,
        prompt,
        expected,
        knownValue,
        equationHint: `${factorA} × ${factorB} = ${product}`,
      };
    }

    if (topic === 'share-group') {
      const kind: DivisionKind = (rng() < 0.5 ? 0 : 1) ^ (bump % 2) ? 'group' : 'share';
      if (kind === 'share') {
        const interp = buildDivisionInterpretation(product, factorA, 'share', theme.id);
        const key = `sg-share-${product}-${factorA}`;
        return {
          id: key,
          key,
          topic,
          variant: 'equal-share',
          factorA,
          factorB,
          product,
          divisor: factorA,
          unknown: 'factorB',
          theme: theme.id,
          prompt: interp.questionPrompt,
          expected: factorB,
          knownValue: factorA,
          oppositeAnswer: factorA,
          equationHint: interp.equation,
        };
      }

      const interp = buildDivisionInterpretation(product, factorB, 'group', theme.id);
      const key = `sg-group-${product}-${factorB}`;
      return {
        id: key,
        key,
        topic,
        variant: 'equal-group',
        factorA,
        factorB,
        product,
        divisor: factorB,
        unknown: 'factorA',
        theme: theme.id,
        prompt: interp.questionPrompt,
        expected: factorA,
        knownValue: factorB,
        oppositeAnswer: factorB,
        equationHint: interp.equation,
      };
    }

    // unknown-factor
    const missing: UnknownRole = (rng() < 0.5 ? 0 : 1) ^ (bump % 2) ? 'factorB' : 'factorA';
    const prob = buildUnknownFactorProblem(factorA, factorB, missing);
    const key = `uf-${factorA}-${factorB}-${missing}`;
    return {
      id: key,
      key,
      topic,
      variant: 'unknown-factor',
      factorA,
      factorB,
      product,
      divisor: prob.knownFactor,
      unknown: missing,
      theme: theme.id,
      prompt: `Find the unknown factor: ${prob.multiplicationEquation} (Think: ${prob.divisionEquation})`,
      expected: prob.answer,
      knownValue: prob.knownFactor,
      equationHint: prob.completedDivision,
    };
  };

  let candidate = buildOne(0);
  for (let attempt = 1; attempt <= 12 && prevKey !== undefined && candidate.key === prevKey; attempt += 1) {
    candidate = buildOne(attempt > 8 ? attempt - 8 : 0);
  }
  return candidate;
}
