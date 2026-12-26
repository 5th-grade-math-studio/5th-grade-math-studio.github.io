import { articlePhrase } from '../utils/grammar.ts';

export type G3Unit7Tab = 'classify' | 'perimeter' | 'area-perim';

export type QuadId =
  | 'square'
  | 'rectangle'
  | 'rhombus'
  | 'parallelogram'
  | 'trapezoid'
  | 'general-quad';

export type QuadCategory =
  | 'quadrilateral'
  | 'parallelogram'
  | 'rectangle'
  | 'rhombus'
  | 'square'
  | 'trapezoid';

export type PolygonKind = 'triangle' | 'rectangle' | 'pentagon' | 'hexagon' | 'general-quad';

export interface QuadVertex {
  x: number;
  y: number;
}

export interface QuadParallelEdge {
  edgeIndex: number;
  group: 1 | 2;
}

export interface QuadEqualSide {
  edgeIndex: number;
  ticks: 1 | 2;
}

export interface G3QuadSpec {
  id: QuadId;
  name: string;
  rightAngles: 0 | 4;
  equalSidesCount: 0 | 2 | 4;
  parallelPairs: 0 | 1 | 2;
  memberships: readonly QuadCategory[];
  vertices: readonly QuadVertex[];
  rightAngleVertices: readonly number[];
  parallelEdges: readonly QuadParallelEdge[];
  equalSides: readonly QuadEqualSide[];
  sidesSummary: string;
  anglesSummary: string;
  parallelSummary: string;
  summary: string;
}

export const QUAD_CATEGORIES: ReadonlyArray<{ id: QuadCategory; label: string; rule: string }> = [
  { id: 'quadrilateral', label: 'Quadrilateral', rule: 'Any flat closed shape with 4 straight sides' },
  { id: 'parallelogram', label: 'Parallelogram', rule: '2 pairs of parallel opposite sides' },
  { id: 'rectangle', label: 'Rectangle', rule: '4 right angles (90°) and 2 pairs of parallel sides' },
  { id: 'rhombus', label: 'Rhombus', rule: '4 equal sides and 2 pairs of parallel sides' },
  { id: 'square', label: 'Square', rule: '4 equal sides AND 4 right angles' },
  { id: 'trapezoid', label: 'Trapezoid', rule: 'Exactly 1 pair of parallel sides' },
];

export const G3_QUADRILATERALS: readonly G3QuadSpec[] = [
  {
    id: 'square',
    name: 'Square',
    rightAngles: 4,
    equalSidesCount: 4,
    parallelPairs: 2,
    memberships: ['quadrilateral', 'parallelogram', 'rectangle', 'rhombus', 'square'],
    vertices: [
      { x: 64, y: 32 },
      { x: 176, y: 32 },
      { x: 176, y: 144 },
      { x: 64, y: 144 },
    ],
    rightAngleVertices: [0, 1, 2, 3],
    parallelEdges: [
      { edgeIndex: 0, group: 1 },
      { edgeIndex: 2, group: 1 },
      { edgeIndex: 1, group: 2 },
      { edgeIndex: 3, group: 2 },
    ],
    equalSides: [
      { edgeIndex: 0, ticks: 1 },
      { edgeIndex: 1, ticks: 1 },
      { edgeIndex: 2, ticks: 1 },
      { edgeIndex: 3, ticks: 1 },
    ],
    sidesSummary: '4 equal sides',
    anglesSummary: '4 right angles (90°)',
    parallelSummary: '2 pairs of parallel sides',
    summary:
      'A square has 4 equal sides and 4 right angles. It has 2 pairs of parallel sides, so it fits every group: rectangle, rhombus, parallelogram, and quadrilateral!',
  },
  {
    id: 'rectangle',
    name: 'Rectangle',
    rightAngles: 4,
    equalSidesCount: 2,
    parallelPairs: 2,
    memberships: ['quadrilateral', 'parallelogram', 'rectangle'],
    vertices: [
      { x: 40, y: 44 },
      { x: 200, y: 44 },
      { x: 200, y: 136 },
      { x: 40, y: 136 },
    ],
    rightAngleVertices: [0, 1, 2, 3],
    parallelEdges: [
      { edgeIndex: 0, group: 1 },
      { edgeIndex: 2, group: 1 },
      { edgeIndex: 1, group: 2 },
      { edgeIndex: 3, group: 2 },
    ],
    equalSides: [
      { edgeIndex: 0, ticks: 1 },
      { edgeIndex: 2, ticks: 1 },
      { edgeIndex: 1, ticks: 2 },
      { edgeIndex: 3, ticks: 2 },
    ],
    sidesSummary: '2 pairs of equal opposite sides',
    anglesSummary: '4 right angles (90°)',
    parallelSummary: '2 pairs of parallel sides',
    summary:
      'A rectangle has 4 right angles and 2 pairs of parallel opposite sides, so every rectangle is also a parallelogram and a quadrilateral.',
  },
  {
    id: 'rhombus',
    name: 'Rhombus',
    rightAngles: 0,
    equalSidesCount: 4,
    parallelPairs: 2,
    memberships: ['quadrilateral', 'parallelogram', 'rhombus'],
    vertices: [
      { x: 120, y: 26 },
      { x: 196, y: 90 },
      { x: 120, y: 154 },
      { x: 44, y: 90 },
    ],
    rightAngleVertices: [],
    parallelEdges: [
      { edgeIndex: 0, group: 1 },
      { edgeIndex: 2, group: 1 },
      { edgeIndex: 1, group: 2 },
      { edgeIndex: 3, group: 2 },
    ],
    equalSides: [
      { edgeIndex: 0, ticks: 1 },
      { edgeIndex: 1, ticks: 1 },
      { edgeIndex: 2, ticks: 1 },
      { edgeIndex: 3, ticks: 1 },
    ],
    sidesSummary: '4 equal sides',
    anglesSummary: '0 right angles (2 acute, 2 obtuse)',
    parallelSummary: '2 pairs of parallel sides',
    summary:
      'A rhombus has 4 equal sides and 2 pairs of parallel sides, so every rhombus is also a parallelogram and a quadrilateral.',
  },
  {
    id: 'parallelogram',
    name: 'Parallelogram',
    rightAngles: 0,
    equalSidesCount: 2,
    parallelPairs: 2,
    memberships: ['quadrilateral', 'parallelogram'],
    vertices: [
      { x: 64, y: 44 },
      { x: 202, y: 44 },
      { x: 176, y: 136 },
      { x: 38, y: 136 },
    ],
    rightAngleVertices: [],
    parallelEdges: [
      { edgeIndex: 0, group: 1 },
      { edgeIndex: 2, group: 1 },
      { edgeIndex: 1, group: 2 },
      { edgeIndex: 3, group: 2 },
    ],
    equalSides: [
      { edgeIndex: 0, ticks: 1 },
      { edgeIndex: 2, ticks: 1 },
      { edgeIndex: 1, ticks: 2 },
      { edgeIndex: 3, ticks: 2 },
    ],
    sidesSummary: '2 pairs of equal opposite sides',
    anglesSummary: '0 right angles (2 acute, 2 obtuse)',
    parallelSummary: '2 pairs of parallel sides',
    summary:
      'A parallelogram has 2 pairs of parallel opposite sides and 2 pairs of equal opposite sides, making it a quadrilateral.',
  },
  {
    id: 'trapezoid',
    name: 'Trapezoid',
    rightAngles: 0,
    equalSidesCount: 0,
    parallelPairs: 1,
    memberships: ['quadrilateral', 'trapezoid'],
    vertices: [
      { x: 74, y: 42 },
      { x: 158, y: 42 },
      { x: 206, y: 138 },
      { x: 30, y: 138 },
    ],
    rightAngleVertices: [],
    parallelEdges: [
      { edgeIndex: 0, group: 1 },
      { edgeIndex: 2, group: 1 },
    ],
    equalSides: [],
    sidesSummary: '0 equal sides required',
    anglesSummary: '0 right angles here',
    parallelSummary: '1 pair of parallel sides (top & bottom)',
    summary:
      'A trapezoid has 4 sides and 1 pair of parallel opposite sides, so it belongs to quadrilaterals and trapezoids.',
  },
  {
    id: 'general-quad',
    name: 'General Quadrilateral',
    rightAngles: 0,
    equalSidesCount: 0,
    parallelPairs: 0,
    memberships: ['quadrilateral'],
    vertices: [
      { x: 54, y: 34 },
      { x: 184, y: 48 },
      { x: 202, y: 142 },
      { x: 38, y: 126 },
    ],
    rightAngleVertices: [],
    parallelEdges: [],
    equalSides: [],
    sidesSummary: '4 sides of different lengths',
    anglesSummary: '0 right angles',
    parallelSummary: '0 pairs of parallel sides',
    summary:
      'A general quadrilateral has 4 straight sides and 4 corners, with no parallel sides, no equal sides, and no right angles.',
  },
];

export function getQuadById(id: QuadId): G3QuadSpec {
  return G3_QUADRILATERALS.find((q) => q.id === id) ?? G3_QUADRILATERALS[0];
}

export function isQuadInCategory(quadId: QuadId, category: QuadCategory): boolean {
  return getQuadById(quadId).memberships.includes(category);
}

export function getQuadsInCategory(category: QuadCategory): G3QuadSpec[] {
  return G3_QUADRILATERALS.filter((q) => q.memberships.includes(category));
}

export function getCategoryLabel(category: QuadCategory): string {
  return QUAD_CATEGORIES.find((c) => c.id === category)?.label ?? category;
}

export interface QuadClassifyFeedback {
  ok: boolean;
  kind: 'correct' | 'non-inclusive-trap' | 'missing-choice' | 'extra-choice';
  message: string;
}

export function getQuadClassifyFeedback(
  quadId: QuadId,
  selectedCategories: readonly QuadCategory[]
): QuadClassifyFeedback {
  const quad = getQuadById(quadId);
  const expected = new Set<QuadCategory>(quad.memberships);
  const selected = new Set<QuadCategory>(selectedCategories);

  const missing = quad.memberships.filter((c) => !selected.has(c));
  const extra = [...selected].filter((c) => !expected.has(c));

  if (missing.length === 0 && extra.length === 0) {
    return {
      ok: true,
      kind: 'correct',
      message: `Spot on! ${quad.name} belongs to: ${quad.memberships.map(getCategoryLabel).join(', ')}.`,
    };
  }

  // Non-inclusive trap: e.g., square missing rectangle/rhombus/parallelogram, or rectangle/rhombus missing parallelogram
  if (extra.length === 0 && missing.length > 0) {
    if (quadId === 'square' && (missing.includes('rectangle') || missing.includes('rhombus') || missing.includes('parallelogram'))) {
      return {
        ok: false,
        kind: 'non-inclusive-trap',
        message:
          'Watch out for the Square trap! A single shape can belong to multiple categories. Re-check its 4 right angles, 4 equal side lengths, and 2 pairs of parallel sides — every matching category rule applies!',
      };
    }
    if ((quadId === 'rectangle' || quadId === 'rhombus') && missing.includes('parallelogram')) {
      return {
        ok: false,
        kind: 'non-inclusive-trap',
        message: `Remember inclusive rules! Re-check right angles (${quad.anglesSummary}), equal side lengths (${quad.sidesSummary}), and parallel sides (${quad.parallelSummary}) — select every category whose rule fits.`,
      };
    }
    return {
      ok: false,
      kind: 'missing-choice',
      message: `You are missing at least one valid category. Re-check all attributes — right angles (${quad.anglesSummary}), equal side lengths (${quad.sidesSummary}), and parallel sides (${quad.parallelSummary}).`,
    };
  }

  if (extra.includes('trapezoid') && quad.parallelPairs === 2) {
    return {
      ok: false,
      kind: 'extra-choice',
      message: `Check the parallel-sides rule carefully! This shape has 2 pairs of parallel sides, whereas one of your selected categories requires exactly 1 pair of parallel sides. Re-check right angles, equal side lengths, and parallel sides.`,
    };
  }

  return {
    ok: false,
    kind: 'extra-choice',
    message: `At least one selected category does not match this shape's attributes. Re-check right angles (${quad.anglesSummary}), equal side lengths (${quad.sidesSummary}), and parallel sides (${quad.parallelSummary}).`,
  };
}

// ============================================================================
// Perimeter & Missing Sides (3.MD.D.8)
// ============================================================================

export interface PolygonTemplate {
  kind: PolygonKind;
  name: string;
  sideCount: number;
  vertices: readonly QuadVertex[];
  defaultSides: readonly number[];
}

export const POLYGON_TEMPLATES: Record<PolygonKind, PolygonTemplate> = {
  triangle: {
    kind: 'triangle',
    name: 'Triangle',
    sideCount: 3,
    vertices: [
      { x: 120, y: 26 },
      { x: 194, y: 146 },
      { x: 46, y: 146 },
    ],
    defaultSides: [6, 8, 7],
  },
  rectangle: {
    kind: 'rectangle',
    name: 'Rectangle',
    sideCount: 4,
    vertices: [
      { x: 44, y: 42 },
      { x: 196, y: 42 },
      { x: 196, y: 138 },
      { x: 44, y: 138 },
    ],
    defaultSides: [9, 5, 9, 5],
  },
  'general-quad': {
    kind: 'general-quad',
    name: 'Irregular Quadrilateral',
    sideCount: 4,
    vertices: [
      { x: 56, y: 34 },
      { x: 184, y: 46 },
      { x: 202, y: 142 },
      { x: 40, y: 128 },
    ],
    defaultSides: [7, 5, 9, 6],
  },
  pentagon: {
    kind: 'pentagon',
    name: 'Pentagon',
    sideCount: 5,
    vertices: [
      { x: 120, y: 22 },
      { x: 192, y: 74 },
      { x: 164, y: 150 },
      { x: 76, y: 150 },
      { x: 48, y: 74 },
    ],
    defaultSides: [4, 4, 4, 4, 4],
  },
  hexagon: {
    kind: 'hexagon',
    name: 'Hexagon',
    sideCount: 6,
    vertices: [
      { x: 80, y: 30 },
      { x: 160, y: 30 },
      { x: 198, y: 90 },
      { x: 160, y: 150 },
      { x: 80, y: 150 },
      { x: 42, y: 90 },
    ],
    defaultSides: [5, 5, 5, 5, 5, 5],
  },
};

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateSides(sides: readonly number[]): ValidationResult {
  if (sides.length < 3 || sides.length > 8) {
    return { valid: false, error: 'A polygon must have between 3 and 8 sides.' };
  }
  for (let i = 0; i < sides.length; i += 1) {
    const s = sides[i];
    if (!Number.isInteger(s) || s < 1 || s > 50) {
      return { valid: false, error: `Side ${i + 1} must be a whole number from 1 to 50.` };
    }
  }
  const total = sides.reduce((acc, v) => acc + v, 0);
  const maxSide = Math.max(...sides);
  if (maxSide >= total - maxSide) {
    return {
      valid: false,
      error: `Side ${maxSide} is too long to close the shape! Make the longest side shorter than the sum of the other sides (${total - maxSide}).`,
    };
  }
  return { valid: true };
}

export interface PerimeterResult {
  valid: boolean;
  error?: string;
  sides: number[];
  perimeter: number;
  additionEquation: string;
}

export function computePerimeter(sides: readonly number[]): PerimeterResult {
  const check = validateSides(sides);
  if (!check.valid) {
    return {
      valid: false,
      error: check.error,
      sides: [...sides],
      perimeter: 0,
      additionEquation: '',
    };
  }
  const copy = [...sides];
  const perimeter = copy.reduce((acc, v) => acc + v, 0);
  return {
    valid: true,
    sides: copy,
    perimeter,
    additionEquation: `${copy.join(' + ')} = ${perimeter}`,
  };
}

export interface MissingSideResult {
  valid: boolean;
  error?: string;
  perimeter: number;
  knownSides: number[];
  knownSum: number;
  missingSide: number;
  equation: string;
}

export function findMissingSide(perimeter: number, knownSides: readonly number[]): MissingSideResult {
  if (!Number.isInteger(perimeter) || perimeter < 3 || perimeter > 250) {
    return {
      valid: false,
      error: 'Perimeter must be a whole number from 3 to 250.',
      perimeter,
      knownSides: [...knownSides],
      knownSum: 0,
      missingSide: 0,
      equation: '',
    };
  }
  if (knownSides.length < 2 || knownSides.length > 7) {
    return {
      valid: false,
      error: 'Provide 2 to 7 known sides to find the missing side.',
      perimeter,
      knownSides: [...knownSides],
      knownSum: 0,
      missingSide: 0,
      equation: '',
    };
  }
  for (let i = 0; i < knownSides.length; i += 1) {
    const s = knownSides[i];
    if (!Number.isInteger(s) || s < 1 || s > 50) {
      return {
        valid: false,
        error: `Known side ${i + 1} must be a whole number from 1 to 50.`,
        perimeter,
        knownSides: [...knownSides],
        knownSum: 0,
        missingSide: 0,
        equation: '',
      };
    }
  }
  const knownSum = knownSides.reduce((acc, v) => acc + v, 0);
  const missingSide = perimeter - knownSum;
  if (missingSide < 1 || missingSide > 50) {
    return {
      valid: false,
      error: `Perimeter (${perimeter}) must be greater than the sum of the known sides (${knownSum}) by 1 to 50 units.`,
      perimeter,
      knownSides: [...knownSides],
      knownSum,
      missingSide: 0,
      equation: '',
    };
  }
  const allSides = [...knownSides, missingSide];
  const polyCheck = validateSides(allSides);
  if (!polyCheck.valid) {
    return {
      valid: false,
      error: polyCheck.error,
      perimeter,
      knownSides: [...knownSides],
      knownSum,
      missingSide: 0,
      equation: '',
    };
  }

  return {
    valid: true,
    perimeter,
    knownSides: [...knownSides],
    knownSum,
    missingSide,
    equation: `${perimeter} − (${knownSides.join(' + ')}) = ${perimeter} − ${knownSum} = ${missingSide}`,
  };
}

export interface PerimeterPreset {
  id: string;
  label: string;
  kind: PolygonKind;
  sides: number[];
  missingIndex?: number;
}

export const PERIMETER_PRESETS: readonly PerimeterPreset[] = [
  { id: 'rect-9x5', label: 'Rectangle 9 × 5', kind: 'rectangle', sides: [9, 5, 9, 5], missingIndex: 3 },
  { id: 'tri-6-8-7', label: 'Triangle 6, 8, 7', kind: 'triangle', sides: [6, 8, 7], missingIndex: 2 },
  { id: 'quad-7-5-9-6', label: 'Irregular Quad 7, 5, 9, 6', kind: 'general-quad', sides: [7, 5, 9, 6], missingIndex: 2 },
  { id: 'pent-4', label: 'Pentagon (all 4)', kind: 'pentagon', sides: [4, 4, 4, 4, 4], missingIndex: 4 },
  { id: 'hex-5', label: 'Hexagon (all 5)', kind: 'hexagon', sides: [5, 5, 5, 5, 5, 5], missingIndex: 5 },
];

export interface NumericFeedback {
  ok: boolean;
  kind:
    | 'correct'
    | 'half-perimeter-trap'
    | 'area-instead-of-perimeter-trap'
    | 'forgot-other-known-sides-trap'
    | 'added-instead-of-subtracted-trap'
    | 'invalid'
    | 'wrong';
  message: string;
}

export function getPerimeterFeedback(
  sides: readonly number[],
  guess: number,
  kind?: PolygonKind
): NumericFeedback {
  if (!Number.isInteger(guess) || guess <= 0) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Enter a whole-number perimeter greater than 0.',
    };
  }
  const res = computePerimeter(sides);
  if (!res.valid) {
    return { ok: false, kind: 'invalid', message: res.error ?? 'Invalid sides.' };
  }
  if (guess === res.perimeter) {
    return {
      ok: true,
      kind: 'correct',
      message: `Exact! Adding every outside side gives ${res.additionEquation} units.`,
    };
  }

  // Rectangle-specific traps (l + w half-perimeter, l * w area)
  if (sides.length === 4 && (kind === 'rectangle' || (sides[0] === sides[2] && sides[1] === sides[3]))) {
    const l = sides[0];
    const w = sides[1];
    if (guess === l + w) {
      return {
        ok: false,
        kind: 'half-perimeter-trap',
        message: `Half-perimeter trap! ${l} + ${w} = ${l + w} only covers 2 sides. Walk all the way around and add all 4 sides (${l} + ${w} + ${l} + ${w})!`,
      };
    }
    if (guess === l * w) {
      return {
        ok: false,
        kind: 'area-instead-of-perimeter-trap',
        message: `That's the AREA (${l} × ${w} = ${l * w} square units inside)! Perimeter measures the distance AROUND the outside — add all 4 outside sides (${l} + ${w} + ${l} + ${w}).`,
      };
    }
  }

  return {
    ok: false,
    kind: 'wrong',
    message: `Not quite. Add all ${sides.length} outside side lengths together: ${sides.join(' + ')}.`,
  };
}

export function getMissingSideFeedback(
  perimeter: number,
  knownSides: readonly number[],
  guess: number
): NumericFeedback {
  if (!Number.isInteger(guess) || guess <= 0) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Enter a whole-number side length greater than 0.',
    };
  }
  const res = findMissingSide(perimeter, knownSides);
  if (!res.valid) {
    return { ok: false, kind: 'invalid', message: res.error ?? 'Invalid missing-side problem.' };
  }
  if (guess === res.missingSide) {
    return {
      ok: true,
      kind: 'correct',
      message: `Great work! ${res.equation}. All sides add up to ${perimeter}!`,
    };
  }
  if (guess === res.knownSum) {
    return {
      ok: false,
      kind: 'forgot-other-known-sides-trap',
      message: `${res.knownSum} is the sum of the known sides! Now subtract ${res.knownSum} from the total perimeter ${perimeter} to find the missing side.`,
    };
  }
  if (knownSides.some((s) => guess === perimeter - s)) {
    return {
      ok: false,
      kind: 'forgot-other-known-sides-trap',
      message: `You only subtracted one side! First add ALL ${knownSides.length} known sides (${knownSides.join(' + ')} = ${res.knownSum}), then subtract ${res.knownSum} from ${perimeter}.`,
    };
  }
  if (guess === perimeter + res.knownSum) {
    return {
      ok: false,
      kind: 'added-instead-of-subtracted-trap',
      message: `Don't add the perimeter and known sides — the total all the way around is already ${perimeter}. Subtract ${perimeter} − ${res.knownSum}!`,
    };
  }
  return {
    ok: false,
    kind: 'wrong',
    message: `Not quite. Add the known sides (${knownSides.join(' + ')} = ${res.knownSum}), then subtract ${perimeter} − ${res.knownSum}.`,
  };
}

// ============================================================================
// Same Perimeter vs. Same Area (3.MD.D.8)
// ============================================================================

export interface RectMetrics {
  valid: boolean;
  error?: string;
  rows: number;
  cols: number;
  area: number;
  perimeter: number;
}

export function validateRectDims(rows: number, cols: number): ValidationResult {
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 1 || cols < 1 || rows > 12 || cols > 12) {
    return {
      valid: false,
      error: 'Rectangle dimensions must be whole numbers from 1 to 12.',
    };
  }
  if (rows * cols > 36) {
    return {
      valid: false,
      error: `Keep area ≤ 36 square units (${rows} × ${cols} = ${rows * cols}) so every unit square fits cleanly on the grid.`,
    };
  }
  return { valid: true };
}

export function computeRectMetrics(rows: number, cols: number): RectMetrics {
  const check = validateRectDims(rows, cols);
  if (!check.valid) {
    return {
      valid: false,
      error: check.error,
      rows,
      cols,
      area: 0,
      perimeter: 0,
    };
  }
  return {
    valid: true,
    rows,
    cols,
    area: rows * cols,
    perimeter: 2 * (rows + cols),
  };
}

export interface RectComparePreset {
  id: string;
  kind: 'same-perimeter' | 'same-area';
  label: string;
  rowsA: number;
  colsA: number;
  rowsB: number;
  colsB: number;
  sharedValue: number;
}

export const RECT_COMPARE_PRESETS: readonly RectComparePreset[] = [
  {
    id: 'sp-12-a',
    kind: 'same-perimeter',
    label: 'Same P = 12 (1×5 vs 3×3)',
    rowsA: 1,
    colsA: 5,
    rowsB: 3,
    colsB: 3,
    sharedValue: 12,
  },
  {
    id: 'sp-12-b',
    kind: 'same-perimeter',
    label: 'Same P = 12 (2×4 vs 3×3)',
    rowsA: 2,
    colsA: 4,
    rowsB: 3,
    colsB: 3,
    sharedValue: 12,
  },
  {
    id: 'sp-14',
    kind: 'same-perimeter',
    label: 'Same P = 14 (2×5 vs 3×4)',
    rowsA: 2,
    colsA: 5,
    rowsB: 3,
    colsB: 4,
    sharedValue: 14,
  },
  {
    id: 'sp-16',
    kind: 'same-perimeter',
    label: 'Same P = 16 (2×6 vs 4×4)',
    rowsA: 2,
    colsA: 6,
    rowsB: 4,
    colsB: 4,
    sharedValue: 16,
  },
  {
    id: 'sa-12-a',
    kind: 'same-area',
    label: 'Same A = 12 (1×12 vs 3×4)',
    rowsA: 1,
    colsA: 12,
    rowsB: 3,
    colsB: 4,
    sharedValue: 12,
  },
  {
    id: 'sa-12-b',
    kind: 'same-area',
    label: 'Same A = 12 (2×6 vs 3×4)',
    rowsA: 2,
    colsA: 6,
    rowsB: 3,
    colsB: 4,
    sharedValue: 12,
  },
  {
    id: 'sa-16',
    kind: 'same-area',
    label: 'Same A = 16 (2×8 vs 4×4)',
    rowsA: 2,
    colsA: 8,
    rowsB: 4,
    colsB: 4,
    sharedValue: 16,
  },
  {
    id: 'sa-24',
    kind: 'same-area',
    label: 'Same A = 24 (3×8 vs 4×6)',
    rowsA: 3,
    colsA: 8,
    rowsB: 4,
    colsB: 6,
    sharedValue: 24,
  },
];

export function compareRectPair(rowsA: number, colsA: number, rowsB: number, colsB: number) {
  const rectA = computeRectMetrics(rowsA, colsA);
  const rectB = computeRectMetrics(rowsB, colsB);
  const valid = rectA.valid && rectB.valid;
  const samePerimeter = valid && rectA.perimeter === rectB.perimeter;
  const sameArea = valid && rectA.area === rectB.area;
  return {
    valid,
    error: rectA.error ?? rectB.error,
    rectA,
    rectB,
    samePerimeter,
    sameArea,
  };
}

export function getSameAreaPerimFeedback(params: {
  targetMetric: 'area' | 'perimeter';
  rows: number;
  cols: number;
  guess: number;
}): NumericFeedback {
  const { targetMetric, rows, cols, guess } = params;
  if (!Number.isInteger(guess) || guess <= 0) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Enter a whole number greater than 0.',
    };
  }
  const metrics = computeRectMetrics(rows, cols);
  if (!metrics.valid) {
    return { ok: false, kind: 'invalid', message: metrics.error ?? 'Invalid dimensions.' };
  }
  const expected = targetMetric === 'area' ? metrics.area : metrics.perimeter;
  if (guess === expected) {
    return {
      ok: true,
      kind: 'correct',
      message:
        targetMetric === 'area'
          ? `Correct! Area counts the square units inside: ${rows} × ${cols} = ${metrics.area} sq units.`
          : `Correct! Perimeter adds all 4 outside edges: ${rows} + ${cols} + ${rows} + ${cols} = ${metrics.perimeter} units.`,
    };
  }
  if (targetMetric === 'perimeter') {
    if (guess === rows + cols) {
      return {
        ok: false,
        kind: 'half-perimeter-trap',
        message: `Careful! ${rows} + ${cols} = ${rows + cols} only adds 2 sides. A rectangle has 4 sides — add all 4 outside edges (${rows} + ${cols} + ${rows} + ${cols}).`,
      };
    }
    if (guess === metrics.area) {
      return {
        ok: false,
        kind: 'area-instead-of-perimeter-trap',
        message: `${metrics.area} is the AREA (${rows} × ${cols} squares inside). For PERIMETER, trace and add all 4 outside edges (${rows} + ${cols} + ${rows} + ${cols})!`,
      };
    }
  } else {
    if (guess === metrics.perimeter) {
      return {
        ok: false,
        kind: 'area-instead-of-perimeter-trap',
        message: `${metrics.perimeter} is the PERIMETER around the outside. For AREA, multiply rows × columns (${rows} × ${cols}) to count the square units inside.`,
      };
    }
  }
  return {
    ok: false,
    kind: 'wrong',
    message:
      targetMetric === 'area'
        ? `Not quite. Multiply rows × columns: ${rows} × ${cols}.`
        : `Not quite. Add all 4 sides around the rectangle: ${rows} + ${cols} + ${rows} + ${cols}.`,
  };
}

// ============================================================================
// Demo Step Builders
// ============================================================================

export interface Unit7DemoStep {
  stepNumber: number;
  title: string;
  narration: string;
  showRightAngles?: boolean;
  showParallel?: boolean;
  showEqualTicks?: boolean;
  highlightSideCount?: number;
  revealAnswer?: boolean;
}

export function buildClassifyDemoSteps(quadId: QuadId): Unit7DemoStep[] {
  const quad = getQuadById(quadId);
  return [
    {
      stepNumber: 1,
      title: `Count Sides & Corners (${quad.name})`,
      narration: `Every flat closed shape with 4 straight sides is a Quadrilateral. This ${quad.name} has 4 sides and 4 corners.`,
      showRightAngles: false,
      showParallel: false,
      showEqualTicks: false,
    },
    {
      stepNumber: 2,
      title: 'Check Parallel Side Pairs',
      narration: `Parallel lines stay the same distance apart and never cross. ${quad.name} has ${quad.parallelSummary}.`,
      showRightAngles: false,
      showParallel: true,
      showEqualTicks: false,
    },
    {
      stepNumber: 3,
      title: 'Check Equal Sides & Right Angles',
      narration: `${quad.sidesSummary} and ${quad.anglesSummary}.`,
      showRightAngles: true,
      showParallel: true,
      showEqualTicks: true,
    },
    {
      stepNumber: 4,
      title: 'All Valid Category Names',
      narration: `${quad.summary}`,
      showRightAngles: true,
      showParallel: true,
      showEqualTicks: true,
      revealAnswer: true,
    },
  ];
}

export function buildPerimeterDemoSteps(
  kind: PolygonKind,
  sides: readonly number[],
  missingIndex?: number
): Unit7DemoStep[] {
  const res = computePerimeter(sides);
  const name = POLYGON_TEMPLATES[kind].name;
  if (!res.valid) {
    return [
      {
        stepNumber: 1,
        title: 'Invalid Polygon',
        narration: res.error ?? 'Adjust side lengths so the polygon closes.',
        revealAnswer: false,
      },
    ];
  }

  if (missingIndex !== undefined && missingIndex >= 0 && missingIndex < sides.length) {
    const known = sides.filter((_, i) => i !== missingIndex);
    const knownSum = known.reduce((a, b) => a + b, 0);
    const missingVal = sides[missingIndex];
    return [
      {
        stepNumber: 1,
        title: `Identify Total Perimeter (${name})`,
        narration: `The total perimeter around this ${name.toLowerCase()} is ${res.perimeter} units, and ${known.length} side lengths are given.`,
        highlightSideCount: 0,
        revealAnswer: false,
      },
      {
        stepNumber: 2,
        title: 'Add All Known Sides First',
        narration: `Add the known sides together: ${known.join(' + ')} = ${knownSum} units.`,
        highlightSideCount: known.length,
        revealAnswer: false,
      },
      {
        stepNumber: 3,
        title: 'Subtract From Total Perimeter',
        narration: `Subtract from the total perimeter: ${res.perimeter} − ${knownSum} = ${missingVal} units for the missing side!`,
        highlightSideCount: sides.length,
        revealAnswer: true,
      },
    ];
  }

  const running: string[] = [];
  let sum = 0;
  for (const s of sides) {
    sum += s;
    running.push(String(sum));
  }

  return [
    {
      stepNumber: 1,
      title: `Trace Around the Outside (${name})`,
      narration: `Perimeter is the total distance around the outside boundary of this ${sides.length}-sided ${name.toLowerCase()}.`,
      highlightSideCount: 1,
      revealAnswer: false,
    },
    {
      stepNumber: 2,
      title: 'Add Each Side in Order',
      narration: `Walk around and keep a running sum: ${running.join(' → ')}.`,
      highlightSideCount: Math.max(2, Math.ceil(sides.length / 2)),
      revealAnswer: false,
    },
    {
      stepNumber: 3,
      title: 'Total Perimeter',
      narration: `Adding all ${sides.length} sides gives ${res.additionEquation} units!`,
      highlightSideCount: sides.length,
      revealAnswer: true,
    },
  ];
}

export function buildAreaPerimDemoSteps(
  rowsA: number,
  colsA: number,
  rowsB: number,
  colsB: number
): Unit7DemoStep[] {
  const cmp = compareRectPair(rowsA, colsA, rowsB, colsB);
  if (!cmp.valid) {
    return [
      {
        stepNumber: 1,
        title: 'Adjust Dimensions',
        narration: cmp.error ?? 'Keep each rectangle area ≤ 36 square units.',
      },
    ];
  }

  const a = cmp.rectA;
  const b = cmp.rectB;
  const relationship = cmp.samePerimeter && cmp.sameArea
    ? 'Both rectangles have the same perimeter AND the same area!'
    : cmp.samePerimeter
      ? `Same Perimeter (${a.perimeter}), Different Area (${a.area} vs ${b.area} sq units)!`
      : cmp.sameArea
        ? `Same Area (${a.area} sq units), Different Perimeter (${a.perimeter} vs ${b.perimeter} units)!`
        : `Rect A has P=${a.perimeter}, A=${a.area}; Rect B has P=${b.perimeter}, A=${b.area}.`;

  return [
    {
      stepNumber: 1,
      title: 'Measure Rectangle A (Amber)',
      narration: `Rect A is ${a.rows} × ${a.cols}. Inside area = ${a.rows} × ${a.cols} = ${a.area} sq units. Outside perimeter = ${a.rows} + ${a.cols} + ${a.rows} + ${a.cols} = ${a.perimeter} units.`,
      revealAnswer: false,
    },
    {
      stepNumber: 2,
      title: 'Measure Rectangle B (Indigo)',
      narration: `Rect B is ${b.rows} × ${b.cols}. Inside area = ${b.rows} × ${b.cols} = ${b.area} sq units. Outside perimeter = ${b.rows} + ${b.cols} + ${b.rows} + ${b.cols} = ${b.perimeter} units.`,
      revealAnswer: false,
    },
    {
      stepNumber: 3,
      title: 'Compare Perimeter vs. Area',
      narration: `${relationship} Skinny rectangles stretch out the outside boundary, while square-like rectangles pack more area inside.`,
      revealAnswer: true,
    },
  ];
}

// ============================================================================
// Sprint Problem Generator
// ============================================================================

export type G3Unit7SprintProblem =
  | {
      kind: 'quad-classify';
      id: string;
      key: string;
      tab: 'classify';
      quadId: QuadId;
      category: QuadCategory;
      prompt: string;
      answer: boolean;
      explanation: string;
    }
  | {
      kind: 'perimeter';
      id: string;
      key: string;
      tab: 'perimeter';
      polygonKind: PolygonKind;
      sides: number[];
      prompt: string;
      answer: number;
      explanation: string;
    }
  | {
      kind: 'missing-side';
      id: string;
      key: string;
      tab: 'perimeter';
      polygonKind: PolygonKind;
      sides: number[];
      missingIndex: number;
      knownPerimeter: number;
      prompt: string;
      answer: number;
      explanation: string;
    }
  | {
      kind: 'same-area-perim';
      id: string;
      key: string;
      tab: 'area-perim';
      rowsA: number;
      colsA: number;
      rowsB: number;
      colsB: number;
      targetRect: 'B';
      targetMetric: 'area' | 'perimeter';
      prompt: string;
      answer: number;
      explanation: string;
    };

function pickInt(min: number, max: number, rng: () => number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function generateG3Unit7SprintProblem(
  filter?: G3Unit7Tab,
  rng: () => number = Math.random,
  prevKey?: string
): G3Unit7SprintProblem {
  const uid = `${Date.now()}-${Math.floor(rng() * 1_000_000)}`;
  const tabs: G3Unit7Tab[] = ['classify', 'perimeter', 'area-perim'];
  const chosenTab: G3Unit7Tab = filter ?? tabs[pickInt(0, tabs.length - 1, rng)];

  if (chosenTab === 'classify') {
    const quadPool: QuadId[] = ['square', 'rectangle', 'rhombus', 'parallelogram', 'trapezoid', 'general-quad'];
    const catPool: QuadCategory[] = ['quadrilateral', 'parallelogram', 'rectangle', 'rhombus', 'square', 'trapezoid'];
    let quadId = quadPool[pickInt(0, quadPool.length - 1, rng)];
    let category: QuadCategory =
      quadId === 'square' && rng() < 0.7
        ? (['rectangle', 'rhombus', 'parallelogram', 'quadrilateral'] as QuadCategory[])[pickInt(0, 3, rng)]
        : quadId === 'rectangle' && rng() < 0.65
          ? (['parallelogram', 'square', 'rhombus'] as QuadCategory[])[pickInt(0, 2, rng)]
          : quadId === 'rhombus' && rng() < 0.65
            ? (['parallelogram', 'square', 'rectangle'] as QuadCategory[])[pickInt(0, 2, rng)]
            : catPool[pickInt(0, catPool.length - 1, rng)];

    for (let attempt = 0; attempt < 10 && `classify-${quadId}-${category}` === prevKey; attempt += 1) {
      quadId = quadPool[(quadPool.indexOf(quadId) + 1 + attempt) % quadPool.length];
      category = catPool[(catPool.indexOf(category) + 1) % catPool.length];
    }

    const key = `classify-${quadId}-${category}`;
    const quad = getQuadById(quadId);
    const answer = isQuadInCategory(quadId, category);
    const catLabel = getCategoryLabel(category);
    return {
      kind: 'quad-classify',
      id: uid,
      key,
      tab: 'classify',
      quadId,
      category,
      prompt: `True or False: Is every ${quad.name} also ${articlePhrase(catLabel)}?`,
      answer,
      explanation: answer
        ? `True! ${quad.summary}`
        : `False! ${articlePhrase(quad.name, true)} has ${quad.sidesSummary}, ${quad.anglesSummary}, and ${quad.parallelSummary} — so it does not meet the rule for ${catLabel}.`,
    };
  }

  if (chosenTab === 'perimeter') {
    const polyChoices: PolygonKind[] = ['triangle', 'rectangle', 'general-quad', 'pentagon', 'hexagon'];
    const makePerimCandidate = (isMissing: boolean, polyKind: PolygonKind) => {
      let sides: number[];
      if (polyKind === 'rectangle') {
        const l = pickInt(4, 14, rng);
        const w = pickInt(2, 9, rng);
        sides = [l, w, l, w];
      } else if (polyKind === 'triangle') {
        const a = pickInt(4, 10, rng);
        const b = pickInt(4, 10, rng);
        const c = pickInt(Math.max(3, Math.abs(a - b) + 2), a + b - 2, rng);
        sides = [a, b, c];
      } else if (polyKind === 'pentagon') {
        const s = pickInt(3, 9, rng);
        sides = [s, s, s, s, s];
      } else if (polyKind === 'hexagon') {
        const s = pickInt(2, 8, rng);
        sides = [s, s, s, s, s, s];
      } else {
        const a = pickInt(4, 9, rng);
        const b = pickInt(3, 8, rng);
        const c = pickInt(5, 11, rng);
        const d = pickInt(3, 8, rng);
        sides = [a, b, c, d];
      }
      const missingIndex = isMissing ? pickInt(0, sides.length - 1, rng) : -1;
      const key = isMissing
        ? `miss-${polyKind}-${sides.join('-')}-${missingIndex}`
        : `perim-${polyKind}-${sides.join('-')}`;
      return { isMissing, polyKind, sides, missingIndex, key };
    };

    let candidate = makePerimCandidate(
      rng() < 0.5,
      polyChoices[pickInt(0, polyChoices.length - 1, rng)]
    );
    for (let attempt = 0; attempt < 10 && candidate.key === prevKey; attempt += 1) {
      const nextPoly = polyChoices[(polyChoices.indexOf(candidate.polyKind) + 1) % polyChoices.length];
      candidate = makePerimCandidate(!candidate.isMissing, nextPoly);
    }

    const { isMissing, polyKind, sides, missingIndex, key } = candidate;
    const total = sides.reduce((acc, v) => acc + v, 0);
    const polyName = POLYGON_TEMPLATES[polyKind].name;

    if (isMissing) {
      const missingVal = sides[missingIndex];
      const known = sides.filter((_, i) => i !== missingIndex);
      return {
        kind: 'missing-side',
        id: uid,
        key,
        tab: 'perimeter',
        polygonKind: polyKind,
        sides,
        missingIndex,
        knownPerimeter: total,
        prompt: `This ${polyName.toLowerCase()} has a perimeter of ${total} units. Find the missing side length (?).`,
        answer: missingVal,
        explanation: `Add known sides (${known.join(' + ')} = ${total - missingVal}), then subtract ${total} − ${total - missingVal} = ${missingVal} units.`,
      };
    }

    return {
      kind: 'perimeter',
      id: uid,
      key,
      tab: 'perimeter',
      polygonKind: polyKind,
      sides,
      prompt: `Find the total perimeter of this ${polyName.toLowerCase()} (${sides.join(', ')}).`,
      answer: total,
      explanation: `Add all ${sides.length} sides: ${sides.join(' + ')} = ${total} units.`,
    };
  }

  // area-perim
  const filteredPresets = RECT_COMPARE_PRESETS.filter(
    (p) => `cmp-${p.id}-${p.kind}` !== prevKey
  );
  const presetPool = filteredPresets.length > 0 ? filteredPresets : RECT_COMPARE_PRESETS;
  const preset = presetPool[pickInt(0, presetPool.length - 1, rng)];
  const key = `cmp-${preset.id}-${preset.kind}`;
  const rectA = computeRectMetrics(preset.rowsA, preset.colsA);
  const rectB = computeRectMetrics(preset.rowsB, preset.colsB);

  if (preset.kind === 'same-perimeter') {
    return {
      kind: 'same-area-perim',
      id: uid,
      key,
      tab: 'area-perim',
      rowsA: preset.rowsA,
      colsA: preset.colsA,
      rowsB: preset.rowsB,
      colsB: preset.colsB,
      targetRect: 'B',
      targetMetric: 'area',
      prompt: `Rect A (${rectA.rows}×${rectA.cols}) and Rect B (${rectB.rows}×${rectB.cols}) both have perimeter ${rectA.perimeter}. What is the AREA of Rect B?`,
      answer: rectB.area,
      explanation: `Same perimeter does not mean same area! Rect A has area ${rectA.area}, while Rect B has area ${rectB.rows} × ${rectB.cols} = ${rectB.area} sq units.`,
    };
  }

  return {
    kind: 'same-area-perim',
    id: uid,
    key,
    tab: 'area-perim',
    rowsA: preset.rowsA,
    colsA: preset.colsA,
    rowsB: preset.rowsB,
    colsB: preset.colsB,
    targetRect: 'B',
    targetMetric: 'perimeter',
    prompt: `Rect A (${rectA.rows}×${rectA.cols}) and Rect B (${rectB.rows}×${rectB.cols}) both have area ${rectA.area}. What is the PERIMETER of Rect B?`,
    answer: rectB.perimeter,
    explanation: `Same area does not mean same perimeter! Rect A has perimeter ${rectA.perimeter}, while Rect B has perimeter ${rectB.rows} + ${rectB.cols} + ${rectB.rows} + ${rectB.cols} = ${rectB.perimeter} units.`,
  };
}
