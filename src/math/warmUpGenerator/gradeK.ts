import { articlePhrase, withIndefiniteArticle } from '../../utils/grammar.ts';
import type { WarmUpRoutine, WarmUpUnitNumber } from '../warmUp.ts';
import {
  STUDENTS,
  pick,
  pluralize,
  randInt,
  type PromptTemplateFn,
} from './helpers.ts';

const GK_U1_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const extra = randInt(rng, 1, 5);
      const total = 5 + extra;
      const item = pick(rng, ['counters', 'cubes', 'stars', 'dots'] as const);
      return {
        headline: `5-Anchor 10-Frame: 5 + ${extra}`,
        stimulus: `A 10-frame has a full top row of 5 ${item} and ${extra} on the bottom row. How many ${item} are there in all?`,
        visual: {
          kind: 'equation-card',
          expression: `5 top + ${extra} bottom = ?`,
          note: 'Subitize 5 first, then count on!',
        },
        talkQuestions: [
          'How do you know the top row holds 5 without counting from 1?',
          `What numbers do you say when counting on ${extra} past 5?`,
        ],
        revealAnswer: `${total} ${item}`,
        revealStrategies: [
          `See 5 on the top row and count on ${extra} more to reach ${total}.`,
          `5 + ${extra} = ${total}.`,
        ],
      };
    },
    (rng) => {
      const start = randInt(rng, 2, 7);
      const step = randInt(rng, 2, Math.min(3, 10 - start));
      const target = start + step;
      return {
        headline: `Count Forward From ${start} (+${step})`,
        stimulus: `Hold ${start} in your head and count forward ${step} steps on the 0–10 line. Where do you land?`,
        visual: {
          kind: 'number-line',
          min: 0,
          max: 10,
          stepLabel: 'Count by 1s',
          markers: [
            { pos: 0, label: '0' },
            { pos: start, label: `Start ${start}`, highlight: true },
            { pos: 10, label: '10' },
          ],
        },
        talkQuestions: [
          `What number comes immediately after ${start}?`,
          `Why do we NOT count ${start} as step 1?`,
        ],
        revealAnswer: `Land on ${target}`,
        revealStrategies: [
          `Count forward ${step} steps after ${start}: ${Array.from({ length: step }, (_, i) => start + 1 + i).join(', ')}.`,
          `The last number you say (${target}) is where you land.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const actual = randInt(rng, 4, 9);
      const wrong = actual + 1;
      const obj = pick(rng, ['stars', 'ducks', 'apples', 'beads'] as const);
      return {
        headline: `Circle Count Check: ${actual} ${obj}`,
        stimulus: `${student} counted ${actual} ${obj} in a circle and wrote ${wrong} after touching the first ${obj.slice(0, -1)} twice. Fix the count!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${wrong} ${obj} in the circle`,
          steps: [`Touch and count 1 to ${actual}`, `Touch the first one again and say ${wrong}`],
        },
        talkQuestions: [
          `Why did ${student} say ${wrong} when there are not that many ${obj}?`,
          'How can a start marker keep you from recounting?',
        ],
        revealAnswer: `${actual} ${obj} (count each one once)`,
        revealStrategies: [
          `Count each object once and stop before touching the starting ${obj.slice(0, -1)} again.`,
          `The true count is ${actual}.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const actual = randInt(rng, 5, 10);
      const wrong = actual - 1;
      const obj = pick(rng, ['cubes', 'stickers', 'shells', 'blocks'] as const);
      return {
        headline: `Scattered Count Check: ${actual} ${obj}`,
        stimulus: `${student} counted scattered ${obj}, skipped 1 in the corner, and said ${wrong}. What is the real count?`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${wrong} ${obj} on the mat`,
          steps: [`Count ${wrong} ${obj} in the middle`, 'Skip 1 in the corner', `Stop at ${wrong}`],
        },
        talkQuestions: [
          'What happens when one object is skipped during counting?',
          `How can sliding each ${obj.slice(0, -1)} aside help?`,
        ],
        revealAnswer: `${actual} ${obj} (do not skip any)`,
        revealStrategies: [
          `Match one number word to every ${obj.slice(0, -1)} from 1 up to ${actual}.`,
          `Always recount in an organized path or line.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const count = randInt(rng, 6, 9);
      const bottom = count - 5;
      const halfA = Math.floor(count / 2);
      const halfB = count - halfA;
      const obj = pick(rng, ['stars', 'apples', 'cubes'] as const);
      return {
        headline: `Same ${count} ${obj}, Three Layouts`,
        stimulus: `Look at ${count} ${obj} arranged in a line, in 2 rows, and on a 10-frame. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Layout', 'Top Row', 'Bottom Row', 'How Many?'],
          rows: [
            ['Line', '● '.repeat(count).trim(), '—', '?'],
            ['2 Rows', '● '.repeat(halfA).trim(), '● '.repeat(halfB).trim(), '?'],
            ['10-Frame', '● ● ● ● ●', '● '.repeat(bottom).trim(), '?'],
          ],
        },
        talkQuestions: [
          `Did rearranging the ${obj} change how many there are?`,
          `Which layout lets you spot ${count} fastest?`,
        ],
        revealAnswer: `${count} ${obj} in every layout`,
        revealStrategies: [
          `Conservation of number: moving objects never changes the total (${count}).`,
          `The 10-frame shows 5 on top and ${bottom} on bottom = ${count}.`,
        ],
      };
    },
    (rng) => {
      const n = randInt(rng, 6, 9);
      const empty = 10 - n;
      const bottom = n - 5;
      return {
        headline: `5-Anchor Inside ${n}`,
        stimulus: `Look at a full 5-frame next to a 10-frame holding 5 + ${bottom}. What do you notice and wonder?`,
        visual: {
          kind: 'equation-card',
          expression: `5-Frame: Full   |   10-Frame: 5 + ${bottom}`,
          note: 'Compare the top row of both frames!',
        },
        talkQuestions: [
          'How does the 5-frame match the top row of the 10-frame?',
          'How many empty boxes stay open in the 10-frame?',
        ],
        revealAnswer: `${n} counters (${empty} empty boxes)`,
        revealStrategies: [
          `5 on top + ${bottom} on bottom = ${n} counters.`,
          `Since ${n} + ${empty} = 10, ${pluralize(empty, 'box', 'boxes')} ${empty === 1 ? 'remains' : 'remain'} open.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const low = pick(rng, [2, 3, 4] as const);
      const evenHigh = pick(rng, [6, 8] as const);
      const oddHigh = pick(rng, [7, 9] as const);
      return {
        headline: `Four Dot Counts: ${low}, 5, ${evenHigh}, ${oddHigh}`,
        stimulus: `Compare ${low}, 5, ${evenHigh}, and ${oddHigh} on dot frames. Which one doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${low}`, sublabel: 'Inside 5-frame', whyUnique: `Only count smaller than 5 (${low}).` },
          { label: 'B', display: '5', sublabel: 'Full 5-frame', whyUnique: 'Only count filling an exact 5-frame.' },
          { label: 'C', display: `${evenHigh}`, sublabel: 'Even over 5', whyUnique: `Only even count greater than 5 (${evenHigh}).` },
          { label: 'D', display: `${oddHigh}`, sublabel: 'Odd over 5', whyUnique: `Only odd count greater than 5 (${oddHigh}).` },
        ],
        talkQuestions: [
          'Which counts fit inside a single 5-frame?',
          'Which count is even and greater than 5?',
        ],
        revealAnswer: 'Every count A–D stands out by 5-frame fit or parity!',
        revealStrategies: [
          `${low} < 5; 5 fills a 5-frame; ${evenHigh} is even > 5; ${oddHigh} is odd > 5.`,
          'Numbers past 5 spill into the bottom row of a 10-frame.',
        ],
      };
    },
    (rng) => {
      const nLine = randInt(rng, 3, 5);
      const nCircle = randInt(rng, 6, 7);
      const nScatter = randInt(rng, 8, 10);
      return {
        headline: `Four Mat Layouts (${nLine}, 6, ${nCircle}, ${nScatter})`,
        stimulus: `Look at a line of ${nLine}, a 2×3 array, a circle of ${nCircle}, and a scatter of ${nScatter}. Which doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `Line of ${nLine}`, sublabel: 'Single row', whyUnique: `Only straight line (${nLine} objects).` },
          { label: 'B', display: '2 × 3 Array', sublabel: 'Neat rows', whyUnique: 'Only neat 2-row rectangular array.' },
          { label: 'C', display: `Circle of ${nCircle}`, sublabel: 'Closed ring', whyUnique: `Only ring arrangement (${nCircle} objects).` },
          { label: 'D', display: `Scatter of ${nScatter}`, sublabel: 'Mixed spots', whyUnique: `Only scattered group (largest count: ${nScatter}).` },
        ],
        talkQuestions: [
          'Which layout uses neat equal rows?',
          'Which layout has the greatest number of objects?',
        ],
        revealAnswer: 'Any layout A–D is unique by arrangement or count!',
        revealStrategies: [
          'A is a line; B is a 2×3 array; C is a circle; D is scattered.',
          'Each layout still uses one-to-one counting.',
        ],
      };
    },
  ],
};

const GK_U2_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const a = randInt(rng, 6, 10);
      const b = randInt(rng, 2, a - 1);
      const diff = a - b;
      const [itemA, itemB] = pick(rng, [
        ['bears', 'frogs'],
        ['apples', 'pears'],
        ['stars', 'moons'],
      ] as const);
      return {
        headline: `Match One-to-One: ${a} ${itemA} vs. ${b} ${itemB}`,
        stimulus: `You match ${b} pairs of ${a} ${itemA} and ${b} ${itemB}. Which group has more, and how many are left over?`,
        visual: {
          kind: 'equation-card',
          expression: `${a} ${itemA}   vs.   ${b} ${itemB}`,
          note: `Match ${b} pairs one-to-one!`,
        },
        talkQuestions: [
          'Which group still has objects without a partner?',
          `How many extra ${itemA} remain after matching ${b} pairs?`,
        ],
        revealAnswer: `${a} ${itemA} has more (${pluralize(diff, 'extra')})`,
        revealStrategies: [
          `After ${b} pairs match, ${diff} ${diff === 1 ? itemA.slice(0, -1) : itemA} ${diff === 1 ? 'remains' : 'remain'} left over.`,
          `So ${a} > ${b}.`,
        ],
      };
    },
    (rng) => {
      const low = randInt(rng, 1, 5);
      const high = randInt(rng, low + 2, 10);
      return {
        headline: `Compare Numerals: ${low} and ${high}`,
        stimulus: `Compare ${low} and ${high} on the 0–10 counting line. Which number is greater?`,
        visual: {
          kind: 'number-line',
          min: 0,
          max: 10,
          stepLabel: '0–10 Line',
          markers: [
            { pos: 0, label: '0' },
            { pos: low, label: `${low}` },
            { pos: high, label: `${high}` },
          ],
        },
        talkQuestions: [
          'Which number comes later when counting 1 to 10?',
          'Which number sits closer to 0?',
        ],
        revealAnswer: `${high} is greater (${high} > ${low})`,
        revealStrategies: [
          `${high} sits farther right than ${low} on the 0–10 line.`,
          `${low} < ${high} and ${high} > ${low}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const small = randInt(rng, 3, 5);
      const big = small + randInt(rng, 1, 3);
      return {
        headline: `Wide Spacing Trap (${small} vs. ${big})`,
        stimulus: `${student} saw ${small} stars spread wide apart and ${big} cubes close together, and claimed ${small} stars is more. Spot the mistake!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${small} spread-out stars is more than ${big} cubes.`,
          steps: ['Stars stretch wider across the mat', 'Pick the longer row as more'],
        },
        talkQuestions: [
          'Does spreading objects farther apart change how many objects there are?',
          `What happens when you match ${small} stars to ${big} cubes one-to-one?`,
        ],
        revealAnswer: `${big} cubes is more (count objects, not spacing)`,
        revealStrategies: [
          `Count both groups: ${big} is more than ${small} (${big} > ${small}).`,
          'Row length does not decide which group has more.',
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const a = randInt(rng, 2, 5);
      const b = randInt(rng, a + 2, 9);
      return {
        headline: `Flipped Compare Words: ${a} vs. ${b}`,
        stimulus: `${student} compared ${a} apples to ${b} pears and wrote "${a} > ${b}." Help ${student} fix the symbol!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${a} > ${b}`,
          steps: [`Count ${a} apples`, `Count ${b} pears`, `Write ${a} > ${b}`],
        },
        talkQuestions: [
          `Which number is fewer: ${a} or ${b}?`,
          'Which symbol shows "is fewer / less than"?',
        ],
        revealAnswer: `${a} < ${b} (${a} is fewer than ${b})`,
        revealStrategies: [
          `Apples run out first after ${a} matches, so ${a} is fewer than ${b}.`,
          `Write ${a} < ${b}.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const m1 = randInt(rng, 6, 9);
      const f1 = randInt(rng, 2, m1 - 2);
      const eq = randInt(rng, 4, 7);
      const f2 = randInt(rng, 2, 4);
      const m2 = randInt(rng, f2 + 3, 9);
      return {
        headline: `Compare Pairs Table (${m1}/${f1}, ${eq}/${eq}, ${f2}/${m2})`,
        stimulus: `Look at three comparison pairs (${m1} vs. ${f1}, ${eq} vs. ${eq}, ${f2} vs. ${m2}) on 10-frames. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Group A', 'Group B', 'Comparison?'],
          rows: [
            [`${m1} bears`, `${f1} frogs`, '?'],
            [`${eq} stars`, `${eq} moons`, '?'],
            [`${f2} apples`, `${m2} pears`, '?'],
          ],
        },
        talkQuestions: [
          'In which row are zero objects left over after matching pairs?',
          'In which row is Group A fewer than Group B?',
        ],
        revealAnswer: 'Row 1: More, Row 2: Same, Row 3: Fewer',
        revealStrategies: [
          `${m1} > ${f1} (More), ${eq} = ${eq} (Same), and ${f2} < ${m2} (Fewer).`,
          'Equal groups match one-to-one with zero left over.',
        ],
      };
    },
    (rng) => {
      const n = randInt(rng, 3, 9);
      return {
        headline: `Equal Match: ${n} and ${n}`,
        stimulus: `Look at ${n} amber counters matched one-to-one with ${n} indigo counters. What do you notice and wonder?`,
        visual: {
          kind: 'equation-card',
          expression: `${n} = ${n}`,
          note: 'Zero counters left without a partner!',
        },
        talkQuestions: [
          'How can you tell right away that both groups have the same number?',
          'What symbol shows two numbers are the same?',
        ],
        revealAnswer: `Same / Equal (${n} = ${n})`,
        revealStrategies: [
          `Every one of the ${n} counters has an exact partner.`,
          `The = sign means both sides are the same.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const eq = randInt(rng, 3, 8);
      const hi = randInt(rng, 7, 10);
      const lo = randInt(rng, 1, 4);
      const p1 = pick(rng, [2, 4] as const);
      const p2 = pick(rng, [6, 8] as const);
      return {
        headline: `Four Pairs (${eq}/${eq}, ${hi}/${lo}, ${p1}/${p2})`,
        stimulus: `Compare these four number pairs (${eq} & ${eq}, ${hi} & ${lo}, ${p1} & ${p2}, 3 & 9). Which pair doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${eq} and ${eq}`, sublabel: 'Equal', whyUnique: `Only equal pair (${eq} = ${eq}).` },
          { label: 'B', display: `${hi} and ${lo}`, sublabel: 'First is greater', whyUnique: 'Only pair where the first number is greater (>).' },
          { label: 'C', display: `${p1} and ${p2}`, sublabel: 'Both even', whyUnique: 'Only pair with two distinct even numbers (<).' },
          { label: 'D', display: '3 and 9', sublabel: 'Both odd', whyUnique: 'Only pair with two distinct odd numbers (<).' },
        ],
        talkQuestions: [
          'Which pair has the exact same number twice?',
          'Which pair puts the greater number first?',
        ],
        revealAnswer: 'Every pair A–D stands out by symbol or odd/even numbers!',
        revealStrategies: [
          'A is equal; B has first > second; C has two even numbers; D has two odd numbers.',
          'Compare both order and parity.',
        ],
      };
    },
    (rng) => {
      const a = randInt(rng, 6, 9);
      const b = randInt(rng, 2, a - 2);
      const eq = randInt(rng, 3, 7);
      return {
        headline: `Four Comparison Cards (${a} > ${b}, ${b} < ${a})`,
        stimulus: `Look closely at these four comparisons (${a} > ${b}, ${b} < ${a}, ${eq} = ${eq}, ${b} > ${a}). Pick one that doesn’t belong.`,
        wodbItems: [
          { label: 'A', display: `${a} > ${b}`, sublabel: 'Greater than', whyUnique: 'Only true > statement.' },
          { label: 'B', display: `${b} < ${a}`, sublabel: 'Less than', whyUnique: 'Only true < statement.' },
          { label: 'C', display: `${eq} = ${eq}`, sublabel: 'Same value', whyUnique: 'Only = statement.' },
          { label: 'D', display: `${b} > ${a}`, sublabel: 'Check order!', whyUnique: `Only FALSE statement (${b} is less than ${a}).` },
        ],
        talkQuestions: [
          'Which three cards are true and which card is false?',
          'How do A and B compare the same two numbers in opposite order?',
        ],
        revealAnswer: 'D is false while A, B, and C each use >, <, or = truly!',
        revealStrategies: [
          `Since ${a} > ${b}, writing ${b} > ${a} is false.`,
          `Flipping the numbers flips > to <.`,
        ],
      };
    },
  ],
};

const GK_U3_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const shape = pick(rng, [
        { name: 'Triangle', sides: 3, corners: 3 },
        { name: 'Square', sides: 4, corners: 4 },
        { name: 'Rectangle', sides: 4, corners: 4 },
        { name: 'Hexagon', sides: 6, corners: 6 },
      ] as const);
      const turn = pick(rng, [0, 45, 90] as const);
      return {
        headline: `Name the Flat Shape (${shape.sides} Sides, ${turn}°)`,
        stimulus: `Picture a closed flat shape turned ${turn}° with ${shape.sides} straight sides and ${shape.corners} corners${shape.name === 'Square' ? ' (all equal)' : shape.name === 'Rectangle' ? ' (2 long, 2 short)' : ''}. What shape is it?`,
        visual: {
          kind: 'equation-card',
          expression: `${shape.sides} straight sides + ${shape.corners} corners = ?`,
          note: `Turned ${turn}° on the mat!`,
        },
        talkQuestions: [
          'Does turning a shape change its side count or corner count?',
          `What flat shape always has ${shape.sides} straight sides?`,
        ],
        revealAnswer: `${shape.name} (${shape.sides} straight sides)`,
        revealStrategies: [
          `Count the straight sides and corners: ${shape.name} always has ${shape.sides} sides and ${shape.corners} corners.`,
          'Turning or changing size never changes the shape name.',
        ],
      };
    },
    (rng) => {
      const puzzle = pick(rng, [
        { count: 2, pieces: 'triangles', target: 'Square' },
        { count: 2, pieces: 'squares', target: 'Rectangle' },
        { count: 6, pieces: 'triangles', target: 'Hexagon' },
      ] as const);
      return {
        headline: `Compose ${puzzle.count} ${puzzle.pieces}`,
        stimulus: `Put ${puzzle.count} smaller ${puzzle.pieces} together edge-to-edge with no gaps. What larger flat shape can they build?`,
        visual: {
          kind: 'equation-card',
          expression: `${puzzle.count} ${puzzle.pieces} → ?`,
          note: 'Match straight edges tightly!',
        },
        talkQuestions: [
          `How many outer sides does the new shape have?`,
          'Why should there be no gaps or overlaps between pieces?',
        ],
        revealAnswer: `${puzzle.target} (built from ${puzzle.count} ${puzzle.pieces})`,
        revealStrategies: [
          `${puzzle.count} ${puzzle.pieces} placed edge-to-edge build 1 ${puzzle.target}.`,
          'Composing shapes joins smaller polygons into a larger polygon.',
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const deg = pick(rng, [45, 135] as const);
      return {
        headline: `Tilted Square Check (${deg}°)`,
        stimulus: `${student} turned a square ${deg}° onto one corner and said "It is not a square anymore." Fix this shape misconception!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `A square turned ${deg}° is a different shape.`,
          steps: [`Turn square ${deg}°`, 'Corner points straight up', 'Say it is no longer a square'],
        },
        talkQuestions: [
          'Did turning change any of the 4 equal straight sides?',
          'Did turning change any of the 4 square corners?',
        ],
        revealAnswer: 'Still a Square (orientation never changes a shape)',
        revealStrategies: [
          'Squares are defined by 4 equal straight sides and 4 square corners, not by how they sit.',
          `Even tilted ${deg}°, it stays a square.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const color = pick(rng, ['blue', 'green', 'yellow'] as const);
      return {
        headline: `Circle Edge Check (${color} circle)`,
        stimulus: `${student} traced ${withIndefiniteArticle(color)} ${color} circle and wrote "1 straight side." Explain why a circle has 0 straight sides!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: 'A circle has 1 straight side.',
          steps: [`Trace the ${color} loop`, 'Count 1 loop around', 'Call it 1 straight side'],
        },
        talkQuestions: [
          'Is the loop around a circle straight or curved?',
          'How many corners does a circle have?',
        ],
        revealAnswer: '0 straight sides and 0 corners (1 curved edge)',
        revealStrategies: [
          'A circle has 1 smooth curved edge and 0 straight sides or corners.',
          'Color and size are non-defining attributes.',
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const pair = pick(rng, [
        ['Triangle', '3', 'Hexagon', '6'],
        ['Circle', '0', 'Square', '4'],
      ] as const);
      return {
        headline: `Sides & Corners Table (${pair[0]} vs. ${pair[2]})`,
        stimulus: `Compare ${pair[0]}, Rectangle, and ${pair[2]} in this table. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Shape', 'Straight Sides', 'Corners?'],
          rows: [
            [pair[0], pair[1], '?'],
            ['Rectangle', '4', '?'],
            [pair[2], pair[3], '?'],
          ],
        },
        talkQuestions: [
          'How do straight sides compare to corners in every polygon?',
          'Which shape has 4 square corners?',
        ],
        revealAnswer: `Corners equal straight sides: ${pair[1]}, 4, and ${pair[3]}`,
        revealStrategies: [
          'In every flat polygon, the number of corners matches the number of straight sides.',
          'Circles have 0 straight sides and 0 corners.',
        ],
      };
    },
    (rng) => {
      const scene = pick(rng, [
        'Sun above Cloud  |  Ball below Bench',
        'Star beside Box  |  Tree behind House',
        'Cone in front of Fence  |  Flag next to Tent',
      ] as const);
      return {
        headline: `Position Words Around Us`,
        stimulus: `Picture these locations: ${scene}. What do you notice and wonder about position words?`,
        visual: {
          kind: 'equation-card',
          expression: scene,
          note: 'Position words tell where objects sit!',
        },
        talkQuestions: [
          'Which word tells higher/lower vs. front/back vs. side-by-side?',
          'Does changing where an object sits change its shape?',
        ],
        revealAnswer: 'Position words describe location, not shape attributes',
        revealStrategies: [
          'Above/below, beside/next to, and in front of/behind tell location.',
          'Moving a shape to a new spot keeps the same shape.',
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const sizeWord = pick(rng, ['Big', 'Small', 'Bright'] as const);
      return {
        headline: `Four Flat Shapes (${sizeWord} Set)`,
        stimulus: `Compare Circle, Triangle, ${sizeWord} Square, and Hexagon. Which one doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: 'Circle', sublabel: 'Curved edge', whyUnique: 'Only shape with 0 straight sides and 0 corners.' },
          { label: 'B', display: 'Triangle', sublabel: '3 sides', whyUnique: 'Only 3-sided shape.' },
          { label: 'C', display: `${sizeWord} Square`, sublabel: '4 equal sides', whyUnique: 'Only shape with 4 square corners.' },
          { label: 'D', display: 'Hexagon', sublabel: '6 sides', whyUnique: 'Only 6-sided shape.' },
        ],
        talkQuestions: [
          'Which shape is round with no corners?',
          'Which shape has 6 corners?',
        ],
        revealAnswer: 'Every shape A–D stands out by sides, corners, or curved edge!',
        revealStrategies: [
          'Circle has 0 sides; Triangle has 3; Square has 4; Hexagon has 6.',
          'Count straight sides and corners to sort flat shapes.',
        ],
      };
    },
    (rng) => {
      const pWord = pick(rng, ['above', 'below', 'behind'] as const);
      return {
        headline: `Four Position & Shape Cards (${pWord})`,
        stimulus: `Look at these four shape cards (with Star ${pWord} Box). Defend why one doesn’t belong.`,
        wodbItems: [
          { label: 'A', display: `Star ${pWord} Box`, sublabel: 'Position clue', whyUnique: `Only card naming a position word (${pWord}).` },
          { label: 'B', display: '2 Triangles → Square', sublabel: 'Shape puzzle', whyUnique: 'Only card composing 2 triangles into a square.' },
          { label: 'C', display: '6 Triangles → Hexagon', sublabel: '6-piece puzzle', whyUnique: 'Only card using 6 smaller pieces.' },
          { label: 'D', display: 'Circle (0 corners)', sublabel: 'Curved shape', whyUnique: 'Only curved shape with 0 corners.' },
        ],
        talkQuestions: [
          'Which cards combine smaller shapes into a bigger shape?',
          'Which card describes where a shape is placed?',
        ],
        revealAnswer: 'Any choice A–D is unique by position, composition, or curved edge!',
        revealStrategies: [
          'A names a position; B and C compose polygons; D is a curved circle.',
          'We describe both shape attributes and spatial positions.',
        ],
      };
    },
  ],
};

const GK_U4_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const a = randInt(rng, 2, 6);
      const b = randInt(rng, 1, 10 - a);
      const total = a + b;
      const item = pick(rng, ['ducks', 'apples', 'blocks', 'stickers'] as const);
      const singularItem = item.slice(0, -1);
      const countItem = (n: number) => `${n} ${n === 1 ? singularItem : item}`;
      return {
        headline: `Put Together Story: ${a} + ${b}`,
        stimulus: `There are ${countItem(a)} on the mat, and ${b} more ${b === 1 ? 'joins' : 'join'} them. How many ${item} are there in all?`,
        visual: {
          kind: 'equation-card',
          expression: `${a} + ${b} = ?`,
          note: 'Put both groups together on a 10-frame!',
        },
        talkQuestions: [
          `What does putting ${a} and ${b} together do to the total?`,
          `Count on ${pluralize(b, 'step')} past ${a} — what do you land on?`,
        ],
        revealAnswer: `${countItem(total)} (${a} + ${b} = ${total})`,
        revealStrategies: [
          `Count all ${a} and ${b} together: ${countItem(total)}.`,
          `Start at ${a} and count forward ${b} to ${total}.`,
        ],
      };
    },
    (rng) => {
      const start = randInt(rng, 5, 10);
      const take = randInt(rng, 1, start - 1);
      const left = start - take;
      const item = pick(rng, ['birds', 'apples', 'stickers', 'ducks'] as const);
      const singularItem = item.slice(0, -1);
      const countItem = (n: number) => `${n} ${n === 1 ? singularItem : item}`;
      return {
        headline: `Take Away Story: ${start} − ${take}`,
        stimulus: `There are ${countItem(start)}, and ${take} ${take === 1 ? 'goes' : 'go'} away. How many ${item} are left?`,
        visual: {
          kind: 'equation-card',
          expression: `${start} − ${take} = ?`,
          note: `Start with ${start} and take away ${take}!`,
        },
        talkQuestions: [
          'Why do we subtract when objects go away?',
          `Count back ${pluralize(take, 'step')} from ${start} — what stays?`,
        ],
        revealAnswer: `${countItem(left)} (${start} − ${take} = ${left})`,
        revealStrategies: [
          `Start with ${start} and remove ${take}, leaving ${countItem(left)}.`,
          `Check with addition: ${left} + ${take} = ${start}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const a = randInt(rng, 5, 8);
      const b = randInt(rng, 1, Math.min(3, a - 1));
      const wrong = a + b;
      const left = a - b;
      const item = pick(rng, ['apples', 'birds', 'stickers'] as const);
      const singularItem = item.slice(0, -1);
      const countItem = (n: number) => `${n} ${n === 1 ? singularItem : item}`;
      return {
        headline: `Wrong Sign Check: ${a} − ${b}`,
        stimulus: `${student} heard "${countItem(a)} are here, and ${b} ${b === 1 ? 'goes' : 'go'} away" and wrote ${a} + ${b} = ${wrong}. Spot the story error!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${countItem(wrong)} are left.`,
          steps: [`See ${a} and ${b}`, `Add ${a} + ${b} = ${wrong}`],
        },
        talkQuestions: [
          `If ${countItem(b)} went away, can more than ${a} stay?`,
          'Which operation matches taking away?',
        ],
        revealAnswer: `${countItem(left)} left (${a} − ${b} = ${left})`,
        revealStrategies: [
          `Taking away uses subtraction: ${a} − ${b} = ${left}.`,
          `${wrong} added instead of taking away.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const a = randInt(rng, 2, 5);
      const b = randInt(rng, 2, 5);
      const total = a + b;
      return {
        headline: `Echoed One Part: ${a} + ${b}`,
        stimulus: `${student} combined ${a} red cubes and ${b} blue cubes and said "${b} cubes in all" by counting only the blue cubes. Fix it!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${b} cubes in all`,
          steps: [`${a} red cubes`, `${b} blue cubes`, `Count only the ${b} blue cubes`],
        },
        talkQuestions: [
          'What did we forget to include when putting both groups together?',
          `What is ${a} + ${b}?`,
        ],
        revealAnswer: `${total} cubes in all (${a} + ${b} = ${total})`,
        revealStrategies: [
          `Count both parts together: ${a} red + ${b} blue = ${total} cubes.`,
          'Putting together means counting every object in both groups.',
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const a = randInt(rng, 5, 8);
      const b = randInt(rng, 1, Math.min(2, 10 - a));
      return {
        headline: `Compare ${a} + ${b} and ${a} − ${b}`,
        stimulus: `Look at two stories with the same numbers ${a} and ${b}. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Story Action', 'Equation', 'Total?'],
          rows: [
            [`${b} ${b === 1 ? 'joins' : 'join'} ${a}`, `${a} + ${b}`, '?'],
            [`${b} ${b === 1 ? 'leaves' : 'leave'} ${a}`, `${a} − ${b}`, '?'],
          ],
        },
        talkQuestions: [
          'Why does one story grow larger while the other shrinks smaller?',
          'How do + and − signs match the story words?',
        ],
        revealAnswer: `${a + b} and ${a - b}`,
        revealStrategies: [
          `Joining grows ${a} to ${a + b}; leaving shrinks ${a} to ${a - b}.`,
          'Always match the sign (+ or −) to the action in the story.',
        ],
      };
    },
    (rng) => {
      const p1 = randInt(rng, 2, 5);
      const p2 = randInt(rng, 2, 9 - p1);
      const whole = p1 + p2;
      return {
        headline: `Number Bond Story: ${whole}, ${p1}, ${p2}`,
        stimulus: `A story mat number bond has Whole = ${whole} and Parts = ${p1} and ${p2}. What do you notice and wonder?`,
        visual: {
          kind: 'equation-card',
          expression: `${p1} + ${p2} = ${whole}   |   ${whole} − ${p2} = ${p1}`,
          note: `Same bond: Whole ${whole}, Parts ${p1} & ${p2}`,
        },
        talkQuestions: [
          'What put-together story fits the first equation?',
          'What take-away story fits the second equation?',
        ],
        revealAnswer: `Both stories share whole ${whole} and parts ${p1}, ${p2}`,
        revealStrategies: [
          `Adding joins ${p1} and ${p2} to make ${whole}.`,
          `Subtracting starts at ${whole} and removes ${p2} to leave ${p1}.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const d = pick(rng, [2, 3, 4] as const);
      const sStart = randInt(rng, 6, 9);
      return {
        headline: `Four Story Equations (${d} + ${d} & ${sStart} − 2)`,
        stimulus: `Compare 2 + 3 = 5, ${d} + ${d} = ${d * 2}, ${sStart} − 2 = ${sStart - 2}, and 6 + 4 = 10. Which doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: '2 + 3 = 5', sublabel: 'Equals 5', whyUnique: 'Only equation totaling 5.' },
          { label: 'B', display: `${d} + ${d} = ${d * 2}`, sublabel: 'Doubles story', whyUnique: `Only doubles story (${d} + ${d}).` },
          { label: 'C', display: `${sStart} − 2 = ${sStart - 2}`, sublabel: 'Take away', whyUnique: 'Only subtraction equation.' },
          { label: 'D', display: '6 + 4 = 10', sublabel: 'Fills 10-frame', whyUnique: 'Only equation totaling 10.' },
        ],
        talkQuestions: [
          'Which equation takes away instead of putting together?',
          'Which equation uses two identical parts?',
        ],
        revealAnswer: 'Every equation A–D stands out by operation, doubles, or total!',
        revealStrategies: [
          'C subtracts; B is doubles; D equals 10; A equals 5.',
          'Check both the operation sign and the result.',
        ],
      };
    },
    (rng) => {
      const addA = randInt(rng, 1, 4);
      const addB = randInt(rng, 2, 4);
      const subW = randInt(rng, 6, 9);
      const joinPhrase = `${addA} ${addA === 1 ? 'joins' : 'join'} ${addB}`;
      return {
        headline: `Four Story Prompts (${addA} + ${addB}, ${subW} − 2)`,
        stimulus: `Look at these four story mats (${joinPhrase}, 2 fly away from ${subW}, 4 + 5, 5 + 5). Pick one that doesn’t belong.`,
        wodbItems: [
          { label: 'A', display: joinPhrase, sublabel: 'Put together', whyUnique: `Only story totaling ${addA + addB}.` },
          { label: 'B', display: `2 fly away from ${subW}`, sublabel: 'Take away', whyUnique: `Only take-away story (${subW - 2} left).` },
          { label: 'C', display: '4 + 5 apples', sublabel: 'Put together', whyUnique: 'Only story totaling 9.' },
          { label: 'D', display: '5 + 5 ducks', sublabel: 'Equal parts', whyUnique: 'Only story making 10 from equal parts.' },
        ],
        talkQuestions: [
          'Which story is a take-away story?',
          'Which story makes 10?',
        ],
        revealAnswer: 'Any choice A–D is unique by action or total!',
        revealStrategies: [
          'B takes away; D makes 10; C makes 9; A sums to a smaller total.',
          'Action words show + or −.',
        ],
      };
    },
  ],
};

const GK_U5_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const partA = randInt(rng, 1, 9);
      const partB = 10 - partA;
      return {
        headline: `Friend of 10: ${partA} + ? = 10`,
        stimulus: `A 10-frame holds ${partA} amber counters. How many rose counters fill the rest to make 10?`,
        visual: {
          kind: 'equation-card',
          expression: `${partA} + ? = 10`,
          note: `${partA} out of 10 boxes filled!`,
        },
        talkQuestions: [
          `How many empty squares stay open after ${partA}?`,
          'How do Friends of 10 always fill the whole frame?',
        ],
        revealAnswer: `${pluralize(partB, 'counter')} (${partA} + ${partB} = 10)`,
        revealStrategies: [
          `Count the open spots on the 10-frame from ${partA} to 10: ${partB}.`,
          `${partA} and ${partB} are Friends of 10.`,
        ],
      };
    },
    (rng) => {
      const whole = randInt(rng, 3, 5);
      const partA = randInt(rng, 1, whole - 1);
      const partB = whole - partA;
      const isSub = rng() < 0.45;
      if (isSub) {
        return {
          headline: `Fast Fact Within 5: ${whole} − ${partA}`,
          stimulus: `Think fast on a 5-frame: ${whole} − ${partA} = ?`,
          visual: {
            kind: 'equation-card',
            expression: `${whole} − ${partA} = ?`,
            note: 'Fluency within 5!',
          },
          talkQuestions: [
            `Start with ${whole} and take away ${partA} — how many remain?`,
            `What addition fact checks ${whole} − ${partA}?`,
          ],
          revealAnswer: `${pluralize(partB, 'counter')} (${whole} − ${partA} = ${partB})`,
          revealStrategies: [
            `Take ${partA} away from ${whole} on a 5-frame to leave ${partB}.`,
            `${partA} + ${partB} = ${whole}.`,
          ],
        };
      }
      return {
        headline: `Fast Fact Within 5: ${partA} + ${partB}`,
        stimulus: `Think fast on a 5-frame: ${partA} + ${partB} = ?`,
        visual: {
          kind: 'equation-card',
          expression: `${partA} + ${partB} = ?`,
          note: 'Fluency within 5!',
        },
        talkQuestions: [
          `See ${partA} and ${partB} on a 5-frame without recounting from 1!`,
          `Does ${partB} + ${partA} give the same total?`,
        ],
        revealAnswer: `${pluralize(whole, 'counter')} (${partA} + ${partB} = ${whole})`,
        revealStrategies: [
          `Put ${partA} and ${partB} together on a 5-frame to make ${whole}.`,
          `${partA} + ${partB} = ${whole}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const partA = randInt(rng, 2, 8);
      const partB = 10 - partA;
      return {
        headline: `Whole Trap in ${partA} + ? = 10`,
        stimulus: `${student} saw ${partA} + ? = 10 and wrote 10 in the box because "= 10" is at the end. Fix the missing part!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${partA} + 10 = 10`,
          steps: ['See = 10', 'Put 10 in the ? box'],
        },
        talkQuestions: [
          'Is 10 the missing part or the whole 10-frame?',
          `If ${partA} boxes are filled, how many boxes are empty?`,
        ],
        revealAnswer: `${partB} missing part (${partA} + ${partB} = 10)`,
        revealStrategies: [
          `10 is the whole! Count empty spots after ${partA}: ${partB}.`,
          `Check: ${partA} + ${partB} = 10.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const whole = randInt(rng, 6, 9);
      const partA = randInt(rng, 2, whole - 2);
      const partB = whole - partA;
      const wrong = whole + partA;
      return {
        headline: `Shake & Spill Trap (${whole} = ${partA} + ?)`,
        stimulus: `${student} spilled ${whole} counters (${partA} amber) and added ${whole} + ${partA} = ${wrong} for the rose counters. Explain why that is too big!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${wrong} rose counters`,
          steps: [`Whole = ${whole}`, `Amber = ${partA}`, `Add ${whole} + ${partA} = ${wrong}`],
        },
        talkQuestions: [
          `Can there be ${wrong} rose counters when only ${whole} counters were spilled?`,
          `How many more make ${whole} starting from ${partA}?`,
        ],
        revealAnswer: `${partB} rose counters (${whole} = ${partA} + ${partB})`,
        revealStrategies: [
          `Both parts must stay inside the whole ${whole}: ${partA} + ${partB} = ${whole}.`,
          `Count on from ${partA} up to ${whole}: ${partB}.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const whole = randInt(rng, 7, 9);
      const p1 = whole - 1;
      const p2 = Math.floor(whole / 2);
      const p3 = 1;
      return {
        headline: `Ways to Break ${whole}`,
        stimulus: `Look at three Shake & Spill pairs that make ${whole}. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Whole', 'Amber Part', 'Rose Part?'],
          rows: [
            [`${whole}`, `${p1}`, '?'],
            [`${whole}`, `${p2}`, '?'],
            [`${whole}`, `${p3}`, '?'],
          ],
        },
        talkQuestions: [
          'As the amber part shrinks, what happens to the rose part?',
          `Why does every row still total ${whole}?`,
        ],
        revealAnswer: `${whole - p1}, ${whole - p2}, and ${whole - p3} rose counters`,
        revealStrategies: [
          `${whole} = ${p1} + ${whole - p1}, ${whole} = ${p2} + ${whole - p2}, and ${whole} = ${p3} + ${whole - p3}.`,
          'Parts trade counters while keeping the whole unchanged.',
        ],
      };
    },
    (rng) => {
      const a = randInt(rng, 1, 4);
      const b = 10 - a;
      return {
        headline: `Make-10 Partner Pairs (${a} and ${b})`,
        stimulus: `Compare ${a} + ${b} = 10, ${b} + ${a} = 10, and 5 + 5 = 10. What do you notice and wonder?`,
        visual: {
          kind: 'equation-card',
          expression: `${a} + ${b} = 10   |   ${b} + ${a} = 10   |   5 + 5 = 10`,
          note: 'Every pair fills the 10-frame!',
        },
        talkQuestions: [
          `How do ${a} + ${b} and ${b} + ${a} use the exact same two parts?`,
          'Why is 5 + 5 half-and-half on a 10-frame?',
        ],
        revealAnswer: 'All three pairs make 10 (turn-around partners)',
        revealStrategies: [
          `Flipping the parts (${a} and ${b}) keeps the whole at 10.`,
          '5 + 5 fills one full top row and one full bottom row.',
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const p = randInt(rng, 1, 4);
      const wholeOther = randInt(rng, 7, 9);
      return {
        headline: `Four Bonds (${p} + ${10 - p} & ${wholeOther})`,
        stimulus: `Compare ${p} + ${10 - p} = 10, 5 + 5 = 10, ${wholeOther} = 4 + ${wholeOther - 4}, and 3 + 2 = 5. Which doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${p} + ${10 - p} = 10`, sublabel: 'Friend of 10', whyUnique: `Only non-doubles Friend of 10 (${p} + ${10 - p}).` },
          { label: 'B', display: '5 + 5 = 10', sublabel: 'Doubles make 10', whyUnique: 'Only doubles equation totaling 10.' },
          { label: 'C', display: `${wholeOther} = 4 + ${wholeOther - 4}`, sublabel: `Decompose ${wholeOther}`, whyUnique: `Only equation with whole ${wholeOther}.` },
          { label: 'D', display: '3 + 2 = 5', sublabel: 'Within 5', whyUnique: 'Only fast fact within 5.' },
        ],
        talkQuestions: [
          'Which equations total 10?',
          'Which equation uses equal parts?',
        ],
        revealAnswer: 'Every equation A–D stands out by whole or doubles!',
        revealStrategies: [
          `C totals ${wholeOther}; D totals 5; B uses doubles; A pairs ${p} + ${10 - p}.`,
          'Number bonds show how wholes split into two parts.',
        ],
      };
    },
    (rng) => {
      const addA = pick(rng, [1, 3] as const);
      const addB = 5 - addA;
      return {
        headline: `Four Fast Facts (${addA} + ${addB} & 5 − 1)`,
        stimulus: `Look at these four facts within 5 (${addA} + ${addB}, 2 + 2, 5 − 1, 0 + 5). Pick one that doesn’t belong.`,
        wodbItems: [
          { label: 'A', display: `${addA} + ${addB}`, sublabel: 'Makes 5', whyUnique: `Only fact starting with ${addA} that sums to 5.` },
          { label: 'B', display: '2 + 2', sublabel: 'Doubles fact', whyUnique: 'Only doubles fact (2 + 2 = 4).' },
          { label: 'C', display: '5 − 1', sublabel: 'Take away', whyUnique: 'Only subtraction fact (equals 4).' },
          { label: 'D', display: '0 + 5', sublabel: 'Add zero', whyUnique: 'Only expression with zero.' },
        ],
        talkQuestions: [
          'Which facts equal 4 instead of 5?',
          'Which fact subtracts?',
        ],
        revealAnswer: 'Any fact A–D is unique by operation, value, or zero!',
        revealStrategies: [
          'C subtracts; B is doubles (4); D adds 0; A adds to 5.',
          'Practice fast facts within 5 both ways (+ and −).',
        ],
      };
    },
  ],
};

const GK_U6_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const ones = randInt(rng, 1, 9);
      const teen = 10 + ones;
      return {
        headline: `Build Teen Number: 10 + ${ones}`,
        stimulus: `You have 1 full 10-frame (10) and ${ones} extra ${ones === 1 ? 'one' : 'ones'} in the second frame. What number is 10 + ${ones}?`,
        visual: {
          kind: 'equation-card',
          expression: `10 + ${ones} = ?`,
          note: `1 ten and ${ones} ${ones === 1 ? 'one' : 'ones'}!`,
        },
        talkQuestions: [
          'Why do we start counting from 10 instead of 1?',
          'Which digit is the 1 ten, and which digit is the extra ones?',
        ],
        revealAnswer: `${teen} (1 ten and ${ones} ${ones === 1 ? 'one' : 'ones'})`,
        revealStrategies: [
          `10 and ${ones} more make ${teen}.`,
          `Write 1 in the tens spot and ${ones} in the ones spot: ${teen}.`,
        ],
      };
    },
    (rng) => {
      const start = randInt(rng, 12, 17);
      const step = randInt(rng, 2, Math.min(4, 20 - start));
      const target = start + step;
      return {
        headline: `Count Forward to 20: ${start} (+${step})`,
        stimulus: `Start at ${start} and count forward ${step} steps toward 20. Where do you land?`,
        visual: {
          kind: 'number-line',
          min: 10,
          max: 20,
          stepLabel: '10 to 20',
          markers: [
            { pos: 10, label: '10' },
            { pos: start, label: `Start ${start}`, highlight: true },
            { pos: 20, label: '20' },
          ],
        },
        talkQuestions: [
          `What numbers come right after ${start}?`,
          `How many steps past 10 is ${start}?`,
        ],
        revealAnswer: `Land on ${target}`,
        revealStrategies: [
          `Count forward ${step} from ${start}: ${Array.from({ length: step }, (_, i) => start + 1 + i).join(', ')}.`,
          `You land on ${target}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const ones = randInt(rng, 2, 9);
      const teen = 10 + ones;
      const swapped = ones * 10 + 1;
      return {
        headline: `Digit Reversal Check: ${teen} vs. ${swapped}`,
        stimulus: `${student} saw 1 full 10-frame and ${ones} extra ones, and wrote ${swapped}. Fix the digit reversal!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `10 + ${ones} = ${swapped}`,
          steps: [`Put ${ones} first`, 'Put 1 second', `Write ${swapped}`],
        },
        talkQuestions: [
          'In a teen number, which place holds the 1 group of ten: left or right?',
          `How big is ${swapped} compared to 10 + ${ones}?`,
        ],
        revealAnswer: `${teen} (1 ten first, ${ones} ones second)`,
        revealStrategies: [
          `10 + ${ones} = ${teen}: 1 ten always goes on the left.`,
          `${swapped} means ${ones} full tens, which is way too big.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const ones = randInt(rng, 2, 8);
      const teen = 10 + ones;
      return {
        headline: `Forgot the Full Ten: 10 + ${ones}`,
        stimulus: `${student} looked at 1 full 10-frame and ${ones} extra ones and answered ${ones} because only the bottom frame was counted. What was missed?`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${ones} counters in all`,
          steps: ['Skip the full top 10-frame', `Count ${ones} on the bottom frame`],
        },
        talkQuestions: [
          'How many counters sit inside the full top 10-frame?',
          `What teen number combines 10 and ${ones}?`,
        ],
        revealAnswer: `${teen} counters (10 + ${ones} = ${teen})`,
        revealStrategies: [
          `Include the 10 in the top frame plus ${ones} in the bottom frame: 10 + ${ones} = ${teen}.`,
          `Every teen number starts with 1 full ten.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const o1 = randInt(rng, 1, 3);
      const o2 = randInt(rng, 4, 6);
      const o3 = randInt(rng, 7, 9);
      return {
        headline: `Teen Bonds Table (${10 + o1}, ${10 + o2}, ${10 + o3})`,
        stimulus: `Study how ${10 + o1}, ${10 + o2}, and ${10 + o3} split into 10 + extra ones. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Teen Number', 'Full Ten', 'Extra Ones?'],
          rows: [
            [`${10 + o1}`, '10', '?'],
            [`${10 + o2}`, '10', '?'],
            [`${10 + o3}`, '10', '?'],
          ],
        },
        talkQuestions: [
          'Why does every teen number have 10 in the Full Ten column?',
          'How does the ones digit match the Extra Ones column?',
        ],
        revealAnswer: `${o1}, ${o2}, and ${o3} extra ones`,
        revealStrategies: [
          `${10 + o1} = 10 + ${o1}, ${10 + o2} = 10 + ${o2}, and ${10 + o3} = 10 + ${o3}.`,
          'Each teen number is 10 and some more ones.',
        ],
      };
    },
    (rng) => {
      const o = randInt(rng, 3, 8);
      return {
        headline: `11, 12, and ${10 + o} Pattern`,
        stimulus: `Compare 11 = 10 + 1, 12 = 10 + 2, and ${10 + o} = 10 + ${o}. What do you notice and wonder?`,
        visual: {
          kind: 'equation-card',
          expression: `11 = 10 + 1   |   12 = 10 + 2   |   ${10 + o} = 10 + ${o}`,
          note: 'Notice the left digit 1 in every teen!',
        },
        talkQuestions: [
          'What does the left digit 1 mean in 11, 12, and every teen number?',
          'How do double 10-frames show all three numbers?',
        ],
        revealAnswer: `All have 1 full ten plus 1, 2, or ${o} extra ones`,
        revealStrategies: [
          'Even though 11 and 12 sound different, they are still 10 + 1 and 10 + 2.',
          'All numbers 11–19 fill 1 full 10-frame plus 1–9 ones.',
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const small = randInt(rng, 5, 9);
      const tLow = randInt(rng, 11, 14);
      const tHigh = randInt(rng, 16, 19);
      return {
        headline: `Four Numbers: ${small}, ${tLow}, ${tHigh}, 20`,
        stimulus: `Compare ${small}, ${tLow}, ${tHigh}, and 20. Which one doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${small}`, sublabel: '1-digit', whyUnique: `Only 1-digit number (${small} < 10).` },
          { label: 'B', display: `${tLow}`, sublabel: `10 + ${tLow - 10}`, whyUnique: `Only teen number under 15 (${tLow}).` },
          { label: 'C', display: `${tHigh}`, sublabel: `10 + ${tHigh - 10}`, whyUnique: `Only teen number over 15 (${tHigh}).` },
          { label: 'D', display: '20', sublabel: 'Two full 10s', whyUnique: 'Only number with 2 full tens and 0 extra ones.' },
        ],
        talkQuestions: [
          'Which number does not reach 1 full ten?',
          'Which number fills two complete 10-frames?',
        ],
        revealAnswer: 'Every number A–D stands out by digits, tens, or 15-benchmark!',
        revealStrategies: [
          `${small} < 10; 20 = 2 tens; ${tLow} < 15; ${tHigh} > 15.`,
          'Teen numbers sit between 10 and 20.',
        ],
      };
    },
    (rng) => {
      const a = randInt(rng, 1, 4);
      const b = randInt(rng, 6, 9);
      const c = 5;
      return {
        headline: `Four Teen Cards (10 + ${a}, 10 + ${b})`,
        stimulus: `Compare these four 10-frame expressions (10 + ${a}, 10 + ${b}, 15 = 10 + 5, 10 + 10). Pick one that doesn’t belong.`,
        wodbItems: [
          { label: 'A', display: `10 + ${a}`, sublabel: `Makes ${10 + a}`, whyUnique: `Only expression totaling ${10 + a} (under 15).` },
          { label: 'B', display: `10 + ${b}`, sublabel: `Makes ${10 + b}`, whyUnique: `Only expression totaling ${10 + b} (over 15).` },
          { label: 'C', display: `${10 + c} = 10 + ${c}`, sublabel: 'Decomposed', whyUnique: 'Only equation written with whole 15 on the left.' },
          { label: 'D', display: '10 + 10', sublabel: 'Makes 20', whyUnique: 'Only expression adding two full tens (equals 20).' },
        ],
        talkQuestions: [
          'Which card totals 20 instead of a teen number?',
          'Which card starts with the whole on the left?',
        ],
        revealAnswer: 'Any choice A–D is unique by total, order, or 2-ten structure!',
        revealStrategies: [
          'D equals 20; C writes whole = 10 + ones; A < 15; B > 15.',
          'All teen numbers are 10 and some more ones.',
        ],
      };
    },
  ],
};

const GK_U7_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const shape = pick(rng, [
        { name: 'Cube', faces: 6, curved: 0 },
        { name: 'Cylinder', faces: 2, curved: 1 },
        { name: 'Cone', faces: 1, curved: 1 },
        { name: 'Sphere', faces: 0, curved: 1 },
      ] as const);
      return {
        headline: `3D Solid Faces: ${shape.name}`,
        stimulus: `Picture holding a 3D ${shape.name.toLowerCase()}. How many flat faces does ${articlePhrase(shape.name.toLowerCase())} have?`,
        visual: {
          kind: 'equation-card',
          expression: `${shape.name}: ? flat faces + ${shape.curved} curved`,
          note: 'Count flat faces only (not curved surfaces)!',
        },
        talkQuestions: [
          `Can ${articlePhrase(shape.name.toLowerCase())} roll, stack, or slide?`,
          'What shape are the flat faces (if any)?',
        ],
        revealAnswer: `${shape.faces} flat ${shape.faces === 1 ? 'face' : 'faces'}`,
        revealStrategies: [
          `${articlePhrase(shape.name.toLowerCase(), true)} has ${shape.faces} flat ${shape.faces === 1 ? 'face' : 'faces'} and ${shape.curved} curved ${shape.curved === 1 ? 'surface' : 'surfaces'}.`,
          'Flat faces let solids slide or stack; curved surfaces let them roll.',
        ],
      };
    },
    (rng) => {
      const lenShort = randInt(rng, 2, 5);
      const lenLong = randInt(rng, lenShort + 2, 9);
      const diff = lenLong - lenShort;
      const [longObj, shortObj] = pick(rng, [
        ['Pencil', 'Crayon'],
        ['Straw', 'Ribbon'],
        ['Stick', 'Marker'],
      ] as const);
      return {
        headline: `Length Compare: ${longObj} (${lenLong}) vs. ${shortObj} (${lenShort})`,
        stimulus: `Both ${longObj.toLowerCase()} (${lenLong} cubes) and ${shortObj.toLowerCase()} (${lenShort} cubes) start at 0. Which is longer, and by how many cubes?`,
        visual: {
          kind: 'number-line',
          min: 0,
          max: 10,
          stepLabel: 'Unit Cubes',
          markers: [
            { pos: 0, label: 'Start 0' },
            { pos: lenShort, label: `${shortObj} ${lenShort}` },
            { pos: lenLong, label: `${longObj} ${lenLong}` },
          ],
        },
        talkQuestions: [
          'Why must both objects start at the exact same 0 line?',
          `How many cubes past ${lenShort} does ${longObj.toLowerCase()} reach?`,
        ],
        revealAnswer: `${longObj} is longer (${diff} more ${diff === 1 ? 'cube' : 'cubes'})`,
        revealStrategies: [
          `${lenLong} − ${lenShort} = ${diff} more ${diff === 1 ? 'cube' : 'cubes'}.`,
          `Aligning both ends at 0 makes the comparison fair.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const bigLight = pick(rng, ['giant beach ball', 'big fluffy sponge', 'large pillow'] as const);
      const smallHeavy = pick(rng, ['small brass weight', 'small smooth rock', 'small metal bolt'] as const);
      return {
        headline: `Size vs. Weight (${bigLight})`,
        stimulus: `${student} saw ${articlePhrase(bigLight)} and ${articlePhrase(smallHeavy)} and said the ${bigLight} must be heavier because it is bigger. Explain why that is wrong!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `The ${bigLight} is heavier because it looks bigger.`,
          steps: [`See the ${bigLight} takes more space`, 'Assume bigger always = heavier'],
        },
        talkQuestions: [
          'What does a balance scale show when you put both objects in the pans?',
          'Why can a small object feel heavier than a big airy object?',
        ],
        revealAnswer: `The ${smallHeavy} is heavier (size does not decide weight)`,
        revealStrategies: [
          'Weight and size/length are different measurable attributes.',
          'The heavier object always pushes its side of the balance scale lower.',
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const flatName = pick(rng, [
        { solid: 'Cube', flat: 'Square', example: 'wooden block' },
        { solid: 'Sphere', flat: 'Circle', example: 'basketball' },
      ] as const);
      return {
        headline: `2D vs. 3D Name Check (${flatName.solid})`,
        stimulus: `${student} held a 3D ${flatName.example} and called it a flat "${flatName.flat.toLowerCase()}." Help ${student} pick the 3D solid name!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${articlePhrase(flatName.example, true)} is a flat ${flatName.flat.toLowerCase()}.`,
          steps: [`Look from one side`, `Call the 3D solid ${articlePhrase(flatName.flat.toLowerCase())}`],
        },
        talkQuestions: [
          'Is a basketball or wooden block flat like a sticker, or solid 3D?',
          `What is the 3D name for ${articlePhrase(flatName.example)}?`,
        ],
        revealAnswer: `${flatName.solid} (3D solid shape)`,
        revealStrategies: [
          `${articlePhrase(flatName.flat.toLowerCase(), true)} is flat (2D), while ${articlePhrase(flatName.solid.toLowerCase())} is solid (3D).`,
          `Real-world examples of ${articlePhrase(flatName.solid.toLowerCase())} have depth you can hold.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const c1 = randInt(rng, 4, 7);
      const c2 = randInt(rng, 2, c1 - 1);
      const c3 = randInt(rng, 1, c2 - 1);
      const set = pick(rng, [
        ['Cubes', 'Spheres', 'Cylinders'],
        ['Red', 'Blue', 'Yellow'],
        ['Triangles', 'Squares', 'Circles'],
        ['Apples', 'Pears', 'Plums'],
        ['Stars', 'Moons', 'Suns'],
        ['Bears', 'Frogs', 'Ducks'],
      ] as const);
      return {
        headline: `Sorted Categories (${set[0]}, ${set[1]}, ${set[2]}: ${c1}, ${c2}, ${c3})`,
        stimulus: `Count the sorted ${set[0]}, ${set[1]}, and ${set[2]} items (each ● = 1 item). What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Category', 'Items', 'Count?'],
          rows: [
            [set[0], '● '.repeat(c1).trim(), '?'],
            [set[1], '● '.repeat(c2).trim(), '?'],
            [set[2], '● '.repeat(c3).trim(), '?'],
          ],
        },
        talkQuestions: [
          `Which category has the most items and which has the fewest?`,
          `How many items are in ${set[0]} and ${set[2]} together?`,
        ],
        revealAnswer: `${set[0]}: ${c1}, ${set[1]}: ${c2}, ${set[2]}: ${c3}`,
        revealStrategies: [
          `Count 1 item per dot: ${c1}, ${c2}, and ${c3}.`,
          `${set[0]} has the most (${c1}) and ${set[2]} has the fewest (${c3}).`,
        ],
      };
    },
    (rng) => {
      const p1 = pick(rng, ['Cube (6 flat)', 'Cylinder (2 flat)'] as const);
      return {
        headline: 'Compare How Solids Move',
        stimulus: `Test ${p1}, Cone (1 flat), and Sphere (0 flat) on a ramp. What do you notice and wonder?`,
        visual: {
          kind: 'equation-card',
          expression: `${p1}  |  Cone (1 flat)  |  Sphere (0 flat)`,
          note: 'Flat faces stack; curved surfaces roll!',
        },
        talkQuestions: [
          'Why can a sphere roll in any direction?',
          'Which solid has flat faces on both top and bottom so it stacks?',
        ],
        revealAnswer: 'Flat faces stack/slide; curved surfaces roll',
        revealStrategies: [
          'Cubes and cylinders have flat top/bottom faces for stacking.',
          'Spheres, cones, and cylinders have curved surfaces for rolling.',
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const cubeEx = pick(rng, ['Wooden Block', 'Number Cube'] as const);
      return {
        headline: `Four 3D Solids (${cubeEx})`,
        stimulus: `Compare ${cubeEx} (Cube), Sphere, Cone, and Cylinder. Which one doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${cubeEx} (Cube)`, sublabel: '6 flat faces', whyUnique: 'Only solid with 0 curved surfaces (never rolls).' },
          { label: 'B', display: 'Sphere', sublabel: '0 flat faces', whyUnique: 'Only solid with 0 flat faces (only rolls).' },
          { label: 'C', display: 'Cone', sublabel: '1 flat + tip', whyUnique: 'Only solid tapering to a tip.' },
          { label: 'D', display: 'Cylinder', sublabel: '2 flat circles', whyUnique: 'Only solid that rolls, slides, AND stacks.' },
        ],
        talkQuestions: [
          'Which solid has zero flat faces?',
          'Which solid has zero curved surfaces?',
        ],
        revealAnswer: 'Every solid A–D stands out by flat faces, curves, or motion!',
        revealStrategies: [
          'Cube has 6 flat faces; Sphere has 0; Cone has 1 + tip; Cylinder has 2 flat circles.',
          'Check flat faces and curved surfaces to sort 3D solids.',
        ],
      };
    },
    (rng) => {
      const sortTopic = pick(rng, ['Sort by Color', 'Sort by Shape'] as const);
      return {
        headline: `Four Ways to Compare (${sortTopic})`,
        stimulus: `Look at Length, Weight, Capacity, and ${sortTopic}. Pick one that doesn’t belong.`,
        wodbItems: [
          { label: 'A', display: 'Longer / Shorter', sublabel: 'Line up at 0', whyUnique: 'Only measurement comparing length.' },
          { label: 'B', display: 'Heavier / Lighter', sublabel: 'Balance scale', whyUnique: 'Only measurement using a balance scale for weight.' },
          { label: 'C', display: 'Holds More / Less', sublabel: 'Scoops inside', whyUnique: 'Only measurement comparing container capacity.' },
          { label: 'D', display: sortTopic, sublabel: 'Count groups', whyUnique: `Only sorting rule (${sortTopic}) that counts categories.` },
        ],
        talkQuestions: [
          'Which three cards compare two objects by size?',
          'Which card groups a whole collection into categories?',
        ],
        revealAnswer: 'Any choice A–D is unique by attribute or tool!',
        revealStrategies: [
          'Length, weight, and capacity compare measurable sizes; sorting counts categories.',
          'Always match your tool to the attribute you want to measure.',
        ],
      };
    },
  ],
};

export const GK_TEMPLATES_BY_UNIT: Record<`0-${WarmUpUnitNumber}`, Record<WarmUpRoutine, readonly PromptTemplateFn[]>> = {
  '0-1': GK_U1_TEMPLATES,
  '0-2': GK_U2_TEMPLATES,
  '0-3': GK_U3_TEMPLATES,
  '0-4': GK_U4_TEMPLATES,
  '0-5': GK_U5_TEMPLATES,
  '0-6': GK_U6_TEMPLATES,
  '0-7': GK_U7_TEMPLATES,
};
