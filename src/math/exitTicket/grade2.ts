import type { UsCoinKind } from '../../components/manipulatives/CoinsAndClockSvg.tsx';
import {
  GRAPH_DATASETS,
  buildGraphQuestion,
  getUnscaledGraphFeedback,
  getWithin20Feedback,
  solveWithin20,
  type GraphQuestionKind,
} from '../g2AddSubData.ts';
import {
  getAddSub100Feedback,
  solveAddSub100,
} from '../g2AddSub100.ts';
import {
  analyzeLengthLinePlot,
  formatUnitCount,
  getLengthCompareFeedback,
  getLinePlotFeedback,
  getRulerMeasureFeedback,
  type LengthUnit,
} from '../g2MeasuringLength.ts';
import {
  getNumberLineFeedback,
  solveNumberLineOp,
  type JumpStrategy,
} from '../g2NumberLineOps.ts';
import {
  buildSkipCountSequence,
  compareNumbersTo1000,
  decomposeNumberTo1000,
  formatPluralUnit,
  getCompare1000Feedback,
  getPlaceValue1000Feedback,
  getSkipCountFeedback,
  type CompareSymbol,
  type SkipDirection,
  type SkipStep,
} from '../g2NumbersTo1000.ts';
import {
  G2_SHAPES,
  computeMoneyTotalCents,
  formatCoinLabel,
  formatTime5Min,
  getEqualSharesFeedback,
  getMoneyFeedback,
  getTime5MinFeedback,
} from '../g2GeometryTimeMoney.ts';
import {
  analyzeOddEven,
  getArray25Feedback,
  getG2AddSub1000Feedback,
  getOddEvenFeedback,
  solveArray25,
  solveG2AddSub1000,
} from '../g2AddSub1000Arrays.ts';
import type { ExitTicketQuestion } from './types.ts';
import { parseStrictWhole, pick, randInt } from './helpers.ts';

const G2_NAMES = ['Maya', 'Leo', 'Priya', 'Noah', 'Elena', 'Sam', 'Tessa', 'Owen'] as const;
const G2_ITEMS = ['stickers', 'marbles', 'crayons', 'books', 'blocks', 'cards'] as const;

export function buildG2Unit1(rng: () => number, idx: number): ExitTicketQuestion {
  if (idx % 2 === 0) {
    const sub = Math.floor(idx / 2) % 3;
    if (sub === 0) {
      const a = randInt(rng, 4, 9);
      const b = randInt(rng, Math.max(4, 10 - a + 1), Math.min(9, 20 - a));
      const sol = solveWithin20('add', a, b);
      return {
        id: `g2u1-${idx}`,
        unitLabel: 'Grade 2 · Unit 1 · Fluency Within 20',
        standard: '2.OA.B.2',
        prompt: `Use a double 10-frame to add: ${a} + ${b} = ?`,
        hint: `Fill the first 10-frame from ${a} up to 10, then count the leftover counters.`,
        inputKind: 'number',
        placeholder: 'Sum',
        expectedDisplay: String(sol.answer),
        checkAnswer: (raw) => {
          const n = parseStrictWhole(raw);
          if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
          const fb = getWithin20Feedback(String(n), sol);
          return { ok: fb.ok, feedback: fb.message };
        },
      };
    }

    if (sub === 1) {
      const a = randInt(rng, 11, 18);
      const b = randInt(rng, Math.max(3, a - 10 + 1), 9);
      const sol = solveWithin20('sub', a, b);
      return {
        id: `g2u1-${idx}`,
        unitLabel: 'Grade 2 · Unit 1 · Fluency Within 20',
        standard: '2.OA.B.2',
        prompt: `Subtract within 20: ${a} − ${b} = ?`,
        hint: `Step back from ${a} to 10 first, then take away the rest of ${b}.`,
        inputKind: 'number',
        placeholder: 'Difference',
        expectedDisplay: String(sol.answer),
        checkAnswer: (raw) => {
          const n = parseStrictWhole(raw);
          if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
          const fb = getWithin20Feedback(String(n), sol);
          return { ok: fb.ok, feedback: fb.message };
        },
      };
    }

    const whole = randInt(rng, 12, 18);
    const partA = randInt(rng, Math.max(4, whole - 9), 9);
    const sol = solveWithin20('missing-addend', partA, whole);
    return {
      id: `g2u1-${idx}`,
      unitLabel: 'Grade 2 · Unit 1 · Missing Addend',
      standard: '2.OA.A.1',
      prompt: `Find the missing part in the number bond: ${partA} + ? = ${whole}`,
      hint: `Count on from ${partA} to 10, then count up to ${whole}.`,
      inputKind: 'number',
      placeholder: 'Missing part',
      expectedDisplay: String(sol.answer),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
        const fb = getWithin20Feedback(String(n), sol);
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  const ds = pick(rng, GRAPH_DATASETS);
  const idxA = randInt(rng, 0, ds.categories.length - 1);
  const offset = randInt(rng, 1, ds.categories.length - 1);
  const idxB = (idxA + offset) % ds.categories.length;
  const gKind = pick(rng, ['how-many-more', 'how-many-fewer', 'total-two'] as const satisfies readonly GraphQuestionKind[]);
  const gq = buildGraphQuestion(ds, gKind, idxA, idxB);
  const countsText = ds.categories.map((c) => `${c.label}: ${c.count}`).join(', ');
  const graphLabel = ds.graphType === 'picture' ? '1:1 picture graph' : '1:1 bar graph';
  const unitHintPrefix =
    ds.graphType === 'picture'
      ? 'Each picture symbol stands for 1.'
      : 'Each bar square stands for 1.';

  return {
    id: `g2u1-${idx}`,
    unitLabel: 'Grade 2 · Unit 1 · Picture & Bar Graphs',
    standard: '2.MD.D.10',
    prompt: `${graphLabel} — ${ds.title} (${countsText}). ${gq.prompt}`,
    hint:
      gKind === 'total-two'
        ? `${unitHintPrefix} Add the two category counts together.`
        : `${unitHintPrefix} Find the difference between the two category counts.`,
    inputKind: 'number',
    placeholder: ds.itemWord,
    expectedDisplay: String(gq.answer),
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
      const fb = getUnscaledGraphFeedback(String(n), gq);
      return { ok: fb.ok, feedback: fb.message };
    },
  };
}

export function buildG2Unit2(rng: () => number, idx: number): ExitTicketQuestion {
  if (idx % 2 === 0) {
    const isAdd = Math.floor(idx / 2) % 2 === 0;
    if (isAdd) {
      const a = randInt(rng, 18, 58);
      const b = randInt(rng, 15, Math.min(41, 99 - a));
      const sol = solveAddSub100('add', a, b);
      return {
        id: `g2u2-${idx}`,
        unitLabel: 'Grade 2 · Unit 2 · Add Within 100',
        standard: '2.NBT.B.5',
        prompt: `Add within 100 (bundle 10 ones if needed): ${a} + ${b} = ?`,
        hint: 'Add the ones first. If you have 10 or more ones, bundle 10 ones into 1 ten, then add the tens.',
        inputKind: 'number',
        placeholder: 'Sum',
        expectedDisplay: String(sol.answer),
        checkAnswer: (raw) => {
          const n = parseStrictWhole(raw);
          if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
          const fb = getAddSub100Feedback(String(n), sol);
          return { ok: fb.ok, feedback: fb.message };
        },
      };
    }

    const a = randInt(rng, 42, 95);
    const b = randInt(rng, 14, a - 12);
    const sol = solveAddSub100('sub', a, b);
    return {
      id: `g2u2-${idx}`,
      unitLabel: 'Grade 2 · Unit 2 · Subtract Within 100',
      standard: '2.NBT.B.5',
      prompt: `Subtract within 100: ${a} − ${b} = ?`,
      hint: 'Check the ones place first. If you need more ones, unbundle 1 ten into 10 ones before subtracting.',
      inputKind: 'number',
      placeholder: 'Difference',
      expectedDisplay: String(sol.answer),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
        const fb = getAddSub100Feedback(String(n), sol);
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  const name = pick(rng, G2_NAMES);
  const item = pick(rng, G2_ITEMS);
  const isWholeUnknown = rng() < 0.5;
  if (isWholeUnknown) {
    const a = randInt(rng, 16, 54);
    const b = randInt(rng, 14, Math.min(42, 99 - a));
    const sol = solveAddSub100('add', a, b);
    return {
      id: `g2u2-${idx}`,
      unitLabel: 'Grade 2 · Unit 2 · Two-Digit Stories',
      standard: '2.OA.A.1',
      prompt: `${name} has ${a} ${item} and gets ${b} more. How many ${item} does ${name} have now?`,
      hint: 'Both parts are known. Combine the two parts to find the whole!',
      inputKind: 'number',
      placeholder: item,
      expectedDisplay: String(sol.answer),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
        const fb = getAddSub100Feedback(String(n), sol);
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  const whole = randInt(rng, 45, 92);
  const partA = randInt(rng, 15, whole - 13);
  const sol = solveAddSub100('sub', whole, partA);
  return {
    id: `g2u2-${idx}`,
    unitLabel: 'Grade 2 · Unit 2 · Two-Digit Stories',
    standard: '2.OA.A.1',
    prompt: `A bin holds ${whole} ${item}. ${name} takes out ${partA} ${item} for class. How many ${item} are left in the bin?`,
    hint: `The whole is ${whole} and one part is ${partA}. Subtract to find the leftover part.`,
    inputKind: 'number',
    placeholder: item,
    expectedDisplay: String(sol.answer),
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
      const fb = getAddSub100Feedback(String(n), sol);
      return { ok: fb.ok, feedback: fb.message };
    },
  };
}

const G2_RULER_OBJECTS = ['Crayon', 'Marker', 'Ribbon', 'Pencil', 'Leaf', 'Brush', 'Chalk', 'Stick'] as const;
const G2_COMPARE_PAIRS: ReadonlyArray<[string, string]> = [
  ['ribbon', 'crayon'],
  ['pencil', 'eraser'],
  ['bookmark', 'paperclip'],
  ['paintbrush', 'chalk'],
  ['twig', 'leaf'],
];

function withIndefiniteArticle(noun: string, capitalize = false): string {
  const trimmed = noun.trim();
  const useAn =
    /^[aeiou]/i.test(trimmed) && !/^(?:unit|use|usual|one|once|uni)/i.test(trimmed);
  if (capitalize) return useAn ? 'An' : 'A';
  return useAn ? 'an' : 'a';
}

export function buildG2Unit3(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;
  if (mode === 0) {
    const unit: LengthUnit = rng() < 0.5 ? 'in' : 'cm';
    const maxUnits = unit === 'in' ? 12 : 25;
    const startTick = randInt(rng, 2, 5);
    let len =
      unit === 'in'
        ? randInt(rng, 2, Math.min(7, maxUnits - startTick))
        : pick(rng, [7, 9, 11, 13, 15, 17, 19] as const);
    if (len === startTick) {
      len = len + 1 <= maxUnits - startTick ? len + 1 : len - 1;
    }
    const endTick = startTick + len;
    const obj = pick(rng, G2_RULER_OBJECTS);
    const unitWord = unit === 'in' ? 'inches' : 'cm';
    return {
      id: `g2u3-${idx}`,
      unitLabel: 'Grade 2 · Unit 3 · Measuring Length',
      standard: '2.MD.A.1',
      prompt: `A ${obj.toLowerCase()} starts at ${startTick} ${unit} and ends at ${endTick} ${unit} on the ${unit === 'in' ? 'inch' : 'centimeter'} ruler. How many ${unitWord} long is it?`,
      hint: `Count the spaces from ${startTick} ${unit} to ${endTick} ${unit} on the ruler (or subtract ${endTick} − ${startTick}).`,
      inputKind: 'number',
      placeholder: unitWord,
      expectedDisplay: String(len),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
        const fb = getRulerMeasureFeedback(String(n), len, unit, startTick);
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  if (mode === 1) {
    const unit: LengthUnit = rng() < 0.5 ? 'in' : 'cm';
    const shorter = unit === 'in' ? randInt(rng, 2, 6) : randInt(rng, 4, 12);
    const diff = unit === 'in' ? randInt(rng, 2, 5) : randInt(rng, 3, 9);
    const longer = shorter + diff;
    const [itemA, itemB] = pick(rng, G2_COMPARE_PAIRS);
    const unitWord = unit === 'in' ? 'inches' : 'cm';

    return {
      id: `g2u3-${idx}`,
      unitLabel: 'Grade 2 · Unit 3 · Comparing Lengths',
      standard: '2.MD.A.4',
      prompt: `${withIndefiniteArticle(itemA, true)} ${itemA} is ${formatUnitCount(longer, unit)} long and ${withIndefiniteArticle(itemB)} ${itemB} is ${formatUnitCount(shorter, unit)} long. How many ${unitWord} longer is the ${itemA}?`,
      hint: `Compare the two lengths by subtracting the shorter length from the longer length.`,
      inputKind: 'number',
      placeholder: unitWord,
      expectedDisplay: String(diff),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
        const fb = getLengthCompareFeedback(String(n), longer, shorter, unit);
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  const unit: LengthUnit = rng() < 0.5 ? 'in' : 'cm';
  const minBase = unit === 'in' ? randInt(rng, 2, 5) : randInt(rng, 4, 8);
  const values: number[] = [
    minBase,
    minBase + 1,
    minBase + 1,
    minBase + 2,
    minBase + 2,
    minBase + 2,
    minBase + randInt(rng, 3, 5),
  ];
  const analysis = analyzeLengthLinePlot(values);
  const itemLabel = unit === 'in' ? 'pencils' : 'leaves';
  const listText = values.join(', ');
  const askTotal = rng() < 0.5;
  const expected = askTotal ? analysis.totalItems : analysis.range;
  const questionKind = askTotal ? 'total' : 'range';

  return {
    id: `g2u3-${idx}`,
    unitLabel: 'Grade 2 · Unit 3 · Whole-Unit Line Plots',
    standard: '2.MD.D.9',
    prompt: askTotal
      ? `Line plot lengths of ${itemLabel} (${unit}): ${listText}. How many ${itemLabel} were measured in all?`
      : `Line plot lengths of ${itemLabel} (${unit}): ${listText}. What is the difference between the longest and shortest ${unit === 'in' ? 'pencil' : 'leaf'}?`,
    hint: askTotal
      ? 'Count every measurement X recorded on the line plot.'
      : 'Find the greatest measurement and the least measurement, then subtract.',
    inputKind: 'number',
    placeholder: askTotal ? itemLabel : unit,
    expectedDisplay: String(expected),
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
      const fb = getLinePlotFeedback(String(n), expected, questionKind);
      return { ok: fb.ok, feedback: fb.message };
    },
  };
}

export function buildG2Unit4(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;
  const strategy: JumpStrategy = idx % 2 === 0 ? 'friendly-ten' : 'tens-then-ones';

  if (mode === 0) {
    const start = randInt(rng, 14, 62);
    const change = randInt(rng, 13, Math.min(36, 99 - start));
    const sol = solveNumberLineOp('add', start, change, strategy);
    return {
      id: `g2u4-${idx}`,
      unitLabel: 'Grade 2 · Unit 4 · Number Line Addition',
      standard: '2.MD.B.6',
      prompt: `Start at ${start} on the open number line and jump +${change}. Where do you land?`,
      hint: `Break ${change} into friendly +10 and +1 hops forward from ${start}.`,
      inputKind: 'number',
      placeholder: 'Landing',
      expectedDisplay: String(sol.target),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
        const fb = getNumberLineFeedback(String(n), sol);
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  if (mode === 1) {
    const start = randInt(rng, 42, 96);
    const change = randInt(rng, 13, start - 12);
    const sol = solveNumberLineOp('sub', start, change, strategy);
    return {
      id: `g2u4-${idx}`,
      unitLabel: 'Grade 2 · Unit 4 · Number Line Subtraction',
      standard: '2.MD.B.6',
      prompt: `Start at ${start} on the open number line and jump −${change}. Where do you land?`,
      hint: `Hop backward by 10s first (or hop back to a friendly 10), then hop back the remaining ones.`,
      inputKind: 'number',
      placeholder: 'Landing',
      expectedDisplay: String(sol.target),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
        const fb = getNumberLineFeedback(String(n), sol);
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  const start = randInt(rng, 18, 55);
  const diff = randInt(rng, 14, Math.min(38, 98 - start));
  const target = start + diff;
  return {
    id: `g2u4-${idx}`,
    unitLabel: 'Grade 2 · Unit 4 · Missing Jump',
    standard: '2.NBT.B.5',
    prompt: `On an open number line, you start at ${start} and land on ${target}. How many spaces did you jump forward?`,
    hint: `Jump from ${start} up to the next 10, then count 10s and 1s until you reach ${target}.`,
    inputKind: 'number',
    placeholder: 'Jump size',
    expectedDisplay: String(diff),
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
      if (n === diff) {
        return { ok: true, feedback: `Spot on! Starting at ${start} and jumping +${diff} lands on ${target}.` };
      }
      if (n === target + start) {
        return { ok: false, feedback: `Check the goal: ${target} is the landing number, not a jump forward. Find the distance between ${start} and ${target}.` };
      }
      if (Math.abs(n - diff) === 1) {
        return { ok: false, feedback: 'So close (off by 1)! Recount your ones hops to the landing spot.' };
      }
      return { ok: false, feedback: `Count the jumps from ${start} up to ${target} (or think ${target} − ${start}).` };
    },
  };
}

export function buildG2Unit5(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;
  if (mode === 0) {
    const h = randInt(rng, 1, 9);
    const t = idx % 4 === 0 ? 0 : randInt(rng, 1, 9);
    const o = idx % 4 === 2 ? 0 : randInt(rng, 1, 9);
    const n = h * 100 + t * 10 + o;
    const dec = decomposeNumberTo1000(n);
    return {
      id: `g2u5-${idx}`,
      unitLabel: 'Grade 2 · Unit 5 · Place Value to 1,000',
      standard: '2.NBT.A.1',
      prompt: `Write the 3-digit number made of ${formatPluralUnit(dec.displayHundreds, 'hundred', 'hundreds')}, ${formatPluralUnit(dec.tens, 'ten', 'tens')}, and ${formatPluralUnit(dec.ones, 'one', 'ones')}.`,
      hint: 'Write the hundreds digit first, then the tens digit (use 0 if there are zero tens), then the ones digit.',
      inputKind: 'number',
      placeholder: '3-digit number',
      expectedDisplay: String(n),
      checkAnswer: (raw) => {
        const val = parseStrictWhole(raw);
        if (val === null) return { ok: false, feedback: 'Please enter a whole number.' };
        const fb = getPlaceValue1000Feedback(String(val), n, 'value');
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  if (mode === 1) {
    const step = pick(rng, [5, 10, 100] as const satisfies readonly SkipStep[]);
    const dir: SkipDirection = rng() < 0.7 ? 'up' : 'down';
    let start = 250;
    if (step === 100) {
      start = dir === 'up' ? randInt(rng, 1, 5) * 100 + randInt(rng, 1, 9) * 10 + randInt(rng, 0, 9) : randInt(rng, 5, 9) * 100 + randInt(rng, 0, 9) * 10 + randInt(rng, 0, 9);
    } else if (step === 10) {
      start = dir === 'up' ? randInt(rng, 1, 8) * 100 + randInt(rng, 6, 9) * 10 + randInt(rng, 0, 9) : randInt(rng, 2, 9) * 100 + randInt(rng, 0, 3) * 10 + randInt(rng, 0, 9);
    } else {
      start = (dir === 'up' ? randInt(rng, 12, 85) : randInt(rng, 20, 90)) * 10 + (rng() < 0.5 ? 0 : 5);
    }
    const seq = buildSkipCountSequence(start, step, 5, dir);
    const missingIdx = seq.values.length - 1;
    const expected = seq.values[missingIdx];
    const shown = seq.values.slice(0, missingIdx).join(', ');

    return {
      id: `g2u5-${idx}`,
      unitLabel: 'Grade 2 · Unit 5 · Skip-Counting Within 1,000',
      standard: '2.NBT.A.2',
      prompt: `Skip-count by ${step}s (${dir === 'up' ? 'forward' : 'backward'}): ${shown}, ___`,
      hint: `Notice which place value changes by ${step} each hop (${dir === 'up' ? 'add' : 'subtract'} ${step}).`,
      inputKind: 'number',
      placeholder: 'Next number',
      expectedDisplay: String(expected),
      checkAnswer: (raw) => {
        const val = parseStrictWhole(raw);
        if (val === null) return { ok: false, feedback: 'Please enter a whole number.' };
        const fb = getSkipCountFeedback(String(val), seq.values, missingIdx, step);
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  let a = randInt(rng, 120, 985);
  let b = randInt(rng, 120, 985);
  if (rng() < 0.2) b = a;
  else if (a === b) b = a < 900 ? a + 100 : a - 100;
  const cmp = compareNumbersTo1000(a, b);

  return {
    id: `g2u5-${idx}`,
    unitLabel: 'Grade 2 · Unit 5 · Compare 3-Digit Numbers',
    standard: '2.NBT.A.4',
    prompt: `Compare the two 3-digit numbers: ${a} ___ ${b}`,
    hint: 'Compare the hundreds place first, then the tens place, then the ones place.',
    inputKind: 'choice',
    choices: ['<', '=', '>'],
    expectedDisplay: cmp.symbol,
    checkAnswer: (raw) => {
      const sym = raw.trim() as CompareSymbol;
      if (sym !== '<' && sym !== '=' && sym !== '>') {
        return { ok: false, feedback: 'Choose <, =, or >.' };
      }
      const fb = getCompare1000Feedback(sym, a, b);
      if (fb.ok) return { ok: true, feedback: fb.message };
      if (!fb.message.includes('=') || !fb.message.includes('<') || !fb.message.includes('>')) {
        return {
          ok: false,
          feedback: 'Compare the hundreds digit first, then tens, then ones (choose <, =, or >).',
        };
      }
      return { ok: false, feedback: fb.message };
    },
  };
}

export function buildG2Unit6(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;
  if (mode === 0) {
    const hour = randInt(rng, 1, 12);
    const minuteSlot = randInt(rng, 0, 11);
    const minute = minuteSlot * 5;
    const expectedTime = formatTime5Min(hour, minute);
    const minuteHandAt = minuteSlot === 0 ? 12 : minuteSlot;
    const hourDescription =
      minute === 0
        ? `short hour hand pointing at ${hour}`
        : `short hour hand just past ${hour}`;

    return {
      id: `g2u6-${idx}`,
      unitLabel: 'Grade 2 · Unit 6 · Time to 5 Minutes',
      standard: '2.MD.C.7',
      prompt: `An analog clock has its ${hourDescription} and its long minute hand pointing at ${minuteHandAt}. What time is shown (h:mm)?`,
      hint: 'Read the short hand for the hour, then count around the clock by 5s from 12 for the minutes.',
      inputKind: 'time',
      placeholder: 'h:mm',
      expectedDisplay: expectedTime,
      checkAnswer: (raw) => {
        const fb = getTime5MinFeedback(raw, hour, minute);
        if (!fb.ok && fb.kind === 'invalid') {
          return {
            ok: false,
            feedback:
              expectedTime === '4:25'
                ? 'Enter the time as h:mm (for example, 2:10).'
                : 'Enter the time as h:mm (for example, 4:25).',
          };
        }
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  if (mode === 1) {
    const q = randInt(rng, 1, 3);
    const d = randInt(rng, 0, 3);
    const n = randInt(rng, 0, 3);
    const p = randInt(rng, 1, 4);
    const coins: UsCoinKind[] = [
      ...Array.from({ length: q }, () => 'quarter' as const),
      ...Array.from({ length: d }, () => 'dime' as const),
      ...Array.from({ length: n }, () => 'nickel' as const),
      ...Array.from({ length: p }, () => 'penny' as const),
    ];
    const parts: string[] = [];
    if (q > 0) parts.push(formatCoinLabel('quarter', q));
    if (d > 0) parts.push(formatCoinLabel('dime', d));
    if (n > 0) parts.push(formatCoinLabel('nickel', n));
    if (p > 0) parts.push(formatCoinLabel('penny', p));
    const totalCents = computeMoneyTotalCents(coins);

    return {
      id: `g2u6-${idx}`,
      unitLabel: 'Grade 2 · Unit 6 · Counting Coins',
      standard: '2.MD.C.8',
      prompt: `Count the coins: ${parts.join(', ')}. How many cents is that in all?`,
      hint: 'Start with the largest coin value (quarters 25¢, dimes 10¢, nickels 5¢, pennies 1¢) and count on.',
      inputKind: 'number',
      placeholder: 'cents',
      expectedDisplay: String(totalCents),
      checkAnswer: (raw) => {
        const val = parseStrictWhole(raw);
        if (val === null) return { ok: false, feedback: 'Please enter a whole number of cents.' };
        const fb = getMoneyFeedback(String(val), coins, []);
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  if (Math.floor(idx / 3) % 2 === 0) {
    const parts = pick(rng, [2, 3, 4] as const);
    const shapeWord = pick(rng, ['rectangle', 'circle', 'square'] as const);
    const expected = parts === 2 ? 'Halves' : parts === 3 ? 'Thirds' : 'Fourths';
    return {
      id: `g2u6-${idx}`,
      unitLabel: 'Grade 2 · Unit 6 · Equal Shares',
      standard: '2.G.A.3',
      prompt: `A ${shapeWord} is partitioned into ${parts} equal shares. What are these equal shares called?`,
      hint: 'Name the equal shares by counting how many equal parts make the whole.',
      inputKind: 'choice',
      choices: ['Halves', 'Thirds', 'Fourths'],
      expectedDisplay: expected,
      checkAnswer: (raw) => {
        const trimmed = raw.trim();
        if (trimmed !== 'Halves' && trimmed !== 'Thirds' && trimmed !== 'Fourths') {
          return { ok: false, feedback: 'Choose Halves, Thirds, or Fourths.' };
        }
        const fb = getEqualSharesFeedback(trimmed, expected, parts);
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  const shapeSpecs = G2_SHAPES.filter((s) => !s.is3D);
  const target = pick(rng, shapeSpecs);
  return {
    id: `g2u6-${idx}`,
    unitLabel: 'Grade 2 · Unit 6 · 2D Shape Attributes',
    standard: '2.G.A.1',
    prompt: `Which shape is a closed flat figure with ${target.sides} straight sides and ${target.angles} angles?`,
    hint: 'Count the straight sides and corners (angles) carefully.',
    inputKind: 'choice',
    choices: shapeSpecs.map((s) => s.name),
    expectedDisplay: target.name,
    checkAnswer: (raw) => {
      const trimmed = raw.trim();
      if (trimmed === target.name) {
        return { ok: true, feedback: `Correct! A ${target.name} has ${target.sides} straight sides and ${target.angles} angles.` };
      }
      return {
        ok: false,
        feedback: `Count the sides again: a shape with ${target.sides} straight sides matches the ${target.sides}-sided polygon.`,
      };
    },
  };
}

export function buildG2Unit7(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;
  if (mode === 0) {
    const isAdd = Math.floor(idx / 3) % 2 === 0;
    if (isAdd) {
      const a = randInt(rng, 135, 540);
      const b = randInt(rng, 125, Math.min(420, 999 - a));
      const sol = solveG2AddSub1000('add', a, b);
      return {
        id: `g2u7-${idx}`,
        unitLabel: 'Grade 2 · Unit 7 · Add Within 1,000',
        standard: '2.NBT.B.7',
        prompt: `Add within 1,000: ${a} + ${b} = ?`,
        hint: 'Add ones, then tens, then hundreds, bundling 10 of any unit into 1 of the next greater unit.',
        inputKind: 'number',
        placeholder: 'Sum',
        expectedDisplay: String(sol.result),
        checkAnswer: (raw) => {
          const val = parseStrictWhole(raw);
          if (val === null) return { ok: false, feedback: 'Please enter a whole number.' };
          const fb = getG2AddSub1000Feedback(String(val), sol);
          return { ok: fb.ok, feedback: fb.message };
        },
      };
    }

    const a = randInt(rng, 410, 890);
    const b = randInt(rng, 125, a - 45);
    const sol = solveG2AddSub1000('sub', a, b);
    return {
      id: `g2u7-${idx}`,
      unitLabel: 'Grade 2 · Unit 7 · Subtract Within 1,000',
      standard: '2.NBT.B.7',
      prompt: `Subtract within 1,000: ${a} − ${b} = ?`,
      hint: 'Start with the ones place and unbundle a ten or hundred when you need more ones or tens.',
      inputKind: 'number',
      placeholder: 'Difference',
      expectedDisplay: String(sol.result),
      checkAnswer: (raw) => {
        const val = parseStrictWhole(raw);
        if (val === null) return { ok: false, feedback: 'Please enter a whole number.' };
        const fb = getG2AddSub1000Feedback(String(val), sol);
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  if (mode === 1) {
    const n = randInt(rng, 6, 20);
    const analysis = analyzeOddEven(n);
    const expected = analysis.isEven ? 'Even' : 'Odd';
    return {
      id: `g2u7-${idx}`,
      unitLabel: 'Grade 2 · Unit 7 · Odd & Even Pairs',
      standard: '2.OA.C.3',
      prompt: `Pair ${n} counters by 2s on a 20-frame. Is ${n} Even or Odd?`,
      hint: 'Group the counters into pairs of 2 and see if 0 or 1 counter is left over.',
      inputKind: 'choice',
      choices: ['Even', 'Odd'],
      expectedDisplay: expected,
      checkAnswer: (raw) => {
        const trimmed = raw.trim();
        if (trimmed !== 'Even' && trimmed !== 'Odd') {
          return { ok: false, feedback: 'Choose Even or Odd.' };
        }
        const fb = getOddEvenFeedback(trimmed, n);
        if (fb.ok) return { ok: true, feedback: fb.message };
        return {
          ok: false,
          feedback: 'Group the counters into pairs of 2 and check whether 1 counter has no partner.',
        };
      },
    };
  }

  const rows = randInt(rng, 2, 5);
  const cols = randInt(rng, 2, 5);
  const sol = solveArray25(rows, cols);
  return {
    id: `g2u7-${idx}`,
    unitLabel: 'Grade 2 · Unit 7 · Rectangular Arrays',
    standard: '2.OA.C.4',
    prompt: `A rectangular array has ${rows} rows with ${cols} tiles in each row. How many tiles are there in all?`,
    hint: `Use repeated addition: add ${cols} a total of ${rows} times instead of adding ${rows} + ${cols}.`,
    inputKind: 'number',
    placeholder: 'Total tiles',
    expectedDisplay: String(sol.total),
    checkAnswer: (raw) => {
      const val = parseStrictWhole(raw);
      if (val === null) return { ok: false, feedback: 'Please enter a whole number.' };
      const fb = getArray25Feedback(String(val), rows, cols);
      return { ok: fb.ok, feedback: fb.message };
    },
  };
}

export const G2_UNIT_BUILDERS: Record<
  'g2-unit-1' | 'g2-unit-2' | 'g2-unit-3' | 'g2-unit-4' | 'g2-unit-5' | 'g2-unit-6' | 'g2-unit-7',
  (rng: () => number, idx: number) => ExitTicketQuestion
> = {
  'g2-unit-1': buildG2Unit1,
  'g2-unit-2': buildG2Unit2,
  'g2-unit-3': buildG2Unit3,
  'g2-unit-4': buildG2Unit4,
  'g2-unit-5': buildG2Unit5,
  'g2-unit-6': buildG2Unit6,
  'g2-unit-7': buildG2Unit7,
};
