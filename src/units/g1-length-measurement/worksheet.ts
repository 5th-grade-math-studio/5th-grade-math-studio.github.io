import type {
  K2WorksheetVisual,
  WorksheetProblem,
  WorksheetSpec,
} from '../../components/worksheet/types.ts';
import { applyWorksheetAntiAdjacency } from '../../math/antiAdjacency.ts';
import { formatCubesWord } from '../../math/g1LengthMeasurement.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function withIndefiniteArticle(noun: string, capitalize = false): string {
  const trimmed = noun.trim();
  const useAn = /^[aeiou]/i.test(trimmed) && !/^(?:unit|use|usual|one|once|uni)/i.test(trimmed);
  const article = useAn ? 'an' : 'a';
  return capitalize ? article[0].toUpperCase() + article.slice(1) : article;
}

const CUBE_OBJECTS = [
  'Paperclip Chain',
  'Wax Crayon',
  'Craft Stick',
  'Paintbrush',
  'Bookmark',
  'Marker',
  'Chalk Stick',
  'Glue Stick',
];

const COMPARE_PAIRS: ReadonlyArray<{ a: string; b: string }> = [
  { a: 'Pencil', b: 'Crayon' },
  { a: 'Ribbon', b: 'Yarn' },
  { a: 'Straw', b: 'Fork' },
  { a: 'Twig', b: 'Leaf' },
  { a: 'Ruler', b: 'Eraser' },
];

export function buildG1LengthMeasurementWorksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const usedPrompts = new Set<string>();
  const usedCubePairs = new Set<string>();

  // 4 unit-cube measurement problems using ruler-measure (hideMeasurement: true)
  const shuffledObjects = [...CUBE_OBJECTS].sort(() => Math.random() - 0.5);
  for (let i = 0; i < 4; i++) {
    const objLabel = shuffledObjects[i % shuffledObjects.length];
    let cubes = randInt(3, 11);
    for (let attempt = 0; attempt < 30; attempt++) {
      const candidate = randInt(3, 11);
      const key = `${objLabel}-${candidate}`;
      if (!usedCubePairs.has(key)) {
        cubes = candidate;
        usedCubePairs.add(key);
        break;
      }
    }

    const prompt = `Measure the ${objLabel.toLowerCase()} from 0 with same-size unit cubes (no gaps or overlaps). How many unit cubes long is it?`;
    if (usedPrompts.has(prompt)) continue;
    usedPrompts.add(prompt);

    const visual: K2WorksheetVisual = {
      kind: 'ruler-measure',
      unit: 'in',
      maxUnits: 12,
      objectUnits: cubes,
      objectLabel: objLabel,
      hideMeasurement: true,
    };

    problems.push({
      id: problems.length + 1,
      prompt,
      answer: formatCubesWord(cubes),
      stepsSummary: `Start at 0 and count each unit space to ${cubes}: ${formatCubesWord(cubes)}.`,
      visual,
    });
  }

  // 3 length comparison problems using open-number-line (hideEnd: true)
  const shuffledPairs = [...COMPARE_PAIRS].sort(() => Math.random() - 0.5);
  for (let i = 0; i < 3; i++) {
    const pair = shuffledPairs[i % shuffledPairs.length];
    const shorter = randInt(2, 6);
    const diff = randInt(2, 6);
    const longer = shorter + diff;

    const prompt = `${withIndefiniteArticle(pair.b, true)} ${pair.b.toLowerCase()} is ${formatCubesWord(shorter)} long. ${withIndefiniteArticle(pair.a, true)} ${pair.a.toLowerCase()} is ${formatCubesWord(diff)} longer. How many cubes long is the ${pair.a.toLowerCase()}?`;
    if (usedPrompts.has(prompt)) continue;
    usedPrompts.add(prompt);

    const visual: K2WorksheetVisual = {
      kind: 'open-number-line',
      min: 0,
      max: 15,
      start: shorter,
      jumps: [diff],
      hideEnd: true,
    };

    problems.push({
      id: problems.length + 1,
      prompt,
      answer: formatCubesWord(longer),
      stepsSummary: `Start at ${shorter} and jump +${diff} forward to land on ${longer} (${formatCubesWord(longer)}).`,
      visual,
    });
  }

  return {
    title: 'Ordering & Measuring Length With Unit Cubes',
    subtitle: 'Grade 1 · Unit 6 · 1.MD.A.1–2',
    directions:
      'Count same-size units from 0 with no gaps or overlaps. Use the open number line to compare and find lengths.',
    columns: 2,
    problems: applyWorksheetAntiAdjacency(problems),
  };
}
