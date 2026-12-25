export type G2Unit1Tab = 'within-20' | 'graphs';
export type Within20Op = 'add' | 'sub' | 'missing-addend';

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
    | 'missing-ten-trap'
    | 'reversed-sub'
    | 'wrong-category'
    | 'wrong';
  message: string;
}

export interface Within20Preset {
  id: string;
  label: string;
  op: Within20Op;
  a: number;
  b: number;
  note: string;
}

export const WITHIN_20_PRESETS: Within20Preset[] = [
  { id: 'make-10-8-5', label: '8 + 5 (Make 10)', op: 'add', a: 8, b: 5, note: 'Move 2 from 5 to fill the 10-frame: 10 + 3' },
  { id: 'make-10-9-6', label: '9 + 6 (Make 10)', op: 'add', a: 9, b: 6, note: 'Move 1 from 6 to make 10: 10 + 5' },
  { id: 'doubles-near-7-8', label: '7 + 8 (Doubles + 1)', op: 'add', a: 7, b: 8, note: '7 + 7 = 14, then 1 more' },
  { id: 'sub-14-6', label: '14 − 6 (Back to 10)', op: 'sub', a: 14, b: 6, note: 'Take 4 to land on 10, then take 2 more' },
  { id: 'sub-15-8', label: '15 − 8 (Back to 10)', op: 'sub', a: 15, b: 8, note: 'Take 5 to reach 10, then take 3 more' },
  { id: 'miss-9-16', label: '9 + ? = 16', op: 'missing-addend', a: 9, b: 16, note: 'Jump 1 to 10, then 6 more to 16' },
];

export interface MakeTenPlan {
  kind: 'make-ten-add' | 'back-to-ten-sub' | 'count-up-to-ten' | 'doubles-near' | 'direct';
  toTen: number;
  rest: number;
  summary: string;
  guidedHint: string;
}

export interface Within20Solution {
  op: Within20Op;
  a: number;
  b: number;
  answer: number;
  whole: number;
  partA: number;
  partB: number;
  tenFrameA: number;
  tenFrameB: number;
  rekenrekRows: [number, number];
  makeTenPlan: MakeTenPlan;
  strategyLabel: string;
  equationText: string;
  questionEquationText: string;
}

export interface Within20DemoStep {
  stepNumber: number;
  title: string;
  narration: string;
  revealPartA: boolean;
  revealPartB: boolean;
  revealMakeTen: boolean;
  revealAnswer: boolean;
}

export function formatCounterWord(count: number, singular = 'counter', plural = 'counters'): string {
  return count === 1 ? `1 ${singular}` : `${count} ${plural}`;
}

export function validateWithin20(op: Within20Op, a: number, b: number): ValidationResult {
  if (!Number.isInteger(a) || !Number.isInteger(b)) {
    return { valid: false, error: 'Enter whole numbers between 0 and 20.' };
  }
  if (a < 0 || a > 20 || b < 0 || b > 20) {
    return { valid: false, error: 'Keep both numbers between 0 and 20.' };
  }
  if (op === 'add' && a + b > 20) {
    return { valid: false, error: 'For Within 20, the sum must be 20 or less.' };
  }
  if (op === 'sub' && a < b) {
    return { valid: false, error: 'The starting whole must be greater than or equal to the number taken away.' };
  }
  if (op === 'missing-addend' && b < a) {
    return { valid: false, error: 'The target total must be greater than or equal to the starting part.' };
  }
  return { valid: true };
}

export function splitToRekenrekRows(total: number): [number, number] {
  const clamped = Math.max(0, Math.min(20, total));
  const row1 = Math.min(10, clamped);
  const row2 = Math.max(0, clamped - 10);
  return [row1, row2];
}

export function solveWithin20(op: Within20Op, a: number, b: number): Within20Solution {
  const check = validateWithin20(op, a, b);
  if (!check.valid) {
    throw new Error(check.error ?? 'Invalid within-20 inputs.');
  }

  if (op === 'add') {
    const answer = a + b;
    const larger = Math.max(a, b);
    const smaller = Math.min(a, b);
    let makeTenPlan: MakeTenPlan;
    let strategyLabel = 'Count On';

    if (a > 0 && b > 0 && Math.abs(a - b) <= 1 && a + b >= 6) {
      const base = Math.min(a, b);
      const dbl = base * 2;
      makeTenPlan = {
        kind: 'doubles-near',
        toTen: base,
        rest: a === b ? 0 : 1,
        summary:
          a === b
            ? `Double ${base} makes ${dbl}.`
            : `Think doubles: ${base} + ${base} = ${dbl}, plus 1 more = ${answer}.`,
        guidedHint:
          a === b
            ? `Use doubles: count two equal groups of ${base} in the 20-frame.`
            : `Think doubles + 1: double the smaller part (${base} + ${base}), then add 1 more.`,
      };
      strategyLabel = a === b ? 'Doubles' : 'Doubles + 1';
    } else if (larger < 10 && a + b > 10) {
      const toTen = 10 - larger;
      const rest = smaller - toTen;
      makeTenPlan = {
        kind: 'make-ten-add',
        toTen,
        rest,
        summary: `Split ${smaller} into ${toTen} + ${rest}. Make 10 (${larger} + ${toTen} = 10), then 10 + ${rest} = ${answer}.`,
        guidedHint: `Split ${smaller} into ${toTen} + ${rest}: fill the first 10-frame (${larger} + ${toTen} = 10), then count ${rest} more.`,
      };
      strategyLabel = 'Make a 10';
    } else {
      makeTenPlan = {
        kind: 'direct',
        toTen: 0,
        rest: smaller,
        summary: `Start with ${larger} and count on ${formatCounterWord(smaller, 'step', 'steps')} to reach ${answer}.`,
        guidedHint: `Start at ${larger} in the 20-frame and count on ${formatCounterWord(smaller, 'step', 'steps')}.`,
      };
    }

    const rekenrekRows: [number, number] =
      a <= 10 && b <= 10 ? [a, b] : splitToRekenrekRows(answer);

    return {
      op,
      a,
      b,
      answer,
      whole: answer,
      partA: a,
      partB: b,
      tenFrameA: a,
      tenFrameB: b,
      rekenrekRows,
      makeTenPlan,
      strategyLabel,
      equationText: `${a} + ${b} = ${answer}`,
      questionEquationText: `${a} + ${b} = ?`,
    };
  }

  if (op === 'sub') {
    const answer = a - b;
    let makeTenPlan: MakeTenPlan;
    let strategyLabel = 'Take Away';

    if (a > 10 && answer < 10 && b > 0) {
      const toTen = a - 10;
      const rest = b - toTen;
      makeTenPlan = {
        kind: 'back-to-ten-sub',
        toTen,
        rest,
        summary: `Take ${toTen} from ${a} to land on 10, then take ${rest} more from 10 to land on ${answer}.`,
        guidedHint: `Take ${toTen} away from ${a} to reach 10, then take away the remaining ${rest} from 10.`,
      };
      strategyLabel = 'Get Back to 10';
    } else {
      makeTenPlan = {
        kind: 'direct',
        toTen: 0,
        rest: b,
        summary: `Start with ${a} and take away ${b} to leave ${answer}.`,
        guidedHint: `Start with ${a} counters and take away ${b}. Count how many remain.`,
      };
    }

    return {
      op,
      a,
      b,
      answer,
      whole: a,
      partA: answer,
      partB: b,
      tenFrameA: answer,
      tenFrameB: b,
      rekenrekRows: splitToRekenrekRows(answer),
      makeTenPlan,
      strategyLabel,
      equationText: `${a} − ${b} = ${answer}`,
      questionEquationText: `${a} − ${b} = ?`,
    };
  }

  // missing-addend: a + ? = b
  const answer = b - a;
  let makeTenPlan: MakeTenPlan;
  let strategyLabel = 'Count On';

  if (a < 10 && b > 10) {
    const toTen = 10 - a;
    const rest = b - 10;
    makeTenPlan = {
      kind: 'count-up-to-ten',
      toTen,
      rest,
      summary: `Start at ${a}. Jump ${toTen} to make 10, then jump ${rest} more to reach ${b}: ${toTen} + ${rest} = ${answer}.`,
      guidedHint: `Jump ${toTen} from ${a} to reach 10, then jump ${rest} more to reach ${b}. Combine both jumps.`,
    };
    strategyLabel = 'Bridge Through 10';
  } else {
    makeTenPlan = {
      kind: 'direct',
      toTen: 0,
      rest: answer,
      summary: `Start at ${a} and count up ${answer} to reach ${b}.`,
      guidedHint: `Start at ${a} and count forward until you reach ${b}.`,
    };
  }

  const rekenrekRows: [number, number] =
    a <= 10 && answer <= 10 ? [a, answer] : splitToRekenrekRows(b);

  return {
    op,
    a,
    b,
    answer,
    whole: b,
    partA: a,
    partB: answer,
    tenFrameA: a,
    tenFrameB: answer,
    rekenrekRows,
    makeTenPlan,
    strategyLabel,
    equationText: `${a} + ${answer} = ${b}`,
    questionEquationText: `${a} + ? = ${b}`,
  };
}

export function buildWithin20DemoSteps(sol: Within20Solution): Within20DemoStep[] {
  if (sol.op === 'add') {
    return [
      {
        stepNumber: 1,
        title: `Show ${sol.a} first`,
        narration: `Place ${formatCounterWord(sol.a)} in the double 10-frame to start.`,
        revealPartA: true,
        revealPartB: false,
        revealMakeTen: false,
        revealAnswer: false,
      },
      {
        stepNumber: 2,
        title: `Add ${sol.b} more`,
        narration: `Bring in ${formatCounterWord(sol.b, 'second counter', 'second counters')} to combine the two parts.`,
        revealPartA: true,
        revealPartB: true,
        revealMakeTen: false,
        revealAnswer: false,
      },
      {
        stepNumber: 3,
        title: sol.strategyLabel,
        narration: sol.makeTenPlan.summary,
        revealPartA: true,
        revealPartB: true,
        revealMakeTen: true,
        revealAnswer: false,
      },
      {
        stepNumber: 4,
        title: 'Total in all',
        narration: `All together there are ${formatCounterWord(sol.answer)}: ${sol.equationText}.`,
        revealPartA: true,
        revealPartB: true,
        revealMakeTen: true,
        revealAnswer: true,
      },
    ];
  }

  if (sol.op === 'sub') {
    return [
      {
        stepNumber: 1,
        title: `Start with ${sol.a}`,
        narration: `Begin with a whole of ${formatCounterWord(sol.a)}.`,
        revealPartA: true,
        revealPartB: false,
        revealMakeTen: false,
        revealAnswer: false,
      },
      {
        stepNumber: 2,
        title: `Cross out ${sol.b}`,
        narration: `Mark ${formatCounterWord(sol.b)} to take away from ${sol.a}.`,
        revealPartA: true,
        revealPartB: true,
        revealMakeTen: false,
        revealAnswer: false,
      },
      {
        stepNumber: 3,
        title: sol.strategyLabel,
        narration: sol.makeTenPlan.summary,
        revealPartA: true,
        revealPartB: true,
        revealMakeTen: true,
        revealAnswer: false,
      },
      {
        stepNumber: 4,
        title: 'Leftover part',
        narration: `${formatCounterWord(sol.answer)} remain: ${sol.equationText}.`,
        revealPartA: true,
        revealPartB: true,
        revealMakeTen: true,
        revealAnswer: true,
      },
    ];
  }

  return [
    {
      stepNumber: 1,
      title: `Start at ${sol.a}`,
      narration: `You already have ${formatCounterWord(sol.a)} toward a goal of ${sol.b}.`,
      revealPartA: true,
      revealPartB: false,
      revealMakeTen: false,
      revealAnswer: false,
    },
    {
      stepNumber: 2,
      title: sol.strategyLabel,
      narration: sol.makeTenPlan.summary,
      revealPartA: true,
      revealPartB: false,
      revealMakeTen: true,
      revealAnswer: false,
    },
    {
      stepNumber: 3,
      title: 'Fill the missing part',
      narration: `Add ${formatCounterWord(sol.answer)} to reach ${sol.b}.`,
      revealPartA: true,
      revealPartB: true,
      revealMakeTen: true,
      revealAnswer: false,
    },
    {
      stepNumber: 4,
      title: 'Check the number bond',
      narration: `Both parts make the whole: ${sol.equationText}.`,
      revealPartA: true,
      revealPartB: true,
      revealMakeTen: true,
      revealAnswer: true,
    },
  ];
}

export function getWithin20Feedback(guessRaw: string, sol: Within20Solution): DiagnosticFeedback {
  const trimmed = guessRaw.trim();
  if (!trimmed || !/^-?\d+$/.test(trimmed)) {
    return { ok: false, kind: 'invalid', message: 'Enter a whole number.' };
  }
  const guess = Number.parseInt(trimmed, 10);
  if (guess === sol.answer) {
    return { ok: true, kind: 'correct', message: `Nice work! ${sol.equationText}.` };
  }

  if (sol.op === 'add') {
    if (guess === Math.abs(sol.a - sol.b)) {
      return {
        ok: false,
        kind: 'wrong-operation',
        message: 'It looks like you subtracted instead of adding. Combine both parts together!',
      };
    }
    if (sol.makeTenPlan.kind === 'make-ten-add' && guess === 10 + sol.b) {
      return {
        ok: false,
        kind: 'missing-ten-trap',
        message: `Remember you used part of ${sol.b} to finish the 10-frame, so count only the leftover ones past 10.`,
      };
    }
    if (Math.abs(guess - sol.answer) === 1) {
      return {
        ok: false,
        kind: 'off-by-one',
        message: 'So close — off by 1! Check if you counted the starting number itself.',
      };
    }
    return {
      ok: false,
      kind: 'wrong',
      message: 'Count the full 10-frame first, then count on the extra counters.',
    };
  }

  if (sol.op === 'sub') {
    if (guess === sol.a + sol.b) {
      return {
        ok: false,
        kind: 'wrong-operation',
        message: 'Check the minus sign (−)! Take away instead of adding both numbers.',
      };
    }
    const onesA = sol.a % 10;
    const onesB = sol.b % 10;
    if (sol.a > 10 && onesB > onesA && guess === 10 + (onesB - onesA)) {
      return {
        ok: false,
        kind: 'reversed-sub',
        message: 'Watch out for flipping the ones digits! Step back to 10 first, then take away the rest.',
      };
    }
    if (Math.abs(guess - sol.answer) === 1) {
      return {
        ok: false,
        kind: 'off-by-one',
        message: 'Almost! You are off by 1. Recount the counters left over.',
      };
    }
    return {
      ok: false,
      kind: 'wrong',
      message: `Start at ${sol.a} and take away ${sol.b}. Try jumping back to 10 first.`,
    };
  }

  // missing-addend: a + ? = b
  if (guess === sol.a + sol.b) {
    return {
      ok: false,
      kind: 'wrong-operation',
      message: `${sol.b} is already the whole! Find the missing part that adds with ${sol.a} to make ${sol.b}.`,
    };
  }
  if (sol.makeTenPlan.kind === 'count-up-to-ten' && guess === sol.b - 10) {
    return {
      ok: false,
      kind: 'missing-ten-trap',
      message: `You counted from 10 to ${sol.b}, but don't forget the jump from ${sol.a} up to 10!`,
    };
  }
  if (Math.abs(guess - sol.answer) === 1) {
    return {
      ok: false,
      kind: 'off-by-one',
      message: 'Off by 1! Count the jumps from the known part up to the whole.',
    };
  }
  return {
    ok: false,
    kind: 'wrong',
    message: `Count on from ${sol.a} to reach ${sol.b} (or think ${sol.b} − ${sol.a}).`,
  };
}

export interface UnscaledGraphCategory {
  label: string;
  count: number;
}

export interface UnscaledGraphDataset {
  id: string;
  title: string;
  itemWord: string;
  graphType: 'picture' | 'bar';
  categories: UnscaledGraphCategory[];
}

export const GRAPH_DATASETS: UnscaledGraphDataset[] = [
  {
    id: 'favorite-fruit',
    title: 'Favorite Snack Fruit',
    itemWord: 'votes',
    graphType: 'picture',
    categories: [
      { label: 'Apples', count: 7 },
      { label: 'Bananas', count: 4 },
      { label: 'Berries', count: 9 },
      { label: 'Pears', count: 3 },
    ],
  },
  {
    id: 'class-pets',
    title: 'Class Pets Survey',
    itemWord: 'pets',
    graphType: 'bar',
    categories: [
      { label: 'Dogs', count: 8 },
      { label: 'Cats', count: 6 },
      { label: 'Fish', count: 3 },
      { label: 'Birds', count: 5 },
    ],
  },
  {
    id: 'weather-days',
    title: 'April Weather Days',
    itemWord: 'days',
    graphType: 'picture',
    categories: [
      { label: 'Sunny', count: 9 },
      { label: 'Cloudy', count: 6 },
      { label: 'Rainy', count: 4 },
      { label: 'Windy', count: 2 },
    ],
  },
  {
    id: 'library-books',
    title: 'Books Checked Out',
    itemWord: 'books',
    graphType: 'bar',
    categories: [
      { label: 'Animals', count: 10 },
      { label: 'Space', count: 5 },
      { label: 'Sports', count: 7 },
      { label: 'Art', count: 4 },
    ],
  },
];

export type GraphQuestionKind = 'most' | 'fewest' | 'how-many-more' | 'how-many-fewer' | 'total-two';

export interface GraphQuestion {
  datasetId: string;
  kind: GraphQuestionKind;
  prompt: string;
  answer: number;
  answerLabel: string;
  catA: UnscaledGraphCategory;
  catB?: UnscaledGraphCategory;
  dataset: UnscaledGraphDataset;
}

export function buildGraphQuestion(
  dataset: UnscaledGraphDataset,
  kind: GraphQuestionKind,
  catAIndex = 0,
  catBIndex = 1
): GraphQuestion {
  const cats = dataset.categories;
  const safeA = cats[((catAIndex % cats.length) + cats.length) % cats.length];
  let safeB = cats[((catBIndex % cats.length) + cats.length) % cats.length];
  if (safeB.label === safeA.label && cats.length > 1) {
    safeB = cats[(catAIndex + 1) % cats.length];
  }

  if (kind === 'most') {
    const best = cats.reduce((m, c) => (c.count > m.count ? c : m), cats[0]);
    return {
      datasetId: dataset.id,
      kind,
      prompt: `On "${dataset.title}", how many ${dataset.itemWord} does the most popular category (${best.label}) have?`,
      answer: best.count,
      answerLabel: String(best.count),
      catA: best,
      dataset,
    };
  }

  if (kind === 'fewest') {
    const lowest = cats.reduce((m, c) => (c.count < m.count ? c : m), cats[0]);
    return {
      datasetId: dataset.id,
      kind,
      prompt: `On "${dataset.title}", how many ${dataset.itemWord} does the category with the fewest (${lowest.label}) have?`,
      answer: lowest.count,
      answerLabel: String(lowest.count),
      catA: lowest,
      dataset,
    };
  }

  if (kind === 'total-two') {
    const total = safeA.count + safeB.count;
    return {
      datasetId: dataset.id,
      kind,
      prompt: `How many ${dataset.itemWord} do ${safeA.label} and ${safeB.label} have altogether?`,
      answer: total,
      answerLabel: String(total),
      catA: safeA,
      catB: safeB,
      dataset,
    };
  }

  const higher = safeA.count >= safeB.count ? safeA : safeB;
  const lower = safeA.count >= safeB.count ? safeB : safeA;
  const diff = higher.count - lower.count;

  if (kind === 'how-many-more') {
    return {
      datasetId: dataset.id,
      kind,
      prompt: `How many more ${dataset.itemWord} does ${higher.label} have than ${lower.label}?`,
      answer: diff,
      answerLabel: String(diff),
      catA: higher,
      catB: lower,
      dataset,
    };
  }

  return {
    datasetId: dataset.id,
    kind,
    prompt: `How many fewer ${dataset.itemWord} does ${lower.label} have than ${higher.label}?`,
    answer: diff,
    answerLabel: String(diff),
    catA: lower,
    catB: higher,
    dataset,
  };
}

export function getUnscaledGraphFeedback(guessRaw: string, question: GraphQuestion): DiagnosticFeedback {
  const trimmed = guessRaw.trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) {
    return { ok: false, kind: 'invalid', message: 'Enter a whole number.' };
  }
  const isPicture = question.dataset.graphType === 'picture';
  const unitSingular = isPicture ? 'picture circle' : 'bar square';
  const unitPlural = isPicture ? 'picture circles' : 'bar squares';

  const guess = Number.parseInt(trimmed, 10);
  if (guess === question.answer) {
    return { ok: true, kind: 'correct', message: `Spot on! Every ${unitSingular} counts as 1.` };
  }

  if ((question.kind === 'how-many-more' || question.kind === 'how-many-fewer') && question.catB) {
    const sum = question.catA.count + question.catB.count;
    if (guess === sum) {
      return {
        ok: false,
        kind: 'wrong-operation',
        message: 'You added both categories together! To compare "how many more" or "how many fewer", find the difference between the two counts.',
      };
    }
    if (guess === question.catA.count || guess === question.catB.count) {
      return {
        ok: false,
        kind: 'wrong-category',
        message: `That is the count for just one category. Compare both ${isPicture ? 'rows' : 'bars'} to find how far apart they are!`,
      };
    }
  }

  if (question.kind === 'total-two' && question.catB) {
    const diff = Math.abs(question.catA.count - question.catB.count);
    if (guess === diff) {
      return {
        ok: false,
        kind: 'wrong-operation',
        message: '"Altogether" means combine both categories by adding, not subtracting!',
      };
    }
  }

  const otherMatch = question.dataset.categories.find(
    (c) => c.count === guess && c.label !== question.catA.label && c.label !== question.catB?.label
  );
  if (otherMatch && (question.kind === 'most' || question.kind === 'fewest')) {
    return {
      ok: false,
      kind: 'wrong-category',
      message: `That matches ${otherMatch.label}. Look closely at the label asked in the question!`,
    };
  }

  if (Math.abs(guess - question.answer) === 1) {
    return {
      ok: false,
      kind: 'off-by-one',
      message: `Off by 1! Recount each ${isPicture ? 'picture circle' : 'bar step'} carefully from 0.`,
    };
  }

  const wrongMessage =
    question.kind === 'total-two'
      ? `Count each ${unitSingular} for ${question.catA.label} and ${question.catB?.label ?? 'the second category'} from 0, then add them together.`
      : question.kind === 'how-many-more' || question.kind === 'how-many-fewer'
        ? `Count each ${unitSingular} for both categories on the 1:1 graph, then subtract to find the difference.`
        : question.kind === 'most'
          ? `Find the category with the most ${unitPlural} on the 1:1 graph and count from 0.`
          : `Find the category with the fewest ${unitPlural} on the 1:1 graph and count from 0.`;

  return {
    ok: false,
    kind: 'wrong',
    message: wrongMessage,
  };
}

export type G2Unit1SprintProblem =
  | {
      kind: 'within-20';
      key: string;
      tab: 'within-20';
      solution: Within20Solution;
      prompt: string;
      answer: string;
    }
  | {
      kind: 'graphs';
      key: string;
      tab: 'graphs';
      question: GraphQuestion;
      prompt: string;
      answer: string;
    };

export function getG2Unit1SprintKey(p: G2Unit1SprintProblem): string {
  return p.key;
}

function pickInt(min: number, max: number, rng: () => number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function generateG2Unit1SprintProblem(
  filter: 'all' | G2Unit1Tab = 'all',
  rng: () => number = Math.random,
  prevKey?: string
): G2Unit1SprintProblem {
  for (let attempt = 0; attempt < 30; attempt++) {
    const useGraphs = filter === 'graphs' || (filter === 'all' && rng() < 0.38);

    if (useGraphs) {
      const ds = GRAPH_DATASETS[pickInt(0, GRAPH_DATASETS.length - 1, rng)];
      const kinds: GraphQuestionKind[] = ['most', 'fewest', 'how-many-more', 'how-many-fewer', 'total-two'];
      const kind = kinds[pickInt(0, kinds.length - 1, rng)];
      const idxA = pickInt(0, ds.categories.length - 1, rng);
      const idxB = (idxA + pickInt(1, ds.categories.length - 1, rng)) % ds.categories.length;
      const question = buildGraphQuestion(ds, kind, idxA, idxB);
      const key = `graph-${ds.id}-${kind}-${question.catA.label}-${question.catB?.label ?? 'none'}`;
      if (key === prevKey && attempt < 25) continue;
      return {
        kind: 'graphs',
        key,
        tab: 'graphs',
        question,
        prompt: question.prompt,
        answer: question.answerLabel,
      };
    }

    const opRoll = rng();
    const op: Within20Op = opRoll < 0.4 ? 'add' : opRoll < 0.75 ? 'sub' : 'missing-addend';
    let a = 8;
    let b = 5;
    if (op === 'add') {
      a = pickInt(4, 9, rng);
      b = pickInt(3, Math.min(9, 20 - a), rng);
    } else if (op === 'sub') {
      a = pickInt(11, 19, rng);
      b = pickInt(3, Math.min(9, a - 1), rng);
    } else {
      a = pickInt(4, 9, rng);
      b = pickInt(Math.max(11, a + 2), 19, rng);
    }

    const sol = solveWithin20(op, a, b);
    const key = `w20-${op}-${a}-${b}`;
    if (key === prevKey && attempt < 25) continue;
    return {
      kind: 'within-20',
      key,
      tab: 'within-20',
      solution: sol,
      prompt: `Solve: ${sol.questionEquationText}`,
      answer: String(sol.answer),
    };
  }

  const fallback = solveWithin20('add', 8, 5);
  return {
    kind: 'within-20',
    key: 'w20-add-8-5',
    tab: 'within-20',
    solution: fallback,
    prompt: `Solve: ${fallback.questionEquationText}`,
    answer: String(fallback.answer),
  };
}

export interface GraphDemoStep {
  stepNumber: number;
  title: string;
  narration: string;
  revealAnswer: boolean;
}

export function buildGraphDemoSteps(
  dataset: UnscaledGraphDataset,
  question: GraphQuestion
): GraphDemoStep[] {
  const step1: GraphDemoStep = {
    stepNumber: 1,
    title: `Read ${question.catA.label}`,
    narration: `Count the 1:1 ${dataset.graphType === 'picture' ? 'circles' : 'bar squares'} for ${question.catA.label}: ${question.catA.count} ${dataset.itemWord}.`,
    revealAnswer: false,
  };
  const step2: GraphDemoStep = {
    stepNumber: 2,
    title: question.catB ? `Compare with ${question.catB.label}` : 'Check all categories',
    narration: question.catB
      ? `${question.catB.label} has ${question.catB.count} ${dataset.itemWord}. ${
          question.kind === 'total-two'
            ? `Combine ${question.catA.count} and ${question.catB.count} together.`
            : `Find the difference between ${question.catA.count} and ${question.catB.count}.`
        }`
      : `Compare all 4 ${dataset.graphType === 'picture' ? 'rows' : 'bars'} side by side to find the ${question.kind === 'most' ? 'longest' : 'shortest'} category.`,
    revealAnswer: false,
  };
  const step3: GraphDemoStep = {
    stepNumber: 3,
    title: 'Answer the data question',
    narration: `${question.prompt} Answer: ${question.answer} ${dataset.itemWord}.`,
    revealAnswer: true,
  };
  return [step1, step2, step3];
}
