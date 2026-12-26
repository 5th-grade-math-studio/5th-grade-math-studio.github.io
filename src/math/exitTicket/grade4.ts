import {
  getFactorPairs,
  getLcm,
  getPrimeClassificationFeedback,
  isPrime,
  MULTIPLE_PAIR_PRESETS,
  PRIME_PRESETS,
} from '../g4FactorsMultiples.ts';
import {
  BENCHMARK_PRESETS,
  COMPARE_PRESETS as G4_COMPARE_PRESETS,
  compareToHalf,
  compareTwoFractions,
  getBenchmarkCompareFeedback,
  getFractionCompareFeedback,
} from '../g4FractionEquivalence.ts';
import {
  checkFractionOpsAttempt,
  formatMixedLike,
  generateG4Unit3SprintProblem,
} from '../g4FractionOperations.ts';
import {
  addTenthsAndHundredths,
  compareHundredthsDecimals,
  compareWholeNumbers,
  DECIMAL_PAIR_PRESETS,
  formatWholeComma,
  getHundredthsCompareFeedback,
  hundredthsEqual,
  parseHundredthsDecimal,
  roundWholeNumber,
  shiftWholeByTen,
  type RoundPlace,
} from '../g4PlaceValueDecimals.ts';
import {
  checkConversionGuess,
  checkMultiplicativeComparisonGuess,
  generateComparisonProblem,
  generateConversionProblem,
} from '../g4ComparisonMeasurement.ts';
import {
  formatInt,
  generateDivide1dProblem,
  generateMultiply1dProblem,
  generateMultiply2dProblem,
  getDivisionSprintFeedback,
  solveDivide1d,
  solveMultiply1d,
  solveMultiply2d,
} from '../g4MultiDigitOps.ts';
import {
  classifyAngle,
  G4_SHAPES,
  getAngleSumFeedback,
  getShapeSymmetryFeedback,
  solveAngleSum,
} from '../g4AnglesShapes.ts';
import type { ExitTicketQuestion, SingleExitTicketTopic } from './types.ts';
import { parseStrictWhole, pick, randInt } from './helpers.ts';

function withIndefiniteArticle(noun: string, capitalize = false): string {
  const trimmed = noun.trim();
  const useAn =
    /^[aeiou]/i.test(trimmed) && !/^(?:unit|use|usual|one|once|uni)/i.test(trimmed);
  if (capitalize) return useAn ? 'An' : 'A';
  return useAn ? 'an' : 'a';
}

export function buildG4Unit1(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;
  if (mode === 0) {
    const pool = [12, 16, 18, 20, 24, 28, 30, 36];
    const n = pick(rng, pool);
    const pairs = getFactorPairs(n);
    return {
      id: `g4u1-${idx}`,
      unitLabel: 'Grade 4 · Unit 1 · Factor Pairs',
      standard: '4.OA.B.4',
      prompt: `How many different factor pairs (rectangles) can you make with an area of ${n}?`,
      hint: `Test widths 1, 2, 3, ... up to where the pairs repeat. Every rectangle that divides ${n} evenly counts as 1 pair.`,
      inputKind: 'number',
      placeholder: 'Number of pairs',
      expectedDisplay: String(pairs.length),
      checkAnswer: (raw) => {
        const g = parseStrictWhole(raw);
        if (g === null) {
          return { ok: false, feedback: 'Enter a whole number for how many factor pairs exist.' };
        }
        if (g === pairs.length) {
          return {
            ok: true,
            feedback: `Exact! ${n} has ${pairs.length} factor pairs: ${pairs.map(([a, b]) => `${a}×${b}`).join(', ')}.`,
          };
        }
        if (g === n) {
          return { ok: false, feedback: `Count the pairs (like 1×${n}), not the area itself.` };
        }
        return {
          ok: false,
          feedback: `Not quite. Try listing pairs starting with 1×${n}, then check 2, 3, 4... up to the middle.`,
        };
      },
    };
  }

  if (mode === 1) {
    const n = pick(rng, PRIME_PRESETS);
    const expected = isPrime(n) ? 'Prime' : 'Composite';
    return {
      id: `g4u1-${idx}`,
      unitLabel: 'Grade 4 · Unit 1 · Prime vs. Composite',
      standard: '4.OA.B.4',
      prompt: `Is the number ${n} prime or composite?`,
      hint: 'Check whether you can build any rectangle besides 1 × the number.',
      inputKind: 'choice',
      choices: ['Prime', 'Composite'],
      expectedDisplay: expected,
      checkAnswer: (raw) => {
        const norm = raw.trim().toLowerCase();
        if (norm !== 'prime' && norm !== 'composite') {
          return { ok: false, feedback: 'Choose either option.' };
        }
        const fb = getPrimeClassificationFeedback(n, norm);
        if (fb.ok) return { ok: true, feedback: fb.message };
        if (fb.kind === 'even-two-trap') {
          return {
            ok: false,
            feedback: 'Watch out! 2 is an even number whose ONLY rectangle is 1 × 2 (no middle factors).',
          };
        }
        if (fb.kind === 'odd-composite-trap') {
          return {
            ok: false,
            feedback: `Careful! Not every odd number has only 1 × ${n} — check if ${n} divides evenly by 3, 5, or 7.`,
          };
        }
        return {
          ok: false,
          feedback: `Check all factor pairs of ${n}: does it have only 1 × ${n} (exactly 2 factors) or more than 2 factors?`,
        };
      },
    };
  }

  const [a, b] = pick(rng, MULTIPLE_PAIR_PRESETS);
  const lcm = getLcm(a, b);
  return {
    id: `g4u1-${idx}`,
    unitLabel: 'Grade 4 · Unit 1 · Common Multiples',
    standard: '4.OA.B.4',
    prompt: `What is the smallest common multiple (LCM) of ${a} and ${b}?`,
    hint: `Skip-count by ${a} and by ${b} until both lists land on the same number.`,
    inputKind: 'number',
    placeholder: 'LCM',
    expectedDisplay: String(lcm),
    checkAnswer: (raw) => {
      const g = parseStrictWhole(raw);
      if (g === null) {
        return { ok: false, feedback: 'Enter a positive whole number.' };
      }
      if (g === lcm) {
        return { ok: true, feedback: `Spot on! ${lcm} is the first multiple that ${a} and ${b} share.` };
      }
      if (g > 0 && g < lcm && (a % g === 0 || b % g === 0)) {
        return {
          ok: false,
          feedback: `Careful — ${g} is a factor, not a common multiple! Skip-count forward by ${a} and ${b}.`,
        };
      }
      if (g > lcm && g % a === 0 && g % b === 0) {
        return {
          ok: false,
          feedback: `${g} is a common multiple, but there is a smaller one! Keep checking earlier skip-counts.`,
        };
      }
      return {
        ok: false,
        feedback: `Try listing the first few multiples of ${a} and ${b} and find the first match.`,
      };
    },
  };
}

export function buildG4Unit2(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;
  if (mode === 0) {
    const baseDen = pick(rng, [2, 3, 4, 5, 6]);
    const baseNum = randInt(rng, 1, baseDen - 1);
    const factor = randInt(rng, 2, 5);
    const targetDen = baseDen * factor;
    const expectedNum = baseNum * factor;
    return {
      id: `g4u2-${idx}`,
      unitLabel: 'Grade 4 · Unit 2 · Equivalent Fractions',
      standard: '4.NF.A.1',
      prompt: `Find the missing numerator: ${baseNum}/${baseDen} = ?/${targetDen}`,
      hint: 'Multiply both numerator and denominator by the same scale factor that turns the first denominator into the target denominator.',
      inputKind: 'number',
      placeholder: 'numerator',
      expectedDisplay: String(expectedNum),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Enter a whole number for the missing numerator.' };
        if (n === expectedNum) {
          return {
            ok: true,
            feedback: `Exact! (${baseNum} × ${factor})/(${baseDen} × ${factor}) = ${expectedNum}/${targetDen}.`,
          };
        }
        if (n === baseNum + (targetDen - baseDen)) {
          return {
            ok: false,
            feedback: `Watch out for the additive trap! Adding ${targetDen - baseDen} changes the fraction — multiply both top and bottom by the same number.`,
          };
        }
        return {
          ok: false,
          feedback: 'Find what multiplies the first denominator to make the target denominator, then multiply the numerator by that same factor.',
        };
      },
    };
  }

  if (mode === 1) {
    const item = pick(rng, BENCHMARK_PRESETS);
    const actual = compareToHalf(item.n, item.d);
    return {
      id: `g4u2-${idx}`,
      unitLabel: 'Grade 4 · Unit 2 · Benchmark 1/2',
      standard: '4.NF.A.2',
      prompt: `Compare ${item.n}/${item.d} ___ 1/2`,
      hint: `Compare the numerator (${item.n}) to half of the denominator (${item.d}).`,
      inputKind: 'choice',
      choices: ['<', '=', '>'],
      expectedDisplay: actual,
      checkAnswer: (raw) => {
        const guess = raw.trim();
        if (guess !== '<' && guess !== '=' && guess !== '>') {
          return { ok: false, feedback: 'Choose less than, equal to, or greater than.' };
        }
        if (guess === actual) {
          return { ok: true, feedback: getBenchmarkCompareFeedback(item.n, item.d, guess).message };
        }
        return {
          ok: false,
          feedback: `Compare 2 × ${item.n} (${2 * item.n}) against ${item.d} to see if ${item.n}/${item.d} is before, right on, or past one half.`,
        };
      },
    };
  }

  const preset = pick(rng, G4_COMPARE_PRESETS);
  const flip = rng() < 0.5;
  const a = flip ? { num: preset.n2, den: preset.d2 } : { num: preset.n1, den: preset.d1 };
  const b = flip ? { num: preset.n1, den: preset.d1 } : { num: preset.n2, den: preset.d2 };
  const summary = compareTwoFractions(a, b);
  return {
    id: `g4u2-${idx}`,
    unitLabel: 'Grade 4 · Unit 2 · Compare Fractions',
    standard: '4.NF.A.2',
    prompt: `Compare: ${a.num}/${a.den} ___ ${b.num}/${b.den}`,
    hint: `Compare both fractions to 1/2 first, or rewrite both with common denominator ${summary.commonDen}.`,
    inputKind: 'choice',
    choices: ['<', '=', '>'],
    expectedDisplay: summary.symbol,
    checkAnswer: (raw) => {
      const guess = raw.trim();
      if (guess !== '<' && guess !== '=' && guess !== '>') {
        return { ok: false, feedback: 'Choose less than, equal to, or greater than.' };
      }
      const fb = getFractionCompareFeedback(a, b, guess);
      if (fb.ok) return { ok: true, feedback: fb.message };
      if (fb.kind === 'larger-den-trap') {
        return {
          ok: false,
          feedback: `Watch out for the denominator trap! A larger denominator makes smaller pieces — rewrite both fractions with common denominator ${summary.commonDen}.`,
        };
      }
      if (fb.kind === 'numerator-only-trap') {
        return {
          ok: false,
          feedback: `Don't compare only the numerators when denominators differ! Rewrite both fractions with common denominator ${summary.commonDen}.`,
        };
      }
      return {
        ok: false,
        feedback: `Rewrite both fractions with common denominator ${summary.commonDen} and compare the scaled numerators.`,
      };
    },
  };
}

function sanitizeDenomHint(msg: string, den: number): string {
  return msg.replaceAll(`1/${den} pieces`, `denominator-${den} pieces`).replaceAll(`1/${den}`, `denominator-${den}`);
}

function formatG4Unit3Feedback(
  fb: ReturnType<typeof checkFractionOpsAttempt>,
  den: number
): { ok: boolean; feedback: string } {
  if (fb.ok) return { ok: true, feedback: fb.message };
  if (fb.kind === 'invalid') {
    return {
      ok: false,
      feedback: 'Write your answer as a whole number, a fraction (a/b), or a mixed number (w a/b).',
    };
  }
  return { ok: false, feedback: sanitizeDenomHint(fb.message, den) };
}

export function buildG4Unit3(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;
  if (mode === 0) {
    const prob = generateG4Unit3SprintProblem('add-sub', rng);
    if (prob.tab !== 'add-sub') throw new Error('Expected add-sub problem');
    const opSym = prob.op === 'add' ? '+' : '−';
    return {
      id: `g4u3-${idx}`,
      unitLabel: 'Grade 4 · Unit 3 · Add & Subtract Like Fractions',
      standard: '4.NF.B.3a',
      prompt: `Solve: ${prob.aNum}/${prob.den} ${opSym} ${prob.bNum}/${prob.den} = ?`,
      hint: `Keep denominator ${prob.den} the same and ${prob.op === 'add' ? 'add' : 'subtract'} only the numerators.`,
      inputKind: 'fraction',
      placeholder: 'a/b or w a/b',
      expectedDisplay: prob.formattedAnswer,
      checkAnswer: (raw) => {
        const fb = checkFractionOpsAttempt(
          {
            tab: 'add-sub',
            op: prob.op,
            w1: 0,
            n1: prob.aNum,
            d: prob.den,
            w2: 0,
            n2: prob.bNum,
            expected: prob.expected,
          },
          { rawText: raw }
        );
        return formatG4Unit3Feedback(fb, prob.den);
      },
    };
  }

  if (mode === 1) {
    const prob = generateG4Unit3SprintProblem('mixed', rng);
    if (prob.tab !== 'mixed') throw new Error('Expected mixed problem');
    const opSym = prob.op === 'add' ? '+' : '−';
    const aLabel = formatMixedLike(prob.a);
    const bLabel = formatMixedLike(prob.b);
    return {
      id: `g4u3-${idx}`,
      unitLabel: 'Grade 4 · Unit 3 · Mixed Numbers',
      standard: '4.NF.B.3c',
      prompt: `Solve: ${aLabel} ${opSym} ${bLabel} = ?`,
      hint:
        prob.op === 'add'
          ? `Add the whole numbers and add the denominator-${prob.den} pieces, regrouping ${prob.den}/${prob.den} into 1 whole when needed.`
          : `Compare the fraction parts first: if the first fraction part is smaller than the second, borrow 1 whole (${prob.den}/${prob.den}) before subtracting.`,
      inputKind: 'fraction',
      placeholder: 'w a/b',
      expectedDisplay: prob.formattedAnswer,
      checkAnswer: (raw) => {
        const fb = checkFractionOpsAttempt(
          {
            tab: 'mixed',
            op: prob.op,
            w1: prob.a.whole,
            n1: prob.a.num,
            d: prob.den,
            w2: prob.b.whole,
            n2: prob.b.num,
            expected: prob.expected,
          },
          { rawText: raw }
        );
        return formatG4Unit3Feedback(fb, prob.den);
      },
    };
  }

  const prob = generateG4Unit3SprintProblem('whole-times', rng);
  if (prob.tab !== 'whole-times') throw new Error('Expected whole-times problem');
  return {
    id: `g4u3-${idx}`,
    unitLabel: 'Grade 4 · Unit 3 · Whole × Fraction',
    standard: '4.NF.B.4',
    prompt: `Multiply: ${prob.k} × ${prob.num}/${prob.den} = ?`,
    hint: `Multiply the whole number (${prob.k}) by the numerator (${prob.num}) and keep denominator ${prob.den} the same.`,
    inputKind: 'fraction',
    placeholder: 'a/b or w a/b',
    expectedDisplay: prob.formattedAnswer,
    checkAnswer: (raw) => {
      const fb = checkFractionOpsAttempt(
        {
          tab: 'whole-times',
          op: 'mul',
          w1: 0,
          n1: prob.num,
          d: prob.den,
          w2: 0,
          n2: 0,
          k: prob.k,
          expected: prob.expected,
        },
        { rawText: raw }
      );
      return formatG4Unit3Feedback(fb, prob.den);
    },
  };
}

export function buildG4Unit4(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;
  if (mode === 0) {
    if (rng() < 0.5) {
      const base = pick(rng, [450, 3200, 7080, 14500, 60300, 82000, 9400]);
      const op: 'mul10' | 'div10' = rng() < 0.5 ? 'mul10' : 'div10';
      const shifted = shiftWholeByTen(base, op);
      return {
        id: `g4u4-${idx}`,
        unitLabel: 'Grade 4 · Unit 4 · 10× Place Value',
        standard: '4.NBT.A.1',
        prompt:
          op === 'mul10'
            ? `What is 10 times as much as ${formatWholeComma(base)}?`
            : `Divide: ${formatWholeComma(base)} ÷ 10 = ?`,
        hint: `Shift every digit ONE place ${op === 'mul10' ? 'LEFT (10× larger)' : 'RIGHT (1/10 as much)'} and keep all 0 placeholders.`,
        inputKind: 'number',
        placeholder: 'whole #',
        expectedDisplay: shifted.resultFormatted,
        checkAnswer: (raw) => {
          const n = parseStrictWhole(raw);
          if (n === null) return { ok: false, feedback: 'Enter a valid whole number.' };
          if (n === shifted.result) return { ok: true, feedback: shifted.message };
          const expNZ = String(shifted.result).replace(/0/g, '');
          const gNZ = String(n).replace(/0/g, '');
          if (expNZ === gNZ) {
            return {
              ok: false,
              feedback: `Watch out for zero placeholders! Make sure every digit shifts one full place ${op === 'mul10' ? 'left' : 'right'} and empty places keep their 0s.`,
            };
          }
          return {
            ok: false,
            feedback: `Shift every digit 1 place ${op === 'mul10' ? 'left' : 'right'} on the place-value chart.`,
          };
        },
      };
    }

    const [x, y] = pick(rng, [
      [405210, 405120],
      [308410, 308140],
      [99999, 100000],
      [640050, 640500],
      [72809, 72890],
      [510004, 501004],
    ]);
    const flip = rng() < 0.5;
    const a = flip ? y : x;
    const b = flip ? x : y;
    const cmp = compareWholeNumbers(a, b);
    return {
      id: `g4u4-${idx}`,
      unitLabel: 'Grade 4 · Unit 4 · Compare Multi-Digit Wholes',
      standard: '4.NBT.A.2',
      prompt: `Compare: ${cmp.aFormatted} ___ ${cmp.bFormatted}`,
      hint: 'Compare digits left to right starting from the greatest place-value column until two digits differ.',
      inputKind: 'choice',
      choices: ['<', '=', '>'],
      expectedDisplay: cmp.relation,
      checkAnswer: (raw) => {
        const guess = raw.trim();
        if (guess !== '<' && guess !== '=' && guess !== '>') {
          return { ok: false, feedback: 'Choose less than, equal to, or greater than.' };
        }
        if (guess === cmp.relation) return { ok: true, feedback: cmp.explanation };
        return {
          ok: false,
          feedback: `Line up both numbers by place value and compare left to right starting at the ${cmp.decidingPlaceLabel ?? 'greatest'} place.`,
        };
      },
    };
  }

  if (mode === 1) {
    const item = pick(rng, [
      { value: 47682, roundTo: 1000 as RoundPlace },
      { value: 384500, roundTo: 10000 as RoundPlace },
      { value: 964200, roundTo: 100000 as RoundPlace },
      { value: 72489, roundTo: 100 as RoundPlace },
      { value: 158390, roundTo: 10000 as RoundPlace },
      { value: 49512, roundTo: 1000 as RoundPlace },
      { value: 643815, roundTo: 100000 as RoundPlace },
      { value: 8247, roundTo: 10 as RoundPlace },
    ]);
    const res = roundWholeNumber(item.value, item.roundTo);
    return {
      id: `g4u4-${idx}`,
      unitLabel: 'Grade 4 · Unit 4 · Round Multi-Digit Wholes',
      standard: '4.NBT.A.3',
      prompt: `Round ${res.formatted} to the nearest ${formatWholeComma(item.roundTo)}.`,
      hint: `Check the ${res.deciderPlaceLabel} digit (5 or more rounds up), and keep all trailing place-value zeros.`,
      inputKind: 'number',
      placeholder: 'rounded #',
      expectedDisplay: res.roundedFormatted,
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Enter a valid whole number.' };
        if (n === res.rounded) return { ok: true, feedback: res.explanation };
        const expectedPrefix = Math.floor(res.rounded / res.roundTo);
        const lowerPrefix = Math.floor(res.lower / res.roundTo);
        if (n > 0 && (n === expectedPrefix || n === lowerPrefix)) {
          return {
            ok: false,
            feedback: `Don't drop the trailing zeros! Rounding to the nearest ${formatWholeComma(res.roundTo)} keeps place-value zeros all the way to Ones.`,
          };
        }
        const opposite = res.direction === 'up' ? res.lower : res.upper;
        if (n === opposite) {
          return {
            ok: false,
            feedback:
              res.direction === 'up'
                ? `Close! The ${res.deciderPlaceLabel} digit is ${res.deciderDigit} (5 or more), so round UP to the greater benchmark.`
                : `Close! The ${res.deciderPlaceLabel} digit is ${res.deciderDigit} (less than 5), so round DOWN to the lesser benchmark.`,
          };
        }
        return {
          ok: false,
          feedback: `Find which two multiples of ${formatWholeComma(res.roundTo)} surround ${res.formatted} and check the ${res.deciderPlaceLabel} digit.`,
        };
      },
    };
  }

  if (rng() < 0.5) {
    const [t, h] = pick(rng, [
      [3, 45],
      [3, 27],
      [4, 15],
      [6, 8],
      [2, 49],
      [5, 34],
      [7, 19],
      [1, 82],
      [8, 12],
    ]);
    const sum = addTenthsAndHundredths(t, h);
    return {
      id: `g4u4-${idx}`,
      unitLabel: 'Grade 4 · Unit 4 · Tenths + Hundredths',
      standard: '4.NF.C.5–6',
      prompt: `Add: ${t}/10 + ${h}/100 = ? (write as a decimal like 0.xx)`,
      hint: `First convert ${t}/10 into hundredths (${t * 10}/100), then add ${h}/100 and write the total as a decimal.`,
      inputKind: 'decimal',
      placeholder: '0.00',
      expectedDisplay: sum.decimalStr,
      checkAnswer: (raw) => {
        const parsed = parseHundredthsDecimal(raw);
        if (!parsed.valid) {
          return { ok: false, feedback: parsed.error ?? 'Enter a decimal up to hundredths.' };
        }
        if (hundredthsEqual(raw, sum.decimalStr)) {
          return { ok: true, feedback: sum.explanation };
        }
        if (parsed.scaledHundredths === t + h) {
          return {
            ok: false,
            feedback: `Watch out! You added ${t} + ${h} before making the denominators match. Convert ${t}/10 into ${t * 10}/100 first, then add ${h}/100.`,
          };
        }
        return {
          ok: false,
          feedback: `Convert ${t}/10 into ${t * 10}/100 on a 10×10 grid, then add ${h} more hundredths and write as a decimal.`,
        };
      },
    };
  }

  const [pa, pb] = pick(rng, DECIMAL_PAIR_PRESETS);
  const flip = rng() < 0.5;
  const a = flip ? pb : pa;
  const b = flip ? pa : pb;
  const cmp = compareHundredthsDecimals(a, b);
  return {
    id: `g4u4-${idx}`,
    unitLabel: 'Grade 4 · Unit 4 · Compare Decimals',
    standard: '4.NF.C.7',
    prompt: `Compare: ${cmp.aRaw} ___ ${cmp.bRaw}`,
    hint: 'Compare place by place (Ones, Tenths, Hundredths) or rewrite tenths with a trailing 0 in hundredths.',
    inputKind: 'choice',
    choices: ['<', '=', '>'],
    expectedDisplay: cmp.relation,
    checkAnswer: (raw) => {
      const guess = raw.trim();
      if (guess !== '<' && guess !== '=' && guess !== '>') {
        return { ok: false, feedback: 'Choose less than, equal to, or greater than.' };
      }
      const fb = getHundredthsCompareFeedback(cmp, guess);
      return { ok: fb.ok, feedback: fb.message };
    },
  };
}

export function buildG4Unit5(rng: () => number, idx: number): ExitTicketQuestion {
  if (idx % 2 === 0) {
    const prob = generateComparisonProblem(rng);
    return {
      id: `g4u5-${idx}`,
      unitLabel: 'Grade 4 · Unit 5 · Multiplicative Comparison',
      standard: '4.OA.A.1–2',
      prompt: prob.storyPrompt,
      hint:
        prob.unknown === 'total'
          ? '"Times as many" means equal groups — multiply instead of adding.'
          : 'Write a multiplication or division equation for the equal groups to find the missing value.',
      inputKind: 'number',
      placeholder: 'answer',
      expectedDisplay: String(prob.expected),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null || n < 1) return { ok: false, feedback: 'Enter a whole number greater than or equal to 1.' };
        if (n === prob.expected) {
          return {
            ok: true,
            feedback: checkMultiplicativeComparisonGuess(prob.base, prob.times, prob.unknown, n).message,
          };
        }
        const fb = checkMultiplicativeComparisonGuess(prob.base, prob.times, prob.unknown, n);
        if (fb.kind === 'additive-trap') {
          return {
            ok: false,
            feedback:
              prob.unknown === 'total'
                ? 'Watch out for the additive trap! "Times as many" means equal groups — multiply instead of adding!'
                : 'Watch out for the additive trap! Use multiplication or division rather than subtracting.',
          };
        }
        return {
          ok: false,
          feedback: 'Use a bar diagram to model the equal groups and connect multiplication with division.',
        };
      },
    };
  }

  const category = rng() < 0.5 ? 'metric' : 'customary';
  const prob = generateConversionProblem(category, rng, true);
  return {
    id: `g4u5-${idx}`,
    unitLabel: 'Grade 4 · Unit 5 · Unit Conversions',
    standard: '4.MD.A.1–2',
    prompt: prob.prompt,
    hint: `1 ${prob.spec.fromUnit} = ${prob.spec.factor} ${prob.spec.toUnit}. Larger units split into MORE smaller units, so multiply!`,
    inputKind: 'number',
    placeholder: prob.spec.toUnit,
    expectedDisplay: String(prob.answer),
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: 'Enter a whole number greater than or equal to 0.' };
      const fb = checkConversionGuess(prob.convId, prob.major, prob.minor, n);
      if (fb.ok) return { ok: true, feedback: fb.message };
      if (fb.kind === 'mixed-concat') {
        return {
          ok: false,
          feedback: `Watch out! Don't glue ${prob.major} and ${prob.minor} together. Convert ${prob.major} ${prob.spec.fromUnit} first, then add ${prob.minor} ${prob.spec.toUnit}.`,
        };
      }
      if (fb.kind === 'forgot-minor') {
        return {
          ok: false,
          feedback: `Close! You converted ${prob.major} ${prob.spec.fromUnit}, now don't forget to add the extra ${prob.minor} ${prob.spec.toUnit}!`,
        };
      }
      if (fb.kind === 'wrong-base10') {
        return {
          ok: false,
          feedback: `Check the conversion rule: 1 ${prob.spec.fromUnit} = ${prob.spec.factor} ${prob.spec.toUnit} (multiply by ${prob.spec.factor}).`,
        };
      }
      if (fb.kind === 'divided-or-unchanged') {
        return {
          ok: false,
          feedback: `Larger units (${prob.spec.fromUnit}) split into MORE smaller units (${prob.spec.toUnit}), so multiply by ${prob.spec.factor} instead of dividing.`,
        };
      }
      return {
        ok: false,
        feedback: `Multiply ${prob.major} × ${prob.spec.factor}${prob.minor > 0 ? `, then add ${prob.minor}` : ''}.`,
      };
    },
  };
}

export function buildG4Unit6(rng: () => number, idx: number): ExitTicketQuestion {
  if (idx % 2 === 0) {
    const sol =
      rng() < 0.5
        ? (() => {
            const { a, b } = generateMultiply1dProblem('mixed', rng);
            return solveMultiply1d(a, b);
          })()
        : (() => {
            const { a, b } = generateMultiply2dProblem(rng);
            return solveMultiply2d(a, b);
          })();
    return {
      id: `g4u6-${idx}`,
      unitLabel: 'Grade 4 · Unit 6 · Multi-Digit Multiplication',
      standard: '4.NBT.B.5',
      prompt: `Multiply: ${formatInt(sol.a)} × ${sol.b} = ?`,
      hint: 'Break each factor by place value into an area model, find all partial products, and add them carefully.',
      inputKind: 'number',
      placeholder: 'product',
      expectedDisplay: formatInt(sol.product),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Enter a whole number for the product.' };
        if (n === sol.product) return { ok: true, feedback: `Exact! ${sol.sumEquation}.` };
        if (n > 0) {
          let scaled = n;
          while (scaled < sol.product) scaled *= 10;
          if (scaled === sol.product) {
            return {
              ok: false,
              feedback: 'Watch your place-value zeros! Double-check how many trailing zeros each partial product needs.',
            };
          }
          let scaledExp = sol.product;
          while (scaledExp < n) scaledExp *= 10;
          if (scaledExp === n) {
            return {
              ok: false,
              feedback: 'Too many zeros! Check the place-value zeros on each partial product.',
            };
          }
        }
        return {
          ok: false,
          feedback:
            n < sol.product
              ? 'Too small — check each partial product by place value and line up your addition.'
              : 'Too big — check each partial product and your place-value zeros.',
        };
      },
    };
  }

  const { dividend, divisor } = generateDivide1dProblem(
    { digits: '4', remainderMode: 'exact' },
    rng
  );
  const sol = solveDivide1d(dividend, divisor);
  return {
    id: `g4u6-${idx}`,
    unitLabel: 'Grade 4 · Unit 6 · 4-Digit Division',
    standard: '4.NBT.B.6',
    prompt: `Divide: ${formatInt(dividend)} ÷ ${divisor} = ?`,
    hint: `Work left to right through Thousands, Hundreds, Tens, and Ones — write 0 whenever a box is smaller than ${divisor}!`,
    inputKind: 'number',
    placeholder: 'quotient',
    expectedDisplay: formatInt(sol.quotient),
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: 'Enter a whole number for the quotient.' };
      const fb = getDivisionSprintFeedback(sol, n, 0);
      return { ok: fb.ok, feedback: fb.message };
    },
  };
}

export function buildG4Unit7(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;
  if (mode === 0) {
    if (rng() < 0.5) {
      const deg = pick(rng, [25, 35, 45, 75, 90, 105, 125, 135, 160, 180]);
      const cls = classifyAngle(deg);
      const expected = cls.charAt(0).toUpperCase() + cls.slice(1);
      return {
        id: `g4u7-${idx}`,
        unitLabel: 'Grade 4 · Unit 7 · Classify Angles',
        standard: '4.G.A.1',
        prompt: `An angle measures ${deg}°. Classify it.`,
        hint: `Compare ${deg}° to a 90° square corner and a 180° flat line.`,
        inputKind: 'choice',
        choices: ['Acute', 'Right', 'Obtuse', 'Straight'],
        expectedDisplay: expected,
        checkAnswer: (raw) => {
          const guess = raw.trim();
          if (guess === expected) {
            return { ok: true, feedback: `Correct! ${deg}° is ${expected.toLowerCase()}.` };
          }
          return {
            ok: false,
            feedback: `Compare ${deg}° against 90° (square corner) and 180° (flat line): less than 90° is smaller than a corner, 90° is a square corner, between 90° and 180° is wider than a corner, and 180° is a flat line.`,
          };
        },
      };
    }

    const turn = pick(rng, [
      { label: '1/4', deg: 90 },
      { label: '1/2', deg: 180 },
      { label: '3/4', deg: 270 },
      { label: '1/6', deg: 60 },
      { label: '1/3', deg: 120 },
      { label: '1/12', deg: 30 },
      { label: '1/8', deg: 45 },
    ]);
    return {
      id: `g4u7-${idx}`,
      unitLabel: 'Grade 4 · Unit 7 · Circle Angle Turns',
      standard: '4.MD.C.5',
      prompt: `An angle turns through ${turn.label} of a full circle (360°). How many degrees is that?`,
      hint: `Divide a full circle by the denominator of ${turn.label}, then multiply by the numerator.`,
      inputKind: 'number',
      placeholder: 'degrees',
      expectedDisplay: String(turn.deg),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Enter a whole-number degree measure.' };
        if (n === turn.deg) {
          return { ok: true, feedback: `Spot on! ${turn.label} of 360° = ${turn.deg}°.` };
        }
        return {
          ok: false,
          feedback: `Split a full circle into equal parts matching the denominator of ${turn.label}.`,
        };
      },
    };
  }

  if (mode === 1) {
    const context = pick(rng, ['right-90', 'straight-180', 'custom'] as const);
    const partA =
      context === 'right-90'
        ? randInt(rng, 3, 14) * 5
        : context === 'straight-180'
          ? randInt(rng, 5, 28) * 5
          : randInt(rng, 4, 14) * 5;
    const partB = randInt(rng, 5, 16) * 5;
    const unknown: 'partA' | 'partB' = rng() < 0.5 ? 'partA' : 'partB';
    const solved = solveAngleSum({ partA, partB, unknown, context });
    const known = unknown === 'partA' ? solved.partB : solved.partA;
    const prompt =
      solved.context === 'right-90'
        ? `Two adjacent angles form a 90° right angle. One angle measures ${known}°. Find the missing angle in degrees.`
        : solved.context === 'straight-180'
          ? `Two adjacent angles form a 180° straight line. One angle measures ${known}°. Find the missing angle in degrees.`
          : `Two adjacent angles combine to ${solved.total}°. One angle measures ${known}°. Find the missing angle in degrees.`;

    return {
      id: `g4u7-${idx}`,
      unitLabel: 'Grade 4 · Unit 7 · Additive Angle Sums',
      standard: '4.MD.C.7',
      prompt,
      hint: 'Both adjacent angles add up to the whole angle. Subtract the given angle part from the whole.',
      inputKind: 'number',
      placeholder: 'degrees',
      expectedDisplay: String(solved.missingValue),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null || n <= 0 || n > 360) {
          return { ok: false, feedback: 'Enter a whole-number angle measure greater than 0°.' };
        }
        if (n === solved.missingValue) {
          return {
            ok: true,
            feedback: getAngleSumFeedback({
              total: solved.total,
              known,
              expected: solved.missingValue,
              guess: n,
              unknown,
            }).message,
          };
        }
        if (n === solved.total + known) {
          return {
            ok: false,
            feedback: 'You added the two angles instead of subtracting! Subtract the given part from the whole angle.',
          };
        }
        return {
          ok: false,
          feedback: 'Subtract the known angle part from the combined whole angle to find the missing part.',
        };
      },
    };
  }

  const symmetryShapes = G4_SHAPES.filter((s) =>
    [
      'square',
      'rectangle',
      'rhombus',
      'equilateral-triangle',
      'trapezoid',
      'scalene-triangle',
      'parallelogram',
      'regular-hexagon',
    ].includes(s.id)
  );
  const shape = pick(rng, symmetryShapes);
  return {
    id: `g4u7-${idx}`,
    unitLabel: 'Grade 4 · Unit 7 · Lines of Symmetry',
    standard: '4.G.A.3',
    prompt: `How many lines of symmetry does ${withIndefiniteArticle(shape.name)} ${shape.name} have?`,
    hint: `Imagine folding the ${shape.name.toLowerCase()} in half so both sides match corner-to-corner and edge-to-edge. Watch out for diagonals on non-square rectangles!`,
    inputKind: 'number',
    placeholder: 'lines',
    expectedDisplay: String(shape.symmetryCount),
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null || n < 0 || n > 12) {
        return { ok: false, feedback: 'Enter a whole number of lines of symmetry (0 or more).' };
      }
      const fb = getShapeSymmetryFeedback(shape.id, n);
      if (fb.ok) return { ok: true, feedback: fb.message };
      if (fb.kind === 'rectangle-diagonal-trap') {
        return {
          ok: false,
          feedback:
            'Watch out for the rectangle diagonal trap! A non-square rectangle only folds evenly across its midlines — diagonals leave corners sticking out.',
        };
      }
      if (fb.kind === 'parallelogram-trap') {
        return {
          ok: false,
          feedback:
            'Careful! Even though opposite sides are equal, a slanted parallelogram does not match corner-to-corner along midlines or diagonals.',
        };
      }
      if (fb.kind === 'rhombus-trap') {
        return {
          ok: false,
          feedback:
            'Try folding a non-square rhombus along its diagonals vs. its side midlines — only the diagonal folds align!',
        };
      }
      return {
        ok: false,
        feedback: `Count how many fold lines make both halves of ${withIndefiniteArticle(shape.name)} ${shape.name.toLowerCase()} match edge-to-edge.`,
      };
    },
  };
}

export const G4_UNIT_BUILDERS: Record<Extract<SingleExitTicketTopic, `g4-unit-${number}`>, (rng: () => number, idx: number) => ExitTicketQuestion> = {
  'g4-unit-1': buildG4Unit1,
  'g4-unit-2': buildG4Unit2,
  'g4-unit-3': buildG4Unit3,
  'g4-unit-4': buildG4Unit4,
  'g4-unit-5': buildG4Unit5,
  'g4-unit-6': buildG4Unit6,
  'g4-unit-7': buildG4Unit7,
};
