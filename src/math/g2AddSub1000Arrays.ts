export type G2Unit7Tab = 'add-sub-1000' | 'odd-even' | 'arrays';
export type AddSub1000Op = 'add' | 'sub';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export interface DiagnosticFeedback {
  ok: boolean;
  kind: string;
  message: string;
}

export interface AddSub1000Preset {
  id: string;
  label: string;
  op: AddSub1000Op;
  a: number;
  b: number;
  note: string;
}

export interface AddSub1000Step {
  stepNumber: number;
  place: 'ones' | 'tens' | 'hundreds';
  title: string;
  narration: string;
  promptTitle: string;
  promptTip: string;
  expectedInput: number;
  blocksState: {
    hundreds: number;
    tens: number;
    ones: number;
  };
  regrouped: boolean;
}

export interface AddSub1000Solution {
  op: AddSub1000Op;
  a: number;
  b: number;
  result: number;
  initialHundreds: number;
  initialTens: number;
  initialOnes: number;
  bHundreds: number;
  bTens: number;
  bOnes: number;
  finalHundreds: number;
  finalTens: number;
  finalOnes: number;
  hasRegrouping: boolean;
  steps: AddSub1000Step[];
  equationLabel: string;
}

export interface OddEvenAnalysis {
  n: number;
  isEven: boolean;
  pairsCount: number;
  leftover: 0 | 1;
  doublesEquation: string;
  explanation: string;
}

export interface OddEvenDemoStep {
  stepNumber: number;
  title: string;
  narration: string;
  revealedCount: number;
  revealParity: boolean;
}

export interface Array25Solution {
  rows: number;
  cols: number;
  total: number;
  rowAddition: string;
  colAddition: string;
  narration: string;
}

export interface Array25DemoStep {
  stepNumber: number;
  title: string;
  narration: string;
  highlightedRows: number;
  revealTotal: boolean;
}

export type G2Unit7SprintProblem =
  | {
      kind: 'add-sub-1000';
      id: string;
      key: string;
      tab: 'add-sub-1000';
      op: AddSub1000Op;
      a: number;
      b: number;
      solution: AddSub1000Solution;
      prompt: string;
      answer: string;
      explanation: string;
    }
  | {
      kind: 'odd-even';
      id: string;
      key: string;
      tab: 'odd-even';
      n: number;
      analysis: OddEvenAnalysis;
      prompt: string;
      answer: 'Even' | 'Odd';
      explanation: string;
    }
  | {
      kind: 'arrays';
      id: string;
      key: string;
      tab: 'arrays';
      rows: number;
      cols: number;
      solution: Array25Solution;
      prompt: string;
      answer: string;
      explanation: string;
    };

export const ADD_SUB_1000_PRESETS: readonly AddSub1000Preset[] = [
  { id: 'u7-add-regroup', label: '348 + 276', op: 'add', a: 348, b: 276, note: 'Bundle ones & tens' },
  { id: 'u7-add-tens', label: '465 + 182', op: 'add', a: 465, b: 182, note: 'Bundle 10 tens into 1 hundred' },
  { id: 'u7-sub-regroup', label: '524 − 168', op: 'sub', a: 524, b: 168, note: 'Unbundle tens & hundreds' },
  { id: 'u7-sub-zero', label: '500 − 264', op: 'sub', a: 500, b: 264, note: 'Unbundle across zero' },
  { id: 'u7-add-no', label: '231 + 145', op: 'add', a: 231, b: 145, note: 'No regrouping needed' },
];

export const ARRAY_25_PRESETS: ReadonlyArray<{ id: string; label: string; rows: number; cols: number }> = [
  { id: 'arr-3x4', label: '3 rows × 4', rows: 3, cols: 4 },
  { id: 'arr-4x5', label: '4 rows × 5', rows: 4, cols: 5 },
  { id: 'arr-2x5', label: '2 rows × 5', rows: 2, cols: 5 },
  { id: 'arr-5x5', label: '5 rows × 5', rows: 5, cols: 5 },
];

function plural(count: number, singular: string, pluralWord: string): string {
  return count === 1 ? `1 ${singular}` : `${count} ${pluralWord}`;
}

export function validateAddSub1000(op: AddSub1000Op, a: number, b: number): ValidationResult {
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || a > 1000 || b < 0 || b > 1000) {
    return {
      valid: false,
      error: 'Enter whole numbers from 0 to 1,000.',
    };
  }
  if (op === 'add' && a + b > 1000) {
    return {
      valid: false,
      error: `Grade 2 addition stays within 1,000 (${a} + ${b} = ${a + b} is over 1,000).`,
    };
  }
  if (op === 'sub' && a < b) {
    return {
      valid: false,
      error: `For subtraction, the starting number (${a}) must be greater than or equal to ${b}.`,
    };
  }
  return { valid: true };
}

export function validateAddSub1000Input(
  raw: string,
  min = 0,
  max = 1000,
  label = 'Number'
): { valid: boolean; value: number; error?: string } {
  const cleaned = raw.trim().replace(/,/g, '');
  if (!cleaned) {
    return { valid: false, value: 0, error: `Enter a whole number for ${label}.` };
  }
  if (!/^\d+$/.test(cleaned)) {
    return { valid: false, value: 0, error: `${label} must use digits 0–9 only.` };
  }
  const n = Number.parseInt(cleaned, 10);
  if (!Number.isSafeInteger(n) || n < min || n > max) {
    return {
      valid: false,
      value: 0,
      error: `${label} must be between ${min} and ${max.toLocaleString('en-US')}.`,
    };
  }
  return { valid: true, value: n };
}

export function solveG2AddSub1000(op: AddSub1000Op, a: number, b: number): AddSub1000Solution {
  const check = validateAddSub1000(op, a, b);
  if (!check.valid) {
    throw new Error(check.error);
  }

  const aH = Math.floor(a / 100);
  const aT = Math.floor((a % 100) / 10);
  const aO = a % 10;

  const bH = Math.floor(b / 100);
  const bT = Math.floor((b % 100) / 10);
  const bO = b % 10;

  if (op === 'add') {
    const result = a + b;
    const rawO = aO + bO;
    const carryT = rawO >= 10 ? 1 : 0;
    const finalO = rawO % 10;

    const rawT = aT + bT + carryT;
    const carryH = rawT >= 10 ? 1 : 0;
    const finalT = rawT % 10;

    const finalH = aH + bH + carryH;

    const steps: AddSub1000Step[] = [
      {
        stepNumber: 1,
        place: 'ones',
        title: carryT ? 'Add Ones & Bundle 10 Ones → 1 Ten' : 'Add the Ones',
        narration: carryT
          ? `${plural(aO, 'one', 'ones')} + ${plural(bO, 'one', 'ones')} = ${rawO} ones. Bundle 10 ones into 1 new ten, leaving ${plural(
              finalO,
              'one',
              'ones'
            )}.`
          : `${plural(aO, 'one', 'ones')} + ${plural(bO, 'one', 'ones')} = ${plural(finalO, 'one', 'ones')}. No bundling needed.`,
        promptTitle: `Step 1 (Ones): ${aO} + ${bO} = ? (ones digit after bundling)`,
        promptTip:
          rawO >= 10
            ? `Add ${aO} + ${bO}. Bundle 10 ones into 1 ten and enter the remaining ones digit.`
            : `Add the ones digits: ${aO} + ${bO}.`,
        expectedInput: finalO,
        blocksState: {
          hundreds: aH + bH,
          tens: aT + bT + carryT,
          ones: finalO,
        },
        regrouped: carryT > 0,
      },
      {
        stepNumber: 2,
        place: 'tens',
        title: carryH ? 'Add Tens & Bundle 10 Tens → 1 Hundred' : 'Add the Tens',
        narration: carryH
          ? `${plural(aT, 'ten', 'tens')} + ${plural(bT, 'ten', 'tens')}${carryT ? ' + 1 bundled ten' : ''} = ${rawT} tens. Bundle 10 tens into 1 new hundred, leaving ${plural(
              finalT,
              'ten',
              'tens'
            )}.`
          : `${plural(aT, 'ten', 'tens')} + ${plural(bT, 'ten', 'tens')}${carryT ? ' + 1 bundled ten' : ''} = ${plural(
              finalT,
              'ten',
              'tens'
            )}.`,
        promptTitle: `Step 2 (Tens): ${aT} + ${bT}${carryT ? ' + 1' : ''} = ? (tens digit after bundling)`,
        promptTip:
          rawT >= 10
            ? `Combine all tens${carryT ? ' (including the 1 carried ten)' : ''}, bundle 10 tens into 1 hundred, and enter the leftover tens digit.`
            : `Add the tens${carryT ? ' plus the 1 carried ten from the ones' : ''}.`,
        expectedInput: finalT,
        blocksState: {
          hundreds: aH + bH + carryH,
          tens: finalT,
          ones: finalO,
        },
        regrouped: carryH > 0,
      },
      {
        stepNumber: 3,
        place: 'hundreds',
        title: 'Add the Hundreds',
        narration: `${plural(aH, 'hundred', 'hundreds')} + ${plural(bH, 'hundred', 'hundreds')}${
          carryH ? ' + 1 bundled hundred' : ''
        } = ${plural(finalH, 'hundred', 'hundreds')}. Total sum is ${result}.`,
        promptTitle: `Step 3 (Hundreds): ${aH} + ${bH}${carryH ? ' + 1' : ''} = ?`,
        promptTip: `Add the hundreds${carryH ? ' plus the 1 carried hundred from the tens' : ''}.`,
        expectedInput: finalH,
        blocksState: {
          hundreds: finalH,
          tens: finalT,
          ones: finalO,
        },
        regrouped: false,
      },
    ];

    return {
      op,
      a,
      b,
      result,
      initialHundreds: aH,
      initialTens: aT,
      initialOnes: aO,
      bHundreds: bH,
      bTens: bT,
      bOnes: bO,
      finalHundreds: finalH,
      finalTens: finalT,
      finalOnes: finalO,
      hasRegrouping: carryT > 0 || carryH > 0,
      steps,
      equationLabel: `${a} + ${b} = ${result}`,
    };
  }

  // Subtraction
  const result = a - b;
  let workH = aH;
  let workT = aT;
  let workO = aO;
  let regroupedOnes = false;
  let regroupedTens = false;
  let borrowedAcrossZero = false;

  if (workO < bO) {
    regroupedOnes = true;
    if (workT === 0) {
      borrowedAcrossZero = true;
      workH -= 1;
      workT += 10;
    }
    workT -= 1;
    workO += 10;
  }
  const finalO = workO - bO;

  if (workT < bT) {
    regroupedTens = true;
    workH -= 1;
    workT += 10;
  }
  const finalT = workT - bT;
  const finalH = workH - bH;

  const onesNarration = regroupedOnes
    ? borrowedAcrossZero
      ? `Only ${plural(aO, 'one', 'ones')} and 0 tens! Unbundle 1 hundred into 10 tens, then 1 ten into 10 ones (${plural(workO, 'one', 'ones')} − ${plural(bO, 'one', 'ones')} = ${plural(
          finalO,
          'one',
          'ones'
        )}).`
      : `Only ${plural(aO, 'one', 'ones')} — unbundle 1 ten into 10 ones (${plural(workO, 'one', 'ones')} − ${plural(bO, 'one', 'ones')} = ${plural(
          finalO,
          'one',
          'ones'
        )}).`
    : `${plural(aO, 'one', 'ones')} − ${plural(bO, 'one', 'ones')} = ${plural(finalO, 'one', 'ones')}.`;

  const tensAfterOnes = regroupedOnes ? (borrowedAcrossZero ? 9 : aT - 1) : aT;
  const tensNarration = regroupedTens
    ? `Only ${plural(tensAfterOnes, 'ten', 'tens')} left — unbundle 1 hundred into 10 tens (${plural(workT, 'ten', 'tens')} − ${plural(bT, 'ten', 'tens')} = ${plural(
        finalT,
        'ten',
        'tens'
      )}).`
    : `${plural(workT, 'ten', 'tens')} − ${plural(bT, 'ten', 'tens')} = ${plural(finalT, 'ten', 'tens')}.`;

  const steps: AddSub1000Step[] = [
    {
      stepNumber: 1,
      place: 'ones',
      title: regroupedOnes ? 'Unbundle to Subtract Ones' : 'Subtract the Ones',
      narration: onesNarration,
      promptTitle: `Step 1 (Ones): ${workO} − ${bO} = ?`,
      promptTip: regroupedOnes
        ? `After unbundling 10 ones, you have ${workO} ones. Subtract ${bO}.`
        : `Subtract the ones digits: ${aO} − ${bO}.`,
      expectedInput: finalO,
      blocksState: {
        hundreds: workH,
        tens: workT,
        ones: finalO,
      },
      regrouped: regroupedOnes,
    },
    {
      stepNumber: 2,
      place: 'tens',
      title: regroupedTens ? 'Unbundle 1 Hundred → 10 Tens & Subtract' : 'Subtract the Tens',
      narration: tensNarration,
      promptTitle: `Step 2 (Tens): ${workT} − ${bT} = ?`,
      promptTip: regroupedTens
        ? `After unbundling 1 hundred into 10 tens, subtract ${bT} from ${workT} tens.`
        : `Subtract ${bT} from the ${workT} remaining tens.`,
      expectedInput: finalT,
      blocksState: {
        hundreds: workH,
        tens: finalT,
        ones: finalO,
      },
      regrouped: regroupedTens,
    },
    {
      stepNumber: 3,
      place: 'hundreds',
      title: 'Subtract the Hundreds',
      narration: `${plural(workH, 'hundred', 'hundreds')} − ${plural(bH, 'hundred', 'hundreds')} = ${plural(
        finalH,
        'hundred',
        'hundreds'
      )}. The difference is ${result}.`,
      promptTitle: `Step 3 (Hundreds): ${workH} − ${bH} = ?`,
      promptTip: `Subtract ${bH} from the ${plural(workH, 'remaining hundred', 'remaining hundreds')}.`,
      expectedInput: finalH,
      blocksState: {
        hundreds: finalH,
        tens: finalT,
        ones: finalO,
      },
      regrouped: false,
    },
  ];

  return {
    op,
    a,
    b,
    result,
    initialHundreds: aH,
    initialTens: aT,
    initialOnes: aO,
    bHundreds: bH,
    bTens: bT,
    bOnes: bO,
    finalHundreds: finalH,
    finalTens: finalT,
    finalOnes: finalO,
    hasRegrouping: regroupedOnes || regroupedTens,
    steps,
    equationLabel: `${a} − ${b} = ${result}`,
  };
}

export function analyzeOddEven(n: number): OddEvenAnalysis {
  if (!Number.isInteger(n) || n < 1 || n > 20) {
    throw new Error('Odd/Even analysis requires an integer from 1 to 20.');
  }
  const isEven = n % 2 === 0;
  const pairsCount = Math.floor(n / 2);
  const leftover: 0 | 1 = isEven ? 0 : 1;
  const doublesEquation = isEven
    ? `${pairsCount} + ${pairsCount} = ${n}`
    : `${pairsCount} + ${pairsCount} + 1 = ${n}`;
  const explanation = isEven
    ? `${n} is even because it makes ${plural(pairsCount, 'equal pair', 'equal pairs')} (${doublesEquation}) with 0 left over.`
    : `${n} is odd because pairing gives ${plural(pairsCount, 'pair', 'pairs')} with 1 extra cube left over (${doublesEquation}).`;

  return {
    n,
    isEven,
    pairsCount,
    leftover,
    doublesEquation,
    explanation,
  };
}

export function buildOddEvenDemoSteps(n: number): OddEvenDemoStep[] {
  const analysis = analyzeOddEven(n);
  const half = Math.ceil(n / 2);
  return [
    {
      stepNumber: 1,
      title: `Line Up ${plural(n, 'Cube', 'Cubes')} in Pairs`,
      narration: `Place the first ${half} cubes across the top row of the 20-frame.`,
      revealedCount: half,
      revealParity: false,
    },
    {
      stepNumber: 2,
      title: 'Match Each Cube with a Partner',
      narration: `Put the rest of the cubes on the bottom row. Check if each cube has a partner.`,
      revealedCount: n,
      revealParity: false,
    },
    {
      stepNumber: 3,
      title: `${n} is ${analysis.isEven ? 'Even' : 'Odd'}`,
      narration: analysis.explanation,
      revealedCount: n,
      revealParity: true,
    },
  ];
}

export function solveArray25(rows: number, cols: number): Array25Solution {
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 1 || rows > 5 || cols < 1 || cols > 5) {
    throw new Error('Grade 2 arrays must have 1 to 5 rows and 1 to 5 columns.');
  }
  const total = rows * cols;
  const rowTerms = Array.from({ length: rows }, () => String(cols)).join(' + ');
  const colTerms = Array.from({ length: cols }, () => String(rows)).join(' + ');
  const rowAddition = `${rowTerms} = ${total}`;
  const colAddition = `${colTerms} = ${total}`;
  const narration = `${plural(rows, 'row', 'rows')} of ${plural(
    cols,
    'tile',
    'tiles'
  )}: add by rows (${rowAddition}) or by columns (${colAddition}).`;

  return {
    rows,
    cols,
    total,
    rowAddition,
    colAddition,
    narration,
  };
}

export function buildArray25DemoSteps(rows: number, cols: number): Array25DemoStep[] {
  const sol = solveArray25(rows, cols);
  const steps: Array25DemoStep[] = [];
  for (let r = 1; r <= rows; r++) {
    const running = r * cols;
    const isLast = r === rows;
    steps.push({
      stepNumber: r,
      title: isLast ? `All ${plural(rows, 'Row', 'Rows')} (${running} tiles)` : `Count ${plural(r, 'Row', 'Rows')}`,
      narration: isLast
        ? `${sol.rowAddition} — ${plural(rows, 'row', 'rows')} of ${cols} equals ${sol.total} tiles!`
        : `${plural(r, 'row', 'rows')} of ${cols} makes ${running} tiles so far.`,
      highlightedRows: r,
      revealTotal: isLast,
    });
  }
  return steps;
}

export function getG2AddSub1000Feedback(
  guessRaw: string,
  sol: AddSub1000Solution
): DiagnosticFeedback {
  const cleaned = guessRaw.trim().replace(/,/g, '');
  if (!cleaned || !/^\d+$/.test(cleaned)) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Type a whole number using digits 0–9.',
    };
  }

  const guess = Number.parseInt(cleaned, 10);
  if (guess === sol.result) {
    return {
      ok: true,
      kind: 'correct',
      message: `Well done! ${sol.equationLabel}.`,
    };
  }

  if (sol.op === 'add') {
    if (guess === sol.a - sol.b && sol.a >= sol.b) {
      return {
        ok: false,
        kind: 'wrong-operation',
        message: 'Check the sign! This problem is addition (+), so combine both numbers.',
      };
    }
    if (sol.a % 10 + sol.b % 10 >= 10 && guess === sol.result - 10) {
      return {
        ok: false,
        kind: 'forgot-carry-ten',
        message: 'When the ones add to 10 or more, remember to bundle 10 ones into 1 extra ten!',
      };
    }
    const carryT = (sol.a % 10) + (sol.b % 10) >= 10 ? 1 : 0;
    const rawTens = Math.floor((sol.a % 100) / 10) + Math.floor((sol.b % 100) / 10) + carryT;
    if (rawTens >= 10 && guess === sol.result - 100) {
      return {
        ok: false,
        kind: 'forgot-carry-hundred',
        message: 'When the tens add to 10 or more, bundle 10 tens into 1 extra hundred!',
      };
    }
    return {
      ok: false,
      kind: 'wrong',
      message: 'Add ones, then tens, then hundreds, bundling 10 of any place into 1 of the next place.',
    };
  }

  // Subtraction diagnostics
  if (guess === sol.a + sol.b) {
    return {
      ok: false,
      kind: 'wrong-operation',
      message: 'Check the sign! This problem is subtraction (−), so take away from the starting number.',
    };
  }

  const aH = sol.initialHundreds;
  const aT = sol.initialTens;
  const aO = sol.initialOnes;
  const bH = sol.bHundreds;
  const bT = sol.bTens;
  const bO = sol.bOnes;

  const upsideDown = Math.abs(aH - bH) * 100 + Math.abs(aT - bT) * 10 + Math.abs(aO - bO);
  if ((aO < bO || aT < bT) && guess === upsideDown) {
    return {
      ok: false,
      kind: 'upside-down-sub',
      message: 'Always subtract the bottom digit FROM the top digit — unbundle a ten or hundred when the top digit is smaller!',
    };
  }

  if (aT === 0 && aO < bO && guess === sol.result + 10) {
    return {
      ok: false,
      kind: 'zero-borrowing-trap',
      message: 'When unbundling across a 0 in tens, the 10 tens give 1 ten to the ones place — leaving 9 tens, not 10!',
    };
  }

  if (sol.hasRegrouping && (guess === sol.result + 100 || guess === sol.result + 10)) {
    return {
      ok: false,
      kind: 'forgot-reduce-donor',
      message: 'Remember to reduce the hundreds or tens column by 1 after unbundling!',
    };
  }

  return {
    ok: false,
    kind: 'wrong',
    message: 'Subtract ones, then tens, then hundreds. Unbundle 1 ten into 10 ones or 1 hundred into 10 tens if needed.',
  };
}

export function getOddEvenFeedback(guess: 'Even' | 'Odd', n: number): DiagnosticFeedback {
  const analysis = analyzeOddEven(n);
  const expected: 'Even' | 'Odd' = analysis.isEven ? 'Even' : 'Odd';
  if (guess === expected) {
    return {
      ok: true,
      kind: 'correct',
      message: analysis.explanation,
    };
  }
  return {
    ok: false,
    kind: 'wrong-parity',
    message: `Pair up ${n} cubes into groups of 2: look at whether every cube has a partner or 1 cube is left without a partner.`,
  };
}

export function getArray25Feedback(
  guessRaw: string,
  rows: number,
  cols: number
): DiagnosticFeedback {
  const cleaned = guessRaw.trim();
  if (!cleaned || !/^\d+$/.test(cleaned)) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Enter a whole number for the total tiles.',
    };
  }

  const guess = Number.parseInt(cleaned, 10);
  const total = rows * cols;
  if (guess === total) {
    return {
      ok: true,
      kind: 'correct',
      message: `Awesome! ${plural(rows, 'row', 'rows')} of ${cols} tiles gives ${total} tiles.`,
    };
  }

  if (guess === rows + cols && rows + cols !== total) {
    return {
      ok: false,
      kind: 'added-rows-and-cols',
      message: 'Do not just add rows + columns once! Add the tiles in EACH row repeatedly.',
    };
  }

  return {
    ok: false,
    kind: 'wrong',
    message: `Skip-count by ${cols} across all ${rows} rows to find the total number of tiles.`,
  };
}

export function getG2Unit7SprintKey(p: G2Unit7SprintProblem): string {
  return p.key;
}

function randIntRng(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function pickFrom<T>(arr: readonly T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)] ?? arr[0];
}

export function generateG2Unit7SprintProblem(
  filter: 'all' | G2Unit7Tab = 'all',
  rng: () => number = Math.random,
  prevKey?: string
): G2Unit7SprintProblem {
  const tabs: readonly G2Unit7Tab[] = ['add-sub-1000', 'odd-even', 'arrays'];

  for (let attempt = 0; attempt < 25; attempt++) {
    const chosenTab = filter === 'all' ? pickFrom(tabs, rng) : filter;

    if (chosenTab === 'add-sub-1000') {
      const op: AddSub1000Op = rng() < 0.55 ? 'add' : 'sub';
      let a = randIntRng(rng, 120, 680);
      let b = randIntRng(rng, 110, 315);
      if (op === 'add') {
        if (a + b > 999) {
          a = randIntRng(rng, 120, 550);
          b = randIntRng(rng, 110, 999 - a);
        }
      } else {
        a = randIntRng(rng, 320, 950);
        b = randIntRng(rng, 115, a - 25);
        if (attempt % 4 === 0) {
          // Include across-zero subtraction occasionally
          a = randIntRng(rng, 4, 9) * 100;
          b = randIntRng(rng, 115, a - 35);
        }
      }
      const key = `u7-${op}-${a}-${b}`;
      if (key === prevKey && attempt < 24) continue;
      const solution = solveG2AddSub1000(op, a, b);
      const sym = op === 'add' ? '+' : '−';
      return {
        kind: 'add-sub-1000',
        id: key,
        key,
        tab: 'add-sub-1000',
        op,
        a,
        b,
        solution,
        prompt: `Solve: ${a} ${sym} ${b}`,
        answer: String(solution.result),
        explanation: `${solution.equationLabel}.`,
      };
    }

    if (chosenTab === 'odd-even') {
      const n = randIntRng(rng, 2, 20);
      const key = `oe-${n}`;
      if (key === prevKey && attempt < 24) continue;
      const analysis = analyzeOddEven(n);
      const ans: 'Even' | 'Odd' = analysis.isEven ? 'Even' : 'Odd';
      return {
        kind: 'odd-even',
        id: key,
        key,
        tab: 'odd-even',
        n,
        analysis,
        prompt: `Is ${n} an Even or Odd number?`,
        answer: ans,
        explanation: analysis.explanation,
      };
    }

    // arrays (2..5 × 2..5)
    const rows = randIntRng(rng, 2, 5);
    const cols = randIntRng(rng, 2, 5);
    const key = `arr-${rows}x${cols}`;
    if (key === prevKey && attempt < 24) continue;
    const solution = solveArray25(rows, cols);
    return {
      kind: 'arrays',
      id: key,
      key,
      tab: 'arrays',
      rows,
      cols,
      solution,
      prompt: `How many tiles are in an array with ${rows} rows and ${cols} tiles in each row?`,
      answer: String(solution.total),
      explanation: solution.narration,
    };
  }

  const fallbackSol = solveG2AddSub1000('add', 245, 138);
  return {
    kind: 'add-sub-1000',
    id: 'u7-add-245-138',
    key: 'u7-add-245-138',
    tab: 'add-sub-1000',
    op: 'add',
    a: 245,
    b: 138,
    solution: fallbackSol,
    prompt: 'Solve: 245 + 138',
    answer: '383',
    explanation: '245 + 138 = 383.',
  };
}
