import type { WorksheetProblem, WorksheetSpec } from '../../components/worksheet/types.ts';
import { applyWorksheetAntiAdjacency } from '../../math/antiAdjacency.ts';
import {
  circleTurnLabel,
  classifyAngle,
  G4_SHAPES,
  solveAngleSum,
  type AngleSumContext,
} from '../../math/g4AnglesShapes.ts';

function withIndefiniteArticle(noun: string, capitalize = false): string {
  const trimmed = noun.trim();
  const useAn = /^[aeiou]/i.test(trimmed) && !/^(?:unit|use|usual|one|once|uni)/i.test(trimmed);
  const article = useAn ? 'an' : 'a';
  return capitalize ? article[0].toUpperCase() + article.slice(1) : article;
}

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

const PROTRACTOR_ANGLE_POOL = [
  { deg: 35, tag: 'acute' },
  { deg: 45, tag: 'acute' },
  { deg: 60, tag: 'acute' },
  { deg: 75, tag: 'acute' },
  { deg: 90, tag: 'right' },
  { deg: 115, tag: 'obtuse' },
  { deg: 120, tag: 'obtuse' },
  { deg: 135, tag: 'obtuse' },
  { deg: 150, tag: 'obtuse' },
] as const;

const MISSING_PART_POOL: Array<{ partA: number; partB: number; context: AngleSumContext }> = [
  { partA: 35, partB: 55, context: 'right-90' },
  { partA: 25, partB: 65, context: 'right-90' },
  { partA: 40, partB: 50, context: 'right-90' },
  { partA: 65, partB: 115, context: 'straight-180' },
  { partA: 50, partB: 130, context: 'straight-180' },
  { partA: 45, partB: 135, context: 'straight-180' },
  { partA: 45, partB: 70, context: 'custom' },
  { partA: 55, partB: 85, context: 'custom' },
];

const MISSING_TOTAL_POOL: Array<{ partA: number; partB: number; context: AngleSumContext }> = [
  { partA: 30, partB: 45, context: 'custom' },
  { partA: 40, partB: 75, context: 'custom' },
  { partA: 55, partB: 60, context: 'custom' },
  { partA: 35, partB: 80, context: 'custom' },
  { partA: 60, partB: 65, context: 'custom' },
  { partA: 45, partB: 85, context: 'custom' },
];

export function buildG4AnglesShapesWorksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const usedKeys = new Set<string>();

  // 2 Protractor Measure & Classify problems (pick 1 acute/right and 1 obtuse/different angle)
  const pickedAngles = pickUnique(PROTRACTOR_ANGLE_POOL, 2, (item) => `prot-${item.deg}`, usedKeys);
  for (const item of pickedAngles) {
    const cls = classifyAngle(item.deg);
    const label = cls.charAt(0).toUpperCase() + cls.slice(1);
    problems.push({
      id: problems.length + 1,
      prompt: `Read the protractor to measure the angle (${item.deg < 90 ? 'acute' : item.deg === 90 ? 'right' : 'obtuse'} opening) and name its angle type.`,
      answer: `${item.deg}° (${label})`,
      stepsSummary: `Follow the 0° scale from the right base ray to ${item.deg}°. Since ${circleTurnLabel(item.deg)}, it is ${withIndefiniteArticle(cls)} ${cls} angle.`,
      visual: {
        kind: 'g4-angles-shapes',
        variant: 'protractor',
        angleA: item.deg,
      },
    });
  }
  // Ensure the 2 protractor prompts are distinct even if both happened to be acute or obtuse
  if (problems.length === 2 && problems[0].prompt === problems[1].prompt) {
    const p2 = problems[1];
    if (p2.visual.kind === 'g4-angles-shapes') {
      p2.prompt = `Measure the second angle on the protractor. Name it as acute, right, or obtuse.`;
    }
  }

  // 2 Additive Angle Sum problems: one omits angleB, one omits totalAngle
  const [missingPart] = pickUnique(
    MISSING_PART_POOL,
    1,
    (item) => `part-${item.partA}-${item.partB}`,
    usedKeys
  );
  const solvedPart = solveAngleSum({
    partA: missingPart.partA,
    partB: missingPart.partB,
    context: missingPart.context,
    unknown: 'partB',
  });
  problems.push({
    id: problems.length + 1,
    prompt:
      solvedPart.context === 'right-90'
        ? `A 90° right angle is split into ${solvedPart.partA}° and an unknown part. Find the missing angle.`
        : solvedPart.context === 'straight-180'
          ? `A 180° straight angle is split into ${solvedPart.partA}° and an unknown part. Find the missing angle.`
          : `Two adjacent angles make ${solvedPart.total}° total. If one part is ${solvedPart.partA}°, find the missing angle.`,
    answer: `${solvedPart.partB}°`,
    stepsSummary: `Subtract the known part from the whole: ${solvedPart.total}° − ${solvedPart.partA}° = ${solvedPart.partB}°. Check: ${solvedPart.partA}° + ${solvedPart.partB}° = ${solvedPart.total}°.`,
    visual: {
      kind: 'g4-angles-shapes',
      variant: 'angle-sum',
      angleA: solvedPart.partA,
      totalAngle: solvedPart.total,
    },
  });

  const [missingTotal] = pickUnique(
    MISSING_TOTAL_POOL,
    1,
    (item) => `total-${item.partA}-${item.partB}`,
    usedKeys
  );
  const solvedTotal = solveAngleSum({
    partA: missingTotal.partA,
    partB: missingTotal.partB,
    context: missingTotal.context,
    unknown: 'total',
  });
  problems.push({
    id: problems.length + 1,
    prompt: `Two non-overlapping angles measure ${solvedTotal.partA}° and ${solvedTotal.partB}°. Find the missing total angle.`,
    answer: `${solvedTotal.total}°`,
    stepsSummary: `Add both adjacent angle parts: ${solvedTotal.partA}° + ${solvedTotal.partB}° = ${solvedTotal.total}°.`,
    visual: {
      kind: 'g4-angles-shapes',
      variant: 'angle-sum',
      angleA: solvedTotal.partA,
      angleB: solvedTotal.partB,
    },
  });

  // 2 Shape & Line of Symmetry problems (from G4_SHAPES, trapezoid is Isosceles Trapezoid)
  const pickedShapes = pickUnique(G4_SHAPES, 2, (s) => `shape-${s.id}`, usedKeys);
  for (const shape of pickedShapes) {
    problems.push({
      id: problems.length + 1,
      prompt: `How many lines of symmetry does this ${shape.name} have? Draw them on the figure.`,
      answer: `${shape.symmetryCount} ${shape.symmetryCount === 1 ? 'line' : 'lines'} of symmetry`,
      stepsSummary: shape.summary,
      visual: {
        kind: 'g4-angles-shapes',
        variant: 'shape-symmetry',
        angleA: 0,
        shapeId: shape.id,
        shapeLabel: shape.name,
      },
    });
  }

  return {
    title: 'Angles, Protractors & Symmetry Practice',
    subtitle: 'Unit 7 · Elementary Math · Grade 4 (4.MD.C, 4.G.A)',
    directions:
      'Read the 0° scale matching the base ray to measure angles, add or subtract adjacent angles, and find lines of symmetry on polygons.',
    columns: 2,
    problems: applyWorksheetAntiAdjacency(problems),
  };
}
