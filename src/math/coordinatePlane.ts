export interface CoordPoint {
  x: number; // 0..10
  y: number; // 0..10
  label?: string;
}

export interface ShapePreset {
  id: string;
  name: string;
  kind: 'rectangle' | 'square' | 'triangle' | 'parallelogram' | 'trapezoid';
  vertices: CoordPoint[];
  properties: string;
  missingIndex: number; // index for Guided "find missing vertex"
  missingHint: string;
}

export interface PatternPreset {
  id: string;
  label: string;
  ruleXLabel: string;
  ruleYLabel: string;
  points: CoordPoint[];
  description: string;
}

export const SHAPE_PRESETS: ShapePreset[] = [
  {
    id: 'rect',
    name: 'Rectangle',
    kind: 'rectangle',
    vertices: [
      { x: 2, y: 2, label: 'A' },
      { x: 7, y: 2, label: 'B' },
      { x: 7, y: 6, label: 'C' },
      { x: 2, y: 6, label: 'D' },
    ],
    properties: 'Opposite sides are equal and parallel (width 5, height 4). All 4 corners are right angles (90°).',
    missingIndex: 3,
    missingHint: 'Vertex D lines up vertically with A (same x = 2) and horizontally with C (same y = 6).',
  },
  {
    id: 'square',
    name: 'Square',
    kind: 'square',
    vertices: [
      { x: 3, y: 2, label: 'A' },
      { x: 7, y: 2, label: 'B' },
      { x: 7, y: 6, label: 'C' },
      { x: 3, y: 6, label: 'D' },
    ],
    properties: 'All 4 sides have length 4 units, with 4 right angles.',
    missingIndex: 2,
    missingHint: 'Vertex C lines up with B (same x = 7) and D (same y = 6).',
  },
  {
    id: 'tri',
    name: 'Right Triangle',
    kind: 'triangle',
    vertices: [
      { x: 1, y: 1, label: 'A' },
      { x: 6, y: 1, label: 'B' },
      { x: 1, y: 7, label: 'C' },
    ],
    properties: 'Forms a 90° right angle at corner A(1, 1), base 5, height 6.',
    missingIndex: 2,
    missingHint: 'To make a right angle at A(1, 1), go straight UP from A (x = 1) to y = 7.',
  },
  {
    id: 'para',
    name: 'Parallelogram',
    kind: 'parallelogram',
    vertices: [
      { x: 2, y: 2, label: 'A' },
      { x: 6, y: 2, label: 'B' },
      { x: 8, y: 6, label: 'C' },
      { x: 4, y: 6, label: 'D' },
    ],
    properties: 'Top and bottom both have length 4. The right slant goes +2 right, +4 up — so the left slant matches!',
    missingIndex: 2,
    missingHint: 'From B(6, 2), shift +2 right and +4 up (matching A → D) to reach C(8, 6).',
  },
  {
    id: 'trap',
    name: 'Trapezoid',
    kind: 'trapezoid',
    vertices: [
      { x: 1, y: 2, label: 'A' },
      { x: 9, y: 2, label: 'B' },
      { x: 7, y: 6, label: 'C' },
      { x: 3, y: 6, label: 'D' },
    ],
    properties: 'One pair of parallel sides: bottom base AB (length 8) and top base DC (length 4).',
    missingIndex: 3,
    missingHint: 'Match the symmetry of the trapezoid: C is 2 left of B, so D is 2 right of A at (3, 6).',
  },
];

export const PATTERN_PRESETS: PatternPreset[] = [
  {
    id: 'double',
    label: 'y = 2x',
    ruleXLabel: 'Start 0, +1',
    ruleYLabel: 'Start 0, +2',
    points: [
      { x: 0, y: 0 },
      { x: 1, y: 2 },
      { x: 2, y: 4 },
      { x: 3, y: 6 },
      { x: 4, y: 8 },
      { x: 5, y: 10 },
    ],
    description: 'Each step goes 1 right and 2 up — forming a steep straight line where y is always double x!',
  },
  {
    id: 'plus3',
    label: 'y = x + 3',
    ruleXLabel: 'Start 0, +1',
    ruleYLabel: 'Start 3, +1',
    points: [
      { x: 0, y: 3 },
      { x: 1, y: 4 },
      { x: 2, y: 5 },
      { x: 3, y: 6 },
      { x: 4, y: 7 },
      { x: 5, y: 8 },
    ],
    description: 'Every ordered pair has y exactly 3 more than x, starting at (0, 3).',
  },
  {
    id: 'step2-3',
    label: '+2 right, +3 up',
    ruleXLabel: 'Start 0, +2',
    ruleYLabel: 'Start 0, +3',
    points: [
      { x: 0, y: 0 },
      { x: 2, y: 3 },
      { x: 4, y: 6 },
      { x: 6, y: 9 },
    ],
    description: 'Two growing rules side-by-side: x grows by +2 while y grows by +3.',
  },
];

export function isValidPoint(x: number, y: number): boolean {
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && x <= 10 && y >= 0 && y <= 10;
}

export function formatPair(p: CoordPoint): string {
  return `(${p.x}, ${p.y})`;
}

export function getCoordinateFeedback(target: CoordPoint, guess: CoordPoint): string {
  if (guess.x === target.x && guess.y === target.y) return 'Exact spot!';
  if (target.x !== target.y && guess.x === target.y && guess.y === target.x) {
    return `Oops — you swapped x and y! Always move RIGHT first along the horizontal x-axis (${target.x}), THEN UP along the y-axis (${target.y}).`;
  }
  const dx = target.x - guess.x;
  const dy = target.y - guess.y;
  const hints: string[] = [];
  if (dx > 0) hints.push(`move ${dx} right`);
  if (dx < 0) hints.push(`move ${Math.abs(dx)} left`);
  if (dy > 0) hints.push(`move ${dy} up`);
  if (dy < 0) hints.push(`move ${Math.abs(dy)} down`);
  return `Almost! From (${guess.x}, ${guess.y}), ${hints.join(' and ')} to reach (${target.x}, ${target.y}).`;
}

export function generateRandomPoint(exclude?: CoordPoint): CoordPoint {
  for (let i = 0; i < 30; i++) {
    const x = Math.floor(Math.random() * 9) + 1; // 1..9
    const y = Math.floor(Math.random() * 9) + 1;
    if (!exclude || x !== exclude.x || y !== exclude.y) {
      return { x, y };
    }
  }
  return { x: 4, y: 7 };
}

export function getPatternNextPoint(pattern: PatternPreset): {
  given: CoordPoint[];
  target: CoordPoint;
} {
  const given = pattern.points.slice(0, pattern.points.length - 1);
  const target = pattern.points[pattern.points.length - 1];
  return { given, target };
}

export function getPatternFeedback(pattern: PatternPreset, expected: CoordPoint, guess: CoordPoint): string {
  if (guess.x === expected.x && guess.y === expected.y) {
    return `Exact! ${formatPair(expected)} follows "${pattern.label}".`;
  }
  if (expected.x !== expected.y && guess.x === expected.y && guess.y === expected.x) {
    return `Oops — you swapped x and y! Apply "${pattern.ruleXLabel}" for x (${expected.x}) and "${pattern.ruleYLabel}" for y (${expected.y}).`;
  }
  return `Check both rules on the previous row: x (${pattern.ruleXLabel}) → ${expected.x}, y (${pattern.ruleYLabel}) → ${expected.y}.`;
}
