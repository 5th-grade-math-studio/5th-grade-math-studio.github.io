import { gcd } from './fractions.ts';

function withIndefiniteArticle(noun: string, capitalize = false): string {
  const trimmed = noun.trim();
  const useAn =
    /^[aeiou]/i.test(trimmed) && !/^(?:unit|use|usual|one|once|uni)/i.test(trimmed);
  if (capitalize) return useAn ? 'An' : 'A';
  return useAn ? 'an' : 'a';
}

export type G4Unit7Tab = 'protractor' | 'angle-sums' | 'shapes-symmetry';

export type AngleClass = 'zero' | 'acute' | 'right' | 'obtuse' | 'straight' | 'reflex' | 'full';

export type AngleSumContext = 'right-90' | 'straight-180' | 'custom';
export type AngleSumUnknown = 'total' | 'partA' | 'partB';

export type ShapeId =
  | 'equilateral-triangle'
  | 'isosceles-triangle'
  | 'scalene-triangle'
  | 'right-triangle'
  | 'square'
  | 'rectangle'
  | 'rhombus'
  | 'parallelogram'
  | 'trapezoid'
  | 'regular-hexagon';

export interface AngleMeasureFeedback {
  ok: boolean;
  kind: 'correct' | 'opposite-scale-trap' | 'invalid' | 'wrong';
  message: string;
}

export interface AngleSumProblem {
  partA: number;
  partB: number;
  total: number;
  unknown: AngleSumUnknown;
  context: AngleSumContext;
  missingValue: number;
  equationLabel: string;
  contextLabel: string;
}

export interface AngleSumFeedback {
  ok: boolean;
  kind: 'correct' | 'added-instead-of-subtracted' | 'invalid' | 'wrong';
  message: string;
}

export interface ShapeVertex {
  x: number;
  y: number;
}

export interface ShapeFoldLine {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label: string;
  isSymmetry: boolean;
  reason: string;
}

export interface ShapeParallelEdge {
  edgeIndex: number;
  group: 1 | 2;
}

export interface ShapeEqualSide {
  edgeIndex: number;
  ticks: 1 | 2;
}

export interface G4ShapeSpec {
  id: ShapeId;
  name: string;
  category: 'triangle' | 'quadrilateral' | 'hexagon';
  vertices: ShapeVertex[];
  parallelPairs: number;
  parallelEdges: ShapeParallelEdge[];
  perpendicularCount: number;
  rightAngleVertices: number[];
  equalSides: ShapeEqualSide[];
  sideType: string;
  angleTypes: string;
  symmetryCount: number;
  foldLines: ShapeFoldLine[];
  summary: string;
}

export interface ShapeSymmetryFeedback {
  ok: boolean;
  kind: 'correct' | 'rectangle-diagonal-trap' | 'parallelogram-trap' | 'rhombus-trap' | 'invalid' | 'wrong';
  message: string;
}

export interface AnglesShapesDemoStep {
  stepNumber: number;
  title: string;
  narration: string;
  highlightDeg?: number;
  showCircleFraction?: boolean;
  highlightPartA?: boolean;
  highlightPartB?: boolean;
  highlightTotal?: boolean;
  revealSymmetryLines?: boolean;
  showProperties?: boolean;
  focusFoldLineId?: string;
}

export type G4Unit7SprintProblem =
  | {
      kind: 'protractor-measure';
      id: string;
      tab: 'protractor';
      deg: number;
      prompt: string;
      answer: number;
      classification: AngleClass;
      explanation: string;
    }
  | {
      kind: 'protractor-classify';
      id: string;
      tab: 'protractor';
      deg: number;
      prompt: string;
      choices: ['acute', 'right', 'obtuse', 'straight'];
      answer: 'acute' | 'right' | 'obtuse' | 'straight';
      explanation: string;
    }
  | {
      kind: 'angle-sum';
      id: string;
      tab: 'angle-sums';
      partA: number;
      partB: number;
      total: number;
      unknown: AngleSumUnknown;
      context: AngleSumContext;
      prompt: string;
      answer: number;
      explanation: string;
    }
  | {
      kind: 'shape-symmetry';
      id: string;
      tab: 'shapes-symmetry';
      shapeId: ShapeId;
      shapeName: string;
      prompt: string;
      answer: number;
      explanation: string;
    };

export const PROTRACTOR_PRESETS = [30, 45, 60, 90, 120, 135, 180] as const;

export const ANGLE_SUM_PRESETS: Array<{ partA: number; partB: number; context: AngleSumContext; label: string }> = [
  { partA: 35, partB: 55, context: 'right-90', label: '35° + 55° = 90°' },
  { partA: 65, partB: 115, context: 'straight-180', label: '65° + 115° = 180°' },
  { partA: 40, partB: 75, context: 'custom', label: '40° + 75° = 115°' },
  { partA: 25, partB: 65, context: 'right-90', label: '25° + 65° = 90°' },
  { partA: 130, partB: 50, context: 'straight-180', label: '130° + 50° = 180°' },
];

export function clampDegree(raw: number, min = 0, max = 360): number {
  if (!Number.isFinite(raw)) return min;
  return Math.max(min, Math.min(max, Math.round(raw)));
}

export function classifyAngle(deg: number): AngleClass {
  const d = clampDegree(deg, 0, 360);
  if (d === 0) return 'zero';
  if (d < 90) return 'acute';
  if (d === 90) return 'right';
  if (d < 180) return 'obtuse';
  if (d === 180) return 'straight';
  if (d < 360) return 'reflex';
  return 'full';
}

export function angleClassDisplayLabel(cls: AngleClass): string {
  switch (cls) {
    case 'zero':
      return 'Zero Angle (0°)';
    case 'acute':
      return 'Acute (< 90°)';
    case 'right':
      return 'Right (= 90°)';
    case 'obtuse':
      return 'Obtuse (91°–179°)';
    case 'straight':
      return 'Straight (= 180°)';
    case 'reflex':
      return 'Reflex (181°–359°)';
    case 'full':
      return 'Full Circle (= 360°)';
  }
}

export function circleTurnFraction(deg: number): { num: number; den: number; rawNum: number; rawDen: 360 } {
  const d = clampDegree(deg, 0, 360);
  if (d === 0) return { num: 0, den: 1, rawNum: 0, rawDen: 360 };
  const g = gcd(d, 360);
  return { num: d / g, den: 360 / g, rawNum: d, rawDen: 360 };
}

export function circleTurnLabel(deg: number): string {
  const d = clampDegree(deg, 0, 360);
  const { num, den, rawNum, rawDen } = circleTurnFraction(d);
  if (d === 0) return '0° = 0/360 = 0 turns';
  if (d === 360) return '360° = 360/360 = 1 full turn';
  return `${d}° = ${rawNum}/${rawDen} = ${num}/${den} turn`;
}

export function getAngleMeasureFeedback(actualDeg: number, guessDeg: number): AngleMeasureFeedback {
  if (!Number.isInteger(guessDeg) || guessDeg < 0 || guessDeg > 180) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Enter a whole-number angle measure from 0° to 180°.',
    };
  }
  const actual = clampDegree(actualDeg, 0, 180);
  if (guessDeg === actual) {
    const cls = classifyAngle(actual);
    return {
      ok: true,
      kind: 'correct',
      message: `Exact! The ray points to ${actual}°, which is ${withIndefiniteArticle(cls)} ${cls} angle (${circleTurnLabel(actual)}).`,
    };
  }
  if (guessDeg === 180 - actual && actual !== 90) {
    const cls = classifyAngle(actual);
    const comparePhrase =
      actual < 90 ? 'smaller than a 90° right corner' : 'wider than a 90° right corner';
    return {
      ok: false,
      kind: 'opposite-scale-trap',
      message: `Watch out — you read the opposite protractor scale! Look at the angle opening: since this angle is ${cls} (${comparePhrase}), follow the scale starting at 0° on the right ray instead of ${guessDeg}°!`,
    };
  }
  const actualCls = classifyAngle(actual);
  const benchmarkHint =
    actual < 90
      ? 'This opening is narrower than a 90° square corner, so follow the scale starting at 0° on the right ray.'
      : actual === 90
        ? 'Look straight up from the vertex — a square corner measures 90°.'
        : 'This opening is wider than a 90° square corner, so read past 90° from the 0° right ray.';
  return {
    ok: false,
    kind: 'wrong',
    message: `Not quite — ${guessDeg}° does not match the shaded opening. ${benchmarkHint} (Actual angle is ${actualCls}.)`,
  };
}

export function solveAngleSum(input: {
  partA: number;
  partB: number;
  unknown?: AngleSumUnknown;
  context?: AngleSumContext;
}): AngleSumProblem {
  const safeA = clampDegree(input.partA, 5, 175);
  let safeB = clampDegree(input.partB, 5, 175);
  let context: AngleSumContext = input.context ?? 'custom';

  if (context === 'right-90') {
    const clampedA = Math.min(85, Math.max(5, safeA));
    safeB = 90 - clampedA;
    const total = 90;
    const unknown = input.unknown ?? 'partB';
    const missingValue = unknown === 'total' ? total : unknown === 'partA' ? clampedA : safeB;
    return {
      partA: clampedA,
      partB: safeB,
      total,
      unknown,
      context,
      missingValue,
      equationLabel:
        unknown === 'total'
          ? `${clampedA}° + ${safeB}° = ?°`
          : unknown === 'partA'
            ? `?° + ${safeB}° = ${total}°`
            : `${clampedA}° + ?° = ${total}°`,
      contextLabel: 'Complementary Pair (Right Angle = 90°)',
    };
  }

  if (context === 'straight-180') {
    const clampedA = Math.min(170, Math.max(10, safeA));
    safeB = 180 - clampedA;
    const total = 180;
    const unknown = input.unknown ?? 'partB';
    const missingValue = unknown === 'total' ? total : unknown === 'partA' ? clampedA : safeB;
    return {
      partA: clampedA,
      partB: safeB,
      total,
      unknown,
      context,
      missingValue,
      equationLabel:
        unknown === 'total'
          ? `${clampedA}° + ${safeB}° = ?°`
          : unknown === 'partA'
            ? `?° + ${safeB}° = ${total}°`
            : `${clampedA}° + ?° = ${total}°`,
      contextLabel: 'Supplementary Pair (Straight Line = 180°)',
    };
  }

  // custom
  if (safeA + safeB > 180) {
    safeB = Math.max(5, 180 - safeA);
  }
  const total = safeA + safeB;
  if (total === 90) context = 'right-90';
  else if (total === 180) context = 'straight-180';

  const unknown = input.unknown ?? 'partB';
  const missingValue = unknown === 'total' ? total : unknown === 'partA' ? safeA : safeB;

  return {
    partA: safeA,
    partB: safeB,
    total,
    unknown,
    context,
    missingValue,
    equationLabel:
      unknown === 'total'
        ? `${safeA}° + ${safeB}° = ?°`
        : unknown === 'partA'
          ? `?° + ${safeB}° = ${total}°`
          : `${safeA}° + ?° = ${total}°`,
    contextLabel:
      context === 'right-90'
        ? 'Complementary Pair (Right Angle = 90°)'
        : context === 'straight-180'
          ? 'Supplementary Pair (Straight Line = 180°)'
          : `Adjacent Angles (Total = ${total}°)` ,
  };
}

export function getAngleSumFeedback(params: {
  total: number;
  known: number;
  expected: number;
  guess: number;
  unknown: AngleSumUnknown;
}): AngleSumFeedback {
  const { total, known, expected, guess, unknown } = params;
  if (!Number.isInteger(guess) || guess <= 0 || guess > 360) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Enter a whole-number angle measure greater than 0°.',
    };
  }
  if (guess === expected) {
    return {
      ok: true,
      kind: 'correct',
      message:
        unknown === 'total'
          ? `Great addition! ${known}° + ${expected - known}° = ${expected}° total.`
          : `Spot on! ${total}° − ${known}° = ${expected}°. Checking: ${known}° + ${expected}° = ${total}°.`,
    };
  }
  if (unknown !== 'total' && guess === total + known) {
    return {
      ok: false,
      kind: 'added-instead-of-subtracted',
      message: `You added the two angles instead of subtracting! Since the whole angle is ${total}° and one part is ${known}°, subtract ${total}° − ${known}° to find the missing part.`,
    };
  }
  if (unknown === 'total') {
    const other = total - known;
    return {
      ok: false,
      kind: 'wrong',
      message: `Not quite. Add the two adjacent parts together: ${known}° + ${other}°.`,
    };
  }
  return {
    ok: false,
    kind: 'wrong',
    message: `Not quite. Since the parts together make ${total}° and one part is ${known}°, subtract ${total}° − ${known}° to find the missing part.`,
  };
}

// Shapes & Symmetry Catalog (coordinates in a clean 240×180 SVG viewBox)
export const G4_SHAPES: readonly G4ShapeSpec[] = [
  {
    id: 'equilateral-triangle',
    name: 'Equilateral Triangle',
    category: 'triangle',
    vertices: [
      { x: 120, y: 24 },
      { x: 48, y: 148 },
      { x: 192, y: 148 },
    ],
    parallelPairs: 0,
    parallelEdges: [],
    perpendicularCount: 0,
    rightAngleVertices: [],
    equalSides: [
      { edgeIndex: 0, ticks: 1 },
      { edgeIndex: 1, ticks: 1 },
      { edgeIndex: 2, ticks: 1 },
    ],
    sideType: '3 equal sides',
    angleTypes: '3 acute angles (60° each)',
    symmetryCount: 3,
    foldLines: [
      {
        id: 'eq-1',
        x1: 120,
        y1: 14,
        x2: 120,
        y2: 160,
        label: 'Top vertex to bottom midpoint',
        isSymmetry: true,
        reason: 'Matches left and right halves exactly!',
      },
      {
        id: 'eq-2',
        x1: 40,
        y1: 152,
        x2: 164,
        y2: 81,
        label: 'Bottom-left vertex to right midpoint',
        isSymmetry: true,
        reason: 'Both sides of this altitude mirror each other perfectly!',
      },
      {
        id: 'eq-3',
        x1: 200,
        y1: 152,
        x2: 76,
        y2: 81,
        label: 'Bottom-right vertex to left midpoint',
        isSymmetry: true,
        reason: 'Every vertex-to-midpoint fold creates two congruent right triangles!',
      },
    ],
    summary: 'All 3 sides and all 3 acute angles are equal, giving 3 lines of symmetry.',
  },
  {
    id: 'isosceles-triangle',
    name: 'Isosceles Triangle',
    category: 'triangle',
    vertices: [
      { x: 120, y: 20 },
      { x: 64, y: 154 },
      { x: 176, y: 154 },
    ],
    parallelPairs: 0,
    parallelEdges: [],
    perpendicularCount: 0,
    rightAngleVertices: [],
    equalSides: [
      { edgeIndex: 0, ticks: 1 },
      { edgeIndex: 2, ticks: 1 },
    ],
    sideType: '2 equal sides',
    angleTypes: '3 acute angles (2 equal base angles)',
    symmetryCount: 1,
    foldLines: [
      {
        id: 'iso-v',
        x1: 120,
        y1: 12,
        x2: 120,
        y2: 164,
        label: 'Vertical fold through top vertex',
        isSymmetry: true,
        reason: 'The two equal legs and two equal base angles fold right onto each other!',
      },
      {
        id: 'iso-h',
        x1: 48,
        y1: 96,
        x2: 192,
        y2: 96,
        label: 'Horizontal fold across middle',
        isSymmetry: false,
        reason: 'Not a symmetry line — the pointed top half does not match the wide bottom half.',
      },
    ],
    summary: '2 equal sides and 2 equal base angles give exactly 1 vertical line of symmetry.',
  },
  {
    id: 'scalene-triangle',
    name: 'Scalene Triangle',
    category: 'triangle',
    vertices: [
      { x: 56, y: 40 },
      { x: 38, y: 148 },
      { x: 202, y: 148 },
    ],
    parallelPairs: 0,
    parallelEdges: [],
    perpendicularCount: 0,
    rightAngleVertices: [],
    equalSides: [],
    sideType: '0 equal sides (all 3 different)',
    angleTypes: '1 obtuse angle & 2 acute angles',
    symmetryCount: 0,
    foldLines: [
      {
        id: 'sca-v',
        x1: 120,
        y1: 24,
        x2: 120,
        y2: 160,
        label: 'Vertical fold',
        isSymmetry: false,
        reason: 'No match! Because all 3 sides have different lengths, neither half mirrors the other.',
      },
      {
        id: 'sca-m',
        x1: 56,
        y1: 40,
        x2: 120,
        y2: 148,
        label: 'Top vertex to base midpoint',
        isSymmetry: false,
        reason: 'The left side is much shorter than the right side, so the halves do not align.',
      },
    ],
    summary: 'With 3 different side lengths, a scalene triangle has 0 lines of symmetry.',
  },
  {
    id: 'right-triangle',
    name: 'Right Triangle',
    category: 'triangle',
    vertices: [
      { x: 56, y: 32 },
      { x: 56, y: 150 },
      { x: 196, y: 150 },
    ],
    parallelPairs: 0,
    parallelEdges: [],
    perpendicularCount: 1,
    rightAngleVertices: [1],
    equalSides: [],
    sideType: '0 equal sides (scalene right triangle)',
    angleTypes: '1 right angle (90°) & 2 acute angles',
    symmetryCount: 0,
    foldLines: [
      {
        id: 'rt-1',
        x1: 56,
        y1: 150,
        x2: 132,
        y2: 86,
        label: 'Fold from right angle corner',
        isSymmetry: false,
        reason: 'Because the two legs have different lengths, folding from the 90° corner leaves an overhang.',
      },
      {
        id: 'rt-2',
        x1: 118,
        y1: 22,
        x2: 118,
        y2: 160,
        label: 'Vertical middle fold',
        isSymmetry: false,
        reason: 'The tall 90° corner on the left does not match the pointed acute corner on the right.',
      },
    ],
    summary: 'Contains 1 pair of perpendicular sides making a 90° right angle. This scalene right triangle has 0 lines of symmetry.',
  },
  {
    id: 'square',
    name: 'Square',
    category: 'quadrilateral',
    vertices: [
      { x: 60, y: 30 },
      { x: 180, y: 30 },
      { x: 180, y: 150 },
      { x: 60, y: 150 },
    ],
    parallelPairs: 2,
    parallelEdges: [
      { edgeIndex: 0, group: 1 },
      { edgeIndex: 2, group: 1 },
      { edgeIndex: 1, group: 2 },
      { edgeIndex: 3, group: 2 },
    ],
    perpendicularCount: 4,
    rightAngleVertices: [0, 1, 2, 3],
    equalSides: [
      { edgeIndex: 0, ticks: 1 },
      { edgeIndex: 1, ticks: 1 },
      { edgeIndex: 2, ticks: 1 },
      { edgeIndex: 3, ticks: 1 },
    ],
    sideType: '4 equal sides; 2 pairs of parallel sides',
    angleTypes: '4 right angles (90° each)',
    symmetryCount: 4,
    foldLines: [
      {
        id: 'sq-v',
        x1: 120,
        y1: 18,
        x2: 120,
        y2: 162,
        label: 'Vertical midline',
        isSymmetry: true,
        reason: 'Left and right halves match completely!',
      },
      {
        id: 'sq-h',
        x1: 48,
        y1: 90,
        x2: 192,
        y2: 90,
        label: 'Horizontal midline',
        isSymmetry: true,
        reason: 'Top and bottom halves match completely!',
      },
      {
        id: 'sq-d1',
        x1: 50,
        y1: 20,
        x2: 190,
        y2: 160,
        label: 'Diagonal 1',
        isSymmetry: true,
        reason: 'Because all 4 sides are equal, folding along a diagonal matches both triangles!',
      },
      {
        id: 'sq-d2',
        x1: 190,
        y1: 20,
        x2: 50,
        y2: 160,
        label: 'Diagonal 2',
        isSymmetry: true,
        reason: 'Both diagonals are symmetry lines on a square!',
      },
    ],
    summary: '4 equal sides, 4 right angles, 2 pairs of parallel sides, and 4 lines of symmetry.',
  },
  {
    id: 'rectangle',
    name: 'Rectangle',
    category: 'quadrilateral',
    vertices: [
      { x: 40, y: 42 },
      { x: 200, y: 42 },
      { x: 200, y: 138 },
      { x: 40, y: 138 },
    ],
    parallelPairs: 2,
    parallelEdges: [
      { edgeIndex: 0, group: 1 },
      { edgeIndex: 2, group: 1 },
      { edgeIndex: 1, group: 2 },
      { edgeIndex: 3, group: 2 },
    ],
    perpendicularCount: 4,
    rightAngleVertices: [0, 1, 2, 3],
    equalSides: [
      { edgeIndex: 0, ticks: 1 },
      { edgeIndex: 2, ticks: 1 },
      { edgeIndex: 1, ticks: 2 },
      { edgeIndex: 3, ticks: 2 },
    ],
    sideType: '2 pairs of equal opposite sides; 2 parallel pairs',
    angleTypes: '4 right angles (90° each)',
    symmetryCount: 2,
    foldLines: [
      {
        id: 'rec-v',
        x1: 120,
        y1: 28,
        x2: 120,
        y2: 152,
        label: 'Vertical midline',
        isSymmetry: true,
        reason: 'Left and right halves align edge-to-edge!',
      },
      {
        id: 'rec-h',
        x1: 26,
        y1: 90,
        x2: 214,
        y2: 90,
        label: 'Horizontal midline',
        isSymmetry: true,
        reason: 'Top and bottom halves align edge-to-edge!',
      },
      {
        id: 'rec-d1',
        x1: 32,
        y1: 37,
        x2: 208,
        y2: 143,
        label: 'Diagonal 1',
        isSymmetry: false,
        reason: 'Watch out! A non-square rectangle diagonal is NOT a symmetry line — the corners stick out past the edges when folded!',
      },
      {
        id: 'rec-d2',
        x1: 208,
        y1: 37,
        x2: 32,
        y2: 143,
        label: 'Diagonal 2',
        isSymmetry: false,
        reason: 'Not a symmetry line! Because the long and short sides differ, the folded corners do not meet.',
      },
    ],
    summary: '4 right angles and 2 pairs of parallel sides, with exactly 2 midline symmetries (diagonals do NOT fold evenly).',
  },
  {
    id: 'rhombus',
    name: 'Rhombus',
    category: 'quadrilateral',
    vertices: [
      { x: 120, y: 24 },
      { x: 204, y: 90 },
      { x: 120, y: 156 },
      { x: 36, y: 90 },
    ],
    parallelPairs: 2,
    parallelEdges: [
      { edgeIndex: 0, group: 1 },
      { edgeIndex: 2, group: 1 },
      { edgeIndex: 1, group: 2 },
      { edgeIndex: 3, group: 2 },
    ],
    perpendicularCount: 0,
    rightAngleVertices: [],
    equalSides: [
      { edgeIndex: 0, ticks: 1 },
      { edgeIndex: 1, ticks: 1 },
      { edgeIndex: 2, ticks: 1 },
      { edgeIndex: 3, ticks: 1 },
    ],
    sideType: '4 equal sides; 2 pairs of parallel sides',
    angleTypes: '2 acute & 2 obtuse opposite angles',
    symmetryCount: 2,
    foldLines: [
      {
        id: 'rh-d1',
        x1: 120,
        y1: 16,
        x2: 120,
        y2: 164,
        label: 'Vertical diagonal',
        isSymmetry: true,
        reason: 'Diagonal 1 folds the left and right congruent triangles right on top of each other!',
      },
      {
        id: 'rh-d2',
        x1: 26,
        y1: 90,
        x2: 214,
        y2: 90,
        label: 'Horizontal diagonal',
        isSymmetry: true,
        reason: 'Diagonal 2 folds the top and bottom congruent triangles together!',
      },
      {
        id: 'rh-m1',
        x1: 72,
        y1: 52,
        x2: 168,
        y2: 128,
        label: 'Opposite-side midline 1',
        isSymmetry: false,
        reason: 'Not a symmetry line! Because the corners are acute and obtuse (not 90°), folding across slanted side midpoints misses the vertices.',
      },
      {
        id: 'rh-m2',
        x1: 168,
        y1: 52,
        x2: 72,
        y2: 128,
        label: 'Opposite-side midline 2',
        isSymmetry: false,
        reason: 'Not a symmetry line! A non-square rhombus only folds symmetrically along its 2 diagonals.',
      },
    ],
    summary: '4 equal sides and 2 parallel pairs. A non-square rhombus has 2 lines of symmetry — its 2 diagonals!',
  },
  {
    id: 'parallelogram',
    name: 'Parallelogram',
    category: 'quadrilateral',
    vertices: [
      { x: 64, y: 44 },
      { x: 204, y: 44 },
      { x: 176, y: 138 },
      { x: 36, y: 138 },
    ],
    parallelPairs: 2,
    parallelEdges: [
      { edgeIndex: 0, group: 1 },
      { edgeIndex: 2, group: 1 },
      { edgeIndex: 1, group: 2 },
      { edgeIndex: 3, group: 2 },
    ],
    perpendicularCount: 0,
    rightAngleVertices: [],
    equalSides: [
      { edgeIndex: 0, ticks: 1 },
      { edgeIndex: 2, ticks: 1 },
      { edgeIndex: 1, ticks: 2 },
      { edgeIndex: 3, ticks: 2 },
    ],
    sideType: '2 pairs of equal opposite sides; 2 parallel pairs',
    angleTypes: '2 acute & 2 obtuse opposite angles',
    symmetryCount: 0,
    foldLines: [
      {
        id: 'par-v',
        x1: 120,
        y1: 30,
        x2: 120,
        y2: 152,
        label: 'Vertical fold',
        isSymmetry: false,
        reason: 'The parallelogram slants to the right side, so a vertical fold leaves corners sticking out.',
      },
      {
        id: 'par-h',
        x1: 28,
        y1: 91,
        x2: 212,
        y2: 91,
        label: 'Horizontal fold',
        isSymmetry: false,
        reason: 'The top edge is shifted right compared to the bottom edge, so they do not align.',
      },
      {
        id: 'par-d1',
        x1: 58,
        y1: 38,
        x2: 182,
        y2: 144,
        label: 'Diagonal',
        isSymmetry: false,
        reason: 'The two triangles are congruent by rotation, NOT reflection — folding along a diagonal does not line up the corners!',
      },
    ],
    summary: '2 pairs of parallel sides and equal opposite sides, but this slanted parallelogram has 0 lines of symmetry.',
  },
  {
    id: 'trapezoid',
    name: 'Isosceles Trapezoid',
    category: 'quadrilateral',
    vertices: [
      { x: 76, y: 40 },
      { x: 164, y: 40 },
      { x: 204, y: 140 },
      { x: 36, y: 140 },
    ],
    parallelPairs: 1,
    parallelEdges: [
      { edgeIndex: 0, group: 1 },
      { edgeIndex: 2, group: 1 },
    ],
    perpendicularCount: 0,
    rightAngleVertices: [],
    equalSides: [
      { edgeIndex: 1, ticks: 1 },
      { edgeIndex: 3, ticks: 1 },
    ],
    sideType: 'Exactly 1 pair of parallel sides; 2 equal slanted legs',
    angleTypes: '2 obtuse top angles & 2 acute bottom angles',
    symmetryCount: 1,
    foldLines: [
      {
        id: 'trap-v',
        x1: 120,
        y1: 26,
        x2: 120,
        y2: 154,
        label: 'Vertical midline',
        isSymmetry: true,
        reason: 'In an isosceles trapezoid, the vertical fold matches both slanted legs and base angles!',
      },
      {
        id: 'trap-h',
        x1: 28,
        y1: 90,
        x2: 212,
        y2: 90,
        label: 'Horizontal midline',
        isSymmetry: false,
        reason: 'The top parallel base is shorter than the bottom base, so they cannot match.',
      },
      {
        id: 'trap-d',
        x1: 70,
        y1: 35,
        x2: 208,
        y2: 145,
        label: 'Diagonal',
        isSymmetry: false,
        reason: 'Folding along a diagonal does not line up the short top base with the long bottom base.',
      },
    ],
    summary: 'Has exactly 1 pair of parallel sides. Because both slanted legs match, this isosceles trapezoid has 1 vertical line of symmetry.',
  },
  {
    id: 'regular-hexagon',
    name: 'Regular Hexagon',
    category: 'hexagon',
    vertices: [
      { x: 120, y: 22 },
      { x: 179, y: 56 },
      { x: 179, y: 124 },
      { x: 120, y: 158 },
      { x: 61, y: 124 },
      { x: 61, y: 56 },
    ],
    parallelPairs: 3,
    parallelEdges: [
      { edgeIndex: 0, group: 1 },
      { edgeIndex: 3, group: 1 },
      { edgeIndex: 1, group: 2 },
      { edgeIndex: 4, group: 2 },
      { edgeIndex: 2, group: 1 },
      { edgeIndex: 5, group: 1 },
    ],
    perpendicularCount: 0,
    rightAngleVertices: [],
    equalSides: [
      { edgeIndex: 0, ticks: 1 },
      { edgeIndex: 1, ticks: 1 },
      { edgeIndex: 2, ticks: 1 },
      { edgeIndex: 3, ticks: 1 },
      { edgeIndex: 4, ticks: 1 },
      { edgeIndex: 5, ticks: 1 },
    ],
    sideType: '6 equal sides; 3 pairs of opposite parallel sides',
    angleTypes: '6 equal obtuse angles (120° each)',
    symmetryCount: 6,
    foldLines: [
      {
        id: 'hex-1',
        x1: 120,
        y1: 14,
        x2: 120,
        y2: 166,
        label: 'Vertical vertex-to-vertex',
        isSymmetry: true,
        reason: 'Opposite vertices align and both halves mirror perfectly!',
      },
      {
        id: 'hex-2',
        x1: 54,
        y1: 52,
        x2: 186,
        y2: 128,
        label: 'Diagonal vertex-to-vertex (1)',
        isSymmetry: true,
        reason: 'Vertex-to-vertex diagonals divide a regular hexagon into 2 congruent halves.',
      },
      {
        id: 'hex-3',
        x1: 186,
        y1: 52,
        x2: 54,
        y2: 128,
        label: 'Diagonal vertex-to-vertex (2)',
        isSymmetry: true,
        reason: 'All 3 vertex-to-vertex diagonals are symmetry lines!',
      },
      {
        id: 'hex-4',
        x1: 48,
        y1: 90,
        x2: 192,
        y2: 90,
        label: 'Horizontal side-to-side',
        isSymmetry: true,
        reason: 'Connecting midpoints of opposite vertical edges also mirrors both halves!',
      },
      {
        id: 'hex-5',
        x1: 84,
        y1: 28,
        x2: 156,
        y2: 152,
        label: 'Slanted side-to-side (1)',
        isSymmetry: true,
        reason: 'Midpoint-to-midpoint fold across opposite parallel edges!',
      },
      {
        id: 'hex-6',
        x1: 156,
        y1: 28,
        x2: 84,
        y2: 152,
        label: 'Slanted side-to-side (2)',
        isSymmetry: true,
        reason: '3 vertex folds + 3 side-midpoint folds = 6 lines of symmetry total!',
      },
    ],
    summary: '6 equal sides, 6 equal obtuse angles (120°), 3 pairs of parallel sides, and 6 lines of symmetry.',
  },
];

export function getShapeById(id: string | undefined): G4ShapeSpec {
  return G4_SHAPES.find((s) => s.id === id) ?? G4_SHAPES[0];
}

export function getShapeSymmetryFeedback(shapeId: ShapeId, guessCount: number): ShapeSymmetryFeedback {
  const shape = getShapeById(shapeId);
  if (!Number.isInteger(guessCount) || guessCount < 0 || guessCount > 12) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Enter a whole number of lines of symmetry (0 or more).',
    };
  }
  if (guessCount === shape.symmetryCount) {
    return {
      ok: true,
      kind: 'correct',
      message: `Correct! ${withIndefiniteArticle(shape.name, true)} ${shape.name} has ${shape.symmetryCount} ${shape.symmetryCount === 1 ? 'line' : 'lines'} of symmetry. ${shape.summary}`,
    };
  }
  if (shape.id === 'rectangle' && guessCount === 4) {
    return {
      ok: false,
      kind: 'rectangle-diagonal-trap',
      message: `Watch out for the rectangle diagonal trap! A non-square rectangle folds evenly across its horizontal and vertical midlines — its diagonals do NOT fold corners onto corners.`,
    };
  }
  if (shape.id === 'parallelogram' && (guessCount === 2 || guessCount === 1 || guessCount === 4)) {
    return {
      ok: false,
      kind: 'parallelogram-trap',
      message: `Careful! Even though opposite sides of a slanted parallelogram match, folding along midlines or diagonals leaves corners sticking out — test the fold lines to check how many align!`,
    };
  }
  if (shape.id === 'rhombus' && guessCount !== 2) {
    return {
      ok: false,
      kind: 'rhombus-trap',
      message: `Look closely at the rhombus! Test folding across its diagonals versus its side midlines to count which folds align both halves perfectly.`,
    };
  }
  return {
    ok: false,
    kind: 'wrong',
    message: `Not quite — ${guessCount} does not match the fold lines for ${withIndefiniteArticle(shape.name)} ${shape.name}. Test folding along midlines and diagonals to count which folds align corner-to-corner.`,
  };
}

export function buildProtractorDemoSteps(deg: number): AnglesShapesDemoStep[] {
  const safeDeg = clampDegree(deg, 0, 180);
  const cls = classifyAngle(safeDeg);
  const turn = circleTurnLabel(safeDeg);
  const opposite = 180 - safeDeg;

  return [
    {
      stepNumber: 1,
      title: 'Step 1: Line Up the Vertex & 0° Ray',
      narration:
        'Place the protractor center dot right on the vertex and line up the bottom ray with 0° on the inner scale (on the right).',
      highlightDeg: 0,
      showCircleFraction: false,
    },
    {
      stepNumber: 2,
      title: 'Step 2: Compare to a 90° Right Corner',
      narration:
        safeDeg < 90
          ? `The opening is narrower than a 90° right corner, so the angle must be acute (less than 90°).`
          : safeDeg === 90
            ? 'The top ray points straight up, forming a 90° square right corner!'
            : safeDeg < 180
              ? 'The opening is wider than a 90° right corner, so the angle must be obtuse (between 90° and 180°).'
              : 'Both rays form a flat line across the bottom — a 180° straight angle!',
      highlightDeg: safeDeg,
      showCircleFraction: false,
    },
    {
      stepNumber: 3,
      title: `Step 3: Read the Matching Scale (${safeDeg}°)`,
      narration:
        safeDeg === 90
          ? `Both outer and inner scales meet at 90°! This is a ${angleClassDisplayLabel(cls)}.`
          : `Follow the scale that started at 0° on the right ray up to ${safeDeg}° — do NOT accidentally read ${opposite}° on the opposite scale! This angle is ${cls}.`,
      highlightDeg: safeDeg,
      showCircleFraction: false,
    },
    {
      stepNumber: 4,
      title: `Step 4: Connect to a 360° Circle Turn`,
      narration: `A full circle is 360° (360 one-degree turns). So ${turn}.`,
      highlightDeg: safeDeg,
      showCircleFraction: true,
    },
  ];
}

export function buildAngleSumDemoSteps(input: {
  partA: number;
  partB: number;
  context: AngleSumContext;
  unknown?: AngleSumUnknown;
}): AnglesShapesDemoStep[] {
  const solved = solveAngleSum(input);
  const { partA, partB, total, unknown } = solved;
  const known = unknown === 'partA' ? partB : partA;

  return [
    {
      stepNumber: 1,
      title: 'Step 1: Spot the Two Non-Overlapping Parts',
      narration: `Two adjacent angles share a vertex and a middle ray without overlapping. Part A (amber) and Part B (indigo) combine to make the whole angle!`,
      highlightPartA: true,
      highlightPartB: false,
      highlightTotal: false,
    },
    {
      stepNumber: 2,
      title: 'Step 2: Identify the Known Whole or Benchmark',
      narration:
        solved.context === 'right-90'
          ? 'The square corner symbol tells us the whole angle is a 90° right angle.'
          : solved.context === 'straight-180'
            ? 'The flat bottom line tells us the whole angle is a 180° straight angle.'
            : `Look at the outer green arc: the whole combined angle measures ${total}°.`,
      highlightPartA: true,
      highlightPartB: true,
      highlightTotal: true,
    },
    {
      stepNumber: 3,
      title: unknown === 'total' ? 'Step 3: Add the Two Parts' : 'Step 3: Subtract the Known Part from the Whole',
      narration:
        unknown === 'total'
          ? `Add both parts together: ${partA}° + ${partB}° = ${total}°.`
          : `Because one part is ${known}° and the whole is ${total}°, subtract: ${total}° − ${known}° = ${solved.missingValue}°!`,
      highlightPartA: true,
      highlightPartB: true,
      highlightTotal: true,
    },
    {
      stepNumber: 4,
      title: 'Step 4: Double-Check by Adding Back',
      narration: `Check: ${partA}° + ${partB}° = ${total}°. The parts always add back to the whole angle!`,
      highlightPartA: true,
      highlightPartB: true,
      highlightTotal: true,
    },
  ];
}

export function buildShapesDemoSteps(shapeId: ShapeId): AnglesShapesDemoStep[] {
  const shape = getShapeById(shapeId);
  const firstTrueLine = shape.foldLines.find((f) => f.isSymmetry);
  const firstFalseLine = shape.foldLines.find((f) => !f.isSymmetry);

  return [
    {
      stepNumber: 1,
      title: `Step 1: Inspect Sides & Parallel Pairs (${shape.name})`,
      narration: `${shape.name}: ${shape.sideType}. Look for matching tick marks on equal sides and matching chevron arrows on parallel sides (${shape.parallelPairs} parallel ${shape.parallelPairs === 1 ? 'pair' : 'pairs'}).`,
      showProperties: true,
      revealSymmetryLines: false,
    },
    {
      stepNumber: 2,
      title: 'Step 2: Check Angles & Perpendicular Corners',
      narration: `Angles: ${shape.angleTypes}. ${
        shape.perpendicularCount > 0
          ? `Look for the square markers showing ${shape.perpendicularCount} perpendicular 90° right ${shape.perpendicularCount === 1 ? 'angle' : 'angles'}.`
          : 'There are no 90° square corners (0 perpendicular pairs).'
      }`,
      showProperties: true,
      revealSymmetryLines: false,
    },
    {
      stepNumber: 3,
      title: 'Step 3: Test a Fold Line',
      narration: firstTrueLine
        ? `Folding along "${firstTrueLine.label}" places every corner and edge directly onto its twin! ${
            firstFalseLine ? `Watch out: "${firstFalseLine.label}" does NOT match.` : ''
          }`
        : `Try folding along "${firstFalseLine?.label ?? 'a midline'}". ${firstFalseLine?.reason ?? 'The two halves do not match!'}`,
      showProperties: true,
      revealSymmetryLines: true,
      focusFoldLineId: firstTrueLine?.id ?? firstFalseLine?.id,
    },
    {
      stepNumber: 4,
      title: `Step 4: Count All Lines of Symmetry (${shape.symmetryCount})`,
      narration: `Total lines of symmetry for ${shape.name}: ${shape.symmetryCount}. ${shape.summary}`,
      showProperties: true,
      revealSymmetryLines: true,
    },
  ];
}

function pick<T>(arr: readonly T[], rng: () => number): T {
  const idx = Math.floor(rng() * arr.length) % arr.length;
  return arr[idx < 0 ? 0 : idx];
}

const SPRINT_PROTRACTOR_ANGLES = [20, 25, 30, 35, 40, 45, 50, 60, 65, 70, 75, 80, 90, 100, 110, 115, 120, 130, 135, 140, 150, 160];
const SPRINT_CLASSIFY_ANGLES = [25, 35, 45, 75, 90, 105, 120, 135, 160, 180];

export function getG4Unit7SprintKey(p: G4Unit7SprintProblem): string {
  if (p.kind === 'protractor-measure') return `pm-${p.deg}`;
  if (p.kind === 'protractor-classify') return `pc-${p.deg}`;
  if (p.kind === 'angle-sum') return `as-${p.partA}-${p.partB}-${p.unknown}`;
  return `ss-${p.shapeId}`;
}

function generateG4Unit7SprintCandidate(
  tab: G4Unit7Tab | undefined,
  rng: () => number
): G4Unit7SprintProblem {
  const chosenTab: G4Unit7Tab = tab ?? pick(['protractor', 'angle-sums', 'shapes-symmetry'] as const, rng);
  const idSuffix = Math.floor(rng() * 1_000_000).toString(36);

  if (chosenTab === 'protractor') {
    if (rng() < 0.65) {
      const deg = pick(SPRINT_PROTRACTOR_ANGLES, rng);
      const cls = classifyAngle(deg);
      return {
        kind: 'protractor-measure',
        id: `pm-${deg}-${idSuffix}`,
        tab: 'protractor',
        deg,
        prompt: 'Measure the angle shown on the protractor (in degrees).',
        answer: deg,
        classification: cls,
        explanation: `${deg}° is ${cls} (${circleTurnLabel(deg)}).`,
      };
    }
    const deg = pick(SPRINT_CLASSIFY_ANGLES, rng);
    const cls = classifyAngle(deg) as 'acute' | 'right' | 'obtuse' | 'straight';
    return {
      kind: 'protractor-classify',
      id: `pc-${deg}-${idSuffix}`,
      tab: 'protractor',
      deg,
      prompt: `Classify this ${deg}° angle: acute, right, obtuse, or straight?`,
      choices: ['acute', 'right', 'obtuse', 'straight'],
      answer: cls,
      explanation:
        cls === 'right'
          ? '90° makes a square corner, so it is a right angle.'
          : cls === 'straight'
            ? '180° forms a flat straight line, so it is a straight angle.'
            : cls === 'acute'
              ? `${deg}° is greater than 0° and less than 90°, so it is acute.`
              : `${deg}° is greater than 90° and less than 180°, so it is obtuse.`,
    };
  }

  if (chosenTab === 'angle-sums') {
    const context = pick(['right-90', 'straight-180', 'custom'] as const, rng);
    let partA = 20 + Math.floor(rng() * 12) * 5;
    let partB = 20 + Math.floor(rng() * 10) * 5;
    if (context === 'right-90') {
      partA = 15 + Math.floor(rng() * 12) * 5; // 15..70
      partB = 90 - partA;
    } else if (context === 'straight-180') {
      partA = 25 + Math.floor(rng() * 24) * 5; // 25..140
      partB = 180 - partA;
    } else {
      partA = 20 + Math.floor(rng() * 11) * 5; // 20..70
      partB = 25 + Math.floor(rng() * 12) * 5; // 25..80
    }
    const unknown = pick(['partB', 'partA', 'total'] as const, rng);
    const solved = solveAngleSum({ partA, partB, unknown, context });
    const prompt =
      solved.unknown === 'total'
        ? `Two adjacent angles measure ${solved.partA}° and ${solved.partB}°. What is the total angle?`
        : solved.context === 'right-90'
          ? `A 90° right angle is split into ${solved.unknown === 'partB' ? solved.partA : solved.partB}° and ?°. Find the missing angle.`
          : solved.context === 'straight-180'
            ? `A 180° straight angle is split into ${solved.unknown === 'partB' ? solved.partA : solved.partB}° and ?°. Find the missing angle.`
            : `Two adjacent angles combine to ${solved.total}°. One part is ${solved.unknown === 'partB' ? solved.partA : solved.partB}°. Find the missing angle.`;

    return {
      kind: 'angle-sum',
      id: `as-${solved.partA}-${solved.partB}-${solved.unknown}-${idSuffix}`,
      tab: 'angle-sums',
      partA: solved.partA,
      partB: solved.partB,
      total: solved.total,
      unknown: solved.unknown,
      context: solved.context,
      prompt,
      answer: solved.missingValue,
      explanation:
        solved.unknown === 'total'
          ? `${solved.partA}° + ${solved.partB}° = ${solved.total}°.`
          : `${solved.total}° − ${solved.unknown === 'partB' ? solved.partA : solved.partB}° = ${solved.missingValue}°.`,
    };
  }

  // shapes-symmetry
  const shape = pick(G4_SHAPES, rng);
  return {
    kind: 'shape-symmetry',
    id: `ss-${shape.id}-${idSuffix}`,
    tab: 'shapes-symmetry',
    shapeId: shape.id,
    shapeName: shape.name,
    prompt: `How many lines of symmetry does ${withIndefiniteArticle(shape.name)} ${shape.name} have?`,
    answer: shape.symmetryCount,
    explanation: shape.summary,
  };
}

export function generateG4Unit7SprintProblem(
  tab?: G4Unit7Tab,
  rng: () => number = Math.random,
  prevKey?: string
): G4Unit7SprintProblem {
  let candidate = generateG4Unit7SprintCandidate(tab, rng);
  if (!prevKey) return candidate;

  for (let attempt = 0; attempt < 20; attempt++) {
    const key = getG4Unit7SprintKey(candidate);
    if (
      candidate.id !== prevKey &&
      key !== prevKey &&
      !prevKey.startsWith(`${key}-`)
    ) {
      return candidate;
    }
    candidate = generateG4Unit7SprintCandidate(tab, rng);
  }
  return candidate;
}
