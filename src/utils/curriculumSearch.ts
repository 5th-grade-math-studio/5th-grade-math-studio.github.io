import type { LucideIcon } from 'lucide-react';
import {
  GRADE_LIST,
  parseGradeId,
  type GradeId,
  type StudioCardDef,
} from '../data/curriculum.ts';

type StudioMode = StudioCardDef['primaryMode'];

export type SearchMatchTier = 'exact-ccss' | 'prefix-ccss' | 'title' | 'skills-unit';

export interface CurriculumSearchItem {
  id: string;
  grade: GradeId;
  gradeLabel: string;
  gradeShortLabel: string;
  gradeBadgeCls: string;
  gradeAccentBorder: string;
  gradeAccentBg: string;
  gradeAccentText: string;
  unitId: string;
  unitNumber: number;
  unitEmoji: string;
  unitTitle: string;
  unitSummary: string;
  exitTicketTopic: string;
  title: string;
  desc: string;
  path: string;
  primaryMode: StudioMode;
  accentBox: string;
  primaryBtn: string;
  icon: LucideIcon;
  standardTag: string;
  standardsFull: string;
  skillsSummary: string;
}

export interface CurriculumSearchMatch extends CurriculumSearchItem {
  tier: SearchMatchTier;
  score: number;
}

export interface CurriculumSearchOptions {
  gradeFilter?: GradeId;
  limit?: number;
}

export interface CurriculumSearchResult {
  query: string;
  tokens: string[];
  matches: CurriculumSearchMatch[];
  totalMatchesAllGrades: number;
  countsByGrade: Partial<Record<GradeId, number>>;
  otherGradeMatches: number;
}

interface CcssCodeEntry {
  dotNorm: string;
  compactNorm: string;
}

interface SearchFieldBag {
  normText: string;
  slashCollapsed: string;
  splitText: string;
  words: Set<string>;
}

interface IndexedCurriculumEntry {
  order: number;
  item: CurriculumSearchItem;
  ccssCodes: CcssCodeEntry[];
  ccssBag: SearchFieldBag;
  titleBag: SearchFieldBag;
  skillsBag: SearchFieldBag;
  unitBag: SearchFieldBag;
  descBag: SearchFieldBag;
  gradeBag: SearchFieldBag;
}

type QueryClause =
  | { kind: 'grade'; grade: GradeId }
  | { kind: 'unit'; unitNumber: number }
  | { kind: 'token'; token: string; compactToken: string };

const GRADE_ORDINALS: Record<GradeId, string> = {
  0: 'kindergarten kinder k gk',
  1: '1st',
  2: '2nd',
  3: '3rd',
  4: '4th',
  5: '5th',
};

export function normalizeSearchText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\u00d7/g, 'x')
    .replace(/\u00f7/g, '/')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeCcssCode(raw: string): string {
  return normalizeSearchText(raw).replace(/[.\-/,:\s]+/g, '');
}

export function tokenizeSearchQuery(raw: string): string[] {
  const normalized = normalizeSearchText(raw);
  if (!normalized) return [];
  return normalized
    .split(' ')
    .map((token) => token.replace(/^[()[\]{}.,;:!?"']+|[()[\]{}.,;:!?"']+$/g, ''))
    .filter((token) => token.length > 0);
}

function buildFieldBag(raw: string): SearchFieldBag {
  const normText = normalizeSearchText(raw);
  const slashCollapsed = normText.replace(/\s*\/\s*/g, '/');
  const splitText = normText
    .replace(/[()[\]{}.,;:!?"'&+\-/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const words = new Set<string>();
  if (splitText) {
    for (const word of splitText.split(' ')) {
      if (word) words.add(word);
    }
  }
  if (normText) {
    for (const chunk of normText.split(' ')) {
      const stripped = chunk.replace(/^[()[\]{}.,;:!?"']+|[()[\]{}.,;:!?"']+$/g, '');
      if (stripped) {
        words.add(stripped);
        const collapsed = stripped.replace(/[.\-/,&:]+/g, '');
        if (collapsed) words.add(collapsed);
      }
    }
  }

  return { normText, slashCollapsed, splitText, words };
}

function extractCcssCodes(standardTag: string, standardsFull: string): CcssCodeEntry[] {
  const rawParts = [...standardsFull.split(','), ...standardTag.split(/[,/]/)];
  const seen = new Set<string>();
  const codes: CcssCodeEntry[] = [];

  for (const part of rawParts) {
    const dotNorm = normalizeSearchText(part);
    const compactNorm = normalizeCcssCode(part);
    if (!compactNorm || seen.has(compactNorm)) continue;
    seen.add(compactNorm);
    codes.push({ dotNorm, compactNorm });
  }

  return codes;
}

function matchesFieldToken(bag: SearchFieldBag, token: string): boolean {
  if (!token) return false;
  if (/^[.\-/,&=+]+$/.test(token)) {
    return bag.normText.includes(token);
  }
  if (token.length === 1) {
    return bag.words.has(token);
  }
  return (
    bag.normText.includes(token) ||
    bag.slashCollapsed.includes(token) ||
    bag.splitText.includes(token) ||
    bag.words.has(token)
  );
}

function parseQueryClauses(tokens: string[]): QueryClause[] {
  const clauses: QueryClause[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const current = tokens[i];
    const next = i + 1 < tokens.length ? tokens[i + 1] : undefined;

    if (current === 'k' || current === 'kindergarten' || current === 'kinder' || current === 'gk') {
      clauses.push({ kind: 'grade', grade: 0 });
      continue;
    }

    if (current === 'grade' && next !== undefined) {
      const parsedGrade =
        next === 'k' ||
        next === 'kindergarten' ||
        next === 'kinder' ||
        next === '0' ||
        /^[1-5]$/.test(next)
          ? parseGradeId(next)
          : null;
      if (parsedGrade !== null) {
        clauses.push({ kind: 'grade', grade: parsedGrade });
        i += 1;
        continue;
      }
    }

    if (current === 'unit' && next !== undefined && /^[1-7]$/.test(next)) {
      clauses.push({ kind: 'unit', unitNumber: Number(next) });
      i += 1;
      continue;
    }

    clauses.push({
      kind: 'token',
      token: current,
      compactToken: normalizeCcssCode(current),
    });
  }
  return clauses;
}

const INDEX_ENTRIES: readonly IndexedCurriculumEntry[] = (() => {
  const entries: IndexedCurriculumEntry[] = [];
  let order = 0;

  for (const grade of GRADE_LIST) {
    const gradeSearchRaw = `${grade.label} ${grade.shortLabel} ${GRADE_ORDINALS[grade.grade]}`;
    const gradeBag = buildFieldBag(gradeSearchRaw);

    for (const unit of grade.units) {
      const prefix = grade.routePrefix ? grade.routePrefix.slice(1) : '';
      const exitTicketTopic = prefix ? `${prefix}-unit-${unit.unitNumber}` : `unit-${unit.unitNumber}`;
      const unitSearchRaw = `Unit ${unit.unitNumber} U${unit.unitNumber} ${unit.title} ${unit.summary}`;
      const unitBag = buildFieldBag(unitSearchRaw);

      for (const studio of unit.studios) {
        const item: CurriculumSearchItem = {
          id: studio.path,
          grade: grade.grade,
          gradeLabel: grade.label,
          gradeShortLabel: grade.shortLabel,
          gradeBadgeCls: grade.badgeCls,
          gradeAccentBorder: grade.accentBorder,
          gradeAccentBg: grade.accentBg,
          gradeAccentText: grade.accentText,
          unitId: unit.id,
          unitNumber: unit.unitNumber,
          unitEmoji: unit.emoji,
          unitTitle: unit.title,
          unitSummary: unit.summary,
          exitTicketTopic,
          title: studio.title,
          desc: studio.desc,
          path: studio.path,
          primaryMode: studio.primaryMode,
          accentBox: studio.accentBox,
          primaryBtn: studio.primaryBtn,
          icon: studio.icon,
          standardTag: studio.standardTag,
          standardsFull: studio.standardsFull,
          skillsSummary: studio.skillsSummary,
        };

        entries.push({
          order,
          item,
          ccssCodes: extractCcssCodes(studio.standardTag, studio.standardsFull),
          ccssBag: buildFieldBag(`${studio.standardTag} ${studio.standardsFull}`),
          titleBag: buildFieldBag(studio.title),
          skillsBag: buildFieldBag(studio.skillsSummary),
          unitBag,
          descBag: buildFieldBag(studio.desc),
          gradeBag,
        });
        order += 1;
      }
    }
  }

  return entries;
})();

export const CURRICULUM_SEARCH_INDEX: readonly CurriculumSearchItem[] = INDEX_ENTRIES.map(
  (entry) => entry.item
);

function matchesTokenClause(entry: IndexedCurriculumEntry, token: string, compactToken: string): boolean {
  if (
    compactToken.length > 0 &&
    entry.ccssCodes.some((code) => code.compactNorm === compactToken)
  ) {
    return true;
  }
  if (
    compactToken.length >= 2 &&
    entry.ccssCodes.some((code) => code.compactNorm.startsWith(compactToken))
  ) {
    return true;
  }
  return (
    matchesFieldToken(entry.ccssBag, token) ||
    matchesFieldToken(entry.titleBag, token) ||
    matchesFieldToken(entry.skillsBag, token) ||
    matchesFieldToken(entry.unitBag, token) ||
    matchesFieldToken(entry.descBag, token) ||
    matchesFieldToken(entry.gradeBag, token)
  );
}

export function searchCurriculum(
  query: string,
  options?: CurriculumSearchOptions
): CurriculumSearchResult {
  const tokens = tokenizeSearchQuery(query);
  const countsByGrade: Partial<Record<GradeId, number>> = {};
  for (const g of GRADE_LIST) {
    countsByGrade[g.grade] = 0;
  }

  if (tokens.length === 0) {
    return {
      query,
      tokens,
      matches: [],
      totalMatchesAllGrades: 0,
      countsByGrade,
      otherGradeMatches: 0,
    };
  }

  const clauses = parseQueryClauses(tokens);
  const tokenClauses = clauses.filter(
    (clause): clause is Extract<QueryClause, { kind: 'token' }> => clause.kind === 'token'
  );
  const gradeClauseCount = clauses.filter((clause) => clause.kind === 'grade').length;
  const unitClauseCount = clauses.filter((clause) => clause.kind === 'unit').length;

  const normQuery = normalizeSearchText(query);
  const compactQuery = normalizeCcssCode(query);

  const ranked: Array<{ match: CurriculumSearchMatch; order: number }> = [];

  for (const entry of INDEX_ENTRIES) {
    let allMatched = true;
    for (const clause of clauses) {
      if (clause.kind === 'grade') {
        if (entry.item.grade !== clause.grade) {
          allMatched = false;
          break;
        }
      } else if (clause.kind === 'unit') {
        if (entry.item.unitNumber !== clause.unitNumber) {
          allMatched = false;
          break;
        }
      } else if (!matchesTokenClause(entry, clause.token, clause.compactToken)) {
        allMatched = false;
        break;
      }
    }

    if (!allMatched) continue;

    countsByGrade[entry.item.grade] = (countsByGrade[entry.item.grade] ?? 0) + 1;

    const fullExactCcss =
      compactQuery.length > 0 &&
      entry.ccssCodes.some((code) => code.compactNorm === compactQuery);
    const tokenExactCcss = tokenClauses.some(
      (clause) =>
        clause.compactToken.length > 0 &&
        entry.ccssCodes.some((code) => code.compactNorm === clause.compactToken)
    );
    const isExactCcss = fullExactCcss || tokenExactCcss;

    const fullPrefixCcss =
      compactQuery.length >= 2 &&
      entry.ccssCodes.some((code) => code.compactNorm.startsWith(compactQuery));
    const tokenPrefixCcss = tokenClauses.some(
      (clause) =>
        clause.compactToken.length >= 2 &&
        entry.ccssCodes.some((code) => code.compactNorm.startsWith(clause.compactToken))
    );
    const isPrefixCcss = fullPrefixCcss || tokenPrefixCcss;

    const isTitleExact = normQuery.length > 0 && entry.titleBag.normText === normQuery;
    const isTitlePrefix =
      !isTitleExact && normQuery.length > 0 && entry.titleBag.normText.startsWith(normQuery);
    const isTitleSubstring =
      !isTitleExact &&
      !isTitlePrefix &&
      normQuery.length > 0 &&
      (entry.titleBag.normText.includes(normQuery) ||
        entry.titleBag.slashCollapsed.includes(normQuery));
    const titleTokenHits = tokenClauses.filter((clause) =>
      matchesFieldToken(entry.titleBag, clause.token)
    ).length;
    const isTitle = isTitleExact || isTitlePrefix || isTitleSubstring || titleTokenHits > 0;

    const skillsPhraseHit =
      normQuery.length > 0 &&
      (entry.skillsBag.normText.includes(normQuery) ||
        entry.skillsBag.slashCollapsed.includes(normQuery));
    const skillsTokenHits = tokenClauses.filter((clause) =>
      matchesFieldToken(entry.skillsBag, clause.token)
    ).length;
    const unitTokenHits =
      tokenClauses.filter((clause) => matchesFieldToken(entry.unitBag, clause.token)).length +
      unitClauseCount * 2;
    const descTokenHits = tokenClauses.filter((clause) =>
      matchesFieldToken(entry.descBag, clause.token)
    ).length;
    const gradeTokenHits =
      tokenClauses.filter((clause) => matchesFieldToken(entry.gradeBag, clause.token)).length +
      gradeClauseCount * 2;

    const titleScore =
      (isTitleExact ? 500 : isTitlePrefix ? 300 : isTitleSubstring ? 150 : 0) +
      titleTokenHits * 80;
    const secondaryScore =
      (skillsPhraseHit ? 150 : 0) +
      skillsTokenHits * 60 +
      unitTokenHits * 40 +
      descTokenHits * 20 +
      gradeTokenHits * 15;

    let tier: SearchMatchTier;
    let score: number;

    if (isExactCcss) {
      tier = 'exact-ccss';
      score =
        4000 +
        Math.min(
          999,
          (fullExactCcss ? 200 : 0) + Math.min(500, titleScore) + Math.min(299, secondaryScore)
        );
    } else if (isPrefixCcss) {
      tier = 'prefix-ccss';
      score =
        3000 +
        Math.min(
          999,
          (fullPrefixCcss ? 200 : 0) + Math.min(500, titleScore) + Math.min(299, secondaryScore)
        );
    } else if (isTitle) {
      tier = 'title';
      score = 2000 + Math.min(999, Math.min(850, titleScore) + Math.min(149, secondaryScore));
    } else {
      tier = 'skills-unit';
      score = 1000 + Math.min(999, secondaryScore);
    }

    ranked.push({
      match: {
        ...entry.item,
        tier,
        score,
      },
      order: entry.order,
    });
  }

  ranked.sort((a, b) => {
    if (b.match.score !== a.match.score) {
      return b.match.score - a.match.score;
    }
    return a.order - b.order;
  });

  const allMatches = ranked.map((entry) => entry.match);
  const totalMatchesAllGrades = allMatches.length;

  const filteredMatches =
    options?.gradeFilter !== undefined
      ? allMatches.filter((item) => item.grade === options.gradeFilter)
      : allMatches;

  const otherGradeMatches =
    options?.gradeFilter !== undefined ? totalMatchesAllGrades - filteredMatches.length : 0;

  const limit = options?.limit;
  const matches =
    typeof limit === 'number' && Number.isInteger(limit) && limit > 0
      ? filteredMatches.slice(0, limit)
      : filteredMatches;

  return {
    query,
    tokens,
    matches,
    totalMatchesAllGrades,
    countsByGrade,
    otherGradeMatches,
  };
}
