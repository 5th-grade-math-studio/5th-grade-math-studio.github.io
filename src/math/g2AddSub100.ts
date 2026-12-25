export type G2Unit2Tab = 'base-ten' | 'stories';
export type AddSub100Op = 'add' | 'sub';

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
    | 'upside-down-sub'
    | 'forgot-reduce-tens'
    | 'wrong-operation'
    | 'off-by-one'
    | 'wrong';
  message: string;
}

export interface AddSub100Preset {
  id: string;
  label: string;
  op: AddSub100Op;
  a: number;
  b: number;
  note: string;
}

export const ADD_SUB_100_PRESETS: AddSub100Preset[] = [
  { id: 'add-regroup-37-28', label: '37 + 28 (Bundle 10)', op: 'add', a: 37, b: 28, note: '7 + 8 = 15 ones → bundle 10 into 1 new ten' },
  { id: 'add-make-100-46-54', label: '46 + 54 (Makes 100)', op: 'add', a: 46, b: 54, note: '6 + 4 = 10 ones and 10 tens make 100' },
  { id: 'add-no-regroup-42-35', label: '42 + 35 (No Regroup)', op: 'add', a: 42, b: 35, note: 'Add ones (7), then add tens (7)' },
  { id: 'sub-unbundle-52-27', label: '52 − 27 (Unbundle)', op: 'sub', a: 52, b: 27, note: 'Unbundle 1 ten → 10 ones so 12 − 7 = 5' },
  { id: 'sub-unbundle-70-34', label: '70 − 34 (From 70)', op: 'sub', a: 70, b: 34, note: 'Trade 1 ten for 10 ones, leaving 6 tens and 10 ones' },
  { id: 'sub-no-regroup-68-23', label: '68 − 23 (No Regroup)', op: 'sub', a: 68, b: 23, note: '8 − 3 = 5 ones and 6 − 2 = 4 tens' },
];

export interface AddSub100Step {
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

export interface AddSub100Solution {
  op: AddSub100Op;
  a: number;
  b: number;
  answer: number;
  aTens: number;
  aOnes: number;
  bTens: number;
  bOnes: number;
  regroupingNeeded: boolean;
  combinedTensBeforeRegroup: number;
  combinedOnesBeforeRegroup: number;
  unbundledTens: number;
  unbundledOnes: number;
  finalHundreds: number;
  finalTens: number;
  finalOnes: number;
  equationText: string;
  questionText: string;
  steps: AddSub100Step[];
}

export function formatTensOnesWord(count: number, unit: 'ten' | 'one'): string {
  return count === 1 ? `1 ${unit}` : `${count} ${unit}s`;
}

export function validateAddSub100(op: AddSub100Op, a: number, b: number): ValidationResult {
  if (!Number.isInteger(a) || !Number.isInteger(b)) {
    return { valid: false, error: 'Enter whole numbers between 0 and 99.' };
  }
  if (a < 0 || a > 99 || b < 0 || b > 99) {
    return { valid: false, error: 'Keep both numbers between 0 and 99.' };
  }
  if (op === 'add' && a + b > 100) {
    return { valid: false, error: 'Keep the sum within 100 (a + b ≤ 100).' };
  }
  if (op === 'sub' && a < b) {
    return { valid: false, error: 'For subtraction, the first number must be greater than or equal to the second.' };
  }
  return { valid: true };
}

export function solveAddSub100(op: AddSub100Op, a: number, b: number): AddSub100Solution {
  const check = validateAddSub100(op, a, b);
  if (!check.valid) {
    throw new Error(check.error ?? 'Invalid within-100 inputs.');
  }

  const aTens = Math.floor(a / 10);
  const aOnes = a % 10;
  const bTens = Math.floor(b / 10);
  const bOnes = b % 10;

  if (op === 'add') {
    const answer = a + b;
    const combinedTens = aTens + bTens;
    const combinedOnes = aOnes + bOnes;
    const regroupingNeeded = combinedOnes >= 10;
    const finalHundreds = Math.floor(answer / 100);
    const finalTens = Math.floor((answer % 100) / 10);
    const finalOnes = answer % 10;

    const steps: AddSub100Step[] = [
      {
        stepNumber: 1,
        title: 'Add the ones',
        narration: `Combine ${formatTensOnesWord(aOnes, 'one')} and ${formatTensOnesWord(bOnes, 'one')} to get ${formatTensOnesWord(combinedOnes, 'one')}.`,
        promptTitle: `Step 1: Add the ones (${aOnes} + ${bOnes})`,
        promptTip: 'Count the ones cubes from both numbers together.',
        expectedInput: combinedOnes,
        displayTens: combinedTens,
        displayOnes: combinedOnes,
        showRegroupCue: regroupingNeeded,
        revealAnswer: false,
      },
      {
        stepNumber: 2,
        title: regroupingNeeded ? 'Bundle 10 ones into 1 ten' : 'Check tens and ones',
        narration: regroupingNeeded
          ? `10 ones bundle into 1 new ten, leaving ${formatTensOnesWord(finalOnes, 'one')} and making ${formatTensOnesWord(combinedTens + 1, 'ten')}.`
          : `You have ${formatTensOnesWord(combinedOnes, 'one')}, which is under 10, so no bundling is needed.`,
        promptTitle: regroupingNeeded
          ? 'Step 2: How many ones are left after bundling 10 into 1 ten?'
          : 'Step 2: How many tens are there in all?',
        promptTip: regroupingNeeded
          ? 'Take 10 from the combined ones to form 1 new ten rod.'
          : `Add the tens rods: ${aTens} + ${bTens}.`,
        expectedInput: regroupingNeeded ? finalOnes : combinedTens,
        displayTens: Math.floor(answer / 10),
        displayOnes: finalOnes,
        showRegroupCue: false,
        revealAnswer: false,
      },
      {
        stepNumber: 3,
        title: 'Find the total sum',
        narration: `${formatTensOnesWord(Math.floor(answer / 10), 'ten')} and ${formatTensOnesWord(finalOnes, 'one')} make ${answer}: ${a} + ${b} = ${answer}.`,
        promptTitle: `Step 3: What is ${a} + ${b} in all?`,
        promptTip:
          answer === 100
            ? '10 tens bundle into 1 hundred — write the 3-digit sum.'
            : 'Put the final tens and ones together to read the 2-digit sum.',
        expectedInput: answer,
        displayTens: Math.floor(answer / 10),
        displayOnes: finalOnes,
        showRegroupCue: false,
        revealAnswer: true,
      },
    ];

    return {
      op,
      a,
      b,
      answer,
      aTens,
      aOnes,
      bTens,
      bOnes,
      regroupingNeeded,
      combinedTensBeforeRegroup: combinedTens,
      combinedOnesBeforeRegroup: combinedOnes,
      unbundledTens: aTens,
      unbundledOnes: aOnes,
      finalHundreds,
      finalTens,
      finalOnes,
      equationText: `${a} + ${b} = ${answer}`,
      questionText: `${a} + ${b} = ?`,
      steps,
    };
  }

  // Subtraction
  const answer = a - b;
  const regroupingNeeded = aOnes < bOnes;
  const unbundledTens = regroupingNeeded ? aTens - 1 : aTens;
  const unbundledOnes = regroupingNeeded ? aOnes + 10 : aOnes;
  const finalTens = Math.floor(answer / 10);
  const finalOnes = answer % 10;

  const steps: AddSub100Step[] = [
    {
      stepNumber: 1,
      title: regroupingNeeded ? 'Unbundle 1 ten into 10 ones' : 'Check the ones place',
      narration: regroupingNeeded
        ? `Only ${formatTensOnesWord(aOnes, 'one')} — not enough to take ${bOnes}! Unbundle 1 ten into 10 ones to make ${formatTensOnesWord(unbundledTens, 'ten')} and ${formatTensOnesWord(unbundledOnes, 'one')}.`
        : `${formatTensOnesWord(aOnes, 'one')} is enough to subtract ${bOnes} without unbundling.`,
      promptTitle: regroupingNeeded
        ? `Step 1: After unbundling 1 ten, how many ones do you have to subtract from?`
        : `Step 1: Subtract the ones (${aOnes} − ${bOnes})`,
      promptTip: regroupingNeeded
        ? `Add 10 ones to ${aOnes} ones when 1 ten rod unbundles.`
        : `Take ${bOnes} away from ${aOnes}.`,
      expectedInput: regroupingNeeded ? unbundledOnes : finalOnes,
      displayTens: unbundledTens,
      displayOnes: unbundledOnes,
      showRegroupCue: regroupingNeeded,
      revealAnswer: false,
    },
    {
      stepNumber: 2,
      title: 'Subtract ones and tens',
      narration: `Subtract ones: ${unbundledOnes} − ${bOnes} = ${finalOnes}. Subtract tens: ${unbundledTens} − ${bTens} = ${finalTens}.`,
      promptTitle: regroupingNeeded
        ? `Step 2: Now subtract the ones (${unbundledOnes} − ${bOnes})`
        : `Step 2: Subtract the tens (${aTens} − ${bTens})`,
      promptTip: regroupingNeeded
        ? `Take ${bOnes} ones away from your ${unbundledOnes} ones.`
        : `Take ${bTens} tens rods away from ${aTens} tens rods.`,
      expectedInput: regroupingNeeded ? finalOnes : finalTens,
      displayTens: finalTens,
      displayOnes: finalOnes,
      showRegroupCue: false,
      revealAnswer: false,
    },
    {
      stepNumber: 3,
      title: 'Read the difference',
      narration: `${formatTensOnesWord(finalTens, 'ten')} and ${formatTensOnesWord(finalOnes, 'one')} remain: ${a} − ${b} = ${answer}.`,
      promptTitle: `Step 3: What is ${a} − ${b}?`,
      promptTip: `Combine ${formatTensOnesWord(finalTens, 'ten')} and ${formatTensOnesWord(finalOnes, 'one')}.`,
      expectedInput: answer,
      displayTens: finalTens,
      displayOnes: finalOnes,
      showRegroupCue: false,
      revealAnswer: true,
    },
  ];

  return {
    op,
    a,
    b,
    answer,
    aTens,
    aOnes,
    bTens,
    bOnes,
    regroupingNeeded,
    combinedTensBeforeRegroup: aTens,
    combinedOnesBeforeRegroup: aOnes,
    unbundledTens,
    unbundledOnes,
    finalHundreds: 0,
    finalTens,
    finalOnes,
    equationText: `${a} − ${b} = ${answer}`,
    questionText: `${a} − ${b} = ?`,
    steps,
  };
}

export function getAddSub100Feedback(guessRaw: string, sol: AddSub100Solution): DiagnosticFeedback {
  const trimmed = guessRaw.trim();
  if (!trimmed || !/^-?\d+$/.test(trimmed)) {
    return { ok: false, kind: 'invalid', message: 'Enter a whole number.' };
  }
  const guess = Number.parseInt(trimmed, 10);
  if (guess === sol.answer) {
    return { ok: true, kind: 'correct', message: `Great job! ${sol.equationText}.` };
  }

  if (sol.op === 'add') {
    if (guess === Math.abs(sol.a - sol.b)) {
      return {
        ok: false,
        kind: 'wrong-operation',
        message: 'Check the + sign! Combine both numbers instead of subtracting.',
      };
    }
    if (sol.regroupingNeeded && guess === sol.answer - 10) {
      return {
        ok: false,
        kind: 'forgot-carry',
        message: 'You forgot to include the new ten bundled from the 10 ones!',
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
      message: 'Add the ones first, bundle 10 ones into 1 ten if needed, then add all the tens.',
    };
  }

  // Subtraction diagnostics
  if (guess === sol.a + sol.b) {
    return {
      ok: false,
      kind: 'wrong-operation',
      message: 'Check the − sign! Take away instead of adding.',
    };
  }
  if (sol.regroupingNeeded) {
    const upsideDown = (sol.aTens - sol.bTens) * 10 + Math.abs(sol.aOnes - sol.bOnes);
    if (guess === upsideDown) {
      return {
        ok: false,
        kind: 'upside-down-sub',
        message: `Watch out: don't flip ${sol.aOnes} − ${sol.bOnes} upside down! Unbundle 1 ten into 10 ones first.`,
      };
    }
    const forgotReduce = (sol.aTens - sol.bTens) * 10 + sol.finalOnes;
    if (guess === forgotReduce) {
      return {
        ok: false,
        kind: 'forgot-reduce-tens',
        message: 'Remember: after unbundling 1 ten into 10 ones, you have 1 fewer ten left in the tens place!',
      };
    }
  }
  if (Math.abs(guess - sol.answer) === 1) {
    return {
      ok: false,
      kind: 'off-by-one',
      message: 'Off by 1! Check your ones subtraction carefully.',
    };
  }
  return {
    ok: false,
    kind: 'wrong',
    message: 'Unbundle 1 ten into 10 ones if the top ones digit is smaller, then subtract ones and tens.',
  };
}

export type StoryStructureKind = 'add-to' | 'take-from' | 'compare-more' | 'part-unknown';

export interface Story100Problem {
  id: string;
  kind: StoryStructureKind;
  prompt: string;
  whole: number | null;
  partA: number | null;
  partB: number | null;
  unknownSlot: 'whole' | 'partA' | 'partB';
  answer: number;
  equationHint: string;
}

export const STORY_100_PRESETS: Story100Problem[] = [
  {
    id: 'story-add-to-38-26',
    kind: 'add-to',
    prompt: 'Maya collected 38 shells in the morning and 26 shells after lunch. How many shells does she have in all?',
    whole: null,
    partA: 38,
    partB: 26,
    unknownSlot: 'whole',
    answer: 64,
    equationHint: '38 + 26 = ?',
  },
  {
    id: 'story-take-from-72-29',
    kind: 'take-from',
    prompt: 'A basket held 72 apples. Students ate 29 apples at snack time. How many apples are left?',
    whole: 72,
    partA: 29,
    partB: null,
    unknownSlot: 'partB',
    answer: 43,
    equationHint: '72 − 29 = ?',
  },
  {
    id: 'story-compare-54-37',
    kind: 'compare-more',
    prompt: 'Leo read 54 pages and Sam read 37 pages. How many more pages did Leo read than Sam?',
    whole: 54,
    partA: 37,
    partB: null,
    unknownSlot: 'partB',
    answer: 17,
    equationHint: '37 + ? = 54 (or 54 − 37)',
  },
  {
    id: 'story-part-unknown-28-63',
    kind: 'part-unknown',
    prompt: 'A sticker book has 63 stickers in all. 28 are star stickers and the rest are animal stickers. How many animal stickers are there?',
    whole: 63,
    partA: 28,
    partB: null,
    unknownSlot: 'partB',
    answer: 35,
    equationHint: '28 + ? = 63',
  },
];

export function getStory100Feedback(guessRaw: string, prob: Story100Problem): DiagnosticFeedback {
  const trimmed = guessRaw.trim();
  if (!trimmed || !/^-?\d+$/.test(trimmed)) {
    return { ok: false, kind: 'invalid', message: 'Enter a whole number.' };
  }
  const guess = Number.parseInt(trimmed, 10);
  if (guess === prob.answer) {
    return { ok: true, kind: 'correct', message: 'Awesome! Your number bond and operation match the story.' };
  }

  if (prob.unknownSlot !== 'whole' && prob.whole !== null && (prob.partA !== null || prob.partB !== null)) {
    const knownPart = prob.partA ?? prob.partB ?? 0;
    if (guess === prob.whole + knownPart) {
      return {
        ok: false,
        kind: 'wrong-operation',
        message: `${prob.whole} is already the whole! You added the whole and part together instead of finding the missing part.`,
      };
    }
    const tensWhole = Math.floor(prob.whole / 10);
    const onesWhole = prob.whole % 10;
    const tensPart = Math.floor(knownPart / 10);
    const onesPart = knownPart % 10;
    if (onesWhole < onesPart && guess === (tensWhole - tensPart) * 10 + (onesPart - onesWhole)) {
      return {
        ok: false,
        kind: 'upside-down-sub',
        message: 'Check the ones digits — unbundle 1 ten into 10 ones instead of subtracting backwards!',
      };
    }
  } else if (prob.unknownSlot === 'whole' && prob.partA !== null && prob.partB !== null) {
    if (guess === Math.abs(prob.partA - prob.partB)) {
      return {
        ok: false,
        kind: 'wrong-operation',
        message: 'Both parts belong together to make the whole — add them instead of subtracting!',
      };
    }
  }

  return {
    ok: false,
    kind: 'wrong',
    message: 'Check the number bond: does the story ask for the whole or a missing part?',
  };
}

export type G2Unit2SprintProblem =
  | {
      kind: 'base-ten';
      key: string;
      tab: 'base-ten';
      solution: AddSub100Solution;
      prompt: string;
      answer: string;
    }
  | {
      kind: 'stories';
      key: string;
      tab: 'stories';
      story: Story100Problem;
      prompt: string;
      answer: string;
    };

export function getG2Unit2SprintKey(p: G2Unit2SprintProblem): string {
  return p.key;
}

function pickInt(min: number, max: number, rng: () => number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function generateG2Unit2SprintProblem(
  filter: 'all' | G2Unit2Tab = 'all',
  rng: () => number = Math.random,
  prevKey?: string
): G2Unit2SprintProblem {
  for (let attempt = 0; attempt < 30; attempt++) {
    const useStories = filter === 'stories' || (filter === 'all' && rng() < 0.35);

    if (useStories) {
      const kinds: StoryStructureKind[] = ['add-to', 'take-from', 'compare-more', 'part-unknown'];
      const kind = kinds[pickInt(0, kinds.length - 1, rng)];
      if (kind === 'add-to') {
        const a = pickInt(18, 56, rng);
        const b = pickInt(14, Math.min(44, 99 - a), rng);
        const key = `story-add-${a}-${b}`;
        if (key === prevKey && attempt < 25) continue;
        const story: Story100Problem = {
          id: key,
          kind,
          prompt: `A class collected ${a} cans on Monday and ${b} cans on Tuesday. How many cans did they collect in all?`,
          whole: null,
          partA: a,
          partB: b,
          unknownSlot: 'whole',
          answer: a + b,
          equationHint: `${a} + ${b} = ?`,
        };
        return { kind: 'stories', key, tab: 'stories', story, prompt: story.prompt, answer: String(story.answer) };
      }

      const whole = pickInt(42, 95, rng);
      const part = pickInt(15, whole - 12, rng);
      const key = `story-${kind}-${whole}-${part}`;
      if (key === prevKey && attempt < 25) continue;
      const prompt =
        kind === 'take-from'
          ? `There were ${whole} stickers on a roll. Students used ${part} stickers. How many stickers are left?`
          : kind === 'compare-more'
            ? `Nora scored ${whole} points and Eli scored ${part} points. How many more points did Nora score than Eli?`
            : `A jar holds ${whole} marbles in all. ${part} are blue and the rest are green. How many green marbles are in the jar?`;
      const story: Story100Problem = {
        id: key,
        kind,
        prompt,
        whole,
        partA: part,
        partB: null,
        unknownSlot: 'partB',
        answer: whole - part,
        equationHint: `${whole} − ${part} = ?`,
      };
      return { kind: 'stories', key, tab: 'stories', story, prompt: story.prompt, answer: String(story.answer) };
    }

    const op: AddSub100Op = rng() < 0.5 ? 'add' : 'sub';
    let a = 37;
    let b = 28;
    if (op === 'add') {
      a = pickInt(14, 69, rng);
      b = pickInt(12, Math.min(59, 100 - a), rng);
    } else {
      a = pickInt(32, 96, rng);
      b = pickInt(13, a - 11, rng);
    }
    const sol = solveAddSub100(op, a, b);
    const key = `b10-${op}-${a}-${b}`;
    if (key === prevKey && attempt < 25) continue;
    return {
      kind: 'base-ten',
      key,
      tab: 'base-ten',
      solution: sol,
      prompt: `Solve: ${sol.questionText}`,
      answer: String(sol.answer),
    };
  }

  const fallback = solveAddSub100('add', 37, 28);
  return {
    kind: 'base-ten',
    key: 'b10-add-37-28',
    tab: 'base-ten',
    solution: fallback,
    prompt: `Solve: ${fallback.questionText}`,
    answer: String(fallback.answer),
  };
}

export interface Story100DemoStep {
  stepNumber: number;
  title: string;
  narration: string;
  revealAnswer: boolean;
}

export function buildStory100DemoSteps(story: Story100Problem): Story100DemoStep[] {
  const isWholeUnknown = story.unknownSlot === 'whole';
  return [
    {
      stepNumber: 1,
      title: 'Find the Whole and Parts',
      narration: isWholeUnknown
        ? `We know both parts (${story.partA} and ${story.partB}) and need the whole.`
        : `The whole is ${story.whole} and one known part is ${story.partA ?? story.partB}.`,
      revealAnswer: false,
    },
    {
      stepNumber: 2,
      title: isWholeUnknown ? 'Combine the parts (+)' : 'Find the missing part (−)',
      narration: `Write the matching equation: ${story.equationHint}.`,
      revealAnswer: false,
    },
    {
      stepNumber: 3,
      title: 'Verify the Number Bond',
      narration: `The missing value is ${story.answer}! Check that both parts add up to the whole.`,
      revealAnswer: true,
    },
  ];
}
