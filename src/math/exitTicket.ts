import { formatFraction, formatMixed, fractionsEqual, parseFractionInput, simplifyFraction } from './fractions.ts';
import { exactNumericStringsEqual, getPowerOfTenInfo, METRIC_PRESETS, shiftByPowerOfTen } from './powersOfTen.ts';
import { compareDecimals, decimalsEqual, roundDecimal } from './decimalsPlaceValue.ts';
import { solveUnlikeFractions } from './fractionsUnlike.ts';
import { PATTERN_PRESETS, SHAPE_PRESETS } from './coordinatePlane.ts';

export type ExitTicketTopic =
  | 'unit-1'
  | 'unit-2'
  | 'unit-3'
  | 'unit-4'
  | 'unit-5'
  | 'unit-6'
  | 'unit-7'
  | 'mixed';

export interface ExitTicketTopicMeta {
  id: ExitTicketTopic;
  label: string;
  shortLabel: string;
  standards: string;
}

export const EXIT_TICKET_TOPICS: ExitTicketTopicMeta[] = [
  { id: 'mixed', label: 'Mixed Spiral Review (Units 1–7)', shortLabel: 'Mixed', standards: 'All 5th-Grade CCSS' },
  { id: 'unit-1', label: 'Unit 1 · Volume', shortLabel: 'Unit 1', standards: '5.MD.C.3–5' },
  { id: 'unit-2', label: 'Unit 2 · Fractions as Division', shortLabel: 'Unit 2', standards: '5.NF.B.3–4' },
  { id: 'unit-3', label: 'Unit 3 · Multiply & Divide Fractions', shortLabel: 'Unit 3', standards: '5.NF.B.4–7' },
  { id: 'unit-4', label: 'Unit 4 · Multi-Digit Whole Numbers', shortLabel: 'Unit 4', standards: '5.NBT.B.5–6' },
  { id: 'unit-5', label: 'Unit 5 · Place Value & Decimals', shortLabel: 'Unit 5', standards: '5.NBT.A.3–4' },
  { id: 'unit-6', label: 'Unit 6 · Unlike Fractions & Powers of 10', shortLabel: 'Unit 6', standards: '5.NF.A.1–2, 5.NBT.A.2, 5.MD.A.1' },
  { id: 'unit-7', label: 'Unit 7 · Coordinate Plane & Patterns', shortLabel: 'Unit 7', standards: '5.G.A.1–2, 5.OA.B.3' },
];

export type ExitTicketInputKind = 'number' | 'decimal' | 'fraction' | 'pair' | 'choice';

export interface ExitTicketQuestion {
  id: string;
  unitLabel: string;
  standard: string;
  prompt: string;
  hint: string;
  inputKind: ExitTicketInputKind;
  placeholder?: string;
  choices?: string[];
  expectedDisplay: string;
  checkAnswer: (raw: string) => { ok: boolean; feedback: string };
}

/** Deterministic PRNG so stateless hash URLs recreate the exact same ticket on every device */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randInt(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function pick<T>(rng: () => number, items: T[]): T {
  return items[Math.floor(rng() * items.length)];
}

export function randomSeed(): number {
  return Math.floor(Math.random() * 899999) + 100000;
}

export function parseExitTicketTopic(raw?: string): ExitTicketTopic {
  const valid: ExitTicketTopic[] = ['unit-1', 'unit-2', 'unit-3', 'unit-4', 'unit-5', 'unit-6', 'unit-7', 'mixed'];
  if (raw && valid.includes(raw as ExitTicketTopic)) return raw as ExitTicketTopic;
  return 'mixed';
}

export function parseExitTicketCount(raw?: string): 3 | 4 | 5 {
  if (raw === '3') return 3;
  if (raw === '4') return 4;
  return 5;
}

export function parseExitTicketSeed(raw?: string): number {
  const n = Number.parseInt(raw ?? '', 10);
  if (Number.isInteger(n) && n > 0 && n <= 9999999) return n;
  return 202605;
}

function buildUnit1(rng: () => number, idx: number): ExitTicketQuestion {
  const l = randInt(rng, 2, 7);
  const w = randInt(rng, 2, 5);
  const h = randInt(rng, 2, 5);
  const vol = l * w * h;
  return {
    id: `u1-${idx}`,
    unitLabel: 'Unit 1 · Volume',
    standard: '5.MD.C.5',
    prompt: `A rectangular prism is ${l} units long, ${w} units wide, and ${h} units tall. What is its volume in cubic units?`,
    hint: `Multiply base area (${l} × ${w} = ${l * w}) by height (${h}).`,
    inputKind: 'number',
    placeholder: 'cubic units',
    expectedDisplay: String(vol),
    checkAnswer: (raw) => {
      const n = Number.parseInt(raw.replace(/,/g, '').trim(), 10);
      if (n === vol) return { ok: true, feedback: `Exact! ${l} × ${w} × ${h} = ${vol} cubic units.` };
      if (n === l + w + h) {
        return { ok: false, feedback: `Careful — you added the side lengths! Multiply length × width × height (${l} × ${w} × ${h}).` };
      }
      return { ok: false, feedback: `Not quite. Try (${l} × ${w}) × ${h}.` };
    },
  };
}

function buildUnit2(rng: () => number, idx: number): ExitTicketQuestion {
  const variant = idx % 2;
  if (variant === 0) {
    const b = randInt(rng, 3, 8);
    let a = randInt(rng, 2, 7);
    if (a % b === 0) a += 1;
    const expected = simplifyFraction({ num: a, den: b });
    const display = `${a}/${b}`;
    return {
      id: `u2-${idx}`,
      unitLabel: 'Unit 2 · Fractions as Division',
      standard: '5.NF.B.3',
      prompt: `${a} sandwiches are shared equally among ${b} friends. Write each friend's share as a fraction (like a/b).`,
      hint: `Sharing ${a} wholes among ${b} people equals ${a} ÷ ${b}. Put the dividend on top and the divisor on the bottom.`,
      inputKind: 'fraction',
      placeholder: 'a/b',
      expectedDisplay: display,
      checkAnswer: (raw) => {
        const parsed = parseFractionInput(raw);
        if (parsed && fractionsEqual(parsed, expected)) {
          const mixedDisplay = formatMixed(expected);
          const extra = mixedDisplay !== display ? ` (${mixedDisplay})` : '';
          return { ok: true, feedback: `Right! ${a} ÷ ${b} = ${display}${extra}.` };
        }
        if (parsed && fractionsEqual(parsed, { num: b, den: a })) {
          return { ok: false, feedback: `Check the order: dividend (${a}) goes on TOP, divisor (${b}) goes on BOTTOM.` };
        }
        return { ok: false, feedback: `Write ${a} divided by ${b} as a fraction: numerator ÷ denominator.` };
      },
    };
  }
  const w = randInt(rng, 2, 6);
  const d = randInt(rng, 3, 8);
  const n = randInt(rng, 1, d - 1);
  const expected = simplifyFraction({ num: w * n, den: d });
  const display = formatMixed(expected);
  return {
    id: `u2-${idx}`,
    unitLabel: 'Unit 2 · Whole × Fraction',
    standard: '5.NF.B.4a',
    prompt: `Multiply: ${w} × ${n}/${d}. Enter a fraction or mixed number.`,
    hint: `Multiply the whole number (${w}) by the numerator (${n}) and keep the denominator (${d}).`,
    inputKind: 'fraction',
    placeholder: 'e.g. 6/5',
    expectedDisplay: display,
    checkAnswer: (raw) => {
      const parsed = parseFractionInput(raw);
      if (parsed && fractionsEqual(parsed, expected)) {
        return { ok: true, feedback: `Exact! ${w} × ${n}/${d} = ${w * n}/${d} = ${display}.` };
      }
      return { ok: false, feedback: `Try (${w} × ${n}) / ${d} — remember the denominator stays ${d}!` };
    },
  };
}

function buildUnit3(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;
  if (mode === 0) {
    const denA = pick(rng, [2, 3, 4, 5]);
    const numA = randInt(rng, 1, denA - 1);
    const denB = pick(rng, [2, 3, 4, 5]);
    const numB = randInt(rng, 1, denB - 1);
    const expected = simplifyFraction({ num: numA * numB, den: denA * denB });
    const display = formatFraction(expected, false);
    return {
      id: `u3-${idx}`,
      unitLabel: 'Unit 3 · Multiply Fractions',
      standard: '5.NF.B.4b',
      prompt: `Find the product: ${numA}/${denA} × ${numB}/${denB}.`,
      hint: `Multiply top × top (${numA} × ${numB}) and bottom × bottom (${denA} × ${denB}).`,
      inputKind: 'fraction',
      placeholder: 'a/b',
      expectedDisplay: display,
      checkAnswer: (raw) => {
        const parsed = parseFractionInput(raw);
        if (parsed && fractionsEqual(parsed, expected)) {
          return { ok: true, feedback: `Spot on! ${numA}/${denA} × ${numB}/${denB} = ${display}.` };
        }
        return { ok: false, feedback: `Multiply straight across: (${numA} × ${numB}) / (${denA} × ${denB}).` };
      },
    };
  }
  if (mode === 1) {
    const start = randInt(rng, 4, 12);
    const frac = pick(rng, [
      { num: 3, den: 4, ans: 'Less than' },
      { num: 4, den: 4, ans: 'Equal to' },
      { num: 5, den: 4, ans: 'Greater than' },
      { num: 2, den: 3, ans: 'Less than' },
      { num: 3, den: 2, ans: 'Greater than' },
    ]);
    return {
      id: `u3-${idx}`,
      unitLabel: 'Unit 3 · Fraction Scaling',
      standard: '5.NF.B.5',
      prompt: `Without calculating, ${start} × ${frac.num}/${frac.den} is ______ ${start}.`,
      hint: `Compare ${frac.num}/${frac.den} to 1 whole (< 1 shrinks, = 1 stays equal, > 1 grows).`,
      inputKind: 'choice',
      choices: ['Less than', 'Equal to', 'Greater than'],
      expectedDisplay: frac.ans,
      checkAnswer: (raw) => {
        if (raw.trim() === frac.ans) {
          return { ok: true, feedback: `Correct! Because ${frac.num}/${frac.den} is ${frac.ans.toLowerCase()} 1.` };
        }
        return { ok: false, feedback: `Check whether ${frac.num}/${frac.den} is less than, equal to, or greater than 1.` };
      },
    };
  }
  const w = randInt(rng, 2, 5);
  const d = randInt(rng, 2, 5);
  const wholeFirst = rng() < 0.5;
  if (wholeFirst) {
    const ans = w * d;
    return {
      id: `u3-${idx}`,
      unitLabel: 'Unit 3 · Unit Fraction ÷',
      standard: '5.NF.B.7',
      prompt: `Divide: ${w} ÷ 1/${d} = ?`,
      hint: `How many 1/${d} pieces fit inside ${w} wholes?`,
      inputKind: 'number',
      placeholder: 'whole #',
      expectedDisplay: String(ans),
      checkAnswer: (raw) => {
        const parsed = parseFractionInput(raw);
        if (parsed && fractionsEqual(parsed, { num: ans, den: 1 })) {
          return { ok: true, feedback: `Exact! ${w} wholes hold ${w} × ${d} = ${ans} pieces.` };
        }
        return { ok: false, feedback: `Each whole has ${d} pieces of size 1/${d}. Multiply ${w} × ${d}!` };
      },
    };
  }
  const ansLabel = `1/${w * d}`;
  return {
    id: `u3-${idx}`,
    unitLabel: 'Unit 3 · Unit Fraction ÷',
    standard: '5.NF.B.7',
    prompt: `Divide: 1/${d} ÷ ${w} = ?`,
    hint: `Split one 1/${d} piece into ${w} equal slices.`,
    inputKind: 'fraction',
    placeholder: '1/?',
    expectedDisplay: ansLabel,
    checkAnswer: (raw) => {
      const parsed = parseFractionInput(raw);
      if (parsed && fractionsEqual(parsed, { num: 1, den: w * d })) {
        return { ok: true, feedback: `Exact! 1/${d} ÷ ${w} = ${ansLabel}.` };
      }
      return { ok: false, feedback: `Sharing a small fraction makes an even smaller fraction: 1/(${d} × ${w}).` };
    },
  };
}

function buildUnit4(rng: () => number, idx: number): ExitTicketQuestion {
  if (idx % 2 === 0) {
    const a = randInt(rng, 21, 89);
    const b = randInt(rng, 12, 39);
    const prod = a * b;
    return {
      id: `u4-${idx}`,
      unitLabel: 'Unit 4 · Multiplication',
      standard: '5.NBT.B.5',
      prompt: `Multiply: ${a} × ${b} = ?`,
      hint: `Break into partial products: (${a} × ${Math.floor(b / 10) * 10}) + (${a} × ${b % 10}).`,
      inputKind: 'number',
      placeholder: 'product',
      expectedDisplay: prod.toLocaleString('en-US'),
      checkAnswer: (raw) => {
        const n = Number.parseInt(raw.replace(/,/g, '').trim(), 10);
        if (n === prod) return { ok: true, feedback: `Awesome! ${a} × ${b} = ${prod.toLocaleString('en-US')}.` };
        return { ok: false, feedback: `Double-check your tens-row 0 placeholder when multiplying ${a} × ${b}.` };
      },
    };
  }
  const divisor = randInt(rng, 12, 34);
  const quotient = randInt(rng, 14, 42);
  const dividend = divisor * quotient;
  return {
    id: `u4-${idx}`,
    unitLabel: 'Unit 4 · Box Division',
    standard: '5.NBT.B.6',
    prompt: `Divide: ${dividend.toLocaleString('en-US')} ÷ ${divisor} = ?`,
    hint: `Check your difference < ${divisor} after subtracting in every box!`,
    inputKind: 'number',
    placeholder: 'quotient',
    expectedDisplay: String(quotient),
    checkAnswer: (raw) => {
      const n = Number.parseInt(raw.replace(/,/g, '').trim(), 10);
      if (n === quotient) return { ok: true, feedback: `Exact! ${quotient} × ${divisor} = ${dividend.toLocaleString('en-US')}.` };
      return { ok: false, feedback: `Not quite. Try multiplying your answer by ${divisor} to check against ${dividend}.` };
    },
  };
}

function buildUnit5(rng: () => number, idx: number): ExitTicketQuestion {
  if (idx % 2 === 0) {
    const pairs: Array<[string, string]> = [
      ['3.4', '3.38'],
      ['5.09', '5.1'],
      ['0.7', '0.685'],
      ['4.20', '4.2'],
      ['2.54', '2.45'],
      ['6.8', '6.79'],
    ];
    const [a, b] = pick(rng, pairs);
    const cmp = compareDecimals(a, b);
    const ans = cmp.relation;
    return {
      id: `u5-${idx}`,
      unitLabel: 'Unit 5 · Compare Decimals',
      standard: '5.NBT.A.3',
      prompt: `Compare: ${a} ___ ${b}`,
      hint: `Line up the decimal points and add trailing zeros so both numbers have the same length.`,
      inputKind: 'choice',
      choices: ['<', '=', '>'],
      expectedDisplay: ans,
      checkAnswer: (raw) => {
        if (raw.trim() === ans) return { ok: true, feedback: `Correct! ${a} ${ans} ${b}.` };
        return { ok: false, feedback: `Watch out for the length trap! Compare tenths first, then hundredths.` };
      },
    };
  }
  const vals = ['4.672', '3.845', '7.259', '12.481', '9.354', '2.718'];
  const n = pick(rng, vals);
  const target = pick(rng, ['tenths', 'hundredths'] as const);
  const rounded = roundDecimal(n, target);
  return {
    id: `u5-${idx}`,
    unitLabel: 'Unit 5 · Round Decimals',
    standard: '5.NBT.A.4',
    prompt: `Round ${n} to the nearest ${target === 'tenths' ? 'tenth' : 'hundredth'}.`,
    hint: `Look one digit to the right of the ${target} place: 5 or more rounds up!`,
    inputKind: 'decimal',
    placeholder: target === 'tenths' ? '0.0' : '0.00',
    expectedDisplay: rounded.roundedStr,
    checkAnswer: (raw) => {
      if (decimalsEqual(raw, rounded.roundedStr)) {
        return { ok: true, feedback: `Exact! ${n} rounds to ${rounded.roundedStr}.` };
      }
      return { ok: false, feedback: `Check the midpoint between ${rounded.lowerBound} and ${rounded.upperBound}.` };
    },
  };
}

function buildUnit6(rng: () => number, idx: number): ExitTicketQuestion {
  const kind = idx % 3;
  if (kind === 0) {
    const preset = pick(rng, [
      { op: 'add' as const, w1: 0, n1: 1, d1: 2, w2: 0, n2: 1, d2: 3 },
      { op: 'add' as const, w1: 0, n1: 1, d1: 4, w2: 0, n2: 2, d2: 3 },
      { op: 'add' as const, w1: 0, n1: 2, d1: 5, w2: 0, n2: 1, d2: 2 },
      { op: 'sub' as const, w1: 0, n1: 3, d1: 4, w2: 0, n2: 1, d2: 3 },
      { op: 'sub' as const, w1: 0, n1: 5, d1: 6, w2: 0, n2: 1, d2: 2 },
    ]);
    const sol = solveUnlikeFractions(
      preset.op,
      { whole: preset.w1, num: preset.n1, den: preset.d1 },
      { whole: preset.w2, num: preset.n2, den: preset.d2 }
    );
    const sym = preset.op === 'add' ? '+' : '−';
    return {
      id: `u6-${idx}`,
      unitLabel: 'Unit 6 · Unlike Fractions',
      standard: '5.NF.A.1',
      prompt: `Solve: ${preset.n1}/${preset.d1} ${sym} ${preset.n2}/${preset.d2} = ?`,
      hint: `Find a common denominator (${sol.lcd}) first — do NOT add or subtract denominators straight across!`,
      inputKind: 'fraction',
      placeholder: 'a/b',
      expectedDisplay: sol.formattedAnswer,
      checkAnswer: (raw) => {
        const parsed = parseFractionInput(raw);
        if (parsed && fractionsEqual(parsed, sol.simplified)) {
          return {
            ok: true,
            feedback: `Exact! ${sol.aEquivNum}/${sol.lcd} ${sym} ${sol.bEquivNum}/${sol.lcd} = ${sol.formattedAnswer}.`,
          };
        }
        return { ok: false, feedback: `Convert both fractions to denominator ${sol.lcd} first, then ${preset.op === 'add' ? 'add' : 'subtract'}.` };
      },
    };
  }
  if (kind === 1) {
    const input = pick(rng, ['4.75', '0.62', '12.4', '540', '3.08', '82.5']);
    const op = rng() < 0.5 ? 'mul' : 'div';
    const exp = randInt(rng, 1, 3);
    const sol = shiftByPowerOfTen(input, op, exp);
    const sym = op === 'mul' ? '×' : '÷';
    const info = getPowerOfTenInfo(exp);
    return {
      id: `u6-${idx}`,
      unitLabel: 'Unit 6 · Powers of 10',
      standard: '5.NBT.A.2',
      prompt: `Solve: ${input} ${sym} ${info.symbol} = ?`,
      hint: `Shift every digit ${exp} place(s) ${op === 'mul' ? 'LEFT' : 'RIGHT'}.`,
      inputKind: 'decimal',
      placeholder: 'answer',
      expectedDisplay: sol.result,
      checkAnswer: (raw) => {
        if (exactNumericStringsEqual(raw, sol.result)) {
          return { ok: true, feedback: `Spot on! ${sol.narration}` };
        }
        return { ok: false, feedback: `Remember ${info.symbol} = ${info.valueStr}. Shift ${exp} place(s) ${op === 'mul' ? 'LEFT' : 'RIGHT'}.` };
      },
    };
  }
  const m = pick(rng, METRIC_PRESETS);
  return {
    id: `u6-${idx}`,
    unitLabel: 'Unit 6 · Metric Conversions',
    standard: '5.MD.A.1',
    prompt: `Convert ${m.value} ${m.fromUnit} to ${m.toUnit}.`,
    hint: `Use ${m.op === 'mul' ? '×' : '÷'} ${getPowerOfTenInfo(m.exponent).symbol}.`,
    inputKind: 'decimal',
    placeholder: m.toUnit,
    expectedDisplay: m.result,
    checkAnswer: (raw) => {
      if (exactNumericStringsEqual(raw, m.result)) return { ok: true, feedback: m.explanation };
      return { ok: false, feedback: `Shift every digit ${m.exponent} place(s) ${m.op === 'mul' ? 'LEFT (bigger number)' : 'RIGHT (smaller number)'}.` };
    },
  };
}

function buildUnit7(rng: () => number, idx: number): ExitTicketQuestion {
  if (idx % 2 === 0) {
    const uniqueShapes = SHAPE_PRESETS.filter(
      (s) => s.kind === 'rectangle' || s.kind === 'square' || s.kind === 'parallelogram'
    );
    const shape = pick(rng, uniqueShapes);
    const target = shape.vertices[shape.missingIndex];
    const given = shape.vertices
      .filter((_, i) => i !== shape.missingIndex)
      .map((v) => `${v.label}(${v.x}, ${v.y})`)
      .join(', ');
    return {
      id: `u7-${idx}`,
      unitLabel: 'Unit 7 · Coordinate Shapes',
      standard: '5.G.A.2',
      prompt: `A ${shape.name} has corners ${given}. What is the missing corner ${target.label}? Enter as (x, y).`,
      hint: shape.missingHint,
      inputKind: 'pair',
      placeholder: 'x, y',
      expectedDisplay: `(${target.x}, ${target.y})`,
      checkAnswer: (raw) => {
        const m = raw.replace(/[()]/g, '').trim().match(/^(\d+)\s*,\s*(\d+)$/);
        if (!m) return { ok: false, feedback: 'Enter two whole numbers separated by a comma, like 3, 6.' };
        const gx = Number.parseInt(m[1], 10);
        const gy = Number.parseInt(m[2], 10);
        if (gx === target.x && gy === target.y) {
          return { ok: true, feedback: `Exact corner! ${target.label}(${target.x}, ${target.y}).` };
        }
        if (target.x !== target.y && gx === target.y && gy === target.x) {
          return { ok: false, feedback: 'Swapped! Remember (x, y) goes across (right) first, then up.' };
        }
        return { ok: false, feedback: shape.missingHint };
      },
    };
  }
  const pat = pick(rng, PATTERN_PRESETS);
  const shown = pat.points.slice(0, pat.points.length - 1);
  const next = pat.points[pat.points.length - 1];
  const shownStr = shown.map((p) => `(${p.x}, ${p.y})`).join(', ');
  return {
    id: `u7-${idx}`,
    unitLabel: 'Unit 7 · Number Patterns',
    standard: '5.OA.B.3',
    prompt: `Find the next ordered pair in the pattern "${pat.label}": ${shownStr}, ___`,
    hint: `Rule for x: ${pat.ruleXLabel}. Rule for y: ${pat.ruleYLabel}.`,
    inputKind: 'pair',
    placeholder: 'x, y',
    expectedDisplay: `(${next.x}, ${next.y})`,
    checkAnswer: (raw) => {
      const m = raw.replace(/[()]/g, '').trim().match(/^(\d+)\s*,\s*(\d+)$/);
      if (!m) return { ok: false, feedback: 'Enter two whole numbers separated by a comma, like 5, 10.' };
      const gx = Number.parseInt(m[1], 10);
      const gy = Number.parseInt(m[2], 10);
      if (gx === next.x && gy === next.y) {
        return { ok: true, feedback: `Exact! Next point is (${next.x}, ${next.y}).` };
      }
      return { ok: false, feedback: `Apply ${pat.ruleXLabel} to x and ${pat.ruleYLabel} to y.` };
    },
  };
}

const UNIT_BUILDERS: Record<Exclude<ExitTicketTopic, 'mixed'>, (rng: () => number, idx: number) => ExitTicketQuestion> = {
  'unit-1': buildUnit1,
  'unit-2': buildUnit2,
  'unit-3': buildUnit3,
  'unit-4': buildUnit4,
  'unit-5': buildUnit5,
  'unit-6': buildUnit6,
  'unit-7': buildUnit7,
};

export function generateExitTicket(
  topic: ExitTicketTopic,
  count: 3 | 4 | 5,
  seed: number
): ExitTicketQuestion[] {
  const rng = mulberry32(seed);
  const results: ExitTicketQuestion[] = [];
  const usedPrompts = new Set<string>();

  const spiralOrder: Array<Exclude<ExitTicketTopic, 'mixed'>> = [
    'unit-1',
    'unit-2',
    'unit-3',
    'unit-4',
    'unit-5',
    'unit-6',
    'unit-7',
  ];

  // Shuffle spiral order deterministically when mixed
  if (topic === 'mixed') {
    for (let i = spiralOrder.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [spiralOrder[i], spiralOrder[j]] = [spiralOrder[j], spiralOrder[i]];
    }
  }

  for (let i = 0; i < count; i++) {
    const unitKey = topic === 'mixed' ? spiralOrder[i % spiralOrder.length] : topic;
    let q = UNIT_BUILDERS[unitKey](rng, i);
    for (let attempt = 0; attempt < 8 && usedPrompts.has(q.prompt); attempt++) {
      q = UNIT_BUILDERS[unitKey](rng, i + attempt + 1);
    }
    usedPrompts.add(q.prompt);
    results.push(q);
  }

  return results;
}
