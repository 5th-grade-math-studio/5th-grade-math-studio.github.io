import { articlePhrase } from '../../utils/grammar.ts';
import { formatFraction, formatMixed, fractionsEqual, parseFractionInput, simplifyFraction } from '../fractions.ts';
import { exactNumericStringsEqual, getPowerOfTenInfo, METRIC_PRESETS, shiftByPowerOfTen } from '../powersOfTen.ts';
import { compareDecimals, decimalsEqual, roundDecimal } from '../decimalsPlaceValue.ts';
import { solveUnlikeFractions } from '../fractionsUnlike.ts';
import { PATTERN_PRESETS, SHAPE_PRESETS } from '../coordinatePlane.ts';
import type { ExitTicketQuestion, SingleExitTicketTopic } from './types.ts';
import { parseStrictWhole, pick, randInt } from './helpers.ts';

export function buildUnit1(rng: () => number, idx: number): ExitTicketQuestion {
  const l = randInt(rng, 2, 7);
  const w = randInt(rng, 2, 5);
  const h = randInt(rng, 2, 5);
  const vol = l * w * h;
  const prompts = [
    `A rectangular prism is ${l} units long, ${w} units wide, and ${h} units tall. What is its volume in cubic units?`,
    `Find the volume of a box that is ${l} units long, ${w} units wide, and ${h} units tall.`,
    `How many unit cubes fill a crate measuring ${l} units long, ${w} units wide, and ${h} units tall?`,
    `A storage bin measures ${l} units long, ${w} units wide, and ${h} units tall. Find its volume in cubic units.`,
    `Calculate the volume of a wooden block ${l} units long, ${w} units wide, and ${h} units tall.`,
    `Packed with 1-unit cubes, a carton is ${l} units long, ${w} units wide, and ${h} units tall. What is its volume?`,
    `Determine the volume of a gift box ${l} units long, ${w} units wide, and ${h} units tall.`,
    `One shipping container is ${l} units long, ${w} units wide, and ${h} units tall. How many cubic units is its volume?`,
  ];
  return {
    id: `u1-${idx}`,
    unitLabel: 'Unit 1 · Volume',
    standard: '5.MD.C.5',
    prompt: prompts[((idx % prompts.length) + prompts.length) % prompts.length],
    hint: `Multiply base area (${l} × ${w} = ${l * w}) by height (${h}).`,
    inputKind: 'number',
    placeholder: 'cubic units',
    expectedDisplay: String(vol),
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: 'Enter a whole number of cubic units.' };
      if (n === vol) return { ok: true, feedback: `Exact! ${l} × ${w} × ${h} = ${vol} cubic units.` };
      if (n === l + w + h) {
        return { ok: false, feedback: `Careful — you added the side lengths! Multiply length × width × height (${l} × ${w} × ${h}).` };
      }
      return { ok: false, feedback: `Not quite. Try (${l} × ${w}) × ${h}.` };
    },
  };
}

export function buildUnit2(rng: () => number, idx: number): ExitTicketQuestion {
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
      hint: `Think of ${a} ÷ ${b} as a fraction: put ${a} on top and ${b} on the bottom.`,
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

export function buildUnit3(rng: () => number, idx: number): ExitTicketQuestion {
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
      hint: `Count how many 1/${d} pieces fit inside ${w} wholes.`,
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

export function buildUnit4(rng: () => number, idx: number): ExitTicketQuestion {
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
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Enter a whole number for the product.' };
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
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: 'Enter a whole number for the quotient.' };
      if (n === quotient) return { ok: true, feedback: `Exact! ${quotient} × ${divisor} = ${dividend.toLocaleString('en-US')}.` };
      return { ok: false, feedback: `Not quite. Try multiplying your answer by ${divisor} to check against ${dividend}.` };
    },
  };
}

export function buildUnit5(rng: () => number, idx: number): ExitTicketQuestion {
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
      return { ok: false, feedback: `Look one place to the right of the ${target} place: 5 or more rounds up, less than 5 rounds down.` };
    },
  };
}

export function buildUnit6(rng: () => number, idx: number): ExitTicketQuestion {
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
    const expPlaceLabel = `${exp} ${exp === 1 ? 'place' : 'places'}`;
    return {
      id: `u6-${idx}`,
      unitLabel: 'Unit 6 · Powers of 10',
      standard: '5.NBT.A.2',
      prompt: `Solve: ${input} ${sym} ${info.symbol} = ?`,
      hint: `Shift every digit ${expPlaceLabel} ${op === 'mul' ? 'LEFT' : 'RIGHT'}.`,
      inputKind: 'decimal',
      placeholder: 'answer',
      expectedDisplay: sol.result,
      checkAnswer: (raw) => {
        if (exactNumericStringsEqual(raw, sol.result)) {
          return { ok: true, feedback: `Spot on! ${sol.narration}` };
        }
        return { ok: false, feedback: `Remember ${info.symbol} = ${info.valueStr}. Shift ${expPlaceLabel} ${op === 'mul' ? 'LEFT' : 'RIGHT'}.` };
      },
    };
  }
  const m = pick(rng, METRIC_PRESETS);
  const metricPlaceLabel = `${m.exponent} ${m.exponent === 1 ? 'place' : 'places'}`;
  return {
    id: `u6-${idx}`,
    unitLabel: 'Unit 6 · Metric Conversions',
    standard: '5.MD.A.1',
    prompt: `Convert ${m.value} ${m.fromUnit} to ${m.toUnit}.`,
    hint: `Start with ${m.value} ${m.fromUnit} and ${m.op === 'mul' ? 'multiply by' : 'divide by'} ${getPowerOfTenInfo(m.exponent).symbol} to convert to ${m.toUnit}.`,
    inputKind: 'decimal',
    placeholder: m.toUnit,
    expectedDisplay: m.result,
    checkAnswer: (raw) => {
      if (exactNumericStringsEqual(raw, m.result)) return { ok: true, feedback: m.explanation };
      return { ok: false, feedback: `Shift every digit ${metricPlaceLabel} ${m.op === 'mul' ? 'LEFT (bigger number)' : 'RIGHT (smaller number)'}.` };
    },
  };
}

export function buildUnit7(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;

  if (mode === 0) {
    if (idx < 3) {
      const solvableShapes = SHAPE_PRESETS.filter((s) => s.vertices.length === 4);
      const shape = pick(rng, solvableShapes);
      const target = shape.vertices[shape.missingIndex];
      const given = shape.vertices
        .filter((_, i) => i !== shape.missingIndex)
        .map((v) => `${v.label}(${v.x}, ${v.y})`)
        .join(', ');
      const scaffoldHint = /^Vertex ([A-Z]) lines up\b/.test(shape.missingHint)
        ? shape.missingHint.replace(/^Vertex ([A-Z]) lines up\b/, 'Line up vertex $1')
        : shape.missingHint;
      return {
        id: `u7-${idx}`,
        unitLabel: 'Unit 7 · Coordinate Shapes',
        standard: '5.G.A.2',
        prompt: `${articlePhrase(shape.name, true)} has corners ${given}. What is the missing corner ${target.label}? Enter as (x, y).`,
        hint: scaffoldHint,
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
          return { ok: false, feedback: scaffoldHint };
        },
      };
    }

    const x0 = randInt(rng, 1, 4);
    const y0 = randInt(rng, 1, 4);
    const w = randInt(rng, 2, 5);
    const h = randInt(rng, 2, 5);
    const shapeName = w === h ? 'square' : 'rectangle';
    const vertices = [
      { label: 'A', x: x0, y: y0 },
      { label: 'B', x: x0 + w, y: y0 },
      { label: 'C', x: x0 + w, y: y0 + h },
      { label: 'D', x: x0, y: y0 + h },
    ];
    const missingIndex = randInt(rng, 0, 3);
    const target = vertices[missingIndex];
    const given = vertices
      .filter((_, i) => i !== missingIndex)
      .map((v) => `${v.label}(${v.x}, ${v.y})`)
      .join(', ');
    const hintText = `Opposite sides of ${articlePhrase(shapeName)} align: match x with the vertical neighbor and y with the horizontal neighbor.`;

    return {
      id: `u7-${idx}`,
      unitLabel: 'Unit 7 · Coordinate Shapes',
      standard: '5.G.A.2',
      prompt: `${articlePhrase(shapeName, true)} on a coordinate grid has corners ${given}. What is the missing corner ${target.label}? Enter as (x, y).`,
      hint: hintText,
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
        return { ok: false, feedback: hintText };
      },
    };
  }

  if (mode === 1) {
    if (idx < 3) {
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
          if (next.x !== next.y && gx === next.y && gy === next.x) {
            return { ok: false, feedback: 'Swapped! Put x first and y second.' };
          }
          return { ok: false, feedback: `Apply ${pat.ruleXLabel} to x and ${pat.ruleYLabel} to y.` };
        },
      };
    }

    const stepX = pick(rng, [1, 2]);
    const stepY = pick(rng, [2, 3]);
    const startX = randInt(rng, 0, 2);
    const startY = randInt(rng, 0, 10 - 3 * stepY);
    const points = Array.from({ length: 4 }, (_, k) => ({
      x: startX + k * stepX,
      y: startY + k * stepY,
    }));
    const shown = points.slice(0, 3);
    const next = points[3];
    const shownStr = shown.map((p) => `(${p.x}, ${p.y})`).join(', ');
    const ruleXLabel = `Start ${startX}, +${stepX}`;
    const ruleYLabel = `Start ${startY}, +${stepY}`;

    return {
      id: `u7-${idx}`,
      unitLabel: 'Unit 7 · Number Patterns',
      standard: '5.OA.B.3',
      prompt: `Find the next ordered pair in the pattern (x: ${ruleXLabel}; y: ${ruleYLabel}): ${shownStr}, ___`,
      hint: `Add +${stepX} to the previous x-coordinate and +${stepY} to the previous y-coordinate.`,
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
        if (next.x !== next.y && gx === next.y && gy === next.x) {
          return { ok: false, feedback: 'Swapped! Put x first and y second.' };
        }
        return { ok: false, feedback: `Apply ${ruleXLabel} to x and ${ruleYLabel} to y.` };
      },
    };
  }

  // mode === 2: First-quadrant grid navigation & ordered-pair interpretation (5.G.A.1)
  if (rng() < 0.5) {
    const sx = randInt(rng, 0, 4);
    const sy = randInt(rng, 0, 4);
    const dx = randInt(rng, 1, 5);
    const dy = randInt(rng, 1, 5);
    const tx = sx + dx;
    const ty = sy + dy;
    const hintText = 'Add the rightward shift to the x-coordinate and the upward shift to the y-coordinate.';
    return {
      id: `u7-${idx}`,
      unitLabel: 'Unit 7 · Coordinate Grid',
      standard: '5.G.A.1',
      prompt: `Start at (${sx}, ${sy}) on a coordinate grid. Move ${dx} ${dx === 1 ? 'unit' : 'units'} right along the x-axis and ${dy} ${dy === 1 ? 'unit' : 'units'} up along the y-axis. What ordered pair (x, y) do you land on?`,
      hint: hintText,
      inputKind: 'pair',
      placeholder: 'x, y',
      expectedDisplay: `(${tx}, ${ty})`,
      checkAnswer: (raw) => {
        const m = raw.replace(/[()]/g, '').trim().match(/^(\d+)\s*,\s*(\d+)$/);
        if (!m) return { ok: false, feedback: 'Enter two whole numbers separated by a comma, like 4, 7.' };
        const gx = Number.parseInt(m[1], 10);
        const gy = Number.parseInt(m[2], 10);
        if (gx === tx && gy === ty) {
          return { ok: true, feedback: `Spot on! (${sx} + ${dx}, ${sy} + ${dy}) = (${tx}, ${ty}).` };
        }
        if (tx !== ty && gx === ty && gy === tx) {
          return { ok: false, feedback: 'Swapped! Remember (x, y) lists right (x) first, then up (y).' };
        }
        return { ok: false, feedback: hintText };
      },
    };
  }

  const tx = randInt(rng, 1, 9);
  let ty = randInt(rng, 1, 9);
  if (ty === tx) ty = (tx % 9) + 1;
  const hintText = 'Read (x, y) in order: move right along the x-axis first, then move up along the y-axis.';
  return {
    id: `u7-${idx}`,
    unitLabel: 'Unit 7 · Coordinate Grid',
    standard: '5.G.A.1',
    prompt: `Starting from the origin (0, 0), a point is ${tx} ${tx === 1 ? 'unit' : 'units'} right along the x-axis and ${ty} ${ty === 1 ? 'unit' : 'units'} up along the y-axis. Write its ordered pair (x, y).`,
    hint: hintText,
    inputKind: 'pair',
    placeholder: 'x, y',
    expectedDisplay: `(${tx}, ${ty})`,
    checkAnswer: (raw) => {
      const m = raw.replace(/[()]/g, '').trim().match(/^(\d+)\s*,\s*(\d+)$/);
      if (!m) return { ok: false, feedback: 'Enter two whole numbers separated by a comma, like 4, 7.' };
      const gx = Number.parseInt(m[1], 10);
      const gy = Number.parseInt(m[2], 10);
      if (gx === tx && gy === ty) {
        return { ok: true, feedback: `Exact! Right ${tx}, up ${ty} lands at (${tx}, ${ty}).` };
      }
      if (gx === ty && gy === tx) {
        return { ok: false, feedback: 'Swapped! Always move RIGHT first along the x-axis, then UP along the y-axis.' };
      }
      return { ok: false, feedback: hintText };
    },
  };
}

export const G5_UNIT_BUILDERS: Record<Extract<SingleExitTicketTopic, `unit-${number}`>, (rng: () => number, idx: number) => ExitTicketQuestion> = {
  'unit-1': buildUnit1,
  'unit-2': buildUnit2,
  'unit-3': buildUnit3,
  'unit-4': buildUnit4,
  'unit-5': buildUnit5,
  'unit-6': buildUnit6,
  'unit-7': buildUnit7,
};
