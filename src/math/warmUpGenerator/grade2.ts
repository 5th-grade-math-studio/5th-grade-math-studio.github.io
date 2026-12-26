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

const G2_U1_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const a = pick(rng, [7, 8, 9] as const);
      const b = randInt(rng, 10 - a + 2, 9);
      const sum = a + b;
      const toTen = 10 - a;
      const rest = b - toTen;
      return {
        headline: `Make a 10: ${a} + ${b}`,
        stimulus: `How can you break apart ${b} to turn ${a} into 10 first?`,
        visual: {
          kind: 'equation-card',
          expression: `${a} + ${b} = ?`,
          note: `How much does ${a} need to make 10?`,
        },
        talkQuestions: [
          `What part of ${b} pairs with ${a} to fill one 10-frame?`,
          `After making 10, how many extra counters are left?`,
        ],
        revealAnswer: `${sum} counters`,
        revealStrategies: [
          `Split ${b} into ${toTen} + ${rest}: ${a} + ${toTen} = 10, then 10 + ${rest} = ${sum}.`,
          `Count on from ${a} by ${b} to reach ${sum}.`,
        ],
      };
    },
    (rng) => {
      const a = randInt(rng, 12, 18);
      const ones = a - 10;
      const extra = randInt(rng, 2, 5);
      const b = ones + extra;
      const diff = a - b;
      return {
        headline: `Step Back to 10: ${a} − ${b}`,
        stimulus: `Start at ${a} and subtract ${b} mentally by stopping at 10 first.`,
        visual: {
          kind: 'equation-card',
          expression: `${a} − ${b} = ?`,
          note: `Subtract ${ones} first to land on 10!`,
        },
        talkQuestions: [
          `If you subtract ${ones} from ${a} to reach 10, how much more do you still take away?`,
          `How can addition help you check ${a} − ${b}?`,
        ],
        revealAnswer: `${diff} remaining`,
        revealStrategies: [
          `${a} − ${ones} = 10, then 10 − ${extra} = ${diff}.`,
          `Think addition: ${b} + ${diff} = ${a}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const catA = pick(rng, ['Berries', 'Dogs', 'Sunny', 'Art'] as const);
      const catB = pick(rng, ['Pears', 'Fish', 'Windy', 'Music'] as const);
      const aCount = randInt(rng, 7, 10);
      const bCount = randInt(rng, 2, 5);
      const wrongSum = aCount + bCount;
      const diff = aCount - bCount;
      return {
        headline: `Graph Comparison Check: ${catA} vs. ${catB}`,
        stimulus: `${student} read a 1:1 bar graph where ${catA} has ${aCount} and ${catB} has ${bCount}, then found "${wrongSum} more." Fix the mistake!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${catA} has ${wrongSum} more than ${catB}.`,
          steps: [`${catA} = ${aCount}`, `${catB} = ${bCount}`, `${aCount} + ${bCount} = ${wrongSum}`],
        },
        talkQuestions: [
          `Why does ${aCount} + ${bCount} NOT tell how many MORE ${catA} has?`,
          `What operation compares the two bar heights?`,
        ],
        revealAnswer: `${diff} more (${aCount} − ${bCount} = ${diff})`,
        revealStrategies: [
          `Compare two categories by subtracting: ${aCount} − ${bCount} = ${diff}.`,
          `${wrongSum} is the combined total of both categories.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const b = randInt(rng, 4, 8);
      const wrong = 10 + b;
      const correct = 9 + b;
      return {
        headline: `Make-10 Bridge Check: 9 + ${b}`,
        stimulus: `${student} turned 9 into 10 to solve 9 + ${b}, then answered ${wrong}. Spot what went wrong.`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `9 + ${b} = ${wrong}`,
          steps: ['Turn 9 into 10', `Add all ${b} counters`, `10 + ${b} = ${wrong}`],
        },
        talkQuestions: [
          `Where did the 1 counter that turned 9 into 10 come from?`,
          `How many counters are actually left in ${b} after giving 1 to 9?`,
        ],
        revealAnswer: `${correct} total (10 + ${b - 1})`,
        revealStrategies: [
          `Take 1 from ${b}: 9 + 1 = 10, leaving ${b - 1} outside -> 10 + ${b - 1} = ${correct}.`,
          `Check with doubles/near-doubles: 9 + ${b} = ${correct}.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const c1 = randInt(rng, 6, 10);
      const c2 = randInt(rng, 3, c1 - 1);
      const c3 = randInt(rng, 2, c2 - 1);
      const topic = pick(rng, [
        { title: 'Fruit', r1: 'Apples', r2: 'Bananas', r3: 'Pears' },
        { title: 'Sports', r1: 'Soccer', r2: 'Track', r3: 'Swim' },
        { title: 'Books', r1: 'Space', r2: 'Animals', r3: 'Art' },
      ] as const);
      return {
        headline: `1:1 Survey Table: Favorite ${topic.title}`,
        stimulus: `Examine this 1:1 ${topic.title} survey (${topic.r1}: ${c1}, ${topic.r2}: ${c2}, ${topic.r3}: ${c3}; each ● = 1 vote). What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: [topic.title, '1:1 Symbols', 'Count?'],
          rows: [
            [topic.r1, '● '.repeat(c1).trim(), '?'],
            [topic.r2, '● '.repeat(c2).trim(), '?'],
            [topic.r3, '● '.repeat(c3).trim(), '?'],
          ],
        },
        talkQuestions: [
          `Which category got the most votes and which got the fewest?`,
          `How many more votes did ${topic.r1} get than ${topic.r3}?`,
        ],
        revealAnswer: `${topic.r1}: ${c1}, ${topic.r2}: ${c2}, ${topic.r3}: ${c3} (diff ${c1 - c3})`,
        revealStrategies: [
          `Count 1 vote per dot: ${c1}, ${c2}, and ${c3}.`,
          `Total votes: ${c1} + ${c2} + ${c3} = ${c1 + c2 + c3}; ${topic.r1} − ${topic.r3} = ${c1 - c3}.`,
        ],
      };
    },
    (rng) => {
      const p1 = randInt(rng, 5, 9);
      const p2 = randInt(rng, 4, 9);
      const whole = p1 + p2;
      return {
        headline: `Part-Whole Bond: ${p1} and ${whole}`,
        stimulus: `Look at how addition and subtraction connect ${p1} and ${whole}. What do you notice and wonder?`,
        visual: {
          kind: 'equation-card',
          expression: `${p1} + ? = ${whole}   |   ${whole} − ${p1} = ?`,
          note: 'Both equations share the same missing part!',
        },
        talkQuestions: [
          `How can you count up from ${p1} to 10, then from 10 to ${whole}?`,
          `Why is the missing number identical in both equations?`,
        ],
        revealAnswer: `${p2} missing part`,
        revealStrategies: [
          `${p1} + ${10 - p1} = 10, and 10 + ${whole - 10} = ${whole}, so ${10 - p1} + ${whole - 10} = ${p2}.`,
          `${p1} + ${p2} = ${whole} and ${whole} − ${p1} = ${p2}.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const d = randInt(rng, 5, 8);
      const sum = d * 2;
      return {
        headline: `Four Sums Near ${sum}`,
        stimulus: `Compare these four expressions (${d} + ${d}, ${d + 1} + ${d}, ${d + 2} + ${d}, 10 + ${sum - 10}). Which one doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${d} + ${d}`, sublabel: 'Doubles fact', whyUnique: `Only exact doubles fact (equals ${sum}).` },
          { label: 'B', display: `${d + 1} + ${d}`, sublabel: 'Near-doubles', whyUnique: `Only odd sum (${sum + 1}).` },
          { label: 'C', display: `${d + 2} + ${d}`, sublabel: 'Two apart', whyUnique: `Only sum equal to ${sum + 2}.` },
          { label: 'D', display: `10 + ${sum - 10}`, sublabel: 'Ten plus ones', whyUnique: 'Only expression already starting with 10.' },
        ],
        talkQuestions: [
          'Which card uses two identical addends?',
          'Which card gives an odd total instead of an even total?',
        ],
        revealAnswer: 'Every card A–D can be defended with doubles, parity, or 10-structure!',
        revealStrategies: [
          `A is the only doubles fact (${d} + ${d}); B is the only odd sum (${sum + 1}).`,
          `C is the largest sum (${sum + 2}); D starts directly with 10.`,
        ],
      };
    },
    (rng) => {
      const single = pick(rng, [7, 8, 9] as const);
      const teenEven = pick(rng, [12, 14, 16, 18] as const);
      const teenOdd = pick(rng, [11, 13, 17, 19] as const);
      return {
        headline: 'Four Numbers on Ten Frames',
        stimulus: `Look at ${single}, 10, ${teenEven}, and ${teenOdd} within 20. Which one stands out?`,
        wodbItems: [
          { label: 'A', display: `${single}`, sublabel: 'Fits in one frame', whyUnique: 'Only single-digit number under 10.' },
          { label: 'B', display: '10', sublabel: 'Exact ten', whyUnique: 'Only number filling exactly one 10-frame with 0 extras.' },
          { label: 'C', display: `${teenEven}`, sublabel: 'Even teen', whyUnique: 'Only even number greater than 10.' },
          { label: 'D', display: `${teenOdd}`, sublabel: 'Odd teen', whyUnique: 'Only odd number greater than 10.' },
        ],
        talkQuestions: [
          'Which numbers need two 10-frames?',
          'Which numbers are even vs. odd?',
        ],
        revealAnswer: 'Every number A–D is unique by digits, tens, or parity!',
        revealStrategies: [
          'A is under 10; B is exactly 10.',
          'C is even over 10; D is odd over 10.',
        ],
      };
    },
  ],
};

const G2_U2_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const aT = randInt(rng, 2, 5);
      const aO = randInt(rng, 6, 9);
      const bT = randInt(rng, 1, 3);
      const bO = randInt(rng, 10 - aO + 1, 9);
      const a = aT * 10 + aO;
      const b = bT * 10 + bO;
      const sum = a + b;
      return {
        headline: `Regroup Ones: ${a} + ${b}`,
        stimulus: `Solve ${a} + ${b} mentally by combining tens and ones.`,
        visual: {
          kind: 'equation-card',
          expression: `${a} + ${b} = ?`,
          note: `Watch the ones: ${aO} + ${bO} = ${aO + bO} (more than 10!).`,
        },
        talkQuestions: [
          `What happens when ${aO} ones and ${bO} ones bundle into 1 ten?`,
          `How can you bridge ${a} up to ${(aT + 1) * 10} first?`,
        ],
        revealAnswer: `${sum} total`,
        revealStrategies: [
          `${aT * 10} + ${bT * 10} = ${(aT + bT) * 10}; ${aO} + ${bO} = ${aO + bO}; total = ${sum}.`,
          `Friendly bridge: ${a} + ${10 - aO} = ${(aT + 1) * 10}, plus ${b - (10 - aO)} = ${sum}.`,
        ],
      };
    },
    (rng) => {
      const aT = randInt(rng, 5, 8);
      const aO = randInt(rng, 1, 4);
      const bT = randInt(rng, 1, aT - 2);
      const bO = randInt(rng, aO + 2, 9);
      const a = aT * 10 + aO;
      const b = bT * 10 + bO;
      const diff = a - b;
      return {
        headline: `Unbundle a Ten: ${a} − ${b}`,
        stimulus: `Find ${a} − ${b} mentally without writing vertical columns.`,
        visual: {
          kind: 'equation-card',
          expression: `${a} − ${b} = ?`,
          note: `Try unbundling 1 ten or counting up from ${b}!`,
        },
        talkQuestions: [
          `When you unbundle 1 ten from ${aT} tens, how many tens and ones do you have?`,
          `How could you count up from ${b} to ${a}?`,
        ],
        revealAnswer: `${diff} difference`,
        revealStrategies: [
          `${pluralize(aT - 1, 'ten')} and ${pluralize(aO + 10, 'one')} minus ${pluralize(bT, 'ten')} and ${pluralize(bO, 'one')} = ${diff}.`,
          `Count up from ${b} to ${a} to reach ${diff}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const aT = randInt(rng, 2, 5);
      const aO = randInt(rng, 6, 9);
      const bT = randInt(rng, 1, 3);
      const bO = randInt(rng, 10 - aO + 1, 8);
      const a = aT * 10 + aO;
      const b = bT * 10 + bO;
      const sum = a + b;
      const wrong = sum - 10;
      return {
        headline: `Missing Bundled Ten: ${a} + ${b}`,
        stimulus: `${student} added ${a} + ${b} and got ${wrong}. Spot what happened to the extra ten!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${a} + ${b} = ${wrong}`,
          steps: [
            `${pluralize(aT, 'ten')} + ${pluralize(bT, 'ten')} = ${pluralize(aT + bT, 'ten')}`,
            `${pluralize(aO, 'one')} + ${pluralize(bO, 'one')} = ${pluralize(aO + bO, 'one')}`,
            `Kept ${wrong} without bundling 10 ones`,
          ],
        },
        talkQuestions: [
          `How many tens and ones make ${aO + bO} ones?`,
          `What happens to ${aT + bT} tens when you add the bundled ten?`,
        ],
        revealAnswer: `${sum} (forgot to carry 1 ten from ${aO + bO} ones)`,
        revealStrategies: [
          `${aO + bO} ones bundles into 1 ten and ${pluralize((aO + bO) % 10, 'one')}.`,
          `${aT + bT} tens + 1 ten = ${aT + bT + 1} tens -> ${sum}.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const aT = randInt(rng, 5, 8);
      const aO = randInt(rng, 1, 4);
      const bT = randInt(rng, 1, aT - 2);
      const bO = randInt(rng, aO + 2, 9);
      const a = aT * 10 + aO;
      const b = bT * 10 + bO;
      const diff = a - b;
      const wrong = (aT - bT) * 10 + (bO - aO);
      return {
        headline: `Flipped Ones Check: ${a} − ${b}`,
        stimulus: `${student} subtracted ${a} − ${b} and got ${wrong}. Find the mistake in the ones place!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${a} − ${b} = ${wrong}`,
          steps: [
            `${pluralize(aT, 'ten')} − ${pluralize(bT, 'ten')} = ${pluralize(aT - bT, 'ten')}`,
            `Flipped ones: ${bO} − ${aO} = ${pluralize(bO - aO, 'one')}`,
            `Wrote ${wrong}`,
          ],
        },
        talkQuestions: [
          `Why can't we swap ${aO} − ${bO} into ${bO} − ${aO}?`,
          `What happens when you unbundle 1 ten from ${a} into 10 ones?`,
        ],
        revealAnswer: `${diff} (unbundle ${a} into ${pluralize(aT - 1, 'ten')} + ${pluralize(aO + 10, 'one')})`,
        revealStrategies: [
          `Unbundle 1 ten: ${aO + 10} − ${bO} = ${pluralize(aO + 10 - bO, 'one')}, and ${aT - 1} − ${bT} = ${pluralize(aT - 1 - bT, 'ten')}.`,
          `Correct difference: ${diff}.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const aT = randInt(rng, 2, 4);
      const aO = randInt(rng, 6, 9);
      const bT = randInt(rng, 1, 3);
      const bO = randInt(rng, 10 - aO + 1, 8);
      const a = aT * 10 + aO;
      const b = bT * 10 + bO;
      const rawTens = aT + bT;
      const rawOnes = aO + bO;
      const finalTens = rawTens + 1;
      const finalOnes = rawOnes - 10;
      const total = a + b;
      return {
        headline: `Bundling Table for ${a} + ${b}`,
        stimulus: `Compare the base-ten counts before and after bundling 10 ones for ${a} + ${b}. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Stage', 'Tens Rods', 'Ones Cubes', 'Total?'],
          rows: [
            ['Combined', pluralize(rawTens, 'ten'), pluralize(rawOnes, 'one'), '?'],
            ['After Bundling', pluralize(finalTens, 'ten'), pluralize(finalOnes, 'one'), '?'],
          ],
        },
        talkQuestions: [
          'Why did the tens go up by 1 while the ones went down by 10?',
          'Do both rows represent the exact same total?',
        ],
        revealAnswer: `${total} in both rows`,
        revealStrategies: [
          `${rawTens * 10} + ${rawOnes} = ${total} and ${finalTens * 10} + ${finalOnes} = ${total}.`,
          'Trading 10 ones for 1 ten preserves the exact value.',
        ],
      };
    },
    (rng) => {
      const whole = randInt(rng, 54, 88);
      const partA = randInt(rng, 18, 39);
      const partB = whole - partA;
      const item = pick(rng, ['blocks', 'markers', 'books', 'stickers'] as const);
      return {
        headline: `Missing-Part Story: ${whole} ${item}`,
        stimulus: `A tub starts with ${whole} ${item}. After class, ${partA} ${item} are left. What do you notice and wonder?`,
        visual: {
          kind: 'equation-card',
          expression: `${whole} − ? = ${partA}`,
          note: `Whole = ${whole}  |  Known Part = ${partA}`,
        },
        talkQuestions: [
          'Is the missing number bigger or smaller than the whole?',
          'How does a number bond show both parts inside the whole?',
        ],
        revealAnswer: `${partB} ${item} used`,
        revealStrategies: [
          `Subtract the known part from the whole: ${whole} − ${partA} = ${partB}.`,
          `Check: ${partA} + ${partB} = ${whole}.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const base = randInt(rng, 2, 4);
      return {
        headline: 'Four Two-Digit Addition Cards',
        stimulus: `Compare ${base}2 + 14, ${base}7 + 18, ${base}5 + 25, and ${base + 2}9 + 13. Which one doesn’t belong, and why?`,
        wodbItems: [
          { label: 'A', display: `${base}2 + 14`, sublabel: 'Ones: 2 + 4 = 6', whyUnique: `Only non-regrouping sum (${base * 10 + 16}).` },
          { label: 'B', display: `${base}7 + 18`, sublabel: 'Ones: 7 + 8 = 15', whyUnique: `Only sum ending in 5 (${base * 10 + 25}).` },
          { label: 'C', display: `${base}5 + 25`, sublabel: 'Ones: 5 + 5 = 10', whyUnique: `Only sum ending in 0 (${base * 10 + 30}).` },
          { label: 'D', display: `${base + 2}9 + 13`, sublabel: 'Ones: 9 + 3 = 12', whyUnique: `Only sum greater than ${(base + 3) * 10} (${(base + 3) * 10 + 12}).` },
        ],
        talkQuestions: [
          'Which cards require bundling 10 ones into 1 ten?',
          'Which card lands on an exact decade multiple of 10?',
        ],
        revealAnswer: 'Each sum A–D is unique by regrouping, ones digit, or size!',
        revealStrategies: [
          'A does not regroup; C makes an exact 10 with 0 leftover ones.',
          'B ends in 5; D has the largest hundreds-closest total.',
        ],
      };
    },
    (rng) => {
      const t = randInt(rng, 5, 7);
      return {
        headline: 'Four Two-Digit Subtraction Cards',
        stimulus: `Look at ${t}8 − 23, ${t}2 − 17, ${t + 1}0 − 25, and ${t + 2}4 − 19. Pick one that stands out.`,
        wodbItems: [
          { label: 'A', display: `${t}8 − 23`, sublabel: '8 ones ≥ 3 ones', whyUnique: `Only problem needing no unbundling (${(t - 2) * 10 + 5}).` },
          { label: 'B', display: `${t}2 − 17`, sublabel: '2 ones < 7 ones', whyUnique: `Only problem needing unbundling with a 2 in ones (${(t - 2) * 10 + 5}).` },
          { label: 'C', display: `${t + 1}0 − 25`, sublabel: '0 ones < 5 ones', whyUnique: `Only problem starting from a multiple of 10 (${(t - 2) * 10 + 5}).` },
          { label: 'D', display: `${t + 2}4 − 19`, sublabel: '4 ones < 9 ones', whyUnique: `Only problem with a difference over ${(t - 1) * 10} (${t * 10 + 5}).` },
        ],
        talkQuestions: [
          'Which expressions require unbundling 1 ten?',
          'Which expression starts with 0 in the ones place?',
        ],
        revealAnswer: 'Every expression A–D has a clear mathematical reason to stand alone!',
        revealStrategies: [
          'A needs no regrouping; C starts with 0 ones.',
          'D gives the largest difference while A, B, and C share the same answer!',
        ],
      };
    },
  ],
};

const G2_U3_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const start = randInt(rng, 2, 4);
      const len = randInt(rng, 4, 7);
      const end = start + len;
      const obj = pick(rng, ['crayon', 'ribbon', 'marker', 'pencil'] as const);
      return {
        headline: `Broken Ruler Check: ${start} in to ${end} in`,
        stimulus: `${articlePhrase(obj, true)} starts at ${start} inches and ends at ${end} inches on a ruler. How long is it?`,
        visual: {
          kind: 'number-line',
          min: 0,
          max: 12,
          stepLabel: 'Inches',
          markers: [
            { pos: 0, label: '0' },
            { pos: start, label: `Start ${start}`, highlight: true },
            { pos: end, label: `End ${end}`, highlight: true },
            { pos: 12, label: '12' },
          ],
        },
        talkQuestions: [
          `Why is the ${obj} shorter than ${end} inches?`,
          `How many inch spaces sit between ${start} and ${end}?`,
        ],
        revealAnswer: `${len} inches`,
        revealStrategies: [
          `Subtract start from end: ${end} − ${start} = ${len} inches.`,
          `Count the inch spaces forward from ${start} to ${end}: ${len} inches.`,
        ],
      };
    },
    (rng) => {
      const unit = pick(rng, ['cm', 'in'] as const);
      const shorter = unit === 'in' ? randInt(rng, 3, 6) : randInt(rng, 7, 13);
      const diff = unit === 'in' ? randInt(rng, 2, 5) : randInt(rng, 4, 9);
      const longer = shorter + diff;
      const unitWord = unit === 'in' ? 'inches' : 'cm';
      return {
        headline: `Compare Lengths: ${longer} ${unit} vs. ${shorter} ${unit}`,
        stimulus: `One strip is ${longer} ${unitWord} long and another is ${shorter} ${unitWord} long. How much longer is the first strip?`,
        visual: {
          kind: 'equation-card',
          expression: `${longer} ${unit} − ${shorter} ${unit} = ?`,
          note: 'Find the difference between the two lengths!',
        },
        talkQuestions: [
          'Why do we subtract to compare two lengths?',
          `How can counting up from ${shorter} to ${longer} confirm your answer?`,
        ],
        revealAnswer: `${diff} ${unit} longer`,
        revealStrategies: [
          `${longer} − ${shorter} = ${diff} ${unit}.`,
          `Count on: ${shorter} + ${diff} = ${longer}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const start = randInt(rng, 2, 5);
      const len = randInt(rng, 4, 8);
      const end = start + len;
      return {
        headline: `Off-Zero Ruler Error: ${start} cm to ${end} cm`,
        stimulus: `${student} placed a leaf at ${start} cm and saw the tip at ${end} cm, then wrote "${end} cm long." Fix the mistake!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `The leaf is ${end} cm long.`,
          steps: [`Left end at ${start} cm`, `Right end at ${end} cm`, `Read the end number: ${end} cm`],
        },
        talkQuestions: [
          'Why can you only read the end number directly when the object starts at 0?',
          `What is the true length from ${start} cm to ${end} cm?`,
        ],
        revealAnswer: `${len} cm (${end} − ${start} = ${len})`,
        revealStrategies: [
          `Subtract the starting tick: ${end} − ${start} = ${len} cm.`,
          `Count the ${len} centimeter spaces between ${start} and ${end}.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const inches = randInt(rng, 4, 7);
      const cm = Math.round(inches * 2.5);
      return {
        headline: `Unit Size Trap: ${inches} in vs. ${cm} cm`,
        stimulus: `${student} measured the same book in inches (${inches} in) and centimeters (${cm} cm) and thought it stretched! Explain why.`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `The book grew from ${inches} to ${cm}!`,
          steps: [`Measured in inches: ${inches}`, `Measured in cm: ${cm}`, `${cm} > ${inches}`],
        },
        talkQuestions: [
          'Which unit is smaller: 1 inch or 1 centimeter?',
          'Why does it take MORE centimeters than inches to span the same book?',
        ],
        revealAnswer: 'The book did not grow; centimeters are smaller units so more fit along it.',
        revealStrategies: [
          '1 inch is longer than 1 centimeter.',
          'Smaller units always give a larger number count for the same physical length.',
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const minL = randInt(rng, 3, 6);
      const c1 = randInt(rng, 1, 2);
      const c2 = randInt(rng, 2, 4);
      const c3 = randInt(rng, 1, 2);
      const total = c1 + c2 + c3;
      return {
        headline: `Pencil Lengths Line Plot (${minL}–${minL + 2} in)`,
        stimulus: `Look at this whole-inch line plot from ${minL} to ${minL + 2} inches (counts: ${c1}, ${c2}, and ${c3}). What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Length', `${minL} in`, `${minL + 1} in`, `${minL + 2} in`],
          rows: [['Pencils', 'X '.repeat(c1).trim(), 'X '.repeat(c2).trim(), 'X '.repeat(c3).trim()]],
        },
        talkQuestions: [
          'How many pencils were measured in total?',
          'What is the difference between the longest and shortest pencil?',
        ],
        revealAnswer: `${total} pencils total; range is 2 in (${minL + 2} − ${minL})`,
        revealStrategies: [
          `Add the X counts: ${c1} + ${c2} + ${c3} = ${total} pencils.`,
          `Longest minus shortest = ${minL + 2} − ${minL} = 2 inches.`,
        ],
      };
    },
    (rng) => {
      const inches = randInt(rng, 4, 8);
      const cm = Math.round(inches * 2.5);
      const obj = pick(rng, ['notebook', 'marker', 'brush', 'ribbon'] as const);
      return {
        headline: `Measuring One ${obj.charAt(0).toUpperCase()}${obj.slice(1)} Two Ways`,
        stimulus: `${articlePhrase(obj, true)} is ${inches} inches on one ruler and about ${cm} cm on another. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Ruler Unit', 'Unit Size', 'Measurement'],
          rows: [
            ['Inches (in)', 'Larger unit', `${inches}`],
            ['Centimeters (cm)', 'Smaller unit', `${cm}`],
          ],
        },
        talkQuestions: [
          `Why is the centimeter number bigger than the inch number for the same ${obj}?`,
          'What would happen if you measured a desk in feet vs. inches?',
        ],
        revealAnswer: 'Smaller units require more copies to cover the same object',
        revealStrategies: [
          `1 inch is longer than 1 cm, so ${inches} in ≈ ${cm} cm.`,
          'Always label the unit when recording a length!',
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const cmVal = randInt(rng, 8, 15);
      const inVal = randInt(rng, 3, 7);
      return {
        headline: 'Four Length Cards',
        stimulus: `Compare ${inVal} inches, ${cmVal} cm, 1 foot, and 1 meter. Which one doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${inVal} inches`, sublabel: 'Customary small unit', whyUnique: 'Only measurement written in inches.' },
          { label: 'B', display: `${cmVal} cm`, sublabel: 'Metric unit', whyUnique: 'Only measurement written in centimeters.' },
          { label: 'C', display: '1 foot', sublabel: '12 inches', whyUnique: 'Only measurement equal to 12 inches.' },
          { label: 'D', display: '1 meter', sublabel: '100 cm', whyUnique: 'Only measurement equal to 100 centimeters.' },
        ],
        talkQuestions: [
          'Which cards belong to the metric system (cm / m) vs. customary system (in / ft)?',
          'Which cards are shorter than 1 foot?',
        ],
        revealAnswer: 'Each card A–D is unique by unit system or benchmark size!',
        revealStrategies: [
          'A and C are customary; B and D are metric.',
          'C equals 12 inches; D is 100 centimeters (about the width of a doorway).',
        ],
      };
    },
    (rng) => {
      const s = randInt(rng, 2, 4);
      return {
        headline: 'Four Length Comparisons',
        stimulus: `Look at the four length pairs starting around ${s} units. Which one stands out?`,
        wodbItems: [
          { label: 'A', display: `${s} in and ${s + 3} in`, sublabel: '3 in apart', whyUnique: 'Only pair with a difference of 3 inches.' },
          { label: 'B', display: `${s + 1} in and ${s + 5} in`, sublabel: '4 in apart', whyUnique: 'Only pair with a difference of 4 inches.' },
          { label: 'C', display: `${s} cm and ${s + 5} cm`, sublabel: 'Metric difference', whyUnique: 'Only comparison measured in centimeters.' },
          { label: 'D', display: '12 in and 1 ft', sublabel: 'Equal lengths', whyUnique: 'Only pair showing two equal lengths (difference = 0).' },
        ],
        talkQuestions: [
          'Which pair has a difference of 0?',
          'Which pair uses metric units instead of inches/feet?',
        ],
        revealAnswer: 'Any choice A–D has a clear mathematical distinction!',
        revealStrategies: [
          'D is the only equal pair (12 inches = 1 foot); C is the only metric pair.',
          'A has a 3-inch difference while B has a 4-inch difference.',
        ],
      };
    },
  ],
};

const G2_U4_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const startT = randInt(rng, 1, 5);
      const startO = randInt(rng, 6, 9);
      const start = startT * 10 + startO;
      const toTen = 10 - startO;
      const nextTen = (startT + 1) * 10;
      const change = randInt(rng, 14, 34);
      const target = start + change;
      return {
        headline: `Open Number Line Jump: ${start} + ${change}`,
        stimulus: `Start at ${start} and jump forward +${change}. Use a friendly ten to land!`,
        visual: {
          kind: 'number-line',
          min: 0,
          max: 100,
          stepLabel: '0–100 Open Number Line',
          markers: [
            { pos: 0, label: '0' },
            { pos: start, label: `Start ${start}`, highlight: true },
            { pos: nextTen, label: `${nextTen}` },
            { pos: 100, label: '100' },
          ],
        },
        talkQuestions: [
          `What jump takes ${start} to ${nextTen}?`,
          `After jumping +${toTen}, how much of +${change} remains?`,
        ],
        revealAnswer: `${target} landing`,
        revealStrategies: [
          `Bridge to ${nextTen}: ${start} + ${toTen} = ${nextTen}, then ${nextTen} + ${change - toTen} = ${target}.`,
          `Tens then ones: ${start} + ${Math.floor(change / 10) * 10} + ${change % 10} = ${target}.`,
        ],
      };
    },
    (rng) => {
      const startT = randInt(rng, 6, 9);
      const startO = randInt(rng, 1, 4);
      const start = startT * 10 + startO;
      const change = randInt(rng, 15, 35);
      const target = start - change;
      return {
        headline: `Backward Hops: ${start} − ${change}`,
        stimulus: `Start at ${start} on an open number line and jump −${change}. Where do you land?`,
        visual: {
          kind: 'equation-card',
          expression: `${start} − ${change} = ?`,
          note: `Try jumping back by 10s, then back to ${startT * 10} or ${ (startT - Math.floor(change / 10)) * 10 }!`,
        },
        talkQuestions: [
          `If you hop backward −${Math.floor(change / 10) * 10} first, where do you land?`,
          `How can you split the remaining −${change % 10} across a friendly ten?`,
        ],
        revealAnswer: `${target} landing`,
        revealStrategies: [
          `Hop back by tens then ones to land on ${target}.`,
          `Check by adding: ${target} + ${change} = ${start}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const start = randInt(rng, 24, 58);
      const tens = pick(rng, [2, 3] as const);
      const jump = tens * 10;
      const wrong = start + tens;
      const correct = start + jump;
      return {
        headline: `Jumped +1s Instead of +10s: ${start} + ${jump}`,
        stimulus: `${student} wanted to jump +${jump} from ${start} and landed on ${wrong}. Fix the jump size!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${start} + ${jump} = ${wrong}`,
          steps: [`Start at ${start}`, `Made ${tens} small +1 jumps`, `Landed at ${wrong}`],
        },
        talkQuestions: [
          `How many tens are in +${jump}?`,
          `What happens to ${start} when you make ${tens} jumps of +10?`,
        ],
        revealAnswer: `${correct} (${tens} jumps of +10, not +1)`,
        revealStrategies: [
          `Each jump of 10 increases the tens digit by 1, not the ones digit.`,
          `${start} + ${jump} = ${correct}.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const start = randInt(rng, 42, 74);
      const hops = randInt(rng, 4, 7);
      const wrong = start + hops - 1;
      const correct = start + hops;
      return {
        headline: `Counted the Starting Dot: ${start} + ${hops}`,
        stimulus: `${student} counted "${start}" as jump 1 when adding +${hops} and got ${wrong}. Explain the off-by-1 error.`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${start} + ${hops} = ${wrong}`,
          steps: [`Touch ${start} as "1"`, `Count ${hops - 1} more numbers`, `Land at ${wrong}`],
        },
        talkQuestions: [
          `How far have you moved when you are still standing on ${start}?`,
          `Where do ${hops} full jumps past ${start} land?`,
        ],
        revealAnswer: `${correct} (start counting at ${start + 1} on hop 1)`,
        revealStrategies: [
          `The starting spot is 0 hops; count only after each hop forward.`,
          `${start} + ${hops} = ${correct}.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const start = randInt(rng, 25, 45);
      const toTen = 10 - (start % 10);
      const midTen = start + toTen;
      const tensHop = pick(rng, [20, 30] as const);
      const onesHop = randInt(rng, 1, 4);
      const target = midTen + tensHop + onesHop;
      const totalJump = target - start;
      return {
        headline: `Two Jump Paths: ${start} to ${target}`,
        stimulus: `Compare two open number line paths from ${start} to ${target}. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Strategy', 'Jumps Made', 'Total Jump?'],
          rows: [
            ['Friendly-10 Bridge', `+${toTen} (to ${midTen}), +${tensHop}, +${onesHop}`, '?'],
            ['Tens First', `+${Math.floor(totalJump / 10) * 10}, +${totalJump % 10}`, '?'],
          ],
        },
        talkQuestions: [
          `Why do both strategies add up to the same jump from ${start} to ${target}?`,
          'Which path feels faster to picture mentally?',
        ],
        revealAnswer: `+${totalJump} total jump in both paths`,
        revealStrategies: [
          `Bridge jumps: ${toTen} + ${tensHop} + ${onesHop} = ${totalJump}.`,
          `Tens-first jumps: ${Math.floor(totalJump / 10) * 10} + ${totalJump % 10} = ${totalJump}.`,
        ],
      };
    },
    (rng) => {
      const a = randInt(rng, 52, 78);
      const b = pick(rng, [19, 29, 39] as const);
      const diff = a - b;
      return {
        headline: `Shifting Both Ends: ${a} − ${b}`,
        stimulus: `Compare ${a} − ${b} with ${a + 1} − ${b + 1} on a number line. What do you notice and wonder?`,
        visual: {
          kind: 'equation-card',
          expression: `${a} − ${b}   vs.   ${a + 1} − ${b + 1}`,
          note: 'Shift both dots +1 space right!',
        },
        talkQuestions: [
          'Why does shifting both dots +1 right keep the distance between them identical?',
          `Why is ${a + 1} − ${b + 1} easier to subtract mentally?`,
        ],
        revealAnswer: `${diff} difference for both`,
        revealStrategies: [
          `Both expressions measure the same gap on the number line: ${a + 1} − ${b + 1} = ${diff}.`,
          `You can also jump ${a} − ${b + 1} + 1 = ${diff}.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const s = randInt(rng, 22, 42);
      return {
        headline: `Four Jump Paths from ${s}`,
        stimulus: `Look at these four jump paths starting at ${s}. Which one doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${s} + 10 + 10`, sublabel: 'Only +10 hops', whyUnique: `Only path using pure +10 jumps (lands at ${s + 20}).` },
          { label: 'B', display: `${s} + ${10 - (s % 10)} + 10`, sublabel: 'Friendly-10 bridge', whyUnique: `Only path bridging to a friendly ten first.` },
          { label: 'C', display: `${s} − 10 − 5`, sublabel: 'Leftward jumps', whyUnique: `Only subtraction path moving left on the line (lands at ${s - 15}).` },
          { label: 'D', display: `${s} + 25`, sublabel: 'One combined jump', whyUnique: `Only expression written as a single 2-digit jump (${s + 25}).` },
        ],
        talkQuestions: [
          'Which path moves backward (left) instead of forward (right)?',
          'Which path bridges through an exact multiple of 10?',
        ],
        revealAnswer: 'Every path A–D stands out by direction, bridging, or splitting!',
        revealStrategies: [
          'C moves left; A uses only tens; B hits a friendly ten.',
          'D shows one combined jump of +25.',
        ],
      };
    },
    (rng) => {
      const base = pick(rng, [30, 50, 70] as const);
      return {
        headline: `Four Markers Near ${base}`,
        stimulus: `Compare ${base}, ${base + 5}, ${base + 8}, and ${base + 12} on the number line. Which one doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${base}`, sublabel: 'Friendly ten', whyUnique: 'Only exact multiple of 10.' },
          { label: 'B', display: `${base + 5}`, sublabel: 'Halfway mark', whyUnique: 'Only odd number ending in 5.' },
          { label: 'C', display: `${base + 8}`, sublabel: '2 before next ten', whyUnique: 'Only number ending in 8.' },
          { label: 'D', display: `${base + 12}`, sublabel: 'Next decade', whyUnique: `Only number greater than ${base + 10}.` },
        ],
        talkQuestions: [
          'Which marker sits on a friendly ten?',
          'Which marker crosses into the next ten?',
        ],
        revealAnswer: 'Any marker A–D can be justified with tens and parity!',
        revealStrategies: [
          `A is a multiple of 10; B ends in 5; D is past ${base + 10}.`,
          `C is 2 away from ${base + 10}.`,
        ],
      };
    },
  ],
};

const G2_U5_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const h = randInt(rng, 2, 7);
      const extraT = randInt(rng, 11, 15);
      const o = randInt(rng, 1, 8);
      const total = h * 100 + extraT * 10 + o;
      return {
        headline: `Bundle 10 Tens: ${h}H + ${extraT}T + ${o}O`,
        stimulus: `You have ${pluralize(h, 'hundred')}, ${pluralize(extraT, 'ten')}, and ${pluralize(o, 'one')}. What 3-digit number do they make?`,
        visual: {
          kind: 'equation-card',
          expression: `${h * 100} + ${extraT * 10} + ${o} = ?`,
          note: 'Bundle 10 tens into 1 hundred!',
        },
        talkQuestions: [
          `How many hundreds do 10 of those ${extraT} tens make?`,
          `How many tens remain in the tens place after bundling?`,
        ],
        revealAnswer: `${total} standard form`,
        revealStrategies: [
          `${extraT} tens = 1 hundred + ${pluralize(extraT - 10, 'ten')}.`,
          `Combine hundreds: ${h} + 1 = ${pluralize(h + 1, 'hundred')}, ${pluralize(extraT - 10, 'ten')}, ${pluralize(o, 'one')} = ${total}.`,
        ],
      };
    },
    (rng) => {
      const h = randInt(rng, 1, 6);
      const start = h * 100 + randInt(rng, 7, 8) * 10 + 5;
      const end = start + 30;
      const min = Math.floor(start / 100) * 100;
      const max = min + 200;
      return {
        headline: `Century Rollover: ${start} + 10 + 10 + 10`,
        stimulus: `Start at ${start} and skip-count forward by 10s three times. Where do you land?`,
        visual: {
          kind: 'number-line',
          min,
          max,
          stepLabel: '+10 hops',
          markers: [
            { pos: min, label: `${min}` },
            { pos: start, label: `Start ${start}`, highlight: true },
            { pos: max, label: `${max}` },
          ],
        },
        talkQuestions: [
          'Which hop crosses into the next hundred?',
          'Which digit stays identical on every +10 hop?',
        ],
        revealAnswer: `${end} after 3 hops`,
        revealStrategies: [
          `${start} -> ${start + 10} -> ${start + 20} -> ${end}.`,
          `The ones digit stays 5 while tens increase by 3 tens (+30).`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const h = randInt(rng, 2, 8);
      const o = randInt(rng, 1, 9);
      const correct = h * 100 + o;
      const wrong = h * 10 + o;
      return {
        headline: `Zero Placeholder Check: ${h}H, 0T, ${o}O`,
        stimulus: `${student} represented ${pluralize(h, 'hundred')}, 0 tens, and ${pluralize(o, 'one')} as ${wrong}. Fix the mistake!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${pluralize(h, 'hundred')}, 0 tens, ${pluralize(o, 'one')} = ${wrong}`,
          steps: [`${pluralize(h, 'hundred')}`, 'Skip 0 tens', `Write ${h} next to ${o} -> ${wrong}`],
        },
        talkQuestions: [
          `In ${wrong}, what place value does the ${h} sit in?`,
          'Why is 0 essential in the tens column?',
        ],
        revealAnswer: `${correct} (need 0 in the tens place)`,
        revealStrategies: [
          `Without a 0 in tens, ${h} slides down into the tens place (${wrong}).`,
          `Expanded form: ${h * 100} + 0 + ${o} = ${correct}.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const hSmall = randInt(rng, 2, 6);
      const hBig = hSmall + 1;
      const a = hSmall * 100 + randInt(rng, 75, 98);
      const b = hBig * 100 + randInt(rng, 11, 24);
      return {
        headline: `Comparing Hundreds First: ${a} vs. ${b}`,
        stimulus: `${student} wrote "${a} > ${b}" because ${a % 100} is bigger than ${b % 100}. Explain why that fails!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${a} > ${b}`,
          steps: [`Look at ${a % 100} in ${a}`, `Look at ${b % 100} in ${b}`, `${a % 100} > ${b % 100}`],
        },
        talkQuestions: [
          'Which place value must you compare first in 3-digit numbers?',
          `Compare ${hSmall} hundreds vs. ${hBig} hundreds!`,
        ],
        revealAnswer: `${a} < ${b} (${hBig} hundreds is greater than ${hSmall} hundreds)`,
        revealStrategies: [
          `Hundreds outweigh tens and ones: ${hSmall}00 < ${hBig}00.`,
          `So ${a} < ${b}.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const start = randInt(rng, 1, 5) * 100 + 85;
      return {
        headline: `Skip-Counting Rules from ${start}`,
        stimulus: `Compare counting by 5s, 10s, and 100s starting from ${start}. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Step', 'Start', 'Hop 1', 'Hop 2', 'Hop 3?'],
          rows: [
            ['+5', `${start}`, `${start + 5}`, `${start + 10}`, '?'],
            ['+10', `${start}`, `${start + 10}`, `${start + 20}`, '?'],
            ['+100', `${start}`, `${start + 100}`, `${start + 200}`, '?'],
          ],
        },
        talkQuestions: [
          'In which row do the tens and ones digits stay completely unchanged?',
          'Which rows cross into the next hundred?',
        ],
        revealAnswer: `+5 -> ${start + 15}; +10 -> ${start + 30}; +100 -> ${start + 300}`,
        revealStrategies: [
          `+100 changes only the hundreds digit; +10 keeps the ones digit (5) fixed.`,
          `+5 alternates the ones digit between 5 and 0.`,
        ],
      };
    },
    (rng) => {
      const h = randInt(rng, 3, 8);
      const d = randInt(rng, 4, 9);
      const a = h * 100 + d;
      const b = h * 100 + d * 10;
      return {
        headline: `Swapped Zero & Ones: ${a} vs. ${b}`,
        stimulus: `Compare ${a} and ${b} using the same three digits (${h}, ${d}, 0). What do you notice and wonder?`,
        visual: {
          kind: 'equation-card',
          expression: `${a}   vs.   ${b}`,
          note: `Digits: ${h}, ${d}, and 0`,
        },
        talkQuestions: [
          `What is the value of ${d} in ${a} vs. in ${b}?`,
          `How much greater is ${b} than ${a}?`,
        ],
        revealAnswer: `${b} > ${a} (difference = ${b - a})`,
        revealStrategies: [
          `Both have ${h} hundreds, but ${b} has ${d} tens (${d * 10}) while ${a} has 0 tens.`,
          `${b} − ${a} = ${b - a}.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const h = randInt(rng, 3, 6);
      const o = randInt(rng, 2, 8);
      const std = h * 100 + o * 10;
      return {
        headline: `Four Ways to Write 3-Digit Numbers`,
        stimulus: `Look at ${std}, ${h * 100} + ${o}, ${h} hundreds ${o} ones, and ${(h + 1) * 100 + o * 10}. Which one doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${std}`, sublabel: 'Standard form', whyUnique: `Only standard-form number equal to ${std}.` },
          { label: 'B', display: `${h * 100} + ${o}`, sublabel: 'Expanded form', whyUnique: `Only card written in expanded form (equals ${h * 100 + o}).` },
          { label: 'C', display: `${h} hundreds, ${o} ones`, sublabel: 'Unit form', whyUnique: 'Only card written in place-value unit words.' },
          { label: 'D', display: `${(h + 1) * 100 + o * 10}`, sublabel: 'Next hundred', whyUnique: `Only number greater than ${(h + 1) * 100}.` },
        ],
        talkQuestions: [
          'Which two cards represent the same 3-digit value?',
          'Which card uses expanded addition form?',
        ],
        revealAnswer: 'Each card A–D is unique by form or hundreds digit!',
        revealStrategies: [
          `B and C both equal ${h * 100 + o} in different forms.`,
          `A ends in 0 (${std}), while D has ${h + 1} hundreds.`,
        ],
      };
    },
    (rng) => {
      const s = randInt(rng, 2, 4) * 100;
      return {
        headline: `Four Skip-Count Patterns Around ${s}`,
        stimulus: `Compare four number sequences starting near ${s}. Which one stands out?`,
        wodbItems: [
          { label: 'A', display: `${s + 10}, ${s + 15}, ${s + 20}`, sublabel: '+5 rule', whyUnique: 'Only pattern counting by 5s.' },
          { label: 'B', display: `${s + 10}, ${s + 20}, ${s + 30}`, sublabel: '+10 rule', whyUnique: 'Only pattern counting forward by 10s.' },
          { label: 'C', display: `${s}, ${s + 100}, ${s + 200}`, sublabel: '+100 rule', whyUnique: 'Only pattern counting by 100s.' },
          { label: 'D', display: `${s + 40}, ${s + 30}, ${s + 20}`, sublabel: '−10 rule', whyUnique: 'Only pattern counting backward.' },
        ],
        talkQuestions: [
          'Which pattern changes only the hundreds digit?',
          'Which pattern moves downward instead of upward?',
        ],
        revealAnswer: 'Any pattern A–D can be chosen based on step size or direction!',
        revealStrategies: [
          'D decreases by 10; A steps by 5; B steps up by 10; C steps by 100.',
        ],
      };
    },
  ],
};

const G2_U6_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const q = randInt(rng, 1, 2);
      const d = randInt(rng, 1, 3);
      const p = randInt(rng, 1, 4);
      const total = q * 25 + d * 10 + p;
      return {
        headline: `Count Coins: ${pluralize(q, 'Quarter')}, ${pluralize(d, 'Dime')}, ${pluralize(p, 'Penny', 'Pennies')}`,
        stimulus: `Find the total value of ${pluralize(q, 'quarter')}, ${pluralize(d, 'dime')}, and ${pluralize(p, 'penny', 'pennies')}.`,
        visual: {
          kind: 'equation-card',
          expression: `${'25¢ + '.repeat(q)}${'10¢ + '.repeat(d)}${'1¢ + '.repeat(p).slice(0, -3)} = ?`,
          note: 'Count from greatest coin value to least!',
        },
        talkQuestions: [
          `What is the total after counting the quarters (${q * 25}¢) and dimes?`,
          'Why is sorting coins from 25¢ down to 1¢ helpful?',
        ],
        revealAnswer: `${total} cents`,
        revealStrategies: [
          `Quarters = ${q * 25}¢; add ${d * 10}¢ for dimes = ${q * 25 + d * 10}¢; add ${p}¢ = ${total}¢.`,
          `Skip-count by 25s, then 10s, then 1s to reach ${total}¢.`,
        ],
      };
    },
    (rng) => {
      const hour = randInt(rng, 1, 12);
      const minSlot = randInt(rng, 2, 11);
      const minute = minSlot * 5;
      const timeStr = formatClockTime(hour, minute);
      return {
        headline: `Clock Skip-Count: Hour ${hour}, Minute Hand at ${minSlot}`,
        stimulus: `The short hour hand is just past ${hour} and the long minute hand points at ${minSlot}. What time is it?`,
        visual: {
          kind: 'equation-card',
          expression: `Hour: ${hour}  |  Minute mark: ${minSlot} (× 5 min)`,
          note: 'Skip-count by 5s from 12!',
        },
        talkQuestions: [
          `Where does counting by 5s from 12 up to ${minSlot} land?`,
          'Which hand tells the hour vs. the minutes?',
        ],
        revealAnswer: `${timeStr} on the clock`,
        revealStrategies: [
          `${minSlot} × 5 = ${minute} minutes past ${hour}.`,
          `The analog clock shows ${timeStr}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const hour = randInt(rng, 2, 11);
      const minSlot = randInt(rng, 2, 9);
      const minute = minSlot * 5;
      const wrongTime = `${hour}:0${minSlot}`;
      const correctTime = formatClockTime(hour, minute);
      return {
        headline: `Minute Hand Trap: ${wrongTime} vs. ${correctTime}`,
        stimulus: `${student} saw the hour hand near ${hour} and the minute hand at ${minSlot}, then wrote ${wrongTime}. Fix the clock reading!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${wrongTime}`,
          steps: [`Hour hand near ${hour}`, `Minute hand points to ${minSlot}`, `Wrote :0${minSlot}`],
        },
        talkQuestions: [
          'What does each big number around the clock count for minutes?',
          `Skip-count by 5s ${minSlot} times from 12!`,
        ],
        revealAnswer: `${correctTime} (${minSlot} × 5 = ${minute} minutes)`,
        revealStrategies: [
          `Each clock number stands for 5 minutes, so pointing at ${minSlot} means ${minute} minutes.`,
          `Correct time: ${correctTime}.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const q = randInt(rng, 1, 2);
      const d = randInt(rng, 1, 3);
      const n = randInt(rng, 1, 2);
      const wrongCount = q + d + n;
      const totalCents = q * 25 + d * 10 + n * 5;
      return {
        headline: 'Coin Count vs. Cent Value',
        stimulus: `${student} counted ${pluralize(q, 'quarter')}, ${pluralize(d, 'dime')}, and ${pluralize(n, 'nickel')} as ${wrongCount} cents. Spot the error!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${wrongCount}¢ total`,
          steps: [
            `${q} + ${d} + ${n} = ${wrongCount} coins`,
            `Called ${wrongCount} coins "${wrongCount}¢"`,
          ],
        },
        talkQuestions: [
          'Why is the total money value NOT equal to the number of coins?',
          'How much is each coin worth in cents?',
        ],
        revealAnswer: `${totalCents}¢ (${q * 25} + ${d * 10} + ${n * 5})`,
        revealStrategies: [
          `Add cent values: ${q * 25}¢ + ${d * 10}¢ + ${n * 5}¢ = ${totalCents}¢.`,
          `${wrongCount} is just how many coins are on the tray.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const shape = pick(rng, ['circle', 'rectangle', 'square', 'brownie pan', 'sandwich', 'flag', 'pizza', 'cracker'] as const);
      const itemLabel = shape.charAt(0).toUpperCase() + shape.slice(1);
      return {
        headline: `Equal Shares of ${articlePhrase(itemLabel)}`,
        stimulus: `Compare cutting one whole ${shape} into halves (2), thirds (3), and fourths (4). What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Equal Shares', 'Count', 'Name of 1 Share'],
          rows: [
            ['Halves', '2 parts', '1 half'],
            ['Thirds', '3 parts', '1 third'],
            ['Fourths', '4 parts', '1 fourth'],
          ],
        },
        talkQuestions: [
          'Which partition makes the largest individual piece?',
          'Why do all shares in a partition need to cover the exact same area?',
        ],
        revealAnswer: 'More equal shares make smaller pieces; 2 halves = 3 thirds = 4 fourths = 1 whole',
        revealStrategies: [
          '1 half > 1 third > 1 fourth of the same whole.',
          'Equal shares do not have to look identical in shape if their areas match.',
        ],
      };
    },
    (rng) => {
      const dimes = pick(rng, [5, 10] as const);
      const total = dimes * 10;
      const quarters = total / 25;
      const nickels = total / 5;
      return {
        headline: `Equivalent Ways to Make ${total}¢`,
        stimulus: `Look at three ways to build ${total}¢ using different US coins. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Coin Choice', 'Coins Needed', 'Total Value'],
          rows: [
            ['Quarters (25¢)', `${quarters} quarters`, `${total}¢`],
            ['Dimes (10¢)', `${dimes} dimes`, `${total}¢`],
            ['Nickels (5¢)', `${nickels} nickels`, `${total}¢`],
          ],
        },
        talkQuestions: [
          'Why does a smaller-value coin (5¢) take twice as many coins as 10¢?',
          'Can you mix quarters and dimes to make the same amount?',
        ],
        revealAnswer: 'Smaller coin values require more coins to reach the same total',
        revealStrategies: [
          `1 dime = 2 nickels, so ${dimes} dimes = ${nickels} nickels = ${total}¢.`,
          `Each row equals ${total}¢.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const quadName = pick(rng, ['Quadrilateral', 'Square', 'Rectangle', 'Rhombus', 'Trapezoid'] as const);
      const sidesChoice = pick(rng, [
        { name: 'Pentagon', sides: 5 },
        { name: 'Hexagon', sides: 6 },
      ] as const);
      return {
        headline: `Four Grade 2 Shapes (${quadName} & ${sidesChoice.name})`,
        stimulus: `Examine Triangle, ${quadName}, ${sidesChoice.name}, and Cube. Which one doesn’t belong, and why?`,
        wodbItems: [
          { label: 'A', display: 'Triangle', sublabel: '3 sides, 3 angles', whyUnique: 'Only polygon with 3 sides.' },
          { label: 'B', display: quadName, sublabel: '4 sides, 4 angles', whyUnique: 'Only 2D shape with 4 sides.' },
          { label: 'C', display: sidesChoice.name, sublabel: `${sidesChoice.sides} sides, ${sidesChoice.sides} angles`, whyUnique: `Only 2D shape with ${sidesChoice.sides} sides.` },
          { label: 'D', display: 'Cube', sublabel: '6 square faces', whyUnique: 'Only 3D solid figure (others are flat 2D shapes).' },
        ],
        talkQuestions: [
          'Which shapes are flat 2D polygons vs. 3D solids?',
          'How do side counts match angle counts on 2D shapes?',
        ],
        revealAnswer: 'Any shape A–D stands out by 2D/3D dimension or side count!',
        revealStrategies: [
          'D is 3D with 6 faces; A, B, and C are flat polygons.',
          `A has 3 sides, B has 4, and C has ${sidesChoice.sides}.`,
        ],
      };
    },
    (rng) => {
      const h = randInt(rng, 2, 9);
      return {
        headline: `Four Clock Times Near ${h}:00`,
        stimulus: `Look at ${h}:00, ${h}:15, ${h}:30, and ${h}:35. Which clock time doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${h}:00`, sublabel: 'O’clock', whyUnique: 'Only exact o’clock time (minute hand at 12).' },
          { label: 'B', display: `${h}:15`, sublabel: 'Quarter past', whyUnique: 'Only time with minute hand at 3 (quarter past).' },
          { label: 'C', display: `${h}:30`, sublabel: 'Half past', whyUnique: 'Only half-past time (minute hand at 6).' },
          { label: 'D', display: `${h}:35`, sublabel: 'Minute hand at 7', whyUnique: 'Only time where minutes do not land on 12, 3, or 6.' },
        ],
        talkQuestions: [
          'Where does the long minute hand point for each time?',
          'Which times mark quarter-hour benchmarks (15 or 30 minutes)?',
        ],
        revealAnswer: 'Every time A–D is unique by minute-hand benchmark!',
        revealStrategies: [
          'A is on the hour; B is 15 min; C is 30 min; D is 35 min.',
        ],
      };
    },
  ],
};

const G2_U7_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const aH = randInt(rng, 1, 4);
      const aT = randInt(rng, 2, 5);
      const aO = randInt(rng, 6, 9);
      const bH = randInt(rng, 1, 3);
      const bT = randInt(rng, 1, 3);
      const bO = randInt(rng, 10 - aO + 1, 8);
      const a = aH * 100 + aT * 10 + aO;
      const b = bH * 100 + bT * 10 + bO;
      const sum = a + b;
      return {
        headline: `Add Within 1,000: ${a} + ${b}`,
        stimulus: `Combine ${a} + ${b} mentally by place value.`,
        visual: {
          kind: 'equation-card',
          expression: `${a} + ${b} = ?`,
          note: `Bundle ${aO} + ${bO} = ${aO + bO} ones into 1 ten!`,
        },
        talkQuestions: [
          `What happens when ${aO} ones and ${bO} ones bundle into a ten?`,
          `What is the total of the hundreds, tens, and ones?`,
        ],
        revealAnswer: `${sum} sum`,
        revealStrategies: [
          `${(aH + bH) * 100} + ${(aT + bT) * 10} + ${aO + bO} = ${sum}.`,
          `Add hundreds (${aH + bH}00), then tens (${aT + bT + 1}0), then ones (${(aO + bO) % 10}) -> ${sum}.`,
        ],
      };
    },
    (rng) => {
      const rows = randInt(rng, 2, 5);
      let cols = randInt(rng, 2, 5);
      if (cols === rows) cols = rows < 5 ? rows + 1 : rows - 1;
      const total = rows * cols;
      return {
        headline: `Rectangular Array: ${rows} Rows of ${cols}`,
        stimulus: `A tile array has ${rows} rows with ${cols} tiles in each row. How many tiles are there?`,
        visual: { kind: 'array', rows, cols, caption: `${rows} rows of ${cols} tiles` },
        talkQuestions: [
          `What repeated addition equation adds the ${rows} rows?`,
          `What repeated addition equation adds the ${cols} columns?`,
        ],
        revealAnswer: `${total} tiles`,
        revealStrategies: [
          `By rows: ${Array.from({ length: rows }, () => cols).join(' + ')} = ${total}.`,
          `By columns: ${Array.from({ length: cols }, () => rows).join(' + ')} = ${total}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const rows = randInt(rng, 2, 5);
      const cols = randInt(rng, 2, 5);
      const wrong = rows + cols;
      const total = rows * cols;
      return {
        headline: `Rows + Columns Error: ${rows} × ${cols} Array`,
        stimulus: `${student} counted ${withIndefiniteArticle(rows)} ${rows}-row by ${cols}-column array as ${rows} + ${cols} = ${wrong} tiles. Fix the error!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${wrong} tiles total`,
          steps: [`${rows} rows`, `${cols} tiles per row`, `${rows} + ${cols} = ${wrong}`],
        },
        talkQuestions: [
          `Why does ${rows} + ${cols} miss most of the tiles in the array?`,
          `How does repeated addition find all ${rows} rows of ${cols}?`,
        ],
        revealAnswer: `${total} tiles (${Array.from({ length: rows }, () => cols).join(' + ')} = ${total})`,
        revealStrategies: [
          `Each of the ${rows} rows has ${cols} tiles, not just 1 row.`,
          `Repeated addition: ${Array.from({ length: rows }, () => cols).join(' + ')} = ${total}.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const h = randInt(rng, 4, 7);
      const subT = randInt(rng, 2, 7);
      const subO = randInt(rng, 2, 8);
      const start = h * 100;
      const sub = randInt(rng, 1, h - 2) * 100 + subT * 10 + subO;
      const correct = start - sub;
      const wrong = correct + 10;
      return {
        headline: `Zero-Borrowing Check: ${start} − ${sub}`,
        stimulus: `${student} subtracted ${start} − ${sub} and got ${wrong}. Check the tens column after unbundling!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${start} − ${sub} = ${wrong}`,
          steps: [
            `Unbundle 1 hundred into 10 tens`,
            `Give 1 ten to ones (${10 - subO} ones)`,
            `Left 10 tens instead of 9 tens -> ${wrong}`,
          ],
        },
        talkQuestions: [
          'When 10 tens give 1 ten to the ones place, how many tens stay in the tens column?',
          `What is the true difference for ${start} − ${sub}?`,
        ],
        revealAnswer: `${correct} (9 tens remain, not 10 tens)`,
        revealStrategies: [
          `${start} unbundles to ${h - 1} hundreds, 9 tens, and 10 ones.`,
          `Subtracting ${sub} leaves ${correct}.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const k1 = randInt(rng, 4, 7);
      const k2 = randInt(rng, 8, 9);
      return {
        headline: 'Doubles and Leftovers (Odd vs. Even)',
        stimulus: `Study how ${k1 * 2}, ${k1 * 2 + 1}, ${k2 * 2}, and ${k2 * 2 + 1} pair into equal groups. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Number', 'Equal Pairs + Leftover', 'Parity?'],
          rows: [
            [`${k1 * 2}`, `${k1} + ${k1}`, '?'],
            [`${k1 * 2 + 1}`, `${k1} + ${k1} + 1`, '?'],
            [`${k2 * 2}`, `${k2} + ${k2}`, '?'],
            [`${k2 * 2 + 1}`, `${k2} + ${k2} + 1`, '?'],
          ],
        },
        talkQuestions: [
          'Which numbers split into two identical groups with nothing left over?',
          'How can you tell whether a number is even or odd from its ones digit?',
        ],
        revealAnswer: `${k1 * 2} & ${k2 * 2} are Even; ${k1 * 2 + 1} & ${k2 * 2 + 1} are Odd`,
        revealStrategies: [
          'Even numbers equal a doubles fact (k + k) with 0 leftover.',
          'Odd numbers always have 1 extra counter (k + k + 1).',
        ],
      };
    },
    (rng) => {
      const rows = randInt(rng, 2, 4);
      const cols = rows + 1;
      const total = rows * cols;
      return {
        headline: `Rows and Columns of ${withIndefiniteArticle(rows)} ${rows} × ${cols} Array`,
        stimulus: `Look at this ${rows} × ${cols} array. What repeated addition equations describe it?`,
        visual: { kind: 'array', rows, cols, caption: `${rows} rows, ${cols} columns` },
        talkQuestions: [
          `What do you add when counting by rows (${rows} rows)?`,
          `What do you add when counting by columns (${cols} columns)?`,
        ],
        revealAnswer: `${total} tiles (${Array.from({ length: rows }, () => cols).join(' + ')})`,
        revealStrategies: [
          `By rows: ${Array.from({ length: rows }, () => cols).join(' + ')} = ${total}.`,
          `By columns: ${Array.from({ length: cols }, () => rows).join(' + ')} = ${total}.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const k = randInt(rng, 5, 7);
      const e1 = k * 2;
      const e2 = (k + 1) * 2;
      const odd = e1 + 1;
      const e3 = (k + 2) * 2;
      return {
        headline: 'Four Numbers on a 20-Frame',
        stimulus: `Compare ${e1}, ${odd}, ${e2}, and ${e3} on a 20-frame. Which one doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${e1}`, sublabel: `${k} + ${k}`, whyUnique: `Only even number formed from ${k} + ${k}.` },
          { label: 'B', display: `${odd}`, sublabel: `${k} + ${k} + 1`, whyUnique: 'Only odd number (has 1 leftover when paired).' },
          { label: 'C', display: `${e2}`, sublabel: `${k + 1} + ${k + 1}`, whyUnique: `Only number formed from ${k + 1} + ${k + 1}.` },
          { label: 'D', display: `${e3}`, sublabel: `${k + 2} + ${k + 2}`, whyUnique: `Only number greater than ${e2}.` },
        ],
        talkQuestions: [
          'Which numbers split into exact pairs of 2?',
          'Which number leaves 1 counter without a partner?',
        ],
        revealAnswer: 'Each number A–D can be justified with doubles or parity!',
        revealStrategies: [
          `B (${odd}) is the only odd number; A, C, and D are all even.`,
          `A is the smallest (${e1}) and D is the largest (${e3}).`,
        ],
      };
    },
    (rng) => {
      const h = randInt(rng, 2, 4);
      return {
        headline: 'Four 3-Digit Expressions',
        stimulus: `Look at ${h}12 + 134, ${h}68 + 157, ${h + 3}00 − 145, and 250 + 250. Which one doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${h}12 + 134`, sublabel: 'No regrouping', whyUnique: `Only expression with zero regrouping (${(h + 1) * 100 + 46}).` },
          { label: 'B', display: `${h}68 + 157`, sublabel: 'Regroup twice', whyUnique: `Only addition problem regrouping both ones and tens.` },
          { label: 'C', display: `${h + 3}00 − 145`, sublabel: 'Subtraction', whyUnique: 'Only subtraction expression.' },
          { label: 'D', display: '250 + 250', sublabel: 'Exact doubles', whyUnique: 'Only doubles sum equal to 500.' },
        ],
        talkQuestions: [
          'Which expression uses subtraction instead of addition?',
          'Which addition problem needs zero bundling?',
        ],
        revealAnswer: 'Any choice A–D is unique by operation, regrouping, or doubles!',
        revealStrategies: [
          'C is the only subtraction; A needs no bundling; D equals 500 by doubles.',
          'B regroups in both the ones and tens places.',
        ],
      };
    },
  ],
};

export const G2_TEMPLATES_BY_UNIT: Record<
  `2-${WarmUpUnitNumber}`,
  Record<WarmUpRoutine, readonly PromptTemplateFn[]>
> = {
  '2-1': G2_U1_TEMPLATES,
  '2-2': G2_U2_TEMPLATES,
  '2-3': G2_U3_TEMPLATES,
  '2-4': G2_U4_TEMPLATES,
  '2-5': G2_U5_TEMPLATES,
  '2-6': G2_U6_TEMPLATES,
  '2-7': G2_U7_TEMPLATES,
};
