export type G1Unit5Tab = 'add-tens' | 'make-new-ten';
export type G1Add100Mode =
  | 'add-multiple-10'
  | 'sub-multiple-10'
  | 'add-within-100'
  | 'ten-more-less';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export interface DiagnosticFeedback {
  ok: boolean;
  kind:
    | 'correct'
    | 'invalid'
    | 'forgot-carry'
    | 'added-ones-to-tens'
    | 'wrong-operation'
    | 'off-by-one'
    | 'wrong';
  message: string;
}

export interface G1Add100Preset {
  id: string;
  label: string;
  mode: G1Add100Mode;
  a: number;
  b: number;
  note: string;
}

export const ADDING_100_PRESETS: readonly G1Add100Preset[] = [
  {
    id: 'add-mult10-34-20',
    label: '34 + 20 (Add Tens)',
    mode: 'add-multiple-10',
    a: 34,
    b: 20,
    note: 'Add 2 tens to 3 tens to get 5 tens and 4 ones (54).',
  },
  {
    id: 'add-new-ten-28-5',
    label: '28 + 5 (Make a New Ten)',
    mode: 'add-within-100',
    a: 28,
    b: 5,
    note: '8 + 5 = 13 ones: bundle 10 ones into 1 new ten → 33.',
  },
  {
    id: 'add-new-ten-47-36',
    label: '47 + 36 (Bundle 10 Ones)',
    mode: 'add-within-100',
    a: 47,
    b: 36,
    note: '7 + 6 = 13 ones → bundle 10 ones into 1 new ten → 83.',
  },
  {
    id: 'add-no-regroup-42-15',
    label: '42 + 15 (Combine Tens & Ones)',
    mode: 'add-within-100',
    a: 42,
    b: 15,
    note: '2 + 5 = 7 ones (under 10) and 4 + 1 = 5 tens → 57.',
  },
  {
    id: 'ten-more-56',
    label: '56 + 10 (10 More)',
    mode: 'ten-more-less',
    a: 56,
    b: 10,
    note: '10 more than 56 increases the tens digit by 1 → 66.',
  },
  {
    id: 'ten-less-56',
    label: '56 − 10 (10 Less)',
    mode: 'ten-more-less',
    a: 56,
    b: -10,
    note: '10 less than 56 decreases the tens digit by 1 → 46.',
  },
  {
    id: 'sub-mult10-80-30',
    label: '80 − 30 (Subtract Tens)',
    mode: 'sub-multiple-10',
    a: 80,
    b: 30,
    note: '8 tens minus 3 tens leaves 5 tens (50).',
  },
];

export interface G1Add100Step {
  stepNumber: number;
  title: string;
  narration: string;
  promptTitle: string;
  promptTip: string;
  expectedInput: number;
  displayTens: number;
  displayOnes: number;
  showRegroupCue: boolean;
  revealAnswer: boolean;
}

export interface G1Add100Solution {
  mode: G1Add100Mode;
  a: number;
  b: number;
  isSubtraction: boolean;
  aTens: number;
  aOnes: number;
  bTens: number;
  bOnes: number;
  combinedTensBeforeRegroup: number;
  combinedOnesBeforeRegroup: number;
  makesNewTen: boolean;
  finalHundreds: number;
  finalTens: number;
  finalOnes: number;
  answer: number;
  equationText: string;
  questionText: string;
  steps: G1Add100Step[];
}

export function formatG1TenOneWord(count: number, unit: 'ten' | 'one'): string {
  return count === 1 ? `1 ${unit}` : `${count} ${unit}s`;
}

export function validateAddingWithin100(
  mode: G1Add100Mode,
  a: number,
  b: number
): ValidationResult {
  if (!Number.isInteger(a) || !Number.isInteger(b)) {
    return { valid: false, error: 'Use whole numbers only.' };
  }

  if (mode === 'add-multiple-10') {
    if (a < 0 || a > 99) {
      return { valid: false, error: 'Keep the starting number between 0 and 99.' };
    }
    if (b < 10 || b > 90 || b % 10 !== 0) {
      return { valid: false, error: 'Second number must be a multiple of 10 from 10 to 90.' };
    }
    if (a + b > 100) {
      return { valid: false, error: 'Keep the sum within 100 (a + b <= 100).' };
    }
    return { valid: true };
  }

  if (mode === 'sub-multiple-10') {
    if (a < 10 || a > 90 || a % 10 !== 0 || b < 10 || b > 90 || b % 10 !== 0) {
      return {
        valid: false,
        error: 'Both numbers must be multiples of 10 from 10 to 90.',
      };
    }
    if (a < b) {
      return {
        valid: false,
        error: 'The starting multiple of 10 must be greater than or equal to the subtracted multiple of 10.',
      };
    }
    return { valid: true };
  }

  if (mode === 'ten-more-less') {
    if (a < 0 || a > 99) {
      return { valid: false, error: 'Keep the starting number between 0 and 99.' };
    }
    if (b !== 10 && b !== -10) {
      return { valid: false, error: 'Use +10 for 10 more or -10 for 10 less.' };
    }
    if (a + b < 0 || a + b > 100) {
      return { valid: false, error: 'Keep the result between 0 and 100.' };
    }
    return { valid: true };
  }

  // 'add-within-100'
  if (a < 0 || a > 99 || b < 0 || b > 99) {
    return { valid: false, error: 'Keep both addends between 0 and 99.' };
  }
  if (a + b > 100) {
    return { valid: false, error: 'Keep the sum within 100 (a + b <= 100).' };
  }
  return { valid: true };
}

export function solveAddingWithin100(
  mode: G1Add100Mode,
  a: number,
  b: number
): G1Add100Solution {
  const check = validateAddingWithin100(mode, a, b);
  if (!check.valid) {
    throw new Error(check.error ?? 'Invalid within-100 inputs.');
  }

  const aTens = Math.floor(a / 10);
  const aOnes = a % 10;

  if (mode === 'sub-multiple-10') {
    const bTens = Math.floor(b / 10);
    const bOnes = 0;
    const answer = a - b;
    const finalTens = Math.floor(answer / 10);
    const finalOnes = 0;

    const steps: G1Add100Step[] = [
      {
        stepNumber: 1,
        title: 'Count the starting tens',
        narration: `${a} is ${formatG1TenOneWord(aTens, 'ten')} and 0 ones.`,
        promptTitle: `Step 1: How many tens rods make ${a}?`,
        promptTip: 'Each ten rod stands for 10.',
        expectedInput: aTens,
        displayTens: aTens,
        displayOnes: 0,
        showRegroupCue: false,
        revealAnswer: false,
      },
      {
        stepNumber: 2,
        title: `Take away ${formatG1TenOneWord(bTens, 'ten')}`,
        narration: `Subtract ${b} (${formatG1TenOneWord(bTens, 'ten')}) from ${formatG1TenOneWord(aTens, 'ten')}: ${aTens} − ${bTens} = ${finalTens} (${formatG1TenOneWord(finalTens, 'ten')}).`,
        promptTitle: `Step 2: How many tens are left (${aTens} − ${bTens})?`,
        promptTip: `Take away ${formatG1TenOneWord(bTens, 'ten')} from ${formatG1TenOneWord(aTens, 'ten')}.`,
        expectedInput: finalTens,
        displayTens: finalTens,
        displayOnes: 0,
        showRegroupCue: false,
        revealAnswer: false,
      },
      {
        stepNumber: 3,
        title: 'Read the difference',
        narration: `${formatG1TenOneWord(finalTens, 'ten')} equals ${answer}: ${a} − ${b} = ${answer}.`,
        promptTitle: `Step 3: What is ${a} − ${b}?`,
        promptTip: `Convert ${formatG1TenOneWord(finalTens, 'ten')} into a number.`,
        expectedInput: answer,
        displayTens: finalTens,
        displayOnes: 0,
        showRegroupCue: false,
        revealAnswer: true,
      },
    ];

    return {
      mode,
      a,
      b,
      isSubtraction: true,
      aTens,
      aOnes,
      bTens,
      bOnes,
      combinedTensBeforeRegroup: aTens,
      combinedOnesBeforeRegroup: 0,
      makesNewTen: false,
      finalHundreds: 0,
      finalTens,
      finalOnes,
      answer,
      equationText: `${a} − ${b} = ${answer}`,
      questionText: `${a} − ${b} = ?`,
      steps,
    };
  }

  if (mode === 'ten-more-less') {
    const isLess = b < 0;
    const answer = a + b;
    const finalHundreds = Math.floor(answer / 100);
    const finalTens = Math.floor((answer % 100) / 10);
    const finalOnes = answer % 10;
    const displayFinalTens = Math.floor(answer / 10);
    const shiftLabel = isLess ? '10 less' : '10 more';
    const opSymbol = isLess ? '−' : '+';

    const steps: G1Add100Step[] = [
      {
        stepNumber: 1,
        title: 'Look at tens and ones',
        narration: `${a} has ${formatG1TenOneWord(aTens, 'ten')} and ${formatG1TenOneWord(aOnes, 'one')}.`,
        promptTitle: `Step 1: How many tens are in ${a}?`,
        promptTip: 'Look at the tens place on the left.',
        expectedInput: aTens,
        displayTens: aTens,
        displayOnes: aOnes,
        showRegroupCue: false,
        revealAnswer: false,
      },
      {
        stepNumber: 2,
        title: isLess ? 'Take away 1 ten' : 'Add 1 ten',
        narration: `Finding ${shiftLabel} changes the tens by 1 while keeping ${formatG1TenOneWord(aOnes, 'one')} the same: ${aTens} ${opSymbol} 1 = ${displayFinalTens} (${formatG1TenOneWord(displayFinalTens, 'ten')}).`,
        promptTitle: `Step 2: What is the new number of tens (${aTens} ${opSymbol} 1)?`,
        promptTip: isLess
          ? '10 less means 1 fewer ten rod; ones stay the same.'
          : '10 more means 1 more ten rod; ones stay the same.',
        expectedInput: displayFinalTens,
        displayTens: displayFinalTens,
        displayOnes: finalOnes,
        showRegroupCue: false,
        revealAnswer: false,
      },
      {
        stepNumber: 3,
        title: `Read ${shiftLabel}`,
        narration: `${formatG1TenOneWord(displayFinalTens, 'ten')} and ${formatG1TenOneWord(finalOnes, 'one')} make ${answer}: ${a} ${opSymbol} 10 = ${answer}.`,
        promptTitle: `Step 3: What is ${shiftLabel} than ${a}?`,
        promptTip: 'Put the new tens digit together with the unchanged ones digit.',
        expectedInput: answer,
        displayTens: displayFinalTens,
        displayOnes: finalOnes,
        showRegroupCue: false,
        revealAnswer: true,
      },
    ];

    return {
      mode,
      a,
      b,
      isSubtraction: isLess,
      aTens,
      aOnes,
      bTens: isLess ? -1 : 1,
      bOnes: 0,
      combinedTensBeforeRegroup: isLess ? aTens : aTens + 1,
      combinedOnesBeforeRegroup: aOnes,
      makesNewTen: false,
      finalHundreds,
      finalTens,
      finalOnes,
      answer,
      equationText: `${a} ${opSymbol} 10 = ${answer}`,
      questionText: `${a} ${opSymbol} 10 = ?`,
      steps,
    };
  }

  // 'add-multiple-10' or 'add-within-100'
  const bTens = Math.floor(b / 10);
  const bOnes = b % 10;
  const answer = a + b;
  const combinedTens = aTens + bTens;
  const combinedOnes = aOnes + bOnes;
  const makesNewTen = combinedOnes >= 10;
  const finalHundreds = Math.floor(answer / 100);
  const finalTens = Math.floor((answer % 100) / 10);
  const finalOnes = answer % 10;
  const displayFinalTens = Math.floor(answer / 10);

  if (mode === 'add-multiple-10') {
    const steps: G1Add100Step[] = [
      {
        stepNumber: 1,
        title: 'Check the tens and ones',
        narration: `${a} has ${formatG1TenOneWord(aTens, 'ten')} and ${formatG1TenOneWord(aOnes, 'one')}. ${b} adds ${formatG1TenOneWord(bTens, 'ten')} and 0 ones.`,
        promptTitle: `Step 1: How many tens are in ${b}?`,
        promptTip: `Count by tens to see how many ten rods make ${b}.`,
        expectedInput: bTens,
        displayTens: aTens,
        displayOnes: aOnes,
        showRegroupCue: false,
        revealAnswer: false,
      },
      {
        stepNumber: 2,
        title: 'Combine the tens',
        narration: `Add the tens: ${formatG1TenOneWord(aTens, 'ten')} + ${formatG1TenOneWord(bTens, 'ten')} = ${formatG1TenOneWord(displayFinalTens, 'ten')}. The ${formatG1TenOneWord(finalOnes, 'one')} ${finalOnes === 1 ? 'stays' : 'stay'} the same.`,
        promptTitle: `Step 2: How many tens are there in all (${aTens} + ${bTens})?`,
        promptTip: 'Only the tens rods change when adding a multiple of 10.',
        expectedInput: displayFinalTens,
        displayTens: displayFinalTens,
        displayOnes: finalOnes,
        showRegroupCue: false,
        revealAnswer: false,
      },
      {
        stepNumber: 3,
        title: 'Find the total sum',
        narration: `${formatG1TenOneWord(displayFinalTens, 'ten')} and ${formatG1TenOneWord(finalOnes, 'one')} make ${answer}: ${a} + ${b} = ${answer}.`,
        promptTitle: `Step 3: What is ${a} + ${b}?`,
        promptTip: 'Combine all the tens and the ones to write the sum.',
        expectedInput: answer,
        displayTens: displayFinalTens,
        displayOnes: finalOnes,
        showRegroupCue: false,
        revealAnswer: true,
      },
    ];

    return {
      mode,
      a,
      b,
      isSubtraction: false,
      aTens,
      aOnes,
      bTens,
      bOnes,
      combinedTensBeforeRegroup: combinedTens,
      combinedOnesBeforeRegroup: combinedOnes,
      makesNewTen: false,
      finalHundreds,
      finalTens,
      finalOnes,
      answer,
      equationText: `${a} + ${b} = ${answer}`,
      questionText: `${a} + ${b} = ?`,
      steps,
    };
  }

  // 'add-within-100'
  const steps: G1Add100Step[] = [
    {
      stepNumber: 1,
      title: 'Combine the ones',
      narration: `Put ${formatG1TenOneWord(aOnes, 'one')} and ${formatG1TenOneWord(bOnes, 'one')} together to get ${formatG1TenOneWord(combinedOnes, 'one')}.`,
      promptTitle: `Step 1: How many ones are there together (${aOnes} + ${bOnes})?`,
      promptTip: 'Count all the ones cubes before making a ten.',
      expectedInput: combinedOnes,
      displayTens: combinedTens,
      displayOnes: combinedOnes,
      showRegroupCue: makesNewTen,
      revealAnswer: false,
    },
    {
      stepNumber: 2,
      title: makesNewTen ? 'Make a new ten' : 'Add the tens',
      narration: makesNewTen
        ? `10 ones bundle into 1 new ten! Now there ${displayFinalTens === 1 ? 'is' : 'are'} ${formatG1TenOneWord(displayFinalTens, 'ten')} and ${formatG1TenOneWord(finalOnes, 'one')} left over.`
        : `${formatG1TenOneWord(combinedOnes, 'one')} is less than 10, so no new ten is made. Add tens: ${aTens} + ${bTens} = ${displayFinalTens}.`,
      promptTitle: makesNewTen
        ? 'Step 2: After making 1 new ten, how many ones are left?'
        : `Step 2: How many tens are there in all (${aTens} + ${bTens})?`,
      promptTip: makesNewTen
        ? 'Take 10 ones to build 1 ten rod and count the remaining ones.'
        : 'Add the tens rods from both numbers.',
      expectedInput: makesNewTen ? finalOnes : displayFinalTens,
      displayTens: displayFinalTens,
      displayOnes: finalOnes,
      showRegroupCue: false,
      revealAnswer: false,
    },
    {
      stepNumber: 3,
      title: 'Read the total sum',
      narration: `${formatG1TenOneWord(displayFinalTens, 'ten')} and ${formatG1TenOneWord(finalOnes, 'one')} make ${answer}: ${a} + ${b} = ${answer}.`,
      promptTitle: `Step 3: What is ${a} + ${b} in all?`,
      promptTip: 'Combine the final tens and ones to read the sum.',
      expectedInput: answer,
      displayTens: displayFinalTens,
      displayOnes: finalOnes,
      showRegroupCue: false,
      revealAnswer: true,
    },
  ];

  return {
    mode,
    a,
    b,
    isSubtraction: false,
    aTens,
    aOnes,
    bTens,
    bOnes,
    combinedTensBeforeRegroup: combinedTens,
    combinedOnesBeforeRegroup: combinedOnes,
    makesNewTen,
    finalHundreds,
    finalTens,
    finalOnes,
    answer,
    equationText: `${a} + ${b} = ${answer}`,
    questionText: `${a} + ${b} = ?`,
    steps,
  };
}

export function getAddingWithin100Feedback(
  raw: string,
  sol: G1Add100Solution
): DiagnosticFeedback {
  const trimmed = raw.trim();
  if (!trimmed || !/^-?\d+$/.test(trimmed)) {
    return { ok: false, kind: 'invalid', message: 'Enter a whole number.' };
  }
  const guess = Number.parseInt(trimmed, 10);

  if (guess === sol.answer) {
    return {
      ok: true,
      kind: 'correct',
      message: `Great job! ${sol.equationText}.`,
    };
  }

  if (sol.isSubtraction) {
    const absB = Math.abs(sol.b);
    if (guess === sol.a + absB) {
      return {
        ok: false,
        kind: 'wrong-operation',
        message: 'Check the − sign! Take tens away instead of adding.',
      };
    }
    const bTensCount = Math.floor(absB / 10);
    if (bTensCount > 0 && absB % 10 === 0 && guess === sol.a - bTensCount) {
      return {
        ok: false,
        kind: 'added-ones-to-tens',
        message: 'Watch the place value! Subtracting tens takes away tens rods, not ones cubes.',
      };
    }
    if (Math.abs(guess - sol.answer) === 1) {
      return {
        ok: false,
        kind: 'off-by-one',
        message: 'Off by 1! Check your ones digit carefully.',
      };
    }
    return {
      ok: false,
      kind: 'wrong',
      message: 'Count the tens rods left after taking away tens; the ones stay the same.',
    };
  }

  // Addition diagnostics
  if (sol.makesNewTen && guess === sol.answer - 10) {
    return {
      ok: false,
      kind: 'forgot-carry',
      message: 'You combined the ones, but forgot to add the new ten made from 10 ones!',
    };
  }

  if (sol.b !== 0 && guess === Math.abs(sol.a - sol.b)) {
    return {
      ok: false,
      kind: 'wrong-operation',
      message: 'Check the + sign! Combine both numbers instead of subtracting.',
    };
  }

  if (sol.b > 0 && sol.b < 10 && guess === sol.a + sol.b * 10) {
    return {
      ok: false,
      kind: 'added-ones-to-tens',
      message: 'Watch the place value! Those are ones cubes, so add them to the ones place, not the tens place.',
    };
  }

  if (sol.b >= 10 && sol.b % 10 === 0 && guess === sol.a + Math.floor(sol.b / 10)) {
    return {
      ok: false,
      kind: 'added-ones-to-tens',
      message: 'Watch the place value! Adding tens changes the tens place, not just the ones place.',
    };
  }

  if (Math.abs(guess - sol.answer) === 1) {
    return {
      ok: false,
      kind: 'off-by-one',
      message: 'Close — off by 1! Recount the ones cubes.',
    };
  }

  return {
    ok: false,
    kind: 'wrong',
    message: 'Add the ones first to see if 10 ones make a new ten, then count all the tens and ones.',
  };
}

export interface G1Unit5SprintProblem {
  kind: G1Add100Mode;
  key: string;
  tab: G1Unit5Tab;
  solution: G1Add100Solution;
  prompt: string;
  answer: string;
}

export function getG1Unit5SprintKey(p: G1Unit5SprintProblem): string {
  return p.key;
}

function pickInt(min: number, max: number, rng: () => number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function generateG1Unit5SprintProblem(
  filter: 'all' | G1Unit5Tab = 'all',
  rng: () => number = Math.random,
  prevKey?: string
): G1Unit5SprintProblem {
  for (let attempt = 0; attempt < 30; attempt++) {
    const useAddTensTab =
      filter === 'add-tens' || (filter === 'all' && rng() < 0.5);

    if (useAddTensTab) {
      const r = rng();
      const mode: G1Add100Mode =
        r < 0.35 ? 'add-multiple-10' : r < 0.68 ? 'sub-multiple-10' : 'ten-more-less';

      if (mode === 'add-multiple-10') {
        const a = pickInt(12, 79, rng);
        const maxTens = Math.floor((100 - a) / 10);
        const b = pickInt(1, Math.max(1, maxTens), rng) * 10;
        const sol = solveAddingWithin100(mode, a, b);
        const key = `u5-add10-${a}-${b}`;
        if (key === prevKey && attempt < 25) continue;
        return {
          kind: mode,
          key,
          tab: 'add-tens',
          solution: sol,
          prompt: `Add tens: ${sol.questionText}`,
          answer: String(sol.answer),
        };
      }

      if (mode === 'sub-multiple-10') {
        const aTens = pickInt(3, 9, rng);
        const bTens = pickInt(1, aTens - 1, rng);
        const a = aTens * 10;
        const b = bTens * 10;
        const sol = solveAddingWithin100(mode, a, b);
        const key = `u5-sub10-${a}-${b}`;
        if (key === prevKey && attempt < 25) continue;
        return {
          kind: mode,
          key,
          tab: 'add-tens',
          solution: sol,
          prompt: `Subtract tens: ${sol.questionText}`,
          answer: String(sol.answer),
        };
      }

      // ten-more-less
      const isLess = rng() < 0.5;
      const a = isLess ? pickInt(15, 96, rng) : pickInt(12, 89, rng);
      const b = isLess ? -10 : 10;
      const sol = solveAddingWithin100('ten-more-less', a, b);
      const key = `u5-tml-${a}-${b}`;
      if (key === prevKey && attempt < 25) continue;
      return {
        kind: 'ten-more-less',
        key,
        tab: 'add-tens',
        solution: sol,
        prompt: isLess ? `Find 10 less than ${a}:` : `Find 10 more than ${a}:`,
        answer: String(sol.answer),
      };
    }

    // 'make-new-ten' tab: 2-digit + 1-digit or 2-digit + 2-digit within 100
    const oneDigitSecond = rng() < 0.5;
    let a = 28;
    let b = 5;
    if (oneDigitSecond) {
      a = pickInt(14, 89, rng);
      const minB = Math.max(1, 10 - (a % 10));
      const maxB = Math.min(9, 100 - a);
      b = minB <= maxB ? pickInt(minB, maxB, rng) : pickInt(1, Math.max(1, maxB), rng);
    } else {
      a = pickInt(14, 69, rng);
      b = pickInt(12, Math.min(59, 100 - a), rng);
    }
    const sol = solveAddingWithin100('add-within-100', a, b);
    const key = `u5-add100-${a}-${b}`;
    if (key === prevKey && attempt < 25) continue;
    return {
      kind: 'add-within-100',
      key,
      tab: 'make-new-ten',
      solution: sol,
      prompt: `Solve: ${sol.questionText}`,
      answer: String(sol.answer),
    };
  }

  const fallback = solveAddingWithin100('add-within-100', 28, 5);
  return {
    kind: 'add-within-100',
    key: 'u5-add100-28-5',
    tab: 'make-new-ten',
    solution: fallback,
    prompt: `Solve: ${fallback.questionText}`,
    answer: String(fallback.answer),
  };
}
