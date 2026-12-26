import type { AppDomain } from '../data/appRegistry.ts';

export type QuestionCraftSurface =
  | 'exit-ticket'
  | 'warm-up'
  | 'worksheet'
  | 'word-problem'
  | 'demo-narration'
  | 'studio-engine';

export interface QuestionCraftInputItem {
  id: string;
  domain: AppDomain;
  surface: QuestionCraftSurface;
  grade?: number; // 0 = Kindergarten, 1..5 = Grade 1..5, undefined = multi-grade/unassigned
  unitId?: string;
  unitLabel?: string;
  setId: string; // groups items belonging to the same worksheet, batch, or studio preset
  prompt: string;
  hint?: string;
  hintRole?: 'student-hint' | 'steps-summary' | 'reveal-answer';
  choices?: readonly string[];
  expectedDisplay?: string;
  inputKind?: string;
  singleBlank?: boolean; // true for single-answer blanks; false for open WODB/Notice&Wonder or multi-part cards
  isOpenRoutine?: boolean; // true for WODB / Notice & Wonder / open exploration
  allowRichCardBuffer?: boolean; // true for multi-sentence Find-the-Error / Anchor / Glossary cards
  sourcePath?: string;
}

export interface QuestionCraftFinding {
  rule: string;
  severity: 'fail' | 'warn';
  axis: 'reading' | 'phrasing' | 'variety' | 'hint';
  deduction: number;
  message: string;
}

export interface QuestionCraftItemResult {
  item: QuestionCraftInputItem;
  score: number; // 0..100
  subscores: { reading: number; phrasing: number; variety: number; hint: number };
  metrics: {
    wordCount: number;
    proseWordCount: number;
    sentenceCount: number;
    maxSentenceWords: number;
    fleschKincaid: number;
    clausesPerSentence: number;
    genuineQuestionCount: number;
    hintWordCount: number;
    hintOverlapRatio: number;
  };
  hardDefects: QuestionCraftFinding[];
  warnings: QuestionCraftFinding[];
}

export interface QuestionCraftBucketSummary {
  checked: number;
  avgScore: number;
  hardDefects: number;
  warnings: number;
}

export interface QuestionCraftAuditReport {
  generatedAt: string;
  checkedCount: number;
  setCount: number;
  hardDefectCount: number;
  warningItemCount: number;
  averageScore: number;
  bySurface: Record<string, QuestionCraftBucketSummary>;
  byGrade: Record<string, QuestionCraftBucketSummary>;
  items: QuestionCraftItemResult[];
  topToPolish: QuestionCraftItemResult[];
}

interface GradeReadingBounds {
  targetMaxWords: number;
  hardMaxWords: number;
  targetMaxSentWords: number;
  targetMaxFk: number;
  maxClausesPerSent: number;
}

const GRADE_BOUNDS: Record<number, GradeReadingBounds> = {
  0: {
    targetMaxWords: 28,
    hardMaxWords: 65,
    targetMaxSentWords: 20,
    targetMaxFk: 5.0,
    maxClausesPerSent: 3,
  },
  1: {
    targetMaxWords: 30,
    hardMaxWords: 68,
    targetMaxSentWords: 22,
    targetMaxFk: 5.8,
    maxClausesPerSent: 3,
  },
  2: {
    targetMaxWords: 32,
    hardMaxWords: 72,
    targetMaxSentWords: 24,
    targetMaxFk: 6.5,
    maxClausesPerSent: 3,
  },
  3: {
    targetMaxWords: 38,
    hardMaxWords: 85,
    targetMaxSentWords: 26,
    targetMaxFk: 7.5,
    maxClausesPerSent: 4,
  },
  4: {
    targetMaxWords: 42,
    hardMaxWords: 95,
    targetMaxSentWords: 28,
    targetMaxFk: 8.5,
    maxClausesPerSent: 4,
  },
  5: {
    targetMaxWords: 45,
    hardMaxWords: 100,
    targetMaxSentWords: 30,
    targetMaxFk: 9.2,
    maxClausesPerSent: 4,
  },
};

const DEFAULT_GRADE_BOUNDS: GradeReadingBounds = GRADE_BOUNDS[5];

const ROUTINE_PREFIX_PATTERNS: readonly RegExp[] = [
  /^5-MINUTE WARM-UP\s*\([^)]+\)\s*:?\s*/i,
  /^WHICH ONE DOESN['’]T BELONG\??(?:\s*\/\s*[^:\n]+)?\s*:?\s*/i,
  /^NOTICE\s*(?:&|AND)\s*WONDER(?:\s*\/\s*[^:\n]+)?\s*:?\s*/i,
  /^FIND[- ]THE[- ]ERROR(?:\s*\/\s*[^:\n]+)?\s*:?\s*/i,
  /^Mental Math Warm-Up\s*:?\s*/i,
  /^ANCHOR\s*\/\s*ANCLA[^:\n]*:\s*/i,
  /^BILINGUAL GLOSSARY[^:\n]*:\s*/i,
  /^TIER\s+\d+[^:\n]*:\s*/i,
  /^[A-Z][a-z]+'s story:\s*/,
];

const OPEN_ROUTINE_DETECT_REGEX = /which one doesn['’]t belong|notice\s*(?:&|and)\s*wonder/i;

const CHARACTER_NAMES: readonly string[] = [
  'Maya',
  'Owen',
  'Elena',
  'Noah',
  'Liam',
  'Sofia',
  'Leo',
  'Ava',
  'Mia',
  'Eli',
  'Sam',
  'Jordan',
  'Zoe',
  'Devon',
];

const CHARACTER_NAME_REGEX = new RegExp(`\\b(${CHARACTER_NAMES.join('|')})\\b`);

const SCAFFOLDING_VERBS_REGEX =
  /\b(?:start|try|count|think|line|break|split|check|look|compare|multiply|divide|add|subtract|use|remember|notice|find|draw|plot|round|measure|convert|rewrite|ask|group|skip|share|place|fold|shade|keep|move|shift|match|read|write|trade|regroup|estimate|hold|picture|step|hop|put|test|name|subitize)\b/i;

const VOWEL_CONSONANT_EXCEPTIONS =
  /^(?:unit\w*|use\w*|usual\w*|one\w*|once|unicorn\w*|uniform\w*|unique\w*|euro\w*|utensil\w*|ukulele\w*)$/i;

const SINGULAR_PLURAL_NOUNS_REGEX =
  /\b(?<![.+\u2212\d/:-])1\s+(?:layers|places|groups|rows|cols|columns|sides|corners|faces|jumps|steps|marks|symbols|counters|apples|pears|cubes|blocks|land(?!\s+mark\b)|hours|minutes|seconds|days|weeks|months|years|inches|feet|yards|miles|meters|centimeters|millimeters|kilometers|grams|kilograms|liters|milliliters|cups|pints|quarts|gallons|ounces|pounds|coins|quarters|dimes|nickels|pennies|books|boxes|bags|plates|cookies|stickers|markers|ducks|frogs|stars|dots|tiles|squares|angles|degrees|items|problems|questions|parts|pieces|shares|tenths|hundredths|thousandths)\b/i;

const SINGULAR_PLURAL_UNITS_REGEX =
  /\b(?<![.+\u2212\d/:-])1\s+(?:units|tens|ones|hundreds)\b(?!\s+(?:digit|place|column|rod|rods|flat|flats|cube|cubes|block|blocks|chart|box|value|bar|frame|grid))/i;

const PLACEHOLDER_PLURAL_REGEX =
  /\b(?:place|unit|group|row|col|column|jump|step|digit|counter|apple|pear|layer|ten|one|hundred|side|corner|face|mark|symbol|cube|block|bag|hour|minute|inch|cup|item|part|card|coin|tile|square)\(s\)|\bbox\(es\)/i;

const BROKEN_INTERPOLATION_REGEX =
  /\bundefined\b|\bNaN\b|\[object Object\]|\[(?:TODO|educator draft|verify|4\/6\/8)\]/i;

const STOPWORDS = new Set<string>([
  'the',
  'a',
  'an',
  'and',
  'or',
  'in',
  'on',
  'at',
  'to',
  'of',
  'for',
  'with',
  'is',
  'are',
  'was',
  'were',
  'be',
  'by',
  'as',
  'it',
  'its',
  'this',
  'that',
  'these',
  'those',
  'from',
  'into',
  'how',
  'what',
  'which',
  'when',
  'where',
  'who',
  'many',
  'much',
  'does',
  'do',
  'did',
  'can',
  'each',
  'all',
  'your',
  'you',
  'they',
  'them',
  'their',
  'she',
  'he',
  'her',
  'his',
  'has',
  'have',
  'had',
]);

function formatGradeDisplay(grade: number | undefined): string {
  if (grade === undefined) return 'Unassigned';
  if (grade === 0) return 'Kindergarten';
  return `Grade ${grade}`;
}

function getGradeBounds(grade: number | undefined): GradeReadingBounds {
  if (grade !== undefined && grade in GRADE_BOUNDS) {
    return GRADE_BOUNDS[grade];
  }
  return DEFAULT_GRADE_BOUNDS;
}

const CCSS_MATH_VOCAB_2_SYLLABLE =
  /^(?:quadrilaterals?|parallelograms?|denominators?|numerators?|equivalents?|perpendicular|centimeters?|millimeters?|kilometers?|hundredths?|thousandths?|multiplication|rectangular|equilateral|isosceles|protractors?|coordinates?|subitizing|decomposition|partitioned?|commutative|associative|distributive|trapezoids?|perimeters?|estimating|estimation|measurements?|subtraction|addition|equations?|expressions?|fractions?|decimals?|polygons?|hexagons?|pentagons?|octagons?|cylinders?|triangular|kilograms?|milliliters?|multiples?|remainders?|quotients?|dividends?|divisors?|factors?|symmetrical|symmetry|rhombuses|rhombi)$/i;

export function splitBilingualPrompt(raw: string): { english: string; spanish?: string } {
  const match = /(?:\r?\n|\|\s*)ES:\s*([\s\S]*)$/i.exec(raw);
  const withoutEs = match ? raw.slice(0, match.index).trim() : raw.trim();
  const english = withoutEs.replace(/\s*\(Vocab:[^)]*(?:\([^)]*\)[^)]*)*\)\s*/gi, ' ').replace(/\s+/g, ' ').trim();
  if (!match) {
    return { english };
  }
  const spanish = match[1].trim();
  return { english, spanish };
}

export function stripRoutinePrefixes(text: string): string {
  let current = text.trim();
  let changed = true;
  while (changed) {
    changed = false;
    for (const pat of ROUTINE_PREFIX_PATTERNS) {
      const next = current.replace(pat, '').trim();
      if (next !== current) {
        current = next;
        changed = true;
      }
    }
  }
  return current;
}

function countSyllables(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!clean) return 0;
  if (clean.length <= 3) return 1;
  const trimmed = clean
    .replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '')
    .replace(/^y/, '');
  const matches = trimmed.match(/[aeiouy]{1,2}/g);
  const rawCount = Math.max(1, matches ? matches.length : 1);
  // Mandatory CCSS K-5 math terms should not inflate FK prose grade past target.
  if (CCSS_MATH_VOCAB_2_SYLLABLE.test(clean)) {
    return Math.min(2, rawCount);
  }
  return rawCount;
}

const LIST_SUBORDINATORS_SRC = 'because|although|since|while|when|if|unless|whereas|so|then';
const LIST_PRONOUNS_SRC = 'i|you|he|she|we|they|it|who|which|that';
const LIST_ADVERBS_SRC = 'first|next|finally|also|still|often|always|never';
const LIST_VERBS_SRC =
  'is|are|was|were|be|has|have|had|do|does|did|can|will|read|reads|check|checks|write|writes|solve|solves|eat|eats|buy|buys|bake|bakes|sell|sells|find|finds|add|adds|subtract|subtracts|multiply|multiplies|divide|divides|count|counts|look|looks|draw|draws|plot|plots|place|places|share|shares|pack|packs|get|gets|put|puts|go|goes|make|makes|show|shows|run|runs|walk|walks|smile|smiles|wave|waves|laugh|laughs|open|opens|sharpen|sharpens|raise|raises|arrive|arrives|tap|taps|skip|skips|circle|circles|shade|shades|trace|traces|mark|marks|label|labels|jump|jumps|hop|hops|clap|claps|list|lists|sort|sorts|group|groups|compare|compares|fold|folds|cut|cuts|split|splits|match|matches|build|builds|measure|measures|round|rounds|estimate|estimates|join|joins|pick|picks|choose|chooses|use|uses|move|moves|step|steps|start|starts|keep|keeps|hold|holds|fill|fills|color|colors';

const LIST_FORBIDDEN_WORD_BOUNDARY = new RegExp(
  `\\b(?:${LIST_SUBORDINATORS_SRC}|${LIST_PRONOUNS_SRC}|${LIST_ADVERBS_SRC}|${LIST_VERBS_SRC})\\b`,
  'i'
);
const LIST_CONJ_BOUNDARY = /\b(?:and|or)\b/i;
const RULE_PAREN_FINITE_VERBS_SRC = 'is|are|was|were|be|has|have|had|do|does|did|can|will';
const RULE_PAREN_CLAUSE_BOUNDARY = new RegExp(
  `\\b(?:${LIST_SUBORDINATORS_SRC}|${RULE_PAREN_FINITE_VERBS_SRC})\\b`,
  'i'
);
const LIST_CHARACTER_FIRST_WORD_REGEX = new RegExp(`^(?:${CHARACTER_NAMES.join('|')})$`);

function maskCompactRuleSemicolons(text: string): string {
  return text.replace(/\(([^()]{1,80})\)/g, (full, inner: string) => {
    if (!inner.includes(';')) return full;
    if (RULE_PAREN_CLAUSE_BOUNDARY.test(inner)) {
      return full;
    }
    return `(${inner.replace(/;/g, '_RULE_SEMI_')})`;
  });
}

function isValidShortListItem(rawItem: string): boolean {
  let trimmed = rawItem.trim();
  if (!trimmed || /[;—]/.test(trimmed)) return false;

  let parenContent = '';
  const parenMatch = /\s*\(([^()]{1,20})\)$/.exec(trimmed);
  if (parenMatch) {
    parenContent = parenMatch[1].trim();
    trimmed = trimmed.slice(0, parenMatch.index).trim();
  } else {
    const colonMatch = /:\s*\d+(?:\.\d+)?$/.exec(trimmed);
    if (colonMatch) {
      trimmed = trimmed.slice(0, colonMatch.index).trim();
    }
  }

  if (!trimmed || /[:()]/.test(trimmed)) return false;

  const tokens = trimmed.split(/\s+/).filter(Boolean);
  if (tokens.length === 0 || tokens.length > 3) return false;
  if (!tokens.some((t) => /[a-zA-Z0-9]/.test(t))) return false;

  // Reject 2+ word clauses starting with a character name (e.g. "Maya runs", "Owen jumps")
  // while allowing 1-word name lists ("Maya, Owen, and Liam").
  if (tokens.length >= 2 && LIST_CHARACTER_FIRST_WORD_REGEX.test(tokens[0])) {
    return false;
  }

  // Reject imperative "<word> <bare number>" items (e.g. "Tap 4", "circle 12") while keeping
  // labeled colon-counts ("Apples: 7") which had ": 7" stripped above.
  if (
    tokens.length === 2 &&
    /^[a-zA-Z]+$/.test(tokens[0]) &&
    /^[+-]?\d+(?:\.\d+)?$/.test(tokens[1])
  ) {
    return false;
  }

  const proseTokens = tokens.filter((t) => /[a-zA-Z]/.test(t));
  if (proseTokens.length > 2) return false;

  if (
    LIST_FORBIDDEN_WORD_BOUNDARY.test(trimmed) ||
    LIST_CONJ_BOUNDARY.test(trimmed) ||
    (parenContent.length > 0 &&
      (LIST_FORBIDDEN_WORD_BOUNDARY.test(parenContent) || LIST_CONJ_BOUNDARY.test(parenContent)))
  ) {
    return false;
  }

  return true;
}

function hasValidTrailingListItem(text: string): boolean {
  let core = text.trim();
  let suffix = '';
  const parenMatch = /\s*\(([^()]{1,20})\)$/.exec(core);
  if (parenMatch) {
    suffix = parenMatch[0];
    core = core.slice(0, parenMatch.index).trim();
  } else {
    const colonMatch = /:\s*\d+(?:\.\d+)?$/.exec(core);
    if (colonMatch) {
      suffix = colonMatch[0];
      core = core.slice(0, colonMatch.index).trim();
    }
  }
  if (!core) return false;

  const words = core.split(/\s+/).filter(Boolean);
  for (const take of [2, 1]) {
    if (words.length >= take) {
      const candidateHead = words
        .slice(words.length - take)
        .join(' ')
        .replace(/^\(/, '')
        .trim();
      if (candidateHead && isValidShortListItem(`${candidateHead}${suffix}`)) {
        return true;
      }
    }
  }
  return false;
}

function hasValidFirstListChunk(rawChunk: string): boolean {
  const trimmed = rawChunk.trim();
  if (!trimmed) return false;
  if (isValidShortListItem(trimmed)) return true;

  const lastColon = trimmed.lastIndexOf(':');
  if (lastColon >= 0) {
    const afterColon = trimmed.slice(lastColon + 1).trim();
    if (afterColon && !/^\d+(?:\.\d+)?(?:\s*\([^)]{1,20}\))?$/.test(afterColon)) {
      const cleanAfter = afterColon.replace(/^\(/, '').trim();
      if (isValidShortListItem(cleanAfter)) return true;
      return hasValidTrailingListItem(cleanAfter);
    }
  }

  return hasValidTrailingListItem(trimmed);
}

function isValidFinalListChunk(rawChunk: string): boolean {
  if (!/^\s*(?:and|or)\s+/i.test(rawChunk)) return false;
  let afterConj = rawChunk.replace(/^\s*(?:and|or)\s+/i, '').trim();
  const openCount = (afterConj.match(/\(/g) ?? []).length;
  const closeCount = (afterConj.match(/\)/g) ?? []).length;
  if (closeCount > openCount && afterConj.endsWith(')')) {
    afterConj = afterConj.slice(0, -1).trim();
  }
  if (!afterConj) return false;
  if (isValidShortListItem(afterConj)) return true;

  const prepMatch =
    /^(.+?)\s+((?:in|on|at|to|from|for|with|into|onto|by|of)\b[\s\S]*)$/i.exec(afterConj);
  if (prepMatch) {
    const headItem = prepMatch[1].trim();
    const tailPhrase = prepMatch[2].trim();
    if (
      isValidShortListItem(headItem) &&
      !LIST_FORBIDDEN_WORD_BOUNDARY.test(tailPhrase) &&
      !LIST_CONJ_BOUNDARY.test(tailPhrase)
    ) {
      return true;
    }
  }

  return false;
}

function maskShortInlineLists(text: string): string {
  const chunks = text.split(',');
  if (chunks.length < 3) return text;
  const maskCommaAfter = new Array<boolean>(chunks.length - 1).fill(false);

  let i = 0;
  while (i <= chunks.length - 3) {
    if (!hasValidFirstListChunk(chunks[i])) {
      i += 1;
      continue;
    }
    let matchedEnd = -1;
    for (let k = i + 1; k < chunks.length; k += 1) {
      if (/^\s*(?:and|or)\s+/i.test(chunks[k])) {
        if (k - i >= 2 && isValidFinalListChunk(chunks[k])) {
          matchedEnd = k;
        }
        break;
      }
      if (!isValidShortListItem(chunks[k])) {
        break;
      }
    }
    if (matchedEnd !== -1) {
      for (let m = i; m < matchedEnd; m += 1) {
        maskCommaAfter[m] = true;
      }
      i = matchedEnd + 1;
    } else {
      i += 1;
    }
  }

  let out = chunks[0];
  for (let c = 0; c < chunks.length - 1; c += 1) {
    out += (maskCommaAfter[c] ? '_LISTCOMMA_' : ',') + chunks[c + 1];
  }
  return out;
}

function computeReadingMetrics(englishPrompt: string, bodyPrompt: string): {
  wordCount: number;
  proseWordCount: number;
  sentenceCount: number;
  maxSentenceWords: number;
  fleschKincaid: number;
  clausesPerSentence: number;
  genuineQuestionCount: number;
} {
  const rawTokens = englishPrompt
    .trim()
    .split(/\s+/)
    .filter((t) => /[a-zA-Z0-9]/.test(t));
  const wordCount = rawTokens.length;

  // Protect decimal numbers (e.g. 4.67) and ellipsis before sentence splitting
  const sentenceSafe = englishPrompt
    .replace(/(\d)\.(\d)/g, '$1_DOT_$2')
    .replace(/\.\.\./g, ' ');
  const sentences = sentenceSafe
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && /[a-zA-Z0-9]/.test(s));

  const sentenceCount = Math.max(1, sentences.length);
  let maxSentenceWords = 0;
  let totalClauseMarkers = 0;
  for (const s of sentences) {
    const sWords = s.split(/\s+/).filter((t) => /[a-zA-Z0-9]/.test(t)).length;
    if (sWords > maxSentenceWords) maxSentenceWords = sWords;
    // Mask numeric/unit/fraction/option/rule-spec commas & short inline lists before counting prose clauses
    const maskedNumericAndLabels = maskCompactRuleSemicolons(s)
      .replace(/(\d),\s*(\d)/g, '$1_NUMCOMMA_$2')
      .replace(/(\d),\s*(\d)/g, '$1_NUMCOMMA_$2')
      .replace(/\)\s*,\s*(?=\(|___\b|\?)/g, ')_PAIRCOMMA_ ')
      .replace(
        /(\d+[a-zA-Z]?)\s*,\s*(?=(?:(?:and|or)\s+)?(?:[+-]?\d+[a-zA-Z]?|___\b|\?))/g,
        '$1_LISTCOMMA_ '
      )
      .replace(
        /(\d+[a-zA-Z]?)\s*,\s*(?=(?:(?:and|or)\s+)?(?:[+-]?\d+[a-zA-Z]?|___\b|\?))/g,
        '$1_LISTCOMMA_ '
      )
      .replace(/(\d+\/\d+)\s*,\s*(?=(?:(?:and|or)\s+)?(?:\d|___\b|\?))/g, '$1_LISTCOMMA_ ')
      .replace(/(\d+\/\d+)\s*,\s*(?=(?:(?:and|or)\s+)?(?:\d|___\b|\?))/g, '$1_LISTCOMMA_ ')
      .replace(/\b([A-Z])\s*,\s*(?=(?:(?:and|or)\s+)?[A-Z]\b)/g, '$1_LISTCOMMA_ ')
      .replace(/\b([A-Z])\s*,\s*(?=(?:(?:and|or)\s+)?[A-Z]\b)/g, '$1_LISTCOMMA_ ');
    const maskedForClauses = maskShortInlineLists(maskedNumericAndLabels);
    const commaCount = (maskedForClauses.match(/[,;—]/g) ?? []).length;
    const subCount = (s.match(/\b(?:because|although|since|while|when|if|unless|whereas)\b/gi) ?? [])
      .length;
    totalClauseMarkers += 1 + commaCount + subCount;
  }
  const clausesPerSentence = Number((totalClauseMarkers / sentenceCount).toFixed(2));

  // Math-aware prose extraction for syllables & Flesch-Kincaid
  const proseClean = englishPrompt
    .replace(/\d[\d,./:-]*/g, ' ')
    .replace(/[+\-\u2212×÷=<>°%$?]/g, ' ')
    .replace(/_{2,}/g, ' ');
  const proseWords = proseClean
    .split(/\s+/)
    .map((t) => t.replace(/[^a-zA-Z'-]/g, ''))
    .filter((t) => /[a-zA-Z]/.test(t));

  const proseWordCount = proseWords.length;
  let fleschKincaid = 0;
  if (proseWordCount > 0) {
    const totalSyllables = proseWords.reduce((sum, w) => sum + countSyllables(w), 0);
    const fk = 0.39 * (proseWordCount / sentenceCount) + 11.8 * (totalSyllables / proseWordCount) - 15.59;
    fleschKincaid = Number(Math.max(0, fk).toFixed(2));
  }

  // Genuine question count on routine-stripped body
  const qCleaned = bodyPrompt
    .replace(/\([^)]*\?[^)]*\)/g, ' ')
    .replace(/(?:[+\-\u2212×÷=<>]|^|\s)\?(?:\s|[+\-\u2212×÷=<>.,)]|$)/g, ' ');
  const qMatches = qCleaned.match(/[a-zA-Z0-9"')]\?/g) ?? [];
  const genuineQuestionCount = qMatches.length;

  return {
    wordCount,
    proseWordCount,
    sentenceCount,
    maxSentenceWords,
    fleschKincaid,
    clausesPerSentence,
    genuineQuestionCount,
  };
}

function normalizeForComparison(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s./-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractContentTokens(text: string): string[] {
  return normalizeForComparison(text)
    .split(/\s+/)
    .filter((t) => t.length > 0 && !STOPWORDS.has(t));
}

function computeHintOverlap(promptEnglish: string, hintText: string): {
  hintWordCount: number;
  hintOverlapRatio: number;
  newNonNumericWords: number;
} {
  const hintTokensRaw = hintText.trim().split(/\s+/).filter(Boolean);
  const hintWordCount = hintTokensRaw.length;
  if (hintWordCount === 0) {
    return { hintWordCount: 0, hintOverlapRatio: 0, newNonNumericWords: 0 };
  }

  const promptContent = new Set(extractContentTokens(promptEnglish));
  const hintContent = extractContentTokens(hintText);
  if (hintContent.length === 0) {
    return { hintWordCount, hintOverlapRatio: 0, newNonNumericWords: 0 };
  }

  let shared = 0;
  let newNonNumericWords = 0;
  for (const tok of hintContent) {
    if (promptContent.has(tok)) {
      shared += 1;
    } else if (/[a-z]/.test(tok)) {
      newNonNumericWords += 1;
    }
  }
  const hintOverlapRatio = Number((shared / hintContent.length).toFixed(2));
  return { hintWordCount, hintOverlapRatio, newNonNumericWords };
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasStandaloneNormalizedToken(normText: string, normToken: string): boolean {
  if (!normText || !normToken) return false;
  const escaped = escapeRegExp(normToken);
  const re = new RegExp(`(?:^|\\s)${escaped}(?=$|\\s)`, 'i');
  return re.test(normText);
}

const UNIT_EQUIVALENCE_REGEX =
  /\b\d[\d.,]*\s+(?:minutes?|mins?|seconds?|secs?|hours?|hrs?|days?|inches?|in|feet|ft|yards?|yd|centimeters?|cm|millimeters?|mm|meters?|m|kilometers?|km|grams?|g|kilograms?|kg|milliliters?|ml|liters?|l|ounces?|oz|pounds?|lb|cups?|pints?|quarts?|gallons?|ones?|tens?|hundreds?|tenths?|hundredths?|thousandths?)\s*=\s*\d[\d.,]*\s+(?:minutes?|mins?|seconds?|secs?|hours?|hrs?|days?|inches?|in|feet|ft|yards?|yd|centimeters?|cm|millimeters?|mm|meters?|m|kilometers?|km|grams?|g|kilograms?|kg|milliliters?|ml|liters?|l|ounces?|oz|pounds?|lb|cups?|pints?|quarts?|gallons?|ones?|tens?|hundreds?|tenths?|hundredths?|thousandths?)\b/gi;

function hasLiteralToken(text: string, token: string): boolean {
  if (!text || !token) return false;
  const escaped = escapeRegExp(token);
  const re = new RegExp(`(?:^|[\\s(\\[\\"'\\u2018\\u201C])${escaped}(?=$|[\\s.,!?;:)\\]\\"'\\u2019\\u201D])`, 'i');
  return re.test(text);
}

function isAnswerLeakingHint(
  englishPrompt: string,
  hintTrimmed: string,
  expectedDisplay: string | undefined,
  choices?: readonly string[]
): boolean {
  if (!expectedDisplay) return false;
  const expectedRaw = expectedDisplay.trim();
  if (!expectedRaw) return false;

  const hasColon = expectedRaw.includes(':');
  const normPrompt = normalizeForComparison(englishPrompt);
  const normHint = normalizeForComparison(hintTrimmed);
  const normExpected = normalizeForComparison(expectedRaw);
  if (!normExpected || !normHint) return false;

  if (hasColon) {
    if (hasLiteralToken(englishPrompt, expectedRaw)) {
      return false;
    }
  } else if (hasStandaloneNormalizedToken(normPrompt, normExpected)) {
    return false;
  }

  const escapedRaw = escapeRegExp(expectedRaw);
  const escapedNorm = escapeRegExp(normExpected);
  const explicitRawRegex = new RegExp(
    `\\b(?:answer|equals|result|total|quotient|product|sum|difference)\\s*(?:is|=|:)\\s*${escapedRaw}(?=$|[\\s.,!?;:)])`,
    'i'
  );
  if (explicitRawRegex.test(hintTrimmed)) {
    return true;
  }

  if (!hasColon) {
    const explicitNormRegex = new RegExp(
      `\\b(?:answer|equals|result|total|quotient|product|sum|difference)\\s*(?:is|=|:)\\s*${escapedNorm}(?=$|\\s)`,
      'i'
    );
    if (explicitNormRegex.test(normHint)) {
      return true;
    }
  }

  const isChoiceOption = Boolean(
    choices && choices.some((c) => normalizeForComparison(c) === normExpected)
  );
  if (!isChoiceOption) {
    if (hasColon) {
      if (hasLiteralToken(hintTrimmed, expectedRaw)) {
        return true;
      }
    } else if (normExpected.length >= 2) {
      const hintWithoutUnitFact = hintTrimmed.replace(UNIT_EQUIVALENCE_REGEX, ' ');
      const normHintWithoutUnitFact = normalizeForComparison(hintWithoutUnitFact);
      if (hasStandaloneNormalizedToken(normHintWithoutUnitFact, normExpected)) {
        return true;
      }
    }
  }

  return false;
}

const SILENT_H_EXCEPTIONS = /^(?:hour\w*|honest\w*|honor\w*|heir\w*)$/i;

const PLURAL_SUBJECT_IS_REGEX =
  /\b(?:[2-9]|[1-9]\d+)\s+(?:(?:red|blue|amber|rose|green|yellow|purple|orange|small|large|big|little|equal|flat|unit|extra)\s+)?(?:counters|blocks|apples|pears|ducks|frogs|birds|cubes|tiles|cards|books|stickers|marbles|beads|coins|dots|groups|rows|layers|parts|pieces|sides|corners|angles|items)\s+is\b(?!\s+(?:the true|accurate|longer|shorter|heavier|lighter|more \(|less \(|\d+ times|each))/i;

const SINGULAR_ONE_PLURAL_VERB_REGEX =
  /\b(?<![.+\u2212\d/:-])1\s+(?:counter|block|apple|pear|duck|frog|bird|cube|tile|card|book|sticker|marble|bead|coin|dot|group|row|layer|part|piece|side|corner|angle|item)\s+(?:are|were|have|go|jump|land)\b/i;

const PLURAL_COUNT_SINGULAR_NOUN_REGEX =
  /(?<!×\s|by\s|\/\s|\/|=\s|\d\.)\b(?:[2-9]|[1-9]\d+)\s+(?:apple|pear|duck|frog|bird|counter|block|sticker|marble|crayon|pencil|book|cookie|cupcake|muffin|penny|nickel|dime|quarter|inch|foot|yard|mile|meter|centimeter|millimeter|kilometer|gram|kilogram|liter|milliliter|hour|minute|layer|corner|angle)\b(?![\s-]*(?:long|wide|tall|high|deep|thick|heavy|bar|frame|grid|stick|strip|rod|flat|cube|unit|tile|pack|bag|box|tray|chart|line|scale|ruler|clock|coin|side|by|×|per|inch|foot|meter|cm|mm|km|lb|oz|cup|quart|pint|gallon|turn|mark|hop|jump|step|circle|circles|slice|slices|piece|pieces|card|cards|book|books|ribbon|board|rope|string|square|squares|part|parts|equal|space|spaces|fossil|model|cut))/i;

function hasConsonantAnSlip(english: string): string | undefined {
  const regex = /\b(an)\s+([bcdfghjklmnpqrstvwxyz][a-z]{1,})\b/gi;
  for (const m of english.matchAll(regex)) {
    const nextWord = m[2];
    if (SILENT_H_EXCEPTIONS.test(nextWord)) continue;
    // Skip vowel-sound hyphenated letters like "an L-shaped", "an x-axis", "an s-curve"
    const afterIdx = (m.index ?? 0) + m[0].length;
    if (nextWord.length === 1 && english[afterIdx] === '-') continue;
    return `${m[1]} ${nextWord}`;
  }
  const numRegex = /\b(an)\s+(?!8|11(?![0-9])|18(?![0-9]))(\d+)\b/gi;
  for (const m of english.matchAll(numRegex)) {
    return `${m[1]} ${m[2]}`;
  }
  return undefined;
}

function hasVowelArticleSlip(english: string): string | undefined {
  // Check lowercase `a <vowel-word>` or sentence-initial `A <vowel-word>` while skipping `Bus A arrives`
  const regex = /(?:^|(?<=\s)|(?<=[.!?]\s))[aA]\s+([a-zA-Z]{2,})/g;
  for (const m of english.matchAll(regex)) {
    const rawArticle = m[0].slice(0, 1);
    const nextWord = m[1];
    // Only flag lowercase 'a' or sentence-start 'A'
    if (rawArticle === 'A') {
      const prefixBefore = english.slice(0, m.index ?? 0).trimEnd();
      if (prefixBefore.length > 0 && !/[.!?]$/.test(prefixBefore)) {
        continue;
      }
    }
    if (/^[aeiou]/i.test(nextWord) && !VOWEL_CONSONANT_EXCEPTIONS.test(nextWord)) {
      return `${rawArticle} ${nextWord}`;
    }
  }
  // Check lowercase `a <vowel-sound number>` (8, 80, 800, 11, 18) and sentence-initial `A 8-cube...`
  const numRegex = /(?:^|(?<=\s)|(?<=[.!?]\s))[aA]\s+((?:8\d*|11(?![0-9])|18(?![0-9]))(?:°|[.,]\d+)?)/g;
  for (const m of english.matchAll(numRegex)) {
    const rawArticle = m[0].slice(0, 1);
    const nextNum = m[1];
    if (rawArticle === 'A') {
      const prefixBefore = english.slice(0, m.index ?? 0).trimEnd();
      if (prefixBefore.length > 0 && !/[.!?]$/.test(prefixBefore)) {
        continue;
      }
      // Skip bare option labels like "A 8" when not modifying a hyphenated or multiplied phrase
      const afterIdx = (m.index ?? 0) + m[0].length;
      if (!/^(?:[-–×x]|\s+(?:[a-zA-Z]+|×|x|by\b))/.test(english.slice(afterIdx))) {
        continue;
      }
    }
    return `${rawArticle} ${nextNum}`;
  }
  return undefined;
}

function hasAmbiguousDirectionalWording(english: string): string | undefined {
  const cleaned = english
    .replace(/\bleft\s+over\b/gi, ' ')
    .replace(
      /\b(?:is|are|was|were|blocks?|apples?|cookies?|stickers?|marbles?|counters?|ducks?|frogs?|birds?|slices?|pieces?|cents?|dollars?|items?|units?|beads?|books?|pencils?|cups?|pages?|miles?|meters?|feet|inches|minutes?|hours?|how many[^?.!]{0,25})\s+left\b/gi,
      ' '
    )
    .replace(/\b(?:is|are|was|were|be)\s+(?:[A-Z][a-z]+|he|she|they|it)\s+right\b/gi, ' ')
    .replace(/\b(?:cannot|can['’]t|not|is|isn['’]t|are|aren['’]t)\s+(?:be\s+)?right\b/gi, ' ')
    .replace(/\ba\s+right\s*\(/gi, ' ')
    .replace(/\b(?:left|right)\s+(?:rect|rectangle|part|side|pan)\b/gi, ' ')
    .replace(/\b(?:expressions?|coins?|table|cards?|items?|picture|graph|chart|model|figure|diagram|crayon|shape|shapes|numbers?|bars?)\s+(?:shown\s+)?(?:below|above)\b/gi, ' ')
    .replace(/\bright\s+(?:angles?|triangles?|value|answer|scale|way|choice|total|number)\b/gi, ' ')
    .replace(/\bwhich\s+one\s+(?:doesn['’]t|does\s+not)\s+belong\b/gi, ' ');

  if (/\bmove it\b/i.test(cleaned)) {
    return 'Vague "move it" direction without object or spatial anchor';
  }

  const dirMatch = /\b(left|right|above|below|beside)\b/i.exec(cleaned);
  if (dirMatch) {
    const anchorRegex =
      /\b(?:axis|x-axis|y-axis|grid|chart|line|number line|row|column|from|than|of|decimal|places?|digits?|tenths|hundredths|thousandths|clock|hand|side|corner|top|bottom|edge|end|box|card|number|model|ten|hundred|one|balance|scale|pan|protractor|ray|angle|stick|bar|origin|start at|hop|jump|point|arrow|cube|ruler|mL|cm|mm|km|in\.?|bench|cloud|table|mat|tray|frame)\b/i;
    if (!anchorRegex.test(cleaned)) {
      return `Directional word "${dirMatch[1]}" lacks a spatial anchor`;
    }
  }

  return undefined;
}

function hasStackedParentheticals(english: string): boolean {
  if (/\([^()]*\([^)]*\)/.test(english)) {
    return true;
  }
  const parens = english.match(/\([^)]*\)/g) ?? [];
  let proseParenCount = 0;
  for (const p of parens) {
    const proseWords = p.match(/\b[a-zA-Z]+\b/g) ?? [];
    if (proseWords.length >= 3) {
      proseParenCount += 1;
    }
  }
  return proseParenCount >= 2;
}

export function evaluateQuestionCraftItem(
  item: QuestionCraftInputItem,
  varietyPenalty?: { hardDefect?: QuestionCraftFinding; warnings?: QuestionCraftFinding[] }
): QuestionCraftItemResult {
  const { english, spanish } = splitBilingualPrompt(item.prompt);
  const bodyPrompt = stripRoutinePrefixes(english);
  const effectiveIsOpenRoutine =
    item.isOpenRoutine === true || OPEN_ROUTINE_DETECT_REGEX.test(item.prompt);

  const baseMetrics = computeReadingMetrics(english, bodyPrompt);
  const hintRaw = item.hint ?? '';
  const hintTrimmed = hintRaw.trim();
  const { hintWordCount, hintOverlapRatio, newNonNumericWords } = computeHintOverlap(
    english,
    hintTrimmed
  );

  const hardDefects: QuestionCraftFinding[] = [];
  const warnings: QuestionCraftFinding[] = [];

  // 1. Reading Load (0..30)
  let readingScore = 30;
  const baseBounds = getGradeBounds(item.grade);
  const bounds: GradeReadingBounds = item.allowRichCardBuffer
    ? {
        ...baseBounds,
        targetMaxWords: baseBounds.targetMaxWords + 20,
        hardMaxWords: baseBounds.hardMaxWords + 15,
      }
    : baseBounds;

  if (baseMetrics.wordCount > bounds.hardMaxWords) {
    readingScore = 0;
    hardDefects.push({
      rule: 'extreme-grade-overload',
      severity: 'fail',
      axis: 'reading',
      deduction: 30,
      message: `${formatGradeDisplay(item.grade)} prompt has ${baseMetrics.wordCount} words (hard max ${bounds.hardMaxWords}).`,
    });
  } else {
    if (baseMetrics.wordCount > bounds.targetMaxWords) {
      const ded = Math.min(12, Math.ceil((baseMetrics.wordCount - bounds.targetMaxWords) / 2));
      readingScore -= ded;
      warnings.push({
        rule: 'word-count-above-grade-target',
        severity: 'warn',
        axis: 'reading',
        deduction: ded,
        message: `${baseMetrics.wordCount} words exceeds ${formatGradeDisplay(item.grade)} target (${bounds.targetMaxWords}).`,
      });
    }
    if (baseMetrics.maxSentenceWords > bounds.targetMaxSentWords) {
      const ded = Math.min(
        8,
        Math.ceil((baseMetrics.maxSentenceWords - bounds.targetMaxSentWords) / 2)
      );
      readingScore -= ded;
      warnings.push({
        rule: 'long-sentence-for-grade',
        severity: 'warn',
        axis: 'reading',
        deduction: ded,
        message: `Longest sentence has ${baseMetrics.maxSentenceWords} words (target max ${bounds.targetMaxSentWords}).`,
      });
    }
    if (baseMetrics.proseWordCount >= 8 && baseMetrics.fleschKincaid > bounds.targetMaxFk) {
      const ded = Math.min(
        8,
        Math.ceil((baseMetrics.fleschKincaid - bounds.targetMaxFk) * 3)
      );
      readingScore -= ded;
      warnings.push({
        rule: 'reading-level-above-grade',
        severity: 'warn',
        axis: 'reading',
        deduction: ded,
        message: `Flesch-Kincaid grade ${baseMetrics.fleschKincaid} exceeds ${formatGradeDisplay(item.grade)} target (${bounds.targetMaxFk}).`,
      });
    }
    if (baseMetrics.clausesPerSentence > bounds.maxClausesPerSent) {
      readingScore -= 4;
      warnings.push({
        rule: 'dense-clause-structure',
        severity: 'warn',
        axis: 'reading',
        deduction: 4,
        message: `Average ${baseMetrics.clausesPerSentence} clauses/sentence exceeds target (${bounds.maxClausesPerSent}).`,
      });
    }
  }
  readingScore = Math.max(0, Math.min(30, readingScore));

  // 2. Natural Phrasing & Template Craft (0..30)
  let phrasingScore = 30;
  let phrasingHardFail = false;

  const isEmpty = english.length < 3;
  const hasBrokenEnglish = BROKEN_INTERPOLATION_REGEX.test(english);
  const hasBrokenSpanish =
    spanish !== undefined && (spanish.length === 0 || BROKEN_INTERPOLATION_REGEX.test(spanish));

  if (isEmpty || hasBrokenEnglish || hasBrokenSpanish) {
    phrasingHardFail = true;
    hardDefects.push({
      rule: 'broken-interpolation-or-empty',
      severity: 'fail',
      axis: 'phrasing',
      deduction: 30,
      message: isEmpty
        ? 'Prompt text is empty or shorter than 3 characters.'
        : 'Prompt contains unresolved interpolation or placeholder marker (undefined/NaN/TODO).',
    });
  }

  const spMatch =
    SINGULAR_PLURAL_NOUNS_REGEX.exec(english) ??
    SINGULAR_PLURAL_UNITS_REGEX.exec(english) ??
    PLACEHOLDER_PLURAL_REGEX.exec(english);
  if (spMatch && !/\b1\s+land\s+mark\b/i.test(spMatch[0])) {
    phrasingHardFail = true;
    hardDefects.push({
      rule: 'broken-singular-plural-agreement',
      severity: 'fail',
      axis: 'phrasing',
      deduction: 30,
      message: `Broken singular/plural agreement: "${spMatch[0]}".`,
    });
  }

  if (baseMetrics.genuineQuestionCount >= 2 && item.singleBlank === true && !effectiveIsOpenRoutine) {
    phrasingHardFail = true;
    hardDefects.push({
      rule: 'multi-question-single-blank',
      severity: 'fail',
      axis: 'phrasing',
      deduction: 30,
      message: `Prompt asks ${baseMetrics.genuineQuestionCount} distinct questions for a single answer blank.`,
    });
  }

  const verbSlipMatch = /\b(?:is|are)\s+(?:holds|weighs|measures|makes|equals|contains|shows|needs|wants|uses|gets|has)\b/i.exec(
    english
  );
  const articleSlip = hasVowelArticleSlip(english);
  const consonantAnSlip = hasConsonantAnSlip(english);
  const dupWordMatch = /\b(the|a|an|and|or|in|on|to|of|for|with|is|are)\s+\1\b/i.exec(english);
  const pluralSubjIsMatch =
    /\bhalf of \d+ parts is\b/i.test(english) ? null : PLURAL_SUBJECT_IS_REGEX.exec(english);
  const singularPluralVerbMatch = SINGULAR_ONE_PLURAL_VERB_REGEX.exec(english);
  const pluralSingularNounMatch = PLURAL_COUNT_SINGULAR_NOUN_REGEX.exec(english);

  if (
    verbSlipMatch ||
    articleSlip ||
    consonantAnSlip ||
    dupWordMatch ||
    pluralSubjIsMatch ||
    singularPluralVerbMatch ||
    pluralSingularNounMatch
  ) {
    phrasingHardFail = true;
    const slipDetail = verbSlipMatch
      ? `"${verbSlipMatch[0]}"`
      : articleSlip
        ? `"${articleSlip}"`
        : consonantAnSlip
          ? `"${consonantAnSlip}"`
          : pluralSubjIsMatch
            ? `"${pluralSubjIsMatch[0]}"`
            : singularPluralVerbMatch
              ? `"${singularPluralVerbMatch[0]}"`
              : pluralSingularNounMatch
                ? `"${pluralSingularNounMatch[0]}"`
                : `"${dupWordMatch?.[0]}"`;
    hardDefects.push({
      rule: 'grammar-article-or-verb-slip',
      severity: 'fail',
      axis: 'phrasing',
      deduction: 30,
      message: `Grammar, article, or verb-agreement defect: ${slipDetail}.`,
    });
  }

  if (phrasingHardFail) {
    phrasingScore = 0;
  } else {
    if (hasStackedParentheticals(english)) {
      phrasingScore -= 8;
      warnings.push({
        rule: 'stacked-parentheticals',
        severity: 'warn',
        axis: 'phrasing',
        deduction: 8,
        message: 'Prompt uses nested or multiple prose parentheticals.',
      });
    }

    const dirIssue = hasAmbiguousDirectionalWording(english);
    if (dirIssue) {
      phrasingScore -= 8;
      warnings.push({
        rule: 'ambiguous-directional-wording',
        severity: 'warn',
        axis: 'phrasing',
        deduction: 8,
        message: dirIssue,
      });
    }

    const isStiffK2 =
      item.grade !== undefined &&
      item.grade <= 2 &&
      /\b(?:compute|evaluate|determine|express)\b/i.test(english);
    const isBareExplain =
      /\bExplain!\s*$/i.test(english) && !/\b(?:why|how|what)\b/i.test(english);
    const isAwkwardNeeded = /\bis needed altogether\b/i.test(english);
    if (isStiffK2 || isBareExplain || isAwkwardNeeded) {
      phrasingScore -= 6;
      warnings.push({
        rule: 'robotic-template-phrasing',
        severity: 'warn',
        axis: 'phrasing',
        deduction: 6,
        message: isStiffK2
          ? 'Formal verb (compute/evaluate/determine/express) is heavy for K–2.'
          : isBareExplain
            ? 'Bare "Explain!" prompt could invite reasoning with "why" or "how".'
            : 'Awkward passive phrasing ("is needed altogether").',
      });
    }

    if (
      baseMetrics.genuineQuestionCount >= 2 &&
      item.singleBlank !== true &&
      !effectiveIsOpenRoutine
    ) {
      phrasingScore -= 10;
      warnings.push({
        rule: 'multi-part-question-density',
        severity: 'warn',
        axis: 'phrasing',
        deduction: 10,
        message: `Card asks ${baseMetrics.genuineQuestionCount} questions; consider splitting into (a)/(b) or separate cards.`,
      });
    }
  }
  phrasingScore = Math.max(0, Math.min(30, phrasingScore));

  // 3. Set Variety & Flow (0..20)
  let varietyScore = 20;
  if (varietyPenalty?.hardDefect) {
    varietyScore = 0;
    hardDefects.push(varietyPenalty.hardDefect);
  } else if (varietyPenalty?.warnings && varietyPenalty.warnings.length > 0) {
    for (const w of varietyPenalty.warnings) {
      varietyScore -= w.deduction;
      warnings.push(w);
    }
  }
  varietyScore = Math.max(0, Math.min(20, varietyScore));

  // 4. Hint Warmth & Scaffolding Quality (0..20)
  let hintScore = 20;
  if (item.hintRole === 'student-hint' && item.hint !== undefined && hintTrimmed.length === 0) {
    hintScore -= 12;
    warnings.push({
      rule: 'empty-student-hint',
      severity: 'warn',
      axis: 'hint',
      deduction: 12,
      message: 'Student hint is blank.',
    });
  } else if (item.hint !== undefined && hintTrimmed.length > 0) {
    const normPrompt = normalizeForComparison(english);
    const normHint = normalizeForComparison(hintTrimmed);
    const isExactEcho = normPrompt.length > 0 && normPrompt === normHint;
    const isContainedEcho =
      normPrompt.length > 0 &&
      normHint.length > 0 &&
      normPrompt.includes(normHint) &&
      hintWordCount >= 4 &&
      hintOverlapRatio >= 0.85 &&
      newNonNumericWords <= 2;
    const hasBrokenHint = BROKEN_INTERPOLATION_REGEX.test(hintTrimmed);

    if (isExactEcho || isContainedEcho || hasBrokenHint) {
      hintScore = 0;
      hardDefects.push({
        rule: 'verbatim-echo-hint',
        severity: 'fail',
        axis: 'hint',
        deduction: 20,
        message: hasBrokenHint
          ? 'Hint contains unresolved interpolation marker (undefined/NaN).'
          : 'Hint repeats the prompt verbatim instead of scaffolding the next step.',
      });
    } else if (
      item.hintRole === 'student-hint' &&
      isAnswerLeakingHint(english, hintTrimmed, item.expectedDisplay, item.choices)
    ) {
      hintScore = 0;
      hardDefects.push({
        rule: 'answer-leaking-hint',
        severity: 'fail',
        axis: 'hint',
        deduction: 20,
        message: `Student hint directly reveals the expected answer ("${item.expectedDisplay?.trim()}").`,
      });
    } else if (item.hintRole === 'student-hint') {
      if (hintWordCount < 5) {
        hintScore -= 10;
        warnings.push({
          rule: 'cryptic-short-hint',
          severity: 'warn',
          axis: 'hint',
          deduction: 10,
          message: `Student hint is only ${hintWordCount} word(s); add supportive guidance.`,
        });
      }
      if (hintWordCount > 30) {
        hintScore -= 6;
        warnings.push({
          rule: 'overlong-hint',
          severity: 'warn',
          axis: 'hint',
          deduction: 6,
          message: `Student hint is ${hintWordCount} words (> 30); trim for quick student reading.`,
        });
      }
      const lacksScaffoldVerb = !SCAFFOLDING_VERBS_REGEX.test(hintTrimmed);
      if (hintOverlapRatio >= 0.65 || lacksScaffoldVerb) {
        hintScore -= 6;
        warnings.push({
          rule: 'cold-or-echo-heavy-hint',
          severity: 'warn',
          axis: 'hint',
          deduction: 6,
          message:
            hintOverlapRatio >= 0.65
              ? `Hint shares ${Math.round(hintOverlapRatio * 100)}% content words with prompt.`
              : 'Hint lacks an encouraging or actionable scaffolding verb.',
        });
      }
    }
  }
  hintScore = Math.max(0, Math.min(20, hintScore));

  const score = Math.max(0, Math.min(100, readingScore + phrasingScore + varietyScore + hintScore));

  return {
    item,
    score,
    subscores: {
      reading: readingScore,
      phrasing: phrasingScore,
      variety: varietyScore,
      hint: hintScore,
    },
    metrics: {
      ...baseMetrics,
      hintWordCount,
      hintOverlapRatio,
    },
    hardDefects,
    warnings,
  };
}

function getThreeWordOpener(englishPrompt: string): string {
  const body = stripRoutinePrefixes(englishPrompt);
  const words = body
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  if (words.length < 3) return '';
  return `${words[0]} ${words[1]} ${words[2]}`;
}

function getLeadingScenarioNoun(englishPrompt: string): string {
  const m = /^(?:A|An|The)\s+([a-z]{3,})\b/i.exec(stripRoutinePrefixes(englishPrompt));
  return m ? m[1].toLowerCase() : '';
}

export function evaluateQuestionCraftSet(
  setItems: readonly QuestionCraftInputItem[]
): Map<string, { hardDefect?: QuestionCraftFinding; warnings: QuestionCraftFinding[] }> {
  const penalties = new Map<
    string,
    { hardDefect?: QuestionCraftFinding; warnings: QuestionCraftFinding[] }
  >();
  if (setItems.length < 2) return penalties;

  const ensureEntry = (id: string) => {
    let entry = penalties.get(id);
    if (!entry) {
      entry = { warnings: [] };
      penalties.set(id, entry);
    }
    return entry;
  };

  // Duplicate prompts inside the same setId (demo-narration excluded)
  const seenPrompts = new Map<string, string[]>();
  for (const item of setItems) {
    if (item.surface === 'demo-narration') continue;
    const { english } = splitBilingualPrompt(item.prompt);
    const norm = english.toLowerCase().replace(/\s+/g, ' ').trim();
    if (!norm) continue;
    const ids = seenPrompts.get(norm) ?? [];
    ids.push(item.id);
    seenPrompts.set(norm, ids);
  }
  for (const ids of seenPrompts.values()) {
    if (ids.length >= 2) {
      for (const id of ids) {
        ensureEntry(id).hardDefect = {
          rule: 'duplicate-set-prompts',
          severity: 'fail',
          axis: 'variety',
          deduction: 20,
          message: `Exact duplicate prompt appears ${ids.length} times in set.`,
        };
      }
    }
  }

  // Question/set surfaces variety checks (skip demo-narration step sequences)
  const isQuestionSet = setItems.some((it) => it.surface !== 'demo-narration');
  if (!isQuestionSet) return penalties;

  // Repetitive set stems (>= 4 items)
  if (setItems.length >= 4) {
    const openers = setItems.map((it) => getThreeWordOpener(splitBilingualPrompt(it.prompt).english));
    const openerCounts = new Map<string, number[]>();
    openers.forEach((op, idx) => {
      if (!op) return;
      const list = openerCounts.get(op) ?? [];
      list.push(idx);
      openerCounts.set(op, list);
    });

    const flaggedIndices = new Set<number>();
    for (const [, indices] of openerCounts.entries()) {
      if (indices.length >= 4 && indices.length / setItems.length >= 0.6) {
        for (const idx of indices) flaggedIndices.add(idx);
      }
    }
    // Check >= 3 consecutive identical openers
    for (let i = 0; i <= openers.length - 3; i++) {
      if (openers[i] && openers[i] === openers[i + 1] && openers[i] === openers[i + 2]) {
        flaggedIndices.add(i);
        flaggedIndices.add(i + 1);
        flaggedIndices.add(i + 2);
      }
    }

    for (const idx of flaggedIndices) {
      const target = setItems[idx];
      const entry = ensureEntry(target.id);
      if (!entry.warnings.some((w) => w.rule === 'repetitive-set-stems')) {
        entry.warnings.push({
          rule: 'repetitive-set-stems',
          severity: 'warn',
          axis: 'variety',
          deduction: 15,
          message: `Repeated 3-word opener ("${openers[idx]}") reduces variety in this set.`,
        });
      }
    }
  }

  // Back-to-back character name or leading scenario noun
  for (let i = 1; i < setItems.length; i++) {
    const prevEnglish = splitBilingualPrompt(setItems[i - 1].prompt).english;
    const currEnglish = splitBilingualPrompt(setItems[i].prompt).english;

    const prevName = CHARACTER_NAME_REGEX.exec(prevEnglish)?.[1];
    const currName = CHARACTER_NAME_REGEX.exec(currEnglish)?.[1];
    if (prevName && currName && prevName.toLowerCase() === currName.toLowerCase()) {
      ensureEntry(setItems[i].id).warnings.push({
        rule: 'back-to-back-name-or-scenario',
        severity: 'warn',
        axis: 'variety',
        deduction: 6,
        message: `Back-to-back character name "${currName}" in consecutive items.`,
      });
      continue;
    }

    const prevNoun = getLeadingScenarioNoun(prevEnglish);
    const currNoun = getLeadingScenarioNoun(currEnglish);
    if (prevNoun && currNoun && prevNoun === currNoun) {
      ensureEntry(setItems[i].id).warnings.push({
        rule: 'back-to-back-name-or-scenario',
        severity: 'warn',
        axis: 'variety',
        deduction: 6,
        message: `Consecutive items both open with "A/The ${currNoun}".`,
      });
    }
  }

  return penalties;
}

export function runQuestionCraftEvaluation(
  items: readonly QuestionCraftInputItem[]
): QuestionCraftAuditReport {
  const bySet = new Map<string, QuestionCraftInputItem[]>();
  for (const item of items) {
    const list = bySet.get(item.setId) ?? [];
    list.push(item);
    bySet.set(item.setId, list);
  }

  const allPenalties = new Map<
    string,
    { hardDefect?: QuestionCraftFinding; warnings: QuestionCraftFinding[] }
  >();
  for (const setItems of bySet.values()) {
    const setPenalties = evaluateQuestionCraftSet(setItems);
    for (const [id, pen] of setPenalties.entries()) {
      allPenalties.set(id, pen);
    }
  }

  const results: QuestionCraftItemResult[] = items.map((item) =>
    evaluateQuestionCraftItem(item, allPenalties.get(item.id))
  );

  // Deterministic sort: hard defects first, then ascending score, then id
  results.sort((a, b) => {
    const aHard = a.hardDefects.length > 0 ? 0 : 1;
    const bHard = b.hardDefects.length > 0 ? 0 : 1;
    if (aHard !== bHard) return aHard - bHard;
    if (a.score !== b.score) return a.score - b.score;
    return a.item.id.localeCompare(b.item.id);
  });

  const bySurface: Record<string, QuestionCraftBucketSummary> = {};
  const byGrade: Record<string, QuestionCraftBucketSummary> = {};
  const surfaceScores = new Map<string, number>();
  const gradeScores = new Map<string, number>();

  let hardDefectCount = 0;
  let warningItemCount = 0;
  let totalScore = 0;

  for (const res of results) {
    totalScore += res.score;
    hardDefectCount += res.hardDefects.length;
    if (res.warnings.length > 0) warningItemCount += 1;

    const surfKey = res.item.surface;
    const surfBucket = bySurface[surfKey] ?? {
      checked: 0,
      avgScore: 0,
      hardDefects: 0,
      warnings: 0,
    };
    surfBucket.checked += 1;
    surfBucket.hardDefects += res.hardDefects.length;
    surfBucket.warnings += res.warnings.length;
    bySurface[surfKey] = surfBucket;
    surfaceScores.set(surfKey, (surfaceScores.get(surfKey) ?? 0) + res.score);

    const gradeKey = formatGradeDisplay(res.item.grade);
    const gradeBucket = byGrade[gradeKey] ?? {
      checked: 0,
      avgScore: 0,
      hardDefects: 0,
      warnings: 0,
    };
    gradeBucket.checked += 1;
    gradeBucket.hardDefects += res.hardDefects.length;
    gradeBucket.warnings += res.warnings.length;
    byGrade[gradeKey] = gradeBucket;
    gradeScores.set(gradeKey, (gradeScores.get(gradeKey) ?? 0) + res.score);
  }

  for (const [k, b] of Object.entries(bySurface)) {
    b.avgScore = b.checked > 0 ? Number(((surfaceScores.get(k) ?? 0) / b.checked).toFixed(1)) : 0;
  }
  for (const [k, b] of Object.entries(byGrade)) {
    b.avgScore = b.checked > 0 ? Number(((gradeScores.get(k) ?? 0) / b.checked).toFixed(1)) : 0;
  }

  const topToPolish = results.filter(
    (r) => r.hardDefects.length > 0 || r.warnings.length > 0 || r.score < 95
  );

  return {
    generatedAt: new Date().toISOString(),
    checkedCount: results.length,
    setCount: bySet.size,
    hardDefectCount,
    warningItemCount,
    averageScore: results.length > 0 ? Number((totalScore / results.length).toFixed(1)) : 100,
    bySurface,
    byGrade,
    items: results,
    topToPolish,
  };
}

function escapeMdCell(text: string): string {
  return text.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
}

export function renderTopQuestionsToPolishMarkdown(
  report: QuestionCraftAuditReport,
  topLimit = 50
): string {
  const lines: string[] = [
    '# Top Questions to Polish — Question Craft Audit',
    '',
    `- **Generated:** ${report.generatedAt}`,
    `- **Total Items Audited:** ${report.checkedCount}`,
    `- **Sets Audited:** ${report.setCount}`,
    `- **Average Craft Score:** ${report.averageScore} / 100`,
    `- **Hard Defects (FAIL):** ${report.hardDefectCount}`,
    `- **Polish Candidates (WARN / < 95):** ${report.topToPolish.length}`,
    '',
    '## Summary by Surface',
    '',
    '| Surface | Checked | Avg Score | Hard Defects | Warnings |',
    '| --- | ---: | ---: | ---: | ---: |',
  ];

  for (const surface of Object.keys(report.bySurface).sort()) {
    const b = report.bySurface[surface];
    lines.push(`| ${surface} | ${b.checked} | ${b.avgScore} | ${b.hardDefects} | ${b.warnings} |`);
  }

  lines.push('', '## Summary by Grade', '', '| Grade | Checked | Avg Score | Hard Defects | Warnings |', '| --- | ---: | ---: | ---: | ---: |');
  const gradeOrder = ['Kindergarten', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Unassigned'];
  const gradeKeys = Object.keys(report.byGrade).sort((a, b) => {
    const ia = gradeOrder.indexOf(a);
    const ib = gradeOrder.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    return a.localeCompare(b);
  });
  for (const gKey of gradeKeys) {
    const b = report.byGrade[gKey];
    lines.push(`| ${gKey} | ${b.checked} | ${b.avgScore} | ${b.hardDefects} | ${b.warnings} |`);
  }

  lines.push('', '## Hard Craft Defects (`FAIL`)', '');
  const hardItems = report.items.filter((r) => r.hardDefects.length > 0);
  if (hardItems.length === 0) {
    lines.push('None (0 hard defects).');
  } else {
    for (const res of hardItems.slice(0, topLimit)) {
      const rules = res.hardDefects.map((d) => `${d.rule}: ${d.message}`).join('; ');
      lines.push(
        `- **${res.item.id}** (${formatGradeDisplay(res.item.grade)} · ${res.item.surface} · ${res.score}/100): ${rules}`
      );
      lines.push(`  - Prompt: ${escapeMdCell(res.item.prompt).slice(0, 220)}`);
      if (res.item.sourcePath) {
        lines.push(`  - Source: \`${res.item.sourcePath}\``);
      }
    }
  }

  lines.push('', `## Top Questions to Polish (Ranked Lowest Score First, Top ${topLimit})`, '');
  const polishSlice = report.topToPolish.slice(0, topLimit);
  if (polishSlice.length === 0) {
    lines.push('All audited items scored >= 95 with 0 warnings.');
  } else {
    lines.push(
      '| Rank | ID | Grade | Surface | Score | Breakdown (R/P/V/H) | Triggered Rules |',
      '| ---: | --- | --- | --- | ---: | --- | --- |'
    );
    polishSlice.forEach((res, idx) => {
      const rules = [...res.hardDefects, ...res.warnings].map((f) => f.rule).join(', ') || 'low-score';
      const sub = `${res.subscores.reading}/${res.subscores.phrasing}/${res.subscores.variety}/${res.subscores.hint}`;
      lines.push(
        `| ${idx + 1} | \`${escapeMdCell(res.item.id)}\` | ${formatGradeDisplay(res.item.grade)} | ${res.item.surface} | ${res.score} | ${sub} | ${escapeMdCell(rules)} |`
      );
    });

    lines.push('', '### Polish Excerpts', '');
    polishSlice.forEach((res, idx) => {
      const findings = [...res.hardDefects, ...res.warnings]
        .map((f) => `[${f.severity.toUpperCase()}] ${f.rule}: ${f.message}`)
        .join(' | ');
      lines.push(
        `${idx + 1}. **\`${res.item.id}\`** (${formatGradeDisplay(res.item.grade)} · ${res.item.surface} · **${res.score}/100**)`
      );
      lines.push(`   - Findings: ${findings}`);
      lines.push(`   - Prompt: ${escapeMdCell(res.item.prompt).slice(0, 260)}`);
      if (res.item.hint) {
        lines.push(`   - Hint: ${escapeMdCell(res.item.hint).slice(0, 200)}`);
      }
    });
  }

  return `${lines.join('\n')}\n`;
}
