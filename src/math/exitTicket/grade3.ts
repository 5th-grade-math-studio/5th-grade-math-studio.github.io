import { fractionsEqual, parseFractionInput } from '../fractions.ts';
import { generateEqualGroupsSprintProblem, getEqualGroupsFeedback } from '../g3EqualGroups.ts';
import { generateScaledGraphSprintItem, getScaledGraphFeedback } from '../g3ScaledGraphs.ts';
import {
  solveCompositeLShape,
  solveDistributiveArea,
  solveTilingArea,
  getCompositeFeedback,
  getDistributiveFeedback,
  getTilingFeedback,
} from '../g3AreaMultiplication.ts';
import {
  getAddSprintFeedback,
  getSubSprintFeedback,
  roundWithin1000,
  solveAddWithin1000,
  solveSubtractWithin1000,
} from '../g3AddSub1000.ts';
import {
  buildDivisionInterpretation,
  buildUnknownFactorProblem,
  getMultiplicationDivisionFeedback,
  SHARE_GROUP_THEME_LIST,
} from '../g3MultiplicationDivision.ts';
import {
  COMPARE_PRESETS as G3_COMPARE_PRESETS,
  compareG3Fractions,
} from '../g3FractionsNumberLine.ts';
import {
  addMinutes,
  analyzeLinePlot,
  checkElapsedMinutesAnswer,
  checkTimeAnswer,
  formatQuarterInches,
  formatTime,
  LINE_PLOT_DATASETS,
  parseQuarterInchInput,
  quarterInchesToMixed,
  type MeasureOp,
  type MeasureUnit,
} from '../g3MeasurementTime.ts';
import {
  compareRectPair,
  RECT_COMPARE_PRESETS,
} from '../g3ShapesPerimeter.ts';
import { withIndefiniteArticle } from '../../utils/grammar.ts';
import type { ExitTicketQuestion, SingleExitTicketTopic } from './types.ts';
import { parseStrictWhole, pick, randInt } from './helpers.ts';

export function buildG3Unit1(rng: () => number, idx: number): ExitTicketQuestion {
  if (idx % 2 === 0) {
    const prob = generateEqualGroupsSprintProblem(rng);
    const prompt =
      prob.questionKind === 'array'
        ? `An array has ${prob.groups} rows with ${prob.size} tiles in each row. How many tiles are there in all?`
        : prob.storyPrompt;
    return {
      id: `g3u1-${idx}`,
      unitLabel: 'Grade 3 · Unit 1A · Equal Groups & Arrays',
      standard: '3.OA.A.1–3',
      prompt,
      hint: `Skip-count by ${prob.size} for ${prob.groups} groups instead of adding ${prob.groups} + ${prob.size}.`,
      inputKind: 'number',
      placeholder: 'Total',
      expectedDisplay: String(prob.product),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number for the total.' };
        const fb = getEqualGroupsFeedback(String(n), prob.groups, prob.size);
        if (fb.kind === 'wrong') {
          return {
            ok: false,
            feedback: `Not quite. Try skip-counting by ${prob.size} for ${prob.groups} equal groups.`,
          };
        }
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  const item = generateScaledGraphSprintItem(rng, undefined, 'picture');
  const scaleLine = item.dataset.categories
    .map((c) => `${c.label}: ${c.iconCount} ${c.iconCount === 1 ? 'symbol' : 'symbols'}`)
    .join(', ');
  const keyText = `Each symbol = ${item.dataset.scale} ${item.dataset.unitWord}.`;
  return {
    id: `g3u1-${idx}`,
    unitLabel: 'Grade 3 · Unit 1B · Scaled Graphs',
    standard: '3.MD.B.3',
    prompt: `Picture graph — ${item.dataset.title} (${keyText} ${scaleLine}). ${item.question.prompt} Use the key. Find the answer.`,
    hint: 'Multiply each symbol count by the value shown in the scale key before answering.',
    inputKind: 'number',
    placeholder: item.dataset.unitWord,
    expectedDisplay: String(item.question.answer),
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: 'Enter a whole number to check your answer.' };
      const fb = getScaledGraphFeedback(String(n), item.question, item.dataset.scale, 'picture');
      if (fb.ok) return { ok: true, feedback: fb.message };
      if (fb.kind === 'unscaled-count') {
        return {
          ok: false,
          feedback: `Watch the scale key! ${n} is the symbol count, not the scaled total. Each symbol is worth ${item.dataset.scale}, so multiply ${n} × ${item.dataset.scale}.`,
        };
      }
      if (fb.kind === 'wrong') {
        return {
          ok: false,
          feedback: `Not quite. Check the scale key (×${item.dataset.scale}) and re-read the counts in the prompt.`,
        };
      }
      return { ok: false, feedback: fb.message };
    },
  };
}

export function buildG3Unit2(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;
  if (mode === 0) {
    const rows = randInt(rng, 2, 9);
    const cols = randInt(rng, 2, 9);
    const sol = solveTilingArea(rows, cols);
    return {
      id: `g3u2-${idx}`,
      unitLabel: 'Grade 3 · Unit 2 · Tiling Area',
      standard: '3.MD.C.5–6',
      prompt: `A rectangle is tiled with ${sol.rows} rows and ${sol.cols} columns of unit squares. What is its area in square units?`,
      hint: `Multiply the number of rows (${sol.rows}) by the number of squares in each row (${sol.cols}).`,
      inputKind: 'number',
      placeholder: 'sq units',
      expectedDisplay: String(sol.area),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number of square units.' };
        const fb = getTilingFeedback(String(n), sol.rows, sol.cols);
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  if (mode === 1) {
    const rows = randInt(rng, 3, 9);
    const cols = randInt(rng, 4, 9);
    const splitCol = randInt(rng, 2, cols - 2);
    const sol = solveDistributiveArea(rows, cols, splitCol);
    return {
      id: `g3u2-${idx}`,
      unitLabel: 'Grade 3 · Unit 2 · Distributive Area',
      standard: '3.MD.C.7c',
      prompt: `Use the distributive property to find ${sol.rows} × ${sol.cols} by splitting ${sol.cols} into ${sol.leftCols} + ${sol.rightCols}: (${sol.rows} × ${sol.leftCols}) + (${sol.rows} × ${sol.rightCols}) = ?`,
      hint: 'Multiply to find each smaller rectangle area first, then add those two areas together.',
      inputKind: 'number',
      placeholder: 'sq units',
      expectedDisplay: String(sol.totalArea),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number for the area.' };
        const fb = getDistributiveFeedback(String(n), sol.rows, sol.cols, sol.splitCol);
        if (fb.ok) return { ok: true, feedback: fb.message };
        if (fb.kind === 'single-part-trap') {
          return {
            ok: false,
            feedback: `${n} is only ONE part of the split! Compute both (${sol.rows} × ${sol.leftCols}) and (${sol.rows} × ${sol.rightCols}), then add them together.`,
          };
        }
        if (fb.kind === 'perimeter-trap') {
          return {
            ok: false,
            feedback: `${n} is the perimeter around the outside edges! Multiply (${sol.rows} × ${sol.leftCols}) and (${sol.rows} × ${sol.rightCols}), then add the two areas.`,
          };
        }
        if (fb.kind === 'addition-trap') {
          return {
            ok: false,
            feedback: `Don't add ${sol.rows} + ${sol.cols}! Multiply (${sol.rows} × ${sol.leftCols}) and (${sol.rows} × ${sol.rightCols}), then add those two products.`,
          };
        }
        return {
          ok: false,
          feedback: `Check both parts: find (${sol.rows} × ${sol.leftCols}) and (${sol.rows} × ${sol.rightCols}), then add those two products together.`,
        };
      },
    };
  }

  const outerRows = randInt(rng, 5, 9);
  const outerCols = randInt(rng, 5, 9);
  const cutRows = randInt(rng, 1, outerRows - 2);
  const cutCols = randInt(rng, 1, outerCols - 2);
  const sol = solveCompositeLShape(outerRows, outerCols, cutRows, cutCols);
  return {
    id: `g3u2-${idx}`,
    unitLabel: 'Grade 3 · Unit 2 · Composite L-Shape',
    standard: '3.MD.C.7d',
    prompt: `An L-shaped patio starts as ${withIndefiniteArticle(String(sol.outerRows))} ${sol.outerRows} × ${sol.outerCols} rectangle with ${withIndefiniteArticle(String(sol.cutRows))} ${sol.cutRows} × ${sol.cutCols} corner cut out. What is the total area in square units?`,
    hint: `Find the outer rectangle area (${sol.outerRows} × ${sol.outerCols}) and subtract the ${sol.cutRows} × ${sol.cutCols} cutout, or split the L-shape into two rectangles.`,
    inputKind: 'number',
    placeholder: 'sq units',
    expectedDisplay: String(sol.totalArea),
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: 'Please enter a whole number for the total L-shape area.' };
      const fb = getCompositeFeedback(String(n), sol);
      return { ok: fb.ok, feedback: fb.message };
    },
  };
}

export function buildG3Unit3(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;
  if (mode === 0) {
    const nearest: 10 | 100 = rng() < 0.5 ? 10 : 100;
    const tens = randInt(rng, 12, 92);
    const ones = pick(rng, [2, 4, 5, 6, 8]);
    const value = tens * 10 + ones;
    const res = roundWithin1000(value, nearest);
    return {
      id: `g3u3-${idx}`,
      unitLabel: 'Grade 3 · Unit 3 · Rounding Within 1,000',
      standard: '3.NBT.A.1',
      prompt: `Round ${res.value} to the nearest ${res.nearest}.`,
      hint: `Look at the ${res.deciderPlaceLabel} digit to decide whether to round down or up (5 or more rounds up!).`,
      inputKind: 'number',
      placeholder: 'rounded #',
      expectedDisplay: String(res.rounded),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Enter a whole number for the rounded answer.' };
        if (n === res.rounded) return { ok: true, feedback: res.explanation };
        const otherPlace: 10 | 100 = res.nearest === 10 ? 100 : 10;
        const otherRes = roundWithin1000(res.value, otherPlace);
        if (n === otherRes.rounded && otherRes.rounded !== res.rounded) {
          return {
            ok: false,
            feedback: `Careful! ${n} rounds ${res.value} to the nearest ${otherPlace}, not the nearest ${res.nearest}.`,
          };
        }
        if (res.isExactMidpoint && n === res.lower) {
          return {
            ok: false,
            feedback: `Watch the midpoint rule! Since the ${res.deciderPlaceLabel} digit is 5, ${res.value} sits right in the middle — round UP!`,
          };
        }
        const opposite = res.direction === 'up' ? res.lower : res.upper;
        if (n === opposite) {
          return {
            ok: false,
            feedback:
              res.direction === 'up'
                ? `Close! Check the ${res.deciderPlaceLabel} digit (${res.deciderDigit}): 5 or more rounds UP to the greater benchmark.`
                : `Close! Check the ${res.deciderPlaceLabel} digit (${res.deciderDigit}): less than 5 rounds DOWN to the lesser benchmark.`,
          };
        }
        return {
          ok: false,
          feedback: `Find which two benchmark multiples sit on either side of ${res.value}, then check the ${res.deciderPlaceLabel} digit.`,
        };
      },
    };
  }

  if (mode === 1) {
    const a = randInt(rng, 145, 689);
    const b = randInt(rng, 115, 999 - a);
    const sol = solveAddWithin1000(a, b);
    return {
      id: `g3u3-${idx}`,
      unitLabel: 'Grade 3 · Unit 3 · Addition Within 1,000',
      standard: '3.NBT.A.2',
      prompt: `Add: ${a} + ${b} = ?`,
      hint: 'Add Ones → Tens → Hundreds from right to left and carry +1 whenever a column totals 10 or more.',
      inputKind: 'number',
      placeholder: 'sum',
      expectedDisplay: String(sol.sum),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Enter a whole number for the sum.' };
        const fb = getAddSprintFeedback(sol, String(n));
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  const hundreds = randInt(rng, 4, 9);
  const a = rng() < 0.25 ? 1000 : hundreds * 100 + (rng() < 0.6 ? 0 : randInt(rng, 1, 7));
  const b = randInt(rng, 125, a - 115);
  const sol = solveSubtractWithin1000(a, b);
  return {
    id: `g3u3-${idx}`,
    unitLabel: 'Grade 3 · Unit 3 · Subtraction Within 1,000',
    standard: '3.NBT.A.2',
    prompt: `Subtract: ${a.toLocaleString('en-US')} − ${b} = ?`,
    hint: 'Start in Ones. When borrowing across a 0, that 0 becomes 10 first and then lends 1 to the right, leaving 9!',
    inputKind: 'number',
    placeholder: 'difference',
    expectedDisplay: String(sol.difference),
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: 'Enter a whole number for the difference.' };
      const fb = getSubSprintFeedback(sol, String(n));
      return { ok: fb.ok, feedback: fb.message };
    },
  };
}

export function buildG3Unit4(rng: () => number, idx: number): ExitTicketQuestion {
  const factorA = randInt(rng, 2, 9);
  const factorB = randInt(rng, 2, 9);
  if (idx % 2 === 0) {
    const missing: 'factorA' | 'factorB' = rng() < 0.5 ? 'factorA' : 'factorB';
    const prob = buildUnknownFactorProblem(factorA, factorB, missing);
    return {
      id: `g3u4-${idx}`,
      unitLabel: 'Grade 3 · Unit 4 · Unknown-Factor Equations',
      standard: '3.OA.B.6',
      prompt: `Find the missing number: ${prob.multiplicationEquation}`,
      hint: 'Think multiplication and skip-count by the known factor until you reach the product.',
      inputKind: 'number',
      placeholder: 'missing #',
      expectedDisplay: String(prob.answer),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
        const fb = getMultiplicationDivisionFeedback({
          userInput: String(n),
          expected: prob.answer,
          product: prob.product,
          knownValue: prob.knownFactor,
          mode: 'unknown-factor',
          isFindingProduct: false,
        });
        if (fb.ok) return { ok: true, feedback: fb.message };
        if (fb.kind === 'multiplied-instead') {
          return {
            ok: false,
            feedback: `Careful! You multiplied ${prob.product} × ${prob.knownFactor} = ${n}. ${prob.product} is already the total product — divide ${prob.product} ÷ ${prob.knownFactor} instead!`,
          };
        }
        if (fb.kind === 'subtracted-instead') {
          return {
            ok: false,
            feedback: `You subtracted ${prob.product} − ${prob.knownFactor} = ${n}. Division splits ${prob.product} into equal groups rather than subtracting ${prob.knownFactor} once.`,
          };
        }
        if (fb.kind === 'added-instead') {
          return {
            ok: false,
            feedback: `You added ${prob.product} + ${prob.knownFactor} = ${n}. ${prob.product} is already the total! Think: ? × ${prob.knownFactor} = ${prob.product}.`,
          };
        }
        if (fb.kind === 'off-by-one') {
          return {
            ok: false,
            feedback: `Very close (off by 1)! Check what number times ${prob.knownFactor} equals ${prob.product}.`,
          };
        }
        return {
          ok: false,
          feedback: `Not quite. Think multiplication: What number times ${prob.knownFactor} equals ${prob.product}?`,
        };
      },
    };
  }

  const kind = rng() < 0.5 ? 'share' : 'group';
  const theme = pick(rng, SHARE_GROUP_THEME_LIST);
  const product = factorA * factorB;
  const interp = buildDivisionInterpretation(product, factorA, kind, theme.id);
  return {
    id: `g3u4-${idx}`,
    unitLabel: 'Grade 3 · Unit 4 · Multiplication & Division Stories',
    standard: '3.OA.A.2–3',
    prompt: interp.questionPrompt,
    hint: `Think multiplication: ${interp.multiplicationLink}.`,
    inputKind: 'number',
    placeholder: kind === 'share' ? theme.plural : theme.containerPlural,
    expectedDisplay: String(interp.quotient),
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
      const fb = getMultiplicationDivisionFeedback({
        userInput: String(n),
        expected: interp.quotient,
        product: interp.product,
        knownValue: interp.divisor,
        mode: kind,
        isFindingProduct: false,
      });
      if (fb.ok) return { ok: true, feedback: fb.message };
      if (fb.kind === 'multiplied-instead') {
        return {
          ok: false,
          feedback: `Careful! You multiplied ${interp.product} × ${interp.divisor} = ${n}. ${interp.product} is already the total — divide ${interp.product} ÷ ${interp.divisor} instead!`,
        };
      }
      if (fb.kind === 'subtracted-instead') {
        return {
          ok: false,
          feedback: `You subtracted ${interp.product} − ${interp.divisor} = ${n}. Division splits ${interp.product} into equal groups rather than subtracting ${interp.divisor} once.`,
        };
      }
      if (fb.kind === 'added-instead') {
        return {
          ok: false,
          feedback: `You added ${interp.product} + ${interp.divisor} = ${n}. ${interp.product} is already the total! Think: ? × ${interp.divisor} = ${interp.product}.`,
        };
      }
      if (fb.kind === 'group-confusion') {
        return { ok: false, feedback: fb.message };
      }
      if (fb.kind === 'off-by-one') {
        return {
          ok: false,
          feedback: `Very close (off by 1)! Check what number times ${interp.divisor} equals ${interp.product}.`,
        };
      }
      return {
        ok: false,
        feedback: `Not quite. Think multiplication: What number times ${interp.divisor} equals ${interp.product}?`,
      };
    },
  };
}

export function buildG3Unit5(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;
  if (mode === 0) {
    const den = pick(rng, [2, 3, 4, 6, 8]);
    const maxWhole: 1 | 2 = rng() < 0.6 ? 1 : 2;
    const num = randInt(rng, 1, maxWhole * den);
    const expectedDisplay = `${num}/${den}`;
    const jumpWord = num === 1 ? 'jump' : 'jumps';
    const variant = Math.floor(idx / 3) % 4;
    const prompt =
      variant === 0
        ? `A number line from 0 to ${maxWhole} is split into ${den} equal parts per whole. Starting at 0, you make ${num} ${jumpWord} of 1/${den}. What fraction do you land on?`
        : variant === 1
          ? `Mark 0 to ${maxWhole} into ${den} equal parts per whole on a number line. From 0, make ${num} ${jumpWord} of 1/${den}. Where do you land?`
          : variant === 2
            ? `Split each whole from 0 to ${maxWhole} into ${den} equal spaces on a number line. Hop ${num} ${jumpWord} of 1/${den} starting at 0. What fraction is at that tick?`
            : `On a number line from 0 to ${maxWhole}, each whole has ${den} equal parts. Take ${num} ${jumpWord} of 1/${den} starting from 0. Which fraction marks that spot?`;
    return {
      id: `g3u5-${idx}`,
      unitLabel: 'Grade 3 · Unit 5 · Fractions on a Number Line',
      standard: '3.NF.A.2',
      prompt,
      hint: 'Start at 0 and count each equal space between whole numbers for the denominator, then count the unit jumps to write the numerator.',
      inputKind: 'fraction',
      placeholder: 'a/b',
      expectedDisplay,
      checkAnswer: (raw) => {
        const parsed = parseFractionInput(raw);
        if (!parsed || parsed.den <= 0 || parsed.num < 0) {
          return { ok: false, feedback: 'Enter a fraction like a/b.' };
        }
        if (fractionsEqual(parsed, { num, den })) {
          return {
            ok: true,
            feedback: `Spot on! ${num} ${num === 1 ? 'jump' : 'jumps'} of 1/${den} lands at ${expectedDisplay}.`,
          };
        }
        if (num !== den && parsed.num === den && parsed.den === num) {
          return {
            ok: false,
            feedback: `You swapped numerator and denominator! Put the jump count on top and the equal parts per whole (${den}) on the bottom.`,
          };
        }
        return {
          ok: false,
          feedback: `Count ${num} equal unit jumps starting from 0 with ${den} equal spaces per whole.`,
        };
      },
    };
  }

  if (mode === 1) {
    const baseDen = pick(rng, [2, 3, 4]);
    const baseNum = randInt(rng, 1, baseDen - 1);
    const factor = pick(rng, [2, 3]);
    const targetDen = baseDen * factor;
    const expectedNum = baseNum * factor;
    return {
      id: `g3u5-${idx}`,
      unitLabel: 'Grade 3 · Unit 5 · Equivalent Fractions',
      standard: '3.NF.A.3',
      prompt: `Complete the equivalent fraction: ${baseNum}/${baseDen} = ?/${targetDen}. Enter the missing numerator.`,
      hint: 'Multiply the numerator by the exact same scale factor that turns the first denominator into the second denominator.',
      inputKind: 'number',
      placeholder: 'numerator',
      expectedDisplay: String(expectedNum),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Enter a whole number for the missing numerator.' };
        if (n === expectedNum) {
          return {
            ok: true,
            feedback: `Equivalent! ${baseNum}/${baseDen} = ${expectedNum}/${targetDen}.`,
          };
        }
        if (n === baseNum + (targetDen - baseDen)) {
          return {
            ok: false,
            feedback: `Watch out for the additive trap! Don't add ${targetDen - baseDen} to the numerator — multiply both top and bottom by the same factor.`,
          };
        }
        return {
          ok: false,
          feedback: 'Not quite. Multiply the numerator by the same factor that turns the first denominator into the target denominator.',
        };
      },
    };
  }

  const preset = pick(rng, G3_COMPARE_PRESETS);
  const flip = rng() < 0.5;
  const fracA = flip ? preset.b : preset.a;
  const fracB = flip ? preset.a : preset.b;
  const summary = compareG3Fractions(fracA, fracB);
  return {
    id: `g3u5-${idx}`,
    unitLabel: 'Grade 3 · Unit 5 · Compare Fractions',
    standard: '3.NF.A.3d',
    prompt: `Compare: ${fracA.num}/${fracA.den} ___ ${fracB.num}/${fracB.den}`,
    hint: 'Compare piece count when denominators match, or piece size when numerators match (fewer parts per whole means larger pieces).',
    inputKind: 'choice',
    choices: ['<', '=', '>'],
    expectedDisplay: summary.symbol,
    checkAnswer: (raw) => {
      const guess = raw.trim();
      if (guess !== '<' && guess !== '=' && guess !== '>') {
        return { ok: false, feedback: 'Choose less than, equal to, or greater than.' };
      }
      if (guess === summary.symbol) {
        return { ok: true, feedback: `Correct! ${summary.explanation}` };
      }
      if (fracA.num === fracB.num && fracA.den !== fracB.den) {
        return {
          ok: false,
          feedback:
            'Watch out for the denominator trap! A larger denominator cuts the whole into more, smaller pieces — compare the piece sizes carefully.',
        };
      }
      return {
        ok: false,
        feedback: 'Compare both fractions on a 0 to 1 strip: same denominator compares piece count; same numerator compares piece size.',
      };
    },
  };
}

export function buildG3Unit6(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;
  if (mode === 0) {
    if (rng() < 0.5) {
      const startHour = randInt(rng, 1, 12);
      const startMinute = randInt(rng, 1, 11) * 5;
      const elapsedMinutes = randInt(rng, 3, 15) * 5;
      const end = addMinutes(startHour, startMinute, elapsedMinutes);
      const expectedStr = formatTime(end.hour, end.minute);
      return {
        id: `g3u6-${idx}`,
        unitLabel: 'Grade 3 · Unit 6 · Elapsed Time',
        standard: '3.MD.A.1',
        prompt: `Start at ${formatTime(startHour, startMinute)} and add ${elapsedMinutes} minutes. What time does it end? (h:mm)`,
        hint: 'Jump to the next whole hour mark (60 minutes = 1 hour), then add the remaining minutes.',
        inputKind: 'time',
        placeholder: 'h:mm',
        expectedDisplay: expectedStr,
        checkAnswer: (raw) => {
          const m = raw.trim().match(/^(\d{1,2})\s*:\s*(\d{2})$/);
          if (!m) {
            return {
              ok: false,
              feedback:
                expectedStr === '4:15'
                  ? 'Enter the time as h:mm (for example, 5:20).'
                  : 'Enter the time as h:mm (for example, 4:15).',
            };
          }
          const res = checkTimeAnswer(end, m[1], m[2], {
            start: { hour: startHour, minute: startMinute },
            elapsedMinutes,
          });
          return { ok: res.ok, feedback: res.message };
        },
      };
    }

    const startHour = randInt(rng, 1, 11);
    const startMinute = randInt(rng, 2, 10) * 5;
    const elapsedMinutes = randInt(rng, 4, 15) * 5;
    const end = addMinutes(startHour, startMinute, elapsedMinutes);
    return {
      id: `g3u6-${idx}`,
      unitLabel: 'Grade 3 · Unit 6 · Elapsed Time',
      standard: '3.MD.A.1',
      prompt: `From ${formatTime(startHour, startMinute)} to ${formatTime(end.hour, end.minute)}, how many minutes passed?`,
      hint: 'Jump forward to the next whole hour mark (60 minutes = 1 hour), then add the remaining minutes.',
      inputKind: 'number',
      placeholder: 'minutes',
      expectedDisplay: String(elapsedMinutes),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Enter a whole number of minutes.' };
        const res = checkElapsedMinutesAnswer(
          { hour: startHour, minute: startMinute },
          end,
          elapsedMinutes,
          String(n)
        );
        if (res.ok) return { ok: true, feedback: res.message };
        if (res.kind === 'misconception') {
          if (res.message.includes('base-100')) {
            return {
              ok: false,
              feedback:
                'Watch out! Treating times like ordinary base-100 numbers fails because 1 hour = 60 minutes, not 100. Jump to the next hour mark first!',
            };
          }
          return {
            ok: false,
            feedback:
              'Careful with the minutes! Do not subtract minutes backward across the hour — jump forward to the next hour mark first.',
          };
        }
        return {
          ok: false,
          feedback: 'Count the jumps from the start time to the end time (friendly 10s, whole hours, and remaining minutes).',
        };
      },
    };
  }

  if (mode === 1) {
    const base = pick(rng, LINE_PLOT_DATASETS);
    const shift = randInt(rng, -1, 1);
    const quartersSample =
      base.quarters.length > 7
        ? [...base.quarters.slice(0, 6), base.quarters[base.quarters.length - 1]]
        : base.quarters;
    const sorted = quartersSample
      .map((q) => Math.max(2, Math.min(18, q + shift)))
      .sort((a, b) => a - b);
    const listText = sorted.map(formatQuarterInches).join(', ');
    const analysis = analyzeLinePlot(sorted);

    if (rng() < 0.6) {
      const expectedStr = formatQuarterInches(analysis.rangeQuarters);
      const rangeUnit = analysis.rangeQuarters === 4 ? 'inch' : 'inches';
      return {
        id: `g3u6-${idx}`,
        unitLabel: 'Grade 3 · Unit 6 · Line Plots',
        standard: '3.MD.B.4',
        prompt: `A line plot of "${base.title}" (${base.unitLabel}) has measurements: ${listText}. What is the difference between the longest and shortest measurement?`,
        hint: 'Subtract the shortest measurement from the longest measurement (remember 1 whole inch = 4 fourths).',
        inputKind: 'fraction',
        placeholder: 'e.g. 1 1/2',
        expectedDisplay: expectedStr,
        checkAnswer: (raw) => {
          const got = parseQuarterInchInput(raw);
          if (got === null || got < 0) {
            return {
              ok: false,
              feedback: 'Enter a whole number, fraction, or mixed number using halves or fourths.',
            };
          }
          if (got === analysis.rangeQuarters) {
            return {
              ok: true,
              feedback: `Exact! The difference is ${expectedStr} ${rangeUnit}.`,
            };
          }
          const expMixed = quarterInchesToMixed(analysis.rangeQuarters);
          if (expMixed.whole > 0 && got === analysis.rangeQuarters % 4) {
            return {
              ok: false,
              feedback: 'Don\'t forget the whole inches! Check both the whole-inch difference and the quarter-inch part.',
            };
          }
          return {
            ok: false,
            feedback: 'Subtract the shortest measurement from the longest measurement (1 whole inch = 4/4).',
          };
        },
      };
    }

    const uniqueValues = Object.keys(analysis.counts).map(Number);
    const targetQuarters = pick(rng, uniqueValues);
    const expectedCount = analysis.counts[targetQuarters] ?? 0;
    const targetUnit = targetQuarters === 4 ? 'inch' : 'inches';
    return {
      id: `g3u6-${idx}`,
      unitLabel: 'Grade 3 · Unit 6 · Line Plots',
      standard: '3.MD.B.4',
      prompt: `A line plot of "${base.title}" (${base.unitLabel}) has measurements: ${listText}. How many ${base.itemLabel} measure exactly ${formatQuarterInches(targetQuarters)} ${targetUnit}?`,
      hint: 'Count how many times that exact measurement appears in the list.',
      inputKind: 'number',
      placeholder: base.itemLabel,
      expectedDisplay: String(expectedCount),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: `Enter a whole number of ${base.itemLabel}.` };
        if (n === expectedCount) {
          return {
            ok: true,
            feedback:
              expectedCount === 1
                ? `Spot on! 1 of the ${base.itemLabel} measures ${formatQuarterInches(targetQuarters)} ${targetUnit}.`
                : `Spot on! ${expectedCount} ${base.itemLabel} measure ${formatQuarterInches(targetQuarters)} ${targetUnit}.`,
          };
        }
        return {
          ok: false,
          feedback: `Recount carefully — how many entries in the list equal ${formatQuarterInches(targetQuarters)} ${targetUnit}?`,
        };
      },
    };
  }

  // Liquid volume / mass word problem (100% text-solvable)
  const opRoll = randInt(rng, 0, 3);
  let unit: MeasureUnit;
  let op: MeasureOp;
  let valueA: number;
  let valueB: number;
  let expected: number;
  let prompt: string;

  if (opRoll === 0) {
    unit = rng() < 0.5 ? 'mL' : 'g';
    op = 'add';
    valueA = randInt(rng, 3, 10) * 50;
    valueB = randInt(rng, 2, 9) * 50;
    expected = valueA + valueB;
    prompt =
      unit === 'mL'
        ? `A lab pitcher has ${valueA} mL of water and you pour in ${valueB} mL more. How many mL are in the pitcher now?`
        : `A rock has a mass of ${valueA} g and a shell has a mass of ${valueB} g. What is their combined mass in grams?`;
  } else if (opRoll === 1) {
    unit = rng() < 0.5 ? 'mL' : 'g';
    op = 'sub';
    valueB = randInt(rng, 2, 8) * 50;
    expected = randInt(rng, 2, 8) * 50;
    valueA = valueB + expected;
    prompt =
      unit === 'mL'
        ? `A beaker starts with ${valueA} mL of juice. You pour out ${valueB} mL. How many mL remain?`
        : `A bag of apples has a mass of ${valueA} g and a pear has a mass of ${valueB} g. How many more grams is the bag of apples?`;
  } else if (opRoll === 2) {
    unit = rng() < 0.5 ? 'L' : 'kg';
    op = 'mul';
    valueA = randInt(rng, 3, 7);
    valueB = randInt(rng, 2, 6);
    expected = valueA * valueB;
    prompt =
      unit === 'L'
        ? `${valueA} water jugs each hold ${valueB} L. How many liters of water is that in all?`
        : `${valueA} backpacks each have a mass of ${valueB} kg. What is the total mass in kg?`;
  } else {
    unit = rng() < 0.5 ? 'L' : 'kg';
    op = 'div';
    valueB = randInt(rng, 2, 6);
    expected = randInt(rng, 2, 7);
    valueA = valueB * expected;
    prompt =
      unit === 'L'
        ? `${valueA} L of lemonade is poured equally into ${valueB} pitchers. How many liters are in each pitcher?`
        : `${valueA} kg of flour is divided equally into ${valueB} bags. How many kg are in each bag?`;
  }

  return {
    id: `g3u6-${idx}`,
    unitLabel: 'Grade 3 · Unit 6 · Liquid Volume & Mass',
    standard: '3.MD.A.2',
    prompt,
    hint: `Identify the given measurements in the story, choose the operation (+, −, ×, or ÷), and keep the unit (${unit}).`,
    inputKind: 'number',
    placeholder: unit,
    expectedDisplay: String(expected),
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: `Enter a non-negative whole number in ${unit}.` };
      if (n === expected) {
        return {
          ok: true,
          feedback: `Great measurement! The answer is ${expected} ${unit}.`,
        };
      }
      if (op === 'sub' && n === valueA + valueB) {
        return {
          ok: false,
          feedback: 'Look at what the question asks — we are finding how much more or leftover, so subtract instead of adding!',
        };
      }
      if (op === 'add' && n === Math.abs(valueA - valueB)) {
        return {
          ok: false,
          feedback: 'Look at what the question asks — we are combining both amounts, so add instead of subtracting!',
        };
      }
      if (op === 'div' && n === valueA * valueB) {
        return {
          ok: false,
          feedback: 'We are splitting the total equally into parts, so divide instead of multiplying!',
        };
      }
      if (op === 'mul' && valueB > 0 && valueA % valueB === 0 && n === valueA / valueB) {
        return {
          ok: false,
          feedback: 'Each group holds the same amount, so multiply to find the total!',
        };
      }
      return {
        ok: false,
        feedback: `Not quite — re-read the measurements in the story and check which operation (+, −, ×, or ÷) the question asks for (${unit}).`,
      };
    },
  };
}

export function buildG3Unit7(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;
  if (mode === 0) {
    if (rng() < 0.5) {
      const l = randInt(rng, 4, 14);
      const w = randInt(rng, 2, 9);
      const p = 2 * (l + w);
      return {
        id: `g3u7-${idx}`,
        unitLabel: 'Grade 3 · Unit 7 · Polygon Perimeter',
        standard: '3.MD.D.8',
        prompt: `A rectangle is ${l} cm long and ${w} cm wide. What is its perimeter in cm?`,
        hint: 'Add all 4 outside sides (two lengths and two widths) to find the perimeter.',
        inputKind: 'number',
        placeholder: 'cm',
        expectedDisplay: String(p),
        checkAnswer: (raw) => {
          const n = parseStrictWhole(raw);
          if (n === null || n <= 0) return { ok: false, feedback: 'Enter a whole-number perimeter greater than 0.' };
          if (n === p) return { ok: true, feedback: `Exact! ${l} + ${w} + ${l} + ${w} = ${p} cm.` };
          if (n === l + w) {
            return {
              ok: false,
              feedback: 'Half-perimeter trap! You only added 2 sides — walk all the way around all 4 outside sides.',
            };
          }
          if (n === l * w) {
            return {
              ok: false,
              feedback: 'That is the AREA (inside squares)! Perimeter adds all 4 outside side lengths.',
            };
          }
          return { ok: false, feedback: 'Add all 4 outside side lengths around the rectangle.' };
        },
      };
    }

    const s1 = randInt(rng, 4, 10);
    const s2 = randInt(rng, 4, 10);
    const minS3 = Math.max(3, Math.abs(s1 - s2) + 2);
    const maxS3 = s1 + s2 - 2;
    const s3 = randInt(rng, minS3, maxS3);
    const p = s1 + s2 + s3;
    return {
      id: `g3u7-${idx}`,
      unitLabel: 'Grade 3 · Unit 7 · Missing Side Perimeter',
      standard: '3.MD.D.8',
      prompt: `A triangle has a perimeter of ${p} cm and two sides measuring ${s1} cm and ${s2} cm. What is the missing side length in cm?`,
      hint: 'Add the two known sides first, then subtract that sum from the total perimeter.',
      inputKind: 'number',
      placeholder: 'cm',
      expectedDisplay: String(s3),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null || n <= 0) return { ok: false, feedback: 'Enter a whole-number side length greater than 0.' };
        if (n === s3) return { ok: true, feedback: `Great work! ${p} − (${s1} + ${s2}) = ${s3} cm.` };
        if (n === s1 + s2) {
          return {
            ok: false,
            feedback: `${n} is the sum of the two known sides! Now subtract that sum from the total perimeter.`,
          };
        }
        if (n === p + s1 + s2) {
          return {
            ok: false,
            feedback: "Don't add to the perimeter — the perimeter is already the total of all 3 sides. Subtract the known sides from the perimeter.",
          };
        }
        return { ok: false, feedback: 'Add the two known sides together, then subtract that sum from the total perimeter.' };
      },
    };
  }

  if (mode === 1) {
    const quadPrompts = [
      {
        prompt: 'Which quadrilateral ALWAYS has 4 equal sides AND 4 right angles?',
        hint: 'Check both rules together: look for every side equal and every corner 90°.',
        expected: 'Square',
      },
      {
        prompt: 'Which quadrilateral has ONLY 1 pair of parallel sides?',
        hint: 'Compare parallel pairs: parallelograms have 2 pairs, while this shape has exactly 1 pair.',
        expected: 'Trapezoid',
      },
      {
        prompt: 'Which quadrilateral ALWAYS has 4 right angles, even when its sides are not all equal?',
        hint: 'Check for 4 right-angle corners even when the side lengths are not all equal.',
        expected: 'Rectangle',
      },
      {
        prompt: 'Which quadrilateral ALWAYS has 4 equal sides and 2 pairs of parallel sides? Its corners need not be 90°.',
        hint: 'Think of a diamond-like parallelogram with all 4 sides equal in length.',
        expected: 'Rhombus',
      },
    ] as const;
    const item = pick(rng, [...quadPrompts]);
    return {
      id: `g3u7-${idx}`,
      unitLabel: 'Grade 3 · Unit 7 · Classify Quadrilaterals',
      standard: '3.G.A.1',
      prompt: item.prompt,
      hint: item.hint,
      inputKind: 'choice',
      choices: ['Square', 'Rectangle', 'Rhombus', 'Trapezoid'],
      expectedDisplay: item.expected,
      checkAnswer: (raw) => {
        const guess = raw.trim();
        if (guess === item.expected) {
          return { ok: true, feedback: `Correct! ${item.expected} matches those exact attributes.` };
        }
        return {
          ok: false,
          feedback: 'Check both side lengths (equal vs. opposite equal) and parallel pairs/right angles carefully.',
        };
      },
    };
  }

  const sameAreaPresets = RECT_COMPARE_PRESETS.filter((p) => p.kind === 'same-area');
  const preset = pick(rng, sameAreaPresets);
  const cmp = compareRectPair(preset.rowsA, preset.colsA, preset.rowsB, preset.colsB);
  const pA = cmp.rectA.perimeter;
  const pB = cmp.rectB.perimeter;
  const expected = pA > pB ? 'Rectangle A' : pB > pA ? 'Rectangle B' : 'Equal';
  return {
    id: `g3u7-${idx}`,
    unitLabel: 'Grade 3 · Unit 7 · Same Area, Different Perimeter',
    standard: '3.MD.D.8',
    prompt: `Rectangle A is ${preset.rowsA} × ${preset.colsA} and Rectangle B is ${preset.rowsB} × ${preset.colsB}. Both have the same area (${preset.sharedValue} sq units). Which rectangle has the GREATER perimeter?`,
    hint: 'Find 2 × (length + width) for each shape — longer, skinnier shapes stretch the outside boundary farther!',
    inputKind: 'choice',
    choices: ['Rectangle A', 'Rectangle B', 'Equal'],
    expectedDisplay: expected,
    checkAnswer: (raw) => {
      const guess = raw.trim();
      if (guess === expected) {
        return {
          ok: true,
          feedback: `Exact! Rect A has perimeter ${pA} and Rect B has perimeter ${pB}.`,
        };
      }
      return {
        ok: false,
        feedback: 'Add all 4 outside sides (rows + cols + rows + cols) for both shapes and compare the two totals.',
      };
    },
  };
}

export const G3_UNIT_BUILDERS: Record<Extract<SingleExitTicketTopic, `g3-unit-${number}`>, (rng: () => number, idx: number) => ExitTicketQuestion> = {
  'g3-unit-1': buildG3Unit1,
  'g3-unit-2': buildG3Unit2,
  'g3-unit-3': buildG3Unit3,
  'g3-unit-4': buildG3Unit4,
  'g3-unit-5': buildG3Unit5,
  'g3-unit-6': buildG3Unit6,
  'g3-unit-7': buildG3Unit7,
};
