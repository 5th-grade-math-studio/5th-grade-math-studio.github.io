import { withIndefiniteArticle } from '../../utils/grammar.ts';
import type { WarmUpRoutine, WarmUpUnitNumber } from '../warmUp.ts';
import {
  STUDENTS,
  randInt,
  pick,
  formatCommaInt,
  formatHundredths,
  roundIntAt,
  denWord,
  formatUnitParts,
  pluralize,
  type PromptTemplateFn,
} from './helpers.ts';

function computeFactorPairs(n: number): string[] {
  const pairs: string[] = [];
  for (let i = 1; i * i <= n; i += 1) {
    if (n % i === 0) pairs.push(`${i} × ${n / i}`);
  }
  return pairs;
}

const G4_U1_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const n = pick(rng, [18, 20, 24, 28, 30, 32, 36, 40, 42, 48] as const);
      const pairs = computeFactorPairs(n);
      const totalFactors = pairs.reduce((sum, p) => {
        const [a, b] = p.split(' × ');
        return sum + (a === b ? 1 : 2);
      }, 0);
      return {
        headline: `All Factor Pairs of ${n}`,
        stimulus: `Name every whole-number factor pair that multiplies to ${n}.`,
        visual: {
          kind: 'equation-card',
          expression: `? × ? = ${n}`,
          note: `Test factors in order: 1, 2, 3, 4...`,
        },
        talkQuestions: [
          `How do you know when you have found ALL factor pairs of ${n} without missing any?`,
          `Is ${n} prime or composite? How do you know?`,
        ],
        revealAnswer: `${pairs.join(', ')} (${totalFactors} factors total)`,
        revealStrategies: [
          `Check each whole number from 1 upward: ${pairs.join(', ')}.`,
          `Because ${n} has more than 2 factors, it is composite.`,
        ],
      };
    },
    (rng) => {
      const specs = [
        { a: 2, b: 3, step: 3, max: 12, lcm: 6 },
        { a: 3, b: 4, step: 4, max: 24, lcm: 12 },
        { a: 2, b: 5, step: 5, max: 20, lcm: 10 },
        { a: 3, b: 5, step: 5, max: 30, lcm: 15 },
        { a: 4, b: 6, step: 6, max: 24, lcm: 12 },
      ] as const;
      const s = pick(rng, specs);
      const markers: Array<{ pos: number; label: string }> = [];
      for (let x = 0; x <= s.max; x += s.step) {
        markers.push({ pos: x, label: String(x) });
      }
      return {
        headline: `Common Multiples of ${s.a} and ${s.b} (0–${s.max})`,
        stimulus: `The number line marks multiples of ${s.b}. Which nonzero numbers on this line are ALSO multiples of ${s.a}?`,
        visual: {
          kind: 'number-line',
          min: 0,
          max: s.max,
          stepLabel: `Multiples of ${s.b} from 0 to ${s.max}`,
          markers,
        },
        talkQuestions: [
          `Which marked multiples of ${s.b} can also be divided evenly by ${s.a}?`,
          'What pattern do you notice between the first common multiple and the second?',
        ],
        revealAnswer: `${s.lcm} and ${s.lcm * 2}`,
        revealStrategies: [
          `Test each multiple of ${s.b} for divisibility by ${s.a}: ${s.lcm} and ${s.lcm * 2}.`,
          `Every common multiple is a multiple of the least common multiple (${s.lcm}).`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const oddComposites = [
        { n: 9, f1: 3, f2: 3 },
        { n: 15, f1: 3, f2: 5 },
        { n: 21, f1: 3, f2: 7 },
        { n: 25, f1: 5, f2: 5 },
        { n: 27, f1: 3, f2: 9 },
        { n: 33, f1: 3, f2: 11 },
        { n: 35, f1: 5, f2: 7 },
        { n: 39, f1: 3, f2: 13 },
        { n: 45, f1: 5, f2: 9 },
        { n: 49, f1: 7, f2: 7 },
      ] as const;
      const c = pick(rng, oddComposites);
      return {
        headline: `Odd-Is-Prime Trap: Is ${c.n} Prime?`,
        stimulus: `${student} claimed "${c.n} is prime because ${c.n} is odd." Explain why ${student} is mistaken.`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${c.n} is prime.`,
          steps: [`${c.n} is not divisible by 2`, `So ${c.n} must be prime!`],
        },
        talkQuestions: [
          'Does being odd automatically make a number prime?',
          `What rectangle dimensions other than 1 × ${c.n} have area ${c.n}?`,
        ],
        revealAnswer: `${c.n} is composite because ${c.f1} × ${c.f2} = ${c.n} (it has more than 2 factors).`,
        revealStrategies: [
          `${c.n} = ${c.f1} × ${c.f2}, so it has factors besides 1 and ${c.n}.`,
          'Prime means exactly 2 factors — odd numbers can still be composite!',
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const n = pick(rng, [6, 8, 9, 12, 15] as const);
      const k = randInt(rng, 2, 4);
      const m = n * k;
      return {
        headline: `Factor vs. Multiple: ${n} and ${m}`,
        stimulus: `${student} wrote: "${m} is a factor of ${n}." Spot and fix the vocabulary mix-up.`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${m} is a factor of ${n}.`,
          steps: [`${n} × ${k} = ${m}`, `So ${m} is a factor of ${n}?`],
        },
        talkQuestions: [
          `Can a factor of ${n} be larger than ${n}?`,
          `Which number is the factor, and which number is the multiple?`,
        ],
        revealAnswer: `${m} is a MULTIPLE of ${n}; ${n} is a FACTOR of ${m}.`,
        revealStrategies: [
          `Factors divide evenly into a number (${n} divides ${m}); multiples are skip-counted products (${m} = ${n} × ${k}).`,
          `Check: factors of ${n} are ≤ ${n}, whereas ${m} > ${n}.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const p = pick(rng, [7, 11, 13, 17, 19] as const);
      const c = pick(rng, [12, 16, 18, 20, 24] as const);
      const cPairs = computeFactorPairs(c);
      return {
        headline: `Factor Rectangles: ${p} vs. ${c}`,
        stimulus: `Compare the number of whole-number rectangles for ${p}, ${c}, and 1. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Number', 'Rectangles (Factor Pairs)', 'Classification'],
          rows: [
            ['1', '1 × 1 (1 rectangle)', 'Neither'],
            [String(p), `1 × ${p} (1 rectangle)`, 'Prime'],
            [String(c), `${cPairs.join(', ')} (${cPairs.length} rectangles)`, '?'],
          ],
        },
        talkQuestions: [
          `Why does ${p} only make 1 rectangle, while ${c} makes ${cPairs.length}?`,
          'Why is 1 classified as neither prime nor composite?',
        ],
        revealAnswer: `${c} is composite (${cPairs.length} factor rectangles); prime numbers have exactly 2 distinct factors.`,
        revealStrategies: [
          `Count distinct factors: 1 has 1 factor, ${p} has 2 factors, and ${c} has more than 2 factors (composite).`,
          `${c} can form ${cPairs.length} different rectangles: ${cPairs.join(', ')}.`,
        ],
      };
    },
    (rng) => {
      const clues = [
        { M: 24, d: 6, lo: 7, hi: 20, ans: 12 },
        { M: 36, d: 9, lo: 10, hi: 30, ans: 18 },
        { M: 30, d: 5, lo: 11, hi: 20, ans: 15 },
        { M: 28, d: 7, lo: 8, hi: 20, ans: 14 },
        { M: 32, d: 8, lo: 9, hi: 25, ans: 16 },
        { M: 40, d: 10, lo: 11, hi: 30, ans: 20 },
      ] as const;
      const cl = pick(rng, clues);
      return {
        headline: `Mystery Factor Clue (Factor of ${cl.M})`,
        stimulus: `I am a factor of ${cl.M}, a multiple of ${cl.d}, and strictly between ${cl.lo} and ${cl.hi}. What number am I?`,
        visual: {
          kind: 'equation-card',
          expression: `Factor of ${cl.M} · Multiple of ${cl.d}`,
          note: `Range: strictly between ${cl.lo} and ${cl.hi}`,
        },
        talkQuestions: [
          `Which multiples of ${cl.d} fall between ${cl.lo} and ${cl.hi}?`,
          `Which of those also divide evenly into ${cl.M}?`,
        ],
        revealAnswer: `Mystery number: ${cl.ans}`,
        revealStrategies: [
          `Multiples of ${cl.d} in (${cl.lo}, ${cl.hi}) narrow the candidates; only ${cl.ans} is also a factor of ${cl.M}.`,
          `Check: ${cl.M} ÷ ${cl.ans} = ${cl.M / cl.ans} and ${cl.ans} ÷ ${cl.d} = ${cl.ans / cl.d}.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const sq = pick(rng, [9, 49] as const);
      const m5 = pick(rng, [10, 20, 30, 40] as const);
      const p2 = pick(rng, [11, 13, 17, 19, 23] as const);
      return {
        headline: `Four Numbers: 2, ${sq}, ${m5}, ${p2}`,
        stimulus: `Compare the four numbers 2, ${sq}, ${m5}, and ${p2}. Which number doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: '2', sublabel: 'Single digit', whyUnique: 'Only even prime number.' },
          { label: 'B', display: String(sq), sublabel: 'Odd square', whyUnique: 'Only odd composite number.' },
          { label: 'C', display: String(m5), sublabel: 'Multiple of 10', whyUnique: 'Only even composite number (multiple of 5 and 10).' },
          { label: 'D', display: String(p2), sublabel: '2-digit prime', whyUnique: 'Only two-digit prime number.' },
        ],
        talkQuestions: [
          'Which two numbers are prime? Which two are composite?',
          'Which two are even? Which two are odd?',
        ],
        revealAnswer: 'Every number A, B, C, or D has a unique factor-and-parity trait!',
        revealStrategies: [
          'A (2): Only even prime.',
          `B (${sq}): Only odd composite.`,
          `C (${m5}): Only even composite (and multiple of 5/10).`,
          `D (${p2}): Only two-digit prime.`,
        ],
      };
    },
    (rng) => {
      const p = pick(rng, [7, 11, 13, 17] as const);
      const sq = pick(rng, [9, 25, 49] as const);
      const cEven = pick(rng, [12, 18, 20] as const);
      const cOdd = pick(rng, [15, 21, 33] as const);
      const fmtList = (n: number) => {
        const fs: number[] = [];
        for (let i = 1; i <= n; i += 1) if (n % i === 0) fs.push(i);
        return fs.join(', ');
      };
      return {
        headline: `Four Factor Lists (${p}, ${sq}, ${cEven}, ${cOdd})`,
        stimulus: `Compare the factor lists for ${p}, ${sq}, ${cEven}, and ${cOdd}. Which factor list doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: fmtList(p), sublabel: `Factors of ${p}`, whyUnique: `Only list with exactly 2 factors (prime).` },
          { label: 'B', display: fmtList(sq), sublabel: `Factors of ${sq}`, whyUnique: 'Only list with 3 factors (odd count — square number).' },
          { label: 'C', display: fmtList(cEven), sublabel: `Factors of ${cEven}`, whyUnique: 'Only list for an even composite number (6 factors).' },
          { label: 'D', display: fmtList(cOdd), sublabel: `Factors of ${cOdd}`, whyUnique: 'Only list with 4 factors, all odd.' },
        ],
        talkQuestions: [
          'Count how many factors are in each list — why does B have an odd number of factors?',
          'Which list includes the factor 2?',
        ],
        revealAnswer: 'Any of A, B, C, or D stands out!',
        revealStrategies: [
          `A: Only prime (2 factors).`,
          `B: Only square number (3 factors).`,
          `C: Only even number (6 factors).`,
          `D: Only odd non-square composite (4 odd factors).`,
        ],
      };
    },
  ],
};

const G4_U2_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const den = pick(rng, [6, 8, 10, 12] as const);
      let num = randInt(rng, 1, den - 1);
      if (num * 2 === den) num += 1;
      const rel = num * 2 < den ? 'less than' : 'greater than';
      return {
        headline: `Compare ${num}/${den} to Benchmark 1/2`,
        stimulus: `Is ${num}/${den} less than or greater than 1/2? Explain mentally.`,
        visual: {
          kind: 'number-line',
          min: 0,
          max: 1,
          stepLabel: `Benchmark 1/2 on 0–1`,
          markers: [
            { pos: 0, label: '0' },
            { pos: 0.5, label: '1/2', highlight: true },
            { pos: 1, label: '1' },
          ],
        },
        talkQuestions: [
          `How many ${denWord(den)} make exactly 1/2?`,
          `Compare ${num} to ${den / 2} — which side of 1/2 does ${num}/${den} land on?`,
        ],
        revealAnswer: `${num}/${den} is ${rel} 1/2`,
        revealStrategies: [
          `Half of ${den} is ${den / 2}, so 1/2 = ${den / 2}/${den}. Since ${num} ${num * 2 < den ? '<' : '>'} ${den / 2}, ${num}/${den} is ${rel} 1/2.`,
          `Compare 2 × ${num} = ${2 * num} against ${den}: ${2 * num} ${2 * num < den ? '<' : '>'} ${den}.`,
        ],
      };
    },
    (rng) => {
      const options = [
        { n: 1, d: 2, scale: 2 },
        { n: 1, d: 2, scale: 3 },
        { n: 1, d: 2, scale: 4 },
        { n: 1, d: 2, scale: 5 },
        { n: 1, d: 2, scale: 6 },
        { n: 1, d: 3, scale: 2 },
        { n: 1, d: 3, scale: 4 },
        { n: 2, d: 3, scale: 2 },
        { n: 2, d: 3, scale: 4 },
        { n: 1, d: 4, scale: 2 },
        { n: 1, d: 4, scale: 3 },
        { n: 3, d: 4, scale: 2 },
        { n: 3, d: 4, scale: 3 },
        { n: 2, d: 5, scale: 2 },
        { n: 3, d: 5, scale: 2 },
        { n: 1, d: 6, scale: 2 },
        { n: 5, d: 6, scale: 2 },
      ] as const;
      const b = pick(rng, options);
      const scale = b.scale;
      const targetDen = b.d * scale;
      const targetNum = b.n * scale;
      return {
        headline: `Equivalent Numerator: ${b.n}/${b.d} = ?/${targetDen}`,
        stimulus: `Find the missing numerator that makes ${b.n}/${b.d} equivalent to ?/${targetDen}.`,
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: `${b.n}/${b.d}`, num: b.n, den: b.d, tone: 'indigo' },
            { label: `?/${targetDen}`, num: targetNum, den: targetDen, tone: 'teal', hideCountBeforeReveal: true },
          ],
        },
        talkQuestions: [
          `By what factor did the denominator grow from ${b.d} to ${targetDen}?`,
          'How must the numerator change to keep the shaded length identical?',
        ],
        revealAnswer: `${targetNum}/${targetDen}`,
        revealStrategies: [
          `Multiply numerator and denominator by ${scale}: (${b.n} × ${scale})/(${b.d} × ${scale}) = ${targetNum}/${targetDen}.`,
          `Each 1/${b.d} unit splits into ${scale} smaller parts of size 1/${targetDen}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const options = [
        { n: 1, d: 2, k: 2 },
        { n: 1, d: 2, k: 3 },
        { n: 1, d: 2, k: 4 },
        { n: 1, d: 3, k: 2 },
        { n: 2, d: 3, k: 2 },
        { n: 1, d: 4, k: 2 },
        { n: 3, d: 4, k: 2 },
        { n: 1, d: 6, k: 2 },
        { n: 5, d: 6, k: 2 },
      ] as const;
      const b = pick(rng, options);
      const k = b.k;
      return {
        headline: `Add-vs.-Multiply Equivalence: ${b.n}/${b.d}`,
        stimulus: `${student} tried to find a fraction equivalent to ${b.n}/${b.d} by adding ${k} to top and bottom. Spot the error!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${b.n}/${b.d} = ${b.n + k}/${b.d + k}`,
          steps: [`Added ${k} to numerator: ${b.n} + ${k} = ${b.n + k}`, `Added ${k} to denominator: ${b.d} + ${k} = ${b.d + k}`],
        },
        talkQuestions: [
          `Compare ${b.n}/${b.d} and ${b.n + k}/${b.d + k} against 1/2 — are they really equal?`,
          'Which operation creates equivalent fractions?',
        ],
        revealAnswer: `You must MULTIPLY both top and bottom by the same number, not add ${k} (true equivalent: ${b.n * k}/${b.d * k}).`,
        revealStrategies: [
          `Adding ${k} changes the value; multiplying both parts by ${k} gives ${b.n * k}/${b.d * k}.`,
          `Equivalent fractions preserve the ratio between numerator and denominator via × or ÷.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const pairs = [
        { n1: 3, d1: 4, n2: 5, d2: 6 },
        { n1: 2, d1: 3, n2: 4, d2: 5 },
        { n1: 4, d1: 5, n2: 7, d2: 8 },
        { n1: 5, d1: 6, n2: 9, d2: 10 },
      ] as const;
      const p = pick(rng, pairs);
      return {
        headline: `Distance-From-1 Trap: ${p.n1}/${p.d1} vs. ${p.n2}/${p.d2}`,
        stimulus: `${student} said ${p.n1}/${p.d1} and ${p.n2}/${p.d2} are equal because both are 1 piece away from 1 whole. Fix this!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${p.n1}/${p.d1} = ${p.n2}/${p.d2}`,
          steps: [
            `${p.n1}/${p.d1} is 1/${p.d1} away from 1`,
            `${p.n2}/${p.d2} is 1/${p.d2} away from 1`,
            'Both are 1 piece short, so they are equal?',
          ],
        },
        talkQuestions: [
          `Are the missing pieces 1/${p.d1} and 1/${p.d2} the same size?`,
          `Which fraction is closer to 1 whole?`,
        ],
        revealAnswer: `${p.n2}/${p.d2} is greater because 1/${p.d2} is a smaller missing piece from 1 than 1/${p.d1}.`,
        revealStrategies: [
          `Since 1/${p.d2} < 1/${p.d1}, ${p.n2}/${p.d2} is closer to 1 whole and therefore greater.`,
          `Think of a pie missing 1/${p.d2} vs. missing a larger 1/${p.d1} slice.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const chains = [
        { n: 1, d: 2, factors: [1, 2, 3, 6] as readonly number[] },
        { n: 1, d: 4, factors: [1, 2, 3, 25] as readonly number[] },
        { n: 3, d: 4, factors: [1, 2, 3, 25] as readonly number[] },
        { n: 1, d: 3, factors: [1, 2, 4] as readonly number[] },
        { n: 2, d: 3, factors: [1, 2, 4] as readonly number[] },
        { n: 2, d: 5, factors: [1, 2, 20] as readonly number[] },
        { n: 3, d: 5, factors: [1, 2, 20] as readonly number[] },
      ] as const;
      const c = pick(rng, chains);
      const lastF = c.factors[c.factors.length - 1];
      const rows = c.factors.map((f, idx) => [
        `× ${f}`,
        idx === c.factors.length - 1 ? '?' : `${c.n * f}/${c.d * f}`,
        'Yes',
      ]);
      return {
        headline: `Equivalence Chain for ${c.n}/${c.d}`,
        stimulus: `Study this equivalence chain for ${c.n}/${c.d}. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Multiplier', 'Fraction', 'Same Value?'],
          rows,
        },
        talkQuestions: [
          'What pattern do the numerators follow? What pattern do the denominators follow?',
          `What fraction belongs in the × ${lastF} row?`,
        ],
        revealAnswer: `${c.n * lastF}/${c.d * lastF}; every equivalent fraction multiplies numerator and denominator by the same factor.`,
        revealStrategies: [
          `Multiply top and bottom by ${lastF}: ${c.n * lastF}/${c.d * lastF}.`,
          `Each row scales both parts equally: ${c.factors.map((f) => `×${f}`).join(', ')}.`,
        ],
      };
    },
    (rng) => {
      const lessPairs = [
        { n: 2, d: 5 },
        { n: 3, d: 8 },
        { n: 4, d: 10 },
        { n: 5, d: 12 },
      ] as const;
      const greaterPairs = [
        { n: 4, d: 6 },
        { n: 5, d: 8 },
        { n: 7, d: 10 },
        { n: 7, d: 12 },
      ] as const;
      const a = pick(rng, lessPairs);
      const b = pick(rng, greaterPairs);
      return {
        headline: `Bars Around 1/2: ${a.n}/${a.d} vs. ${b.n}/${b.d}`,
        stimulus: `Compare ${a.n}/${a.d} and ${b.n}/${b.d} against the 1/2 benchmark bar. What do you notice and wonder?`,
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: `${a.n}/${a.d}`, num: a.n, den: a.d, tone: 'amber' },
            { label: '1/2 benchmark', num: 1, den: 2, tone: 'indigo' },
            { label: `${b.n}/${b.d}`, num: b.n, den: b.d, tone: 'teal' },
          ],
        },
        talkQuestions: [
          'Which bar stops short of 1/2, and which extends past 1/2?',
          'How can 1/2 compare these two fractions without finding a common denominator?',
        ],
        revealAnswer: `${b.n}/${b.d} is greater because it is more than 1/2, while ${a.n}/${a.d} is less than 1/2.`,
        revealStrategies: [
          `Use 1/2 as a bridge: ${a.n}/${a.d} < 1/2 < ${b.n}/${b.d}.`,
          `Half of ${a.d} is ${a.d / 2} (${a.n} < ${a.d / 2}), while half of ${b.d} is ${b.d / 2} (${b.n} > ${b.d / 2}).`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const d1 = pick(rng, [3, 4, 5, 6] as const);
      const d2 = pick(rng, [3, 4, 5, 6] as const);
      const h = pick(rng, [2, 3, 4, 5] as const);
      const d3 = pick(rng, [3, 4, 5, 6] as const);
      return {
        headline: `Four Benchmark Fractions (${h}/${2 * h} & Friends)`,
        stimulus: `Compare 0/${d1}, 1/${d2}, ${h}/${2 * h}, and ${d3 - 1}/${d3}. Which benchmark fraction doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `0/${d1}`, sublabel: 'Zero', whyUnique: 'Only fraction equal to 0.' },
          { label: 'B', display: `1/${d2}`, sublabel: 'Unit fraction', whyUnique: 'Only fraction strictly between 0 and 1/2.' },
          { label: 'C', display: `${h}/${2 * h}`, sublabel: 'Half', whyUnique: 'Only fraction equal to 1/2.' },
          { label: 'D', display: `${d3 - 1}/${d3}`, sublabel: 'Near 1', whyUnique: 'Only fraction strictly greater than 1/2.' },
        ],
        talkQuestions: [
          'Order the four fractions from least to greatest.',
          'Which fraction equals 1/2?',
        ],
        revealAnswer: 'Every fraction A, B, C, or D sits in a distinct benchmark region!',
        revealStrategies: [
          'A: Equal to 0.',
          'B: Between 0 and 1/2.',
          'C: Equal to 1/2.',
          'D: Greater than 1/2.',
        ],
      };
    },
    (rng) => {
      const families = [
        { bN: 1, bD: 3, s2: 2, s3: 4, oN: 3, oD: 8 },
        { bN: 2, bD: 3, s2: 2, s3: 4, oN: 5, oD: 8 },
        { bN: 3, bD: 4, s2: 2, s3: 3, oN: 4, oD: 6 },
        { bN: 2, bD: 5, s2: 2, s3: 20, oN: 3, oD: 8 },
        { bN: 3, bD: 5, s2: 2, s3: 20, oN: 5, oD: 8 },
      ] as const;
      const f = pick(rng, families);
      return {
        headline: `Fraction Cards Around ${f.bN}/${f.bD}`,
        stimulus: `Compare ${f.bN}/${f.bD}, ${f.bN * f.s2}/${f.bD * f.s2}, ${f.oN}/${f.oD}, and ${f.bN * f.s3}/${f.bD * f.s3}. Which fraction card doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${f.bN}/${f.bD}`, sublabel: 'Simplest', whyUnique: `Only card with denominator ${f.bD} (simplest form).` },
          { label: 'B', display: `${f.bN * f.s2}/${f.bD * f.s2}`, sublabel: `Scaled ×${f.s2}`, whyUnique: `Only card with denominator ${f.bD * f.s2}.` },
          { label: 'C', display: `${f.oN}/${f.oD}`, sublabel: 'Check me!', whyUnique: `Only fraction NOT equivalent to ${f.bN}/${f.bD}.` },
          { label: 'D', display: `${f.bN * f.s3}/${f.bD * f.s3}`, sublabel: `Scaled ×${f.s3}`, whyUnique: `Only card with denominator ${f.bD * f.s3}.` },
        ],
        talkQuestions: [
          `Which three cards are equivalent to ${f.bN}/${f.bD}?`,
          `How does comparing to ${f.bN}/${f.bD} spot card C?`,
        ],
        revealAnswer: 'Any of A, B, C, or D has a valid mathematical reason!',
        revealStrategies: [
          `A: Only denominator ${f.bD} (simplest form).`,
          `B: Only denominator ${f.bD * f.s2}.`,
          `C: Only non-equivalent fraction.`,
          `D: Only denominator ${f.bD * f.s3}.`,
        ],
      };
    },
  ],
};

const G4_U3_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const den = pick(rng, [4, 5, 6, 8, 10, 12] as const);
      let num = randInt(rng, 1, den - 1);
      if (num * 2 === den) num = num > 1 ? num - 1 : 1;
      const comp = den - num;
      return {
        headline: `Make 1 Whole From ${num}/${den}`,
        stimulus: `What fraction added to ${num}/${den} makes 1 whole?`,
        visual: {
          kind: 'equation-card',
          expression: `${num}/${den} + ? = 1`,
          note: `1 whole = ${den}/${den}`,
        },
        talkQuestions: [
          `How many ${denWord(den)} make 1 whole?`,
          `How many more ${denWord(den)} are needed from ${num}/${den} to reach ${den}/${den}?`,
        ],
        revealAnswer: `${comp}/${den}`,
        revealStrategies: [
          `Subtract from ${den}/${den}: ${den}/${den} − ${num}/${den} = ${comp}/${den}.`,
          `Count up from ${num} to ${den}: ${num} + ${comp} = ${den}, so ${comp}/${den} completes 1 whole.`,
        ],
      };
    },
    (rng) => {
      const k = randInt(rng, 2, 6);
      const den = pick(rng, [3, 4, 5, 6, 8] as const);
      const num = randInt(rng, 1, den - 1);
      const prodNum = k * num;
      return {
        headline: `Multiply: ${k} × ${num}/${den}`,
        stimulus: `Solve ${k} × ${num}/${den} mentally.`,
        visual: {
          kind: 'equation-card',
          expression: `${k} × ${num}/${den} = ?`,
          note: `${k} copies of ${formatUnitParts(num, den)}`,
        },
        talkQuestions: [
          'When you repeat a fraction, does the size of each piece (denominator) change?',
          `How many total ${denWord(den)} do ${k} copies of ${num}/${den} make?`,
        ],
        revealAnswer: `${prodNum}/${den}`,
        revealStrategies: [
          `Multiply whole × numerator and keep the denominator: (${k} × ${num})/${den} = ${prodNum}/${den}.`,
          `Add ${num}/${den} repeatedly ${k} times to get ${prodNum}/${den}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const den = pick(rng, [4, 5, 6, 8] as const);
      const a = randInt(rng, 1, den - 2);
      const b = randInt(rng, 1, den - a);
      const wrongDen = den * 2;
      return {
        headline: `Denominator Check: ${a}/${den} + ${b}/${den}`,
        stimulus: `${student} added ${a}/${den} + ${b}/${den} and got ${a + b}/${wrongDen}. Spot the error!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${a}/${den} + ${b}/${den} = ${a + b}/${wrongDen}`,
          steps: [`Top: ${a} + ${b} = ${a + b}`, `Bottom: ${den} + ${den} = ${wrongDen}`],
        },
        talkQuestions: [
          `If you join ${formatUnitParts(a, den)} and ${formatUnitParts(b, den)}, does the piece size shrink to ${denWord(wrongDen)}?`,
          'Which part of the fraction stays the same when adding like denominators?',
        ],
        revealAnswer: `${a + b}/${den} (keep the denominator ${den}; never add denominators).`,
        revealStrategies: [
          `Like denominators count pieces of the same size: (${a} + ${b})/${den} = ${a + b}/${den}.`,
          `Adding denominators would shrink 1/${den} pieces into 1/${wrongDen} pieces, which changes the unit.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const w1 = randInt(rng, 3, 6);
      const w2 = randInt(rng, 1, w1 - 1);
      const den = pick(rng, [4, 5, 6, 8] as const);
      const n1 = randInt(rng, 1, den - 2);
      const n2 = randInt(rng, n1 + 1, den - 1);
      const wrongFrac = n2 - n1;
      const trueW = w1 - 1 - w2;
      const trueN = den + n1 - n2;
      return {
        headline: `Mixed Subtraction: ${w1} ${n1}/${den} − ${w2} ${n2}/${den}`,
        stimulus: `${student} subtracted ${w1} ${n1}/${den} − ${w2} ${n2}/${den} and wrote ${w1 - w2} ${wrongFrac}/${den}. What went wrong?`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${w1} ${n1}/${den} − ${w2} ${n2}/${den} = ${w1 - w2} ${wrongFrac}/${den}`,
          steps: [
            `Wholes: ${w1} − ${w2} = ${w1 - w2}`,
            `Fractions: ${n2}/${den} − ${n1}/${den} = ${wrongFrac}/${den}`,
          ],
        },
        talkQuestions: [
          `Can you subtract ${n2}/${den} from ${n1}/${den} without regrouping?`,
          `If you trade 1 whole from ${w1} for ${den}/${den}, how many ${denWord(den)} do you have before subtracting?`,
        ],
        revealAnswer: `${trueW} ${trueN}/${den} (${student} flipped the fractions instead of regrouping 1 whole).`,
        revealStrategies: [
          `Regroup ${w1} ${n1}/${den} as ${w1 - 1} ${den + n1}/${den}, then subtract ${w2} ${n2}/${den} = ${trueW} ${trueN}/${den}.`,
          `Or count up from ${w2} ${n2}/${den} to ${w1} ${n1}/${den}: add ${den - n2}/${den} to ${w2 + 1}, then ${trueW} + ${n1}/${den}.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const den = pick(rng, [4, 5, 6, 8] as const);
      const num = pick(rng, [1, 2, 3].filter((n) => n < den));
      return {
        headline: `Repeated Copies of ${num}/${den}`,
        stimulus: `Examine this table of repeated copies of ${num}/${den}. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Copies', 'Repeated Addition', 'Total'],
          rows: [
            ['1×', `${num}/${den}`, `${num}/${den}`],
            ['2×', `${num}/${den} + ${num}/${den}`, `${2 * num}/${den}`],
            ['3×', `3 × ${num}/${den}`, `${3 * num}/${den}`],
            ['4×', `4 × ${num}/${den}`, '?'],
          ],
        },
        talkQuestions: [
          'What happens to the numerator in each row, and what happens to the denominator?',
          'What total belongs in the 4× row?',
        ],
        revealAnswer: `${4 * num}/${den}; multiplying by a whole number scales only the numerator.`,
        revealStrategies: [
          `4 × ${num}/${den} = (4 × ${num})/${den} = ${4 * num}/${den}.`,
          `Add ${num}/${den} four times: ${num}/${den} + ${num}/${den} + ${num}/${den} + ${num}/${den} = ${4 * num}/${den}.`,
        ],
      };
    },
    (rng) => {
      const den = pick(rng, [4, 5, 6, 8] as const);
      const num = randInt(rng, den + 2, 2 * den - 1);
      const rem = num - den;
      return {
        headline: `Three Ways to Break Apart ${num}/${den}`,
        stimulus: `All three bars show ${num}/${den} split at different points. What do you notice and wonder?`,
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: `${den}/${den} + ${rem}/${den}`, num, den, tone: 'amber', splitAt: den },
            { label: `${den - 1}/${den} + ${rem + 1}/${den}`, num, den, tone: 'indigo', splitAt: den - 1 },
            { label: `1/${den} + ${num - 1}/${den}`, num, den, tone: 'teal', splitAt: 1 },
          ],
        },
        talkQuestions: [
          `Why is the top split (${den}/${den} + ${rem}/${den}) especially useful for writing a mixed number?`,
          'Do all three bars have the exact same total shaded length?',
        ],
        revealAnswer: `All three equal ${num}/${den} (or 1 and ${rem}/${den}).`,
        revealStrategies: [
          `${den}/${den} = 1 whole, so ${num}/${den} = 1 ${rem}/${den}.`,
          `Every bar shades ${num} pieces of size 1/${den}, split at different breakpoints.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const den = pick(rng, [4, 6, 8] as const);
      const target = den + 2; // 6, 8, 10 (all even)
      const halfT = target / 2;
      return {
        headline: `Four Fraction Expressions Around ${target}/${den}`,
        stimulus: `Compare these four ${denWord(den)} expressions around ${target}/${den}. Which expression doesn’t belong?`,
        wodbItems: [
          {
            label: 'A',
            display: `1/${den} + ${target - 1}/${den}`,
            sublabel: 'Sum',
            whyUnique: `Only expression adding two fractions (equals ${target}/${den}).`,
          },
          {
            label: 'B',
            display: `${target} × 1/${den}`,
            sublabel: 'Unit × whole',
            whyUnique: `Only multiplication expression using unit fraction 1/${den}.`,
          },
          {
            label: 'C',
            display: `2 × ${halfT}/${den}`,
            sublabel: 'Non-unit × whole',
            whyUnique: `Only multiplication expression using non-unit fraction ${halfT}/${den}.`,
          },
          {
            label: 'D',
            display: `${target - 1}/${den} + 2/${den}`,
            sublabel: 'Check total!',
            whyUnique: `Only expression whose value is ${target + 1}/${den} instead of ${target}/${den}.`,
          },
        ],
        talkQuestions: [
          `Which three expressions equal ${target}/${den}?`,
          'How do B and C show two different ways to multiply to the same total?',
        ],
        revealAnswer: 'Every expression A, B, C, or D has a valid reason!',
        revealStrategies: [
          'A: Only addition expression.',
          `B: Only multiplication with unit fraction 1/${den}.`,
          `C: Only multiplication with non-unit fraction ${halfT}/${den}.`,
          `D: Only expression equal to ${target + 1}/${den}.`,
        ],
      };
    },
    (rng) => {
      const w = pick(rng, [1, 2] as const);
      const d = pick(rng, [3, 4, 5, 6] as const);
      const imp = w * d + 1;
      return {
        headline: `Four Forms Around ${w} 1/${d}`,
        stimulus: `Compare ${w} 1/${d}, ${imp}/${d}, ${w} + 1/${d}, and ${imp - 2}/${d}. Which fraction card doesn’t belong?`,
        wodbItems: [
          {
            label: 'A',
            display: `${w} 1/${d}`,
            sublabel: 'Mixed',
            whyUnique: 'Only value written as a mixed number.',
          },
          {
            label: 'B',
            display: `${imp}/${d}`,
            sublabel: 'Improper',
            whyUnique: `Only value written as a single improper fraction equal to ${w} 1/${d}.`,
          },
          {
            label: 'C',
            display: `${w} + 1/${d}`,
            sublabel: 'Expanded',
            whyUnique: 'Only card written as an addition expression.',
          },
          {
            label: 'D',
            display: `${imp - 2}/${d}`,
            sublabel: 'Check value!',
            whyUnique: `Only value less than ${pluralize(w, 'whole')} (not equal to ${w} 1/${d}).`,
          },
        ],
        talkQuestions: [
          `Which three cards equal ${w} 1/${d}?`,
          `How many ${denWord(d)} make ${pluralize(w, 'whole')}?`,
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A: Only mixed number.',
          'B: Only improper fraction.',
          'C: Only addition expression.',
          `D: Only value less than ${w}.`,
        ],
      };
    },
  ],
};

const G4_U4_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const d = randInt(rng, 3, 9);
      const exp = pick(rng, [2, 3, 4] as const);
      const val = d * 10 ** exp;
      const ans = val * 10;
      return {
        headline: `10× Place-Value Shift: ${formatCommaInt(val)}`,
        stimulus: `What number is 10 times as large as ${formatCommaInt(val)}?`,
        visual: {
          kind: 'equation-card',
          expression: `${formatCommaInt(val)} × 10 = ?`,
          note: 'Each digit shifts 1 place LEFT!',
        },
        talkQuestions: [
          `What place is the digit ${d} in inside ${formatCommaInt(val)}?`,
          'Where does that digit move when you multiply by 10?',
        ],
        revealAnswer: formatCommaInt(ans),
        revealStrategies: [
          `Multiplying by 10 shifts every digit one place to the left: ${formatCommaInt(val)} × 10 = ${formatCommaInt(ans)}.`,
          `Think: 10 groups of ${d} × 10^${exp} equals ${d} × 10^${exp + 1} = ${formatCommaInt(ans)}.`,
        ],
      };
    },
    (rng) => {
      const t = randInt(rng, 2, 6);
      let h = randInt(rng, 11, 38);
      if (h % 10 === 0) h += 3;
      const total = t * 10 + h;
      return {
        headline: `Combine ${t}/10 + ${h}/100 on a Grid`,
        stimulus: `Add ${t}/10 + ${h}/100 using this 10×10 hundredths grid.`,
        visual: {
          kind: 'decimal-grid',
          shadedHundredths: t * 10,
          secondaryHundredths: h,
          mode: 'combine',
          caption: `${t} tenths (amber) + ${h} hundredths (teal)`,
        },
        talkQuestions: [
          `How many hundredths are in ${t} tenths?`,
          `How do you write ${total} hundredths as a decimal?`,
        ],
        revealAnswer: `${formatHundredths(total)} (or ${total}/100)`,
        revealStrategies: [
          `Convert ${t}/10 = ${t * 10}/100, then add ${t * 10}/100 + ${h}/100 = ${total}/100 = ${formatHundredths(total)}.`,
          `Add tenths (${t} + ${Math.floor(h / 10)}) and hundredths (${h % 10}) to get ${formatHundredths(total)}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const t = randInt(rng, 4, 8);
      let h = randInt(rng, 12, t * 10 - 2);
      if (h % 10 === 0) h -= 1;
      return {
        headline: `Decimal Length Trap: 0.${t} vs. 0.${h}`,
        stimulus: `${student} compared 0.${t} and 0.${h} and said "0.${h} is bigger because ${h} > ${t}." Use the grids to fix it!`,
        visual: {
          kind: 'decimal-grid',
          shadedHundredths: t * 10,
          secondaryHundredths: h,
          mode: 'compare',
          caption: `Left: 0.${t} (${t * 10} hundredths) · Right: 0.${h} (${h} hundredths)`,
        },
        talkQuestions: [
          `How many hundredths squares are shaded in 0.${t} compared to 0.${h}?`,
          'Why do more digits after the decimal point NOT automatically mean a larger number?',
        ],
        revealAnswer: `0.${t} is greater than 0.${h} because 0.${t} = 0.${t}0 (${t * 10} hundredths > ${h} hundredths).`,
        revealStrategies: [
          `Compare tenths first: ${t} ${t === 1 ? 'tenth' : 'tenths'} > ${Math.floor(h / 10)} ${Math.floor(h / 10) === 1 ? 'tenth' : 'tenths'}, or compare hundredths: ${t * 10} > ${h}.`,
          `On the 10×10 grids, 0.${t} fills ${t} full columns while 0.${h} fills fewer squares.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const hTh = randInt(rng, 2, 8);
      const h = randInt(rng, 2, 9);
      const o = randInt(rng, 1, 9);
      const fullNum = hTh * 100_000 + h * 100 + o;
      const wrongNum = hTh * 100 + h * 10 + o;
      return {
        headline: `Zero Placeholder Check: ${formatCommaInt(fullNum)}`,
        stimulus: `${student} wrote "${pluralize(hTh, 'hundred thousand')} + ${pluralize(h, 'hundred')} + ${pluralize(o, 'one')}" as ${formatCommaInt(wrongNum)}. Spot the missing placeholders!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${pluralize(hTh, 'hundred thousand')} + ${pluralize(h, 'hundred')} + ${pluralize(o, 'one')} = ${formatCommaInt(wrongNum)}`,
          steps: [`Digit ${hTh} for hundred-thousands`, `Digit ${h} for hundreds`, `Digit ${o} for ones`],
        },
        talkQuestions: [
          'Which place-value columns have zero value and still need a 0 placeholder?',
          'How many digits must a hundred-thousands number have?',
        ],
        revealAnswer: `${formatCommaInt(fullNum)}; missing zeros shift digits into the wrong place values.`,
        revealStrategies: [
          `Put 0 in ten-thousands, thousands, and tens: ${formatCommaInt(fullNum)}.`,
          `Write expanded form to check every place: ${hTh}00,000 + ${h}00 + ${o} = ${formatCommaInt(fullNum)}.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const base = randInt(rng, 12, 88) * 1000 + randInt(rng, 120, 880);
      const r1k = roundIntAt(base, 1000);
      const r10k = roundIntAt(base, 10_000);
      return {
        headline: `Multi-Place Rounding of ${formatCommaInt(base)}`,
        stimulus: `Look at how ${formatCommaInt(base)} rounds to different places. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Original Number', 'Rounding Target', 'Rounded Value'],
          rows: [
            [formatCommaInt(base), 'Nearest 100', formatCommaInt(roundIntAt(base, 100))],
            [formatCommaInt(base), 'Nearest 1,000', formatCommaInt(r1k)],
            [formatCommaInt(base), 'Nearest 10,000', '?'],
          ],
        },
        talkQuestions: [
          'Which digit decides when rounding to the nearest 10,000?',
          'What number belongs in the bottom row?',
        ],
        revealAnswer: `${formatCommaInt(r10k)} (look at the thousands digit to round to the nearest 10,000).`,
        revealStrategies: [
          `Check the thousands digit of ${formatCommaInt(base)} to round to ${formatCommaInt(r10k)}.`,
          `Notice how rounding to larger place values keeps fewer nonzero digits.`,
        ],
      };
    },
    (rng) => {
      let h = randInt(rng, 14, 86);
      if (h % 10 === 0) h += 3;
      const t = Math.floor(h / 10);
      const onesH = h % 10;
      return {
        headline: `Tenths & Hundredths on ${withIndefiniteArticle(h)} ${h}-Square Grid`,
        stimulus: `Study this 10×10 grid with ${h} shaded squares. What fractions and decimals do you notice?`,
        visual: {
          kind: 'decimal-grid',
          shadedHundredths: h,
          mode: 'combine',
          caption: `${h} out of 100 squares shaded`,
        },
        talkQuestions: [
          `How many full columns (tenths) are shaded, plus how many extra hundredths?`,
          'How can you write this shaded amount both as a fraction and as a decimal?',
        ],
        revealAnswer: `${h}/100 = ${formatHundredths(h)} = ${t}/10 + ${onesH}/100.`,
        revealStrategies: [
          `Count ${t} full columns of 10 (${t}/10) plus ${onesH} single squares (${onesH}/100) = ${formatHundredths(h)}.`,
          `Each square is 1/100 (0.01), so ${h} squares = ${h}/100 = ${formatHundredths(h)}.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const t = randInt(rng, 2, 8);
      return {
        headline: `Four Decimal & Fraction Forms (${t} Tenths Family)`,
        stimulus: `Compare 0.${t}, ${t * 10}/100, 0.${t}0, and 0.0${t}. Which value card doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `0.${t}`, sublabel: 'Tenths decimal', whyUnique: 'Only decimal written to the tenths place.' },
          { label: 'B', display: `${t * 10}/100`, sublabel: 'Fraction', whyUnique: 'Only value written as a fraction over 100.' },
          { label: 'C', display: `0.${t}0`, sublabel: 'Hundredths decimal', whyUnique: 'Only equivalent decimal showing a trailing zero in hundredths.' },
          { label: 'D', display: `0.0${t}`, sublabel: 'Check value!', whyUnique: `Only value equal to ${t} hundredths instead of ${t * 10} hundredths.` },
        ],
        talkQuestions: [
          `Which three cards all equal ${t}/10?`,
          `Why is 0.0${t} ten times smaller than 0.${t}?`,
        ],
        revealAnswer: 'Every card A, B, C, or D has a valid reason!',
        revealStrategies: [
          'A: Only tenths decimal.',
          'B: Only fraction.',
          'C: Only equivalent hundredths decimal.',
          `D: Only value equal to ${t}/100.`,
        ],
      };
    },
    (rng) => {
      const lead = randInt(rng, 2, 7);
      const mid = randInt(rng, 2, 8);
      return {
        headline: `Four Large Whole Numbers (${lead}00,000s)`,
        stimulus: `Compare ${lead}4,500, ${lead}0${mid},500, ${lead}40,500, and ${lead}0${mid},501. Which whole number doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${lead}4,500`, sublabel: '5 digits', whyUnique: 'Only 5-digit number (no hundred-thousands digit).' },
          { label: 'B', display: `${lead}0${mid},500`, sublabel: '6 digits', whyUnique: 'Only 6-digit even number with 0 in the ten-thousands place.' },
          { label: 'C', display: `${lead}40,500`, sublabel: '6 digits', whyUnique: 'Only 6-digit number with 4 in the ten-thousands place.' },
          { label: 'D', display: `${lead}0${mid},501`, sublabel: '6 digits', whyUnique: 'Only odd number.' },
        ],
        talkQuestions: [
          'Which number has the smallest value?',
          'Which number is odd?',
        ],
        revealAnswer: 'Any of A, B, C, or D stands out clearly!',
        revealStrategies: [
          'A: Only 5-digit number.',
          'B: Only 6-digit even number with 0 ten-thousands.',
          'C: Only number with 4 ten-thousands.',
          'D: Only odd number.',
        ],
      };
    },
  ],
};

const G4_U5_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const base = randInt(rng, 4, 12);
      const times = randInt(rng, 3, 9);
      const item = pick(rng, ['stickers', 'shells', 'cards', 'marbles'] as const);
      const total = base * times;
      return {
        headline: `Times as Many: ${times} × ${base}`,
        stimulus: `Elena has ${base} ${item}. Leo has ${times} times as many ${item}. How many ${item} does Leo have?`,
        visual: {
          kind: 'equation-card',
          expression: `${times} × ${base} = ?`,
          note: `${times} equal groups of ${base}`,
        },
        talkQuestions: [
          `What does "${times} times as many" mean mathematically?`,
          `How can you split ${times} or ${base} to multiply mentally?`,
        ],
        revealAnswer: `${total} ${item}`,
        revealStrategies: [
          `Multiply ${times} × ${base} = ${total} ${item}.`,
          `Add ${base} repeatedly ${times} times (or split ${base} into tens and ones) → ${total} ${item}.`,
        ],
      };
    },
    (rng) => {
      const convs = [
        { from: 'km', to: 'm', factor: 1000 },
        { from: 'kg', to: 'g', factor: 1000 },
        { from: 'L', to: 'mL', factor: 1000 },
        { from: 'm', to: 'cm', factor: 100 },
      ] as const;
      const c = pick(rng, convs);
      const major = randInt(rng, 2, 9);
      return {
        headline: `Convert ${major} ${c.from} to ${c.to}`,
        stimulus: `Convert ${major} ${c.from} into ${c.to} mentally.`,
        visual: {
          kind: 'equation-card',
          expression: `${major} ${c.from} = ? ${c.to}`,
          note: `1 ${c.from} = ${formatCommaInt(c.factor)} ${c.to}`,
        },
        talkQuestions: [
          `When converting from a larger unit (${c.from}) to a smaller unit (${c.to}), does the number get larger or smaller?`,
          `How many ${c.to} are in 1 ${c.from}?`,
        ],
        revealAnswer: `${formatCommaInt(major * c.factor)} ${c.to}`,
        revealStrategies: [
          `Multiply ${major} × ${formatCommaInt(c.factor)} = ${formatCommaInt(major * c.factor)} ${c.to}.`,
          `Think: each 1 ${c.from} equals ${formatCommaInt(c.factor)} ${c.to}, so ${major} groups give ${formatCommaInt(major * c.factor)} ${c.to}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const base = randInt(rng, 4, 12);
      const times = randInt(rng, 3, 8);
      return {
        headline: `"Times as Many" vs. "More Than": ${times} × ${base}`,
        stimulus: `A red ribbon is ${base} cm long. A blue ribbon is ${times} times as long. ${student} wrote "${base + times} cm." Fix it!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `Blue ribbon is ${base + times} cm.`,
          steps: [`Red = ${base} cm`, `Blue = ${base} + ${times} = ${base + times} cm`],
        },
        talkQuestions: [
          `Did the problem say "${times} cm longer" or "${times} times as long"?`,
          'How do we calculate multiplicative comparison?',
        ],
        revealAnswer: `${base * times} cm (${times} times as long means ${times} × ${base}, not ${base} + ${times}).`,
        revealStrategies: [
          `Multiply instead of adding: ${times} × ${base} = ${base * times} cm.`,
          `Think of ${times} copies of ${withIndefiniteArticle(base)} ${base} cm bar placed end to end → ${base * times} cm.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const specs = [
        { from: 'ft', to: 'in', trueF: 12, wrongF: 10 },
        { from: 'lb', to: 'oz', trueF: 16, wrongF: 10 },
        { from: 'hr', to: 'min', trueF: 60, wrongF: 100 },
        { from: 'yd', to: 'ft', trueF: 3, wrongF: 12 },
      ] as const;
      const s = pick(rng, specs);
      const n = randInt(rng, 2, 6);
      return {
        headline: `Conversion Factor Check: ${n} ${s.from} to ${s.to}`,
        stimulus: `${student} converted ${n} ${s.from} to ${s.to} and got ${n * s.wrongF} ${s.to}. Find the mistake!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${n} ${s.from} = ${n * s.wrongF} ${s.to}`,
          steps: [`Used 1 ${s.from} = ${s.wrongF} ${s.to}`, `${n} × ${s.wrongF} = ${n * s.wrongF}`],
        },
        talkQuestions: [
          `How many ${s.to} are actually in 1 ${s.from}?`,
          `What is the correct total in ${s.to === 'in' ? 'inches' : s.to}?`,
        ],
        revealAnswer: `${n * s.trueF} ${s.to} (1 ${s.from} = ${s.trueF} ${s.to}, not ${s.wrongF}).`,
        revealStrategies: [
          `Multiply by the true factor ${s.trueF}: ${n} × ${s.trueF} = ${n * s.trueF} ${s.to}.`,
          `Add ${s.trueF} repeatedly ${n} times to verify ${n * s.trueF} ${s.to}.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const specs = [
        { from: 'pounds (lb)', to: 'ounces (oz)', factor: 16 },
        { from: 'feet (ft)', to: 'inches (in)', factor: 12 },
        { from: 'hours (hr)', to: 'minutes (min)', factor: 60 },
        { from: 'yards (yd)', to: 'feet (ft)', factor: 3 },
      ] as const;
      const s = pick(rng, specs);
      const start = randInt(rng, 1, 3);
      return {
        headline: `${s.from} to ${s.to} Conversion Table`,
        stimulus: `Study this conversion table from ${s.from} to ${s.to}. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: [s.from, s.to],
          rows: [
            ['1', String(s.factor)],
            [String(start + 1), String((start + 1) * s.factor)],
            [String(start + 2), String((start + 2) * s.factor)],
            [String(start + 3), '?'],
          ],
        },
        talkQuestions: [
          `What is the constant rule connecting ${s.from} to ${s.to}?`,
          `What number belongs in the ${start + 3} row?`,
        ],
        revealAnswer: `${(start + 3) * s.factor} (multiply ${s.from} by ${s.factor}).`,
        revealStrategies: [
          `Multiply ${start + 3} × ${s.factor} = ${(start + 3) * s.factor}.`,
          `Add ${s.factor} to the previous row (${(start + 2) * s.factor} + ${s.factor}) = ${(start + 3) * s.factor}.`,
        ],
      };
    },
    (rng) => {
      const times = randInt(rng, 3, 6);
      const baseVal = randInt(rng, 4, 12);
      const unit = pick(rng, ['cm', 'kg', 'mL', 'miles'] as const);
      return {
        headline: `Tape Diagram: ${times} Times as Many (${baseVal} ${unit})`,
        stimulus: `Look at this comparison bar model where 1 part represents ${baseVal} ${unit}. What do you notice and wonder?`,
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: `Base (${baseVal} ${unit})`, num: 1, den: times, tone: 'amber' },
            { label: `${times}× Base`, num: times, den: times, tone: 'indigo' },
          ],
        },
        talkQuestions: [
          `If 1 part is ${baseVal} ${unit}, what is the total value of the bottom bar?`,
          `How much MORE is the bottom bar than the top bar?`,
        ],
        revealAnswer: `${times * baseVal} ${unit} (${times} equal copies of ${baseVal}; difference is ${(times - 1) * baseVal} ${unit}).`,
        revealStrategies: [
          `Multiply ${times} × ${baseVal} = ${times * baseVal} ${unit}.`,
          `The bottom bar has ${times - 1} more equal parts than the top bar, which is ${(times - 1) * baseVal} ${unit} more.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const base = randInt(rng, 2, 6);
      return {
        headline: `Four Length Measurements (${base} m Family)`,
        stimulus: `Compare ${base} m, ${base * 100} cm, ${base * 1000} mm, and ${base * 10} cm. Which length card doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${base} m`, sublabel: 'Meters', whyUnique: 'Only measurement written in meters.' },
          { label: 'B', display: `${base * 100} cm`, sublabel: 'Centimeters', whyUnique: `Only measurement equal to ${base} m written in centimeters.` },
          { label: 'C', display: `${base * 1000} mm`, sublabel: 'Millimeters', whyUnique: `Only measurement written in millimeters (equal to ${base} m).` },
          { label: 'D', display: `${base * 10} cm`, sublabel: 'Check value!', whyUnique: `Only measurement NOT equal to ${base} meters.` },
        ],
        talkQuestions: [
          `Which three cards represent the exact same length as ${base} meters?`,
          'Which unit is smallest?',
        ],
        revealAnswer: 'Every card A, B, C, or D has a valid reason!',
        revealStrategies: [
          'A: Only card in meters.',
          'B: Only card in centimeters equal to A.',
          'C: Only card in millimeters.',
          `D: Only card not equal to ${base} m (equals ${base * 10} cm = 0.${base} m).`,
        ],
      };
    },
    (rng) => {
      const b = randInt(rng, 3, 8);
      const t = randInt(rng, 3, 6);
      const prod = b * t;
      const sum = b + t;
      return {
        headline: `Four Comparison Statements (${t} and ${b})`,
        stimulus: `Compare these four comparison statements involving ${t} and ${b}. Which card doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${t} times as many as ${b}`, sublabel: 'Multiplicative', whyUnique: `Only multiplicative "times as many" statement (equals ${prod}).` },
          { label: 'B', display: `${b} groups of ${t}`, sublabel: 'Equal groups', whyUnique: `Only equal-groups phrasing equal to ${prod}.` },
          { label: 'C', display: `${prod - b} more than ${b}`, sublabel: 'Additive', whyUnique: `Only additive comparison equal to ${prod}.` },
          { label: 'D', display: `${t} more than ${b}`, sublabel: 'Check total!', whyUnique: `Only statement equal to ${sum} instead of ${prod}.` },
        ],
        talkQuestions: [
          `Which three cards describe the number ${prod}?`,
          'Why is card D much smaller than card A?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A: Only "times as many" phrasing.',
          'B: Only equal-groups phrasing.',
          `C: Only additive statement reaching ${prod}.`,
          `D: Only card equal to ${sum}.`,
        ],
      };
    },
  ],
};

const G4_U6_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const a = pick(rng, [1204, 2103, 1302, 2041, 3102, 1024, 2301] as const);
      const d = randInt(rng, 2, 7);
      const prod = a * d;
      return {
        headline: `Break Apart ${formatCommaInt(a)} × ${d}`,
        stimulus: `Multiply ${formatCommaInt(a)} × ${d} mentally by place value.`,
        visual: {
          kind: 'equation-card',
          expression: `${formatCommaInt(a)} × ${d} = ?`,
          note: 'Split thousands, hundreds, tens, and ones!',
        },
        talkQuestions: [
          `How does the 0 in ${formatCommaInt(a)} make this mental problem faster?`,
          'What partial products do you add together?',
        ],
        revealAnswer: formatCommaInt(prod),
        revealStrategies: [
          `Multiply each nonzero place by ${d} and add the partial products to get ${formatCommaInt(prod)}.`,
          `Estimate first to verify magnitude: around ${Math.round(a / 1000) * 1000} × ${d} = ${formatCommaInt(Math.round(a / 1000) * 1000 * d)}.`,
        ],
      };
    },
    (rng) => {
      const d = randInt(rng, 3, 8);
      const q2 = randInt(rng, 2, 9);
      const q = 100 + q2;
      const dividend = d * q;
      return {
        headline: `Friendly Chunks: ${dividend} ÷ ${d}`,
        stimulus: `Divide ${dividend} ÷ ${d} mentally using friendly multiples of ${d}.`,
        visual: {
          kind: 'equation-card',
          expression: `${dividend} ÷ ${d} = ?`,
          note: `Split ${dividend} = ${d * 100} + ${d * q2}`,
        },
        talkQuestions: [
          `How many groups of ${d} are in ${d * 100}?`,
          `How many groups of ${d} are in the remaining ${d * q2}?`,
        ],
        revealAnswer: `Quotient: ${q}`,
        revealStrategies: [
          `${d * 100} ÷ ${d} = 100 and ${d * q2} ÷ ${d} = ${q2} → 100 + ${q2} = ${q}.`,
          `Check with multiplication: ${d} × ${q} = ${dividend}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const a1 = randInt(rng, 2, 5);
      const a0 = randInt(rng, 2, 7);
      const b1 = randInt(rng, 1, 4);
      const b0 = randInt(rng, 2, 8);
      const a = a1 * 10 + a0;
      const b = b1 * 10 + b0;
      const wrong = a1 * 10 * (b1 * 10) + a0 * b0;
      const cross1 = a1 * 10 * b0;
      const cross2 = a0 * (b1 * 10);
      return {
        headline: `2×2 Area Model: ${a} × ${b}`,
        stimulus: `${student} multiplied ${a} × ${b} and got ${formatCommaInt(wrong)}. Which area-model boxes are missing?`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${a} × ${b} = ${formatCommaInt(wrong)}`,
          steps: [
            `${a1 * 10} × ${b1 * 10} = ${a1 * 10 * b1 * 10}`,
            `${a0} × ${b0} = ${a0 * b0}`,
            `Added = ${formatCommaInt(wrong)}`,
          ],
        },
        talkQuestions: [
          'How many boxes should a 2-digit × 2-digit area model have?',
          `What two cross-products did ${student} skip?`,
        ],
        revealAnswer: `${formatCommaInt(a * b)} (${student} skipped ${cross1} and ${cross2}).`,
        revealStrategies: [
          `Add all 4 boxes: ${a1 * 10 * b1 * 10} + ${cross1} + ${cross2} + ${a0 * b0} = ${formatCommaInt(a * b)}.`,
          `Or compute by rows: (${a} × ${b1 * 10}) + (${a} × ${b0}) = ${formatCommaInt(a * b1 * 10)} + ${formatCommaInt(a * b0)} = ${formatCommaInt(a * b)}.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const d = randInt(rng, 3, 7);
      const h = randInt(rng, 1, 2);
      const o = randInt(rng, 2, 8);
      const q = h * 100 + o;
      const wrongQ = h * 10 + o;
      const dividend = d * q;
      return {
        headline: `Missing Zero Check: ${formatCommaInt(dividend)} ÷ ${d}`,
        stimulus: `${student} divided ${formatCommaInt(dividend)} ÷ ${d} and wrote "${wrongQ}." What place-value error happened?`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${formatCommaInt(dividend)} ÷ ${d} = ${wrongQ}`,
          steps: [`${d * h * 100} ÷ ${d} = ${h * 100}?`, `Wrote ${h} then ${o} = ${wrongQ}`],
        },
        talkQuestions: [
          `Estimate first: is ${wrongQ} × ${d} close to ${formatCommaInt(dividend)}?`,
          'Why do we need a 0 in the tens place of the quotient?',
        ],
        revealAnswer: `${q}, not ${wrongQ} (0 must hold the tens place).`,
        revealStrategies: [
          `${h * 100} + ${o} = ${q}; check ${q} × ${d} = ${formatCommaInt(dividend)}.`,
          `Estimate: ${d} × 100 = ${d * 100} ≤ ${formatCommaInt(dividend)}, so the quotient must be a 3-digit number.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const a = pick(rng, [15, 25, 35, 45] as const);
      const b = pick(rng, [4, 8, 12, 16] as const);
      const prod = a * b;
      return {
        headline: `Halving & Doubling: ${a} × ${b}`,
        stimulus: `Examine these equivalent multiplication pairs starting from ${a} × ${b}. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Factor 1', 'Factor 2', 'Product'],
          rows: [
            [String(a), String(b), String(prod)],
            [String(a * 2), String(b / 2), String(prod)],
            [String(a * 4), String(b / 4), '?'],
          ],
        },
        talkQuestions: [
          'What happens to the product when you double one factor and halve the other?',
          'Which row is easiest to multiply mentally?',
        ],
        revealAnswer: `Every row equals ${prod}; halving and doubling preserves the area/product.`,
        revealStrategies: [
          `2× one factor × (1/2)× the other factor leaves the product ${prod} unchanged.`,
          `Use the friendliest row (${a * 2} × ${b / 2}) to verify ${prod} mentally.`,
        ],
      };
    },
    (rng) => {
      const d = randInt(rng, 4, 9);
      const q = randInt(rng, 12, 29);
      const r = randInt(rng, 1, d - 1);
      const dividend = d * q + r;
      return {
        headline: `Check ${dividend} ÷ ${d} = ${q} R ${r}`,
        stimulus: `How can multiplication verify that ${dividend} ÷ ${d} = ${q} with remainder ${r}?`,
        visual: {
          kind: 'equation-card',
          expression: `(${q} × ${d}) + ${r} = ?`,
          note: `Also check: is remainder ${r} < divisor ${d}?`,
        },
        talkQuestions: [
          'Why must the remainder always be smaller than the divisor?',
          `What does ${q} × ${d} equal before adding ${r}?`,
        ],
        revealAnswer: `Yes, ${q} × ${d} + ${r} = ${dividend} and remainder ${r} < divisor ${d}.`,
        revealStrategies: [
          `${q} × ${d} = ${q * d}, and ${q * d} + ${r} = ${dividend}.`,
          `Since ${r} < ${d}, no more full groups of ${d} can be taken out.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const d = randInt(rng, 3, 6);
      const q = pick(rng, [24, 32, 36, 42] as const);
      return {
        headline: `Four Division Expressions Around Quotient ${q}`,
        stimulus: `Compare ${q * d} ÷ ${d}, ${q * (d + 1)} ÷ ${d + 1}, ${q * 2} ÷ 2, and ${q * d + 2} ÷ ${d}. Which division card doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${q * d} ÷ ${d}`, sublabel: 'Exact', whyUnique: `Only expression dividing by ${d} with no remainder.` },
          { label: 'B', display: `${q * (d + 1)} ÷ ${d + 1}`, sublabel: 'Exact', whyUnique: `Only expression dividing by ${d + 1}.` },
          { label: 'C', display: `${q * 2} ÷ 2`, sublabel: 'Halving', whyUnique: 'Only expression dividing by 2.' },
          { label: 'D', display: `${q * d + 2} ÷ ${d}`, sublabel: 'Remainder!', whyUnique: 'Only division expression with a remainder (R 2).' },
        ],
        talkQuestions: [
          `Which three expressions equal exactly ${q}?`,
          'Which expression has a remainder?',
        ],
        revealAnswer: 'Every division card A, B, C, or D stands out clearly!',
        revealStrategies: [
          `A: Only exact division by ${d}.`,
          `B: Only division by ${d + 1}.`,
          'C: Only division by 2.',
          'D: Only division with a nonzero remainder.',
        ],
      };
    },
    (rng) => {
      const x = pick(rng, [15, 25, 35, 45] as const);
      const y = pick(rng, [12, 16, 24] as const);
      const prod = x * y;
      const off = (x + 1) * y;
      return {
        headline: `Four Two-Digit Products Around ${prod}`,
        stimulus: `Compare ${x} × ${y}, ${x * 2} × ${y / 2}, ${x} × (${y - 2} + 2), and ${x + 1} × ${y}. Which product expression doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${x} × ${y}`, sublabel: 'Standard', whyUnique: `Only expression multiplying odd ${x} by ${y}.` },
          { label: 'B', display: `${x * 2} × ${y / 2}`, sublabel: 'Doubled & halved', whyUnique: `Only expression using the doubled-and-halved pair ${x * 2} × ${y / 2}.` },
          { label: 'C', display: `${x} × (${y - 2} + 2)`, sublabel: 'Distributive', whyUnique: 'Only expression written in distributive form.' },
          { label: 'D', display: `${x + 1} × ${y}`, sublabel: 'Check product!', whyUnique: `Only expression equal to ${off} instead of ${prod}.` },
        ],
        talkQuestions: [
          `Which three expressions equal ${prod}?`,
          'Which strategy feels easiest to solve in your head?',
        ],
        revealAnswer: 'Any of A, B, C, or D has a valid math reason!',
        revealStrategies: [
          `A: Only product of odd ${x} and ${y}.`,
          'B: Only doubled-and-halved equivalent.',
          'C: Only distributive expression.',
          `D: Only expression equal to ${off}.`,
        ],
      };
    },
  ],
};

const G4_U7_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const degA = pick(rng, [35, 40, 45, 50, 55, 65, 70, 75, 110, 120, 130, 140] as const);
      const missing = 180 - degA;
      return {
        headline: `Straight Angle Partner for ${degA}°`,
        stimulus: `Two adjacent angles form a straight 180° line. One angle measures ${degA}°. What is the missing angle?`,
        visual: {
          kind: 'angle-sketch',
          degA,
          degB: 180,
          labelA: `${degA}°`,
          labelB: '?° (Straight = 180°)',
        },
        talkQuestions: [
          'How many degrees are in a straight angle?',
          `How can you count up from ${degA}° to 180°?`,
        ],
        revealAnswer: `${missing}°`,
        revealStrategies: [
          `Subtract from 180°: 180° − ${degA}° = ${missing}°.`,
          `Count up from ${degA}° to 180°: add ${missing}° to form the straight line.`,
        ],
      };
    },
    (rng) => {
      const degA = pick(rng, [25, 30, 35, 40, 50, 55, 60, 65] as const);
      const missing = 90 - degA;
      return {
        headline: `Right-Angle Split: ${degA}° + ?° = 90°`,
        stimulus: `A right angle (90°) is split into two angles. One measures ${degA}°. Find the missing angle.`,
        visual: {
          kind: 'angle-sketch',
          degA,
          degB: 90,
          labelA: `${degA}°`,
          labelB: '90° total (?° missing)',
        },
        talkQuestions: [
          'How many degrees are in a right angle?',
          `What angle partners with ${degA}° to make 90°?`,
        ],
        revealAnswer: `${missing}°`,
        revealStrategies: [
          `Subtract from 90°: 90° − ${degA}° = ${missing}°.`,
          `Check additive angles: ${degA}° + ${missing}° = 90°.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const degA = pick(rng, [35, 40, 45, 50, 55, 60, 65, 115, 125, 130, 140, 145] as const);
      const wrong = 180 - degA;
      const kind = degA < 90 ? 'acute' : 'obtuse';
      return {
        headline: `Protractor Scale Check: ${degA}° vs. ${wrong}°`,
        stimulus: `${student} read a protractor for the green angle and wrote "${wrong}°." Use angle benchmark 90° to spot the mistake!`,
        visual: {
          kind: 'angle-sketch',
          degA,
          labelA: `${degA}° or ${wrong}°?`,
        },
        talkQuestions: [
          'Is the green opening narrower (acute) or wider (obtuse) than a 90° right corner?',
          'Why does a protractor show both an inner and outer scale?',
        ],
        revealAnswer: `${degA}° (${kind} — ${degA < 90 ? 'less than 90°' : 'greater than 90°'}).`,
        revealStrategies: [
          `Compare to 90°: the angle is ${kind}, so it must be ${degA}° rather than ${wrong}°.`,
          'Always read the protractor scale starting from 0° along the baseline ray.',
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const w = randInt(rng, 4, 8);
      const l = randInt(rng, w + 2, 13);
      return {
        headline: `Symmetry Check: ${w} × ${l} Rectangle`,
        stimulus: `${student} claimed ${withIndefiniteArticle(w)} ${w} × ${l} rectangle has 4 lines of symmetry, including both diagonals. Test this claim!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${withIndefiniteArticle(w, true)} ${w} × ${l} rectangle has 4 lines of symmetry.`,
          steps: ['Vertical midline', 'Horizontal midline', 'Both corner-to-corner diagonals?'],
        },
        talkQuestions: [
          `If you fold ${withIndefiniteArticle(w)} ${w} × ${l} paper rectangle along a diagonal, do the corners match up?`,
          'Which special rectangle actually DOES have diagonal lines of symmetry?',
        ],
        revealAnswer: `A non-square rectangle has only 2 lines of symmetry (vertical and horizontal midlines), not diagonals.`,
        revealStrategies: [
          'Because adjacent sides have different lengths, folding on a diagonal leaves the corners mismatched.',
          'Only a square (equal sides + 90° angles) has all 4 lines of symmetry.',
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const mode = randInt(rng, 0, 3);
      const specs = [
        {
          title: 'Quarter-Turn Fractions & Degrees',
          rows: [
            ['1/4 turn', '90°'],
            ['1/2 turn', '180°'],
            ['3/4 turn', '?'],
            ['1 full turn', '360°'],
          ],
          ans: '270° (3 × 90° = 270°).',
          strat: 'Each 1/4 turn adds 90°, so 3/4 turn = 270°.',
        },
        {
          title: 'Sixth-Turn Fractions & Degrees',
          rows: [
            ['1/6 turn', '60°'],
            ['1/3 turn', '120°'],
            ['1/2 turn', '180°'],
            ['2/3 turn', '?'],
          ],
          ans: '240° (4 × 60° = 240°).',
          strat: 'Each 1/6 turn adds 60°, so 4/6 = 2/3 turn = 240°.',
        },
        {
          title: 'Eighth-Turn Fractions & Degrees',
          rows: [
            ['1/8 turn', '45°'],
            ['1/4 turn', '90°'],
            ['3/8 turn', '?'],
            ['1/2 turn', '180°'],
          ],
          ans: '135° (3 × 45° = 135°).',
          strat: 'Each 1/8 turn adds 45°, so 3/8 turn = 135°.',
        },
        {
          title: 'Twelfth-Turn Fractions & Degrees',
          rows: [
            ['1/12 turn', '30°'],
            ['1/6 turn', '60°'],
            ['1/4 turn', '90°'],
            ['5/12 turn', '?'],
          ],
          ans: '150° (5 × 30° = 150°).',
          strat: 'Each 1/12 turn adds 30°, so 5/12 turn = 150°.',
        },
      ] as const;
      const sp = specs[mode];
      return {
        headline: sp.title,
        stimulus: `Study this ${sp.title.toLowerCase()} table. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Fraction of Circle', 'Degrees'],
          rows: sp.rows.map((r) => [r[0], r[1]]),
        },
        talkQuestions: [
          'How many degrees are in one full turn around a circle?',
          'What degree measure belongs in the ? cell?',
        ],
        revealAnswer: sp.ans,
        revealStrategies: [
          sp.strat,
          'Every fraction of a full turn multiplies 360° by that fraction.',
        ],
      };
    },
    (rng) => {
      const degA = pick(rng, [30, 35, 40, 45, 50] as const);
      const degB = pick(rng, [95, 105, 115, 125, 135] as const);
      const between = degB - degA;
      return {
        headline: `Angle Between ${degA}° and ${degB}° Rays`,
        stimulus: `Ray A is at ${degA}° and Ray B is at ${degB}° from the same 0° baseline. What is the angle BETWEEN Ray A and Ray B?`,
        visual: {
          kind: 'angle-sketch',
          degA,
          degB,
          labelA: `Ray A (${degA}°)`,
          labelB: `Ray B (${degB}°)`,
        },
        talkQuestions: [
          'Do we add or subtract the two ray positions to find the opening between them?',
          `Is the angle between ${degA}° and ${degB}° acute or obtuse?`,
        ],
        revealAnswer: `${between}° between Ray A and Ray B`,
        revealStrategies: [
          `Subtract the two ray measures: ${degB}° − ${degA}° = ${between}°.`,
          `Count up from ${degA}° to ${degB}°: ${degA}° + ${between}° = ${degB}°.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const acute = pick(rng, [35, 45, 55, 65] as const);
      const obtuse = pick(rng, [115, 125, 135, 145] as const);
      return {
        headline: `Four Angle Measures (${acute}°, 90°, ${obtuse}°, 180°)`,
        stimulus: `Compare the four angles ${acute}°, 90°, ${obtuse}°, and 180°. Which angle measure doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${acute}°`, sublabel: 'Acute', whyUnique: 'Only acute angle (less than 90°).' },
          { label: 'B', display: '90°', sublabel: 'Right', whyUnique: 'Only right angle (exactly one-quarter turn).' },
          { label: 'C', display: `${obtuse}°`, sublabel: 'Obtuse', whyUnique: 'Only obtuse angle (between 90° and 180°).' },
          { label: 'D', display: '180°', sublabel: 'Straight', whyUnique: 'Only straight angle (half turn).' },
        ],
        talkQuestions: [
          'Which angles can you form by combining two of the other cards?',
          'Classify every angle as acute, right, obtuse, or straight.',
        ],
        revealAnswer: 'Every angle A, B, C, or D has its own classification!',
        revealStrategies: [
          `A (${acute}°): Only acute angle.`,
          'B (90°): Only right angle.',
          `C (${obtuse}°): Only obtuse angle.`,
          'D (180°): Only straight angle.',
        ],
      };
    },
    (rng) => {
      const side = randInt(rng, 4, 8);
      return {
        headline: `Four Polygons & Symmetry (${side}-Unit Shapes)`,
        stimulus: `Compare these four ${side}-cm polygons and their symmetry lines. Which polygon card doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `Equilateral Triangle (${side} cm)`, sublabel: '3 lines', whyUnique: 'Only polygon with 3 sides (3 lines of symmetry).' },
          { label: 'B', display: `Square (${side} cm)`, sublabel: '4 lines', whyUnique: 'Only quadrilateral with 4 lines of symmetry.' },
          { label: 'C', display: `Rectangle (${side} × ${side + 3})`, sublabel: '2 lines', whyUnique: 'Only quadrilateral with 4 right angles and only 2 lines of symmetry.' },
          { label: 'D', display: `Scalene Triangle (${side}-${side + 2}-${side + 3})`, sublabel: '0 lines', whyUnique: 'Only polygon with 0 lines of symmetry.' },
        ],
        talkQuestions: [
          'Which shapes have at least one right angle?',
          'How many lines of symmetry does each polygon have?',
        ],
        revealAnswer: 'Any of A, B, C, or D stands out clearly!',
        revealStrategies: [
          'A: Only regular triangle (3 lines of symmetry).',
          'B: Only 4-line-symmetry quadrilateral.',
          'C: Only 2-line-symmetry rectangle.',
          'D: Only asymmetric polygon (0 lines).',
        ],
      };
    },
  ],
};

export const G4_TEMPLATES_BY_UNIT: Record<`4-${WarmUpUnitNumber}`, Record<WarmUpRoutine, readonly PromptTemplateFn[]>> = {
  '4-1': G4_U1_TEMPLATES,
  '4-2': G4_U2_TEMPLATES,
  '4-3': G4_U3_TEMPLATES,
  '4-4': G4_U4_TEMPLATES,
  '4-5': G4_U5_TEMPLATES,
  '4-6': G4_U6_TEMPLATES,
  '4-7': G4_U7_TEMPLATES,
};
