export type GraphScale = 2 | 5 | 10;
export type GraphViewMode = 'picture' | 'bar';
export type GraphType = GraphViewMode;
export type CategoryRole = 'slate' | 'amber' | 'emerald' | 'indigo';
export type GraphQuestionKind = 'read' | 'compare' | 'total';

export interface ScaledGraphCategory {
  id: string;
  label: string;
  iconCount: number; // integer 1..8
  role: CategoryRole;
}

export interface ScaledGraphDataset {
  id: string;
  title: string;
  symbolName: string;
  symbolPlural: string;
  unitWord: string;
  scale: GraphScale;
  categories: ScaledGraphCategory[];
}

export const GRAPH_SCALES: readonly GraphScale[] = [2, 5, 10] as const;

export const SCALED_GRAPH_DATASETS: readonly ScaledGraphDataset[] = [
  {
    id: 'fruit',
    title: 'Favorite Fruit',
    symbolName: 'dot',
    symbolPlural: 'dots',
    unitWord: 'students',
    scale: 5,
    categories: [
      { id: 'apples', label: 'Apples', iconCount: 6, role: 'slate' },
      { id: 'bananas', label: 'Bananas', iconCount: 4, role: 'amber' },
      { id: 'grapes', label: 'Grapes', iconCount: 7, role: 'emerald' },
      { id: 'oranges', label: 'Oranges', iconCount: 3, role: 'indigo' },
    ],
  },
  {
    id: 'pets',
    title: 'Class Pets',
    symbolName: 'dot',
    symbolPlural: 'dots',
    unitWord: 'pets',
    scale: 2,
    categories: [
      { id: 'dogs', label: 'Dogs', iconCount: 7, role: 'amber' },
      { id: 'cats', label: 'Cats', iconCount: 5, role: 'emerald' },
      { id: 'fish', label: 'Fish', iconCount: 4, role: 'indigo' },
      { id: 'birds', label: 'Birds', iconCount: 2, role: 'slate' },
    ],
  },
  {
    id: 'books',
    title: 'Books Read This Week',
    symbolName: 'dot',
    symbolPlural: 'dots',
    unitWord: 'books',
    scale: 5,
    categories: [
      { id: 'maya', label: 'Maya', iconCount: 5, role: 'emerald' },
      { id: 'leo', label: 'Leo', iconCount: 8, role: 'amber' },
      { id: 'sam', label: 'Sam', iconCount: 3, role: 'slate' },
      { id: 'nia', label: 'Nia', iconCount: 6, role: 'indigo' },
    ],
  },
  {
    id: 'trips',
    title: 'Field Trip Votes',
    symbolName: 'dot',
    symbolPlural: 'dots',
    unitWord: 'votes',
    scale: 10,
    categories: [
      { id: 'zoo', label: 'Zoo', iconCount: 6, role: 'amber' },
      { id: 'museum', label: 'Museum', iconCount: 4, role: 'slate' },
      { id: 'farm', label: 'Farm', iconCount: 3, role: 'emerald' },
      { id: 'park', label: 'Park', iconCount: 7, role: 'indigo' },
    ],
  },
] as const;

export function getDatasetById(id?: string): ScaledGraphDataset {
  const found = SCALED_GRAPH_DATASETS.find((d) => d.id === id);
  return found ?? SCALED_GRAPH_DATASETS[0];
}

export function cloneDataset(
  dataset: ScaledGraphDataset,
  scaleOverride?: GraphScale
): ScaledGraphDataset {
  return {
    ...dataset,
    scale: scaleOverride ?? dataset.scale,
    categories: dataset.categories.map((c) => ({ ...c })),
  };
}

export function clampIconCount(value: number): number {
  const rounded = Math.round(value);
  if (rounded < 1) return 1;
  if (rounded > 8) return 8;
  return rounded;
}

export function getCategoryValue(cat: ScaledGraphCategory, scale: GraphScale): number {
  return cat.iconCount * scale;
}

export function getCategoryIconSum(dataset: ScaledGraphDataset): number {
  return dataset.categories.reduce((sum, c) => sum + c.iconCount, 0);
}

export function getDatasetTotal(dataset: ScaledGraphDataset): number {
  return getCategoryIconSum(dataset) * dataset.scale;
}

export interface GraphQuestion {
  kind: GraphQuestionKind;
  prompt: string;
  targetIds: string[];
  answer: number;
  iconCountAnswer: number;
  explanation: string;
  wrongOpAdd?: number;
  wrongOpSub?: number;
}

export function buildGraphQuestion(
  dataset: ScaledGraphDataset,
  kind: GraphQuestionKind,
  catAIdx: number,
  catBIdx?: number,
  graphType: GraphType = 'picture'
): GraphQuestion {
  const cats = dataset.categories;
  const count = cats.length;
  const safeA = ((Math.trunc(catAIdx) % count) + count) % count;
  const catA = cats[safeA];
  const scale = dataset.scale;

  if (kind === 'read') {
    const val = getCategoryValue(catA, scale);
    const unitWord =
      graphType === 'bar'
        ? catA.iconCount === 1
          ? 'grid step'
          : 'grid steps'
        : catA.iconCount === 1
          ? 'symbol'
          : 'symbols';
    return {
      kind: 'read',
      prompt:
        dataset.id === 'books'
          ? `How many books did ${catA.label} read?`
          : `How many ${dataset.unitWord} are shown for ${catA.label}?`,
      targetIds: [catA.id],
      answer: val,
      iconCountAnswer: catA.iconCount,
      explanation: `${catA.label} has ${catA.iconCount} ${unitWord} × ${scale} = ${val} ${dataset.unitWord}.`,
    };
  }

  if (kind === 'compare') {
    let safeB =
      catBIdx === undefined ? (safeA + 1) % count : ((Math.trunc(catBIdx) % count) + count) % count;
    if (safeB === safeA && count > 1) {
      safeB = (safeA + 1) % count;
    }
    const catB = cats[safeB];
    const [high, low] = catA.iconCount >= catB.iconCount ? [catA, catB] : [catB, catA];
    const highVal = getCategoryValue(high, scale);
    const lowVal = getCategoryValue(low, scale);
    const diffIcons = high.iconCount - low.iconCount;
    const answer = highVal - lowVal;

    const prompt =
      dataset.id === 'books'
        ? `How many more books did ${high.label} read than ${low.label}?`
        : dataset.id === 'trips'
          ? `How many more ${dataset.unitWord} went to ${high.label} than ${low.label}?`
          : dataset.id === 'pets'
            ? `How many more pets are ${high.label} than ${low.label}?`
            : `How many more ${dataset.unitWord} chose ${high.label} than ${low.label}?`;

    return {
      kind: 'compare',
      prompt,
      targetIds: [high.id, low.id],
      answer,
      iconCountAnswer: diffIcons,
      wrongOpAdd: highVal + lowVal,
      explanation: `${high.label} (${high.iconCount} × ${scale} = ${highVal}) − ${low.label} (${low.iconCount} × ${scale} = ${lowVal}) = ${answer} more ${dataset.unitWord}.`,
    };
  }

  // kind === 'total'
  if (catBIdx !== undefined && count > 1) {
    const safeB = ((Math.trunc(catBIdx) % count) + count) % count;
    if (safeB !== safeA) {
      const catB = cats[safeB];
      const valA = getCategoryValue(catA, scale);
      const valB = getCategoryValue(catB, scale);
      const iconSum = catA.iconCount + catB.iconCount;
      const answer = iconSum * scale;
      const prompt =
        dataset.id === 'books'
          ? `How many books did ${catA.label} and ${catB.label} read altogether?`
          : `How many ${dataset.unitWord} are in ${catA.label} and ${catB.label} altogether?`;

      return {
        kind: 'total',
        prompt,
        targetIds: [catA.id, catB.id],
        answer,
        iconCountAnswer: iconSum,
        wrongOpSub: Math.abs(valA - valB),
        explanation: `${catA.label} (${valA}) + ${catB.label} (${valB}) = ${answer} ${dataset.unitWord} altogether (${iconSum} × ${scale} = ${answer}).`,
      };
    }
  }

  const iconSum = getCategoryIconSum(dataset);
  const answer = iconSum * scale;
  const totalUnitWord =
    graphType === 'bar'
      ? iconSum === 1
        ? 'grid step'
        : 'grid steps'
      : iconSum === 1
        ? 'symbol'
        : 'symbols';
  return {
    kind: 'total',
    prompt: `How many ${dataset.unitWord} are there in all across the graph?`,
    targetIds: cats.map((c) => c.id),
    answer,
    iconCountAnswer: iconSum,
    explanation: `Add all categories: ${cats.map((c) => c.iconCount).join(' + ')} = ${iconSum} ${totalUnitWord}, then ${iconSum} × ${scale} = ${answer} ${dataset.unitWord}.`,
  };
}

export interface ScaledGraphFeedback {
  ok: boolean;
  kind: 'correct' | 'unscaled-count' | 'wrong-op-add' | 'wrong-op-sub' | 'invalid' | 'wrong';
  message: string;
}

export function getScaledGraphFeedback(
  userAnswer: string,
  q: GraphQuestion,
  scale: GraphScale,
  graphType?: GraphType
): ScaledGraphFeedback {
  const trimmed = userAnswer.trim();
  if (!trimmed || !/^-?\d+$/.test(trimmed)) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Enter a whole number to check your answer.',
    };
  }

  const parsed = Number.parseInt(trimmed, 10);

  if (parsed === q.answer) {
    return {
      ok: true,
      kind: 'correct',
      message: `Spot on! ${q.explanation}`,
    };
  }

  if (parsed === q.iconCountAnswer) {
    const countLabel =
      graphType === 'picture'
        ? parsed === 1
          ? 'symbol'
          : 'symbols'
        : graphType === 'bar'
          ? parsed === 1
            ? 'grid step'
            : 'grid steps'
          : 'symbols or grid steps';
    const unitEachLabel =
      graphType === 'picture'
        ? 'symbol'
        : graphType === 'bar'
          ? 'grid step'
          : 'symbol or gridline';
    return {
      ok: false,
      kind: 'unscaled-count',
      message: `Watch the scale key! ${parsed} is the count of ${countLabel}, not the scaled total. Each ${unitEachLabel} is worth ${scale}, so multiply ${parsed} × ${scale}.`,
    };
  }

  if (q.kind === 'compare' && q.wrongOpAdd !== undefined && parsed === q.wrongOpAdd) {
    return {
      ok: false,
      kind: 'wrong-op-add',
      message:
        'You added the two categories together! "How many more" asks for the difference — subtract the smaller value from the larger value.',
    };
  }

  if (q.kind === 'total' && q.wrongOpSub !== undefined && parsed === q.wrongOpSub) {
    return {
      ok: false,
      kind: 'wrong-op-sub',
      message:
        'You subtracted instead of adding! "Altogether" means combine the categories by adding them together.',
    };
  }

  const readUnitLabel =
    graphType === 'picture'
      ? 'symbols'
      : graphType === 'bar'
        ? 'grid steps'
        : 'symbols or grid steps';
  const guidance =
    q.kind === 'compare'
      ? `Find each highlighted category's value using ×${scale}, then subtract (don't add) the smaller scaled category count from the larger one.`
      : q.kind === 'total'
        ? `Find each highlighted category's value using ×${scale}, then add (don't subtract) the scaled category counts together.`
        : `Count the ${readUnitLabel} for the highlighted category and multiply by ×${scale}.`;

  return {
    ok: false,
    kind: 'wrong',
    message: `Not quite (${parsed}). ${guidance}`,
  };
}

export interface GraphDemoStep {
  stepNumber: number;
  title: string;
  narration: string;
  focusKey: boolean;
  focusIds: string[];
  showMultiply: boolean;
  showAnswer: boolean;
  formulaText: string;
}

export function buildGraphDemoSteps(
  dataset: ScaledGraphDataset,
  q: GraphQuestion,
  graphType: GraphType = 'picture'
): GraphDemoStep[] {
  const scale = dataset.scale;
  const targets = dataset.categories.filter((c) => q.targetIds.includes(c.id));
  const targetNames = targets.map((c) => c.label).join(' and ');
  const unitSingular = graphType === 'bar' ? 'step' : 'symbol';
  const unitPlural = graphType === 'bar' ? 'steps' : 'symbols';
  const unitWordFor = (n: number) => (n === 1 ? unitSingular : unitPlural);

  const keyFormula =
    graphType === 'bar'
      ? `Key: 1 grid step = ${scale} ${dataset.unitWord}`
      : `Key: 1 symbol = ${scale} ${dataset.unitWord}`;

  let countNarration = '';
  let countFormula = '';
  let multiplyNarration = '';
  let multiplyFormula = '';

  if (q.kind === 'read' && targets[0]) {
    const cat = targets[0];
    countNarration =
      graphType === 'bar'
        ? `Follow the bar to the gridlines for ${cat.label}: there ${cat.iconCount === 1 ? 'is' : 'are'} ${cat.iconCount} ${unitWordFor(cat.iconCount)}.`
        : `Count the symbols for ${cat.label}: there ${cat.iconCount === 1 ? 'is' : 'are'} ${cat.iconCount} ${unitWordFor(cat.iconCount)}.`;
    countFormula = `${cat.label} = ${cat.iconCount} ${unitWordFor(cat.iconCount)}`;
    multiplyNarration = `Each ${unitSingular} represents ${scale} ${dataset.unitWord}, so multiply ${cat.iconCount} × ${scale}.`;
    multiplyFormula = `${cat.iconCount} × ${scale} = ${q.answer}`;
  } else if (q.kind === 'compare' && targets.length >= 2) {
    const [high, low] =
      targets[0].iconCount >= targets[1].iconCount
        ? [targets[0], targets[1]]
        : [targets[1], targets[0]];
    const highVal = getCategoryValue(high, scale);
    const lowVal = getCategoryValue(low, scale);
    countNarration = `Count both categories: ${high.label} has ${high.iconCount} ${unitWordFor(high.iconCount)} and ${low.label} has ${low.iconCount} ${unitWordFor(low.iconCount)}. That is ${q.iconCountAnswer} more ${unitWordFor(q.iconCountAnswer)}.`;
    countFormula = `${high.iconCount} − ${low.iconCount} = ${q.iconCountAnswer} more ${unitWordFor(q.iconCountAnswer)}`;
    multiplyNarration = `Multiply by the scale (${scale}): ${high.label} is ${highVal} and ${low.label} is ${lowVal}. Or multiply ${q.iconCountAnswer} × ${scale}.`;
    multiplyFormula = `${highVal} − ${lowVal} = ${q.iconCountAnswer} × ${scale} = ${q.answer}`;
  } else {
    const countsList = targets.map((c) => `${c.label} (${c.iconCount})`).join(', ');
    const sumExpr = targets.map((c) => c.iconCount).join(' + ');
    countNarration = `Count the ${unitPlural} for ${targets.length === dataset.categories.length ? 'every category' : targetNames}: ${countsList}. Add them: ${sumExpr} = ${q.iconCountAnswer}.`;
    countFormula = `${sumExpr} = ${q.iconCountAnswer} ${unitWordFor(q.iconCountAnswer)}`;
    multiplyNarration = `Each ${unitSingular} is worth ${scale} ${dataset.unitWord}, so multiply the total ${unitPlural} by ${scale}: ${q.iconCountAnswer} × ${scale}.`;
    multiplyFormula = `${q.iconCountAnswer} × ${scale} = ${q.answer}`;
  }

  return [
    {
      stepNumber: 1,
      title: 'Read the Scale Key',
      narration:
        graphType === 'bar'
          ? `Always check the key first! Each grid step on the bar graph equals ${scale} ${dataset.unitWord}.`
          : `Always check the key first! Each symbol on the picture graph equals ${scale} ${dataset.unitWord}.`,
      focusKey: true,
      focusIds: [],
      showMultiply: false,
      showAnswer: false,
      formulaText: keyFormula,
    },
    {
      stepNumber: 2,
      title: graphType === 'bar' ? 'Read Bar Gridlines' : 'Count Picture Symbols',
      narration: countNarration,
      focusKey: false,
      focusIds: q.targetIds,
      showMultiply: false,
      showAnswer: false,
      formulaText: countFormula,
    },
    {
      stepNumber: 3,
      title: 'Multiply by the Scale',
      narration: multiplyNarration,
      focusKey: true,
      focusIds: q.targetIds,
      showMultiply: true,
      showAnswer: false,
      formulaText: multiplyFormula,
    },
    {
      stepNumber: 4,
      title: 'Answer the Question',
      narration: q.explanation,
      focusKey: false,
      focusIds: q.targetIds,
      showMultiply: true,
      showAnswer: true,
      formulaText: `Answer: ${q.answer} ${dataset.unitWord}`,
    },
  ];
}

export interface CuratedGraphDemo {
  id: string;
  label: string;
  datasetId: string;
  scale: GraphScale;
  graphType: GraphViewMode;
  kind: GraphQuestionKind;
  catAIdx: number;
  catBIdx?: number;
}

export const CURATED_GRAPH_DEMOS: readonly CuratedGraphDemo[] = [
  {
    id: 'demo-fruit-read',
    label: 'Fruit (×5 Read)',
    datasetId: 'fruit',
    scale: 5,
    graphType: 'picture',
    kind: 'read',
    catAIdx: 2, // Grapes (7 × 5 = 35)
  },
  {
    id: 'demo-pets-compare',
    label: 'Pets (×2 Compare)',
    datasetId: 'pets',
    scale: 2,
    graphType: 'bar',
    kind: 'compare',
    catAIdx: 0, // Dogs (7)
    catBIdx: 3, // Birds (2)
  },
  {
    id: 'demo-books-total',
    label: 'Books (×5 Total)',
    datasetId: 'books',
    scale: 5,
    graphType: 'picture',
    kind: 'total',
    catAIdx: 0, // Maya (5)
    catBIdx: 1, // Leo (8)
  },
  {
    id: 'demo-trips-compare',
    label: 'Trips (×10 Compare)',
    datasetId: 'trips',
    scale: 10,
    graphType: 'bar',
    kind: 'compare',
    catAIdx: 3, // Park (7)
    catBIdx: 2, // Farm (3)
  },
] as const;

export interface ScaledGraphSprintItem {
  key: string;
  dataset: ScaledGraphDataset;
  graphType: GraphViewMode;
  question: GraphQuestion;
}

export function generateScaledGraphSprintItem(
  rng: () => number = Math.random,
  prevKey?: string,
  graphTypeFilter?: GraphType
): ScaledGraphSprintItem {
  const buildOne = (bump: number): ScaledGraphSprintItem => {
    const templateIdx =
      (Math.floor(rng() * SCALED_GRAPH_DATASETS.length) + bump) % SCALED_GRAPH_DATASETS.length;
    const datasetTemplate = SCALED_GRAPH_DATASETS[templateIdx];
    const scaleIdx = (Math.floor(rng() * GRAPH_SCALES.length) + bump) % GRAPH_SCALES.length;
    const scale = GRAPH_SCALES[scaleIdx];
    const rolledGraphType: GraphViewMode = rng() < 0.5 ? 'picture' : 'bar';
    const graphType: GraphViewMode = graphTypeFilter ?? rolledGraphType;
    const kinds: readonly GraphQuestionKind[] = ['read', 'compare', 'total'];
    const kind = kinds[(Math.floor(rng() * kinds.length) + bump) % kinds.length];

    const categories = datasetTemplate.categories.map((cat) => ({
      ...cat,
      iconCount: Math.min(8, Math.max(1, Math.floor(rng() * 8) + 1)),
    }));

    // Ensure at least two categories differ so compare questions are meaningful
    if (categories.length >= 2 && categories.every((c) => c.iconCount === categories[0].iconCount)) {
      categories[0].iconCount = categories[0].iconCount < 8 ? categories[0].iconCount + 1 : categories[0].iconCount - 1;
    }

    const dataset: ScaledGraphDataset = {
      ...datasetTemplate,
      scale,
      categories,
    };

    const count = categories.length;
    const catAIdx = Math.floor(rng() * count) % count;

    let question: GraphQuestion;
    if (kind === 'read') {
      question = buildGraphQuestion(dataset, 'read', catAIdx, undefined, graphType);
    } else if (kind === 'compare') {
      let catBIdx = Math.floor(rng() * count) % count;
      if (catBIdx === catAIdx) catBIdx = (catAIdx + 1) % count;
      // Try to avoid a 0 difference when possible
      if (categories[catAIdx].iconCount === categories[catBIdx].iconCount) {
        const diffIdx = categories.findIndex((c) => c.iconCount !== categories[catAIdx].iconCount);
        if (diffIdx >= 0) catBIdx = diffIdx;
      }
      question = buildGraphQuestion(dataset, 'compare', catAIdx, catBIdx, graphType);
    } else {
      // total: mix 2-category totals and full-graph totals
      const useTwoCats = rng() < 0.7;
      if (useTwoCats) {
        let catBIdx = Math.floor(rng() * count) % count;
        if (catBIdx === catAIdx) catBIdx = (catAIdx + 1) % count;
        question = buildGraphQuestion(dataset, 'total', catAIdx, catBIdx, graphType);
      } else {
        question = buildGraphQuestion(dataset, 'total', catAIdx, undefined, graphType);
      }
    }

    const key = `${dataset.id}-${scale}-${graphType}-${question.kind}-${question.targetIds.join(',')}-${question.answer}`;
    return {
      key,
      dataset,
      graphType,
      question,
    };
  };

  let candidate = buildOne(0);
  for (let attempt = 1; attempt <= 12 && prevKey !== undefined && candidate.key === prevKey; attempt += 1) {
    candidate = buildOne(attempt > 8 ? attempt - 8 : 0);
  }
  return candidate;
}

export interface CustomGraphDemoInput {
  rawCounts: readonly string[];
  scale: GraphScale | number;
  graphType: GraphViewMode | string;
  kind: GraphQuestionKind | string;
  catAIdx: number;
  catBIdx?: number;
  categoryLabels?: readonly string[];
}

export type CustomGraphDemoValidation =
  | {
      valid: true;
      counts: [number, number, number, number];
      scale: GraphScale;
      graphType: GraphViewMode;
      kind: GraphQuestionKind;
      catAIdx: number;
      catBIdx?: number;
    }
  | {
      valid: false;
      error: string;
    };

export function validateCustomGraphDemo(
  input: CustomGraphDemoInput
): CustomGraphDemoValidation {
  if (!Array.isArray(input.rawCounts) || input.rawCounts.length !== 4) {
    return {
      valid: false,
      error: 'Enter symbol counts for all 4 categories.',
    };
  }

  const counts: number[] = [];
  for (let i = 0; i < 4; i += 1) {
    const label = input.categoryLabels?.[i] ?? `Category ${i + 1}`;
    const trimmed = String(input.rawCounts[i] ?? '').trim();
    if (!/^\d+$/.test(trimmed)) {
      return {
        valid: false,
        error: `${label}: enter a whole number from 1 to 8 (no decimals, signs, or letters).`,
      };
    }
    const parsed = Number.parseInt(trimmed, 10);
    if (parsed < 1 || parsed > 8) {
      return {
        valid: false,
        error: `${label}: symbol count must be between 1 and 8.`,
      };
    }
    counts.push(parsed);
  }

  if (input.scale !== 2 && input.scale !== 5 && input.scale !== 10) {
    return {
      valid: false,
      error: 'Choose a scale key of 2, 5, or 10.',
    };
  }

  if (input.graphType !== 'picture' && input.graphType !== 'bar') {
    return {
      valid: false,
      error: 'Choose either a picture graph or a bar graph.',
    };
  }

  if (input.kind !== 'read' && input.kind !== 'compare' && input.kind !== 'total') {
    return {
      valid: false,
      error: 'Choose a question kind: Read, Compare, or Total.',
    };
  }

  if (!Number.isInteger(input.catAIdx) || input.catAIdx < 0 || input.catAIdx > 3) {
    return {
      valid: false,
      error: 'Choose a valid target category.',
    };
  }

  if (input.kind === 'compare') {
    if (
      input.catBIdx === undefined ||
      !Number.isInteger(input.catBIdx) ||
      input.catBIdx < 0 ||
      input.catBIdx > 3
    ) {
      return {
        valid: false,
        error: 'Choose two categories to compare.',
      };
    }
    if (input.catAIdx === input.catBIdx) {
      return {
        valid: false,
        error: 'Pick two different categories to compare.',
      };
    }
  } else if (
    input.kind === 'total' &&
    input.catBIdx !== undefined &&
    (!Number.isInteger(input.catBIdx) || input.catBIdx < 0 || input.catBIdx > 3)
  ) {
    return {
      valid: false,
      error: 'Choose a valid second category.',
    };
  }

  return {
    valid: true,
    counts: counts as [number, number, number, number],
    scale: input.scale,
    graphType: input.graphType,
    kind: input.kind,
    catAIdx: input.catAIdx,
    catBIdx: input.kind === 'read' ? undefined : input.catBIdx,
  };
}
