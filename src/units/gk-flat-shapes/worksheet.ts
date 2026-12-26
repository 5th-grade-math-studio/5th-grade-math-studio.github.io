import type {
  K2WorksheetVisual,
  WorksheetProblem,
  WorksheetSpec,
} from '../../components/worksheet/types.ts';
import { applyWorksheetAntiAdjacency } from '../../math/antiAdjacency.ts';

interface ShapeWorksheetItem {
  prompt: string;
  answer: string;
  stepsSummary: string;
  visual: K2WorksheetVisual;
}

const SHAPE_PROBLEMS_POOL: ReadonlyArray<ShapeWorksheetItem> = [
  {
    prompt: 'A triangle has 3 sides. A square has 4 sides. How many sides in all?',
    answer: '7',
    stepsSummary: 'Combine 3 sides and 4 sides in the number bond: 3 + 4 = 7 straight sides.',
    visual: { kind: 'number-bond', whole: null, partA: 3, partB: 4, unknown: 'whole' },
  },
  {
    prompt: 'A hexagon has 6 corners. You count 4 corners. How many more are left?',
    answer: '2',
    stepsSummary: 'Start with 6 corners as the whole and 4 as one part: 6 − 4 = 2 corners left.',
    visual: { kind: 'number-bond', whole: 6, partA: 4, partB: null, unknown: 'partB' },
  },
  {
    prompt: 'Count the counters in the 10-frame to find the sides of a hexagon.',
    answer: '6',
    stepsSummary: 'Top row 5 plus 1 more equals 6 straight sides.',
    visual: { kind: 'ten-frame', frameSize: 10, filledA: 6, hideCount: true },
  },
  {
    prompt: 'Two triangles make a square. Each has 3 sides. How many sides in all?',
    answer: '6',
    stepsSummary: '3 sides + 3 sides = 6 sides before putting the triangles together.',
    visual: { kind: 'number-bond', whole: null, partA: 3, partB: 3, unknown: 'whole' },
  },
  {
    prompt: 'Count the counters in the 5-frame to show a triangle’s corners.',
    answer: '3',
    stepsSummary: 'A triangle always has 3 corners (vertices).',
    visual: { kind: 'ten-frame', frameSize: 5, filledA: 3, hideCount: true },
  },
  {
    prompt: 'A rectangle and a square each have 4 corners. How many corners in all?',
    answer: '8',
    stepsSummary: '4 corners + 4 corners = 8 corners altogether.',
    visual: { kind: 'number-bond', whole: null, partA: 4, partB: 4, unknown: 'whole' },
  },
  {
    prompt: 'A hexagon needs 6 triangles. You place 2. How many more do you need?',
    answer: '4',
    stepsSummary: '6 triangles total minus 2 placed triangles leaves 4 more triangles.',
    visual: { kind: 'number-bond', whole: 6, partA: 2, partB: null, unknown: 'partB' },
  },
  {
    prompt: 'Count the counters in the 5-frame. How many sides does a square have?',
    answer: '4',
    stepsSummary: 'A square always has 4 equal straight sides.',
    visual: { kind: 'ten-frame', frameSize: 5, filledA: 4, hideCount: true },
  },
  {
    prompt: 'Two squares each have 4 corners. Count the counters in the 10-frame for all corners.',
    answer: '8',
    stepsSummary: '4 + 4 = 8 corners on two separate squares.',
    visual: { kind: 'ten-frame', frameSize: 10, filledA: 8, hideCount: true },
  },
];

export function buildGkFlatShapesWorksheet(): WorksheetSpec {
  const shuffled = [...SHAPE_PROBLEMS_POOL].sort(() => Math.random() - 0.5).slice(0, 7);
  const problems: WorksheetProblem[] = applyWorksheetAntiAdjacency(
    shuffled.map((item, idx) => ({
      id: idx + 1,
      prompt: item.prompt,
      answer: item.answer,
      stepsSummary: item.stepsSummary,
      visual: item.visual,
    }))
  );

  return {
    title: 'Flat Shapes & Shape Puzzles',
    subtitle: 'Kindergarten · Unit 3 · K.G.A.1–3, K.G.B.4–6',
    directions:
      'Use each number bond or frame to count straight sides, corners, and flat shape puzzle pieces.',
    columns: 2,
    problems,
  };
}
