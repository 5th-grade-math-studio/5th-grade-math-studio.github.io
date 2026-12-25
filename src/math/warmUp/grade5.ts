import { buildPrompts, type WarmUpPrompt } from './types.ts';

export const G5_WARM_UP_PROMPTS: readonly WarmUpPrompt[] = [
  ...buildPrompts(5, 1, '5.MD.C.3–5', 'Volume', {
    'mental-math': [
      {
        headline: 'Layer-by-Layer Prism Volume',
        stimulus: 'A rectangular box has a base of 6 cm by 4 cm and a height of 5 cm. Find its volume mentally.',
        visual: { kind: 'prism-dims', l: 6, w: 4, h: 5, unit: 'cm' },
        talkQuestions: [
          'How many unit cubes fill 1 bottom layer (B = l × w)?',
          'Which order of multiplying 6 × 4 × 5 is easiest in your head?',
        ],
        revealAnswer: '120 cubic cm',
        revealStrategies: [
          'Base layer = 6 × 4 = 24 cubes; 5 layers × 24 = 120 cubic cm.',
          'Associative trick: (4 × 5) × 6 = 20 × 6 = 120 cubic cm!',
        ],
      },
      {
        headline: 'Find Missing Height From Volume',
        stimulus: 'A planter box has a base area of 28 square inches and a total volume of 140 cubic inches. What is its height?',
        visual: { kind: 'equation-card', expression: '28 × h = 140', note: 'Volume = Base Area × height' },
        talkQuestions: [
          'If h = 10 gives 280 cubic inches, how does that help you find 140?',
          'What is half of 280?',
        ],
        revealAnswer: '5 inches',
        revealStrategies: [
          '28 × 10 = 280; half of 280 is 140, so h = half of 10 = 5 inches.',
          'Check: 28 × 5 = (20 × 5) + (8 × 5) = 100 + 40 = 140.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Adding Dimensions Instead of Multiplying',
        stimulus: 'Carlos found the volume of a 4 in. × 3 in. × 5 in. box and wrote 12 cubic inches. What went wrong?',
        visual: {
          kind: 'student-work',
          studentName: 'Carlos',
          claim: 'Volume = 12 cubic inches',
          steps: ['Length = 4 in.', 'Width = 3 in.', 'Height = 5 in.', '4 + 3 + 5 = 12'],
        },
        talkQuestions: [
          'How many unit cubes are in JUST the bottom 4 × 3 layer?',
          'Why do we multiply l × w × h instead of adding?',
        ],
        revealAnswer: '60 cubic inches (Carlos added 4 + 3 + 5 instead of multiplying 4 × 3 × 5).',
        revealStrategies: [
          'Bottom layer has 4 × 3 = 12 cubes; 5 layers of 12 = 60 cubic inches.',
          'Notice 12 cubes only fills 1 layer, not all 5 layers.',
        ],
      },
      {
        headline: 'Wrong Unit Label for Volume',
        stimulus: 'A cube prism measures 3 m × 2 m × 5 m. Elena wrote: "Volume = 30 square meters." Spot the precision error.',
        visual: {
          kind: 'prism-dims',
          l: 3,
          w: 2,
          h: 5,
          unit: 'm',
        },
        talkQuestions: [
          'Is the number 30 correct for 3 × 2 × 5?',
          'Do we measure 3D space with flat square units or 3D cubic units?',
        ],
        revealAnswer: '30 CUBIC meters (m³), not square meters (m²).',
        revealStrategies: [
          '3 × 2 × 5 = 30 is correct numerically, but volume counts 3D cubes → cubic meters.',
          'Square units measure flat 2D area; cubic units measure 3D volume.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Doubling Dimensions of a Prism',
        stimulus: 'Compare what happens to volume when you double ONE side vs. ALL THREE sides of a 2 × 3 × 4 prism.',
        visual: {
          kind: 'data-table',
          headers: ['Prism Dimensions', 'Change Applied', 'Volume'],
          rows: [
            ['2 × 3 × 4', 'Original', '24 cubic units'],
            ['4 × 3 × 4', 'Doubled length only', '48 cubic units'],
            ['4 × 6 × 8', 'Doubled all 3 sides', '?'],
          ],
        },
        talkQuestions: [
          'When only the length doubled, the volume doubled from 24 to 48. Does doubling all 3 sides just double volume?',
          'Predict the volume of 4 × 6 × 8 before multiplying!',
        ],
        revealAnswer: '192 cubic units (8 times as large: 2 × 2 × 2 = 8 × 24 = 192).',
        revealStrategies: [
          '4 × 6 = 24, and 24 × 8 = 192 cubic units.',
          'Doubling all 3 dimensions multiplies volume by 2 × 2 × 2 = 8.',
        ],
      },
      {
        headline: 'Composite Prism Split',
        stimulus: 'A step-shaped figure is built from a 5 × 2 × 3 prism plus a 2 × 2 × 4 prism sitting beside it.',
        visual: { kind: 'equation-card', expression: '(5 × 2 × 3) + (2 × 2 × 4)', note: 'Composite figure = Prism A + Prism B' },
        talkQuestions: [
          'What is the volume of Prism A alone? What about Prism B?',
          'Why can you add their volumes if they do not overlap?',
        ],
        revealAnswer: '46 cubic units (30 + 16 = 46).',
        revealStrategies: [
          'Prism A: 5 × 2 × 3 = 30. Prism B: 2 × 2 × 4 = 16.',
          'Total volume: 30 + 16 = 46 cubic units.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Rectangular Prisms',
        stimulus: 'Which prism doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '3 × 4 × 2', sublabel: '24 cubic units', whyUnique: 'Only prism with height 2 (and base area 12).' },
          { label: 'B', display: '6 × 2 × 2', sublabel: '24 cubic units', whyUnique: 'Only prism with two identical dimensions (2 × 2).' },
          { label: 'C', display: '8 × 3 × 1', sublabel: '24 cubic units', whyUnique: 'Only 1-layer prism (height = 1).' },
          { label: 'D', display: '3 × 3 × 3', sublabel: '27 cubic units', whyUnique: 'Only cube and only volume ≠ 24 (27 cubic units).' },
        ],
        talkQuestions: [
          'Which three prisms have the exact same volume?',
          'Which prism is a perfect cube?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A: Only prism with three distinct dimensions all > 1 (2, 3, 4).',
          'B: Only non-cube prism with two equal dimensions (2 and 2).',
          'C: Only single-layer prism (height 1).',
          'D: Only cube and only volume = 27 instead of 24.',
        ],
      },
      {
        headline: 'Four Volume Formulas & Labels',
        stimulus: 'Which card doesn’t belong?',
        wodbItems: [
          { label: 'A', display: 'l × w × h', sublabel: '3 dimensions', whyUnique: 'Only expression multiplying 3 separate dimensions.' },
          { label: 'B', display: 'B × h', sublabel: 'Base area × height', whyUnique: 'Only formula using Base area (B).' },
          { label: 'C', display: '12 layers of 15', sublabel: 'Layer description', whyUnique: 'Only card written with concrete numbers (180).' },
          { label: 'D', display: '2 × (l + w)', sublabel: 'Perimeter formula', whyUnique: 'Only formula for 2D perimeter, NOT 3D volume!' },
        ],
        talkQuestions: [
          'Which three cards describe how to find 3D volume?',
          'What does D actually measure?',
        ],
        revealAnswer: 'Any of A, B, C, or D has a valid reason!',
        revealStrategies: [
          'A: Only formula explicitly showing length, width, and height.',
          'B: Only formula grouping l × w into Base area B.',
          'C: Only specific numerical example (volume = 180).',
          'D: Only 2D perimeter formula instead of 3D volume.',
        ],
      },
    ],
  }),

  ...buildPrompts(5, 2, '5.NF.B.3–4', 'Fractions as Quotients & Multiplication', {
    'mental-math': [
      {
        headline: 'Fair-Share Sandwiches',
        stimulus: 'Five friends share 3 submarine sandwiches equally. What fraction of a sandwich does each friend get?',
        visual: { kind: 'equation-card', expression: '3 ÷ 5 = ?', note: 'Think: dividend ÷ divisor = a/b' },
        talkQuestions: [
          'Does each friend get more or less than 1 whole sandwich?',
          'If each sandwich is cut into 5 equal pieces, how many pieces come from 3 sandwiches?',
        ],
        revealAnswer: '3/5 of a sandwich',
        revealStrategies: [
          'Cut each of the 3 sandwiches into 5 fifths; each friend gets 1/5 from each → 3/5.',
          'Division as a fraction: 3 ÷ 5 = 3/5.',
        ],
      },
      {
        headline: 'Whole Number Times a Fraction',
        stimulus: 'Find 8 × 3/4 mentally.',
        visual: { kind: 'equation-card', expression: '8 × 3/4 = ?', note: 'Try 8 ÷ 4 first, or 24 ÷ 4!' },
        talkQuestions: [
          'Can you think of 8 × 3/4 as 3/4 of 8?',
          'How do you find 1/4 of 8, then 3/4 of 8?',
        ],
        revealAnswer: '6',
        revealStrategies: [
          '1/4 of 8 is 2, so 3/4 of 8 is 3 × 2 = 6.',
          'Multiply numerator: (8 × 3) / 4 = 24/4 = 6.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Dividend & Divisor Reversed',
        stimulus: 'Four hikers shared 7 granola bars equally. Liam wrote each hiker gets 4/7 of a bar. Spot the swap!',
        visual: {
          kind: 'student-work',
          studentName: 'Liam',
          claim: 'Each hiker gets 4/7 of a bar.',
          steps: ['4 hikers', '7 granola bars', '4 ÷ 7 = 4/7'],
        },
        talkQuestions: [
          'Wait — if there are 7 bars for only 4 hikers, should each hiker get MORE or LESS than 1 bar?',
          'Which number is being shared (the dividend)?',
        ],
        revealAnswer: '7/4 = 1 3/4 bars per hiker (7 ÷ 4, not 4 ÷ 7).',
        revealStrategies: [
          '7 bars divided among 4 hikers = 7 ÷ 4 = 7/4 = 1 3/4 bars.',
          'Reasonableness check: 7 > 4 means each hiker gets > 1 bar, whereas 4/7 < 1.',
        ],
      },
      {
        headline: 'Multiplying Both Top & Bottom by Whole Number',
        stimulus: 'Maya multiplied 3 × 2/5 and wrote 6/15. Explain what went wrong.',
        visual: {
          kind: 'student-work',
          studentName: 'Maya',
          claim: '3 × 2/5 = 6/15',
          steps: ['3 × 2 = 6', '3 × 5 = 15'],
        },
        talkQuestions: [
          'Wait — 6/15 simplifies right back to 2/5! Multiplying by 3/3 kept it the same instead of tripling!',
          'How many fifths do 3 copies of 2/5 make?',
        ],
        revealAnswer: '6/5 = 1 1/5 (multiply only the numerator by 3: 3/1 × 2/5 = 6/5).',
        revealStrategies: [
          '3 groups of 2 fifths = 6 fifths = 6/5 = 1 1/5.',
          'Multiplying top and bottom by 3 multiplies by 1 (3/3), not by 3.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Fair-Share Table',
        stimulus: 'Examine how sharing items among people turns into fractions and mixed numbers.',
        visual: {
          kind: 'data-table',
          headers: ['Items Shared', 'Friends', 'Division', 'Mixed / Fraction'],
          rows: [
            ['2 pizzas', '3', '2 ÷ 3', '2/3'],
            ['5 pizzas', '3', '5 ÷ 3', '1 2/3'],
            ['8 pizzas', '3', '8 ÷ 3', '?'],
          ],
        },
        talkQuestions: [
          'What happens to each share as we add 3 more pizzas for the same 3 friends?',
          'What belongs in the bottom-right cell?',
        ],
        revealAnswer: '2 2/3 pizzas (8/3 = 2 2/3; adding 3 pizzas adds 1 whole pizza per friend).',
        revealStrategies: [
          '8 ÷ 3 = 8/3 = 2 2/3.',
          'Pattern: +3 pizzas for 3 friends adds +1 whole pizza each time (2/3 → 1 2/3 → 2 2/3).',
        ],
      },
      {
        headline: 'Fraction of 12 Bars',
        stimulus: 'Look at 1/4 of 12, 2/4 of 12, and 3/4 of 12.',
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: '1/4 × 12 = 3', num: 1, den: 4, tone: 'amber' },
            { label: '2/4 × 12 = 6', num: 2, den: 4, tone: 'teal' },
            { label: '3/4 × 12 = ?', num: 3, den: 4, tone: 'indigo' },
          ],
        },
        talkQuestions: [
          'How much does each additional fourth of 12 add?',
          'What is 3/4 × 12, and what would 5/4 × 12 be?',
        ],
        revealAnswer: '3/4 × 12 = 9 (and 5/4 × 12 = 15).',
        revealStrategies: [
          'Each 1/4 of 12 is 3, so 3/4 of 12 = 3 × 3 = 9.',
          '5/4 × 12 = 5 × 3 = 15.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Quotients & Fractions',
        stimulus: 'Which card doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '9 ÷ 4', sublabel: 'Division expression', whyUnique: 'Only card written with ÷.' },
          { label: 'B', display: '9/4', sublabel: 'Improper fraction', whyUnique: 'Only improper fraction (numerator > denominator).' },
          { label: 'C', display: '2 1/4', sublabel: 'Mixed number', whyUnique: 'Only mixed number.' },
          { label: 'D', display: '4 ÷ 9', sublabel: 'Less than 1', whyUnique: 'Only value less than 1 whole (4/9 ≠ 9/4).' },
        ],
        talkQuestions: [
          'Which three cards all represent the exact same value?',
          'Which card is smaller than 1 whole?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A: Only division expression > 1.',
          'B: Only improper fraction.',
          'C: Only mixed number.',
          'D: Only value < 1 whole (4/9 instead of 2 1/4).',
        ],
      },
      {
        headline: 'Four Whole × Fraction Products',
        stimulus: 'Which expression doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '6 × 1/2', sublabel: 'Unit fraction', whyUnique: 'Only expression multiplying by a unit fraction (equals 3).' },
          { label: 'B', display: '4 × 3/4', sublabel: 'Product = 3', whyUnique: 'Only expression where the whole number equals the denominator.' },
          { label: 'C', display: '5 × 3/5', sublabel: 'Product = 3', whyUnique: 'Only expression with denominator 5.' },
          { label: 'D', display: '6 × 2/3', sublabel: 'Product = 4', whyUnique: 'Only expression whose product is 4 instead of 3.' },
        ],
        talkQuestions: [
          'Find the product of every single card first!',
          'Which three cards all equal 3?',
        ],
        revealAnswer: 'Every card A, B, C, or D stands out!',
        revealStrategies: [
          'A: Only unit fraction (1/2).',
          'B: Only card with denominator 4.',
          'C: Only card with odd whole factor 5.',
          'D: Only card equal to 4 instead of 3.',
        ],
      },
    ],
  }),

  ...buildPrompts(5, 3, '5.NF.B.4–7', 'Multiplying & Dividing Fractions', {
    'mental-math': [
      {
        headline: 'Area of Fractional Rectangle',
        stimulus: 'Find the area of a stamp measuring 3/4 inch by 2/5 inch.',
        visual: { kind: 'equation-card', expression: '3/4 × 2/5 = ?', note: 'Multiply numerators, multiply denominators' },
        talkQuestions: [
          'How many total small parts partition the 1×1 square (4 × 5)?',
          'How many overlapping parts are shaded (3 × 2)? Can you simplify?',
        ],
        revealAnswer: '6/20 square inches (simplifies to 3/10 sq in.)',
        revealStrategies: [
          '(3 × 2) / (4 × 5) = 6/20 = 3/10 sq in.',
          'Notice the 2 and 4 share factor 2 before multiplying → 3/10.',
        ],
      },
      {
        headline: 'Divide Whole by Unit Fraction',
        stimulus: 'How many 1/3-cup scoops are in 4 full cups of flour?',
        visual: { kind: 'equation-card', expression: '4 ÷ 1/3 = ?', note: 'Think: 3 scoops fill 1 cup!' },
        talkQuestions: [
          'How many 1/3-cup scoops make 1 cup?',
          'So how many scoops make 4 cups?',
        ],
        revealAnswer: '12 scoops',
        revealStrategies: [
          '1 cup holds 3 thirds, so 4 cups hold 4 × 3 = 12 scoops.',
          'Check: 12 × 1/3 = 12/3 = 4 cups.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Dividing Whole by Unit Fraction Gives Less?',
        stimulus: 'Noah computed 6 ÷ 1/2 and wrote 3. Explain why 6 ÷ 1/2 cannot be 3!',
        visual: {
          kind: 'student-work',
          studentName: 'Noah',
          claim: '6 ÷ 1/2 = 3',
          steps: ['Half of 6 is 3', 'So 6 ÷ 1/2 = 3'],
        },
        talkQuestions: [
          'Did Noah calculate 6 × 1/2 or 6 ÷ 1/2?',
          'How many HALF-pizzas are in 6 whole pizzas?',
        ],
        revealAnswer: '6 ÷ 1/2 = 12 (not 3); Noah solved 6 × 1/2 instead of asking how many halves fit in 6.',
        revealStrategies: [
          'Each whole pizza has 2 halves, so 6 pizzas have 6 × 2 = 12 halves.',
          'Check: 12 × 1/2 = 6 (whereas 3 × 1/2 = 1 1/2 ≠ 6).',
        ],
      },
      {
        headline: 'Unit Fraction ÷ Whole Trap',
        stimulus: 'Three friends share 1/4 of a pan of brownies equally. Zoe said each friend gets 3/4 of the pan!',
        visual: {
          kind: 'student-work',
          studentName: 'Zoe',
          claim: '1/4 ÷ 3 = 3/4',
          steps: ['Multiply 3 × 1/4 = 3/4'],
        },
        talkQuestions: [
          'Can sharing 1/4 of a pan give EACH person 3/4 of the whole pan?',
          'When you cut each fourth into 3 equal slices, how many slices fit in 1 whole pan?',
        ],
        revealAnswer: '1/12 of the pan (1/4 ÷ 3 = 1/12, much smaller than 1/4).',
        revealStrategies: [
          'Cutting 4 fourths into 3 pieces each makes 12 twelfths in 1 whole pan → 1/12 each.',
          'Check: 3 × 1/12 = 3/12 = 1/4.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Multiplication Scaling Predictions',
        stimulus: 'Look at the three products multiplying 16 without computing the exact answers yet.',
        visual: {
          kind: 'data-table',
          headers: ['Expression', 'Scale Factor Compared to 1', 'Result vs. 16'],
          rows: [
            ['16 × 3/4', '< 1', '?'],
            ['16 × 5/5', '= 1', '?'],
            ['16 × 5/4', '> 1', '?'],
          ],
        },
        talkQuestions: [
          'Which product will be less than 16, equal to 16, and greater than 16?',
          'Now compute all three exact values to verify!',
        ],
        revealAnswer: '16 × 3/4 = 12 (< 16), 16 × 5/5 = 16 (= 16), 16 × 5/4 = 20 (> 16).',
        revealStrategies: [
          'Multiplying by < 1 shrinks (12); by = 1 preserves (16); by > 1 grows (20).',
          '1/4 of 16 is 4, so 3 fourths = 12 and 5 fourths = 20.',
        ],
      },
      {
        headline: 'Comparing 5 ÷ 1/4 and 1/4 ÷ 5',
        stimulus: 'Compare the two division expressions: 5 ÷ 1/4 and 1/4 ÷ 5.',
        visual: { kind: 'equation-card', expression: '5 ÷ 1/4   vs.   1/4 ÷ 5', note: 'Same numbers, opposite stories!' },
        talkQuestions: [
          'Which expression means "How many quarter-hours are in 5 hours?"',
          'Which expression means "Share 1/4 of a cake among 5 people?"',
        ],
        revealAnswer: '5 ÷ 1/4 = 20, while 1/4 ÷ 5 = 1/20.',
        revealStrategies: [
          '5 ÷ 1/4 asks how many 1/4s fit in 5 → 5 × 4 = 20.',
          '1/4 ÷ 5 splits 1/4 into 5 equal parts → 1/20.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Scaling Expressions',
        stimulus: 'Which expression doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '12 × 2/3', sublabel: 'Less than 12', whyUnique: 'Only expression whose product is LESS than 12 (equals 8).' },
          { label: 'B', display: '12 × 4/4', sublabel: 'Equal to 12', whyUnique: 'Only expression equal to 12.' },
          { label: 'C', display: '12 × 3/2', sublabel: 'Greater than 12', whyUnique: 'Only multiplication expression greater than 12 (equals 18).' },
          { label: 'D', display: '12 ÷ 1/2', sublabel: 'Division', whyUnique: 'Only division expression (equals 24).' },
        ],
        talkQuestions: [
          'Order the four results from least to greatest without fully multiplying first!',
          'Which three cards use multiplication?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A (8): Only result < 12.',
          'B (12): Only result = 12.',
          'C (18): Only multiplication result > 12.',
          'D (24): Only division expression.',
        ],
      },
      {
        headline: 'Four Fraction Operations',
        stimulus: 'Which card doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '1/2 × 1/3', sublabel: 'Fraction × fraction', whyUnique: 'Only multiplication of two fractions (equals 1/6).' },
          { label: 'B', display: '1/2 ÷ 3', sublabel: 'Unit fraction ÷ whole', whyUnique: 'Only card with a whole number divisor (equals 1/6).' },
          { label: 'C', display: '1/3 ÷ 2', sublabel: 'Unit fraction ÷ whole', whyUnique: 'Only card starting with 1/3 (equals 1/6).' },
          { label: 'D', display: '3 ÷ 1/2', sublabel: 'Whole ÷ unit fraction', whyUnique: 'Only value equal to 6 instead of 1/6!' },
        ],
        talkQuestions: [
          'Which three expressions equal 1/6?',
          'Why is D so much larger than A, B, and C?',
        ],
        revealAnswer: 'Every card A, B, C, or D stands out clearly!',
        revealStrategies: [
          'A: Only multiplication card.',
          'B: Only division starting with 1/2.',
          'C: Only division starting with 1/3.',
          'D: Only card equal to 6 wholes instead of 1/6.',
        ],
      },
    ],
  }),

  ...buildPrompts(5, 4, '5.NBT.B.5–6', 'Multi-Digit Whole Numbers', {
    'mental-math': [
      {
        headline: 'Area Model Mental Multiplication',
        stimulus: 'Compute 25 × 36 mentally.',
        visual: { kind: 'equation-card', expression: '25 × 36 = ?', note: 'Remember 25 × 4 = 100!' },
        talkQuestions: [
          'How many 4s are inside 36?',
          'How can you break 36 into 4 × 9 to solve 25 × 36 fast?',
        ],
        revealAnswer: '900',
        revealStrategies: [
          'Factor 36 = 4 × 9: (25 × 4) × 9 = 100 × 9 = 900.',
          'Or split 36 = 30 + 6: (25 × 30) + (25 × 6) = 750 + 150 = 900.',
        ],
      },
      {
        headline: 'Partial-Quotients Division',
        stimulus: 'Find 768 ÷ 24 mentally using friendly multiples of 24.',
        visual: { kind: 'equation-card', expression: '768 ÷ 24 = ?', note: 'Hint: 24 × 30 = 720!' },
        talkQuestions: [
          'How much of 768 remains after subtracting 24 × 30 = 720?',
          'How many 24s make that remainder?',
        ],
        revealAnswer: '32',
        revealStrategies: [
          '30 groups of 24 = 720. Remaining 768 − 720 = 48, which is 2 × 24 → 30 + 2 = 32.',
          'Check: 32 × 24 = (30×24) + (2×24) = 720 + 48 = 768.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Missing Zero Placeholder in Standard Algorithm',
        stimulus: 'Ryan multiplied 342 × 26 using the standard algorithm and got 2,736. Find the missing zero!',
        visual: {
          kind: 'student-work',
          studentName: 'Ryan',
          claim: '342 × 26 = 2,736',
          steps: ['Ones row (6 × 342): 2,052', 'Tens row (2 × 342): 684 (forgot 0!)', '2,052 + 684 = 2,736'],
        },
        talkQuestions: [
          'Wait — 300 × 20 alone is 6,000! How did Ryan end up with only 2,736?',
          'What does the digit 2 in 26 actually represent?',
        ],
        revealAnswer: '8,892 (the tens row is 20 × 342 = 6,840, not 684; 2,052 + 6,840 = 8,892).',
        revealStrategies: [
          'Because the 2 in 26 means 20, the second row needs a 0 placeholder: 6,840.',
          '2,052 + 6,840 = 8,892.',
        ],
      },
      {
        headline: 'Oversized Remainder in Box Division',
        stimulus: 'Mia divided 590 ÷ 25 and wrote "22 R 40". Why can’t 22 R 40 be a finished quotient?',
        visual: {
          kind: 'student-work',
          studentName: 'Mia',
          claim: '590 ÷ 25 = 22 R 40',
          steps: ['22 × 25 = 550', '590 − 550 = 40'],
        },
        talkQuestions: [
          'Can a remainder of 40 fit another group of 25?',
          'How do we finish Mia’s division?',
        ],
        revealAnswer: '23 R 15 (40 holds 1 more group of 25 with 15 left over).',
        revealStrategies: [
          'Remainder 40 ≥ divisor 25, so take 1 more 25: 22 + 1 = 23, remainder 40 − 25 = 15.',
          'Check: 23 × 25 + 15 = 575 + 15 = 590.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Easy Multiples Table for ÷ 35',
        stimulus: 'Look at this partial-quotient helper table for dividing by 35.',
        visual: {
          kind: 'data-table',
          headers: ['Multiplier', '1×', '2×', '5×', '10×', '20×'],
          rows: [['Multiple of 35', '35', '70', '175', '350', '700']],
        },
        talkQuestions: [
          'How can you build 5× directly from 10×?',
          'Using ONLY this table, how would you solve 910 ÷ 35?',
        ],
        revealAnswer: '910 ÷ 35 = 26 (20× = 700, leaving 210; 5× = 175, leaving 35; 1× = 35 → 20 + 5 + 1 = 26).',
        revealStrategies: [
          'Subtract easy chunks: 910 − 700 (20) = 210; 210 − 175 (5) = 35; 35 − 35 (1) = 0.',
          'Add partial quotients: 20 + 5 + 1 = 26.',
        ],
      },
      {
        headline: '4-Box Area Model Comparison',
        stimulus: 'Study the four partial products of 46 × 38: 1,200 + 320 + 180 + 48.',
        visual: { kind: 'equation-card', expression: '(40 + 6) × (30 + 8)  →  1,200 + 320 + 180 + 48', note: 'Pair friendly sums!' },
        talkQuestions: [
          'Which two partial products belong to the 30-row vs. the 8-row?',
          'Which two numbers combine easily first to find the total?',
        ],
        revealAnswer: '1,748 (320 + 180 = 500; 1,200 + 500 + 48 = 1,748).',
        revealStrategies: [
          'Group 320 + 180 = 500, then 1,200 + 500 + 48 = 1,748.',
          'Standard algorithm rows: (8 × 46) = 368 and (30 × 46) = 1,380; 368 + 1,380 = 1,748.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Products Near 1,200',
        stimulus: 'Which multiplication card doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '30 × 40', sublabel: '1,200', whyUnique: 'Only product of two multiples of 10.' },
          { label: 'B', display: '24 × 50', sublabel: '1,200', whyUnique: 'Only product containing 50.' },
          { label: 'C', display: '15 × 80', sublabel: '1,200', whyUnique: 'Only product with an odd factor (15).' },
          { label: 'D', display: '32 × 40', sublabel: '1,280', whyUnique: 'Only product ≠ 1,200 (equals 1,280).' },
        ],
        talkQuestions: [
          'Check which three products equal 1,200!',
          'How can halving and doubling connect A, B, and C?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A: Only card where both factors end in 0.',
          'B: Only card with factor 50.',
          'C: Only card with an odd factor (15).',
          'D: Only product not equal to 1,200 (1,280).',
        ],
      },
      {
        headline: 'Four Division Quotients',
        stimulus: 'Which division card doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '480 ÷ 12', sublabel: '40', whyUnique: 'Only card with a 3-digit dividend.' },
          { label: 'B', display: '960 ÷ 24', sublabel: '40', whyUnique: 'Only card with quotient 40 using divisor 24.' },
          { label: 'C', display: '1,200 ÷ 30', sublabel: '40', whyUnique: 'Only card dividing by a multiple of 10.' },
          { label: 'D', display: '960 ÷ 16', sublabel: '60', whyUnique: 'Only quotient equal to 60 instead of 40!' },
        ],
        talkQuestions: [
          'Which three cards all share the same quotient?',
          'Notice how B doubled both 480 and 12 from A!',
        ],
        revealAnswer: 'Every card A, B, C, or D stands out clearly!',
        revealStrategies: [
          'A: Only 3-digit dividend < 500.',
          'B: Only card dividing 960 by 24.',
          'C: Only divisor ending in 0.',
          'D: Only quotient equal to 60 instead of 40.',
        ],
      },
    ],
  }),

  ...buildPrompts(5, 5, '5.NBT.A, 5.NBT.B.7', 'Place Value Patterns & Decimals', {
    'mental-math': [
      {
        headline: 'Make Whole Numbers With Decimals',
        stimulus: 'Add mentally: 2.75 + 1.48 + 0.25.',
        visual: { kind: 'equation-card', expression: '2.75 + 1.48 + 0.25 = ?', note: 'Spot the compatible hundredths!' },
        talkQuestions: [
          'Which two decimals add up cleanly to a whole number?',
          'Once you combine those two, what is the final step?',
        ],
        revealAnswer: '4.48',
        revealStrategies: [
          'Group 2.75 + 0.25 = 3.00, then 3.00 + 1.48 = 4.48.',
          'Think in money: $2.75 + $0.25 = $3.00, plus $1.48 = $4.48.',
        ],
      },
      {
        headline: 'Subtract Decimals by Counting Up',
        stimulus: 'Find 5.00 − 2.63 mentally.',
        visual: {
          kind: 'number-line',
          min: 2,
          max: 5,
          stepLabel: 'Count up from 2.63 to 5.00',
          markers: [
            { pos: 2.63, label: '2.63', highlight: true },
            { pos: 3, label: '3.00' },
            { pos: 5, label: '5.00', highlight: true },
          ],
        },
        talkQuestions: [
          'How much gets from 2.63 to 3.00?',
          'How much more gets from 3.00 to 5.00?',
        ],
        revealAnswer: '2.37',
        revealStrategies: [
          '2.63 + 0.37 = 3.00, and 3.00 + 2.00 = 5.00 → 2.37.',
          'Constant difference (−0.01): 4.99 − 2.62 = 2.37.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Unaligned Decimal Points Trap',
        stimulus: 'Kira added 4.5 + 1.28 by lining up the right edges and got 1.73! Fix Kira’s place alignment.',
        visual: {
          kind: 'student-work',
          studentName: 'Kira',
          claim: '4.5 + 1.28 = 1.73',
          steps: ['Treated 4.5 as 0.45 to align last digits', '0.45 + 1.28 = 1.73'],
        },
        talkQuestions: [
          'Estimate first: 4.5 + 1.28 must be MORE than 4 + 1 = 5! Why did Kira get 1.73?',
          'How does annexing a zero (4.5 = 4.50) keep tenths under tenths?',
        ],
        revealAnswer: '5.78 (align decimal points: 4.50 + 1.28 = 5.78).',
        revealStrategies: [
          'Line up place values using 4.50 + 1.28: 4 + 1 = 5 ones, 50 + 28 = 78 hundredths → 5.78.',
          'Never right-align decimals of different lengths.',
        ],
      },
      {
        headline: 'Length-Trap Rounding & Compare Error',
        stimulus: 'Owen rounded 4.672 to the nearest tenth and wrote 4.6. Check the hundredths digit!',
        visual: {
          kind: 'number-line',
          min: 4.6,
          max: 4.7,
          markers: [
            { pos: 4.6, label: '4.6' },
            { pos: 4.65, label: '4.65' },
            { pos: 4.672, label: '4.672', highlight: true },
            { pos: 4.7, label: '4.7' },
          ],
        },
        talkQuestions: [
          'Which tenth is 4.672 closer to on the number line?',
          'Why doesn’t the trailing 2 change the rounding decision?',
        ],
        revealAnswer: '4.7 (the hundredths digit is 7 ≥ 5, so 4.672 is closer to 4.7 than 4.6).',
        revealStrategies: [
          'Between 4.600 and 4.700, 4.672 is 0.072 past 4.6 and only 0.028 below 4.7 → 4.7.',
          'Check the digit to the right of tenths (7 hundredths ≥ 5 → round up).',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: '×10 and 1/10 Place-Value Shifts',
        stimulus: 'Study the value of the digit 8 across these decimals. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Number', 'Place of 8', 'Relationship to 0.8'],
          rows: [
            ['8.0', 'Ones', '10 × 0.8'],
            ['0.8', 'Tenths', '1 × 0.8'],
            ['0.08', 'Hundredths', '1/10 of 0.8'],
            ['0.008', 'Thousandths', '?'],
          ],
        },
        talkQuestions: [
          'Each time the 8 moves one column right, what happens to its value?',
          'How many thousandths make 0.8?',
        ],
        revealAnswer: '1/100 of 0.8 (and 1/10 of 0.08); 800 thousandths make 0.8.',
        revealStrategies: [
          'Two shifts right divides by 10 × 10 = 100 → 0.008 is 1/100 of 0.8.',
          '0.8 = 0.800 = 800 thousandths, and 100 × 0.008 = 0.8.',
        ],
      },
      {
        headline: 'Hundredths Grid Complement',
        stimulus: 'A 10×10 grid has 42 hundredths shaded amber and 35 hundredths shaded teal.',
        visual: { kind: 'decimal-grid', shadedHundredths: 42, secondaryHundredths: 35, caption: '0.42 + 0.35 on a 10×10 grid' },
        talkQuestions: [
          'How much of the whole 1.00 grid is shaded altogether?',
          'How much remains unshaded?',
        ],
        revealAnswer: '0.77 shaded (0.42 + 0.35); 0.23 unshaded (1.00 − 0.77).',
        revealStrategies: [
          '42 + 35 = 77 hundredths = 0.77.',
          '100 − 77 = 23 hundredths unshaded = 0.23.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Decimal Cards',
        stimulus: 'Which decimal doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '0.6', sublabel: '6 tenths', whyUnique: 'Only decimal written to the tenths place.' },
          { label: 'B', display: '0.60', sublabel: '60 hundredths', whyUnique: 'Only decimal written to the hundredths place.' },
          { label: 'C', display: '0.600', sublabel: '600 thousandths', whyUnique: 'Only decimal written to the thousandths place.' },
          { label: 'D', display: '0.06', sublabel: '6 hundredths', whyUnique: 'Only value NOT equal to 6/10 (it equals 6/100, 10× smaller).' },
        ],
        talkQuestions: [
          'Which three decimals sit at the exact same spot on a number line?',
          'Why is D 1/10 of A?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A: Only 1 decimal place (tenths).',
          'B: Only 2 decimal places equal to 6 tenths.',
          'C: Only 3 decimal places (thousandths).',
          'D: Only value equal to 0.06 instead of 0.6.',
        ],
      },
      {
        headline: 'Four Numbers Rounding to 3.4?',
        stimulus: 'Which number doesn’t belong when rounding to the nearest tenth?',
        wodbItems: [
          { label: 'A', display: '3.38', sublabel: 'Hundredths', whyUnique: 'Only number less than 3.4 (rounds up to 3.4).' },
          { label: 'B', display: '3.44', sublabel: 'Hundredths', whyUnique: 'Only number whose digits are all < 5.' },
          { label: 'C', display: '3.419', sublabel: 'Thousandths', whyUnique: 'Only number extending to thousandths.' },
          { label: 'D', display: '3.45', sublabel: 'Midpoint!', whyUnique: 'Only number that rounds to 3.5 instead of 3.4!' },
        ],
        talkQuestions: [
          'Round each number to the nearest tenth!',
          'Why does 3.45 cross over to 3.5?',
        ],
        revealAnswer: 'Every number A, B, C, or D has a valid reason!',
        revealStrategies: [
          'A (3.38): Only number < 3.4.',
          'B (3.44): Only number with no digit ≥ 5.',
          'C (3.419): Only thousandths decimal.',
          'D (3.45): Only number that rounds to 3.5 instead of 3.4.',
        ],
      },
    ],
  }),

  ...buildPrompts(5, 6, '5.NF.A.1–2, 5.NBT.A.2, 5.NBT.B.7', 'More Decimal & Fraction Operations', {
    'mental-math': [
      {
        headline: 'Powers of 10 Shift',
        stimulus: 'Compute 0.48 × 10³ mentally.',
        visual: { kind: 'equation-card', expression: '0.48 × 10³ = ?', note: '10³ = 10 × 10 × 10 = 1,000' },
        talkQuestions: [
          'How many places left do the digits shift when multiplying by 10³?',
          'What fills the empty ones place?',
        ],
        revealAnswer: '480',
        revealStrategies: [
          'Shift digits 3 places left (0.48 → 4.8 → 48 → 480).',
          'Check: 0.48 × 1,000 = 480.',
        ],
      },
      {
        headline: 'Unlike Fractions Benchmark Sum',
        stimulus: 'Add 1/2 + 1/3 mentally using sixths.',
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: '1/2 = ?/6', num: 3, den: 6, tone: 'amber', hideCountBeforeReveal: true },
            { label: '1/3 = ?/6', num: 2, den: 6, tone: 'teal', hideCountBeforeReveal: true },
          ],
        },
        talkQuestions: [
          'Why is 6 a helpful common denominator for halves and thirds?',
          'How many sixths do 3/6 + 2/6 make?',
        ],
        revealAnswer: '5/6',
        revealStrategies: [
          '1/2 = 3/6 and 1/3 = 2/6; 3/6 + 2/6 = 5/6.',
          'Notice 5/6 is 1/6 less than 1 whole.',
        ],
      },
    ],
    'find-error': [
      {
        headline: '10³ Means 10 × 3? Trap!',
        stimulus: 'Cole computed 4.2 × 10³ and wrote 126. Spot Cole’s exponent mistake.',
        visual: {
          kind: 'student-work',
          studentName: 'Cole',
          claim: '4.2 × 10³ = 126',
          steps: ['10³ = 10 × 3 = 30', '4.2 × 30 = 126'],
        },
        talkQuestions: [
          'What does the exponent 3 in 10³ tell us to do?',
          'How big is 10 × 10 × 10?',
        ],
        revealAnswer: '4,200 (10³ = 1,000, not 30; 4.2 × 1,000 = 4,200).',
        revealStrategies: [
          '10³ = 10 × 10 × 10 = 1,000 (3 factors of 10).',
          '4.2 × 1,000 shifts digits 3 places left → 4,200.',
        ],
      },
      {
        headline: 'Decimal Multiplication Place-Value Error',
        stimulus: 'Lena multiplied 0.4 × 0.6 and wrote 2.4. Check with an estimate!',
        visual: {
          kind: 'decimal-grid',
          shadedHundredths: 24,
          caption: '4 tenths of 6 tenths on a 10×10 grid',
        },
        talkQuestions: [
          'Can a piece of 0.6 (less than 1) be BIGGER than 2?',
          'What is 1 tenth × 1 tenth?',
        ],
        revealAnswer: '0.24 (tenths × tenths = hundredths, so 4×6 = 24 hundredths = 0.24).',
        revealStrategies: [
          'Both factors are < 1, so the product must be < 0.4 and < 0.6.',
          '4/10 × 6/10 = 24/100 = 0.24.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Same Value in Decimal Division',
        stimulus: 'Look at how multiplying both dividend and divisor by 10 makes 2.4 ÷ 0.6 easy.',
        visual: {
          kind: 'data-table',
          headers: ['Division', 'Scale Both ×10', 'Quotient'],
          rows: [
            ['2.4 ÷ 0.6', '24 ÷ 6', '4'],
            ['3.5 ÷ 0.07', '×100 → 350 ÷ 7', '?'],
          ],
        },
        talkQuestions: [
          'Why does multiplying both numbers by 10 or 100 keep the quotient identical?',
          'What is 3.5 ÷ 0.07?',
        ],
        revealAnswer: '50 (because 350 ÷ 7 = 50).',
        revealStrategies: [
          'Multiply both by 100 to clear hundredths: 350 ÷ 7 = 50.',
          'Check: 50 × 0.07 = 3.50.',
        ],
      },
      {
        headline: 'Adding & Subtracting Unlike Mixed Numbers',
        stimulus: 'Compare 1/3 + 1/4 and 1/3 − 1/4.',
        visual: { kind: 'equation-card', expression: '1/3 + 1/4   and   1/3 − 1/4', note: 'Common denominator: 12' },
        talkQuestions: [
          'What are 1/3 and 1/4 when rewritten in twelfths?',
          'What is the difference between their sum and their difference?',
        ],
        revealAnswer: 'Sum = 7/12 (4/12 + 3/12); Difference = 1/12 (4/12 − 3/12).',
        revealStrategies: [
          '1/3 = 4/12 and 1/4 = 3/12.',
          '4/12 + 3/12 = 7/12, and 4/12 − 3/12 = 1/12.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Decimal Equations',
        stimulus: 'Which expression doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '3.6 × 10²', sublabel: 'Multiply by 100', whyUnique: 'Only expression multiplying by 10² (equals 360).' },
          { label: 'B', display: '3,600 ÷ 10', sublabel: 'Divide by 10', whyUnique: 'Only division expression (equals 360).' },
          { label: 'C', display: '0.36 × 10³', sublabel: 'Multiply by 1,000', whyUnique: 'Only expression with exponent 3 (equals 360).' },
          { label: 'D', display: '3.6 × 10¹', sublabel: 'Multiply by 10', whyUnique: 'Only expression NOT equal to 360 (equals 36).' },
        ],
        talkQuestions: [
          'Which three cards all equal 360?',
          'How do powers of 10 change the digits 3 and 6?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A: Only card using 10².',
          'B: Only division card.',
          'C: Only card starting below 1 (0.36).',
          'D: Only card equal to 36 instead of 360.',
        ],
      },
      {
        headline: 'Four Fraction & Decimal Pairs',
        stimulus: 'Which card doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '3/4 + 1/2', sublabel: '1 1/4', whyUnique: 'Only card with unlike denominators using fourths & halves.' },
          { label: 'B', display: '0.75 + 0.5', sublabel: '1.25', whyUnique: 'Only card written with decimals.' },
          { label: 'C', display: '5/4', sublabel: 'Improper fraction', whyUnique: 'Only single improper fraction.' },
          { label: 'D', display: '3/4 − 1/2', sublabel: '1/4', whyUnique: 'Only subtraction card and only value ≠ 1.25 (equals 1/4).' },
        ],
        talkQuestions: [
          'Which three cards equal 1 1/4 (1.25)?',
          'What is the difference in D?',
        ],
        revealAnswer: 'Every card A, B, C, or D stands out!',
        revealStrategies: [
          'A: Only fraction addition.',
          'B: Only decimal expression.',
          'C: Only single number.',
          'D: Only subtraction and only value equal to 1/4 instead of 1 1/4.',
        ],
      },
    ],
  }),

  ...buildPrompts(5, 7, '5.G.A.1–2, 5.OA.B.3', 'Shapes on the Coordinate Plane', {
    'mental-math': [
      {
        headline: 'Distance Between Coordinate Points',
        stimulus: 'Find the horizontal distance between Point A (2, 5) and Point B (9, 5).',
        visual: {
          kind: 'coordinate-mini',
          points: [
            { x: 2, y: 5, label: 'A(2,5)' },
            { x: 9, y: 5, label: 'B(9,5)' },
          ],
        },
        talkQuestions: [
          'Why do both points share the same y-coordinate (5)?',
          'Which coordinates do you subtract to find the horizontal distance?',
        ],
        revealAnswer: '7 units',
        revealStrategies: [
          'Both have y = 5, so subtract x-coordinates: 9 − 2 = 7 units right.',
          'Count hops along the horizontal line y = 5 from x = 2 to x = 9.',
        ],
      },
      {
        headline: 'Two-Rule Number Pattern',
        stimulus: 'Rule X starts at 0 and adds 3. Rule Y starts at 0 and adds 6. What is Y when X = 12?',
        visual: { kind: 'equation-card', expression: 'X: 0, 3, 6, 9, 12   |   Y: 0, 6, 12, 18, ?', note: 'Compare each (X, Y) pair!' },
        talkQuestions: [
          'How does each Y value compare to its matching X value?',
          'Can you solve for X = 12 both by extending the list and by using the relationship?',
        ],
        revealAnswer: '24 (Y is always 2 × X)',
        revealStrategies: [
          'Extend Rule Y by +6: 18 + 6 = 24.',
          'Corresponding terms rule: Y = 2 × X, so 2 × 12 = 24.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Swapped (x, y) Coordinates Trap',
        stimulus: 'Sam plotted Point P (2, 6) by moving 2 units UP and 6 units RIGHT. Spot the axis error!',
        visual: {
          kind: 'coordinate-mini',
          points: [
            { x: 6, y: 2, label: 'Sam(6,2)' },
            { x: 2, y: 6, label: 'True P?' },
          ],
        },
        talkQuestions: [
          'Which direction does the FIRST coordinate (x) always move from (0, 0)?',
          'Which point did Sam actually plot instead of (2, 6)?',
        ],
        revealAnswer: 'Move 2 right (x-axis) then 6 up (y-axis) — Sam plotted (6, 2) instead of (2, 6).',
        revealStrategies: [
          'In an ordered pair (x, y), x goes across first, then y goes up.',
          'Think: walk across the hallway (x = 2), then ride the elevator up (y = 6).',
        ],
      },
      {
        headline: 'Missing Rectangle Vertex Mistake',
        stimulus: 'Three corners of a rectangle are (1, 2), (7, 2), and (7, 6). Maya guessed the 4th corner is (2, 6). Fix it!',
        visual: {
          kind: 'coordinate-mini',
          points: [
            { x: 1, y: 2, label: '(1,2)' },
            { x: 7, y: 2, label: '(7,2)' },
            { x: 7, y: 6, label: '(7,6)' },
          ],
        },
        talkQuestions: [
          'What x-coordinate lines up vertically above (1, 2)?',
          'What y-coordinate lines up horizontally across from (7, 6)?',
        ],
        revealAnswer: '(1, 6), not (2, 6).',
        revealStrategies: [
          'Needs x = 1 (to align with (1, 2)) and y = 6 (to align with (7, 6)) → (1, 6).',
          'Maya swapped the x and y coordinates of (1, 2) into x = 2.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Corresponding Pattern Pairs',
        stimulus: 'Study this table of Rule A (add 2) and Rule B (add 8), both starting at 0.',
        visual: {
          kind: 'data-table',
          headers: ['Step', 'Rule A (x)', 'Rule B (y)', 'Ordered Pair'],
          rows: [
            ['Start', '0', '0', '(0, 0)'],
            ['Step 1', '2', '8', '(2, 8)'],
            ['Step 2', '4', '16', '(4, 16)'],
            ['Step 3', '6', '?', '(6, ?)'],
          ],
        },
        talkQuestions: [
          'How many times as large as x is y in every row?',
          'If you plot these points on a coordinate plane, what shape will they form?',
        ],
        revealAnswer: 'Step 3 is (6, 24); y is always 4 × x, and the points form a straight line.',
        revealStrategies: [
          'Rule B adds 8: 16 + 8 = 24 (and 4 × 6 = 24).',
          'Constant ratio (y = 4x) places every point along a straight ray from (0, 0).',
        ],
      },
      {
        headline: 'Triangle on the Coordinate Grid',
        stimulus: 'Look at the three plotted points A(2, 2), B(8, 2), and C(5, 7). What do you notice and wonder?',
        visual: {
          kind: 'coordinate-mini',
          points: [
            { x: 2, y: 2, label: 'A(2,2)' },
            { x: 8, y: 2, label: 'B(8,2)' },
            { x: 5, y: 7, label: 'C(5,7)' },
          ],
        },
        talkQuestions: [
          'How long is the flat bottom side AB?',
          'Where does x = 5 sit between x = 2 and x = 8?',
        ],
        revealAnswer: 'Base AB is 6 units long, and C(5, 7) sits right above the midpoint x = 5 (isosceles triangle).',
        revealStrategies: [
          '8 − 2 = 6 units from A to B; midpoint x = (2 + 8) ÷ 2 = 5.',
          'Because C is centered above AB, sides AC and BC have equal length.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Ordered Pairs',
        stimulus: 'Which point doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '(0, 5)', sublabel: 'On the y-axis', whyUnique: 'Only point sitting on the y-axis (x = 0).' },
          { label: 'B', display: '(5, 0)', sublabel: 'On the x-axis', whyUnique: 'Only point sitting on the x-axis (y = 0).' },
          { label: 'C', display: '(4, 4)', sublabel: 'Equal coordinates', whyUnique: 'Only point where x equals y.' },
          { label: 'D', display: '(3, 6)', sublabel: 'y = 2x', whyUnique: 'Only point where x and y are distinct nonzero numbers (and y = 2x).' },
        ],
        talkQuestions: [
          'Which points sit directly on an axis?',
          'Which points have two nonzero coordinates?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A (0, 5): Only point on the vertical y-axis.',
          'B (5, 0): Only point on the horizontal x-axis.',
          'C (4, 4): Only point with identical x and y.',
          'D (3, 6): Only point with two different nonzero coordinates.',
        ],
      },
      {
        headline: 'Four Coordinate Patterns',
        stimulus: 'Which point pattern doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '(1, 3), (2, 6), (3, 9)', sublabel: 'y = 3x', whyUnique: 'Only pattern where y is triple x.' },
          { label: 'B', display: '(2, 4), (4, 8), (6, 12)', sublabel: 'y = 2x', whyUnique: 'Only pattern where all x and y values are even.' },
          { label: 'C', display: '(1, 4), (2, 5), (3, 6)', sublabel: 'y = x + 3', whyUnique: 'Only additive pattern (y = x + 3 instead of multiplicative).' },
          { label: 'D', display: '(0, 0), (1, 1), (2, 2)', sublabel: 'y = x', whyUnique: 'Only pattern starting at the origin (0, 0).' },
        ],
        talkQuestions: [
          'Test the rule connecting x to y in each card!',
          'Which card adds 3 to x instead of multiplying x?',
        ],
        revealAnswer: 'Every pattern A, B, C, or D stands out clearly!',
        revealStrategies: [
          'A: Only multiplicative pattern ×3.',
          'B: Only pattern with exclusively even coordinates.',
          'C: Only additive rule (x + 3) rather than a ratio passing through (0, 0).',
          'D: Only pattern starting at (0, 0) with x = y.',
        ],
      },
    ],
  }),
];
