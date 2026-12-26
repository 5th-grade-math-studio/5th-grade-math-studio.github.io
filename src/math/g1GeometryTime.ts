import { articlePhrase } from '../utils/grammar.ts';

export type G1Unit7Tab = 'shapes-shares' | 'telling-time';

export type G1Shape2DId =
  | 'triangle'
  | 'rectangle'
  | 'square'
  | 'trapezoid'
  | 'half-circle'
  | 'quarter-circle';

export type G1Shape3DId =
  | 'cube'
  | 'rectangular-prism'
  | 'cone'
  | 'cylinder'
  | 'sphere';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export interface DiagnosticFeedback {
  ok: boolean;
  kind:
    | 'correct'
    | 'invalid'
    | 'format'
    | 'swapped-hands'
    | 'next-hour-half-past-trap'
    | 'unequal-shares-trap'
    | 'more-parts-bigger-trap'
    | 'wrong-share-name'
    | 'wrong';
  message: string;
}

export interface G1Shape2DSpec {
  id: G1Shape2DId;
  name: string;
  straightSides: number;
  curvedSides: number;
  corners: number;
  definingAttributes: readonly string[];
  nonDefiningNote: string;
}

export interface G1Shape3DSpec {
  id: G1Shape3DId;
  name: string;
  flatFaces: number;
  curvedSurfaces: number;
  canRoll: boolean;
  canStack: boolean;
  canSlide: boolean;
  definingAttributes: readonly string[];
}

export interface G1CompositeShapeSpec {
  id: string;
  label: string;
  targetName: string;
  pieceShape: G1Shape2DId;
  pieceCount: number;
  description: string;
}

export interface G1SharesPreset {
  id: string;
  label: string;
  shape: 'circle' | 'rectangle' | 'square';
  parts: 2 | 4;
  shadedParts: number;
  shareName: 'halves' | 'fourths';
  note: string;
}

export interface G1ClockPreset {
  id: string;
  label: string;
  hour: number;
  minute: 0 | 30;
  context: string;
  note: string;
}

export const G1_SHAPES_2D: readonly G1Shape2DSpec[] = [
  {
    id: 'triangle',
    name: 'Triangle',
    straightSides: 3,
    curvedSides: 0,
    corners: 3,
    definingAttributes: ['Closed shape', '3 straight sides', '3 corners'],
    nonDefiningNote: 'Color, size, and direction it points do not change a triangle.',
  },
  {
    id: 'rectangle',
    name: 'Rectangle',
    straightSides: 4,
    curvedSides: 0,
    corners: 4,
    definingAttributes: ['Closed shape', '4 straight sides', '4 square corners'],
    nonDefiningNote: 'Turning a rectangle sideways or changing its color does not change its shape.',
  },
  {
    id: 'square',
    name: 'Square',
    straightSides: 4,
    curvedSides: 0,
    corners: 4,
    definingAttributes: ['Closed shape', '4 equal straight sides', '4 square corners'],
    nonDefiningNote: 'A square tilted like a diamond is still a square because its sides and square corners stay the same.',
  },
  {
    id: 'trapezoid',
    name: 'Trapezoid',
    straightSides: 4,
    curvedSides: 0,
    corners: 4,
    definingAttributes: ['Closed shape', '4 straight sides', '1 pair of parallel sides'],
    nonDefiningNote: 'Color, size, or flipping upside down never changes a trapezoid.',
  },
  {
    id: 'half-circle',
    name: 'Half-Circle',
    straightSides: 1,
    curvedSides: 1,
    corners: 2,
    definingAttributes: ['Closed shape', '1 straight side', '1 curved edge'],
    nonDefiningNote: 'Rotating a half-circle leaves 1 straight side and 1 curved edge.',
  },
  {
    id: 'quarter-circle',
    name: 'Quarter-Circle',
    straightSides: 2,
    curvedSides: 1,
    corners: 3,
    definingAttributes: ['Closed shape', '2 straight sides meeting at a square corner', '1 curved edge'],
    nonDefiningNote: 'A quarter-circle always has 2 straight sides and 1 curved edge in any orientation.',
  },
];

export const G1_SHAPES_3D: readonly G1Shape3DSpec[] = [
  {
    id: 'cube',
    name: 'Cube',
    flatFaces: 6,
    curvedSurfaces: 0,
    canRoll: false,
    canStack: true,
    canSlide: true,
    definingAttributes: ['6 equal square flat faces', 'Stacks and slides', 'Does not roll'],
  },
  {
    id: 'rectangular-prism',
    name: 'Rectangular Prism',
    flatFaces: 6,
    curvedSurfaces: 0,
    canRoll: false,
    canStack: true,
    canSlide: true,
    definingAttributes: ['6 flat rectangular faces', 'Stacks and slides', 'Does not roll'],
  },
  {
    id: 'cone',
    name: 'Cone',
    flatFaces: 1,
    curvedSurfaces: 1,
    canRoll: true,
    canStack: false,
    canSlide: true,
    definingAttributes: ['1 flat circular base', '1 curved surface coming to a point', 'Rolls and slides'],
  },
  {
    id: 'cylinder',
    name: 'Cylinder',
    flatFaces: 2,
    curvedSurfaces: 1,
    canRoll: true,
    canStack: true,
    canSlide: true,
    definingAttributes: ['2 flat circular faces', '1 curved surface', 'Rolls, stacks, and slides'],
  },
  {
    id: 'sphere',
    name: 'Sphere',
    flatFaces: 0,
    curvedSurfaces: 1,
    canRoll: true,
    canStack: false,
    canSlide: false,
    definingAttributes: ['0 flat faces', '1 completely curved surface', 'Rolls in any direction'],
  },
];

export const G1_COMPOSITE_SHAPES: readonly G1CompositeShapeSpec[] = [
  {
    id: 'comp-2-squares-rect',
    label: '2 Squares → Rectangle',
    targetName: 'Rectangle',
    pieceShape: 'square',
    pieceCount: 2,
    description: 'Put 2 equal squares side-by-side to compose 1 longer rectangle.',
  },
  {
    id: 'comp-2-halves-circle',
    label: '2 Half-Circles → Circle',
    targetName: 'Circle',
    pieceShape: 'half-circle',
    pieceCount: 2,
    description: 'Match the straight edges of 2 half-circles to compose 1 full circle.',
  },
  {
    id: 'comp-4-quarters-circle',
    label: '4 Quarter-Circles → Circle',
    targetName: 'Circle',
    pieceShape: 'quarter-circle',
    pieceCount: 4,
    description: 'Join 4 quarter-circles at their square corners to compose 1 full circle.',
  },
  {
    id: 'comp-3-triangles-trapezoid',
    label: '3 Triangles → Trapezoid',
    targetName: 'Trapezoid',
    pieceShape: 'triangle',
    pieceCount: 3,
    description: 'Arrange 3 triangles edge-to-edge (up, down, up) to compose 1 trapezoid.',
  },
];

export const G1_SHARES_PRESETS: readonly G1SharesPreset[] = [
  {
    id: 'shares-circle-halves',
    label: 'Circle in Halves (1/2)',
    shape: 'circle',
    parts: 2,
    shadedParts: 1,
    shareName: 'halves',
    note: '2 equal shares make halves; 1 of 2 shares is 1 half.',
  },
  {
    id: 'shares-rect-halves',
    label: 'Rectangle in Halves (2/2)',
    shape: 'rectangle',
    parts: 2,
    shadedParts: 2,
    shareName: 'halves',
    note: '2 halves make 1 whole rectangle.',
  },
  {
    id: 'shares-square-fourths',
    label: 'Square in Fourths (1/4)',
    shape: 'square',
    parts: 4,
    shadedParts: 1,
    shareName: 'fourths',
    note: '4 equal shares make fourths (quarters); each fourth is smaller than a half.',
  },
  {
    id: 'shares-circle-quarters',
    label: 'Circle in Quarters (3/4)',
    shape: 'circle',
    parts: 4,
    shadedParts: 3,
    shareName: 'fourths',
    note: '3 of 4 equal shares are shaded (3 fourths or 3 quarters).',
  },
];

export const G1_CLOCK_PRESETS: readonly G1ClockPreset[] = [
  {
    id: 'clock-300',
    label: '3:00 (3 o’clock)',
    hour: 3,
    minute: 0,
    context: 'Reading Group',
    note: 'Short hour hand points to 3; long minute hand points straight up to 12 (:00).',
  },
  {
    id: 'clock-730',
    label: '7:30 (Half past 7)',
    hour: 7,
    minute: 30,
    context: 'Morning Bell',
    note: 'Short hour hand is halfway between 7 and 8; long minute hand points to 6 (:30).',
  },
  {
    id: 'clock-1200',
    label: '12:00 (12 o’clock)',
    hour: 12,
    minute: 0,
    context: 'Lunch Time',
    note: 'Both hands point straight up to 12.',
  },
  {
    id: 'clock-930',
    label: '9:30 (Half past 9)',
    hour: 9,
    minute: 30,
    context: 'Math Workshop',
    note: 'Short hour hand is halfway between 9 and 10; long minute hand points down to 6.',
  },
  {
    id: 'clock-600',
    label: '6:00 (6 o’clock)',
    hour: 6,
    minute: 0,
    context: 'Family Dinner',
    note: 'Short hour hand points down to 6; long minute hand points up to 12.',
  },
  {
    id: 'clock-1130',
    label: '11:30 (Half past 11)',
    hour: 11,
    minute: 30,
    context: 'Recess Line-Up',
    note: 'Short hour hand is halfway between 11 and 12; it is still 11:30, not 12:30.',
  },
];

export function formatG1ShareWord(
  count: number,
  unit: 'half' | 'fourth' | 'quarter'
): string {
  if (unit === 'half') {
    return count === 1 ? '1 half' : `${count} halves`;
  }
  return count === 1 ? `1 ${unit}` : `${count} ${unit}s`;
}

export function formatG1AttributeWord(
  count: number,
  singular: string,
  plural = `${singular}s`
): string {
  return count === 1 ? `1 ${singular}` : `${count} ${plural}`;
}

export function formatG1Time(hour: number, minute: 0 | 30): string {
  const safeHour = ((((Math.round(hour) - 1) % 12) + 12) % 12) + 1;
  return `${safeHour}:${minute === 30 ? '30' : '00'}`;
}

export function validateG1Time(hour: number, minute: number): ValidationResult {
  if (!Number.isInteger(hour) || hour < 1 || hour > 12) {
    return { valid: false, error: 'Hour must be a whole number from 1 to 12.' };
  }
  if (minute !== 0 && minute !== 30) {
    return { valid: false, error: 'Grade 1 clocks show the hour (:00) or half-hour (:30).' };
  }
  return { valid: true };
}

export function parseG1TimeInput(
  raw: string
): { hour: number; minute: number } | null {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/\s*(?:a\.?m\.?|p\.?m\.?)\s*$/i, '')
    .trim();
  const match = /^(\d{1,2})\s*[:.]\s*(\d{2})$/.exec(cleaned);
  if (!match) return null;
  const hour = Number.parseInt(match[1], 10);
  const minute = Number.parseInt(match[2], 10);
  if (hour < 1 || hour > 12 || minute < 0 || minute > 59) return null;
  return { hour, minute };
}

export interface G1TimeStep {
  stepNumber: number;
  title: string;
  narration: string;
  promptTitle: string;
  promptTip: string;
  revealHour: boolean;
  revealMinutes: boolean;
  revealDigital: boolean;
}

export function buildG1TimeSteps(hour: number, minute: 0 | 30): G1TimeStep[] {
  const check = validateG1Time(hour, minute);
  if (!check.valid) {
    throw new Error(check.error ?? 'Invalid Grade 1 clock time.');
  }

  const nextHour = (hour % 12) + 1;
  const formatted = formatG1Time(hour, minute);

  return [
    {
      stepNumber: 1,
      title: `Read the short hour hand (${hour})`,
      narration:
        minute === 0
          ? `The short hour hand points right at ${hour}.`
          : `The short hour hand is halfway between ${hour} and ${nextHour}. Because it has not reached ${nextHour} yet, the hour is still ${hour}.`,
      promptTitle: 'Step 1: Which hour number does the short hand show?',
      promptTip:
        minute === 0
          ? 'Find the number the short hand points straight to.'
          : `If the short hand is between ${hour} and ${nextHour}, choose the number it just passed.`,
      revealHour: true,
      revealMinutes: false,
      revealDigital: false,
    },
    {
      stepNumber: 2,
      title: minute === 0 ? 'Check the minute hand at 12 (:00)' : 'Check the minute hand at 6 (:30)',
      narration:
        minute === 0
          ? `The long minute hand points straight up to 12, which means 00 minutes (${hour} o’clock).`
          : `The long minute hand points straight down to 6 — halfway around the clock — which means 30 minutes (half past ${hour}).`,
      promptTitle:
        minute === 0
          ? 'Step 2: What minutes do we write when the long hand points to 12?'
          : 'Step 2: What minutes do we write when the long hand points to 6?',
      promptTip: '12 on the clock means :00 and 6 on the clock means :30.',
      revealHour: true,
      revealMinutes: true,
      revealDigital: false,
    },
    {
      stepNumber: 3,
      title: `Write ${formatted}`,
      narration: `Put the hour and minutes together with a colon: ${formatted}.`,
      promptTitle: 'Step 3: Write the digital time (H:MM)',
      promptTip: 'Write the hour first, then a colon, then the two minute digits from Step 2.',
      revealHour: true,
      revealMinutes: true,
      revealDigital: true,
    },
  ];
}

export interface G1SharesStep {
  stepNumber: number;
  title: string;
  narration: string;
  promptTitle: string;
  promptTip: string;
  revealFraction: boolean;
}

export function buildG1SharesSteps(
  shape: 'circle' | 'rectangle' | 'square',
  parts: 2 | 4,
  shadedParts: number
): G1SharesStep[] {
  const safeShaded = Math.max(0, Math.min(parts, Math.round(shadedParts)));
  const sharePlural = parts === 2 ? 'halves' : 'fourths';
  const shareUnit: 'half' | 'fourth' = parts === 2 ? 'half' : 'fourth';

  return [
    {
      stepNumber: 1,
      title: 'Check for equal shares',
      narration: `The ${shape} is cut into ${formatG1AttributeWord(parts, 'equal share')}. Every share is the exact same size.`,
      promptTitle: 'Step 1: How many equal shares make the whole shape?',
      promptTip: 'Count all equal pieces inside the whole shape.',
      revealFraction: false,
    },
    {
      stepNumber: 2,
      title: `Name the equal shares (${sharePlural})`,
      narration:
        parts === 2
          ? '2 equal shares are called halves. Each share is 1 half.'
          : '4 equal shares are called fourths (or quarters). Each fourth is smaller than a half because the whole is cut into more pieces.',
      promptTitle: `Step 2: What are ${parts} equal shares called?`,
      promptTip: 'Count how many equal shares make the whole shape to name them.',
      revealFraction: false,
    },
    {
      stepNumber: 3,
      title: 'Describe the shaded shares',
      narration: `${formatG1ShareWord(safeShaded, shareUnit)} (${safeShaded} out of ${formatG1ShareWord(parts, shareUnit)}) ${
        safeShaded === 1 ? 'is' : 'are'
      } shaded.`,
      promptTitle: `Step 3: How many ${sharePlural} are shaded?`,
      promptTip: `Count the shaded pieces out of ${parts} equal ${sharePlural}.`,
      revealFraction: true,
    },
  ];
}

export function getG1TimeFeedback(
  raw: string,
  hour: number,
  minute: 0 | 30
): DiagnosticFeedback {
  const check = validateG1Time(hour, minute);
  if (!check.valid) {
    return {
      ok: false,
      kind: 'invalid',
      message: check.error ?? 'Invalid target clock time.',
    };
  }

  const parsed = parseG1TimeInput(raw);
  if (!parsed) {
    return {
      ok: false,
      kind: 'format',
      message: 'Write the time with a colon, like 3:00 or 7:30.',
    };
  }

  if (parsed.hour === hour && parsed.minute === minute) {
    return {
      ok: true,
      kind: 'correct',
      message: `Great job! The clock shows ${formatG1Time(hour, minute)}.`,
    };
  }

  // Half-past trap: reading the next hour when the short hand is halfway to it
  const nextHour = (hour % 12) + 1;
  if (minute === 30 && parsed.hour === nextHour && parsed.minute === 30) {
    return {
      ok: false,
      kind: 'next-hour-half-past-trap',
      message:
        'At half past, the short hour hand is halfway to the next number — it has not reached it yet! Read the hour number it just passed.',
    };
  }

  // Swapped hands check
  if (minute === 0) {
    const swappedHour = 12;
    const swappedMinByFive = hour === 12 ? 0 : hour * 5;
    const swappedMinLiteral = hour === 12 ? 0 : hour;
    if (
      parsed.hour === swappedHour &&
      (parsed.minute === swappedMinByFive || parsed.minute === swappedMinLiteral) &&
      !(hour === 12 && parsed.minute === 0)
    ) {
      return {
        ok: false,
        kind: 'swapped-hands',
        message:
          'Check which hand is which! The SHORT hand tells the hour, and the LONG hand pointing at 12 means :00.',
      };
    }
  } else {
    // minute === 30 (long hand points at 6)
    const swappedHour = 6;
    const swappedMinByFive = hour === 12 ? 0 : hour * 5;
    const swappedMinLiteral = hour === 12 ? 0 : hour;
    if (
      parsed.hour === swappedHour &&
      (parsed.minute === swappedMinByFive || parsed.minute === swappedMinLiteral)
    ) {
      return {
        ok: false,
        kind: 'swapped-hands',
        message:
          'Check which hand is which! The SHORT hand tells the hour, and the LONG hand pointing at 6 means :30.',
      };
    }
  }

  return {
    ok: false,
    kind: 'wrong',
    message:
      'Look at the short hour hand first, then check whether the long minute hand points to 12 (:00) or 6 (:30).',
  };
}

export function getG1SharesFeedback(
  raw: string,
  parts: 2 | 4,
  shadedParts: number
): DiagnosticFeedback {
  const norm = raw.trim().toLowerCase();
  if (!norm) {
    return {
      ok: false,
      kind: 'invalid',
      message: 'Type or pick halves, fourths, or quarters.',
    };
  }

  if (/\bunequal\b|not\s+equal/.test(norm)) {
    return {
      ok: false,
      kind: 'unequal-shares-trap',
      message:
        'Equal shares must be the exact same size! Pieces that are not equal cannot be halves or fourths.',
    };
  }

  if (/bigger|larger|greater|more-parts-bigger/.test(norm)) {
    return {
      ok: false,
      kind: 'more-parts-bigger-trap',
      message:
        'Cutting a whole into more equal shares makes SMALLER pieces, not bigger ones! A fourth is smaller than a half.',
    };
  }

  const safeShaded = Math.max(0, Math.min(parts, Math.round(shadedParts)));
  const halfAccepted = new Set([
    'halves',
    'half',
    '1/2',
    `${safeShaded}/2`,
    'one half',
    'two halves',
    '2',
  ]);
  const fourthAccepted = new Set([
    'fourths',
    'fourth',
    'quarters',
    'quarter',
    '1/4',
    `${safeShaded}/4`,
    'one fourth',
    'one quarter',
    'four fourths',
    'four quarters',
    '4',
  ]);

  if (parts === 2 && halfAccepted.has(norm)) {
    return {
      ok: true,
      kind: 'correct',
      message: `Yes! 2 equal shares are called halves (${formatG1ShareWord(safeShaded, 'half')} shaded).`,
    };
  }

  if (parts === 4 && fourthAccepted.has(norm)) {
    return {
      ok: true,
      kind: 'correct',
      message: `Yes! 4 equal shares are called fourths or quarters (${formatG1ShareWord(safeShaded, 'fourth')} shaded).`,
    };
  }

  return {
    ok: false,
    kind: 'wrong-share-name',
    message:
      'Count how many equal shares make the whole shape: 2 equal shares are halves, and 4 equal shares are fourths (quarters).',
  };
}

export type G1Unit7SprintProblem =
  | {
      kind: 'telling-time';
      key: string;
      tab: 'telling-time';
      hour: number;
      minute: 0 | 30;
      prompt: string;
      answer: string;
    }
  | {
      kind: 'equal-shares';
      key: string;
      tab: 'shapes-shares';
      shape: 'circle' | 'rectangle' | 'square';
      parts: 2 | 4;
      shadedParts: number;
      prompt: string;
      answer: 'halves' | 'fourths';
    }
  | {
      kind: 'shape-attribute';
      key: string;
      tab: 'shapes-shares';
      shapeId: G1Shape2DId | G1Shape3DId;
      is3D: boolean;
      prompt: string;
      answer: string;
    };

export function getG1Unit7SprintKey(p: G1Unit7SprintProblem): string {
  return p.key;
}

function pickInt(min: number, max: number, rng: () => number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function generateG1Unit7SprintProblem(
  filter: 'all' | G1Unit7Tab = 'all',
  rng: () => number = Math.random,
  prevKey?: string
): G1Unit7SprintProblem {
  const shareShapes: ReadonlyArray<'circle' | 'rectangle' | 'square'> = [
    'circle',
    'rectangle',
    'square',
  ];

  for (let attempt = 0; attempt < 30; attempt++) {
    const useTime =
      filter === 'telling-time' || (filter === 'all' && rng() < 0.5);

    if (useTime) {
      const hour = pickInt(1, 12, rng);
      const minute: 0 | 30 = rng() < 0.5 ? 0 : 30;
      const formatted = formatG1Time(hour, minute);
      const key = `u7-time-${formatted}`;
      if (key === prevKey && attempt < 25) continue;
      return {
        kind: 'telling-time',
        key,
        tab: 'telling-time',
        hour,
        minute,
        prompt: `What time does the clock show? Write it like H:00 or H:30.`,
        answer: formatted,
      };
    }

    const useShares = rng() < 0.5;
    if (useShares) {
      const shape = shareShapes[pickInt(0, shareShapes.length - 1, rng)];
      const parts: 2 | 4 = rng() < 0.5 ? 2 : 4;
      const shadedParts = pickInt(1, parts, rng);
      const answer: 'halves' | 'fourths' = parts === 2 ? 'halves' : 'fourths';
      const key = `u7-shares-${shape}-${parts}-${shadedParts}`;
      if (key === prevKey && attempt < 25) continue;
      return {
        kind: 'equal-shares',
        key,
        tab: 'shapes-shares',
        shape,
        parts,
        shadedParts,
        prompt: `This ${shape} is split into ${parts} equal shares. What are the equal shares called?`,
        answer,
      };
    }

    // 2D or 3D defining attribute question
    const ask3D = rng() < 0.4;
    if (ask3D) {
      const spec = G1_SHAPES_3D[pickInt(0, G1_SHAPES_3D.length - 1, rng)];
      const key = `u7-3d-${spec.id}`;
      if (key === prevKey && attempt < 25) continue;
      return {
        kind: 'shape-attribute',
        key,
        tab: 'shapes-shares',
        shapeId: spec.id,
        is3D: true,
        prompt: `How many flat faces does ${articlePhrase(spec.name.toLowerCase())} have?`,
        answer: String(spec.flatFaces),
      };
    }

    const spec2d = G1_SHAPES_2D[pickInt(0, G1_SHAPES_2D.length - 1, rng)];
    const askCorners = rng() < 0.45;
    const key = `u7-2d-${spec2d.id}-${askCorners ? 'corners' : 'straight'}`;
    if (key === prevKey && attempt < 25) continue;
    return {
      kind: 'shape-attribute',
      key,
      tab: 'shapes-shares',
      shapeId: spec2d.id,
      is3D: false,
      prompt: askCorners
        ? `How many corners does ${articlePhrase(spec2d.name.toLowerCase())} have?`
        : `How many straight sides does ${articlePhrase(spec2d.name.toLowerCase())} have?`,
      answer: String(askCorners ? spec2d.corners : spec2d.straightSides),
    };
  }

  return {
    kind: 'telling-time',
    key: 'u7-time-3:00',
    tab: 'telling-time',
    hour: 3,
    minute: 0,
    prompt: 'What time does the clock show? Write it like H:00 or H:30.',
    answer: '3:00',
  };
}
