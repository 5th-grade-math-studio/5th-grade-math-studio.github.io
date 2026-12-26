import { GoogleGenAI, Type } from '@google/genai';
import type {
  ReadingLevel,
  StoryLanguage,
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
    if (variant.includes('(') || variant.includes(')')) {
      if (scenario.includes(variant)) return true;
      const compactCoord = variant.replace(/\s+/g, '');
      if (scenario.replace(/\s+/g, '').includes(compactCoord)) return true;
      continue;
    }
    const pattern = new RegExp(`(?<![\\d.,])${escapeRegex(variant)}(?!(?:\\d|\\.\\d|,\\d))`);
    if (pattern.test(scenario)) return true;
  }
  return false;
}

export interface VerifyStoryOptions {
  language?: StoryLanguage;
  category?: string;
  operationSummary?: string;
  baseScenario?: string;
  expectedDisplay?: string;
  clueReason?: string;
  vocab?: VocabItem[];
}

export interface VerifyRemixedStoryResult {
  ok: boolean;
  missingNumbers: string[];
  extraNumbers: string[];
  spelledNumbers: string[];
  validClues: string[];
  leakedAnswer?: string;
  operationDrift?: string;
  languageIssue?: string;
  correctionNote?: string;
}

const NUMBER_WORD_PAIRS: ReadonlyArray<{ en: string[]; es: string[] }> = [
  { en: ['zero'], es: ['cero'] },
  { en: ['two'], es: ['dos'] },
  { en: ['three'], es: ['tres'] },
  { en: ['four'], es: ['cuatro'] },
  { en: ['five'], es: ['cinco'] },
  { en: ['six'], es: ['seis'] },
  { en: ['seven'], es: ['siete'] },
  { en: ['eight'], es: ['ocho'] },
  { en: ['nine'], es: ['nueve'] },
  { en: ['ten'], es: ['diez'] },
  { en: ['eleven'], es: ['once'] },
  { en: ['twelve'], es: ['doce'] },
  { en: ['thirteen'], es: ['trece'] },
  { en: ['fourteen'], es: ['catorce'] },
  { en: ['fifteen'], es: ['quince'] },
  { en: ['sixteen'], es: ['dieciseis', 'dieciséis'] },
  { en: ['seventeen'], es: ['diecisiete'] },
  { en: ['eighteen'], es: ['dieciocho'] },
  { en: ['nineteen'], es: ['diecinueve'] },
  { en: ['twenty'], es: ['veinte'] },
  { en: ['thirty'], es: ['treinta'] },
  { en: ['forty'], es: ['cuarenta'] },
  { en: ['fifty'], es: ['cincuenta'] },
  { en: ['sixty'], es: ['sesenta'] },
  { en: ['seventy'], es: ['setenta'] },
  { en: ['eighty'], es: ['ochenta'] },
  { en: ['ninety'], es: ['noventa'] },
  { en: ['hundred'], es: ['cien', 'ciento'] },
  { en: ['thousand'], es: ['mil'] },
  { en: ['half'], es: ['mitad'] },
  { en: ['quarter'], es: ['cuarto'] },
  { en: ['dozen'], es: ['docena'] },
];

const EXTRA_SPANISH_NUMBER_WORDS = [
  'uno',
  'veintiun',
  'veintiún',
  'veintiuno',
  'veintidos',
  'veintidós',
  'veintitres',
  'veintitrés',
  'veinticuatro',
  'veinticinco',
  'veintiseis',
  'veintiséis',
  'veintisiete',
  'veintiocho',
  'veintinueve',
  'doscientos',
  'doscientas',
  'trescientos',
  'trescientas',
  'cuatrocientos',
  'cuatrocientas',
  'quinientos',
  'quinientas',
  'seiscientos',
  'seiscientas',
  'setecientos',
  'setecientas',
  'ochocientos',
  'ochocientas',
  'novecientos',
  'novecientas',
  'tercio',
];

const SUPERSCRIPT_DIGITS: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
};

const FIXED_IDIOM_GROUPS: ReadonlyArray<RegExp[]> = [
  [/\b1-unit\b/gi, /\b1\s+unidad(?:es)?\b/gi],
  [/\b10-frames?\b/gi, /\bmarcos?\s+de\s+10\b/gi],
  [/\b5-frames?\b/gi, /\bmarcos?\s+de\s+5\b/gi],
  [/\b120[- ]charts?\b/gi, /\btablas?\s+del\s+120\b/gi],
  [/\b10\s*[×x]\s*10\b/gi, /\b10\s*por\s*10\b/gi],
  [/\b2D\b/g, /\b2D\b/g],
  [/\b3D\b/g, /\b3D\b/g],
];

const ENGLISH_MATH_LEAK_RE =
  /(?<![A-Za-zÁÉÍÓÚÜÑáéíóúüñ])(?:quotient|remainder|numerator|denominator|dividend|addend|subtrahend|tenths?|hundredths?|thousandths?|perimeter|symmetry|fraction|volume|angle|product|difference|factor pair|unknown factor|scale factor|multiple|sum|area|mixed number|equivalent fraction|number line|coordinate plane|ordered pair|place value|square|triangle|rectangle|rhombus|trapezoid|hexagon|pentagon|cube|sphere|cone|cylinder|halves|thirds|fourths|prime|composite|acute|obtuse|straight|hundreds|tens|ones|length|width|height|inches|pounds|ounces|gallons|quarts|minutes|hours|cents|dollars|pennies|nickels|dimes|ruler|beaker|clock|hour hand|minute hand|line plot|bar graph|picture graph|greater than|less than|equal to)(?![A-Za-zÁÉÍÓÚÜÑáéíóúüñ])/i;

const ENGLISH_BOILERPLATE_IN_ES_RE =
  /(?<![A-Za-zÁÉÍÓÚÜÑáéíóúüñ])(?:How many|How much|How tall|How long|How far|How old|How fast|What fraction|What is(?: the)?|What are(?: the)?|Find the|Which of|Which shape|Which number|Write the|Solve for|Round to|Explain your|Order these|Measure the|Count the|Start at|Skip-count|shortest to longest|longest to shortest|altogether|in all|each crate|in total|Multiply|Subtract|Compare|Add the|Share equally|Show your work)(?![A-Za-zÁÉÍÓÚÜÑáéíóúüñ])/i;

const SPANISH_COMMON_TOKENS_RE =
  /(?<![A-Za-zÁÉÍÓÚÜÑáéíóúüñ])(?:de|la|el|en|los|las|un|una|con|por|para|cada|cu[aá]ntos|cu[aá]ntas|entre|tiene|tienen|hay|son|del|al|si|y|o|es|m[aá]s|menos|total|cajas|grupos|partes|metros|litros|horas|minutos|reparte|suma|resta|multiplica|divide|compara)(?![A-Za-zÁÉÍÓÚÜÑáéíóúüñ])/gi;

type OpKind = 'multiply' | 'divide' | 'add' | 'subtract' | 'mult-compare' | 'compare' | 'other';

function classifyOperation(category?: string, operationSummary?: string): OpKind {
  const cat = (category ?? '').toLowerCase();
  const opSum = (operationSummary ?? '').trim();
  const opSumLower = opSum.toLowerCase();
  const topOp = opSum.replace(/\([^)]*\)/g, ' ');

  if (
    cat.includes('compar') ||
    cat.includes('scaling & comparison') ||
    /^compare\b/i.test(opSumLower) ||
    /[<>]=?/.test(topOp)
  ) {
    if (opSumLower.includes('times as many') || cat.includes('multiplicative')) {
      return 'mult-compare';
    }
    return 'compare';
  }
  if (opSumLower.includes('times as many') || cat.includes('multiplicative')) {
    return 'mult-compare';
  }
  if (
    /^composite volume\b/i.test(opSumLower) ||
    /^volume:/i.test(opSumLower) ||
    cat.includes('area') ||
    cat.includes('arrays') ||
    cat.includes('shipping') ||
    cat.includes('packing') ||
    cat.includes('repeated groups') ||
    cat.includes('scaled graphs') ||
    (topOp.includes('×') && !topOp.includes('÷') && !topOp.includes('+') && !topOp.includes('−') && !/\s-\s/.test(topOp))
  ) {
    return 'multiply';
  }
  if (
    cat.includes('equal sharing') ||
    cat.includes('fair share') ||
    cat.includes('measuring pieces') ||
    cat.includes('sharing a fraction') ||
    topOp.includes('÷')
  ) {
    return 'divide';
  }
  if (topOp.includes('+') && !topOp.includes('−') && !/\s-\s/.test(topOp)) {
    return 'add';
  }
  if (topOp.includes('−') || /\s-\s/.test(topOp)) {
    return 'subtract';
  }
  return 'other';
}

function checkOperationSemantics(
  scenario: string,
  opts: VerifyStoryOptions
): string | undefined {
  if (!opts.category && !opts.operationSummary) return undefined;
  const opKind = classifyOperation(opts.category, opts.operationSummary);
  if (opKind === 'other') return undefined;

  const base = `${opts.baseScenario ?? ''} ${opts.operationSummary ?? ''}`.toLowerCase();
  const text = scenario.toLowerCase();
  const nb = '(?<![a-záéíóúüñ])';
  const na = '(?![a-záéíóúüñ])';

  if (opKind === 'multiply') {
    const baseHasSub = /\b(?:cutout|cut out|removed|left|remain|subtract|minus)\b/.test(base);
    if (
      !baseHasSub &&
      new RegExp(
        `${nb}(?:left over|flew away|took away|gave away|how many (?:are )?left|remain|remained|sobran|quedan|quedaron|regal[oó]|comi[oó])${na}`
      ).test(text)
    ) {
      return 'Multiplication story shifted to subtraction removal wording.';
    }
    const baseHasShare = new RegExp(
      `${nb}(?:shares?[^.?!]{0,40}equally|shared?\\s+equally|split\\s+equally|divided\\s+equally|repartir|en partes iguales)${na}`
    ).test(base);
    if (
      !baseHasShare &&
      new RegExp(
        `${nb}(?:shares?[^.?!]{0,40}equally|shared?\\s+equally|split\\s+equally|divided\\s+equally|repart(?:ir|e|en|ieron|imos)(?:los|las)?|en partes iguales)${na}`
      ).test(text)
    ) {
      return 'Multiplication story shifted to equal-sharing division wording.';
    }
    const baseHasEachHolds = /\beach\s+[a-z]+\s+holds\b/.test(base);
    const hasProductCue = new RegExp(
      `${nb}(?:in all|altogether|total|en total|altogether)${na}`
    ).test(text);
    if (!baseHasEachHolds && !hasProductCue && /\beach\s+[a-z]+\s+holds\b/.test(text)) {
      return 'Multiplication story shifted to divisor-capacity ("each ... holds") wording without a total/product question.';
    }
  } else if (opKind === 'divide') {
    const baseHasTotal = /\b(?:in all|altogether|combined|en total|entre todos)\b/.test(base);
    if (!baseHasTotal && /\b(?:in all|altogether|combined|en total|entre todos)\b/.test(text)) {
      return 'Division story shifted to addition total wording ("in all"/"altogether"/"en total").';
    }
    const baseHasSub = /\b(?:left over|flew away|took away|gave away)\b/.test(base);
    if (
      !baseHasSub &&
      /\b(?:left over|flew away|took away|gave away|sobran|quedan|quedaron)\b/.test(text)
    ) {
      return 'Division story shifted to subtraction removal wording.';
    }
    const baseHasMult = /\b(?:rows?\s+(?:of|with)|in each row|multipl(?:y|ied)|product of|area of|filas?|producto)\b/.test(
      base
    );
    if (
      !baseHasMult &&
      new RegExp(
        `${nb}(?:rows?\\s+(?:of|with)[^.?!]{0,40}in each row|filas?\\s+(?:de|con)[^.?!]{0,40}en cada fila|multipl(?:y|ies|ied)|product of|area of|multiplica(?:do)?\\s+por|producto\\s+de)${na}`
      ).test(text)
    ) {
      return 'Division story shifted to multiplication phrasing.';
    }
  } else if (opKind === 'add') {
    const baseHasSub =
      /\b(?:take away|took away|left|remain|missing|more than|fewer than|shorter|longer)\b/.test(base);
    if (
      !baseHasSub &&
      new RegExp(
        `${nb}(?:take away|took away|left over|flew away|how many (?:are )?left|remain|remained|fewer than|shorter than|quedan|sobran|quedaron|se fueron|quit[oó]|menos que)${na}`
      ).test(text)
    ) {
      return 'Addition story shifted to subtraction wording.';
    }
  } else if (opKind === 'subtract') {
    const hasAddTotal = new RegExp(
      `${nb}(?:in all|altogether|combined|en total|sum of|total number of|total amount|suma de|cantidad total)${na}`
    ).test(text);
    const hasSubCue = new RegExp(
      `${nb}(?:left|remain|remained|how many more|more[^.?]{0,24}than|cu[aá]nt[oa]s?\\s+m[aá]s|m[aá]s\\s+que|fewer|difference|longer|shorter|heavier|lighter|older|younger|change|still|missing|than|away|spent|used|ate|gave|quedan|quedaron|faltan|falta|sobran|diferencia|menos que|cambio|gast[oó]|us[oó]|dio)${na}`
    ).test(text);
    if (hasAddTotal && !hasSubCue) {
      return 'Subtraction story shifted to addition total wording without a subtraction/comparison cue.';
    }
  } else if (opKind === 'mult-compare') {
    if (
      !new RegExp(
        `${nb}(?:times as many|times more|times longer|times taller|times heavier|times|veces m[aá]s|veces|doble|triple|cu[aá]druple)${na}`
      ).test(text)
    ) {
      return 'Multiplicative comparison story lost "times as many" / "veces" phrasing.';
    }
  } else if (opKind === 'compare') {
    const hasCompareCue = new RegExp(
      `[<>]=?|${nb}(?:compare|greater|less|more|fewer|longer|shorter|heavier|lighter|equal|faster|slower|closer|closest|which|compara|comparar|mayor|menor|m[aá]s|menos|igual|largo|corto|pesado|ligero|r[aá]pido|cerca|cu[aá]l)${na}`
    ).test(text);
    if (!hasCompareCue) {
      return 'Comparison story lost comparison phrasing.';
    }
  }

  return undefined;
}

function findSpelledOutStrayNumbers(
  scenario: string,
  opts: VerifyStoryOptions
): string[] {
  const reference = `${opts.baseScenario ?? ''} ${opts.operationSummary ?? ''} ${opts.category ?? ''}`;
  const isSpanish = opts.language === 'es';
  const found: string[] = [];

  const nb = '(?<![A-Za-zÁÉÍÓÚÜÑáéíóúüñ])';
  const na = '(?![A-Za-zÁÉÍÓÚÜÑáéíóúüñ])';

  for (const pair of NUMBER_WORD_PAIRS) {
    const refHasPair =
      pair.en.some((w) => new RegExp(`${nb}${escapeRegex(w)}${na}`, 'i').test(reference)) ||
      pair.es.some((w) => new RegExp(`${nb}${escapeRegex(w)}${na}`, 'i').test(reference));
    if (refHasPair) continue;

    for (const w of pair.en) {
      if (new RegExp(`${nb}${escapeRegex(w)}${na}`, 'i').test(scenario)) {
        found.push(w);
      }
    }
    if (isSpanish) {
      for (const w of pair.es) {
        if (new RegExp(`${nb}${escapeRegex(w)}${na}`, 'i').test(scenario)) {
          found.push(w);
        }
      }
    }
  }

  if (isSpanish) {
    const scrubbedSpanish = scenario.replace(/\bcada\s+uno\b/gi, ' ');
    for (const w of EXTRA_SPANISH_NUMBER_WORDS) {
      const re = new RegExp(`(?<![A-Za-zÁÉÍÓÚÜÑáéíóúüñ])${escapeRegex(w)}(?![A-Za-zÁÉÍÓÚÜÑáéíóúüñ])`, 'i');
      if (!re.test(reference) && re.test(scrubbedSpanish)) {
        found.push(w);
      }
    }
    if (!/\bhalf\b|\bmitad\b|\bun\s+medio\b/i.test(reference) && /\bun\s+medio\b/i.test(scenario)) {
      found.push('un medio');
    }
  }

  return [...new Set(found)];
}

function findExtraStrayNumbers(
  scenario: string,
  requiredNumbers: string[],
  opts: VerifyStoryOptions
): { extraNumbers: string[]; notationIssue?: string } {
  const reference = `${opts.baseScenario ?? ''} ${opts.operationSummary ?? ''} ${opts.category ?? ''}`;
  const allowedTokens = new Set<string>();
  const allowedIntStrings = new Set<string>();
  const requiredExact3Dec = new Set<string>();

  let scrubbed = scenario;

  for (const rawReq of requiredNumbers) {
    const norm = rawReq.trim().replace(/^\$/, '');
    if (!norm) continue;
    allowedTokens.add(norm);
    const noCommas = norm.replace(/,/g, '');
    allowedTokens.add(noCommas);
    if (/^\d{4,}$/.test(noCommas)) {
      allowedTokens.add(Number(noCommas).toLocaleString('en-US'));
      allowedIntStrings.add(noCommas);
    } else if (/^\d+$/.test(noCommas)) {
      allowedIntStrings.add(noCommas);
    }
    if (/^\d+\.\d{3}$/.test(noCommas)) {
      requiredExact3Dec.add(noCommas);
    }
    if (norm.includes('(') || norm.includes(')')) {
      scrubbed = scrubbed.replace(new RegExp(escapeRegex(norm), 'g'), ' ');
      const noSpace = norm.replace(/\s+/g, '');
      if (noSpace !== norm) {
        scrubbed = scrubbed.replace(new RegExp(escapeRegex(noSpace), 'g'), ' ');
      }
    }
  }

  // Check European comma-decimals (e.g. 3,45 or 0,5)
  if (/(?<!\d)\d+,\d{1,2}(?!\d)/.test(scrubbed)) {
    const match = scrubbed.match(/(?<!\d)\d+,\d{1,2}(?!\d)/);
    return {
      extraNumbers: match ? [match[0]] : ['comma-decimal'],
      notationIssue: `Use US decimal point "." instead of comma-decimal "${match?.[0] ?? ''}".`,
    };
  }

  // Check multi-group dot-thousands (e.g. 1.200.000) or conflicting single-group dot-thousands (1.200 when 1200/1,200 is required)
  const multiDotMatch = scrubbed.match(/\b\d{1,3}(?:\.\d{3}){2,}\b/);
  if (multiDotMatch) {
    return {
      extraNumbers: [multiDotMatch[0]],
      notationIssue: `Use US comma thousands separators instead of "${multiDotMatch[0]}".`,
    };
  }
  const singleDot3Matches = scrubbed.match(/\b\d{1,3}\.\d{3}\b/g) ?? [];
  for (const tok of singleDot3Matches) {
    if (requiredExact3Dec.has(tok) || allowedTokens.has(tok)) continue;
    const digitsOnly = tok.replace(/\./g, '');
    if (allowedIntStrings.has(digitsOnly)) {
      return {
        extraNumbers: [tok],
        notationIssue: `Do not convert thousands commas into dots ("${tok}"). Keep US formatting.`,
      };
    }
  }

  // Exempt (0, 0) ONLY when (0, 0) or origin/origen is in reference
  if (/\(\s*0\s*,\s*0\s*\)|\borig[ei]n\b/i.test(reference)) {
    scrubbed = scrubbed.replace(/\(\s*0\s*,\s*0\s*\)/g, ' ');
  }

  // Exempt superscript-exponent powers (e.g. 10², 10³, 10⁴) when present in reference
  const expRegex = /10([⁰¹²³⁴⁵])|10\^([0-5])\b/g;
  let expMatch: RegExpExecArray | null;
  while ((expMatch = expRegex.exec(reference)) !== null) {
    const expDigit = expMatch[1] ? SUPERSCRIPT_DIGITS[expMatch[1]] : expMatch[2];
    if (expDigit !== undefined) {
      const supChar = Object.entries(SUPERSCRIPT_DIGITS).find(([, d]) => d === expDigit)?.[0];
      if (supChar) {
        scrubbed = scrubbed.replace(new RegExp(`10${supChar}`, 'g'), ' ');
      }
      scrubbed = scrubbed.replace(new RegExp(`10\\^${expDigit}\\b`, 'g'), ' ');
    }
  }

  // Exempt fixed manipulative/unit idioms ("1-unit"/"1 unidad", "10-frame"/"marco de 10", etc.) when in reference
  for (const group of FIXED_IDIOM_GROUPS) {
    if (group.some((re) => {
      re.lastIndex = 0;
      return re.test(reference);
    })) {
      for (const re of group) {
        re.lastIndex = 0;
        scrubbed = scrubbed.replace(re, ' ');
      }
    }
  }

  const extracted = scrubbed.match(/\d+\/\d+|\d+(?:,\d{3})*(?:\.\d+)?/g) ?? [];
  const extraNumbers: string[] = [];
  for (const tok of extracted) {
    if (!allowedTokens.has(tok) && !allowedTokens.has(tok.replace(/,/g, ''))) {
      if (!extraNumbers.includes(tok)) {
        extraNumbers.push(tok);
      }
    }
  }

  return { extraNumbers };
}

function checkSpanishLanguageAndTerminology(
  scenario: string,
  opts: VerifyStoryOptions
): string | undefined {
  if (opts.language !== 'es') return undefined;

  const hasSpanishDiacritic = /[¿¡ñÑáéíóúüÁÉÍÓÚÜ]/.test(scenario);
  const spanishTokenMatches = scenario.match(SPANISH_COMMON_TOKENS_RE) ?? [];
  if (!hasSpanishDiacritic && spanishTokenMatches.length < 2) {
    return 'Spanish output does not appear to be written in Spanish.';
  }

  if (ENGLISH_BOILERPLATE_IN_ES_RE.test(scenario)) {
    return 'Spanish scenario contains untranslated English question/instruction phrasing.';
  }
  if (opts.clueReason && ENGLISH_BOILERPLATE_IN_ES_RE.test(opts.clueReason)) {
    return 'Spanish clueReason contains untranslated English phrasing.';
  }

  if (ENGLISH_MATH_LEAK_RE.test(scenario)) {
    return 'Spanish scenario contains English-only math terminology.';
  }
  if (opts.clueReason && ENGLISH_MATH_LEAK_RE.test(opts.clueReason)) {
    return 'Spanish clueReason contains English-only math terminology.';
  }
  if (opts.vocab) {
    for (const v of opts.vocab) {
      if (
        ENGLISH_MATH_LEAK_RE.test(v.term) ||
        ENGLISH_MATH_LEAK_RE.test(v.definition) ||
        ENGLISH_BOILERPLATE_IN_ES_RE.test(v.term) ||
        ENGLISH_BOILERPLATE_IN_ES_RE.test(v.definition)
      ) {
        return `Spanish vocab "${v.term}" contains English-only math terminology.`;
      }
    }
  }

  return undefined;
}

export function verifyRemixedStory(
  scenario: string,
  requiredNumbers: string[],
  cluePhrases: string[],
  minLen = 20,
  maxLen = 580,
  opts: VerifyStoryOptions = {}
): VerifyRemixedStoryResult {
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

  const { extraNumbers, notationIssue } = findExtraStrayNumbers(
    cleanedScenario,
    requiredNumbers,
    opts
  );
  const spelledNumbers = findSpelledOutStrayNumbers(cleanedScenario, opts);

  let leakedAnswer: string | undefined;
  if (opts.expectedDisplay) {
    const expTrimmed = opts.expectedDisplay.trim();
    const expCore = expTrimmed.replace(/^\$/, '').trim();
    const allowedSet = new Set(
      requiredNumbers.flatMap((n) => [n.trim(), n.trim().replace(/,/g, '')])
    );

    if (expCore) {
      // 1. Check explicit equation answer leaks even when expectedDisplay is in requiredNumbers (e.g., "(4 ÷ 2 = 2)")
      const eqLeakRe = new RegExp(
        `(?:=|\\bequals\\b|\\bes\\s+igual\\s+a\\b)\\s*\\$?${escapeRegex(expCore).replace(/\\s+/g, '\\s+')}(?!(?:\\d|\\.\\d|,\\d|/\\d))`,
        'i'
      );
      if (eqLeakRe.test(cleanedScenario)) {
        leakedAnswer = expTrimmed;
      }

      // 2. Check full contiguous expectedDisplay (e.g., mixed number "1 1/2" even if "1" & "1/2" are in requiredNumbers)
      if (!leakedAnswer && !allowedSet.has(expCore) && !allowedSet.has(expCore.replace(/,/g, ''))) {
        const expTokens =
          expCore.match(/\(\s*\d+\s*,\s*\d+\s*\)|\d+\/\d+|\d+(?:,\d{3})*(?:\.\d+)?/g) ?? [];
        if (expTokens.length >= 2) {
          const fullSeqRe = new RegExp(
            `(?<![\\d.,/])${escapeRegex(expCore).replace(/\\s+/g, '\\s+')}(?!(?:\\d|\\.\\d|,\\d|/\\d))`,
            'i'
          );
          if (fullSeqRe.test(cleanedScenario)) {
            leakedAnswer = expTrimmed;
          }
        }
        if (!leakedAnswer) {
          for (const et of expTokens) {
            if (!allowedSet.has(et) && !allowedSet.has(et.replace(/,/g, ''))) {
              if (containsRequiredNumber(cleanedScenario, et)) {
                leakedAnswer = expTrimmed;
                break;
              }
            }
          }
        }
      }
    }
  }

  const operationDrift = checkOperationSemantics(cleanedScenario, opts);
  const languageIssue = checkSpanishLanguageAndTerminology(cleanedScenario, opts);

  const ok =
    lengthOk &&
    missingNumbers.length === 0 &&
    extraNumbers.length === 0 &&
    spelledNumbers.length === 0 &&
    !notationIssue &&
    !leakedAnswer &&
    !operationDrift &&
    !languageIssue;

  let correctionNote: string | undefined;
  if (!ok) {
    const reasons: string[] = [];
    if (missingNumbers.length > 0) {
      reasons.push(
        `Missing required numbers: ${missingNumbers.join(', ')}. Include every required number verbatim as ASCII digits/symbols.`
      );
    }
    if (notationIssue) {
      reasons.push(notationIssue);
    }
    if (extraNumbers.length > 0) {
      reasons.push(
        `Do not introduce extra numbers (${extraNumbers.join(', ')}). Only use the required numbers.`
      );
    }
    if (spelledNumbers.length > 0) {
      reasons.push(
        `Do not spell out numbers as words (${spelledNumbers.join(', ')}). Use only the required digits.`
      );
    }
    if (leakedAnswer) {
      reasons.push(`Do not reveal the target answer (${leakedAnswer}) inside the scenario.`);
    }
    if (operationDrift) {
      reasons.push(operationDrift);
    }
    if (languageIssue) {
      reasons.push(`${languageIssue} Write scenario, clueReason, and vocab strictly in Spanish math terminology.`);
    }
    if (!lengthOk) {
      reasons.push(`Keep the scenario between ${minLen} and ${maxLen} characters as plain text.`);
    }
    correctionNote = reasons.join(' ');
  }

  return {
    ok,
    missingNumbers,
    extraNumbers,
    spelledNumbers,
    validClues: validClues.slice(0, 6),
    ...(leakedAnswer ? { leakedAnswer } : {}),
    ...(operationDrift ? { operationDrift } : {}),
    ...(languageIssue ? { languageIssue } : {}),
    ...(correctionNote ? { correctionNote } : {}),
  };
}

export function verifyStoryPayload(
  scenario: string,
  requiredNumbers: string[],
  cluePhrases: string[],
  minLen = 20,
  maxLen = 580,
  opts?: VerifyStoryOptions
): { ok: boolean; missingNumbers: string[]; validClues: string[] } {
  const res = verifyRemixedStory(scenario, requiredNumbers, cluePhrases, minLen, maxLen, opts);
  return {
    ok: res.ok,
    missingNumbers: res.missingNumbers,
    validClues: res.validClues,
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
      `Required Numbers (MUST appear verbatim in scenario): ${req.requiredNumbers.length > 0 ? req.requiredNumbers.join(', ') : '(keep exact math terms; do not add numbers)'}`,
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

    const check = verifyRemixedStory(scenario, req.requiredNumbers, cluePhrases, 20, 580, {
      language: req.language,
      category: req.category,
      operationSummary: req.operationSummary,
      baseScenario: req.baseScenario,
      clueReason,
      vocab,
    });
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
      check.correctionNote ?? 'Keep the scenario between 20 and 550 characters as plain text.';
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

    const check = verifyRemixedStory(
      generated.scenario,
      orig.requiredNumbers,
      generated.cluePhrases,
      16,
      580,
      {
        language: req.language,
        category: orig.unitLabel,
        operationSummary: orig.basePrompt,
        baseScenario: orig.basePrompt,
        expectedDisplay: orig.expectedDisplay,
        clueReason: generated.clueReason,
      }
    );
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

  const cleanVocab = sanitizeVocab(raw.vocab).filter((v) =>
    isSpanish
      ? !ENGLISH_MATH_LEAK_RE.test(v.term) &&
        !ENGLISH_MATH_LEAK_RE.test(v.definition) &&
        !ENGLISH_BOILERPLATE_IN_ES_RE.test(v.term) &&
        !ENGLISH_BOILERPLATE_IN_ES_RE.test(v.definition)
      : true
  );

  return {
    items,
    vocab: cleanVocab,
    usedFallbackCount,
  };
}
