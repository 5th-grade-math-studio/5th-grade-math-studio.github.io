import {
  formatGradeLabel,
  getGradeCurriculum,
  GRADE_LIST,
  parseGradeId,
  type GradeId,
} from '../data/curriculum.ts';
import { diversifyLeadingArticle, ensureAntiAdjacency, replaceWordInText } from './antiAdjacency.ts';
import { generateExitTicket, type ExitTicketQuestion, type ExitTicketTopic } from './exitTicket.ts';

export type ReviewPacketGrade = GradeId;
export type ReviewPacketCount = 4 | 6 | 8;
export type ReviewUnitId =
  | 'unit-1'
  | 'unit-2'
  | 'unit-3'
  | 'unit-4'
  | 'unit-5'
  | 'unit-6'
  | 'unit-7';

export interface ReviewPacketUnitMeta {
  id: ReviewUnitId;
  unitNumber: number;
  emoji: string;
  title: string;
  shortLabel: string;
  standards: string;
  exitTicketTopic: ExitTicketTopic;
}

export interface ReviewPacketProblem {
  id: string;
  number: number;
  unitId: ReviewUnitId;
  unitNumber: number;
  unitTitle: string;
  unitLabel: string;
  standard: string;
  prompt: string;
  hint: string;
  choices?: string[];
  expectedDisplay: string;
  workStyle: 'box';
}

export interface ReviewPacketSpec {
  grade: ReviewPacketGrade;
  units: ReviewUnitId[];
  unitMetas: ReviewPacketUnitMeta[];
  count: ReviewPacketCount;
  seed: number;
  title: string;
  subtitle: string;
  directions: string;
  problems: ReviewPacketProblem[];
}

const ALL_REVIEW_UNITS: readonly ReviewUnitId[] = [
  'unit-1',
  'unit-2',
  'unit-3',
  'unit-4',
  'unit-5',
  'unit-6',
  'unit-7',
] as const;

const DEFAULT_REVIEW_UNITS: readonly ReviewUnitId[] = ['unit-1', 'unit-2', 'unit-3'] as const;
const DEFAULT_REVIEW_SEED = 202605;
const MAX_PROMPT_LENGTH = 600;
const MAX_EXPECTED_LENGTH = 80;
const MAX_HINT_LENGTH = 400;

function toExitTicketTopic(grade: ReviewPacketGrade, unitId: ReviewUnitId): ExitTicketTopic {
  if (grade === 0) return `gk-${unitId}` as ExitTicketTopic;
  if (grade >= 1 && grade <= 4) return `g${grade}-${unitId}` as ExitTicketTopic;
  return unitId as ExitTicketTopic;
}

function isReviewUnitId(value: string): value is ReviewUnitId {
  return (ALL_REVIEW_UNITS as readonly string[]).includes(value);
}

export function getReviewPacketUnitsForGrade(grade: ReviewPacketGrade): ReviewPacketUnitMeta[] {
  const curriculum = getGradeCurriculum(grade) ?? GRADE_LIST[0];
  const safeGrade: ReviewPacketGrade = curriculum.grade;

  return curriculum.units.map((unit) => {
    const unitId = isReviewUnitId(unit.id) ? unit.id : (`unit-${unit.unitNumber}` as ReviewUnitId);
    const standards = Array.from(new Set(unit.studios.map((s) => s.standardTag))).join(', ');
    return {
      id: unitId,
      unitNumber: unit.unitNumber,
      emoji: unit.emoji,
      title: unit.title,
      shortLabel: `Unit ${unit.unitNumber}`,
      standards,
      exitTicketTopic: toExitTicketTopic(safeGrade, unitId),
    };
  });
}

export function parseReviewPacketGrade(raw?: string): ReviewPacketGrade {
  const parsed = parseGradeId(raw);
  if (parsed !== null && GRADE_LIST.some((g) => g.grade === parsed)) {
    return parsed;
  }
  return 5;
}

export function parseReviewPacketCount(raw?: string): ReviewPacketCount {
  const trimmed = raw?.trim();
  if (trimmed === '4') return 4;
  if (trimmed === '8') return 8;
  return 6;
}

export function parseReviewPacketSeed(raw?: string): number {
  const trimmed = raw?.trim() ?? '';
  if (/^\d+$/.test(trimmed)) {
    const n = Number.parseInt(trimmed, 10);
    if (Number.isInteger(n) && n > 0 && n <= 9999999) {
      return n;
    }
  }
  return DEFAULT_REVIEW_SEED;
}

export function normalizeReviewUnits(
  rawUnits: string | readonly string[] | undefined,
  _grade: ReviewPacketGrade
): ReviewUnitId[] {
  if (rawUnits === undefined) {
    return [...DEFAULT_REVIEW_UNITS];
  }

  let tokens: readonly string[];
  if (typeof rawUnits === 'string') {
    if (rawUnits.trim() === '') {
      return [...DEFAULT_REVIEW_UNITS];
    }
    tokens = rawUnits.split(',');
  } else {
    if (rawUnits.length === 0) {
      return [...DEFAULT_REVIEW_UNITS];
    }
    tokens = rawUnits;
  }

  const nonEmptyTokens = tokens.map((t) => t.trim()).filter((t) => t.length > 0);
  if (nonEmptyTokens.length === 0) {
    return [...DEFAULT_REVIEW_UNITS];
  }

  const validSet = new Set<ReviewUnitId>();
  for (const token of nonEmptyTokens) {
    const normalized = token.toLowerCase().replace(/^(?:gk|g[1-5])-/, '');
    if (isReviewUnitId(normalized)) {
      validSet.add(normalized);
    }
  }

  const canonical = ALL_REVIEW_UNITS.filter((id) => validSet.has(id)).slice(0, 4);
  if (canonical.length >= 2) {
    return canonical;
  }

  const paddedSet = new Set<ReviewUnitId>(canonical);
  for (const candidate of ALL_REVIEW_UNITS) {
    if (paddedSet.size >= 2) break;
    paddedSet.add(candidate);
  }

  return ALL_REVIEW_UNITS.filter((id) => paddedSet.has(id));
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleInPlace<T>(arr: T[], rng: () => number): void {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

function deriveUnitSeed(packetSeed: number, unitNumber: number, attemptOffset = 0): number {
  const mixed =
    (Math.imul(packetSeed >>> 0, 2654435761) ^
      Math.imul((unitNumber + attemptOffset * 17) >>> 0, 2246822519)) >>>
    0;
  return (mixed % 9000000) + 100000;
}

function clampText(text: string, maxLen: number): string {
  const trimmed = text.trim();
  if (trimmed.length <= maxLen) return trimmed;
  return `${trimmed.slice(0, maxLen - 1).trimEnd()}…`;
}

function collectUnitQuestions(
  meta: ReviewPacketUnitMeta,
  quota: number,
  packetSeed: number,
  rng: () => number,
  usedPrompts: Set<string>
): ExitTicketQuestion[] {
  const chosen: ExitTicketQuestion[] = [];

  for (let attempt = 0; attempt < 16 && chosen.length < quota; attempt++) {
    const unitSeed = deriveUnitSeed(packetSeed, meta.unitNumber, attempt);
    const pool = generateExitTicket(meta.exitTicketTopic, Math.min(20, Math.max(quota + 4, 6)), unitSeed);
    shuffleInPlace(pool, rng);

    for (const q of pool) {
      if (chosen.length >= quota) break;
      if (usedPrompts.has(q.prompt)) continue;
      usedPrompts.add(q.prompt);
      chosen.push(q);
    }
  }

  return chosen;
}

export function generateReviewPacket(options: {
  grade: ReviewPacketGrade;
  units: readonly ReviewUnitId[] | string;
  count: ReviewPacketCount;
  seed: number;
}): ReviewPacketSpec {
  const matchedCurriculum = getGradeCurriculum(options.grade);
  const grade: ReviewPacketGrade = matchedCurriculum ? matchedCurriculum.grade : 5;
  const count: ReviewPacketCount =
    options.count === 4 || options.count === 8 ? options.count : 6;
  const seed =
    Number.isFinite(options.seed) && Math.floor(options.seed) > 0 && Math.floor(options.seed) <= 9999999
      ? Math.floor(options.seed)
      : DEFAULT_REVIEW_SEED;

  const units = normalizeReviewUnits(options.units, grade);
  const allMetas = getReviewPacketUnitsForGrade(grade);
  const metaMap = new Map<ReviewUnitId, ReviewPacketUnitMeta>(allMetas.map((m) => [m.id, m]));
  const unitMetas = units
    .map((id) => metaMap.get(id))
    .filter((m): m is ReviewPacketUnitMeta => m !== undefined);

  const rng = mulberry32(seed);
  const spiralOrder = [...unitMetas];
  shuffleInPlace(spiralOrder, rng);

  const unitCount = spiralOrder.length;
  const baseQuota = Math.floor(count / unitCount);
  const remainder = count % unitCount;

  const quotas = new Map<ReviewUnitId, number>();
  spiralOrder.forEach((meta, idx) => {
    quotas.set(meta.id, baseQuota + (idx < remainder ? 1 : 0));
  });

  const usedPrompts = new Set<string>();
  const queues = new Map<ReviewUnitId, ExitTicketQuestion[]>();
  for (const meta of spiralOrder) {
    const quota = quotas.get(meta.id) ?? 0;
    queues.set(meta.id, collectUnitQuestions(meta, quota, seed, rng, usedPrompts));
  }

  const orderedEntries: Array<{ meta: ReviewPacketUnitMeta; question: ExitTicketQuestion }> = [];
  const cursors = new Map<ReviewUnitId, number>(spiralOrder.map((m) => [m.id, 0]));

  while (orderedEntries.length < count) {
    let progressed = false;
    for (const meta of spiralOrder) {
      if (orderedEntries.length >= count) break;
      const list = queues.get(meta.id) ?? [];
      const cursor = cursors.get(meta.id) ?? 0;
      if (cursor < list.length) {
        orderedEntries.push({ meta, question: list[cursor] });
        cursors.set(meta.id, cursor + 1);
        progressed = true;
      }
    }
    if (!progressed) break;
  }

  const gradeLabel = formatGradeLabel(grade);
  const gradeCode = grade === 0 ? 'k' : String(grade);
  const rawProblems: ReviewPacketProblem[] = orderedEntries.map(({ meta, question }, i) => ({
    id: `rp-g${gradeCode}-${meta.id}-${i + 1}`,
    number: i + 1,
    unitId: meta.id,
    unitNumber: meta.unitNumber,
    unitTitle: meta.title,
    unitLabel: question.unitLabel.trim() || `${gradeLabel} · ${meta.shortLabel} · ${meta.title}`,
    standard: question.standard.trim() || meta.standards,
    prompt: clampText(question.prompt, MAX_PROMPT_LENGTH),
    hint: clampText(question.hint, MAX_HINT_LENGTH),
    ...(question.choices ? { choices: [...question.choices] } : {}),
    expectedDisplay: clampText(question.expectedDisplay, MAX_EXPECTED_LENGTH),
    workStyle: 'box',
  }));

  const problems = ensureAntiAdjacency(rawProblems, {
    allowReorder: false,
    getText: (p) => p.prompt,
    getExtraNamesText: (p) => p.hint,
    renameCharacter: (p, fromName, toName) => ({
      ...p,
      prompt: clampText(replaceWordInText(p.prompt, fromName, toName), MAX_PROMPT_LENGTH),
      hint: clampText(replaceWordInText(p.hint, fromName, toName), MAX_HINT_LENGTH),
    }),
    diversifyOpener: (p, leadingNoun) => ({
      ...p,
      prompt: clampText(diversifyLeadingArticle(p.prompt, leadingNoun), MAX_PROMPT_LENGTH),
    }),
  }).map((p, i) => ({
    ...p,
    number: i + 1,
  }));

  const unitLabels = unitMetas.map((u) => u.shortLabel).join(', ');
  return {
    grade,
    units,
    unitMetas,
    count,
    seed,
    title: `${gradeLabel} Spiral Review Packet`,
    subtitle: `${unitLabels} · ${count} Problems · Set #${seed}`,
    directions: 'Show your work in each box. Check answers with the Teacher Answer Key on page 2.',
    problems,
  };
}
