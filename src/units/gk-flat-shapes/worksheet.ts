import type {
  K2WorksheetVisual,
  WorksheetProblem,
  WorksheetSpec,
} from '../../components/worksheet/types.ts';

interface ShapeWorksheetItem {
  prompt: string;
  answer: string;
  stepsSummary: string;
  visual: K2WorksheetVisual;
}

const SHAPE_PROBLEMS_POOL: ReadonlyArray<ShapeWorksheetItem> = [
  {
    prompt: 'A triangle has 3 straight sides and a square has 4 straight sides. How many straight sides do both shapes have together?',
    answer: '7',
    stepsSummary: 'Combine 3 sides and 4 sides in the number bond: 3 + 4 = 7 straight sides.',
    visual: { kind: 'number-bond', whole: null, partA: 3, partB: 4, unknown: 'whole' },
  },
  {
    prompt: 'A hexagon has 6 corners. If you already counted 4 corners, how many more corners do you still need to count?',
    answer: '2',
    stepsSummary: 'Start with 6 corners as the whole and 4 as one part: 6 − 4 = 2 corners left.',
    visual: { kind: 'number-bond', whole: 6, partA: 4, partB: null, unknown: 'partB' },
  },
  {
    prompt: 'Count the counters in the 10-frame to find how many straight sides a hexagon has.',
    answer: '6',
    stepsSummary: 'Top row 5 plus 1 more equals 6 straight sides.',
    visual: { kind: 'ten-frame', frameSize: 10, filledA: 6, hideCount: true },
  },
  {
    prompt: 'Two triangles are put together to make a square. Each triangle has 3 sides. How many sides did both triangles start with before joining?',
    answer: '6',
    stepsSummary: '3 sides + 3 sides = 6 sides before putting the triangles together.',
    visual: { kind: 'number-bond', whole: null, partA: 3, partB: 3, unknown: 'whole' },
  },
  {
    prompt: 'Count the counters in the 5-frame to find how many corners a triangle has.',
    answer: '3',
    stepsSummary: 'A triangle always has 3 corners (vertices).',
    visual: { kind: 'ten-frame', frameSize: 5, filledA: 3, hideCount: true },
  },
  {
    prompt: 'A rectangle and a square each have 4 square corners. How many corners do they have altogether?',
    answer: '8',
    stepsSummary: '4 corners + 4 corners = 8 corners altogether.',
    visual: { kind: 'number-bond', whole: null, partA: 4, partB: 4, unknown: 'whole' },
  },
  {
    prompt: 'A shape puzzle needs 6 triangles to build a hexagon. You placed 2 triangles. How many more triangles do you need?',
    answer: '4',
    stepsSummary: '6 triangles total minus 2 placed triangles leaves 4 more triangles.',
    visual: { kind: 'number-bond', whole: 6, partA: 2, partB: null, unknown: 'partB' },
  },
  {
    prompt: 'Count the counters in the 5-frame to show how many straight sides a square has (even when turned like a diamond).',
    answer: '4',
    stepsSummary: 'A square always has 4 equal straight sides.',
    visual: { kind: 'ten-frame', frameSize: 5, filledA: 4, hideCount: true },
  },
  {
    prompt: 'Two squares sit side by side to form a rectangle. Count the counters in the 10-frame to see how many outer square corners both separate squares had.',
    answer: '8',
    stepsSummary: '4 + 4 = 8 corners on two separate squares.',
    visual: { kind: 'ten-frame', frameSize: 10, filledA: 8, hideCount: true },
  },
];

export function buildGkFlatShapesWorksheet(): WorksheetSpec {
  const shuffled = [...SHAPE_PROBLEMS_POOL].sort(() => Math.random() - 0.5).slice(0, 7);
  const problems: WorksheetProblem[] = shuffled.map((item, idx) => ({
    id: idx + 1,
    prompt: item.prompt,
    answer: item.answer,
    stepsSummary: item.stepsSummary,
    visual: item.visual,
  }));

  return {
    title: 'Flat Shapes & Shape Puzzles',
    subtitle: 'Kindergarten · Unit 3 · K.G.A.1–3, K.G.B.4–6',
    directions:
      'Use each number bond or frame to count straight sides, corners, and flat shape puzzle pieces.',
    columns: 2,
    problems,
  };
}
