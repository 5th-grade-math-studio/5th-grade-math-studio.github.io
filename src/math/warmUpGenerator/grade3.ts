import { articlePhrase, withIndefiniteArticle } from '../../utils/grammar.ts';
import type { WarmUpRoutine, WarmUpUnitNumber } from '../warmUp.ts';
import {
  STUDENTS,
  randInt,
  pick,
  roundIntAt,
  formatClockTime,
  denWord,
  pluralize,
  type PromptTemplateFn,
} from './helpers.ts';


const G3_U1_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const g = randInt(rng, 3, 8);
      const s = randInt(rng, 3, 9);
      const contexts = [
        { container: 'packs', singular: 'pack', item: 'markers' },
        { container: 'boxes', singular: 'box', item: 'crayons' },
        { container: 'trays', singular: 'tray', item: 'muffins' },
        { container: 'bags', singular: 'bag', item: 'apples' },
        { container: 'baskets', singular: 'basket', item: 'books' },
      ] as const;
      const ctx = pick(rng, contexts);
      const prod = g * s;
      return {
        headline: `Equal Groups: ${g} ${ctx.container.charAt(0).toUpperCase()}${ctx.container.slice(1)} of ${s}`,
        stimulus: `Find the total number of ${ctx.item} in ${g} ${ctx.container} with ${s} ${ctx.item} in each ${ctx.singular}.`,
        visual: {
          kind: 'equation-card',
          expression: `${g} × ${s} = ?`,
          note: `Try splitting ${s} or doubling a smaller group!`,
        },
        talkQuestions: [
          `How can you break ${s} into friendlier parts to solve ${g} × ${s}?`,
          `If you knew ${g - 1} × ${s}, how would that help you find ${g} × ${s}?`,
        ],
        revealAnswer: `${prod} ${ctx.item}`,
        revealStrategies: [
          `Break apart ${s} into 2 parts or skip count by ${s}s ${g} times to reach ${prod}.`,
          `Multiply ${g} × ${s} = ${prod} ${ctx.item}.`,
        ],
      };
    },
    (rng) => {
      const rows = randInt(rng, 3, 7);
      let cols = randInt(rng, 4, 9);
      if (cols === rows) cols = rows < 9 ? rows + 1 : rows - 1;
      const places = [
        { place: 'classroom rug', unit: 'squares' },
        { place: 'tiled patio', unit: 'tiles' },
        { place: 'sticker sheet', unit: 'stickers' },
        { place: 'garden plot', unit: 'sprouts' },
      ] as const;
      const ctx = pick(rng, places);
      const prod = rows * cols;
      return {
        headline: `Array Flip: ${rows} Rows of ${cols}`,
        stimulus: `${articlePhrase(ctx.place, true)} has ${rows} rows of ${cols} ${ctx.unit}. How many ${ctx.unit} are there in all?`,
        visual: { kind: 'array', rows, cols, caption: `${rows} rows of ${cols} ${ctx.unit}` },
        talkQuestions: [
          `If you rotate the array to ${cols} rows of ${rows}, does the total change?`,
          `How could you split ${cols} columns into two smaller rectangles?`,
        ],
        revealAnswer: `${prod} ${ctx.unit}`,
        revealStrategies: [
          `Split ${cols} columns into friendlier pieces and add the partial products to get ${prod}.`,
          `${rows} × ${cols} = ${prod} ${ctx.unit}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const scale = pick(rng, [2, 5, 10] as const);
      const icons = randInt(rng, 3, 7);
      let otherIcons = randInt(rng, 3, 8);
      if (otherIcons === icons) otherIcons = icons === 8 ? 6 : icons + 1;
      const pairs = [
        { catA: 'Cats', catB: 'Dogs', icon: 'paw' },
        { catA: 'Soccer', catB: 'Track', icon: 'star' },
        { catA: 'Apples', catB: 'Pears', icon: 'leaf' },
        { catA: 'Blue', catB: 'Green', icon: 'dot' },
      ] as const;
      const p = pick(rng, pairs);
      return {
        headline: `Graph Scale Check: ×${scale} Key (${p.catA})`,
        stimulus: `${student} read this scaled picture table and wrote: "${p.catA} got ${icons} votes." Find and fix ${student}'s mistake.`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${p.catA} got ${icons} votes because there are ${icons} ${p.icon} icons.`,
          steps: [
            `Key: Each ${p.icon} icon = ${scale} students`,
            `${p.catA} row: ${icons} ${p.icon} icons`,
            `${p.catB} row: ${otherIcons} ${p.icon} icons`,
          ],
        },
        talkQuestions: [
          'What part of the graph key did the student ignore?',
          `How many students do ${icons} ${p.icon} icons actually represent?`,
        ],
        revealAnswer: `${p.catA} got ${icons * scale} votes, not ${icons} votes.`,
        revealStrategies: [
          `Multiply icon count by the scale key: ${icons} × ${scale} = ${icons * scale} votes.`,
          `${p.catB} got ${otherIcons} × ${scale} = ${otherIcons * scale} votes.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const g = randInt(rng, 3, 8);
      const s = randInt(rng, 3, 8);
      const item = pick(rng, ['apples', 'pencils', 'stickers', 'marbles'] as const);
      return {
        headline: `Add vs. Multiply: ${g} Bags of ${s}`,
        stimulus: `${student} tried to find the total ${item} in ${g} bags with ${s} ${item} in each bag. Spot what went wrong.`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${g} bags of ${s} ${item} makes ${g + s} ${item}.`,
          steps: [`${g} bags`, `${s} ${item} per bag`, `${g} + ${s} = ${g + s}`],
        },
        talkQuestions: [
          `Does ${g} + ${s} match ${g} equal groups of ${s}?`,
          `What multiplication equation represents all ${g} bags?`,
        ],
        revealAnswer: `${g * s} ${item} (${g} × ${s}), because ${student} added ${g} + ${s} instead of multiplying.`,
        revealStrategies: [
          `Equal groups multiply: ${g} × ${s} = ${g * s} ${item}.`,
          `Adding ${s} repeatedly ${g} times gives ${g * s}, not ${g + s}.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const scale = pick(rng, [2, 5, 10] as const);
      const counts = [randInt(rng, 2, 5), randInt(rng, 3, 6), randInt(rng, 2, 6)];
      if (counts[1] === counts[0]) counts[1] = counts[0] + 1;
      const themes = [
        { title: 'Book Drive', rows: ['Room 3A', 'Room 3B', 'Room 3C'], unit: 'books' },
        { title: 'Canned Food Drive', rows: ['Team North', 'Team East', 'Team West'], unit: 'cans' },
        { title: 'Seedling Count', rows: ['Row 1', 'Row 2', 'Row 3'], unit: 'plants' },
      ] as const;
      const t = pick(rng, themes);
      const totals = counts.map((c) => c * scale);
      return {
        headline: `Scaled Table: ${t.title} (×${scale})`,
        stimulus: `Study the scaled ${t.title.toLowerCase()} table (each ★ = ${scale} ${t.unit}). What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Group', `Star Symbols (1 ★ = ${scale} ${t.unit})`, `Total ${t.unit}?`],
          rows: counts.map((c, idx) => [t.rows[idx], '★ '.repeat(c).trim(), '?']),
        },
        talkQuestions: [
          'Which group has the most without multiplying yet?',
          `How many more ${t.unit} does ${t.rows[1]} have than ${t.rows[0]}?`,
        ],
        revealAnswer: `${t.rows[0]}: ${totals[0]}, ${t.rows[1]}: ${totals[1]}, ${t.rows[2]}: ${totals[2]} (Total: ${totals[0] + totals[1] + totals[2]} ${t.unit}).`,
        revealStrategies: [
          `Multiply each symbol count by ${scale}: ${counts[0]} × ${scale} = ${totals[0]}, ${counts[1]} × ${scale} = ${totals[1]}, ${counts[2]} × ${scale} = ${totals[2]}.`,
          `Compare symbol differences first, then multiply by ${scale}.`,
        ],
      };
    },
    (rng) => {
      const rows = randInt(rng, 3, 6);
      const cols = randInt(rng, 6, 9);
      const splitCol = pick(rng, [3, 4, 5].filter((c) => c < cols));
      const rightCols = cols - splitCol;
      return {
        headline: `Split Array: ${rows} Rows of (${splitCol} + ${rightCols})`,
        stimulus: `Look closely at how this ${rows} × ${cols} tile array is split into two colors. What do you notice and wonder?`,
        visual: {
          kind: 'array',
          rows,
          cols,
          splitCol,
          caption: `${pluralize(rows, 'row')} split into ${pluralize(splitCol, 'column')} + ${pluralize(rightCols, 'column')}`,
        },
        talkQuestions: [
          'What multiplication expression matches the amber part, and what matches the teal part?',
          'How do the two parts combine to make the whole array?',
        ],
        revealAnswer: `${rows} × ${cols} = (${rows} × ${splitCol}) + (${rows} × ${rightCols}) = ${rows * splitCol} + ${rows * rightCols} = ${rows * cols} tiles.`,
        revealStrategies: [
          `Amber section: ${rows} × ${splitCol} = ${rows * splitCol}. Teal section: ${rows} × ${rightCols} = ${rows * rightCols}.`,
          `Add both partial products: ${rows * splitCol} + ${rows * rightCols} = ${rows * cols}.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const p = randInt(rng, 2, 5);
      const q = randInt(rng, p + 1, 8);
      const prod = p * q;
      const offProd = p * (q - 1);
      const repAdd = Array.from({ length: p }, () => String(q)).join(' + ');
      return {
        headline: `Four Group Expressions Around ${prod}`,
        stimulus: `Compare these four group cards (${p} × ${q - 1}, ${p} × ${q}, ${repAdd}, and ${q} × ${p}). Which one doesn’t belong, and why?`,
        wodbItems: [
          {
            label: 'A',
            display: `${p} × ${q - 1}`,
            sublabel: `${p} groups of ${q - 1}`,
            whyUnique: `Only expression whose product is ${offProd} instead of ${prod}.`,
          },
          {
            label: 'B',
            display: `${p} × ${q}`,
            sublabel: `${p} rows of ${q}`,
            whyUnique: `Only multiplication card with ${q} as the second factor.`,
          },
          {
            label: 'C',
            display: repAdd,
            sublabel: 'Repeated addition',
            whyUnique: 'Only expression written as repeated addition instead of ×.',
          },
          {
            label: 'D',
            display: `${q} × ${p}`,
            sublabel: `${q} groups of ${p}`,
            whyUnique: `Only multiplication card with ${q} as the first factor.`,
          },
        ],
        talkQuestions: [
          `Which three expressions equal ${prod}?`,
          'How do B and D show the commutative property of multiplication?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be unique with a clear math reason!',
        revealStrategies: [
          `A (${p} × ${q - 1} = ${offProd}): Only expression not equal to ${prod}.`,
          `B (${p} × ${q}): Only multiplication card with ${q} as the second factor.`,
          `C (${repAdd}): Only expression written with addition instead of ×.`,
          `D (${q} × ${p}): Only multiplication card starting with ${q}.`,
        ],
      };
    },
    (rng) => {
      const a = randInt(rng, 0, 2);
      const oddStart = 5 * (2 * a + 1);
      const seqA = [oddStart, oddStart + 5, oddStart + 10, oddStart + 15];
      const seqB = [2, 4, 6, 8];
      const m10 = randInt(rng, 1, 3) * 10;
      const seqC = [m10, m10 + 10, m10 + 20, m10 + 30];
      const d = pick(rng, [4, 6, 8] as const);
      const seqD = [d, 2 * d, 3 * d, 4 * d];
      return {
        headline: `Skip-Count Patterns (With ×${d} Scale)`,
        stimulus: `Compare these four skip-count sequences (${seqA[0]}s, 2s, ${seqC[0]}s, and ${d}s). Defend why one doesn’t belong.`,
        wodbItems: [
          {
            label: 'A',
            display: seqA.join(', '),
            sublabel: 'Count by 5s',
            whyUnique: 'Only sequence containing odd numbers.',
          },
          {
            label: 'B',
            display: seqB.join(', '),
            sublabel: 'Count by 2s',
            whyUnique: 'Only sequence where every term is less than 10.',
          },
          {
            label: 'C',
            display: seqC.join(', '),
            sublabel: 'Count by 10s',
            whyUnique: 'Only sequence where every number ends in 0.',
          },
          {
            label: 'D',
            display: seqD.join(', '),
            sublabel: `Count by ${d}s`,
            whyUnique: `Only pattern counting by ${d}s rather than 2s, 5s, or 10s.`,
          },
        ],
        talkQuestions: [
          'Which sequences contain only even numbers?',
          'Which three sequences match standard Grade 3 graph scale keys (×2, ×5, ×10)?',
        ],
        revealAnswer: 'Every sequence A, B, C, or D has a valid mathematical reason!',
        revealStrategies: [
          `A (${seqA.join(', ')}): Only sequence with odd numbers.`,
          'B (2, 4, 6, 8): Only sequence with all terms under 10.',
          `C (${seqC.join(', ')}): Only sequence of multiples of 10.`,
          `D (${seqD.join(', ')}): Only sequence counting by ${d}s instead of 2s, 5s, or 10s.`,
        ],
      };
    },
  ],
};

const G3_U2_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const rows = randInt(rng, 3, 8);
      const cols = randInt(rng, 6, 9);
      const splitCol = cols === 6 ? 4 : 5;
      const area = rows * cols;
      const places = ['garden bed', 'classroom carpet', 'quilt patch', 'brick patio'] as const;
      const place = pick(rng, places);
      return {
        headline: `Rectangle Area Split: ${rows} × ${cols}`,
        stimulus: `Find the area of ${withIndefiniteArticle(rows)} ${rows} ft by ${cols} ft ${place} without paper.`,
        visual: {
          kind: 'array',
          rows,
          cols,
          splitCol,
          caption: `${rows} ft × ${cols} ft split at ${splitCol} ft`,
        },
        talkQuestions: [
          `How does splitting ${cols} into ${splitCol} + ${cols - splitCol} make ${rows} × ${cols} fast?`,
          `What other split could you use for ${rows} × ${cols}?`,
        ],
        revealAnswer: `${area} square feet`,
        revealStrategies: [
          `Split ${cols} = ${splitCol} + ${cols - splitCol}: (${rows} × ${splitCol}) + (${rows} × ${cols - splitCol}) = ${rows * splitCol} + ${rows * (cols - splitCol)} = ${area} sq ft.`,
          `Multiply ${rows} × ${cols} = ${area} square feet.`,
        ],
      };
    },
    (rng) => {
      const w = randInt(rng, 3, 8);
      const l = randInt(rng, 4, 9);
      const area = w * l;
      return {
        headline: `Missing Side From Area ${area} sq in`,
        stimulus: `A rectangular poster has an area of ${area} square inches and a width of ${w} inches. What is its length?`,
        visual: {
          kind: 'equation-card',
          expression: `${w} × ? = ${area}`,
          note: 'Area = width × length',
        },
        talkQuestions: [
          `What known ${w}s fact lands on ${area}?`,
          `Can you use ${w} × 5 or ${w} × 10 as a benchmark to find the missing length?`,
        ],
        revealAnswer: `${l} inches`,
        revealStrategies: [
          `Think ${area} ÷ ${w} = ${l}, or ${w} × ${l} = ${area}.`,
          `Check with area tiling: ${w} rows of ${l} squares covers ${area} square inches.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      let w = randInt(rng, 3, 7);
      let l = randInt(rng, 4, 9);
      while (w === l || w * l === 2 * (w + l)) {
        w = randInt(rng, 3, 7);
        l = randInt(rng, 4, 9);
      }
      const area = w * l;
      const perim = 2 * (w + l);
      return {
        headline: `Area vs. Perimeter: ${w} cm × ${l} cm`,
        stimulus: `${student} found the area of ${withIndefiniteArticle(w)} ${w} cm by ${l} cm sticker card. Find what ${student} computed instead.`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `The area of the ${w} cm × ${l} cm card is ${perim} sq cm.`,
          steps: [`Width = ${w} cm, Length = ${l} cm`, `${w} + ${l} + ${w} + ${l} = ${perim}`],
        },
        talkQuestions: [
          `What measurement did ${student} actually calculate with ${w} + ${l} + ${w} + ${l}?`,
          'How do we count unit squares covering the inside of the card?',
        ],
        revealAnswer: `The area is ${area} square cm (${w} × ${l}); ${perim} cm is the perimeter.`,
        revealStrategies: [
          `${student} added all 4 outer sides (perimeter) instead of multiplying rows × columns.`,
          `${w} rows of ${l} unit squares = ${w} × ${l} = ${area} square cm.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const tallH = randInt(rng, 5, 8);
      const tallW = randInt(rng, 3, 4);
      const extW = randInt(rng, 2, 4);
      const botH = randInt(rng, 2, 3);
      const tallArea = tallH * tallW;
      const fullBot = botH * (tallW + extW);
      const wrongTotal = tallArea + fullBot;
      const overlap = botH * tallW;
      const trueArea = tallArea + botH * extW;
      return {
        headline: `Overlapping L-Shape: ${botH} × ${tallW} Corner`,
        stimulus: `${student} split an L-shape into two rectangles and added ${tallArea} + ${fullBot} = ${wrongTotal}. Check the side lengths!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `Total area is ${wrongTotal} sq units.`,
          steps: [
            `Full tall bar: ${tallH} × ${tallW} = ${tallArea}`,
            `Full bottom bar (including overlap!): ${botH} × ${tallW + extW} = ${fullBot}`,
            `${tallArea} + ${fullBot} = ${wrongTotal}`,
          ],
        },
        talkQuestions: [
          `Why can't you count the corner ${botH} × ${tallW} region twice?`,
          'What are the true dimensions of the non-overlapping extension?',
        ],
        revealAnswer: `${trueArea} square units (the ${botH} × ${tallW} overlap of ${overlap} was counted twice: ${wrongTotal} − ${overlap} = ${trueArea}).`,
        revealStrategies: [
          `Subtract the overlapping ${botH} × ${tallW} = ${overlap} corner: ${wrongTotal} − ${overlap} = ${trueArea} sq units.`,
          `Or split cleanly without overlap: (${tallH} × ${tallW}) + (${botH} × ${extW}) = ${tallArea} + ${botH * extW} = ${trueArea} sq units.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const rows = randInt(rng, 4, 7);
      const cols = randInt(rng, 7, 9);
      const splitCol = 5;
      const rightCols = cols - splitCol;
      const area = rows * cols;
      return {
        headline: `Two Ways to Tile ${rows} × ${cols}`,
        stimulus: `Look at this ${rows} × ${cols} rectangle split into ${rows} × ${splitCol} and ${rows} × ${rightCols}. What do you notice and wonder?`,
        visual: {
          kind: 'array',
          rows,
          cols,
          splitCol,
          caption: `${rows} rows × (${splitCol} + ${rightCols}) columns`,
        },
        talkQuestions: [
          `Why is splitting at ${pluralize(splitCol, 'column')} helpful for multiplying ${rows} × ${cols}?`,
          `Could you also think of ${rows} × ${cols} as (${rows} × 10) minus ${pluralize(10 - cols, 'column')}?`,
        ],
        revealAnswer: `Both ways equal ${area} square units: ${rows * splitCol} + ${rows * rightCols} = ${area}, and ${rows * 10} − ${rows * (10 - cols)} = ${area}.`,
        revealStrategies: [
          `Add the two sections: (${rows} × ${splitCol}) + (${rows} × ${rightCols}) = ${rows * splitCol} + ${rows * rightCols} = ${area}.`,
          `Subtract from 10 columns: (${rows} × 10) − (${rows} × ${10 - cols}) = ${rows * 10} − ${rows * (10 - cols)} = ${area}.`,
        ],
      };
    },
    (rng) => {
      const sets = [
        { area: 12, pairs: [['1', '12'], ['2', '6'], ['3', '?']] },
        { area: 16, pairs: [['1', '16'], ['2', '8'], ['4', '?']] },
        { area: 18, pairs: [['1', '18'], ['2', '9'], ['3', '?']] },
        { area: 20, pairs: [['1', '20'], ['2', '10'], ['4', '?']] },
        { area: 24, pairs: [['1', '24'], ['2', '12'], ['3', '8'], ['4', '?']] },
        { area: 30, pairs: [['1', '30'], ['2', '15'], ['3', '10'], ['5', '?']] },
        { area: 36, pairs: [['1', '36'], ['2', '18'], ['3', '12'], ['4', '?']] },
        { area: 48, pairs: [['1', '48'], ['2', '24'], ['3', '16'], ['4', '12'], ['6', '?']] },
      ] as const;
      const s = pick(rng, sets);
      const lastW = Number.parseInt(s.pairs[s.pairs.length - 1][0], 10);
      const lastL = s.area / lastW;
      return {
        headline: `Whole-Number Rectangles With Area ${s.area}`,
        stimulus: `Study this table of whole-number rectangles that all have an area of ${s.area} square units.`,
        visual: {
          kind: 'data-table',
          headers: ['Width', 'Length', 'Area'],
          rows: s.pairs.map(([w, l]) => [w, l, `${s.area} sq units`]),
        },
        talkQuestions: [
          'As the width increases down the table, what happens to the length?',
          'What number replaces the ? in the last row?',
        ],
        revealAnswer: `Width ${lastW} pairs with Length ${lastL} (${lastW} × ${lastL} = ${s.area}); doubling width halves length.`,
        revealStrategies: [
          `${lastW} × ${lastL} = ${s.area}, so the missing length is ${lastL}.`,
          'Halving-and-doubling keeps the area constant.',
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const presets = [
        { target: 16, s: 4, aW: 3, aL: 6, cW: 2, cL: 8 },
        { target: 16, s: 4, aW: 4, aL: 5, cW: 2, cL: 8 },
        { target: 36, s: 6, aW: 5, aL: 7, cW: 4, cL: 9 },
        { target: 36, s: 6, aW: 4, aL: 8, cW: 3, cL: 12 },
        { target: 64, s: 8, aW: 7, aL: 9, cW: 4, cL: 16 },
        { target: 100, s: 10, aW: 9, aL: 11, cW: 4, cL: 25 },
      ] as const;
      const p = pick(rng, presets);
      const offArea = p.aW * p.aL;
      const perimC = 2 * (p.cW + p.cL);
      return {
        headline: `Four Rectangular Rugs (Target Area ${p.target})`,
        stimulus: `Compare the four rectangular rugs (${p.aW}×${p.aL}, ${p.s}×${p.s}, ${p.cW}×${p.cL}, and 1×${p.target}). Which one doesn’t belong?`,
        wodbItems: [
          {
            label: 'A',
            display: `${p.aW} × ${p.aL}`,
            sublabel: `Area = ${offArea} sq ft`,
            whyUnique: `Only rectangle with an area of ${offArea} sq ft (others are ${p.target} sq ft).`,
          },
          {
            label: 'B',
            display: `${p.s} × ${p.s}`,
            sublabel: 'Square rug',
            whyUnique: 'Only square (equal side lengths).',
          },
          {
            label: 'C',
            display: `${p.cW} × ${p.cL}`,
            sublabel: `Area = ${p.target} sq ft`,
            whyUnique: `Only rectangle with a perimeter of ${perimC} ft.`,
          },
          {
            label: 'D',
            display: `1 × ${p.target}`,
            sublabel: 'Unit-wide strip',
            whyUnique: 'Only rectangle with a side length of 1 ft.',
          },
        ],
        talkQuestions: [
          `Which three rectangles share an area of ${p.target} sq ft?`,
          'Which rectangle is a square?',
        ],
        revealAnswer: 'Each rectangle A, B, C, or D has a valid reason not to belong!',
        revealStrategies: [
          `A: Only one with area ${offArea} sq ft instead of ${p.target} sq ft.`,
          `B: Only square (${p.s} × ${p.s}).`,
          `C: Only one with perimeter ${perimC} ft.`,
          'D: Only 1-unit-wide strip.',
        ],
      };
    },
    (rng) => {
      const k = randInt(rng, 2, 3);
      const r = 2 * k; // 4 or 6
      const h = pick(rng, [3, 4, 5].filter((v) => v !== k));
      const c = 2 * h;
      const total = r * c;
      return {
        headline: `Area Split Expressions Around ${r} × ${c}`,
        stimulus: `Compare these four area expressions for ${r} × ${c} and ${r} × ${c - 1}. Which expression doesn’t belong?`,
        wodbItems: [
          {
            label: 'A',
            display: `(${r} × ${h}) + (${r} × ${h - 1})`,
            sublabel: 'Distributive split',
            whyUnique: `Only expression for ${r} × ${c - 1} (equals ${r * (c - 1)}).`,
          },
          {
            label: 'B',
            display: `${r} × ${c}`,
            sublabel: 'Single product',
            whyUnique: 'Only unsplit single multiplication expression.',
          },
          {
            label: 'C',
            display: `(${r} × ${h}) + (${r} × ${h})`,
            sublabel: 'Equal column halves',
            whyUnique: `Only column-split into two identical ${r} × ${h} pieces.`,
          },
          {
            label: 'D',
            display: `(${k} × ${c}) + (${k} × ${c})`,
            sublabel: 'Row split',
            whyUnique: `Only expression splitting the ${r} rows (${k} + ${k}) instead of columns.`,
          },
        ],
        talkQuestions: [
          `Which three expressions equal ${total}?`,
          `Notice how C and D split different sides of the ${r} × ${c} rectangle!`,
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          `A: Only expression equal to ${r * (c - 1)} instead of ${total}.`,
          'B: Only expression not written as a sum of two smaller rectangles.',
          `C: Only column-split into two identical ${r} × ${h} pieces.`,
          `D: Only expression that splits the rows (${k} + ${k}) instead of columns.`,
        ],
      };
    },
  ],
};

const G3_U3_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const h = randInt(rng, 2, 6);
      const delta = randInt(rng, 1, 4);
      const a = h * 100 - delta;
      const b = randInt(rng, 123, 980 - a);
      const sum = a + b;
      return {
        headline: `Near-Hundred Compensation: ${a} + ${b}`,
        stimulus: `Solve ${a} + ${b} mentally.`,
        visual: {
          kind: 'equation-card',
          expression: `${a} + ${b} = ?`,
          note: `Notice ${a} is only ${delta} away from ${h * 100}!`,
        },
        talkQuestions: [
          `If you add ${delta} to ${a} to make ${h * 100}, what must you adjust to keep the sum accurate?`,
          'Could you instead add hundreds, tens, and ones from left to right?',
        ],
        revealAnswer: `${sum}`,
        revealStrategies: [
          `Make a hundred: ${h * 100} + ${b} = ${h * 100 + b}, then subtract ${delta} → ${sum}.`,
          `Shift ${delta} from ${b} to ${a}: ${h * 100} + ${b - delta} = ${sum}.`,
        ],
      };
    },
    (rng) => {
      const topH = randInt(rng, 4, 9);
      const top = topH * 100;
      const mid = (topH - 1) * 100;
      const min = (topH - 2) * 100;
      const sub = min + randInt(rng, 2, 7) * 10 + randInt(rng, 1, 9);
      const diff = top - sub;
      return {
        headline: `Count Up to ${top}: ${top} − ${sub}`,
        stimulus: `Find ${top} − ${sub} mentally.`,
        visual: {
          kind: 'number-line',
          min,
          max: top,
          stepLabel: `Jump from ${sub} to ${top}`,
          markers: [
            { pos: sub, label: String(sub), highlight: true },
            { pos: mid, label: String(mid) },
            { pos: top, label: String(top), highlight: true },
          ],
        },
        talkQuestions: [
          `How far is ${sub} from ${mid}?`,
          `Once you reach ${mid}, how much more to reach ${top}?`,
        ],
        revealAnswer: `Difference: ${diff}`,
        revealStrategies: [
          `Count up in two jumps: ${sub} + ${mid - sub} = ${mid}, then ${mid} + 100 = ${top} → ${diff}.`,
          `Subtract 1 from both numbers (constant difference): ${top - 1} − ${sub - 1} = ${diff}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const aH = randInt(rng, 4, 8);
      const aT = randInt(rng, 1, 4);
      const aO = randInt(rng, 1, 4);
      const bH = randInt(rng, 1, aH - 2);
      const bT = randInt(rng, aT + 2, 9);
      const bO = randInt(rng, aO + 2, 9);
      const a = aH * 100 + aT * 10 + aO;
      const b = bH * 100 + bT * 10 + bO;
      const wrong = (aH - bH) * 100 + (bT - aT) * 10 + (bO - aO);
      const trueDiff = a - b;
      return {
        headline: `Subtraction Regrouping Check: ${a} − ${b}`,
        stimulus: `${student} solved ${a} − ${b} and got ${wrong}. Spot the place-value error.`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${a} − ${b} = ${wrong}`,
          steps: [
            `Hundreds: ${aH} − ${bH} = ${aH - bH}`,
            `Tens: ${bT} − ${aT} = ${bT - aT}`,
            `Ones: ${bO} − ${aO} = ${bO - aO}`,
          ],
        },
        talkQuestions: [
          `In the ones place, can you flip ${aO} − ${bO} into ${bO} − ${aO}?`,
          `What happens when you regroup 1 ten and 1 hundred in ${a}?`,
        ],
        revealAnswer: `The true difference is ${trueDiff}; ${student} subtracted bottom-minus-top without regrouping.`,
        revealStrategies: [
          `Regroup tens and hundreds carefully: ${a} − ${b} = ${trueDiff}.`,
          `Check by adding back: ${trueDiff} + ${b} = ${a}.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const h = randInt(rng, 2, 8);
      const min = h * 100;
      const max = (h + 1) * 100;
      const mid = min + 50;
      return {
        headline: `Midpoint Rounding Check: ${mid}`,
        stimulus: `${student} rounded ${mid} to the nearest hundred and wrote ${min}. What should ${student} remember?`,
        visual: {
          kind: 'number-line',
          min,
          max,
          markers: [
            { pos: min, label: String(min) },
            { pos: mid, label: `${mid} (Halfway)`, highlight: true },
            { pos: max, label: String(max) },
          ],
        },
        talkQuestions: [
          `Where does ${mid} sit between ${min} and ${max}?`,
          'What is the rounding rule when a number lands right at the halfway midpoint?',
        ],
        revealAnswer: `${mid} rounds up to ${max} (not ${min}) because 5 tens is the halfway midpoint.`,
        revealStrategies: [
          `At the midpoint ${mid}, rounding to the nearest hundred rounds up to ${max}.`,
          'Look at the tens digit (5): 5 or more rounds up to the next hundred.',
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const h = randInt(rng, 2, 8);
      const t = pick(rng, [2, 3, 4, 6, 7] as const);
      const o = pick(rng, [2, 3, 4, 6, 7, 8] as const);
      const n = h * 100 + t * 10 + o;
      const min = h * 100;
      const max = (h + 1) * 100;
      const nearestHundred = roundIntAt(n, 100);
      const nearestTen = roundIntAt(n, 10);
      return {
        headline: `Rounding Window Around ${n}`,
        stimulus: `Look at ${n} placed between ${min} and ${max} on this number line. What do you notice and wonder?`,
        visual: {
          kind: 'number-line',
          min,
          max,
          markers: [
            { pos: min, label: String(min) },
            { pos: n, label: String(n), highlight: true },
            { pos: max, label: String(max) },
          ],
        },
        talkQuestions: [
          `Is ${n} closer to ${min} or ${max}?`,
          `What happens if you round ${n} to the nearest TEN instead of nearest HUNDRED?`,
        ],
        revealAnswer: `Nearest hundred: ${nearestHundred}. Nearest ten: ${nearestTen}.`,
        revealStrategies: [
          `${n} is ${n - min} away from ${min} and ${max - n} away from ${max} → nearest hundred is ${nearestHundred}.`,
          `Nearest ten looks at the ones digit (${o}): ${n} rounds to ${nearestTen}.`,
        ],
      };
    },
    (rng) => {
      const k = randInt(rng, 2, 4);
      const d = randInt(rng, 2, 4);
      const b = k * 100 - d;
      const a = (k + randInt(rng, 2, 4)) * 100 + randInt(rng, 1, 9);
      const diff = a - b;
      return {
        headline: `Constant Difference: ${a} − ${b}`,
        stimulus: `Examine ${a} − ${b} and its shifted partners in this table. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Expression', 'Shift Applied', 'Same Distance?'],
          rows: [
            [`${a} − ${b}`, 'Original', '?'],
            [`${a + d} − ${b + d}`, `+${d} to both numbers`, '?'],
            [`${a - d} − ${b - d}`, `−${d} from both numbers`, '?'],
          ],
        },
        talkQuestions: [
          `Why does adding ${d} to both numbers keep the distance on a number line identical?`,
          'Which row is easiest to solve in your head?',
        ],
        revealAnswer: `All three equal ${diff}; shifting both numbers equally keeps the difference unchanged.`,
        revealStrategies: [
          `Row 2 gives ${a + d} − ${b + d} = ${diff} immediately in your head.`,
          `Rows 1 and 3 also equal ${diff}.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const h = randInt(rng, 3, 7);
      const u = pick(rng, [2, 4, 6, 8] as const);
      const nA = (h - 1) * 100 + 50 + u;
      const nB = h * 100 + 40 + u;
      const nC = (h - 1) * 100 + 95;
      const nD = (h - 1) * 100 + 40 + u;
      return {
        headline: `Four Numbers Near ${h * 100}`,
        stimulus: `Compare the four numbers ${nA}, ${nB}, ${nC}, and ${nD} near ${h * 100}. Which number doesn’t belong?`,
        wodbItems: [
          {
            label: 'A',
            display: String(nA),
            sublabel: `${h - 1} hundreds, 5 tens, ${u} ones`,
            whyUnique: `Only number in the ${(h - 1) * 100 + 50}s.`,
          },
          {
            label: 'B',
            display: String(nB),
            sublabel: `${h} hundreds, 4 tens, ${u} ones`,
            whyUnique: `Only number greater than ${h * 100}.`,
          },
          {
            label: 'C',
            display: String(nC),
            sublabel: `${h - 1} hundreds, 9 tens, 5 ones`,
            whyUnique: 'Only odd number (and only multiple of 5).',
          },
          {
            label: 'D',
            display: String(nD),
            sublabel: `${h - 1} hundreds, 4 tens, ${u} ones`,
            whyUnique: `Only number that rounds to ${(h - 1) * 100} instead of ${h * 100} to the nearest hundred.`,
          },
        ],
        talkQuestions: [
          `Which three numbers round to ${h * 100} to the nearest hundred?`,
          'Which number is odd? Which are even?',
        ],
        revealAnswer: `Every number A, B, C, or D stands out for a clear place-value reason!`,
        revealStrategies: [
          `A (${nA}): Only number in the ${(h - 1) * 100 + 50}s.`,
          `B (${nB}): Only number greater than ${h * 100}.`,
          `C (${nC}): Only odd number and only multiple of 5.`,
          `D (${nD}): Only number rounding down to ${(h - 1) * 100} (nearest hundred).`,
        ],
      };
    },
    (rng) => {
      const h = randInt(rng, 5, 8);
      const sumTarget = h * 100;
      const offSum = (h - 1) * 100;
      const half = sumTarget / 2;
      return {
        headline: `Four Addition Pairs Near ${sumTarget}`,
        stimulus: `Compare these four addition expressions near ${sumTarget} (${(h - 2) * 100 + 50}+50, ${(h - 2) * 100 - 1}+201, ${(h - 2) * 100 + 20}+180, ${half}+${half}). Which one doesn’t belong?`,
        wodbItems: [
          {
            label: 'A',
            display: `${(h - 2) * 100 + 50} + 50`,
            sublabel: 'Multiples of 50',
            whyUnique: `Only expression whose sum is ${offSum} instead of ${sumTarget}.`,
          },
          {
            label: 'B',
            display: `${(h - 2) * 100 - 1} + 201`,
            sublabel: 'Near-hundreds',
            whyUnique: 'Only expression with odd addends.',
          },
          {
            label: 'C',
            display: `${(h - 2) * 100 + 20} + 180`,
            sublabel: 'Multiples of 10',
            whyUnique: 'Only expression combining 20 + 80 in the tens and ones.',
          },
          {
            label: 'D',
            display: `${half} + ${half}`,
            sublabel: 'Doubles',
            whyUnique: 'Only doubles fact (identical addends).',
          },
        ],
        talkQuestions: [
          `Which three expressions add up to ${sumTarget}?`,
          'Which expression requires regrouping in the ones place?',
        ],
        revealAnswer: 'A, B, C, or D can each be defended!',
        revealStrategies: [
          `A: Only sum equal to ${offSum} (others equal ${sumTarget}).`,
          'B: Only pair of odd addends.',
          'C: Only expression combining 2 tens + 8 tens.',
          `D: Only doubles expression (${half} + ${half}).`,
        ],
      };
    },
  ],
};

const G3_U4_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const a = randInt(rng, 4, 9);
      const b = randInt(rng, 6, 9);
      const prod = a * b;
      return {
        headline: `Think Multiplication: ${prod} ÷ ${a}`,
        stimulus: `Solve ${prod} ÷ ${a} mentally using a related multiplication fact.`,
        visual: {
          kind: 'equation-card',
          expression: `${a} × ? = ${prod}`,
          note: 'Fact family connection',
        },
        talkQuestions: [
          `If ${a} × 5 = ${a * 5}, how many more ${a}s do you need to reach ${prod}?`,
          'What are all four equations in this fact family?',
        ],
        revealAnswer: `Quotient: ${b}`,
        revealStrategies: [
          `Start at ${a} × 5 = ${a * 5} and add ${b - 5} more group${b - 5 === 1 ? '' : 's'} of ${a} → ${b}.`,
          `Recall ${a} × ${b} = ${prod}, so ${prod} ÷ ${a} = ${b}.`,
        ],
      };
    },
    (rng) => {
      const a = randInt(rng, 3, 9);
      const q2 = randInt(rng, 2, 4);
      const q = 5 + q2;
      const dividend = a * q;
      const item = pick(rng, ['chairs', 'cones', 'books', 'tiles'] as const);
      return {
        headline: `Break-Apart Division: ${dividend} ÷ ${a}`,
        stimulus: `There are ${dividend} ${item} arranged in ${a} equal rows. How many ${item} are in each row?`,
        visual: {
          kind: 'equation-card',
          expression: `${dividend} ÷ ${a} = ?`,
          note: `Try splitting ${dividend} into ${a * 5} + ${a * q2}!`,
        },
        talkQuestions: [
          `How does knowing ${a} × 5 = ${a * 5} help with ${dividend} ÷ ${a}?`,
          `What is left after putting 5 ${item} in each of the ${a} rows?`,
        ],
        revealAnswer: `${q} ${item} per row`,
        revealStrategies: [
          `Split ${dividend} = ${a * 5} + ${a * q2}. ${a * 5} ÷ ${a} = 5 and ${a * q2} ÷ ${a} = ${q2} → ${q}.`,
          `Check: ${a} × ${q} = ${dividend}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const a = randInt(rng, 3, 8);
      let b = randInt(rng, 4, 9);
      if (b === a) b = a === 9 ? 7 : a + 1;
      const prod = a * b;
      return {
        headline: `Fact Family Order: ${prod}, ${a}, and ${b}`,
        stimulus: `${student} wrote the fact family for ${prod} ÷ ${a} = ${b}. Check line 3!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${prod} ÷ ${a} = ${b} means ${b} ÷ ${a} = ${prod}.`,
          steps: [`${a} × ${b} = ${prod}`, `${b} × ${a} = ${prod}`, `${b} ÷ ${a} = ${prod}`],
        },
        talkQuestions: [
          'In division, which number must stay the total (dividend) being shared?',
          `What is the true second division equation for ${a}, ${b}, and ${prod}?`,
        ],
        revealAnswer: `The second division equation is ${prod} ÷ ${b} = ${a} (not ${b} ÷ ${a} = ${prod}).`,
        revealStrategies: [
          `The total (${prod}) must be the dividend: ${prod} ÷ ${a} = ${b} and ${prod} ÷ ${b} = ${a}.`,
          `${b} cannot be divided by ${a} to make ${prod}.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const d = randInt(rng, 3, 9);
      const item = pick(rng, ['cookies', 'stickers', 'pencils', 'cards'] as const);
      return {
        headline: `Zero in Division: 0 ÷ ${d}`,
        stimulus: `${student} wrote: "0 ÷ ${d} = ${d} because you still have ${d}." Is ${student} right?`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `0 ÷ ${d} = ${d}`,
          steps: [`0 ${item} shared among ${d} friends`, `Each friend gets ${d}?`],
        },
        talkQuestions: [
          `If there are 0 ${item} on the table for ${d} friends, how many does each friend get?`,
          `Check with multiplication: does ${d} × ${d} equal 0?`,
        ],
        revealAnswer: `0 (0 ${item} shared among ${d} friends gives 0 each, because ${d} × 0 = 0).`,
        revealStrategies: [
          `Zero divided by any nonzero number is 0: 0 ÷ ${d} = 0.`,
          `Related multiplication check: ${d} × 0 = 0.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const a = randInt(rng, 3, 7);
      let b = randInt(rng, 4, 9);
      if (b === a) b = a + 1;
      const prod = a * b;
      return {
        headline: `Sharing vs. Grouping ${prod} Pencils`,
        stimulus: `Compare these two division stories for ${prod} pencils. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Model', 'Story', 'Equation'],
          rows: [
            ['Equal Sharing', `${prod} pencils shared into ${a} bins`, `${prod} ÷ ${a} = ?`],
            ['Equal Grouping', `${prod} pencils packed ${a} per box`, `${prod} ÷ ${a} = ?`],
          ],
        },
        talkQuestions: [
          `Both problems use ${prod} ÷ ${a} — what does the quotient mean in each story?`,
          'How does the same multiplication fact solve both?',
        ],
        revealAnswer: `Both equal ${b} (${b} pencils per bin vs. ${b} boxes); both use ${a} × ${b} = ${prod}.`,
        revealStrategies: [
          `Equal sharing finds the group size (${b} pencils per bin).`,
          `Equal grouping finds the number of groups (${b} boxes).`,
        ],
      };
    },
    (rng) => {
      const d = randInt(rng, 3, 8);
      return {
        headline: `Division Doubling Pattern (÷ ${d})`,
        stimulus: `Look down the dividend and quotient columns for ÷ ${d}. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Expression', 'Dividend', 'Quotient'],
          rows: [
            [`${d * 2} ÷ ${d}`, String(d * 2), '2'],
            [`${d * 4} ÷ ${d}`, String(d * 4), '4'],
            [`${d * 8} ÷ ${d}`, String(d * 8), '8'],
            [`${d * 10} ÷ ${d}`, String(d * 10), '?'],
          ],
        },
        talkQuestions: [
          'What happens to the quotient each time the dividend doubles?',
          'What number replaces the ? in the last row?',
        ],
        revealAnswer: `10 (${d * 10} ÷ ${d} = 10); doubling the dividend doubles the quotient.`,
        revealStrategies: [
          `${d} × 10 = ${d * 10}, so ${d * 10} ÷ ${d} = 10.`,
          'Notice 2 → 4 → 8 doubles as the dividend doubles.',
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const a = randInt(rng, 3, 7);
      const b = randInt(rng, a + 1, 9);
      const prod = a * b;
      return {
        headline: `Four Fact-Family Cards (${a}, ${b}, ${prod})`,
        stimulus: `Compare these four equations using ${a}, ${b}, and ${prod}. Which card doesn’t belong?`,
        wodbItems: [
          {
            label: 'A',
            display: `${a} × ${b} = ${prod}`,
            sublabel: 'Multiplication',
            whyUnique: 'Only multiplication equation.',
          },
          {
            label: 'B',
            display: `${prod} ÷ ${a} = ${b}`,
            sublabel: 'Division',
            whyUnique: `Only true equation dividing by ${a}.`,
          },
          {
            label: 'C',
            display: `${prod} ÷ ${b} = ${a}`,
            sublabel: 'Division',
            whyUnique: `Only equation dividing by ${b}.`,
          },
          {
            label: 'D',
            display: `${b} ÷ ${a} = ${prod}`,
            sublabel: 'Check me!',
            whyUnique: 'Only mathematically false equation.',
          },
        ],
        talkQuestions: [
          'Which three cards form part of a valid fact family?',
          'Why is card D impossible for whole numbers?',
        ],
        revealAnswer: 'Any of A, B, C, or D has a clear mathematical reason!',
        revealStrategies: [
          'A: Only multiplication equation.',
          `B: Only true equation with divisor ${a}.`,
          `C: Only equation with divisor ${b}.`,
          `D: Only false equation (${b} ÷ ${a} cannot equal ${prod}).`,
        ],
      };
    },
    (rng) => {
      const k = randInt(rng, 4, 9);
      let q = randInt(rng, 3, 8);
      if (q === k) q = k === 8 ? 6 : k + 1;
      const prod = k * q;
      return {
        headline: `Unknown-Factor Puzzles Around ${prod}`,
        stimulus: `Compare these four missing-number puzzles involving ${k}, ${q}, and ${prod}. Which puzzle doesn’t belong?`,
        wodbItems: [
          {
            label: 'A',
            display: `${k} × ? = ${prod}`,
            sublabel: 'Missing factor',
            whyUnique: 'Only puzzle written as multiplication.',
          },
          {
            label: 'B',
            display: `${prod} ÷ ${k} = ?`,
            sublabel: 'Division',
            whyUnique: `Only division puzzle whose answer is ${q}.`,
          },
          {
            label: 'C',
            display: `${prod} ÷ ${q} = ?`,
            sublabel: 'Division',
            whyUnique: `Only puzzle whose answer is ${k} instead of ${q}.`,
          },
          {
            label: 'D',
            display: `${prod + k} ÷ ${k} = ?`,
            sublabel: 'Division',
            whyUnique: `Only puzzle with dividend ${prod + k} (answer ${q + 1}).`,
          },
        ],
        talkQuestions: [
          `Which puzzles have ? = ${q}?`,
          'How do A, B, and C share the same fact family?',
        ],
        revealAnswer: 'Each puzzle A, B, C, or D can be defended!',
        revealStrategies: [
          'A: Only puzzle using ×.',
          `B: Only division puzzle with quotient ${q}.`,
          `C: Only puzzle with quotient ${k}.`,
          `D: Only puzzle using total ${prod + k} (quotient ${q + 1}).`,
        ],
      };
    },
  ],
};

const G3_U5_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const opts = [
        { den: 2, w: 3 },
        { den: 3, w: 2 },
        { den: 3, w: 3 },
        { den: 4, w: 2 },
        { den: 4, w: 3 },
        { den: 6, w: 2 },
        { den: 8, w: 2 },
      ] as const;
      const o = pick(rng, opts);
      const num = o.w * o.den;
      return {
        headline: `Whole-Number Fractions: ${num}/${o.den}`,
        stimulus: `How many whole bars equal ${num}/${o.den}?`,
        visual: {
          kind: 'fraction-bars',
          bars: [
            {
              label: `${num}/${o.den}`,
              num,
              den: o.den,
              tone: 'amber',
              splitAt: o.den,
            },
          ],
        },
        talkQuestions: [
          `How many ${denWord(o.den)} make 1 whole bar?`,
          `How do you see ${num} ÷ ${o.den} in the fraction bar?`,
        ],
        revealAnswer: `${o.w} wholes`,
        revealStrategies: [
          `Each whole holds ${o.den}/${o.den}, and ${num} ÷ ${o.den} = ${o.w} wholes.`,
          `Count the unit dividers: ${o.w} full bars of ${o.den} parts.`,
        ],
      };
    },
    (rng) => {
      const d1 = pick(rng, [2, 3, 4, 6] as const);
      const d2 = pick(rng, ([3, 4, 6, 8] as const).filter((d) => d > d1));
      const num = randInt(rng, 1, Math.min(3, d1 - 1));
      return {
        headline: `Same Numerator: ${num}/${d1} vs. ${num}/${d2}`,
        stimulus: `Which fraction is greater: ${num}/${d1} or ${num}/${d2}?`,
        visual: {
          kind: 'equation-card',
          expression: `${num}/${d1}  ___  ${num}/${d2}`,
          note: `Both fractions have ${num} shaded piece${num === 1 ? '' : 's'}!`,
        },
        talkQuestions: [
          `Which denominator cuts the whole into larger pieces: ${d1} or ${d2}?`,
          `If both have ${pluralize(num, 'piece')}, why does piece size decide the winner?`,
        ],
        revealAnswer: `${num}/${d1} is greater`,
        revealStrategies: [
          `Fewer cuts (${d1}) make larger pieces than ${d2} cuts, so ${num}/${d1} > ${num}/${d2}.`,
          `Compare unit pieces: 1/${d1} > 1/${d2}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const den = pick(rng, [2, 3] as const);
      const wrongDen = den + 1;
      const num = randInt(rng, 1, den - 1);
      return {
        headline: `Ticks vs. Spaces on 0–1 (${denWord(den)})`,
        stimulus: `${student} looked at the ? point on this number line and wrote ${num}/${wrongDen}. Spot the mistake!`,
        visual: {
          kind: 'number-line',
          min: 0,
          max: 1,
          stepLabel: `0 to 1 partitioned into ${den} equal spaces`,
          markers: [
            { pos: 0, label: '0' },
            { pos: num / den, label: '?' },
            { pos: 1, label: '1' },
          ],
        },
        talkQuestions: [
          'Should we count tick marks or equal spaces between 0 and 1?',
          `How many equal spaces are between 0 and 1?`,
        ],
        revealAnswer: `${num}/${den}, not ${num}/${wrongDen} (there are ${den} equal spaces between 0 and 1).`,
        revealStrategies: [
          `Count the ${den} equal jumps from 0 to 1; the point is ${num} jump${num === 1 ? '' : 's'} past 0 → ${num}/${den}.`,
          `${student} counted tick marks instead of spaces.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const d1 = pick(rng, [2, 3, 4] as const);
      const d2 = pick(rng, [6, 8] as const);
      return {
        headline: `Bigger Denominator Trap: 1/${d1} vs. 1/${d2}`,
        stimulus: `${student} compared 1/${d1} and 1/${d2} and claimed 1/${d2} is greater. Explain why that is backwards.`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `1/${d2} > 1/${d1}`,
          steps: [`${d2} is bigger than ${d1}`, `So 1/${d2} must be bigger than 1/${d1}.`],
        },
        talkQuestions: [
          `If one pizza is cut into ${d2} slices and an equal pizza into ${d1} slices, which slice is bigger?`,
          'What does the denominator tell us about the size of each equal part?',
        ],
        revealAnswer: `1/${d1} is greater than 1/${d2}; cutting a whole into ${d2} parts makes smaller pieces.`,
        revealStrategies: [
          `More equal parts (${d2}) means smaller pieces, so 1/${d1} > 1/${d2}.`,
          'For unit fractions, the smaller denominator gives the larger piece.',
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const barSets = [
        {
          base: '1/2',
          label: 'Halves, Fourths, Sixths',
          bars: [
            { label: '1/2', num: 1, den: 2, tone: 'amber' as const },
            { label: '2/4', num: 2, den: 4, tone: 'indigo' as const },
            { label: '3/6', num: 3, den: 6, tone: 'teal' as const },
          ],
        },
        {
          base: '1/2',
          label: 'Halves, Fourths, Eighths',
          bars: [
            { label: '1/2', num: 1, den: 2, tone: 'amber' as const },
            { label: '2/4', num: 2, den: 4, tone: 'indigo' as const },
            { label: '4/8', num: 4, den: 8, tone: 'teal' as const },
          ],
        },
        {
          base: '1/3',
          label: 'Thirds & Sixths',
          bars: [
            { label: '1/3', num: 1, den: 3, tone: 'amber' as const },
            { label: '2/6', num: 2, den: 6, tone: 'teal' as const },
          ],
        },
        {
          base: '2/3',
          label: 'Thirds & Sixths',
          bars: [
            { label: '2/3', num: 2, den: 3, tone: 'amber' as const },
            { label: '4/6', num: 4, den: 6, tone: 'teal' as const },
          ],
        },
        {
          base: '1/4',
          label: 'Fourths & Eighths',
          bars: [
            { label: '1/4', num: 1, den: 4, tone: 'amber' as const },
            { label: '2/8', num: 2, den: 8, tone: 'teal' as const },
          ],
        },
        {
          base: '3/4',
          label: 'Fourths & Eighths',
          bars: [
            { label: '3/4', num: 3, den: 4, tone: 'amber' as const },
            { label: '6/8', num: 6, den: 8, tone: 'teal' as const },
          ],
        },
      ] as const;
      const set = pick(rng, barSets);
      const eqChain = set.bars.map((b) => b.label).join(' = ');
      return {
        headline: `Equivalent Bars for ${set.base}`,
        stimulus: `Study these fraction bars for ${set.base} (${set.label}). What do you notice and wonder?`,
        visual: {
          kind: 'fraction-bars',
          bars: [...set.bars],
        },
        talkQuestions: [
          'Do the shaded amounts end at the exact same spot?',
          'How do the numerator and denominator change from bar to bar?',
        ],
        revealAnswer: `All shown bars represent the exact same amount: ${eqChain}.`,
        revealStrategies: [
          'Scaling both the numerator and denominator by the same whole number keeps the shaded length unchanged.',
          'Equivalent fractions name the exact same point on a number line.',
        ],
      };
    },
    (rng) => {
      const den = pick(rng, [2, 3, 4] as const);
      const num = randInt(rng, den + 1, 2 * den - 1);
      const extra = num - den;
      return {
        headline: `Fractions Beyond 1 Whole: ${num}/${den}`,
        stimulus: `Look at ${num}/${den} plotted past 1 on this 0–2 number line. What do you notice and wonder?`,
        visual: {
          kind: 'number-line',
          min: 0,
          max: 2,
          stepLabel: `0 to 2 in ${denWord(den)}`,
          markers: [
            { pos: 0, label: '0' },
            { pos: 1, label: '1' },
            { pos: num / den, label: `${num}/${den}`, highlight: true },
            { pos: 2, label: '2' },
          ],
        },
        talkQuestions: [
          `How many ${denWord(den)} past 1 whole is ${num}/${den}?`,
          `How would you write ${num}/${den} as a mixed number?`,
        ],
        revealAnswer: `${num}/${den} is greater than 1 whole (equal to 1 and ${extra}/${den}).`,
        revealStrategies: [
          `1 whole = ${den}/${den}, plus ${extra}/${den} more reaches ${num}/${den}.`,
          `It sits ${extra} jump${extra === 1 ? '' : 's'} to the right of 1.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const dHalf = pick(rng, [4, 6, 8] as const);
      const dWhole = pick(rng, [2, 3, 4, 6, 8] as const);
      const dUnit = pick(rng, [3, 4, 6, 8].filter((d) => d !== dWhole));
      const dImp = pick(rng, [2, 3, 4] as const);
      return {
        headline: `Four Fractions Around 1/2 and 1 (${denWord(dHalf)} & ${denWord(dWhole)})`,
        stimulus: `Compare ${dHalf / 2}/${dHalf}, ${dWhole}/${dWhole}, 1/${dUnit}, and ${dImp + 1}/${dImp}. Which fraction card doesn’t belong?`,
        wodbItems: [
          {
            label: 'A',
            display: `${dHalf / 2}/${dHalf}`,
            sublabel: 'Benchmark',
            whyUnique: 'Only fraction equal to 1/2.',
          },
          {
            label: 'B',
            display: `${dWhole}/${dWhole}`,
            sublabel: 'Whole',
            whyUnique: 'Only fraction equal to 1 whole.',
          },
          {
            label: 'C',
            display: `1/${dUnit}`,
            sublabel: 'Unit fraction',
            whyUnique: 'Only unit fraction (numerator 1, less than 1/2).',
          },
          {
            label: 'D',
            display: `${dImp + 1}/${dImp}`,
            sublabel: 'Improper',
            whyUnique: 'Only fraction greater than 1 whole.',
          },
        ],
        talkQuestions: [
          'Which fraction is less than 1/2? Which is greater than 1?',
          'Can you place all four fractions in order from least to greatest?',
        ],
        revealAnswer: 'Every fraction A, B, C, or D has a valid reason not to belong!',
        revealStrategies: [
          `A (${dHalf / 2}/${dHalf}): Only fraction equal to 1/2.`,
          `B (${dWhole}/${dWhole}): Only fraction equal to 1 whole.`,
          `C (1/${dUnit}): Only unit fraction less than 1/2.`,
          `D (${dImp + 1}/${dImp}): Only fraction greater than 1.`,
        ],
      };
    },
    (rng) => {
      const families = [
        { a: '1/2', aSub: 'Simplest form', aWhy: 'Only unit fraction (numerator = 1).', b: '2/4', bDen: 4, d: '3/6', dDen: 6, o: '2/3' },
        { a: '1/2', aSub: 'Simplest form', aWhy: 'Only unit fraction (numerator = 1).', b: '2/4', bDen: 4, d: '4/8', dDen: 8, o: '5/6' },
        { a: '1/2', aSub: 'Simplest form', aWhy: 'Only unit fraction (numerator = 1).', b: '3/6', bDen: 6, d: '4/8', dDen: 8, o: '3/4' },
        { a: '2/4', aSub: 'Fourths', aWhy: 'Only fraction with denominator 4.', b: '3/6', bDen: 6, d: '4/8', dDen: 8, o: '1/3' },
      ] as const;
      const f = pick(rng, families);
      return {
        headline: `Equivalence Cards Around ${f.a} (with ${f.o})`,
        stimulus: `Compare ${f.a}, ${f.b}, ${f.o}, and ${f.d}. Which fraction card doesn’t belong?`,
        wodbItems: [
          {
            label: 'A',
            display: f.a,
            sublabel: f.aSub,
            whyUnique: f.aWhy,
          },
          {
            label: 'B',
            display: f.b,
            sublabel: denWord(f.bDen),
            whyUnique: `Only fraction with denominator ${f.bDen}.`,
          },
          {
            label: 'C',
            display: f.o,
            sublabel: 'Check value!',
            whyUnique: `Only fraction NOT equivalent to ${f.a}.`,
          },
          {
            label: 'D',
            display: f.d,
            sublabel: denWord(f.dDen),
            whyUnique: `Only fraction with denominator ${f.dDen}.`,
          },
        ],
        talkQuestions: [
          `Which three fractions are equivalent to ${f.a}?`,
          `How can you prove ${f.o} is not equal to ${f.a}?`,
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          `A (${f.a}): ${f.aWhy}`,
          `B (${f.b}): Only card with denominator ${f.bDen}.`,
          `C (${f.o}): Only fraction not equal to ${f.a}.`,
          `D (${f.d}): Only card with denominator ${f.dDen}.`,
        ],
      };
    },
  ],
};

const G3_U6_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const startH = randInt(rng, 1, 11);
      const startM = pick(rng, [35, 40, 45, 50] as const);
      const addM = pick(rng, [25, 30, 35, 40, 45] as const);
      const totalM = startM + addM;
      const endH = ((startH + Math.floor(totalM / 60) - 1) % 12) + 1;
      const endM = totalM % 60;
      const endLabel = formatClockTime(endH, endM);
      return {
        headline: `Elapsed Time Across ${((startH % 12) + 1)}:00`,
        stimulus: `Recess starts at ${formatClockTime(startH, startM)} and lasts ${addM} minutes. What time does it end?`,
        visual: {
          kind: 'equation-card',
          expression: `${formatClockTime(startH, startM)} + ${addM} min = ?`,
          note: `Bridge through ${((startH % 12) + 1)}:00 first!`,
        },
        talkQuestions: [
          `How many minutes does it take to reach ${((startH % 12) + 1)}:00?`,
          'How many minutes remain after crossing the hour mark?',
        ],
        revealAnswer: endLabel,
        revealStrategies: [
          `Jump ${60 - startM} min to ${((startH % 12) + 1)}:00, then add ${addM - (60 - startM)} min → ${endLabel}.`,
          `Or add 1 hour (${addM} is ${60 - addM} min shy of 60) and step back ${60 - addM} min → ${endLabel}.`,
        ],
      };
    },
    (rng) => {
      const whole = randInt(rng, 0, 5);
      const halfNum = whole * 2 + 1;
      const quarters = halfNum * 2;
      const label = whole === 0 ? '1/2' : `${whole} 1/2`;
      return {
        headline: `Quarter-Inch Ruler: ${label} Inches`,
        stimulus: `A ribbon measures ${label} inches. How many quarter-inch segments is that?`,
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: `${label} in (halves)`, num: halfNum, den: 2, tone: 'amber' },
            { label: '?/4 in (quarters)', num: quarters, den: 4, tone: 'teal', hideCountBeforeReveal: true },
          ],
        },
        talkQuestions: [
          'How many quarter inches fit inside 1/2 inch?',
          `How many quarter inches are in ${whole > 0 ? `${whole} whole inch${whole === 1 ? '' : 'es'} plus ` : ''}1/2 inch?`,
        ],
        revealAnswer: `${quarters}/4 inches (${quarters} quarter-inch segments)`,
        revealStrategies: [
          `Each 1/2 inch equals 2/4 inch, so ${label} = ${quarters}/4 inches.`,
          `Multiply numerator and denominator by 2: ${halfNum}/2 = ${quarters}/4.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const startH = randInt(rng, 2, 10);
      const startM = pick(rng, [35, 40, 45, 50] as const);
      const endM = pick(rng, [10, 15, 20, 25] as const);
      const endH = (startH % 12) + 1;
      const wrongMin = 100 + endM - startM;
      const trueMin = 60 - startM + endM;
      return {
        headline: `100-Minute Hour Trap: ${formatClockTime(startH, startM)} to ${formatClockTime(endH, endM)}`,
        stimulus: `${student} subtracted times like base-10 numbers and got ${wrongMin} minutes. Spot the mistake!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `From ${formatClockTime(startH, startM)} to ${formatClockTime(endH, endM)} is ${wrongMin} minutes.`,
          steps: [
            `Wrote ${endH}${endM < 10 ? `0${endM}` : endM} − ${startH}${startM}`,
            `Subtracted ${100 + endM} − ${startM} = ${wrongMin} minutes`,
          ],
        },
        talkQuestions: [
          'How many minutes are in 1 hour — 100 or 60?',
          `How many minutes from ${formatClockTime(startH, startM)} to ${formatClockTime(endH, 0)}, plus ${endM} more?`,
        ],
        revealAnswer: `${trueMin} minutes (1 hour is 60 minutes, not 100 minutes).`,
        revealStrategies: [
          `Count up to the hour: ${60 - startM} min + ${endM} min = ${trueMin} minutes.`,
          'Never regroup 1 hour as 100 minutes.',
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const endTick = randInt(rng, 4, 8);
      const trueLen = endTick - 1;
      const obj = pick(rng, ['crayon', 'leaf', 'marker', 'pencil'] as const);
      return {
        headline: `Broken Ruler Check: 1 to ${endTick} Inches`,
        stimulus: `${student} lined up ${articlePhrase(obj)} from the 1-inch mark to the ${endTick}-inch mark and wrote "${endTick} inches." Fix it!`,
        visual: {
          kind: 'number-line',
          min: 0,
          max: 8,
          stepLabel: `Ruler in inches (object spans from 1 to ${endTick})`,
          markers: [
            { pos: 0, label: '0' },
            { pos: 1, label: 'Start (1)', highlight: true },
            { pos: endTick, label: `End (${endTick})`, highlight: true },
          ],
        },
        talkQuestions: [
          'Did the object start at 0 or at 1?',
          `How many 1-inch spaces are between 1 and ${endTick}?`,
        ],
        revealAnswer: `${trueLen} inches (${endTick} − 1 = ${trueLen}).`,
        revealStrategies: [
          `Subtract the starting mark: ${endTick} − 1 = ${trueLen} inches.`,
          `Count the inch intervals from 1 to ${endTick}: ${trueLen} intervals.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const base = randInt(rng, 1, 6);
      const q1 = base * 4 + 1; // e.g. 5/4 -> 1 1/4
      const q2 = base * 4 + 2; // 1 2/4
      const q3 = base * 4 + 3; // 1 3/4
      const q4 = base * 4 + 4; // 2
      const fmtQ = (q: number) => {
        const w = Math.floor(q / 4);
        const r = q % 4;
        return r === 0 ? `${w} in` : `${w} ${r}/4 in`;
      };
      return {
        headline: `Quarter-Inch Length Table (${base}–${base + 1} in)`,
        stimulus: `Study this table of ${base}–${base + 1} inch ribbons measured to the nearest quarter inch. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Ribbon', 'Length', 'Difference From Shortest?'],
          rows: [
            ['A', fmtQ(q1), '0 in'],
            ['B', fmtQ(q2), '1/4 in'],
            ['C', fmtQ(q3), '2/4 in'],
            ['D', fmtQ(q4), '?'],
          ],
        },
        talkQuestions: [
          'How much longer is each ribbon than the one before it?',
          'What is the difference between the longest (D) and shortest (A) ribbon?',
        ],
        revealAnswer: `3/4 in (${fmtQ(q4)} − ${fmtQ(q1)} = 3/4 inch).`,
        revealStrategies: [
          `Count quarter inches from ${fmtQ(q1)} to ${fmtQ(q4)}: 3 quarter inches = 3/4 in.`,
          `Each step down the table increases by 1/4 inch, so 3 steps = 3/4 inch.`,
        ],
      };
    },
    (rng) => {
      const val = pick(rng, [250, 350, 450, 550, 650, 750] as const);
      const isLiquid = rng() < 0.5;
      const unit = isLiquid ? 'mL' : 'g';
      const big = isLiquid ? '1 liter (1,000 mL)' : '1 kilogram (1,000 g)';
      return {
        headline: `Make 1,000 ${unit}: ${val} + ?`,
        stimulus: `A container holds ${val} ${unit}. How much more is needed to reach ${big}?`,
        visual: {
          kind: 'equation-card',
          expression: `${val} ${unit} + ? = 1,000 ${unit}`,
          note: `1 ${isLiquid ? 'L' : 'kg'} = 1,000 ${unit}`,
        },
        talkQuestions: [
          `How can you jump from ${val} to the next hundred, then to 1,000?`,
          `Why does knowing 100 − ${val / 10} help here?`,
        ],
        revealAnswer: `${1000 - val} ${unit} more`,
        revealStrategies: [
          `Count up: ${val} + 50 = ${val + 50}, then ${val + 50} + ${950 - val} = 1,000 → ${1000 - val} ${unit}.`,
          `Subtract from 1,000: 1,000 − ${val} = ${1000 - val} ${unit}.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const m1 = pick(rng, [15, 20, 25] as const);
      const m3 = pick(rng, [35, 40, 45] as const);
      const m2 = pick(rng, [75, 80, 90] as const);
      return {
        headline: `Four Time Durations (${m1}m, 1h, ${m3}m, ${m2}m)`,
        stimulus: `Compare these four time durations (1 hour, ${m1} min, ${m3} min, and ${m2} min). Which duration doesn’t belong?`,
        wodbItems: [
          {
            label: 'A',
            display: '1 hour',
            sublabel: 'Clock unit',
            whyUnique: 'Only duration written in hours instead of minutes.',
          },
          {
            label: 'B',
            display: `${m1} minutes`,
            sublabel: 'Minutes',
            whyUnique: 'Only duration less than 30 minutes (half an hour).',
          },
          {
            label: 'C',
            display: `${m3} minutes`,
            sublabel: 'Minutes',
            whyUnique: 'Only duration strictly between 30 and 60 minutes.',
          },
          {
            label: 'D',
            display: `${m2} minutes`,
            sublabel: 'Minutes',
            whyUnique: 'Only duration greater than 1 hour (60 minutes).',
          },
        ],
        talkQuestions: [
          'Which card equals 60 minutes? Which are shorter or longer?',
          'How would you write card D in hours and minutes?',
        ],
        revealAnswer: 'Every card A, B, C, or D has a valid reason!',
        revealStrategies: [
          'A: Only duration expressed in hours.',
          `B (${m1} min): Only duration under half an hour.`,
          `C (${m3} min): Only duration between 30 and 60 minutes.`,
          `D (${m2} min): Only duration longer than 1 hour.`,
        ],
      };
    },
    (rng) => {
      const v1 = pick(rng, [250, 500, 750] as const);
      const v2 = pick(rng, [200, 400, 600] as const);
      const v3 = pick(rng, [4, 6, 8] as const);
      const v4 = pick(rng, [15, 25, 35] as const);
      return {
        headline: `Four Measurement Attributes (${v1} mL, ${v2} g, ${v3} in, ${v4} min)`,
        stimulus: `Compare ${v1} mL, ${v2} g, ${v3} in, and ${v4} min. Which measurement doesn’t belong?`,
        wodbItems: [
          {
            label: 'A',
            display: `${v1} milliliters`,
            sublabel: 'mL',
            whyUnique: 'Only measurement of liquid volume.',
          },
          {
            label: 'B',
            display: `${v2} grams`,
            sublabel: 'g',
            whyUnique: 'Only measurement of mass/weight.',
          },
          {
            label: 'C',
            display: `${v3} inches`,
            sublabel: 'in',
            whyUnique: 'Only measurement of length.',
          },
          {
            label: 'D',
            display: `${v4} minutes`,
            sublabel: 'min',
            whyUnique: 'Only measurement of time.',
          },
        ],
        talkQuestions: [
          'What tool would you use to measure each card?',
          'Which units belong to the metric system?',
        ],
        revealAnswer: 'Any of A, B, C, or D measures a unique attribute!',
        revealStrategies: [
          'A: Liquid volume (graduated beaker).',
          'B: Mass/weight (pan balance or scale).',
          'C: Length (ruler).',
          'D: Time (clock or stopwatch).',
        ],
      };
    },
  ],
};

const G3_U7_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const w = randInt(rng, 4, 9);
      const l = randInt(rng, w + 2, 14);
      const perim = 2 * (w + l);
      return {
        headline: `Rectangle Perimeter: ${w} × ${l}`,
        stimulus: `Find the perimeter of ${withIndefiniteArticle(w)} ${w} ft by ${l} ft rectangular garden.`,
        visual: {
          kind: 'equation-card',
          expression: `${w} + ${l} + ${w} + ${l} = ?`,
          note: 'Try adding two sides first, then doubling!',
        },
        talkQuestions: [
          `What is ${w} + ${l}? How does doubling that give the perimeter?`,
          `Could you instead do (2 × ${w}) + (2 × ${l})?`,
        ],
        revealAnswer: `${perim} feet`,
        revealStrategies: [
          `Double the half-perimeter: 2 × (${w} + ${l}) = 2 × ${w + l} = ${perim} feet.`,
          `(2 × ${w}) + (2 × ${l}) = ${2 * w} + ${2 * l} = ${perim} feet.`,
        ],
      };
    },
    (rng) => {
      const s1 = randInt(rng, 4, 8);
      const s2 = randInt(rng, 5, 9);
      const s3 = randInt(rng, Math.abs(s1 - s2) + 2, s1 + s2 - 2);
      const perim = s1 + s2 + s3;
      return {
        headline: `Missing Triangle Side (Perimeter ${perim} in)`,
        stimulus: `A triangle has a total perimeter of ${perim} inches. Two sides measure ${s1} inches and ${s2} inches. Find the third side.`,
        visual: {
          kind: 'equation-card',
          expression: `${s1} + ${s2} + ? = ${perim}`,
          note: `Subtract ${s1} + ${s2} from ${perim}`,
        },
        talkQuestions: [
          `What is the sum of the two known sides (${s1} + ${s2})?`,
          `How far is ${s1 + s2} from ${perim}?`,
        ],
        revealAnswer: `${s3} inches`,
        revealStrategies: [
          `Add known sides: ${s1} + ${s2} = ${s1 + s2}. Then ${perim} − ${s1 + s2} = ${s3} inches.`,
          `Check total perimeter: ${s1} + ${s2} + ${s3} = ${perim} inches.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const w = randInt(rng, 4, 8);
      const l = randInt(rng, w + 2, 13);
      const half = w + l;
      const full = 2 * half;
      return {
        headline: `Half-Perimeter Trap: ${w} × ${l} Garden`,
        stimulus: `${student} found the perimeter of ${withIndefiniteArticle(w)} ${w} ft by ${l} ft rectangular garden and wrote "${half} feet." What went wrong?`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `Perimeter is ${half} feet.`,
          steps: [`Width = ${w} ft, Length = ${l} ft`, `${w} + ${l} = ${half}`],
        },
        talkQuestions: [
          'How many sides does a rectangle have?',
          `Which two sides did ${student} leave out?`,
        ],
        revealAnswer: `${full} feet (a rectangle has 4 sides, not 2).`,
        revealStrategies: [
          `Add all 4 sides: ${w} + ${l} + ${w} + ${l} = ${full} feet.`,
          `Or double the half-perimeter: 2 × ${half} = ${full} feet.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const s = randInt(rng, 4, 9);
      return {
        headline: `Rhombus vs. Square (${s} cm Sides)`,
        stimulus: `${student} drew a tilted quadrilateral with four ${s} cm sides and wrote: "Every rhombus is a square." Spot the geometry error!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: 'Every rhombus is automatically a square.',
          steps: [`All 4 sides equal ${s} cm`, 'Angles are 60° and 120°', 'Therefore it is a square?'],
        },
        talkQuestions: [
          'What angle property is required for a shape to be a square?',
          'Is every square a rhombus, or is every rhombus a square?',
        ],
        revealAnswer: `Not always — a rhombus only becomes a square if all 4 angles are right angles (90°).`,
        revealStrategies: [
          'A square needs BOTH 4 equal sides AND 4 right angles.',
          'Every square is a rhombus, but a slanted rhombus is not a square.',
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const sets = [
        { area: 12, rects: [['1 × 12', 26], ['2 × 6', 16], ['3 × 4', 14]] },
        { area: 16, rects: [['1 × 16', 34], ['2 × 8', 20], ['4 × 4', 16]] },
        { area: 18, rects: [['1 × 18', 38], ['2 × 9', 22], ['3 × 6', 18]] },
        { area: 20, rects: [['1 × 20', 42], ['2 × 10', 24], ['4 × 5', 18]] },
        { area: 24, rects: [['1 × 24', 50], ['2 × 12', 28], ['4 × 6', 20]] },
        { area: 30, rects: [['1 × 30', 62], ['2 × 15', 34], ['5 × 6', 22]] },
        { area: 36, rects: [['1 × 36', 74], ['3 × 12', 30], ['4 × 9', 26]] },
      ] as const;
      const s = pick(rng, sets);
      const last = s.rects[s.rects.length - 1];
      return {
        headline: `Same Area (${s.area}), Different Perimeters`,
        stimulus: `All three rectangles in this table have an area of ${s.area} sq units. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Rectangle', 'Area', 'Perimeter'],
          rows: [
            [s.rects[0][0], `${s.area} sq units`, `${s.rects[0][1]} units`],
            [s.rects[1][0], `${s.area} sq units`, `${s.rects[1][1]} units`],
            [last[0], `${s.area} sq units`, '?'],
          ],
        },
        talkQuestions: [
          'As the rectangle gets more square-like, does the perimeter grow or shrink?',
          'What is the missing perimeter in the bottom row?',
        ],
        revealAnswer: `${last[1]} units; skinny rectangles have larger perimeters for the same area.`,
        revealStrategies: [
          `Add all 4 sides of ${last[0]} to get ${last[1]} units.`,
          'Compact shapes pack the same area inside a shorter boundary.',
        ],
      };
    },
    (rng) => {
      const polys = [
        { name: 'Triangle', sides: 3 },
        { name: 'Square', sides: 4 },
        { name: 'Pentagon', sides: 5 },
        { name: 'Hexagon', sides: 6 },
        { name: 'Octagon', sides: 8 },
      ] as const;
      const p = pick(rng, polys);
      const len = randInt(rng, 4, 9);
      const perim = p.sides * len;
      return {
        headline: `Regular ${p.name} Perimeter (${len} cm Sides)`,
        stimulus: `A regular ${p.name.toLowerCase()} has ${p.sides} equal sides of length ${len} cm. How can you find its perimeter quickly?`,
        visual: {
          kind: 'equation-card',
          expression: `${p.sides} × ${len} cm = ?`,
          note: `All ${p.sides} sides have equal length`,
        },
        talkQuestions: [
          'Why can we use multiplication for a regular polygon’s perimeter?',
          `What if the side length doubled to ${len * 2} cm?`,
        ],
        revealAnswer: `${perim} cm (${p.sides} × ${len})`,
        revealStrategies: [
          `Multiply number of sides by side length: ${p.sides} × ${len} = ${perim} cm.`,
          `Repeated addition of ${p.sides} equal ${len} cm sides gives ${perim} cm.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const s = randInt(rng, 4, 8);
      const rW = randInt(rng, 3, 6);
      const rL = randInt(rng, rW + 2, 11);
      return {
        headline: `Four Quadrilaterals (Square ${s}×${s} & Rectangle ${rW}×${rL})`,
        stimulus: `Compare the ${s}×${s} square, ${rW}×${rL} rectangle, ${s + 1} cm rhombus, and trapezoid. Which quadrilateral doesn’t belong?`,
        wodbItems: [
          {
            label: 'A',
            display: `Square (${s} × ${s})`,
            sublabel: '4 right angles',
            whyUnique: 'Only shape with BOTH 4 equal sides AND 4 right angles.',
          },
          {
            label: 'B',
            display: `Rectangle (${rW} × ${rL})`,
            sublabel: '4 right angles',
            whyUnique: 'Only shape with 4 right angles and unequal adjacent sides.',
          },
          {
            label: 'C',
            display: `Rhombus (${s + 1} cm sides)`,
            sublabel: '60° / 120° angles',
            whyUnique: 'Only shape with 4 equal sides and no right angles.',
          },
          {
            label: 'D',
            display: 'Trapezoid',
            sublabel: '1 parallel pair',
            whyUnique: 'Only quadrilateral with only 1 pair of parallel sides.',
          },
        ],
        talkQuestions: [
          'Which shapes are parallelograms (2 pairs of parallel sides)?',
          'Which shapes have 4 equal sides?',
        ],
        revealAnswer: 'Every quadrilateral A, B, C, or D has a clear geometric reason!',
        revealStrategies: [
          'A: Only shape with both 4 equal sides and 4 right angles.',
          'B: Only rectangle with unequal side lengths.',
          'C: Only rhombus without right angles.',
          'D: Only shape with just 1 pair of parallel sides.',
        ],
      };
    },
    (rng) => {
      const p = pick(rng, [24, 36, 48] as const);
      const triS = p / 3;
      const sqS = p / 4;
      const hexS = p / 6;
      return {
        headline: `Four Polygons With Perimeter ${p} cm`,
        stimulus: `All four polygons below have a perimeter of ${p} cm. Which one doesn’t belong?`,
        wodbItems: [
          {
            label: 'A',
            display: `Triangle (${triS}-${triS}-${triS})`,
            sublabel: '3 equal sides',
            whyUnique: 'Only 3-sided polygon.',
          },
          {
            label: 'B',
            display: `Square (${sqS} × ${sqS})`,
            sublabel: '4 equal sides',
            whyUnique: 'Only 4-sided shape with all sides equal.',
          },
          {
            label: 'C',
            display: `Rectangle (${sqS - 2} × ${sqS + 2})`,
            sublabel: '4 right angles',
            whyUnique: 'Only 4-sided shape with unequal adjacent sides.',
          },
          {
            label: 'D',
            display: `Hexagon (${hexS} cm × 6)`,
            sublabel: '6 equal sides',
            whyUnique: 'Only 6-sided polygon.',
          },
        ],
        talkQuestions: [
          'Which shapes are regular polygons (all sides and angles equal)?',
          'Check that every perimeter really adds up to the same total!',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A: Only triangle (3 sides).',
          'B: Only square (4 equal sides and 4 right angles).',
          'C: Only non-regular polygon (unequal adjacent sides).',
          'D: Only hexagon (6 sides).',
        ],
      };
    },
  ],
};

export const G3_TEMPLATES_BY_UNIT: Record<`3-${WarmUpUnitNumber}`, Record<WarmUpRoutine, readonly PromptTemplateFn[]>> = {
  '3-1': G3_U1_TEMPLATES,
  '3-2': G3_U2_TEMPLATES,
  '3-3': G3_U3_TEMPLATES,
  '3-4': G3_U4_TEMPLATES,
  '3-5': G3_U5_TEMPLATES,
  '3-6': G3_U6_TEMPLATES,
  '3-7': G3_U7_TEMPLATES,
};
