import { articlePhrase } from '../../utils/grammar.ts';
import type { WorksheetProblem, WorksheetSpec } from '../../components/worksheet/types.ts';
import { formatPair, type CoordPoint } from '../../math/coordinatePlane.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function buildReadProblem(id: number, label: string, usedKeys: Set<string>): WorksheetProblem {
  for (let attempt = 0; attempt < 60; attempt++) {
    const x = randInt(1, 9);
    const y = randInt(1, 9);
    if (x === y) continue; // avoid symmetric (n, n) so x-before-y order matters
    const key = `read|${x}|${y}`;
    if (usedKeys.has(key)) continue;
    usedKeys.add(key);

    const pt: CoordPoint = { x, y, label };
    return {
      id,
      prompt: `Write the ordered pair (x, y) for point ${label} on the grid.`,
      answer: formatPair(pt),
      stepsSummary: `Start at (0, 0): move ${x} ${x === 1 ? 'unit' : 'units'} right along the x-axis, then ${y} ${y === 1 ? 'unit' : 'units'} up along the y-axis → ${formatPair(pt)}.`,
      visual: {
        kind: 'coordinate-plane',
        variant: 'read',
        points: [pt],
      },
    };
  }

  return {
    id,
    prompt: `Write the ordered pair (x, y) for point ${label} on the grid.`,
    answer: '(3, 7)',
    stepsSummary: 'Move 3 right and 7 up → (3, 7).',
    visual: { kind: 'coordinate-plane', variant: 'read', points: [{ x: 3, y: 7, label }] },
  };
}

function buildPlotProblem(id: number, label: string, usedKeys: Set<string>): WorksheetProblem {
  for (let attempt = 0; attempt < 60; attempt++) {
    const x = randInt(1, 9);
    const y = randInt(1, 9);
    if (x === y) continue;
    const key = `plot|${x}|${y}`;
    if (usedKeys.has(key)) continue;
    usedKeys.add(key);

    const pt: CoordPoint = { x, y, label };
    return {
      id,
      prompt: `Plot and label point ${label}${formatPair(pt)} on the coordinate grid.`,
      answer: formatPair(pt),
      stepsSummary: `From (0, 0), move ${x} ${x === 1 ? 'unit' : 'units'} right (x = ${x}) and ${y} ${y === 1 ? 'unit' : 'units'} up (y = ${y}), then mark point ${label}.`,
      visual: {
        kind: 'coordinate-plane',
        variant: 'plot',
        points: [pt],
      },
    };
  }

  return {
    id,
    prompt: `Plot and label point ${label}(6, 2) on the coordinate grid.`,
    answer: '(6, 2)',
    stepsSummary: 'Move 6 right and 2 up, then mark the point.',
    visual: { kind: 'coordinate-plane', variant: 'plot', points: [{ x: 6, y: 2, label }] },
  };
}

function buildMissingVertexProblem(id: number, usedKeys: Set<string>): WorksheetProblem {
  const shapes = ['rectangle', 'square', 'parallelogram'] as const;

  for (let attempt = 0; attempt < 80; attempt++) {
    const kind = pick(shapes);
    let verts: CoordPoint[] = [];
    let shapeName = '';
    let hint = '';

    if (kind === 'square') {
      const side = randInt(3, 5);
      const x0 = randInt(1, 9 - side);
      const y0 = randInt(1, 9 - side);
      verts = [
        { x: x0, y: y0, label: 'A' },
        { x: x0 + side, y: y0, label: 'B' },
        { x: x0 + side, y: y0 + side, label: 'C' },
        { x: x0, y: y0 + side, label: 'D' },
      ];
      shapeName = 'square';
    } else if (kind === 'rectangle') {
      const w = randInt(3, 6);
      const h = randInt(2, 5);
      if (w === h) continue;
      const x0 = randInt(1, 9 - w);
      const y0 = randInt(1, 9 - h);
      verts = [
        { x: x0, y: y0, label: 'A' },
        { x: x0 + w, y: y0, label: 'B' },
        { x: x0 + w, y: y0 + h, label: 'C' },
        { x: x0, y: y0 + h, label: 'D' },
      ];
      shapeName = 'rectangle';
    } else {
      const base = randInt(3, 5);
      const slant = randInt(1, 2);
      const h = randInt(3, 5);
      const x0 = randInt(1, 9 - base - slant);
      const y0 = randInt(1, 9 - h);
      verts = [
        { x: x0, y: y0, label: 'A' },
        { x: x0 + base, y: y0, label: 'B' },
        { x: x0 + base + slant, y: y0 + h, label: 'C' },
        { x: x0 + slant, y: y0 + h, label: 'D' },
      ];
      shapeName = 'parallelogram';
    }

    const missingIdx = pick([2, 3]);
    const missing = verts[missingIdx];
    // Order remaining 3 vertices consecutively along perimeter for clean polyline
    const given: CoordPoint[] = [];
    for (let k = 1; k <= 3; k++) {
      given.push(verts[(missingIdx + k) % 4]);
    }

    const shapeKey = `mv-shape|${shapeName}|${missing.label}`;
    const key = `mv|${shapeName}|${given.map((p) => `${p.x},${p.y}`).join('|')}`;
    if (usedKeys.has(shapeKey) || usedKeys.has(key)) continue;
    usedKeys.add(shapeKey);
    usedKeys.add(key);

    if (kind === 'parallelogram') {
      hint = `Parallel opposite sides have equal horizontal and vertical shifts → missing vertex ${missing.label} is ${formatPair(missing)}.`;
    } else {
      const sameX = verts.find((v, idx) => idx !== missingIdx && v.x === missing.x)!;
      const sameY = verts.find((v, idx) => idx !== missingIdx && v.y === missing.y)!;
      hint = `Line up vertically with ${sameX.label} (x = ${missing.x}) and horizontally with ${sameY.label} (y = ${missing.y}) → ${formatPair(missing)}.`;
    }

    const givenLabelList = given.map((p) => `${p.label}${formatPair(p)}`).join(', ');

    return {
      id,
      prompt: `Three corners of ${articlePhrase(shapeName)} are plotted: ${givenLabelList}. Find missing vertex ${missing.label}.`,
      answer: formatPair(missing),
      stepsSummary: hint,
      visual: {
        kind: 'coordinate-plane',
        variant: 'missing-vertex',
        points: given,
        connectPolygon: true,
      },
    };
  }

  return {
    id,
    prompt: 'Three corners of a rectangle (A(2, 2), B(7, 2), C(7, 6)) are plotted. Find the missing vertex D.',
    answer: '(2, 6)',
    stepsSummary: 'Line up with A (x = 2) and C (y = 6) → (2, 6).',
    visual: {
      kind: 'coordinate-plane',
      variant: 'missing-vertex',
      points: [
        { x: 2, y: 2, label: 'A' },
        { x: 7, y: 2, label: 'B' },
        { x: 7, y: 6, label: 'C' },
      ],
      connectPolygon: true,
    },
  };
}

export function buildCoordinatePlaneWorksheet(): WorksheetSpec {
  const usedKeys = new Set<string>();
  // 6 freshly randomized first-quadrant problems across read (2), plot (2), and missing-vertex (2)
  const problems: WorksheetProblem[] = [
    buildReadProblem(1, 'P', usedKeys),
    buildPlotProblem(2, 'Q', usedKeys),
    buildReadProblem(3, 'R', usedKeys),
    buildPlotProblem(4, 'S', usedKeys),
    buildMissingVertexProblem(5, usedKeys),
    buildMissingVertexProblem(6, usedKeys),
  ];

  return {
    title: 'First-Quadrant Coordinate Plane',
    subtitle: 'Unit 7 · 5.G.A.1 & 5.G.A.2',
    directions:
      'Always read and plot ordered pairs as (x, y): start at (0, 0), move right x units along the horizontal axis, then move up y units.',
    columns: 2,
    problems,
  };
}
