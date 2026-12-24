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

const NUMBER_TOKEN_REGEX = /^[\d,./()-]{1,20}$/;
const STANDARD_REGEX = /^[345]\.[A-Z]{1,3}\.[A-Z](?:\.\d+)?(?:\s*\/\s*[345]\.[A-Z]{1,3}\.[A-Z](?:\.\d+)?)?$/;

export const StoryRemixRequestSchema = z.object({
  grade: z.union([z.literal(3), z.literal(4), z.literal(5)]),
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
  grade: z.union([z.literal(3), z.literal(4), z.literal(5)]),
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
});

export const PdfWorksheetRequestSchema = z.object({
  title: z.string().trim().min(1).max(120),
  subtitle: z.string().trim().min(1).max(160),
  directions: z.string().trim().min(1).max(300),
  grade: z.union([z.literal(3), z.literal(4), z.literal(5)]),
  themeLabel: z.string().trim().max(40).optional(),
  readingLevelLabel: z.string().trim().max(40).optional(),
  language: StoryLanguageSchema.default('en'),
  includeAnswerKey: z.boolean().default(true),
  vocab: z.array(VocabItemSchema).max(6).optional(),
  problems: z.array(PdfProblemSchema).min(1).max(8),
});

export type PdfWorksheetRequest = z.infer<typeof PdfWorksheetRequestSchema>;
