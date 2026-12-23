import type { WorksheetProblem, WorksheetSpec } from '../../components/worksheet/types.ts';
import {
  computePerimeter,
  computeRectMetrics,
  G3_QUADRILATERALS,
  getCategoryLabel,
  POLYGON_TEMPLATES,
  RECT_COMPARE_PRESETS,
  type PolygonKind,
} from '../../math/g3ShapesPerimeter.ts';

function pickUnique<T>(pool: readonly T[], count: number, keyOf: (item: T) => string, used: Set<string>): T[] {
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  const picked: T[] = [];
  for (const item of shuffled) {
    if (picked.length >= count) break;
    const key = keyOf(item);
    if (used.has(key)) continue;
    used.add(key);
    picked.push(item);
  }
  return picked;
}

const PERIMETER_PROBLEM_POOL: ReadonlyArray<{
  shapeId: PolygonKind;
  sides: number[];
}> = [
  { shapeId: 'rectangle', sides: [8, 5, 8, 5] },
  { shapeId: 'rectangle', sides: [11, 4, 11, 4] },
  { shapeId: 'rectangle', sides: [9, 6, 9, 6] },
  { shapeId: 'triangle', sides: [6, 8, 7] },
  { shapeId: 'triangle', sides: [5, 7, 9] },
  { shapeId: 'pentagon', sides: [4, 4, 4, 4, 4] },
  { shapeId: 'pentagon', sides: [6, 5, 6, 5, 4] },
  { shapeId: 'hexagon', sides: [5, 5, 5, 5, 5, 5] },
  { shapeId: 'general-quad', sides: [7, 5, 9, 6] },
  { shapeId: 'general-quad', sides: [8, 4, 10, 5] },
];

const MISSING_SIDE_POOL: ReadonlyArray<{
  shapeId: PolygonKind;
  sides: number[];
  missingIndex: number;
}> = [
  { shapeId: 'rectangle', sides: [9, 5, 9, 5], missingIndex: 3 },
  { shapeId: 'rectangle', sides: [12, 4, 12, 4], missingIndex: 2 },
  { shapeId: 'triangle', sides: [7, 9, 6], missingIndex: 2 },
  { shapeId: 'triangle', sides: [8, 5, 10], missingIndex: 1 },
  { shapeId: 'general-quad', sides: [6, 8, 9, 5], missingIndex: 2 },
  { shapeId: 'pentagon', sides: [5, 5, 5, 5, 5], missingIndex: 4 },
  { shapeId: 'hexagon', sides: [4, 4, 4, 4, 4, 4], missingIndex: 5 },
];

export function buildG3ShapesPerimeterWorksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const usedKeys = new Set<string>();

  // 2 Quadrilateral Classification problems
  const pickedQuads = pickUnique(G3_QUADRILATERALS, 2, (q) => `quad-${q.id}`, usedKeys);
  pickedQuads.forEach((quad, idx) => {
    const names = quad.memberships.map(getCategoryLabel).join(', ');
    problems.push({
      id: problems.length + 1,
      prompt:
        idx === 0
          ? `Look at this ${quad.name}. Write ALL category names that describe it (quadrilateral, parallelogram, rectangle, rhombus, square, trapezoid).`
          : `Classify this ${quad.name} using its sides and angles. List every valid category name that fits.`,
      answer: names,
      stepsSummary: `${quad.sidesSummary}, ${quad.anglesSummary}, and ${quad.parallelSummary}. Valid names: ${names}.`,
      visual: {
        kind: 'g3-shapes-perimeter',
        variant: 'quad-classify',
        shapeId: quad.id,
      },
    });
  });

  // 2 Perimeter problems (ensure 1 rectangle & 1 non-rectangle or 2 distinct shapes)
  const rectPool = PERIMETER_PROBLEM_POOL.filter((p) => p.shapeId === 'rectangle');
  const otherPool = PERIMETER_PROBLEM_POOL.filter((p) => p.shapeId !== 'rectangle');
  const [perimRect] = pickUnique(rectPool, 1, (p) => `perim-${p.shapeId}-${p.sides.join('-')}`, usedKeys);
  const [perimOther] = pickUnique(otherPool, 1, (p) => `perim-${p.shapeId}-${p.sides.join('-')}`, usedKeys);

  for (const item of [perimRect, perimOther]) {
    const res = computePerimeter(item.sides);
    const shapeLabel = POLYGON_TEMPLATES[item.shapeId].name.toLowerCase();
    problems.push({
      id: problems.length + 1,
      prompt: `Find the total perimeter of this ${shapeLabel} with sides ${item.sides.join(', ')}.`,
      answer: `${res.perimeter} units`,
      stepsSummary: `Add all ${item.sides.length} outside side lengths: ${res.additionEquation} units.`,
      visual: {
        kind: 'g3-shapes-perimeter',
        variant: 'perimeter',
        shapeId: item.shapeId,
        sides: item.sides,
      },
    });
  }

  // 1 Missing-Side problem
  const [missItem] = pickUnique(
    MISSING_SIDE_POOL,
    1,
    (p) => `miss-${p.shapeId}-${p.sides.join('-')}-${p.missingIndex}`,
    usedKeys
  );
  const missPerim = computePerimeter(missItem.sides).perimeter;
  const knownSides = missItem.sides.filter((_, i) => i !== missItem.missingIndex);
  const knownSum = knownSides.reduce((a, b) => a + b, 0);
  const missingVal = missItem.sides[missItem.missingIndex];
  const missLabel = POLYGON_TEMPLATES[missItem.shapeId].name.toLowerCase();

  problems.push({
    id: problems.length + 1,
    prompt: `This ${missLabel} has a perimeter of ${missPerim} units. Find the missing side length (?).`,
    answer: `${missingVal} units`,
    stepsSummary: `Add the known sides (${knownSides.join(' + ')} = ${knownSum}), then subtract from the perimeter: ${missPerim} − ${knownSum} = ${missingVal} units.`,
    visual: {
      kind: 'g3-shapes-perimeter',
      variant: 'missing-side',
      shapeId: missItem.shapeId,
      sides: missItem.sides,
      missingIndex: missItem.missingIndex,
      knownPerimeter: missPerim,
    },
  });

  // 1 Same Area / Same Perimeter comparison problem
  const [cmpPreset] = pickUnique(RECT_COMPARE_PRESETS, 1, (c) => `cmp-${c.id}`, usedKeys);
  const rectA = computeRectMetrics(cmpPreset.rowsA, cmpPreset.colsA);
  const rectB = computeRectMetrics(cmpPreset.rowsB, cmpPreset.colsB);
  const isSamePerim = cmpPreset.kind === 'same-perimeter';

  problems.push({
    id: problems.length + 1,
    prompt: isSamePerim
      ? `Rect A (${rectA.rows} × ${rectA.cols}) and Rect B (${rectB.rows} × ${rectB.cols}) have the SAME perimeter (${rectA.perimeter}). Find the area of each rectangle.`
      : `Rect A (${rectA.rows} × ${rectA.cols}) and Rect B (${rectB.rows} × ${rectB.cols}) have the SAME area (${rectA.area} sq units). Find the perimeter of each rectangle.`,
    answer: isSamePerim
      ? `Rect A: ${rectA.area} sq units, Rect B: ${rectB.area} sq units`
      : `Rect A: ${rectA.perimeter} units, Rect B: ${rectB.perimeter} units`,
    stepsSummary: isSamePerim
      ? `Perimeter for both is ${rectA.perimeter}. Area A = ${rectA.rows} × ${rectA.cols} = ${rectA.area}; Area B = ${rectB.rows} × ${rectB.cols} = ${rectB.area}.`
      : `Area for both is ${rectA.area}. Perimeter A = 2 × (${rectA.rows} + ${rectA.cols}) = ${rectA.perimeter}; Perimeter B = 2 × (${rectB.rows} + ${rectB.cols}) = ${rectB.perimeter}.`,
    visual: {
      kind: 'g3-shapes-perimeter',
      variant: 'same-area-perim',
      rows: rectA.rows,
      cols: rectA.cols,
      rowsB: rectB.rows,
      colsB: rectB.cols,
    },
  });

  return {
    title: 'Two-Dimensional Shapes & Perimeter Practice',
    subtitle: 'Grade 3 · Unit 7 · 3.G.A.1, 3.MD.D.8',
    directions:
      'Use side lengths, right angles, and parallel pairs to list all matching quadrilateral names, add outside edges for perimeter, and compare rectangle area vs. perimeter.',
    columns: 2,
    problems,
  };
}
