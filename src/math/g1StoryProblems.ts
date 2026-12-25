export type G1Unit2Tab = 'number-bonds' | 'equal-balance';
export type StoryBondKind =
  | 'put-together'
  | 'take-apart'
  | 'unknown-addend'
  | 'three-addends';
export type BalanceEqKind = 'true-false' | 'missing-number';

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
    | 'equal-means-answer-trap'
    | 'wrong';
  message: string;
}

export interface StoryBondPreset {
  id: string;
  label: string;
  kind: StoryBondKind;
  whole: number;
  partA: number;
  partB: number;
  partC?: number;
  storyText: string;
  note: string;
}

export const STORY_BOND_PRESETS: readonly StoryBondPreset[] = [
  {
    id: 'put-together-6-5',
    label: '6 + 5 = ? (Put Together)',
    kind: 'put-together',
    whole: 11,
    partA: 6,
    partB: 5,
    storyText: '6 red apples and 5 green apples are in a basket. How many apples are in all?',
    note: 'Combine both parts to find the whole.',
  },
  {
    id: 'take-apart-14-6',
    label: '14 − 6 = ? (Take Apart)',
    kind: 'take-apart',
    whole: 14,
    partA: 6,
    partB: 8,
    storyText: '14 birds sit on a fence. 6 birds fly away. How many birds are still on the fence?',
    note: 'Start with the whole 14 and subtract the known part 6.',
  },
  {
    id: 'unknown-addend-8-13',
    label: '8 + ? = 13 (Unknown Addend)',
    kind: 'unknown-addend',
    whole: 13,
    partA: 8,
    partB: 5,
    storyText: 'Maya has 8 stickers. She needs 13 stickers for her chart. How many more stickers does she need?',
    note: 'Think 8 + ? = 13 or subtract 13 − 8.',
  },
  {
    id: 'unknown-addend-9-15',
    label: '9 + ? = 15 (Unknown Addend)',
    kind: 'unknown-addend',
    whole: 15,
    partA: 9,
    partB: 6,
    storyText: '9 cubes are in a cup. Adding more cubes makes 15 in all. How many cubes were added?',
    note: 'Count on from 9 to 15 (jump 1 to 10, then 5 more).',
  },
  {
    id: 'three-addends-7-3-4',
    label: '7 + 3 + 4 = ? (Make 10 First)',
    kind: 'three-addends',
    whole: 14,
    partA: 7,
    partB: 3,
    partC: 4,
    storyText: 'Leo sees 7 frogs, 3 turtles, and 4 ducks at the pond. How many animals does Leo see?',
    note: 'Group 7 + 3 = 10 first, then add 4 to get 14.',
  },
  {
    id: 'three-addends-6-5-4',
    label: '6 + 5 + 4 = ? (Pair 6 + 4)',
    kind: 'three-addends',
    whole: 15,
    partA: 6,
    partB: 5,
    partC: 4,
    storyText: '6 blue beads, 5 yellow beads, and 4 green beads are on a string. How many beads are there?',
    note: 'Group 6 + 4 = 10 first, then add 5.',
  },
];

export interface BalanceEqPreset {
  id: string;
  label: string;
  eqKind: BalanceEqKind;
  leftA: number;
  leftOp: '+' | '-';
  leftB: number;
  rightA: number;
  rightOp: '+' | '-';
  rightB: number;
  singleLeft?: boolean;
  singleRight?: boolean;
  missingSide?: 'left' | 'right';
  missingSlot?: 'A' | 'B';
  note: string;
}

export const BALANCE_EQ_PRESETS: readonly BalanceEqPreset[] = [
  {
    id: 'tf-7-eq-3-4',
    label: '7 = 3 + 4 (True or False?)',
    eqKind: 'true-false',
    leftA: 7,
    leftOp: '+',
    leftB: 0,
    rightA: 3,
    rightOp: '+',
    rightB: 4,
    singleLeft: true,
    note: 'Equations work both ways! Check if 7 matches 3 + 4.',
  },
  {
    id: 'tf-5-3-eq-4-4',
    label: '5 + 3 = 4 + 4 (True or False?)',
    eqKind: 'true-false',
    leftA: 5,
    leftOp: '+',
    leftB: 3,
    rightA: 4,
    rightOp: '+',
    rightB: 4,
    note: 'Both sides make 8, so the scale stays balanced.',
  },
  {
    id: 'tf-6-2-eq-6-3',
    label: '6 + 2 = 6 + 3 (True or False?)',
    eqKind: 'true-false',
    leftA: 6,
    leftOp: '+',
    leftB: 2,
    rightA: 6,
    rightOp: '+',
    rightB: 3,
    note: 'Left makes 8 and right makes 9 — not equal!',
  },
  {
    id: 'miss-9-q-14',
    label: '9 + ? = 14',
    eqKind: 'missing-number',
    leftA: 9,
    leftOp: '+',
    leftB: 0,
    rightA: 14,
    rightOp: '+',
    rightB: 0,
    singleRight: true,
    missingSide: 'left',
    missingSlot: 'B',
    note: 'Find the missing addend that makes the left side equal 14.',
  },
  {
    id: 'miss-q-4-eq-7-5',
    label: '? + 4 = 7 + 5',
    eqKind: 'missing-number',
    leftA: 0,
    leftOp: '+',
    leftB: 4,
    rightA: 7,
    rightOp: '+',
    rightB: 5,
    missingSide: 'left',
    missingSlot: 'A',
    note: 'First find 7 + 5 = 12, then find what adds with 4 to make 12.',
  },
  {
    id: 'miss-8-2-eq-5-q',
    label: '8 + 2 = 5 + ?',
    eqKind: 'missing-number',
    leftA: 8,
    leftOp: '+',
    leftB: 2,
    rightA: 5,
    rightOp: '+',
    rightB: 0,
    missingSide: 'right',
    missingSlot: 'B',
    note: 'Left side makes 10. Find what adds with 5 to make 10.',
  },
];

export interface StoryBondStep {
  stepNumber: number;
  title: string;
  narration: string;
  promptTitle: string;
  promptTip: string;
  revealWhole: boolean;
  revealParts: boolean;
  revealAnswer: boolean;
}

export interface MakeTenPairInfo {
  pairLabels: [string, string];
  pairValues: [number, number];
  thirdValue: number;
  summary: string;
}

export interface StoryBondSolution {
  kind: StoryBondKind;
  whole: number;
  partA: number;
  partB: number;
  partC?: number;
  answer: number;
  unknownSlot: 'whole' | 'partB';
  bondEquation: string;
  questionEquationText: string;
  makeTenGrouping: MakeTenPairInfo | null;
  steps: StoryBondStep[];
}

export interface BalanceEqStep {
  stepNumber: number;
  title: string;
  narration: string;
  promptTitle: string;
  promptTip: string;
  revealAnswer: boolean;
}

export interface BalanceEvaluationResult {
  eqKind: 'true-false';
  leftA: number;
  leftOp: '+' | '-';
  leftB: number;
  rightA: number;
  rightOp: '+' | '-';
  rightB: number;
  leftText: string;
  rightText: string;
  leftVal: number;
  rightVal: number;
  isTrue: boolean;
  equationText: string;
  narration: string;
  promptTitle: string;
  promptTip: string;
  steps: BalanceEqStep[];
}

export interface BalanceMissingResult {
  eqKind: 'missing-number';
  leftA: number;
  leftOp: '+' | '-';
  leftB: number;
  rightA: number;
  rightOp: '+' | '-';
  rightB: number;
  missingSide: 'left' | 'right';
  missingSlot: 'A' | 'B';
  missingOp: '+' | '-';
  otherTermOnMissingSide: number;
  knownSideVal: number;
  answer: number;
  questionEquationText: string;
  equationText: string;
  narration: string;
  promptTitle: string;
  promptTip: string;
  steps: BalanceEqStep[];
}

export type G1Unit2SprintProblem =
  | {
      kind: 'number-bonds';
      key: string;
      tab: 'number-bonds';
      solution: StoryBondSolution;
      prompt: string;
      answer: string;
    }
  | {
      kind: 'equal-balance';
      key: string;
      tab: 'equal-balance';
      eqKind: BalanceEqKind;
      evaluation?: BalanceEvaluationResult;
      missing?: BalanceMissingResult;
      prompt: string;
      answer: string;
    };

export function formatG1StoryWord(count: number, singular: string, plural?: string): string {
  const pluralForm = plural ?? `${singular}s`;
  return count === 1 ? `1 ${singular}` : `${count} ${pluralForm}`;
}

export function validateStoryBond(
  kind: StoryBondKind,
  whole: number | null,
  partA: number,
  partB: number | null,
  partC?: number
): ValidationResult {
  const checkInt0to20 = (n: number, label: string): ValidationResult | null => {
    if (!Number.isInteger(n) || n < 0 || n > 20) {
      return { valid: false, error: `${label} must be a whole number between 0 and 20.` };
    }
    return null;
  };

  const aErr = checkInt0to20(partA, 'First part');
  if (aErr) return aErr;

  if (kind === 'put-together') {
    if (partB === null) {
      return { valid: false, error: 'Enter both parts for a put-together bond.' };
    }
    const bErr = checkInt0to20(partB, 'Second part');
    if (bErr) return bErr;
    if (partA + partB > 20) {
      return { valid: false, error: 'Keep the whole within 20.' };
    }
    if (whole !== null) {
      const wErr = checkInt0to20(whole, 'Whole');
      if (wErr) return wErr;
      if (whole !== partA + partB) {
        return { valid: false, error: 'The whole must equal the sum of both parts.' };
      }
    }
    return { valid: true };
  }

  if (kind === 'three-addends') {
    if (partB === null || partC === undefined) {
      return { valid: false, error: 'Enter all three parts for a 3-addend story.' };
    }
    const bErr = checkInt0to20(partB, 'Second part');
    if (bErr) return bErr;
    const cErr = checkInt0to20(partC, 'Third part');
    if (cErr) return cErr;
    if (partA + partB + partC > 20) {
      return { valid: false, error: 'Keep the 3-addend total within 20.' };
    }
    if (whole !== null) {
      const wErr = checkInt0to20(whole, 'Whole');
      if (wErr) return wErr;
      if (whole !== partA + partB + partC) {
        return { valid: false, error: 'The whole must equal the sum of all three parts.' };
      }
    }
    return { valid: true };
  }

  // take-apart or unknown-addend: whole and partA are known; partB may be null or whole - partA
  if (whole === null) {
    return { valid: false, error: 'Enter the whole amount (0 to 20).' };
  }
  const wErr = checkInt0to20(whole, 'Whole');
  if (wErr) return wErr;
  if (partA > whole) {
    return { valid: false, error: 'A part cannot be greater than the whole.' };
  }
  if (partB !== null) {
    const bErr = checkInt0to20(partB, 'Second part');
    if (bErr) return bErr;
    if (partA + partB !== whole) {
      return { valid: false, error: 'Both parts must add up to the whole.' };
    }
  }
  return { valid: true };
}

function findMakeTenGrouping(a: number, b: number, c: number): MakeTenPairInfo | null {
  if (a + b === 10) {
    return {
      pairLabels: [String(a), String(b)],
      pairValues: [a, b],
      thirdValue: c,
      summary: `Group ${a} + ${b} = 10 first, then add ${c} to get ${10 + c}.`,
    };
  }
  if (a + c === 10) {
    return {
      pairLabels: [String(a), String(c)],
      pairValues: [a, c],
      thirdValue: b,
      summary: `Group ${a} + ${c} = 10 first, then add ${b} to get ${10 + b}.`,
    };
  }
  if (b + c === 10) {
    return {
      pairLabels: [String(b), String(c)],
      pairValues: [b, c],
      thirdValue: a,
      summary: `Group ${b} + ${c} = 10 first, then add ${a} to get ${10 + a}.`,
    };
  }
  return null;
}

export function solveStoryBond(
  kind: StoryBondKind,
  wholeInput: number | null,
  partA: number,
  partBInput: number | null,
  partC?: number
): StoryBondSolution {
  const check = validateStoryBond(kind, wholeInput, partA, partBInput, partC);
  if (!check.valid) {
    throw new Error(check.error ?? 'Invalid story bond inputs.');
  }

  if (kind === 'put-together') {
    const partB = partBInput as number;
    const whole = partA + partB;
    const bondEquation = `${partA} + ${partB} = ${whole}`;
    const questionEquationText = `${partA} + ${partB} = ?`;

    return {
      kind,
      whole,
      partA,
      partB,
      answer: whole,
      unknownSlot: 'whole',
      bondEquation,
      questionEquationText,
      makeTenGrouping: null,
      steps: [
        {
          stepNumber: 1,
          title: 'Place both parts in the bond',
          narration: `Put ${formatG1StoryWord(partA, 'item')} and ${formatG1StoryWord(partB, 'item')} in the two part circles.`,
          promptTitle: `Step 1: Identify the two parts (${partA} and ${partB})`,
          promptTip: 'Both parts sit at the bottom of the number bond.',
          revealWhole: false,
          revealParts: true,
          revealAnswer: false,
        },
        {
          stepNumber: 2,
          title: 'Put the parts together',
          narration: `Combine the parts by adding ${partA} + ${partB}.`,
          promptTitle: `Step 2: Add ${partA} + ${partB}`,
          promptTip: 'Start at the larger part and count on the smaller part.',
          revealWhole: false,
          revealParts: true,
          revealAnswer: false,
        },
        {
          stepNumber: 3,
          title: 'Complete the whole',
          narration: `The whole is ${whole}: ${bondEquation}.`,
          promptTitle: `Step 3: Solve ${questionEquationText}`,
          promptTip: 'Write the total in the whole circle.',
          revealWhole: true,
          revealParts: true,
          revealAnswer: true,
        },
      ],
    };
  }

  if (kind === 'three-addends') {
    const partB = partBInput as number;
    const cVal = partC as number;
    const whole = partA + partB + cVal;
    const makeTenGrouping = findMakeTenGrouping(partA, partB, cVal);
    const bondEquation = `${partA} + ${partB} + ${cVal} = ${whole}`;
    const questionEquationText = `${partA} + ${partB} + ${cVal} = ?`;

    return {
      kind,
      whole,
      partA,
      partB,
      partC: cVal,
      answer: whole,
      unknownSlot: 'whole',
      bondEquation,
      questionEquationText,
      makeTenGrouping,
      steps: [
        {
          stepNumber: 1,
          title: 'List all three parts',
          narration: `The three parts are ${partA}, ${partB}, and ${cVal}.`,
          promptTitle: `Step 1: Spot all three parts (${partA}, ${partB}, ${cVal})`,
          promptTip: 'You can add three numbers in any order.',
          revealWhole: false,
          revealParts: true,
          revealAnswer: false,
        },
        {
          stepNumber: 2,
          title: makeTenGrouping ? 'Make 10 with a friendly pair' : 'Add two parts first',
          narration: makeTenGrouping
            ? makeTenGrouping.summary
            : `Add ${partA} + ${partB} = ${partA + partB} first, then add ${cVal}.`,
          promptTitle: makeTenGrouping
            ? 'Step 2: Look for two parts that make 10'
            : `Step 2: Add ${partA} + ${partB}, then include ${cVal}`,
          promptTip: makeTenGrouping
            ? 'Add the two numbers that make 10 first, then add the third number.'
            : 'Combine two parts first, then count on the third part.',
          revealWhole: false,
          revealParts: true,
          revealAnswer: false,
        },
        {
          stepNumber: 3,
          title: 'Find the total whole',
          narration: `All three parts together make ${whole}: ${bondEquation}.`,
          promptTitle: `Step 3: Solve ${questionEquationText}`,
          promptTip: 'Combine the friendly pair sum with the leftover addend.',
          revealWhole: true,
          revealParts: true,
          revealAnswer: true,
        },
      ],
    };
  }

  const whole = wholeInput as number;
  const partB = whole - partA;
  const isTakeApart = kind === 'take-apart';
  const bondEquation = isTakeApart
    ? `${whole} − ${partA} = ${partB}`
    : `${partA} + ${partB} = ${whole}`;
  const questionEquationText = isTakeApart
    ? `${whole} − ${partA} = ?`
    : `${partA} + ? = ${whole}`;

  return {
    kind,
    whole,
    partA,
    partB,
    answer: partB,
    unknownSlot: 'partB',
    bondEquation,
    questionEquationText,
    makeTenGrouping: null,
    steps: [
      {
        stepNumber: 1,
        title: `Show the whole (${whole}) and known part (${partA})`,
        narration: `We know the whole is ${whole} and one part is ${partA}.`,
        promptTitle: `Step 1: Place whole ${whole} and known part ${partA}`,
        promptTip: 'One part is already filled in. The other part is missing.',
        revealWhole: true,
        revealParts: false,
        revealAnswer: false,
      },
      {
        stepNumber: 2,
        title: isTakeApart ? 'Take away the known part' : 'Count on or subtract to find the missing part',
        narration: isTakeApart
          ? `Take ${partA} away from ${whole} to see how much stays in the second part.`
          : `Think: start at ${partA} and count up to ${whole} (or subtract ${whole} − ${partA}).`,
        promptTitle: isTakeApart
          ? `Step 2: Subtract ${partA} from ${whole}`
          : `Step 2: Count up from ${partA} to ${whole}`,
        promptTip: isTakeApart
          ? 'Subtract the known part from the whole.'
          : 'The missing part plus the known part must equal the whole.',
        revealWhole: true,
        revealParts: false,
        revealAnswer: false,
      },
      {
        stepNumber: 3,
        title: 'Fill the missing part',
        narration: `The missing part is ${partB}: ${bondEquation}.`,
        promptTitle: `Step 3: Solve ${questionEquationText}`,
        promptTip: 'Check that both parts together make the whole.',
        revealWhole: true,
        revealParts: true,
        revealAnswer: true,
      },
    ],
  };
}

function evalExpression(a: number, op: '+' | '-', b: number): number {
  return op === '+' ? a + b : a - b;
}

function formatSideExpr(a: number, op: '+' | '-', b: number, single?: boolean): string {
  if (single && op === '+' && b === 0) return String(a);
  return op === '+' ? `${a} + ${b}` : `${a} − ${b}`;
}

export function evaluateBalanceEquation(
  leftA: number,
  leftOp: '+' | '-',
  leftB: number,
  rightA: number,
  rightOp: '+' | '-',
  rightB: number,
  options?: { singleLeft?: boolean; singleRight?: boolean }
): BalanceEvaluationResult {
  for (const [val, label] of [
    [leftA, 'Left first number'],
    [leftB, 'Left second number'],
    [rightA, 'Right first number'],
    [rightB, 'Right second number'],
  ] as const) {
    if (!Number.isInteger(val) || val < 0 || val > 20) {
      throw new Error(`${label} must be an integer between 0 and 20.`);
    }
  }

  const leftVal = evalExpression(leftA, leftOp, leftB);
  const rightVal = evalExpression(rightA, rightOp, rightB);
  if (leftVal < 0 || leftVal > 20 || rightVal < 0 || rightVal > 20) {
    throw new Error('Both sides of the balance equation must evaluate between 0 and 20.');
  }

  const isTrue = leftVal === rightVal;
  const leftText = formatSideExpr(leftA, leftOp, leftB, options?.singleLeft);
  const rightText = formatSideExpr(rightA, rightOp, rightB, options?.singleRight);
  const equationText = `${leftText} = ${rightText}`;
  const narration = isTrue
    ? `Left side (${leftText}) equals ${leftVal}, and right side (${rightText}) equals ${rightVal}. Both sides match, so ${equationText} is true!`
    : `Left side (${leftText}) equals ${leftVal}, while right side (${rightText}) equals ${rightVal}. They are not equal, so ${equationText} is false.`;
  const promptTitle = `Is ${equationText} true or false?`;
  const promptTip = 'Compute the left side and right side separately, then check if both totals are equal.';

  const steps: BalanceEqStep[] = [
    {
      stepNumber: 1,
      title: 'Find the value of the left side',
      narration: `Calculate the left side: ${leftText} = ${leftVal}.`,
      promptTitle: `Step 1: Find ${leftText}`,
      promptTip: 'Evaluate only the left pan of the balance scale first.',
      revealAnswer: false,
    },
    {
      stepNumber: 2,
      title: 'Find the value of the right side',
      narration: `Calculate the right side: ${rightText} = ${rightVal}.`,
      promptTitle: `Step 2: Find ${rightText}`,
      promptTip: 'Evaluate the right pan separately from the left pan.',
      revealAnswer: false,
    },
    {
      stepNumber: 3,
      title: isTrue ? 'Both sides balance (True)' : 'Sides do not balance (False)',
      narration,
      promptTitle,
      promptTip,
      revealAnswer: true,
    },
  ];

  return {
    eqKind: 'true-false',
    leftA,
    leftOp,
    leftB,
    rightA,
    rightOp,
    rightB,
    leftText,
    rightText,
    leftVal,
    rightVal,
    isTrue,
    equationText,
    narration,
    promptTitle,
    promptTip,
    steps,
  };
}

export function solveMissingBalanceNumber(
  leftA: number,
  leftOp: '+' | '-',
  leftB: number,
  rightA: number,
  rightOp: '+' | '-',
  rightB: number,
  missingSide: 'left' | 'right',
  missingSlot: 'A' | 'B',
  options?: { singleLeft?: boolean; singleRight?: boolean }
): BalanceMissingResult {
  for (const [val, label] of [
    [leftA, 'Left first number'],
    [leftB, 'Left second number'],
    [rightA, 'Right first number'],
    [rightB, 'Right second number'],
  ] as const) {
    if (!Number.isInteger(val) || val < 0 || val > 20) {
      throw new Error(`${label} must be an integer between 0 and 20.`);
    }
  }

  const knownSideVal =
    missingSide === 'left'
      ? evalExpression(rightA, rightOp, rightB)
      : evalExpression(leftA, leftOp, leftB);

  const missingOp = missingSide === 'left' ? leftOp : rightOp;
  const otherTermOnMissingSide =
    missingSide === 'left'
      ? missingSlot === 'A'
        ? leftB
        : leftA
      : missingSlot === 'A'
        ? rightB
        : rightA;

  if (!Number.isInteger(knownSideVal) || knownSideVal < 0 || knownSideVal > 20) {
    throw new Error('The known side of the balance equation must be between 0 and 20.');
  }
  if (!Number.isInteger(otherTermOnMissingSide) || otherTermOnMissingSide < 0 || otherTermOnMissingSide > 20) {
    throw new Error('All known numbers must be integers between 0 and 20.');
  }

  let answer = 0;
  if (missingOp === '+') {
    answer = knownSideVal - otherTermOnMissingSide;
  } else if (missingSlot === 'A') {
    answer = knownSideVal + otherTermOnMissingSide;
  } else {
    answer = otherTermOnMissingSide - knownSideVal;
  }

  if (!Number.isInteger(answer) || answer < 0 || answer > 20) {
    throw new Error('The missing balance number must be a whole number between 0 and 20.');
  }

  const finalLeftA = missingSide === 'left' && missingSlot === 'A' ? answer : leftA;
  const finalLeftB = missingSide === 'left' && missingSlot === 'B' ? answer : leftB;
  const finalRightA = missingSide === 'right' && missingSlot === 'A' ? answer : rightA;
  const finalRightB = missingSide === 'right' && missingSlot === 'B' ? answer : rightB;

  const qLeft =
    missingSide === 'left'
      ? missingSlot === 'A'
        ? `? ${leftOp === '+' ? '+' : '−'} ${leftB}`
        : `${leftA} ${leftOp === '+' ? '+' : '−'} ?`
      : formatSideExpr(leftA, leftOp, leftB, options?.singleLeft);

  const qRight =
    missingSide === 'right'
      ? missingSlot === 'A'
        ? `? ${rightOp === '+' ? '+' : '−'} ${rightB}`
        : `${rightA} ${rightOp === '+' ? '+' : '−'} ?`
      : formatSideExpr(rightA, rightOp, rightB, options?.singleRight);

  const aLeft = formatSideExpr(finalLeftA, leftOp, finalLeftB, options?.singleLeft);
  const aRight = formatSideExpr(finalRightA, rightOp, finalRightB, options?.singleRight);
  const questionEquationText = `${qLeft} = ${qRight}`;
  const equationText = `${aLeft} = ${aRight}`;
  const knownSideText = missingSide === 'left' ? qRight : qLeft;
  const narration = `First find the full side: ${knownSideText} = ${knownSideVal}. Now balance the other side to also equal ${knownSideVal}: ${equationText}.`;
  const promptTitle = `Find the missing number: ${questionEquationText}`;
  const promptTip = 'Both sides of the = sign must equal the exact same value.';

  const steps: BalanceEqStep[] = [
    {
      stepNumber: 1,
      title: 'Find the total on the complete side',
      narration: `The complete side (${knownSideText}) equals ${knownSideVal}.`,
      promptTitle: `Step 1: Find the value of ${knownSideText}`,
      promptTip: 'Solve the side with no question mark first.',
      revealAnswer: false,
    },
    {
      stepNumber: 2,
      title: `Match ${knownSideVal} on the other side`,
      narration: `Make the other side equal ${knownSideVal} too.`,
      promptTitle: `Step 2: Balance the missing side to equal ${knownSideVal}`,
      promptTip: promptTip,
      revealAnswer: false,
    },
    {
      stepNumber: 3,
      title: 'Check the balanced equation',
      narration: `Putting ${answer} in the ? box makes both sides equal ${knownSideVal}: ${equationText}.`,
      promptTitle,
      promptTip,
      revealAnswer: true,
    },
  ];

  return {
    eqKind: 'missing-number',
    leftA: finalLeftA,
    leftOp,
    leftB: finalLeftB,
    rightA: finalRightA,
    rightOp,
    rightB: finalRightB,
    missingSide,
    missingSlot,
    missingOp,
    otherTermOnMissingSide,
    knownSideVal,
    answer,
    questionEquationText,
    equationText,
    narration,
    promptTitle,
    promptTip,
    steps,
  };
}

export function getStoryBondFeedback(raw: string, sol: StoryBondSolution): DiagnosticFeedback {
  const trimmed = raw.trim();
  if (!trimmed || !/^-?\d+$/.test(trimmed)) {
    return { ok: false, kind: 'invalid', message: 'Enter a whole number.' };
  }
  const guess = Number.parseInt(trimmed, 10);
  if (guess === sol.answer) {
    return { ok: true, kind: 'correct', message: `Nice work! ${sol.bondEquation}.` };
  }

  if (sol.kind === 'take-apart' || sol.kind === 'unknown-addend') {
    if (sol.partA > 0 && guess === sol.whole + sol.partA) {
      return {
        ok: false,
        kind: 'wrong-operation',
        message: `${sol.whole} is already the whole! You added the whole and part together — subtract or count up from ${sol.partA} to ${sol.whole}.`,
      };
    }
  }

  if (sol.kind === 'put-together' && sol.partA !== sol.partB && guess === Math.abs(sol.partA - sol.partB)) {
    return {
      ok: false,
      kind: 'wrong-operation',
      message: 'Both parts are given, so put them together by adding instead of subtracting!',
    };
  }

  if (sol.kind === 'three-addends' && sol.partC !== undefined) {
    if (
      guess === sol.partA + sol.partB ||
      guess === sol.partA + sol.partC ||
      guess === sol.partB + sol.partC
    ) {
      return {
        ok: false,
        kind: 'wrong',
        message: 'You added only two of the three parts! Remember to include the third addend too.',
      };
    }
  }

  if (Math.abs(guess - sol.answer) === 1) {
    return {
      ok: false,
      kind: 'off-by-one',
      message: 'So close — off by 1! Recount the parts in the number bond.',
    };
  }

  return {
    ok: false,
    kind: 'wrong',
    message:
      sol.unknownSlot === 'whole'
        ? 'Combine all the parts in the bottom circles to find the whole.'
        : `Find what pairs with ${sol.partA} to make the whole ${sol.whole}.`,
  };
}

export function getBalanceEqFeedback(
  raw: string,
  target: BalanceEvaluationResult | BalanceMissingResult
): DiagnosticFeedback {
  const trimmed = raw.trim().toLowerCase();

  if (target.eqKind === 'true-false') {
    let parsed: boolean | null = null;
    if (trimmed === 'true' || trimmed === 't' || trimmed === 'yes') parsed = true;
    if (trimmed === 'false' || trimmed === 'f' || trimmed === 'no') parsed = false;
    if (parsed === null) {
      return { ok: false, kind: 'invalid', message: 'Choose True or False.' };
    }
    if (parsed === target.isTrue) {
      return { ok: true, kind: 'correct', message: target.narration };
    }
    return {
      ok: false,
      kind: 'wrong',
      message: 'Find the total on the left side and the total on the right side separately, then check if they match.',
    };
  }

  if (!trimmed || !/^-?\d+$/.test(trimmed)) {
    return { ok: false, kind: 'invalid', message: 'Enter a whole number.' };
  }
  const guess = Number.parseInt(trimmed, 10);
  if (guess === target.answer) {
    return { ok: true, kind: 'correct', message: `Balanced! ${target.equationText}.` };
  }

  if (target.otherTermOnMissingSide > 0 && guess === target.knownSideVal) {
    return {
      ok: false,
      kind: 'equal-means-answer-trap',
      message: 'Watch out! The = sign means both sides are equal, not "put the total right here." Balance the missing number with the other number on its side.',
    };
  }

  if (
    target.missingOp === '+' &&
    target.otherTermOnMissingSide > 0 &&
    guess === target.knownSideVal + target.otherTermOnMissingSide
  ) {
    return {
      ok: false,
      kind: 'wrong-operation',
      message: `${target.knownSideVal} is the total both sides must equal. Subtract or count on instead of adding both numbers!`,
    };
  }

  if (Math.abs(guess - target.answer) === 1) {
    return {
      ok: false,
      kind: 'off-by-one',
      message: 'Off by 1! Check the total on both sides of the = sign.',
    };
  }

  return {
    ok: false,
    kind: 'wrong',
    message: `Make the missing side equal ${target.knownSideVal}, the same total as the other side.`,
  };
}

export function getG1Unit2SprintKey(p: G1Unit2SprintProblem): string {
  return p.key;
}

function pickInt(min: number, max: number, rng: () => number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function generateG1Unit2SprintProblem(
  filter: 'all' | G1Unit2Tab = 'all',
  rng: () => number = Math.random,
  prevKey?: string
): G1Unit2SprintProblem {
  for (let attempt = 0; attempt < 30; attempt++) {
    const useBalance = filter === 'equal-balance' || (filter === 'all' && rng() < 0.45);

    if (useBalance) {
      const isTrueFalse = rng() < 0.45;
      if (isTrueFalse) {
        const leftA = pickInt(2, 9, rng);
        const leftB = pickInt(2, 9, rng);
        const leftVal = leftA + leftB;
        const makeTrue = rng() < 0.5;
        const rightA = pickInt(1, leftVal - 1, rng);
        const rightB = makeTrue ? leftVal - rightA : Math.max(1, leftVal - rightA + (rng() < 0.5 ? 1 : -1));
        const ev = evaluateBalanceEquation(leftA, '+', leftB, rightA, '+', rightB);
        const key = `g1-bal-tf-${leftA}-${leftB}-${rightA}-${rightB}`;
        if (key === prevKey && attempt < 25) continue;
        return {
          kind: 'equal-balance',
          key,
          tab: 'equal-balance',
          eqKind: 'true-false',
          evaluation: ev,
          prompt: ev.promptTitle,
          answer: ev.isTrue ? 'true' : 'false',
        };
      }

      const targetTotal = pickInt(8, 17, rng);
      const leftA = pickInt(2, targetTotal - 2, rng);
      const leftB = targetTotal - leftA;
      const rightA = pickInt(2, targetTotal - 2, rng);
      const missing = solveMissingBalanceNumber(leftA, '+', leftB, rightA, '+', 0, 'right', 'B');
      const key = `g1-bal-miss-${leftA}-${leftB}-${rightA}`;
      if (key === prevKey && attempt < 25) continue;
      return {
        kind: 'equal-balance',
        key,
        tab: 'equal-balance',
        eqKind: 'missing-number',
        missing,
        prompt: missing.promptTitle,
        answer: String(missing.answer),
      };
    }

    const roll = rng();
    const bondKind: StoryBondKind =
      roll < 0.28
        ? 'put-together'
        : roll < 0.54
          ? 'take-apart'
          : roll < 0.8
            ? 'unknown-addend'
            : 'three-addends';

    let sol: StoryBondSolution;
    let key: string;
    if (bondKind === 'put-together') {
      const a = pickInt(3, 10, rng);
      const b = pickInt(3, 20 - a, rng);
      sol = solveStoryBond('put-together', null, a, b);
      key = `g1-bond-pt-${a}-${b}`;
    } else if (bondKind === 'take-apart') {
      const whole = pickInt(8, 18, rng);
      const a = pickInt(2, whole - 2, rng);
      sol = solveStoryBond('take-apart', whole, a, null);
      key = `g1-bond-ta-${whole}-${a}`;
    } else if (bondKind === 'unknown-addend') {
      const whole = pickInt(9, 19, rng);
      const a = pickInt(3, whole - 2, rng);
      sol = solveStoryBond('unknown-addend', whole, a, null);
      key = `g1-bond-ua-${whole}-${a}`;
    } else {
      const a = pickInt(2, 8, rng);
      const b = 10 - a;
      const c = pickInt(2, 8, rng);
      sol = solveStoryBond('three-addends', null, a, b, c);
      key = `g1-bond-3a-${a}-${b}-${c}`;
    }

    if (key === prevKey && attempt < 25) continue;
    return {
      kind: 'number-bonds',
      key,
      tab: 'number-bonds',
      solution: sol,
      prompt: `Solve: ${sol.questionEquationText}`,
      answer: String(sol.answer),
    };
  }

  const fallback = solveStoryBond('unknown-addend', 13, 8, null);
  return {
    kind: 'number-bonds',
    key: 'g1-bond-ua-13-8-fallback',
    tab: 'number-bonds',
    solution: fallback,
    prompt: `Solve: ${fallback.questionEquationText}`,
    answer: String(fallback.answer),
  };
}
