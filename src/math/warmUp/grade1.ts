import { buildPrompts, type WarmUpPrompt } from './types.ts';

export const G1_WARM_UP_PROMPTS: readonly WarmUpPrompt[] = [
  ...buildPrompts(1, 1, '1.OA.C.5, 1.OA.C.6, 1.MD.C.4', 'Add, Subtract & Organize Data', {
    'mental-math': [
      {
        headline: 'Partners of 10 on a 10-Frame',
        stimulus: 'A 10-frame already holds 6 red counters. How many yellow counters fill the rest of the frame to make 10?',
        visual: { kind: 'equation-card', expression: '6 + ? = 10', note: 'One full row of 5 plus 1 more is filled!' },
        talkQuestions: [
          'How many empty boxes stay open in the second row of the 10-frame?',
          'How does knowing 6 + 4 = 10 help you solve 10 − 6?',
        ],
        revealAnswer: '4 counters',
        revealStrategies: [
          'Count the open squares on the 10-frame: 4 empty spots remain.',
          'Think partners of 10: 6 and 4 make 10.',
        ],
      },
      {
        headline: 'Count Back Within 10',
        stimulus: 'Start with 9 counters on a 10-frame and take away 3. How many counters remain?',
        visual: { kind: 'equation-card', expression: '9 − 3 = ?', note: 'Try counting back 3 from 9!' },
        talkQuestions: [
          'What numbers do you say as you count back 3 steps from 9?',
          'How could 6 + 3 = 9 help you check your answer?',
        ],
        revealAnswer: '6 counters',
        revealStrategies: [
          'Count back 3 from 9: 8, 7, 6 — 6 counters remain.',
          'Related addition fact: 6 + 3 = 9, so 9 − 3 = 6.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Compare vs. Combine Class Votes',
        stimulus: 'Maya read a class chart showing 7 votes for Apples and 3 votes for Bananas, then claimed Apples got 10 more votes. Spot her mistake!',
        visual: {
          kind: 'student-work',
          studentName: 'Maya',
          claim: 'Apples got 10 more votes than Bananas.',
          steps: ['Apples = 7 votes', 'Bananas = 3 votes', '7 + 3 = 10'],
        },
        talkQuestions: [
          'What does 7 + 3 actually tell us about the class votes?',
          'What should Maya do to find how many MORE votes Apples got than Bananas?',
        ],
        revealAnswer: '4 more votes (7 − 3 = 4)',
        revealStrategies: [
          'Subtract to compare two categories: 7 − 3 = 4 more votes.',
          '10 is the combined total of Apples and Bananas together.',
        ],
      },
      {
        headline: 'Counting the Starting Number as 1',
        stimulus: 'Leo wanted to count on 3 more from 4 to solve 4 + 3. He counted "4, 5, 6" and wrote 6. Fix his count!',
        visual: {
          kind: 'student-work',
          studentName: 'Leo',
          claim: '4 + 3 = 6',
          steps: ['Start at 4', 'Say "4, 5, 6" (three numbers)', 'Stop at 6'],
        },
        talkQuestions: [
          'When you say "4", have you added any new counters yet?',
          'Which three numbers do you say AFTER 4 when counting on 3?',
        ],
        revealAnswer: '7 counters (count 5, 6, 7 after 4)',
        revealStrategies: [
          'Hold 4 in your head and count on 3 more: 5, 6, 7.',
          '4 + 3 = 7.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Class Pets Tally & 1:1 Chart',
        stimulus: 'Look at the 3-category pet survey (each ● = 1 vote). What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Pet', '1:1 Votes', 'Count?'],
          rows: [
            ['Dogs', '● ● ● ● ● ● ●', '?'],
            ['Cats', '● ● ● ● ●', '?'],
            ['Fish', '● ●', '?'],
          ],
        },
        talkQuestions: [
          'Which pet got the most votes and which got the fewest votes?',
          'How many more votes did Dogs get than Fish?',
        ],
        revealAnswer: 'Dogs: 7, Cats: 5, Fish: 2 (5 more Dogs than Fish)',
        revealStrategies: [
          'Count 1 vote per dot: 7 Dogs, 5 Cats, and 2 Fish.',
          '7 − 2 = 5 more Dogs than Fish; 7 + 5 + 2 = 14 total votes.',
        ],
      },
      {
        headline: 'Fact Partners of 10',
        stimulus: 'Look at these two equations with 4 and 10. What do you notice and wonder?',
        visual: { kind: 'equation-card', expression: '4 + ? = 10   |   10 − 4 = ?', note: 'Both use the same 10-frame!' },
        talkQuestions: [
          'How can one 10-frame show both addition and subtraction at the same time?',
          'Why is the missing number the same in both equations?',
        ],
        revealAnswer: '6 missing part',
        revealStrategies: [
          '4 + 6 = 10 and 10 − 4 = 6 share the same two parts (4 and 6) of 10.',
          'Filling 4 boxes on a 10-frame leaves 6 empty boxes.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Numbers on a 10-Frame',
        stimulus: 'Compare these four numbers within 10. Which one doesn’t belong, and why?',
        wodbItems: [
          { label: 'A', display: '5', sublabel: 'One full top row', whyUnique: 'Only number that fills exactly one full row of 5.' },
          { label: 'B', display: '6', sublabel: '5 + 1', whyUnique: 'Only even number less than 10.' },
          { label: 'C', display: '9', sublabel: 'One away from 10', whyUnique: 'Only number with exactly 1 empty box on a 10-frame.' },
          { label: 'D', display: '10', sublabel: 'Full 10-frame', whyUnique: 'Only two-digit number (fills the whole 10-frame).' },
        ],
        talkQuestions: [
          'Which numbers fill at least one complete row of 5?',
          'Which number leaves zero empty boxes on a 10-frame?',
        ],
        revealAnswer: 'Every number A–D stands out by 10-frame rows, digits, or parity!',
        revealStrategies: [
          'D is the only 2-digit number (10); A is exactly half of 10 (5).',
          'B is the only even number under 10; C is 1 less than 10.',
        ],
      },
      {
        headline: 'Four Facts Within 10',
        stimulus: 'Look closely at these four facts. Defend why any one of them doesn’t belong.',
        wodbItems: [
          { label: 'A', display: '3 + 3', sublabel: 'Doubles fact', whyUnique: 'Only doubles fact (both addends match, equals 6).' },
          { label: 'B', display: '4 + 5', sublabel: 'Near-doubles', whyUnique: 'Only expression with an odd answer (9).' },
          { label: 'C', display: '10 − 2', sublabel: 'Subtraction', whyUnique: 'Only subtraction expression (equals 8).' },
          { label: 'D', display: '5 + 5', sublabel: 'Makes 10', whyUnique: 'Only expression whose total is 10.' },
        ],
        talkQuestions: [
          'Which expressions use addition vs. subtraction?',
          'Which expression equals an odd number?',
        ],
        revealAnswer: 'Each fact A–D can be chosen using operation, doubles, or parity!',
        revealStrategies: [
          'C is the only subtraction; B is the only odd result (9).',
          'D is the only sum equal to 10; A equals 6.',
        ],
      },
    ],
  }),

  ...buildPrompts(1, 2, '1.OA.A.1–2, 1.OA.B.4, 1.OA.D.7–8', 'Addition & Subtraction Stories', {
    'mental-math': [
      {
        headline: 'Three Addends: Make a 10 First',
        stimulus: 'Add 7 + 4 + 3 mentally. Which two numbers team up nicely first?',
        visual: { kind: 'equation-card', expression: '7 + 4 + 3 = ?', note: 'Look for a partner pair that makes 10!' },
        talkQuestions: [
          'Which two addends add up to 10?',
          'Once you group 7 + 3 = 10, what is left to add?',
        ],
        revealAnswer: '14 counters',
        revealStrategies: [
          'Group partners of 10 first: (7 + 3) + 4 = 10 + 4 = 14.',
          'Add left to right: 7 + 4 = 11, then 11 + 3 = 14.',
        ],
      },
      {
        headline: 'True or False Balance Scale',
        stimulus: 'Is the equation 5 + 3 = 4 + 4 true or false? Explain without guessing!',
        visual: { kind: 'equation-card', expression: '5 + 3 = 4 + 4', note: 'Find the value of BOTH sides!' },
        talkQuestions: [
          'What is the value of the left pan (5 + 3)?',
          'What is the value of the right pan (4 + 4)?',
        ],
        revealAnswer: 'True (both sides equal 8)',
        revealStrategies: [
          'Left side: 5 + 3 = 8. Right side: 4 + 4 = 8. Since 8 = 8, the equation is true.',
          'Move 1 from 5 to 3 and 5 + 3 turns directly into 4 + 4!',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Equal Sign Means "Same Value" Check',
        stimulus: 'Elena saw 5 + 3 = ? + 2 and wrote 8 in the box. Help Elena check both sides of the equal sign!',
        visual: {
          kind: 'student-work',
          studentName: 'Elena',
          claim: '5 + 3 = 8 + 2',
          steps: ['Add left side: 5 + 3 = 8', 'Put 8 right after the = sign'],
        },
        talkQuestions: [
          'If Elena puts 8 in the box, what does the right side (8 + 2) equal?',
          'What number + 2 balances 8 on the left side?',
        ],
        revealAnswer: '6 missing number (8 = 6 + 2)',
        revealStrategies: [
          'The = sign means both sides must have the same value: 5 + 3 = 8, so ? + 2 = 8.',
          'Since 6 + 2 = 8, the missing number is 6.',
        ],
      },
      {
        headline: 'Unknown Addend Story Check',
        stimulus: 'Noah read: "8 birds are on a wire. More fly in. Now there are 13 birds." He added 8 + 13 = 21. Fix his mistake!',
        visual: {
          kind: 'student-work',
          studentName: 'Noah',
          claim: '21 more birds flew in.',
          steps: ['Start: 8 birds', 'Now: 13 birds', '8 + 13 = 21'],
        },
        talkQuestions: [
          'In this story, is 13 the total whole or one of the small parts?',
          'Can 21 more birds fly in if the final total is only 13?',
        ],
        revealAnswer: '5 birds (8 + 5 = 13)',
        revealStrategies: [
          '13 is the whole and 8 is one part: 8 + ? = 13.',
          'Count on from 8 to 13 (or subtract 13 − 8) to get 5.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Balance Scale Equations Table',
        stimulus: 'Test each equation on a balance scale. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Equation', 'Left Value', 'Right Value', 'True or False?'],
          rows: [
            ['6 + 2 = 4 + 4', '8', '8', '?'],
            ['9 = 4 + 5', '9', '9', '?'],
            ['7 + 3 = 7 + 4', '10', '11', '?'],
          ],
        },
        talkQuestions: [
          'Can a true equation have just one number on the left side like 9 = 4 + 5?',
          'Why is 7 + 3 = 7 + 4 false?',
        ],
        revealAnswer: 'First two are True; 7 + 3 = 7 + 4 is False',
        revealStrategies: [
          'An equation is true whenever both sides have the exact same value.',
          '10 does not equal 11, so 7 + 3 = 7 + 4 is false.',
        ],
      },
      {
        headline: 'Number Bond Unknown Part',
        stimulus: 'A number bond has Whole = 14 and Known Part = 9. What do you notice and wonder?',
        visual: { kind: 'equation-card', expression: '9 + ? = 14   |   14 − 9 = ?', note: 'Same whole (14) and part (9)!' },
        talkQuestions: [
          'How can adding up from 9 to 10 help you find the missing part?',
          'Why does 14 − 9 give the same number as 9 + ? = 14?',
        ],
        revealAnswer: '5 missing part',
        revealStrategies: [
          '9 + 1 = 10 and 10 + 4 = 14, so 1 + 4 = 5.',
          'Whole 14 splits into parts 9 and 5.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Equations Around 7',
        stimulus: 'Look at these four equations. Which one doesn’t belong, and why?',
        wodbItems: [
          { label: 'A', display: '3 + 4 = 7', sublabel: 'Standard form', whyUnique: 'Only equation with the single total on the right.' },
          { label: 'B', display: '7 = 3 + 4', sublabel: 'Total on left', whyUnique: 'Only true equation with the single total on the left.' },
          { label: 'C', display: '5 + 2 = 4 + 3', sublabel: 'Two expressions', whyUnique: 'Only equation with addition on both sides.' },
          { label: 'D', display: '5 + 2 = 8', sublabel: 'Check both sides', whyUnique: 'Only FALSE equation (7 does not equal 8).' },
        ],
        talkQuestions: [
          'Which equations are true and which one is false?',
          'Why is B still true even though the sum comes first?',
        ],
        revealAnswer: 'Every equation A–D stands out by truth value or layout!',
        revealStrategies: [
          'D is the only false equation; C adds on both sides.',
          'B puts the single number 7 first; A puts 7 last.',
        ],
      },
      {
        headline: 'Four 3-Addend Sums',
        stimulus: 'Compare these four 3-addend expressions. Pick one that doesn’t belong.',
        wodbItems: [
          { label: 'A', display: '6 + 4 + 2', sublabel: 'Make 10 with 6 + 4', whyUnique: 'Only sum equal to 12 with a make-10 pair.' },
          { label: 'B', display: '5 + 5 + 3', sublabel: 'Doubles make 10', whyUnique: 'Only odd total (13).' },
          { label: 'C', display: '7 + 3 + 4', sublabel: 'Make 10 with 7 + 3', whyUnique: 'Only total equal to 14.' },
          { label: 'D', display: '4 + 4 + 4', sublabel: 'Three equal addends', whyUnique: 'Only expression with all three addends identical (no make-10 pair).' },
        ],
        talkQuestions: [
          'Which expressions contain two numbers that make 10?',
          'Which expression has three equal addends?',
        ],
        revealAnswer: 'Any expression A–D is unique by sum, parity, or make-10 pairs!',
        revealStrategies: [
          'D has three equal 4s and no 10-pair; B is the only odd sum (13).',
          'C sums to 14; A sums to 12 with 6 + 4 = 10.',
        ],
      },
    ],
  }),

  ...buildPrompts(1, 3, '1.OA.B.3, 1.OA.C.6', 'Add & Subtract Within 20', {
    'mental-math': [
      {
        headline: 'Make-a-10 on a Double 10-Frame',
        stimulus: 'Fill one 10-frame first to solve 8 + 5 mentally.',
        visual: { kind: 'equation-card', expression: '8 + 5 = ?', note: 'How many does 8 borrow from 5 to reach 10?' },
        talkQuestions: [
          'How many counters move from 5 to fill the first 10-frame with 8?',
          'How many counters stay in the second 10-frame?',
        ],
        revealAnswer: '13 counters',
        revealStrategies: [
          'Make a 10: 8 + 2 = 10, then 10 + 3 = 13.',
          'Count on from 8: 9, 10, 11, 12, 13.',
        ],
      },
      {
        headline: 'Back to 10 on a Rekenrek',
        stimulus: 'Start at 14 beads on a 20-bead rekenrek and take away 6. How does stepping back to 10 help?',
        visual: { kind: 'equation-card', expression: '14 − 6 = ?', note: 'Take away 4 first to land cleanly on 10!' },
        talkQuestions: [
          'If you slide back 4 beads from 14 to reach 10, how many more of the 6 do you still take away?',
          'What is 10 minus that leftover amount?',
        ],
        revealAnswer: '8 remaining',
        revealStrategies: [
          'Step back to 10: 14 − 4 = 10, then 10 − 2 = 8.',
          'Think addition: 6 + 8 = 14, so 14 − 6 = 8.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Double-Counting the Make-10 Bridge',
        stimulus: 'Priya solved 9 + 6 by turning 9 into 10, then answered 16. Find the extra counter!',
        visual: {
          kind: 'student-work',
          studentName: 'Priya',
          claim: '9 + 6 = 16',
          steps: ['Turn 9 into 10', 'Add all 6 counters', '10 + 6 = 16'],
        },
        talkQuestions: [
          'Where did the 1 counter that turned 9 into 10 come from?',
          'If 1 counter moved out of 6, how many counters are left in the second group?',
        ],
        revealAnswer: '15 total (10 + 5)',
        revealStrategies: [
          'Split 6 into 1 + 5: 9 + 1 = 10, and 10 + 5 = 15.',
          'Priya forgot to subtract 1 from 6 after giving 1 to 9.',
        ],
      },
      {
        headline: 'Backwards Subtraction on 15 − 7',
        stimulus: 'Mateo solved 15 − 7 and wrote 12 because "7 minus 5 is 2." Explain why that does not work!',
        visual: {
          kind: 'student-work',
          studentName: 'Mateo',
          claim: '15 − 7 = 12',
          steps: ['Keep the 1 ten', 'Flip 5 − 7 to 7 − 5 = 2', 'Write 12'],
        },
        talkQuestions: [
          'When you subtract 7 from 15, should the answer be greater than 10 or less than 10?',
          'How do you step back through 10 to solve 15 − 7?',
        ],
        revealAnswer: '8 remaining (15 − 5 − 2)',
        revealStrategies: [
          'You cannot flip 5 − 7 into 7 − 5; subtract 5 to reach 10, then 2 more: 10 − 2 = 8.',
          'Check by adding: 8 + 7 = 15.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Turn-Around Facts Table (Commutative Property)',
        stimulus: 'Compare 8 + 5 and 5 + 8 on a double 10-frame. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Expression', 'First Addend', 'Second Addend', 'Total?'],
          rows: [
            ['8 + 5', '8 counters', '5 counters', '?'],
            ['5 + 8', '5 counters', '8 counters', '?'],
          ],
        },
        talkQuestions: [
          'Why do both rows give the exact same sum?',
          'Which order (starting at 8 or starting at 5) feels faster for making 10?',
        ],
        revealAnswer: '13 in both rows (order of addends does not change the sum)',
        revealStrategies: [
          'Swapping addends keeps the same total: 8 + 5 = 5 + 8 = 13.',
          'Starting from the bigger number (8) takes fewer steps to reach 10.',
        ],
      },
      {
        headline: 'Think Addition Within 20',
        stimulus: 'Look at 8 + ? = 14 and 14 − 8 = ? together. What do you notice and wonder?',
        visual: { kind: 'equation-card', expression: '8 + ? = 14   |   14 − 8 = ?', note: 'Jump 8 -> 10 -> 14!' },
        talkQuestions: [
          'How many steps take 8 up to 10, and then 10 up to 14?',
          'How does knowing 8 + 6 = 14 solve 14 − 8 right away?',
        ],
        revealAnswer: '6 missing part',
        revealStrategies: [
          '8 + 2 = 10 and 10 + 4 = 14, so 2 + 4 = 6.',
          'Because 8 + 6 = 14, 14 − 8 = 6.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Sums Making 13',
        stimulus: 'Examine these four expressions within 20. Which one doesn’t belong, and why?',
        wodbItems: [
          { label: 'A', display: '6 + 6', sublabel: 'Doubles fact', whyUnique: 'Only expression whose total is 12 instead of 13.' },
          { label: 'B', display: '7 + 6', sublabel: 'Near-doubles', whyUnique: 'Only near-doubles pair (consecutive numbers 7 and 6).' },
          { label: 'C', display: '9 + 4', sublabel: 'Make-a-10 from 9', whyUnique: 'Only expression starting with 9.' },
          { label: 'D', display: '10 + 3', sublabel: 'Ten and ones', whyUnique: 'Only expression already starting with a full 10.' },
        ],
        talkQuestions: [
          'Which expressions add up to 13?',
          'Which card uses a full 10 already?',
        ],
        revealAnswer: 'Every expression A–D can be defended by total or strategy!',
        revealStrategies: [
          'A equals 12 while B, C, and D equal 13.',
          'D starts with 10; C starts with 9; B uses near-doubles.',
        ],
      },
      {
        headline: 'Four Teen Subtraction Cards',
        stimulus: 'Look at these four subtraction expressions. Pick one that stands out.',
        wodbItems: [
          { label: 'A', display: '13 − 3', sublabel: 'Lands on 10', whyUnique: 'Only difference equal to 10 (removes only the ones).' },
          { label: 'B', display: '15 − 7', sublabel: 'Crosses 10', whyUnique: 'Only difference equal to 8.' },
          { label: 'C', display: '18 − 9', sublabel: 'Half of a double', whyUnique: 'Only subtraction using a doubles fact (9 + 9 = 18).' },
          { label: 'D', display: '12 − 2', sublabel: 'Also lands on 10', whyUnique: 'Only card starting from 12 (smallest starting number).' },
        ],
        talkQuestions: [
          'Which cards cross backward below 10?',
          'Which cards land right on 10?',
        ],
        revealAnswer: 'Any choice A–D is unique by starting number, answer, or strategy!',
        revealStrategies: [
          'B and C cross below 10 (8 and 9); A and D land on 10.',
          'C is a doubles fact (18 − 9 = 9); D starts at 12.',
        ],
      },
    ],
  }),

  ...buildPrompts(1, 4, '1.NBT.A.1, 1.NBT.B.2–3', 'Numbers to 99 & Place Value', {
    'mental-math': [
      {
        headline: 'Build from Tens and Ones',
        stimulus: 'You have 4 tens rods and 7 ones cubes. What two-digit number do they represent?',
        visual: { kind: 'equation-card', expression: '4 tens + 7 ones = ?', note: '4 tens = 40!' },
        talkQuestions: [
          'What is the value of 4 tens rods?',
          'How do 40 and 7 combine in standard form?',
        ],
        revealAnswer: '47 (forty-seven)',
        revealStrategies: [
          '4 tens = 40 and 7 ones = 7, so 40 + 7 = 47.',
          'Write 4 in the tens place and 7 in the ones place: 47.',
        ],
      },
      {
        headline: 'Count Forward Past 100',
        stimulus: 'Start at 98 on the 120-chart and count forward 4 numbers. What are the last two numbers you say?',
        visual: {
          kind: 'number-line',
          min: 95,
          max: 110,
          stepLabel: 'Count by 1s',
          markers: [
            { pos: 95, label: '95' },
            { pos: 98, label: 'Start 98', highlight: true },
            { pos: 100, label: '100' },
            { pos: 110, label: '110' },
          ],
        },
        talkQuestions: [
          'What number comes right after 99?',
          'What comes after 100 as you keep counting by 1s?',
        ],
        revealAnswer: '101 and 102 (99, 100, 101, 102)',
        revealStrategies: [
          'Count on from 98: 99, 100, 101, 102.',
          'Notice 100 is followed by 101 (one hundred one), not 200.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Swapped Tens and Ones Digits',
        stimulus: 'Tessa saw 3 tens rods and 8 ones cubes and wrote 83. Help Tessa fix the place-value swap!',
        visual: {
          kind: 'student-work',
          studentName: 'Tessa',
          claim: '3 tens and 8 ones = 83',
          steps: ['Count 3 tens rods', 'Count 8 ones cubes', 'Put 8 first and 3 second -> 83'],
        },
        talkQuestions: [
          'Which place is on the left in a two-digit number: tens or ones?',
          'How much is 83 compared to 3 tens and 8 ones?',
        ],
        revealAnswer: '38 (3 goes in the tens place, 8 goes in the ones place)',
        revealStrategies: [
          'Tens always go on the left: 3 tens = 30, plus 8 ones = 38.',
          '83 means 8 tens and 3 ones, which is much larger.',
        ],
      },
      {
        headline: 'Comparing Ones Before Tens',
        stimulus: 'Owen wrote 49 > 62 because "9 is bigger than 2." Explain why Owen’s comparison is incorrect.',
        visual: {
          kind: 'student-work',
          studentName: 'Owen',
          claim: '49 > 62',
          steps: ['Ones in 49 is 9', 'Ones in 62 is 2', '9 > 2, so 49 > 62'],
        },
        talkQuestions: [
          'Which place value tells more about size: tens or ones?',
          'Compare 4 tens (40) against 6 tens (60)!',
        ],
        revealAnswer: '49 < 62 (6 tens is greater than 4 tens)',
        revealStrategies: [
          'Always compare tens first: 4 tens (40) is less than 6 tens (60).',
          'So 49 < 62.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: '120-Chart Neighborhood Patterns',
        stimulus: 'Look at the neighbors of 45 and 78 on a 120-chart. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Number', '+1 (Right)', '+10 (Down)', '−10 (Up)?'],
          rows: [
            ['45', '46', '55', '?'],
            ['78', '79', '88', '?'],
          ],
        },
        talkQuestions: [
          'Which digit changes when you move down 1 row (+10) or up 1 row (−10)?',
          'What happens to the ones digit when you jump +10 or −10?',
        ],
        revealAnswer: '35 (above 45) and 68 (above 78)',
        revealStrategies: [
          'Moving up 1 row subtracts 1 ten while keeping the ones digit identical: 45 − 10 = 35, 78 − 10 = 68.',
          'Check by adding 10 back down one row: 35 + 10 = 45 and 68 + 10 = 78.',
        ],
      },
      {
        headline: 'Same Two Digits: 37 vs. 73',
        stimulus: 'Compare 37 and 73 built with base-ten blocks. What do you notice and wonder?',
        visual: { kind: 'equation-card', expression: '37   vs.   73', note: 'Both use digits 3 and 7!' },
        talkQuestions: [
          'How many tens rods are in 37 vs. 73?',
          'Which number is greater and why?',
        ],
        revealAnswer: '73 > 37 (7 tens is greater than 3 tens)',
        revealStrategies: [
          '37 = 3 tens + 7 ones; 73 = 7 tens + 3 ones.',
          '70 is greater than 30, so 73 > 37.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Two-Digit Numbers',
        stimulus: 'Compare 16, 40, 47, and 74. Which one doesn’t belong, and why?',
        wodbItems: [
          { label: 'A', display: '16', sublabel: '1 ten + 6 ones', whyUnique: 'Only teen number (less than 20).' },
          { label: 'B', display: '40', sublabel: '4 tens + 0 ones', whyUnique: 'Only exact decade multiple ending in 0.' },
          { label: 'C', display: '47', sublabel: '4 tens + 7 ones', whyUnique: 'Only odd number shown.' },
          { label: 'D', display: '74', sublabel: '7 tens + 4 ones', whyUnique: 'Only number greater than 50 (7 tens).' },
        ],
        talkQuestions: [
          'Which two numbers use the exact same digits (4 and 7)?',
          'Which number has 0 ones cubes?',
        ],
        revealAnswer: 'Every number A–D stands out by tens, parity, or zero ones!',
        revealStrategies: [
          'A is a teen (< 20); B ends in 0; C is odd; D is > 50.',
          '40 and 47 share 4 tens, while 47 and 74 swap the digits 4 and 7.',
        ],
      },
      {
        headline: 'Four 120-Chart Landmarks',
        stimulus: 'Look at 89, 99, 100, and 114 on the 120-chart. Pick one that doesn’t belong.',
        wodbItems: [
          { label: 'A', display: '89', sublabel: 'In the 80s row', whyUnique: 'Only number less than 90.' },
          { label: 'B', display: '99', sublabel: 'Greatest 2-digit number', whyUnique: 'Only number ending in 9 right before 100.' },
          { label: 'C', display: '100', sublabel: '10 tens', whyUnique: 'Only exact hundred (ends in 00).' },
          { label: 'D', display: '114', sublabel: 'Past 100', whyUnique: 'Only number greater than 110.' },
        ],
        talkQuestions: [
          'Which numbers have 2 digits vs. 3 digits?',
          'Which number is 1 less than 100?',
        ],
        revealAnswer: 'Any landmark A–D is unique by digits, row, or benchmark!',
        revealStrategies: [
          'A and B are 2-digit numbers while C and D are 3-digit numbers.',
          'C is exactly 100; D is over 110.',
        ],
      },
    ],
  }),

  ...buildPrompts(1, 5, '1.NBT.C.4–6', 'Adding Within 100', {
    'mental-math': [
      {
        headline: 'Add a Multiple of 10',
        stimulus: 'Start with 36 blocks and add 2 tens rods (+20). What is 36 + 20?',
        visual: { kind: 'equation-card', expression: '36 + 20 = ?', note: 'Add 2 tens to 3 tens; ones stay the same!' },
        talkQuestions: [
          'How many tens do you have when you combine 3 tens and 2 tens?',
          'Does the ones digit (6) change when adding 20?',
        ],
        revealAnswer: '56',
        revealStrategies: [
          '3 tens + 2 tens = 5 tens (50), plus 6 ones = 56.',
          'Count up by 10s twice from 36: 46, 56.',
        ],
      },
      {
        headline: 'Subtract Multiples of 10',
        stimulus: 'Start with 8 tens rods (80) and take away 3 tens rods (30). What is 80 − 30?',
        visual: { kind: 'equation-card', expression: '80 − 30 = ?', note: 'Think: 8 tens minus 3 tens!' },
        talkQuestions: [
          'How does knowing 8 − 3 = 5 help you solve 80 − 30?',
          'How many tens rods remain?',
        ],
        revealAnswer: '50',
        revealStrategies: [
          '8 tens − 3 tens = 5 tens, which is 50.',
          'Check by adding: 50 + 30 = 80.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Adding Tens to the Ones Place',
        stimulus: 'Ava solved 42 + 30 and wrote 45. Look at her steps and fix the place-value error!',
        visual: {
          kind: 'student-work',
          studentName: 'Ava',
          claim: '42 + 30 = 45',
          steps: ['Start with 42', 'Add 3 to the 2 ones -> 5', 'Write 45'],
        },
        talkQuestions: [
          'In 30, does the digit 3 mean 3 ones or 3 tens?',
          'What happens when you add 3 tens to 4 tens?',
        ],
        revealAnswer: '72 (add 3 tens to 4 tens, not 3 ones)',
        revealStrategies: [
          '30 is 3 tens (30), not 3 ones.',
          '40 + 30 = 70, plus 2 ones = 72.',
        ],
      },
      {
        headline: 'Forgot to Make a New Ten',
        stimulus: 'Sam added 28 + 5 and got 23. What happened to the bundled ten?',
        visual: {
          kind: 'student-work',
          studentName: 'Sam',
          claim: '28 + 5 = 23',
          steps: ['Keep 2 tens (20)', 'Add 8 + 5 = 13', 'Keep only the 3 ones -> 23'],
        },
        talkQuestions: [
          'When you combine 8 ones and 5 ones, how many ones do you have?',
          'How many tens do you have after bundling 10 of those 13 ones?',
        ],
        revealAnswer: '33 (8 + 5 = 13 bundles into 1 new ten and 3 ones)',
        revealStrategies: [
          '20 + 13 = 33 (or bridge 28 + 2 = 30, then 30 + 3 = 33).',
          'Adding a positive number must make the total larger than 28, never smaller.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: '10 Less and 10 More Table',
        stimulus: 'Study the 10 less and 10 more shifts for three two-digit numbers. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['10 Less (−10)', 'Start Number', '10 More (+10)?'],
          rows: [
            ['24', '34', '?'],
            ['47', '57', '?'],
            ['71', '81', '?'],
          ],
        },
        talkQuestions: [
          'Which digit changes in every row, and which digit stays the same?',
          'How can you find 10 more without counting by 1s?',
        ],
        revealAnswer: '44, 67, and 91',
        revealStrategies: [
          'Adding 10 increases the tens digit by 1 while keeping the ones digit unchanged: 34→44, 57→67, 81→91.',
          'Subtracting 10 decreases the tens digit by 1: 34→24, 57→47, 81→71.',
        ],
      },
      {
        headline: 'Making a New Ten: 47 + 6',
        stimulus: 'Compare the blocks for 47 + 6 before and after bundling 10 ones. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Stage', 'Tens Rods', 'Ones Cubes', 'Total?'],
          rows: [
            ['Before Bundling', '4 tens', '13 ones', '?'],
            ['After Bundling 10 Ones', '5 tens', '3 ones', '?'],
          ],
        },
        talkQuestions: [
          'Why did the tens increase from 4 to 5?',
          'Do both stages equal the exact same number?',
        ],
        revealAnswer: '53 in both stages',
        revealStrategies: [
          '40 + 13 = 53 and 50 + 3 = 53.',
          'Trading 10 ones cubes for 1 ten rod keeps the value identical.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Sums Within 100',
        stimulus: 'Compare these four addition expressions. Which one doesn’t belong, and why?',
        wodbItems: [
          { label: 'A', display: '24 + 30', sublabel: 'Add tens only', whyUnique: 'Only problem adding a multiple of 10 (54).' },
          { label: 'B', display: '35 + 4', sublabel: 'No new ten', whyUnique: 'Only problem where ones do not make a new ten (39).' },
          { label: 'C', display: '28 + 6', sublabel: 'Makes a new ten', whyUnique: 'Only problem that regroups 10 ones into a new ten (34).' },
          { label: 'D', display: '50 + 40', sublabel: 'Two multiples of 10', whyUnique: 'Only sum equal to 90 (two decade numbers).' },
        ],
        talkQuestions: [
          'Which expression makes a new ten from ones cubes?',
          'Which expression adds two multiples of 10?',
        ],
        revealAnswer: 'Every expression A–D stands out by regrouping or tens structure!',
        revealStrategies: [
          'C makes a new ten (8 + 6 = 14); D adds two multiples of 10.',
          'A adds tens only (30); B adds 4 ones without regrouping.',
        ],
      },
      {
        headline: 'Four Decade Operations',
        stimulus: 'Look at these four multiples-of-10 expressions. Which one doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '40 + 20', sublabel: 'Sum = 60', whyUnique: 'Only addition of 4 tens and 2 tens.' },
          { label: 'B', display: '70 − 10', sublabel: '10 less', whyUnique: 'Only expression subtracting 10 (equals 60).' },
          { label: 'C', display: '30 + 30', sublabel: 'Doubles tens', whyUnique: 'Only doubles sum (3 tens + 3 tens = 60).' },
          { label: 'D', display: '80 − 30', sublabel: 'Difference = 50', whyUnique: 'Only expression whose value is 50 instead of 60.' },
        ],
        talkQuestions: [
          'Which three expressions all equal 60?',
          'Which two expressions use subtraction?',
        ],
        revealAnswer: 'Any choice A–D is unique by operation, doubles, or answer!',
        revealStrategies: [
          'D equals 50 while A, B, and C all equal 60.',
          'C is a doubles fact; B subtracts 10.',
        ],
      },
    ],
  }),

  ...buildPrompts(1, 6, '1.MD.A.1–2', 'Length Measurement', {
    'mental-math': [
      {
        headline: 'Indirect Length Order',
        stimulus: 'A Pencil is longer than a Marker, and the Marker is longer than a Crayon. Order all three from shortest to longest!',
        visual: { kind: 'equation-card', expression: 'Pencil > Marker   and   Marker > Crayon', note: 'Start with the shortest!' },
        talkQuestions: [
          'Which object must be the very shortest?',
          'How do you know Pencil is longer than Crayon without putting them side by side?',
        ],
        revealAnswer: 'Crayon, Marker, Pencil',
        revealStrategies: [
          'Since Crayon < Marker and Marker < Pencil, shortest to longest is Crayon, Marker, Pencil.',
          'Marker sits in the middle between Crayon and Pencil.',
        ],
      },
      {
        headline: 'Counting End-to-End Unit Cubes',
        stimulus: 'Five red unit cubes and three blue unit cubes sit end-to-end along a craft stick with zero gaps and zero overlaps. How long is the craft stick?',
        visual: {
          kind: 'number-line',
          min: 0,
          max: 10,
          stepLabel: 'Unit Cubes',
          markers: [
            { pos: 0, label: 'Start 0' },
            { pos: 5, label: '5 red' },
            { pos: 8, label: 'End ?', highlight: true },
            { pos: 10, label: '10' },
          ],
        },
        talkQuestions: [
          'Why is it important that all cubes are the exact same size with zero gaps?',
          'How do 5 red cubes and 3 blue cubes combine end-to-end?',
        ],
        revealAnswer: '8 cubes',
        revealStrategies: [
          'Add the aligned same-size unit cubes end-to-end: 5 + 3 = 8 cubes.',
          'Start at 0 and count on 3 past 5 (6, 7, 8) with no gaps or overlaps.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Gaps Between Unit Cubes',
        stimulus: 'Maya measured a 6-cube ribbon using only 4 cubes with big spaces between them and claimed it was 4 cubes long. Fix her measurement!',
        visual: {
          kind: 'student-work',
          studentName: 'Maya',
          claim: 'The ribbon is 4 cubes long.',
          steps: ['Placed 4 cubes along the ribbon', 'Left gaps between cubes', 'Counted 4 cubes'],
        },
        talkQuestions: [
          'What happens to your cube count when you leave empty spaces between cubes?',
          'How must cubes be placed to measure length accurately?',
        ],
        revealAnswer: '6 cubes (must place cubes end-to-end with no gaps)',
        revealStrategies: [
          'Leaving gaps makes the count too small; cubes must touch edge-to-edge from start to finish.',
          'The ribbon actually fits 6 aligned cubes.',
        ],
      },
      {
        headline: 'Overlapping Unit Cubes',
        stimulus: 'Leo stacked 7 unit cubes slightly on top of each other along a 5-cube crayon and wrote "7 cubes." Explain why!',
        visual: {
          kind: 'student-work',
          studentName: 'Leo',
          claim: 'The crayon is 7 cubes long.',
          steps: ['Laid cubes along crayon', 'Overlapped cube edges', 'Counted 7 cubes'],
        },
        talkQuestions: [
          'Why does overlapping cubes give a number that is TOO big?',
          'What should Leo change so his cube count matches the true length?',
        ],
        revealAnswer: '5 cubes (place cubes end-to-end with no overlaps)',
        revealStrategies: [
          'Overlapping squeezes extra cubes into the same length and overcounts.',
          'Without overlaps, 5 cubes span the crayon accurately.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Three Desk Objects Length Table',
        stimulus: 'Look at the cube lengths of three classroom items. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Object', 'Length in Cubes', 'Rank?'],
          rows: [
            ['Paperclip', '2 cubes', '?'],
            ['Crayon', '5 cubes', '?'],
            ['Pencil', '9 cubes', '?'],
          ],
        },
        talkQuestions: [
          'How do the three items order from longest to shortest?',
          'How many cubes longer is the Pencil than the Paperclip?',
        ],
        revealAnswer: 'Longest to shortest: Pencil (9), Crayon (5), Paperclip (2); diff 7 cubes',
        revealStrategies: [
          'Compare cube counts: 9 > 5 > 2.',
          '9 − 2 = 7 cubes longer.',
        ],
      },
      {
        headline: 'Aligned Cubes vs. Gapped Cubes',
        stimulus: 'Compare measuring the same 6-cube strip cleanly vs. with gaps. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Method', 'Cube Placement', 'Count Shown'],
          rows: [
            ['Accurate', 'Touch end-to-end, no gaps', '6 cubes'],
            ['With Gaps', 'Spaces left between cubes', '4 cubes'],
          ],
        },
        talkQuestions: [
          'Did the strip itself shrink when gaps were left?',
          'Which count gives the true length of the strip?',
        ],
        revealAnswer: '6 cubes is the true length (gaps always undercount)',
        revealStrategies: [
          'Accurate length measurement needs same-size units touching end-to-end with zero gaps or overlaps.',
          'Leaving spaces between cubes skips length and makes the count too small.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Cube Measurements',
        stimulus: 'Compare these four cube lengths. Which one doesn’t belong, and why?',
        wodbItems: [
          { label: 'A', display: '3 cubes', sublabel: 'Shortest length', whyUnique: 'Only measurement shorter than 4 cubes.' },
          { label: 'B', display: '5 cubes', sublabel: 'Half of 10', whyUnique: 'Only length equal to 5 cubes.' },
          { label: 'C', display: '8 cubes', sublabel: 'Even length', whyUnique: 'Only even cube length shown.' },
          { label: 'D', display: '11 cubes', sublabel: 'Past 10 cubes', whyUnique: 'Only length greater than 10 cubes.' },
        ],
        talkQuestions: [
          'Which length is the only even number?',
          'Which length is longer than a 10-cube stick?',
        ],
        revealAnswer: 'Every length A–D can be justified by size, parity, or 10-benchmark!',
        revealStrategies: [
          'C is the only even length (8); D is over 10; A is shortest (3); B is 5.',
          'Compare against 10 cubes: 3, 5, and 8 are shorter than 10, while 11 is longer.',
        ],
      },
      {
        headline: 'Four Measuring Habits',
        stimulus: 'Read these four rules for measuring with unit cubes. Which one doesn’t belong?',
        wodbItems: [
          { label: 'A', display: 'Line up at start', sublabel: 'Zero mark', whyUnique: 'Only rule about where to start measuring.' },
          { label: 'B', display: 'Touch end-to-end', sublabel: 'No overlaps', whyUnique: 'Only rule about keeping edges touching cleanly.' },
          { label: 'C', display: 'Same-size cubes', sublabel: 'Equal units', whyUnique: 'Only rule about choosing matching unit sizes.' },
          { label: 'D', display: 'Leave gaps', sublabel: 'Spaces between cubes', whyUnique: 'Only INCORRECT measuring habit (gives a wrong count).' },
        ],
        talkQuestions: [
          'Which three rules help you get an accurate cube count?',
          'Why does rule D break accurate measurement?',
        ],
        revealAnswer: 'D is the only incorrect habit; A, B, and C are essential rules!',
        revealStrategies: [
          'A, B, and C are required for accurate measurement; D causes undercounting.',
          'Always align the first unit at the start edge and keep cubes touching without gaps.',
        ],
      },
    ],
  }),

  ...buildPrompts(1, 7, '1.G.A.1–3, 1.MD.B.3', 'Shapes & Telling Time', {
    'mental-math': [
      {
        headline: 'Half-Past Clock Reading',
        stimulus: 'On an analog clock, the short hour hand is halfway between 4 and 5, and the long minute hand points straight down at 6. What time is it?',
        visual: { kind: 'equation-card', expression: 'Hour: halfway 4 → 5  |  Minute hand: 6', note: 'Straight down at 6 is half past!' },
        talkQuestions: [
          'Has the hour hand reached 5 yet, or is it half past 4?',
          'How many minutes past the hour is half past?',
        ],
        revealAnswer: '4:30 (half past 4)',
        revealStrategies: [
          'The hour hand is past 4 and not yet to 5, and minute hand at 6 means 30 minutes -> 4:30.',
          'Halfway around the clock is 30 minutes past the hour.',
        ],
      },
      {
        headline: 'Naming Equal Shares',
        stimulus: 'A circle is split into 2 equal shares called halves. What do we call 4 equal shares of the same circle?',
        visual: { kind: 'equation-card', expression: '2 equal shares = halves  |  4 equal shares = ?', note: 'Think of two names we use in Grade 1!' },
        talkQuestions: [
          'When you cut each half in half again, how many equal shares do you get?',
          'Which is bigger: 1 half or 1 fourth of the same circle?',
        ],
        revealAnswer: 'Fourths (or quarters)',
        revealStrategies: [
          '4 equal shares of a whole are called fourths or quarters.',
          'Each fourth is smaller than each half of the same circle.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Half-Past Hour Hand Trap',
        stimulus: 'Priya saw the hour hand halfway between 7 and 8 with the minute hand at 6, and wrote 8:30. Fix her clock reading!',
        visual: {
          kind: 'student-work',
          studentName: 'Priya',
          claim: '8:30',
          steps: ['Minute hand at 6 -> :30', 'Hour hand is close to 8', 'Wrote 8:30'],
        },
        talkQuestions: [
          'Which number has the hour hand ALREADY passed as it moves clockwise from 7 toward 8?',
          'At 8:30, where should the hour hand be?',
        ],
        revealAnswer: '7:30 (hour hand is halfway past 7, not yet 8)',
        revealStrategies: [
          'Halfway between 7 and 8 means half past 7, which is 7:30.',
          'At 8:30, the hour hand sits halfway between 8 and 9.',
        ],
      },
      {
        headline: 'Non-Defining Attribute Trap',
        stimulus: 'Noah said a blue triangle pointing straight down is NOT a triangle because "triangles point up and are red." Explain why Noah is wrong!',
        visual: {
          kind: 'student-work',
          studentName: 'Noah',
          claim: 'It is NOT a triangle.',
          steps: ['Color is blue', 'Tip points down', 'Different from red upright triangle'],
        },
        talkQuestions: [
          'Does turning a shape or changing its color change how many straight sides or corners it has?',
          'What defining attributes make ANY shape a triangle?',
        ],
        revealAnswer: 'It IS a triangle (closed shape with 3 straight sides and 3 corners)',
        revealStrategies: [
          'Defining attributes (3 straight sides, 3 corners, closed) decide the shape — never color, size, or orientation.',
          'Non-defining attributes like blue color or pointing down do not change a triangle.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Comparing Halves and Fourths',
        stimulus: 'Look at how one whole pizza splits into halves vs. fourths. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Partition', 'Equal Shares', 'Share Name', 'Whole Made By'],
          rows: [
            ['2 equal parts', '2', '1 half', '2 halves'],
            ['4 equal parts', '4', '1 fourth (quarter)', '4 fourths'],
          ],
        },
        talkQuestions: [
          'When you share one pizza among 4 friends instead of 2, does each slice get bigger or smaller?',
          'Why must all shares be the exact same size to be called halves or fourths?',
        ],
        revealAnswer: 'More equal shares create smaller pieces (1 fourth < 1 half)',
        revealStrategies: [
          '2 halves = 4 fourths = 1 whole, and cutting into 4 equal shares makes smaller pieces than cutting into 2.',
          '1 fourth is also called 1 quarter of the whole.',
        ],
      },
      {
        headline: 'Flat 2D Shapes vs. Solid 3D Shapes',
        stimulus: 'Compare these four shapes sorted by flat faces and straight sides. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Shape', 'Type', 'Key Attribute'],
          rows: [
            ['Triangle', 'Flat 2D', '3 straight sides, 3 corners'],
            ['Square', 'Flat 2D', '4 equal sides, 4 square corners'],
            ['Cube', 'Solid 3D', '6 square flat faces'],
            ['Cylinder', 'Solid 3D', '2 flat circle faces + curved surface'],
          ],
        },
        talkQuestions: [
          'Which shapes are flat 2D shapes vs. 3D solid figures?',
          'Which 3D solid can both stack and roll?',
        ],
        revealAnswer: 'Triangle and Square are flat 2D; Cube and Cylinder are 3D solids',
        revealStrategies: [
          '2D shapes are flat with sides and corners; 3D shapes are solid with faces or curved surfaces.',
          'A cylinder rolls on its curved side and stacks on its 2 circle faces.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Grade 1 Shapes',
        stimulus: 'Compare Triangle, Rectangle, Trapezoid, and Cone. Which one doesn’t belong, and why?',
        wodbItems: [
          { label: 'A', display: 'Triangle', sublabel: '3 sides, 3 corners', whyUnique: 'Only flat shape with 3 straight sides.' },
          { label: 'B', display: 'Rectangle', sublabel: '4 square corners', whyUnique: 'Only 4-sided shape with 4 square corners.' },
          { label: 'C', display: 'Trapezoid', sublabel: '1 pair parallel sides', whyUnique: 'Only 4-sided shape with slanted sides (not 4 square corners).' },
          { label: 'D', display: 'Cone', sublabel: '1 circle face + point', whyUnique: 'Only 3D solid figure (others are flat 2D shapes).' },
        ],
        talkQuestions: [
          'Which shape is a 3D solid instead of a flat 2D shape?',
          'Which two shapes both have 4 straight sides?',
        ],
        revealAnswer: 'Every shape A–D is unique by dimension, side count, or corner type!',
        revealStrategies: [
          'D is 3D; A has 3 sides; B has 4 square corners; C is a trapezoid without 4 square corners.',
          'A, B, and C are flat 2D shapes while Cone is a solid 3D figure.',
        ],
      },
      {
        headline: 'Four Hour & Half-Hour Times',
        stimulus: 'Look at 3:00, 3:30, 6:00, and 9:30. Which clock time doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '3:00', sublabel: 'O’clock at 3', whyUnique: 'Only o’clock time in the 3 o’clock hour.' },
          { label: 'B', display: '3:30', sublabel: 'Half past 3', whyUnique: 'Only half-past time in the 3 o’clock hour.' },
          { label: 'C', display: '6:00', sublabel: 'O’clock at 6', whyUnique: 'Only time at 6 o’clock (hands form a straight line).' },
          { label: 'D', display: '9:30', sublabel: 'Half past 9', whyUnique: 'Only time past 9 o’clock.' },
        ],
        talkQuestions: [
          'Which times have the minute hand pointing straight up at 12?',
          'Which times have the minute hand pointing straight down at 6?',
        ],
        revealAnswer: 'Any clock time A–D stands out by hour or minute position!',
        revealStrategies: [
          'A and C are o’clock (:00); B and D are half-past (:30).',
          'C has hour 6; D has hour 9.',
        ],
      },
    ],
  }),
];
