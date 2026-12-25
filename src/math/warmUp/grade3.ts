import { buildPrompts, type WarmUpPrompt } from './types.ts';

export const G3_WARM_UP_PROMPTS: readonly WarmUpPrompt[] = [
  ...buildPrompts(3, 1, '3.OA.A.1–3, 3.MD.B.3', 'Introducing Multiplication', {
    'mental-math': [
      {
        headline: 'Equal Groups String',
        stimulus: 'Find the total number of markers in 4 packs with 6 markers in each pack.',
        visual: { kind: 'equation-card', expression: '4 × 6 = ?', note: 'Think: 2 groups of 6, then double!' },
        talkQuestions: [
          'How can you use 2 × 6 to figure out 4 × 6?',
          'Could you think of 4 × 5 first and add one more group?',
        ],
        revealAnswer: '24 markers',
        revealStrategies: [
          'Double a known fact: 2 × 6 = 12, and 12 + 12 = 24.',
          'Break apart 6 into 5 + 1: (4 × 5) + (4 × 1) = 20 + 4 = 24.',
          'Skip count by 6s four times: 6, 12, 18, 24.',
        ],
      },
      {
        headline: 'Array Flip Mental Check',
        stimulus: 'A classroom rug has 3 rows of 8 squares. How many squares cover the rug?',
        visual: { kind: 'array', rows: 3, cols: 8, caption: '3 rows of 8 squares' },
        talkQuestions: [
          'If you rotate the rug to make 8 rows of 3, does the total change?',
          'How does splitting 8 columns into 5 + 3 help you solve mentally?',
        ],
        revealAnswer: '24 squares',
        revealStrategies: [
          'Split 8 into 5 + 3: (3 × 5) + (3 × 3) = 15 + 9 = 24.',
          'Skip count by 8s three times: 8, 16, 24.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Count the Scale Key!',
        stimulus: 'Leo read this scaled bar/picture table and wrote: "Cats got 4 votes." Find and fix Leo’s mistake.',
        visual: {
          kind: 'student-work',
          studentName: 'Leo',
          claim: 'Cats got 4 votes because there are 4 paw icons.',
          steps: ['Key: Each paw icon = 5 students', 'Cats row: 4 paw icons', 'Dogs row: 6 paw icons'],
        },
        talkQuestions: [
          'What part of the graph key did Leo skip?',
          'How many students do 4 paw icons actually represent?',
        ],
        revealAnswer: 'Cats got 20 votes, not 4 votes.',
        revealStrategies: [
          'Each icon stands for 5 students, so multiply 4 × 5 = 20.',
          'Dogs got 6 × 5 = 30 votes, which is 10 more votes than Cats.',
        ],
      },
      {
        headline: 'Adding vs. Multiplying Groups',
        stimulus: 'Maya tried to find the total apples in 5 bags of 3 apples. Spot what went wrong.',
        visual: {
          kind: 'student-work',
          studentName: 'Maya',
          claim: '5 bags of 3 apples makes 8 apples.',
          steps: ['5 bags', '3 apples per bag', '5 + 3 = 8'],
        },
        talkQuestions: [
          'Does 5 + 3 match 5 equal groups of 3?',
          'What drawing or equation shows all 5 bags?',
        ],
        revealAnswer: '15 apples (5 × 3), because Maya added 5 + 3 instead of multiplying.',
        revealStrategies: [
          'Five bags each holding 3 apples means 3 + 3 + 3 + 3 + 3 = 15.',
          'Use multiplication: 5 × 3 = 15 apples.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'School Book Drive Table',
        stimulus: 'Study the scaled picture-graph table below. What do you notice, and what do you wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Class', 'Book Symbols (1 symbol = 10 books)', 'Total Books?'],
          rows: [
            ['Room 3A', '📘 📘 📘', '?'],
            ['Room 3B', '📘 📘 📘 📘 📘', '?'],
            ['Room 3C', '📘 📘 📘 📘', '?'],
          ],
        },
        talkQuestions: [
          'Which room collected the most books, and how can you tell before multiplying?',
          'How many more books did Room 3B collect than Room 3A?',
        ],
        revealAnswer: 'Room 3A: 30, Room 3B: 50, Room 3C: 40 (120 books total; 3B has 20 more than 3A).',
        revealStrategies: [
          'Multiply each symbol count by 10: 3 × 10 = 30, 5 × 10 = 50, 4 × 10 = 40.',
          'Compare symbols first: 5 − 3 = 2 more symbols, and 2 × 10 = 20 more books.',
        ],
      },
      {
        headline: 'Split Array Pattern',
        stimulus: 'Look closely at how this tile array is split into two colors. What do you notice and wonder?',
        visual: { kind: 'array', rows: 4, cols: 7, splitCol: 5, caption: '4 rows split into 5 columns + 2 columns' },
        talkQuestions: [
          'What smaller multiplication expression describes each shaded part?',
          'How do the two parts combine to make the whole array?',
        ],
        revealAnswer: '4 × 7 = (4 × 5) + (4 × 2) = 20 + 8 = 28 tiles.',
        revealStrategies: [
          'Left amber part: 4 × 5 = 20. Right teal part: 4 × 2 = 8.',
          'Adding the two partial products gives 20 + 8 = 28 total tiles.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Ways to Show Groups',
        stimulus: 'Look at the four multiplication cards below. Which one doesn’t belong, and why?',
        wodbItems: [
          { label: 'A', display: '3 × 4', sublabel: '3 groups of 4', whyUnique: 'Only one whose product is 12 instead of 24.' },
          { label: 'B', display: '4 × 6', sublabel: '4 rows of 6', whyUnique: 'Only one with 6 in each group (others have 3, 4, or 8).' },
          { label: 'C', display: '8 + 8 + 8', sublabel: 'Repeated addition', whyUnique: 'Only one written as repeated addition instead of ×.' },
          { label: 'D', display: '6 × 4', sublabel: '6 groups of 4', whyUnique: 'Only expression whose first factor is 6 (equal to 24, flipped from B).' },
        ],
        talkQuestions: [
          'Which cards share the exact same product?',
          'Can you find a reason why C is unique based on notation, and A is unique based on value?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be unique with a clear math reason!',
        revealStrategies: [
          'A (3 × 4 = 12): Only one not equal to 24.',
          'B (4 × 6): Only multiplication card where 6 is the group size.',
          'C (8 + 8 + 8): Only expression written as repeated addition.',
          'D (6 × 4): Only multiplication card with 6 as the number of groups.',
        ],
      },
      {
        headline: 'Skip-Count & Scale Cards',
        stimulus: 'Compare these four number patterns. Defend why one doesn’t belong.',
        wodbItems: [
          { label: 'A', display: '5, 10, 15, 20', sublabel: 'Count by 5s', whyUnique: 'Only sequence starting at an odd number (5).' },
          { label: 'B', display: '2, 4, 6, 8', sublabel: 'Count by 2s', whyUnique: 'Only sequence whose 4th term is less than 10.' },
          { label: 'C', display: '10, 20, 30, 40', sublabel: 'Count by 10s', whyUnique: 'Only sequence where every number ends in 0.' },
          { label: 'D', display: '4, 8, 12, 16', sublabel: 'Count by 4s', whyUnique: 'Only pattern not used as a standard Grade 3 graph scale key (×2, ×5, ×10).' },
        ],
        talkQuestions: [
          'Which sequences contain only even numbers?',
          'Which sequence matches the ×5 graph key? Which matches ×10?',
        ],
        revealAnswer: 'Every sequence has a valid mathematical reason to stand out!',
        revealStrategies: [
          'A: Only list with odd numbers (5 and 15).',
          'B: Only list staying under 10.',
          'C: Only list of multiples of 10.',
          'D: Only list counting by 4s rather than 2s, 5s, or 10s.',
        ],
      },
    ],
  }),

  ...buildPrompts(3, 2, '3.MD.C.5–7', 'Area and Multiplication', {
    'mental-math': [
      {
        headline: 'Rectangle Area Split',
        stimulus: 'Find the area of a 6 ft by 7 ft garden bed without paper.',
        visual: { kind: 'array', rows: 6, cols: 7, splitCol: 5, caption: '6 ft × 7 ft garden split at 5 ft' },
        talkQuestions: [
          'How does splitting 7 into 5 + 2 make 6 × 7 fast?',
          'What other split could you use for 6 × 7?',
        ],
        revealAnswer: '42 square feet',
        revealStrategies: [
          'Split 7 into 5 + 2: (6 × 5) + (6 × 2) = 30 + 12 = 42 sq ft.',
          'Double 3 × 7: 3 × 7 = 21, and 21 + 21 = 42 sq ft.',
        ],
      },
      {
        headline: 'Missing Side From Area',
        stimulus: 'A rectangular poster has an area of 36 square inches and a width of 4 inches. What is its length?',
        visual: { kind: 'equation-card', expression: '4 × ? = 36', note: 'Area = width × length' },
        talkQuestions: [
          'What known 4s fact lands on 36?',
          'If 4 × 10 = 40, how does that help you find 4 × ? = 36?',
        ],
        revealAnswer: '9 inches',
        revealStrategies: [
          'Start from 4 × 10 = 40 and subtract one group of 4: 40 − 4 = 36, so length is 9.',
          'Think 36 ÷ 4 = 9 inches.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Area vs. Perimeter Mix-Up',
        stimulus: 'Noah found the area of a 5 cm by 8 cm sticker card. Find what Noah computed instead.',
        visual: {
          kind: 'student-work',
          studentName: 'Noah',
          claim: 'The area of the 5 cm × 8 cm card is 26 sq cm.',
          steps: ['Width = 5 cm, Length = 8 cm', '5 + 8 + 5 + 8 = 26'],
        },
        talkQuestions: [
          'What measurement did Noah actually calculate with 5 + 8 + 5 + 8?',
          'How do we count unit squares covering the inside of the card?',
        ],
        revealAnswer: 'The area is 40 square cm (5 × 8); 26 cm is the perimeter.',
        revealStrategies: [
          'Noah added all 4 outer sides (perimeter) instead of multiplying rows × columns.',
          '5 rows of 8 unit squares = 5 × 8 = 40 square cm.',
        ],
      },
      {
        headline: 'Overlapping L-Shape Mistake',
        stimulus: 'Priya split an L-shape into two rectangles and added 24 + 18 = 42. Wait — check her side lengths!',
        visual: {
          kind: 'student-work',
          studentName: 'Priya',
          claim: 'Total area is 42 sq units.',
          steps: ['Full tall bar: 6 × 4 = 24', 'Full bottom bar (including overlap!): 3 × 6 = 18', '24 + 18 = 42'],
        },
        talkQuestions: [
          'Why can’t you count the corner 3 × 4 region twice?',
          'What are the true dimensions of the non-overlapping extension?',
        ],
        revealAnswer: '30 square units (the 3 × 4 overlap of 12 was counted twice: 42 − 12 = 30).',
        revealStrategies: [
          'Subtract the overlapping 3 × 4 = 12 corner: 42 − 12 = 30 sq units.',
          'Or split cleanly without overlap: (6 × 4) + (3 × 2) = 24 + 6 = 30 sq units.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Two Ways to Tile 5 × 9',
        stimulus: 'Look at this 5 × 9 rectangle split into 5 × 5 and 5 × 4. What do you notice and wonder?',
        visual: { kind: 'array', rows: 5, cols: 9, splitCol: 5, caption: '5 rows × (5 + 4) columns' },
        talkQuestions: [
          'Why is splitting at 5 columns helpful when multiplying by 9?',
          'Could you also think of 5 × 9 as (5 × 10) minus one column?',
        ],
        revealAnswer: 'Both ways equal 45 square units: 25 + 20 = 45, and 50 − 5 = 45.',
        revealStrategies: [
          'Add the two sections: (5 × 5) + (5 × 4) = 25 + 20 = 45.',
          'Subtract from 10 columns: (5 × 10) − (5 × 1) = 50 − 5 = 45.',
        ],
      },
      {
        headline: 'Rectangles With Area 24',
        stimulus: 'Study this table of whole-number rectangles that all have an area of 24 square units.',
        visual: {
          kind: 'data-table',
          headers: ['Width', 'Length', 'Area'],
          rows: [
            ['1', '24', '24 sq units'],
            ['2', '12', '24 sq units'],
            ['3', '8', '24 sq units'],
            ['4', '?', '24 sq units'],
          ],
        },
        talkQuestions: [
          'As the width doubles from 1 to 2 to 4, what happens to the length?',
          'What number replaces the ? in the last row?',
        ],
        revealAnswer: 'Width 4 pairs with Length 6 (4 × 6 = 24); doubling width halves length.',
        revealStrategies: [
          '4 × 6 = 24, so the missing length is 6.',
          'Halving-and-doubling: 2 × 12 = (2 × 2) × (12 ÷ 2) = 4 × 6.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Rectangular Rugs',
        stimulus: 'Compare the four rectangles. Which one doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '3 × 6', sublabel: 'Area = 18 sq ft', whyUnique: 'Only rectangle with an area of 18 sq ft (others are 16 sq ft).' },
          { label: 'B', display: '4 × 4', sublabel: 'Square rug', whyUnique: 'Only square (equal side lengths).' },
          { label: 'C', display: '2 × 8', sublabel: 'Area = 16 sq ft', whyUnique: 'Only rectangle with a perimeter of 20 ft.' },
          { label: 'D', display: '1 × 16', sublabel: 'Unit-wide strip', whyUnique: 'Only rectangle with a side length of 1 ft.' },
        ],
        talkQuestions: [
          'Which three rectangles share the same area?',
          'Which rectangle is a square?',
        ],
        revealAnswer: 'Each rectangle A, B, C, or D has a valid reason not to belong!',
        revealStrategies: [
          'A: Only one with area 18 sq ft instead of 16 sq ft.',
          'B: Only square (4 × 4).',
          'C: Only one with perimeter 20 ft (A has 18, B has 16, D has 34).',
          'D: Only 1-unit-wide strip.',
        ],
      },
      {
        headline: 'Four Area Expressions',
        stimulus: 'Which expression doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '(4 × 5) + (4 × 2)', sublabel: 'Distributive split', whyUnique: 'Only expression for 4 × 7 (equals 28).' },
          { label: 'B', display: '4 × 8', sublabel: 'Single product', whyUnique: 'Only unsplit single multiplication expression.' },
          { label: 'C', display: '(4 × 4) + (4 × 4)', sublabel: 'Equal halves', whyUnique: 'Only column-split into two identical 4 × 4 squares.' },
          { label: 'D', display: '(2 × 8) + (2 × 8)', sublabel: 'Row split', whyUnique: 'Only expression splitting the 4 rows instead of the 8 columns.' },
        ],
        talkQuestions: [
          'Which three expressions equal 32?',
          'Notice how C and D split different sides of the 4 × 8 rectangle!',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A: Only expression equal to 28 instead of 32.',
          'B: Only expression not written as a sum of two smaller rectangles.',
          'C: Only column-split into two identical 4 × 4 squares.',
          'D: Only expression that splits the rows (2 + 2) instead of columns.',
        ],
      },
    ],
  }),

  ...buildPrompts(3, 3, '3.NBT.A.1–2', 'Wrapping Up Addition & Subtraction Within 1,000', {
    'mental-math': [
      {
        headline: 'Friendly Number Compensation',
        stimulus: 'Solve 398 + 245 mentally.',
        visual: { kind: 'equation-card', expression: '398 + 245 = ?', note: 'Notice 398 is very close to 400!' },
        talkQuestions: [
          'If you add 2 to 398 to make 400, what must you do to keep the sum accurate?',
          'Can you solve this by adding hundreds, tens, and ones instead?',
        ],
        revealAnswer: '643',
        revealStrategies: [
          'Make a hundred: 400 + 245 = 645, then subtract the extra 2 → 643.',
          'Shift 2 from 245 to 398: 400 + 243 = 643.',
        ],
      },
      {
        headline: 'Count Up Across a Hundred',
        stimulus: 'Find 500 − 364 mentally.',
        visual: {
          kind: 'number-line',
          min: 300,
          max: 500,
          stepLabel: 'Jump from 364 to 500',
          markers: [
            { pos: 364, label: '364', highlight: true },
            { pos: 400, label: '400' },
            { pos: 500, label: '500', highlight: true },
          ],
        },
        talkQuestions: [
          'How far is 364 from 400?',
          'Once you reach 400, how much more to reach 500?',
        ],
        revealAnswer: '136',
        revealStrategies: [
          'Count up in two jumps: 364 + 36 = 400, then 400 + 100 = 500 → 100 + 36 = 136.',
          'Subtract 1 from both numbers (constant difference): 499 − 363 = 136.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Upside-Down Subtraction Trap',
        stimulus: 'Elena solved 423 − 158 and got 335. Spot the place-value error.',
        visual: {
          kind: 'student-work',
          studentName: 'Elena',
          claim: '423 − 158 = 335',
          steps: ['Hundreds: 4 − 1 = 3', 'Tens: 5 − 2 = 3', 'Ones: 8 − 3 = 5'],
        },
        talkQuestions: [
          'In the ones place, can you flip 3 − 8 into 8 − 3?',
          'What happens to 4 hundreds 2 tens 3 ones when we regroup?',
        ],
        revealAnswer: 'The true difference is 265; Elena subtracted bottom-minus-top without regrouping.',
        revealStrategies: [
          'Regroup 1 ten: 13 − 8 = 5 ones. Regroup 1 hundred: 11 tens − 5 tens = 6 tens. Hundreds: 3 − 1 = 2.',
          'Check by adding back: 265 + 158 = 423.',
        ],
      },
      {
        headline: 'Rounding Midpoint Check',
        stimulus: 'Sam rounded 450 to the nearest hundred and wrote 400. What should Sam remember?',
        visual: {
          kind: 'number-line',
          min: 400,
          max: 500,
          markers: [
            { pos: 400, label: '400' },
            { pos: 450, label: '450 (Halfway)', highlight: true },
            { pos: 500, label: '500' },
          ],
        },
        talkQuestions: [
          'Where does 450 sit between 400 and 500?',
          'What is the classroom rounding rule when a number is right at the halfway midpoint?',
        ],
        revealAnswer: '450 rounds up to 500 (not 400) because 5 tens is the halfway midpoint.',
        revealStrategies: [
          'At the midpoint 450, rounding to the nearest hundred rounds up to 500.',
          'Look at the tens digit (5): 5 or more rounds up to the next hundred.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Rounding Window Around 347',
        stimulus: 'Look at 347 placed between 300 and 400 on this number line. What do you notice and wonder?',
        visual: {
          kind: 'number-line',
          min: 300,
          max: 400,
          markers: [
            { pos: 300, label: '300' },
            { pos: 340, label: '340' },
            { pos: 347, label: '347', highlight: true },
            { pos: 350, label: '350' },
            { pos: 400, label: '400' },
          ],
        },
        talkQuestions: [
          'Is 347 closer to 300 or 400?',
          'Wait — what if you round 347 to the nearest TEN instead of nearest HUNDRED?',
        ],
        revealAnswer: 'Nearest hundred: 300. Nearest ten: 350.',
        revealStrategies: [
          '347 is 47 away from 300 and 53 away from 400 → nearest hundred is 300.',
          'Between 340 and 350, 347 is only 3 away from 350 → nearest ten is 350.',
        ],
      },
      {
        headline: 'Constant Difference Pattern',
        stimulus: 'Examine the three subtraction equations in this table. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Expression', 'Shift Applied', 'Same Distance?'],
          rows: [
            ['602 − 298', 'Original', '?'],
            ['604 − 300', '+2 to both numbers', '?'],
            ['600 − 296', '−2 from both numbers', '?'],
          ],
        },
        talkQuestions: [
          'Why does adding 2 to both numbers keep the distance on a number line identical?',
          'Which row is easiest to solve in your head?',
        ],
        revealAnswer: 'All three equal 304; shifting both numbers equally keeps the difference unchanged.',
        revealStrategies: [
          '604 − 300 = 304 immediately in your head.',
          '602 − 298 and 600 − 296 also equal 304.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Numbers Near 400',
        stimulus: 'Which number doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '352', sublabel: '3 hundreds, 5 tens, 2 ones', whyUnique: 'Only number in the 350s (between 350 and 360).' },
          { label: 'B', display: '449', sublabel: '4 hundreds, 4 tens, 9 ones', whyUnique: 'Only number greater than 400.' },
          { label: 'C', display: '395', sublabel: '3 hundreds, 9 tens, 5 ones', whyUnique: 'Only number with a 5 in the ones place (multiple of 5).' },
          { label: 'D', display: '348', sublabel: '3 hundreds, 4 tens, 8 ones', whyUnique: 'Only number that rounds to 300 instead of 400 to the nearest hundred!' },
        ],
        talkQuestions: [
          'Which three numbers round to 400 when rounding to the nearest hundred?',
          'Which number is odd? Which are even?',
        ],
        revealAnswer: 'Every number A, B, C, or D stands out for a clear place-value reason!',
        revealStrategies: [
          'A (352): Only number in the 350s.',
          'B (449): Only number greater than 400.',
          'C (395): Only odd number and only multiple of 5.',
          'D (348): Only number that rounds to 300 (nearest hundred) instead of 400.',
        ],
      },
      {
        headline: 'Four Addition Pairs',
        stimulus: 'Which addition expression doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '250 + 150', sublabel: 'Multiples of 50', whyUnique: 'Only expression whose sum is 400 instead of 500.' },
          { label: 'B', display: '299 + 201', sublabel: 'Near-hundreds', whyUnique: 'Only expression with odd addends.' },
          { label: 'C', display: '320 + 180', sublabel: 'Multiples of 10', whyUnique: 'Only expression with a 300s addend.' },
          { label: 'D', display: '250 + 250', sublabel: 'Doubles', whyUnique: 'Only doubles fact (identical addends).' },
        ],
        talkQuestions: [
          'Which expressions add up to 500?',
          'Which expression needs regrouping in the ones place?',
        ],
        revealAnswer: 'A, B, C, or D can each be defended!',
        revealStrategies: [
          'A: Only sum equal to 400 (B, C, D all equal 500).',
          'B: Only pair of odd numbers (and only pair with ones regrouping: 9 + 1).',
          'C: Only expression containing an addend in the 300s.',
          'D: Only doubles expression (250 + 250).',
        ],
      },
    ],
  }),

  ...buildPrompts(3, 4, '3.OA.A–C', 'Relating Multiplication to Division', {
    'mental-math': [
      {
        headline: 'Think Multiplication to Divide',
        stimulus: 'Solve 56 ÷ 8 mentally using a related multiplication fact.',
        visual: { kind: 'equation-card', expression: '8 × ? = 56', note: 'Fact family connection' },
        talkQuestions: [
          'If 8 × 5 = 40, how many more 8s do you need to reach 56?',
          'What are all four equations in this fact family?',
        ],
        revealAnswer: '7',
        revealStrategies: [
          'Start at 8 × 5 = 40; 56 − 40 = 16, which is 2 more 8s → 5 + 2 = 7.',
          'Recall 8 × 7 = 56, so 56 ÷ 8 = 7.',
        ],
      },
      {
        headline: 'Break Apart Dividend',
        stimulus: 'There are 72 chairs arranged in 6 equal rows. How many chairs are in each row?',
        visual: { kind: 'equation-card', expression: '72 ÷ 6 = ?', note: 'Try splitting 72 into 60 + 12!' },
        talkQuestions: [
          'How does knowing 6 × 10 = 60 help with 72 ÷ 6?',
          'What is left after putting 10 chairs in each of the 6 rows?',
        ],
        revealAnswer: '12 chairs per row',
        revealStrategies: [
          'Split 72 = 60 + 12. 60 ÷ 6 = 10, and 12 ÷ 6 = 2 → 10 + 2 = 12.',
          'Check: 6 × 12 = 72.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Divisor vs. Quotient Swap',
        stimulus: 'Owen wrote a story problem for 24 ÷ 4 = 6, then tried to write the rest of the fact family. Check line 3!',
        visual: {
          kind: 'student-work',
          studentName: 'Owen',
          claim: '24 ÷ 4 = 6 means 6 ÷ 4 = 24.',
          steps: ['4 × 6 = 24', '6 × 4 = 24', '6 ÷ 4 = 24'],
        },
        talkQuestions: [
          'In division, which number must stay the total (dividend) being shared?',
          'What is the true second division equation for 4, 6, and 24?',
        ],
        revealAnswer: 'The second division equation is 24 ÷ 6 = 4 (not 6 ÷ 4 = 24).',
        revealStrategies: [
          'In a division fact family, the largest total (24) goes first: 24 ÷ 4 = 6 and 24 ÷ 6 = 4.',
          '6 cannot be divided by 4 to get 24.',
        ],
      },
      {
        headline: 'Zero in Division Trap',
        stimulus: 'Tessa wrote: "0 ÷ 7 = 7 because you still have 7." Is she right?',
        visual: {
          kind: 'student-work',
          studentName: 'Tessa',
          claim: '0 ÷ 7 = 7',
          steps: ['0 cookies shared among 7 friends', 'Each friend gets 7?'],
        },
        talkQuestions: [
          'If there are 0 cookies on the plate for 7 friends, how many cookies does each friend get?',
          'Check with multiplication: does 7 × 7 equal 0?',
        ],
        revealAnswer: '0 ÷ 7 = 0 (not 7), because 7 × 0 = 0.',
        revealStrategies: [
          'Zero divided by any nonzero number is always 0.',
          'Check the inverse: 7 × 0 = 0.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Sharing vs. Grouping Comparison',
        stimulus: 'Compare the two situations for 18 stickers in the table. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Situation', 'What We Know', 'What Is Unknown'],
          rows: [
            ['Equal Sharing', '18 stickers shared among 3 kids', 'Stickers per kid'],
            ['Equal Grouping', '18 stickers put 3 per bag', 'Number of bags'],
          ],
        },
        talkQuestions: [
          'How are the two situations different in real life?',
          'Why do BOTH situations use the same division equation 18 ÷ 3 = 6?',
        ],
        revealAnswer: 'Both equal 6 (6 stickers per kid vs. 6 bags), modeling two meanings of 18 ÷ 3.',
        revealStrategies: [
          'Sharing finds the size of each group (6 stickers).',
          'Grouping finds the number of groups (6 bags).',
        ],
      },
      {
        headline: 'Division Pattern Table',
        stimulus: 'Look at how the quotient changes as the dividend grows by 9.',
        visual: {
          kind: 'data-table',
          headers: ['Dividend', 'Divisor', 'Quotient'],
          rows: [
            ['18', '9', '2'],
            ['27', '9', '3'],
            ['36', '9', '4'],
            ['63', '9', '?'],
          ],
        },
        talkQuestions: [
          'What happens to the tens and ones digits of multiples of 9?',
          'How does knowing 9 × 7 help predict the last row?',
        ],
        revealAnswer: '63 ÷ 9 = 7',
        revealStrategies: [
          'Each step up by 9 increases the quotient by 1.',
          'Related fact: 9 × 7 = 63, so 63 ÷ 9 = 7.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Fact-Family Cards',
        stimulus: 'Which equation card doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '32 ÷ 4 = 8', sublabel: 'Division', whyUnique: 'Only division card whose quotient is 8.' },
          { label: 'B', display: '36 ÷ 6 = 6', sublabel: 'Square fact', whyUnique: 'Only equation with the same divisor and quotient (6).' },
          { label: 'C', display: '4 × 8 = 32', sublabel: 'Multiplication', whyUnique: 'Only multiplication equation.' },
          { label: 'D', display: '32 ÷ 8 = 4', sublabel: 'Division', whyUnique: 'Only card whose answer is 4.' },
        ],
        talkQuestions: [
          'Which three equations belong to the exact same fact family?',
          'Why does B only have ONE division equation in its fact family?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A: Only division card with answer 8.',
          'B: Only card outside the (4, 8, 32) fact family.',
          'C: Only multiplication equation.',
          'D: Only card with answer 4.',
        ],
      },
      {
        headline: 'Four Unknown-Factor Puzzles',
        stimulus: 'Which puzzle doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '5 × ? = 35', sublabel: 'Unknown factor', whyUnique: 'Only puzzle whose missing number is 7 instead of 6.' },
          { label: 'B', display: '48 ÷ ? = 8', sublabel: 'Missing divisor', whyUnique: 'Only puzzle written with ÷ and an unknown divisor.' },
          { label: 'C', display: '? × 7 = 42', sublabel: 'Missing first factor', whyUnique: 'Only puzzle with the ? in the first position.' },
          { label: 'D', display: '9 × ? = 54', sublabel: 'Missing second factor', whyUnique: 'Only puzzle with a product in the 50s.' },
        ],
        talkQuestions: [
          'In which three puzzles is the missing number 6?',
          'Which puzzle uses division notation?',
        ],
        revealAnswer: 'Every card A, B, C, or D has a valid reason!',
        revealStrategies: [
          'A: Only missing number equal to 7 (B, C, D all have ? = 6).',
          'B: Only division equation.',
          'C: Only unknown in the first slot.',
          'D: Only equation with product > 50.',
        ],
      },
    ],
  }),

  ...buildPrompts(3, 5, '3.NF.A.1–3', 'Fractions as Numbers', {
    'mental-math': [
      {
        headline: 'Fractions Equal to 1 Whole',
        stimulus: 'How many sixths make 2 wholes?',
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: '1 whole (6/6)', num: 6, den: 6, tone: 'amber' },
            { label: '1 whole (6/6)', num: 6, den: 6, tone: 'teal' },
          ],
        },
        talkQuestions: [
          'How many 1/6 pieces make 1 whole?',
          'If 1 whole is 6/6, what fraction with denominator 6 equals 2 wholes?',
        ],
        revealAnswer: '12 sixths (12/6)',
        revealStrategies: [
          'One whole is 6 sixths, so two wholes is 6 + 6 = 12 sixths (12/6).',
          'On a number line partitioned into sixths, 2 sits at 12/6.',
        ],
      },
      {
        headline: 'Compare Fractions With Same Numerator',
        stimulus: 'Which is greater: 3/4 or 3/8? Explain mentally without drawing.',
        visual: { kind: 'equation-card', expression: '3/4  ?  3/8', note: 'Same number of pieces (3)!' },
        talkQuestions: [
          'Which pieces are larger: fourths or eighths?',
          'If you take 3 fourths vs. 3 eighths of the same size bar, who gets more?',
        ],
        revealAnswer: '3/4 is greater than 3/8 (3/4 > 3/8).',
        revealStrategies: [
          'Fourths are bigger pieces than eighths (fewer cuts in the whole), so 3 fourths > 3 eighths.',
          '3/4 is equal to 6/8, which is double 3/8.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Counting Tick Marks vs. Spaces',
        stimulus: 'Devon labeled the marked point on this 0–1 number line as 1/4. What mistake did Devon make?',
        visual: {
          kind: 'number-line',
          min: 0,
          max: 1,
          stepLabel: '3 equal spaces between 0 and 1',
          markers: [
            { pos: 0, label: '0' },
            { pos: 0.333, label: '?', highlight: true },
            { pos: 0.667, label: '' },
            { pos: 1, label: '1' },
          ],
        },
        talkQuestions: [
          'How many tick marks are drawn, and how many equal SPACES are between 0 and 1?',
          'Do we name the denominator by counting tick marks or equal intervals?',
        ],
        revealAnswer: 'The point is 1/3, not 1/4 (Devon counted 4 tick marks instead of 3 equal spaces).',
        revealStrategies: [
          'Count the equal intervals from 0 to 1: there are 3 equal thirds.',
          'The first jump from 0 lands at 1/3.',
        ],
      },
      {
        headline: 'Bigger Denominator Trap',
        stimulus: 'Chloe wrote: "1/6 > 1/3 because 6 is bigger than 3." Help Chloe test her thinking.',
        visual: {
          kind: 'student-work',
          studentName: 'Chloe',
          claim: '1/6 > 1/3',
          steps: ['6 > 3', 'So 1/6 must be larger than 1/3.'],
        },
        talkQuestions: [
          'If you share 1 granola bar equally among 6 people vs. 3 people, which share is bigger?',
          'What happens to piece size when the denominator gets larger?',
        ],
        revealAnswer: '1/3 > 1/6 (cutting a whole into 6 equal pieces makes smaller pieces than cutting into 3).',
        revealStrategies: [
          'Sharing 1 whole among 3 people gives larger pieces than sharing among 6 people.',
          'Two 1/6 pieces equal 1/3, so 1/3 is twice as large as 1/6.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Matching Shaded Bars',
        stimulus: 'Compare the shaded lengths of these three fraction bars. What do you notice and wonder?',
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: '1/2', num: 1, den: 2, tone: 'amber' },
            { label: '2/4', num: 2, den: 4, tone: 'teal' },
            { label: '3/6', num: 3, den: 6, tone: 'indigo' },
          ],
        },
        talkQuestions: [
          'How do the shaded amounts compare across all three bars?',
          'What pattern do you notice between each numerator and its denominator?',
        ],
        revealAnswer: 'All three fractions are equivalent (1/2 = 2/4 = 3/6); each numerator is half its denominator.',
        revealStrategies: [
          '1/2, 2/4, and 3/6 cover the exact same length of the whole bar.',
          '4/8 would match this exact same length too.',
        ],
      },
      {
        headline: 'Fractions Beyond 1 Whole',
        stimulus: 'Observe this number line from 0 to 2 partitioned into fourths.',
        visual: {
          kind: 'number-line',
          min: 0,
          max: 2,
          stepLabel: 'Fourths from 0 to 2',
          markers: [
            { pos: 0, label: '0/4' },
            { pos: 0.25, label: '1/4' },
            { pos: 0.5, label: '2/4' },
            { pos: 0.75, label: '3/4' },
            { pos: 1, label: '4/4 (1)' },
            { pos: 1.5, label: '?', highlight: true },
            { pos: 2, label: '8/4 (2)' },
          ],
        },
        talkQuestions: [
          'What happens to the numerator when we cross 1 whole?',
          'What fraction belongs at the highlighted mark halfway between 1 and 2?',
        ],
        revealAnswer: '6/4 (also equivalent to 3/2 or 1 2/4).',
        revealStrategies: [
          'Count two more fourths past 4/4: 5/4, then 6/4.',
          'Halfway between 1 and 2 is 1 1/2 = 6/4.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Fractions on Cards',
        stimulus: 'Which fraction doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '2/4', sublabel: '2 out of 4', whyUnique: 'Only fraction equivalent to 1/2.' },
          { label: 'B', display: '3/3', sublabel: '3 out of 3', whyUnique: 'Only fraction equal to 1 whole.' },
          { label: 'C', display: '1/4', sublabel: '1 out of 4', whyUnique: 'Only unit fraction (numerator = 1).' },
          { label: 'D', display: '5/4', sublabel: '5 out of 4', whyUnique: 'Only fraction greater than 1 whole.' },
        ],
        talkQuestions: [
          'Which fractions have denominator 4?',
          'Sort them into < 1, = 1, and > 1!',
        ],
        revealAnswer: 'Every fraction A, B, C, or D has a clear reason!',
        revealStrategies: [
          'A (2/4): Only fraction equal to 1/2.',
          'B (3/3): Only fraction equal to 1 whole (and only denominator 3).',
          'C (1/4): Only unit fraction.',
          'D (5/4): Only fraction greater than 1.',
        ],
      },
      {
        headline: 'Four Equivalent? Check Carefully!',
        stimulus: 'Which fraction card doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '1/2', sublabel: 'Halves', whyUnique: 'Only unit fraction (numerator = 1).' },
          { label: 'B', display: '2/4', sublabel: 'Fourths', whyUnique: 'Only fraction with denominator 4.' },
          { label: 'C', display: '4/8', sublabel: 'Eighths', whyUnique: 'Only fraction with denominator 8.' },
          { label: 'D', display: '2/3', sublabel: 'Thirds', whyUnique: 'Only fraction NOT equivalent to 1/2 (and only odd denominator).' },
        ],
        talkQuestions: [
          'Which three fractions show the same location on a number line?',
          'Which fraction is greater than 1/2?',
        ],
        revealAnswer: 'A, B, C, or D can each be defended!',
        revealStrategies: [
          'A (1/2): Only unit fraction (numerator 1).',
          'B (2/4): Only fraction with denominator 4.',
          'C (4/8): Only fraction with denominator 8.',
          'D (2/3): Only fraction NOT equivalent to 1/2 (and only odd denominator).',
        ],
      },
    ],
  }),

  ...buildPrompts(3, 6, '3.MD.A–B', 'Measuring Length, Time, Liquid Volume & Weight', {
    'mental-math': [
      {
        headline: 'Elapsed Time Number Line',
        stimulus: 'Art class starts at 1:45 PM and lasts 35 minutes. What time does it end?',
        visual: { kind: 'equation-card', expression: '1:45 + 35 min = ?', note: 'Bridge to 2:00 first!' },
        talkQuestions: [
          'How many minutes get us from 1:45 to 2:00?',
          'After using 15 minutes to reach 2:00, how many minutes remain?',
        ],
        revealAnswer: '2:20 PM',
        revealStrategies: [
          'Jump 15 min from 1:45 to 2:00, then the remaining 20 min to 2:20 PM.',
          '45 + 35 = 80 minutes = 1 hour 20 minutes past 1:00 → 2:20 PM.',
        ],
      },
      {
        headline: 'Quarter-Inch Equivalents',
        stimulus: 'A pencil measures 5 and 2/4 inches. What simpler mixed number matches 5 2/4 inches?',
        visual: {
          kind: 'fraction-bars',
          bars: [
            { label: '2/4 in.', num: 2, den: 4, tone: 'amber' },
            { label: '?/2 in.', num: 1, den: 2, tone: 'teal', hideCountBeforeReveal: true },
          ],
        },
        talkQuestions: [
          'Where does 2/4 land between 5 and 6 on a ruler?',
          'How many quarter-inch jumps equal half an inch?',
        ],
        revealAnswer: '5 1/2 inches',
        revealStrategies: [
          '2/4 of an inch is halfway between whole inches, so 5 2/4 = 5 1/2 inches.',
          'Two quarter-inch spaces make one half-inch space.',
        ],
      },
    ],
    'find-error': [
      {
        headline: '100-Minute Hour Trap',
        stimulus: 'Jaden added 25 minutes to 3:45 and wrote 3:70. What went wrong?',
        visual: {
          kind: 'student-work',
          studentName: 'Jaden',
          claim: '3:45 + 25 minutes = 3:70',
          steps: ['Minutes: 45 + 25 = 70', 'Keep hour 3 → 3:70'],
        },
        talkQuestions: [
          'How many minutes make 1 hour?',
          'Once minutes reach 60, what happens to the hour?',
        ],
        revealAnswer: '4:10 (60 minutes = 1 hour, leaving 10 minutes past 4:00).',
        revealStrategies: [
          'Split 25 min = 15 min + 10 min: 3:45 + 15 min = 4:00, plus 10 min = 4:10.',
          '70 minutes = 1 hour and 10 minutes, so 3:00 + 1 hr 10 min = 4:10.',
        ],
      },
      {
        headline: 'Counting Ruler Marks From 1 Instead of 0',
        stimulus: 'A crayon starts at the 1-inch mark and ends at 4 3/4 inches. Mia said it is 4 3/4 inches long.',
        visual: {
          kind: 'number-line',
          min: 0,
          max: 5,
          stepLabel: 'Crayon spans from 1 in. to 4 3/4 in.',
          markers: [
            { pos: 0, label: '0 in.' },
            { pos: 1, label: 'Start: 1 in.', highlight: true },
            { pos: 4.75, label: 'End: 4 3/4 in.', highlight: true },
          ],
        },
        talkQuestions: [
          'Why can’t we just read the endpoint when an object doesn’t start at 0?',
          'How many inches lie between 1 and 4 3/4?',
        ],
        revealAnswer: '3 3/4 inches (subtract the 1-inch starting point: 4 3/4 − 1 = 3 3/4).',
        revealStrategies: [
          'Count hops from 1: 1→2 (1), 2→3 (2), 3→4 (3), plus 3/4 = 3 3/4 inches.',
          'Subtract start from end: 4 3/4 − 1 = 3 3/4 inches.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Leaf Length Line Plot Data',
        stimulus: 'Examine this table of leaf lengths measured to the nearest quarter inch.',
        visual: {
          kind: 'data-table',
          headers: ['Length (inches)', 'Number of Leaves'],
          rows: [
            ['2 1/4', '2 leaves'],
            ['2 2/4', '4 leaves'],
            ['2 3/4', '1 leaf'],
            ['3', '3 leaves'],
          ],
        },
        talkQuestions: [
          'How many leaves were measured altogether?',
          'What is the difference between the longest and shortest leaf?',
        ],
        revealAnswer: '10 leaves total; difference from shortest (2 1/4) to longest (3) is 3/4 inch.',
        revealStrategies: [
          'Total leaves: 2 + 4 + 1 + 3 = 10 leaves.',
          'From 2 1/4 to 3 is three quarter-inch jumps = 3/4 inch.',
        ],
      },
      {
        headline: 'Beakers & Gram Weights',
        stimulus: 'Two water pitchers hold 350 mL and 480 mL. A third pitcher holds 1 liter. What do you notice and wonder?',
        visual: { kind: 'equation-card', expression: '350 mL + 480 mL  vs.  1,000 mL', note: '1 liter = 1,000 mL' },
        talkQuestions: [
          'Do the first two pitchers together hold more or less than 1 liter?',
          'How much liquid would fill the rest of a 1-liter bottle?',
        ],
        revealAnswer: '350 + 480 = 830 mL, which is 170 mL less than 1 liter (1,000 mL).',
        revealStrategies: [
          '350 + 480 = 830 mL.',
          '1,000 − 830 = 170 mL still needed to make 1 liter.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Time Cards',
        stimulus: 'Which time expression doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '30 minutes', sublabel: 'Half hour', whyUnique: 'Only time shorter than 1 hour.' },
          { label: 'B', display: '1 hour', sublabel: '60 minutes', whyUnique: 'Only card equal to 60 minutes instead of 90 (or 30).' },
          { label: 'C', display: '90 minutes', sublabel: 'Minute format', whyUnique: 'Only duration greater than 60 written purely in minutes.' },
          { label: 'D', display: '1 hr 30 min', sublabel: 'Mixed units', whyUnique: 'Only card using both hours and minutes.' },
        ],
        talkQuestions: [
          'Which two cards represent the exact same amount of time?',
          'How many minutes are in D?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be justified!',
        revealStrategies: [
          'A: Only time less than 1 hour.',
          'B: Only card equal to exactly 1 hour (60 min).',
          'C: Only time > 1 hour written strictly in minutes (equals D).',
          'D: Only card mixing hours and minutes.',
        ],
      },
      {
        headline: 'Four Measurement Units',
        stimulus: 'Which unit doesn’t belong?',
        wodbItems: [
          { label: 'A', display: 'Inch (in.)', sublabel: 'Length', whyUnique: 'Only customary unit (others are metric).' },
          { label: 'B', display: 'Gram (g)', sublabel: 'Mass', whyUnique: 'Only unit measuring mass/weight.' },
          { label: 'C', display: 'Liter (L)', sublabel: 'Liquid volume', whyUnique: 'Only unit measuring liquid volume/capacity.' },
          { label: 'D', display: 'Kilogram (kg)', sublabel: '1,000 grams', whyUnique: 'Only unit with the kilo- (1,000×) prefix.' },
        ],
        talkQuestions: [
          'Which two units measure mass?',
          'Which unit belongs on a standard classroom ruler?',
        ],
        revealAnswer: 'Any of A, B, C, or D stands out for a clear reason!',
        revealStrategies: [
          'A (Inch): Only length unit and only customary unit.',
          'B (Gram): Only base unit without a prefix that measures mass.',
          'C (Liter): Only unit measuring liquid volume.',
          'D (Kilogram): Only unit with the kilo- prefix.',
        ],
      },
    ],
  }),

  ...buildPrompts(3, 7, '3.G.A.1, 3.MD.D.8', 'Two-Dimensional Shapes and Perimeter', {
    'mental-math': [
      {
        headline: 'Rectangle Perimeter Doubles',
        stimulus: 'Find the perimeter of a 9-cm by 6-cm index card mentally.',
        visual: { kind: 'equation-card', expression: 'P = 9 + 6 + 9 + 6', note: 'Try (9 + 6) × 2!' },
        talkQuestions: [
          'What is the semi-perimeter (one length + one width)?',
          'Why can you double 9 + 6 to get the full perimeter?',
        ],
        revealAnswer: '30 cm',
        revealStrategies: [
          '9 + 6 = 15, and double 15 is 30 cm.',
          '2 × 9 = 18 and 2 × 6 = 12; 18 + 12 = 30 cm.',
        ],
      },
      {
        headline: 'Missing Side of a Triangle',
        stimulus: 'A triangle has a perimeter of 23 inches. Two sides measure 8 inches and 9 inches. What is the third side?',
        visual: { kind: 'equation-card', expression: '8 + 9 + ? = 23', note: 'Perimeter = sum of all 3 sides' },
        talkQuestions: [
          'What is the sum of the two known sides?',
          'How much more reaches 23?',
        ],
        revealAnswer: '6 inches',
        revealStrategies: [
          '8 + 9 = 17, and 23 − 17 = 6 inches.',
          'Check: 8 + 9 + 6 = 23 inches.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Half-Perimeter Mistake',
        stimulus: 'Liam found the perimeter of a 7 ft × 4 ft rug by doing 7 + 4 = 11 ft. What did he forget?',
        visual: {
          kind: 'student-work',
          studentName: 'Liam',
          claim: 'Perimeter = 11 feet',
          steps: ['Length = 7 ft', 'Width = 4 ft', '7 + 4 = 11 ft'],
        },
        talkQuestions: [
          'How many sides does a rectangle have?',
          'Which sides did Liam leave out?',
        ],
        revealAnswer: 'The perimeter is 22 feet (7 + 4 + 7 + 4); Liam only added two of the four sides.',
        revealStrategies: [
          'A rectangle has two 7-ft sides and two 4-ft sides: 7 + 4 + 7 + 4 = 22 ft.',
          'Or double (7 + 4): 2 × 11 = 22 ft.',
        ],
      },
      {
        headline: 'Square vs. Rhombus Classification',
        stimulus: 'Ava said: "A square cannot be a rhombus because a rhombus is tilted." How would you respond?',
        visual: {
          kind: 'student-work',
          studentName: 'Ava',
          claim: 'A square is never a rhombus.',
          steps: ['Rhombus = 4 equal sides', 'Square = 4 equal sides + 4 right angles'],
        },
        talkQuestions: [
          'What is the rule for a polygon to be a rhombus?',
          'Does a square have 4 equal sides?',
        ],
        revealAnswer: 'A square IS a special rhombus because it has 4 equal sides (plus 4 right angles).',
        revealStrategies: [
          'Being tilted is not a math requirement — having 4 equal sides makes every square a rhombus.',
          'Squares are both rectangles (4 right angles) and rhombuses (4 equal sides).',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Same Area, Different Perimeters',
        stimulus: 'Look at these three rectangles that all have an area of 12 square units.',
        visual: {
          kind: 'data-table',
          headers: ['Rectangle', 'Area', 'Perimeter'],
          rows: [
            ['1 × 12', '12 sq units', '?'],
            ['2 × 6', '12 sq units', '?'],
            ['3 × 4', '12 sq units', '?'],
          ],
        },
        talkQuestions: [
          'Which shape is the "skinniest", and which is closest to a square?',
          'Which rectangle will need the longest fence around the outside?',
        ],
        revealAnswer: 'Perimeters: 1×12 → 26, 2×6 → 16, 3×4 → 14. Skinny rectangles have larger perimeters.',
        revealStrategies: [
          '1×12: 2(1 + 12) = 26; 2×6: 2(2 + 6) = 16; 3×4: 2(3 + 4) = 14.',
          'Even with identical area (12), the 1×12 rectangle has almost double the perimeter of 3×4.',
        ],
      },
      {
        headline: 'Regular Pentagon Perimeter',
        stimulus: 'A pentagon has 5 equal sides, and each side is 6 cm long. What do you notice and wonder?',
        visual: { kind: 'equation-card', expression: '6 + 6 + 6 + 6 + 6', note: '5 equal sides' },
        talkQuestions: [
          'How can multiplication find the perimeter quickly?',
          'If the perimeter were 45 cm instead, how long would each side be?',
        ],
        revealAnswer: 'Perimeter = 5 × 6 = 30 cm (and for 45 cm, each side would be 45 ÷ 5 = 9 cm).',
        revealStrategies: [
          'Equal sides turn perimeter into multiplication: 5 × 6 = 30 cm.',
          'Reverse with division: 45 ÷ 5 = 9 cm per side.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Quadrilaterals',
        stimulus: 'Which quadrilateral doesn’t belong?',
        wodbItems: [
          { label: 'A', display: 'Square', sublabel: '4 equal sides, 4 right angles', whyUnique: 'Only shape with BOTH 4 equal sides and 4 right angles.' },
          { label: 'B', display: 'Non-square Rectangle', sublabel: '4 right angles, unequal adjacent sides', whyUnique: 'Only shape with 4 right angles that is not a square.' },
          { label: 'C', display: 'Non-square Rhombus', sublabel: '4 equal sides, no right angles', whyUnique: 'Only shape with 4 equal sides and no right angles.' },
          { label: 'D', display: 'Trapezoid (1 pair parallel)', sublabel: '1 pair of parallel sides', whyUnique: 'Only shape that is NOT a parallelogram (only 1 pair of parallel sides).' },
        ],
        talkQuestions: [
          'Which three shapes always have 2 pairs of parallel sides?',
          'Which two shapes always have 4 right angles?',
        ],
        revealAnswer: 'Each quadrilateral A, B, C, or D has a precise geometric reason!',
        revealStrategies: [
          'A: Only regular quadrilateral (4 equal sides + 4 right angles).',
          'B: Only rectangle whose sides are not all equal.',
          'C: Only rhombus without right angles.',
          'D: Only non-parallelogram (just 1 pair of parallel sides).',
        ],
      },
      {
        headline: 'Four Shapes With Perimeter 20',
        stimulus: 'Which shape card doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '5 × 5 Square', sublabel: 'Side = 5', whyUnique: 'Only square (4 equal sides of length 5; greatest area = 25).' },
          { label: 'B', display: '4 × 6 Rectangle', sublabel: 'Sides 4, 6, 4, 6', whyUnique: 'Only rectangle with area 24 (others have 25, 16, or triangle).' },
          { label: 'C', display: '2 × 8 Rectangle', sublabel: 'Sides 2, 8, 2, 8', whyUnique: 'Only rectangle with area < 20 (area = 16).' },
          { label: 'D', display: 'Triangle: 6, 7, 7', sublabel: '3 sides', whyUnique: 'Only 3-sided polygon (others are 4-sided quadrilaterals).' },
        ],
        talkQuestions: [
          'Check the perimeter of every single card first!',
          'Which card has only 3 sides?',
        ],
        revealAnswer: 'All four cards have perimeter 20, yet each one stands out!',
        revealStrategies: [
          'A: Only square (greatest area = 25).',
          'B: Only non-square rectangle with area > 20 (area = 24).',
          'C: Only rectangle with area 16.',
          'D: Only triangle (3 sides instead of 4).',
        ],
      },
    ],
  }),
];
