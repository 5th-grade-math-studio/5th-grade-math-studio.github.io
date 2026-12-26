import type {
  K2WorksheetVisual,
  WorksheetProblem,
  WorksheetSpec,
} from '../../components/worksheet/types.ts';
import { formatGkUnitWord, GK_SOLID_SHAPES } from '../../math/gkSolidShapesMeasure.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

const LENGTH_OBJECTS = [
  'Pencil',
  'Crayon',
  'Ribbon',
  'Straw',
  'Paintbrush',
  'Craft Stick',
];

const SORT_LABELS = [
  'Cubes',
  'Red Buttons',
  'Cylinders',
  'Tall Blocks',
  'Cones',
];

export function buildGkSolidShapesMeasureWorksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const usedPrompts = new Set<string>();

  // 3 length measurement/comparison problems using ruler-measure (hideMeasurement: true)
  const shuffledObjects = [...LENGTH_OBJECTS].sort(() => Math.random() - 0.5);
  const usedLengths = new Set<number>();
  for (let i = 0; i < 3; i++) {
    const label = shuffledObjects[i % shuffledObjects.length];
    let len = randInt(2, 9);
    for (let attempt = 0; attempt < 30; attempt++) {
      const candidate = randInt(2, 9);
      if (!usedLengths.has(candidate)) {
        usedLengths.add(candidate);
        len = candidate;
        break;
      }
    }
    const lenStems = [
      `Line up the ${label.toLowerCase()} at 0. How many units long is it?`,
      `Measure the ${label.toLowerCase()} from 0 on the ruler.`,
      `Start at 0 and find how long the ${label.toLowerCase()} is.`,
    ];
    const prompt = lenStems[i % lenStems.length];
    if (usedPrompts.has(prompt)) continue;
    usedPrompts.add(prompt);

    const visual: K2WorksheetVisual = {
      kind: 'ruler-measure',
      unit: 'in',
      maxUnits: 10,
      objectUnits: len,
      objectLabel: label,
      hideMeasurement: true,
    };
    problems.push({
      id: problems.length + 1,
      prompt,
      answer: String(len),
      stepsSummary: `Start at 0 and count each unit space to ${len}: ${formatGkUnitWord(len, 'cubes')}.`,
      visual,
    });
  }

  // 2 3D solid shape attribute number-bond problems (flat faces + curved surfaces)
  const shuffledShapes = [...GK_SOLID_SHAPES].sort(() => Math.random() - 0.5);
  for (let i = 0; i < 2; i++) {
    const shape = shuffledShapes[i % shuffledShapes.length];
    const totalSurfaces = shape.flatFaces + shape.curvedSurfaces;
    const prompt = `A 3D ${shape.name.toLowerCase()} has ${totalSurfaces} total ${
      totalSurfaces === 1 ? 'surface' : 'surfaces'
    } (${shape.curvedSurfaces} curved). How many flat faces does it have?`;
    if (usedPrompts.has(prompt)) continue;
    usedPrompts.add(prompt);

    const visual: K2WorksheetVisual = {
      kind: 'number-bond',
      whole: totalSurfaces,
      partA: shape.curvedSurfaces,
      partB: null,
      unknown: 'partB',
    };
    problems.push({
      id: problems.length + 1,
      prompt,
      answer: String(shape.flatFaces),
      stepsSummary: `${shape.name}: ${shape.flatFaces} flat + ${shape.curvedSurfaces} curved = ${totalSurfaces}.`,
      visual,
    });
  }

  // 2 category sort-and-count problems using 10-frame (hideCount: true)
  const shuffledSort = [...SORT_LABELS].sort(() => Math.random() - 0.5);
  const usedCounts = new Set<number>();
  for (let i = 0; i < 2; i++) {
    const catLabel = shuffledSort[i % shuffledSort.length];
    let count = randInt(2, 9);
    for (let attempt = 0; attempt < 30; attempt++) {
      const candidate = randInt(2, 9);
      if (!usedCounts.has(candidate)) {
        usedCounts.add(candidate);
        count = candidate;
        break;
      }
    }
    const prompt = `Sorted group "${catLabel}": count the counters on the 10-frame. How many are in this category?`;
    if (usedPrompts.has(prompt)) continue;
    usedPrompts.add(prompt);

    const visual: K2WorksheetVisual = {
      kind: 'ten-frame',
      frameSize: 10,
      filledA: count,
      hideCount: true,
    };
    problems.push({
      id: problems.length + 1,
      prompt,
      answer: String(count),
      stepsSummary: `Count each counter in the "${catLabel}" 10-frame: ${count}.`,
      visual,
    });
  }

  return {
    title: 'Solid Shapes, Comparing Size & Sorting',
    subtitle: 'Kindergarten · Unit 7 · K.G.A.2–3, K.MD.A.1–2, K.MD.B.3',
    directions:
      'Measure objects aligned at 0, use number bonds for 3D shape faces, and count sorted categories on 10-frames.',
    columns: 2,
    problems,
  };
}
