import { buildPrompts, type WarmUpPrompt } from './types.ts';

export const GK_WARM_UP_PROMPTS: readonly WarmUpPrompt[] = [
  ...buildPrompts(0, 1, 'K.CC.A.1–3, K.CC.B.4–5', 'Counting & Subitizing 1–10', {
    'mental-math': [
      {
        headline: 'Quick Look on a 10-Frame',
        stimulus: 'Look at a 10-frame with a full top row of 5 counters and 2 counters on the bottom row. How many counters are there without counting from 1?',
        visual: { kind: 'equation-card', expression: '5 on top + 2 on bottom = ?', note: 'See 5 right away, then count on!' },
        talkQuestions: [
          'How do you know the top row holds 5 without touching each counter?',
          'What numbers do you say as you count on 2 more from 5?',
        ],
        revealAnswer: '7 counters',
        revealStrategies: [
          'See the full top row of 5, then count on: 6, 7.',
          'Think 5 and 2 more make 7.',
        ],
      },
      {
        headline: 'Count Forward From 4',
        stimulus: 'Hold 4 in your head and count forward 3 steps. What number do you land on?',
        visual: {
          kind: 'number-line',
          min: 0,
          max: 10,
          stepLabel: 'Count by 1s',
          markers: [
            { pos: 0, label: '0' },
            { pos: 4, label: 'Start 4', highlight: true },
            { pos: 10, label: '10' },
          ],
        },
        talkQuestions: [
          'What number comes right after 4 when counting forward?',
          'Which three numbers do you say after 4?',
        ],
        revealAnswer: 'Land on 7',
        revealStrategies: [
          'Count forward 3 steps after 4: 5, 6, 7.',
          'Notice 4 is still the start — do not count 4 as step 1.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Counting the Same Star Twice',
        stimulus: 'Maya counted 6 stars in a circle and said "1, 2, 3, 4, 5, 6, 7" because she counted the top star again. Help Maya fix her count!',
        visual: {
          kind: 'student-work',
          studentName: 'Maya',
          claim: '7 stars in the circle',
          steps: ['Start at the top star and say 1', 'Go around all 6 stars', 'Touch the top star again and say 7'],
        },
        talkQuestions: [
          'Why did Maya say 7 when there are only 6 stars?',
          'How can marking your starting spot help when counting a circle?',
        ],
        revealAnswer: '6 stars (stop before recounting the first star)',
        revealStrategies: [
          'Count each object once and stop before touching the starting star again.',
          'Touch and move or mark the first star so you know where to stop.',
        ],
      },
      {
        headline: 'Skipping a Counter in a Scatter',
        stimulus: 'Leo counted 5 cubes scattered on a mat, skipped the cube in the corner, and said 4. What went wrong?',
        visual: {
          kind: 'student-work',
          studentName: 'Leo',
          claim: '4 cubes on the mat',
          steps: ['Count 4 cubes near the middle', 'Skip 1 cube in the corner', 'Stop at 4'],
        },
        talkQuestions: [
          'What happens to your count if one cube gets left out?',
          'How can moving or lining up the cubes prevent skipping?',
        ],
        revealAnswer: '5 cubes (count every object once)',
        revealStrategies: [
          'Line up scattered objects or slide each one aside as you count: 1, 2, 3, 4, 5.',
          'One number word goes with every single cube.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Same 6 Counters, Three Ways',
        stimulus: 'Look at 6 stars in a line, 6 stars in 2 rows, and 6 stars in a 10-frame. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Mat Layout', 'Top Row', 'Bottom Row', 'Total?'],
          rows: [
            ['1 Long Line', '● ● ● ● ● ●', '—', '?'],
            ['2 Equal Rows', '● ● ●', '● ● ●', '?'],
            ['10-Frame', '● ● ● ● ●', '●', '?'],
          ],
        },
        talkQuestions: [
          'Did moving the stars into different shapes change how many there are?',
          'Which layout makes it easiest to see 6 without counting from 1?',
        ],
        revealAnswer: '6 stars in every layout',
        revealStrategies: [
          'Moving or rearranging objects never changes the total count (conservation of number).',
          'The 10-frame shows 5 on top + 1 on bottom = 6, while 2 rows show 3 + 3 = 6.',
        ],
      },
      {
        headline: '5-Frame vs. 10-Frame Anchors',
        stimulus: 'Compare a full 5-frame and a 10-frame with 8 dots. What do you notice and wonder?',
        visual: { kind: 'equation-card', expression: '5-Frame: Full   |   10-Frame: 5 + 3', note: 'Look at the top row of both frames!' },
        talkQuestions: [
          'How does a full 5-frame match the top row of a 10-frame?',
          'How many empty boxes are left in the 10-frame?',
        ],
        revealAnswer: '5 and 8 counters (2 empty boxes in the 10-frame)',
        revealStrategies: [
          'The top row of a 10-frame is a 5-frame.',
          '5 + 3 = 8, leaving 2 open spots before 10.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Dot Cards Within 10',
        stimulus: 'Look at these four dot counts. Which one doesn’t belong, and why?',
        wodbItems: [
          { label: 'A', display: '3', sublabel: 'Fits in 5-frame', whyUnique: 'Only count smaller than 5.' },
          { label: 'B', display: '5', sublabel: 'Full 5-frame', whyUnique: 'Only count that fills an exact 5-frame.' },
          { label: 'C', display: '8', sublabel: '5 + 3 on 10-frame', whyUnique: 'Only even count greater than 5.' },
          { label: 'D', display: '9', sublabel: '1 empty box', whyUnique: 'Only odd count greater than 5.' },
        ],
        talkQuestions: [
          'Which counts fit inside one 5-frame?',
          'Which count leaves just 1 empty box on a 10-frame?',
        ],
        revealAnswer: 'Every count A–D stands out by 5-frame fit, parity, or near-10!',
        revealStrategies: [
          'A is under 5; B fills 5 exactly; C is even > 5; D is 1 away from 10.',
          'Counts above 5 need the bottom row of a 10-frame.',
        ],
      },
      {
        headline: 'Four Counting Arrangements',
        stimulus: 'Compare four ways objects are placed on a mat. Which one doesn’t belong?',
        wodbItems: [
          { label: 'A', display: 'Line of 4', sublabel: 'Left to right', whyUnique: 'Only straight single-row arrangement.' },
          { label: 'B', display: '2 × 3 Array', sublabel: '2 neat rows', whyUnique: 'Only neat 2-row rectangular array.' },
          { label: 'C', display: 'Circle of 5', sublabel: 'Ring around', whyUnique: 'Only closed ring arrangement.' },
          { label: 'D', display: 'Scatter of 7', sublabel: 'Mixed spots', whyUnique: 'Only unorganized scattered group.' },
        ],
        talkQuestions: [
          'Which arrangement needs a start marker so you do not count twice?',
          'Which arrangement has the most objects?',
        ],
        revealAnswer: 'Any arrangement A–D is unique by layout or total count!',
        revealStrategies: [
          'C is a ring; D is scattered and largest (7); A is a single line; B is a 2-row array.',
          'Different layouts still use one-to-one counting.',
        ],
      },
    ],
  }),

  ...buildPrompts(0, 2, 'K.CC.C.6–7', 'Comparing Groups & Numbers 1–10', {
    'mental-math': [
      {
        headline: 'Match Pairs One-to-One',
        stimulus: 'Group A has 7 bears and Group B has 5 frogs. After matching 5 pairs one-to-one, which group has more, and how many are left over?',
        visual: { kind: 'equation-card', expression: '7 bears   vs.   5 frogs', note: 'Match 1 bear to 1 frog!' },
        talkQuestions: [
          'How many bear-and-frog pairs match up evenly?',
          'Which group still has extra objects without a partner?',
        ],
        revealAnswer: '7 bears has more (2 extra bears)',
        revealStrategies: [
          'After 5 pairs match, 2 bears remain without a frog partner.',
          'So 7 is more than 5 (7 > 5).',
        ],
      },
      {
        headline: 'Compare Numerals on the 0–10 Line',
        stimulus: 'Look at 4 and 9 on the 0–10 number line. Which number is greater, and how do you know?',
        visual: {
          kind: 'number-line',
          min: 0,
          max: 10,
          stepLabel: '0–10 Line',
          markers: [
            { pos: 0, label: '0' },
            { pos: 4, label: '4' },
            { pos: 9, label: '9' },
          ],
        },
        talkQuestions: [
          'Which number sits farther to the right away from 0?',
          'Which number do you say later when counting from 1 to 10?',
        ],
        revealAnswer: '9 is greater (9 > 4)',
        revealStrategies: [
          '9 comes after 4 when counting forward, so 9 is greater than 4.',
          '4 is closer to 0, so 4 < 9.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'The Spread-Out Spacing Trap',
        stimulus: 'Noah saw 4 stars spread wide across the table and 5 cubes placed close together. He said there are more stars! Spot his mistake.',
        visual: {
          kind: 'student-work',
          studentName: 'Noah',
          claim: '4 spread-out stars is more than 5 cubes.',
          steps: ['Look at which line looks longer', 'Stars stretch wider across the mat', 'Pick stars as more'],
        },
        talkQuestions: [
          'Does spreading 4 stars wider add any new stars?',
          'What happens when you match the stars and cubes one-to-one?',
        ],
        revealAnswer: '5 cubes is more (count objects, not row length)',
        revealStrategies: [
          'Spacing does not change how many objects are in a group.',
          '5 cubes > 4 stars (1 cube is left over after matching 4 pairs).',
        ],
      },
      {
        headline: 'Reversing More and Fewer',
        stimulus: 'Priya compared 3 apples and 8 pears and wrote "3 is more than 8." Help Priya fix her comparison!',
        visual: {
          kind: 'student-work',
          studentName: 'Priya',
          claim: '3 > 8',
          steps: ['Count 3 apples', 'Count 8 pears', 'Write 3 is more than 8'],
        },
        talkQuestions: [
          'When comparing 3 apples to 8 pears, which group runs out first?',
          'Should we say 3 is MORE than 8 or FEWER than 8?',
        ],
        revealAnswer: '3 is fewer than 8 (3 < 8)',
        revealStrategies: [
          'Apples run out after 3 matches while 5 pears remain.',
          '3 < 8 because 3 comes before 8 when counting.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: '10-Frame Comparison Table',
        stimulus: 'Compare three pairs on 10-frames. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Group A', 'Group B', 'Relation?'],
          rows: [
            ['6 bears', '4 frogs', '?'],
            ['5 stars', '5 moons', '?'],
            ['2 apples', '7 pears', '?'],
          ],
        },
        talkQuestions: [
          'In which row does every object have an exact partner with zero left over?',
          'In which rows is Group A more vs. fewer than Group B?',
        ],
        revealAnswer: 'Row 1: More, Row 2: Same, Row 3: Fewer',
        revealStrategies: [
          '6 > 4 (More), 5 = 5 (Same), and 2 < 7 (Fewer).',
          'Equal groups always have 0 objects left over.',
        ],
      },
      {
        headline: 'Same Number Both Ways',
        stimulus: 'Look at 6 red counters and 6 blue counters matched side by side. What do you notice and wonder?',
        visual: { kind: 'equation-card', expression: '6 = 6', note: 'Every red counter matches 1 blue counter!' },
        talkQuestions: [
          'How many counters are left without a partner?',
          'What word describes two groups with the exact same count?',
        ],
        revealAnswer: 'Same / Equal (0 left over)',
        revealStrategies: [
          'When every counter matches one-to-one with none left over, the groups are the same.',
          'We write 6 = 6.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Comparison Pairs',
        stimulus: 'Look at these four pairs of numbers within 10. Which pair doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '5 and 5', sublabel: 'Equal groups', whyUnique: 'Only pair where both numbers are the same (=).' },
          { label: 'B', display: '8 and 3', sublabel: 'First is much larger', whyUnique: 'Only pair where the first number is greater (>).' },
          { label: 'C', display: '2 and 6', sublabel: 'Second is larger', whyUnique: 'Only pair where the first number is fewer (<) and both are even.' },
          { label: 'D', display: '4 and 9', sublabel: 'One away from 10', whyUnique: 'Only pair containing 9.' },
        ],
        talkQuestions: [
          'Which pair shows the same number on both sides?',
          'In which pair is the first number greater than the second?',
        ],
        revealAnswer: 'Every pair A–D stands out by relation (=, >, <) or digits!',
        revealStrategies: [
          'A is equal (5 = 5); B has first > second; C uses two even numbers; D includes 9.',
          'Compare pairs by relation symbol or odd/even digits.',
        ],
      },
      {
        headline: 'Four Comparison Statements',
        stimulus: 'Compare these four number sentences. Defend why one doesn’t belong.',
        wodbItems: [
          { label: 'A', display: '9 > 6', sublabel: 'Greater than', whyUnique: 'Only statement using the > symbol.' },
          { label: 'B', display: '3 < 7', sublabel: 'Less than', whyUnique: 'Only true statement using the < symbol.' },
          { label: 'C', display: '4 = 4', sublabel: 'Equal to', whyUnique: 'Only statement using the = symbol.' },
          { label: 'D', display: '5 > 8', sublabel: 'Check carefully!', whyUnique: 'Only FALSE comparison statement.' },
        ],
        talkQuestions: [
          'Which three statements are true and which one is false?',
          'Which statement shows two equal numbers?',
        ],
        revealAnswer: 'D is false while A, B, and C each use a unique symbol (>, <, =)!',
        revealStrategies: [
          'D is false because 5 is fewer than 8 (5 < 8).',
          'A uses >, B uses <, and C uses =.',
        ],
      },
    ],
  }),

  ...buildPrompts(0, 3, 'K.G.A.1–3, K.G.B.4–6', 'Flat Shapes All Around Us', {
    'mental-math': [
      {
        headline: 'Count Straight Sides & Corners',
        stimulus: 'Picture a flat shape with 6 straight sides and 6 corners (like a honeycomb cell). What is its shape name?',
        visual: { kind: 'equation-card', expression: '6 straight sides + 6 corners = ?', note: 'Think past 3 and 4 sides!' },
        talkQuestions: [
          'How many sides does a triangle have? How many does a square have?',
          'What do we call a flat shape with 6 straight sides?',
        ],
        revealAnswer: 'Hexagon (6 straight sides, 6 corners)',
        revealStrategies: [
          'A triangle has 3 sides, a square/rectangle has 4 sides, and a hexagon has 6 sides.',
          'Hexagon means 6 sides and 6 corners.',
        ],
      },
      {
        headline: 'Two Triangles Make What Shape?',
        stimulus: 'Put 2 triangles together along their slanted edges with no gaps. What 4-sided shape with 4 equal sides can they make?',
        visual: { kind: 'equation-card', expression: 'Triangle + Triangle = ?', note: 'Match the two long sides edge-to-edge!' },
        talkQuestions: [
          'How many outer straight sides stay on the outside when 2 triangles join?',
          'What 4-sided shape with 4 square corners do they form?',
        ],
        revealAnswer: 'Square (composed from 2 triangles)',
        revealStrategies: [
          'Two right triangles placed edge-to-edge build 1 square.',
          'Bigger shapes can be built by joining smaller shapes.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'The Turned Square ("Diamond") Trap',
        stimulus: 'Elena saw a 4-equal-sided square tilted onto one corner and called it "not a square anymore." Explain why she is mistaken!',
        visual: {
          kind: 'student-work',
          studentName: 'Elena',
          claim: 'A tilted square is a different shape.',
          steps: ['Turn the square 45° onto a corner', 'It looks pointy at the top', 'Say it is no longer a square'],
        },
        talkQuestions: [
          'When you turn a square, do its 4 equal straight sides or 4 square corners change?',
          'What makes a shape a square?',
        ],
        revealAnswer: 'Still a Square (turning never changes a shape)',
        revealStrategies: [
          'Shapes are named by straight sides and corners, never by how they are turned, colored, or sized.',
          'A tilted square still has 4 equal sides and 4 square corners.',
        ],
      },
      {
        headline: 'Circle Sides Check',
        stimulus: 'Sam looked at a circle and wrote "1 straight side" because it has 1 edge all around. Fix Sam’s description!',
        visual: {
          kind: 'student-work',
          studentName: 'Sam',
          claim: 'A circle has 1 straight side.',
          steps: ['Trace around the circle once', 'Count 1 whole loop', 'Call it 1 straight side'],
        },
        talkQuestions: [
          'Is the outside edge of a circle straight like a ruler or curved?',
          'How many straight sides and corners does a circle have?',
        ],
        revealAnswer: '0 straight sides and 0 corners (1 curved edge)',
        revealStrategies: [
          'A circle is round with a curved edge — it has 0 straight sides and 0 corners.',
          'Only shapes made of line segments have straight sides and corners.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Flat Shapes Attributes Table',
        stimulus: 'Compare the straight sides and corners of four flat shapes. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Flat Shape', 'Straight Sides', 'Corners?'],
          rows: [
            ['Circle', '0', '?'],
            ['Triangle', '3', '?'],
            ['Square', '4', '?'],
            ['Hexagon', '6', '?'],
          ],
        },
        talkQuestions: [
          'How does the number of straight sides compare to the number of corners in every row?',
          'Which shape is the only one with zero straight sides?',
        ],
        revealAnswer: 'Corners match straight sides: 0, 3, 4, 6',
        revealStrategies: [
          'For every polygon, the number of corners equals the number of straight sides.',
          'A circle has 0 straight sides and 0 corners.',
        ],
      },
      {
        headline: 'Position Words Around a Bench',
        stimulus: 'Picture a Sun above a Cloud, a Ball below a Bench, and a Star beside a Box. What do you notice and wonder?',
        visual: { kind: 'equation-card', expression: 'above  |  below  |  beside  |  behind  |  in front of', note: 'Position words tell WHERE a shape sits!' },
        talkQuestions: [
          'Which words tell about up and down vs. front and back?',
          'Does moving a ball below a bench change the ball’s shape?',
        ],
        revealAnswer: 'Position words describe location without changing the shape',
        revealStrategies: [
          'Above/below describe higher/lower; beside/next to describe side-by-side; in front of/behind describe closer/farther.',
          'Location never changes what shape an object is.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Flat Shapes',
        stimulus: 'Look at Circle, Triangle, Square, and Hexagon. Which one doesn’t belong, and why?',
        wodbItems: [
          { label: 'A', display: 'Circle', sublabel: 'Round edge', whyUnique: 'Only shape with 0 straight sides and 0 corners.' },
          { label: 'B', display: 'Triangle', sublabel: '3 sides', whyUnique: 'Only shape with 3 straight sides.' },
          { label: 'C', display: 'Square', sublabel: '4 equal sides', whyUnique: 'Only shape with 4 square corners.' },
          { label: 'D', display: 'Hexagon', sublabel: '6 sides', whyUnique: 'Only shape with 6 sides and 6 corners.' },
        ],
        talkQuestions: [
          'Which shape has no straight sides at all?',
          'Which three shapes have corners?',
        ],
        revealAnswer: 'Every shape A–D stands out by sides, corners, or curved edge!',
        revealStrategies: [
          'A is curved (0 sides); B has 3 sides; C has 4 square corners; D has 6 sides.',
          'We sort shapes by defining attributes like sides and corners.',
        ],
      },
      {
        headline: 'Four Shape Puzzles',
        stimulus: 'Compare these four ways to describe or build shapes. Which one doesn’t belong?',
        wodbItems: [
          { label: 'A', display: '2 Triangles → Square', sublabel: 'Compose 4-sided shape', whyUnique: 'Only puzzle using 2 triangles to build a square.' },
          { label: 'B', display: '2 Squares → Rectangle', sublabel: 'Side by side', whyUnique: 'Only puzzle built from squares instead of triangles.' },
          { label: 'C', display: '6 Triangles → Hexagon', sublabel: 'Center wheel', whyUnique: 'Only puzzle needing 6 smaller pieces.' },
          { label: 'D', display: '1 Big Red Triangle', sublabel: 'Single shape', whyUnique: 'Only card showing 1 single shape, not a puzzle of pieces.' },
        ],
        talkQuestions: [
          'Which cards combine smaller shapes into a larger shape?',
          'Which card uses squares as the building pieces?',
        ],
        revealAnswer: 'Any choice A–D is unique by piece count, piece shape, or target!',
        revealStrategies: [
          'D is a single triangle; B uses squares; C uses 6 pieces; A builds a square from triangles.',
          'Composing shapes puts smaller pieces edge-to-edge.',
        ],
      },
    ],
  }),

  ...buildPrompts(0, 4, 'K.OA.A.1–2', 'Understanding Addition & Subtraction', {
    'mental-math': [
      {
        headline: 'Put-Together Pond Story',
        stimulus: '3 ducks are swimming in a pond, and 4 more ducks swim over to join them. How many ducks are in the pond now?',
        visual: { kind: 'equation-card', expression: '3 + 4 = ?', note: 'Put 3 and 4 together!' },
        talkQuestions: [
          'Does "join them" mean we put together (+) or take away (−)?',
          'Count on 4 steps from 3 — what number do you land on?',
        ],
        revealAnswer: '7 ducks (3 + 4 = 7)',
        revealStrategies: [
          'Put 3 and 4 together on a 10-frame: 5 on top and 2 on bottom = 7.',
          'Count on from 3: 4, 5, 6, 7.',
        ],
      },
      {
        headline: 'Take-Away Branch Story',
        stimulus: '8 birds are sitting on a branch, and 3 birds fly away. How many birds stay on the branch?',
        visual: { kind: 'equation-card', expression: '8 − 3 = ?', note: 'Start with 8 and take away 3!' },
        talkQuestions: [
          'Why does "fly away" show subtraction (−)?',
          'Should the number left on the branch be greater than 8 or less than 8?',
        ],
        revealAnswer: '5 birds (8 − 3 = 5)',
        revealStrategies: [
          'Take 3 away from 8 on a 10-frame: the full top row of 5 stays.',
          'Count back 3 from 8: 7, 6, 5.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Adding When Objects Go Away',
        stimulus: 'Tessa heard: "6 apples are in a bowl. 2 apples are eaten." She wrote 6 + 2 = 8. Spot Tessa’s story mistake!',
        visual: {
          kind: 'student-work',
          studentName: 'Tessa',
          claim: '8 apples are left.',
          steps: ['See numbers 6 and 2', 'Add 6 + 2 = 8', 'Write 8 apples left'],
        },
        talkQuestions: [
          'If 2 apples are eaten, can there be MORE than 6 apples left in the bowl?',
          'Which operation matches taking away 2 apples?',
        ],
        revealAnswer: '4 apples left (6 − 2 = 4)',
        revealStrategies: [
          'Eating apples takes them away, so subtract: 6 − 2 = 4.',
          'Always check if the story puts groups together (+) or takes away (−).',
        ],
      },
      {
        headline: 'Echoing One Part Instead of Total',
        stimulus: 'Owen put 4 red blocks and 5 blue blocks together and said "5 blocks in all" because he only counted the blue ones. Fix Owen’s answer!',
        visual: {
          kind: 'student-work',
          studentName: 'Owen',
          claim: '5 blocks in all',
          steps: ['4 red blocks', '5 blue blocks', 'Count only the 5 blue blocks'],
        },
        talkQuestions: [
          'When putting two groups together, which counters should we count?',
          'How many blocks are there when you count both 4 red and 5 blue?',
        ],
        revealAnswer: '9 blocks in all (4 + 5 = 9)',
        revealStrategies: [
          'Count both groups together: 4 + 5 = 9.',
          '9 fills 9 out of 10 boxes on a 10-frame.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Same Numbers, Different Story Actions',
        stimulus: 'Compare 6 + 2 = ? and 6 − 2 = ? on a story mat. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Story Action', 'Equation', 'More or Fewer Than 6?'],
          rows: [
            ['2 more join 6', '6 + 2 = ?', 'More than 6'],
            ['2 go away from 6', '6 − 2 = ?', 'Fewer than 6'],
          ],
        },
        talkQuestions: [
          'Why does one story end up greater than 6 while the other ends up less than 6?',
          'How do + and − signs tell what happened in the story?',
        ],
        revealAnswer: '8 in row 1 (+); 4 in row 2 (−)',
        revealStrategies: [
          'Putting together (6 + 2 = 8) grows the total; taking away (6 − 2 = 4) shrinks what is left.',
          'The action in the story tells whether to add or subtract.',
        ],
      },
      {
        headline: 'Number Bond Story Parts',
        stimulus: 'A number bond shows Whole = 9 and Parts = 5 and 4. What addition and subtraction stories can it tell?',
        visual: { kind: 'equation-card', expression: '5 + 4 = 9   |   9 − 4 = 5', note: 'Same whole (9) and parts (5, 4)!' },
        talkQuestions: [
          'Where do the two parts sit in an addition story?',
          'Where does the whole sit when a subtraction story begins?',
        ],
        revealAnswer: 'Whole 9 combines 5 and 4 (or splits into 5 and 4)',
        revealStrategies: [
          'Addition joins the two parts (5 + 4) to make the whole (9).',
          'Subtraction starts at the whole (9) and takes away one part (4) to leave the other (5).',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Story Equations Within 10',
        stimulus: 'Compare these four story equations. Which one doesn’t belong, and why?',
        wodbItems: [
          { label: 'A', display: '3 + 2 = 5', sublabel: 'Fits in 5-frame', whyUnique: 'Only equation whose total is 5.' },
          { label: 'B', display: '4 + 4 = 8', sublabel: 'Doubles story', whyUnique: 'Only doubles addition equation (4 + 4).' },
          { label: 'C', display: '9 − 3 = 6', sublabel: 'Take-away story', whyUnique: 'Only subtraction equation.' },
          { label: 'D', display: '7 + 3 = 10', sublabel: 'Fills 10-frame', whyUnique: 'Only equation totaling 10.' },
        ],
        talkQuestions: [
          'Which equation tells a take-away story?',
          'Which equation fills a whole 10-frame?',
        ],
        revealAnswer: 'Every equation A–D stands out by operation, doubles, or total!',
        revealStrategies: [
          'C is subtraction; B is doubles; D equals 10; A stays within 5.',
          'Look at both the sign (+ or −) and the total.',
        ],
      },
      {
        headline: 'Four Story Mats',
        stimulus: 'Look at these four story descriptions. Pick one that doesn’t belong.',
        wodbItems: [
          { label: 'A', display: '2 join 5', sublabel: 'Put together', whyUnique: 'Only story totaling 7.' },
          { label: 'B', display: '3 fly away from 7', sublabel: 'Take apart', whyUnique: 'Only take-away story (4 left).' },
          { label: 'C', display: '5 + 4 stickers', sublabel: 'Put together', whyUnique: 'Only story totaling 9.' },
          { label: 'D', display: '5 + 5 ducks', sublabel: 'Equal parts', whyUnique: 'Only story with two equal groups making 10.' },
        ],
        talkQuestions: [
          'Which story shrinks the group instead of growing it?',
          'Which story makes a full 10?',
        ],
        revealAnswer: 'Any story A–D is unique by action, equal parts, or answer!',
        revealStrategies: [
          'B takes away; D makes 10 with equal groups; C totals 9; A totals 7.',
          'Story words like join vs. fly away tell the operation.',
        ],
      },
    ],
  }),

  ...buildPrompts(0, 5, 'K.OA.A.3–5', 'Composing & Making 10', {
    'mental-math': [
      {
        headline: 'Friend of 10 With 6',
        stimulus: 'A 10-frame has 6 amber counters. How many empty spots need rose counters to make 10?',
        visual: { kind: 'equation-card', expression: '6 + ? = 10', note: '5 on top + 1 on bottom are filled!' },
        talkQuestions: [
          'How many empty spots are left in the bottom row of the 10-frame?',
          'What number pairs with 6 to make 10?',
        ],
        revealAnswer: '4 counters (6 + 4 = 10)',
        revealStrategies: [
          'The bottom row has 1 filled and 4 empty boxes, so 6 + 4 = 10.',
          '6 and 4 are Friends of 10.',
        ],
      },
      {
        headline: 'Fast Fact Within 5',
        stimulus: 'Think fast on a 5-frame: 2 + 3 = ?',
        visual: { kind: 'equation-card', expression: '2 + 3 = ?', note: 'Does 2 + 3 fill the whole 5-frame?' },
        talkQuestions: [
          'How many empty spots sit next to 2 counters in a 5-frame?',
          'What if you turn it around: 3 + 2?',
        ],
        revealAnswer: '5 counters (fills the 5-frame)',
        revealStrategies: [
          '2 and 3 fill every box of a 5-frame: 2 + 3 = 5.',
          'Both 2 + 3 and 3 + 2 equal 5.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Saying the Whole Instead of the Partner',
        stimulus: 'Ava looked at 7 + ? = 10 and wrote 10 in the box because "the answer is 10." Help Ava find the missing part!',
        visual: {
          kind: 'student-work',
          studentName: 'Ava',
          claim: '7 + 10 = 10',
          steps: ['See = 10 at the end', 'Write 10 in the ? box', '7 + 10 = 10'],
        },
        talkQuestions: [
          'In 7 + ? = 10, is 10 the missing part or the whole?',
          'If 7 boxes on the 10-frame are filled, how many boxes are empty?',
        ],
        revealAnswer: '3 counters (7 + 3 = 10)',
        revealStrategies: [
          '10 is the whole! With 7 already on the 10-frame, only 3 empty spots remain.',
          'Check: 7 + 3 = 10.',
        ],
      },
      {
        headline: 'Adding the Whole and Part in Shake & Spill',
        stimulus: 'Mateo spilled 8 counters: 5 landed amber. To find the rose counters, he added 8 + 5 = 13. Explain his mistake!',
        visual: {
          kind: 'student-work',
          studentName: 'Mateo',
          claim: '13 rose counters',
          steps: ['Total counters = 8', 'Amber = 5', '8 + 5 = 13'],
        },
        talkQuestions: [
          'Can there be 13 rose counters if Mateo only spilled 8 counters in all?',
          'If 5 of the 8 counters are amber, how many are rose?',
        ],
        revealAnswer: '3 rose counters (8 = 5 + 3)',
        revealStrategies: [
          'The whole is 8, so both parts must fit inside 8: 5 + 3 = 8.',
          'Count on from 5 to 8: 6, 7, 8 (3 counters).',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Shake & Spill Ways to Break 8',
        stimulus: 'Look at three ways to break 8 two-color counters into amber + rose. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Whole', 'Amber Part', 'Rose Part?'],
          rows: [
            ['8', '7', '?'],
            ['8', '5', '?'],
            ['8', '4', '?'],
          ],
        },
        talkQuestions: [
          'As the amber part gets smaller, what happens to the rose part?',
          'Does the whole (8) ever change?',
        ],
        revealAnswer: '1, 3, and 4 rose counters',
        revealStrategies: [
          '8 = 7 + 1, 8 = 5 + 3, and 8 = 4 + 4.',
          'When one part goes down, the other part goes up to keep the whole at 8.',
        ],
      },
      {
        headline: 'Friends of 10 Pattern',
        stimulus: 'Compare 1 + 9 = 10, 2 + 8 = 10, and 5 + 5 = 10. What do you notice and wonder?',
        visual: { kind: 'equation-card', expression: '1 + 9 = 10   |   2 + 8 = 10   |   5 + 5 = 10', note: 'Every pair fills the 10-frame!' },
        talkQuestions: [
          'How do 1 + 9 and 9 + 1 use the same counters on a 10-frame?',
          'Why is 5 + 5 easy to spot on a 10-frame?',
        ],
        revealAnswer: 'All pairs sum to 10 (5 + 5 fills top row and bottom row)',
        revealStrategies: [
          'A 10-frame has 2 rows of 5, so 5 + 5 fills both rows completely.',
          'Every Friends-of-10 pair can also be flipped around.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Number Bonds',
        stimulus: 'Compare these four ways to make numbers. Which one doesn’t belong, and why?',
        wodbItems: [
          { label: 'A', display: '6 + 4 = 10', sublabel: 'Friend of 10', whyUnique: 'Only equation starting with 6 making 10.' },
          { label: 'B', display: '5 + 5 = 10', sublabel: 'Doubles make 10', whyUnique: 'Only doubles equation totaling 10.' },
          { label: 'C', display: '8 = 5 + 3', sublabel: 'Decompose 8', whyUnique: 'Only equation with whole = 8 instead of 10.' },
          { label: 'D', display: '3 + 2 = 5', sublabel: 'Fluency within 5', whyUnique: 'Only fast fact within 5.' },
        ],
        talkQuestions: [
          'Which equations have a whole of 10?',
          'Which equation uses two equal parts?',
        ],
        revealAnswer: 'Every equation A–D stands out by whole or doubles!',
        revealStrategies: [
          'C makes 8; D makes 5; B is a doubles fact (5 + 5); A pairs 6 + 4.',
          'Number bonds work for 5, 8, and 10 alike.',
        ],
      },
      {
        headline: 'Four Fast Facts Within 5',
        stimulus: 'Look at these four fast facts within 5. Pick one that doesn’t belong.',
        wodbItems: [
          { label: 'A', display: '1 + 4', sublabel: 'Makes 5', whyUnique: 'Only addition expression starting with 1.' },
          { label: 'B', display: '2 + 2', sublabel: 'Doubles fact', whyUnique: 'Only doubles fact (equals 4).' },
          { label: 'C', display: '5 − 1', sublabel: 'Take away', whyUnique: 'Only subtraction expression (equals 4).' },
          { label: 'D', display: '0 + 5', sublabel: 'Add zero', whyUnique: 'Only expression adding 0.' },
        ],
        talkQuestions: [
          'Which expression equals 4 instead of 5?',
          'Which expression takes away instead of adding?',
        ],
        revealAnswer: 'Any fact A–D is unique by operation, value, or zero!',
        revealStrategies: [
          'C subtracts; B is doubles (4); D adds 0; A adds 1 + 4 = 5.',
          'Both 2 + 2 and 5 − 1 equal 4.',
        ],
      },
    ],
  }),

  ...buildPrompts(0, 6, 'K.NBT.A.1, K.CC.A.1–3', 'Teen Numbers (11–19) & Counting to 20', {
    'mental-math': [
      {
        headline: '10 and Some More Ones',
        stimulus: 'You have 1 full 10-frame (10) and 4 more counters in the bottom 10-frame. What teen number is 10 + 4?',
        visual: { kind: 'equation-card', expression: '10 + 4 = ?', note: '1 group of ten and 4 ones!' },
        talkQuestions: [
          'Do you need to recount the top 10-frame from 1?',
          'Which digit tells the 1 full ten, and which tells the 4 extra ones?',
        ],
        revealAnswer: '14 (1 ten and 4 ones)',
        revealStrategies: [
          '10 and 4 more make 14: 1 in the tens spot and 4 in the ones spot.',
          'Count on from 10: 11, 12, 13, 14.',
        ],
      },
      {
        headline: 'Count Forward Past 15 to 20',
        stimulus: 'Start at 16 and count forward 4 steps. What number do you land on?',
        visual: {
          kind: 'number-line',
          min: 10,
          max: 20,
          stepLabel: 'Teen Line',
          markers: [
            { pos: 10, label: '10' },
            { pos: 16, label: 'Start 16', highlight: true },
            { pos: 20, label: '20' },
          ],
        },
        talkQuestions: [
          'Which four numbers come right after 16?',
          'How many full 10-frames does 20 fill?',
        ],
        revealAnswer: 'Land on 20 (two full 10-frames)',
        revealStrategies: [
          'Count forward 4 from 16: 17, 18, 19, 20.',
          '20 fills two whole 10-frames (2 tens).',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Teen Digit Reversal (14 vs. 41)',
        stimulus: 'Leo built 1 full ten and 4 ones on the double 10-frame and wrote 41. Help Leo fix the digit order!',
        visual: {
          kind: 'student-work',
          studentName: 'Leo',
          claim: '10 + 4 = 41',
          steps: ['See 4 extra ones first', 'Write 4 on the left', 'Write 1 for the 10-frame on the right → 41'],
        },
        talkQuestions: [
          'In a teen number, does the 1 (for 1 ten) go on the left or the right?',
          'How many tens are in 41 compared to 14?',
        ],
        revealAnswer: '14 (1 ten on the left, 4 ones on the right)',
        revealStrategies: [
          'Teen numbers always start with 1 ten on the left: 10 + 4 = 14.',
          '41 would mean 4 full 10-frames and 1 one.',
        ],
      },
      {
        headline: 'Forgetting the Full 10-Frame',
        stimulus: 'Maya looked at 10 + 6 on the double 10-frame and answered 6 because she only counted the bottom frame. What did she forget?',
        visual: {
          kind: 'student-work',
          studentName: 'Maya',
          claim: '6 counters in all',
          steps: ['Ignore the full top 10-frame', 'Count 6 in the bottom frame', 'Answer 6'],
        },
        talkQuestions: [
          'How many counters are already sitting in the full top 10-frame?',
          'What number is 10 and 6 more?',
        ],
        revealAnswer: '16 counters (10 + 6 = 16)',
        revealStrategies: [
          'Include the full top frame of 10 along with the 6 extra ones: 10 + 6 = 16.',
          '16 is 1 ten and 6 ones.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Break Apart Teen Numbers Table',
        stimulus: 'Study how teen numbers split into 10 + extra ones. What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Teen Number', 'Full Ten', 'Extra Ones?'],
          rows: [
            ['12', '10', '?'],
            ['15', '10', '?'],
            ['19', '10', '?'],
          ],
        },
        talkQuestions: [
          'Why is the "Full Ten" column 10 in every single row?',
          'How does the second digit match the extra ones?',
        ],
        revealAnswer: '2, 5, and 9 extra ones',
        revealStrategies: [
          '12 = 10 + 2, 15 = 10 + 5, and 19 = 10 + 9.',
          'Every teen number from 11 to 19 is 10 and 1–9 more ones.',
        ],
      },
      {
        headline: '11 and 12 Sound Different',
        stimulus: 'Look at 11 = 10 + 1, 12 = 10 + 2, and 13 = 10 + 3. What do you notice and wonder?',
        visual: { kind: 'equation-card', expression: '11 = 10 + 1   |   12 = 10 + 2   |   13 = 10 + 3', note: 'Eleven and twelve are still 10 + ones!' },
        talkQuestions: [
          'Even though eleven and twelve do not say "teen", how are they built like 13?',
          'What does the left digit 1 stand for in 11, 12, and 13?',
        ],
        revealAnswer: 'All three have 1 full ten plus 1, 2, or 3 ones',
        revealStrategies: [
          '11, 12, and 13 all begin with 1 group of ten (10).',
          '10 + 1 = 11, 10 + 2 = 12, 10 + 3 = 13.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four Numbers Within 20',
        stimulus: 'Compare 8, 13, 17, and 20. Which one doesn’t belong, and why?',
        wodbItems: [
          { label: 'A', display: '8', sublabel: 'Single 10-frame', whyUnique: 'Only 1-digit number (less than 10).' },
          { label: 'B', display: '13', sublabel: '10 + 3', whyUnique: 'Only odd teen number under 15.' },
          { label: 'C', display: '17', sublabel: '10 + 7', whyUnique: 'Only teen number greater than 15.' },
          { label: 'D', display: '20', sublabel: 'Two full 10s', whyUnique: 'Only number made of 2 full tens (0 extra ones).' },
        ],
        talkQuestions: [
          'Which number does not fill even one full 10-frame?',
          'Which number fills two complete 10-frames with 0 extra ones?',
        ],
        revealAnswer: 'Every number A–D stands out by digits, tens, or size!',
        revealStrategies: [
          'A is under 10; D is 2 tens (20); B and C are teen numbers split at 15.',
          'Teen numbers 11–19 sit between 10 and 20.',
        ],
      },
      {
        headline: 'Four 10 + Ones Cards',
        stimulus: 'Compare these four expressions. Pick one that doesn’t belong.',
        wodbItems: [
          { label: 'A', display: '10 + 4', sublabel: 'Makes 14', whyUnique: 'Only expression totaling 14.' },
          { label: 'B', display: '10 + 9', sublabel: 'Greatest teen', whyUnique: 'Only expression making 19 (1 away from 20).' },
          { label: 'C', display: '15 = 10 + 5', sublabel: 'Decomposed form', whyUnique: 'Only equation written with the whole on the left.' },
          { label: 'D', display: '10 + 10', sublabel: 'Two full tens', whyUnique: 'Only expression adding two tens to make 20.' },
        ],
        talkQuestions: [
          'Which card shows 20 instead of a teen number?',
          'Which card breaks a teen number apart starting from the whole?',
        ],
        revealAnswer: 'Any choice A–D is unique by sum, form, or 2-ten structure!',
        revealStrategies: [
          'D equals 20; C starts with whole 15; B reaches 19; A equals 14.',
          'Both 10 + 5 and 15 = 10 + 5 show the same bond.',
        ],
      },
    ],
  }),

  ...buildPrompts(0, 7, 'K.G.A.2–3, K.G.B.4, K.MD.A.1–2, K.MD.B.3', 'Solid Shapes & Comparing Size', {
    'mental-math': [
      {
        headline: 'Flat Faces of a 3D Cylinder',
        stimulus: 'Picture a soup can (a 3D cylinder). How many flat circle faces does it have on the top and bottom?',
        visual: { kind: 'equation-card', expression: 'Cylinder = ? flat faces + 1 curved side', note: 'Think of the top lid and bottom base!' },
        talkQuestions: [
          'Why can a cylinder both stack upright AND roll on its side?',
          'How many flat circle faces are on a cylinder?',
        ],
        revealAnswer: '2 flat faces (top and bottom)',
        revealStrategies: [
          'A cylinder has 2 flat circle faces (top and bottom) plus 1 curved side.',
          'Its flat faces let it stack and slide, and its curved side lets it roll.',
        ],
      },
      {
        headline: 'Compare Aligned Lengths',
        stimulus: 'A pencil and a crayon both start at 0 on a cube bar. The pencil is 7 cubes long and the crayon is 4 cubes long. Which is longer, and by how many cubes?',
        visual: {
          kind: 'number-line',
          min: 0,
          max: 10,
          stepLabel: 'Unit Cubes',
          markers: [
            { pos: 0, label: 'Start 0' },
            { pos: 4, label: 'Crayon 4' },
            { pos: 7, label: 'Pencil 7' },
          ],
        },
        talkQuestions: [
          'Why is it important that both start at 0?',
          'How many more cubes long is the pencil than the crayon?',
        ],
        revealAnswer: 'Pencil is longer (3 more cubes)',
        revealStrategies: [
          '7 cubes is longer than 4 cubes by 3 cubes (7 − 4 = 3).',
          'Both must start at the exact same 0 line to compare fairly.',
        ],
      },
    ],
    'find-error': [
      {
        headline: 'Bigger Size ≠ Heavier Weight',
        stimulus: 'Sam saw a huge fluffy sponge and a small brass weight. He guessed the huge sponge must be heavier! Spot Sam’s misconception.',
        visual: {
          kind: 'student-work',
          studentName: 'Sam',
          claim: 'The big sponge is heavier than the small metal weight.',
          steps: ['Look at which object looks bigger', 'Sponge takes up more space', 'Assume bigger = heavier'],
        },
        talkQuestions: [
          'Can a small metal weight push a balance scale lower than a large sponge?',
          'How do we test weight vs. length?',
        ],
        revealAnswer: 'Small weight is heavier (size does not decide weight)',
        revealStrategies: [
          'Length/size and weight are different attributes — a small dense object can be heavier than a big light one.',
          'On a balance scale, the heavier side always drops lower.',
        ],
      },
      {
        headline: 'Calling a Cube a "Square"',
        stimulus: 'Tessa held a 3D wooden number cube in her hand and called it a "square." How can you help Tessa name the 3D solid?',
        visual: {
          kind: 'student-work',
          studentName: 'Tessa',
          claim: 'A wooden block is a flat square.',
          steps: ['Look at one square face', 'Call the whole 3D block a square'],
        },
        talkQuestions: [
          'Is a wooden block flat like paper, or solid with 6 square faces?',
          'What is the 3D solid shape name for a block with 6 square faces?',
        ],
        revealAnswer: 'Cube (3D solid with 6 flat square faces)',
        revealStrategies: [
          'A square is flat (2D), while a cube is solid (3D) with 6 flat square faces.',
          'Real cubes include dice, wooden blocks, and gift boxes.',
        ],
      },
    ],
    'notice-wonder': [
      {
        headline: 'Sorted Classroom 3D Shapes',
        stimulus: 'Count the sorted shapes in this class bin (each ● = 1 item). What do you notice and wonder?',
        visual: {
          kind: 'data-table',
          headers: ['Category', 'Sorted Items', 'Count?'],
          rows: [
            ['Cubes', '● ● ● ● ●', '?'],
            ['Spheres', '● ● ●', '?'],
            ['Cylinders', '● ● ● ●', '?'],
          ],
        },
        talkQuestions: [
          'Which shape category has the most items and which has the fewest?',
          'How many items are in Cubes and Spheres together?',
        ],
        revealAnswer: 'Cubes: 5, Spheres: 3, Cylinders: 4',
        revealStrategies: [
          'Count 1 per symbol: 5 cubes, 3 spheres, and 4 cylinders.',
          'Cubes have the most (5) and Spheres have the fewest (3).',
        ],
      },
      {
        headline: 'Roll, Slide, or Stack?',
        stimulus: 'Compare a Cube, Sphere, Cone, and Cylinder on a ramp and table. What do you notice and wonder?',
        visual: { kind: 'equation-card', expression: 'Cube (6 flat)  |  Cylinder (2 flat)  |  Cone (1 flat)  |  Sphere (0 flat)', note: 'Flat faces stack; curved surfaces roll!' },
        talkQuestions: [
          'Which two solids can stack neatly one on top of another?',
          'Which solid rolls in every direction because it has 0 flat faces?',
        ],
        revealAnswer: 'Cube & Cylinder stack; Sphere rolls everywhere',
        revealStrategies: [
          'Flat top and bottom faces let cubes and cylinders stack.',
          'Curved surfaces allow spheres, cones, and cylinders to roll.',
        ],
      },
    ],
    wodb: [
      {
        headline: 'Four 3D Solid Shapes',
        stimulus: 'Compare Cube, Sphere, Cone, and Cylinder. Which one doesn’t belong, and why?',
        wodbItems: [
          { label: 'A', display: 'Cube', sublabel: '6 flat square faces', whyUnique: 'Only solid with 0 curved surfaces (does not roll).' },
          { label: 'B', display: 'Sphere', sublabel: '0 flat faces', whyUnique: 'Only solid with 0 flat faces (cannot slide or stack).' },
          { label: 'C', display: 'Cone', sublabel: '1 flat circle + tip', whyUnique: 'Only solid coming to a point (tip) at the top.' },
          { label: 'D', display: 'Cylinder', sublabel: '2 flat circles', whyUnique: 'Only solid that rolls, slides, AND stacks.' },
        ],
        talkQuestions: [
          'Which solid has no flat faces at all?',
          'Which solid cannot roll because every face is flat?',
        ],
        revealAnswer: 'Every solid A–D stands out by flat faces, curves, or motion!',
        revealStrategies: [
          'Cube has only flat faces; Sphere has only curved surface; Cone has a tip; Cylinder has 2 flat circles.',
          'Flat faces vs. curved surfaces determine how solids roll, slide, and stack.',
        ],
      },
      {
        headline: 'Four Measurement Attributes',
        stimulus: 'Compare these four ways we measure objects in Kindergarten. Pick one that doesn’t belong.',
        wodbItems: [
          { label: 'A', display: 'Longer / Shorter', sublabel: 'Length on a bar', whyUnique: 'Only attribute comparing end-to-end distance.' },
          { label: 'B', display: 'Heavier / Lighter', sublabel: 'Balance scale', whyUnique: 'Only attribute tested on a balance scale.' },
          { label: 'C', display: 'Holds More / Less', sublabel: 'Scoop capacity', whyUnique: 'Only attribute measuring how much fills inside a container.' },
          { label: 'D', display: 'Sort by Color', sublabel: 'Count categories', whyUnique: 'Only attribute that sorts objects into groups instead of comparing two sizes.' },
        ],
        talkQuestions: [
          'Which three attributes compare two objects directly (more/less)?',
          'Which one sorts a collection into categories to count?',
        ],
        revealAnswer: 'Any choice A–D is unique by tool or comparison type!',
        revealStrategies: [
          'A measures length; B measures weight; C measures capacity; D sorts into category counts.',
          'Length, weight, and capacity are measurable attributes of objects.',
        ],
      },
    ],
  }),
];
