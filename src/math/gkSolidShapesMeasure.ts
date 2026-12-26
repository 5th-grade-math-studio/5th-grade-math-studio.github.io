import { articlePhrase } from '../utils/grammar.ts';

export type GkUnit7Tab = 'solid-shapes' | 'compare-sort';
export type GkSolidShapeId = 'cube' | 'sphere' | 'cone' | 'cylinder';
export type GkMeasureKind = 'length' | 'weight' | 'capacity';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export interface DiagnosticFeedback {
  ok: boolean;
  kind:
    | 'correct'
    | 'invalid'
    | 'flat-vs-solid-confusion'
    | 'unaligned-start-trap'
    | 'size-weight-trap'
    | 'wrong-category-count'
    | 'off-by-one'
    | 'wrong';
  message: string;
}

export interface GkSolidShapeSpec {
  id: GkSolidShapeId;
  name: string;
  flatFaces: number;
  curvedSurfaces: number;
  rolls: boolean;
  stacks: boolean;
  slides: boolean;
  flatLookalike: string;
  realExamples: readonly string[];
  description: string;
}

export const GK_SOLID_SHAPES: readonly GkSolidShapeSpec[] = [
  {
    id: 'cube',
    name: 'Cube',
    flatFaces: 6,
    curvedSurfaces: 0,
    rolls: false,
    stacks: true,
    slides: true,
    flatLookalike: 'Square',
    realExamples: ['Number cube', 'Gift box', 'Wooden block'],
    description: '6 flat square faces and 0 curved surfaces. A cube slides and stacks!',
  },
  {
    id: 'sphere',
    name: 'Sphere',
    flatFaces: 0,
    curvedSurfaces: 1,
    rolls: true,
    stacks: false,
    slides: false,
    flatLookalike: 'Circle',
    realExamples: ['Basketball', 'Marble', 'Globe'],
    description: '0 flat faces and 1 smooth curved surface all around. A sphere rolls!',
  },
  {
    id: 'cone',
    name: 'Cone',
    flatFaces: 1,
    curvedSurfaces: 1,
    rolls: true,
    stacks: false,
    slides: true,
    flatLookalike: 'Triangle',
    realExamples: ['Party hat', 'Traffic cone', 'Ice cream cone'],
    description: '1 flat circle face at the bottom, 1 curved surface, and 1 tip at the top.',
  },
  {
    id: 'cylinder',
    name: 'Cylinder',
    flatFaces: 2,
    curvedSurfaces: 1,
    rolls: true,
    stacks: true,
    slides: true,
    flatLookalike: 'Circle',
    realExamples: ['Soup can', 'Drum', 'Glue stick'],
    description: '2 flat circle faces (top and bottom) and 1 curved side. It rolls, slides, and stacks!',
  },
];

export interface GkMeasureComparePreset {
  id: string;
  measureKind: GkMeasureKind;
  labelA: string;
  valA: number;
  labelB: string;
  valB: number;
  unitLabel: string;
  questionWord: string;
  summary: string;
}

export const GK_MEASURE_COMPARE_PRESETS: readonly GkMeasureComparePreset[] = [
  {
    id: 'len-crayon-pencil',
    measureKind: 'length',
    labelA: 'Pencil',
    valA: 7,
    labelB: 'Crayon',
    valB: 4,
    unitLabel: 'cubes',
    questionWord: 'longer',
    summary: 'Line both ends up at 0. The pencil (7 cubes) is longer than the crayon (4 cubes).',
  },
  {
    id: 'len-ribbon-straw',
    measureKind: 'length',
    labelA: 'Ribbon',
    valA: 3,
    labelB: 'Straw',
    valB: 6,
    unitLabel: 'cubes',
    questionWord: 'shorter',
    summary: 'Line both ends up at 0. The ribbon (3 cubes) is shorter than the straw (6 cubes).',
  },
  {
    id: 'wt-rock-feather',
    measureKind: 'weight',
    labelA: 'Rock',
    valA: 8,
    labelB: 'Feather',
    valB: 1,
    unitLabel: 'blocks',
    questionWord: 'heavier',
    summary: 'The heavier side goes down on the balance scale. The rock is heavier than the feather.',
  },
  {
    id: 'wt-apple-marble',
    measureKind: 'weight',
    labelA: 'Big Sponge',
    valA: 2,
    labelB: 'Small Brass Weight',
    valB: 6,
    unitLabel: 'blocks',
    questionWord: 'heavier',
    summary: 'Bigger size does not always mean heavier! The small brass weight pushes the scale down.',
  },
  {
    id: 'cap-pitcher-cup',
    measureKind: 'capacity',
    labelA: 'Pitcher',
    valA: 8,
    labelB: 'Small Cup',
    valB: 2,
    unitLabel: 'scoops',
    questionWord: 'holds more',
    summary: 'The pitcher holds 8 scoops, so it holds more than the small cup (2 scoops).',
  },
];

export interface GkSortCategorySet {
  id: string;
  title: string;
  categories: Array<{ label: string; count: number }>;
}

export const GK_SORT_SETS: readonly GkSortCategorySet[] = [
  {
    id: 'sort-3d-shapes',
    title: 'Classroom 3D Shapes',
    categories: [
      { label: 'Cubes', count: 5 },
      { label: 'Spheres', count: 3 },
      { label: 'Cylinders', count: 4 },
    ],
  },
  {
    id: 'sort-buttons',
    title: 'Sorted Buttons',
    categories: [
      { label: 'Red', count: 6 },
      { label: 'Blue', count: 2 },
      { label: 'Yellow', count: 4 },
    ],
  },
  {
    id: 'sort-blocks',
    title: 'Building Blocks',
    categories: [
      { label: 'Tall', count: 3 },
      { label: 'Short', count: 7 },
      { label: 'Round', count: 2 },
    ],
  },
];

export interface GkSolidStep {
  stepNumber: number;
  title: string;
  narration: string;
  highlightFaces: boolean;
  revealAnswer: boolean;
}

export function formatGkFlatFaceWord(count: number): string {
  return count === 1 ? '1 flat face' : `${count} flat faces`;
}

export function formatGkUnitWord(count: number, unit: 'cubes' | 'blocks' | 'scoops' | 'items'): string {
  const singular = unit.slice(0, -1);
  return count === 1 ? `1 ${singular}` : `${count} ${unit}`;
}

export function getGkSolidShapeSpec(id: GkSolidShapeId): GkSolidShapeSpec {
  return GK_SOLID_SHAPES.find((s) => s.id === id) ?? GK_SOLID_SHAPES[0];
}

export function validateGkMeasureValues(valA: number, valB: number): ValidationResult {
  if (!Number.isInteger(valA) || !Number.isInteger(valB)) {
    return { valid: false, error: 'Use whole numbers from 1 to 10.' };
  }
  if (valA < 1 || valA > 10 || valB < 1 || valB > 10) {
    return { valid: false, error: 'Keep both measures between 1 and 10.' };
  }
  return { valid: true };
}

export function buildGkSolidShapeSteps(id: GkSolidShapeId): GkSolidStep[] {
  const spec = getGkSolidShapeSpec(id);
  return [
    {
      stepNumber: 1,
      title: `Look at the 3D ${spec.name}`,
      narration: `${articlePhrase(spec.name.toLowerCase(), true)} is a solid 3D shape (like ${articlePhrase(spec.realExamples[0].toLowerCase())}), not a flat ${spec.flatLookalike.toLowerCase()}.`,
      highlightFaces: false,
      revealAnswer: false,
    },
    {
      stepNumber: 2,
      title: 'Check flat faces and curved surfaces',
      narration: `Count the flat faces (${formatGkFlatFaceWord(spec.flatFaces)}) and curved surfaces (${spec.curvedSurfaces}).`,
      highlightFaces: true,
      revealAnswer: false,
    },
    {
      stepNumber: 3,
      title: `How does ${articlePhrase(spec.name.toLowerCase())} move?`,
      narration: spec.description,
      highlightFaces: true,
      revealAnswer: true,
    },
  ];
}

function formatGkCompareClause(questionWord: string): string {
  return questionWord.startsWith('holds ') ? questionWord : `is ${questionWord}`;
}

export function buildGkCompareSteps(
  preset: GkMeasureComparePreset,
  aligned = true
): GkSolidStep[] {
  const compareClause = formatGkCompareClause(preset.questionWord);
  const winnerLabel =
    preset.questionWord === 'shorter'
      ? preset.valA <= preset.valB
        ? preset.labelA
        : preset.labelB
      : preset.valA >= preset.valB
        ? preset.labelA
        : preset.labelB;

  return [
    {
      stepNumber: 1,
      title:
        preset.measureKind === 'length'
          ? 'Line up both objects at 0'
          : preset.measureKind === 'weight'
            ? 'Place both objects on the balance scale'
            : 'Fill both containers with the same scoop',
      narration:
        preset.measureKind === 'length'
          ? aligned
            ? `Start both ${preset.labelA.toLowerCase()} and ${preset.labelB.toLowerCase()} at the exact same starting line (0).`
            : `Careful! The ${preset.labelB.toLowerCase()} is not lined up at 0 yet — line up both ends before comparing.`
          : `Compare ${preset.labelA.toLowerCase()} (${preset.valA}) and ${preset.labelB.toLowerCase()} (${preset.valB}) side by side.`,
      highlightFaces: false,
      revealAnswer: false,
    },
    {
      stepNumber: 2,
      title: 'Compare the attribute',
      narration:
        preset.measureKind === 'weight'
          ? 'The heavier object pushes the scale pan lower, and the lighter object rises higher.'
          : `${preset.labelA} is ${preset.valA} ${preset.unitLabel}, and ${preset.labelB} is ${preset.valB} ${preset.unitLabel}.`,
      highlightFaces: true,
      revealAnswer: false,
    },
    {
      stepNumber: 3,
      title: `Name which one ${compareClause}`,
      narration: `${winnerLabel} ${compareClause}! ${preset.summary}`,
      highlightFaces: true,
      revealAnswer: true,
    },
  ];
}

export function getGkSolidFaceCountFeedback(
  raw: string,
  shape: GkSolidShapeSpec
): DiagnosticFeedback {
  const trimmed = raw.trim();
  if (!trimmed || !/^-?\d+$/.test(trimmed)) {
    return { ok: false, kind: 'invalid', message: 'Tap or type a whole number (0 to 6).' };
  }
  const guess = Number.parseInt(trimmed, 10);
  if (guess === shape.flatFaces) {
    return {
      ok: true,
      kind: 'correct',
      message: `Yes! ${articlePhrase(shape.name.toLowerCase(), true)} has ${formatGkFlatFaceWord(shape.flatFaces)}.`,
    };
  }
  if (shape.id === 'sphere' && guess > 0) {
    return {
      ok: false,
      kind: 'flat-vs-solid-confusion',
      message: 'A sphere is completely round and curved all over — it has 0 flat faces!',
    };
  }
  if (shape.id === 'cylinder' && guess === 3) {
    return {
      ok: false,
      kind: 'flat-vs-solid-confusion',
      message: 'The wrap-around middle of a cylinder is curved! Count only the 2 flat circle faces (top and bottom).',
    };
  }
  if (Math.abs(guess - shape.flatFaces) === 1) {
    return {
      ok: false,
      kind: 'off-by-one',
      message: `So close — off by 1! Recount the flat faces on the ${shape.name.toLowerCase()}.`,
    };
  }
  return {
    ok: false,
    kind: 'wrong',
    message: `Count only the flat faces on the ${shape.name.toLowerCase()} (not the curved surfaces).`,
  };
}

export function getGkSortCountFeedback(
  raw: string,
  expected: number,
  categoryLabel: string,
  otherCounts: number[]
): DiagnosticFeedback {
  const trimmed = raw.trim();
  if (!trimmed || !/^-?\d+$/.test(trimmed)) {
    return { ok: false, kind: 'invalid', message: 'Tap or type a whole number.' };
  }
  const guess = Number.parseInt(trimmed, 10);
  if (guess === expected) {
    return {
      ok: true,
      kind: 'correct',
      message: `Nice counting! There ${expected === 1 ? 'is 1 item' : `are ${expected} items`} in ${categoryLabel}.`,
    };
  }
  if (otherCounts.includes(guess)) {
    return {
      ok: false,
      kind: 'wrong-category-count',
      message: `Check the row label! Count the items in the ${categoryLabel} row.`,
    };
  }
  if (Math.abs(guess - expected) === 1) {
    return {
      ok: false,
      kind: 'off-by-one',
      message: `Off by 1! Recount the ${categoryLabel} row carefully.`,
    };
  }
  return {
    ok: false,
    kind: 'wrong',
    message: `Touch each symbol in the ${categoryLabel} row to count how many.`,
  };
}

export function getGkChoiceFeedback(
  picked: string,
  expected: string,
  hint: string,
  trapKind: DiagnosticFeedback['kind'] = 'wrong'
): DiagnosticFeedback {
  if (picked === expected) {
    return { ok: true, kind: 'correct', message: `Awesome! ${expected} is right.` };
  }
  return {
    ok: false,
    kind: trapKind,
    message: hint,
  };
}

export interface GkUnit7SprintProblem {
  kind: 'solid-faces' | 'measure-value' | 'sort-count';
  key: string;
  tab: GkUnit7Tab;
  shapeId?: GkSolidShapeId;
  measurePreset?: GkMeasureComparePreset;
  sortSet?: GkSortCategorySet;
  targetCategoryIdx?: number;
  prompt: string;
  answer: string;
  hint: string;
}

export function getGkUnit7SprintKey(p: GkUnit7SprintProblem): string {
  return p.key;
}

function pickInt(min: number, max: number, rng: () => number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function generateGkUnit7SprintProblem(
  filter: 'all' | GkUnit7Tab = 'all',
  rng: () => number = Math.random,
  prevKey?: string
): GkUnit7SprintProblem {
  for (let attempt = 0; attempt < 30; attempt++) {
    const useCompareSort = filter === 'compare-sort' || (filter === 'all' && rng() < 0.55);

    if (!useCompareSort) {
      const shape = GK_SOLID_SHAPES[pickInt(0, GK_SOLID_SHAPES.length - 1, rng)];
      const key = `gk-u7-solid-${shape.id}`;
      if (key === prevKey && attempt < 25) continue;
      return {
        kind: 'solid-faces',
        key,
        tab: 'solid-shapes',
        shapeId: shape.id,
        prompt: `How many flat faces does ${articlePhrase(shape.name.toLowerCase())} have?`,
        answer: String(shape.flatFaces),
        hint: shape.description,
      };
    }

    if (rng() < 0.5) {
      const lenA = pickInt(2, 9, rng);
      const lenB = pickInt(2, 9, rng);
      const askA = rng() < 0.5;
      const preset: GkMeasureComparePreset = {
        id: `dyn-${lenA}-${lenB}`,
        measureKind: 'length',
        labelA: 'Pencil',
        valA: lenA,
        labelB: 'Crayon',
        valB: lenB,
        unitLabel: 'cubes',
        questionWord: lenA >= lenB ? 'longer' : 'shorter',
        summary: `Pencil is ${lenA} cubes and Crayon is ${lenB} cubes.`,
      };
      const targetLabel = askA ? preset.labelA : preset.labelB;
      const targetVal = askA ? lenA : lenB;
      const key = `gk-u7-len-${lenA}-${lenB}-${askA ? 'a' : 'b'}`;
      if (key === prevKey && attempt < 25) continue;
      return {
        kind: 'measure-value',
        key,
        tab: 'compare-sort',
        measurePreset: preset,
        prompt: `How many cubes long is the ${targetLabel.toLowerCase()}?`,
        answer: String(targetVal),
        hint: `Start at 0 and count each cube under the ${targetLabel.toLowerCase()}.`,
      };
    }

    const baseSet = GK_SORT_SETS[pickInt(0, GK_SORT_SETS.length - 1, rng)];
    const cats = baseSet.categories.map((c) => ({
      label: c.label,
      count: pickInt(1, 8, rng),
    }));
    const idx = pickInt(0, cats.length - 1, rng);
    const key = `gk-u7-sort-${baseSet.id}-${idx}-${cats.map((c) => c.count).join('-')}`;
    if (key === prevKey && attempt < 25) continue;

    return {
      kind: 'sort-count',
      key,
      tab: 'compare-sort',
      sortSet: {
        id: baseSet.id,
        title: baseSet.title,
        categories: cats,
      },
      targetCategoryIdx: idx,
      prompt: `How many items are in the "${cats[idx].label}" category?`,
      answer: String(cats[idx].count),
      hint: `Look at the ${cats[idx].label} row on the graph and count each item.`,
    };
  }

  const fallbackShape = GK_SOLID_SHAPES[0];
  return {
    kind: 'solid-faces',
    key: 'gk-u7-solid-cube-fallback',
    tab: 'solid-shapes',
    shapeId: fallbackShape.id,
    prompt: 'How many flat faces does a cube have?',
    answer: '6',
    hint: fallbackShape.description,
  };
}
