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
    missingHint: 'Vertex D lines up vertically with A (same x) and horizontally with C (same y).',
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
    missingHint: 'Vertex C lines up vertically with B (same x) and horizontally with D (same y).',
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
    missingHint: 'To make a right angle at A, go straight UP from A along the same x-line (height 6 units).',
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
    missingHint: 'Find how A shifts across and up to reach D, then repeat that exact same shift from B to find C.',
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
    missingHint: 'Match the symmetry of the trapezoid: C steps inward from B along the top line (same y as C), so D steps the same distance inward from A.',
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
    return 'Oops — you swapped x and y! Always move RIGHT first along the horizontal x-axis, THEN UP along the y-axis.';
  }
  const dx = target.x - guess.x;
  const dy = target.y - guess.y;
  const hints: string[] = [];
  if (dx > 0) hints.push('x is too small — move right');
  if (dx < 0) hints.push('x is too big — move left');
  if (dy > 0) hints.push('y is too small — move up');
  if (dy < 0) hints.push('y is too big — move down');
  return `Almost! From (${guess.x}, ${guess.y}): ${hints.join(', and ')}.`;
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
    return `Oops — you swapped x and y! Apply "${pattern.ruleXLabel}" for x and "${pattern.ruleYLabel}" for y.`;
  }
  return `Check both rules on the previous row: x (${pattern.ruleXLabel}) and y (${pattern.ruleYLabel}).`;
}

export type CoordStepPhase = 'x' | 'y' | 'plot';

export interface CoordGuidedStep {
  phase: CoordStepPhase;
  promptTitle: string;
  promptTip: string;
  narration: string;
  expectedValue: number;
  target: CoordPoint;
}

export function buildPlotSteps(pt: CoordPoint): CoordGuidedStep[] {
  return [
    {
      phase: 'x',
      promptTitle: `Step 1: Find x (across →) for ${formatPair(pt)}`,
      promptTip: 'Start at (0, 0) and look at the first number in (x, y) — how many units RIGHT?',
      narration: `Move RIGHT ${pt.x} units along the amber x-axis to x = ${pt.x}.`,
      expectedValue: pt.x,
      target: pt,
    },
    {
      phase: 'y',
      promptTitle: `Step 2: Find y (up ↑) for ${formatPair(pt)}`,
      promptTip: `From x = ${pt.x}, look at the second number in (x, y) — how many units UP?`,
      narration: `Move UP ${pt.y} units along the indigo y-axis to y = ${pt.y}.`,
      expectedValue: pt.y,
      target: pt,
    },
    {
      phase: 'plot',
      promptTitle: `Step 3: Plot ${formatPair(pt)} on the grid`,
      promptTip: `Tap the intersection where x = ${pt.x} and y = ${pt.y} meet, or press Plot Point.`,
      narration: `Drop the point right at the intersection ${formatPair(pt)}!`,
      expectedValue: pt.y,
      target: pt,
    },
  ];
}

export function buildShapeVertexSteps(shape: ShapePreset): CoordGuidedStep[] {
  const target = shape.vertices[shape.missingIndex];
  const label = target.label ?? '?';
  return [
    {
      phase: 'x',
      promptTitle: `Step 1: Find x (across →) for missing vertex ${label}`,
      promptTip: `${shape.missingHint} Start by finding how far right (x) vertex ${label} sits.`,
      narration: `Vertex ${label} lines up at x = ${target.x} along the amber x-axis.`,
      expectedValue: target.x,
      target,
    },
    {
      phase: 'y',
      promptTitle: `Step 2: Find y (up ↑) for missing vertex ${label}`,
      promptTip: `Now line up horizontally from x = ${target.x} to find how far up (y) vertex ${label} sits.`,
      narration: `Vertex ${label} lines up at y = ${target.y} up along the indigo y-axis.`,
      expectedValue: target.y,
      target,
    },
    {
      phase: 'plot',
      promptTitle: `Step 3: Plot vertex ${label}${formatPair(target)} to finish the ${shape.name.toLowerCase()}`,
      promptTip: `Tap the intersection (${target.x}, ${target.y}) on the grid, or press Plot Point.`,
      narration: `Place vertex ${label} at ${formatPair(target)} to complete the ${shape.name.toLowerCase()}!`,
      expectedValue: target.y,
      target,
    },
  ];
}

export function buildPatternNextSteps(pattern: PatternPreset): CoordGuidedStep[] {
  const { target } = getPatternNextPoint(pattern);
  return [
    {
      phase: 'x',
      promptTitle: `Step 1: Find next x (across →) for "${pattern.label}"`,
      promptTip: `Apply the x rule (${pattern.ruleXLabel}) to the last row in the table.`,
      narration: `Following ${pattern.ruleXLabel}, the next x-coordinate is ${target.x}.`,
      expectedValue: target.x,
      target,
    },
    {
      phase: 'y',
      promptTitle: `Step 2: Find next y (up ↑) for "${pattern.label}"`,
      promptTip: `Apply the y rule (${pattern.ruleYLabel}) to the last row in the table.`,
      narration: `Following ${pattern.ruleYLabel}, the next y-coordinate is ${target.y}.`,
      expectedValue: target.y,
      target,
    },
    {
      phase: 'plot',
      promptTitle: `Step 3: Plot next pattern point ${formatPair(target)}`,
      promptTip: `Tap (${target.x}, ${target.y}) on the grid, or press Plot Point to extend the line.`,
      narration: `Plot ${formatPair(target)} on the grid to continue "${pattern.label}"!`,
      expectedValue: target.y,
      target,
    },
  ];
}

export function getStepCoordinateFeedback(
  step: CoordGuidedStep,
  userVal: number,
  otherCoordGuess?: number
): string {
  if (step.phase === 'x') {
    if (userVal === step.expectedValue) {
      return `Nice! x = ${userVal} moves ${userVal} units right along the x-axis.`;
    }
    if (step.target.x !== step.target.y && userVal === step.target.y) {
      return `Careful — ${userVal} is the y-coordinate (up)! Check the first value (across →) for x.`;
    }
    if (userVal < step.expectedValue) {
      return `x = ${userVal} is too small — move farther right along the x-axis.`;
    }
    return `x = ${userVal} is too big — move left closer to 0 on the x-axis.`;
  }

  if (step.phase === 'y') {
    if (userVal === step.expectedValue) {
      return `Spot on! y = ${userVal} moves ${userVal} units up along the y-axis.`;
    }
    if (
      step.target.x !== step.target.y &&
      userVal === step.target.x &&
      otherCoordGuess !== step.target.x
    ) {
      return `Careful — ${userVal} is the x-coordinate (across)! Check the second value (up ↑) for y.`;
    }
    if (userVal < step.expectedValue) {
      return `y = ${userVal} is too small — move higher up along the y-axis.`;
    }
    return `y = ${userVal} is too big — move lower down along the y-axis.`;
  }

  return `Tap (${step.target.x}, ${step.target.y}) on the grid or press Plot Point.`;
}

export function parseCoordPoint(
  xRaw: string | number | undefined,
  yRaw: string | number | undefined
): { valid: boolean; point?: CoordPoint; error?: string } {
  const xStr = String(xRaw ?? '').trim();
  const yStr = String(yRaw ?? '').trim();
  if (!/^\d+$/.test(xStr) || !/^\d+$/.test(yStr)) {
    return { valid: false, error: 'Enter whole numbers from 0 to 10 for both x and y.' };
  }
  const x = Number.parseInt(xStr, 10);
  const y = Number.parseInt(yStr, 10);
  if (!isValidPoint(x, y)) {
    return { valid: false, error: 'Coordinates must stay inside the 0 to 10 first quadrant.' };
  }
  return { valid: true, point: { x, y } };
}

export const MAX_POINTS_PARAM_LENGTH = 64;

export function encodePointsParam(pts: CoordPoint[]): string {
  let out = '';
  for (const pt of pts) {
    if (!isValidPoint(pt.x, pt.y)) continue;
    const token = `${pt.x}.${pt.y}`;
    const candidate = out ? `${out},${token}` : token;
    if (candidate.length > MAX_POINTS_PARAM_LENGTH) break;
    out = candidate;
  }
  return out;
}

export function decodePointsParam(raw?: string): CoordPoint[] {
  if (!raw || !raw.trim()) return [];
  const seen = new Set<string>();
  const out: CoordPoint[] = [];
  for (const part of raw.split(',')) {
    const pieces = part.trim().split('.');
    if (pieces.length !== 2) continue;
    const parsed = parseCoordPoint(pieces[0], pieces[1]);
    if (!parsed.valid || !parsed.point) continue;
    const key = `${parsed.point.x}.${parsed.point.y}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const label = String.fromCharCode(65 + (out.length % 26));
    out.push({ x: parsed.point.x, y: parsed.point.y, label });
  }
  return out;
}

export function findShapePresetIndex(id?: string): number {
  if (!id) return 0;
  const idx = SHAPE_PRESETS.findIndex((s) => s.id === id);
  return idx >= 0 ? idx : 0;
}

export function findPatternPresetIndex(id?: string): number {
  if (!id) return 0;
  const idx = PATTERN_PRESETS.findIndex((p) => p.id === id);
  return idx >= 0 ? idx : 0;
}
