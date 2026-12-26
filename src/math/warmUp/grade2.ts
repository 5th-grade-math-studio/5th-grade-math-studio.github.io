import { buildPrompts, type WarmUpPrompt } from './types.ts';

export const G2_WARM_UP_PROMPTS: readonly WarmUpPrompt[] = [
  ...buildPrompts(2, 1, '2.OA.A.1, 2.OA.B.2, 2.MD.D.10', 'Add, Subtract & Data', {
    'mental-math': [
      {
        headline: 'Make a 10 to Add',
        stimulus: 'How can you break apart the second number to fill a 10-frame first and find 8 + 6?',
        visual: { kind: 'equation-card', expression: '8 + 6 = ?', note: 'Think: how many more does 8 need to reach 10?' },
        talkQuestions: [
          'How much of 6 do you borrow to turn 8 into 10?',
          'How many counters are left over after making 10?',
        ],
        revealAnswer: '14 counters',
        revealStrategies: [
          'Make a 10: take 2 from 6 so 8 + 2 = 10, then add the leftover 4 to get 14.',
          'Use near-doubles: 6 + 6 = 12, then add 2 more to reach 14.',
        ],
      },
      {
        headline: 'Step Back to 10',
        stimulus: 'Start at 15 on a rekenrek and take away 7. How can jumping back to 10 help?',
        visual: { kind: 'equation-card', expression: '15 − 7 = ?', note: 'Take away 5 first to land on 10!' },
        talkQuestions: [
          'How much do you subtract from 15 to land cleanly on 10?',
          'After subtracting 5, how much more of the 7 still needs to be taken away?',
        ],
        revealAnswer: '8 remaining',
        revealStrategies: [
          'Step back to 10: 15 − 5 = 10, then subtract the remaining 2 to get 8.',
          'Think addition: 7 + 3 = 10 and 10 + 5 = 15, so 3 + 5 = 8.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Compare vs. Combine on a Graph',
        stimulus: 'Maya read a 1:1 bar graph where Berries has 9 votes and Bananas has 4 votes. Check her claim.',
        visual: {
          kind: 'student-work',
          studentName: 'Maya',
          claim: 'Berries has 13 more votes than Bananas.',
          steps: ['Berries = 9 votes', 'Bananas = 4 votes', '9 + 4 = 13'],
        },
        talkQuestions: [
          'What question did Maya actually answer when she computed 9 + 4?',
          'What should she do to find how many MORE votes Berries has than Bananas?',
        ],
        revealAnswer: '5 more votes (9 − 4 = 5)',
        revealStrategies: [
          'Subtract to compare two bars: 9 − 4 = 5 more votes.',
          '13 is the total of Berries and Bananas together, not the difference.',
        ],
      },
      {
        headline: 'Double-Counting the Make-10 Bridge',
        stimulus: 'Leo solved 9 + 5 and got 15. Spot the extra counter he accidentally added.',
        visual: {
          kind: 'student-work',
          studentName: 'Leo',
          claim: '9 + 5 makes 15.',
          steps: ['Turn 9 into 10', 'Keep all 5 extra counters', '10 + 5 = 15'],
        },
        talkQuestions: [
          'Where did the 1 counter that turned 9 into 10 come from?',
          'If 1 counter moved from 5 into the 10-frame, how many counters stay outside?',
        ],
        revealAnswer: '14 total (9 + 5 = 10 + 4)',
        revealStrategies: [
          'Split 5 into 1 + 4: 9 + 1 = 10, and 10 + 4 = 14.',
          'Leo added 10 + 5 instead of 10 + 4 because he forgot he used 1 from the 5.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Class Pets 1:1 Survey Table',
        stimulus: 'Look at the 1:1 picture survey (each icon = 1 pet). What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Pet Type', '1:1 Tallies', 'Count?'],
          rows: [
            ['Dogs', '● ● ● ● ● ● ● ●', '?'],
            ['Cats', '● ● ● ● ● ●', '?'],
            ['Fish', '● ● ●', '?'],
          ],
        },
        talkQuestions: [
          'Which pet is most popular and which has the fewest?',
          'How many more Dogs are there than Fish?',
        ],
        revealAnswer: 'Dogs: 8, Cats: 6, Fish: 3 (5 more Dogs than Fish)',
        revealStrategies: [
          'Each dot counts for 1 pet: 8 Dogs, 6 Cats, 3 Fish.',
          '8 − 3 = 5 more Dogs than Fish; 8 + 6 + 3 = 17 pets in all.',
        ],
      },
      {
        headline: 'Related Fact Bond',
        stimulus: 'Study the numbers 7, 8, and 15 in a number bond. What equations connect them?',
        visual: { kind: 'equation-card', expression: '7 + ? = 15   |   15 − 7 = ?', note: 'Same whole and parts!' },
        talkQuestions: [
          'How can adding up from 7 to 10 help you solve both equations?',
          'Why do addition and subtraction share the exact same missing number here?',
        ],
        revealAnswer: '8 missing part (7 + 8 = 15 and 15 − 7 = 8)',
        revealStrategies: [
          'Jump 7 + 3 = 10, then 10 + 5 = 15; total jump is 3 + 5 = 8.',
          'In a number bond, whole 15 splits into parts 7 and 8.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Ways to Make Sums Within 20',
        stimulus: 'Compare the four expressions below. Which one doesn’t belong, and why?',
        wodbItems: [
          { label: 'A', display: '7 + 7', sublabel: 'Doubles fact', whyUnique: 'Only doubles fact (both addends are identical) and equals 14.' },
          { label: 'B', display: '8 + 7', sublabel: 'Near-doubles', whyUnique: 'Only expression whose sum is 15 instead of 14 or 16.' },
          { label: 'C', display: '9 + 7', sublabel: 'Make-a-10', whyUnique: 'Only expression whose sum is 16 and starts with 9.' },
          { label: 'D', display: '10 + 4', sublabel: 'Ten plus ones', whyUnique: 'Only expression that already starts with a full 10.' },
        ],
        talkQuestions: [
          'Which cards can be solved using a doubles or near-doubles strategy?',
          'Why might someone pick D as the odd one out?',
        ],
        revealAnswer: 'Every card A–D has a valid mathematical reason to stand alone!',
        revealStrategies: [
          'A is the only exact doubles fact (7 + 7); B is the only odd sum (15).',
          'C is the only sum of 16; D is the only one already written as 10 + ones.',
        ],
      },
      {
        headline: 'Four Numbers Within 20',
        stimulus: 'Look at the four numbers below. Defend why any one of them is unique.',
        wodbItems: [
          { label: 'A', display: '9', sublabel: 'One away from 10', whyUnique: 'Only single-digit number (fewer than 10).' },
          { label: 'B', display: '10', sublabel: 'One full ten', whyUnique: 'Only benchmark ten (0 leftover ones).' },
          { label: 'C', display: '12', sublabel: '1 ten + 2 ones', whyUnique: 'Only even teen number shown.' },
          { label: 'D', display: '15', sublabel: '1 ten + 5 ones', whyUnique: 'Only number ending in 5 (multiple of 5).' },
        ],
        talkQuestions: [
          'Which number fills a single 10-frame completely with zero leftovers?',
          'Which numbers need a second 10-frame?',
        ],
        revealAnswer: 'Each number A–D is unique based on digits, parity, or 10-frame structure!',
        revealStrategies: [
          'A is the only 1-digit number; B is the only exact ten.',
          'C is the only even number greater than 10; D is the only odd number greater than 10.',
        ],
      },
    ],
  }),

  ...buildPrompts(2, 2, '2.NBT.B.5, 2.OA.A.1', 'Add & Subtract Within 100', {
    'mental-math': [
      {
        headline: 'Bundle 10 Ones Mental Add',
        stimulus: 'Combine 38 + 25 mentally using tens and ones.',
        visual: { kind: 'equation-card', expression: '38 + 25 = ?', note: 'Bundle 10 ones into 1 ten, or bridge 38 to 40!' },
        talkQuestions: [
          'When you add the ones (8 + 5), do you have enough to bundle a new ten?',
          'How can you move 2 from 25 over to 38 to make a friendly 40?',
        ],
        revealAnswer: '63 total',
        revealStrategies: [
          'Place-value bundling: 30 + 20 = 50, 8 + 5 = 13, and 50 + 13 = 63.',
          'Friendly-ten compensation: 38 + 2 = 40, then 40 + 23 = 63.',
        ],
      },
      {
        headline: 'Two-Digit Subtraction Check',
        stimulus: 'Find 62 − 27 without writing vertical steps.',
        visual: { kind: 'equation-card', expression: '62 − 27 = ?', note: 'Try counting up from 27 or unbundling 1 ten!' },
        talkQuestions: [
          'Why can’t you subtract 7 ones from 2 ones without regrouping?',
          'How can counting up from 27 to 62 help you check your subtraction?',
        ],
        revealAnswer: '35 difference',
        revealStrategies: [
          'Unbundle 1 ten: 5 tens 12 ones minus 2 tens 7 ones = 3 tens 5 ones = 35.',
          'Count up: 27 + 3 = 30, 30 + 30 = 60, 60 + 2 = 62 -> 3 + 30 + 2 = 35.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Forgot to Bundle the Extra Ten',
        stimulus: 'Noah added 47 + 26 and wrote 63. Look at his steps and fix the error.',
        visual: {
          kind: 'student-work',
          studentName: 'Noah',
          claim: '47 + 26 = 63',
          steps: ['4 tens + 2 tens = 6 tens (60)', '7 ones + 6 ones = 13 ones', 'Keep the 3 ones -> 63'],
        },
        talkQuestions: [
          'What happened to the 10 inside 13 ones?',
          'How many tens do you actually have after bundling 10 ones into 1 ten?',
        ],
        revealAnswer: '73 (Noah forgot to carry the bundled ten to 6 tens)',
        revealStrategies: [
          '13 ones bundles into 1 ten and 3 ones.',
          '6 tens + 1 new ten = 7 tens, so 47 + 26 = 73.',
        ],
      },
      {
        headline: 'Upside-Down Ones Subtraction',
        stimulus: 'Priya subtracted 53 − 18 and got 45. Find the misconception in her ones place.',
        visual: {
          kind: 'student-work',
          studentName: 'Priya',
          claim: '53 − 18 = 45',
          steps: ['5 tens − 1 ten = 4 tens', 'Flipped ones: 8 − 3 = 5 ones', 'Put together -> 45'],
        },
        talkQuestions: [
          'Can you flip 3 − 8 into 8 − 3 when subtracting?',
          'What happens to 5 tens when you unbundle 1 ten into 10 ones?',
        ],
        revealAnswer: '35 (unbundle 53 into 4 tens + 13 ones before subtracting 18)',
        revealStrategies: [
          '53 unbundles to 4 tens and 13 ones; 13 − 8 = 5 ones and 4 − 1 = 3 tens.',
          'Check by adding: 35 + 18 = 53.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Regrouping Tens & Ones Table',
        stimulus: 'Compare the before-and-after base-ten blocks for 29 + 15. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Stage', 'Tens Rods', 'Ones Cubes', 'Total?'],
          rows: [
            ['Start (29 + 15)', '3 tens', '14 ones', '?'],
            ['After Bundling 10 Ones', '4 tens', '4 ones', '?'],
          ],
        },
        talkQuestions: [
          'Why did the tens go up by 1 while the ones went down by 10?',
          'Do both rows represent the exact same total value?',
        ],
        revealAnswer: '44 in both rows (30 + 14 = 40 + 4 = 44)',
        revealStrategies: [
          'Trading 10 ones cubes for 1 ten rod keeps the total unchanged: 44.',
          '4 tens and 4 ones is the standard base-ten form of 44.',
        ],
      },
      {
        headline: 'Missing-Part Story Bond',
        stimulus: 'A basket starts with 64 blocks. After some are used, 28 blocks remain. What do you notice and wonder?',
        visual: { kind: 'equation-card', expression: '64 − ? = 28', note: 'Whole = 64, Known Part = 28' },
        talkQuestions: [
          'Is the missing number going to be greater than or less than 64?',
          'How could a number bond help you decide whether to add or subtract?',
        ],
        revealAnswer: '36 blocks used (64 − 28 = 36)',
        revealStrategies: [
          'Subtract the known part from the whole: 64 − 28 = 36.',
          'Count up from 28: +2 to 30, +30 to 60, +4 to 64 -> 2 + 30 + 4 = 36.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Two-Digit Sums',
        stimulus: 'Which addition problem doesn’t belong, and why?',
        wodbItems: [
          { label: 'A', display: '23 + 14', sublabel: 'Ones: 3 + 4 = 7', whyUnique: 'Only problem that does NOT require bundling 10 ones (sum = 37).' },
          { label: 'B', display: '28 + 19', sublabel: 'Ones: 8 + 9 = 17', whyUnique: 'Only problem whose sum is 47 (others end in 7 or 1).' },
          { label: 'C', display: '36 + 25', sublabel: 'Ones: 6 + 5 = 11', whyUnique: 'Only problem whose sum is 61 (over 60).' },
          { label: 'D', display: '15 + 25', sublabel: 'Ones: 5 + 5 = 10', whyUnique: 'Only problem whose ones make an exact 10 with 0 leftover ones (sum = 40).' },
        ],
        talkQuestions: [
          'Which problems need regrouping in the ones place?',
          'Which problem lands on an exact decade multiple of 10?',
        ],
        revealAnswer: 'Each sum A–D stands out for regrouping, decade ending, or total size!',
        revealStrategies: [
          'A is the only non-regrouping sum; D is the only exact multiple of 10.',
          'C is the only sum above 60; B has the largest single-digit ones (8 and 9).',
        ],
      },
      {
        headline: 'Four Two-Digit Differences',
        stimulus: 'Examine these four subtraction cards. Pick one that doesn’t belong and explain.',
        wodbItems: [
          { label: 'A', display: '58 − 23', sublabel: '8 ones ≥ 3 ones', whyUnique: 'Only subtraction without unbundling a ten (35).' },
          { label: 'B', display: '52 − 17', sublabel: '2 ones < 7 ones', whyUnique: 'Only subtraction whose answer is 35 with regrouping.' },
          { label: 'C', display: '60 − 25', sublabel: '0 ones < 5 ones', whyUnique: 'Only problem starting from a decade number ending in 0.' },
          { label: 'D', display: '84 − 39', sublabel: '4 ones < 9 ones', whyUnique: 'Only difference greater than 40 (45).' },
        ],
        talkQuestions: [
          'In which cards do you need to unbundle 1 ten into 10 ones?',
          'Which two cards actually have the exact same answer?',
        ],
        revealAnswer: 'Any of A, B, C, or D can be defended cleanly!',
        revealStrategies: [
          'A needs no unbundling; C starts with 0 in the ones place.',
          'D has the greatest difference (45), while A, B, and C all equal 35!',
        ],
      },
    ],
  }),

  ...buildPrompts(2, 3, '2.MD.A.1–4, 2.MD.B.5, 2.MD.D.9', 'Measuring Length', {
    'mental-math': [
      {
        headline: 'Broken Ruler Mental Count',
        stimulus: 'A crayon starts at the 3-inch mark on a ruler and ends at the 9-inch mark. How long is it?',
        visual: {
          kind: 'number-line',
          min: 0,
          max: 12,
          stepLabel: 'Inches',
          markers: [
            { pos: 0, label: '0 in' },
            { pos: 3, label: 'Start (3)', highlight: true },
            { pos: 9, label: 'End (9)', highlight: true },
            { pos: 12, label: '12 in' },
          ],
        },
        talkQuestions: [
          'Why is the crayon NOT 9 inches long?',
          'How do you count the inch spaces between 3 and 9?',
        ],
        revealAnswer: '6 inches',
        revealStrategies: [
          'Subtract start from end: 9 − 3 = 6 inches.',
          'Count inch spaces from 3 to 9: 3→4, 4→5, 5→6, 6→7, 7→8, 8→9 is 6 inches.',
        ],
      },
      {
        headline: 'Compare Two Ribbon Lengths',
        stimulus: 'Ribbon A is 18 cm long and Ribbon B is 11 cm long. How much longer is Ribbon A?',
        visual: { kind: 'equation-card', expression: '18 cm − 11 cm = ?', note: 'Compare the two lengths!' },
        talkQuestions: [
          'Why do we subtract instead of add when asked "how much longer"?',
          'How can you count up from 11 cm to 18 cm?',
        ],
        revealAnswer: '7 cm longer',
        revealStrategies: [
          '18 − 11 = 7 cm difference.',
          'Count up from 11 to 18: 11 + 7 = 18.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Counting Tick Marks vs. Spaces',
        stimulus: 'Elena started a ribbon at 2 cm and ended at 7 cm, then claimed it was 7 cm long. Fix her error!',
        visual: {
          kind: 'student-work',
          studentName: 'Elena',
          claim: 'The ribbon is 7 cm long because it ends on 7.',
          steps: ['Left end at 2 cm', 'Right end at 7 cm', 'Read the right end: 7 cm'],
        },
        talkQuestions: [
          'When is reading only the right end valid on a ruler?',
          'What is the true length between 2 cm and 7 cm?',
        ],
        revealAnswer: '5 cm long (7 − 2 = 5)',
        revealStrategies: [
          'Reading the right end only works when the left end starts at 0.',
          'Count the centimeter spaces from 2 to 7: 7 − 2 = 5 cm.',
        ],
      },
      {
        headline: 'Inches vs. Centimeters Unit Swap',
        stimulus: 'Sam measured one marker in inches (5 in) and again in centimeters (13 cm) and said the marker grew. Explain why Sam is mistaken.',
        visual: {
          kind: 'student-work',
          studentName: 'Sam',
          claim: '13 is bigger than 5, so the marker grew longer!',
          steps: ['Measured in inches: 5', 'Measured in cm: 13', '13 > 5'],
        },
        talkQuestions: [
          'Which unit is smaller: 1 inch or 1 centimeter?',
          'Why does a smaller unit give a larger number count for the same object?',
        ],
        revealAnswer: 'The marker stayed the same length; centimeters are smaller units so more fit along it.',
        revealStrategies: [
          '1 inch is longer than 1 centimeter (about 2.5 cm).',
          'Using smaller units (cm) takes more units to cover the exact same length.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Leaf Lengths Line Plot Data',
        stimulus: 'Look at the leaf lengths measured in centimeters. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Length (cm)', '5 cm', '6 cm', '7 cm', '8 cm', '9 cm'],
          rows: [['Leaves Measured', 'X', 'X X', 'X X X', 'X', 'X']],
        },
        talkQuestions: [
          'Which leaf length happened most often?',
          'What is the difference between the longest and shortest leaf?',
        ],
        revealAnswer: 'Most common is 7 cm; range is 4 cm (9 − 5); 8 leaves in all.',
        revealStrategies: [
          'Count total X marks: 1 + 2 + 3 + 1 + 1 = 8 leaves.',
          'Tallest stack is at 7 cm (3 leaves); longest − shortest = 9 − 5 = 4 cm.',
        ],
      },
      {
        headline: 'Same Pencil, Two Rulers',
        stimulus: 'A pencil measures 6 inches on one ruler and about 15 cm on another. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Unit Used', 'Unit Size', 'Measurement Count'],
          rows: [
            ['Inches (in)', 'Larger unit', '6'],
            ['Centimeters (cm)', 'Smaller unit', '15'],
          ],
        },
        talkQuestions: [
          'Did the physical pencil change length between the two measurements?',
          'How can you predict whether inches or centimeters will give a bigger number for a desk?',
        ],
        revealAnswer: 'The pencil is unchanged; smaller units always produce a greater measurement count.',
        revealStrategies: [
          'Inches are larger than centimeters, so fewer inches (6) cover the same pencil as 15 cm.',
          'Always check the unit label (in vs. cm) before comparing numbers!',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Length Measurements',
        stimulus: 'Compare these four length cards. Which one doesn’t belong, and why?',
        wodbItems: [
          { label: 'A', display: '4 inches', sublabel: 'Customary small unit', whyUnique: 'Only measurement written in inches instead of centimeters or feet.' },
          { label: 'B', display: '10 cm', sublabel: 'Metric unit', whyUnique: 'Only measurement written in centimeters.' },
          { label: 'C', display: '1 foot', sublabel: 'Equals 12 inches', whyUnique: 'Only measurement equal to 12 inches (1 foot).' },
          { label: 'D', display: '36 inches', sublabel: 'Equals 1 yard', whyUnique: 'Only measurement equal to 1 yard (3 feet).' },
        ],
        talkQuestions: [
          'Which measurements use customary units vs. metric units?',
          'Which measurement is shorter than a pencil?',
        ],
        revealAnswer: 'Each measurement A–D stands out by unit system or real-world size!',
        revealStrategies: [
          'B is the only metric (cm) measurement; A, C, and D are customary.',
          'D is the only length equal to 1 yard; C is the only one written as 1 foot.',
        ],
      },
      {
        headline: 'Four Measuring Tools',
        stimulus: 'Think about how we measure lengths in Grade 2. Which tool doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '12-inch Ruler', sublabel: 'Straight rigid tool', whyUnique: 'Only rigid 1-foot tool marked in inches.' },
          { label: 'B', display: 'Yardstick', sublabel: '36 inches long', whyUnique: 'Only customary tool spanning 3 feet (36 inches).' },
          { label: 'C', display: 'Meter Stick', sublabel: '100 centimeters', whyUnique: 'Only metric tool showing 100 centimeters.' },
          { label: 'D', display: 'Measuring Tape', sublabel: 'Flexible ribbon', whyUnique: 'Only flexible tool that bends around curved objects.' },
        ],
        talkQuestions: [
          'Which tool would you choose to measure around a basketball?',
          'Which tool is best for measuring a notebook in centimeters?',
        ],
        revealAnswer: 'Every measuring tool A–D has a unique length, unit, or flexibility!',
        revealStrategies: [
          'D is the only flexible tool; C is the only purely metric tool listed.',
          'A is the shortest tool (12 in); B is 3 times longer than A (36 in).',
        ],
      },
    ],
  }),

  ...buildPrompts(2, 4, '2.MD.B.6, 2.NBT.B.5', 'Addition & Subtraction on the Number Line', {
    'mental-math': [
      {
        headline: 'Friendly-Ten Forward Jumps',
        stimulus: 'Start at 28 on an open number line and jump forward +34. Where do you land?',
        visual: {
          kind: 'number-line',
          min: 0,
          max: 100,
          stepLabel: 'Open Number Line (0–100)',
          markers: [
            { pos: 0, label: '0' },
            { pos: 28, label: 'Start 28', highlight: true },
            { pos: 30, label: '30' },
            { pos: 100, label: '100' },
          ],
        },
        talkQuestions: [
          'What small jump takes 28 to the friendly ten 30?',
          'After jumping +2 to reach 30, how much of +34 is left to jump?',
        ],
        revealAnswer: '62 landing spot',
        revealStrategies: [
          'Friendly-ten bridge: 28 + 2 = 30, then 30 + 32 = 62.',
          'Tens then ones: 28 + 30 = 58, then 58 + 4 = 62.',
        ],
      },
      {
        headline: 'Backward Jumps on the Number Line',
        stimulus: 'Start at 73 and jump backward −28. What friendly jumps take you there?',
        visual: { kind: 'equation-card', expression: '73 − 28 = ?', note: 'Try jumping −20, then −3 to 50, then −5!' },
        talkQuestions: [
          'If you jump backward −20 first, where do you land?',
          'How do you split −8 to hop back cleanly through 50?',
        ],
        revealAnswer: '45 landing spot',
        revealStrategies: [
          '73 − 20 = 53, then 53 − 3 = 50, then 50 − 5 = 45.',
          'Subtract 30 and compensate +2: 73 − 30 = 43, 43 + 2 = 45.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Jumping Ones Instead of Tens',
        stimulus: 'Tessa tried to jump +20 from 46 on the number line and landed on 48. Spot her mistake!',
        visual: {
          kind: 'student-work',
          studentName: 'Tessa',
          claim: '46 + 20 = 48',
          steps: ['Start at 46', 'Take two +1 jumps: 47, 48', 'Land on 48'],
        },
        talkQuestions: [
          'What is the difference between two +1 jumps and two +10 jumps?',
          'Which digit changes when you jump +20 from 46?',
        ],
        revealAnswer: '66 (two +10 jumps from 46 reach 56 and 66)',
        revealStrategies: [
          '20 is 2 tens, not 2 ones!',
          '46 + 10 = 56, and 56 + 10 = 66.',
        ],
      },
      {
        headline: 'Counting the Start Point as 1',
        stimulus: 'Owen started at 34 and wanted to jump +5, saying "34, 35, 36, 37, 38 — I land on 38!" Fix his count.',
        visual: {
          kind: 'student-work',
          studentName: 'Owen',
          claim: '34 + 5 = 38',
          steps: ['Say 34 as step 1', 'Count 35, 36, 37, 38', 'Stop at 38'],
        },
        talkQuestions: [
          'Before you make your first hop from 34, how many spaces have you moved?',
          'Where do 5 full hops past 34 actually land?',
        ],
        revealAnswer: '39 (count the 5 hops: 35, 36, 37, 38, 39)',
        revealStrategies: [
          'The starting dot is 0 hops; only count each hop forward.',
          '34 + 5 = 39.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Two Paths from 27 to 61',
        stimulus: 'Compare two ways of jumping from 27 up to 61 on an open number line. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Strategy', 'Jumps Used', 'Total Distance?'],
          rows: [
            ['Friendly-10 Bridge', '+3 (to 30), +30 (to 60), +1 (to 61)', '?'],
            ['Tens First', '+10, +10, +10 (to 57), +4 (to 61)', '?'],
          ],
        },
        talkQuestions: [
          'How do both jump paths end at 61 even though they use different jump sizes?',
          'Which path feels easier to add in your head?',
        ],
        revealAnswer: '34 total jump in both strategies (3 + 30 + 1 = 34 and 30 + 4 = 34)',
        revealStrategies: [
          'Adding the jumps in Path 1: 3 + 30 + 1 = 34.',
          'Adding the jumps in Path 2: 10 + 10 + 10 + 4 = 34.',
        ],
      },
      {
        headline: 'Equal-Distance Shift',
        stimulus: 'Look at 52 − 29 compared with 53 − 30 on a number line. What do you notice and wonder?',
        visual: { kind: 'equation-card', expression: '52 − 29   vs.   53 − 30', note: 'Shift both numbers +1 right!' },
        talkQuestions: [
          'If both ends of a stick shift 1 space to the right, does the distance between them change?',
          'Why is 53 − 30 easier to compute mentally than 52 − 29?',
        ],
        revealAnswer: '23 difference for both (constant difference)',
        revealStrategies: [
          'Adding +1 to both 52 and 29 shifts the segment without stretching it: 53 − 30 = 23.',
          'Or jump 29 + 1 = 30, 30 + 22 = 52 -> 1 + 22 = 23.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Open Number Line Jumps',
        stimulus: 'Examine these four jump paths starting from 35. Which one doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '35 + 10 + 10', sublabel: 'Two big +10 hops', whyUnique: 'Only path using only +10 hops with zero ones hops (lands at 55).' },
          { label: 'B', display: '35 + 5 + 10', sublabel: 'Bridge to 40, then +10', whyUnique: 'Only path that bridges to a friendly 10 first (lands at 50).' },
          { label: 'C', display: '35 − 10 − 5', sublabel: 'Hopping left', whyUnique: 'Only subtraction path moving backward (left) on the number line (lands at 20).' },
          { label: 'D', display: '35 + 15', sublabel: 'Single combined hop', whyUnique: 'Only expression written as a single 2-digit jump instead of broken-apart hops.' },
        ],
        talkQuestions: [
          'Which paths land on the exact same number?',
          'Which path moves to the left instead of the right?',
        ],
        revealAnswer: 'Every path A–D is unique in direction, landing spot, or decomposition!',
        revealStrategies: [
          'C is the only backward jump; A is the only one landing at 55.',
          'B and D both land on 50, but B splits +15 into +5 + 10.',
        ],
      },
      {
        headline: 'Four Landing Numbers',
        stimulus: 'Look at the four number-line positions below. Defend which one doesn’t belong.',
        wodbItems: [
          { label: 'A', display: '40', sublabel: 'Friendly ten', whyUnique: 'Only exact multiple of 10.' },
          { label: 'B', display: '45', sublabel: 'Midpoint to 50', whyUnique: 'Only odd number and only multiple of 5 ending in 5.' },
          { label: 'C', display: '48', sublabel: '2 away from 50', whyUnique: 'Only number in the 40s whose ones digit is 8.' },
          { label: 'D', display: '52', sublabel: 'Past 50', whyUnique: 'Only number greater than 50.' },
        ],
        talkQuestions: [
          'Which number is already a friendly ten?',
          'Which numbers live between 40 and 50?',
        ],
        revealAnswer: 'Any choice A–D can be justified with place value or benchmark tens!',
        revealStrategies: [
          'A ends in 0; B is odd; D is over 50.',
          'C is 2 away from 50 while D is 2 past 50.',
        ],
      },
    ],
  }),

  ...buildPrompts(2, 5, '2.NBT.A.1–4', 'Numbers to 1,000', {
    'mental-math': [
      {
        headline: 'Bundle 10 Tens into 1 Hundred',
        stimulus: 'You have 2 hundreds, 13 tens, and 4 ones. What 3-digit number is that?',
        visual: { kind: 'equation-card', expression: '200 + 130 + 4 = ?', note: '10 tens = 1 hundred!' },
        talkQuestions: [
          'How many tens stay in the tens place after you bundle 10 tens into 1 hundred?',
          'How many hundreds do you have altogether?',
        ],
        revealAnswer: '334 standard form',
        revealStrategies: [
          '13 tens = 1 hundred + 3 tens.',
          '2 hundreds + 1 hundred = 3 hundreds, leaving 3 tens and 4 ones -> 334.',
        ],
      },
      {
        headline: 'Skip-Count Across a Century',
        stimulus: 'Start at 285 and skip-count forward by 10s three times. Where do you land?',
        visual: {
          kind: 'number-line',
          min: 250,
          max: 350,
          stepLabel: '+10 hops',
          markers: [
            { pos: 250, label: '250' },
            { pos: 285, label: 'Start 285', highlight: true },
            { pos: 350, label: '350' },
          ],
        },
        talkQuestions: [
          'What happens after 295 when you add one more 10?',
          'Does the ones digit (5) change when you skip-count by 10s?',
        ],
        revealAnswer: '315 after 3 hops (295, 305, 315)',
        revealStrategies: [
          'Count by 10s: 285 -> 295 -> 305 -> 315.',
          'Three tens is +30, and 285 + 30 = 315.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Zero Placeholder Dropped!',
        stimulus: 'Ava built 4 hundreds, 0 tens, and 7 ones, then wrote 47. Help Ava fix her place-value error.',
        visual: {
          kind: 'student-work',
          studentName: 'Ava',
          claim: '4 hundreds, 0 tens, 7 ones = 47',
          steps: ['4 hundreds', 'Skip 0 tens', 'Write 4 then 7 -> 47'],
        },
        talkQuestions: [
          'In the number 47, which place is the 4 sitting in?',
          'Why do we need a 0 in the tens place when writing 4 hundreds and 7 ones?',
        ],
        revealAnswer: '407 (0 holds the empty tens place so 4 stays in hundreds)',
        revealStrategies: [
          'In 47, the 4 means 4 tens (40), not 4 hundreds (400)!',
          'Expanded form: 400 + 0 + 7 = 407.',
        ],
      },
      {
        headline: 'Comparing Ones Instead of Hundreds',
        stimulus: 'Mateo wrote 289 > 312 because 89 is greater than 12. Explain why Mateo’s comparison is incorrect.',
        visual: {
          kind: 'student-work',
          studentName: 'Mateo',
          claim: '289 > 312',
          steps: ['Look at 89 in 289', 'Look at 12 in 312', '89 > 12, so 289 > 312'],
        },
        talkQuestions: [
          'Which place value carries the most weight in a 3-digit number?',
          'Compare the hundreds digits (2 hundreds vs. 3 hundreds) first!',
        ],
        revealAnswer: '289 < 312 (3 hundreds is greater than 2 hundreds)',
        revealStrategies: [
          'Always compare from left to right starting with hundreds: 200 < 300.',
          'Even with 89 tens/ones, 289 is still less than 300.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Skip-Counting Pattern Table',
        stimulus: 'Study the skip-counting patterns starting at 195. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Step Rule', 'Start', 'Hop 1', 'Hop 2', 'Hop 3?'],
          rows: [
            ['+5', '195', '200', '205', '?'],
            ['+10', '195', '205', '215', '?'],
            ['+100', '195', '295', '395', '?'],
          ],
        },
        talkQuestions: [
          'Which digits stay the same and which digits change in each row?',
          'Where does each row cross into the next hundred?',
        ],
        revealAnswer: '+5 -> 210; +10 -> 225; +100 -> 495',
        revealStrategies: [
          'Counting by 100s keeps the tens and ones digits (95) identical while hundreds go up by 1.',
          'Counting by 10s keeps the ones digit (5) identical.',
        ],
      },
      {
        headline: 'Same Digits, Different Values',
        stimulus: 'Look at the two 3-digit numbers 508 and 580. What do you notice and wonder?',
        visual: { kind: 'equation-card', expression: '508   vs.   580', note: 'Same three digits: 5, 0, 8' },
        talkQuestions: [
          'What is the value of the digit 8 in each number?',
          'How much greater is 580 than 508?',
        ],
        revealAnswer: '580 > 508 (8 tens = 80 vs. 8 ones = 8)',
        revealStrategies: [
          'Both have 5 hundreds (500), so compare tens: 8 tens > 0 tens.',
          '580 − 508 = 72.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Forms of 3-Digit Numbers',
        stimulus: 'Look at the four number cards below. Which one doesn’t belong, and why?',
        wodbItems: [
          { label: 'A', display: '340', sublabel: 'Standard form', whyUnique: 'Only number equal to 340 (others equal 304 or 430).' },
          { label: 'B', display: '300 + 4', sublabel: 'Expanded form', whyUnique: 'Only card written in expanded form (equals 304).' },
          { label: 'C', display: 'Three hundred four', sublabel: 'Word form', whyUnique: 'Only card written in words.' },
          { label: 'D', display: '4 hundreds, 3 tens', sublabel: 'Unit form', whyUnique: 'Only number greater than 400 (equals 430).' },
        ],
        talkQuestions: [
          'Which two cards represent the exact same value?',
          'Which card has 0 in the ones place vs. 0 in the tens place?',
        ],
        revealAnswer: 'Any card A–D can be chosen based on value or representation form!',
        revealStrategies: [
          'B and C both equal 304, but B is expanded form and C is word form.',
          'A is standard form (340), while D is unit form (430).',
        ],
      },
      {
        headline: 'Four Skip-Count Sequences',
        stimulus: 'Compare these four number patterns. Which pattern doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '120, 125, 130, 135', sublabel: 'Rule: +5', whyUnique: 'Only sequence counting by 5s.' },
          { label: 'B', display: '210, 220, 230, 240', sublabel: 'Rule: +10', whyUnique: 'Only sequence counting by 10s.' },
          { label: 'C', display: '300, 400, 500, 600', sublabel: 'Rule: +100', whyUnique: 'Only sequence counting by 100s.' },
          { label: 'D', display: '500, 490, 480, 470', sublabel: 'Rule: −10', whyUnique: 'Only sequence counting backward (decreasing).' },
        ],
        talkQuestions: [
          'Which three sequences are increasing and which one is decreasing?',
          'Which sequences share a 10-step rule?',
        ],
        revealAnswer: 'Every sequence A–D stands out by step size or direction!',
        revealStrategies: [
          'D is the only backward pattern; A is the only +5 pattern.',
          'C jumps by 100s; B is the only forward +10 pattern.',
        ],
      },
    ],
  }),

  ...buildPrompts(2, 6, '2.G.A.1–3, 2.MD.C.7–8', 'Geometry, Time, and Money', {
    'mental-math': [
      {
        headline: 'Skip-Count Coins Greatest to Least',
        stimulus: 'Count 2 quarters, 2 dimes, and 1 nickel mentally.',
        visual: { kind: 'equation-card', expression: '25¢ + 25¢ + 10¢ + 10¢ + 5¢ = ?', note: 'Start with quarters (25¢)!' },
        talkQuestions: [
          'What is the value of 2 quarters together?',
          'How do you skip-count on from 50¢ with two dimes and a nickel?',
        ],
        revealAnswer: '75 cents',
        revealStrategies: [
          '25 + 25 = 50¢, then +10 = 60¢, +10 = 70¢, +5 = 75¢.',
          'Notice 2 dimes + 1 nickel = 25¢, so this equals 3 quarters = 75¢!',
        ],
      },
      {
        headline: 'Minute Hand Skip-Count by 5s',
        stimulus: 'On an analog clock, the short hand is just past 4 and the long minute hand points at 7. What time is it?',
        visual: { kind: 'equation-card', expression: 'Hour: 4  |  Minute hand at 7 (× 5)', note: 'Count by 5s from 12!' },
        talkQuestions: [
          'How many minutes past the hour does the 6 mark stand for?',
          'What is one more 5-minute jump past 6 (at the 7 mark)?',
        ],
        revealAnswer: '4:35 on the clock',
        revealStrategies: [
          'Count by 5s around the clock: 5, 10, 15, 20, 25, 30 (at 6), 35 (at 7).',
          'So the clock reads 4:35.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Reading the Minute Numeral Directly',
        stimulus: 'Elena saw the hour hand near 9 and the minute hand pointing at 4, so she wrote 9:04. Fix her mistake!',
        visual: {
          kind: 'student-work',
          studentName: 'Elena',
          claim: '9:04',
          steps: ['Hour hand near 9', 'Minute hand points to 4', 'Wrote :04'],
        },
        talkQuestions: [
          'What does each big clock number (1, 2, 3, 4...) represent for the long minute hand?',
          'Skip-count by 5s four times from 12: what minute is at 4?',
        ],
        revealAnswer: '9:20 (4 × 5 = 20 minutes)',
        revealStrategies: [
          'Each clock number counts 5 minutes: 1→5, 2→10, 3→15, 4→20.',
          'The correct time is 9:20.',
        ],
      },
      {
        headline: 'Counting Coin Count Instead of Value',
        stimulus: 'Leo held 1 quarter, 2 dimes, and 1 penny and said he had 4 cents. What went wrong?',
        visual: {
          kind: 'student-work',
          studentName: 'Leo',
          claim: '4 cents total',
          steps: ['1 quarter + 2 dimes + 1 penny', '1 + 2 + 1 = 4 coins', 'So 4¢'],
        },
        talkQuestions: [
          'Did Leo add the coin values or just count how many coins were in his hand?',
          'What is the actual total value in cents?',
        ],
        revealAnswer: '46 cents (25 + 10 + 10 + 1)',
        revealStrategies: [
          'Each coin has its own cent value: quarter = 25¢, dime = 10¢, penny = 1¢.',
          '25 + 10 + 10 + 1 = 46¢.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Equal Shares of the Same Rectangle',
        stimulus: 'Look at three identical rectangles cut into 2, 3, and 4 equal shares. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Partition', 'Number of Shares', 'Name of 1 Share'],
          rows: [
            ['2 equal parts', '2', '1 half'],
            ['3 equal parts', '3', '1 third'],
            ['4 equal parts', '4', '1 fourth'],
          ],
        },
        talkQuestions: [
          'As you cut the same rectangle into MORE equal shares, does each share get bigger or smaller?',
          'How many halves, thirds, or fourths make 1 whole rectangle?',
        ],
        revealAnswer: 'More equal shares means smaller pieces (2 halves = 3 thirds = 4 fourths = 1 whole)',
        revealStrategies: [
          'Cutting a whole into 4 fourths makes smaller pieces than cutting into 2 halves.',
          'All shares in a partition must have equal size/area even if shaped differently.',
        ],
      },
      {
        headline: 'Two Ways to Make 50 Cents',
        stimulus: 'Compare two coin sets that both make 50¢. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Coin Set', 'Coins Used', 'Coin Count'],
          rows: [
            ['Set A', '2 quarters', '2 coins'],
            ['Set B', '5 dimes', '5 coins'],
            ['Set C', '1 quarter, 2 dimes, 1 nickel', '4 coins'],
          ],
        },
        talkQuestions: [
          'Why do all three sets have the same money value even though they have different coin counts?',
          'Can you invent a fourth combination that equals 50¢?',
        ],
        revealAnswer: 'Different coin combinations can equal the exact same value (50¢)',
        revealStrategies: [
          'Set A: 25 + 25 = 50¢; Set B: 10 × 5 = 50¢; Set C: 25 + 20 + 5 = 50¢.',
          'Using 10 nickels or 50 pennies also equals 50¢.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Classroom Shapes',
        stimulus: 'Compare these four geometric figures. Which one doesn’t belong, and why?',
        wodbItems: [
          { label: 'A', display: 'Triangle', sublabel: '3 sides, 3 angles', whyUnique: 'Only shape with 3 sides and 3 angles.' },
          { label: 'B', display: 'Quadrilateral', sublabel: '4 sides, 4 angles', whyUnique: 'Only 2D shape with 4 sides.' },
          { label: 'C', display: 'Hexagon', sublabel: '6 sides, 6 angles', whyUnique: 'Only flat polygon with 6 sides.' },
          { label: 'D', display: 'Cube', sublabel: '6 square faces', whyUnique: 'Only 3-dimensional solid shape (others are 2D flat shapes).' },
        ],
        talkQuestions: [
          'Which shapes are flat 2D polygons vs. solid 3D figures?',
          'How do sides and angles compare on every 2D polygon?',
        ],
        revealAnswer: 'Every figure A–D is unique by dimension or side count!',
        revealStrategies: [
          'D is the only 3D solid (with 6 square faces); A, B, and C are flat 2D shapes.',
          'A has 3 sides, B has 4 sides, and C has 6 sides.',
        ],
      },
      {
        headline: 'Four US Coins',
        stimulus: 'Look closely at the four coins below. Which coin doesn’t belong?',
        wodbItems: [
          { label: 'A', display: 'Penny (1¢)', sublabel: 'Copper color', whyUnique: 'Only copper-colored coin and only 1¢ coin.' },
          { label: 'B', display: 'Nickel (5¢)', sublabel: 'Smooth silver edge', whyUnique: 'Only 5¢ coin (larger in size than a dime).' },
          { label: 'C', display: 'Dime (10¢)', sublabel: 'Smallest coin', whyUnique: 'Only 10¢ coin and smallest physical coin.' },
          { label: 'D', display: 'Quarter (25¢)', sublabel: 'Largest coin', whyUnique: 'Only 25¢ coin and largest coin.' },
        ],
        talkQuestions: [
          'Why is the smallest coin NOT the coin with the smallest value?',
          'Which coins have values that are multiples of 5¢?',
        ],
        revealAnswer: 'Every coin A–D stands out by color, size, or cent value!',
        revealStrategies: [
          'A is the only copper coin and the only value not divisible by 5.',
          'C is physically smaller than B even though 10¢ > 5¢.',
        ],
      },
    ],
  }),

  ...buildPrompts(2, 7, '2.NBT.B.7–9, 2.OA.C.3–4', 'Add & Subtract Within 1,000 & Equal Groups', {
    'mental-math': [
      {
        headline: 'Add 3-Digit Numbers by Place Value',
        stimulus: 'Add 245 + 138 mentally by combining hundreds, tens, and ones.',
        visual: { kind: 'equation-card', expression: '245 + 138 = ?', note: 'Watch the ones: 5 + 8 = 13!' },
        talkQuestions: [
          'What happens when you combine 5 ones and 8 ones?',
          'How do the hundreds and tens combine after bundling 10 ones?',
        ],
        revealAnswer: '383 sum',
        revealStrategies: [
          '200 + 100 = 300; 40 + 30 = 70; 5 + 8 = 13 -> 300 + 70 + 13 = 383.',
          'Friendly bridge: 245 + 100 = 345, + 30 = 375, + 8 = 383.',
        ],
      },
      {
        headline: 'Repeated Addition on a 5×5 Array',
        stimulus: 'A tile board has 4 rows with 5 tiles in each row. How many tiles cover the board?',
        visual: { kind: 'array', rows: 4, cols: 5, caption: '4 rows of 5 tiles' },
        talkQuestions: [
          'What repeated addition equation adds each row?',
          'Can you also add by columns (5 columns of 4)?',
        ],
        revealAnswer: '20 tiles',
        revealStrategies: [
          'By rows: 5 + 5 + 5 + 5 = 20 tiles.',
          'By columns: 4 + 4 + 4 + 4 + 4 = 20 tiles.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Adding Rows + Columns on an Array',
        stimulus: 'Noah saw a 3-by-5 tile array and wrote 3 + 5 = 8 tiles. Find and fix Noah’s mistake.',
        visual: {
          kind: 'student-work',
          studentName: 'Noah',
          claim: '3 rows of 5 tiles = 8 tiles.',
          steps: ['3 rows', '5 tiles in each row', '3 + 5 = 8'],
        },
        talkQuestions: [
          'Does 3 + 5 count all 3 rows of 5 tiles?',
          'What repeated addition equation shows 3 rows of 5?',
        ],
        revealAnswer: '15 tiles (5 + 5 + 5 = 15)',
        revealStrategies: [
          'Each of the 3 rows holds 5 tiles: 5 + 5 + 5 = 15 tiles.',
          'Adding 3 + 5 only counts 1 row + 1 column number instead of every row.',
        ],
      },
      {
        headline: 'Zero-Borrowing Trap in 500 − 264',
        stimulus: 'Priya solved 500 − 264 and got 346. Check her tens place after borrowing across 0!',
        visual: {
          kind: 'student-work',
          studentName: 'Priya',
          claim: '500 − 264 = 346',
          steps: ['Unbundle 1 hundred into 10 tens', 'Give 1 ten to ones (10 − 4 = 6)', 'Keep 10 tens (10 − 6 = 4) and 5 hundreds (5 − 2 = 3)'],
        },
        talkQuestions: [
          'If 5 hundreds gave 1 hundred to the tens, how many hundreds remain?',
          'And if 10 tens gave 1 ten to the ones, how many tens remain?',
        ],
        revealAnswer: '236 (4 hundreds, 9 tens, 10 ones minus 264)',
        revealStrategies: [
          '500 unbundles to 4 hundreds, 9 tens, and 10 ones.',
          '4 − 2 = 2 hundreds, 9 − 6 = 3 tens, 10 − 4 = 6 ones -> 236.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Odd and Even Doubles Table',
        stimulus: 'Look at how numbers up to 20 split into two equal groups. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Number', 'Two Equal Groups (+ Leftover)', 'Even or Odd?'],
          rows: [
            ['12', '6 + 6', '?'],
            ['13', '6 + 6 + 1', '?'],
            ['16', '8 + 8', '?'],
            ['17', '8 + 8 + 1', '?'],
          ],
        },
        talkQuestions: [
          'Which numbers split into an exact doubles sum with 0 left over?',
          'What happens to the ones digit of every even number?',
        ],
        revealAnswer: '12 and 16 are Even (exact doubles); 13 and 17 are Odd (1 left over)',
        revealStrategies: [
          'Even numbers always pair up cleanly (n = k + k) and end in 0, 2, 4, 6, or 8.',
          'Odd numbers always leave 1 extra counter (n = k + k + 1).',
        ],
      },
      {
        headline: 'Two Ways to Read an Array',
        stimulus: 'Look at this 3 × 4 array. What repeated addition equations can you write for it?',
        visual: { kind: 'array', rows: 3, cols: 4, caption: '3 rows and 4 columns' },
        talkQuestions: [
          'How do you write the equation by adding each row across?',
          'How do you write the equation by adding each column down?',
        ],
        revealAnswer: '12 tiles (4 + 4 + 4 = 12 and 3 + 3 + 3 + 3 = 12)',
        revealStrategies: [
          'Adding 3 rows of 4: 4 + 4 + 4 = 12.',
          'Adding 4 columns of 3: 3 + 3 + 3 + 3 = 12.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Numbers for Odd & Even',
        stimulus: 'Look at these four numbers up to 20. Which one doesn’t belong, and why?',
        wodbItems: [
          { label: 'A', display: '10', sublabel: '5 + 5', whyUnique: 'Only even number ending in 0 (one full 10).' },
          { label: 'B', display: '14', sublabel: '7 + 7', whyUnique: 'Only number between 11 and 15 (7 pairs).' },
          { label: 'C', display: '15', sublabel: '7 + 7 + 1', whyUnique: 'Only odd number (has 1 leftover when paired by 2s).' },
          { label: 'D', display: '18', sublabel: '9 + 9', whyUnique: 'Only number greater than 16 (9 pairs).' },
        ],
        talkQuestions: [
          'Which three numbers can be written as an exact doubles sum?',
          'Which number leaves 1 counter unpaired on a 20-frame?',
        ],
        revealAnswer: 'Every number A–D can be chosen based on parity, size, or 10-frame pairs!',
        revealStrategies: [
          'C is the only odd number (7 + 7 + 1); A, B, and D are all even.',
          'A is the only multiple of 10; D is the greatest (9 + 9).',
        ],
      },
      {
        headline: 'Four 3-Digit Operations',
        stimulus: 'Compare these four 3-digit expressions. Which one doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '312 + 145', sublabel: 'No bundling needed', whyUnique: 'Only addition problem with zero regrouping (457).' },
          { label: 'B', display: '348 + 175', sublabel: 'Bundle ones & tens', whyUnique: 'Only addition problem needing double regrouping (523).' },
          { label: 'C', display: '600 − 245', sublabel: 'Unbundle across 0', whyUnique: 'Only subtraction problem (355).' },
          { label: 'D', display: '250 + 250', sublabel: 'Doubles hundreds', whyUnique: 'Only exact doubles sum making 500.' },
        ],
        talkQuestions: [
          'Which expressions require regrouping (bundling or unbundling)?',
          'Which expression uses subtraction instead of addition?',
        ],
        revealAnswer: 'Any expression A–D stands out by operation, regrouping, or doubles!',
        revealStrategies: [
          'C is the only subtraction; A is the only problem with zero regrouping.',
          'D is the only exact doubles sum (250 + 250 = 500); B regroups twice.',
        ],
      },
    ],
  }),
];
