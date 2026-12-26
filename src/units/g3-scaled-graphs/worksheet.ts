import type {
  WorksheetProblem,
  WorksheetSpec,
  WorksheetVisual,
} from '../../components/worksheet/types.ts';
import { applyWorksheetAntiAdjacency } from '../../math/antiAdjacency.ts';
import {
  buildGraphQuestion,
  cloneDataset,
  SCALED_GRAPH_DATASETS,
  type GraphQuestionKind,
  type GraphScale,
  type GraphViewMode,
} from '../../math/g3ScaledGraphs.ts';

function randInt(min: number, max: number, rng: () => number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

interface Blueprint {
  datasetIdx: number;
  graphType: GraphViewMode;
  scale: GraphScale;
  kind: GraphQuestionKind;
  useTwoCatTotal?: boolean;
}

const BLUEPRINTS: readonly Blueprint[] = [
  { datasetIdx: 0, graphType: 'picture', scale: 2, kind: 'read' },
  { datasetIdx: 1, graphType: 'bar', scale: 5, kind: 'compare' },
  { datasetIdx: 2, graphType: 'picture', scale: 10, kind: 'total', useTwoCatTotal: true },
  { datasetIdx: 3, graphType: 'bar', scale: 2, kind: 'read' },
  { datasetIdx: 0, graphType: 'picture', scale: 5, kind: 'compare' },
  { datasetIdx: 1, graphType: 'bar', scale: 10, kind: 'total', useTwoCatTotal: false },
];

export function buildG3ScaledGraphsWorksheet(): WorksheetSpec {
  const rng = Math.random;
  const usedSignatures = new Set<string>();
  const problems: WorksheetProblem[] = [];

  for (let i = 0; i < BLUEPRINTS.length; i++) {
    const bp = BLUEPRINTS[i];
    const template = SCALED_GRAPH_DATASETS[bp.datasetIdx % SCALED_GRAPH_DATASETS.length];
    let dataset = cloneDataset(template, bp.scale);
    let question = buildGraphQuestion(
      dataset,
      bp.kind,
      0,
      bp.kind === 'read' ? undefined : 1,
      bp.graphType
    );

    for (let attempt = 0; attempt < 40; attempt++) {
      const nextCats = template.categories.map((cat) => ({
        ...cat,
        iconCount: randInt(1, 8, rng),
      }));

      // Ensure variety so comparisons have a non-zero difference
      if (nextCats.every((c) => c.iconCount === nextCats[0].iconCount)) {
        nextCats[0].iconCount = nextCats[0].iconCount < 8 ? nextCats[0].iconCount + 1 : 7;
      }

      dataset = { ...template, scale: bp.scale, categories: nextCats };
      const catAIdx = randInt(0, nextCats.length - 1, rng);
      let catBIdx: number | undefined;

      if (bp.kind === 'compare') {
        catBIdx = (catAIdx + randInt(1, nextCats.length - 1, rng)) % nextCats.length;
        if (nextCats[catAIdx].iconCount === nextCats[catBIdx].iconCount) continue;
      } else if (bp.kind === 'total' && bp.useTwoCatTotal) {
        catBIdx = (catAIdx + randInt(1, nextCats.length - 1, rng)) % nextCats.length;
      }

      question = buildGraphQuestion(dataset, bp.kind, catAIdx, catBIdx, bp.graphType);
      const signature = `${bp.graphType}|${bp.scale}|${bp.kind}|${dataset.id}|${question.answer}|${nextCats.map((c) => c.iconCount).join(',')}`;
      if (!usedSignatures.has(signature)) {
        usedSignatures.add(signature);
        break;
      }
    }

    const graphWord = bp.graphType === 'picture' ? 'picture graph' : 'bar graph';
    const visualData: WorksheetVisual = {
      kind: 'g3-scaled-graphs',
      graphType: bp.graphType,
      scale: bp.scale,
      title: dataset.title,
      symbolLabel: dataset.unitWord,
      categories: dataset.categories.map((c) => ({
        label: c.label,
        iconCount: c.iconCount,
      })),
    };

    problems.push({
      id: i + 1,
      prompt: `Use the ${graphWord} (${dataset.title}, scale = ${bp.scale}). ${question.prompt}`,
      answer: `${question.answer} ${dataset.unitWord}`,
      stepsSummary: `Key: 1 ${bp.graphType === 'picture' ? 'symbol' : 'gridline'} = ${bp.scale} ${dataset.unitWord}. ${question.explanation}`,
      visual: visualData,
    });
  }

  return {
    title: 'Scaled Picture & Bar Graphs',
    subtitle: 'Grade 3 · Unit 1B · 3.MD.B.3',
    directions:
      'Always read the scale key first! Multiply the number of symbols (on a picture graph) or grid steps (on a bar graph) by the scale to find each category value.',
    columns: 2,
    problems: applyWorksheetAntiAdjacency(problems),
  };
}
