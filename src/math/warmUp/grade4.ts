import { buildPrompts, type WarmUpPrompt } from './types.ts';

export const G4_WARM_UP_PROMPTS: readonly WarmUpPrompt[] = [
  ...buildPrompts(4, 1, '4.OA.B.4', 'Factors and Multiples', {
    'mental-math': [
      {
        headline: 'Factor Pairs of 36',
        stimulus: 'Name all the factor pairs of 36 mentally, starting from 1 × 36.',
        visual: { kind: 'equation-card', expression: '36 = ? × ?', note: 'Test 1, 2, 3, 4, 5, 6 in order!' },
        talkQuestions: [
          'How do you know when you can stop testing larger numbers?',
          'Is 36 a prime or composite number?',
        ],
        revealAnswer: '5 factor pairs: 1×36, 2×18, 3×12, 4×9, 6×6 (9 factors total).',
        revealStrategies: [
          'Test 1 through 6: 1×36, 2×18, 3×12, 4×9, skip 5, 6×6 (stop at 6 because 6 × 6 = 36).',
          'Because 36 has more than 2 factors, it is composite (and a square number).',
        ],
      },
      {
        headline: 'Common Multiples of 4 and 6',
        stimulus: 'Find the first two nonzero multiples that 4 and 6 share.',
        visual: {
          kind: 'number-line',
          min: 0,
          max: 24,
          stepLabel: 'Skip count by 4s and 6s',
          markers: [
            { pos: 0, label: '0' },
            { pos: 6, label: '6' },
            { pos: 8, label: '8' },
            { pos: 12, label: '12' },
            { pos: 18, label: '18' },
            { pos: 24, label: '24' },
          ],
        },
        talkQuestions: [
          'Why can’t 18 be a multiple of 4?',
          'Once you find the first common multiple, how do you find the next one?',
        ],
        revealAnswer: '12 and 24',
        revealStrategies: [
          'Multiples of 6: 6 (no), 12 (yes, 4×3=12), 18 (no), 24 (yes, 4×6=24).',
          'Every multiple of 12 is automatically a multiple of both 4 and 6.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Odd Means Prime? Check 9 and 15!',
        stimulus: 'Marcus claimed: "21 is prime because it is an odd number." Prove why Marcus is wrong.',
        visual: {
          kind: 'student-work',
          studentName: 'Marcus',
          claim: '21 is prime.',
          steps: ['21 is not divisible by 2', 'So 21 has no other factors?'],
        },
        talkQuestions: [
          'What does it take for a number to be prime?',
          'Besides 1 × 21, what other rectangle has an area of 21?',
        ],
        revealAnswer: '21 is composite because 3 × 7 = 21 (its factors are 1, 3, 7, and 21).',
        revealStrategies: [
          'Odd numbers can still have odd factors like 3 or 7: 3 × 7 = 21.',
          'Also, 2 is an even number that IS prime (factors 1 and 2 only).',
        ],
      },
      {
        headline: 'Factor vs. Multiple Confusion',
        stimulus: 'Sienna wrote: "24 is a factor of 6 because 24 ÷ 6 = 4." Spot the vocabulary mix-up.',
        visual: {
          kind: 'student-work',
          studentName: 'Sienna',
          claim: '24 is a factor of 6.',
          steps: ['6 × 4 = 24', '24 ÷ 6 = 4'],
        },
        talkQuestions: [
          'Are factors of 6 smaller/equal to 6, or larger than 6?',
          'Complete both true sentences: "6 is a ___ of 24" and "24 is a ___ of 6."',
        ],
        revealAnswer: '24 is a MULTIPLE of 6, and 6 is a FACTOR of 24.',
        revealStrategies: [
          'Factors of 6 are 1, 2, 3, 6 (≤ 6). Multiples of 6 are 6, 12, 18, 24, ... (≥ 6).',
          'Since 6 × 4 = 24, 6 is a factor of 24 and 24 is a multiple of 6.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Rectangle Counts for 11 vs. 12',
        stimulus: 'Compare the whole-number rectangles you can build with 11 tiles vs. 12 tiles.',
        visual: {
          kind: 'data-table',
          headers: ['Tiles', 'Possible Rectangles', 'Prime or Composite?'],
          rows: [
            ['11', '1 × 11 only', '?'],
            ['12', '1 × 12, 2 × 6, 3 × 4', '?'],
          ],
        },
        talkQuestions: [
          'Why can 11 tiles only form a single skinny 1 × 11 rectangle?',
          'What other numbers between 10 and 20 make only 1 rectangle?',
        ],
        revealAnswer: '11 is prime (1 rectangle, 2 factors); 12 is composite (3 rectangles, 6 factors).',
        revealStrategies: [
          'Prime numbers (like 11, 13, 17, 19) form only 1 × n rectangles.',
          'Composite numbers (like 12) form two or more distinct rectangles.',
        ],
      },
      {
        headline: 'Mystery Number Clues',
        stimulus: 'A secret number between 1 and 30 is a multiple of 5, a factor of 40, and even. What do you notice and wonder?',
        visual: { kind: 'equation-card', expression: 'Multiple of 5  ·  Factor of 40  ·  Even  ·  ≤ 30', note: 'Narrow down the candidates!' },
        talkQuestions: [
          'Which multiples of 5 under 30 are even?',
          'Which of those divide 40 evenly?',
        ],
        revealAnswer: '10 and 20 both satisfy all four clues!',
        revealStrategies: [
          'Even multiples of 5 under 30: 10, 20, 30.',
          'Factors of 40 from that list: 10 (40÷10=4) and 20 (40÷20=2).',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Numbers: 2, 9, 15, 17',
        stimulus: 'Which number doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '2', sublabel: 'Factors: 1, 2', whyUnique: 'Only even number (and the only even prime).' },
          { label: 'B', display: '9', sublabel: 'Factors: 1, 3, 9', whyUnique: 'Only square number (3 × 3) and only single-digit composite.' },
          { label: 'C', display: '15', sublabel: 'Factors: 1, 3, 5, 15', whyUnique: 'Only multiple of 5.' },
          { label: 'D', display: '17', sublabel: 'Factors: 1, 17', whyUnique: 'Only two-digit prime number (and not a multiple of 2, 3, or 5).' },
        ],
        talkQuestions: [
          'Which two numbers are prime, and which two are composite?',
          'Which number has an odd number of factors (3 factors)?',
        ],
        revealAnswer: 'Each number 2, 9, 15, or 17 has a strong reason!',
        revealStrategies: [
          '2: Only even number.',
          '9: Only square number (3 factors: 1, 3, 9).',
          '15: Only multiple of 5.',
          '17: Only two-digit prime number.',
        ],
      },
      {
        headline: 'Four Factor Lists',
        stimulus: 'Which factor list doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '1, 2, 4, 8', sublabel: 'Factors of 8', whyUnique: 'Only list for a single-digit number (8).' },
          { label: 'B', display: '1, 13', sublabel: 'Factors of 13', whyUnique: 'Only list for a prime number (only 2 factors).' },
          { label: 'C', display: '1, 2, 3, 6, 9, 18', sublabel: 'Factors of 18', whyUnique: 'Only list containing multiples of 3.' },
          { label: 'D', display: '1, 2, 4, 8, 16', sublabel: 'Factors of 16', whyUnique: 'Only list with an odd count of factors (5 factors, square number 16).' },
        ],
        talkQuestions: [
          'What number does each list belong to?',
          'Which lists contain only powers of 2?',
        ],
        revealAnswer: 'Every factor list A, B, C, or D can be justified!',
        revealStrategies: [
          'A (8): Only number under 10.',
          'B (13): Only prime number.',
          'C (18): Only list with odd prime factor 3.',
          'D (16): Only square number (odd number of total factors: 5).',
        ],
      },
    ],
  }),

  ...buildPrompts(4, 2, '4.NF.A.1–2', 'Fraction Equivalence and Comparison', {
    'mental-math': [
      {
        headline: 'Benchmark to 1/2',
        stimulus: 'Compare 5/12 and 3/5 mentally using 1/2 as a benchmark.',
        visual: {
          kind: 'number-line',
          min: 0,
          max: 1,
          stepLabel: 'Compare to 1/2 benchmark',
          markers: [
            { pos: 0, label: '0' },
            { pos: 0.5, label: '1/2', highlight: true },
            { pos: 1, label: '1' },
          ],
        },
        talkQuestions: [
          'How many twelfths equal 1/2?',
          'How many fifths equal 1/2?',
        ],
        revealAnswer: '3/5 > 5/12 (because 5/12 < 1/2 and 3/5 > 1/2).',
        revealStrategies: [
          'Half of 12 is 6, so 5/12 is less than 6/12 (1/2).',
          'Half of 5 is 2.5, so 3/5 is greater than 1/2 → 3/5 > 5/12.',
        ],
      },
      {
        headline: 'Generate Equivalent Fractions',
        stimulus: 'Find the missing numerator: 2/3 = ?/12.',
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: '2/3', num: 2, den: 3, tone: 'indigo' },
            { label: '?/12', num: 8, den: 12, tone: 'teal', hideCountBeforeReveal: true },
          ],
        },
        talkQuestions: [
          'Each third is partitioned into how many equal parts to make twelfths?',
          'Why must you multiply both numerator and denominator by the same number?',
        ],
        revealAnswer: '8 (so 2/3 = 8/12)',
        revealStrategies: [
          '3 × 4 = 12, so multiply 2 × 4 = 8 → 8/12.',
          'Multiplying by 4/4 equals multiplying by 1 whole, keeping the value unchanged.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Adding Same Number to Top & Bottom',
        stimulus: 'Ben tried to make an equivalent fraction for 2/3 and wrote 5/6. What mistake did Ben make?',
        visual: {
          kind: 'student-work',
          studentName: 'Ben',
          claim: '2/3 = 5/6',
          steps: ['2 + 3 = 5', '3 + 3 = 6', 'So 2/3 = 5/6'],
        },
        talkQuestions: [
          'Are 2/3 and 5/6 the same distance from 1 whole?',
          'Should you ADD or MULTIPLY numerator and denominator to keep fractions equivalent?',
        ],
        revealAnswer: '2/3 = 4/6 (not 5/6); equivalent fractions scale by multiplying, not adding.',
        revealStrategies: [
          '2/3 = (2×2)/(3×2) = 4/6. Adding 3 to top and bottom changes the value (4/6 ≠ 5/6).',
          'Check distance from 1: 2/3 is 1/3 away from 1, whereas 5/6 is only 1/6 away from 1.',
        ],
      },
      {
        headline: 'Distance From 1 Whole Trap',
        stimulus: 'Zoe said: "3/4 > 5/6 because fourths are bigger than sixths." Check her reasoning!',
        visual: {
          kind: 'student-work',
          studentName: 'Zoe',
          claim: '3/4 > 5/6',
          steps: ['1/4 > 1/6', 'Both are 1 piece away from 1 whole'],
        },
        talkQuestions: [
          'Wait — if 1/4 is a BIGGER missing piece from 1 whole than 1/6, which fraction is CLOSER to 1?',
          'Compare using 12ths to double-check!',
        ],
        revealAnswer: '5/6 > 3/4 (5/6 is only 1/6 short of 1, while 3/4 is a larger 1/4 short of 1).',
        revealStrategies: [
          'Missing piece from 1 whole: 1/6 < 1/4, so 5/6 is closer to 1 whole than 3/4.',
          'Common denominator 12: 3/4 = 9/12 and 5/6 = 10/12 → 10/12 > 9/12.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Equivalence Chain From 3/4',
        stimulus: 'Look at the pattern in these equivalent fractions. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Fraction', 'Scale Factor from 3/4', 'Decimal / Benchmark'],
          rows: [
            ['3/4', '× 1', '> 1/2'],
            ['6/8', '× 2', '> 1/2'],
            ['9/12', '× 3', '> 1/2'],
            ['?/100', '× 25', '> 1/2'],
          ],
        },
        talkQuestions: [
          'How do both the numerator and denominator scale from 3/4 in each row?',
          'What numerator matches denominator 100?',
        ],
        revealAnswer: '75/100 (3 × 25 = 75 and 4 × 25 = 100); every fraction stays greater than 1/2.',
        revealStrategies: [
          'Scale 3/4 by 25/25: (3×25)/(4×25) = 75/100.',
          'Each row multiplies the numerator and denominator of 3/4 by the same whole number.',
        ],
      },
      {
        headline: 'Bars Around 1/2',
        stimulus: 'Look at these three fraction bars side by side. What do you notice and wonder?',
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: '4/10', num: 4, den: 10, tone: 'rose' },
            { label: '1/2', num: 1, den: 2, tone: 'indigo' },
            { label: '5/8', num: 5, den: 8, tone: 'teal' },
          ],
        },
        talkQuestions: [
          'How far is 4/10 below 1/2? How far is 5/8 above 1/2?',
          'Can you name a fraction that sits between 4/10 and 1/2?',
        ],
        revealAnswer: '4/10 < 1/2 < 5/8 (4/10 is 1/10 below 1/2; 5/8 is 1/8 above 1/2).',
        revealStrategies: [
          '1/2 = 5/10, so 4/10 is 1/10 less than 1/2.',
          '1/2 = 4/8, so 5/8 is 1/8 greater than 1/2.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Fractions to Compare',
        stimulus: 'Which fraction doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '3/6', sublabel: 'Sixths', whyUnique: 'Only fraction equal to 1/2.' },
          { label: 'B', display: '2/5', sublabel: 'Fifths', whyUnique: 'Only fraction less than 1/2.' },
          { label: 'C', display: '5/8', sublabel: 'Eighths', whyUnique: 'Only fraction greater than 1/2 (and less than 1).' },
          { label: 'D', display: '6/6', sublabel: 'Sixths', whyUnique: 'Only fraction equal to 1 whole.' },
        ],
        talkQuestions: [
          'Sort the four cards against the benchmarks 0, 1/2, and 1!',
          'Which two share the same denominator?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A (3/6): Only one equal to 1/2.',
          'B (2/5): Only one < 1/2.',
          'C (5/8): Only one strictly between 1/2 and 1.',
          'D (6/6): Only one equal to 1 whole.',
        ],
      },
      {
        headline: 'Four Fraction Expressions',
        stimulus: 'Which card doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '3/4', sublabel: 'Fourths', whyUnique: 'Only fraction in simplest form (cannot divide top & bottom by a common factor > 1).' },
          { label: 'B', display: '6/8', sublabel: 'Eighths', whyUnique: 'Only fraction with denominator 8.' },
          { label: 'C', display: '9/12', sublabel: 'Twelfths', whyUnique: 'Only fraction with an odd numerator > 3.' },
          { label: 'D', display: '6/10', sublabel: 'Tenths', whyUnique: 'Only fraction NOT equivalent to 3/4 (equals 3/5).' },
        ],
        talkQuestions: [
          'Which three cards are equivalent?',
          'Which card has already been reduced to lowest terms?',
        ],
        revealAnswer: 'Every card A, B, C, or D has a valid math distinction!',
        revealStrategies: [
          'A (3/4): Only fraction in simplest form.',
          'B (6/8): Only fraction with denominator 8.',
          'C (9/12): Only fraction with a two-digit denominator ending in 2 (and odd numerator 9).',
          'D (6/10): Only fraction not equal to 3/4 (it equals 3/5).',
        ],
      },
    ],
  }),

  ...buildPrompts(4, 3, '4.NF.B.3–4', 'Extending Operations to Fractions', {
    'mental-math': [
      {
        headline: 'Make 1 Whole With Like Fractions',
        stimulus: 'Add mentally: 5/8 + 7/8 + 3/8.',
        visual: { kind: 'equation-card', expression: '5/8 + 7/8 + 3/8 = ?', note: 'Look for two fractions that make 8/8!' },
        talkQuestions: [
          'Which two fractions combine cleanly to make 1 whole (8/8)?',
          'How do you write the total as a mixed number?',
        ],
        revealAnswer: '15/8 or 1 7/8',
        revealStrategies: [
          'Group 5/8 + 3/8 = 8/8 = 1 whole, then add 7/8 → 1 7/8.',
          'Add numerators: 5 + 7 + 3 = 15 eighths = 15/8 = 1 7/8.',
        ],
      },
      {
        headline: 'Whole × Unit-Multiple Fraction',
        stimulus: 'A recipe uses 3/4 cup of oats per batch. How much oats do 5 batches need?',
        visual: { kind: 'equation-card', expression: '5 × 3/4 = ?', note: 'Think: 5 groups of 3 fourths' },
        talkQuestions: [
          'How many fourths are in 5 × 3/4?',
          'How many whole cups can you pack out of those fourths?',
        ],
        revealAnswer: '15/4 cups or 3 3/4 cups',
        revealStrategies: [
          '5 × 3 fourths = 15 fourths = 15/4.',
          '12/4 = 3 wholes with 3/4 left over → 3 3/4 cups.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Adding Denominators Trap',
        stimulus: 'Kai added 2/5 + 2/5 and wrote 4/10. Explain why 4/10 cannot be right.',
        visual: {
          kind: 'student-work',
          studentName: 'Kai',
          claim: '2/5 + 2/5 = 4/10',
          steps: ['Tops: 2 + 2 = 4', 'Bottoms: 5 + 5 = 10'],
        },
        talkQuestions: [
          'Wait — 4/10 is LESS than 1/2, and 2/5 + 2/5 is almost 1 whole! What happened?',
          'When adding fifths + fifths, what size pieces do you still have?',
        ],
        revealAnswer: '2/5 + 2/5 = 4/5 (keep the denominator 5; never add denominators).',
        revealStrategies: [
          '2 fifths + 2 fifths = 4 fifths (4/5), just like 2 apples + 2 apples = 4 apples.',
          '4/10 simplifies to 2/5 — adding 2/5 + 2/5 cannot stay 2/5!',
        ],
      },
      {
        headline: 'Mixed Number Regrouping Error',
        stimulus: 'Nora solved 3 1/4 − 1 3/4 and got 2 2/4. Check Nora’s fraction subtraction!',
        visual: {
          kind: 'student-work',
          studentName: 'Nora',
          claim: '3 1/4 − 1 3/4 = 2 2/4',
          steps: ['Wholes: 3 − 1 = 2', 'Fractions: 3/4 − 1/4 = 2/4'],
        },
        talkQuestions: [
          'Why did Nora subtract 3/4 − 1/4 instead of 1/4 − 3/4?',
          'If you trade 1 whole from 3 into 4/4, what does 3 1/4 become?',
        ],
        revealAnswer: '1 2/4 (or 1 1/2); Nora flipped the fractions instead of regrouping 1 whole.',
        revealStrategies: [
          'Regroup 3 1/4 = 2 5/4. Then 2 5/4 − 1 3/4 = 1 2/4 (1 1/2).',
          'Count up from 1 3/4: +1/4 reaches 2, +1 1/4 reaches 3 1/4 → 1 2/4.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Repeated Fraction Sums',
        stimulus: 'Look at this table of 2/3-mile laps. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Laps', 'Repeated Sum', 'Product (Laps × 2/3)', 'Mixed Number'],
          rows: [
            ['1', '2/3', '1 × 2/3', '2/3 mi'],
            ['2', '2/3 + 2/3', '2 × 2/3', '1 1/3 mi'],
            ['3', '2/3 + 2/3 + 2/3', '3 × 2/3', '2 mi'],
            ['6', 'six 2/3s', '6 × 2/3', '?'],
          ],
        },
        talkQuestions: [
          'Every 3 laps make how many whole miles?',
          'What goes in the ? cell for 6 laps?',
        ],
        revealAnswer: '4 miles (12/3 = 4).',
        revealStrategies: [
          '6 × 2/3 = 12/3 = 4 miles.',
          'Since 3 laps = 2 miles, 6 laps (double 3) = 4 miles.',
        ],
      },
      {
        headline: 'Decomposing 7/6',
        stimulus: 'Look at these three fraction bars that each total 7/6.',
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: '6/6 + 1/6', num: 7, den: 6, tone: 'amber', splitAt: 6 },
            { label: '5/6 + 2/6', num: 7, den: 6, tone: 'teal', splitAt: 5 },
            { label: '4/6 + 3/6', num: 7, den: 6, tone: 'indigo', splitAt: 4 },
          ],
        },
        talkQuestions: [
          'Why is 6/6 + 1/6 helpful for writing 7/6 as a mixed number?',
          'How do all three bars equal 7/6 even though they are split differently?',
        ],
        revealAnswer: '7/6 = 1 1/6 (6/6 + 1/6 = 5/6 + 2/6 = 4/6 + 3/6 = 7/6).',
        revealStrategies: [
          'Pull out 1 whole (6/6): 6/6 + 1/6 = 1 1/6.',
          'All splits of 7/6 keep the denominator 6 and numerators summing to 7.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Sums & Products',
        stimulus: 'Which expression doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '3 × 2/5', sublabel: 'Whole × fraction', whyUnique: 'Only multiplication expression.' },
          { label: 'B', display: '2/5 + 2/5 + 2/5', sublabel: 'Unit-like sum', whyUnique: 'Only 3-term addition expression.' },
          { label: 'C', display: '1 1/5', sublabel: 'Mixed number', whyUnique: 'Only mixed number.' },
          { label: 'D', display: '4/5 + 1/5', sublabel: 'Sum to 1 whole', whyUnique: 'Only card equal to 1 whole (5/5) instead of 6/5.' },
        ],
        talkQuestions: [
          'Which three cards equal 6/5 (1 1/5)?',
          'Which card uses multiplication?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A: Only multiplication expression.',
          'B: Only repeated addition of three equal fractions.',
          'C: Only single mixed number.',
          'D: Only value equal to 1 whole instead of 1 1/5.',
        ],
      },
      {
        headline: 'Four Fractions Around 1 Whole',
        stimulus: 'Which value doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '1 3/4', sublabel: 'Mixed number', whyUnique: 'Only mixed number written with a whole part.' },
          { label: 'B', display: '7/4', sublabel: 'Fourths > 1', whyUnique: 'Only improper fraction with denominator 4.' },
          { label: 'C', display: '14/8', sublabel: 'Eighths > 1', whyUnique: 'Only fraction with denominator 8.' },
          { label: 'D', display: '5/4', sublabel: 'Fourths > 1', whyUnique: 'Only card NOT equal to 1 3/4 (equals 1 1/4).' },
        ],
        talkQuestions: [
          'Which three cards are all equivalent to 1 3/4?',
          'Which card is smaller than the other three?',
        ],
        revealAnswer: 'A, B, C, or D each has a clear reason!',
        revealStrategies: [
          'A: Only mixed number.',
          'B: Only fraction > 1 written in fourths that equals 1 3/4.',
          'C: Only fraction with denominator 8.',
          'D: Only value not equal to 1 3/4 (it equals 1 1/4).',
        ],
      },
    ],
  }),

  ...buildPrompts(4, 4, '4.NBT.A, 4.NF.C', 'From Hundredths to Hundred Thousands', {
    'mental-math': [
      {
        headline: 'Ten Times Greater Place Value',
        stimulus: 'Compare the value of the digit 6 in 64,200 and in 46,200.',
        visual: { kind: 'equation-card', expression: '64,200  vs.  46,200', note: 'Look at the 6 in each number!' },
        talkQuestions: [
          'What is the value of the 6 in 64,200? And in 46,200?',
          'How many times greater is 60,000 than 6,000?',
        ],
        revealAnswer: '60,000 is 10 times as great as 6,000.',
        revealStrategies: [
          'In 64,200, 6 is in the ten-thousands place (60,000). In 46,200, 6 is in the thousands place (6,000).',
          'Moving one column left multiplies a digit’s value by 10.',
        ],
      },
      {
        headline: 'Tenths + Hundredths Sum',
        stimulus: 'Add mentally: 4/10 + 37/100.',
        visual: { kind: 'decimal-grid', shadedHundredths: 40, secondaryHundredths: 37, caption: '4 tenths (40 hundredths) + 37 hundredths' },
        talkQuestions: [
          'How many hundredths equal 4/10?',
          'What is the sum both as a fraction and as a decimal?',
        ],
        revealAnswer: '77/100 (or 0.77)',
        revealStrategies: [
          'Convert 4/10 = 40/100, then 40/100 + 37/100 = 77/100.',
          'On the 10×10 grid, 4 full columns (40) + 37 squares = 77 hundredths = 0.77.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Decimal Length Trap (0.4 vs. 0.38)',
        stimulus: 'Mason compared 0.4 and 0.38 and wrote: "0.38 > 0.4 because 38 > 4." Spot the error.',
        visual: {
          kind: 'decimal-grid',
          shadedHundredths: 40,
          secondaryHundredths: 38,
          mode: 'compare',
          caption: 'Left grid: 0.4 (4 full columns) · Right grid: 0.38',
        },
        talkQuestions: [
          'Why can’t you compare 4 tenths and 38 hundredths as whole numbers 4 and 38?',
          'How many hundredths equal 0.4?',
        ],
        revealAnswer: '0.4 > 0.38 because 0.4 = 0.40 (40 hundredths > 38 hundredths).',
        revealStrategies: [
          'Write both to hundredths: 0.4 = 0.40 (40 hundredths), and 40 > 38.',
          'Look at the tenths digit first: 4 tenths > 3 tenths.',
        ],
      },
      {
        headline: 'Zero Placeholder Missing in Expanded Form',
        stimulus: 'Lila wrote "fifty thousand, four hundred eight" as 5,408. What place did Lila skip?',
        visual: {
          kind: 'student-work',
          studentName: 'Lila',
          claim: '50,000 + 400 + 8 = 5,408',
          steps: ['5 ten-thousands?', '4 hundreds, 0 tens, 8 ones'],
        },
        talkQuestions: [
          'Which place sits between ten-thousands and hundreds?',
          'How does a 0 in the thousands place fix the number?',
        ],
        revealAnswer: '50,408 (Lila left out the 0 in the thousands place).',
        revealStrategies: [
          '50,000 + 0 + 400 + 0 + 8 = 50,408.',
          'Without the thousands zero, the 5 drops from ten-thousands to thousands.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Multi-Place Rounding Table',
        stimulus: 'Observe how 248,619 rounds to three different places.',
        visual: {
          kind: 'data-table',
          headers: ['Round 248,619 to Nearest...', 'Rounded Value'],
          rows: [
            ['Hundred Thousand', '200,000'],
            ['Ten Thousand', '250,000'],
            ['Thousand', '?'],
          ],
        },
        talkQuestions: [
          'Why did rounding to hundred thousands go down to 200,000 while ten thousands went up to 250,000?',
          'What number completes the Nearest Thousand row?',
        ],
        revealAnswer: '249,000 (because 619 ≥ 500, so 248,619 rounds up to 249,000).',
        revealStrategies: [
          'Look at the hundreds digit (6): since 6 ≥ 5, round 248 thousands up to 249,000.',
          '248,619 is 619 above 248,000 and only 381 below 249,000.',
        ],
      },
      {
        headline: 'Shaded 10×10 Grid',
        stimulus: 'Look at this 10×10 hundredths grid. What fractions and decimals do you notice and wonder?',
        visual: { kind: 'decimal-grid', shadedHundredths: 65, caption: '6 full columns + 5 extra squares shaded' },
        talkQuestions: [
          'How many full tenths (columns) are shaded, and how many extra hundredths?',
          'How much of the grid is still UNSHADED?',
        ],
        revealAnswer: '0.65 (65/100 or 6/10 + 5/100) shaded; 0.35 (35/100) unshaded.',
        revealStrategies: [
          '6 tenths + 5 hundredths = 65 hundredths = 0.65.',
          'Unshaded: 1.00 − 0.65 = 0.35 (35/100).',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Forms of Numbers',
        stimulus: 'Which representation doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '0.7', sublabel: 'Decimal', whyUnique: 'Only card written in tenths/decimal form.' },
          { label: 'B', display: '70/100', sublabel: 'Hundredths fraction', whyUnique: 'Only card written as a fraction with denominator 100.' },
          { label: 'C', display: '7/10', sublabel: 'Tenths fraction', whyUnique: 'Only fraction with denominator 10.' },
          { label: 'D', display: '0.07', sublabel: 'Seven hundredths', whyUnique: 'Only value NOT equal to seven tenths (it equals 7/100).' },
        ],
        talkQuestions: [
          'Which three cards all show the exact same amount on a 10×10 grid?',
          'How much larger is A than D?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A (0.7): Only decimal equal to 7 tenths.',
          'B (70/100): Only fraction with denominator 100.',
          'C (7/10): Only fraction in tenths.',
          'D (0.07): Only value equal to 7/100 instead of 7/10 (10× smaller).',
        ],
      },
      {
        headline: 'Four Large Whole Numbers',
        stimulus: 'Which number doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '40,500', sublabel: '5 digits', whyUnique: 'Only number with 5 digits (< 100,000).' },
          { label: 'B', display: '405,000', sublabel: '6 digits', whyUnique: 'Only number with a 5 in the thousands place.' },
          { label: 'C', display: '450,000', sublabel: '6 digits', whyUnique: 'Only number that rounds to 500,000 (nearest hundred thousand).' },
          { label: 'D', display: '400,500', sublabel: '6 digits', whyUnique: 'Only 6-digit number with 5 in the hundreds place.' },
        ],
        talkQuestions: [
          'What is the place value of the digit 5 in each number?',
          'Which number is 10 times as great as A?',
        ],
        revealAnswer: 'Any of A, B, C, or D stands out!',
        revealStrategies: [
          'A (40,500): Only 5-digit number.',
          'B (405,000): Only 6-digit number equal to 10 × 40,500.',
          'C (450,000): Only number ≥ 450,000 (rounds up to 500,000).',
          'D (400,500): Only 6-digit number with 5 in the hundreds place.',
        ],
      },
    ],
  }),

  ...buildPrompts(4, 5, '4.OA.A, 4.MD.A', 'Multiplicative Comparison and Measurement', {
    'mental-math': [
      {
        headline: '"Times as Many" Mental Model',
        stimulus: 'A bike trail is 6 miles long. A hiking trail is 4 times as long. How long is the hiking trail?',
        visual: { kind: 'equation-card', expression: '4 × 6 miles = ?', note: '4 equal bars of 6 miles' },
        talkQuestions: [
          'Why does "4 times as long" use multiplication instead of + 4?',
          'How much longer is the hiking trail than the bike trail?',
        ],
        revealAnswer: '24 miles (which is 18 miles longer than the bike trail).',
        revealStrategies: [
          '4 equal copies of 6 miles: 4 × 6 = 24 miles.',
          'Difference in length: 24 − 6 = 18 miles.',
        ],
      },
      {
        headline: 'Kilometers to Meters Mental Shift',
        stimulus: 'A race is 5 kilometers long. How many meters is 5 kilometers?',
        visual: { kind: 'equation-card', expression: '5 km = ? m', note: '1 km = 1,000 m' },
        talkQuestions: [
          'Do you expect a LARGER or SMALLER number when converting km to m?',
          'What about 5 and a half kilometers (5.5 km)?',
        ],
        revealAnswer: '5,000 meters (and 5.5 km = 5,500 meters).',
        revealStrategies: [
          'Each kilometer holds 1,000 meters: 5 × 1,000 = 5,000 m.',
          'Half a kilometer is 500 m, so 5.5 km = 5,500 m.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Additive vs. Multiplicative Comparison',
        stimulus: 'Leo read: "36 stickers is 4 times as many as Maya’s stickers." Leo said Maya has 32 stickers. Fix Leo’s error!',
        visual: {
          kind: 'student-work',
          studentName: 'Leo',
          claim: 'Maya has 32 stickers.',
          steps: ['36 is 4 times Maya', '36 − 4 = 32'],
        },
        talkQuestions: [
          'If Maya had 32 stickers, what would 4 times as many be?',
          'What operation reverses "4 times as many"?',
        ],
        revealAnswer: 'Maya has 9 stickers (36 ÷ 4 = 9; 4 × 9 = 36).',
        revealStrategies: [
          '"4 times as many" means 4 × ? = 36, not ? + 4 = 36.',
          'Divide 36 into 4 equal parts: 36 ÷ 4 = 9 stickers.',
        ],
      },
      {
        headline: 'Wrong Direction Measurement Conversion',
        stimulus: 'Tara converted 4 feet into inches and wrote 40 inches. Spot her ruler error.',
        visual: {
          kind: 'student-work',
          studentName: 'Tara',
          claim: '4 feet = 40 inches',
          steps: ['1 foot = 10 inches?', '4 × 10 = 40'],
        },
        talkQuestions: [
          'How many inches are actually in 1 foot?',
          'How does knowing 4 × 10 = 40 help you find 4 × 12?',
        ],
        revealAnswer: '48 inches (1 foot = 12 inches, not 10 inches; 4 × 12 = 48).',
        revealStrategies: [
          'Multiply 4 × 12 = (4 × 10) + (4 × 2) = 40 + 8 = 48 inches.',
          'Metric units use 10s/100s/1,000s, while customary feet-to-inches uses 12.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Pounds & Ounces Conversion Table',
        stimulus: 'Study this conversion table (1 pound = 16 ounces). What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Pounds (lb)', 'Ounces (oz)'],
          rows: [
            ['1 lb', '16 oz'],
            ['2 lb', '32 oz'],
            ['3 lb', '48 oz'],
            ['5 lb', '?'],
          ],
        },
        talkQuestions: [
          'How does the ounces column grow each time pounds increase by 1?',
          'How can you use the 2 lb and 3 lb rows to find 5 lb?',
        ],
        revealAnswer: '5 lb = 80 oz (5 × 16 = 80, or 32 + 48 = 80).',
        revealStrategies: [
          'Add 2 lb + 3 lb: 32 + 48 = 80 oz.',
          'Half of 10 lb (160 oz) is 5 lb = 80 oz.',
        ],
      },
      {
        headline: 'Tape Diagram Comparison',
        stimulus: 'Blue ribbon is 8 cm. Red ribbon is 5 times as long as blue ribbon. What do you notice and wonder?',
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: 'Blue (8 cm)', num: 1, den: 5, tone: 'indigo' },
            { label: 'Red (5 × 8 cm)', num: 5, den: 5, tone: 'rose' },
          ],
        },
        talkQuestions: [
          'How many blue pieces fit end-to-end along the red ribbon?',
          'What is the combined length of BOTH ribbons?',
        ],
        revealAnswer: 'Red ribbon is 40 cm (5 × 8); both ribbons together equal 48 cm (6 × 8).',
        revealStrategies: [
          'Red = 5 × 8 = 40 cm.',
          'Combined = 1 copy + 5 copies = 6 copies of 8 cm = 48 cm.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Lengths',
        stimulus: 'Which length doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '3 feet', sublabel: 'Customary feet', whyUnique: 'Only measurement written in feet.' },
          { label: 'B', display: '36 inches', sublabel: 'Customary inches', whyUnique: 'Only customary measurement written in inches.' },
          { label: 'C', display: '1 yard', sublabel: 'Customary yard', whyUnique: 'Only measurement with a value of 1.' },
          { label: 'D', display: '100 cm', sublabel: 'Metric centimeters', whyUnique: 'Only metric measurement — and NOT equal to 3 feet / 1 yard!' },
        ],
        talkQuestions: [
          'Which three lengths are exactly equal to each other?',
          'Which length belongs to the metric system?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A (3 ft), B (36 in.), and C (1 yd) all represent the exact same length in different units.',
          'D (100 cm = 1 meter) is the only metric unit and is slightly longer than 1 yard.',
        ],
      },
      {
        headline: 'Four Comparison Statements',
        stimulus: 'Which comparison card doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '24 = 4 × 6', sublabel: 'Multiplicative equation', whyUnique: 'Only multiplicative equation for 24.' },
          { label: 'B', display: '24 is 4 times 6', sublabel: 'Word comparison', whyUnique: 'Only card written in words.' },
          { label: 'C', display: '4 + 6 = 10', sublabel: 'Additive sum', whyUnique: 'Only addition statement (not comparing 24 and 6).' },
          { label: 'D', display: '24 ÷ 6 = 4', sublabel: 'Division comparison', whyUnique: 'Only division equation.' },
        ],
        talkQuestions: [
          'Which three cards describe the multiplicative relationship between 24, 6, and 4?',
          'Why doesn’t C match the others?',
        ],
        revealAnswer: 'Every card A, B, C, or D stands out!',
        revealStrategies: [
          'A: Only multiplication equation.',
          'B: Only verbal statement.',
          'C: Only addition statement (does not connect 24, 4, and 6).',
          'D: Only division equation.',
        ],
      },
    ],
  }),

  ...buildPrompts(4, 6, '4.NBT.B.5–6', 'Multiplying and Dividing Multi-Digit Numbers', {
    'mental-math': [
      {
        headline: '4-Digit × 1-Digit Partial Products',
        stimulus: 'Multiply 2,040 × 3 mentally.',
        visual: { kind: 'equation-card', expression: '2,040 × 3 = ?', note: 'Break into 2,000 + 40!' },
        talkQuestions: [
          'What is 2,000 × 3?',
          'What is 40 × 3, and how do they combine?',
        ],
        revealAnswer: '6,120',
        revealStrategies: [
          '(2,000 × 3) + (40 × 3) = 6,000 + 120 = 6,120.',
          'Double-check: 204 × 3 = 612, then × 10 = 6,120.',
        ],
      },
      {
        headline: '1-Digit Division With Friendly Chunks',
        stimulus: 'Divide 428 ÷ 4 mentally.',
        visual: { kind: 'equation-card', expression: '428 ÷ 4 = ?', note: 'Split 428 into 400 + 28' },
        talkQuestions: [
          'What is 400 ÷ 4?',
          'What is 28 ÷ 4, and what goes in the tens place?',
        ],
        revealAnswer: '107',
        revealStrategies: [
          '(400 ÷ 4) + (28 ÷ 4) = 100 + 7 = 107.',
          'Watch the zero in the tens place: 2 tens cannot give a full 4, so tens digit is 0.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Missing Two Partial Products in 2×2',
        stimulus: 'Eli multiplied 34 × 25 by doing (30 × 20) + (4 × 5) = 620. What two boxes did Eli forget?',
        visual: {
          kind: 'student-work',
          studentName: 'Eli',
          claim: '34 × 25 = 620',
          steps: ['30 × 20 = 600', '4 × 5 = 20', '600 + 20 = 620'],
        },
        talkQuestions: [
          'An area model for (30 + 4) × (20 + 5) has how many boxes?',
          'Which two cross-products did Eli leave out?',
        ],
        revealAnswer: '34 × 25 = 850 (Eli missed 30 × 5 = 150 and 4 × 20 = 80, which add 230).',
        revealStrategies: [
          'All 4 boxes: 600 + 150 + 80 + 20 = 850.',
          'Mental check: 25 × 4 = 100, and 34 = 32 + 2 → 800 + 50 = 850.',
        ],
      },
      {
        headline: 'Skipped Zero in Quotient',
        stimulus: 'Amara divided 618 ÷ 6 and wrote 13. Check with multiplication!',
        visual: {
          kind: 'student-work',
          studentName: 'Amara',
          claim: '618 ÷ 6 = 13',
          steps: ['6 ÷ 6 = 1', '18 ÷ 6 = 3', 'Put 1 and 3 together → 13'],
        },
        talkQuestions: [
          'Estimate first: is 618 ÷ 6 close to 10 or close to 100?',
          'Why does 1 hundred need a 0 placeholder in the tens place?',
        ],
        revealAnswer: '618 ÷ 6 = 103 (not 13), because 6 × 100 = 600 and 6 × 3 = 18.',
        revealStrategies: [
          'Estimate: 600 ÷ 6 = 100, so 13 is way too small (6 × 13 = 78).',
          '618 = 600 + 18 → 100 + 3 = 103.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Halving & Doubling Multiplication',
        stimulus: 'Look at how each product stays balanced in this table. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Expression', 'Transformation', 'Product'],
          rows: [
            ['18 × 5', 'Original', '90'],
            ['9 × 10', 'Half of 18, Double 5', '90'],
            ['24 × 5', 'Original', '?'],
            ['12 × 10', 'Half of 24, Double 5', '?'],
          ],
        },
        talkQuestions: [
          'Why does halving one factor and doubling the other keep the area the same?',
          'What number completes the bottom two rows?',
        ],
        revealAnswer: '24 × 5 = 12 × 10 = 120.',
        revealStrategies: [
          'Halve 24 to 12 and double 5 to 10 → 12 × 10 = 120.',
          'Check: (20 × 5) + (4 × 5) = 100 + 20 = 120.',
        ],
      },
      {
        headline: 'Remainder Check in Box Division',
        stimulus: 'Look at 157 ÷ 5 = 31 R 2 and 159 ÷ 5 = 31 R 4. What happens at 160 ÷ 5?',
        visual: { kind: 'equation-card', expression: '157 ÷ 5 = 31 R 2   →   160 ÷ 5 = ?', note: 'Can a remainder ever be 5?' },
        talkQuestions: [
          'Why can’t the remainder when dividing by 5 ever reach 5?',
          'When you add 1 more to 159 to make 160, what happens to the quotient?',
        ],
        revealAnswer: '160 ÷ 5 = 32 (with remainder 0), because 5 ones trade for 1 more group of 5.',
        revealStrategies: [
          'Remainder 5 makes 1 extra full group of 5: 31 + 1 = 32.',
          'Check: 32 × 5 = 160.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Division Problems',
        stimulus: 'Which division expression doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '240 ÷ 6', sublabel: 'Multiple of 10', whyUnique: 'Only expression whose quotient is 40 (no remainder).' },
          { label: 'B', display: '245 ÷ 6', sublabel: 'Has remainder', whyUnique: 'Only expression with remainder 5.' },
          { label: 'C', display: '300 ÷ 6', sublabel: 'Multiple of 100', whyUnique: 'Only expression whose quotient is 50 (divisible by 100 dividend).' },
          { label: 'D', display: '240 ÷ 4', sublabel: 'Divisor 4', whyUnique: 'Only expression with divisor 4 (others divide by 6) — quotient is 60.' },
        ],
        talkQuestions: [
          'Which expressions divide cleanly with zero remainder?',
          'Which three expressions share divisor 6?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A: Only quotient equal to 40.',
          'B: Only expression with a nonzero remainder (40 R 5).',
          'C: Only 300s dividend (quotient 50).',
          'D: Only divisor 4 (quotient 60).',
        ],
      },
      {
        headline: 'Four 2-Digit Products',
        stimulus: 'Which multiplication card doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '20 × 30', sublabel: '600', whyUnique: 'Only product of two multiples of 10.' },
          { label: 'B', display: '15 × 40', sublabel: '600', whyUnique: 'Only expression with factor 15.' },
          { label: 'C', display: '12 × 50', sublabel: '600', whyUnique: 'Only expression with a 50 factor.' },
          { label: 'D', display: '25 × 25', sublabel: '625', whyUnique: 'Only square product and only product ≠ 600 (equals 625).' },
        ],
        talkQuestions: [
          'Which three products equal 600?',
          'Which card has an odd product?',
        ],
        revealAnswer: 'Every card A, B, C, or D stands out!',
        revealStrategies: [
          'A: Only pair where both factors end in 0.',
          'B: Only card with odd × even factors equaling 600.',
          'C: Only card with factor 50.',
          'D: Only odd product (625 ≠ 600) and only square (25 × 25).',
        ],
      },
    ],
  }),

  ...buildPrompts(4, 7, '4.MD.C, 4.G.A', 'Angles and Properties of Shapes', {
    'mental-math': [
      {
        headline: 'Straight Angle Partner',
        stimulus: 'Two adjacent angles form a straight line (180°). One angle measures 65°. What is the other angle?',
        visual: { kind: 'angle-sketch', degA: 65, degB: 180, labelA: '65°', labelB: '?° (Straight = 180°)' },
        talkQuestions: [
          'What is the total measure of a straight angle?',
          'How can you count up from 65° to 180°?',
        ],
        revealAnswer: '115°',
        revealStrategies: [
          '180 − 65 = 115° (count up: 65 + 35 = 100, + 80 = 180 → 35 + 80 = 115°).',
          'Check: 65° + 115° = 180°.',
        ],
      },
      {
        headline: 'Right-Angle Split',
        stimulus: 'A 90° right angle is split into two angles. One is 38°. Find the other angle mentally.',
        visual: { kind: 'angle-sketch', degA: 38, degB: 90, labelA: '38°', labelB: '90° total' },
        talkQuestions: [
          'What friendly ten is just above 38°?',
          'Will the missing angle be acute or obtuse?',
        ],
        revealAnswer: '52° (acute)',
        revealStrategies: [
          '38 + 2 = 40, and 40 + 50 = 90 → 52°.',
          'Both parts of a split right angle are acute (< 90°).',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Wrong Protractor Scale Mistake',
        stimulus: 'Toby read an acute angle on a protractor and wrote 130°. Look at the sketch — what happened?',
        visual: {
          kind: 'angle-sketch',
          degA: 50,
          labelA: 'Ray at 50° / 130° mark',
        },
        talkQuestions: [
          'Is this angle narrower or wider than a 90° right-angle corner?',
          'Why do protractors show two numbers (like 50 and 130) at the same tick mark?',
        ],
        revealAnswer: 'The angle is 50° (acute), not 130°; Toby read the wrong scale.',
        revealStrategies: [
          'Since the opening is smaller than a 90° corner, it must be acute: 50°.',
          'Always start counting from 0° on the base ray (0 → 50), not from 180°.',
        ],
      },
      {
        headline: 'Rectangle Diagonal Symmetry Trap',
        stimulus: 'Hannah folded a non-square rectangle diagonally from corner to corner and expected both halves to match.',
        visual: {
          kind: 'student-work',
          studentName: 'Hannah',
          claim: 'A rectangle has 4 lines of symmetry (2 middle + 2 diagonals).',
          steps: ['A square has 4 lines of symmetry', 'So every rectangle has 4 too?'],
        },
        talkQuestions: [
          'When you fold a 4 × 8 index card along its diagonal, do the corners line up?',
          'How many lines of symmetry does a non-square rectangle actually have?',
        ],
        revealAnswer: 'A non-square rectangle has only 2 lines of symmetry (vertical & horizontal midlines, NOT diagonals).',
        revealStrategies: [
          'Only a square (equal sides) folds cleanly along its diagonals.',
          'A non-square rectangle folds onto itself along 2 midline creases.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Clock Hands & Turn Fractions',
        stimulus: 'Look at the turn angles in this table. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Fraction of a Full Circle', 'Degrees', 'Angle Type'],
          rows: [
            ['1/4 turn', '90°', 'Right angle'],
            ['1/2 turn', '180°', 'Straight angle'],
            ['3/4 turn', '?', 'Reflex (> 180°)'],
            ['1 full turn', '360°', 'Full circle'],
          ],
        },
        talkQuestions: [
          'How many 90° right turns make a full 360° circle?',
          'What degree measure completes the 3/4 turn row?',
        ],
        revealAnswer: '270° (3 × 90° = 270°).',
        revealStrategies: [
          '3/4 of 360° is 3 × 90° = 270°.',
          '180° + 90° = 270°.',
        ],
      },
      {
        headline: 'Two Rays From One Vertex',
        stimulus: 'Study the two rays drawn from 0°. One stops at 45° and the other stops at 110°.',
        visual: { kind: 'angle-sketch', degA: 45, degB: 110, labelA: '45°', labelB: '110°' },
        talkQuestions: [
          'What kind of angle is 45°? What kind of angle is 110°?',
          'What is the angle formed BETWEEN the 45° ray and the 110° ray?',
        ],
        revealAnswer: '45° is acute, 110° is obtuse, and the angle between them is 65° (110° − 45°).',
        revealStrategies: [
          'Subtract ray positions: 110 − 45 = 65°.',
          'Notice 45° + 65° = 110°.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Angle Measures',
        stimulus: 'Which angle doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '35°', sublabel: 'Acute', whyUnique: 'Only angle less than 45°.' },
          { label: 'B', display: '90°', sublabel: 'Right', whyUnique: 'Only right angle (exactly 90°).' },
          { label: 'C', display: '125°', sublabel: 'Obtuse', whyUnique: 'Only obtuse angle (> 90° and < 180°).' },
          { label: 'D', display: '70°', sublabel: 'Acute', whyUnique: 'Only even angle measure (and 2 × 35°).' },
        ],
        talkQuestions: [
          'Which angles are acute? Which is right? Which is obtuse?',
          'Can any two of these angles combine to form a 90° right angle or 180° straight angle?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A (35°): Only angle under 45°.',
          'B (90°): Only right angle.',
          'C (125°): Only obtuse angle.',
          'D (70°): Only acute angle that is even (and double 35°).',
        ],
      },
      {
        headline: 'Four Polygons & Symmetry',
        stimulus: 'Which shape card doesn’t belong?',
        wodbItems: [
          { label: 'A', display: 'Equilateral Triangle', sublabel: '3 equal sides', whyUnique: 'Only 3-sided polygon (triangle) and only shape with 3 lines of symmetry.' },
          { label: 'B', display: 'Square', sublabel: '4 equal sides', whyUnique: 'Only shape with 4 lines of symmetry and 4 right angles.' },
          { label: 'C', display: 'Scalene Triangle', sublabel: '0 equal sides', whyUnique: 'Only shape with 0 lines of symmetry.' },
          { label: 'D', display: 'Isosceles Trapezoid', sublabel: '1 pair parallel', whyUnique: 'Only quadrilateral with 1 line of symmetry.' },
        ],
        talkQuestions: [
          'Sort the shapes by number of sides (3 vs. 4)!',
          'Which shape has zero lines of symmetry?',
        ],
        revealAnswer: 'Every shape A, B, C, or D stands out!',
        revealStrategies: [
          'A: Only regular triangle (3 equal sides, 3 symmetry lines).',
          'B: Only shape with right angles and 4 symmetry lines.',
          'C: Only asymmetric shape (0 lines of symmetry).',
          'D: Only non-square quadrilateral (1 line of symmetry).',
        ],
      },
    ],
  }),
];
