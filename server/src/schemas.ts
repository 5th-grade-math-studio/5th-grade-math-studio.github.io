import { z } from 'zod';

export const STORY_THEMES = [
  'space',
  'sports',
  'cooking',
  'animals',
  'nature',
  'makerspace',
  'school',
] as const;

export const READING_LEVELS = ['standard', 'ell', 'challenge'] as const;
export const STORY_LANGUAGES = ['en', 'es'] as const;

export type StoryTheme = (typeof STORY_THEMES)[number];
export type ReadingLevel = (typeof READING_LEVELS)[number];
export type StoryLanguage = (typeof STORY_LANGUAGES)[number];

export const StoryThemeSchema = z.enum(STORY_THEMES);
export const ReadingLevelSchema = z.enum(READING_LEVELS);
export const StoryLanguageSchema = z.enum(STORY_LANGUAGES);

export const GradeSchema = z.union([
  z.literal(0),
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
]);

const NUMBER_TOKEN_REGEX = /^[\d,./()-]{1,20}$/;
const STANDARD_REGEX =
  /^(?:K|[1-5])\.[A-Z]{1,3}\.[A-Z](?:\.\d+)?(?:\s*\/\s*(?:K|[1-5])\.[A-Z]{1,3}\.[A-Z](?:\.\d+)?)?$/;

export const StoryRemixRequestSchema = z.object({
  grade: GradeSchema,
  category: z.string().trim().min(1).max(60),
  standard: z.string().trim().regex(STANDARD_REGEX).optional(),
  operationSummary: z.string().trim().min(1).max(160),
  requiredNumbers: z.array(z.string().trim().regex(NUMBER_TOKEN_REGEX)).min(1).max(8),
  baseScenario: z.string().trim().min(10).max(500),
  baseClueReason: z.string().trim().min(5).max(300),
  theme: StoryThemeSchema,
  readingLevel: ReadingLevelSchema,
  language: StoryLanguageSchema.default('en'),
  variationSeed: z.number().int().min(1).max(999).default(1),
});

export type StoryRemixRequest = z.infer<typeof StoryRemixRequestSchema>;

export const WorksheetStoryItemSchema = z.object({
  id: z.string().trim().min(1).max(40),
  unitLabel: z.string().trim().min(1).max(60),
  standard: z.string().trim().min(1).max(40),
  basePrompt: z.string().trim().min(4).max(400),
  requiredNumbers: z.array(z.string().trim().regex(NUMBER_TOKEN_REGEX)).max(8),
  expectedDisplay: z.string().trim().min(1).max(60),
  hint: z.string().trim().min(1).max(300),
});

export const WorksheetStoriesRequestSchema = z.object({
  grade: GradeSchema,
  topicLabel: z.string().trim().min(1).max(80),
  theme: StoryThemeSchema,
  readingLevel: ReadingLevelSchema,
  language: StoryLanguageSchema.default('en'),
  variationSeed: z.number().int().min(1).max(999).default(1),
  items: z.array(WorksheetStoryItemSchema).min(1).max(8),
});

export type WorksheetStoriesRequest = z.infer<typeof WorksheetStoriesRequestSchema>;

export const VocabItemSchema = z.object({
  term: z.string().trim().min(1).max(48),
  definition: z.string().trim().min(1).max(200),
});

export type VocabItem = z.infer<typeof VocabItemSchema>;

export const PdfWorkspaceSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('box-division'),
    dividend: z.number().finite().nonnegative().max(9999999),
    divisor: z.number().finite().positive().max(99999),
    digits: z.number().int().min(1).max(8),
  }),
  z.object({
    kind: z.literal('decimals-divide'),
    dividendStr: z.string().trim().min(1).max(24),
    divisor: z.number().finite().positive().max(99999),
    digits: z.number().int().min(1).max(8),
    decimalAfterBoxIndex: z.number().int().min(0).max(7).optional(),
    shiftHint: z.string().trim().max(120).optional(),
  }),
  z.object({
    kind: z.literal('decimals-add-sub'),
    op: z.enum(['add', 'sub']),
    aStr: z.string().trim().min(1).max(24),
    bStr: z.string().trim().min(1).max(24),
    columns: z.array(z.string().trim().min(1).max(10)).min(1).max(12),
  }),
  z.object({
    kind: z.literal('area-model'),
    factorA: z.number().finite().positive().max(100000),
    factorB: z.number().finite().positive().max(100000),
  }),
  z.object({
    kind: z.literal('coordinate-plane'),
    maxAxis: z.number().int().min(4).max(20).optional(),
    connectPolygon: z.boolean().optional(),
    points: z
      .array(
        z.object({
          x: z.number().finite().min(0).max(20),
          y: z.number().finite().min(0).max(20),
          label: z.string().trim().max(12).optional(),
        })
      )
      .max(16)
      .optional(),
  }),
  z.object({
    kind: z.literal('number-line'),
    min: z.number().finite().min(-1000).max(1000000),
    max: z.number().finite().min(-1000).max(1000000),
    stepDenom: z.number().int().min(1).max(24),
    tickLabels: z.array(z.string().trim().max(16)).max(32).optional(),
    highlightTicks: z.array(z.number().finite()).max(16).optional(),
  }),
  z.object({
    kind: z.literal('fraction-bars'),
    bars: z
      .array(
        z.object({
          total: z.number().int().min(1).max(24),
          shaded: z.number().int().min(0).max(24),
          label: z.string().trim().max(24).optional(),
        })
      )
      .min(1)
      .max(6),
    showBlankStrip: z.boolean().optional(),
  }),
  z.object({
    kind: z.literal('tape-diagram'),
    parts: z.number().int().min(1).max(16),
    partLabel: z.string().trim().max(24).optional(),
    totalLabel: z.string().trim().max(24).optional(),
    multiplier: z.number().finite().positive().max(100).optional(),
  }),
  z.object({
    kind: z.literal('hundredths-grid'),
    shadedA: z.number().int().min(0).max(100).optional(),
    shadedB: z.number().int().min(0).max(100).optional(),
    labelA: z.string().trim().max(24).optional(),
    labelB: z.string().trim().max(24).optional(),
  }),
  z.object({
    kind: z.literal('place-value-table'),
    columns: z.array(z.string().trim().min(1).max(10)).min(1).max(12),
    seedRows: z.array(z.array(z.string().trim().max(10)).max(12)).max(6).optional(),
  }),
  z.object({
    kind: z.literal('unit-grid'),
    cols: z.number().int().min(1).max(20),
    rows: z.number().int().min(1).max(20),
    rectW: z.number().finite().positive().max(20).optional(),
    rectH: z.number().finite().positive().max(20).optional(),
    cutoutW: z.number().finite().nonnegative().max(20).optional(),
    cutoutH: z.number().finite().nonnegative().max(20).optional(),
  }),
  z.object({
    kind: z.literal('shape-diagram'),
    shapeType: z.enum(['polygon', 'symmetry', 'perimeter', 'missing-side']),
    sides: z.array(z.number().finite().positive().max(10000)).max(12).optional(),
    missingIndex: z.number().int().min(0).max(11).optional(),
    knownPerimeter: z.number().finite().positive().max(100000).optional(),
    shapeLabel: z.string().trim().max(48).optional(),
    gridCols: z.number().int().min(1).max(20).optional(),
    gridRows: z.number().int().min(1).max(20).optional(),
  }),
  z.object({
    kind: z.literal('protractor'),
    angleDeg: z.number().finite().min(0).max(360).optional(),
    showRay: z.boolean().optional(),
  }),
  z.object({
    kind: z.literal('angle-diagram'),
    totalDeg: z.number().finite().positive().max(360),
    knownDeg: z.number().finite().nonnegative().max(360),
    angleBDeg: z.number().finite().nonnegative().max(360).optional(),
    unknown: z.enum(['part', 'total']).optional(),
  }),
  z.object({
    kind: z.literal('clock'),
    hour: z.number().int().min(1).max(12),
    minute: z.number().int().min(0).max(59),
  }),
  z.object({
    kind: z.literal('ruler'),
    maxInches: z.number().int().min(1).max(12).optional(),
    quarterInches: z.number().int().min(0).max(48).optional(),
  }),
  z.object({
    kind: z.literal('line-plot'),
    labels: z.array(z.string().trim().min(1).max(16)).min(1).max(24),
    counts: z.array(z.number().int().min(0).max(15)).max(24).optional(),
  }),
  z.object({
    kind: z.literal('beaker'),
    capacityMl: z.number().finite().positive().max(100000),
    fillMl: z.number().finite().nonnegative().max(100000),
    secondFillMl: z.number().finite().nonnegative().max(100000).optional(),
    unit: z.enum(['mL', 'L']).optional(),
    hideLabel: z.boolean().optional(),
  }),
  z.object({
    kind: z.literal('scale'),
    maxKg: z.number().finite().positive().max(100000),
    massKg: z.number().finite().nonnegative().max(100000),
    secondMassKg: z.number().finite().nonnegative().max(100000).optional(),
    unit: z.enum(['g', 'kg']).optional(),
    hideLabel: z.boolean().optional(),
  }),
  z.object({
    kind: z.literal('volume-prism'),
    variant: z.enum(['single', 'composite']).optional(),
    length: z.number().finite().positive().max(100).optional(),
    width: z.number().finite().positive().max(100).optional(),
    height: z.number().finite().positive().max(100).optional(),
    l2: z.number().finite().positive().max(100).optional(),
    w2: z.number().finite().positive().max(100).optional(),
    h2: z.number().finite().positive().max(100).optional(),
  }),
  z.object({
    kind: z.literal('conversion-table'),
    fromUnit: z.string().trim().min(1).max(24),
    toUnit: z.string().trim().min(1).max(24),
    factor: z.number().finite().positive().max(100000),
    rows: z
      .array(
        z.object({
          from: z.string().trim().max(24),
          to: z.string().trim().max(24),
        })
      )
      .min(1)
      .max(8),
  }),
  z.object({
    kind: z.literal('multiples-strip'),
    numbers: z.array(z.number().finite().positive().max(1000)).min(1).max(4),
    length: z.number().int().min(2).max(12).optional(),
  }),
  z.object({
    kind: z.literal('scaled-graph'),
    graphType: z.enum(['picture', 'bar']),
    scale: z.number().finite().positive().max(1000),
    categories: z
      .array(
        z.object({
          label: z.string().trim().min(1).max(24),
          count: z.number().finite().min(0).max(20),
        })
      )
      .min(1)
      .max(8),
  }),
  z.object({
    kind: z.literal('ten-frame'),
    frameSize: z.union([z.literal(5), z.literal(10), z.literal(20)]),
    filledA: z.number().int().min(0).max(20),
    filledB: z.number().int().min(0).max(20).optional(),
    hideCount: z.boolean().optional(),
  }),
  z.object({
    kind: z.literal('number-bond'),
    whole: z.number().finite().min(0).max(1000).nullable().optional(),
    partA: z.number().finite().min(0).max(1000).nullable().optional(),
    partB: z.number().finite().min(0).max(1000).nullable().optional(),
    unknown: z.enum(['whole', 'partA', 'partB']).optional(),
  }),
  z.object({
    kind: z.literal('base-ten-chart'),
    hundreds: z.number().int().min(0).max(9).optional(),
    tens: z.number().int().min(0).max(20).optional(),
    ones: z.number().int().min(0).max(20).optional(),
    showValueBoxes: z.boolean().optional(),
    hideTotal: z.boolean().optional(),
  }),
  z.object({
    kind: z.literal('open-number-line'),
    min: z.number().finite().min(-100).max(1000),
    max: z.number().finite().min(-100).max(1000),
    start: z.number().finite().min(-100).max(1000).optional(),
    jumps: z.array(z.number().finite().min(-1000).max(1000)).max(12).optional(),
    hideEnd: z.boolean().optional(),
  }),
  z.object({
    kind: z.literal('coin-tray'),
    coins: z.array(z.enum(['penny', 'nickel', 'dime', 'quarter'])).min(1).max(20),
    hideTotal: z.boolean().optional(),
  }),
  z.object({
    kind: z.literal('clock-face'),
    hour: z.number().int().min(1).max(12),
    minute: z.number().int().min(0).max(59),
    precision: z.enum(['hour', 'half-hour', '5-min']).optional(),
    hideDigital: z.boolean().optional(),
  }),
  z.object({
    kind: z.literal('ruler-measure'),
    unit: z.enum(['cm', 'in']),
    maxUnits: z.number().int().min(1).max(30),
    startUnit: z.number().int().min(0).max(29).optional(),
    objectUnits: z.number().int().min(0).max(30).optional(),
    objectLabel: z.string().trim().max(32).optional(),
    hideMeasurement: z.boolean().optional(),
  }),
  z.object({
    kind: z.literal('k2-compare'),
    variant: z.enum([
      'ten-frames',
      'number-line',
      'balance-eq',
      'length-order',
      'weight-capacity',
    ]),
    labelA: z.string().trim().max(32).optional(),
    valueA: z.number().finite().min(0).max(1000).optional(),
    labelB: z.string().trim().max(32).optional(),
    valueB: z.number().finite().min(0).max(1000).optional(),
    items: z
      .array(
        z.object({
          label: z.string().trim().min(1).max(24),
          units: z.number().finite().min(0).max(100),
        })
      )
      .max(5)
      .optional(),
    unitLabel: z.string().trim().max(24).optional(),
    hideComparison: z.boolean().optional(),
  }),
  z.object({
    kind: z.literal('k2-shape-diagram'),
    variant: z.enum(['flat-shape', 'solid-shape', 'position', 'shape-puzzle', 'equal-shares']),
    shapeId: z
      .enum([
        'circle',
        'triangle',
        'square',
        'rectangle',
        'hexagon',
        'cube',
        'sphere',
        'cone',
        'cylinder',
      ])
      .optional(),
    rotationDeg: z.number().int().min(0).max(360).optional(),
    shares: z.union([z.literal(2), z.literal(3), z.literal(4)]).optional(),
    shareShape: z.enum(['circle', 'rectangle', 'square']).optional(),
    subjectLabel: z.string().trim().max(32).optional(),
    anchorLabel: z.string().trim().max(32).optional(),
    targetName: z.string().trim().max(32).optional(),
    pieceName: z.string().trim().max(32).optional(),
  }),
]);

export type PdfWorkspaceSpec = z.infer<typeof PdfWorkspaceSchema>;

export const PdfProblemSchema = z.object({
  id: z.union([z.number().int(), z.string().trim().min(1).max(40)]),
  unitLabel: z.string().trim().min(1).max(60),
  standard: z.string().trim().min(1).max(40),
  prompt: z.string().trim().min(1).max(600),
  choices: z.array(z.string().trim().min(1).max(60)).max(6).optional(),
  expectedDisplay: z.string().trim().min(1).max(80),
  hint: z.string().trim().max(400).optional(),
  clueReason: z.string().trim().max(400).optional(),
  workStyle: z.enum(['box', 'grid', 'lines']).default('box'),
  workspace: PdfWorkspaceSchema.optional(),
});

export const PdfWorksheetRequestSchema = z.object({
  title: z.string().trim().min(1).max(120),
  subtitle: z.string().trim().min(1).max(160),
  answerKeySubtitle: z.string().trim().min(1).max(160).optional(),
  directions: z.string().trim().min(1).max(400),
  grade: GradeSchema,
  themeLabel: z.string().trim().max(40).optional(),
  readingLevelLabel: z.string().trim().max(40).optional(),
  language: StoryLanguageSchema.default('en'),
  includeAnswerKey: z.boolean().default(true),
  vocab: z.array(VocabItemSchema).max(6).optional(),
  problems: z.array(PdfProblemSchema).min(1).max(8),
});

export type PdfWorksheetRequest = z.infer<typeof PdfWorksheetRequestSchema>;
