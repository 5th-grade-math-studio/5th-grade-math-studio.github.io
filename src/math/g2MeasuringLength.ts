import { articlePhrase } from '../utils/grammar.ts';

export type G2Unit3Tab = 'ruler' | 'compare' | 'line-plot';
export type LengthUnit = 'in' | 'cm';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export interface DiagnosticFeedback {
  ok: boolean;
  kind:
    | 'correct'
    | 'invalid'
    | 'off-zero-trap'
    | 'wrong-operation'
    | 'off-by-one'
    | 'wrong-unit'
    | 'wrong';
  message: string;
}

export interface MeasureObjectPreset {
  id: string;
  label: string;
  unit: LengthUnit;
  length: number;
  startTick: number;
  compareLength: number;
  compareLabel: string;
  note: string;
}

export const MEASURE_PRESETS: MeasureObjectPreset[] = [
  {
    id: 'crayon-in',
    label: 'Crayon (4 in)',
    unit: 'in',
    length: 4,
    startTick: 0,
    compareLength: 7,
    compareLabel: 'Marker',
    note: 'Starts at 0 and reaches 4 inches',
  },
  {
    id: 'pencil-in',
    label: 'Pencil (6 in)',
    unit: 'in',
    length: 6,
    startTick: 0,
    compareLength: 2,
    compareLabel: 'Eraser',
    note: 'Compare a 6-inch pencil and a 2-inch eraser',
  },
  {
    id: 'broken-ruler-in',
    label: 'Broken Ruler (2 to 7 in)',
    unit: 'in',
    length: 5,
    startTick: 2,
    compareLength: 8,
    compareLabel: 'Ribbon',
    note: 'Starts at 2 and ends at 7: count 5 unit spaces!',
  },
  {
    id: 'leaf-cm',
    label: 'Leaf (9 cm)',
    unit: 'cm',
    length: 9,
    startTick: 0,
    compareLength: 14,
    compareLabel: 'Twig',
    note: 'Centimeters are smaller units than inches',
  },
  {
    id: 'ribbon-cm',
    label: 'Craft Ribbon (15 cm)',
    unit: 'cm',
    length: 15,
    startTick: 0,
    compareLength: 8,
    compareLabel: 'Paperclip Chain',
    note: 'Compare 15 cm and 8 cm on a centimeter ruler',
  },
  {
    id: 'broken-ruler-cm',
    label: 'Broken Ruler (3 to 11 cm)',
    unit: 'cm',
    length: 8,
    startTick: 3,
    compareLength: 12,
    compareLabel: 'Bookmark',
    note: 'Starts at 3 cm and ends at 11 cm: 11 − 3 = 8 cm',
  },
];

export interface LengthLinePlotDataset {
  id: string;
  title: string;
  unit: LengthUnit;
  itemLabel: string;
  values: number[];
}

export const LENGTH_LINE_PLOT_DATASETS: LengthLinePlotDataset[] = [
  {
    id: 'leaves-cm',
    title: 'Leaf Lengths Collected',
    unit: 'cm',
    itemLabel: 'leaves',
    values: [5, 6, 6, 7, 8, 8, 8, 9, 10],
  },
  {
    id: 'pencils-in',
    title: 'Classroom Pencil Lengths',
    unit: 'in',
    itemLabel: 'pencils',
    values: [3, 4, 4, 5, 5, 5, 6, 7],
  },
  {
    id: 'ribbons-in',
    title: 'Art Ribbon Strips',
    unit: 'in',
    itemLabel: 'ribbons',
    values: [2, 3, 5, 5, 6, 6, 6, 8],
  },
];

export interface LengthLinePlotAnalysis {
  min: number;
  max: number;
  range: number;
  mostCommon: number;
  counts: Record<number, number>;
  totalItems: number;
}

export function formatUnitCount(value: number, unit: LengthUnit): string {
  if (unit === 'in') {
    return value === 1 ? '1 inch' : `${value} inches`;
  }
  return `${value} cm`;
}

export function singularizeLengthItem(itemLabel: string): string {
  const trimmed = itemLabel.trim();
  if (/ves$/i.test(trimmed)) return trimmed.slice(0, -3) + (trimmed.endsWith('ves') ? 'f' : 'F');
  if (/(?:ch|sh|s|x|z)es$/i.test(trimmed)) return trimmed.slice(0, -2);
  if (trimmed.length > 1 && /s$/i.test(trimmed)) return trimmed.slice(0, -1);
  return trimmed;
}

export function getRulerMaxForUnit(unit: LengthUnit): number {
  return unit === 'in' ? 12 : 25;
}

export function validateLengthMeasurement(
  unit: LengthUnit,
  length: number,
  startTick = 0
): ValidationResult {
  const maxUnits = getRulerMaxForUnit(unit);
  if (!Number.isInteger(length) || !Number.isInteger(startTick)) {
    return { valid: false, error: 'Use whole-unit lengths on the ruler.' };
  }
  if (startTick < 0 || startTick >= maxUnits) {
    return { valid: false, error: `Start mark must be from 0 to ${maxUnits - 1}.` };
  }
  if (length < 1 || length > maxUnits) {
    return { valid: false, error: `Length must be between 1 and ${maxUnits} ${unit}.` };
  }
  if (startTick + length > maxUnits) {
    return {
      valid: false,
      error: `Object reaches past ${maxUnits} ${unit}. Shorten the object or move the start closer to 0.`,
    };
  }
  return { valid: true };
}

export function analyzeLengthLinePlot(values: number[]): LengthLinePlotAnalysis {
  if (values.length === 0) {
    return { min: 0, max: 0, range: 0, mostCommon: 0, counts: {}, totalItems: 0 };
  }
  let min = values[0];
  let max = values[0];
  const counts: Record<number, number> = {};
  for (const v of values) {
    if (v < min) min = v;
    if (v > max) max = v;
    counts[v] = (counts[v] ?? 0) + 1;
  }
  let mostCommon = values[0];
  let bestCount = -1;
  for (const [kStr, cnt] of Object.entries(counts)) {
    const k = Number.parseInt(kStr, 10);
    if (cnt > bestCount || (cnt === bestCount && k < mostCommon)) {
      bestCount = cnt;
      mostCommon = k;
    }
  }
  return {
    min,
    max,
    range: max - min,
    mostCommon,
    counts,
    totalItems: values.length,
  };
}

export interface LengthDemoStep {
  stepNumber: number;
  title: string;
  narration: string;
  revealMeasurement: boolean;
}

export function buildRulerDemoSteps(
  unit: LengthUnit,
  length: number,
  startTick = 0,
  label = 'Object'
): LengthDemoStep[] {
  const endTick = startTick + length;
  const unitName = unit === 'in' ? 'inch' : 'centimeter';
  return [
    {
      stepNumber: 1,
      title: startTick === 0 ? 'Align left end at 0' : `Check the start mark (${startTick})`,
      narration:
        startTick === 0
          ? `Line up the left end of the ${label.toLowerCase()} with the 0 mark on the ${unitName} ruler.`
          : `The ${label.toLowerCase()} starts at ${startTick} ${unit}, not at 0! Always count the unit spaces, not just the right-end number.`,
      revealMeasurement: false,
    },
    {
      stepNumber: 2,
      title: `Count equal ${unitName} spaces`,
      narration:
        startTick === 0
          ? `Count each ${unitName} space from 0 to ${endTick}.`
          : `Count the spaces from ${startTick} to ${endTick} (or subtract ${endTick} − ${startTick}).`,
      revealMeasurement: false,
    },
    {
      stepNumber: 3,
      title: `Read the length`,
      narration: `The ${label.toLowerCase()} is ${formatUnitCount(length, unit)} long.`,
      revealMeasurement: true,
    },
  ];
}

export function buildCompareLengthDemoSteps(
  unit: LengthUnit,
  lenA: number,
  lenB: number,
  labelA = 'Object A',
  labelB = 'Object B'
): LengthDemoStep[] {
  const longer = Math.max(lenA, lenB);
  const shorter = Math.min(lenA, lenB);
  const diff = longer - shorter;
  return [
    {
      stepNumber: 1,
      title: `Measure ${labelA}`,
      narration: `${labelA} measures ${formatUnitCount(lenA, unit)} from 0.`,
      revealMeasurement: false,
    },
    {
      stepNumber: 2,
      title: `Measure ${labelB}`,
      narration: `${labelB} measures ${formatUnitCount(lenB, unit)} from 0.`,
      revealMeasurement: false,
    },
    {
      stepNumber: 3,
      title: 'Compare the difference',
      narration: `Subtract the shorter length from the longer length: ${longer} − ${shorter} = ${formatUnitCount(diff, unit)} difference.`,
      revealMeasurement: true,
    },
  ];
}

export function buildLinePlotDemoSteps(ds: LengthLinePlotDataset): LengthDemoStep[] {
  const stats = analyzeLengthLinePlot(ds.values);
  return [
    {
      stepNumber: 1,
      title: 'Read the number line scale',
      narration: `Each mark along the bottom stands for 1 whole ${ds.unit === 'in' ? 'inch' : 'centimeter'}.`,
      revealMeasurement: false,
    },
    {
      stepNumber: 2,
      title: 'Count X marks above each number',
      narration: `Each X stands for 1 item in "${ds.title}" (${stats.totalItems} ${ds.itemLabel} total).`,
      revealMeasurement: false,
    },
    {
      stepNumber: 3,
      title: 'Find most common and range',
      narration: `Most common length: ${formatUnitCount(stats.mostCommon, ds.unit)}. Longest − shortest: ${stats.max} − ${stats.min} = ${formatUnitCount(stats.range, ds.unit)}.`,
      revealMeasurement: true,
    },
  ];
}

export function getRulerMeasureFeedback(
  guessRaw: string,
  expectedLen: number,
  unit: LengthUnit,
  startTick = 0
): DiagnosticFeedback {
  const trimmed = guessRaw.trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) {
    return { ok: false, kind: 'invalid', message: 'Enter a whole number.' };
  }
  const guess = Number.parseInt(trimmed, 10);
  if (guess === expectedLen) {
    return {
      ok: true,
      kind: 'correct',
      message: `Correct! The length is ${formatUnitCount(expectedLen, unit)}.`,
    };
  }
  if (startTick > 0 && guess === startTick + expectedLen) {
    return {
      ok: false,
      kind: 'off-zero-trap',
      message: `Watch out: the object starts at ${startTick}, not 0! Count the spaces between ${startTick} and ${startTick + expectedLen}.`,
    };
  }
  if (Math.abs(guess - expectedLen) === 1) {
    return {
      ok: false,
      kind: 'off-by-one',
      message: 'Off by 1! Count the spaces between tick marks, not the tick marks themselves.',
    };
  }
  return {
    ok: false,
    kind: 'wrong',
    message: `Count each ${unit === 'in' ? 'inch' : 'centimeter'} space from the left end to the right end.`,
  };
}

export function getLengthCompareFeedback(
  guessRaw: string,
  lenA: number,
  lenB: number,
  unit: LengthUnit
): DiagnosticFeedback {
  const trimmed = guessRaw.trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) {
    return { ok: false, kind: 'invalid', message: 'Enter a whole number.' };
  }
  const guess = Number.parseInt(trimmed, 10);
  const diff = Math.abs(lenA - lenB);
  if (guess === diff) {
    return {
      ok: true,
      kind: 'correct',
      message: `Great comparing! The difference is ${formatUnitCount(diff, unit)}.`,
    };
  }
  if (guess === lenA + lenB) {
    return {
      ok: false,
      kind: 'wrong-operation',
      message: 'You added both lengths together! To find how much longer or shorter, find the difference between them.',
    };
  }
  if (Math.abs(guess - diff) === 1) {
    return {
      ok: false,
      kind: 'off-by-one',
      message: 'Almost — off by 1! Recount the extra spaces past the shorter object.',
    };
  }
  return {
    ok: false,
    kind: 'wrong',
    message: `Compare ${formatUnitCount(lenA, unit)} and ${formatUnitCount(lenB, unit)} by subtracting the shorter from the longer.`,
  };
}

export function getLinePlotFeedback(
  guessRaw: string,
  expected: number,
  kind: 'count' | 'range' | 'most-common' | 'total'
): DiagnosticFeedback {
  const trimmed = guessRaw.trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) {
    return { ok: false, kind: 'invalid', message: 'Enter a whole number.' };
  }
  const guess = Number.parseInt(trimmed, 10);
  if (guess === expected) {
    return { ok: true, kind: 'correct', message: 'Nice reading of the line plot!' };
  }
  if (Math.abs(guess - expected) === 1) {
    return {
      ok: false,
      kind: 'off-by-one',
      message: 'Off by 1! Recount the X marks or spaces on the number line carefully.',
    };
  }
  if (kind === 'range') {
    return {
      ok: false,
      kind: 'wrong',
      message: 'Find the greatest length with an X and subtract the least length with an X.',
    };
  }
  if (kind === 'most-common') {
    return {
      ok: false,
      kind: 'wrong',
      message: 'Look for the number with the tallest stack of X marks, then read the length below it (not how many X marks!).',
    };
  }
  if (kind === 'total') {
    return {
      ok: false,
      kind: 'wrong',
      message: 'Count every single X on the line plot.',
    };
  }
  return {
    ok: false,
    kind: 'wrong',
    message: 'Count the X marks stacked directly above that length.',
  };
}

export type G2Unit3SprintProblem =
  | {
      kind: 'ruler';
      key: string;
      tab: 'ruler';
      unit: LengthUnit;
      length: number;
      startTick: number;
      objectLabel: string;
      prompt: string;
      answer: string;
    }
  | {
      kind: 'compare';
      key: string;
      tab: 'compare';
      unit: LengthUnit;
      lenA: number;
      lenB: number;
      labelA: string;
      labelB: string;
      prompt: string;
      answer: string;
    }
  | {
      kind: 'line-plot';
      key: string;
      tab: 'line-plot';
      dataset: LengthLinePlotDataset;
      questionKind: 'count' | 'range' | 'most-common' | 'total';
      targetValue?: number;
      prompt: string;
      answer: string;
      expected: number;
    };

export function getG2Unit3SprintKey(p: G2Unit3SprintProblem): string {
  return p.key;
}

function pickInt(min: number, max: number, rng: () => number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function generateG2Unit3SprintProblem(
  filter: 'all' | G2Unit3Tab = 'all',
  rng: () => number = Math.random,
  prevKey?: string
): G2Unit3SprintProblem {
  const objectNames = ['Crayon', 'Marker', 'Ribbon', 'Pencil', 'Chalk', 'Bookmark'];

  for (let attempt = 0; attempt < 30; attempt++) {
    let tab: G2Unit3Tab;
    if (filter !== 'all') {
      tab = filter;
    } else {
      const r = rng();
      tab = r < 0.4 ? 'ruler' : r < 0.72 ? 'compare' : 'line-plot';
    }

    if (tab === 'ruler') {
      const unit: LengthUnit = rng() < 0.5 ? 'in' : 'cm';
      const maxUnits = getRulerMaxForUnit(unit);
      const startTick = rng() < 0.35 ? pickInt(1, 3, rng) : 0;
      const length = pickInt(2, Math.min(unit === 'in' ? 9 : 16, maxUnits - startTick), rng);
      const objectLabel = objectNames[pickInt(0, objectNames.length - 1, rng)];
      const key = `ruler-${unit}-${startTick}-${length}`;
      if (key === prevKey && attempt < 25) continue;
      const prompt =
        startTick === 0
          ? `Measure the ${objectLabel.toLowerCase()} in ${unit === 'in' ? 'inches' : 'centimeters'}.`
          : `The ${objectLabel.toLowerCase()} starts at ${startTick} ${unit} and ends at ${startTick + length} ${unit}. How long is it in ${unit}?`;
      return {
        kind: 'ruler',
        key,
        tab: 'ruler',
        unit,
        length,
        startTick,
        objectLabel,
        prompt,
        answer: String(length),
      };
    }

    if (tab === 'compare') {
      const unit: LengthUnit = rng() < 0.5 ? 'in' : 'cm';
      const maxLen = unit === 'in' ? 11 : 20;
      const lenA = pickInt(4, maxLen, rng);
      let lenB = pickInt(2, maxLen - 1, rng);
      if (lenB === lenA) lenB = lenA > 3 ? lenA - 2 : lenA + 2;
      const labelA = objectNames[pickInt(0, 2, rng)];
      const labelB = objectNames[pickInt(3, 5, rng)];
      const key = `cmp-${unit}-${lenA}-${lenB}`;
      if (key === prevKey && attempt < 25) continue;
      const longer = Math.max(lenA, lenB);
      const shorter = Math.min(lenA, lenB);
      const prompt = `${articlePhrase(labelA.toLowerCase(), true)} is ${formatUnitCount(longer, unit)} long and ${articlePhrase(labelB.toLowerCase())} is ${formatUnitCount(shorter, unit)} long. How many ${unit} longer is the ${labelA.toLowerCase()}?`;
      return {
        kind: 'compare',
        key,
        tab: 'compare',
        unit,
        lenA: longer,
        lenB: shorter,
        labelA,
        labelB,
        prompt,
        answer: String(longer - shorter),
      };
    }

    const ds = LENGTH_LINE_PLOT_DATASETS[pickInt(0, LENGTH_LINE_PLOT_DATASETS.length - 1, rng)];
    const stats = analyzeLengthLinePlot(ds.values);
    const qKinds: Array<'count' | 'range' | 'most-common' | 'total'> = [
      'range',
      'most-common',
      'total',
      'count',
    ];
    const qKind = qKinds[pickInt(0, qKinds.length - 1, rng)];
    const uniqueVals = Object.keys(stats.counts).map((s) => Number.parseInt(s, 10));
    const targetVal = uniqueVals[pickInt(0, uniqueVals.length - 1, rng)];
    const expected =
      qKind === 'range'
        ? stats.range
        : qKind === 'most-common'
          ? stats.mostCommon
          : qKind === 'total'
            ? stats.totalItems
            : stats.counts[targetVal] ?? 0;

    const key = `lp-${ds.id}-${qKind}-${qKind === 'count' ? targetVal : 'all'}`;
    if (key === prevKey && attempt < 25) continue;

    const prompt =
      qKind === 'range'
        ? `On "${ds.title}", what is the difference in ${ds.unit} between the longest and shortest ${ds.itemLabel}?`
        : qKind === 'most-common'
          ? `On "${ds.title}", which length in ${ds.unit} appears most often?`
          : qKind === 'total'
            ? `How many ${ds.itemLabel} are shown in all on "${ds.title}"?`
            : `How many ${ds.itemLabel} measure ${formatUnitCount(targetVal, ds.unit)} on "${ds.title}"?`;

    return {
      kind: 'line-plot',
      key,
      tab: 'line-plot',
      dataset: ds,
      questionKind: qKind,
      targetValue: qKind === 'count' ? targetVal : undefined,
      prompt,
      answer: String(expected),
      expected,
    };
  }

  return {
    kind: 'ruler',
    key: 'ruler-in-0-4',
    tab: 'ruler',
    unit: 'in',
    length: 4,
    startTick: 0,
    objectLabel: 'Crayon',
    prompt: 'Measure the crayon in inches.',
    answer: '4',
  };
}
