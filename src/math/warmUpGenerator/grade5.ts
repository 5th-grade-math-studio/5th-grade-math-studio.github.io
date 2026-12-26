import { articlePhrase, withIndefiniteArticle } from '../../utils/grammar.ts';
import { shiftByPowerOfTen, getPowerOfTenInfo } from '../powersOfTen.ts';
import type { WarmUpRoutine, WarmUpUnitNumber } from '../warmUp.ts';
import {
  STUDENTS,
  randInt,
  pick,
  gcd,
  simplifyFrac,
  formatCommaInt,
  formatHundredths,
  formatHundredthsCompact,
  formatThousandths,
  formatTenthsFromWholeAndTenth,
  denWord,
  pluralize,
  type PromptTemplateFn,
} from './helpers.ts';

const G5_U1_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const l = randInt(rng, 3, 8);
      const w = randInt(rng, 2, 6);
      const h = randInt(rng, 2, 6);
      const unit = pick(rng, ['cm', 'in', 'ft'] as const);
      const vol = l * w * h;
      return {
        headline: `Layer-by-Layer Prism: ${l} × ${w} × ${h} ${unit}`,
        stimulus: `Find the volume of this ${l} ${unit} × ${w} ${unit} × ${h} ${unit} rectangular prism mentally.`,
        visual: { kind: 'prism-dims', l, w, h, unit },
        talkQuestions: [
          `How many unit cubes fit in the bottom layer (${l} × ${w})?`,
          `How many layers high is the prism?`,
        ],
        revealAnswer: `${vol} cubic ${unit}`,
        revealStrategies: [
          `Base area = ${l} × ${w} = ${l * w}, times height ${h} = ${vol} cubic ${unit}.`,
          `Or multiply (${l} × ${h}) × ${w} = ${l * h} × ${w} = ${vol} cubic ${unit}.`,
        ],
      };
    },
    (rng) => {
      const l = randInt(rng, 4, 8);
      const w = randInt(rng, 3, 6);
      const h = pick(rng, [2, 3, 4, 5, 6, 7, 8].filter((v) => v !== l && v !== w));
      const base = l * w;
      const vol = base * h;
      return {
        headline: `Missing Height (Volume ${vol} cu cm)`,
        stimulus: `A box has a volume of ${vol} cubic cm and a rectangular base of ${l} cm by ${w} cm. What is its height?`,
        visual: {
          kind: 'equation-card',
          expression: `(${l} × ${w}) × ? = ${vol}`,
          note: `Base area = ${base} sq cm`,
        },
        talkQuestions: [
          `How many cubes are in 1 layer (${l} × ${w})?`,
          `How many layers of ${base} make ${vol}?`,
        ],
        revealAnswer: `${h} cm`,
        revealStrategies: [
          `Divide volume by base area: ${vol} ÷ ${base} = ${h} cm.`,
          `Check with multiplication: ${l} × ${w} × ${h} = ${vol} cubic cm.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      let l = randInt(rng, 3, 8);
      let w = randInt(rng, 2, 6);
      let h = randInt(rng, 2, 6);
      while (l * w * h === l + w + h) {
        l += 1;
      }
      const sum = l + w + h;
      const vol = l * w * h;
      return {
        headline: `Volume Formula Check: ${l} × ${w} × ${h}`,
        stimulus: `${student} found the volume of ${withIndefiniteArticle(l)} ${l} × ${w} × ${h} prism and wrote "${sum} cubic units." Spot the mistake!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `Volume = ${sum} cubic units`,
          steps: [`Length = ${l}, Width = ${w}, Height = ${h}`, `${l} + ${w} + ${h} = ${sum}`],
        },
        talkQuestions: [
          'Do we add or multiply length, width, and height to count 3D unit cubes?',
          `How many cubes are in just the bottom layer (${l} × ${w})?`,
        ],
        revealAnswer: `${vol} cubic units (${student} added ${l} + ${w} + ${h} instead of multiplying ${l} × ${w} × ${h}).`,
        revealStrategies: [
          `Multiply all 3 dimensions: ${l} × ${w} × ${h} = ${vol} cubic units.`,
          `Think in layers: ${l * w} cubes in the base layer × ${h} layers = ${vol} cubic units.`,
        ],
      };
    },
    (rng) => {
      const l = randInt(rng, 3, 7);
      const w = randInt(rng, 2, 5);
      const h = randInt(rng, 2, 5);
      const vol = l * w * h;
      return {
        headline: `Unit Label Check: ${l} × ${w} × ${h} cm Box`,
        stimulus: `A student calculated ${l} × ${w} × ${h} and labeled the box's volume "${vol} square cm." What needs fixing?`,
        visual: { kind: 'prism-dims', l, w, h, unit: 'cm' },
        talkQuestions: [
          'Is the number correct, or is the measurement unit wrong?',
          'When do we use square units vs. cubic units?',
        ],
        revealAnswer: `${vol} CUBIC cm (not square cm) because volume measures 3D space.`,
        revealStrategies: [
          '2D area uses square units (cm²); 3D volume uses cubic units (cm³ or cubic cm).',
          `The prism holds ${vol} unit cubes (1 cm × 1 cm × 1 cm each).`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const l = randInt(rng, 2, 5);
      const w = randInt(rng, 2, 4);
      const h = randInt(rng, 2, 4);
      const v = l * w * h;
      return {
        headline: `Doubling Dimensions of ${withIndefiniteArticle(l)} ${l} × ${w} × ${h} Prism`,
        stimulus: `Look at what happens to volume when we double 1 side vs. all 3 sides of ${withIndefiniteArticle(l)} ${l} × ${w} × ${h} prism.`,
        visual: {
          kind: 'data-table',
          headers: ['Prism Dimensions', 'Change', 'Volume'],
          rows: [
            [`${l} × ${w} × ${h}`, 'Original', `${v} cu units`],
            [`${2 * l} × ${w} × ${h}`, 'Double length only', `${2 * v} cu units`],
            [`${2 * l} × ${2 * w} × ${2 * h}`, 'Double all 3 sides', '?'],
          ],
        },
        talkQuestions: [
          'Does doubling all 3 dimensions double the volume, or multiply it by something much bigger?',
          'What volume belongs in the ? cell?',
        ],
        revealAnswer: `${8 * v} cubic units; doubling all 3 sides makes the volume 8 times as large (2 × 2 × 2 = 8).`,
        revealStrategies: [
          `(${2 * l}) × (${2 * w}) × (${2 * h}) = 8 × (${l} × ${w} × ${h}) = ${8 * v} cubic units.`,
          `Doubling each dimension contributes a factor of 2, so total volume scales by 2³ = 8.`,
        ],
      };
    },
    (rng) => {
      const l1 = randInt(rng, 2, 5);
      const w1 = randInt(rng, 2, 4);
      const h1 = randInt(rng, 2, 4);
      const l2 = randInt(rng, 2, 5);
      const w2 = randInt(rng, 2, 4);
      const h2 = randInt(rng, 2, 4);
      const v1 = l1 * w1 * h1;
      const v2 = l2 * w2 * h2;
      return {
        headline: `Composite Figure: (${l1}×${w1}×${h1}) + (${l2}×${w2}×${h2})`,
        stimulus: `A composite figure joins ${withIndefiniteArticle(l1)} ${l1}×${w1}×${h1} prism and ${withIndefiniteArticle(l2)} ${l2}×${w2}×${h2} prism. Find the total volume.`,
        visual: {
          kind: 'equation-card',
          expression: `(${l1} × ${w1} × ${h1}) + (${l2} × ${w2} × ${h2}) = ?`,
          note: 'Prism A + Prism B = Total Volume',
        },
        talkQuestions: [
          'What is the volume of Prism A? What is the volume of Prism B?',
          'How do we combine two non-overlapping prisms?',
        ],
        revealAnswer: `${v1 + v2} cubic units`,
        revealStrategies: [
          `Prism A = ${v1}, Prism B = ${v2}, Total = ${v1} + ${v2} = ${v1 + v2} cubic units.`,
          'Find each prism’s volume separately, then add the two volumes.',
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const k = pick(rng, [3, 4, 5, 6, 7, 8] as const);
      const vol = 4 * k * k;
      const offVol = 4 * k * (k + 1);
      return {
        headline: `Four Prisms Around Volume ${vol}`,
        stimulus: `Compare these four rectangular prisms (${k}×${k}×4, 1×${k}×${4 * k}, 2×${k}×${2 * k}, and ${k}×${k + 1}×4). Which prism doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${k} × ${k} × 4`, sublabel: `Vol = ${vol}`, whyUnique: `Only prism with ${withIndefiniteArticle(k)} ${k} × ${k} square base.` },
          { label: 'B', display: `1 × ${k} × ${4 * k}`, sublabel: `Vol = ${vol}`, whyUnique: 'Only prism with a 1-unit edge.' },
          { label: 'C', display: `2 × ${k} × ${2 * k}`, sublabel: `Vol = ${vol}`, whyUnique: `Only prism with 3 distinct edge lengths equal to ${vol}.` },
          { label: 'D', display: `${k} × ${k + 1} × 4`, sublabel: `Vol = ${offVol}`, whyUnique: `Only prism whose volume is ${offVol} instead of ${vol}.` },
        ],
        talkQuestions: [
          `Which three prisms have a volume of ${vol} cubic units?`,
          'Which prism has a square base?',
        ],
        revealAnswer: 'Every prism A, B, C, or D stands out!',
        revealStrategies: [
          `A: Only ${k} × ${k} base.`,
          'B: Only 1-unit edge.',
          'C: Only prism with 3 different side lengths.',
          `D: Only prism with volume ${offVol}.`,
        ],
      };
    },
    (rng) => {
      const l = randInt(rng, 5, 8);
      const w = randInt(rng, 3, 4);
      const h = 2;
      const vol = l * w * h;
      const perim = 2 * (l + w);
      return {
        headline: `Volume vs. Base Perimeter (${l} × ${w} × ${h})`,
        stimulus: `Compare these four expressions for ${withIndefiniteArticle(l)} ${l} × ${w} × ${h} prism. Which expression doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${l} × ${w} × ${h}`, sublabel: '3 factors', whyUnique: `Only expression multiplying all 3 dimensions (volume = ${vol}).` },
          { label: 'B', display: `${l * w} × ${h}`, sublabel: 'Base × height', whyUnique: `Only expression using base area ${l * w} × height ${h}.` },
          { label: 'C', display: `(${l} × ${h}) × ${w}`, sublabel: 'Front × depth', whyUnique: `Only expression grouping the front face (${l} × ${h}) first.` },
          { label: 'D', display: `2 × (${l} + ${w})`, sublabel: 'Check meaning!', whyUnique: `Only expression computing base perimeter (${perim}) instead of volume.` },
        ],
        talkQuestions: [
          `Which three expressions equal the volume ${vol}?`,
          'What does expression D actually measure?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A: Only 3-factor product.',
          'B: Only B × h expression.',
          'C: Only front-face grouping.',
          `D: Only perimeter expression (${perim}).`,
        ],
      };
    },
  ],
};

const G5_U2_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const pairs = [
        { a: 2, b: 3 },
        { a: 2, b: 5 },
        { a: 3, b: 4 },
        { a: 3, b: 5 },
        { a: 3, b: 7 },
        { a: 4, b: 5 },
        { a: 4, b: 7 },
        { a: 5, b: 6 },
        { a: 5, b: 8 },
        { a: 7, b: 4 },
      ] as const;
      const p = pick(rng, pairs);
      const foods = [
        { plural: 'sandwiches', singular: 'sandwich' },
        { plural: 'pizzas', singular: 'pizza' },
        { plural: 'granola bars', singular: 'granola bar' },
        { plural: 'pies', singular: 'pie' },
      ] as const;
      const f = pick(rng, foods);
      return {
        headline: `Fair Share: ${p.a} ${f.plural} ÷ ${p.b} Friends`,
        stimulus: `${p.a} ${f.plural} are shared equally among ${p.b} friends. How much does each friend get?`,
        visual: {
          kind: 'equation-card',
          expression: `${p.a} ÷ ${p.b} = ?`,
          note: 'Write your answer as a fraction!',
        },
        talkQuestions: [
          `If 1 ${f.singular} is shared among ${p.b} friends, each gets 1/${p.b}. What if ${p.a} ${f.plural} are shared?`,
          `Is each share less than or greater than 1 whole ${f.singular}?`,
        ],
        revealAnswer: `${p.a}/${p.b} of ${articlePhrase(f.singular)}`,
        revealStrategies: [
          `Each whole splits into ${denWord(p.b)}, and ${p.a} wholes give ${p.a} × 1/${p.b} = ${p.a}/${p.b}.`,
          `Connect division directly to fractions: ${p.a} ÷ ${p.b} = ${p.a}/${p.b}.`,
        ],
      };
    },
    (rng) => {
      const w = randInt(rng, 2, 6);
      const d = pick(rng, [3, 4, 5, 6, 8] as const);
      let n = randInt(rng, 1, d - 1);
      while (gcd(n, d) !== 1) n += 1;
      const prodNum = w * n;
      const simp = simplifyFrac(prodNum, d);
      const simpStr = simp.den === 1 ? String(simp.num) : `${simp.num}/${simp.den}`;
      return {
        headline: `Whole × Fraction: ${w} × ${n}/${d}`,
        stimulus: `Multiply ${w} × ${n}/${d} mentally.`,
        visual: {
          kind: 'equation-card',
          expression: `${w} × ${n}/${d} = ?`,
          note: `${w} groups of ${n}/${d}`,
        },
        talkQuestions: [
          `How many ${denWord(d)} are in ${w} groups of ${n}/${d}?`,
          'Can the product also be written as a mixed number or simplified fraction?',
        ],
        revealAnswer: `${prodNum}/${d}${simpStr !== `${prodNum}/${d}` ? ` (${simpStr})` : ''}`,
        revealStrategies: [
          `Multiply whole × numerator: (${w} × ${n})/${d} = ${prodNum}/${d}.`,
          `Think of ${w} repeated jumps of ${n}/${d} along a number line.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const b = randInt(rng, 4, 9);
      const coprime: number[] = [];
      for (let v = 2; v < b; v += 1) {
        if (gcd(v, b) === 1) coprime.push(v);
      }
      const a = pick(rng, coprime);
      const food = pick(rng, ['cakes', 'loaves', 'melons', 'sub rolls'] as const);
      return {
        headline: `Division Order: ${a} Shared Among ${b}`,
        stimulus: `${student} shared ${a} ${food} equally among ${b} people and wrote "${b}/${a}." Spot the reversal!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `Each person gets ${b}/${a}.`,
          steps: [`${a} ${food}`, `${b} people`, `Wrote ${b}/${a}`],
        },
        talkQuestions: [
          `Does ${b}/${a} mean more than 1 whole? Can each person get more than 1 when sharing ${a} among ${b}?`,
          'Which number is the dividend (numerator) and which is the divisor (denominator)?',
        ],
        revealAnswer: `${a}/${b} (${a} ÷ ${b} puts the total ${a} on top, not ${b}).`,
        revealStrategies: [
          `Dividend ÷ Divisor = Dividend/Divisor → ${a}/${b}, which is less than 1 whole.`,
          `Each of the ${a} ${food} splits into ${denWord(b)}, giving ${a} pieces of size 1/${b}.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const w = randInt(rng, 2, 5);
      const d = pick(rng, [3, 4, 5, 6] as const);
      const n = randInt(rng, 1, d - 1);
      return {
        headline: `Whole × Fraction Trap: ${w} × ${n}/${d}`,
        stimulus: `${student} multiplied ${w} × ${n}/${d} by multiplying BOTH top and bottom by ${w}. Explain why that is wrong!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${w} × ${n}/${d} = ${w * n}/${w * d}`,
          steps: [`Top: ${w} × ${n} = ${w * n}`, `Bottom: ${w} × ${d} = ${w * d}`],
        },
        talkQuestions: [
          `Wait — what is ${w * n}/${w * d} equivalent to?`,
          `Should ${w} copies of ${n}/${d} equal ${n}/${d}, or ${w} times as much?`,
        ],
        revealAnswer: `${w * n}/${d} (multiplying top and bottom by ${w} just renames ${n}/${d} equivalently).`,
        revealStrategies: [
          `Multiply only the numerator by ${w}: (${w} × ${n})/${d} = ${w * n}/${d}.`,
          `Think of ${w} × ${n}/${d} as ${w} groups of ${pluralize(n, 'piece')} of size 1/${d}.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const b = pick(rng, [3, 4, 5, 6] as const);
      return {
        headline: `Fair-Share Table Among ${b} Friends`,
        stimulus: `Study how sharing 1, 2, 3, or 4 loaves among ${b} friends creates fractions. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Loaves Shared', 'Friends', 'Each Share'],
          rows: [
            ['1', String(b), `1/${b}`],
            ['2', String(b), `2/${b}`],
            ['3', String(b), `3/${b}`],
            ['4', String(b), '?'],
          ],
        },
        talkQuestions: [
          'How does the numerator relate to the number of loaves?',
          'Which row first gives a share equal to or greater than 1 whole?',
        ],
        revealAnswer: `4/${b}; the number shared is always the numerator and ${b} is the denominator.`,
        revealStrategies: [
          `4 loaves ÷ ${b} friends = 4/${b} loaf per friend.`,
          `Each additional loaf adds 1/${b} to every friend's share.`,
        ],
      };
    },
    (rng) => {
      const cases = [
        { w: 3, n: 1, d: 4 },
        { w: 4, n: 1, d: 3 },
        { w: 3, n: 2, d: 5 },
        { w: 2, n: 3, d: 4 },
      ] as const;
      const c = pick(rng, cases);
      return {
        headline: `Fraction Copies: ${c.w} × ${c.n}/${c.d}`,
        stimulus: `Look at how ${c.w} copies of ${c.n}/${c.d} fill the fraction bar. What do you notice and wonder?`,
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: `1 copy (${c.n}/${c.d})`, num: c.n, den: c.d, tone: 'amber' },
            { label: `${c.w} copies`, num: c.w * c.n, den: c.d, tone: 'teal' },
          ],
        },
        talkQuestions: [
          `How many ${denWord(c.d)} are shaded in the bottom bar?`,
          'Is the total less than, equal to, or greater than 1 whole?',
        ],
        revealAnswer: `${c.w * c.n}/${c.d} (${c.w} copies of ${pluralize(c.n, 'part')} out of ${c.d}).`,
        revealStrategies: [
          `Count ${c.w} groups of ${pluralize(c.n, 'part')} = ${c.w * c.n}/${c.d}.`,
          `Multiply ${c.w} × ${c.n}/${c.d} = (${c.w} × ${c.n})/${c.d} = ${c.w * c.n}/${c.d}.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const a = randInt(rng, 2, 4);
      const b = pick(rng, [5, 7] as const);
      return {
        headline: `Quotients & Fractions (${a} and ${b})`,
        stimulus: `Compare ${a} ÷ ${b}, ${a}/${b}, ${a * 2}/${b * 2}, and ${b}/${a}. Which card doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${a} ÷ ${b}`, sublabel: 'Division', whyUnique: `Only card written with a ÷ sign (equals ${a}/${b}).` },
          { label: 'B', display: `${a}/${b}`, sublabel: 'Fraction', whyUnique: 'Only value written directly as a simplified fraction.' },
          { label: 'C', display: `${a * 2}/${b * 2}`, sublabel: 'Equivalent', whyUnique: `Only equivalent fraction with denominator ${b * 2}.` },
          { label: 'D', display: `${b}/${a}`, sublabel: 'Check order!', whyUnique: `Only improper fraction greater than 1 (equals ${b} ÷ ${a}, not ${a} ÷ ${b}).` },
        ],
        talkQuestions: [
          `Which three cards all represent ${a} ÷ ${b}?`,
          'How does D differ in value from A, B, and C?',
        ],
        revealAnswer: 'Every card A, B, C, or D has a clear mathematical reason!',
        revealStrategies: [
          'A: Only ÷ expression.',
          'B: Only simplified fraction.',
          `C: Only denominator ${b * 2}.`,
          'D: Only value greater than 1.',
        ],
      };
    },
    (rng) => {
      const w = randInt(rng, 2, 5);
      const d = pick(rng, [3, 5, 7] as const);
      return {
        headline: `Whole × Fraction Cards (${w} and ${d})`,
        stimulus: `Compare ${w} × 1/${d}, 1 × ${w}/${d}, ${w}/${d}, and ${w} × ${d}. Which card doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${w} × 1/${d}`, sublabel: 'Repeated unit', whyUnique: `Only multiplication with unit fraction 1/${d}.` },
          { label: 'B', display: `1 × ${w}/${d}`, sublabel: 'Identity', whyUnique: 'Only expression multiplying by 1.' },
          { label: 'C', display: `${w}/${d}`, sublabel: 'Value', whyUnique: 'Only standalone fraction (no × sign).' },
          { label: 'D', display: `${w} × ${d}`, sublabel: 'Whole × whole', whyUnique: `Only whole-number product (${w * d} instead of ${w}/${d}).` },
        ],
        talkQuestions: [
          `Which three cards equal ${w}/${d}?`,
          'Why is card D so much larger than the others?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          `A: Only unit fraction × ${w}.`,
          'B: Only × 1 identity.',
          'C: Only standalone fraction.',
          `D: Only whole-number product (${w * d}).`,
        ],
      };
    },
  ],
};

const G5_U3_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const d1 = pick(rng, [2, 3, 4, 5] as const);
      const d2 = pick(rng, [2, 3, 4, 5] as const);
      let n1 = randInt(rng, 1, d1 - 1);
      let n2 = randInt(rng, 1, d2 - 1);
      while (gcd(n1, d1) !== 1) n1 = 1;
      while (gcd(n2, d2) !== 1) n2 = 1;
      const simp = simplifyFrac(n1 * n2, d1 * d2);
      const rawAns = `${n1 * n2}/${d1 * d2}`;
      const simpAns = `${simp.num}/${simp.den}`;
      return {
        headline: `Fraction Area: ${n1}/${d1} × ${n2}/${d2}`,
        stimulus: `Find the product ${n1}/${d1} × ${n2}/${d2} mentally.`,
        visual: {
          kind: 'equation-card',
          expression: `${n1}/${d1} × ${n2}/${d2} = ?`,
          note: 'Area of a rectangle with fractional sides!',
        },
        talkQuestions: [
          `Will the product be smaller or larger than ${n1}/${d1}? Why?`,
          'How do you find the numerator and denominator of the overlap?',
        ],
        revealAnswer: simpAns === rawAns ? rawAns : `${rawAns} (or ${simpAns})`,
        revealStrategies: [
          `Multiply numerators and denominators: (${n1} × ${n2})/(${d1} × ${d2}) = ${rawAns}.`,
          `Visualize a unit square split into ${d1} rows and ${d2} columns (${d1 * d2} total parts, ${n1 * n2} overlapping).`,
        ],
      };
    },
    (rng) => {
      const w = randInt(rng, 3, 9);
      const d = randInt(rng, 2, 6);
      const ans = w * d;
      return {
        headline: `How Many 1/${d}s Fit in ${w}?`,
        stimulus: `Solve ${w} ÷ 1/${d} mentally.`,
        visual: {
          kind: 'equation-card',
          expression: `${w} ÷ 1/${d} = ?`,
          note: `Think: how many 1/${d}-inch strips fit inside ${w} inches?`,
        },
        talkQuestions: [
          `How many 1/${d} pieces are in 1 whole?`,
          `So how many 1/${d} pieces are in ${w} wholes?`,
        ],
        revealAnswer: `${ans} pieces`,
        revealStrategies: [
          `Each whole holds ${d} pieces of size 1/${d}, so ${w} wholes hold ${w} × ${d} = ${ans} pieces.`,
          `Check with multiplication: ${ans} × 1/${d} = ${ans}/${d} = ${w}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const w = randInt(rng, 3, 8);
      const d = randInt(rng, 2, 6);
      const ans = w * d;
      return {
        headline: `Dividing by a Unit Fraction: ${w} ÷ 1/${d}`,
        stimulus: `${student} solved ${w} ÷ 1/${d} and wrote "1/${ans}." Explain why the answer should NOT shrink!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${w} ÷ 1/${d} = 1/${ans}`,
          steps: [`Multiplied ${w} × ${d} = ${ans}`, `Put it under 1 → 1/${ans}`],
        },
        talkQuestions: [
          `If you cut ${w} pizzas into 1/${d}-pizza slices, do you get 1/${ans} of a slice or ${ans} slices?`,
          `Why is dividing BY a small fraction different from dividing a fraction by ${w}?`,
        ],
        revealAnswer: `${ans} (each of the ${w} wholes holds ${d} pieces of size 1/${d}).`,
        revealStrategies: [
          `${w} ÷ 1/${d} asks how many 1/${d}s are in ${w}: ${w} × ${d} = ${ans}.`,
          `Dividing by a fraction < 1 produces a quotient larger than the starting whole number ${w}.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const w = randInt(rng, 2, 6);
      const d = randInt(rng, 2, 5);
      const prod = w * d;
      return {
        headline: `Unit Fraction ÷ Whole: 1/${d} ÷ ${w}`,
        stimulus: `${student} solved 1/${d} ÷ ${w} and wrote "${prod}." Spot the mistake!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `1/${d} ÷ ${w} = ${prod}`,
          steps: [`Saw ${d} and ${w}`, `Multiplied ${d} × ${w} = ${prod}`],
        },
        talkQuestions: [
          `If you share 1/${d} of a pan of brownies equally among ${w} friends, can each friend get ${prod} whole pans?`,
          'Should each share be smaller or larger than 1 whole?',
        ],
        revealAnswer: `1/${prod} (sharing 1/${d} among ${w} people makes each share smaller, not larger).`,
        revealStrategies: [
          `Splitting each 1/${d} piece into ${w} parts creates pieces of size 1/(${d} × ${w}) = 1/${prod}.`,
          `Check with multiplication: ${w} × 1/${prod} = ${w}/${prod} = 1/${d}.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const n = randInt(rng, 6, 15);
      const den = pick(rng, [3, 4, 5] as const);
      return {
        headline: `Scaling ${n} by Fractions Around 1`,
        stimulus: `Compare these three multiplication expressions scaling ${n} before computing. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Expression', 'Factor vs. 1', `Product vs. ${n}`],
          rows: [
            [`${n} × ${den - 1}/${den}`, '< 1', '?'],
            [`${n} × ${den}/${den}`, '= 1', String(n)],
            [`${n} × ${den + 1}/${den}`, '> 1', '?'],
          ],
        },
        talkQuestions: [
          `When does multiplying ${n} by a fraction make the product smaller than ${n}?`,
          'When does it keep the product equal or make it larger?',
        ],
        revealAnswer: `× ${den - 1}/${den} is less than ${n}; × ${den + 1}/${den} is greater than ${n}.`,
        revealStrategies: [
          'Scaling by < 1 shrinks; scaling by = 1 preserves; scaling by > 1 grows.',
          `Compare each fraction factor to ${den}/${den} = 1 without multiplying out.`,
        ],
      };
    },
    (rng) => {
      const w = randInt(rng, 3, 6);
      let d = randInt(rng, 2, 5);
      if (d === w) d = d === 5 ? 4 : d + 1;
      return {
        headline: `Compare ${w} ÷ 1/${d} vs. 1/${d} ÷ ${w}`,
        stimulus: `Notice how swapping ${w} and 1/${d} changes the division story completely!`,
        visual: {
          kind: 'equation-card',
          expression: `${w} ÷ 1/${d}   vs.   1/${d} ÷ ${w}`,
          note: 'Which is a big whole number, and which is a tiny fraction?',
        },
        talkQuestions: [
          'Which expression means "how many small pieces fit in wholes"?',
          'Which expression means "share one small piece among people"?',
        ],
        revealAnswer: `${w} ÷ 1/${d} = ${w * d} while 1/${d} ÷ ${w} = 1/${w * d}.`,
        revealStrategies: [
          `Whole ÷ unit fraction gives a whole number (${w * d}); unit fraction ÷ whole gives a smaller unit fraction (1/${w * d}).`,
          'Division is not commutative — the order of dividend and divisor determines the size of the answer.',
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const n = pick(rng, [8, 12, 16, 20] as const);
      return {
        headline: `Four Scaling Expressions Around ${n}`,
        stimulus: `Compare ${n} × 3/4, ${n} × 4/4, ${n} × 5/4, and ${n} ÷ 1/4. Which scaling card doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${n} × 3/4`, sublabel: 'Scale < 1', whyUnique: `Only product smaller than ${n} (factor < 1).` },
          { label: 'B', display: `${n} × 4/4`, sublabel: 'Scale = 1', whyUnique: `Only product equal to ${n} (factor = 1).` },
          { label: 'C', display: `${n} × 5/4`, sublabel: 'Scale > 1', whyUnique: `Only product greater than ${n} (factor > 1).` },
          { label: 'D', display: `${n} ÷ 1/4`, sublabel: 'Division', whyUnique: `Only division expression (equals ${n * 4}).` },
        ],
        talkQuestions: [
          'Which three cards use multiplication?',
          `Order all four cards relative to ${n}.`,
        ],
        revealAnswer: 'Every scaling card A, B, C, or D stands out!',
        revealStrategies: [
          `A: Only value < ${n}.`,
          `B: Only value = ${n}.`,
          `C: Only multiplication > ${n}.`,
          `D: Only division expression (${n * 4}).`,
        ],
      };
    },
    (rng) => {
      const w = randInt(rng, 3, 5);
      const d = randInt(rng, 3, 6);
      const prod = w * d;
      return {
        headline: `Four Fraction Operations (${w} and 1/${d})`,
        stimulus: `Compare these four expressions built from ${w} and 1/${d}. Which fraction operation doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${w} ÷ 1/${d}`, sublabel: 'Whole ÷ unit', whyUnique: `Only expression whose answer is a whole number greater than 1 (${prod}).` },
          { label: 'B', display: `1/${d} ÷ ${w}`, sublabel: 'Unit ÷ whole', whyUnique: `Only division expression whose answer is less than 1 (1/${prod}).` },
          { label: 'C', display: `2/${d} × 1/${w}`, sublabel: 'Fraction × fraction', whyUnique: `Only multiplication with a non-unit factor (2/${d}).` },
          { label: 'D', display: `${w}/${w} × 1/${d}`, sublabel: '× 1 whole', whyUnique: `Only expression equivalent to 1/${d}.` },
        ],
        talkQuestions: [
          'Which two cards use division? Which two use multiplication?',
          'Which card has the largest value?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          `A: Only value > 1 (${prod}).`,
          `B: Only division with value < 1 (1/${prod}).`,
          `C: Only product with 2/${d}.`,
          `D: Only value equal to 1/${d}.`,
        ],
      };
    },
  ],
};

const G5_U4_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const a = randInt(rng, 14, 48);
      const b = pick(rng, [19, 21, 29, 31, 49, 51, 99] as const);
      const near = b % 10 === 9 ? b + 1 : b - 1;
      const opSign = b % 10 === 9 ? '−' : '+';
      const prod = a * b;
      return {
        headline: `Friendly Factor: ${a} × ${b}`,
        stimulus: `Multiply ${a} × ${b} mentally by adjusting from ${near}.`,
        visual: {
          kind: 'equation-card',
          expression: `${a} × ${b} = ?`,
          note: `Use ${a} × ${near}, then ${opSign} ${a}!`,
        },
        talkQuestions: [
          `What is ${a} × ${near}?`,
          `Should you add or subtract one more group of ${a}?`,
        ],
        revealAnswer: formatCommaInt(prod),
        revealStrategies: [
          `Compute ${a} × ${near} = ${formatCommaInt(a * near)}, then ${b % 10 === 9 ? 'subtract' : 'add'} ${a} → ${formatCommaInt(prod)}.`,
          `Or split ${a} into tens and ones to multiply by ${b} → ${formatCommaInt(prod)}.`,
        ],
      };
    },
    (rng) => {
      const d = pick(rng, [12, 14, 15, 16, 18, 22, 24, 25] as const);
      const q = pick(rng, [21, 22, 23, 31, 32, 41, 42] as const);
      const tensQ = Math.floor(q / 10) * 10;
      const onesQ = q % 10;
      const dividend = d * q;
      return {
        headline: `Partial Quotients: ${formatCommaInt(dividend)} ÷ ${d}`,
        stimulus: `Divide ${formatCommaInt(dividend)} ÷ ${d} mentally using tens and ones groups.`,
        visual: {
          kind: 'equation-card',
          expression: `${formatCommaInt(dividend)} ÷ ${d} = ?`,
          note: `Try ${tensQ} × ${d} = ${d * tensQ} first!`,
        },
        talkQuestions: [
          `After subtracting ${tensQ} groups of ${d} (${d * tensQ}), how much is left?`,
          `How many more groups of ${d} fit into ${d * onesQ}?`,
        ],
        revealAnswer: `Quotient: ${q}`,
        revealStrategies: [
          `${d * tensQ} ÷ ${d} = ${tensQ} and ${d * onesQ} ÷ ${d} = ${onesQ} → ${q}.`,
          `Check with multiplication: ${q} × ${d} = ${formatCommaInt(dividend)}.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const a = randInt(rng, 24, 68);
      let b = randInt(rng, 13, 37);
      if (b % 10 === 0) b += 4;
      const onesB = b % 10;
      const tensDigitB = Math.floor(b / 10);
      const p1 = a * onesB;
      const p2NoZero = a * tensDigitB;
      const wrong = p1 + p2NoZero;
      return {
        headline: `Tens-Row Zero Check: ${a} × ${b}`,
        stimulus: `${student} used the standard algorithm for ${a} × ${b} and got ${formatCommaInt(wrong)}. Spot the missing placeholder!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${a} × ${b} = ${formatCommaInt(wrong)}`,
          steps: [
            `Ones row (${onesB} × ${a}) = ${p1}`,
            `Tens row (${tensDigitB} × ${a}) = ${p2NoZero}`,
            `Added ${p1} + ${p2NoZero} = ${formatCommaInt(wrong)}`,
          ],
        },
        talkQuestions: [
          `Does the ${tensDigitB} in ${b} mean ${tensDigitB === 1 ? '1 one' : `${tensDigitB} ones`} or ${tensDigitB * 10}?`,
          `Estimate ${a} × ${b} first — why is ${formatCommaInt(wrong)} way too small?`,
        ],
        revealAnswer: `${formatCommaInt(a * b)} (${student} forgot the tens-row 0 placeholder for ${tensDigitB * 10} × ${a} = ${formatCommaInt(a * tensDigitB * 10)}).`,
        revealStrategies: [
          `Add ${p1} + ${formatCommaInt(p2NoZero * 10)} = ${formatCommaInt(a * b)}.`,
          `Estimate ${a} × ${tensDigitB * 10} ≈ ${formatCommaInt(a * tensDigitB * 10)} to spot that ${formatCommaInt(wrong)} is far too small.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const d = randInt(rng, 14, 28);
      const q = randInt(rng, 12, 24);
      const r = d + 3;
      const dividend = d * (q + 1) + 3;
      return {
        headline: `Remainder Trap: ${dividend} ÷ ${d}`,
        stimulus: `${student} divided ${dividend} ÷ ${d} and stopped with "${q} R ${r}." Why isn't ${student} finished yet?`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${dividend} ÷ ${d} = ${q} R ${r}`,
          steps: [`Took ${q} groups of ${d} = ${q * d}`, `Leftover = ${dividend} − ${q * d} = ${r}`],
        },
        talkQuestions: [
          `Compare remainder ${r} to divisor ${d} — can another group of ${d} be subtracted?`,
          'What is the true quotient and remainder?',
        ],
        revealAnswer: `Quotient is ${q + 1} R 3 (remainder ${r} ≥ divisor ${d}, so 1 more group of ${d} fits).`,
        revealStrategies: [
          `Subtract one more ${d}: ${r} − ${d} = 3, raising quotient from ${q} to ${q + 1} R 3.`,
          `Always verify remainder < divisor (${r} < ${d} is false, whereas 3 < ${d} is true).`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const d = randInt(rng, 14, 32);
      return {
        headline: `Easy Multiples Table for ÷ ${d}`,
        stimulus: `Study this Easy Multiples reference chart for divisor ${d}. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Multiple', 'Equation', 'Product'],
          rows: [
            ['1×', `1 × ${d}`, String(d)],
            ['2×', `2 × ${d}`, String(2 * d)],
            ['5×', `5 × ${d}`, String(5 * d)],
            ['10×', `10 × ${d}`, String(10 * d)],
            ['20×', `20 × ${d}`, '?'],
          ],
        },
        talkQuestions: [
          'How does 10× help you find 5× and 20× in seconds?',
          `What belongs in the 20× row for ${d}?`,
        ],
        revealAnswer: `20 × ${d} = ${20 * d}; easy multiples build fast partial quotients.`,
        revealStrategies: [
          `Double the 10× row: 2 × ${10 * d} = ${20 * d}.`,
          `Knowing 1×, 2×, 5×, 10×, and 20× lets you subtract big chunks in box division.`,
        ],
      };
    },
    (rng) => {
      const a1 = randInt(rng, 2, 5);
      const a0 = randInt(rng, 2, 8);
      const b1 = randInt(rng, 1, 4);
      const b0 = randInt(rng, 2, 8);
      const a = a1 * 10 + a0;
      const b = b1 * 10 + b0;
      const box1 = a1 * 10 * b1 * 10;
      const box2 = a0 * b1 * 10;
      const box3 = a1 * 10 * b0;
      const box4 = a0 * b0;
      return {
        headline: `Four-Box Area Sum: ${a} × ${b}`,
        stimulus: `Notice how the 4 partial products add together to give ${a} × ${b}.`,
        visual: {
          kind: 'equation-card',
          expression: `${box1} + ${box2} + ${box3} + ${box4} = ?`,
          note: `Partial products of (${a1 * 10} + ${a0}) × (${b1 * 10} + ${b0})`,
        },
        talkQuestions: [
          'Which two boxes come from the tens row? Which two come from the ones row?',
          'How can you group the four numbers mentally to add them cleanly?',
        ],
        revealAnswer: formatCommaInt(a * b),
        revealStrategies: [
          `Combine (${box1} + ${box2}) + (${box3} + ${box4}) = ${box1 + box2} + ${box3 + box4} = ${formatCommaInt(a * b)}.`,
          `Or add columns first: (${box1} + ${box3}) + (${box2} + ${box4}) = ${box1 + box3} + ${box2 + box4} = ${formatCommaInt(a * b)}.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const t = pick(rng, [20, 30, 40] as const);
      const k = pick(rng, [20, 30, 40, 50].filter((v) => v !== t));
      const baseP = t * k;
      return {
        headline: `Four Products Near ${baseP}`,
        stimulus: `Compare ${t} × ${k}, ${t + 1} × ${k}, ${t} × ${k - 1}, and ${t + 2} × ${k + 2}. Which product expression doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${t} × ${k}`, sublabel: 'Round factors', whyUnique: 'Only product ending in two zeros (multiple of 100).' },
          { label: 'B', display: `${t + 1} × ${k}`, sublabel: 'Adjust 1st', whyUnique: `Only product equal to ${(t + 1) * k} (one more ${k} than ${baseP}).` },
          { label: 'C', display: `${t} × ${k - 1}`, sublabel: 'Adjust 2nd', whyUnique: `Only product less than ${baseP} (${t * (k - 1)}).` },
          { label: 'D', display: `${t + 2} × ${k + 2}`, sublabel: 'Adjust both', whyUnique: 'Only expression where BOTH factors increased by 2.' },
        ],
        talkQuestions: [
          `Compare every expression against ${baseP} without fully multiplying first!`,
          'Which expression has the largest product? Which has the smallest?',
        ],
        revealAnswer: 'Every card A, B, C, or D has a valid reason!',
        revealStrategies: [
          `A: Only multiple of 100 (${baseP}).`,
          `B: Only value ${(t + 1) * k}.`,
          `C: Only value below ${baseP}.`,
          'D: Only card adjusting both factors (+2 each).',
        ],
      };
    },
    (rng) => {
      const q = pick(rng, [24, 32, 36, 45] as const);
      return {
        headline: `Four Division Quotients Around ${q}`,
        stimulus: `Compare ${q * 12} ÷ 12, ${q * 24} ÷ 24, ${q * 6} ÷ 6, and ${q * 12 + 12} ÷ 12. Which division card doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${q * 12} ÷ 12`, sublabel: '÷ 12', whyUnique: 'Only expression dividing by 12 with quotient ' + q + '.' },
          { label: 'B', display: `${q * 24} ÷ 24`, sublabel: '÷ 24', whyUnique: 'Only expression dividing by 24.' },
          { label: 'C', display: `${q * 6} ÷ 6`, sublabel: '÷ 6', whyUnique: 'Only expression with a 1-digit divisor.' },
          { label: 'D', display: `${q * 12 + 12} ÷ 12`, sublabel: 'Check quotient!', whyUnique: `Only expression whose quotient is ${q + 1} instead of ${q}.` },
        ],
        talkQuestions: [
          `Which three expressions all have quotient ${q}?`,
          'How do A, B, and C show scaling both dividend and divisor by 2?',
        ],
        revealAnswer: 'Any of A, B, C, or D stands out clearly!',
        revealStrategies: [
          `A: Only exact division by 12 (quotient ${q}).`,
          'B: Only divisor 24.',
          'C: Only 1-digit divisor.',
          `D: Only quotient ${q + 1}.`,
        ],
      };
    },
  ],
};

const G5_U5_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const w1 = randInt(rng, 1, 5);
      const w2 = randInt(rng, 1, 4);
      const c = pick(rng, [25, 35, 45, 55, 65, 75, 15, 85] as const);
      const aH = w1 * 100 + c;
      const bH = w2 * 100 + (100 - c);
      const sumH = aH + bH;
      return {
        headline: `Compatible Decimals: ${formatHundredths(aH)} + ${formatHundredths(bH)}`,
        stimulus: `Add ${formatHundredths(aH)} + ${formatHundredths(bH)} mentally.`,
        visual: {
          kind: 'equation-card',
          expression: `${formatHundredths(aH)} + ${formatHundredths(bH)} = ?`,
          note: `Notice 0.${c} + 0.${100 - c < 10 ? `0${100 - c}` : 100 - c} makes 1 whole!`,
        },
        talkQuestions: [
          'What do the hundredths parts add up to?',
          'How does making a whole make decimal addition mental?',
        ],
        revealAnswer: `${w1 + w2 + 1} wholes`,
        revealStrategies: [
          `Combine hundredths to make 1 whole, then add wholes: ${w1} + ${w2} + 1 = ${formatHundredthsCompact(sumH)}.`,
          `Or add tenths and hundredths separately before regrouping 100 hundredths into 1 whole.`,
        ],
      };
    },
    (rng) => {
      const baseW = randInt(rng, 1, 4);
      const fracH = pick(rng, [24, 28, 35, 42, 56, 64, 75] as const);
      const startH = baseW * 100 + fracH;
      const midW = baseW + 1;
      const endW = baseW + 2;
      const endH = endW * 100;
      const diffH = endH - startH;
      return {
        headline: `Decimal Count-Up: ${endW}.00 − ${formatHundredths(startH)}`,
        stimulus: `Find ${endW}.00 − ${formatHundredths(startH)} mentally by counting up.`,
        visual: {
          kind: 'number-line',
          min: baseW,
          max: endW,
          stepLabel: `Count up from ${formatHundredths(startH)} to ${endW}.00`,
          markers: [
            { pos: startH / 100, label: formatHundredths(startH), highlight: true },
            { pos: midW, label: `${midW}.00` },
            { pos: endW, label: `${endW}.00`, highlight: true },
          ],
        },
        talkQuestions: [
          `How much do you add to ${formatHundredths(startH)} to reach ${midW}.00?`,
          `From ${midW}.00 to ${endW}.00 is 1.00 — what is the total distance?`,
        ],
        revealAnswer: formatHundredths(diffH),
        revealStrategies: [
          `Jump ${formatHundredths(100 - fracH)} to ${midW}.00, then + 1.00 to ${endW}.00 → ${formatHundredths(diffH)}.`,
          `Check by adding back: ${formatHundredths(startH)} + ${formatHundredths(diffH)} = ${endW}.00.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const w1 = randInt(rng, 2, 7);
      const t1 = randInt(rng, 1, 8);
      const d2 = randInt(rng, 1, 8);
      const d3 = randInt(rng, 1, 9);
      const aH = w1 * 100 + t1 * 10;
      const bH = d2 * 10 + d3;
      const wrongH = w1 * 10 + t1 + bH;
      const trueH = aH + bH;
      return {
        headline: `Align the Decimal Point: ${formatHundredthsCompact(aH)} + ${formatHundredths(bH)}`,
        stimulus: `${student} added ${formatHundredthsCompact(aH)} + ${formatHundredths(bH)} and got ${formatHundredths(wrongH)}. Spot the alignment error!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${formatHundredthsCompact(aH)} + ${formatHundredths(bH)} = ${formatHundredths(wrongH)}`,
          steps: [
            `Lined up the rightmost digits (${t1} above ${d3})`,
            `Added ${w1 * 10 + t1} hundredths + ${bH} hundredths = ${wrongH} hundredths`,
          ],
        },
        talkQuestions: [
          `Should the ${w1} in ${formatHundredthsCompact(aH)} line up with tenths or ones?`,
          'How does annexing a zero to make ' + formatHundredths(aH) + ' help prevent this mistake?',
        ],
        revealAnswer: `${formatHundredths(trueH)} (${student} lined up the right digits instead of the decimal points).`,
        revealStrategies: [
          `Align decimal points: ${formatHundredths(aH)} + ${formatHundredths(bH)} = ${formatHundredths(trueH)}.`,
          `Estimate first: ${w1}.${t1} + 0.${d2}${d3} must be slightly above ${w1}.${t1}, not smaller.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const w = randInt(rng, 2, 8);
      const t = randInt(rng, 1, 8);
      const lowSide = rng() < 0.5;
      const h = lowSide ? randInt(rng, 1, 3) : randInt(rng, 6, 8);
      const th = lowSide ? randInt(rng, 6, 9) : randInt(rng, 1, 3);
      const nTh = w * 1000 + t * 100 + h * 10 + th;
      const trueRounded = lowSide ? formatTenthsFromWholeAndTenth(w, t) : formatTenthsFromWholeAndTenth(w, t + 1);
      const wrongRounded = lowSide ? formatTenthsFromWholeAndTenth(w, t + 1) : formatTenthsFromWholeAndTenth(w, t);
      return {
        headline: `Round ${formatThousandths(nTh)} to Nearest Tenth`,
        stimulus: `${student} rounded ${formatThousandths(nTh)} to the nearest tenth and wrote ${wrongRounded} by looking at the last digit (${th}). Fix it!`,
        visual: {
          kind: 'number-line',
          min: (w * 10 + t) / 10,
          max: (w * 10 + t + 1) / 10,
          stepLabel: `Nearest tenth window around ${formatThousandths(nTh)}`,
          markers: [
            { pos: (w * 10 + t) / 10, label: formatTenthsFromWholeAndTenth(w, t) },
            { pos: nTh / 1000, label: formatThousandths(nTh), highlight: true },
            { pos: (w * 10 + t + 1) / 10, label: formatTenthsFromWholeAndTenth(w, t + 1) },
          ],
        },
        talkQuestions: [
          'When rounding to the nearest TENTH, which place digit decides up or down?',
          `Is ${formatThousandths(nTh)} closer to ${formatTenthsFromWholeAndTenth(w, t)} or ${formatTenthsFromWholeAndTenth(w, t + 1)}?`,
        ],
        revealAnswer: `${trueRounded} (look at the hundredths digit ${h}, not the thousandths digit ${th}).`,
        revealStrategies: [
          `Hundredths digit is ${h} (${h < 5 ? '< 5, round down' : '≥ 5, round up'}) → ${trueRounded}.`,
          `On the number line, ${formatThousandths(nTh)} is closer to ${trueRounded} than to ${wrongRounded}.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const a = randInt(rng, 2, 8);
      const b = randInt(rng, 1, 9);
      const c = randInt(rng, 1, 9);
      const baseStr = `${a}.${b}${c}`;
      const tenX = `${a}${b}.${c}`;
      const tenthX = `0.${a}${b}${c}`;
      return {
        headline: `×10 and 1/10 Place-Value Shifts of ${baseStr}`,
        stimulus: `Study this place-value shift table starting from ${baseStr}. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Operation', 'Expression', 'Result'],
          rows: [
            ['10 times as large', `${baseStr} × 10`, tenX],
            ['Original number', baseStr, baseStr],
            ['1/10 as large', `${baseStr} ÷ 10`, '?'],
          ],
        },
        talkQuestions: [
          'Which direction do the digits move on a place-value chart when multiplying by 10 vs. taking 1/10?',
          'What belongs in the bottom row?',
        ],
        revealAnswer: `${tenthX} (dividing by 10 shifts every digit one place to the right).`,
        revealStrategies: [
          `Shift digits 1 place right: ${baseStr} ÷ 10 = ${tenthX}.`,
          `Taking 1/10 of ${a} ones gives ${a} tenths (0.${a}).`,
        ],
      };
    },
    (rng) => {
      let h = randInt(rng, 18, 82);
      if (h % 10 === 0) h += 4;
      const comp = 100 - h;
      return {
        headline: `Make 1.00 From ${formatHundredths(h)}`,
        stimulus: `Look at ${formatHundredths(h)} on this hundredths grid. How much is left unshaded to make 1.00?`,
        visual: {
          kind: 'decimal-grid',
          shadedHundredths: h,
          mode: 'combine',
          caption: `${h} hundredths shaded out of 100`,
        },
        talkQuestions: [
          'How many full unshaded columns (tenths) do you see, plus extra squares?',
          'How can you check your complement using addition?',
        ],
        revealAnswer: `${formatHundredths(comp)} (${h} + ${comp} = 100 hundredths = 1 whole).`,
        revealStrategies: [
          `100 − ${h} = ${comp} hundredths = ${formatHundredths(comp)}.`,
          `Count up to the next tenth, then to 1.00 to verify ${formatHundredths(comp)}.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const d = pick(rng, [3, 4, 6, 7, 8] as const);
      return {
        headline: `Four Decimal Forms (${d} Tenths vs. ${d} Hundredths)`,
        stimulus: `Compare 0.${d}, 0.${d}0, 0.${d}00, and 0.0${d}. Which decimal card doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `0.${d}`, sublabel: 'Tenths', whyUnique: 'Only decimal written to the tenths place.' },
          { label: 'B', display: `0.${d}0`, sublabel: 'Hundredths', whyUnique: `Only decimal written to hundredths equal to 0.${d}.` },
          { label: 'C', display: `0.${d}00`, sublabel: 'Thousandths', whyUnique: `Only decimal written to thousandths equal to 0.${d}.` },
          { label: 'D', display: `0.0${d}`, sublabel: 'Check value!', whyUnique: `Only decimal equal to ${d} hundredths instead of ${d} tenths.` },
        ],
        talkQuestions: [
          `Which three decimals represent the exact same point on a number line?`,
          `How many times larger is 0.${d} than 0.0${d}?`,
        ],
        revealAnswer: 'Every decimal A, B, C, or D stands out clearly!',
        revealStrategies: [
          'A: Only tenths notation.',
          'B: Only hundredths notation equal to A.',
          'C: Only thousandths notation equal to A.',
          `D: Only value equal to 0.0${d}.`,
        ],
      };
    },
    (rng) => {
      const w = randInt(rng, 2, 7);
      const t = randInt(rng, 3, 7);
      return {
        headline: `Four Rounding Decimals Near ${w}.${t}`,
        stimulus: `Compare ${w}.${t}2, ${w}.${t - 1}5, ${w}.${t - 1}84, and ${w}.${t}6 when rounding to the nearest tenth. Which decimal doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `${w}.${t}2`, sublabel: '2 decimals', whyUnique: `Only number that rounds down to ${w}.${t}.` },
          { label: 'B', display: `${w}.${t - 1}5`, sublabel: 'Halfway', whyUnique: `Only number at an exact midpoint ending in 5 (rounds up to ${w}.${t}).` },
          { label: 'C', display: `${w}.${t - 1}84`, sublabel: '3 decimals', whyUnique: `Only 3-decimal-place number (thousandths, rounds up to ${w}.${t}).` },
          { label: 'D', display: `${w}.${t}6`, sublabel: 'Check round!', whyUnique: `Only number that rounds up to ${w}.${t + 1} instead of ${w}.${t}.` },
        ],
        talkQuestions: [
          `Which three numbers all round to ${w}.${t} (nearest tenth)?`,
          'Which number sits exactly halfway between two tenths?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          `A: Only number rounding down to ${w}.${t}.`,
          'B: Only exact midpoint ending in 5.',
          'C: Only thousandths-place number.',
          `D: Only number rounding to ${w}.${t + 1}.`,
        ],
      };
    },
  ],
};

const G5_U6_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const inputs = ['4.75', '0.62', '12.4', '3.08', '82.5', '0.45', '19.3'] as const;
      const input = pick(rng, inputs);
      const op = rng() < 0.5 ? 'mul' : 'div';
      const exp = randInt(rng, 1, 3);
      const sol = shiftByPowerOfTen(input, op, exp);
      const sym = op === 'mul' ? '×' : '÷';
      return {
        headline: `Power-of-10 Shift: ${input} ${sym} ${sol.powerSymbol}`,
        stimulus: `Solve ${input} ${sym} ${sol.powerSymbol} mentally.`,
        visual: {
          kind: 'equation-card',
          expression: `${input} ${sym} ${sol.powerSymbol} = ?`,
          note: `${sol.powerSymbol} = ${sol.powerValueStr}`,
        },
        talkQuestions: [
          `How many places do the digits shift for ${sol.powerSymbol}?`,
          `Which direction do the digits move when ${op === 'mul' ? 'multiplying' : 'dividing'}?`,
        ],
        revealAnswer: sol.result,
        revealStrategies: [
          sol.narration,
          `${sol.powerSymbol} = ${sol.powerValueStr}, so shift ${exp} place${exp === 1 ? '' : 's'} ${op === 'mul' ? 'left' : 'right'} to get ${sol.result}.`,
        ],
      };
    },
    (rng) => {
      const pairs = [
        { aN: 1, aD: 2, bN: 1, bD: 4, lcd: 4, sumN: 3 },
        { aN: 1, aD: 2, bN: 1, bD: 3, lcd: 6, sumN: 5 },
        { aN: 1, aD: 2, bN: 1, bD: 6, lcd: 6, sumN: 4 },
        { aN: 1, aD: 3, bN: 1, bD: 6, lcd: 6, sumN: 3 },
        { aN: 1, aD: 4, bN: 1, bD: 8, lcd: 8, sumN: 3 },
        { aN: 2, aD: 3, bN: 1, bD: 6, lcd: 6, sumN: 5 },
      ] as const;
      const p = pick(rng, pairs);
      const simp = simplifyFrac(p.sumN, p.lcd);
      const ans = `${simp.num}/${simp.den}`;
      return {
        headline: `Unlike Fractions: ${p.aN}/${p.aD} + ${p.bN}/${p.bD}`,
        stimulus: `Add ${p.aN}/${p.aD} + ${p.bN}/${p.bD} mentally using a common denominator.`,
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: `${p.aN}/${p.aD}`, num: p.aN, den: p.aD, tone: 'indigo' },
            { label: `${p.bN}/${p.bD}`, num: p.bN, den: p.bD, tone: 'amber' },
            { label: `?/${p.lcd} total`, num: p.sumN, den: p.lcd, tone: 'teal', hideCountBeforeReveal: true },
          ],
        },
        talkQuestions: [
          `What common denominator works for ${denWord(p.aD)} and ${denWord(p.bD)}?`,
          `How many ${denWord(p.lcd)} is ${p.aN}/${p.aD} equal to?`,
        ],
        revealAnswer: ans === `${p.sumN}/${p.lcd}` ? ans : `${p.sumN}/${p.lcd} (or ${ans})`,
        revealStrategies: [
          `Convert to ${denWord(p.lcd)}: ${(p.aN * p.lcd) / p.aD}/${p.lcd} + ${(p.bN * p.lcd) / p.bD}/${p.lcd} = ${p.sumN}/${p.lcd}.`,
          `Rename the larger-unit fraction so both bars use identical 1/${p.lcd} pieces.`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const base = pick(rng, ['3.5', '4.2', '6.8', '1.25', '7.4'] as const);
      const k = pick(rng, [2, 3, 4] as const);
      const info = getPowerOfTenInfo(k);
      const sol = shiftByPowerOfTen(base, 'mul', k);
      const wrongScaled = Number.parseInt(base.replace('.', ''), 10) * k;
      const decPlaces = (base.split('.')[1] ?? '').length;
      const wrongStr =
        decPlaces === 1
          ? `${Math.floor(wrongScaled)}0`.replace(/^(\d+)(\d)$/, '$1.$2')
          : `${wrongScaled}`;
      const wrongDisplay =
        decPlaces === 1
          ? String(Number.parseInt(base.replace('.', ''), 10) * k)
          : String((Number.parseInt(base.replace('.', ''), 10) * k) / 10);
      void wrongStr;
      return {
        headline: `Exponent Trap: ${base} × ${info.symbol}`,
        stimulus: `${student} evaluated ${base} × ${info.symbol} by multiplying ${base} × ${10 * k} = ${wrongDisplay}. Spot the exponent error!`,
        visual: {
          kind: 'student-work',
          studentName: student,
          claim: `${base} × ${info.symbol} = ${wrongDisplay}`,
          steps: [`Thought ${info.symbol} = 10 × ${k} = ${10 * k}`, `Computed ${base} × ${10 * k} = ${wrongDisplay}`],
        },
        talkQuestions: [
          `What does the exponent ${k} in ${info.symbol} actually mean?`,
          `How many times do we multiply 10 by itself?`,
        ],
        revealAnswer: `${sol.result} (${info.symbol} means ${info.expanded} = ${info.valueStr}, not 10 × ${k} = ${10 * k}).`,
        revealStrategies: [
          `Shift digits ${k} places left: ${base} × ${info.valueStr} = ${sol.result}.`,
          `An exponent tells how many factors of 10 to multiply together, not what to multiply 10 by.`,
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const aT = randInt(rng, 2, 8);
      const bT = randInt(rng, 2, 8);
      const prodH = aT * bT;
      const trueStr = formatHundredths(prodH);
      const wrongStr = prodH >= 10 ? `${Math.floor(prodH / 10)}.${prodH % 10}` : `0.${prodH}`;
      const finalWrong = prodH >= 10 ? wrongStr : `0.${prodH} (tenths)`;
      return {
        headline: `Tenths × Tenths: 0.${aT} × 0.${bT}`,
        stimulus: `${student} multiplied 0.${aT} × 0.${bT} and wrote "${finalWrong}." Use the 10×10 grid to fix the decimal place!`,
        visual: {
          kind: 'decimal-grid',
          shadedHundredths: prodH,
          mode: 'combine',
          caption: `0.${aT} × 0.${bT} covers ${prodH} out of 100 squares`,
        },
        talkQuestions: [
          `Look at the shaded squares: is ${prodH} out of 100 squares more or less than 1 whole?`,
          'What is tenths × tenths: tenths or hundredths?',
        ],
        revealAnswer: `${trueStr} (${prodH} hundredths, not tenths).`,
        revealStrategies: [
          `Tenths × tenths produces hundredths: 0.${aT} × 0.${bT} = ${prodH} hundredths = ${trueStr}.`,
          `Estimate: both factors are less than 1, so their product must be smaller than either factor (${trueStr} < 0.${aT}).`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const sets = [
        { base: 36, div: 4 },
        { base: 48, div: 6 },
        { base: 54, div: 9 },
        { base: 63, div: 9 },
        { base: 72, div: 8 },
        { base: 56, div: 7 },
      ] as const;
      const s = pick(rng, sets);
      const q = s.base / s.div;
      const row2Div = `${Math.floor(s.base / 10)}.${s.base % 10}`;
      const row3Div = `0.${s.base}`;
      const row2Q = `0.${q}`;
      const row3Q = `0.0${q}`;
      return {
        headline: `Scaled Decimal Division (÷ ${s.div})`,
        stimulus: `Look down this division pattern for ÷ ${s.div}. What do you notice and wonder?`,
        visual: {
          kind: 'data-table',
          headers: ['Expression', 'Dividend Shift', 'Quotient'],
          rows: [
            [`${s.base} ÷ ${s.div}`, 'Whole', String(q)],
            [`${row2Div} ÷ ${s.div}`, '÷ 10', row2Q],
            [`${row3Div} ÷ ${s.div}`, '÷ 100', '?'],
          ],
        },
        talkQuestions: [
          'What happens to the quotient each time the dividend is divided by 10?',
          'What quotient belongs in the ? cell?',
        ],
        revealAnswer: `${row3Q}; dividing the dividend by 10 divides the quotient by 10.`,
        revealStrategies: [
          `${s.base} hundredths ÷ ${s.div} = ${q} hundredths = ${row3Q}.`,
          `Check with multiplication: ${s.div} × ${row3Q} = ${row3Div}.`,
        ],
      };
    },
    (rng) => {
      const pairs = [
        { aN: 1, aD: 2, bN: 1, bD: 3, lcd: 6, sumN: 5, diffN: 1 },
        { aN: 1, aD: 3, bN: 1, bD: 4, lcd: 12, sumN: 7, diffN: 1 },
        { aN: 1, aD: 4, bN: 1, bD: 5, lcd: 20, sumN: 9, diffN: 1 },
        { aN: 2, aD: 3, bN: 1, bD: 4, lcd: 12, sumN: 11, diffN: 5 },
      ] as const;
      const p = pick(rng, pairs);
      return {
        headline: `Sum & Difference of ${p.aN}/${p.aD} and ${p.bN}/${p.bD}`,
        stimulus: `How can one common denominator solve BOTH ${p.aN}/${p.aD} + ${p.bN}/${p.bD} and ${p.aN}/${p.aD} − ${p.bN}/${p.bD}?`,
        visual: {
          kind: 'equation-card',
          expression: `${p.aN}/${p.aD} ± ${p.bN}/${p.bD}`,
          note: `Common denominator = ${p.lcd}`,
        },
        talkQuestions: [
          `What are both fractions when renamed as ${denWord(p.lcd)}?`,
          'Once renamed, how easy are the sum and difference?',
        ],
        revealAnswer: `Sum: ${p.sumN}/${p.lcd}; Difference: ${p.diffN}/${p.lcd}.`,
        revealStrategies: [
          `Rename to ${denWord(p.lcd)}, then add (${p.sumN}/${p.lcd}) and subtract (${p.diffN}/${p.lcd}).`,
          `Finding the common denominator ${p.lcd} once solves both operations.`,
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const k = pick(rng, [2, 3, 4, 5] as const);
      const info = getPowerOfTenInfo(k);
      const repeated = info.expanded;
      return {
        headline: `Four Forms Around ${info.symbol}`,
        stimulus: `Compare ${info.symbol}, ${info.valueStr}, ${repeated}, and 10 × ${k}. Which power-of-10 card doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: info.symbol, sublabel: 'Exponent', whyUnique: 'Only card written in exponent form.' },
          { label: 'B', display: info.valueStr, sublabel: 'Standard', whyUnique: 'Only card written in standard form.' },
          { label: 'C', display: repeated, sublabel: 'Expanded', whyUnique: 'Only card written as repeated multiplication of 10s.' },
          { label: 'D', display: `10 × ${k}`, sublabel: 'Check value!', whyUnique: `Only card equal to ${10 * k} instead of ${info.valueStr}.` },
        ],
        talkQuestions: [
          `Which three cards equal ${info.valueStr}?`,
          `Why is 10 × ${k} NOT equal to ${info.symbol}?`,
        ],
        revealAnswer: 'Every card A, B, C, or D stands out clearly!',
        revealStrategies: [
          'A: Only exponent form.',
          'B: Only standard form.',
          'C: Only expanded product of 10s.',
          `D: Only value equal to ${10 * k}.`,
        ],
      };
    },
    (rng) => {
      const sets = [
        { frac: '1/4', dec: '0.25', frac100: '25/100', trap: '0.4' },
        { frac: '1/2', dec: '0.5', frac100: '50/100', trap: '0.2' },
        { frac: '3/4', dec: '0.75', frac100: '75/100', trap: '0.34' },
        { frac: '1/5', dec: '0.2', frac100: '20/100', trap: '0.15' },
        { frac: '2/5', dec: '0.4', frac100: '40/100', trap: '0.25' },
        { frac: '3/5', dec: '0.6', frac100: '60/100', trap: '0.35' },
        { frac: '4/5', dec: '0.8', frac100: '80/100', trap: '0.45' },
        { frac: '3/10', dec: '0.3', frac100: '30/100', trap: '0.03' },
        { frac: '7/10', dec: '0.7', frac100: '70/100', trap: '0.07' },
      ] as const;
      const s = pick(rng, sets);
      return {
        headline: `Four Fraction & Decimal Cards (${s.frac})`,
        stimulus: `Compare ${s.frac}, ${s.dec}, ${s.frac100}, and ${s.trap}. Which card doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: s.frac, sublabel: 'Simplified', whyUnique: 'Only value written as a simplified fraction.' },
          { label: 'B', display: s.dec, sublabel: 'Decimal', whyUnique: `Only decimal equivalent to ${s.frac}.` },
          { label: 'C', display: s.frac100, sublabel: 'Over 100', whyUnique: 'Only fraction written with denominator 100.' },
          { label: 'D', display: s.trap, sublabel: 'Check value!', whyUnique: `Only value NOT equal to ${s.frac}.` },
        ],
        talkQuestions: [
          `Which three cards all represent the exact same value (${s.frac})?`,
          `Why is ${s.trap} a common mistake for ${s.frac}?`,
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A: Only simplified fraction.',
          `B: Only decimal equal to ${s.frac}.`,
          'C: Only denominator-100 fraction.',
          `D: Only non-equivalent value (${s.trap}).`,
        ],
      };
    },
  ],
};

const G5_U7_TEMPLATES: Record<WarmUpRoutine, readonly PromptTemplateFn[]> = {
  'mental-math': [
    (rng) => {
      const isHoriz = rng() < 0.5;
      const c = randInt(rng, 2, 8);
      const p1 = randInt(rng, 1, 4);
      const p2 = randInt(rng, p1 + 3, 9);
      const ptA = isHoriz ? { x: p1, y: c } : { x: c, y: p1 };
      const ptB = isHoriz ? { x: p2, y: c } : { x: c, y: p2 };
      const dist = p2 - p1;
      return {
        headline: `Grid Distance: (${ptA.x}, ${ptA.y}) to (${ptB.x}, ${ptB.y})`,
        stimulus: `How many units apart are A(${ptA.x}, ${ptA.y}) and B(${ptB.x}, ${ptB.y}) on this coordinate grid?`,
        visual: {
          kind: 'coordinate-mini',
          points: [
            { x: ptA.x, y: ptA.y, label: `A(${ptA.x},${ptA.y})` },
            { x: ptB.x, y: ptB.y, label: `B(${ptB.x},${ptB.y})` },
          ],
        },
        talkQuestions: [
          'Which coordinate stays the same for both points, and which changes?',
          'How does subtracting the changing coordinates give the exact grid distance?',
        ],
        revealAnswer: `${dist} units`,
        revealStrategies: [
          `${isHoriz ? 'Horizontal' : 'Vertical'} distance: ${p2} − ${p1} = ${dist} units.`,
          `Count grid steps along the ${isHoriz ? 'x-axis' : 'y-axis'} from ${p1} to ${p2}: ${dist} steps.`,
        ],
      };
    },
    (rng) => {
      const stepX = pick(rng, [1, 2, 3] as const);
      const stepY = pick(rng, ([1, 2, 3] as const).filter((s) => s !== stepX));
      const x3 = stepX * 3;
      const y3 = stepY * 3;
      return {
        headline: `Two-Rule Pattern: +${stepX} and +${stepY}`,
        stimulus: `Rule X starts at 0 and adds ${stepX}. Rule Y starts at 0 and adds ${stepY}. What is the 3rd nonzero ordered pair (Step 3)?`,
        visual: {
          kind: 'equation-card',
          expression: `(0,0), (${stepX},${stepY}), (${2 * stepX},${2 * stepY}), ?`,
          note: `Add +${stepX} to x and +${stepY} to y`,
        },
        talkQuestions: [
          `What is ${2 * stepX} + ${stepX}? What is ${2 * stepY} + ${stepY}?`,
          'How does each y-coordinate compare to its x-coordinate?',
        ],
        revealAnswer: `(${x3}, ${y3})`,
        revealStrategies: [
          `Add +${stepX} to ${2 * stepX} → ${x3}; add +${stepY} to ${2 * stepY} → ${y3} → (${x3}, ${y3}).`,
          `Or multiply Step 3 directly by each rule: (3 × ${stepX}, 3 × ${stepY}) = (${x3}, ${y3}).`,
        ],
      };
    },
  ],
  'find-error': [
    (rng) => {
      const student = pick(rng, STUDENTS);
      const x = randInt(rng, 1, 4);
      const y = randInt(rng, 6, 9);
      return {
        headline: `Ordered Pair Swap: Target (${x}, ${y})`,
        stimulus: `${student} tried to plot (${x}, ${y}) and placed the point shown on the grid. What went wrong?`,
        visual: {
          kind: 'coordinate-mini',
          points: [{ x: y, y: x, label: `Plotted (${y},${x})` }],
        },
        talkQuestions: [
          `Did ${student} move ${x} along the x-axis or ${y} along the x-axis?`,
          'Which direction do we move first in (x, y)?',
        ],
        revealAnswer: `Move ${x} right (x-axis) then ${y} up (y-axis) — ${student} plotted (${y}, ${x}) instead of (${x}, ${y}).`,
        revealStrategies: [
          `In (x, y), x goes across right (${x}) first, then y goes up (${y}).`,
          'Think: walk across the hallway first (x), then ride the elevator up (y).',
        ],
      };
    },
    (rng) => {
      const student = pick(rng, STUDENTS);
      const x0 = randInt(rng, 1, 3);
      const y0 = randInt(rng, 1, 3);
      const w = randInt(rng, 3, 6);
      let h = randInt(rng, 3, 6);
      if (h === w) h = w === 6 ? 4 : w + 1;
      const wrongX = x0 + 1;
      const trueY = y0 + h;
      return {
        headline: `Missing Corner of ${withIndefiniteArticle(w)} ${w} × ${h} Rectangle`,
        stimulus: `Three corners of a rectangle are (${x0}, ${y0}), (${x0 + w}, ${y0}), and (${x0 + w}, ${trueY}). ${student} guessed (${wrongX}, ${trueY}). Fix it!`,
        visual: {
          kind: 'coordinate-mini',
          points: [
            { x: x0, y: y0, label: `(${x0},${y0})` },
            { x: x0 + w, y: y0, label: `(${x0 + w},${y0})` },
            { x: x0 + w, y: trueY, label: `(${x0 + w},${trueY})` },
          ],
        },
        talkQuestions: [
          `What x-coordinate lines up vertically above (${x0}, ${y0})?`,
          `What y-coordinate lines up horizontally across from (${x0 + w}, ${trueY})?`,
        ],
        revealAnswer: `(${x0}, ${trueY}), not (${wrongX}, ${trueY}).`,
        revealStrategies: [
          `Match x = ${x0} with (${x0}, ${y0}) and y = ${trueY} with (${x0 + w}, ${trueY}) → (${x0}, ${trueY}).`,
          `Opposite sides of a rectangle have equal lengths and parallel alignments.`,
        ],
      };
    },
  ],
  'notice-wonder': [
    (rng) => {
      const specs = [
        { stepX: 1, mult: 2, lastStep: 3 },
        { stepX: 1, mult: 3, lastStep: 3 },
        { stepX: 2, mult: 2, lastStep: 2 },
        { stepX: 1, mult: 4, lastStep: 2 },
        { stepX: 1, mult: 5, lastStep: 2 },
      ] as const;
      const sp = pick(rng, specs);
      const stepX = sp.stepX;
      const mult = sp.mult;
      const stepY = stepX * mult;
      const rows: string[][] = [['Start', '0', '0', '(0, 0)']];
      for (let k = 1; k < sp.lastStep; k += 1) {
        rows.push([`Step ${k}`, String(k * stepX), String(k * stepY), `(${k * stepX}, ${k * stepY})`]);
      }
      const lastX = sp.lastStep * stepX;
      const lastY = sp.lastStep * stepY;
      rows.push([`Step ${sp.lastStep}`, String(lastX), '?', `(${lastX}, ?)`]);
      return {
        headline: `Rule A (+${stepX}) and Rule B (+${stepY}) Table`,
        stimulus: `Study this table of Rule A (add ${stepX}) and Rule B (add ${stepY}), both starting at 0.`,
        visual: {
          kind: 'data-table',
          headers: ['Step', 'Rule A (x)', 'Rule B (y)', 'Ordered Pair'],
          rows,
        },
        talkQuestions: [
          'How many times as large as x is y in every row?',
          'If you plot these pairs on a coordinate grid, what shape will they lie on?',
        ],
        revealAnswer: `Step ${sp.lastStep} is (${lastX}, ${lastY}); y is always ${mult} × x, forming a straight line.`,
        revealStrategies: [
          `Rule B adds ${stepY}: ${(sp.lastStep - 1) * stepY} + ${stepY} = ${lastY} (and ${mult} × ${lastX} = ${lastY}).`,
          'Constant ratio between x and y keeps every point on a straight ray from (0, 0).',
        ],
      };
    },
    (rng) => {
      const xL = randInt(rng, 1, 3);
      const w = pick(rng, [4, 6] as const);
      const yB = randInt(rng, 1, 3);
      const h = randInt(rng, 4, 6);
      const xMid = xL + w / 2;
      return {
        headline: `Triangle With Base ${w} on the Grid`,
        stimulus: `Look at the three plotted vertices A(${xL}, ${yB}), B(${xL + w}, ${yB}), and C(${xMid}, ${yB + h}). What do you notice and wonder?`,
        visual: {
          kind: 'coordinate-mini',
          points: [
            { x: xL, y: yB, label: `A(${xL},${yB})` },
            { x: xL + w, y: yB, label: `B(${xL + w},${yB})` },
            { x: xMid, y: yB + h, label: `C(${xMid},${yB + h})` },
          ],
        },
        talkQuestions: [
          'How long is the horizontal bottom side AB?',
          `Where does x = ${xMid} sit between x = ${xL} and x = ${xL + w}?`,
        ],
        revealAnswer: `Base AB is ${w} units long, and C(${xMid}, ${yB + h}) sits right above the midpoint x = ${xMid}.`,
        revealStrategies: [
          `${xL + w} − ${xL} = ${w} units; midpoint x = (${xL} + ${xL + w}) ÷ 2 = ${xMid}.`,
          'Because C is centered above AB, sides AC and BC have equal length.',
        ],
      };
    },
  ],
  wodb: [
    (rng) => {
      const a = randInt(rng, 2, 8);
      const b = randInt(rng, 2, 4);
      const dx = b + 1;
      const dy = 2 * dx <= 10 ? 2 * dx : dx + 2;
      return {
        headline: `Four Ordered Pairs Around Axes & (${b}, ${b})`,
        stimulus: `Compare the ordered pairs (0, ${a}), (${a}, 0), (${b}, ${b}), and (${dx}, ${dy}). Which ordered pair doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: `(0, ${a})`, sublabel: 'y-axis', whyUnique: 'Only point sitting on the vertical y-axis (x = 0).' },
          { label: 'B', display: `(${a}, 0)`, sublabel: 'x-axis', whyUnique: 'Only point sitting on the horizontal x-axis (y = 0).' },
          { label: 'C', display: `(${b}, ${b})`, sublabel: 'Equal x & y', whyUnique: 'Only point where x equals y.' },
          { label: 'D', display: `(${dx}, ${dy})`, sublabel: 'Distinct', whyUnique: 'Only point with two distinct nonzero coordinates.' },
        ],
        talkQuestions: [
          'Which two points lie directly on an axis?',
          'Which points have two nonzero coordinates?',
        ],
        revealAnswer: 'Every point A, B, C, or D has a valid reason!',
        revealStrategies: [
          'A: Only point on the y-axis.',
          'B: Only point on the x-axis.',
          'C: Only point with x = y.',
          'D: Only point with two distinct nonzero coordinates.',
        ],
      };
    },
    (rng) => {
      const aSpec = pick(rng, [
        {
          disp: '(1, 3), (2, 6), (3, 9)',
          sub: 'y = 3x',
          unique: 'Only multiplicative pattern where y is triple x (y = 3x).',
          strat: 'A: Only multiplicative pattern ×3 (y = 3x).',
        },
        {
          disp: '(3, 1), (6, 2), (9, 3)',
          sub: 'x = 3y',
          unique: 'Only multiplicative pattern where x is triple y (x = 3y).',
          strat: 'A: Only multiplicative pattern where x = 3y.',
        },
      ] as const);
      const bDisp = pick(rng, ['(2, 4), (3, 6), (4, 8)', '(2, 4), (4, 8), (5, 10)'] as const);
      const addK = pick(rng, [2, 3, 4, 5, 6] as const);
      const dStep = pick(rng, [1, 2, 3] as const);
      return {
        headline: `Four Coordinate Patterns (${aSpec.sub} & +${addK})`,
        stimulus: `Compare these four coordinate patterns (${aSpec.sub}, y = 2x, y = x + ${addK}, and y = x). Which pattern doesn’t belong?`,
        wodbItems: [
          { label: 'A', display: aSpec.disp, sublabel: aSpec.sub, whyUnique: aSpec.unique },
          {
            label: 'B',
            display: bDisp,
            sublabel: 'y = 2x',
            whyUnique: 'Only multiplicative pattern where y is double x (y = 2x).',
          },
          {
            label: 'C',
            display: `(1, ${1 + addK}), (2, ${2 + addK}), (3, ${3 + addK})`,
            sublabel: `y = x + ${addK}`,
            whyUnique: `Only additive pattern (y = x + ${addK}).`,
          },
          {
            label: 'D',
            display: `(0, 0), (${dStep}, ${dStep}), (${2 * dStep}, ${2 * dStep})`,
            sublabel: 'y = x',
            whyUnique: 'Only pattern starting at the origin (0, 0) with x = y.',
          },
        ],
        talkQuestions: [
          'Test the rule connecting x to y in each pattern!',
          `Which card adds ${addK} to x instead of multiplying x?`,
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          aSpec.strat,
          'B: Only multiplicative pattern ×2 (y = 2x).',
          `C: Only additive rule (x + ${addK}).`,
          'D: Only pattern starting at (0, 0) with x = y.',
        ],
      };
    },
  ],
};

// ============================================================================
// REGISTRY & INVARIANT GUARDRAILS

export const G5_TEMPLATES_BY_UNIT: Record<`5-${WarmUpUnitNumber}`, Record<WarmUpRoutine, readonly PromptTemplateFn[]>> = {
  '5-1': G5_U1_TEMPLATES,
  '5-2': G5_U2_TEMPLATES,
  '5-3': G5_U3_TEMPLATES,
  '5-4': G5_U4_TEMPLATES,
  '5-5': G5_U5_TEMPLATES,
  '5-6': G5_U6_TEMPLATES,
  '5-7': G5_U7_TEMPLATES,
};
