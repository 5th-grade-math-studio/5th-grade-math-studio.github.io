import { withIndefiniteArticle } from '../../utils/grammar.ts';
import {
  COUNTING_ITEM_LABELS,
  getCountForwardFeedback,
  getCounting10Feedback,
  solveCountForward,
  solveCounting10,
  type CountingArrangement,
  type CountingItemKind,
} from '../gkCounting10.ts';
import {
  getCompareChoiceFeedback,
  getCompareNumericFeedback,
  solveCompareNumbers,
  type CompareSymbol,
} from '../gkCompareNumbers.ts';
import {
  GK_FLAT_SHAPES,
  GK_POSITION_SCENES,
  GK_SHAPE_PUZZLES,
  getFlatShapeChoiceFeedback,
  getFlatShapeCountFeedback,
  getPositionFeedback,
} from '../gkFlatShapes.ts';
import {
  GK_STORY_ITEMS,
  getGkAddSubFeedback,
  solveGkAddSub,
} from '../gkAddSubStories.ts';
import {
  getGkMake10Feedback,
  solveGkMake10,
} from '../gkMake10.ts';
import {
  formatGkOneWord,
  getGkTeenFeedback,
  solveGkTeenNumber,
} from '../gkTeenNumbers.ts';
import {
  GK_MEASURE_COMPARE_PRESETS,
  GK_SOLID_SHAPES,
  GK_SORT_SETS,
  getGkChoiceFeedback,
  getGkSolidFaceCountFeedback,
  getGkSortCountFeedback,
} from '../gkSolidShapesMeasure.ts';
import type { ExitTicketQuestion } from './types.ts';
import { parseStrictWhole, pick, randInt } from './helpers.ts';

function sanitizeNonSpoilingFeedback(feedback: string, expectedDisplay: string, fallback: string): string {
  if (expectedDisplay.length >= 2 && feedback.includes(expectedDisplay)) {
    return fallback;
  }
  return feedback;
}

function formatGkCompareClause(questionWord: string): string {
  return questionWord.startsWith('holds ') ? questionWord : `is ${questionWord}`;
}

const GK_NAMES = ['Maya', 'Leo', 'Priya', 'Noah', 'Elena', 'Sam', 'Tessa', 'Owen'] as const;

export function buildGkUnit1(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;

  if (mode === 0) {
    const count = randInt(rng, 1, 10);
    const arrangement = pick(rng, ['line', 'array', 'circle', 'scatter'] as const satisfies readonly CountingArrangement[]);
    const item = pick(rng, ['star', 'apple', 'cube', 'duck'] as const satisfies readonly CountingItemKind[]);
    const frameVariant = count <= 5 && rng() < 0.5 ? '5-frame' : '10-frame';
    solveCounting10(count, arrangement, item, frameVariant);
    const arrangementLabel =
      arrangement === 'line'
        ? 'in a line'
        : arrangement === 'array'
          ? 'in 2 neat rows'
          : arrangement === 'circle'
            ? 'in a circle'
            : 'scattered on the mat';
    const dots = '● '.repeat(count).trim();
    const expected = String(count);

    return {
      id: `gku1-${idx}`,
      unitLabel: 'Kindergarten · Unit 1 · Count Objects 1–10',
      standard: 'K.CC.B.4',
      prompt: `Count the ${COUNTING_ITEM_LABELS[item].plural} (${dots}) arranged ${arrangementLabel} on the ${frameVariant}. How many ${COUNTING_ITEM_LABELS[item].plural} are there?`,
      hint: 'Touch and count each dot one by one from 1. The last number you say tells how many in all.',
      inputKind: 'number',
      placeholder: '1 to 10',
      expectedDisplay: expected,
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
        const fb = getCounting10Feedback(String(n), count);
        if (!fb.ok) {
          return {
            ok: false,
            feedback: sanitizeNonSpoilingFeedback(
              fb.message,
              expected,
              'Touch and count each counter one by one from 1.'
            ),
          };
        }
        return { ok: true, feedback: fb.message };
      },
    };
  }

  if (mode === 1) {
    const start = randInt(rng, 1, 8);
    const stepCount = randInt(rng, 1, Math.min(3, 10 - start));
    const sol = solveCountForward(start, stepCount);
    const expected = String(sol.target);
    const stepWord = stepCount === 1 ? '1 step' : `${stepCount} steps`;

    return {
      id: `gku1-${idx}`,
      unitLabel: 'Kindergarten · Unit 1 · Count Forward Within 10',
      standard: 'K.CC.A.2',
      prompt: `Start at ${start} and count forward ${stepWord}. What number do you land on?`,
      hint: `Hold ${start} in your head and say the next ${stepCount === 1 ? 'number' : `${stepCount} numbers`} in counting order.`,
      inputKind: 'number',
      placeholder: 'Number',
      expectedDisplay: expected,
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
        const fb = getCountForwardFeedback(String(n), sol);
        if (!fb.ok) {
          return {
            ok: false,
            feedback: sanitizeNonSpoilingFeedback(
              fb.message,
              expected,
              `Start at ${start} and count forward ${stepWord} without recounting ${start}.`
            ),
          };
        }
        return { ok: true, feedback: fb.message };
      },
    };
  }

  const count = randInt(rng, 2, 10);
  const frameVariant = count <= 5 ? '5-frame' : '10-frame';
  const sol = solveCounting10(count, 'array', 'cube', frameVariant);
  const topDots = '● '.repeat(Math.min(5, count)).trim();
  const bottomDots = sol.extraOverFive > 0 ? '● '.repeat(sol.extraOverFive).trim() : '';
  const rowPrompt =
    count <= 5
      ? `A 5-frame shows [${topDots}]`
      : `A 10-frame shows a full top row of 5 [${topDots}] and a bottom row [${bottomDots}]`;
  const expected = String(count);

  return {
    id: `gku1-${idx}`,
    unitLabel: 'Kindergarten · Unit 1 · Subitize 5 & 10-Frames',
    standard: 'K.CC.B.5',
    prompt: `${rowPrompt}. How many counters are on the ${frameVariant} in all?`,
    hint: count > 5 ? 'See the full top row of 5 first, then count on the bottom counters.' : 'Subitize the cubes in the 5-frame.',
    inputKind: 'number',
    placeholder: 'Total',
    expectedDisplay: expected,
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
      const fb = getCounting10Feedback(String(n), count);
      if (!fb.ok) {
        return {
          ok: false,
          feedback: sanitizeNonSpoilingFeedback(
            fb.message,
            expected,
            'Count the top row first, then any counters in the bottom row.'
          ),
        };
      }
      return { ok: true, feedback: fb.message };
    },
  };
}

const GK_COMPARE_ITEMS: ReadonlyArray<[string, string]> = [
  ['bears', 'frogs'],
  ['apples', 'pears'],
  ['stars', 'moons'],
  ['cubes', 'beads'],
  ['ducks', 'boats'],
];

function formatGkCompareCount(n: number, pluralLabel: string): string {
  return `${n} ${n === 1 ? pluralLabel.slice(0, -1) : pluralLabel}`;
}

export function buildGkUnit2(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;
  const [itemA, itemB] = pick(rng, GK_COMPARE_ITEMS);

  if (mode === 0) {
    const a = randInt(rng, 1, 10);
    let b = randInt(rng, 1, 10);
    if (rng() < 0.2) b = a;
    const sol = solveCompareNumbers(a, b, itemA, itemB);
    const expected = sol.relation === 'more' ? 'More' : sol.relation === 'fewer' ? 'Fewer' : 'Same';
    const labelA = formatGkCompareCount(a, itemA);
    const labelB = formatGkCompareCount(b, itemB);

    return {
      id: `gku2-${idx}`,
      unitLabel: 'Kindergarten · Unit 2 · Compare Groups',
      standard: 'K.CC.C.6',
      prompt: `Group A has ${labelA} and Group B has ${labelB}. Does Group A have MORE, FEWER, or the SAME as Group B?`,
      hint: 'Match one item from Group A to one item from Group B and check which group has extras left over (More, Fewer, or Same).',
      inputKind: 'choice',
      choices: ['More', 'Fewer', 'Same'],
      expectedDisplay: expected,
      checkAnswer: (raw) => {
        const fb = getCompareChoiceFeedback(raw, sol);
        if (!fb.ok) {
          return {
            ok: false,
            feedback: `Check the order: compare Group A (${labelA}) to Group B (${labelB}) and pick More, Fewer, or Same.`,
          };
        }
        return { ok: true, feedback: fb.message };
      },
    };
  }

  if (mode === 1) {
    const a = randInt(rng, 1, 10);
    let b = randInt(rng, 1, 10);
    if (rng() < 0.2) b = a;
    const sol = solveCompareNumbers(a, b, itemA, itemB);
    const expected = sol.symbol;

    return {
      id: `gku2-${idx}`,
      unitLabel: 'Kindergarten · Unit 2 · Compare Numerals 1–10',
      standard: 'K.CC.C.7',
      prompt: `Compare the two written numbers (${itemA} vs. ${itemB}): ${a} ___ ${b}`,
      hint: 'Compare which number comes farther along the 0–10 counting line (choose >, <, or =).',
      inputKind: 'choice',
      choices: ['>', '<', '='],
      expectedDisplay: expected,
      checkAnswer: (raw) => {
        const trimmed = raw.trim() as CompareSymbol;
        if (trimmed !== '>' && trimmed !== '<' && trimmed !== '=') {
          return { ok: false, feedback: 'Choose >, <, or =.' };
        }
        const fb = getCompareChoiceFeedback(trimmed, sol);
        if (!fb.ok) {
          return {
            ok: false,
            feedback: `Compare ${a} and ${b} on the 0–10 number line and choose >, <, or =.`,
          };
        }
        return { ok: true, feedback: fb.message };
      },
    };
  }

  const a = randInt(rng, 1, 10);
  let b = randInt(rng, 1, 10);
  if (b === a) b = a === 10 ? 8 : a + 1;
  const sol = solveCompareNumbers(a, b, itemA, itemB);
  const askGreater = rng() < 0.5;
  const expectedVal = askGreater ? sol.greaterValue : sol.lesserValue;
  const expected = String(expectedVal);
  const labelA = formatGkCompareCount(a, itemA);
  const labelB = formatGkCompareCount(b, itemB);

  return {
    id: `gku2-${idx}`,
    unitLabel: 'Kindergarten · Unit 2 · Greater or Fewer Number',
    standard: 'K.CC.C.7',
    prompt: askGreater
      ? `Which number is MORE (greater) between ${labelA} and ${labelB}?`
      : `Which number is FEWER (less) between ${labelA} and ${labelB}?`,
    hint: askGreater
      ? 'Pick the number that is farther to the right on the 0–10 number line.'
      : 'Pick the number that is closer to 0 on the 0–10 number line.',
    inputKind: 'number',
    placeholder: 'Number',
    expectedDisplay: expected,
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
      const fb = getCompareNumericFeedback(String(n), expectedVal, sol, askGreater ? 'greater' : 'lesser');
      if (!fb.ok) {
        return {
          ok: false,
          feedback: sanitizeNonSpoilingFeedback(
            fb.message,
            expected,
            'Compare the two numbers on a 0–10 line and pick the matching number.'
          ),
        };
      }
      return { ok: true, feedback: fb.message };
    },
  };
}

export function buildGkUnit3(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;

  if (mode === 0) {
    const shape = pick(rng, GK_FLAT_SHAPES);
    const attribute: 'sides' | 'corners' = rng() < 0.5 ? 'sides' : 'corners';
    const expectedVal = attribute === 'sides' ? shape.straightSides : shape.corners;
    const turnedCue = pick(rng, ['sitting flat', 'turned 45°', 'turned upside down'] as const);

    return {
      id: `gku3-${idx}`,
      unitLabel: 'Kindergarten · Unit 3 · Flat Shape Attributes',
      standard: 'K.G.B.4',
      prompt: `How many ${attribute === 'sides' ? 'straight sides' : 'corners'} does ${withIndefiniteArticle(shape.name)} ${shape.name.toLowerCase()} (${turnedCue}) have?`,
      hint: 'Count the straight edges or corners around the flat shape. Turning a shape never changes its sides or corners.',
      inputKind: 'number',
      placeholder: '0 to 6',
      expectedDisplay: String(expectedVal),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
        const fb = getFlatShapeCountFeedback(String(n), shape, attribute);
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  if (mode === 1) {
    const shape = pick(rng, GK_FLAT_SHAPES);
    const turnedCue = pick(rng, ['small red', 'large blue', 'turned sideways', 'tilted'] as const);
    const otherChoices = GK_FLAT_SHAPES.filter((s) => s.id !== shape.id).slice(0, 3).map((s) => s.name);
    const choices = [shape.name, ...otherChoices];
    if (rng() < 0.5) [choices[0], choices[1]] = [choices[1], choices[0]];
    if (rng() < 0.5) [choices[2], choices[3]] = [choices[3], choices[2]];

    const promptDesc =
      shape.curvedEdges > 0
        ? `${withIndefiniteArticle(turnedCue)} ${turnedCue} flat shape that is completely round with 0 straight sides and 0 corners`
        : `${withIndefiniteArticle(turnedCue)} ${turnedCue} closed flat shape with ${shape.straightSides} straight sides and ${shape.corners} corners${shape.id === 'square' ? ' (all 4 sides equal)' : shape.id === 'rectangle' ? ' (2 long sides and 2 short sides)' : ''}`;

    return {
      id: `gku3-${idx}`,
      unitLabel: 'Kindergarten · Unit 3 · Name Flat Shapes',
      standard: 'K.G.A.2',
      prompt: `Which flat shape is ${promptDesc}?`,
      hint: 'Use the straight sides and corners (not color, size, or how the shape is turned) to name it.',
      inputKind: 'choice',
      choices,
      expectedDisplay: shape.name,
      checkAnswer: (raw) => {
        const matched = GK_FLAT_SHAPES.find((s) => s.name.toLowerCase() === raw.trim().toLowerCase());
        if (!matched) return { ok: false, feedback: 'Pick one of the listed flat shape names.' };
        const fb = getFlatShapeChoiceFeedback(matched.id, shape, 45);
        if (!fb.ok) {
          return {
            ok: false,
            feedback: 'Check the number of straight sides and corners on each flat shape.',
          };
        }
        return { ok: true, feedback: fb.message };
      },
    };
  }

  if (rng() < 0.55) {
    const scene = pick(rng, GK_POSITION_SCENES);
    const excludedSideWord =
      scene.positionWord === 'beside'
        ? 'next to'
        : scene.positionWord === 'next to'
          ? 'beside'
          : 'next to';
    const distractors = ['above', 'below', 'beside', 'behind', 'in front of', 'next to'].filter(
      (w) => w !== scene.positionWord && w !== excludedSideWord
    );
    const choices = [scene.positionWord, distractors[0], distractors[1], distractors[2]];
    if (rng() < 0.5) [choices[0], choices[1]] = [choices[1], choices[0]];
    if (rng() < 0.5) [choices[2], choices[3]] = [choices[3], choices[2]];

    return {
      id: `gku3-${idx}`,
      unitLabel: 'Kindergarten · Unit 3 · Position Words',
      standard: 'K.G.A.1',
      prompt: `Picture clue: "${scene.hint}" Which position word tells where the ${scene.subjectLabel} is compared to the ${scene.anchorLabel}?`,
      hint: `Think about whether the ${scene.subjectLabel} sits higher, lower, at the side, closer to you, or farther back than the ${scene.anchorLabel}.`,
      inputKind: 'choice',
      choices,
      expectedDisplay: scene.positionWord,
      checkAnswer: (raw) => {
        const fb = getPositionFeedback(raw, scene);
        if (!fb.ok) {
          return {
            ok: false,
            feedback: `Re-read the picture clue for the ${scene.subjectLabel} and ${scene.anchorLabel}.`,
          };
        }
        return { ok: true, feedback: fb.message };
      },
    };
  }

  const puzzle = pick(rng, GK_SHAPE_PUZZLES);
  const puzzlePromptMap: Record<string, string> = {
    '2-triangles-square':
      'Shape puzzle: You fit 2 right triangles together along their slanted edge so all 4 outer sides are equal. Which flat shape is built?',
    '2-squares-rectangle':
      'Shape puzzle: You place 2 squares side by side so opposite outer sides match (2 long sides and 2 short sides). Which flat shape is built?',
    '6-triangles-hexagon':
      'Shape puzzle: You fit 6 small triangles around a center point to make 6 outer straight sides. Which flat shape is built?',
    '2-triangles-big-triangle':
      'Shape puzzle: You join 2 small right triangles edge-to-edge to make a bigger 3-sided shape. Which flat shape is built?',
  };
  const choices = ['Square', 'Rectangle', 'Hexagon', 'Triangle'];
  if (rng() < 0.5) [choices[0], choices[1]] = [choices[1], choices[0]];
  if (rng() < 0.5) [choices[2], choices[3]] = [choices[3], choices[2]];
  if (rng() < 0.5) [choices[0], choices[2]] = [choices[2], choices[0]];

  return {
    id: `gku3-${idx}`,
    unitLabel: 'Kindergarten · Unit 3 · Compose Shapes',
    standard: 'K.G.B.6',
    prompt:
      puzzlePromptMap[puzzle.id] ??
      'Shape puzzle: You fit 2 right triangles together along their slanted edge so all 4 outer sides are equal. Which flat shape is built?',
    hint: 'Count the outer straight sides and check whether all sides are equal or form long and short pairs.',
    inputKind: 'choice',
    choices,
    expectedDisplay: puzzle.targetName,
    checkAnswer: (raw) => {
      const matched = GK_FLAT_SHAPES.find((s) => s.name.toLowerCase() === raw.trim().toLowerCase());
      if (!matched) return { ok: false, feedback: 'Pick one of the listed flat shape names.' };
      if (matched.id === puzzle.targetShape) {
        return { ok: true, feedback: `Nice job! ${puzzle.description}` };
      }
      const targetSpec = GK_FLAT_SHAPES.find((s) => s.id === puzzle.targetShape)!;
      if (matched.straightSides === targetSpec.straightSides) {
        return {
          ok: false,
          feedback:
            'Both shapes have 4 straight sides — check whether all 4 outer sides are equal or come in 2 long and 2 short pairs.',
        };
      }
      return {
        ok: false,
        feedback: `Check the outer straight sides: ${withIndefiniteArticle(matched.name)} ${matched.name} has ${matched.straightSides}, while this composed shape has ${targetSpec.straightSides}.`,
      };
    },
  };
}

export function buildGkUnit4(rng: () => number, idx: number): ExitTicketQuestion {
  const isSub = idx % 2 === 1;
  const item = pick(rng, GK_STORY_ITEMS);
  const name = pick(rng, GK_NAMES);

  if (!isSub) {
    const a = randInt(rng, 1, 8);
    const b = randInt(rng, 1, 10 - a);
    const sol = solveGkAddSub('add', a, b, item.id);
    const expected = String(sol.answer);

    return {
      id: `gku4-${idx}`,
      unitLabel: 'Kindergarten · Unit 4 · Addition Stories Within 10',
      standard: 'K.OA.A.2',
      prompt: `${name}'s story: ${sol.storyPrompt} (${sol.questionEquationText})`,
      hint: `Put ${a} and ${b} together on a 10-frame and count all together.`,
      inputKind: 'number',
      placeholder: 'Total',
      expectedDisplay: expected,
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
        const fb = getGkAddSubFeedback(String(n), sol);
        if (!fb.ok) {
          return {
            ok: false,
            feedback: sanitizeNonSpoilingFeedback(fb.message, expected, sol.guidedHint),
          };
        }
        return { ok: true, feedback: fb.message };
      },
    };
  }

  const a = randInt(rng, 3, 10);
  const b = randInt(rng, 1, a - 1);
  const sol = solveGkAddSub('sub', a, b, item.id);
  const expected = String(sol.answer);

  return {
    id: `gku4-${idx}`,
    unitLabel: 'Kindergarten · Unit 4 · Subtraction Stories Within 10',
    standard: 'K.OA.A.1',
    prompt: `${name}'s story: ${sol.storyPrompt} (${sol.questionEquationText})`,
    hint: `Start with ${a} and take away ${b}. Count how many are left.`,
    inputKind: 'number',
    placeholder: 'Left over',
    expectedDisplay: expected,
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
      const fb = getGkAddSubFeedback(String(n), sol);
      if (!fb.ok) {
        return {
          ok: false,
          feedback: sanitizeNonSpoilingFeedback(fb.message, expected, sol.guidedHint),
        };
      }
      return { ok: true, feedback: fb.message };
    },
  };
}

export function buildGkUnit5(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;

  if (mode === 0) {
    const partA = randInt(rng, 1, 9);
    const sol = solveGkMake10('make-10', 10, partA);
    const obj = pick(rng, ['red counters', 'amber cubes', 'stars', 'dots'] as const);
    const objLabel = partA === 1 ? obj.slice(0, -1) : obj;

    return {
      id: `gku5-${idx}`,
      unitLabel: 'Kindergarten · Unit 5 · Friends of 10',
      standard: 'K.OA.A.4',
      prompt: `A 10-frame has ${partA} ${objLabel}. How many more fill the 10-frame to make 10? (${partA} + ? = 10)`,
      hint: `Count the empty squares on the 10-frame after ${partA}.`,
      inputKind: 'number',
      placeholder: '1 to 9',
      expectedDisplay: String(sol.answer),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
        const fb = getGkMake10Feedback(String(n), sol);
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  if (mode === 1) {
    const whole = randInt(rng, 5, 10);
    const partA = randInt(rng, 1, whole - 1);
    const sol = solveGkMake10('decompose', whole, partA);
    const name = pick(rng, GK_NAMES);

    return {
      id: `gku5-${idx}`,
      unitLabel: 'Kindergarten · Unit 5 · Decompose Numbers to 10',
      standard: 'K.OA.A.3',
      prompt: `${name} shakes and spills ${whole} counters: ${partA} ${partA === 1 ? 'lands' : 'land'} amber and the rest land rose. Complete ${whole} = ${partA} + ?`,
      hint: `Start with whole ${whole} and one part ${partA}. Find the other part that completes ${whole}.`,
      inputKind: 'number',
      placeholder: 'Missing part',
      expectedDisplay: String(sol.answer),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
        const fb = getGkMake10Feedback(String(n), sol);
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  const isSub = rng() < 0.45;
  if (isSub) {
    const whole = randInt(rng, 2, 5);
    const partA = randInt(rng, 1, whole - 1);
    const sol = solveGkMake10('fluency-sub', whole, partA);
    return {
      id: `gku5-${idx}`,
      unitLabel: 'Kindergarten · Unit 5 · Fluency Within 5',
      standard: 'K.OA.A.5',
      prompt: `Fast subtraction fact within 5: ${whole} − ${partA} = ?`,
      hint: `Start with ${whole} on a 5-frame and take away ${partA}.`,
      inputKind: 'number',
      placeholder: '0 to 5',
      expectedDisplay: String(sol.answer),
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
        const fb = getGkMake10Feedback(String(n), sol);
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  const whole = randInt(rng, 2, 5);
  const partA = randInt(rng, 1, whole - 1);
  const partB = whole - partA;
  const sol = solveGkMake10('fluency-add', whole, partA);
  return {
    id: `gku5-${idx}`,
    unitLabel: 'Kindergarten · Unit 5 · Fluency Within 5',
    standard: 'K.OA.A.5',
    prompt: `Fast addition fact within 5: ${partA} + ${partB} = ?`,
    hint: `Put ${partA} and ${partB} together on a 5-frame.`,
    inputKind: 'number',
    placeholder: '1 to 5',
    expectedDisplay: String(sol.answer),
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
      const fb = getGkMake10Feedback(String(n), sol);
      return { ok: fb.ok, feedback: fb.message };
    },
  };
}

export function buildGkUnit6(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;

  if (mode === 0) {
    const ones = randInt(rng, 1, 9);
    const sol = solveGkTeenNumber('compose', ones);
    const expected = String(sol.answer);

    return {
      id: `gku6-${idx}`,
      unitLabel: 'Kindergarten · Unit 6 · Compose Teen Numbers',
      standard: 'K.NBT.A.1',
      prompt: `A double 10-frame has 1 full ten and ${formatGkOneWord(ones)} more. What teen number is 10 + ${ones}?`,
      hint: `Start with 10 in the top frame and count on ${formatGkOneWord(ones)} in the second frame.`,
      inputKind: 'number',
      placeholder: '11 to 19',
      expectedDisplay: expected,
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
        const fb = getGkTeenFeedback(String(n), sol);
        if (!fb.ok) {
          return {
            ok: false,
            feedback: sanitizeNonSpoilingFeedback(
              fb.message,
              expected,
              `Remember the full 10-frame comes first (1 ten), followed by ${ones} extra ones.`
            ),
          };
        }
        return { ok: true, feedback: fb.message };
      },
    };
  }

  if (mode === 1) {
    const ones = randInt(rng, 1, 9);
    const sol = solveGkTeenNumber('missing-ones', ones);
    const expected = String(sol.answer);

    return {
      id: `gku6-${idx}`,
      unitLabel: 'Kindergarten · Unit 6 · Break Apart Teen Numbers',
      standard: 'K.NBT.A.1',
      prompt: `Break ${sol.teenNumber} into 10 and some more ones: ${sol.teenNumber} = 10 + ?`,
      hint: `The 1 in ${sol.teenNumber} stands for 10. Find how many extra ones are left past 10.`,
      inputKind: 'number',
      placeholder: '1 to 9',
      expectedDisplay: expected,
      checkAnswer: (raw) => {
        const n = parseStrictWhole(raw);
        if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
        const fb = getGkTeenFeedback(String(n), sol);
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  const start = randInt(rng, 10, 18);
  const step = randInt(rng, 1, Math.min(4, 20 - start));
  const sol = solveGkTeenNumber('count-forward', Math.max(1, start + step - 10), start, step);
  const expected = String(sol.answer);
  const stepWord = formatGkOneWord(step, 'step', 'steps');

  return {
    id: `gku6-${idx}`,
    unitLabel: 'Kindergarten · Unit 6 · Count Forward to 20',
    standard: 'K.CC.A.2',
    prompt: `Start at ${start} and count forward ${stepWord}. What number do you land on?`,
    hint: `Say ${start}, then count forward ${stepWord} without counting ${start} as a step.`,
    inputKind: 'number',
    placeholder: '11 to 20',
    expectedDisplay: expected,
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
      const fb = getGkTeenFeedback(String(n), sol);
      if (!fb.ok) {
        return {
          ok: false,
          feedback: sanitizeNonSpoilingFeedback(
            fb.message,
            expected,
            `Hold ${start} in your head and count ${stepWord} forward.`
          ),
        };
      }
      return { ok: true, feedback: fb.message };
    },
  };
}

export function buildGkUnit7(rng: () => number, idx: number): ExitTicketQuestion {
  const mode = idx % 3;

  if (mode === 0) {
    const shape = pick(rng, GK_SOLID_SHAPES);
    if (rng() < 0.5) {
      return {
        id: `gku7-${idx}`,
        unitLabel: 'Kindergarten · Unit 7 · 3D Solid Shape Faces',
        standard: 'K.G.B.4',
        prompt: `How many flat faces does a 3D ${shape.name.toLowerCase()} (like ${withIndefiniteArticle(shape.realExamples[0])} ${shape.realExamples[0].toLowerCase()}) have?`,
        hint: `Count only the flat faces on the ${shape.name.toLowerCase()}, not any curved surface.`,
        inputKind: 'number',
        placeholder: '0 to 6',
        expectedDisplay: String(shape.flatFaces),
        checkAnswer: (raw) => {
          const n = parseStrictWhole(raw);
          if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
          const fb = getGkSolidFaceCountFeedback(String(n), shape);
          return { ok: fb.ok, feedback: fb.message };
        },
      };
    }

    const choices = GK_SOLID_SHAPES.map((s) => s.name);
    if (rng() < 0.5) [choices[0], choices[1]] = [choices[1], choices[0]];
    if (rng() < 0.5) [choices[2], choices[3]] = [choices[3], choices[2]];
    const clue =
      shape.id === 'cube'
        ? 'has 6 flat square faces and stacks neatly'
        : shape.id === 'sphere'
          ? 'is completely round with 0 flat faces and rolls in any direction'
          : shape.id === 'cone'
            ? 'has 1 flat circle face at the bottom and comes to a tip at the top'
            : 'has 2 flat circle faces (top and bottom) and a curved side that rolls and stacks';

    return {
      id: `gku7-${idx}`,
      unitLabel: 'Kindergarten · Unit 7 · Name 3D Solid Shapes',
      standard: 'K.G.A.2',
      prompt: `Which 3D solid shape ${clue}?`,
      hint: 'Check the number of flat faces and whether the solid shape rolls, slides, or stacks.',
      inputKind: 'choice',
      choices,
      expectedDisplay: shape.name,
      checkAnswer: (raw) => {
        const fb = getGkChoiceFeedback(
          raw.trim(),
          shape.name,
          `Check the flat faces and curved surfaces of each 3D solid shape.`,
          'flat-vs-solid-confusion'
        );
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  if (mode === 1) {
    const preset = pick(rng, GK_MEASURE_COMPARE_PRESETS);
    const askFirstVal = rng() < 0.5;

    if (preset.measureKind === 'length' && askFirstVal) {
      const targetLabel = rng() < 0.5 ? preset.labelA : preset.labelB;
      const targetVal = targetLabel === preset.labelA ? preset.valA : preset.valB;
      const firstPart = Math.max(1, Math.min(targetVal - 1, 2));
      const secondPart = targetVal - firstPart;
      return {
        id: `gku7-${idx}`,
        unitLabel: 'Kindergarten · Unit 7 · Compare Length',
        standard: 'K.MD.A.2',
        prompt: `Line up the ${targetLabel.toLowerCase()} at 0 on the cube bar. You place ${firstPart} red ${firstPart === 1 ? 'cube' : 'cubes'} and ${secondPart} blue ${secondPart === 1 ? 'cube' : 'cubes'} end-to-end. How many ${preset.unitLabel} long is it?`,
        hint: 'Start at 0 and count all the unit cubes end-to-end along the object.',
        inputKind: 'number',
        placeholder: preset.unitLabel,
        expectedDisplay: String(targetVal),
        checkAnswer: (raw) => {
          const n = parseStrictWhole(raw);
          if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
          if (n === targetVal) {
            return { ok: true, feedback: `Yes! The ${targetLabel.toLowerCase()} is ${targetVal} ${preset.unitLabel} long.` };
          }
          return {
            ok: false,
            feedback: `Start at 0 and count every unit space under the ${targetLabel.toLowerCase()}.`,
          };
        },
      };
    }

    const winner =
      preset.questionWord === 'shorter'
        ? preset.valA <= preset.valB
          ? preset.labelA
          : preset.labelB
        : preset.valA >= preset.valB
          ? preset.labelA
          : preset.labelB;
    const choices = [preset.labelA, preset.labelB];
    if (rng() < 0.5) [choices[0], choices[1]] = [choices[1], choices[0]];

    const unitWord = (v: number) =>
      v === 1 && preset.unitLabel.endsWith('s') ? preset.unitLabel.slice(0, -1) : preset.unitLabel;
    const compareClause = formatGkCompareClause(preset.questionWord);
    const hint =
      preset.measureKind === 'length'
        ? `Look at both objects lined up at 0 and count the units from end to end to find the ${preset.questionWord} one.`
        : preset.measureKind === 'weight'
          ? `Think about a balance scale: look at the block counts and pick the object with the ${preset.questionWord === 'lighter' ? 'smaller' : 'greater'} number of blocks.`
          : `Think about filling each container with scoops: count which container takes the ${preset.questionWord === 'holds less' ? 'smaller' : 'greater'} amount to fill.`;

    return {
      id: `gku7-${idx}`,
      unitLabel: 'Kindergarten · Unit 7 · Compare Size & Weight',
      standard: 'K.MD.A.2',
      prompt: `Compare ${preset.labelA} (${preset.valA} ${unitWord(preset.valA)}) and ${preset.labelB} (${preset.valB} ${unitWord(preset.valB)}). Which one ${compareClause}?`,
      hint,
      inputKind: 'choice',
      choices,
      expectedDisplay: winner,
      checkAnswer: (raw) => {
        const fb = getGkChoiceFeedback(
          raw.trim(),
          winner,
          `Compare ${preset.labelA} (${preset.valA}) and ${preset.labelB} (${preset.valB}) to find which one ${compareClause}.`,
          'size-weight-trap'
        );
        return { ok: fb.ok, feedback: fb.message };
      },
    };
  }

  const baseSet = pick(rng, GK_SORT_SETS);
  const cats = baseSet.categories.map((c) => ({
    label: c.label,
    count: randInt(rng, 1, 9),
  }));
  const targetIdx = randInt(rng, 0, cats.length - 1);
  const targetCat = cats[targetIdx];
  const otherCounts = cats.filter((_, i) => i !== targetIdx).map((c) => c.count);
  const listSummary = cats.map((c) => `${c.label}: ${'● '.repeat(c.count).trim()}`).join(' | ');

  return {
    id: `gku7-${idx}`,
    unitLabel: 'Kindergarten · Unit 7 · Sort & Count Categories',
    standard: 'K.MD.B.3',
    prompt: `Sorted "${baseSet.title}" (${listSummary}). How many items are in the "${targetCat.label}" category?`,
    hint: `Find the "${targetCat.label}" category label and count each dot.`,
    inputKind: 'number',
    placeholder: 'Count',
    expectedDisplay: String(targetCat.count),
    checkAnswer: (raw) => {
      const n = parseStrictWhole(raw);
      if (n === null) return { ok: false, feedback: 'Please enter a whole number.' };
      const fb = getGkSortCountFeedback(String(n), targetCat.count, targetCat.label, otherCounts);
      return { ok: fb.ok, feedback: fb.message };
    },
  };
}

export const GK_UNIT_BUILDERS = {
  'gk-unit-1': buildGkUnit1,
  'gk-unit-2': buildGkUnit2,
  'gk-unit-3': buildGkUnit3,
  'gk-unit-4': buildGkUnit4,
  'gk-unit-5': buildGkUnit5,
  'gk-unit-6': buildGkUnit6,
  'gk-unit-7': buildGkUnit7,
} as const;
