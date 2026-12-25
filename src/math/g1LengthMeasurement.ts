export type G1Unit6Tab = 'order-three' | 'unit-cubes';
export type CubeAlignErrorKind = 'aligned' | 'gap' | 'overlap';
export type LengthOrderDirection = 'shortest-to-longest' | 'longest-to-shortest';

export interface LengthOrderItem {
  id: string;
  label: string;
  lengthCubes: number;
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export interface DiagnosticFeedback {
  ok: boolean;
  kind:
    | 'correct'
    | 'invalid'
    | 'reversed-order'
    | 'gap-or-overlap-trap'
    | 'off-by-one'
    | 'wrong';
  message: string;
}

export interface OrderThreePreset {
  id: string;
  label: string;
  direction: LengthOrderDirection;
  items: readonly [LengthOrderItem, LengthOrderItem, LengthOrderItem];
  note: string;
}

export const ORDER_THREE_PRESETS: readonly OrderThreePreset[] = [
  {
    id: 'school-supplies',
    label: 'Crayon, Marker & Pencil',
    direction: 'shortest-to-longest',
    items: [
      { id: 'pencil', label: 'Pencil', lengthCubes: 9 },
      { id: 'crayon', label: 'Crayon', lengthCubes: 4 },
      { id: 'marker', label: 'Marker', lengthCubes: 6 },
    ],
    note: 'Compare Crayon (4), Marker (6), and Pencil (9) from shortest to longest.',
  },
  {
    id: 'craft-strings',
    label: 'Yarn, Ribbon & String',
    direction: 'longest-to-shortest',
    items: [
      { id: 'yarn', label: 'Yarn', lengthCubes: 5 },
      { id: 'ribbon', label: 'Ribbon', lengthCubes: 11 },
      { id: 'string', label: 'String', lengthCubes: 8 },
    ],
    note: 'Order Ribbon (11), String (8), and Yarn (5) from longest to shortest.',
  },
  {
    id: 'kitchen-tools',
    label: 'Spoon, Straw & Fork',
    direction: 'shortest-to-longest',
    items: [
      { id: 'straw', label: 'Straw', lengthCubes: 10 },
      { id: 'spoon', label: 'Spoon', lengthCubes: 7 },
      { id: 'fork', label: 'Fork', lengthCubes: 3 },
    ],
    note: 'Line up all three ends at the start mark before ordering.',
  },
  {
    id: 'nature-finds',
    label: 'Acorn, Leaf & Twig',
    direction: 'longest-to-shortest',
    items: [
      { id: 'acorn', label: 'Acorn', lengthCubes: 2 },
      { id: 'twig', label: 'Twig', lengthCubes: 12 },
      { id: 'leaf', label: 'Leaf', lengthCubes: 6 },
    ],
    note: 'Use indirect comparison: Twig > Leaf and Leaf > Acorn, so Twig > Acorn.',
  },
];

export interface UnitCubesPreset {
  id: string;
  label: string;
  objectLabel: string;
  lengthCubes: number;
  note: string;
}

export const UNIT_CUBES_PRESETS: readonly UnitCubesPreset[] = [
  {
    id: 'paperclip-3',
    label: 'Paperclip Chain (3 cubes)',
    objectLabel: 'Paperclip Chain',
    lengthCubes: 3,
    note: 'Lay 3 unit cubes end-to-end with zero gaps.',
  },
  {
    id: 'crayon-5',
    label: 'Wax Crayon (5 cubes)',
    objectLabel: 'Wax Crayon',
    lengthCubes: 5,
    note: 'Start at the left tip and stop at the right tip.',
  },
  {
    id: 'craft-stick-7',
    label: 'Craft Stick (7 cubes)',
    objectLabel: 'Craft Stick',
    lengthCubes: 7,
    note: 'Keep every cube touching edge-to-edge without overlapping.',
  },
  {
    id: 'new-pencil-9',
    label: 'New Pencil (9 cubes)',
    objectLabel: 'New Pencil',
    lengthCubes: 9,
    note: 'Same-size unit cubes laid end-to-end measure 9 cubes.',
  },
  {
    id: 'paintbrush-12',
    label: 'Paintbrush (12 cubes)',
    objectLabel: 'Paintbrush',
    lengthCubes: 12,
    note: 'Count each cube carefully from 1 to 12.',
  },
  {
    id: 'ruler-strip-14',
    label: 'Paper Strip (14 cubes)',
    objectLabel: 'Paper Strip',
    lengthCubes: 14,
    note: 'Measure longer classroom objects up to 14 cubes.',
  },
];

export function formatCubesWord(count: number): string {
  return count === 1 ? '1 cube' : `${count} cubes`;
}

export function validateThreeLengths(items: readonly LengthOrderItem[]): ValidationResult {
  if (items.length !== 3) {
    return { valid: false, error: 'Provide exactly 3 objects to compare and order.' };
  }
  const seenLengths = new Set<number>();
  const seenIds = new Set<string>();
  for (const item of items) {
    if (!item.id.trim() || !item.label.trim()) {
      return { valid: false, error: 'Each object needs an ID and label.' };
    }
    if (seenIds.has(item.id)) {
      return { valid: false, error: 'Each object must have a unique ID.' };
    }
    seenIds.add(item.id);
    if (!Number.isInteger(item.lengthCubes) || item.lengthCubes < 1 || item.lengthCubes > 20) {
      return { valid: false, error: 'Each object length must be a whole number from 1 to 20 cubes.' };
    }
    if (seenLengths.has(item.lengthCubes)) {
      return { valid: false, error: 'Use 3 different lengths so the order is unique.' };
    }
    seenLengths.add(item.lengthCubes);
  }
  return { valid: true };
}

export interface LengthOrderStep {
  stepNumber: number;
  title: string;
  narration: string;
  promptTitle: string;
  promptTip: string;
  revealOrder: boolean;
}

export interface LengthOrderResult {
  ordered: readonly LengthOrderItem[];
  expectedIds: readonly string[];
  direction: LengthOrderDirection;
  shortest: LengthOrderItem;
  middle: LengthOrderItem;
  longest: LengthOrderItem;
  indirectComparison: string;
  steps: LengthOrderStep[];
}

export function sortLengths(
  items: readonly LengthOrderItem[],
  direction: LengthOrderDirection
): LengthOrderResult {
  const check = validateThreeLengths(items);
  if (!check.valid) {
    throw new Error(check.error ?? 'Invalid 3-object length inputs.');
  }

  const ascending = [...items].sort((a, b) => a.lengthCubes - b.lengthCubes);
  const shortest = ascending[0];
  const middle = ascending[1];
  const longest = ascending[2];
  const ordered =
    direction === 'shortest-to-longest' ? ascending : [...ascending].reverse();

  const indirectComparison =
    direction === 'shortest-to-longest'
      ? `The ${shortest.label} (${formatCubesWord(shortest.lengthCubes)}) is shorter than the ${middle.label} (${formatCubesWord(middle.lengthCubes)}), and the ${middle.label} is shorter than the ${longest.label} (${formatCubesWord(longest.lengthCubes)}), so the ${shortest.label} is shorter than the ${longest.label}.`
      : `The ${longest.label} (${formatCubesWord(longest.lengthCubes)}) is longer than the ${middle.label} (${formatCubesWord(middle.lengthCubes)}), and the ${middle.label} is longer than the ${shortest.label} (${formatCubesWord(shortest.lengthCubes)}), so the ${longest.label} is longer than the ${shortest.label}.`;

  const steps = buildOrderThreeDemoSteps(items, direction, ordered, indirectComparison);

  return {
    ordered,
    expectedIds: ordered.map((item) => item.id),
    direction,
    shortest,
    middle,
    longest,
    indirectComparison,
    steps,
  };
}

export function buildOrderThreeDemoSteps(
  items: readonly LengthOrderItem[],
  direction: LengthOrderDirection,
  precomputedOrdered?: readonly LengthOrderItem[],
  precomputedComparison?: string
): LengthOrderStep[] {
  const ascending = [...items].sort((a, b) => a.lengthCubes - b.lengthCubes);
  const ordered =
    precomputedOrdered ??
    (direction === 'shortest-to-longest' ? ascending : [...ascending].reverse());
  const first = ordered[0];
  const mid = ordered[1];
  const last = ordered[2];
  const dirLabel =
    direction === 'shortest-to-longest'
      ? 'shortest to longest'
      : 'longest to shortest';
  const compareWord =
    direction === 'shortest-to-longest' ? 'shorter than' : 'longer than';
  const indirectText =
    precomputedComparison ??
    `${first.label} is ${compareWord} ${mid.label}, and ${mid.label} is ${compareWord} ${last.label}, so ${first.label} is ${compareWord} ${last.label}.`;

  return [
    {
      stepNumber: 1,
      title: 'Line up all three ends',
      narration: `Place ${items.map((i) => i.label).join(', ')} at the exact same starting line so the comparison is fair.`,
      promptTitle: 'Step 1: Check that all objects start at the same line',
      promptTip: 'Never compare lengths if one object starts farther right than the others.',
      revealOrder: false,
    },
    {
      stepNumber: 2,
      title: 'Use the middle object to compare',
      narration: indirectText,
      promptTitle: `Step 2: Which object goes in the middle (${dirLabel})?`,
      promptTip: 'Compare two objects at a time using the middle-length object.',
      revealOrder: false,
    },
    {
      stepNumber: 3,
      title: `Order from ${dirLabel}`,
      narration: `From ${dirLabel}: ${ordered.map((o) => `${o.label} (${formatCubesWord(o.lengthCubes)})`).join(', then ')}.`,
      promptTitle: `Step 3: Put all 3 objects in order from ${dirLabel}`,
      promptTip: `Double-check the first and last objects match "${dirLabel}".`,
      revealOrder: true,
    },
  ];
}

export function validateCubeMeasurement(
  objectCubes: number,
  placedCubes: number,
  alignment: CubeAlignErrorKind
): ValidationResult {
  if (!Number.isInteger(objectCubes) || objectCubes < 1 || objectCubes > 20) {
    return { valid: false, error: 'Object length must be a whole number from 1 to 20 cubes.' };
  }
  if (!Number.isInteger(placedCubes) || placedCubes < 0 || placedCubes > 25) {
    return { valid: false, error: 'Placed cubes must be a whole number from 0 to 25.' };
  }
  if (alignment === 'gap') {
    return {
      valid: false,
      error: 'There are gaps between cubes! Place unit cubes end-to-end with no gaps.',
    };
  }
  if (alignment === 'overlap') {
    return {
      valid: false,
      error: 'Some cubes overlap! Place unit cubes edge-to-edge with no overlaps.',
    };
  }
  if (placedCubes !== objectCubes) {
    return {
      valid: false,
      error: 'Place cubes from the left end to the right end of the object without stopping short or going past.',
    };
  }
  return { valid: true };
}

export interface UnitCubesDemoStep {
  stepNumber: number;
  title: string;
  narration: string;
  promptTitle: string;
  promptTip: string;
  revealMeasurement: boolean;
}

export function buildUnitCubesDemoSteps(
  objectLabel: string,
  lengthCubes: number,
  alignment: CubeAlignErrorKind = 'aligned'
): UnitCubesDemoStep[] {
  const safeName = objectLabel.trim().toLowerCase() || 'object';
  return [
    {
      stepNumber: 1,
      title: 'Line up the first cube at the left end',
      narration: `Place the first same-size unit cube right at the left edge of the ${safeName}.`,
      promptTitle: `Step 1: Where does the first cube start on the ${safeName}?`,
      promptTip: 'Always line up the edge of the first cube with the very start of the object.',
      revealMeasurement: false,
    },
    {
      stepNumber: 2,
      title: 'Lay cubes end-to-end with no gaps or overlaps',
      narration:
        alignment === 'aligned'
          ? `Place unit cubes all the way to the right end of the ${safeName} so every cube touches edge-to-edge with zero gaps and zero overlaps.`
          : alignment === 'gap'
            ? `Watch out! Gaps between cubes leave empty spaces unmeasured — push the cubes together so they touch end-to-end.`
            : `Watch out! Overlapping cubes double-count the same space — slide them apart so they touch edge-to-edge.`,
      promptTitle: 'Step 2: Check that cubes touch end-to-end with no gaps or overlaps',
      promptTip: 'Same-size units must touch cleanly from start to finish.',
      revealMeasurement: false,
    },
    {
      stepNumber: 3,
      title: 'Count the cubes',
      narration: `Count all the cubes from end to end: the ${safeName} is ${formatCubesWord(lengthCubes)} long.`,
      promptTitle: `Step 3: How many unit cubes long is the ${safeName}?`,
      promptTip: 'Count each whole unit cube from left to right.',
      revealMeasurement: true,
    },
  ];
}

export function getLengthOrderFeedback(
  chosenIds: string[],
  expectedIds: string[]
): DiagnosticFeedback {
  if (
    chosenIds.length !== expectedIds.length ||
    chosenIds.some((id) => !id.trim()) ||
    new Set(chosenIds).size !== chosenIds.length
  ) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Pick all 3 different objects to put them in order.',
    };
  }

  const exactMatch = expectedIds.every((id, idx) => chosenIds[idx] === id);
  if (exactMatch) {
    return {
      ok: true,
      kind: 'correct',
      message: 'Great job! Your length order matches the lengths from end to end.',
    };
  }

  const reversedExpected = [...expectedIds].reverse();
  const isReversed = reversedExpected.every((id, idx) => chosenIds[idx] === id);
  if (isReversed) {
    return {
      ok: false,
      kind: 'reversed-order',
      message: 'You put them in the exact opposite order! Check if the prompt asks for shortest-to-longest or longest-to-shortest.',
    };
  }

  return {
    ok: false,
    kind: 'wrong',
    message: 'Line up all three objects at the same start mark and compare their right ends.',
  };
}

export function getCubeMeasureFeedback(
  raw: string,
  expectedCubes: number,
  alignment: CubeAlignErrorKind
): DiagnosticFeedback {
  const trimmed = raw.trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) {
    return { ok: false, kind: 'invalid', message: 'Enter a whole number of cubes.' };
  }
  const guess = Number.parseInt(trimmed, 10);

  if (alignment === 'gap') {
    return {
      ok: false,
      kind: 'gap-or-overlap-trap',
      message: 'There are gaps between the cubes! Slide them together so there are no gaps before counting.',
    };
  }

  if (alignment === 'overlap') {
    return {
      ok: false,
      kind: 'gap-or-overlap-trap',
      message: 'Some cubes overlap! Place them edge-to-edge without overlapping before counting.',
    };
  }

  if (guess === expectedCubes) {
    return {
      ok: true,
      kind: 'correct',
      message: `Correct! The length is ${formatCubesWord(expectedCubes)}.`,
    };
  }

  if (Math.abs(guess - expectedCubes) === 1) {
    return {
      ok: false,
      kind: 'off-by-one',
      message: 'Off by 1 cube! Touch and count each unit cube from left to right.',
    };
  }

  return {
    ok: false,
    kind: 'wrong',
    message: 'Count every same-size unit cube lined up end-to-end along the object.',
  };
}

export type G1Unit6SprintProblem =
  | {
      kind: 'order-three';
      key: string;
      tab: 'order-three';
      items: readonly [LengthOrderItem, LengthOrderItem, LengthOrderItem];
      direction: LengthOrderDirection;
      expectedIds: readonly string[];
      prompt: string;
      answer: string;
    }
  | {
      kind: 'unit-cubes';
      key: string;
      tab: 'unit-cubes';
      objectLabel: string;
      lengthCubes: number;
      alignment: CubeAlignErrorKind;
      prompt: string;
      answer: string;
    };

export function getG1Unit6SprintKey(p: G1Unit6SprintProblem): string {
  return p.key;
}

function pickInt(min: number, max: number, rng: () => number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

const OBJECT_POOLS: ReadonlyArray<readonly [string, string, string]> = [
  ['Crayon', 'Marker', 'Pencil'],
  ['Yarn', 'Ribbon', 'String'],
  ['Fork', 'Spoon', 'Straw'],
  ['Acorn', 'Leaf', 'Twig'],
  ['Clip', 'Eraser', 'Ruler'],
];

const SINGLE_OBJECTS = [
  'Paperclip Chain',
  'Wax Crayon',
  'Craft Stick',
  'Marker',
  'Pencil',
  'Paintbrush',
  'Bookmark',
];

export function generateG1Unit6SprintProblem(
  filter: 'all' | G1Unit6Tab = 'all',
  rng: () => number = Math.random,
  prevKey?: string
): G1Unit6SprintProblem {
  for (let attempt = 0; attempt < 30; attempt++) {
    const useOrder =
      filter === 'order-three' || (filter === 'all' && rng() < 0.45);

    if (useOrder) {
      const pool = OBJECT_POOLS[pickInt(0, OBJECT_POOLS.length - 1, rng)];
      const direction: LengthOrderDirection =
        rng() < 0.5 ? 'shortest-to-longest' : 'longest-to-shortest';
      const lenA = pickInt(2, 5, rng);
      const lenB = pickInt(lenA + 2, 8, rng);
      const lenC = pickInt(lenB + 2, 12, rng);
      const lengths = [lenA, lenB, lenC];
      // Shuffle display order deterministically via rng
      const itemsList: LengthOrderItem[] = pool.map((label, idx) => ({
        id: label.toLowerCase(),
        label,
        lengthCubes: lengths[idx],
      }));
      if (rng() < 0.5) {
        [itemsList[0], itemsList[1]] = [itemsList[1], itemsList[0]];
      }
      if (rng() < 0.5) {
        [itemsList[1], itemsList[2]] = [itemsList[2], itemsList[1]];
      }
      const items = itemsList as [LengthOrderItem, LengthOrderItem, LengthOrderItem];
      const sorted = sortLengths(items, direction);
      const key = `u6-order-${direction}-${items.map((i) => `${i.id}${i.lengthCubes}`).join('-')}`;
      if (key === prevKey && attempt < 25) continue;

      const dirText =
        direction === 'shortest-to-longest'
          ? 'shortest to longest'
          : 'longest to shortest';
      return {
        kind: 'order-three',
        key,
        tab: 'order-three',
        items,
        direction,
        expectedIds: sorted.expectedIds,
        prompt: `Order these three objects from ${dirText}: ${items.map((i) => `${i.label} (${formatCubesWord(i.lengthCubes)})`).join(', ')}.`,
        answer: sorted.expectedIds.join(','),
      };
    }

    const objectLabel = SINGLE_OBJECTS[pickInt(0, SINGLE_OBJECTS.length - 1, rng)];
    const lengthCubes = pickInt(3, 14, rng);
    const key = `u6-cubes-${objectLabel.toLowerCase().replace(/\s+/g, '-')}-${lengthCubes}`;
    if (key === prevKey && attempt < 25) continue;
    return {
      kind: 'unit-cubes',
      key,
      tab: 'unit-cubes',
      objectLabel,
      lengthCubes,
      alignment: 'aligned',
      prompt: `How many unit cubes long is the ${objectLabel.toLowerCase()} when cubes are placed end-to-end with no gaps or overlaps?`,
      answer: String(lengthCubes),
    };
  }

  return {
    kind: 'unit-cubes',
    key: 'u6-cubes-wax-crayon-5',
    tab: 'unit-cubes',
    objectLabel: 'Wax Crayon',
    lengthCubes: 5,
    alignment: 'aligned',
    prompt: 'How many unit cubes long is the wax crayon when cubes are placed end-to-end with no gaps or overlaps?',
    answer: '5',
  };
}
