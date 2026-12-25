export type G2Unit4Tab = 'add-jumps' | 'sub-jumps' | 'missing-jump';
export type NumberLineOp = 'add' | 'sub';
export type JumpStrategy = 'tens-then-ones' | 'friendly-ten';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export interface DiagnosticFeedback {
  ok: boolean;
  kind:
    | 'correct'
    | 'invalid'
    | 'wrong-direction'
    | 'tens-as-ones'
    | 'off-by-one'
    | 'wrong';
  message: string;
}

export interface NumberLinePreset {
  id: string;
  label: string;
  op: NumberLineOp;
  start: number;
  change: number;
  strategy: JumpStrategy;
  note: string;
}

export const NUMBER_LINE_PRESETS: NumberLinePreset[] = [
  { id: 'add-28-34', label: '28 + 34 (Make Next 10)', op: 'add', start: 28, change: 34, strategy: 'friendly-ten', note: 'Hop +2 to 30, then +10s, then +2' },
  { id: 'add-35-27', label: '35 + 27 (Tens Then Ones)', op: 'add', start: 35, change: 27, strategy: 'tens-then-ones', note: 'Hop +10, +10, then +7' },
  { id: 'add-46-38', label: '46 + 38 (Bridge Ten)', op: 'add', start: 46, change: 38, strategy: 'friendly-ten', note: 'Hop +4 to 50, then +30, then +4' },
  { id: 'sub-63-27', label: '63 − 27 (Back to 60)', op: 'sub', start: 63, change: 27, strategy: 'friendly-ten', note: 'Hop −3 to 60, then −10, −10, −4' },
  { id: 'sub-74-35', label: '74 − 35 (Tens Then Ones)', op: 'sub', start: 74, change: 35, strategy: 'tens-then-ones', note: 'Hop −10 three times, then −5' },
  { id: 'sub-82-46', label: '82 − 46 (Cross Ten)', op: 'sub', start: 82, change: 46, strategy: 'friendly-ten', note: 'Hop −2 to 80, then −40, then −4' },
];

export interface NumberLineDemoStep {
  stepNumber: number;
  title: string;
  narration: string;
  revealedJumpCount: number;
  revealTarget: boolean;
}

export interface NumberLineJumpSolution {
  op: NumberLineOp;
  strategy: JumpStrategy;
  start: number;
  delta: number;
  target: number;
  jumps: number[];
  landings: number[];
  steps: NumberLineDemoStep[];
  narration: string;
  equationText: string;
  questionText: string;
}

export function formatJumpWord(count: number): string {
  return count === 1 ? '1 jump' : `${count} jumps`;
}

export function validateNumberLineProblem(
  op: NumberLineOp,
  start: number,
  change: number
): ValidationResult {
  if (!Number.isInteger(start) || !Number.isInteger(change)) {
    return { valid: false, error: 'Enter whole numbers between 0 and 100.' };
  }
  if (start < 0 || start > 100) {
    return { valid: false, error: 'Start number must be between 0 and 100.' };
  }
  if (change < 1 || change > 100) {
    return { valid: false, error: 'Jump amount must be between 1 and 100.' };
  }
  const target = op === 'add' ? start + change : start - change;
  if (target < 0 || target > 100) {
    return {
      valid: false,
      error:
        op === 'add'
          ? 'Keep the landing number at or below 100 on the 0–100 number line.'
          : 'Keep the landing number at or above 0 on the 0–100 number line.',
    };
  }
  return { valid: true };
}

export function solveNumberLineOp(
  op: NumberLineOp,
  start: number,
  change: number,
  strategy: JumpStrategy = 'tens-then-ones'
): NumberLineJumpSolution {
  const check = validateNumberLineProblem(op, start, change);
  if (!check.valid) {
    throw new Error(check.error ?? 'Invalid number line problem.');
  }

  const sign = op === 'add' ? 1 : -1;
  const target = start + sign * change;
  const jumps: number[] = [];

  if (strategy === 'friendly-ten') {
    const onesAtStart = start % 10;
    if (op === 'add') {
      const toNextTen = onesAtStart === 0 ? 0 : 10 - onesAtStart;
      if (toNextTen > 0 && change > toNextTen) {
        jumps.push(toNextTen);
        const rem = change - toNextTen;
        const tens = Math.floor(rem / 10);
        const ones = rem % 10;
        for (let i = 0; i < tens; i++) jumps.push(10);
        if (ones > 0) jumps.push(ones);
      } else {
        const tens = Math.floor(change / 10);
        const ones = change % 10;
        for (let i = 0; i < tens; i++) jumps.push(10);
        if (ones > 0) jumps.push(ones);
      }
    } else {
      const toPrevTen = onesAtStart;
      if (toPrevTen > 0 && change > toPrevTen) {
        jumps.push(-toPrevTen);
        const rem = change - toPrevTen;
        const tens = Math.floor(rem / 10);
        const ones = rem % 10;
        for (let i = 0; i < tens; i++) jumps.push(-10);
        if (ones > 0) jumps.push(-ones);
      } else {
        const tens = Math.floor(change / 10);
        const ones = change % 10;
        for (let i = 0; i < tens; i++) jumps.push(-10);
        if (ones > 0) jumps.push(-ones);
      }
    }
  } else {
    const tens = Math.floor(change / 10);
    const ones = change % 10;
    for (let i = 0; i < tens; i++) jumps.push(sign * 10);
    if (ones > 0) jumps.push(sign * ones);
  }

  const landings: number[] = [];
  let cursor = start;
  for (const j of jumps) {
    cursor += j;
    landings.push(cursor);
  }

  const steps: NumberLineDemoStep[] = [
    {
      stepNumber: 1,
      title: `Start at ${start}`,
      narration: `Mark ${start} on the 0–100 open number line before making ${formatJumpWord(jumps.length)}.`,
      revealedJumpCount: 0,
      revealTarget: false,
    },
  ];

  jumps.forEach((j, idx) => {
    const from = idx === 0 ? start : landings[idx - 1];
    const to = landings[idx];
    const isLast = idx === jumps.length - 1;
    const dirWord = j >= 0 ? `forward +${j}` : `backward ${j}`;
    steps.push({
      stepNumber: idx + 2,
      title: `Jump ${j >= 0 ? `+${j}` : j}`,
      narration: `Hop ${dirWord} from ${from} to land on ${to}.`,
      revealedJumpCount: idx + 1,
      revealTarget: isLast,
    });
  });

  const equationText = op === 'add' ? `${start} + ${change} = ${target}` : `${start} − ${change} = ${target}`;
  const questionText = op === 'add' ? `${start} + ${change} = ?` : `${start} − ${change} = ?`;
  const narration = `Start at ${start}, make ${formatJumpWord(jumps.length)} (${jumps
    .map((j) => (j >= 0 ? `+${j}` : String(j)))
    .join(', ')}), and land on ${target}.`;

  return {
    op,
    strategy,
    start,
    delta: change,
    target,
    jumps,
    landings,
    steps,
    narration,
    equationText,
    questionText,
  };
}

export function getNumberLineFeedback(
  guessRaw: string,
  sol: NumberLineJumpSolution,
  mode: 'target' | 'missing-jump' = 'target'
): DiagnosticFeedback {
  const trimmed = guessRaw.trim();
  if (!trimmed || !/^-?\d+$/.test(trimmed)) {
    return { ok: false, kind: 'invalid', message: 'Enter a whole number.' };
  }
  const guess = Number.parseInt(trimmed, 10);

  if (mode === 'missing-jump') {
    if (guess === sol.delta) {
      return {
        ok: true,
        kind: 'correct',
        message: `Nice jumping! The total distance between ${sol.start} and ${sol.target} is ${sol.delta}.`,
      };
    }
    if (guess === sol.start + sol.target) {
      return {
        ok: false,
        kind: 'wrong-direction',
        message: `You added ${sol.start} and ${sol.target} instead of finding the jump between them!`,
      };
    }
    const tens = Math.floor(sol.delta / 10);
    const ones = sol.delta % 10;
    if (tens > 0 && guess === tens + ones) {
      return {
        ok: false,
        kind: 'tens-as-ones',
        message: 'Remember each big ten-jump counts as 10, not 1!',
      };
    }
    if (Math.abs(guess - sol.delta) === 1) {
      return {
        ok: false,
        kind: 'off-by-one',
        message: 'So close — off by 1! Count the spaces jumped, not the starting dot.',
      };
    }
    return {
      ok: false,
      kind: 'wrong',
      message: `Hop by friendly 10s and 1s from ${Math.min(sol.start, sol.target)} up to ${Math.max(sol.start, sol.target)}.`,
    };
  }

  if (guess === sol.target) {
    return { ok: true, kind: 'correct', message: `Great landing! ${sol.equationText}.` };
  }

  const opposite = sol.op === 'add' ? sol.start - sol.delta : sol.start + sol.delta;
  if (guess === opposite) {
    return {
      ok: false,
      kind: 'wrong-direction',
      message:
        sol.op === 'add'
          ? 'Check the + sign! Hop forward (right) on the number line instead of backward.'
          : 'Check the − sign! Hop backward (left) on the number line instead of forward.',
    };
  }

  const tensCount = Math.floor(sol.delta / 10);
  const onesPart = sol.delta % 10;
  const tensAsOnesLanding =
    sol.op === 'add' ? sol.start + tensCount + onesPart : sol.start - tensCount - onesPart;
  if (tensCount > 0 && guess === tensAsOnesLanding) {
    return {
      ok: false,
      kind: 'tens-as-ones',
      message: `Watch out: each +10 or −10 hop changes the tens place by 10, not by 1!`,
    };
  }

  if (Math.abs(guess - sol.target) === 1) {
    return {
      ok: false,
      kind: 'off-by-one',
      message: 'Off by 1! Do not count the starting dot itself as your first jump.',
    };
  }

  return {
    ok: false,
    kind: 'wrong',
    message: `Start at ${sol.start} and add up each jump carefully along the number line.`,
  };
}

export interface G2Unit4SprintProblem {
  kind: G2Unit4Tab;
  key: string;
  tab: G2Unit4Tab;
  solution: NumberLineJumpSolution;
  prompt: string;
  answer: string;
}

export function getG2Unit4SprintKey(p: G2Unit4SprintProblem): string {
  return p.key;
}

function pickInt(min: number, max: number, rng: () => number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function generateG2Unit4SprintProblem(
  filter: 'all' | G2Unit4Tab = 'all',
  rng: () => number = Math.random,
  prevKey?: string
): G2Unit4SprintProblem {
  for (let attempt = 0; attempt < 30; attempt++) {
    let tab: G2Unit4Tab;
    if (filter !== 'all') {
      tab = filter;
    } else {
      const r = rng();
      tab = r < 0.4 ? 'add-jumps' : r < 0.75 ? 'sub-jumps' : 'missing-jump';
    }

    const op: NumberLineOp =
      tab === 'add-jumps' ? 'add' : tab === 'sub-jumps' ? 'sub' : rng() < 0.5 ? 'add' : 'sub';

    let start = 28;
    let change = 34;
    if (op === 'add') {
      start = pickInt(12, 65, rng);
      change = pickInt(14, Math.min(48, 99 - start), rng);
    } else {
      start = pickInt(34, 96, rng);
      change = pickInt(12, start - 10, rng);
    }

    const strategy: JumpStrategy = rng() < 0.5 ? 'friendly-ten' : 'tens-then-ones';
    const sol = solveNumberLineOp(op, start, change, strategy);
    const key = `${tab}-${op}-${start}-${change}`;
    if (key === prevKey && attempt < 25) continue;

    if (tab === 'missing-jump') {
      const prompt =
        op === 'add'
          ? `Start at ${sol.start}. How many total spaces do you jump forward to land on ${sol.target}? (${sol.start} + ? = ${sol.target})`
          : `Start at ${sol.start}. How many total spaces do you jump backward to land on ${sol.target}? (${sol.start} − ? = ${sol.target})`;
      return {
        kind: tab,
        key,
        tab,
        solution: sol,
        prompt,
        answer: String(sol.delta),
      };
    }

    return {
      kind: tab,
      key,
      tab,
      solution: sol,
      prompt: `Use jumps on the 0–100 number line: ${sol.questionText}`,
      answer: String(sol.target),
    };
  }

  const fallback = solveNumberLineOp('add', 28, 34, 'friendly-ten');
  return {
    kind: 'add-jumps',
    key: 'add-jumps-add-28-34',
    tab: 'add-jumps',
    solution: fallback,
    prompt: `Use jumps on the 0–100 number line: ${fallback.questionText}`,
    answer: String(fallback.target),
  };
}
