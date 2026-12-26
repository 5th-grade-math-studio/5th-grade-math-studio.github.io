import { articlePhrase } from '../../utils/grammar.ts';
import {
  G1_DATA_DATASETS,
  buildG1DataQuestion,
  getG1DataFeedback,
  getWithin10Feedback,
  solveWithin10,
  type G1DataQuestionKind,
} from '../g1AddSubData.ts';
import {
  evaluateBalanceEquation,
  formatG1StoryWord,
  getBalanceEqFeedback,
  getStoryBondFeedback,
  solveMissingBalanceNumber,
  solveStoryBond,
} from '../g1StoryProblems.ts';
import {
  getG1Within20Feedback,
  solveG1Within20,
} from '../g1Within20.ts';
import {
  compareTwoDigit,
  decomposeTwoDigit,
  getChart120Neighbor,
  getCompare99Feedback,
  getTensOnesFeedback,
  type Chart120Move,
  type CompareSymbol,
} from '../g1NumbersTo99.ts';
import {
  getAddingWithin100Feedback,
  solveAddingWithin100,
} from '../g1AddingWithin100.ts';
import {
  formatCubesWord,
  getCubeMeasureFeedback,
  sortLengths,
  type LengthOrderDirection,
  type LengthOrderItem,
} from '../g1LengthMeasurement.ts';
import {
  G1_COMPOSITE_SHAPES,
  G1_SHAPES_2D,
  G1_SHAPES_3D,
  formatG1Time,
  getG1SharesFeedback,
  getG1TimeFeedback,
} from '../g1GeometryTime.ts';
import type { ExitTicketQuestion } from './types.ts';
import { parseStrictWhole, pick, randInt } from './helpers.ts';

const G1_NAMES = ['Maya', 'Leo', 'Priya', 'Noah', 'Elena', 'Sam', 'Tessa', 'Owen'] as const;
const G1_ITEMS = ['apples', 'stickers', 'frogs', 'marbles', 'crayons', 'books'] as const;

export function buildG1Unit1(rng: () => number, idx: number): ExitTicketQuestion {
  if (idx % 2 === 0) {
    const isSub = Math.floor(idx / 2) % 2 === 1;
    if (!isSub) {
      const a = randInt(rng, 2, 8);
      const b = randInt(rng, 1, 10 - a);
      const sol = solveWithin10('add', a, b);
      const standard = b <= 3 ? '1.OA.C.5' : '1.OA.C.6';
      return {
        id: `g1u1-${idx}`,
        unitLabel: 'Grade 1 · Unit 1 · Add Within 10',
        standard,
        prompt: `Use a 10-frame to add within 10: ${a} + ${b} = ?`,
        hint: 'Place the first part on the frame, then count on the second part.',
        inputKind: 'number',
        placeholder: 'Sum',
        expectedDisplay: String(sol.answer),
        checkAnswer: (raw) => {
          const n = parseStrictWhole(raw);
          if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
          const fb = getWithin10Feedback(String(n), sol);
          if (!fb.ok && sol.answer === 10 && fb.message.includes('10')) {
            return {
              ok: false,
              feedback: 'Place both parts on the frame and count all the counters together.',
            };
          }
          return { ok: fb.ok, feedback: fb.message };
        },
      };
    }

    const a = randInt(rng, 4, 10);
    const b = randInt(rng, 1, a - 1);
    const sol = solveWithin10('sub', a, b);
    return {
      id: `g1u1-${idx}`,
      unitLabel: 'Grade 1 · Unit 1 · Subtract Within 10',
      standard: '1.OA.C.6',
      prompt: `Subtract within 10: ${a} − ${b} = ?`,
      hint: `Start with ${a} and take away ${b}. Count how many counters remain.`,
      inputKind: 'number',
      placeholder: 'Difference',
      expectedDisplay: String(sol.answer),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
        const fb = getWithin10Feedback(String(n), sol);
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  const ds = pick(rng, G1_DATA_DATASETS);
  const idxA = randInt(rng, 0, ds.categories.length - 1);
  const offset = randInt(rng, 1, ds.categories.length - 1);
  const idxB = (idxA + offset) % ds.categories.length;
  const gKind = pick(
    rng,
    ['how-many-more', 'how-many-fewer', 'total-two', 'total-all'] as const satisfies readonly G1DataQuestionKind[]
  );
  const gq = buildG1DataQuestion(ds, gKind, idxA, idxB, ds.graphType);
  const countsText = ds.categories.map((c) => `${c.label}: ${c.count}`).join(', ');
  const chartLabel = ds.graphType === 'picture' ? '1:1 picture chart' : '1:1 bar chart';
  const unitHintPrefix =
    ds.graphType === 'picture'
      ? 'Each picture symbol stands for 1.'
      : 'Each bar square stands for 1.';

  const titlePrefix = `On "${ds.title}", `;
  const rawQuestion = gq.prompt.startsWith(titlePrefix)
    ? gq.prompt.slice(titlePrefix.length)
    : gq.prompt;
  const cleanQuestion = rawQuestion.charAt(0).toUpperCase() + rawQuestion.slice(1);
  const shortFollowup =
    gKind === 'total-two' || gKind === 'total-all'
      ? 'Add them up. Check each row.'
      : 'Check both rows. Find the gap.';

  return {
    id: `g1u1-${idx}`,
    unitLabel: 'Grade 1 · Unit 1 · Organize & Compare Data',
    standard: '1.MD.C.4',
    prompt: `${chartLabel} — ${ds.title} (${countsText}). ${cleanQuestion} ${shortFollowup}`,
    hint:
      gKind === 'total-two' || gKind === 'total-all'
        ? `${unitHintPrefix} Add the category counts together.`
        : `${unitHintPrefix} Subtract to compare the two category counts.`,
    inputKind: 'number',
    placeholder: ds.itemPlural,
    expectedDisplay: String(gq.answer),
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
      const fb = getG1DataFeedback(String(n), gq);
      return { ok: fb.ok, feedback: fb.message };
    },
  };
}

export function buildG1Unit2(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 4;
  const name = pick(rng, G1_NAMES);
  const item = pick(rng, G1_ITEMS);

  if (mode === 0) {
    const sub = Math.floor(idx / 4) % 3;
    if (sub === 0) {
      const a = randInt(rng, 4, 10);
      const b = randInt(rng, 3, Math.min(9, 19 - a));
      const sol = solveStoryBond('put-together', null, a, b);
      return {
        id: `g1u2-${idx}`,
        unitLabel: 'Grade 1 · Unit 2 · Story Problems',
        standard: '1.OA.A.1',
        prompt: `${name} puts ${formatG1StoryWord(a, 'red ' + item.slice(0, -1), 'red ' + item)} and ${formatG1StoryWord(b, 'blue ' + item.slice(0, -1), 'blue ' + item)} in a basket. How many ${item} are in all?`,
        hint: 'Both parts are known. Combine the two parts in the number bond to find the whole.',
        inputKind: 'number',
        placeholder: item,
        expectedDisplay: String(sol.answer),
        checkAnswer: (raw) => {
          const n = parseStrictWhole(raw);
          if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
          const fb = getStoryBondFeedback(String(n), sol);
          return { ok: fb.ok, feedback: fb.message };
        },
      };
    }

    if (sub === 1) {
      const whole = randInt(rng, 10, 18);
      const a = randInt(rng, 3, whole - 3);
      const sol = solveStoryBond('take-apart', whole, a, null);
      return {
        id: `g1u2-${idx}`,
        unitLabel: 'Grade 1 · Unit 2 · Story Problems',
        standard: '1.OA.A.1',
        prompt: `${whole} ${item} are on a table. ${name} puts ${a} ${item} in a bag. How many ${item} are left on the table?`,
        hint: `The whole is ${whole} and one part is ${a}. Subtract or count on to find the leftover part.`,
        inputKind: 'number',
        placeholder: item,
        expectedDisplay: String(sol.answer),
        checkAnswer: (raw) => {
          const n = parseStrictWhole(raw);
          if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
          const fb = getStoryBondFeedback(String(n), sol);
          return { ok: fb.ok, feedback: fb.message };
        },
      };
    }

    const whole = randInt(rng, 11, 19);
    const a = randInt(rng, 4, whole - 3);
    const sol = solveStoryBond('unknown-addend', whole, a, null);
    return {
      id: `g1u2-${idx}`,
      unitLabel: 'Grade 1 · Unit 2 · Unknown Addend',
      standard: '1.OA.B.4',
      prompt: `${name} has ${a} ${item} and needs ${whole} ${item} in all. How many more ${item} does ${name} need? (${a} + ? = ${whole})`,
      hint: `Count on from ${a} up to ${whole}, or subtract ${whole} − ${a}.`,
      inputKind: 'number',
      placeholder: 'Missing part',
      expectedDisplay: String(sol.answer),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
        const fb = getStoryBondFeedback(String(n), sol);
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  if (mode === 1) {
    const a = randInt(rng, 2, 8);
    const b = 10 - a;
    const c = randInt(rng, 2, 8);
    const sol = solveStoryBond('three-addends', null, a, b, c);
    return {
      id: `g1u2-${idx}`,
      unitLabel: 'Grade 1 · Unit 2 · Three Addends',
      standard: '1.OA.A.2',
      prompt: `Add three numbers: ${a} + ${b} + ${c} = ?`,
      hint: 'Look for two numbers that make 10 first, then add the third number.',
      inputKind: 'number',
      placeholder: 'Sum',
      expectedDisplay: String(sol.answer),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
        const fb = getStoryBondFeedback(String(n), sol);
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  if (mode === 2) {
    const isSingleLeft = rng() < 0.35;
    const makeTrue = rng() < 0.5;
    const leftA = isSingleLeft ? randInt(rng, 6, 14) : randInt(rng, 2, 9);
    const leftB = isSingleLeft ? 0 : randInt(rng, 2, 9);
    const leftTotal = leftA + leftB;
    const rightA = randInt(rng, 1, leftTotal - 1);
    const rightB = makeTrue
      ? leftTotal - rightA
      : Math.max(1, leftTotal - rightA + (rng() < 0.5 ? 1 : -1));
    const ev = evaluateBalanceEquation(leftA, '+', leftB, rightA, '+', rightB, {
      singleLeft: isSingleLeft,
    });
    const expected = ev.isTrue ? 'True' : 'False';

    return {
      id: `g1u2-${idx}`,
      unitLabel: 'Grade 1 · Unit 2 · Equal Sign Meaning',
      standard: '1.OA.D.7',
      prompt: `Is this equation True or False? ${ev.equationText}`,
      hint: 'Find the total on the left side and the total on the right side separately, then check if they match.',
      inputKind: 'choice',
      choices: ['True', 'False'],
      expectedDisplay: expected,
      checkAnswer: (raw) => {
        const fb = getBalanceEqFeedback(raw, ev);
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  const targetTotal = randInt(rng, 10, 18);
  const leftA = randInt(rng, 2, targetTotal - 2);
  const leftB = targetTotal - leftA;
  const rightA = randInt(rng, 2, targetTotal - 2);
  const missing = solveMissingBalanceNumber(leftA, '+', leftB, rightA, '+', 0, 'right', 'B');

  return {
    id: `g1u2-${idx}`,
    unitLabel: 'Grade 1 · Unit 2 · Unknown in Equation',
    standard: '1.OA.D.8',
    prompt: `Find the missing number to balance both sides: ${missing.questionEquationText}`,
    hint: 'Find the total of the complete side first, then find what makes the other side equal that same total.',
    inputKind: 'number',
    placeholder: 'Missing',
    expectedDisplay: String(missing.answer),
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
      const fb = getBalanceEqFeedback(String(n), missing);
      return { ok: fb.ok, feedback: fb.message };
    },
  };
}

export function buildG1Unit3(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;

  if (mode === 0) {
    const a = randInt(rng, 4, 9);
    const b = randInt(rng, Math.max(3, 11 - a), Math.min(9, 20 - a));
    const sol = solveG1Within20('add', a, b);
    const standard = a < b ? '1.OA.B.3' : '1.OA.C.6';
    return {
      id: `g1u3-${idx}`,
      unitLabel: 'Grade 1 · Unit 3 · Make a 10 Within 20',
      standard,
      prompt: `Use Make-a-10 on a double 10-frame to add: ${a} + ${b} = ?`,
      hint: 'Fill the first 10-frame up to 10, then add the remaining counters in the second frame.',
      inputKind: 'number',
      placeholder: 'Sum',
      expectedDisplay: String(sol.answer),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
        const fb = getG1Within20Feedback(String(n), sol);
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  if (mode === 1) {
    const a = randInt(rng, 11, 19);
    const b = randInt(rng, Math.max(2, a - 10 + 1), 9);
    const sol = solveG1Within20('sub', a, b);
    return {
      id: `g1u3-${idx}`,
      unitLabel: 'Grade 1 · Unit 3 · Subtract Within 20',
      standard: '1.OA.C.6',
      prompt: `Subtract within 20 by getting back to 10: ${a} − ${b} = ?`,
      hint: `Step back from ${a} to 10 first, then subtract the rest from 10.`,
      inputKind: 'number',
      placeholder: 'Difference',
      expectedDisplay: String(sol.answer),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
        const fb = getG1Within20Feedback(String(n), sol);
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  const a = randInt(rng, 4, 9);
  let whole = randInt(rng, 11, 18);
  if (whole - a === 10) {
    whole = whole < 18 ? whole + 1 : whole - 1;
  }
  const sol = solveG1Within20('missing-addend', a, whole);
  return {
    id: `g1u3-${idx}`,
    unitLabel: 'Grade 1 · Unit 3 · Think Addition Within 20',
    standard: '1.OA.C.6',
    prompt: `Think addition within 20: ${a} + ? = ${whole}`,
    hint: `Jump from ${a} up to 10 first, then count on to ${whole}.`,
    inputKind: 'number',
    placeholder: 'Missing addend',
    expectedDisplay: String(sol.answer),
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
      const fb = getG1Within20Feedback(String(n), sol);
      return { ok: fb.ok, feedback: fb.message };
    },
  };
}

export function buildG1Unit4(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;

  if (mode === 0) {
    const t = randInt(rng, 1, 9);
    const o = idx % 6 === 0 ? 0 : randInt(rng, 1, 9);
    const value = t * 10 + o;
    const dec = decomposeTwoDigit(value);
    const sub = Math.floor(idx / 3) % 3;

    if (sub === 0) {
      return {
        id: `g1u4-${idx}`,
        unitLabel: 'Grade 1 · Unit 4 · Tens & Ones',
        standard: '1.NBT.B.2',
        prompt: `What 2-digit number is made of ${dec.unitForm}?`,
        hint: 'Write the number of tens first, then write the number of ones (use 0 if there are zero ones).',
        inputKind: 'number',
        placeholder: '2-digit number',
        expectedDisplay: String(value),
        checkAnswer: (raw) => {
          const n = parseStrictWhole(raw);
          if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
          const fb = getTensOnesFeedback(String(n), value, 'value');
          if (!fb.ok && value === 10 && fb.message.includes('10')) {
            return {
              ok: false,
              feedback: 'Write the tens digit first, followed by the ones digit.',
            };
          }
          return { ok: fb.ok, feedback: fb.message };
        },
      };
    }

    const askTens = sub === 1;
    const expected = askTens ? dec.tens : dec.ones;
    return {
      id: `g1u4-${idx}`,
      unitLabel: 'Grade 1 · Unit 4 · Place Value Digits',
      standard: '1.NBT.B.2',
      prompt: askTens
        ? `How many tens are in ${value}?`
        : `How many ones are in ${value}?`,
      hint: askTens
        ? 'Look at the tens place on the left to count how many bundles of 10.'
        : 'Look at the ones place on the right to count the leftover single ones.',
      inputKind: 'number',
      placeholder: askTens ? 'Tens' : 'Ones',
      expectedDisplay: String(expected),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
        const fb = getTensOnesFeedback(String(n), expected, askTens ? 'tens' : 'ones');
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  if (mode === 1) {
    const move = pick(rng, ['+1', '-1', '+10', '-10'] as const satisfies readonly Chart120Move[]);
    const minStart = move === '-10' ? 11 : move === '-1' ? 2 : 1;
    const maxStart = move === '+10' ? 110 : move === '+1' ? 119 : 120;
    const from = randInt(rng, minStart, maxStart);
    const neighbor = getChart120Neighbor(from, move);
    const expected = neighbor.to ?? from;
    const isByTen = move === '+10' || move === '-10';
    const chartHint =
      move === '+10'
        ? 'Look at the chart: Moving down 1 row adds 1 to the tens digit while keeping the ones digit the same.'
        : move === '-10'
          ? 'Look at the chart: Moving up 1 row subtracts 1 from the tens digit while keeping the ones digit the same.'
          : move === '+1'
            ? neighbor.crossedTen
              ? 'At the end of the row, moving forward 1 wraps down to the start of the next row.'
              : 'Count 1 square to the right along the same row.'
            : neighbor.crossedTen
              ? 'At the start of the row, moving backward 1 wraps up to the end of the previous row.'
              : 'Count 1 square to the left along the same row.';

    return {
      id: `g1u4-${idx}`,
      unitLabel: 'Grade 1 · Unit 4 · 120-Chart Patterns',
      standard: '1.NBT.A.1',
      prompt: `On the 120-chart, start at ${from} and move ${move}. What number do you land on?`,
      hint: chartHint,
      inputKind: 'number',
      placeholder: 'Landing number',
      expectedDisplay: String(expected),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
        if (n === expected) {
          return { ok: true, feedback: `Spot on! Moving ${move} from ${from} lands on ${expected}.` };
        }
        const delta = move === '+1' ? 1 : move === '-1' ? -1 : move === '+10' ? 10 : -10;
        if (n === from - delta) {
          return {
            ok: false,
            feedback: `Check the sign in ${move}! You moved in the opposite direction from ${from}.`,
          };
        }
        if (isByTen && (n === from + 1 || n === from - 1)) {
          return {
            ok: false,
            feedback:
              move === '+10'
                ? 'Moving down 1 row changes the tens place, not just the ones digit!'
                : 'Moving up 1 row changes the tens place, not just the ones digit!',
          };
        }
        if (Math.abs(n - expected) === 1) {
          return {
            ok: false,
            feedback: 'So close — off by 1! Recount your step on the chart.',
          };
        }
        return {
          ok: false,
          feedback: isByTen
            ? `Keep the ones digit the same and ${move === '+10' ? 'add 1 to' : 'subtract 1 from'} the tens place of ${from}.`
            : `Count 1 step ${delta > 0 ? 'forward' : 'backward'} from ${from}.`,
        };
      },
    };
  }

  const a = randInt(rng, 12, 98);
  let b = randInt(rng, 12, 98);
  if (rng() < 0.25) {
    const t = Math.floor(a / 10);
    const o = a % 10;
    if (t !== o && o > 0) b = o * 10 + t;
  } else if (rng() < 0.15) {
    b = a;
  }
  const cmp = compareTwoDigit(a, b);

  return {
    id: `g1u4-${idx}`,
    unitLabel: 'Grade 1 · Unit 4 · Compare Two-Digit Numbers',
    standard: '1.NBT.B.3',
    prompt: `Compare the two-digit numbers: ${a} ___ ${b}`,
    hint: 'Compare the tens digit first. If the tens are equal, compare the ones digit.',
    inputKind: 'choice',
    choices: ['<', '=', '>'],
    expectedDisplay: cmp.symbol,
    checkAnswer: (raw) => {
      const sym = raw.trim() as CompareSymbol;
      if (sym !== '<' && sym !== '=' && sym !== '>') {
        return { ok: false, feedback: 'Choose <, =, or >.' };
      }
      const fb = getCompare99Feedback(sym, a, b);
      if (fb.ok) return { ok: true, feedback: fb.message };
      if (!fb.message.includes('=') || !fb.message.includes('<') || !fb.message.includes('>')) {
        return {
          ok: false,
          feedback: 'Compare the tens digit first, then the ones digit (choose <, =, or >).',
        };
      }
      return { ok: false, feedback: fb.message };
    },
  };
}

export function buildG1Unit5(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;

  if (mode === 0) {
    const useMult10 = Math.floor(idx / 3) % 3 === 0;
    if (useMult10) {
      const a = randInt(rng, 12, 68);
      const maxTens = Math.floor((100 - a) / 10);
      const b = randInt(rng, 1, Math.max(1, maxTens)) * 10;
      const sol = solveAddingWithin100('add-multiple-10', a, b);
      return {
        id: `g1u5-${idx}`,
        unitLabel: 'Grade 1 · Unit 5 · Add Multiples of 10',
        standard: '1.NBT.C.4',
        prompt: `Add within 100: ${a} + ${b} = ?`,
        hint: 'Add the tens rods together; the ones digit stays the same.',
        inputKind: 'number',
        placeholder: 'Sum',
        expectedDisplay: String(sol.answer),
        checkAnswer: (raw) => {
          const n = parseStrictWhole(raw);
          if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
          const fb = getAddingWithin100Feedback(String(n), sol);
          return { ok: fb.ok, feedback: fb.message };
        },
      };
    }

    const makeNewTen = Math.floor(idx / 3) % 3 === 1;
    let a: number;
    let b: number;
    if (makeNewTen) {
      const aTens = randInt(rng, 1, 8);
      const aOnes = randInt(rng, 2, 9);
      a = aTens * 10 + aOnes;
      b = randInt(rng, 10 - aOnes, Math.min(9, 100 - a));
    } else {
      a = randInt(rng, 15, 89);
      b = randInt(rng, 1, Math.min(9, 100 - a));
    }
    const sol = solveAddingWithin100('add-within-100', a, b);
    return {
      id: `g1u5-${idx}`,
      unitLabel: 'Grade 1 · Unit 5 · Make a New Ten Within 100',
      standard: '1.NBT.C.4',
      prompt: `Add within 100: ${a} + ${b} = ?`,
      hint: 'Add the ones first. If you have 10 or more ones, bundle 10 ones into 1 new ten, then count all tens and ones.',
      inputKind: 'number',
      placeholder: 'Sum',
      expectedDisplay: String(sol.answer),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
        const fb = getAddingWithin100Feedback(String(n), sol);
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  if (mode === 1) {
    const isLess = Math.floor(idx / 3) % 2 === 1;
    const a = isLess ? randInt(rng, 15, 96) : randInt(rng, 12, 89);
    const b = isLess ? -10 : 10;
    const sol = solveAddingWithin100('ten-more-less', a, b);
    return {
      id: `g1u5-${idx}`,
      unitLabel: 'Grade 1 · Unit 5 · 10 More / 10 Less',
      standard: '1.NBT.C.5',
      prompt: isLess ? `What number is 10 less than ${a}?` : `What number is 10 more than ${a}?`,
      hint: isLess
        ? 'Subtract 1 from the tens digit and keep the ones digit the same.'
        : 'Add 1 to the tens digit and keep the ones digit the same.',
      inputKind: 'number',
      placeholder: 'Number',
      expectedDisplay: String(sol.answer),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
        const fb = getAddingWithin100Feedback(String(n), sol);
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  const aTens = randInt(rng, 4, 9);
  const bTens = randInt(rng, 1, aTens - 1);
  const a = aTens * 10;
  const b = bTens * 10;
  const sol = solveAddingWithin100('sub-multiple-10', a, b);
  return {
    id: `g1u5-${idx}`,
    unitLabel: 'Grade 1 · Unit 5 · Subtract Multiples of 10',
    standard: '1.NBT.C.6',
    prompt: `Subtract tens: ${a} − ${b} = ?`,
    hint: `Think in tens: take ${bTens} ${bTens === 1 ? 'ten' : 'tens'} away from ${aTens} tens.`,
    inputKind: 'number',
    placeholder: 'Difference',
    expectedDisplay: String(sol.answer),
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
      const fb = getAddingWithin100Feedback(String(n), sol);
      return { ok: fb.ok, feedback: fb.message };
    },
  };
}

const G1_ORDER_POOLS: ReadonlyArray<readonly [string, string, string]> = [
  ['Chalk', 'Stick', 'Brush'],
  ['Yarn', 'Straw', 'String'],
  ['Fork', 'Spoon', 'Straw'],
  ['Rock', 'Leaf', 'Twig'],
  ['Clip', 'Stick', 'Brush'],
];

const G1_CUBE_OBJECTS = [
  'Paperclip Chain',
  'Wax Crayon',
  'Craft Stick',
  'Marker',
  'Pencil',
  'Paintbrush',
  'Bookmark',
] as const;

export function buildG1Unit6(rng: () => number, idx: number): ExitTicketQuestion {
  if (idx % 2 === 0) {
    const pool = pick(rng, G1_ORDER_POOLS);
    const direction: LengthOrderDirection =
      Math.floor(idx / 2) % 2 === 0 ? 'shortest-to-longest' : 'longest-to-shortest';
    const lenA = randInt(rng, 2, 4);
    const lenB = randInt(rng, lenA + 2, 8);
    const lenC = randInt(rng, lenB + 2, 12);
    const items: LengthOrderItem[] = [
      { id: pool[0].toLowerCase(), label: pool[0], lengthCubes: lenA },
      { id: pool[1].toLowerCase(), label: pool[1], lengthCubes: lenB },
      { id: pool[2].toLowerCase(), label: pool[2], lengthCubes: lenC },
    ];
    // Shuffle presentation order deterministically
    if (rng() < 0.5) [items[0], items[1]] = [items[1], items[0]];
    if (rng() < 0.5) [items[1], items[2]] = [items[2], items[1]];

    const sorted = sortLengths(items, direction);
    const [o0, o1, o2] = sorted.ordered.map((it) => it.label);
    const expected = `${o0}, ${o1}, ${o2}`;
    const reversed = `${o2}, ${o1}, ${o0}`;
    const swapFirstTwo = `${o1}, ${o0}, ${o2}`;
    const swapLastTwo = `${o0}, ${o2}, ${o1}`;
    const choices = [expected, reversed, swapFirstTwo, swapLastTwo];
    if (rng() < 0.5) [choices[0], choices[1]] = [choices[1], choices[0]];
    if (rng() < 0.5) [choices[2], choices[3]] = [choices[3], choices[2]];

    const dirText =
      direction === 'shortest-to-longest' ? 'shortest to longest' : 'longest to shortest';
    const listText = items.map((i) => `${i.label} (${formatCubesWord(i.lengthCubes)})`).join(', ');

    return {
      id: `g1u6-${idx}`,
      unitLabel: 'Grade 1 · Unit 6 · Order Three Objects',
      standard: '1.MD.A.1',
      prompt: `Order these three objects from ${dirText}: ${listText}.`,
      hint: 'Line up all three objects at the same start mark and compare their cube counts from end to end.',
      inputKind: 'choice',
      choices,
      expectedDisplay: expected,
      checkAnswer: (raw) => {
        const trimmed = raw.trim();
        if (trimmed === expected) {
          return {
            ok: true,
            feedback: `Correct! From ${dirText}, the order is ${expected}.`,
          };
        }
        if (trimmed === reversed) {
          return {
            ok: false,
            feedback: `That order is reversed! Double-check whether the prompt asks for shortest to longest or longest to shortest.`,
          };
        }
        return {
          ok: false,
          feedback: `Compare the cube lengths carefully and list all three from ${dirText}.`,
        };
      },
    };
  }

  const obj = pick(rng, G1_CUBE_OBJECTS);
  const oddLength = pick(rng, [3, 5, 7, 9, 11, 13] as const);
  const firstPart = randInt(rng, 1, oddLength - 1);
  const secondPart = oddLength - firstPart;

  return {
    id: `g1u6-${idx}`,
    unitLabel: 'Grade 1 · Unit 6 · Measure With Unit Cubes',
    standard: '1.MD.A.2',
    prompt: `You lay ${formatCubesWord(firstPart)} and then ${formatCubesWord(secondPart)} more end-to-end along ${articlePhrase(obj.toLowerCase())} with no gaps or overlaps. How many unit cubes long is the ${obj.toLowerCase()}?`,
    hint: 'Count every same-size unit cube placed end-to-end from start to finish.',
    inputKind: 'number',
    placeholder: 'Cubes',
    expectedDisplay: String(oddLength),
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
      const fb = getCubeMeasureFeedback(String(n), oddLength, 'aligned');
      return { ok: fb.ok, feedback: fb.message };
    },
  };
}

export function buildG1Unit7(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;

  if (mode === 0) {
    const hour = randInt(rng, 1, 12);
    const minute: 0 | 30 = rng() < 0.5 ? 0 : 30;
    const expected = formatG1Time(hour, minute);
    const nextHour = (hour % 12) + 1;
    const prompt =
      minute === 0
        ? `See the clock. It has its short hour hand pointing at ${hour} and its long minute hand pointing straight up at 12. What time is shown (h:mm)?`
        : `See the clock. It has its short hour hand halfway between ${hour} and ${nextHour} and its long minute hand pointing straight down at 6. What time is shown (h:mm)?`;

    return {
      id: `g1u7-${idx}`,
      unitLabel: 'Grade 1 · Unit 7 · Tell Time to Hour & Half-Hour',
      standard: '1.MD.B.3',
      prompt,
      hint: 'Read the short hand for the hour, then check if the long minute hand points to 12 (:00) or 6 (:30).',
      inputKind: 'time',
      placeholder: 'h:mm',
      expectedDisplay: expected,
      checkAnswer: (raw) => {
        const fb = getG1TimeFeedback(raw, hour, minute);
        if (!fb.ok && fb.kind === 'format') {
          const example = expected === '3:00' || expected === '7:30' ? '4:00 or 8:30' : '3:00 or 7:30';
          return {
            ok: false,
            feedback: `Write the time as h:mm (for example, ${example}).`,
          };
        }
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  if (mode === 1) {
    const parts: 2 | 4 = Math.floor(idx / 3) % 2 === 0 ? 2 : 4;
    const shapeWord = pick(rng, ['circle', 'rectangle', 'square'] as const);
    const expected = parts === 2 ? 'Halves' : 'Fourths';

    return {
      id: `g1u7-${idx}`,
      unitLabel: 'Grade 1 · Unit 7 · Halves & Fourths',
      standard: '1.G.A.3',
      prompt: `${articlePhrase(shapeWord, true)} is partitioned into ${parts} equal shares. What are these equal shares called?`,
      hint: 'Count how many equal shares make the whole shape.',
      inputKind: 'choice',
      choices: ['Halves', 'Fourths'],
      expectedDisplay: expected,
      checkAnswer: (raw) => {
        const trimmed = raw.trim();
        if (trimmed !== 'Halves' && trimmed !== 'Fourths') {
          return { ok: false, feedback: 'Choose Halves or Fourths.' };
        }
        const fb = getG1SharesFeedback(trimmed, parts, 1);
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  const sub = Math.floor(idx / 3) % 3;
  if (sub === 0) {
    const distinct2D = G1_SHAPES_2D.filter((s) => s.id !== 'rectangle');
    const target = pick(rng, distinct2D);
    const others = distinct2D.filter((s) => s.id !== target.id).slice(0, 3);
    const choices = [target.name, ...others.map((o) => o.name)];
    if (rng() < 0.5) [choices[0], choices[1]] = [choices[1], choices[0]];

    return {
      id: `g1u7-${idx}`,
      unitLabel: 'Grade 1 · Unit 7 · 2D Shape Attributes',
      standard: '1.G.A.1',
      prompt: `Which shape is a closed flat figure with ${target.definingAttributes.slice(1).join(' and ').toLowerCase()}?`,
      hint: 'Use defining attributes (straight sides, curved edges, and corners), not color or size.',
      inputKind: 'choice',
      choices,
      expectedDisplay: target.name,
      checkAnswer: (raw) => {
        const trimmed = raw.trim();
        if (trimmed === target.name) {
          return {
            ok: true,
            feedback: `Correct! ${articlePhrase(target.name, true)} has ${target.definingAttributes.slice(1).join(' and ').toLowerCase()}.`,
          };
        }
        return {
          ok: false,
          feedback: 'Count the straight sides, curved edges, and corners carefully to match the defining attributes.',
        };
      },
    };
  }

  if (sub === 1) {
    const comp = pick(rng, G1_COMPOSITE_SHAPES);
    const choices = ['Circle', 'Rectangle', 'Trapezoid', 'Triangle'];
    const pieceWord = comp.pieceShape.replace('-', ' ');
    return {
      id: `g1u7-${idx}`,
      unitLabel: 'Grade 1 · Unit 7 · Composite Shapes',
      standard: '1.G.A.2',
      prompt: `Build a shape. Which shape can you compose by joining ${comp.pieceCount} equal ${pieceWord}s edge-to-edge?`,
      hint: 'Picture placing the smaller pieces edge-to-edge without gaps to see the new larger shape.',
      inputKind: 'choice',
      choices,
      expectedDisplay: comp.targetName,
      checkAnswer: (raw) => {
        const trimmed = raw.trim();
        if (trimmed === comp.targetName) {
          return { ok: true, feedback: `Yes! ${comp.description}` };
        }
        return {
          ok: false,
          feedback: 'Imagine fitting the smaller pieces together edge-to-edge and check the outline of the new whole shape.',
        };
      },
    };
  }

  const target3D = pick(rng, G1_SHAPES_3D);
  const others3D = G1_SHAPES_3D.filter((s) => s.id !== target3D.id).slice(0, 3);
  const choices3D = [target3D.name, ...others3D.map((o) => o.name)];
  if (rng() < 0.5) [choices3D[0], choices3D[1]] = [choices3D[1], choices3D[0]];

  return {
    id: `g1u7-${idx}`,
    unitLabel: 'Grade 1 · Unit 7 · 3D Shape Attributes',
    standard: '1.G.A.1',
    prompt: `Which shape is a solid 3D figure with ${target3D.definingAttributes[0].toLowerCase()}?`,
    hint: 'Count the flat faces and check whether the solid has curved surfaces.',
    inputKind: 'choice',
    choices: choices3D,
    expectedDisplay: target3D.name,
    checkAnswer: (raw) => {
      const trimmed = raw.trim();
      if (trimmed === target3D.name) {
        return {
          ok: true,
          feedback: `Great job! ${articlePhrase(target3D.name, true)} has ${target3D.definingAttributes[0].toLowerCase()}.`,
        };
      }
      return {
        ok: false,
        feedback: 'Check the number and shape of the flat faces on each 3D solid.',
      };
    },
  };
}

export const G1_UNIT_BUILDERS: Record<
  'g1-unit-1' | 'g1-unit-2' | 'g1-unit-3' | 'g1-unit-4' | 'g1-unit-5' | 'g1-unit-6' | 'g1-unit-7',
  (rng: () => number, idx: number) => ExitTicketQuestion
> = {
  'g1-unit-1': buildG1Unit1,
  'g1-unit-2': buildG1Unit2,
  'g1-unit-3': buildG1Unit3,
  'g1-unit-4': buildG1Unit4,
  'g1-unit-5': buildG1Unit5,
  'g1-unit-6': buildG1Unit6,
  'g1-unit-7': buildG1Unit7,
};
