export type G4Unit5Tab = 'times-as-many' | 'metric' | 'customary';

export type MultiplicativeUnknown = 'total' | 'times' | 'base';

export interface ComparisonPreset {
  base: number;
  times: number;
  itemLabel: string;
}

export const COMPARISON_PRESETS: ComparisonPreset[] = [
  { base: 6, times: 4, itemLabel: 'stickers' },
  { base: 8, times: 3, itemLabel: 'books' },
  { base: 5, times: 7, itemLabel: 'inches of ribbon' },
  { base: 12, times: 5, itemLabel: 'marbles' },
  { base: 9, times: 6, itemLabel: 'points' },
  { base: 15, times: 4, itemLabel: 'beads' },
];

export interface MultiplicativeComparisonProblem {
  id: string;
  base: number;
  times: number;
  total: number;
  unknown: MultiplicativeUnknown;
  expected: number;
  storyPrompt: string;
  equationHint: string;
  explanation: string;
}

export interface ComparisonFeedback {
  ok: boolean;
  kind: 'correct' | 'additive-trap' | 'invalid' | 'wrong';
  message: string;
}

export type UnitConversionId =
  | 'km-m'
  | 'm-cm'
  | 'cm-mm'
  | 'kg-g'
  | 'L-mL'
  | 'yd-ft'
  | 'ft-in'
  | 'lb-oz'
  | 'gal-qt'
  | 'qt-pt'
  | 'hr-min'
  | 'min-sec';

export interface UnitConversionSpec {
  id: UnitConversionId;
  category: 'metric' | 'customary';
  domain: 'length' | 'mass' | 'capacity' | 'time';
  fromUnit: string;
  toUnit: string;
  fromPlural: string;
  toPlural: string;
  factor: number;
  defaultAmount: number;
  defaultMinor: number;
}

export const UNIT_CONVERSIONS: readonly UnitConversionSpec[] = [
  // Metric (4.MD.A.1)
  {
    id: 'km-m',
    category: 'metric',
    domain: 'length',
    fromUnit: 'km',
    toUnit: 'm',
    fromPlural: 'kilometers',
    toPlural: 'meters',
    factor: 1000,
    defaultAmount: 3,
    defaultMinor: 0,
  },
  {
    id: 'm-cm',
    category: 'metric',
    domain: 'length',
    fromUnit: 'm',
    toUnit: 'cm',
    fromPlural: 'meters',
    toPlural: 'centimeters',
    factor: 100,
    defaultAmount: 4,
    defaultMinor: 0,
  },
  {
    id: 'cm-mm',
    category: 'metric',
    domain: 'length',
    fromUnit: 'cm',
    toUnit: 'mm',
    fromPlural: 'centimeters',
    toPlural: 'millimeters',
    factor: 10,
    defaultAmount: 7,
    defaultMinor: 0,
  },
  {
    id: 'kg-g',
    category: 'metric',
    domain: 'mass',
    fromUnit: 'kg',
    toUnit: 'g',
    fromPlural: 'kilograms',
    toPlural: 'grams',
    factor: 1000,
    defaultAmount: 5,
    defaultMinor: 0,
  },
  {
    id: 'L-mL',
    category: 'metric',
    domain: 'capacity',
    fromUnit: 'L',
    toUnit: 'mL',
    fromPlural: 'liters',
    toPlural: 'milliliters',
    factor: 1000,
    defaultAmount: 2,
    defaultMinor: 0,
  },
  // Customary & Time (4.MD.A.1)
  {
    id: 'yd-ft',
    category: 'customary',
    domain: 'length',
    fromUnit: 'yd',
    toUnit: 'ft',
    fromPlural: 'yards',
    toPlural: 'feet',
    factor: 3,
    defaultAmount: 5,
    defaultMinor: 0,
  },
  {
    id: 'ft-in',
    category: 'customary',
    domain: 'length',
    fromUnit: 'ft',
    toUnit: 'in',
    fromPlural: 'feet',
    toPlural: 'inches',
    factor: 12,
    defaultAmount: 4,
    defaultMinor: 0,
  },
  {
    id: 'lb-oz',
    category: 'customary',
    domain: 'mass',
    fromUnit: 'lb',
    toUnit: 'oz',
    fromPlural: 'pounds',
    toPlural: 'ounces',
    factor: 16,
    defaultAmount: 3,
    defaultMinor: 0,
  },
  {
    id: 'gal-qt',
    category: 'customary',
    domain: 'capacity',
    fromUnit: 'gal',
    toUnit: 'qt',
    fromPlural: 'gallons',
    toPlural: 'quarts',
    factor: 4,
    defaultAmount: 4,
    defaultMinor: 0,
  },
  {
    id: 'qt-pt',
    category: 'customary',
    domain: 'capacity',
    fromUnit: 'qt',
    toUnit: 'pt',
    fromPlural: 'quarts',
    toPlural: 'pints',
    factor: 2,
    defaultAmount: 6,
    defaultMinor: 0,
  },
  {
    id: 'hr-min',
    category: 'customary',
    domain: 'time',
    fromUnit: 'hr',
    toUnit: 'min',
    fromPlural: 'hours',
    toPlural: 'minutes',
    factor: 60,
    defaultAmount: 3,
    defaultMinor: 0,
  },
  {
    id: 'min-sec',
    category: 'customary',
    domain: 'time',
    fromUnit: 'min',
    toUnit: 'sec',
    fromPlural: 'minutes',
    toPlural: 'seconds',
    factor: 60,
    defaultAmount: 4,
    defaultMinor: 0,
  },
];

export const METRIC_CONVERSIONS = UNIT_CONVERSIONS.filter((c) => c.category === 'metric');
export const CUSTOMARY_CONVERSIONS = UNIT_CONVERSIONS.filter((c) => c.category === 'customary');

export function getConversionSpec(id: string | undefined): UnitConversionSpec {
  const found = UNIT_CONVERSIONS.find((c) => c.id === id);
  return found ?? UNIT_CONVERSIONS[1]; // default 'm-cm'
}

export interface ConversionResult {
  valid: boolean;
  spec: UnitConversionSpec;
  major: number;
  minor: number;
  majorConverted: number;
  total: number;
  expressionLabel: string;
  error?: string;
}

export function convertUnitsExact(
  convId: UnitConversionId,
  major: number,
  minor = 0
): ConversionResult {
  const spec = getConversionSpec(convId);
  if (!Number.isInteger(major) || major < 0 || major > 500) {
    return {
      valid: false,
      spec,
      major: 0,
      minor: 0,
      majorConverted: 0,
      total: 0,
      expressionLabel: '',
      error: `Enter a whole number from 0 to 500 ${spec.fromPlural}.`,
    };
  }
  if (!Number.isInteger(minor) || minor < 0 || minor >= spec.factor * 10) {
    return {
      valid: false,
      spec,
      major,
      minor: 0,
      majorConverted: 0,
      total: 0,
      expressionLabel: '',
      error: `Extra ${spec.toPlural} must be a whole number starting at 0.`,
    };
  }
  const majorConverted = major * spec.factor;
  const total = majorConverted + minor;
  const expressionLabel =
    minor > 0
      ? `${major} ${spec.fromUnit} ${minor} ${spec.toUnit} = ${total} ${spec.toUnit}`
      : `${major} ${spec.fromUnit} = ${total} ${spec.toUnit}`;
  return {
    valid: true,
    spec,
    major,
    minor,
    majorConverted,
    total,
    expressionLabel,
  };
}

export interface ConversionTableRow {
  fromAmount: number;
  toAmount: number;
  isTarget: boolean;
}

export function buildConversionTableRows(
  convId: UnitConversionId,
  targetAmount: number
): ConversionTableRow[] {
  const spec = getConversionSpec(convId);
  const safeTarget = Number.isInteger(targetAmount) && targetAmount >= 1 ? targetAmount : 1;
  const amounts = [1, 2, 3, 4, 5];
  if (!amounts.includes(safeTarget)) {
    amounts.push(safeTarget);
  }
  return amounts.map((amt) => ({
    fromAmount: amt,
    toAmount: amt * spec.factor,
    isTarget: amt === safeTarget,
  }));
}

export function checkMultiplicativeComparisonGuess(
  base: number,
  times: number,
  unknown: MultiplicativeUnknown,
  guess: number
): ComparisonFeedback {
  if (!Number.isInteger(guess) || guess < 1) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Enter a whole number greater than or equal to 1.',
    };
  }

  const total = base * times;
  const expected = unknown === 'total' ? total : unknown === 'times' ? times : base;

  // Always check exact match FIRST before any additive trap check!
  if (guess === expected) {
    if (unknown === 'total') {
      return {
        ok: true,
        kind: 'correct',
        message: `Spot on! ${times} times as many as ${base} is ${times} × ${base} = ${total}.`,
      };
    }
    if (unknown === 'times') {
      return {
        ok: true,
        kind: 'correct',
        message: `Exact match! ${total} is ${times} times as many as ${base} because ${times} × ${base} = ${total}.`,
      };
    }
    return {
      ok: true,
      kind: 'correct',
      message: `Yes! The base amount is ${base} because ${times} × ${base} = ${total} (${total} ÷ ${times} = ${base}).`,
    };
  }

  // Additive trap checks
  if (unknown === 'total' && guess === base + times) {
    return {
      ok: false,
      kind: 'additive-trap',
      message: `Watch out for the additive trap! "${times} times as many" means ${times} equal groups of ${base} (multiply ${times} × ${base}), not ${base} + ${times} = ${guess}!`,
    };
  }
  if (unknown === 'times' && guess === total - base) {
    return {
      ok: false,
      kind: 'additive-trap',
      message: `Watch out for the additive trap! Finding "how many times as many" uses multiplication or division (? × ${base} = ${total}, or ${total} ÷ ${base}), not ${total} − ${base} = ${guess}!`,
    };
  }
  if (unknown === 'base' && guess === total - times) {
    return {
      ok: false,
      kind: 'additive-trap',
      message: `Watch out for the additive trap! When ${total} is ${times} times as many as the base, divide ${total} ÷ ${times}, not ${total} − ${times} = ${guess}!`,
    };
  }

  if (unknown === 'total') {
    return {
      ok: false,
      kind: 'wrong',
      message: `Not quite. Model ${times} equal groups of ${base} and multiply ${times} × ${base}.`,
    };
  }
  if (unknown === 'times') {
    return {
      ok: false,
      kind: 'wrong',
      message: `Not quite. Ask: how many groups of ${base} make ${total}? Divide ${total} ÷ ${base}.`,
    };
  }
  return {
    ok: false,
    kind: 'wrong',
    message: `Not quite. ${times} equal groups make ${total}, so divide ${total} ÷ ${times} to find each group.`,
  };
}

export interface ConversionFeedback {
  ok: boolean;
  kind:
    | 'correct'
    | 'mixed-concat'
    | 'wrong-base10'
    | 'divided-or-unchanged'
    | 'forgot-minor'
    | 'invalid'
    | 'wrong';
  message: string;
}

export function checkConversionGuess(
  convId: UnitConversionId,
  major: number,
  minor: number,
  guess: number
): ConversionFeedback {
  const spec = getConversionSpec(convId);
  if (!Number.isInteger(guess) || guess < 0) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Enter a whole number greater than or equal to 0.',
    };
  }

  const expected = major * spec.factor + minor;

  // Always check exact match FIRST
  if (guess === expected) {
    const breakdown =
      minor > 0
        ? `${major} × ${spec.factor} + ${minor} = ${expected} ${spec.toUnit}`
        : `${major} × ${spec.factor} = ${expected} ${spec.toUnit}`;
    return {
      ok: true,
      kind: 'correct',
      message: `Exact match! Since 1 ${spec.fromUnit} = ${spec.factor} ${spec.toUnit}, ${breakdown}.`,
    };
  }

  // Trap 1: Mixed-unit concatenation (e.g. 2 m 5 cm -> 25, or 3 ft 4 in -> 34)
  if (minor > 0 && String(guess) === `${major}${minor}`) {
    return {
      ok: false,
      kind: 'mixed-concat',
      message: `Watch out! Don't glue ${major} and ${minor} together into ${guess}! First convert ${major} ${spec.fromUnit} (${major} × ${spec.factor} ${spec.toUnit}), then add ${minor} ${spec.toUnit}.`,
    };
  }

  // Trap 2: Forgot to add minor units
  if (minor > 0 && guess === major * spec.factor) {
    return {
      ok: false,
      kind: 'forgot-minor',
      message: `Close! You converted ${major} ${spec.fromUnit} = ${major * spec.factor} ${spec.toUnit} — now don't forget to add the extra ${minor} ${spec.toUnit}!`,
    };
  }

  // Trap 3: Wrong base-10 multiplier on customary/time (e.g. ×10, ×100, ×1000)
  if (
    spec.category === 'customary' &&
    [10, 100, 1000].some((p) => p !== spec.factor && (guess === major * p + minor || guess === major * p))
  ) {
    return {
      ok: false,
      kind: 'wrong-base10',
      message: `Careful! ${spec.fromUnit} to ${spec.toUnit} does NOT use a base-10 rule (×10 or ×100). Use the table: 1 ${spec.fromUnit} = ${spec.factor} ${spec.toUnit}, so compute ${major} × ${spec.factor}${minor > 0 ? ` + ${minor}` : ''}!`,
    };
  }

  // Trap 4: Wrong base-10 power on metric
  if (
    spec.category === 'metric' &&
    [10, 100, 1000].some((p) => p !== spec.factor && (guess === major * p + minor || guess === major * p))
  ) {
    return {
      ok: false,
      kind: 'wrong-base10',
      message: `Check the metric rule! 1 ${spec.fromUnit} = ${spec.factor} ${spec.toUnit} (multiply by ${spec.factor}), not a different power of 10. Compute ${major} × ${spec.factor}${minor > 0 ? ` + ${minor}` : ''}.`,
    };
  }

  // Trap 5: Divided instead of multiplying or left major unchanged
  if (
    guess === major + minor ||
    guess === major ||
    (major > 0 && guess < major) ||
    guess === Math.floor(major / spec.factor) + minor
  ) {
    return {
      ok: false,
      kind: 'divided-or-unchanged',
      message: `Larger units (${spec.fromUnit}) split into MORE smaller units (${spec.toUnit}), so MULTIPLY by ${spec.factor} instead of dividing or keeping ${major}!`,
    };
  }

  return {
    ok: false,
    kind: 'wrong',
    message: `Not quite. Multiply ${major} × ${spec.factor}${
      minor > 0 ? `, then add ${minor} ${spec.toUnit}` : ` to convert to ${spec.toUnit}`
    }.`,
  };
}

export interface ComparisonDemoStep {
  stepNumber: number;
  title: string;
  narration: string;
  showGroups: boolean;
  showAdditiveGhost: boolean;
  showTotal: boolean;
}

export function buildComparisonDemoSteps(base: number, times: number): ComparisonDemoStep[] {
  const safeBase = Number.isInteger(base) && base >= 2 ? base : 6;
  const safeTimes = Number.isInteger(times) && times >= 2 ? times : 4;
  const total = safeBase * safeTimes;
  const additive = safeBase + safeTimes;

  return [
    {
      stepNumber: 1,
      title: `Start with the Base Bar (${safeBase})`,
      narration: `The base quantity is ${safeBase}. We draw one bar of size ${safeBase} to represent 1×.`,
      showGroups: false,
      showAdditiveGhost: false,
      showTotal: false,
    },
    {
      stepNumber: 2,
      title: `Make ${safeTimes} Equal Copies`,
      narration: `"${safeTimes} times as many as ${safeBase}" means stacking ${safeTimes} equal bars of ${safeBase} end to end.`,
      showGroups: true,
      showAdditiveGhost: false,
      showTotal: false,
    },
    {
      stepNumber: 3,
      title: `Compare Against the Additive Trap`,
      narration: `Adding ${safeBase} + ${safeTimes} only gives ${additive} (the short rose bar). "${safeTimes} times as many" multiplies instead!`,
      showGroups: true,
      showAdditiveGhost: true,
      showTotal: false,
    },
    {
      stepNumber: 4,
      title: `Multiply: ${safeTimes} × ${safeBase} = ${total}`,
      narration: `Count all ${safeTimes} equal groups of ${safeBase}: ${safeTimes} × ${safeBase} = ${total}.`,
      showGroups: true,
      showAdditiveGhost: true,
      showTotal: true,
    },
  ];
}

export interface ConversionDemoStep {
  stepNumber: number;
  title: string;
  narration: string;
  revealTable: boolean;
  revealMajorMultiply: boolean;
  revealTotal: boolean;
}

export function buildConversionDemoSteps(
  convId: UnitConversionId,
  major: number,
  minor = 0
): ConversionDemoStep[] {
  const spec = getConversionSpec(convId);
  const safeMajor = Number.isInteger(major) && major >= 1 ? major : spec.defaultAmount;
  const safeMinor = Number.isInteger(minor) && minor >= 0 ? minor : 0;
  const majorConverted = safeMajor * spec.factor;
  const total = majorConverted + safeMinor;

  return [
    {
      stepNumber: 1,
      title: `Know the Unit Rule: 1 ${spec.fromUnit} = ${spec.factor} ${spec.toUnit}`,
      narration: `Every 1 ${spec.fromUnit} holds ${spec.factor} ${spec.toUnit}. Since ${spec.fromUnit} is larger than ${spec.toUnit}, we will get MORE smaller units.`,
      revealTable: false,
      revealMajorMultiply: false,
      revealTotal: false,
    },
    {
      stepNumber: 2,
      title: `See the ×${spec.factor} Pattern in the Table`,
      narration: `Look down the equivalence table: 1 → ${spec.factor}, 2 → ${2 * spec.factor}, 3 → ${3 * spec.factor}. Each ${spec.fromUnit} multiplies by ${spec.factor}.`,
      revealTable: true,
      revealMajorMultiply: false,
      revealTotal: false,
    },
    {
      stepNumber: 3,
      title: `Multiply ${safeMajor} × ${spec.factor} = ${majorConverted} ${spec.toUnit}`,
      narration: `Multiply the ${safeMajor} ${safeMajor === 1 ? spec.fromUnit : spec.fromPlural} by ${spec.factor}: ${safeMajor} × ${spec.factor} = ${majorConverted} ${spec.toUnit}.`,
      revealTable: true,
      revealMajorMultiply: true,
      revealTotal: safeMinor === 0,
    },
    {
      stepNumber: 4,
      title:
        safeMinor > 0
          ? `Add the Extra ${safeMinor} ${spec.toUnit}: Total = ${total} ${spec.toUnit}`
          : `Final Answer: ${safeMajor} ${spec.fromUnit} = ${total} ${spec.toUnit}`,
      narration:
        safeMinor > 0
          ? `Now add the remaining ${safeMinor} ${spec.toUnit}: ${majorConverted} + ${safeMinor} = ${total} ${spec.toUnit} (not ${safeMajor}${safeMinor}!).`
          : `So ${safeMajor} ${spec.fromUnit} equals ${total} ${spec.toUnit}.`,
      revealTable: true,
      revealMajorMultiply: true,
      revealTotal: true,
    },
  ];
}

interface StoryTemplate {
  build: (base: number, times: number, total: number, unknown: MultiplicativeUnknown) => string;
}

const STORY_TEMPLATES: readonly StoryTemplate[] = [
  {
    build: (base, times, total, unknown) => {
      if (unknown === 'total') {
        return `Maya has ${base} stickers. Leo has ${times} times as many stickers as Maya. How many stickers does Leo have?`;
      }
      if (unknown === 'times') {
        return `Maya has ${base} stickers and Leo has ${total} stickers. How many times as many stickers does Leo have as Maya?`;
      }
      return `Leo has ${total} stickers, which is ${times} times as many stickers as Maya has. How many stickers does Maya have?`;
    },
  },
  {
    build: (base, times, total, unknown) => {
      if (unknown === 'total') {
        return `A blue ribbon is ${base} inches long. A gold ribbon is ${times} times as long as the blue ribbon. How long is the gold ribbon?`;
      }
      if (unknown === 'times') {
        return `A blue ribbon is ${base} inches long and a gold ribbon is ${total} inches long. The gold ribbon is how many times as long as the blue ribbon?`;
      }
      return `A gold ribbon is ${total} inches long, which is ${times} times as long as a blue ribbon. How long is the blue ribbon?`;
    },
  },
  {
    build: (base, times, total, unknown) => {
      if (unknown === 'total') {
        return `Noah read ${base} pages on Monday. On Tuesday, he read ${times} times as many pages. How many pages did Noah read on Tuesday?`;
      }
      if (unknown === 'times') {
        return `Noah read ${base} pages on Monday and ${total} pages on Tuesday. How many times as many pages did he read on Tuesday?`;
      }
      return `Noah read ${total} pages on Tuesday, which is ${times} times as many pages as he read on Monday. How many pages did he read on Monday?`;
    },
  },
  {
    build: (base, times, total, unknown) => {
      if (unknown === 'total') {
        return `A small basket holds ${base} apples. A large crate holds ${times} times as many apples. How many apples fit in the large crate?`;
      }
      if (unknown === 'times') {
        return `A small basket holds ${base} apples and a large crate holds ${total} apples. How many times as many apples does the crate hold?`;
      }
      return `A large crate holds ${total} apples, which is ${times} times as many as a small basket. How many apples fit in the small basket?`;
    },
  },
];

export function buildComparisonStoryPrompt(
  base: number,
  times: number,
  unknown: MultiplicativeUnknown,
  templateIdx = 0
): string {
  const total = base * times;
  const tpl = STORY_TEMPLATES[Math.abs(templateIdx) % STORY_TEMPLATES.length];
  return tpl.build(base, times, total, unknown);
}

function pick<T>(arr: readonly T[], rng: () => number): T {
  const idx = Math.floor(rng() * arr.length) % arr.length;
  return arr[idx < 0 ? 0 : idx];
}

export type G4Unit5SprintProblem =
  | {
      kind: 'comparison';
      id: string;
      tab: 'times-as-many';
      base: number;
      times: number;
      total: number;
      unknown: MultiplicativeUnknown;
      answer: number;
      prompt: string;
      stepHint: string;
      explanation: string;
    }
  | {
      kind: 'conversion';
      id: string;
      tab: 'metric' | 'customary';
      convId: UnitConversionId;
      spec: UnitConversionSpec;
      major: number;
      minor: number;
      answer: number;
      prompt: string;
      stepHint: string;
      explanation: string;
    };

const VALID_BASES = [3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 15, 20];
const VALID_TIMES = [2, 3, 4, 5, 6, 7, 8, 9];

export function generateComparisonProblem(
  rng: () => number = Math.random,
  forcedUnknown?: MultiplicativeUnknown
): MultiplicativeComparisonProblem {
  let base = pick(VALID_BASES, rng);
  let times = pick(VALID_TIMES, rng);
  // Explicitly guard against (base=2, times=2) collision
  if (base === 2 && times === 2) {
    base = 3;
  }
  const total = base * times;
  const unknown: MultiplicativeUnknown =
    forcedUnknown ?? pick(['total', 'times', 'base'] as const, rng);
  const expected = unknown === 'total' ? total : unknown === 'times' ? times : base;
  const tplIdx = Math.floor(rng() * STORY_TEMPLATES.length);
  const idSuffix = Math.floor(rng() * 1_000_000).toString(36);

  return {
    id: `cmp-${base}-${times}-${unknown}-${idSuffix}`,
    base,
    times,
    total,
    unknown,
    expected,
    storyPrompt: buildComparisonStoryPrompt(base, times, unknown, tplIdx),
    equationHint:
      unknown === 'total'
        ? `${times} × ${base} = ?`
        : unknown === 'times'
          ? `? × ${base} = ${total}  (or ${total} ÷ ${base})`
          : `${times} × ? = ${total}  (or ${total} ÷ ${times})`,
    explanation: `${times} × ${base} = ${total}.`,
  };
}

export function generateConversionProblem(
  category: 'metric' | 'customary',
  rng: () => number = Math.random,
  allowMixed = true
): Extract<G4Unit5SprintProblem, { kind: 'conversion' }> {
  const pool = category === 'metric' ? METRIC_CONVERSIONS : CUSTOMARY_CONVERSIONS;
  const spec = pick(pool, rng);
  const major = 2 + Math.floor(rng() * 7); // 2..8
  const useMixed = allowMixed && rng() < 0.45;
  let minor = 0;
  if (useMixed) {
    if (spec.factor === 1000) {
      minor = pick([50, 250, 400, 500, 750], rng);
    } else if (spec.factor === 100) {
      minor = pick([5, 8, 25, 35, 60, 75], rng);
    } else if (spec.factor === 60) {
      minor = pick([10, 15, 20, 30, 45], rng);
    } else if (spec.factor >= 10) {
      minor = 2 + Math.floor(rng() * (spec.factor - 3));
    } else {
      minor = 1 + Math.floor(rng() * (spec.factor - 1));
    }
  }

  const answer = major * spec.factor + minor;
  const idSuffix = Math.floor(rng() * 1_000_000).toString(36);
  const prompt =
    minor > 0
      ? `Convert ${major} ${spec.fromUnit} ${minor} ${spec.toUnit} to ${spec.toPlural} (${spec.toUnit}).`
      : `Convert ${major} ${spec.fromUnit} to ${spec.toPlural} (${spec.toUnit}).`;

  const stepHint =
    minor > 0
      ? `1 ${spec.fromUnit} = ${spec.factor} ${spec.toUnit} → (${major} × ${spec.factor}) + ${minor}`
      : `1 ${spec.fromUnit} = ${spec.factor} ${spec.toUnit} → ${major} × ${spec.factor}`;

  const explanation =
    minor > 0
      ? `${major} × ${spec.factor} = ${major * spec.factor}, plus ${minor} = ${answer} ${spec.toUnit}.`
      : `${major} × ${spec.factor} = ${answer} ${spec.toUnit}.`;

  return {
    kind: 'conversion',
    id: `conv-${spec.id}-${major}-${minor}-${idSuffix}`,
    tab: category,
    convId: spec.id,
    spec,
    major,
    minor,
    answer,
    prompt,
    stepHint,
    explanation,
  };
}

export function getG4Unit5SprintKey(p: G4Unit5SprintProblem): string {
  if (p.kind === 'comparison') return `cmp-${p.base}-${p.times}-${p.unknown}`;
  return `conv-${p.convId}-${p.major}-${p.minor}`;
}

function generateG4Unit5SprintCandidate(
  tab: G4Unit5Tab | undefined,
  rng: () => number
): G4Unit5SprintProblem {
  const chosenTab: G4Unit5Tab = tab ?? pick(['times-as-many', 'metric', 'customary'] as const, rng);
  if (chosenTab === 'times-as-many') {
    const p = generateComparisonProblem(rng);
    return {
      kind: 'comparison',
      id: p.id,
      tab: 'times-as-many',
      base: p.base,
      times: p.times,
      total: p.total,
      unknown: p.unknown,
      answer: p.expected,
      prompt: p.storyPrompt,
      stepHint: p.equationHint,
      explanation: p.explanation,
    };
  }
  return generateConversionProblem(chosenTab, rng, true);
}

export function generateG4Unit5SprintProblem(
  tab?: G4Unit5Tab,
  rng: () => number = Math.random,
  prevKey?: string
): G4Unit5SprintProblem {
  let candidate = generateG4Unit5SprintCandidate(tab, rng);
  if (!prevKey) return candidate;

  for (let attempt = 0; attempt < 20; attempt++) {
    const key = getG4Unit5SprintKey(candidate);
    if (
      candidate.id !== prevKey &&
      key !== prevKey &&
      !prevKey.startsWith(`${key}-`)
    ) {
      return candidate;
    }
    candidate = generateG4Unit5SprintCandidate(tab, rng);
  }
  return candidate;
}
