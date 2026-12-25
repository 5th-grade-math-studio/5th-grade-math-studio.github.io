import { GoogleGenAI, Type } from '@google/genai';
import type {
  ReadingLevel,
  StoryRemixRequest,
  StoryTheme,
  VocabItem,
  WorksheetStoriesRequest,
} from '../schemas.js';

export class ServiceNotConfiguredError extends Error {
  constructor(message = 'Story service is not configured.') {
    super(message);
    this.name = 'ServiceNotConfiguredError';
  }
}

export interface StoryModelRequest {
  systemInstruction: string;
  userPrompt: string;
  responseSchema: unknown;
  maxOutputTokens: number;
}

export interface StoryModelClient {
  generateJson<T>(opts: StoryModelRequest): Promise<T>;
}

export interface RemixedStoryResult {
  scenario: string;
  cluePhrases: string[];
  clueReason: string;
  vocab: VocabItem[];
  usedFallback: boolean;
}

export interface WorksheetStoryResultItem {
  id: string;
  scenario: string;
  cluePhrases: string[];
  clueReason: string;
  usedFallback: boolean;
}

export interface WorksheetStoriesResult {
  items: WorksheetStoryResultItem[];
  vocab: VocabItem[];
  usedFallbackCount: number;
}

const THEME_DESCRIPTIONS: Record<StoryTheme, string> = {
  space: 'space exploration, rockets, planets, rovers, and observatories',
  sports: 'school sports, track, soccer, basketball, swimming, and field day',
  cooking: 'baking, recipes, farmers markets, school kitchens, and trail mix',
  animals: 'animal shelters, aquariums, zoos, wildlife rescue, and pets',
  nature: 'forests, gardens, hiking trails, weather stations, and national parks',
  makerspace: 'robotics clubs, cardboard engineering, 3D printing, and craft studios',
  school: 'libraries, art rooms, science fairs, band practice, and classrooms',
};

const LEVEL_GUIDANCE: Record<ReadingLevel, string> = {
  standard: 'Use clear, engaging grade-appropriate sentences suitable for typical readers.',
  ell: 'Use short, simple sentences (14 words or fewer each), everyday concrete nouns, and avoid idioms or tricky wordplay. Provide 2-3 helpful math vocabulary terms with kid-friendly definitions in vocab.',
  challenge: 'Use rich, authentic real-world framing with vivid vocabulary while keeping the exact mathematical calculation unchanged. You may end with a brief phrase like "Explain your reasoning."',
};

export function getGradeReadingCalibration(grade: StoryRemixRequest['grade']): string {
  if (grade === 0) {
    return 'Use very short, decodable sentences (5-8 words each), simple everyday sight words, and familiar concrete objects (blocks, apples, ducks, crayons, toy cars).';
  }
  if (grade === 1) {
    return 'Use short, clear decodable sentences (6-10 words each) and concrete classroom objects (pencils, stickers, books, marbles, snacks).';
  }
  if (grade === 2) {
    return 'Use concise, concrete sentences (8-12 words each) featuring familiar classroom or everyday objects (coins, rulers, clocks, shells, stamps).';
  }
  return '';
}

export function createGeminiStoryClient(
  apiKey = process.env.GEMINI_API_KEY ?? '',
  model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'
): StoryModelClient | null {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) return null;

  const ai = new GoogleGenAI({ apiKey: trimmedKey });

  return {
    async generateJson<T>(opts: StoryModelRequest): Promise<T> {
      const response = await ai.models.generateContent({
        model,
        contents: opts.userPrompt,
        config: {
          systemInstruction: opts.systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: opts.responseSchema as Record<string, unknown>,
          maxOutputTokens: opts.maxOutputTokens,
          temperature: 0.7,
        },
      });

      const text = response.text?.trim();
      if (!text) {
        throw new Error('Model returned empty response.');
      }
      return JSON.parse(text) as T;
    },
  };
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsRequiredNumber(scenario: string, token: string): boolean {
  const normalizedToken = token.trim();
  if (!normalizedToken) return true;

  const variants = new Set<string>([normalizedToken]);
  const withoutCommas = normalizedToken.replace(/,/g, '');
  if (withoutCommas !== normalizedToken) {
    variants.add(withoutCommas);
  }
  if (/^\d{4,}$/.test(withoutCommas)) {
    const withCommas = Number(withoutCommas).toLocaleString('en-US');
    variants.add(withCommas);
  }

  for (const variant of variants) {
    const pattern = new RegExp(`(?<![\\d.])${escapeRegex(variant)}(?!(?:\\d|\\.\\d))`);
    if (pattern.test(scenario)) return true;
    if (variant.includes('(') || variant.includes(')')) {
      if (scenario.includes(variant)) return true;
    }
  }
  return false;
}

export function verifyStoryPayload(
  scenario: string,
  requiredNumbers: string[],
  cluePhrases: string[],
  minLen = 20,
  maxLen = 580
): { ok: boolean; missingNumbers: string[]; validClues: string[] } {
  const cleanedScenario = scenario.trim();
  const missingNumbers = requiredNumbers.filter((n) => !containsRequiredNumber(cleanedScenario, n));
  const lowerScenario = cleanedScenario.toLowerCase();

  const seen = new Set<string>();
  const validClues: string[] = [];
  for (const phrase of cluePhrases) {
    const trimmed = phrase.trim();
    if (!trimmed) continue;
    const lower = trimmed.toLowerCase();
    if (seen.has(lower)) continue;
    if (lowerScenario.includes(lower)) {
      seen.add(lower);
      validClues.push(trimmed);
    }
  }

  const lengthOk = cleanedScenario.length >= minLen && cleanedScenario.length <= maxLen;
  return {
    ok: lengthOk && missingNumbers.length === 0,
    missingNumbers,
    validClues: validClues.slice(0, 6),
  };
}

function sanitizeVocab(raw: unknown): VocabItem[] {
  if (!Array.isArray(raw)) return [];
  const out: VocabItem[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as { term?: unknown; definition?: unknown };
    const term = typeof rec.term === 'string' ? rec.term.trim().slice(0, 48) : '';
    const definition = typeof rec.definition === 'string' ? rec.definition.trim().slice(0, 200) : '';
    if (term && definition) {
      out.push({ term, definition });
    }
    if (out.length >= 6) break;
  }
  return out;
}

// Bounded in-memory LRU cache (non-PII only) to reduce repeated classroom calls
class BoundedCache<V> {
  private map = new Map<string, V>();
  constructor(private readonly maxEntries = 200) {}

  get(key: string): V | undefined {
    const val = this.map.get(key);
    if (val === undefined) return undefined;
    this.map.delete(key);
    this.map.set(key, val);
    return val;
  }

  set(key: string, value: V): void {
    if (this.map.has(key)) this.map.delete(key);
    this.map.set(key, value);
    if (this.map.size > this.maxEntries) {
      const firstKey = this.map.keys().next().value;
      if (firstKey !== undefined) this.map.delete(firstKey);
    }
  }
}

const singleStoryCache = new BoundedCache<RemixedStoryResult>(200);

const SINGLE_STORY_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    scenario: { type: Type.STRING },
    cluePhrases: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    clueReason: { type: Type.STRING },
    vocab: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          term: { type: Type.STRING },
          definition: { type: Type.STRING },
        },
        required: ['term', 'definition'],
      },
    },
  },
  required: ['scenario', 'cluePhrases', 'clueReason', 'vocab'],
};

const BATCH_STORIES_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          scenario: { type: Type.STRING },
          cluePhrases: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          clueReason: { type: Type.STRING },
        },
        required: ['id', 'scenario', 'cluePhrases', 'clueReason'],
      },
    },
    vocab: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          term: { type: Type.STRING },
          definition: { type: Type.STRING },
        },
        required: ['term', 'definition'],
      },
    },
  },
  required: ['items', 'vocab'],
};

const BASE_SYSTEM_INSTRUCTION = [
  'You are an experienced elementary math teacher writing warm, classroom-safe word problems for students in Grades K-5.',
  'STRICT RULES:',
  '1. Never alter any required numeric value, fraction, decimal, or coordinate pair.',
  '2. Do not invent extra numbers that change the math or give away the final answer.',
  '3. Keep the mathematical relationship and question identical to the reference problem.',
  '4. Write cluePhrases that are exact substrings copied verbatim from your scenario text.',
  '5. Use inclusive, everyday character names and positive, age-appropriate classroom contexts.',
  '6. Return plain text only (no markdown formatting, no asterisks, no emojis).',
].join('\n');

interface RawSingleOutput {
  scenario?: unknown;
  cluePhrases?: unknown;
  clueReason?: unknown;
  vocab?: unknown;
}

interface RawBatchOutput {
  items?: Array<{
    id?: unknown;
    scenario?: unknown;
    cluePhrases?: unknown;
    clueReason?: unknown;
  }>;
  vocab?: unknown;
}

export async function remixSingleStory(
  req: StoryRemixRequest,
  client: StoryModelClient | null
): Promise<RemixedStoryResult> {
  if (!client) {
    throw new ServiceNotConfiguredError();
  }

  const cacheKey = JSON.stringify({
    g: req.grade,
    op: req.operationSummary,
    nums: req.requiredNumbers,
    b: req.baseScenario,
    t: req.theme,
    r: req.readingLevel,
    lang: req.language,
    v: req.variationSeed,
  });

  const cached = singleStoryCache.get(cacheKey);
  if (cached) return cached;

  const isSpanish = req.language === 'es';
  const languageGuidance = isSpanish
    ? [
        'Output Language: Spanish (es-US / neutral Latin-American elementary classroom Spanish for Grades K-5).',
        'Write scenario, cluePhrases, clueReason, and every vocab term and definition in clear, natural Spanish.',
        'SPANISH NUMBER & SYMBOL RULE: Keep every required number token as exact ASCII digits/symbols (NEVER spell numbers out as Spanish words like "veinticuatro" or "un medio", and NEVER convert US decimal points "." or thousands commas "," into "3,45" or "1.200"). Keep fractions, decimals, coordinate pairs, and $ amounts verbatim.',
        'Every item in cluePhrases MUST be an exact substring copied verbatim from the Spanish scenario.',
      ].join(' ')
    : 'Output Language: English.';

  const vocabPrompt = isSpanish
    ? 'Include 2 to 4 helpful math vocabulary items in vocab, with each term and kid-friendly definition written in Spanish.'
    : req.readingLevel === 'ell'
      ? 'Include 2 or 3 helpful math words in vocab.'
      : 'Return an empty vocab array unless a tricky math word genuinely helps.';

  const gradeCalibration = getGradeReadingCalibration(req.grade);
  const gradeDisplay = req.grade === 0 ? 'Kindergarten (K)' : String(req.grade);

  const buildUserPrompt = (correctionNote?: string) =>
    [
      `Grade: ${gradeDisplay}`,
      `Math Category: ${req.category}`,
      req.standard ? `CCSS Standard: ${req.standard}` : null,
      `Exact Math Setup: ${req.operationSummary}`,
      `Required Numbers (MUST appear verbatim in scenario): ${req.requiredNumbers.join(', ')}`,
      `Reference Problem: ${req.baseScenario}`,
      `Reference Strategy Clue: ${req.baseClueReason}`,
      `Theme: ${THEME_DESCRIPTIONS[req.theme]}`,
      `Reading Level: ${LEVEL_GUIDANCE[req.readingLevel]}`,
      gradeCalibration ? `Early-Grade Reading Calibration: ${gradeCalibration}` : null,
      languageGuidance,
      `Variation Number: ${req.variationSeed} (make names and setting feel fresh)`,
      vocabPrompt,
      correctionNote ? `IMPORTANT CORRECTION: ${correctionNote}` : null,
    ]
      .filter(Boolean)
      .join('\n');

  let correctionNote: string | undefined;
  for (let attempt = 0; attempt < 2; attempt++) {
    const raw = await client.generateJson<RawSingleOutput>({
      systemInstruction: BASE_SYSTEM_INSTRUCTION,
      userPrompt: buildUserPrompt(correctionNote),
      responseSchema: SINGLE_STORY_SCHEMA,
      maxOutputTokens: 700,
    });

    const scenario = typeof raw.scenario === 'string' ? raw.scenario.trim() : '';
    const cluePhrases = Array.isArray(raw.cluePhrases)
      ? raw.cluePhrases.filter((x): x is string => typeof x === 'string')
      : [];
    const clueReason =
      typeof raw.clueReason === 'string' && raw.clueReason.trim()
        ? raw.clueReason.trim().slice(0, 320)
        : req.baseClueReason;
    const vocab = sanitizeVocab(raw.vocab);

    const check = verifyStoryPayload(scenario, req.requiredNumbers, cluePhrases);
    if (check.ok) {
      const result: RemixedStoryResult = {
        scenario,
        cluePhrases: check.validClues,
        clueReason,
        vocab: isSpanish || req.readingLevel === 'ell' ? vocab.slice(0, 4) : vocab.slice(0, 3),
        usedFallback: false,
      };
      singleStoryCache.set(cacheKey, result);
      return result;
    }

    correctionNote =
      check.missingNumbers.length > 0
        ? `Your previous draft was missing these exact numbers: ${check.missingNumbers.join(', ')}. Include every required number verbatim as ASCII digits/symbols without spelling them out or changing "." and ",".`
        : 'Keep the scenario between 20 and 550 characters as plain text.';
  }

  return {
    scenario: req.baseScenario,
    cluePhrases: [],
    clueReason: req.baseClueReason,
    vocab: [],
    usedFallback: true,
  };
}

export async function generateWorksheetStories(
  req: WorksheetStoriesRequest,
  client: StoryModelClient | null
): Promise<WorksheetStoriesResult> {
  if (!client) {
    throw new ServiceNotConfiguredError();
  }

  const itemDescriptions = req.items
    .map(
      (item, idx) =>
        `#${idx + 1} [id="${item.id}", standard="${item.standard}"]\n` +
        `  Reference Prompt: ${item.basePrompt}\n` +
        `  Required Numbers (MUST appear verbatim): ${item.requiredNumbers.length > 0 ? item.requiredNumbers.join(', ') : '(keep exact math terms)'}\n` +
        `  Hint: ${item.hint}\n` +
        `  Target Answer (DO NOT reveal in scenario): ${item.expectedDisplay}`
    )
    .join('\n\n');

  const isSpanish = req.language === 'es';
  const languageGuidance = isSpanish
    ? [
        'Output Language: Spanish (es-US / neutral Latin-American elementary classroom Spanish for Grades K-5).',
        'Write scenario, cluePhrases, clueReason, and every vocab term and definition in clear, natural Spanish.',
        'SPANISH NUMBER & SYMBOL RULE: Keep every required number token as exact ASCII digits/symbols (NEVER spell numbers out as Spanish words like "veinticuatro" or "un medio", and NEVER convert US decimal points "." or thousands commas "," into "3,45" or "1.200"). Keep fractions, decimals, coordinate pairs, and $ amounts verbatim.',
        'Every item in cluePhrases MUST be an exact substring copied verbatim from that item’s Spanish scenario.',
      ].join(' ')
    : 'Output Language: English.';

  const vocabPrompt = isSpanish
    ? 'Include 3-5 helpful math vocabulary words with kid-friendly Spanish definitions in vocab.'
    : req.readingLevel === 'ell'
      ? 'Include 3-5 helpful math vocabulary words with kid-friendly definitions in vocab.'
      : 'Include 0-3 key math words in vocab.';

  const gradeCalibration = getGradeReadingCalibration(req.grade);
  const gradeDisplay = req.grade === 0 ? 'Kindergarten (K)' : String(req.grade);

  const userPrompt = [
    `Grade: ${gradeDisplay}`,
    `Topic: ${req.topicLabel}`,
    `Theme: ${THEME_DESCRIPTIONS[req.theme]}`,
    `Reading Level: ${LEVEL_GUIDANCE[req.readingLevel]}`,
    gradeCalibration ? `Early-Grade Reading Calibration: ${gradeCalibration}` : null,
    languageGuidance,
    `Variation Number: ${req.variationSeed}`,
    `Rewrite ALL ${req.items.length} problems below into cohesive, fun, grade-appropriate word problems matching the theme. Preserve every item id verbatim and NEVER reveal the target answer inside the scenario.`,
    vocabPrompt,
    '',
    itemDescriptions,
  ]
    .filter((line): line is string => line !== null)
    .join('\n');

  const raw = await client.generateJson<RawBatchOutput>({
    systemInstruction: BASE_SYSTEM_INSTRUCTION,
    userPrompt,
    responseSchema: BATCH_STORIES_SCHEMA,
    maxOutputTokens: Math.min(3200, 450 + req.items.length * 320),
  });

  const byId = new Map<string, { scenario: string; cluePhrases: string[]; clueReason: string }>();
  if (Array.isArray(raw.items)) {
    for (const row of raw.items) {
      if (!row || typeof row.id !== 'string') continue;
      byId.set(row.id, {
        scenario: typeof row.scenario === 'string' ? row.scenario.trim() : '',
        cluePhrases: Array.isArray(row.cluePhrases)
          ? row.cluePhrases.filter((x): x is string => typeof x === 'string')
          : [],
        clueReason: typeof row.clueReason === 'string' ? row.clueReason.trim().slice(0, 320) : '',
      });
    }
  }

  let usedFallbackCount = 0;
  const items: WorksheetStoryResultItem[] = req.items.map((orig) => {
    const generated = byId.get(orig.id);
    if (!generated || !generated.scenario) {
      usedFallbackCount++;
      return {
        id: orig.id,
        scenario: orig.basePrompt,
        cluePhrases: [],
        clueReason: orig.hint,
        usedFallback: true,
      };
    }

    const check = verifyStoryPayload(generated.scenario, orig.requiredNumbers, generated.cluePhrases, 16, 580);
    if (!check.ok) {
      usedFallbackCount++;
      return {
        id: orig.id,
        scenario: orig.basePrompt,
        cluePhrases: [],
        clueReason: orig.hint,
        usedFallback: true,
      };
    }

    return {
      id: orig.id,
      scenario: generated.scenario,
      cluePhrases: check.validClues,
      clueReason: generated.clueReason || orig.hint,
      usedFallback: false,
    };
  });

  return {
    items,
    vocab: sanitizeVocab(raw.vocab),
    usedFallbackCount,
  };
}
