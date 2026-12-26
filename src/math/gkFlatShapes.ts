import { articlePhrase } from '../utils/grammar.ts';

export type GkUnit3Tab = 'flat-shapes' | 'position-puzzles';
export type GkFlatShapeId = 'circle' | 'triangle' | 'square' | 'rectangle' | 'hexagon';
export type GkPositionWord = 'above' | 'below' | 'beside' | 'in front of' | 'behind' | 'next to';

export interface DiagnosticFeedback {
  ok: boolean;
  kind: 'correct' | 'invalid' | 'curved-vs-straight' | 'orientation-trap' | 'off-by-one' | 'wrong';
  message: string;
}

export interface GkFlatShapeSpec {
  id: GkFlatShapeId;
  name: string;
  straightSides: number;
  corners: number;
  curvedEdges: number;
  definingNote: string;
  nonDefiningNote: string;
}

export const GK_FLAT_SHAPES: readonly GkFlatShapeSpec[] = [
  {
    id: 'circle',
    name: 'Circle',
    straightSides: 0,
    corners: 0,
    curvedEdges: 1,
    definingNote: 'Round curved edge with 0 straight sides and 0 corners.',
    nonDefiningNote: 'Big or small, red or blue, a circle is always round with 0 corners.',
  },
  {
    id: 'triangle',
    name: 'Triangle',
    straightSides: 3,
    corners: 3,
    curvedEdges: 0,
    definingNote: '3 straight sides and 3 corners (vertices).',
    nonDefiningNote: 'Pointing up, down, or sideways, 3 straight sides still make a triangle!',
  },
  {
    id: 'square',
    name: 'Square',
    straightSides: 4,
    corners: 4,
    curvedEdges: 0,
    definingNote: '4 equal straight sides and 4 square corners.',
    nonDefiningNote: 'Turned on a corner or sitting flat, 4 equal sides and 4 square corners stay a square!',
  },
  {
    id: 'rectangle',
    name: 'Rectangle',
    straightSides: 4,
    corners: 4,
    curvedEdges: 0,
    definingNote: '4 straight sides and 4 square corners. Opposite sides are the same.',
    nonDefiningNote: 'Tall like a door or wide like a bench, it is still a rectangle.',
  },
  {
    id: 'hexagon',
    name: 'Hexagon',
    straightSides: 6,
    corners: 6,
    curvedEdges: 0,
    definingNote: '6 straight sides and 6 corners.',
    nonDefiningNote: 'Any closed flat shape with 6 straight sides and 6 corners is a hexagon.',
  },
];

export interface GkPositionSceneSpec {
  id: string;
  positionWord: GkPositionWord;
  subjectLabel: string;
  anchorLabel: string;
  description: string;
  hint: string;
}

export const GK_POSITION_SCENES: readonly GkPositionSceneSpec[] = [
  {
    id: 'sun-above-cloud',
    positionWord: 'above',
    subjectLabel: 'Sun',
    anchorLabel: 'Cloud',
    description: 'The Sun is above the Cloud.',
    hint: 'Look higher up on the mat — the Sun sits over the Cloud.',
  },
  {
    id: 'cat-below-table',
    positionWord: 'below',
    subjectLabel: 'Ball',
    anchorLabel: 'Bench',
    description: 'The Ball is below the Bench.',
    hint: 'Look underneath — the Ball sits down under the Bench.',
  },
  {
    id: 'star-beside-box',
    positionWord: 'beside',
    subjectLabel: 'Star',
    anchorLabel: 'Box',
    description: 'The Star is beside the Box.',
    hint: 'Look right at the left side of the Box.',
  },
  {
    id: 'cone-in-front-of-fence',
    positionWord: 'in front of',
    subjectLabel: 'Cone',
    anchorLabel: 'Fence',
    description: 'The Cone is in front of the Fence.',
    hint: 'The Cone sits closer to you, covering part of the Fence.',
  },
  {
    id: 'tree-behind-house',
    positionWord: 'behind',
    subjectLabel: 'Tree',
    anchorLabel: 'House',
    description: 'The Tree is behind the House.',
    hint: 'The House is closer to you, and the Tree peeks out from the back.',
  },
  {
    id: 'flag-next-to-tent',
    positionWord: 'next to',
    subjectLabel: 'Flag',
    anchorLabel: 'Tent',
    description: 'The Flag is next to the Tent.',
    hint: 'The Flag stands right at the side of the Tent.',
  },
];

export interface GkShapePuzzleSpec {
  id: string;
  pieceCount: number;
  pieceName: string;
  targetShape: GkFlatShapeId;
  targetName: string;
  description: string;
}

export const GK_SHAPE_PUZZLES: readonly GkShapePuzzleSpec[] = [
  {
    id: '2-triangles-square',
    pieceCount: 2,
    pieceName: 'triangles',
    targetShape: 'square',
    targetName: 'Square',
    description: 'Put 2 triangles together to build 1 Square.',
  },
  {
    id: '2-squares-rectangle',
    pieceCount: 2,
    pieceName: 'squares',
    targetShape: 'rectangle',
    targetName: 'Rectangle',
    description: 'Put 2 squares side by side to build 1 Rectangle.',
  },
  {
    id: '6-triangles-hexagon',
    pieceCount: 6,
    pieceName: 'triangles',
    targetShape: 'hexagon',
    targetName: 'Hexagon',
    description: 'Put 6 triangles in a ring. They build 1 Hexagon.',
  },
  {
    id: '2-triangles-big-triangle',
    pieceCount: 2,
    pieceName: 'triangles',
    targetShape: 'triangle',
    targetName: 'Triangle',
    description: 'Put 2 small triangles edge to edge. They make 1 big Triangle.',
  },
];

export interface GkShapeStep {
  stepNumber: number;
  title: string;
  narration: string;
  revealAnswer: boolean;
}

export function formatSideWord(count: number): string {
  return count === 1 ? '1 straight side' : `${count} straight sides`;
}

export function formatCornerWord(count: number): string {
  return count === 1 ? '1 corner' : `${count} corners`;
}

export function buildGkShapeSteps(shape: GkFlatShapeSpec, rotationDeg: number): GkShapeStep[] {
  const turnedText =
    rotationDeg === 0
      ? 'sitting upright'
      : `turned ${rotationDeg}°`;
  return [
    {
      stepNumber: 1,
      title: 'Look at the edges',
      narration: `Trace the outside edge of this shape while it is ${turnedText}. Check if the edges are straight or curved.`,
      revealAnswer: false,
    },
    {
      stepNumber: 2,
      title: 'Count straight sides and corners',
      narration:
        shape.curvedEdges > 0
          ? 'This shape has 1 smooth curved edge, 0 straight sides, and 0 corners.'
          : `Count ${formatSideWord(shape.straightSides)} and ${formatCornerWord(shape.corners)}. Turning or changing color never changes the side count!`,
      revealAnswer: false,
    },
    {
      stepNumber: 3,
      title: `It is ${articlePhrase(shape.name)}!`,
      narration: `${shape.name}: ${shape.definingNote}`,
      revealAnswer: true,
    },
  ];
}

export function buildGkPositionSteps(scene: GkPositionSceneSpec): GkShapeStep[] {
  return [
    {
      stepNumber: 1,
      title: `Find the ${scene.anchorLabel}`,
      narration: `First spot the ${scene.anchorLabel} on the picture mat.`,
      revealAnswer: false,
    },
    {
      stepNumber: 2,
      title: `See where the ${scene.subjectLabel} sits`,
      narration: scene.hint,
      revealAnswer: false,
    },
    {
      stepNumber: 3,
      title: `Position word: ${scene.positionWord}`,
      narration: scene.description,
      revealAnswer: true,
    },
  ];
}

export function buildGkPuzzleSteps(puzzle: GkShapePuzzleSpec): GkShapeStep[] {
  return [
    {
      stepNumber: 1,
      title: `Count the ${puzzle.pieceName}`,
      narration: `Start with ${puzzle.pieceCount} smaller ${puzzle.pieceName}.`,
      revealAnswer: false,
    },
    {
      stepNumber: 2,
      title: 'Slide edges together',
      narration: 'Match the straight sides edge-to-edge with no gaps or overlaps.',
      revealAnswer: false,
    },
    {
      stepNumber: 3,
      title: `Built 1 ${puzzle.targetName}!`,
      narration: puzzle.description,
      revealAnswer: true,
    },
  ];
}

export function getFlatShapeChoiceFeedback(
  rawChoice: string,
  expected: GkFlatShapeSpec,
  rotationDeg = 0
): DiagnosticFeedback {
  const guess = rawChoice.trim().toLowerCase() as GkFlatShapeId;
  const matched = GK_FLAT_SHAPES.find((s) => s.id === guess);
  if (!matched) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Tap Circle, Triangle, Square, Rectangle, or Hexagon.',
    };
  }
  if (matched.id === expected.id) {
    return {
      ok: true,
      kind: 'correct',
      message: `Yes! That is ${articlePhrase(expected.name)} (${expected.definingNote})`,
    };
  }
  if (expected.id === 'square' && rotationDeg !== 0 && matched.id !== 'square') {
    return {
      ok: false,
      kind: 'orientation-trap',
      message: `Turning a shape never changes what it is! Check the 4 equal sides and 4 square corners — it is still a Square.`,
    };
  }
  if (expected.id === 'circle' || matched.id === 'circle') {
    return {
      ok: false,
      kind: 'curved-vs-straight',
      message: 'A circle is round with 0 straight sides and 0 corners. Check if the shape has straight sides!',
    };
  }
  return {
    ok: false,
    kind: 'wrong',
    message: `Count the straight sides: ${articlePhrase(matched.name)} has ${matched.straightSides}, while this shape has ${expected.straightSides}.`,
  };
}

export function getFlatShapeCountFeedback(
  raw: string,
  expectedShape: GkFlatShapeSpec,
  attribute: 'sides' | 'corners'
): DiagnosticFeedback {
  const trimmed = raw.trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Enter a whole number from 0 to 6.',
    };
  }
  const guess = Number.parseInt(trimmed, 10);
  const expected = attribute === 'sides' ? expectedShape.straightSides : expectedShape.corners;
  if (guess === expected) {
    return {
      ok: true,
      kind: 'correct',
      message: `Great counting! ${articlePhrase(expectedShape.name, true)} has ${
        attribute === 'sides' ? formatSideWord(expected) : formatCornerWord(expected)
      }.`,
    };
  }
  if (expectedShape.id === 'circle' && guess === 1) {
    return {
      ok: false,
      kind: 'curved-vs-straight',
      message: 'A circle has 1 curved edge, so it has 0 straight sides and 0 corners!',
    };
  }
  if (Math.abs(guess - expected) === 1) {
    return {
      ok: false,
      kind: 'off-by-one',
      message: `Off by 1! Touch each ${attribute === 'sides' ? 'straight side' : 'corner'} one by one around the ${expectedShape.name}.`,
    };
  }
  return {
    ok: false,
    kind: 'wrong',
    message: `Count carefully around the ${expectedShape.name.toLowerCase()} — start at one spot and stop before recounting.`,
  };
}

export function getPositionFeedback(
  rawChoice: string,
  expected: GkPositionSceneSpec
): DiagnosticFeedback {
  const norm = rawChoice.trim().toLowerCase();
  if (!norm) {
    return { ok: false, kind: 'invalid', message: 'Pick a position word.' };
  }
  if (norm === expected.positionWord) {
    return {
      ok: true,
      kind: 'correct',
      message: `Yes! ${expected.description}`,
    };
  }
  return {
    ok: false,
    kind: 'wrong',
    message: expected.hint,
  };
}

export function getPuzzleCountFeedback(
  raw: string,
  puzzle: GkShapePuzzleSpec
): DiagnosticFeedback {
  const trimmed = raw.trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) {
    return { ok: false, kind: 'invalid', message: 'Enter a whole number.' };
  }
  const guess = Number.parseInt(trimmed, 10);
  if (guess === puzzle.pieceCount) {
    return {
      ok: true,
      kind: 'correct',
      message: `Nice job! ${puzzle.description}`,
    };
  }
  return {
    ok: false,
    kind: 'wrong',
    message: `Count each smaller piece inside the ${puzzle.targetName} puzzle.`,
  };
}

export type GkUnit3SprintProblem =
  | {
      kind: 'identify-shape';
      key: string;
      tab: 'flat-shapes';
      shape: GkFlatShapeSpec;
      rotationDeg: 0 | 45 | 90 | 180;
      prompt: string;
      answer: GkFlatShapeId;
    }
  | {
      kind: 'count-sides';
      key: string;
      tab: 'flat-shapes';
      shape: GkFlatShapeSpec;
      attribute: 'sides' | 'corners';
      rotationDeg: 0 | 45 | 90 | 180;
      prompt: string;
      answer: string;
    }
  | {
      kind: 'position';
      key: string;
      tab: 'position-puzzles';
      scene: GkPositionSceneSpec;
      prompt: string;
      answer: GkPositionWord;
    }
  | {
      kind: 'puzzle-count';
      key: string;
      tab: 'position-puzzles';
      puzzle: GkShapePuzzleSpec;
      prompt: string;
      answer: string;
    };

export function getGkUnit3SprintKey(p: GkUnit3SprintProblem): string {
  return p.key;
}

function pickInt(min: number, max: number, rng: () => number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function generateGkUnit3SprintProblem(
  filter: 'all' | GkUnit3Tab = 'all',
  rng: () => number = Math.random,
  prevKey?: string
): GkUnit3SprintProblem {
  const rotations: readonly (0 | 45 | 90 | 180)[] = [0, 45, 90, 180];

  for (let attempt = 0; attempt < 30; attempt++) {
    const usePosPuzzle =
      filter === 'position-puzzles' || (filter === 'all' && rng() < 0.4);

    if (usePosPuzzle) {
      if (rng() < 0.45) {
        const puzzle = GK_SHAPE_PUZZLES[pickInt(0, GK_SHAPE_PUZZLES.length - 1, rng)];
        const key = `gk-u3-puz-${puzzle.id}`;
        if (key === prevKey && attempt < 25) continue;
        return {
          kind: 'puzzle-count',
          key,
          tab: 'position-puzzles',
          puzzle,
          prompt: `How many smaller ${puzzle.pieceName} make this ${puzzle.targetName}?`,
          answer: String(puzzle.pieceCount),
        };
      }
      const scene = GK_POSITION_SCENES[pickInt(0, GK_POSITION_SCENES.length - 1, rng)];
      const key = `gk-u3-pos-${scene.id}`;
      if (key === prevKey && attempt < 25) continue;
      return {
        kind: 'position',
        key,
        tab: 'position-puzzles',
        scene,
        prompt: `Where is the ${scene.subjectLabel} compared to the ${scene.anchorLabel}?`,
        answer: scene.positionWord,
      };
    }

    const shape = GK_FLAT_SHAPES[pickInt(0, GK_FLAT_SHAPES.length - 1, rng)];
    const rotationDeg = rotations[pickInt(0, rotations.length - 1, rng)];
    if (rng() < 0.5) {
      const attribute: 'sides' | 'corners' = rng() < 0.5 ? 'sides' : 'corners';
      const expected = attribute === 'sides' ? shape.straightSides : shape.corners;
      const key = `gk-u3-cnt-${shape.id}-${attribute}-${rotationDeg}`;
      if (key === prevKey && attempt < 25) continue;
      return {
        kind: 'count-sides',
        key,
        tab: 'flat-shapes',
        shape,
        attribute,
        rotationDeg,
        prompt: `How many ${attribute === 'sides' ? 'straight sides' : 'corners'} does this shape have?`,
        answer: String(expected),
      };
    }

    const key = `gk-u3-id-${shape.id}-${rotationDeg}`;
    if (key === prevKey && attempt < 25) continue;
    return {
      kind: 'identify-shape',
      key,
      tab: 'flat-shapes',
      shape,
      rotationDeg,
      prompt: 'Name this flat shape (even when turned!).',
      answer: shape.id,
    };
  }

  return {
    kind: 'identify-shape',
    key: 'gk-u3-fallback-triangle',
    tab: 'flat-shapes',
    shape: GK_FLAT_SHAPES[1],
    rotationDeg: 45,
    prompt: 'Name this flat shape (even when turned!).',
    answer: 'triangle',
  };
}
