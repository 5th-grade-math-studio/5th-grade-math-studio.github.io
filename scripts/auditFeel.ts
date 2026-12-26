import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  runQuestionCraftEvaluation,
  type QuestionCraftAuditReport,
  type QuestionCraftItemResult,
  type QuestionCraftSurface,
} from '../src/audit/questionCraft.ts';
import { collectQuestionCraftItems } from '../src/audit/questionCraftCollector.ts';
import type { AuditCheckContext } from '../src/audit/types.ts';
import {
  APP_REGISTRY,
  getActiveDomains,
  getModulesByCapability,
  getModulesByDomain,
} from '../src/data/appRegistry.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_REPO_ROOT = path.resolve(__dirname, '..');

export const DEFAULT_FEEL_TOP = 25;
export const DEFAULT_FEEL_OUT_PATH = 'reports/feel-review-packet.md';

export const VALID_FEEL_SURFACES: readonly QuestionCraftSurface[] = [
  'exit-ticket',
  'warm-up',
  'worksheet',
  'word-problem',
  'demo-narration',
  'studio-engine',
];

export interface TeacherRubricAxisSpec {
  readonly axisNumber: number;
  readonly id:
    | 'first-read-clarity'
    | 'warmth-natural-voice'
    | 'hint-empathy'
    | 'prompt-visual-harmony'
    | 'concrete-rewrite';
  readonly title: string;
  readonly scale: string;
  readonly criteria: string;
}

export const TEACHER_RUBRIC_AXES: readonly TeacherRubricAxisSpec[] = [
  {
    axisNumber: 1,
    id: 'first-read-clarity',
    title: 'First-Read Clarity',
    scale: '1–5',
    criteria:
      'Can a student in the target grade understand what is being asked on the very first read without rereading clunky phrasing?',
  },
  {
    axisNumber: 2,
    id: 'warmth-natural-voice',
    title: 'Warmth & Natural Voice',
    scale: '1–5',
    criteria:
      'Does the prompt sound like an encouraging elementary classroom teacher rather than a stiff template or dry textbook?',
  },
  {
    axisNumber: 3,
    id: 'hint-empathy',
    title: 'Hint Empathy',
    scale: '1–5',
    criteria:
      'Does the hint gently nudge the student toward a concrete strategy or first step without spoiling the answer or echoing the prompt?',
  },
  {
    axisNumber: 4,
    id: 'prompt-visual-harmony',
    title: 'Prompt-to-Visual Harmony',
    scale: '1–5',
    criteria:
      'Do spatial references, labels, units, and quantities in the wording align unambiguously with the accompanying manipulative, grid, or model?',
  },
  {
    axisNumber: 5,
    id: 'concrete-rewrite',
    title: 'Concrete Before → After Rewrite',
    scale: 'Rewrite + Rationale',
    criteria:
      'Draft a concrete, classroom-ready replacement prompt and hint alongside a brief pedagogical rationale when polish is needed.',
  },
];

export interface FeelCliOptions {
  grade?: number; // 0 = Kindergarten, 1..5 = Grade 1..5, undefined = all
  unit?: string;
  surface?: QuestionCraftSurface;
  top: number;
  maxScore?: number;
  outPath: string;
  refresh: boolean;
  json: boolean;
  help: boolean;
}

export interface FeelReviewItem {
  rank: number;
  id: string;
  gradeLabel: string;
  grade?: number;
  unitId?: string;
  unitLabel?: string;
  surface: QuestionCraftSurface;
  setId: string;
  sourcePath?: string;
  tier1Score: number;
  subscores: {
    reading: number;
    phrasing: number;
    variety: number;
    hint: number;
  };
  triggeredRules: Array<{
    severity: 'fail' | 'warn';
    rule: string;
    message: string;
  }>;
  before: {
    prompt: string;
    hint?: string;
    choices?: readonly string[];
  };
  rubricScores: {
    firstReadClarity: number | null;
    warmthNaturalVoice: number | null;
    hintEmpathy: number | null;
    promptVisualHarmony: number | null;
  };
  after: {
    proposedPrompt: string;
    proposedHint: string;
    rewriteRationale: string;
  };
}

export interface FeelReviewPacket {
  generatedAt: string;
  offline: true;
  apiKeysUsed: false;
  sourceMode: 'cached-json' | 'in-memory';
  filters: {
    grade: string;
    unit: string | null;
    surface: string;
    top: number;
    maxScore: number | null;
  };
  summary: {
    totalAudited: number;
    matchedCount: number;
    selectedCount: number;
    averageTier1ScoreOfSelected: number;
  };
  rubric: readonly TeacherRubricAxisSpec[];
  items: FeelReviewItem[];
}

export function formatFeelGradeLabel(grade: number | undefined): string {
  if (grade === undefined) return 'Unassigned';
  if (grade === 0) return 'Kindergarten';
  return `Grade ${grade}`;
}

export function parseFeelGradeFilter(rawValue: string): number | undefined {
  const norm = rawValue.trim().toLowerCase();
  if (norm === 'all' || norm === '') return undefined;
  if (norm === 'k' || norm === 'kindergarten' || norm === '0') return 0;
  if (/^[1-5]$/.test(norm)) return Number(norm);
  throw new Error(
    `Invalid --grade value "${rawValue}". Expected k, 0, 1, 2, 3, 4, 5, or all.`
  );
}

export function parseFeelSurfaceFilter(rawValue: string): QuestionCraftSurface | undefined {
  const norm = rawValue.trim().toLowerCase();
  if (norm === 'all' || norm === '') return undefined;
  if ((VALID_FEEL_SURFACES as readonly string[]).includes(norm)) {
    return norm as QuestionCraftSurface;
  }
  throw new Error(
    `Invalid --surface value "${rawValue}". Expected one of: ${VALID_FEEL_SURFACES.join(', ')}, or all.`
  );
}

export function parseFeelCliArgs(argv: readonly string[]): FeelCliOptions {
  const options: FeelCliOptions = {
    top: DEFAULT_FEEL_TOP,
    outPath: DEFAULT_FEEL_OUT_PATH,
    refresh: false,
    json: false,
    help: false,
  };

  const readNextArg = (flag: string, idx: number, inlineVal?: string): { val: string; step: number } => {
    if (inlineVal !== undefined) {
      return { val: inlineVal, step: 0 };
    }
    const next = argv[idx + 1];
    if (next === undefined || next.startsWith('-')) {
      throw new Error(`Flag ${flag} requires a value.`);
    }
    return { val: next, step: 1 };
  };

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--help' || token === '-h') {
      options.help = true;
      continue;
    }
    if (token === '--refresh') {
      options.refresh = true;
      continue;
    }
    if (token === '--json') {
      options.json = true;
      continue;
    }

    const eqIdx = token.indexOf('=');
    const flag = eqIdx >= 0 ? token.slice(0, eqIdx) : token;
    const inlineVal = eqIdx >= 0 ? token.slice(eqIdx + 1) : undefined;

    if (flag === '--grade') {
      const { val, step } = readNextArg(flag, i, inlineVal);
      options.grade = parseFeelGradeFilter(val);
      i += step;
    } else if (flag === '--unit') {
      const { val, step } = readNextArg(flag, i, inlineVal);
      const trimmed = val.trim();
      options.unit = trimmed.length > 0 ? trimmed : undefined;
      i += step;
    } else if (flag === '--surface') {
      const { val, step } = readNextArg(flag, i, inlineVal);
      options.surface = parseFeelSurfaceFilter(val);
      i += step;
    } else if (flag === '--top' || flag === '--lowest') {
      const { val, step } = readNextArg(flag, i, inlineVal);
      const parsed = Number(val);
      if (!Number.isInteger(parsed) || parsed <= 0) {
        throw new Error(`Invalid ${flag} value "${val}". Expected a positive integer.`);
      }
      options.top = parsed;
      i += step;
    } else if (flag === '--max-score') {
      const { val, step } = readNextArg(flag, i, inlineVal);
      const parsed = Number(val);
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
        throw new Error(`Invalid --max-score value "${val}". Expected a number between 0 and 100.`);
      }
      options.maxScore = parsed;
      i += step;
    } else if (flag === '--out') {
      const { val, step } = readNextArg(flag, i, inlineVal);
      const trimmed = val.trim();
      if (!trimmed) {
        throw new Error('Flag --out requires a non-empty file path.');
      }
      options.outPath = trimmed;
      i += step;
    } else {
      throw new Error(`Unknown flag "${token}". Run with --help for usage.`);
    }
  }

  return options;
}

export function formatFeelHelpText(): string {
  return [
    'Elementary Math — Offline Classroom Teacher Critic (Tier 2 Review Packet)',
    '',
    'Usage:',
    '  npm.cmd run audit:feel -- [options]',
    '',
    'Options:',
    '  --grade <k|0|1|2|3|4|5|all>   Filter by grade (k/0 = Kindergarten, default: all)',
    '  --unit <substring>            Case-insensitive match on unitId, setId, id, or unitLabel',
    `  --surface <name|all>          ${VALID_FEEL_SURFACES.join(' | ')} | all`,
    `  --top <N> / --lowest <N>      Number of lowest-scoring items to include (default: ${DEFAULT_FEEL_TOP})`,
    '  --max-score <0..100>          Only include items with Tier 1 score <= N',
    `  --out <path>                  Markdown packet output path (default: ${DEFAULT_FEEL_OUT_PATH})`,
    '                                Also writes sibling .json at <stem>.json',
    '  --refresh                     Re-run Tier 1 collection & scoring in-memory instead of reading cache',
    '  --json                        Also print the JSON review packet to stdout',
    '  --help, -h                    Show this help message',
    '',
    'Zero API keys, zero network calls, zero persistent client storage.',
  ].join('\n');
}

export function filterQuestionCraftItems(
  items: readonly QuestionCraftItemResult[],
  options: Pick<FeelCliOptions, 'grade' | 'unit' | 'surface' | 'maxScore' | 'top'>
): { matched: QuestionCraftItemResult[]; selected: QuestionCraftItemResult[] } {
  const unitNeedle = options.unit?.trim().toLowerCase();

  const matched = items.filter((res) => {
    if (options.grade !== undefined && res.item.grade !== options.grade) {
      return false;
    }
    if (options.surface !== undefined && res.item.surface !== options.surface) {
      return false;
    }
    if (options.maxScore !== undefined && res.score > options.maxScore) {
      return false;
    }
    if (unitNeedle) {
      const haystack = [
        res.item.unitId ?? '',
        res.item.setId,
        res.item.id,
        res.item.unitLabel ?? '',
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(unitNeedle)) {
        return false;
      }
    }
    return true;
  });

  // Sort lowest Tier 1 score first (hard defects first, then ascending score, then id)
  const ordered = [...matched].sort((a, b) => {
    const aHard = a.hardDefects.length > 0 ? 0 : 1;
    const bHard = b.hardDefects.length > 0 ? 0 : 1;
    if (aHard !== bHard) return aHard - bHard;
    if (a.score !== b.score) return a.score - b.score;
    return a.item.id.localeCompare(b.item.id);
  });

  const selected = ordered.slice(0, options.top);
  return { matched: ordered, selected };
}

export function buildFeelReviewPacket(
  report: QuestionCraftAuditReport,
  options: FeelCliOptions,
  sourceMode: 'cached-json' | 'in-memory' = 'in-memory'
): FeelReviewPacket {
  const { matched, selected } = filterQuestionCraftItems(report.items, options);

  const avgSelected =
    selected.length > 0
      ? Number((selected.reduce((sum, r) => sum + r.score, 0) / selected.length).toFixed(1))
      : 0;

  const reviewItems: FeelReviewItem[] = selected.map((res, idx) => {
    const triggeredRules = [...res.hardDefects, ...res.warnings].map((f) => ({
      severity: f.severity,
      rule: f.rule,
      message: f.message,
    }));

    return {
      rank: idx + 1,
      id: res.item.id,
      gradeLabel: formatFeelGradeLabel(res.item.grade),
      ...(res.item.grade !== undefined ? { grade: res.item.grade } : {}),
      ...(res.item.unitId !== undefined ? { unitId: res.item.unitId } : {}),
      ...(res.item.unitLabel !== undefined ? { unitLabel: res.item.unitLabel } : {}),
      surface: res.item.surface,
      setId: res.item.setId,
      ...(res.item.sourcePath !== undefined ? { sourcePath: res.item.sourcePath } : {}),
      tier1Score: res.score,
      subscores: { ...res.subscores },
      triggeredRules,
      before: {
        prompt: res.item.prompt,
        ...(res.item.hint !== undefined ? { hint: res.item.hint } : {}),
        ...(res.item.choices !== undefined ? { choices: res.item.choices } : {}),
      },
      rubricScores: {
        firstReadClarity: null,
        warmthNaturalVoice: null,
        hintEmpathy: null,
        promptVisualHarmony: null,
      },
      after: {
        proposedPrompt: '',
        proposedHint: '',
        rewriteRationale: '',
      },
    };
  });

  return {
    generatedAt: new Date().toISOString(),
    offline: true,
    apiKeysUsed: false,
    sourceMode,
    filters: {
      grade: options.grade !== undefined ? formatFeelGradeLabel(options.grade) : 'all',
      unit: options.unit ?? null,
      surface: options.surface ?? 'all',
      top: options.top,
      maxScore: options.maxScore ?? null,
    },
    summary: {
      totalAudited: report.checkedCount,
      matchedCount: matched.length,
      selectedCount: reviewItems.length,
      averageTier1ScoreOfSelected: avgSelected,
    },
    rubric: TEACHER_RUBRIC_AXES,
    items: reviewItems,
  };
}

export function renderFeelReviewPacketMarkdown(packet: FeelReviewPacket): string {
  const lines: string[] = [
    '# Classroom Teacher Critic — Offline Feel Review Packet',
    '',
    `- **Generated:** ${packet.generatedAt}`,
    `- **Offline Mode:** \`${packet.offline}\` (\`apiKeysUsed: ${packet.apiKeysUsed}\`)`,
    `- **Report Source:** \`${packet.sourceMode}\``,
    `- **Filters:** grade=\`${packet.filters.grade}\` · unit=\`${packet.filters.unit ?? 'all'}\` · surface=\`${packet.filters.surface}\` · top=\`${packet.filters.top}\` · maxScore=\`${packet.filters.maxScore ?? 'none'}\``,
    `- **Items Audited / Matched / Selected:** ${packet.summary.totalAudited} / ${packet.summary.matchedCount} / ${packet.summary.selectedCount}`,
    `- **Average Tier 1 Score (Selected):** ${packet.summary.averageTier1ScoreOfSelected} / 100`,
    '',
    '## 5-Axis Elementary Teacher Rubric',
    '',
    '| Axis | Dimension | Scale | Classroom Review Focus |',
    '| :-: | --- | :-: | --- |',
  ];

  for (const axis of packet.rubric) {
    lines.push(`| ${axis.axisNumber} | **${axis.title}** | ${axis.scale} | ${axis.criteria} |`);
  }

  lines.push('', '## Selected Items for Review & Rewrite', '');

  if (packet.items.length === 0) {
    lines.push('No items matched the requested filters.');
    return `${lines.join('\n')}\n`;
  }

  for (const item of packet.items) {
    const unitMeta = item.unitId
      ? `${item.unitId}${item.unitLabel ? ` (${item.unitLabel})` : ''}`
      : item.unitLabel ?? '—';
    const ruleSummary =
      item.triggeredRules.length > 0
        ? item.triggeredRules.map((r) => `\`${r.rule}\` (${r.severity.toUpperCase()})`).join(', ')
        : 'None';

    lines.push(
      `### ${item.rank}. \`${item.id}\` — ${item.gradeLabel} · ${item.surface}`,
      '',
      `- **Unit:** ${unitMeta}`,
      `- **Set ID:** \`${item.setId}\``,
      ...(item.sourcePath ? [`- **Source:** \`${item.sourcePath}\``] : []),
      `- **Tier 1 Breakdown:** **Total: ${item.tier1Score}/100** (Reading: ${item.subscores.reading}/30 | Phrasing: ${item.subscores.phrasing}/30 | Variety: ${item.subscores.variety}/20 | Hint: ${item.subscores.hint}/20)`,
      `- **Triggered Rules:** ${ruleSummary}`,
      '',
      '**Before:**',
      '',
      `- **Prompt:** ${item.before.prompt.replace(/\r?\n/g, ' / ')}`,
      ...(item.before.hint !== undefined
        ? [`- **Hint:** ${item.before.hint.replace(/\r?\n/g, ' / ')}`]
        : []),
      ...(item.before.choices && item.before.choices.length > 0
        ? [`- **Choices:** ${item.before.choices.join(' | ')}`]
        : []),
      '',
      '**5-Axis Rubric Scoring Slots:**',
      '',
      '- First-Read Clarity: [ ] / 5',
      '- Warmth & Natural Voice: [ ] / 5',
      '- Hint Empathy: [ ] / 5',
      '- Prompt-to-Visual Harmony: [ ] / 5',
      '',
      '**After (Rewrite Slot):**',
      '',
      '- Proposed Prompt:',
      '- Proposed Hint:',
      '- Rewrite Rationale:',
      ''
    );
  }

  return `${lines.join('\n')}\n`;
}

export function resolveJsonSiblingPath(mdOutPath: string): string {
  if (/\.md$/i.test(mdOutPath)) {
    return mdOutPath.replace(/\.md$/i, '.json');
  }
  if (/\.json$/i.test(mdOutPath)) {
    return mdOutPath;
  }
  return `${mdOutPath}.json`;
}

export async function loadOrComputeQuestionCraftReport(
  repoRoot: string,
  refresh: boolean
): Promise<{ report: QuestionCraftAuditReport; sourceMode: 'cached-json' | 'in-memory' }> {
  const cachedPath = path.join(repoRoot, 'reports', 'question-craft-report.json');
  if (!refresh && fs.existsSync(cachedPath)) {
    const raw = fs.readFileSync(cachedPath, 'utf8');
    const parsed = JSON.parse(raw) as QuestionCraftAuditReport;
    if (parsed && Array.isArray(parsed.items)) {
      return { report: parsed, sourceMode: 'cached-json' };
    }
  }

  const ctx: AuditCheckContext = {
    repoRoot,
    isCiMode: false,
    activeDomains: getActiveDomains(),
    modules: APP_REGISTRY,
    getModulesByCapability,
    getModulesByDomain,
  };
  const items = await collectQuestionCraftItems(ctx);
  const report = runQuestionCraftEvaluation(items);
  return { report, sourceMode: 'in-memory' };
}

export async function runFeelCli(
  argv: readonly string[],
  repoRoot = DEFAULT_REPO_ROOT
): Promise<{ exitCode: number; packet?: FeelReviewPacket; mdPath?: string; jsonPath?: string }> {
  const options = parseFeelCliArgs(argv);
  if (options.help) {
    console.log(formatFeelHelpText());
    return { exitCode: 0 };
  }

  const { report, sourceMode } = await loadOrComputeQuestionCraftReport(repoRoot, options.refresh);
  const packet = buildFeelReviewPacket(report, options, sourceMode);
  const mdContent = renderFeelReviewPacketMarkdown(packet);

  const absMdPath = path.isAbsolute(options.outPath)
    ? options.outPath
    : path.resolve(repoRoot, options.outPath);
  const absJsonPath = resolveJsonSiblingPath(absMdPath);

  fs.mkdirSync(path.dirname(absMdPath), { recursive: true });
  fs.writeFileSync(absMdPath, mdContent, 'utf8');
  fs.writeFileSync(absJsonPath, `${JSON.stringify(packet, null, 2)}\n`, 'utf8');

  if (options.json) {
    console.log(JSON.stringify(packet, null, 2));
  } else {
    const relMd = path.relative(repoRoot, absMdPath).replaceAll('\\', '/');
    const relJson = path.relative(repoRoot, absJsonPath).replaceAll('\\', '/');
    console.log(
      `Classroom Teacher Critic review packet generated (${packet.sourceMode}, offline=${packet.offline}, apiKeysUsed=${packet.apiKeysUsed}).`
    );
    console.log(
      `  Audited: ${packet.summary.totalAudited} · Matched: ${packet.summary.matchedCount} · Selected: ${packet.summary.selectedCount} (avg Tier 1: ${packet.summary.averageTier1ScoreOfSelected}/100)`
    );
    console.log(`  Markdown: ${relMd}`);
    console.log(`  JSON:     ${relJson}`);
  }

  return { exitCode: 0, packet, mdPath: absMdPath, jsonPath: absJsonPath };
}

const isEntrypoint =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]) === __filename;

if (isEntrypoint) {
  runFeelCli(process.argv.slice(2))
    .then((res) => {
      process.exit(res.exitCode);
    })
    .catch((err) => {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`audit:feel failed: ${msg}`);
      process.exit(1);
    });
}
