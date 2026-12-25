export type G1Unit1Tab = 'within-10' | 'data-charts';
export type Within10Op = 'add' | 'sub';
export type G1DataQuestionKind =
  | 'total-two'
  | 'total-all'
  | 'how-many-more'
  | 'how-many-fewer'
  | 'most'
  | 'fewest';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export interface DiagnosticFeedback {
  ok: boolean;
  kind:
    | 'correct'
    | 'invalid'
    | 'wrong-operation'
    | 'off-by-one'
    | 'wrong-category'
    | 'wrong';
  message: string;
}

export interface Within10Preset {
  id: string;
  label: string;
  op: Within10Op;
  a: number;
  b: number;
  note: string;
}

export const WITHIN_10_PRESETS: readonly Within10Preset[] = [
  {
    id: 'partners-10-6-4',
    label: '6 + 4 (Make 10)',
    op: 'add',
    a: 6,
    b: 4,
    note: '6 and 4 are partners of 10 that fill the whole 10-frame.',
  },
  {
    id: 'doubles-4-4',
    label: '4 + 4 (Doubles)',
    op: 'add',
    a: 4,
    b: 4,
    note: 'Two equal groups of 4 make 8.',
  },
  {
    id: 'count-on-5-3',
    label: '5 + 3 (5 and More)',
    op: 'add',
    a: 5,
    b: 3,
    note: 'Fill the top row of 5, then count on 3 more.',
  },
  {
    id: 'count-on-7-2',
    label: '7 + 2 (Count On)',
    op: 'add',
    a: 7,
    b: 2,
    note: 'Start at 7 and count on 2 steps.',
  },
  {
    id: 'sub-10-3',
    label: '10 − 3 (From 10)',
    op: 'sub',
    a: 10,
    b: 3,
    note: 'Start with a full 10-frame and take away 3.',
  },
  {
    id: 'sub-9-4',
    label: '9 − 4 (Take Away)',
    op: 'sub',
    a: 9,
    b: 4,
    note: 'Start with 9 counters and cross out 4.',
  },
];

export interface Within10Step {
  stepNumber: number;
  title: string;
  narration: string;
  promptTitle: string;
  promptTip: string;
  revealPartA: boolean;
  revealPartB: boolean;
  revealAnswer: boolean;
}

export interface Within10Solution {
  op: Within10Op;
  a: number;
  b: number;
  tenFrameA: number;
  tenFrameB: number;
  answer: number;
  strategyLabel: string;
  equationText: string;
  questionEquationText: string;
  guidedHint: string;
  steps: Within10Step[];
}

export interface G1DataCategory {
  label: string;
  count: number;
}

export interface G1DataDataset {
  id: string;
  title: string;
  itemSingular: string;
  itemPlural: string;
  graphType: 'picture' | 'bar';
  categories: [G1DataCategory, G1DataCategory, G1DataCategory];
}

export const G1_DATA_DATASETS: readonly G1DataDataset[] = [
  {
    id: 'lunch-choices',
    title: 'Favorite Lunch Choices',
    itemSingular: 'vote',
    itemPlural: 'votes',
    graphType: 'bar',
    categories: [
      { label: 'Pizza', count: 7 },
      { label: 'Tacos', count: 4 },
      { label: 'Pasta', count: 2 },
    ],
  },
  {
    id: 'playground-games',
    title: 'Recess Games Survey',
    itemSingular: 'student',
    itemPlural: 'students',
    graphType: 'picture',
    categories: [
      { label: 'Swings', count: 6 },
      { label: 'Slide', count: 9 },
      { label: 'Tag', count: 3 },
    ],
  },
  {
    id: 'classroom-pets',
    title: 'Class Pet Votes',
    itemSingular: 'vote',
    itemPlural: 'votes',
    graphType: 'bar',
    categories: [
      { label: 'Turtle', count: 5 },
      { label: 'Fish', count: 8 },
      { label: 'Rabbit', count: 4 },
    ],
  },
];

export interface G1DataStep {
  stepNumber: number;
  title: string;
  narration: string;
  promptTitle: string;
  promptTip: string;
  revealAnswer: boolean;
}

export type G1ChartView = 'tally' | 'picture' | 'bar';

export interface G1DataQuestion {
  datasetId: string;
  chartView: G1ChartView;
  kind: G1DataQuestionKind;
  prompt: string;
  answer: number;
  answerLabel: string;
  catA: G1DataCategory;
  catB?: G1DataCategory;
  dataset: G1DataDataset;
  steps: G1DataStep[];
}

export type G1Unit1SprintProblem =
  | {
      kind: 'within-10';
      key: string;
      tab: 'within-10';
      solution: Within10Solution;
      prompt: string;
      answer: string;
    }
  | {
      kind: 'data-charts';
      key: string;
      tab: 'data-charts';
      question: G1DataQuestion;
      prompt: string;
      answer: string;
    };

export function formatG1ItemWord(count: number, singular: string, plural?: string): string {
  const pluralForm = plural ?? `${singular}s`;
  return count === 1 ? `1 ${singular}` : `${count} ${pluralForm}`;
}

export function validateWithin10(op: Within10Op, a: number, b: number): ValidationResult {
  if (!Number.isInteger(a) || !Number.isInteger(b)) {
    return { valid: false, error: 'Enter whole numbers between 0 and 10.' };
  }
  if (a < 0 || a > 10 || b < 0 || b > 10) {
    return { valid: false, error: 'Keep both numbers between 0 and 10.' };
  }
  if (op === 'add' && a + b > 10) {
    return { valid: false, error: 'For Within 10, keep the sum at 10 or less.' };
  }
  if (op === 'sub' && a < b) {
    return { valid: false, error: 'For subtraction, the starting number must be greater than or equal to the amount taken away.' };
  }
  return { valid: true };
}

export function solveWithin10(op: Within10Op, a: number, b: number): Within10Solution {
  const check = validateWithin10(op, a, b);
  if (!check.valid) {
    throw new Error(check.error ?? 'Invalid within-10 inputs.');
  }

  if (op === 'add') {
    const answer = a + b;
    const larger = Math.max(a, b);
    const smaller = Math.min(a, b);

    let strategyLabel = 'Count On';
    let guidedHint = `Start at ${larger} on the 10-frame and count on ${formatG1ItemWord(smaller, 'counter')}.`;

    if (answer === 10) {
      strategyLabel = 'Partners of 10';
      guidedHint = `Both parts fill the entire 10-frame with zero empty spaces.`;
    } else if (a > 0 && a === b) {
      strategyLabel = 'Doubles';
      guidedHint = `Notice two equal parts of ${a}. Count both groups together.`;
    } else if (larger === 5 && smaller > 0) {
      strategyLabel = '5 and Some More';
      guidedHint = `The top row holds 5 counters. Count on ${formatG1ItemWord(smaller, 'counter')} in the bottom row.`;
    }

    const steps: Within10Step[] = [
      {
        stepNumber: 1,
        title: `Show ${a} on the 10-frame`,
        narration: `Place ${formatG1ItemWord(a, 'counter')} in the 10-frame to start.`,
        promptTitle: `Step 1: Place the first part (${a})`,
        promptTip: 'Fill spaces from left to right starting in the top row.',
        revealPartA: true,
        revealPartB: false,
        revealAnswer: false,
      },
      {
        stepNumber: 2,
        title: `Add ${b} more`,
        narration: `Add ${formatG1ItemWord(b, 'more counter', 'more counters')} to the 10-frame (${strategyLabel}).`,
        promptTitle: `Step 2: Add the second part (+ ${b})`,
        promptTip: guidedHint,
        revealPartA: true,
        revealPartB: true,
        revealAnswer: false,
      },
      {
        stepNumber: 3,
        title: 'Find the total',
        narration: `Counting all filled spaces gives ${formatG1ItemWord(answer, 'counter')}: ${a} + ${b} = ${answer}.`,
        promptTitle: `Step 3: Solve ${a} + ${b} = ?`,
        promptTip: 'Count the top row of 5 first if it is full, then count the remaining counters.',
        revealPartA: true,
        revealPartB: true,
        revealAnswer: true,
      },
    ];

    return {
      op,
      a,
      b,
      tenFrameA: a,
      tenFrameB: b,
      answer,
      strategyLabel,
      equationText: `${a} + ${b} = ${answer}`,
      questionEquationText: `${a} + ${b} = ?`,
      guidedHint,
      steps,
    };
  }

  const answer = a - b;
  const strategyLabel = a === 10 ? 'Take From 10' : 'Take Away';
  const guidedHint =
    a === 10
      ? `Start with a full 10-frame and cross out ${formatG1ItemWord(b, 'counter')}. Count the uncrossed counters.`
      : `Start with ${formatG1ItemWord(a, 'counter')} and take away ${formatG1ItemWord(b, 'counter')}.`;

  const steps: Within10Step[] = [
    {
      stepNumber: 1,
      title: `Start with ${a}`,
      narration: `Put ${formatG1ItemWord(a, 'counter')} in the 10-frame as the starting whole.`,
      promptTitle: `Step 1: Start with ${a} in the 10-frame`,
      promptTip: 'Check how many spaces are filled before taking any away.',
      revealPartA: true,
      revealPartB: false,
      revealAnswer: false,
    },
    {
      stepNumber: 2,
      title: `Take away ${b}`,
      narration: `Cross out ${formatG1ItemWord(b, 'counter')} to show subtracting ${b}.`,
      promptTitle: `Step 2: Cross out ${b} from ${a}`,
      promptTip: guidedHint,
      revealPartA: true,
      revealPartB: true,
      revealAnswer: false,
    },
    {
      stepNumber: 3,
      title: 'Count what is left',
      narration: `${formatG1ItemWord(answer, 'counter')} ${answer === 1 ? 'remains' : 'remain'}: ${a} − ${b} = ${answer}.`,
      promptTitle: `Step 3: Solve ${a} − ${b} = ?`,
      promptTip: 'Count only the counters that were not crossed out.',
      revealPartA: true,
      revealPartB: true,
      revealAnswer: true,
    },
  ];

  return {
    op,
    a,
    b,
    tenFrameA: answer,
    tenFrameB: b,
    answer,
    strategyLabel,
    equationText: `${a} − ${b} = ${answer}`,
    questionEquationText: `${a} − ${b} = ?`,
    guidedHint,
    steps,
  };
}

export function getWithin10Feedback(raw: string, sol: Within10Solution): DiagnosticFeedback {
  const trimmed = raw.trim();
  if (!trimmed || !/^-?\d+$/.test(trimmed)) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Enter a whole number from 0 to 10.',
    };
  }
  const guess = Number.parseInt(trimmed, 10);
  if (guess === sol.answer) {
    return {
      ok: true,
      kind: 'correct',
      message: `Great job! ${sol.equationText}.`,
    };
  }

  if (sol.op === 'add') {
    if (sol.a !== sol.b && guess === Math.abs(sol.a - sol.b)) {
      return {
        ok: false,
        kind: 'wrong-operation',
        message: 'Check the plus sign (+)! Put both parts together instead of subtracting.',
      };
    }
    if (Math.abs(guess - sol.answer) === 1) {
      return {
        ok: false,
        kind: 'off-by-one',
        message: 'So close — off by 1! Recount each counter on the 10-frame.',
      };
    }
    return {
      ok: false,
      kind: 'wrong',
      message: sol.guidedHint,
    };
  }

  // sub
  if (sol.b > 0 && guess === sol.a + sol.b) {
    return {
      ok: false,
      kind: 'wrong-operation',
      message: 'Check the minus sign (−)! Take counters away instead of adding them.',
    };
  }
  if (Math.abs(guess - sol.answer) === 1) {
    return {
      ok: false,
      kind: 'off-by-one',
      message: 'Almost! You are off by 1. Recount the counters that stay.',
    };
  }
  return {
    ok: false,
    kind: 'wrong',
    message: sol.guidedHint,
  };
}

export function buildG1DataQuestion(
  dataset: G1DataDataset,
  kind: G1DataQuestionKind,
  idxA = 0,
  idxB = 1,
  chartView: G1ChartView = 'tally'
): G1DataQuestion {
  const cats = dataset.categories;
  const safeA = cats[((idxA % cats.length) + cats.length) % cats.length];
  let safeB = cats[((idxB % cats.length) + cats.length) % cats.length];
  if (safeB.label === safeA.label) {
    safeB = cats[(idxA + 1) % cats.length];
  }
  const unitSingular =
    chartView === 'tally'
      ? 'tally mark'
      : chartView === 'picture'
        ? 'picture symbol'
        : 'bar square';
  const unitPlural =
    chartView === 'tally'
      ? 'tally marks'
      : chartView === 'picture'
        ? 'picture symbols'
        : 'bar squares';

  if (kind === 'most') {
    const best = cats.reduce((m, c) => (c.count > m.count ? c : m), cats[0]);
    return {
      datasetId: dataset.id,
      chartView,
      kind,
      prompt: `On "${dataset.title}", how many ${dataset.itemPlural} does the most popular category (${best.label}) have?`,
      answer: best.count,
      answerLabel: String(best.count),
      catA: best,
      dataset,
      steps: [
        {
          stepNumber: 1,
          title:
            chartView === 'tally'
              ? 'Find the longest tally'
              : chartView === 'picture'
                ? 'Find the longest row'
                : 'Find the longest bar',
          narration: `Look across all 3 categories on "${dataset.title}" to see ${best.label} has the most.`,
          promptTitle: `Step 1: Find ${best.label} on the chart`,
          promptTip: `Each ${unitSingular} counts as 1.`,
          revealAnswer: false,
        },
        {
          stepNumber: 2,
          title:
            chartView === 'tally'
              ? 'Count the tally marks'
              : chartView === 'picture'
                ? 'Count the picture symbols'
                : 'Count the bar squares',
          narration: `${best.label} has ${formatG1ItemWord(best.count, dataset.itemSingular, dataset.itemPlural)}.`,
          promptTitle: `Step 2: How many ${dataset.itemPlural} does ${best.label} have?`,
          promptTip:
            chartView === 'tally'
              ? 'Count by 5s for tally bundles, then count the extra single marks.'
              : chartView === 'picture'
                ? 'Count each picture symbol from left to right along the row.'
                : 'Count each bar square from left to right to the end of the bar.',
          revealAnswer: true,
        },
      ],
    };
  }

  if (kind === 'fewest') {
    const lowest = cats.reduce((m, c) => (c.count < m.count ? c : m), cats[0]);
    return {
      datasetId: dataset.id,
      chartView,
      kind,
      prompt: `On "${dataset.title}", how many ${dataset.itemPlural} does the category with the fewest (${lowest.label}) have?`,
      answer: lowest.count,
      answerLabel: String(lowest.count),
      catA: lowest,
      dataset,
      steps: [
        {
          stepNumber: 1,
          title:
            chartView === 'tally'
              ? 'Find the shortest tally'
              : chartView === 'picture'
                ? 'Find the shortest row'
                : 'Find the shortest bar',
          narration: `Compare all 3 categories on "${dataset.title}" to spot ${lowest.label} with the fewest.`,
          promptTitle: `Step 1: Find ${lowest.label} on the chart`,
          promptTip: `Each ${unitSingular} counts as 1.`,
          revealAnswer: false,
        },
        {
          stepNumber: 2,
          title:
            chartView === 'tally'
              ? 'Count the tally marks'
              : chartView === 'picture'
                ? 'Count the picture symbols'
                : 'Count the bar squares',
          narration: `${lowest.label} has ${formatG1ItemWord(lowest.count, dataset.itemSingular, dataset.itemPlural)}.`,
          promptTitle: `Step 2: How many ${dataset.itemPlural} does ${lowest.label} have?`,
          promptTip: `Count each ${unitSingular} carefully from left to right.`,
          revealAnswer: true,
        },
      ],
    };
  }

  if (kind === 'total-two') {
    const total = safeA.count + safeB.count;
    return {
      datasetId: dataset.id,
      chartView,
      kind,
      prompt: `On "${dataset.title}", how many ${dataset.itemPlural} are in ${safeA.label} and ${safeB.label} together?`,
      answer: total,
      answerLabel: String(total),
      catA: safeA,
      catB: safeB,
      dataset,
      steps: [
        {
          stepNumber: 1,
          title: 'Read both category counts',
          narration: `${safeA.label} has ${safeA.count} and ${safeB.label} has ${safeB.count}.`,
          promptTitle: `Step 1: Find the counts for ${safeA.label} and ${safeB.label}`,
          promptTip: 'Read one category at a time before combining.',
          revealAnswer: false,
        },
        {
          stepNumber: 2,
          title: 'Add both categories',
          narration: `Add ${safeA.count} + ${safeB.count} = ${total} ${dataset.itemPlural} altogether.`,
          promptTitle: `Step 2: Combine ${safeA.label} and ${safeB.label}`,
          promptTip: '"Together" means add both counts.',
          revealAnswer: true,
        },
      ],
    };
  }

  if (kind === 'total-all') {
    const total = cats[0].count + cats[1].count + cats[2].count;
    return {
      datasetId: dataset.id,
      chartView,
      kind,
      prompt: `On "${dataset.title}", how many ${dataset.itemPlural} are there in all 3 categories combined?`,
      answer: total,
      answerLabel: String(total),
      catA: cats[0],
      catB: cats[1],
      dataset,
      steps: [
        {
          stepNumber: 1,
          title: 'Read all three counts',
          narration: `${cats[0].label} has ${cats[0].count}, ${cats[1].label} has ${cats[1].count}, and ${cats[2].label} has ${cats[2].count}.`,
          promptTitle: 'Step 1: Count all three categories',
          promptTip: 'Add two categories first, then add the third category.',
          revealAnswer: false,
        },
        {
          stepNumber: 2,
          title: 'Find the grand total',
          narration: `${cats[0].count} + ${cats[1].count} + ${cats[2].count} = ${total} ${dataset.itemPlural} in all.`,
          promptTitle: 'Step 2: What is the total across all 3 categories?',
          promptTip: 'Combine all three counts carefully.',
          revealAnswer: true,
        },
      ],
    };
  }

  const higher = safeA.count >= safeB.count ? safeA : safeB;
  const lower = safeA.count >= safeB.count ? safeB : safeA;
  const diff = higher.count - lower.count;

  if (kind === 'how-many-more') {
    return {
      datasetId: dataset.id,
      chartView,
      kind,
      prompt: `On "${dataset.title}", how many more ${dataset.itemPlural} does ${higher.label} have than ${lower.label}?`,
      answer: diff,
      answerLabel: String(diff),
      catA: higher,
      catB: lower,
      dataset,
      steps: [
        {
          stepNumber: 1,
          title: 'Compare the two categories',
          narration: `${higher.label} has ${higher.count} and ${lower.label} has ${lower.count}.`,
          promptTitle: `Step 1: Match ${higher.label} and ${lower.label}`,
          promptTip: 'Line up the two categories and count the extra ones.',
          revealAnswer: false,
        },
        {
          stepNumber: 2,
          title: 'Find the difference',
          narration: `${higher.count} − ${lower.count} = ${diff}, so ${higher.label} has ${formatG1ItemWord(diff, dataset.itemSingular, dataset.itemPlural)} more.`,
          promptTitle: `Step 2: How many more does ${higher.label} have?`,
          promptTip: 'Subtract the smaller count from the larger count.',
          revealAnswer: true,
        },
      ],
    };
  }

  return {
    datasetId: dataset.id,
    chartView,
    kind,
    prompt: `On "${dataset.title}", how many fewer ${dataset.itemPlural} does ${lower.label} have than ${higher.label}?`,
    answer: diff,
    answerLabel: String(diff),
    catA: lower,
    catB: higher,
    dataset,
    steps: [
      {
        stepNumber: 1,
        title: 'Compare the two categories',
        narration: `${lower.label} has ${lower.count} and ${higher.label} has ${higher.count}.`,
        promptTitle: `Step 1: Match ${lower.label} and ${higher.label}`,
        promptTip: `Find how many ${unitPlural} are missing to reach the larger category.`,
        revealAnswer: false,
      },
      {
        stepNumber: 2,
        title: 'Find the difference',
        narration: `${higher.count} − ${lower.count} = ${diff}, so ${lower.label} has ${formatG1ItemWord(diff, dataset.itemSingular, dataset.itemPlural)} fewer.`,
        promptTitle: `Step 2: How many fewer does ${lower.label} have?`,
        promptTip: 'Subtract the smaller count from the larger count.',
        revealAnswer: true,
      },
    ],
  };
}

export function getG1DataFeedback(raw: string, q: G1DataQuestion): DiagnosticFeedback {
  const trimmed = raw.trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) {
    return { ok: false, kind: 'invalid', message: 'Enter a whole number.' };
  }
  const view: G1ChartView = q.chartView ?? 'tally';
  const unitSingular =
    view === 'tally'
      ? 'tally mark'
      : view === 'picture'
        ? 'picture symbol'
        : 'bar square';
  const unitPlural =
    view === 'tally'
      ? 'tally marks'
      : view === 'picture'
        ? 'picture symbols'
        : 'bar squares';

  const guess = Number.parseInt(trimmed, 10);
  if (guess === q.answer) {
    return {
      ok: true,
      kind: 'correct',
      message: `Nice reading! Each ${unitSingular} on the chart equals 1.`,
    };
  }

  if ((q.kind === 'how-many-more' || q.kind === 'how-many-fewer') && q.catB) {
    const sum = q.catA.count + q.catB.count;
    if (guess === sum) {
      return {
        ok: false,
        kind: 'wrong-operation',
        message: 'You added both categories! To find "how many more" or "how many fewer", find the difference by subtracting.',
      };
    }
    if (guess === q.catA.count || guess === q.catB.count) {
      return {
        ok: false,
        kind: 'wrong-category',
        message: 'That is the count for just one category. Compare both categories to find how far apart they are.',
      };
    }
  }

  if (q.kind === 'total-two' && q.catB) {
    const diff = Math.abs(q.catA.count - q.catB.count);
    if (guess === diff) {
      return {
        ok: false,
        kind: 'wrong-operation',
        message: '"Together" means combine both categories by adding, not subtracting!',
      };
    }
  }

  if (q.kind === 'total-all') {
    const cats = q.dataset.categories;
    if (
      guess === cats[0].count + cats[1].count ||
      guess === cats[0].count + cats[2].count ||
      guess === cats[1].count + cats[2].count
    ) {
      return {
        ok: false,
        kind: 'wrong-category',
        message: 'You only added two categories! Make sure to include all 3 categories in the total.',
      };
    }
  }

  const otherCat = q.dataset.categories.find(
    (c) => c.count === guess && c.label !== q.catA.label && c.label !== q.catB?.label
  );
  if (otherCat && (q.kind === 'most' || q.kind === 'fewest')) {
    return {
      ok: false,
      kind: 'wrong-category',
      message: `That is the count for ${otherCat.label}. Check which category the question asked about!`,
    };
  }

  if (Math.abs(guess - q.answer) === 1) {
    return {
      ok: false,
      kind: 'off-by-one',
      message: `Off by 1! Recount each ${unitSingular} carefully.`,
    };
  }

  const kindAdvice =
    q.kind === 'total-two'
      ? `Count the ${unitPlural} for ${q.catA.label} and ${q.catB?.label ?? 'the second category'}, then add them together.`
      : q.kind === 'total-all'
        ? `Count the ${unitPlural} in all 3 categories, then add all three counts together.`
        : q.kind === 'how-many-more' || q.kind === 'how-many-fewer'
          ? `Count the ${unitPlural} for both categories on the chart, then subtract to find the difference.`
          : q.kind === 'most'
            ? `Find the category with the most ${unitPlural} on the chart and count each ${unitSingular}.`
            : `Find the category with the fewest ${unitPlural} on the chart and count each ${unitSingular}.`;

  return {
    ok: false,
    kind: 'wrong',
    message: kindAdvice,
  };
}

export function getG1Unit1SprintKey(p: G1Unit1SprintProblem): string {
  return p.key;
}

function pickInt(min: number, max: number, rng: () => number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function generateG1Unit1SprintProblem(
  filter: 'all' | G1Unit1Tab = 'all',
  rng: () => number = Math.random,
  prevKey?: string
): G1Unit1SprintProblem {
  const dataKinds: readonly G1DataQuestionKind[] = [
    'total-two',
    'total-all',
    'how-many-more',
    'how-many-fewer',
    'most',
    'fewest',
  ];

  for (let attempt = 0; attempt < 30; attempt++) {
    const useData = filter === 'data-charts' || (filter === 'all' && rng() < 0.35);

    if (useData) {
      const ds = G1_DATA_DATASETS[pickInt(0, G1_DATA_DATASETS.length - 1, rng)];
      const kind = dataKinds[pickInt(0, dataKinds.length - 1, rng)];
      const idxA = pickInt(0, ds.categories.length - 1, rng);
      const idxB = (idxA + pickInt(1, ds.categories.length - 1, rng)) % ds.categories.length;
      const question = buildG1DataQuestion(ds, kind, idxA, idxB);
      const key = `g1-data-${ds.id}-${kind}-${question.catA.label}-${question.catB?.label ?? 'none'}`;
      if (key === prevKey && attempt < 25) continue;
      return {
        kind: 'data-charts',
        key,
        tab: 'data-charts',
        question,
        prompt: question.prompt,
        answer: question.answerLabel,
      };
    }

    const op: Within10Op = rng() < 0.55 ? 'add' : 'sub';
    const a = op === 'add' ? pickInt(1, 9, rng) : pickInt(3, 10, rng);
    const b = op === 'add' ? pickInt(1, 10 - a, rng) : pickInt(1, a - 1, rng);
    const sol = solveWithin10(op, a, b);
    const key = `g1-w10-${op}-${a}-${b}`;
    if (key === prevKey && attempt < 25) continue;
    return {
      kind: 'within-10',
      key,
      tab: 'within-10',
      solution: sol,
      prompt: `Solve: ${sol.questionEquationText}`,
      answer: String(sol.answer),
    };
  }

  const fallback = solveWithin10('add', 6, 4);
  return {
    kind: 'within-10',
    key: 'g1-w10-add-6-4-fallback',
    tab: 'within-10',
    solution: fallback,
    prompt: `Solve: ${fallback.questionEquationText}`,
    answer: String(fallback.answer),
  };
}
