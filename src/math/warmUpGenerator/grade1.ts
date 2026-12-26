import { articlePhrase, withIndefiniteArticle } from '../../utils/grammar.ts';
import type { WarmUpRoutine, WarmUpUnitNumber } from '../warmUp.ts';
import {
  STUDENTS,
  formatClockTime,
  pick,
  pluralize,
  randInt,
  type PromptTemplateFn,
} from './helpers.ts';

const G1_U1_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const a = randInt(rng, 2, 8);
      const b = 10 - a;
      return {
        headline: `Partner to 10: ${a} + ? = 10`,
        stimulus: `A 10-frame has ${pluralize(a, 'red counter')} already. How many yellow counters complete the full 10-frame?`,
        visual: {
          kind: 'equation-card',
          expression: `${a} + ? = 10`,
          note: `${a} filled out of 10 boxes!`,
        },
        talkQuestions: [
          `How many empty squares remain in the 10-frame after ${a}?`,
          `How does ${a} + ? = 10 also help you solve 10 − ${a}?`,
        ],
        revealAnswer: `${pluralize(b, 'counter')}`,
        revealStrategies: [
          `Count empty squares on the 10-frame from ${a} up to 10: ${b}.`,
          `Partners of 10: ${a} + ${b} = 10.`,
        ],
      };
    },
    (rng) => {
      const start = randInt(rng, 6, 10);
      const take = randInt(rng, 2, start - 2);
      const left = start - take;
      return {
        headline: `Count Back Within 10: ${start} − ${take}`,
        stimulus: `Start with ${pluralize(start, 'counter')} on a 10-frame and remove ${take}. How many counters stay?`,
        visual: {
          kind: 'equation-card',
          expression: `${start} − ${take} = ?`,
          note: `Count back ${take} steps from ${start}!`,
        },
        talkQuestions: [
          `Which numbers do you say when counting back ${take} from ${start}?`,
          `What addition fact checks ${start} − ${take}?`,
        ],
        revealAnswer: `${pluralize(left, 'counter')}`,
        revealStrategies: [
          `Count back ${take} from ${start} to land on ${left}.`,
          `Think addition: ${take} + ${left} = ${start}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const catA = pick(rng, ['Apples', 'Dogs', 'Sunny', 'Soccer'] as const);
      const catB = pick(rng, ['Pears', 'Fish', 'Rainy', 'Tag'] as const);
      const aCount = randInt(rng, 5, 9);
      const bCount = randInt(rng, 1, aCount - 2);
      const wrongSum = aCount + bCount;
      const diff = aCount - bCount;
      return {
        headline: `Data Compare Check: ${catA} (${aCount}) vs. ${catB} (${bCount})`,
        stimulus: `${student} saw ${pluralize(aCount, 'vote')} for ${catA} and ${pluralize(bCount, 'vote')} for ${catB}, and claimed ${catA} got ${wrongSum} more votes. Fix the error!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${catA} has ${wrongSum} more votes than ${catB}.`,
          steps: [`${catA} = ${aCount}`, `${catB} = ${bCount}`, `${aCount} + ${bCount} = ${wrongSum}`],
        },
        talkQuestions: [
          `Why does ${aCount} + ${bCount} NOT answer "how many more"?`,
          `What operation compares ${aCount} and ${bCount}?`,
        ],
        revealAnswer: `${diff} more (${aCount} − ${bCount} = ${diff})`,
        revealStrategies: [
          `Subtract to compare two categories: ${aCount} − ${bCount} = ${diff}.`,
          `${wrongSum} is the combined total of both categories.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const start = randInt(rng, 3, 6);
      const add = randInt(rng, 2, 10 - start);
      const wrong = start + add - 1;
      const correct = start + add;
      return {
        headline: `Count-On Trap: ${start} + ${add}`,
        stimulus: `${student} solved ${start} + ${add} by saying "${start}" as count 1 and landed on ${wrong}. Spot the mistake!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${start} + ${add} = ${wrong}`,
          steps: [`Start by saying ${start} as 1`, `Count ${add - 1} more numbers`, `Stop at ${wrong}`],
        },
        talkQuestions: [
          `When you say "${start}", have you added a counter yet?`,
          `Which number comes first AFTER ${start} when counting on ${add}?`,
        ],
        revealAnswer: `${correct} (${add} steps past ${start})`,
        revealStrategies: [
          `Hold ${start} in your head and count on ${add} steps starting at ${start + 1} to reach ${correct}.`,
          `Counting ${add} steps after ${start}: ${Array.from({ length: add }, (_, i) => start + 1 + i).join(', ')}.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const c1 = randInt(rng, 5, 9);
      const c2 = randInt(rng, 3, c1 - 1);
      const c3 = randInt(rng, 1, c2 - 1);
      const theme = pick(rng, [
        { title: 'Snacks', a: 'Grapes', b: 'Pretzels', c: 'Crackers' },
        { title: 'Pets', a: 'Dogs', b: 'Cats', c: 'Turtles' },
        { title: 'Weather', a: 'Sunny', b: 'Cloudy', c: 'Windy' },
      ] as const);
      return {
        headline: `1:1 Tally Table: ${theme.title} (${c1}, ${c2}, ${c3})`,
        stimulus: `Examine this 3-category ${theme.title.toLowerCase()} chart (${theme.a}, ${theme.b}, ${theme.c}; each ● = 1 vote). What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: [theme.title, '1:1 Tallies', 'Total?'],
          rows: [
            [theme.a, '● '.repeat(c1).trim(), '?'],
            [theme.b, '● '.repeat(c2).trim(), '?'],
            [theme.c, '● '.repeat(c3).trim(), '?'],
          ],
        },
        talkQuestions: [
          `Which category got the most votes and which got the fewest?`,
          `How many more votes did ${theme.a} get than ${theme.c}?`,
        ],
        revealAnswer: `${theme.a}: ${c1}, ${theme.b}: ${c2}, ${theme.c}: ${c3} (diff ${c1 - c3})`,
        revealStrategies: [
          `Count 1 vote per dot: ${c1}, ${c2}, and ${c3}.`,
          `Total votes = ${c1 + c2 + c3}; ${theme.a} − ${theme.c} = ${c1 - c3}.`,
        ],
      };
    },
    (rng) => {
      const a = randInt(rng, 2, 7);
      const b = 10 - a;
      return {
        headline: `Related 10-Frame Equations: ${a} and 10`,
        stimulus: `Look at how ${a} and 10 pair together in addition and subtraction. What do you notice and wonder?`,
        visual: {
          kind: 'equation-card',
          expression: `${a} + ? = 10   |   10 − ${a} = ?`,
          note: 'Both equations use the same 10-frame!',
        },
        talkQuestions: [
          `Why do both equations have the exact same missing number?`,
          `How many empty squares sit beside ${a} counters on a 10-frame?`,
        ],
        revealAnswer: `${b} missing part`,
        revealStrategies: [
          `${a} + ${b} = 10 and 10 − ${a} = ${b} share the parts ${a} and ${b}.`,
          `On a 10-frame, ${a} filled boxes leave ${b} empty boxes.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const smallOdd = pick(rng, [1, 3] as const);
      const smallEven = pick(rng, [6, 8] as const);
      const nearTen = pick(rng, [7, 9] as const);
      return {
        headline: `Four 10-Frame Counts: ${smallOdd}, ${smallEven}, ${nearTen}, 10`,
        stimulus: `Compare ${smallOdd}, ${smallEven}, ${nearTen}, and 10 on a 10-frame. Which one doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${smallOdd}`, sublabel: 'Less than 5', whyUnique: `Only number smaller than 5 (${smallOdd}).` },
          { label: 'B', display: `${smallEven}`, sublabel: 'Even under 10', whyUnique: `Only even number less than 10.` },
          { label: 'C', display: `${nearTen}`, sublabel: 'Odd over 5', whyUnique: `Only odd number greater than 5.` },
          { label: 'D', display: '10', sublabel: 'Full 10-frame', whyUnique: 'Only two-digit number (fills all 10 boxes).' },
        ],
        talkQuestions: [
          'Which number fills an entire 10-frame?',
          'Which numbers are even vs. odd?',
        ],
        revealAnswer: 'Every number A–D stands out by size, digits, or parity!',
        revealStrategies: [
          `D is 10; A is under 5; B is even under 10; C is odd over 5.`,
          `Only 10 fills a complete 10-frame with zero open boxes.`,
        ],
      };
    },
    (rng) => {
      const d = pick(rng, [2, 3, 4] as const);
      const subStart = pick(rng, [8, 10] as const);
      return {
        headline: `Four Facts Within 10 (${d} + ${d} & ${subStart} − 2)`,
        stimulus: `Look at ${d} + ${d}, ${d} + ${d + 1}, ${subStart} − 2, and 5 + 5. Which fact doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${d} + ${d}`, sublabel: 'Doubles under 10', whyUnique: `Only doubles fact less than 10 (${d * 2}).` },
          { label: 'B', display: `${d} + ${d + 1}`, sublabel: 'Near-doubles', whyUnique: `Only odd total (${d * 2 + 1}).` },
          { label: 'C', display: `${subStart} − 2`, sublabel: 'Subtraction', whyUnique: 'Only subtraction expression.' },
          { label: 'D', display: '5 + 5', sublabel: 'Partners of 10', whyUnique: 'Only addition expression totaling 10.' },
        ],
        talkQuestions: [
          'Which card uses subtraction instead of addition?',
          'Which card gives an odd total?',
        ],
        revealAnswer: 'Any choice A–D is unique by operation, doubles, or parity!',
        revealStrategies: [
          'C is subtraction; B is odd; D equals 10; A is a small doubles fact.',
          'Three cards add while one card subtracts.',
        ],
      };
    },
  ],
};

const G1_U2_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const a = randInt(rng, 2, 8);
      const partner = 10 - a;
      const middle = randInt(rng, 2, 7);
      const total = 10 + middle;
      return {
        headline: `Three Addends: ${a} + ${middle} + ${partner}`,
        stimulus: `Add ${a} + ${middle} + ${partner} mentally. Which two numbers make a friendly 10 first?`,
        visual: {
          kind: 'equation-card',
          expression: `${a} + ${middle} + ${partner} = ?`,
          note: 'Group two partners of 10!',
        },
        talkQuestions: [
          `Which two addends combine to make 10?`,
          `After making 10, how much more do you add?`,
        ],
        revealAnswer: `${total} counters`,
        revealStrategies: [
          `Group (${a} + ${partner}) + ${middle} = 10 + ${middle} = ${total}.`,
          `Add left to right: ${a} + ${middle} = ${a + middle}, then ${a + middle} + ${partner} = ${total}.`,
        ],
      };
    },
    (rng) => {
      const a = randInt(rng, 3, 7);
      const b = randInt(rng, 2, 6);
      const left = a + b;
      const makeFalse = rng() < 0.4;
      const c = Math.max(1, a - 1);
      const d = makeFalse ? left - c + 1 : left - c;
      const right = c + d;
      const isTrue = left === right;
      return {
        headline: `Balance Check: ${a} + ${b} = ${c} + ${d}`,
        stimulus: `Is the equation ${a} + ${b} = ${c} + ${d} true or false? Check both sides!`,
        visual: {
          kind: 'equation-card',
          expression: `${a} + ${b} = ${c} + ${d}`,
          note: 'Does the left pan equal the right pan?',
        },
        talkQuestions: [
          `What does the left side (${a} + ${b}) equal?`,
          `What does the right side (${c} + ${d}) equal?`,
        ],
        revealAnswer: isTrue ? `True (${left} = ${right})` : `False (${left} ≠ ${right})`,
        revealStrategies: [
          `Left side = ${left}; right side = ${right}.`,
          isTrue ? `Both sides match (${left}), so it is true.` : `${left} does not equal ${right}, so it is false.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const a = randInt(rng, 4, 8);
      const b = randInt(rng, 2, 6);
      const sum = a + b;
      const c = randInt(rng, 1, sum - 2);
      const missing = sum - c;
      return {
        headline: `Balance Trap: ${a} + ${b} = ? + ${c}`,
        stimulus: `${student} saw ${a} + ${b} = ? + ${c} and put ${sum} in the box. Fix the balance mistake!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${a} + ${b} = ${sum} + ${c}`,
          steps: [`Compute ${a} + ${b} = ${sum}`, `Put ${sum} right after =`],
        },
        talkQuestions: [
          `If ${sum} goes in the box, what is ${sum} + ${c} on the right side?`,
          `What number plus ${c} equals ${sum}?`,
        ],
        revealAnswer: `${missing} missing number (${sum} = ${missing} + ${c})`,
        revealStrategies: [
          `Left side = ${sum}, so ${missing} + ${c} = ${sum}.`,
          `Check both pans: ${a} + ${b} = ${sum} and ${missing} + ${c} = ${sum}.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const part = randInt(rng, 5, 9);
      const missing = randInt(rng, 3, 8);
      const whole = part + missing;
      const wrong = whole + part;
      return {
        headline: `Story Bond Error: ${part} + ? = ${whole}`,
        stimulus: `${student} read: "${part} shells are in a bucket, and more are added to make ${whole}." ${student} added ${part} + ${whole} = ${wrong}. Explain why!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${wrong} more shells were added.`,
          steps: [`Part = ${part}`, `Whole = ${whole}`, `${part} + ${whole} = ${wrong}`],
        },
        talkQuestions: [
          `Is ${whole} the total whole or a small part?`,
          `How do you solve ${part} + ? = ${whole}?`,
        ],
        revealAnswer: `${missing} shells (${whole} − ${part} = ${missing})`,
        revealStrategies: [
          `Count on from ${part} to ${whole} (or subtract ${whole} − ${part}) to get ${missing}.`,
          `Check the number bond: ${part} + ${missing} = ${whole}.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const v1 = randInt(rng, 6, 10);
      const a1 = randInt(rng, 2, v1 - 2);
      const b1 = v1 - a1;
      const c1 = Math.max(1, a1 - 1);
      const d1 = v1 - c1;
      const v2 = v1 + 2;
      const a2 = randInt(rng, 3, v2 - 3);
      const b2 = v2 - a2;
      return {
        headline: `True/False Equations Around ${v1} and ${v2}`,
        stimulus: `Check these three equations (${a1} + ${b1} = ${c1} + ${d1}, ${v2} = ${a2} + ${b2}, ${a1} + ${b1} = ${c1} + ${d1 + 1}). What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Equation', 'Left Value', 'Right Value', 'Status?'],
          rows: [
            [`${a1} + ${b1} = ${c1} + ${d1}`, `${v1}`, `${v1}`, '?'],
            [`${v2} = ${a2} + ${b2}`, `${v2}`, `${v2}`, '?'],
            [`${a1} + ${b1} = ${c1} + ${d1 + 1}`, `${v1}`, `${v1 + 1}`, '?'],
          ],
        },
        talkQuestions: [
          'What makes the first two equations true even though they look different?',
          'Why is the third equation false?',
        ],
        revealAnswer: `First two are True; ${a1} + ${b1} = ${c1} + ${d1 + 1} is False`,
        revealStrategies: [
          'True equations have equal values on both sides of the = sign.',
          'Any time the left pan and right pan do not match, the equation is false.',
        ],
      };
    },
    (rng) => {
      const part = randInt(rng, 5, 9);
      const missing = randInt(rng, 4, 8);
      const whole = part + missing;
      return {
        headline: `Unknown-Addend Bond: ${part} and ${whole}`,
        stimulus: `A number bond has whole ${whole} and one part ${part}. What do you notice and wonder about these two equations?`,
        visual: {
          kind: 'equation-card',
          expression: `${part} + ? = ${whole}   |   ${whole} − ${part} = ?`,
          note: `Whole = ${whole}, Known Part = ${part}`,
        },
        talkQuestions: [
          `How can you hop from ${part} to 10 and then to ${whole}?`,
          `Why do both equations have the same missing number?`,
        ],
        revealAnswer: `${missing} missing part`,
        revealStrategies: [
          `${part} + ${missing} = ${whole} and ${whole} − ${part} = ${missing}.`,
          `Bridge through 10: ${part} + ${10 - part} = 10, then 10 + ${whole - 10} = ${whole}.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const a = randInt(rng, 3, 5);
      const b = randInt(rng, 2, 4);
      const sum = a + b;
      return {
        headline: `Four Equations Near ${sum}`,
        stimulus: `Compare ${a} + ${b} = ${sum}, ${sum} = ${a} + ${b}, ${a - 1} + ${b + 1} = ${a} + ${b}, and ${a} + ${b} = ${sum + 1}. Which one doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${a} + ${b} = ${sum}`, sublabel: 'Standard form', whyUnique: 'Only true equation with the total on the right.' },
          { label: 'B', display: `${sum} = ${a} + ${b}`, sublabel: 'Total on left', whyUnique: 'Only true equation with the single total on the left.' },
          { label: 'C', display: `${a - 1} + ${b + 1} = ${a} + ${b}`, sublabel: 'Both sides add', whyUnique: 'Only equation with an addition expression on both sides.' },
          { label: 'D', display: `${a} + ${b} = ${sum + 1}`, sublabel: 'Unbalanced', whyUnique: `Only FALSE equation (${sum} does not equal ${sum + 1}).` },
        ],
        talkQuestions: [
          'Which equations are true vs. false?',
          'Which equation has addition on both sides of the equal sign?',
        ],
        revealAnswer: 'Every equation A–D is unique by truth value or layout!',
        revealStrategies: [
          'D is false; C adds on both sides; B puts the total first; A puts the total last.',
          'Three equations are balanced and true while one is unbalanced.',
        ],
      };
    },
    (rng) => {
      const a = randInt(rng, 6, 8);
      const partner = 10 - a;
      const mid = randInt(rng, 2, 5);
      return {
        headline: `Four 3-Addend Sums (${a} + ${partner} + ${mid})`,
        stimulus: `Look at ${a} + ${partner} + ${mid}, 5 + 5 + ${mid + 1}, ${a + 1} + ${partner - 1} + ${mid + 2}, and ${mid} + ${mid} + ${mid}. Which doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${a} + ${partner} + ${mid}`, sublabel: `Make 10 (${a} + ${partner})`, whyUnique: `Only sum equal to ${10 + mid} with ${a} + ${partner}.` },
          { label: 'B', display: `5 + 5 + ${mid + 1}`, sublabel: 'Doubles make 10', whyUnique: `Only sum equal to ${11 + mid} using 5 + 5.` },
          { label: 'C', display: `${a + 1} + ${partner - 1} + ${mid + 2}`, sublabel: 'Make 10', whyUnique: `Only sum equal to ${12 + mid}.` },
          { label: 'D', display: `${mid} + ${mid} + ${mid}`, sublabel: 'Three equal parts', whyUnique: 'Only expression with three identical addends.' },
        ],
        talkQuestions: [
          'Which expressions have two numbers that make 10?',
          'Which expression repeats the exact same number three times?',
        ],
        revealAnswer: 'Any choice A–D stands out by addend structure or total!',
        revealStrategies: [
          'D uses three identical addends; A, B, and C each contain a make-10 pair with different totals.',
          'Grouping two numbers that make 10 first turns three addends into 10 + ones.',
        ],
      };
    },
  ],
};

const G1_U3_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const a = pick(rng, [7, 8, 9] as const);
      const b = randInt(rng, 10 - a + 2, 9);
      const sum = a + b;
      const toTen = 10 - a;
      return {
        headline: `Make-a-10 Within 20: ${a} + ${b}`,
        stimulus: `Use a double 10-frame to fill 10 first and solve ${a} + ${b}.`,
        visual: {
          kind: 'equation-card',
          expression: `${a} + ${b} = ?`,
          note: `Move ${toTen} from ${b} to fill the first 10-frame!`,
        },
        talkQuestions: [
          `How many counters does ${a} need to reach 10?`,
          `How many counters go into the second 10-frame?`,
        ],
        revealAnswer: `${sum} counters`,
        revealStrategies: [
          `Make 10: ${a} + ${toTen} = 10, then 10 + ${b - toTen} = ${sum}.`,
          `Count on from ${a} by ${b} to reach ${sum}.`,
        ],
      };
    },
    (rng) => {
      const whole = randInt(rng, 12, 17);
      const ones = whole - 10;
      const extra = randInt(rng, 2, 5);
      const sub = ones + extra;
      const left = whole - sub;
      return {
        headline: `Back to 10 on a Rekenrek: ${whole} − ${sub}`,
        stimulus: `Slide back from ${whole} beads on a 20-bead rekenrek to take away ${sub}. How many beads remain?`,
        visual: {
          kind: 'equation-card',
          expression: `${whole} − ${sub} = ?`,
          note: `Take away ${ones} first to land on 10!`,
        },
        talkQuestions: [
          `After subtracting ${ones} to reach 10, how many more beads must be taken away?`,
          `What is 10 − ${extra}?`,
        ],
        revealAnswer: `${left} remaining`,
        revealStrategies: [
          `${whole} − ${ones} = 10, then 10 − ${extra} = ${left}.`,
          `Think addition: ${sub} + ${left} = ${whole}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const b = randInt(rng, 4, 8);
      const wrong = 10 + b;
      const correct = 9 + b;
      return {
        headline: `Double-Count Trap: 9 + ${b}`,
        stimulus: `${student} turned 9 into 10 to solve 9 + ${b} and got ${wrong}. Spot the extra counter!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `9 + ${b} = ${wrong}`,
          steps: ['Turn 9 into 10', `Add all ${b} counters`, `10 + ${b} = ${wrong}`],
        },
        talkQuestions: [
          `Where did the 1 counter that changed 9 to 10 come from?`,
          `How many counters stay in ${b} after moving 1?`,
        ],
        revealAnswer: `${correct} total (10 + ${b - 1})`,
        revealStrategies: [
          `9 + 1 = 10 and ${b} − 1 = ${b - 1}, so 10 + ${b - 1} = ${correct}.`,
          `Do not double-count the 1 counter that moved from ${b} into 9.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const whole = randInt(rng, 12, 15);
      const ones = whole - 10;
      const sub = randInt(rng, ones + 2, 9);
      const wrong = 10 + (sub - ones);
      const correct = whole - sub;
      return {
        headline: `Flipped Ones Error: ${whole} − ${sub}`,
        stimulus: `${student} solved ${whole} − ${sub} and wrote ${wrong} by subtracting ${ones} from ${sub}. Fix the error!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${whole} − ${sub} = ${wrong}`,
          steps: ['Keep 1 ten (10)', `Flip ${ones} − ${sub} to ${sub} − ${ones} = ${sub - ones}`, `Write ${wrong}`],
        },
        talkQuestions: [
          `Should ${whole} − ${sub} be greater than 10 or less than 10?`,
          `How do you step back through 10 from ${whole}?`,
        ],
        revealAnswer: `${correct} remaining (${whole} − ${ones} − ${sub - ones})`,
        revealStrategies: [
          `Subtract ${ones} to reach 10, then subtract ${sub - ones} more: 10 − ${sub - ones} = ${correct}.`,
          `Check by adding: ${correct} + ${sub} = ${whole}.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const a = randInt(rng, 7, 9);
      const b = randInt(rng, 4, 6);
      const sum = a + b;
      return {
        headline: `Turn-Around Facts: ${a} + ${b} and ${b} + ${a}`,
        stimulus: `Compare ${a} + ${b} and ${b} + ${a} on a double 10-frame. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Equation', 'Top Frame', 'Bottom Frame', 'Sum?'],
          rows: [
            [`${a} + ${b}`, `${a} red`, `${b} yellow`, '?'],
            [`${b} + ${a}`, `${b} yellow`, `${a} red`, '?'],
          ],
        },
        talkQuestions: [
          'Why do both rows give the exact same total?',
          `Which start number (${a} or ${b}) is closer to 10?`,
        ],
        revealAnswer: `${sum} in both rows (order of addends does not change the sum)`,
        revealStrategies: [
          `${a} + ${b} = ${b} + ${a} = ${sum}.`,
          `Starting from the larger number (${a}) reaches 10 in fewer steps.`,
        ],
      };
    },
    (rng) => {
      const p1 = randInt(rng, 6, 9);
      const p2 = randInt(rng, 5, 8);
      const whole = p1 + p2;
      return {
        headline: `Think Addition Within 20: ${p1} and ${whole}`,
        stimulus: `Study ${p1} + ? = ${whole} and ${whole} − ${p1} = ? together. What do you notice and wonder?`,
        visual: {
          kind: 'equation-card',
          expression: `${p1} + ? = ${whole}   |   ${whole} − ${p1} = ?`,
          note: `Bridge ${p1} -> 10 -> ${whole}!`,
        },
        talkQuestions: [
          `How many jumps from ${p1} to 10, and from 10 to ${whole}?`,
          `How does addition help solve teen subtraction?`,
        ],
        revealAnswer: `${p2} missing part`,
        revealStrategies: [
          `${p1} + ${10 - p1} = 10 and 10 + ${whole - 10} = ${whole}, so ${10 - p1} + ${whole - 10} = ${p2}.`,
          `Related fact: ${p1} + ${p2} = ${whole} and ${whole} − ${p1} = ${p2}.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const d = randInt(rng, 6, 8);
      const target = d * 2 + 1;
      return {
        headline: `Four Sums Near ${target}`,
        stimulus: `Compare ${d} + ${d}, ${d + 1} + ${d}, 9 + ${target - 9}, and 10 + ${target - 10}. Which one doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${d} + ${d}`, sublabel: 'Exact doubles', whyUnique: `Only doubles fact (total = ${d * 2}).` },
          { label: 'B', display: `${d + 1} + ${d}`, sublabel: 'Near-doubles', whyUnique: `Only near-doubles sum totaling ${target}.` },
          { label: 'C', display: `9 + ${target - 9}`, sublabel: 'Make-10 from 9', whyUnique: 'Only expression starting with 9.' },
          { label: 'D', display: `10 + ${target - 10}`, sublabel: 'Ten plus ones', whyUnique: 'Only expression already starting with 10.' },
        ],
        talkQuestions: [
          `Which expressions equal ${target}?`,
          'Which expression already starts with a full 10?',
        ],
        revealAnswer: 'Every expression A–D stands out by doubles, 9-bridge, or 10-start!',
        revealStrategies: [
          `A equals ${d * 2}; B, C, and D equal ${target} using different strategies.`,
          `D starts with 10 while C bridges from 9.`,
        ],
      };
    },
    (rng) => {
      const d = randInt(rng, 6, 9);
      const teen = randInt(rng, 11, 15);
      return {
        headline: `Four Teen Subtractions (${teen} − ${teen - 10} & ${d * 2} − ${d})`,
        stimulus: `Compare ${teen} − ${teen - 10}, ${teen + 1} − 9, ${d * 2} − ${d}, and 10 − 3. Which one doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${teen} − ${teen - 10}`, sublabel: 'Lands on 10', whyUnique: 'Only subtraction that lands cleanly on 10.' },
          { label: 'B', display: `${teen + 1} − 9`, sublabel: 'Take 9 from teen', whyUnique: `Only subtraction taking away 9 (equals ${teen + 1 - 9}).` },
          { label: 'C', display: `${d * 2} − ${d}`, sublabel: 'Half of a double', whyUnique: `Only subtraction using a doubles fact (answer ${d}).` },
          { label: 'D', display: '10 − 3', sublabel: 'Within 10', whyUnique: 'Only expression starting from 10 instead of a teen number.' },
        ],
        talkQuestions: [
          'Which expression starts at 10 instead of a teen number?',
          'Which expression uses a doubles fact?',
        ],
        revealAnswer: 'Any choice A–D is unique by starting number, answer, or strategy!',
        revealStrategies: [
          'D starts at 10; A lands on 10; C uses doubles; B takes away 9.',
          'Three problems start with teen numbers while one starts with 10.',
        ],
      };
    },
  ],
};

const G1_U4_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const tens = randInt(rng, 2, 9);
      const ones = randInt(rng, 1, 9);
      const value = tens * 10 + ones;
      return {
        headline: `Tens and Ones: ${tens}T + ${ones}O`,
        stimulus: `You build a number with ${pluralize(tens, 'ten rod', 'tens rods')} and ${pluralize(ones, 'one cube', 'ones cubes')}. What two-digit number is that?`,
        visual: {
          kind: 'equation-card',
          expression: `${pluralize(tens, 'ten')} + ${pluralize(ones, 'one')} = ?`,
          note: `${pluralize(tens, 'ten')} = ${tens * 10}`,
        },
        talkQuestions: [
          `What is the value of ${tens} tens rods?`,
          `How do ${tens * 10} and ${ones} combine?`,
        ],
        revealAnswer: `${value} standard form`,
        revealStrategies: [
          `${tens * 10} + ${ones} = ${value}.`,
          `Write ${tens} in the tens column and ${ones} in the ones column: ${value}.`,
        ],
      };
    },
    (rng) => {
      const start = randInt(rng, 97, 114);
      const n1 = start + 1;
      const n2 = start + 2;
      const n3 = start + 3;
      const min = Math.max(90, start - 5);
      const max = min + 30;
      return {
        headline: `120-Chart Count On from ${start}`,
        stimulus: `Start at ${start} on the 120-chart and count forward 3 numbers by 1s. Which three numbers come next?`,
        visual: {
          kind: 'number-line',
          min,
          max,
          stepLabel: '120-Chart Segment',
          markers: [
            { pos: min, label: `${min}` },
            { pos: start, label: `Start ${start}`, highlight: true },
            { pos: max, label: `${max}` },
          ],
        },
        talkQuestions: [
          `What comes immediately after ${start}?`,
          `Which digit changes when counting forward by 1s?`,
        ],
        revealAnswer: `${n1}, ${n2}, ${n3}`,
        revealStrategies: [
          `Count forward by 1s from ${start}: ${n1}, ${n2}, ${n3}.`,
          `Each step right on the 120-chart adds 1.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const tens = randInt(rng, 2, 8);
      let ones = randInt(rng, 1, 9);
      if (ones === tens) ones = tens < 9 ? tens + 1 : tens - 1;
      const correct = tens * 10 + ones;
      const swapped = ones * 10 + tens;
      return {
        headline: `Swapped Digits Check: ${tens}T and ${ones}O`,
        stimulus: `${student} built ${pluralize(tens, 'ten')} and ${pluralize(ones, 'one')} and wrote ${swapped}. Fix the digit swap!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${pluralize(tens, 'ten')} and ${pluralize(ones, 'one')} = ${swapped}`,
          steps: [`${pluralize(tens, 'ten')}`, `${pluralize(ones, 'one')}`, `Wrote ${ones} then ${tens} -> ${swapped}`],
        },
        talkQuestions: [
          `Which digit belongs on the left (tens place)?`,
          `Why does ${swapped} mean ${pluralize(ones, 'ten')} instead of ${pluralize(tens, 'ten')}?`,
        ],
        revealAnswer: `${correct} (${tens} in tens place, ${ones} in ones place)`,
        revealStrategies: [
          `${pluralize(tens, 'ten')} = ${tens * 10}, plus ${pluralize(ones, 'one')} = ${correct}.`,
          `Tens always belong on the left and ones on the right.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const tSmall = randInt(rng, 2, 6);
      const tBig = tSmall + randInt(rng, 1, 2);
      const oBig = randInt(rng, 7, 9);
      const oSmall = randInt(rng, 1, 4);
      const a = tSmall * 10 + oBig;
      const b = tBig * 10 + oSmall;
      return {
        headline: `Compare Tens First: ${a} vs. ${b}`,
        stimulus: `${student} wrote ${a} > ${b} because ${oBig} is bigger than ${oSmall}. Explain why that comparison is false!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${a} > ${b}`,
          steps: [`Ones in ${a}: ${oBig}`, `Ones in ${b}: ${oSmall}`, `${oBig} > ${oSmall}`],
        },
        talkQuestions: [
          'Which place value should you compare first in two-digit numbers?',
          `Compare ${tSmall} tens against ${tBig} tens!`,
        ],
        revealAnswer: `${a} < ${b} (${tBig} tens is greater than ${tSmall} tens)`,
        revealStrategies: [
          `Tens outweigh ones: ${tSmall * 10} < ${tBig * 10}, so ${a} < ${b}.`,
          `Only check the ones digits when the tens digits are equal.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const n1 = randInt(rng, 22, 48);
      const n2 = n1 + 31;
      return {
        headline: `120-Chart Moves for ${n1} and ${n2}`,
        stimulus: `Examine the +1, +10, and −10 neighbors of ${n1} and ${n2} on a 120-chart. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Number', '+1 (Right)', '+10 (Down)', '−10 (Up)?'],
          rows: [
            [`${n1}`, `${n1 + 1}`, `${n1 + 10}`, '?'],
            [`${n2}`, `${n2 + 1}`, `${n2 + 10}`, '?'],
          ],
        },
        talkQuestions: [
          'What changes when you move down 1 row (+10) vs. up 1 row (−10)?',
          'Which digit stays identical when moving vertically on the 120-chart?',
        ],
        revealAnswer: `${n1 - 10} and ${n2 - 10}`,
        revealStrategies: [
          `Moving up 1 row subtracts 10 while keeping the ones digit fixed: ${n1} − 10 = ${n1 - 10}, ${n2} − 10 = ${n2 - 10}.`,
          `Moving down 1 row adds 10: ${n1} + 10 = ${n1 + 10}, ${n2} + 10 = ${n2 + 10}.`,
        ],
      };
    },
    (rng) => {
      const d1 = randInt(rng, 2, 4);
      const d2 = randInt(rng, 6, 9);
      const low = d1 * 10 + d2;
      const high = d2 * 10 + d1;
      return {
        headline: `Swapped Digits: ${low} vs. ${high}`,
        stimulus: `Compare ${low} and ${high} built with tens rods and ones cubes. What do you notice and wonder?`,
        visual: {
          kind: 'equation-card',
          expression: `${low}   vs.   ${high}`,
          note: `Same digits: ${d1} and ${d2}`,
        },
        talkQuestions: [
          `How many tens rods are in ${low} vs. ${high}?`,
          `Which number is greater and why?`,
        ],
        revealAnswer: `${high} > ${low} (${d2} tens > ${d1} tens)`,
        revealStrategies: [
          `${high} has ${d2} tens (${d2 * 10}), while ${low} has ${d1} tens (${d1 * 10}).`,
          `Comparing tens first immediately shows ${high} > ${low}.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const t = randInt(rng, 3, 6);
      let o = pick(rng, [3, 5, 7, 9] as const);
      if (o === t) o = o === 9 ? 7 : ((o + 2) as 3 | 5 | 7 | 9);
      return {
        headline: `Four 2-Digit Numbers (${t}0 & ${t}${o})`,
        stimulus: `Compare 1${o}, ${t}0, ${t}${o}, and ${o}${t}. Which one doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `1${o}`, sublabel: 'Teen number', whyUnique: 'Only teen number (less than 20).' },
          { label: 'B', display: `${t}0`, sublabel: 'Decade multiple', whyUnique: 'Only multiple of 10 (0 in the ones place).' },
          { label: 'C', display: `${t}${o}`, sublabel: `${t} tens, ${o} ones`, whyUnique: `Only number in the ${t}0s with ${o} ones.` },
          { label: 'D', display: `${o}${t}`, sublabel: `${o} tens, ${t} ones`, whyUnique: `Only number with ${o} tens and ${t} ones.` },
        ],
        talkQuestions: [
          'Which number has 0 in the ones place?',
          'Which number is a teen number under 20?',
        ],
        revealAnswer: 'Every number A–D stands out by tens, ones, or teens!',
        revealStrategies: [
          `A is < 20; B ends in 0; C has ${t} tens and ${o} ones; D swaps them.`,
          `Three cards are 20 or greater while one is a teen number.`,
        ],
      };
    },
    (rng) => {
      const edge = randInt(rng, 82, 88);
      return {
        headline: `Four 120-Chart Landmarks Near ${edge}`,
        stimulus: `Compare ${edge}, 99, 100, and ${edge + 26} on the 120-chart. Which one doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${edge}`, sublabel: 'In the 80s row', whyUnique: 'Only number less than 90.' },
          { label: 'B', display: '99', sublabel: 'End of 2-digit numbers', whyUnique: 'Only number equal to 9 tens + 9 ones.' },
          { label: 'C', display: '100', sublabel: '10 tens', whyUnique: 'Only exact hundred (ends in 00).' },
          { label: 'D', display: `${edge + 26}`, sublabel: 'Past 100', whyUnique: 'Only number greater than 105.' },
        ],
        talkQuestions: [
          'Which numbers are 2-digit vs. 3-digit?',
          'Which number stands for 10 tens?',
        ],
        revealAnswer: 'Any choice A–D is unique by digits or benchmark!',
        revealStrategies: [
          'A and B have 2 digits; C and D have 3 digits.',
          'C is exactly 100 while B is 1 less than 100.',
        ],
      };
    },
  ],
};

const G1_U5_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const aT = randInt(rng, 2, 6);
      const aO = randInt(rng, 1, 9);
      const addT = randInt(rng, 1, 9 - aT);
      const a = aT * 10 + aO;
      const b = addT * 10;
      const sum = a + b;
      return {
        headline: `Add Tens: ${a} + ${b}`,
        stimulus: `Start with ${a} and add ${pluralize(addT, 'ten rod', 'tens rods')} (${b}). What is ${a} + ${b}?`,
        visual: {
          kind: 'equation-card',
          expression: `${a} + ${b} = ?`,
          note: `Combine ${pluralize(aT, 'ten')} and ${pluralize(addT, 'ten')}!`,
        },
        talkQuestions: [
          `How many tens do you get when you combine ${pluralize(aT, 'ten')} and ${pluralize(addT, 'ten')}?`,
          `Does the ones digit (${aO}) change?`,
        ],
        revealAnswer: `${sum} total`,
        revealStrategies: [
          `${pluralize(aT + addT, 'ten')} and ${pluralize(aO, 'one')} = ${sum}.`,
          `Skip-count by 10s from ${a} to reach ${sum}.`,
        ],
      };
    },
    (rng) => {
      const aT = randInt(rng, 5, 9);
      const bT = randInt(rng, 2, aT - 1);
      const a = aT * 10;
      const b = bT * 10;
      const diff = a - b;
      return {
        headline: `Subtract Tens: ${a} − ${b}`,
        stimulus: `Start with ${pluralize(aT, 'ten')} (${a}) and subtract ${pluralize(bT, 'ten')} (${b}). What remains?`,
        visual: {
          kind: 'equation-card',
          expression: `${a} − ${b} = ?`,
          note: `Think: ${pluralize(aT, 'ten')} minus ${pluralize(bT, 'ten')}!`,
        },
        talkQuestions: [
          `How does ${aT} − ${bT} help you find ${a} − ${b}?`,
          `How many tens remain?`,
        ],
        revealAnswer: `${diff} remaining`,
        revealStrategies: [
          `${pluralize(aT, 'ten')} − ${pluralize(bT, 'ten')} = ${pluralize(aT - bT, 'ten')} = ${diff}.`,
          `Check by adding: ${diff} + ${b} = ${a}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const aT = randInt(rng, 2, 5);
      const aO = randInt(rng, 1, 5);
      const bT = randInt(rng, 2, 4);
      const a = aT * 10 + aO;
      const b = bT * 10;
      const wrong = a + bT;
      const correct = a + b;
      return {
        headline: `Tens-to-Ones Error: ${a} + ${b}`,
        stimulus: `${student} added ${a} + ${b} and got ${wrong}. Check which place ${student} added ${bT} into!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${a} + ${b} = ${wrong}`,
          steps: [`Start at ${a}`, `Add ${bT} to ${pluralize(aO, 'one')}`, `Write ${wrong}`],
        },
        talkQuestions: [
          `In ${b}, does ${bT} represent ${bT} ones or ${bT} tens?`,
          `What happens when you add ${bT} tens to ${aT} tens?`,
        ],
        revealAnswer: `${correct} (add ${bT} tens, not ${bT} ones)`,
        revealStrategies: [
          `${a} + ${b} = ${(aT + bT) * 10 + aO} = ${correct}.`,
          `Adding a multiple of 10 changes the tens place, not the ones place.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const aT = randInt(rng, 2, 6);
      const aO = randInt(rng, 6, 9);
      const b = randInt(rng, 10 - aO + 1, 8);
      const a = aT * 10 + aO;
      const correct = a + b;
      const wrong = aT * 10 + ((aO + b) % 10);
      return {
        headline: `Forgot New Ten: ${a} + ${b}`,
        stimulus: `${student} added ${a} + ${b} and got ${wrong}. Spot what happened to the 10 bundled ones!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${a} + ${b} = ${wrong}`,
          steps: [`Keep ${pluralize(aT, 'ten')}`, `Add ${aO} + ${b} = ${aO + b}`, `Keep only ${pluralize((aO + b) % 10, 'one')} -> ${wrong}`],
        },
        talkQuestions: [
          `How many ones do ${aO} + ${b} make altogether?`,
          `Why must the sum of ${a} + ${b} be bigger than ${a}?`,
        ],
        revealAnswer: `${correct} (${aO + b} bundles into 1 new ten + ${pluralize((aO + b) % 10, 'one')})`,
        revealStrategies: [
          `${aT * 10} + ${aO + b} = ${correct}.`,
          `Bridge to the next ten: ${a} + ${10 - aO} = ${(aT + 1) * 10}, then add ${b - (10 - aO)} = ${correct}.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const n1 = randInt(rng, 21, 39);
      const n2 = randInt(rng, 41, 59);
      const n3 = randInt(rng, 61, 85);
      return {
        headline: `10 Less & 10 More: ${n1}, ${n2}, ${n3}`,
        stimulus: `Examine 10 less and 10 more for ${n1}, ${n2}, and ${n3}. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['10 Less (−10)', 'Number', '10 More (+10)?'],
          rows: [
            [`${n1 - 10}`, `${n1}`, '?'],
            [`${n2 - 10}`, `${n2}`, '?'],
            [`${n3 - 10}`, `${n3}`, '?'],
          ],
        },
        talkQuestions: [
          'Which digit changes in every row when finding 10 more or 10 less?',
          'Why does the ones digit stay identical?',
        ],
        revealAnswer: `${n1 + 10}, ${n2 + 10}, ${n3 + 10}`,
        revealStrategies: [
          `Adding 10 increases the tens digit by 1: ${n1 + 10}, ${n2 + 10}, ${n3 + 10}.`,
          `Subtracting 10 decreases the tens digit by 1 while keeping ones the same.`,
        ],
      };
    },
    (rng) => {
      const aT = randInt(rng, 2, 5);
      const aO = randInt(rng, 6, 9);
      const b = randInt(rng, 10 - aO + 1, 8);
      const a = aT * 10 + aO;
      const total = a + b;
      const rawOnes = aO + b;
      return {
        headline: `Bundling a New Ten for ${a} + ${b}`,
        stimulus: `Compare the blocks for ${a} + ${b} before and after bundling 10 ones. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Stage', 'Tens Rods', 'Ones Cubes', 'Value?'],
          rows: [
            ['Combined', pluralize(aT, 'ten'), pluralize(rawOnes, 'one'), '?'],
            ['Bundled', pluralize(aT + 1, 'ten'), pluralize(rawOnes - 10, 'one'), '?'],
          ],
        },
        talkQuestions: [
          'Why did the tens go up by 1 while the ones went down by 10?',
          'Do both rows represent the exact same value?',
        ],
        revealAnswer: `${total} in both stages`,
        revealStrategies: [
          `${aT * 10} + ${rawOnes} = ${total} and ${(aT + 1) * 10} + ${rawOnes - 10} = ${total}.`,
          `Trading 10 ones cubes for 1 ten rod keeps the total value unchanged.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const t = randInt(rng, 2, 4);
      return {
        headline: `Four Sums Within 100 (${t}4 + 20 & ${t}8 + 5)`,
        stimulus: `Compare ${t}4 + 20, ${t}3 + 4, ${t}8 + 5, and 40 + 50. Which one doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${t}4 + 20`, sublabel: 'Add tens only', whyUnique: `Only problem adding a multiple of 10 (${(t + 2) * 10 + 4}).` },
          { label: 'B', display: `${t}3 + 4`, sublabel: 'No new ten', whyUnique: `Only problem adding ones without bundling (${t * 10 + 7}).` },
          { label: 'C', display: `${t}8 + 5`, sublabel: 'Makes a new ten', whyUnique: `Only problem bundling 10 ones into a new ten (${(t + 1) * 10 + 3}).` },
          { label: 'D', display: '40 + 50', sublabel: 'Two decade numbers', whyUnique: 'Only sum equal to 90 (two multiples of 10).' },
        ],
        talkQuestions: [
          'Which expression makes a new ten from ones?',
          'Which expression adds two multiples of 10?',
        ],
        revealAnswer: 'Every expression A–D stands out by regrouping or tens structure!',
        revealStrategies: [
          'C bundles a new ten; D adds two multiples of 10; A adds 20; B needs no regrouping.',
          'Three expressions add single-digit or two-digit non-decade addends while D adds two decades.',
        ],
      };
    },
    (rng) => {
      const base = pick(rng, [50, 60, 70] as const);
      const isDoublesTens = base % 20 === 0;
      const exprC = isDoublesTens ? `${base / 2} + ${base / 2}` : `10 + ${base - 10}`;
      const sublabelC = isDoublesTens ? 'Doubles tens' : 'Start with 10';
      const whyUniqueC = isDoublesTens
        ? `Only doubles fact totaling ${base}.`
        : 'Only expression starting with 10.';
      return {
        headline: `Four Decade Expressions Making ${base} or ${base - 10}`,
        stimulus: `Compare ${base - 20} + 20, ${base + 10} − 10, ${exprC}, and ${base + 20} − 30. Which one doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${base - 20} + 20`, sublabel: `Equals ${base}`, whyUnique: `Only addition of ${base - 20} and 20.` },
          { label: 'B', display: `${base + 10} − 10`, sublabel: '10 less', whyUnique: 'Only expression subtracting 10.' },
          { label: 'C', display: exprC, sublabel: sublabelC, whyUnique: whyUniqueC },
          { label: 'D', display: `${base + 20} − 30`, sublabel: `Equals ${base - 10}`, whyUnique: `Only expression equal to ${base - 10} instead of ${base}.` },
        ],
        talkQuestions: [
          `Which three expressions all equal ${base}?`,
          'Which two expressions use subtraction?',
        ],
        revealAnswer: 'Any choice A–D is unique by addends, operation, or answer!',
        revealStrategies: [
          `D equals ${base - 10} while A, B, and C equal ${base}.`,
          isDoublesTens
            ? 'C is a doubles fact while B and D use subtraction.'
            : 'C starts with 10 while B and D use subtraction.',
        ],
      };
    },
  ],
};

const G1_U6_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const sets = [
        ['Eraser', 'Marker', 'Ruler'],
        ['Paperclip', 'Crayon', 'Pencil'],
        ['Acorn', 'Leaf', 'Twig'],
        ['Button', 'Spoon', 'Straw'],
      ] as const;
      const [short, mid, long] = pick(rng, sets);
      return {
        headline: `Order Three: ${short}, ${mid}, ${long}`,
        stimulus: `${articlePhrase(long, true)} is longer than ${articlePhrase(mid)}, and the ${mid} is longer than ${articlePhrase(short)}. Order them from shortest to longest!`,
        visual: {
          kind: 'equation-card',
          expression: `${long} > ${mid}   and   ${mid} > ${short}`,
          note: 'Shortest first, longest last!',
        },
        talkQuestions: [
          `Which object is shorter than both of the other two?`,
          `How do you know ${long} is longer than ${short} indirectly?`,
        ],
        revealAnswer: `${short}, ${mid}, ${long}`,
        revealStrategies: [
          `${short} < ${mid} < ${long}, so shortest to longest is ${short}, ${mid}, ${long}.`,
          `${mid} sits between ${short} and ${long}.`,
        ],
      };
    },
    (rng) => {
      const partA = randInt(rng, 2, 6);
      const partB = randInt(rng, 2, 5);
      const cubes = partA + partB;
      const item = pick(rng, ['crayon', 'craft stick', 'pencil', 'paintbrush', 'marker'] as const);
      return {
        headline: `End-to-End Cubes: ${partA} + ${partB} Aligned`,
        stimulus: `You line up ${pluralize(partA, 'red unit cube')} and ${pluralize(partB, 'blue unit cube')} end-to-end along ${articlePhrase(item)} with zero gaps or overlaps. How many cubes long is it?`,
        visual: {
          kind: 'number-line',
          min: 0,
          max: 12,
          stepLabel: 'Unit Cubes',
          markers: [
            { pos: 0, label: 'Start 0' },
            { pos: partA, label: `${partA} red` },
            { pos: cubes, label: 'End ?', highlight: true },
            { pos: 12, label: '12' },
          ],
        },
        talkQuestions: [
          'Why do all unit cubes need to be the exact same size?',
          `How do ${partA} red cubes and ${partB} blue cubes combine end-to-end?`,
        ],
        revealAnswer: `${pluralize(cubes, 'cube')}`,
        revealStrategies: [
          `Add the aligned unit cubes end-to-end: ${partA} + ${partB} = ${pluralize(cubes, 'cube')}.`,
          `Keep every cube touching edge-to-edge from 0 to the end.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const trueLen = randInt(rng, 6, 10);
      const gappedCount = trueLen - 2;
      return {
        headline: `Gapped Cubes Trap: ${gappedCount} vs. ${trueLen} Cubes`,
        stimulus: `${student} measured ${withIndefiniteArticle(trueLen)} ${trueLen}-cube strip with ${gappedCount} cubes by leaving spaces between them. Fix the measurement!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `The strip is ${gappedCount} cubes long.`,
          steps: [`Placed ${gappedCount} cubes`, 'Left gaps between cubes', `Counted ${gappedCount}`],
        },
        talkQuestions: [
          'Why does leaving gaps make the cube count too small?',
          'How must cubes touch when measuring length?',
        ],
        revealAnswer: `${trueLen} cubes (no gaps between unit cubes)`,
        revealStrategies: [
          `Unit cubes must touch end-to-end with zero gaps, giving ${trueLen} cubes.`,
          `Leaving spaces skips parts of the strip and undercounts.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const trueLen = randInt(rng, 4, 8);
      const overlappedCount = trueLen + 2;
      return {
        headline: `Overlapping Cubes Trap: ${overlappedCount} vs. ${trueLen} Cubes`,
        stimulus: `${student} overlapped ${overlappedCount} unit cubes along ${withIndefiniteArticle(trueLen)} ${trueLen}-cube crayon and wrote "${overlappedCount} cubes." Explain the error!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `The crayon is ${overlappedCount} cubes long.`,
          steps: ['Laid cubes along crayon', 'Overlapped cube edges', `Counted ${overlappedCount}`],
        },
        talkQuestions: [
          'Why does overlapping cubes produce a number that is too large?',
          'How should the cubes be placed instead?',
        ],
        revealAnswer: `${trueLen} cubes (no overlaps between unit cubes)`,
        revealStrategies: [
          `Overlapping squeezes extra cubes into the same space; aligned cubes give ${trueLen} cubes.`,
          `Every unit cube must sit next to the previous cube without overlapping.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const s = randInt(rng, 2, 3);
      const m = randInt(rng, 5, 7);
      const l = randInt(rng, 9, 12);
      return {
        headline: `Three Object Lengths (${s}, ${m}, ${l} Cubes)`,
        stimulus: `Compare the cube lengths of three items (${s}, ${m}, and ${l} cubes). What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Item', 'Length (Cubes)', 'Order?'],
          rows: [
            ['Paperclip', `${pluralize(s, 'cube')}`, '?'],
            ['Marker', `${pluralize(m, 'cube')}`, '?'],
            ['Pencil', `${pluralize(l, 'cube')}`, '?'],
          ],
        },
        talkQuestions: [
          'Which item is longest and which is shortest?',
          `How many cubes longer is the Pencil than the Paperclip?`,
        ],
        revealAnswer: `Longest to shortest: ${l}, ${m}, ${s} (diff ${l - s} cubes)`,
        revealStrategies: [
          `Compare cube counts: ${l} > ${m} > ${s}; ${l} − ${s} = ${l - s}.`,
          `Shortest to longest order is ${s}, ${m}, ${l} cubes.`,
        ],
      };
    },
    (rng) => {
      const trueLen = randInt(rng, 6, 10);
      const gapped = trueLen - 2;
      return {
        headline: `Same Strip, Two Cube Counts (${trueLen} vs. ${gapped})`,
        stimulus: `Compare measuring ${withIndefiniteArticle(trueLen)} ${trueLen}-cube strip end-to-end vs. with spaces between cubes. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Method', 'Cube Placement', 'Count'],
          rows: [
            ['End-to-End', 'Touching, no gaps', `${pluralize(trueLen, 'cube')}`],
            ['Spaced Out', 'Gaps left between cubes', `${pluralize(gapped, 'cube')}`],
          ],
        },
        talkQuestions: [
          'Did the physical strip get shorter when gaps appeared?',
          'Which count shows the accurate length?',
        ],
        revealAnswer: `${trueLen} cubes is accurate (gaps undercount)`,
        revealStrategies: [
          `Units must touch end-to-end with zero gaps or overlaps to measure ${trueLen} cubes.`,
          `Spaces between cubes always produce a smaller, inaccurate count.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const a = randInt(rng, 2, 3);
      const b = 5;
      const c = pick(rng, [6, 8] as const);
      const d = randInt(rng, 11, 13);
      return {
        headline: `Four Cube Lengths (${a}, ${b}, ${c}, ${d})`,
        stimulus: `Compare ${pluralize(a, 'cube')}, ${b} cubes, ${c} cubes, and ${d} cubes. Which length doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${a} cubes`, sublabel: 'Shortest', whyUnique: `Only length shorter than 4 cubes (${a}).` },
          { label: 'B', display: `${b} cubes`, sublabel: 'Half of 10', whyUnique: 'Only length equal to 5 cubes.' },
          { label: 'C', display: `${c} cubes`, sublabel: 'Even under 10', whyUnique: `Only even length under 10 (${c}).` },
          { label: 'D', display: `${d} cubes`, sublabel: 'Over 10', whyUnique: `Only length greater than 10 cubes (${d}).` },
        ],
        talkQuestions: [
          'Which length is longer than 10 cubes?',
          'Which length is an even number under 10?',
        ],
        revealAnswer: 'Every length A–D is unique by size or parity!',
        revealStrategies: [
          `D > 10; C is even under 10; A < 4; B = 5.`,
          `Three lengths fit within 10 cubes while one exceeds 10 cubes.`,
        ],
      };
    },
    (rng) => {
      const unitName = pick(rng, ['unit cubes', 'paperclips', 'color tiles', 'craft sticks', 'inch tiles', 'erasers'] as const);
      return {
        headline: `Four Ways to Measure with ${unitName}`,
        stimulus: `Read these four measuring rules using ${unitName}. Which one doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: 'Align left edge', sublabel: 'Start at 0', whyUnique: 'Only rule about where to begin measuring.' },
          { label: 'B', display: 'No overlaps', sublabel: 'Edge-to-edge', whyUnique: 'Only rule preventing stacked edges.' },
          { label: 'C', display: `Same-size ${unitName}`, sublabel: 'Equal units', whyUnique: 'Only rule about unit size consistency.' },
          { label: 'D', display: 'Leave spaces', sublabel: 'Big gaps', whyUnique: 'Only INCORRECT habit that breaks measurement.' },
        ],
        talkQuestions: [
          'Which three rules keep measurements accurate?',
          'Which card causes an inaccurate count?',
        ],
        revealAnswer: 'D is the only incorrect measuring habit!',
        revealStrategies: [
          'A, B, and C are all essential measurement rules; D causes undercounting.',
          'Accurate measurement means start at the edge, same-size units, zero gaps, and zero overlaps.',
        ],
      };
    },
  ],
};

const G1_U7_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const hour = randInt(rng, 1, 11);
      const timeStr = formatClockTime(hour, 30);
      return {
        headline: `Half-Past Clock: Between ${hour} and ${hour + 1}`,
        stimulus: `The short hour hand sits halfway between ${hour} and ${hour + 1}, and the long minute hand points at 6. What time is it?`,
        visual: {
          kind: 'equation-card',
          expression: `Hour: halfway ${hour} → ${hour + 1}  |  Minute hand: 6`,
          note: 'Minute hand at 6 = half past!',
        },
        talkQuestions: [
          `Has the hour hand reached ${hour + 1} yet?`,
          'How many minutes past the hour is half past?',
        ],
        revealAnswer: `${timeStr} (half past ${hour})`,
        revealStrategies: [
          `Past ${hour} and not yet ${hour + 1} with minute hand at 6 reads ${timeStr}.`,
          `Minute hand at 6 always stands for 30 minutes (half past).`,
        ],
      };
    },
    (rng) => {
      const shape = pick(rng, ['circle', 'square', 'rectangle'] as const);
      const parts = pick(rng, [2, 4] as const);
      const name = parts === 2 ? 'halves' : 'fourths (or quarters)';
      return {
        headline: `Equal Shares: ${parts} Parts of ${articlePhrase(shape)}`,
        stimulus: `${articlePhrase(shape, true)} is cut into ${parts} equal shares. What do we call those equal shares?`,
        visual: {
          kind: 'equation-card',
          expression: `1 whole ${shape} = ${parts} equal shares`,
          note: 'All pieces have the exact same size!',
        },
        talkQuestions: [
          `If ${articlePhrase(shape)} has ${parts} equal shares, how many shares make 1 whole?`,
          'Are halves bigger or smaller than fourths of the same whole?',
        ],
        revealAnswer: `${name}`,
        revealStrategies: [
          `2 equal shares = halves; 4 equal shares = fourths (or quarters).`,
          `Cutting a whole into more equal shares makes each piece smaller.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const hour = randInt(rng, 2, 10);
      const nextHour = hour + 1;
      const wrong = `${nextHour}:30`;
      const correct = `${hour}:30`;
      return {
        headline: `Half-Past Trap: ${correct} vs. ${wrong}`,
        stimulus: `${student} saw the hour hand halfway between ${hour} and ${nextHour} with the minute hand at 6, and wrote ${wrong}. Fix the time!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${wrong}`,
          steps: ['Minute hand at 6 -> :30', `Hour hand near ${nextHour}`, `Wrote ${wrong}`],
        },
        talkQuestions: [
          `Which hour number has the hand ALREADY passed between ${hour} and ${nextHour}?`,
          `Where should the hour hand be at ${wrong}?`,
        ],
        revealAnswer: `${correct} (half past ${hour})`,
        revealStrategies: [
          `Halfway between ${hour} and ${nextHour} is half past ${hour}: ${correct}.`,
          `At ${wrong}, the hour hand sits halfway between ${nextHour} and ${nextHour + 1}.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const color = pick(rng, ['green', 'purple', 'yellow', 'pink', 'blue', 'red'] as const);
      const shape = pick(rng, ['Triangle', 'Rectangle', 'Square'] as const);
      const sides = shape === 'Triangle' ? 3 : 4;
      return {
        headline: `Tilted ${color} ${shape} Check`,
        stimulus: `${student} said ${withIndefiniteArticle(color)} ${color} tilted ${shape.toLowerCase()} is NOT ${articlePhrase(shape.toLowerCase())} because it is turned sideways. Explain why!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `Not ${articlePhrase(shape.toLowerCase())}`,
          steps: [`Color is ${color}`, 'Turned sideways', 'Looks tilted'],
        },
        talkQuestions: [
          'Does turning or coloring a shape change its straight sides or corners?',
          `How many straight sides and corners make ${articlePhrase(shape.toLowerCase())}?`,
        ],
        revealAnswer: `It IS ${articlePhrase(shape.toLowerCase())} (${sides} straight sides and ${sides} corners)`,
        revealStrategies: [
          `Closed shape + ${sides} straight sides + ${sides} corners define ${articlePhrase(shape.toLowerCase())}, no matter its color or tilt.`,
          `Color (${color}) and orientation are non-defining attributes.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const item = pick(rng, ['cracker', 'pizza', 'waffle', 'brownie', 'sandwich', 'cookie', 'pancake', 'pie'] as const);
      return {
        headline: `Halves vs. Fourths of One ${item}`,
        stimulus: `Compare sharing one ${item} into 2 equal parts vs. 4 equal parts. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Shares', 'Name', 'Whole'],
          rows: [
            ['2 equal parts', '1 half', '2 halves'],
            ['4 equal parts', '1 fourth (quarter)', '4 fourths'],
          ],
        },
        talkQuestions: [
          `Does cutting the ${item} into more equal shares make each piece larger or smaller?`,
          'Why must all shares be equal in size?',
        ],
        revealAnswer: 'More equal shares make smaller pieces (1 fourth < 1 half)',
        revealStrategies: [
          '2 halves = 4 fourths = 1 whole, and 4 shares make smaller pieces than 2 shares.',
          '1 fourth is also called 1 quarter of the whole.',
        ],
      };
    },
    (rng) => {
      const solid = pick(rng, [
        { name: 'Cube', desc: '6 flat square faces' },
        { name: 'Cylinder', desc: '2 flat circle faces + curved surface' },
        { name: 'Cone', desc: '1 flat circle face + 1 point' },
      ] as const);
      return {
        headline: `Flat 2D vs. Solid 3D (${solid.name})`,
        stimulus: `Compare flat 2D shapes with a solid 3D ${solid.name.toLowerCase()}. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Shape', 'Dimension', 'Attribute'],
          rows: [
            ['Triangle', 'Flat 2D', '3 straight sides, 3 corners'],
            ['Trapezoid', 'Flat 2D', '4 straight sides, 4 corners'],
            [solid.name, 'Solid 3D', solid.desc],
          ],
        },
        talkQuestions: [
          'What separates flat 2D shapes from solid 3D shapes?',
          `What flat 2D shapes appear on the faces of ${articlePhrase(solid.name.toLowerCase())}?`,
        ],
        revealAnswer: `Triangle and Trapezoid are 2D; ${solid.name} is 3D`,
        revealStrategies: [
          `2D shapes have sides and corners; 3D solids like ${articlePhrase(solid.name.toLowerCase())} have faces or curved surfaces.`,
          `Triangle and Trapezoid are flat while ${solid.name} takes up 3D space.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const solid = pick(rng, [
        { name: 'Cone', sub: '1 circle face' },
        { name: 'Cylinder', sub: '2 circle faces' },
        { name: 'Sphere', sub: 'Curved surface' },
      ] as const);
      return {
        headline: `Four Shapes (${solid.name} & Flat Shapes)`,
        stimulus: `Compare Triangle, Square, Trapezoid, and ${solid.name}. Which one doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: 'Triangle', sublabel: '3 sides', whyUnique: 'Only flat shape with 3 straight sides.' },
          { label: 'B', display: 'Square', sublabel: '4 equal sides', whyUnique: 'Only shape with 4 equal sides and 4 square corners.' },
          { label: 'C', display: 'Trapezoid', sublabel: '1 pair parallel sides', whyUnique: 'Only 4-sided shape without 4 square corners.' },
          { label: 'D', display: solid.name, sublabel: solid.sub, whyUnique: `Only 3D solid figure (${solid.name}).` },
        ],
        talkQuestions: [
          'Which shape is a 3D solid instead of a flat 2D shape?',
          'Which two flat shapes both have 4 straight sides?',
        ],
        revealAnswer: 'Every shape A–D is unique by dimension or side/corner attributes!',
        revealStrategies: [
          `D (${solid.name}) is 3D; A has 3 sides; B has 4 square corners; C is a trapezoid.`,
          `Three shapes are flat 2D polygons while one is a 3D solid.`,
        ],
      };
    },
    (rng) => {
      const h1 = randInt(rng, 2, 5);
      const h2 = h1 + 3;
      const h3 = h2 + 2;
      return {
        headline: `Four Clock Times (${h1}:00, ${h1}:30, ${h2}:00, ${h3}:30)`,
        stimulus: `Compare ${h1}:00, ${h1}:30, ${h2}:00, and ${h3}:30. Which clock time doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${h1}:00`, sublabel: 'O’clock', whyUnique: `Only o’clock time in the ${h1} o’clock hour.` },
          { label: 'B', display: `${h1}:30`, sublabel: 'Half past', whyUnique: `Only half-past time in the ${h1} o’clock hour.` },
          { label: 'C', display: `${h2}:00`, sublabel: 'O’clock', whyUnique: `Only time in the ${h2} o’clock hour.` },
          { label: 'D', display: `${h3}:30`, sublabel: 'Half past', whyUnique: `Only time in the ${h3} o’clock hour.` },
        ],
        talkQuestions: [
          'Which times point the minute hand straight up at 12?',
          'Which times point the minute hand straight down at 6?',
        ],
        revealAnswer: 'Any clock time A–D stands out by hour or minute position!',
        revealStrategies: [
          `A and C are o’clock (:00); B and D are half-past (:30).`,
          `Two times share the ${h1} o’clock hour while C and D are at ${h2}:00 and ${h3}:30.`,
        ],
      };
    },
  ],
};

export const G1_TEMPLATES_BY_UNIT: Record<
  `1-${WarmUpUnitNumber}`,
  Record<WarmUpRoutine, readonly PromptTemplateFn[]>
> = {
  '1-1': G1_U1_TEMPLATES,
  '1-2': G1_U2_TEMPLATES,
  '1-3': G1_U3_TEMPLATES,
  '1-4': G1_U4_TEMPLATES,
  '1-5': G1_U5_TEMPLATES,
  '1-6': G1_U6_TEMPLATES,
  '1-7': G1_U7_TEMPLATES,
};
