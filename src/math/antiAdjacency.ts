export const FEMALE_NAMES = ['Maya', 'Elena', 'Sofia', 'Ava', 'Mia', 'Zoe'] as const;

export const MALE_NAMES = ['Owen', 'Noah', 'Liam', 'Leo', 'Eli', 'Sam', 'Devon'] as const;

export const NEUTRAL_NAMES = ['Jordan'] as const;

export const CHARACTER_NAMES: readonly string[] = [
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

const EXTRA_FEMALE_SOURCE_NAMES = new Set(['priya', 'tessa']);
const EXTRA_MALE_SOURCE_NAMES = new Set(['mateo']);
const ALL_KNOWN_NAMES: readonly string[] = [
  ...CHARACTER_NAMES,
  'Priya',
  'Tessa',
  'Mateo',
];

const CHARACTER_NAME_REGEX = new RegExp(`\\b(${CHARACTER_NAMES.join('|')})\\b`);
const ALL_KNOWN_NAME_REGEX = new RegExp(`\\b(${ALL_KNOWN_NAMES.join('|')})\\b`, 'gi');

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

const FEMALE_NAME_SET = new Set(FEMALE_NAMES.map((n) => n.toLowerCase()));
const MALE_NAME_SET = new Set(MALE_NAMES.map((n) => n.toLowerCase()));

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function splitBilingualEnglish(raw: string): string {
  const match = /(?:\r?\n|\|\s*)ES:\s*([\s\S]*)$/i.exec(raw);
  const withoutEs = match ? raw.slice(0, match.index).trim() : raw.trim();
  return withoutEs
    .replace(/\s*\(Vocab:[^)]*(?:\([^)]*\)[^)]*)*\)\s*/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripRoutinePrefixes(text: string): string {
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

export function extractCharacterName(prompt: string): string | undefined {
  const english = splitBilingualEnglish(prompt);
  return CHARACTER_NAME_REGEX.exec(english)?.[1];
}

export function getLeadingScenarioNoun(prompt: string): string {
  const english = splitBilingualEnglish(prompt);
  const body = stripRoutinePrefixes(english);
  const m = /^(?:A|An|The)\s+([a-z]{3,})\b/i.exec(body);
  return m ? m[1].toLowerCase() : '';
}

function extractAllKnownNames(text: string): Set<string> {
  const found = new Set<string>();
  const matches = text.match(ALL_KNOWN_NAME_REGEX);
  if (matches) {
    for (const name of matches) {
      found.add(name.toLowerCase());
    }
  }
  return found;
}

function getGenderPool(name: string): readonly string[] {
  const lower = name.toLowerCase();
  if (FEMALE_NAME_SET.has(lower) || EXTRA_FEMALE_SOURCE_NAMES.has(lower)) {
    return FEMALE_NAMES;
  }
  if (MALE_NAME_SET.has(lower) || EXTRA_MALE_SOURCE_NAMES.has(lower)) {
    return MALE_NAMES;
  }
  return NEUTRAL_NAMES;
}

function buildReplacementCandidates(
  currName: string,
  prevName: string | undefined,
  nextName: string | undefined,
  currAllNames: Set<string>
): string[] {
  const excluded = new Set<string>([currName.toLowerCase()]);
  if (prevName) excluded.add(prevName.toLowerCase());
  if (nextName) excluded.add(nextName.toLowerCase());
  for (const used of currAllNames) {
    excluded.add(used.toLowerCase());
  }

  const ordered: string[] = [];
  const seen = new Set<string>();
  const pool = getGenderPool(currName);
  const startIdx = pool.findIndex((n) => n.toLowerCase() === currName.toLowerCase());
  const rotateFrom = startIdx >= 0 ? startIdx : 0;

  for (let step = 0; step < pool.length; step++) {
    const candidate = pool[(rotateFrom + step) % pool.length];
    const key = candidate.toLowerCase();
    if (!excluded.has(key) && !seen.has(key)) {
      seen.add(key);
      ordered.push(candidate);
    }
  }

  for (const candidate of CHARACTER_NAMES) {
    const key = candidate.toLowerCase();
    if (!excluded.has(key) && !seen.has(key)) {
      seen.add(key);
      ordered.push(candidate);
    }
  }

  return ordered;
}

export function replaceWordInText(text: string, fromWord: string, toWord: string): string {
  if (!text || !fromWord || fromWord === toWord) return text;
  const re = new RegExp(`\\b${escapeRegExp(fromWord)}\\b`, 'g');
  return text.replace(re, toWord);
}

export function diversifyLeadingArticle(text: string, expectedNoun?: string): string {
  if (!text) return text;

  let offset = 0;
  while (offset < text.length && /\s/.test(text[offset])) {
    offset += 1;
  }

  let changed = true;
  while (changed) {
    changed = false;
    const slice = text.slice(offset);
    const vocabMatch = /^\(Vocab:[^)]*(?:\([^)]*\)[^)]*)*\)\s*/i.exec(slice);
    if (vocabMatch) {
      offset += vocabMatch[0].length;
      changed = true;
      continue;
    }
    for (const pat of ROUTINE_PREFIX_PATTERNS) {
      const m = pat.exec(slice);
      if (m) {
        offset += m[0].length;
        changed = true;
        break;
      }
    }
  }

  const body = text.slice(offset);
  const articleMatch = /^(A|An|The)(\s+)([a-z]{3,})\b/i.exec(body);
  if (!articleMatch) return text;

  const [, article, whitespace, noun] = articleMatch;
  if (expectedNoun && noun.toLowerCase() !== expectedNoun.toLowerCase()) {
    return text;
  }

  const isPluralThe =
    article.toLowerCase() === 'the' &&
    /s$/i.test(noun) &&
    !/(?:ss|us)$/i.test(noun);
  const replacementArticle = isPluralThe ? 'These' : 'This';

  return (
    text.slice(0, offset) +
    replacementArticle +
    whitespace +
    noun +
    body.slice(articleMatch[0].length)
  );
}

interface PromptSignal {
  name: string | undefined;
  noun: string;
}

function getPromptSignal(text: string): PromptSignal {
  return {
    name: extractCharacterName(text),
    noun: getLeadingScenarioNoun(text),
  };
}

function signalsCollide(a: PromptSignal, b: PromptSignal): boolean {
  if (a.name && b.name && a.name.toLowerCase() === b.name.toLowerCase()) {
    return true;
  }
  if (a.noun && b.noun && a.noun === b.noun) {
    return true;
  }
  return false;
}

export interface AntiAdjacencyAdapter<T> {
  getText: (item: T) => string;
  getExtraNamesText?: (item: T) => string;
  renameCharacter: (item: T, fromName: string, toName: string) => T;
  diversifyOpener: (item: T, leadingNoun: string) => T;
  allowReorder?: boolean;
  isAllowed?: (item: T) => boolean;
}

export function ensureAntiAdjacency<T>(
  items: readonly T[],
  adapter: AntiAdjacencyAdapter<T>
): T[] {
  if (items.length <= 1) {
    return [...items];
  }

  // Pass A: Minimal-disruption deterministic reorder when allowed
  let working: T[];
  if (adapter.allowReorder !== false && items.length > 2) {
    const remaining = [...items];
    const ordered: T[] = [remaining.shift()!];

    while (remaining.length > 0) {
      const prevSignal = getPromptSignal(adapter.getText(ordered[ordered.length - 1]));
      let chosenIdx = -1;

      if (remaining.length === 2) {
        const sig0 = getPromptSignal(adapter.getText(remaining[0]));
        const sig1 = getPromptSignal(adapter.getText(remaining[1]));
        const ok0 = !signalsCollide(prevSignal, sig0) && !signalsCollide(sig0, sig1);
        const ok1 = !signalsCollide(prevSignal, sig1) && !signalsCollide(sig1, sig0);
        if (ok0) chosenIdx = 0;
        else if (ok1) chosenIdx = 1;
      }

      if (chosenIdx === -1) {
        chosenIdx = remaining.findIndex(
          (cand) => !signalsCollide(prevSignal, getPromptSignal(adapter.getText(cand)))
        );
      }

      if (chosenIdx === -1) {
        chosenIdx = 0;
      }

      ordered.push(remaining.splice(chosenIdx, 1)[0]);
    }
    working = ordered;
  } else {
    working = [...items];
  }

  // Pass B: Deterministic name rotation + opener diversification
  for (let i = 1; i < working.length; i++) {
    const prevText = adapter.getText(working[i - 1]);
    let currText = adapter.getText(working[i]);
    const nextText = i + 1 < working.length ? adapter.getText(working[i + 1]) : undefined;

    const prevName = extractCharacterName(prevText);
    const currName = extractCharacterName(currText);
    const nextName = nextText !== undefined ? extractCharacterName(nextText) : undefined;

    if (prevName && currName && prevName.toLowerCase() === currName.toLowerCase()) {
      const combinedCurrText = adapter.getExtraNamesText
        ? `${currText}\n${adapter.getExtraNamesText(working[i])}`
        : currText;
      const currAllNames = extractAllKnownNames(combinedCurrText);
      const candidates = buildReplacementCandidates(currName, prevName, nextName, currAllNames);

      for (const candidateName of candidates) {
        const renamed = adapter.renameCharacter(working[i], currName, candidateName);
        if (!adapter.isAllowed || adapter.isAllowed(renamed)) {
          working[i] = renamed;
          currText = adapter.getText(working[i]);
          break;
        }
      }
    }

    const prevNoun = getLeadingScenarioNoun(prevText);
    const currNoun = getLeadingScenarioNoun(currText);
    if (prevNoun && currNoun && prevNoun === currNoun) {
      const diversified = adapter.diversifyOpener(working[i], currNoun);
      if (!adapter.isAllowed || adapter.isAllowed(diversified)) {
        working[i] = diversified;
      }
    }
  }

  return working;
}

export interface WorksheetAntiAdjacencyItem {
  id: number;
  prompt: string;
  stepsSummary: string;
  hint?: string;
  visual?: unknown;
}

function renameVisualStudentName<V>(visual: V, fromName: string, toName: string): V {
  if (
    visual !== null &&
    typeof visual === 'object' &&
    'studentName' in visual &&
    typeof (visual as { studentName?: unknown }).studentName === 'string'
  ) {
    const currentStudentName = (visual as { studentName: string }).studentName;
    const nextStudentName = replaceWordInText(currentStudentName, fromName, toName);
    if (nextStudentName !== currentStudentName) {
      return {
        ...visual,
        studentName: nextStudentName,
      };
    }
  }
  return visual;
}

export function applyWorksheetAntiAdjacency<T extends WorksheetAntiAdjacencyItem>(
  problems: readonly T[]
): T[] {
  return ensureAntiAdjacency(problems, {
    allowReorder: false,
    getText: (item) => item.prompt,
    getExtraNamesText: (item) => {
      const parts = [item.stepsSummary];
      if (item.hint !== undefined) parts.push(item.hint);
      if (
        item.visual !== null &&
        typeof item.visual === 'object' &&
        'studentName' in item.visual &&
        typeof (item.visual as { studentName?: unknown }).studentName === 'string'
      ) {
        parts.push((item.visual as { studentName: string }).studentName);
      }
      return parts.join('\n');
    },
    renameCharacter: (item, fromName, toName) => ({
      ...item,
      prompt: replaceWordInText(item.prompt, fromName, toName),
      stepsSummary: replaceWordInText(item.stepsSummary, fromName, toName),
      ...(item.hint !== undefined
        ? { hint: replaceWordInText(item.hint, fromName, toName) }
        : {}),
      ...(item.visual !== undefined
        ? { visual: renameVisualStudentName(item.visual, fromName, toName) }
        : {}),
    }),
    diversifyOpener: (item, leadingNoun) => ({
      ...item,
      prompt: diversifyLeadingArticle(item.prompt, leadingNoun),
    }),
  });
}
