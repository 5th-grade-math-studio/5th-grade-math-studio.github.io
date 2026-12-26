import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_MATH_STUDIO_CAPABILITIES,
  type AppCapabilities,
  type AppDomain,
  type AppModuleEntry,
  type AppModuleKind,
  type SubjectDefinition,
} from '../src/data/appRegistry.ts';
import type { GradeId } from '../src/data/curriculum.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_REPO_ROOT = path.resolve(__dirname, '..');

export type ScaffoldKind = 'studio' | 'subject' | 'tool';

export interface ScaffoldModuleOptions {
  kind: ScaffoldKind;
  domain?: AppDomain;
  slug: string;
  title: string;
  grade?: GradeId;
  unitNumber?: number;
  route?: string;
  capabilities?: Partial<AppCapabilities>;
  outRoot?: string;
  dryRun?: boolean;
  writeManifest?: boolean;
}

export interface ScaffoldGeneratedFile {
  relPath: string;
  absPath: string;
  content: string;
  action: 'create' | 'update';
}

export interface ScaffoldPatchRecord {
  targetFile: string;
  description: string;
  applied: boolean;
  preview: string;
}

export interface ScaffoldResult {
  ok: boolean;
  dryRun: boolean;
  outRoot: string;
  kind: ScaffoldKind;
  domain: AppDomain;
  slug: string;
  pascalSlug: string;
  camelSlug: string;
  title: string;
  route: string;
  grade?: GradeId;
  unitNumber?: number;
  capabilities: AppCapabilities;
  enginePath: string;
  engineTestPath: string;
  uiPath: string;
  worksheetPath?: string;
  pluginPath?: string;
  manifestPath?: string;
  manifestEntry: AppModuleEntry;
  subjectEntry?: SubjectDefinition;
  files: ScaffoldGeneratedFile[];
  wiredPatches: ScaffoldPatchRecord[];
  writtenPaths: string[];
}

const VALID_KINDS: ReadonlySet<string> = new Set(['studio', 'subject', 'tool']);
const VALID_DOMAINS: ReadonlySet<string> = new Set([
  'math',
  'ela',
  'phonics',
  'science',
  'game',
  'simulation',
  'tool',
]);
const VALID_CAPABILITY_KEYS: ReadonlySet<keyof AppCapabilities> = new Set([
  'has4Modes',
  'hasWorksheet',
  'hasPrintLayout',
  'hasReadAloud',
  'hasBilingualGlossary',
  'hasExitTicket',
  'hasWarmUp',
  'hasReviewPacket',
  'hasEarlyReader',
  'hasContainerQueryLayout',
  'hasDemoCustomLoader',
]);
const SLUG_REGEX = /^[a-z][a-z0-9-]*$/;
const ROUTE_REGEX = /^\/[a-z0-9/_-]*$/i;

export function formatScaffoldHelp(): string {
  return [
    'Contract-First Module Scaffolder (Elementary Math Studio)',
    '',
    'Usage:',
    '  node scripts/scaffoldModule.ts --kind <studio|subject|tool> --slug <kebab-case> --title <string> [options]',
    '',
    'Options:',
    '  --kind <studio|subject|tool>                 Module kind (required)',
    '  --domain <math|ela|phonics|science|game|simulation|tool>',
    '                                               Domain (defaults: math for studio, tool for tool; required for subject)',
    '  --slug <kebab-case>                          URL/directory slug matching /^[a-z][a-z0-9-]*$/ (required)',
    '  --title <string>                             Display title (required)',
    '  --grade <k|0..5>                             Grade level (required when domain=math & kind=studio; k or 0 = Kindergarten)',
    '  --unit <1..7>                                Unit number 1..7 (default: 1 for math studios)',
    '  --route </path>                              Hash route starting with "/" (derived automatically if omitted)',
    '  --capabilities <json-or-kv>                  JSON object or key=bool list (e.g. hasWorksheet=true,has4Modes=true)',
    '  --out-root <dir>                             Target output root directory (default: repo root)',
    '  --dry-run                                    Preview generated files and patches without writing to disk',
    '  --write-manifest                             Write scaffold-manifest.json in outRoot (auto-written if registry files are absent)',
    '  --help, -h                                   Show this help message',
    '',
    'Examples:',
    '  node scripts/scaffoldModule.ts --kind studio --domain math --grade k --unit 2 --slug pattern-blocks --title "Pattern Blocks" --dry-run',
    '  node scripts/scaffoldModule.ts --kind subject --domain science --slug states-of-matter --title "States of Matter" --dry-run',
    '  node scripts/scaffoldModule.ts --kind tool --slug fluency-timer --title "Fluency Timer" --dry-run',
  ].join('\n');
}

function toPascalCase(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

function toCamelCase(slug: string): string {
  const pascal = toPascalCase(slug);
  return pascal.charAt(0).toLowerCase() + pascal.slice(1);
}

function parseGradeInput(raw: string | number | undefined): GradeId | undefined {
  if (raw === undefined) return undefined;
  if (typeof raw === 'number') {
    if (Number.isInteger(raw) && raw >= 0 && raw <= 5) {
      return raw as GradeId;
    }
    throw new Error(`Invalid --grade "${raw}". Expected k or 0..5.`);
  }
  const normalized = raw.trim().toLowerCase();
  if (!normalized) {
    throw new Error('Invalid empty --grade value. Expected k or 0..5.');
  }
  if (normalized === 'k' || normalized === 'kindergarten' || normalized === '0') {
    return 0;
  }
  if (/^[1-5]$/.test(normalized)) {
    return Number(normalized) as GradeId;
  }
  throw new Error(`Invalid --grade "${raw}". Expected k or 0..5.`);
}

function parseUnitInput(raw: string | number | undefined): number | undefined {
  if (raw === undefined) return undefined;
  const n = typeof raw === 'number' ? raw : Number.parseInt(raw.trim(), 10);
  if (!Number.isInteger(n) || n < 1 || n > 7 || (typeof raw === 'string' && !/^\d+$/.test(raw.trim()))) {
    throw new Error(`Invalid --unit "${String(raw)}". Expected integer 1..7.`);
  }
  return n;
}

function parseBooleanLiteral(raw: string, key: string): boolean {
  const norm = raw.trim().toLowerCase();
  if (norm === 'true' || norm === '1') return true;
  if (norm === 'false' || norm === '0') return false;
  throw new Error(`Capability "${key}" must be boolean (true/false), received "${raw}".`);
}

export function parseCapabilitiesInput(raw: string): Partial<AppCapabilities> {
  const trimmed = raw.trim();
  if (!trimmed) return {};
  const result: Partial<AppCapabilities> = {};

  if (trimmed.startsWith('{')) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`Invalid JSON in --capabilities: ${msg}`);
    }
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      throw new Error('--capabilities JSON must be an object.');
    }
    for (const [key, val] of Object.entries(parsed as Record<string, unknown>)) {
      if (!VALID_CAPABILITY_KEYS.has(key as keyof AppCapabilities)) {
        throw new Error(`Unknown capability key "${key}" in --capabilities.`);
      }
      if (typeof val !== 'boolean') {
        throw new Error(`Capability "${key}" must be a boolean, received ${typeof val}.`);
      }
      result[key as keyof AppCapabilities] = val;
    }
    return result;
  }

  for (const pair of trimmed.split(',')) {
    const seg = pair.trim();
    if (!seg) continue;
    const eqIdx = seg.indexOf('=');
    if (eqIdx === -1) {
      if (!VALID_CAPABILITY_KEYS.has(seg as keyof AppCapabilities)) {
        throw new Error(`Unknown capability key "${seg}" in --capabilities.`);
      }
      result[seg as keyof AppCapabilities] = true;
      continue;
    }
    const key = seg.slice(0, eqIdx).trim();
    const val = seg.slice(eqIdx + 1).trim();
    if (!VALID_CAPABILITY_KEYS.has(key as keyof AppCapabilities)) {
      throw new Error(`Unknown capability key "${key}" in --capabilities.`);
    }
    result[key as keyof AppCapabilities] = parseBooleanLiteral(val, key);
  }

  return result;
}

export function parseScaffoldCliArgs(argv: readonly string[]): {
  help: boolean;
  options?: ScaffoldModuleOptions;
} {
  if (argv.includes('--help') || argv.includes('-h')) {
    return { help: true };
  }

  let kindRaw: string | undefined;
  let domainRaw: string | undefined;
  let slugRaw: string | undefined;
  let titleRaw: string | undefined;
  let gradeRaw: string | undefined;
  let unitRaw: string | undefined;
  let routeRaw: string | undefined;
  let capabilitiesRaw: string | undefined;
  let outRootRaw: string | undefined;
  let dryRun = false;
  let writeManifest = false;

  const takeValue = (idx: number, flag: string): string => {
    const next = argv[idx + 1];
    if (next === undefined || next.startsWith('--')) {
      throw new Error(`Flag ${flag} requires a value.`);
    }
    return next;
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--dry-run') {
      dryRun = true;
      continue;
    }
    if (arg === '--write-manifest') {
      writeManifest = true;
      continue;
    }
    const eqIdx = arg.indexOf('=');
    const flag = eqIdx !== -1 ? arg.slice(0, eqIdx) : arg;
    const inlineVal = eqIdx !== -1 ? arg.slice(eqIdx + 1) : undefined;
    const readVal = () => {
      if (inlineVal !== undefined) return inlineVal;
      const v = takeValue(i, flag);
      i += 1;
      return v;
    };

    switch (flag) {
      case '--kind':
        kindRaw = readVal();
        break;
      case '--domain':
        domainRaw = readVal();
        break;
      case '--slug':
        slugRaw = readVal();
        break;
      case '--title':
        titleRaw = readVal();
        break;
      case '--grade':
        gradeRaw = readVal();
        break;
      case '--unit':
        unitRaw = readVal();
        break;
      case '--route':
        routeRaw = readVal();
        break;
      case '--capabilities':
        capabilitiesRaw = readVal();
        break;
      case '--out-root':
        outRootRaw = readVal();
        break;
      default:
        throw new Error(`Unknown CLI flag "${arg}". Run with --help for usage.`);
    }
  }

  if (!kindRaw) {
    throw new Error('Missing required flag --kind <studio|subject|tool>.');
  }
  if (!VALID_KINDS.has(kindRaw)) {
    throw new Error(`Invalid --kind "${kindRaw}". Expected studio, subject, or tool.`);
  }
  if (!slugRaw) {
    throw new Error('Missing required flag --slug <kebab-case>.');
  }
  if (!titleRaw) {
    throw new Error('Missing required flag --title <string>.');
  }

  const kind = kindRaw as ScaffoldKind;
  let domain: AppDomain | undefined;
  if (domainRaw !== undefined) {
    if (!VALID_DOMAINS.has(domainRaw)) {
      throw new Error(
        `Invalid --domain "${domainRaw}". Expected math, ela, phonics, science, game, simulation, or tool.`
      );
    }
    domain = domainRaw as AppDomain;
  }

  const grade = parseGradeInput(gradeRaw);
  const unitNumber = parseUnitInput(unitRaw);
  const capabilities = capabilitiesRaw ? parseCapabilitiesInput(capabilitiesRaw) : undefined;

  return {
    help: false,
    options: {
      kind,
      ...(domain !== undefined ? { domain } : {}),
      slug: slugRaw,
      title: titleRaw,
      ...(grade !== undefined ? { grade } : {}),
      ...(unitNumber !== undefined ? { unitNumber } : {}),
      ...(routeRaw !== undefined ? { route: routeRaw } : {}),
      ...(capabilities !== undefined ? { capabilities } : {}),
      ...(outRootRaw !== undefined ? { outRoot: outRootRaw } : {}),
      dryRun,
      writeManifest,
    },
  };
}

function resolveDefaultDomain(kind: ScaffoldKind, explicit?: AppDomain): AppDomain {
  if (explicit !== undefined) {
    if (!VALID_DOMAINS.has(explicit)) {
      throw new Error(`Invalid domain "${explicit}".`);
    }
    return explicit;
  }
  if (kind === 'studio') return 'math';
  if (kind === 'tool') return 'tool';
  throw new Error('--domain is required when --kind is "subject".');
}

function resolveCapabilities(
  kind: ScaffoldKind,
  domain: AppDomain,
  grade: GradeId | undefined,
  overrides?: Partial<AppCapabilities>
): AppCapabilities {
  let base: AppCapabilities;
  if (kind === 'tool') {
    base = {
      has4Modes: false,
      hasWorksheet: false,
      hasPrintLayout: false,
      hasReadAloud: true,
      hasBilingualGlossary: false,
    };
  } else if (domain === 'math' && kind === 'studio') {
    const resolvedGrade = grade !== undefined ? grade : 5;
    base = DEFAULT_MATH_STUDIO_CAPABILITIES(resolvedGrade);
  } else {
    base = {
      has4Modes: true,
      hasWorksheet: false,
      hasPrintLayout: false,
      hasReadAloud: true,
      hasBilingualGlossary: false,
      hasEarlyReader: grade !== undefined ? grade <= 2 : false,
      hasContainerQueryLayout: grade !== undefined ? grade >= 3 : true,
      hasDemoCustomLoader: true,
    };
  }
  return overrides ? { ...base, ...overrides } : base;
}

function resolveRoute(
  kind: ScaffoldKind,
  domain: AppDomain,
  slug: string,
  grade: GradeId | undefined,
  unitNumber: number | undefined,
  explicitRoute?: string
): string {
  if (explicitRoute !== undefined) {
    const trimmed = explicitRoute.trim();
    if (!trimmed.startsWith('/')) {
      throw new Error(`Invalid route "${explicitRoute}": route must start with "/".`);
    }
    if (trimmed.length < 2 || !ROUTE_REGEX.test(trimmed)) {
      throw new Error(
        `Invalid route "${explicitRoute}": use alphanumeric segments separated by "/".`
      );
    }
    return trimmed;
  }

  if (domain === 'math' && kind === 'studio' && grade !== undefined) {
    const prefix = grade === 0 ? '/gk' : grade < 5 ? `/g${grade}` : '';
    const unitSeg = `/unit-${unitNumber ?? 1}`;
    const leafSlug = slug.replace(/^(?:gk|g[1-5])-/, '');
    return `${prefix}${unitSeg}/${leafSlug}`;
  }
  if (kind === 'tool') {
    return `/${slug}`;
  }
  return `/${domain}/${slug}`;
}

function resolveGradeDisplay(grade: GradeId | undefined): string {
  if (grade === undefined) return 'Grades K–5';
  if (grade === 0) return 'Kindergarten';
  return `Grade ${grade}`;
}

function escapeSingleQuote(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function generateEngineSource(params: {
  title: string;
  pascalSlug: string;
  camelSlug: string;
  domain: AppDomain;
  grade?: GradeId;
}): string {
  const { title, pascalSlug, camelSlug, domain, grade } = params;
  const safeTitle = escapeSingleQuote(title);
  const gradeLabel = resolveGradeDisplay(grade);

  return `export interface ${pascalSlug}Preset {
  id: string;
  label: string;
  a: number;
  b: number;
}

export interface ${pascalSlug}Step {
  title: string;
  narration: string;
  highlightTotal: number;
}

export interface ${pascalSlug}Solution {
  a: number;
  b: number;
  total: number;
  equation: string;
  steps: ${pascalSlug}Step[];
}

export interface ${pascalSlug}Feedback {
  ok: boolean;
  message: string;
}

export const ${pascalSlug.toUpperCase()}_DOMAIN = '${domain}' as const;
export const ${pascalSlug.toUpperCase()}_TITLE = '${safeTitle}';
export const ${pascalSlug.toUpperCase()}_GRADE_LABEL = '${escapeSingleQuote(gradeLabel)}';

export const ${pascalSlug.toUpperCase()}_PRESETS: readonly ${pascalSlug}Preset[] = [
  { id: 'p1', label: '3 + 4', a: 3, b: 4 },
  { id: 'p2', label: '5 + 2', a: 5, b: 2 },
  { id: 'p3', label: '6 + 4', a: 6, b: 4 },
];

export function validate${pascalSlug}Input(rawA: string, rawB: string): {
  valid: boolean;
  a: number;
  b: number;
  error?: string;
} {
  const a = Number.parseInt(rawA.trim(), 10);
  const b = Number.parseInt(rawB.trim(), 10);
  if (!Number.isFinite(a) || !Number.isFinite(b) || !/^\\d+$/.test(rawA.trim()) || !/^\\d+$/.test(rawB.trim())) {
    return { valid: false, a: 0, b: 0, error: 'Enter whole numbers from 1 to 20.' };
  }
  if (a < 1 || a > 20 || b < 1 || b > 20) {
    return { valid: false, a: 0, b: 0, error: 'Values must be between 1 and 20.' };
  }
  return { valid: true, a, b };
}

export function solve${pascalSlug}(a: number, b: number): ${pascalSlug}Solution {
  const safeA = Math.max(1, Math.min(20, Math.round(a)));
  const safeB = Math.max(1, Math.min(20, Math.round(b)));
  const total = safeA + safeB;
  const equation = \`\${safeA} + \${safeB} = \${total}\`;
  return {
    a: safeA,
    b: safeB,
    total,
    equation,
    steps: [
      {
        title: 'Start with the first part',
        narration: \`Start with \${safeA} units on the workspace.\`,
        highlightTotal: safeA,
      },
      {
        title: 'Combine the second part',
        narration: \`Combine \${safeB} more units with \${safeA}: \${safeA} + \${safeB} = \${total}.\`,
        highlightTotal: total,
      },
    ],
  };
}

export function check${pascalSlug}Answer(
  rawAnswer: string,
  expectedTotal: number
): ${pascalSlug}Feedback {
  const cleaned = rawAnswer.trim();
  if (!/^\\d+$/.test(cleaned)) {
    return { ok: false, message: 'Type a whole number to check your answer.' };
  }
  const value = Number.parseInt(cleaned, 10);
  if (value === expectedTotal) {
    return { ok: true, message: \`Correct! The combined total is \${expectedTotal}.\` };
  }
  return {
    ok: false,
    message: \`Not yet — try counting on from the first part (\${value} does not match).\`,
  };
}

export function generate${pascalSlug}SprintItem(seedOffset = 0): ${pascalSlug}Solution {
  const idxA = Math.floor(Math.random() * 9) + 1;
  const idxB = ((Math.floor(Math.random() * 9) + seedOffset) % 9) + 1;
  return solve${pascalSlug}(idxA, idxB);
}

export const ${camelSlug}EngineMeta = {
  domain: '${domain}',
  title: '${safeTitle}',
} as const;
`;
}

function generateEngineTestSource(params: {
  camelSlug: string;
  pascalSlug: string;
}): string {
  const { camelSlug, pascalSlug } = params;
  return `import { describe, expect, it } from 'vitest';
import {
  ${pascalSlug.toUpperCase()}_PRESETS,
  check${pascalSlug}Answer,
  generate${pascalSlug}SprintItem,
  solve${pascalSlug},
  validate${pascalSlug}Input,
} from './${camelSlug}.ts';

describe('${camelSlug} engine', () => {
  it('solves all curated presets deterministically with non-empty step narrations', () => {
    expect(${pascalSlug.toUpperCase()}_PRESETS.length).toBeGreaterThanOrEqual(3);
    for (const preset of ${pascalSlug.toUpperCase()}_PRESETS) {
      const sol = solve${pascalSlug}(preset.a, preset.b);
      expect(sol.total).toBe(preset.a + preset.b);
      expect(sol.equation).toBe(\`\${preset.a} + \${preset.b} = \${preset.a + preset.b}\`);
      expect(sol.steps.length).toBeGreaterThanOrEqual(2);
      for (const step of sol.steps) {
        expect(step.narration.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('validates custom inputs and checks answers cleanly', () => {
    expect(validate${pascalSlug}Input('4', '6')).toEqual({ valid: true, a: 4, b: 6 });
    expect(validate${pascalSlug}Input('abc', '6').valid).toBe(false);
    expect(check${pascalSlug}Answer('10', 10).ok).toBe(true);
    expect(check${pascalSlug}Answer('9', 10).ok).toBe(false);
  });

  it('generates bounded sprint items', () => {
    const item = generate${pascalSlug}SprintItem(2);
    expect(item.total).toBe(item.a + item.b);
    expect(check${pascalSlug}Answer(String(item.total), item.total).ok).toBe(true);
  });
});
`;
}

function generateWorksheetSource(params: {
  pascalSlug: string;
  title: string;
  grade?: GradeId;
  unitNumber?: number;
}): string {
  const { pascalSlug, title, grade, unitNumber } = params;
  const safeTitle = escapeSingleQuote(title);
  const resolvedGrade = grade !== undefined ? grade : 5;
  const unitLabel = `Unit ${unitNumber ?? 1}`;

  if (resolvedGrade <= 2) {
    const ccss = resolvedGrade === 0 ? 'K.OA.A.1' : resolvedGrade === 1 ? '1.OA.C.6' : '2.OA.B.2';
    const gradeText = resolvedGrade === 0 ? 'Kindergarten' : `Grade ${resolvedGrade}`;
    return `import type { WorksheetProblem, WorksheetSpec, WorksheetVisual } from '../../components/worksheet/types.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function build${pascalSlug}Worksheet(): WorksheetSpec {
  const used = new Set<string>();
  const problems: WorksheetProblem[] = [];

  for (let i = 0; i < 6; i++) {
    let a = 3 + (i % 4);
    let b = 2 + (i % 3);
    for (let attempt = 0; attempt < 50; attempt++) {
      const candA = randInt(2, 6);
      const candB = randInt(1, Math.min(4, 10 - candA));
      const key = \`\${candA}+\${candB}\`;
      if (used.has(key)) continue;
      used.add(key);
      a = candA;
      b = candB;
      break;
    }

    const total = a + b;
    const visual: WorksheetVisual = {
      kind: 'ten-frame',
      frameSize: 10,
      filledA: a,
      filledB: b,
      hideCount: true,
    };

    problems.push({
      id: i + 1,
      prompt: \`Add \${a} + \${b} using the 10-frame.\`,
      answer: String(total),
      stepsSummary: \`Start with \${a} counters and add \${b} more: \${a} + \${b} = \${total}.\`,
      visual,
    });
  }

  return {
    title: '${safeTitle}',
    subtitle: '${gradeText} · ${unitLabel} · ${ccss}',
    directions: 'Count the two groups on the 10-frame and write the total sum.',
    columns: 2,
    problems,
  };
}
`;
  }

  if (resolvedGrade === 3) {
    return `import type { WorksheetProblem, WorksheetSpec, WorksheetVisual } from '../../components/worksheet/types.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function build${pascalSlug}Worksheet(): WorksheetSpec {
  const used = new Set<string>();
  const problems: WorksheetProblem[] = [];

  for (let i = 0; i < 6; i++) {
    let groups = 2 + (i % 4);
    let size = 3 + (i % 5);
    for (let attempt = 0; attempt < 50; attempt++) {
      const g = randInt(2, 8);
      const s = randInt(2, 8);
      const key = \`\${g}x\${s}\`;
      if (used.has(key)) continue;
      used.add(key);
      groups = g;
      size = s;
      break;
    }

    const product = groups * size;
    const visual: WorksheetVisual = {
      kind: 'g3-equal-groups',
      variant: 'groups',
      groups,
      size,
      itemLabel: 'stars',
    };

    problems.push({
      id: i + 1,
      prompt: \`Find the total number of stars in \${groups} equal groups of \${size}.\`,
      answer: \`\${groups} × \${size} = \${product}\`,
      stepsSummary: \`Multiply \${groups} groups of \${size}: \${groups} × \${size} = \${product}.\`,
      visual,
    });
  }

  return {
    title: '${safeTitle}',
    subtitle: 'Grade 3 · ${unitLabel} · 3.OA.A.1',
    directions: 'Count the equal groups and items in each group, then write the total product.',
    columns: 2,
    problems,
  };
}
`;
  }

  if (resolvedGrade === 4) {
    return `import type { WorksheetProblem, WorksheetSpec, WorksheetVisual } from '../../components/worksheet/types.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function build${pascalSlug}Worksheet(): WorksheetSpec {
  const used = new Set<string>();
  const problems: WorksheetProblem[] = [];

  for (let i = 0; i < 6; i++) {
    let a = 12 + i * 3;
    let b = 3 + (i % 5);
    for (let attempt = 0; attempt < 50; attempt++) {
      const candA = randInt(12, 48);
      const candB = randInt(3, 8);
      const key = \`\${candA}x\${candB}\`;
      if (used.has(key)) continue;
      used.add(key);
      a = candA;
      b = candB;
      break;
    }

    const product = a * b;
    const tens = Math.floor(a / 10) * 10;
    const ones = a % 10;
    const visual: WorksheetVisual = {
      kind: 'g4-multi-digit-ops',
      variant: 'area-1d',
      a,
      b,
    };

    problems.push({
      id: i + 1,
      prompt: \`Multiply \${a} × \${b} using the area model.\`,
      answer: String(product),
      stepsSummary: \`\${tens} × \${b} = \${tens * b} and \${ones} × \${b} = \${ones * b}; \${tens * b} + \${ones * b} = \${product}.\`,
      visual,
    });
  }

  return {
    title: '${safeTitle}',
    subtitle: 'Grade 4 · ${unitLabel} · 4.NBT.B.5',
    directions: 'Break apart the multi-digit factor by place value and add the partial products.',
    columns: 2,
    problems,
  };
}
`;
  }

  return `import type { WorksheetProblem, WorksheetSpec, WorksheetVisual } from '../../components/worksheet/types.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function build${pascalSlug}Worksheet(): WorksheetSpec {
  const used = new Set<string>();
  const problems: WorksheetProblem[] = [];

  for (let i = 0; i < 6; i++) {
    let a = 21 + i * 4;
    let b = 12 + i * 2;
    for (let attempt = 0; attempt < 50; attempt++) {
      const candA = randInt(21, 49);
      const candB = randInt(12, 29);
      const key = \`\${candA}x\${candB}\`;
      if (used.has(key)) continue;
      used.add(key);
      a = candA;
      b = candB;
      break;
    }

    const tensA = Math.floor(a / 10) * 10;
    const onesA = a % 10;
    const tensB = Math.floor(b / 10) * 10;
    const onesB = b % 10;
    const product = a * b;

    const visual: WorksheetVisual = {
      kind: 'whole-multiply',
      a,
      b,
      colLabels: [String(tensA), String(onesA)],
      rowLabels: [String(tensB), String(onesB)],
    };

    problems.push({
      id: i + 1,
      prompt: \`Multiply \${a} × \${b} using the area model.\`,
      answer: String(product),
      stepsSummary: \`Compute the four partial products for (\${tensA} + \${onesA}) × (\${tensB} + \${onesB}) and sum to \${product}.\`,
      visual,
    });
  }

  return {
    title: '${safeTitle}',
    subtitle: 'Grade 5 · ${unitLabel} · 5.NBT.B.5',
    directions: 'Find each partial product inside the area model, then add them to get the final product.',
    columns: 2,
    problems,
  };
}
`;
}

function generateStudioSource(params: {
  pascalSlug: string;
  camelSlug: string;
  title: string;
  domain: AppDomain;
  grade?: GradeId;
  unitNumber?: number;
  capabilities: AppCapabilities;
}): string {
  const { pascalSlug, camelSlug, title, domain, grade, unitNumber, capabilities } = params;
  const engineSubdir = domain === 'math' ? 'math' : domain;
  const safeTitle = escapeSingleQuote(title);
  const resolvedGrade: GradeId =
    grade !== undefined ? grade : capabilities.hasEarlyReader ? 0 : 3;
  const upperPrefix = pascalSlug.toUpperCase();
  const hasWorksheet = capabilities.hasWorksheet;
  const hasEarlyReader = capabilities.hasEarlyReader === true;

  if (!capabilities.has4Modes) {
    return `import { useState } from 'react';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import {
  ${upperPrefix}_PRESETS,
  solve${pascalSlug},
} from '../../${engineSubdir}/${camelSlug}.ts';

interface ${pascalSlug}StudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

export function ${pascalSlug}Studio({ params, updateParams }: ${pascalSlug}StudioProps) {
  const initialA = Number.parseInt(params.a ?? '', 10);
  const [a, setA] = useState<number>(
    Number.isFinite(initialA) && initialA >= 1 && initialA <= 20 ? initialA : ${upperPrefix}_PRESETS[0].a
  );
  const [b, setB] = useState<number>(${upperPrefix}_PRESETS[0].b);
  const sol = solve${pascalSlug}(a, b);

  return (
    <main className="@container mx-auto max-w-6xl px-3 py-4 sm:px-5">
      <div className="studio-card rounded-3xl p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">${safeTitle}</h1>
            <p className="text-sm text-slate-600">{sol.equation}</p>
          </div>
          <SpeakButton text={sol.steps[sol.steps.length - 1]?.narration ?? sol.equation} />
        </div>
        <div className="grid grid-cols-1 gap-4 @min-[640px]:grid-cols-2">
          <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-4">
            <p className="text-sm font-bold text-slate-800">Part A: {a}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {${upperPrefix}_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setA(preset.a);
                    setB(preset.b);
                    updateParams({ a: String(preset.a), b: String(preset.b) });
                  }}
                  className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-800"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-sm font-bold text-emerald-900">{sol.equation}</p>
            <p className="mt-1 text-sm text-emerald-800">{sol.steps[1]?.narration}</p>
          </div>
        </div>
      </div>
    </main>
  );
}
`;
  }

  const worksheetImport = hasWorksheet
    ? `import { build${pascalSlug}Worksheet } from './worksheet.ts';\n`
    : '';
  const worksheetBuilderExpr = hasWorksheet
    ? `build${pascalSlug}Worksheet`
    : `() => ({
      title: '${safeTitle}',
      subtitle: '${escapeSingleQuote(resolveGradeDisplay(grade))} · Unit ${unitNumber ?? 1}',
      directions: 'Solve each problem using the visual workspace.',
      columns: 2 as const,
      problems: [],
    })`;

  return `import { useCallback, useMemo, useState } from 'react';
${hasEarlyReader ? "import { EarlyReaderToggle } from '../../components/EarlyReaderToggle.tsx';\n" : ''}import { ModeSwitcher, type ColorKeyItem } from '../../components/ModeSwitcher.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import {
  INITIAL_SPRINT_STATS,
  SprintScoreboard,
  type SprintStats,
} from '../../components/SprintScoreboard.tsx';
import { useStudioShell } from '../../hooks/useStudioShell.ts';
import {
  ${upperPrefix}_PRESETS,
  check${pascalSlug}Answer,
  generate${pascalSlug}SprintItem,
  solve${pascalSlug},
  validate${pascalSlug}Input,
} from '../../${engineSubdir}/${camelSlug}.ts';
${worksheetImport}
const COLOR_KEY: ColorKeyItem[] = [
  { label: 'First Part', swatchClass: 'role-slate' },
  { label: 'Second Part', swatchClass: 'role-amber' },
  { label: 'Combined Total', swatchClass: 'role-emerald' },
];

interface ${pascalSlug}StudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

export function ${pascalSlug}Studio({ params, updateParams }: ${pascalSlug}StudioProps) {
  const [partA, setPartA] = useState<number>(${upperPrefix}_PRESETS[0].a);
  const [partB, setPartB] = useState<number>(${upperPrefix}_PRESETS[0].b);
  const [customA, setCustomA] = useState<string>(String(${upperPrefix}_PRESETS[0].a));
  const [customB, setCustomB] = useState<string>(String(${upperPrefix}_PRESETS[0].b));
  const [customError, setCustomError] = useState<string | null>(null);

  const [guidedAnswer, setGuidedAnswer] = useState<string>('');
  const [guidedFeedback, setGuidedFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [showGuidedStep, setShowGuidedStep] = useState<boolean>(false);

  const [sprintItem, setSprintItem] = useState(() => solve${pascalSlug}(4, 5));
  const [sprintAnswer, setSprintAnswer] = useState<string>('');
  const [sprintFeedback, setSprintFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);

  const solution = useMemo(() => solve${pascalSlug}(partA, partB), [partA, partB]);

  const shell = useStudioShell({
    grade: ${resolvedGrade},
    params,
    updateParams,
    buildWorksheet: ${worksheetBuilderExpr},
    defaultMode: 'explore',
    demoStepCount: solution.steps.length,
    earlyReaderOverride: ${hasEarlyReader ? 'true' : 'false'},
    speechText: solution.steps[solution.steps.length - 1]?.narration ?? solution.equation,
  });

  const {
    mode,
    setMode,
    demoStep,
    autoPlay,
    setAutoPlay,
    stepDemoPrev,
    stepDemoNext,
    resetDemo,
    earlyReaderMode,${hasEarlyReader ? '\n    setEarlyReaderMode,' : ''}${hasWorksheet ? '\n    triggerPrint,\n    triggerDownloadPdf,\n    pdfLoading,' : ''}
    printOverlay,
    playSound,
  } = shell;

  const activeDemoStep = solution.steps[Math.min(demoStep, solution.steps.length - 1)];

  const handleLoadCustom = useCallback(() => {
    const check = validate${pascalSlug}Input(customA, customB);
    if (!check.valid) {
      setCustomError(check.error ?? 'Enter valid numbers.');
      playSound('nudge');
      return;
    }
    setCustomError(null);
    setPartA(check.a);
    setPartB(check.b);
    resetDemo();
    playSound('click');
  }, [customA, customB, playSound, resetDemo]);

  const handleCheckGuided = useCallback(() => {
    const res = check${pascalSlug}Answer(guidedAnswer, solution.total);
    setGuidedFeedback(res);
    playSound(res.ok ? 'correct' : 'nudge');
  }, [guidedAnswer, playSound, solution.total]);

  const handleCheckSprint = useCallback(() => {
    const res = check${pascalSlug}Answer(sprintAnswer, sprintItem.total);
    setSprintFeedback(res);
    setSprintStats((prev) => ({
      score: prev.score + (res.ok ? 10 : 0),
      streak: res.ok ? prev.streak + 1 : 0,
      attempts: prev.attempts + 1,
      correct: prev.correct + (res.ok ? 1 : 0),
      solved: prev.solved + (res.ok ? 1 : 0),
    }));
    playSound(res.ok ? 'correct' : 'nudge');
  }, [playSound, sprintAnswer, sprintItem.total]);

  const handleNextSprint = useCallback(() => {
    setSprintItem((prev) => generate${pascalSlug}SprintItem(prev.total));
    setSprintAnswer('');
    setSprintFeedback(null);
    playSound('click');
  }, [playSound]);

  return (
    <main className="@container mx-auto max-w-6xl px-3 py-4 sm:px-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <ModeSwitcher
          mode={mode}
          onChange={setMode}
          colorKey={COLOR_KEY}${hasWorksheet ? '\n          onPrintWorksheet={triggerPrint}\n          onDownloadPdf={triggerDownloadPdf}\n          pdfLoading={pdfLoading}' : ''}
        />
        <div className="flex flex-wrap items-center gap-2">
          ${
            hasEarlyReader
              ? `<EarlyReaderToggle
            enabled={earlyReaderMode}
            onToggle={() => setEarlyReaderMode(!earlyReaderMode)}
          />`
              : ''
          }
          <SpeakButton
            text={activeDemoStep?.narration ?? solution.equation}
            label={earlyReaderMode ? 'Read to Me' : 'Listen'}
            prominent={earlyReaderMode}
          />
        </div>
      </div>

      {mode === 'explore' && (
        <section className="studio-card rounded-3xl p-4 sm:p-6">
          <div className="grid grid-cols-1 gap-4 @min-[640px]:grid-cols-2">
            <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-4">
              <h2 className="text-base font-extrabold text-slate-900">Build Parts</h2>
              <p className="mt-1 text-sm text-slate-600">
                Adjust Part A ({partA}) and Part B ({partB}) to explore {solution.equation}.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPartA((v) => Math.min(20, v + 1));
                    playSound('click');
                  }}
                  className="min-h-[48px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800"
                >
                  +1 Part A
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPartB((v) => Math.min(20, v + 1));
                    playSound('click');
                  }}
                  className="min-h-[48px] rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-bold text-amber-900"
                >
                  +1 Part B
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPartA(${upperPrefix}_PRESETS[0].a);
                    setPartB(${upperPrefix}_PRESETS[0].b);
                    playSound('click');
                  }}
                  className="min-h-[48px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700"
                >
                  Reset
                </button>
              </div>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
              <div className="text-xs font-extrabold uppercase tracking-wide text-emerald-800">
                Live Model
              </div>
              <div className="mt-2 text-2xl font-extrabold tabular-nums text-emerald-950">
                {solution.equation}
              </div>
              <p className="mt-2 text-sm text-emerald-900">{activeDemoStep?.narration}</p>
            </div>
          </div>
        </section>
      )}

      {mode === 'demo' && (
        <section className="studio-card rounded-3xl p-4 sm:p-6">
          <div className="grid grid-cols-1 gap-4 @min-[640px]:grid-cols-2">
            <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-4">
              <div className="flex flex-wrap gap-2">
                {${upperPrefix}_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setPartA(preset.a);
                      setPartB(preset.b);
                      setCustomA(String(preset.a));
                      setCustomB(String(preset.b));
                      setCustomError(null);
                      resetDemo();
                    }}
                    className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-800"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  aria-label="Custom part A"
                  value={customA}
                  onChange={(e) => setCustomA(e.target.value)}
                  className="min-h-[44px] w-20 rounded-xl border border-slate-300 bg-white px-3 text-sm font-bold tabular-nums text-slate-900"
                />
                <input
                  type="text"
                  aria-label="Custom part B"
                  value={customB}
                  onChange={(e) => setCustomB(e.target.value)}
                  className="min-h-[44px] w-20 rounded-xl border border-slate-300 bg-white px-3 text-sm font-bold tabular-nums text-slate-900"
                />
                <button
                  type="button"
                  onClick={handleLoadCustom}
                  className="min-h-[44px] rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white"
                >
                  Load
                </button>
              </div>
              {customError && <p className="mt-2 text-sm font-bold text-rose-700">{customError}</p>}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-extrabold uppercase tracking-wide text-slate-500">
                Step {demoStep + 1} of {solution.steps.length}: {activeDemoStep?.title}
              </div>
              <p
                className={
                  earlyReaderMode
                    ? 'mt-2 text-base font-black text-slate-900'
                    : 'mt-2 text-base font-bold text-slate-900'
                }
              >
                {activeDemoStep?.narration}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={stepDemoPrev}
                  disabled={demoStep === 0}
                  className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-800 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={stepDemoNext}
                  disabled={demoStep >= solution.steps.length - 1}
                  className="min-h-[44px] rounded-xl bg-teal-700 px-3 py-2 text-sm font-bold text-white disabled:opacity-40"
                >
                  Next
                </button>
                <button
                  type="button"
                  onClick={() => setAutoPlay((p) => !p)}
                  className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-800"
                >
                  {autoPlay ? 'Pause' : 'Auto-Play'}
                </button>
                <button
                  type="button"
                  onClick={resetDemo}
                  className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-800"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {mode === 'guided' && (
        <section className="studio-card rounded-3xl p-4 sm:p-6">
          <div className="grid grid-cols-1 gap-4 @min-[640px]:grid-cols-2">
            <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-4">
              <h2
                className={
                  earlyReaderMode
                    ? 'text-base font-black text-slate-900'
                    : 'text-base font-extrabold text-slate-900'
                }
              >
                Find the total for {partA} + {partB}
              </h2>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  aria-label="Guided answer"
                  value={guidedAnswer}
                  onChange={(e) => setGuidedAnswer(e.target.value)}
                  className="min-h-[48px] w-28 rounded-xl border border-slate-300 bg-white px-3 text-base font-bold tabular-nums text-slate-900"
                />
                <button
                  type="button"
                  onClick={handleCheckGuided}
                  className="min-h-[48px] rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white"
                >
                  Check
                </button>
                <button
                  type="button"
                  onClick={() => setShowGuidedStep((prev) => !prev)}
                  className="min-h-[48px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800"
                >
                  Show Step
                </button>
              </div>
              {guidedFeedback && (
                <p
                  className={
                    guidedFeedback.ok
                      ? 'mt-3 text-sm font-bold text-emerald-800'
                      : 'mt-3 text-sm font-bold text-rose-800'
                  }
                >
                  {guidedFeedback.message}
                </p>
              )}
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-extrabold uppercase tracking-wide text-slate-500">
                Guided Hint
              </div>
              <p className="mt-2 text-sm text-slate-700">
                {showGuidedStep
                  ? \`Count on \${partB} more from \${partA}.\`
                  : 'Combine the two parts and enter the total.'}
              </p>
            </div>
          </div>
        </section>
      )}

      {mode === 'sprint' && (
        <section className="studio-card rounded-3xl p-4 sm:p-6">
          <div className="mb-4">
            <SprintScoreboard
              stats={sprintStats}
              onReset={() => setSprintStats(INITIAL_SPRINT_STATS)}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 @min-[640px]:grid-cols-2">
            <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-4">
              <div className="text-lg font-extrabold tabular-nums text-slate-900">
                {sprintItem.a} + {sprintItem.b} = ?
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  aria-label="Sprint answer"
                  value={sprintAnswer}
                  onChange={(e) => setSprintAnswer(e.target.value)}
                  className="min-h-[48px] w-28 rounded-xl border border-slate-300 bg-white px-3 text-base font-bold tabular-nums text-slate-900"
                />
                <button
                  type="button"
                  onClick={handleCheckSprint}
                  className="min-h-[48px] rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white"
                >
                  Check
                </button>
                <button
                  type="button"
                  onClick={handleNextSprint}
                  className="min-h-[48px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800"
                >
                  New Problem
                </button>
              </div>
              {sprintFeedback && (
                <p
                  className={
                    sprintFeedback.ok
                      ? 'mt-3 text-sm font-bold text-emerald-800'
                      : 'mt-3 text-sm font-bold text-rose-800'
                  }
                >
                  {sprintFeedback.message}
                </p>
              )}
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-sm text-slate-700">
                Practice quick problems with in-memory score tracking only.
              </p>
            </div>
          </div>
        </section>
      )}

      {printOverlay}
    </main>
  );
}
`;
}

function generateToolPageSource(params: {
  pascalSlug: string;
  camelSlug: string;
  title: string;
  domain: AppDomain;
}): string {
  const { pascalSlug, camelSlug, title, domain } = params;
  const engineSubdir = domain === 'math' ? 'math' : domain;
  const safeTitle = escapeSingleQuote(title);
  const upperPrefix = pascalSlug.toUpperCase();

  return `import { useState } from 'react';
import { SpeakButton } from '../components/SpeakButton.tsx';
import {
  ${upperPrefix}_PRESETS,
  check${pascalSlug}Answer,
  solve${pascalSlug},
} from '../${engineSubdir}/${camelSlug}.ts';

export interface ${pascalSlug}PageProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
  onNavigate?: (path: string, params?: Record<string, string>) => void;
}

export function ${pascalSlug}Page({ params, updateParams }: ${pascalSlug}PageProps) {
  const parsedA = Number.parseInt(params.a ?? '', 10);
  const parsedB = Number.parseInt(params.b ?? '', 10);
  const [a, setA] = useState<number>(
    Number.isFinite(parsedA) && parsedA >= 1 && parsedA <= 20 ? parsedA : ${upperPrefix}_PRESETS[0].a
  );
  const [b, setB] = useState<number>(
    Number.isFinite(parsedB) && parsedB >= 1 && parsedB <= 20 ? parsedB : ${upperPrefix}_PRESETS[0].b
  );
  const [answer, setAnswer] = useState<string>('');
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const solution = solve${pascalSlug}(a, b);

  return (
    <main className="@container mx-auto max-w-6xl px-3 py-4 sm:px-5">
      <section className="studio-card rounded-3xl p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">${safeTitle}</h1>
            <p className="text-sm text-slate-600">Interactive classroom tool</p>
          </div>
          <SpeakButton text={solution.steps[solution.steps.length - 1]?.narration ?? solution.equation} />
        </div>

        <div className="grid grid-cols-1 gap-4 @min-[640px]:grid-cols-2">
          <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-4">
            <div className="text-sm font-bold text-slate-800">Presets</div>
            <div className="mt-2 flex flex-wrap gap-2">
              {${upperPrefix}_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setA(preset.a);
                    setB(preset.b);
                    setAnswer('');
                    setFeedback(null);
                    updateParams({ a: String(preset.a), b: String(preset.b) });
                  }}
                  className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-800"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="text-lg font-extrabold tabular-nums text-slate-900">
              {solution.a} + {solution.b} = ?
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <input
                type="text"
                aria-label="Tool answer"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                className="min-h-[44px] w-28 rounded-xl border border-slate-300 bg-white px-3 text-sm font-bold tabular-nums text-slate-900"
              />
              <button
                type="button"
                onClick={() => setFeedback(check${pascalSlug}Answer(answer, solution.total))}
                className="min-h-[44px] rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white"
              >
                Check
              </button>
            </div>
            {feedback && (
              <p
                className={
                  feedback.ok
                    ? 'mt-3 text-sm font-bold text-emerald-800'
                    : 'mt-3 text-sm font-bold text-rose-800'
                }
              >
                {feedback.message}
              </p>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
`;
}

function generateDomainPluginSource(domain: AppDomain): string {
  const displayTitle = domain.toUpperCase();
  const engineDir = domain === 'math' ? 'src/math' : `src/${domain}`;

  return `import type { AppModuleEntry } from '../../data/appRegistry.ts';
import type {
  AuditCheckContext,
  AuditCheckOutcome,
  DomainAuditPlugin,
  NodeFsLike,
  NodePathLike,
  NodeProcessLike,
} from '../types.ts';

function getNodeBuiltin<T>(id: string): T | undefined {
  const proc = (globalThis as { process?: NodeProcessLike }).process;
  return proc?.getBuiltinModule?.(id) as T | undefined;
}

function collectDomainFiles(
  ctx: AuditCheckContext,
  modules: readonly AppModuleEntry[]
): { files: Array<{ rel: string; content: string }>; missing: string[] } {
  const fsMod = getNodeBuiltin<NodeFsLike>('node:fs');
  const pathMod = getNodeBuiltin<NodePathLike>('node:path');
  if (!fsMod || !pathMod) return { files: [], missing: [] };

  const files: Array<{ rel: string; content: string }> = [];
  const missing: string[] = [];
  const seen = new Set<string>();

  for (const mod of modules) {
    if (mod.componentPath) {
      const abs = pathMod.join(ctx.repoRoot, ...mod.componentPath.split('/'));
      if (!fsMod.existsSync(abs)) {
        missing.push(\`Missing componentPath for \${mod.id}: \${mod.componentPath}\`);
      } else if (!seen.has(mod.componentPath)) {
        seen.add(mod.componentPath);
        files.push({ rel: mod.componentPath, content: fsMod.readFileSync(abs, 'utf8') });
      }
    }
  }

  return { files, missing };
}

export const domainPlugin: DomainAuditPlugin = {
  id: '${domain}',
  domain: '${domain}',
  displayName: '${displayTitle} Domain Plugin',
  description:
    'Validates ${displayTitle} module metadata, engine test pairing, zero inline styles, and zero persistent client storage.',
  isApplicable: (ctx) => ctx.getModulesByDomain('${domain}').length > 0,
  async runChecks(ctx): Promise<AuditCheckOutcome[]> {
    const start = Date.now();
    const modules = ctx.getModulesByDomain('${domain}');
    const fsMod = getNodeBuiltin<NodeFsLike>('node:fs');
    const pathMod = getNodeBuiltin<NodePathLike>('node:path');
    const issues: string[] = [];

    if (fsMod && pathMod) {
      const absEngineDir = pathMod.join(ctx.repoRoot, ...'${engineDir}'.split('/'));
      if (fsMod.existsSync(absEngineDir)) {
        const entries = fsMod
          .readdirSync(absEngineDir, { withFileTypes: true })
          .filter((e) => e.isFile() && e.name.endsWith('.ts'))
          .map((e) => e.name);
        const fileSet = new Set(entries);
        for (const file of entries) {
          if (file.endsWith('.test.ts')) continue;
          const expectedTest = file.replace(/\\.ts$/, '.test.ts');
          if (!fileSet.has(expectedTest)) {
            issues.push(\`${engineDir}/\${file} missing paired \${expectedTest}\`);
          }
        }
      }
    }

    const { files, missing } = collectDomainFiles(ctx, modules);
    issues.push(...missing);

    for (const f of files) {
      if (/\\bstyle\\s*=\\s*(?:\\{\\{|["'])/.test(f.content)) {
        issues.push(\`\${f.rel}: inline style= attribute prohibited\`);
      }
      if (/\\b(?:localStorage|sessionStorage|indexedDB)\\b|\\bdocument\\.cookie\\b/.test(f.content)) {
        issues.push(\`\${f.rel}: persistent client storage prohibited\`);
      }
    }

    return [
      {
        id: '${domain}-domain-contract',
        name: '${displayTitle} Engine Pairing & Privacy Contract',
        layer: 'domain',
        domain: '${domain}',
        status: issues.length === 0 ? 'PASS' : 'FAIL',
        durationMs: Date.now() - start,
        checkedCount: modules.length + files.length,
        findingCount: issues.length,
        summary: \`\${modules.length} ${displayTitle} module(s) checked · \${issues.length} findings\`,
        details: issues.length > 0 ? issues : undefined,
      },
    ];
  },
};
`;
}

function formatAppModuleLiteral(entry: AppModuleEntry): string {
  const lines = [
    `  {`,
    `    id: '${escapeSingleQuote(entry.id)}',`,
    `    path: '${escapeSingleQuote(entry.path)}',`,
    `    title: '${escapeSingleQuote(entry.title)}',`,
    `    domain: '${entry.domain}',`,
    `    kind: '${entry.kind}',`,
    ...(entry.grade !== undefined ? [`    grade: ${entry.grade},`] : []),
    ...(entry.unitId ? [`    unitId: '${escapeSingleQuote(entry.unitId)}',`] : []),
    ...(entry.unitNumber !== undefined ? [`    unitNumber: ${entry.unitNumber},`] : []),
    ...(entry.unitDir ? [`    unitDir: '${escapeSingleQuote(entry.unitDir)}',`] : []),
    ...(entry.componentPath ? [`    componentPath: '${escapeSingleQuote(entry.componentPath)}',`] : []),
    ...(entry.exportName ? [`    exportName: '${escapeSingleQuote(entry.exportName)}',`] : []),
    `    capabilities: ${JSON.stringify(entry.capabilities)},`,
    `  },`,
  ];
  return lines.join('\n');
}

function formatSubjectDefinitionLiteral(subject: SubjectDefinition): string {
  return [
    `  {`,
    `    id: '${subject.id}',`,
    `    label: '${escapeSingleQuote(subject.label)}',`,
    `    basePath: '${escapeSingleQuote(subject.basePath)}',`,
    `    enabled: ${subject.enabled},`,
    ...(subject.engineDir ? [`    engineDir: '${escapeSingleQuote(subject.engineDir)}',`] : []),
    `    defaultCapabilities: ${JSON.stringify(subject.defaultCapabilities)},`,
    `    modules: [],`,
    `  },`,
  ].join('\n');
}

function insertIntoExportArray(
  source: string,
  exportName: string,
  itemSnippet: string
): { updated: string; changed: boolean } {
  const declRe = new RegExp(`\\bexport\\s+const\\s+${exportName}\\b[^=]*=\\s*\\[`);
  const match = declRe.exec(source);
  if (!match) {
    throw new Error(`Could not locate export const ${exportName} = [...]`);
  }
  const openIdx = match.index + match[0].length - 1;
  let depth = 0;
  let quote: "'" | '"' | '`' | null = null;
  let closeIdx = -1;
  for (let i = openIdx; i < source.length; i++) {
    const ch = source[i];
    if (quote) {
      if (ch === '\\') {
        i += 1;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
      continue;
    }
    if (ch === '[') depth += 1;
    else if (ch === ']') {
      depth -= 1;
      if (depth === 0) {
        closeIdx = i;
        break;
      }
    }
  }
  if (closeIdx === -1) {
    throw new Error(`Unclosed array literal for ${exportName}`);
  }
  const inner = source.slice(openIdx + 1, closeIdx);
  const needsLeadingNewline = inner.trim().length === 0 || !inner.endsWith('\n');
  const insertion = `${needsLeadingNewline ? '\n' : ''}${itemSnippet}\n`;
  return {
    updated: source.slice(0, closeIdx) + insertion + source.slice(closeIdx),
    changed: true,
  };
}

function patchAppRegistrySource(
  source: string,
  entry: AppModuleEntry,
  subject?: SubjectDefinition
): { updated: string; changed: boolean } {
  let current = source;
  let changed = false;

  if (subject && !new RegExp(`\\bid\\s*:\\s*['"]${subject.id}['"]`).test(current)) {
    const subRes = insertIntoExportArray(
      current,
      'EXTRA_SUBJECTS',
      formatSubjectDefinitionLiteral(subject)
    );
    current = subRes.updated;
    changed = changed || subRes.changed;
  }

  if (!new RegExp(`\\bpath\\s*:\\s*['"]${entry.path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}['"]`).test(current)) {
    const modRes = insertIntoExportArray(
      current,
      'EXTRA_APP_MODULES',
      formatAppModuleLiteral(entry)
    );
    current = modRes.updated;
    changed = changed || modRes.changed;
  }

  return { updated: current, changed };
}

function patchStudioRoutesSource(params: {
  source: string;
  route: string;
  domain: AppDomain;
  grade?: GradeId;
  slug: string;
  pascalSlug: string;
  capabilities: AppCapabilities;
}): { updated: string; changed: boolean } {
  const { source, route, domain, grade, slug, pascalSlug, capabilities } = params;
  const escapedRoute = route.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (new RegExp(`\\bpath\\s*:\\s*['"]${escapedRoute}['"]`).test(source)) {
    return { updated: source, changed: false };
  }

  const lazyName = `${pascalSlug}StudioLazy`;
  const lazyDecl = `const ${lazyName} = retryableLazy(() =>\n  import('../units/${slug}/${pascalSlug}Studio.tsx').then((m) => ({\n    default: m.${pascalSlug}Studio,\n  }))\n);\n\n`;

  if (domain === 'math') {
    const listAnchor = source.indexOf('export const STUDIO_ROUTE_LIST');
    if (listAnchor === -1) {
      throw new Error('Could not locate export const STUDIO_ROUTE_LIST in studioRoutes.ts');
    }
    let updated = source.slice(0, listAnchor) + lazyDecl + source.slice(listAnchor);
    const extraSpreadMarker = '...EXTRA_STUDIO_ROUTES.map(defineStudioRoute),';
    const markerIdx = updated.indexOf(extraSpreadMarker);
    if (markerIdx === -1) {
      throw new Error('Could not locate EXTRA_STUDIO_ROUTES spread in STUDIO_ROUTE_LIST');
    }
    const routeSnippet = `  defineStudioRoute({ path: '${escapeSingleQuote(route)}', ${
      grade !== undefined ? `grade: ${grade}, ` : ''
    }component: ${lazyName} }),\n  `;
    updated = updated.slice(0, markerIdx) + routeSnippet + updated.slice(markerIdx);
    return { updated, changed: true };
  }

  const extraAnchor = source.indexOf('export const EXTRA_STUDIO_ROUTES');
  if (extraAnchor === -1) {
    throw new Error('Could not locate export const EXTRA_STUDIO_ROUTES in studioRoutes.ts');
  }
  const withLazy = source.slice(0, extraAnchor) + lazyDecl + source.slice(extraAnchor);
  const extraEntrySnippet = [
    `  {`,
    `    path: '${escapeSingleQuote(route)}',`,
    `    domain: '${domain}',`,
    ...(grade !== undefined ? [`    grade: ${grade},`] : []),
    `    capabilities: ${JSON.stringify(capabilities)},`,
    `    component: ${lazyName},`,
    `  },`,
  ].join('\n');
  const updated = insertIntoExportArray(withLazy, 'EXTRA_STUDIO_ROUTES', extraEntrySnippet).updated;
  return { updated, changed: true };
}

function patchCurriculumSource(params: {
  source: string;
  grade: GradeId;
  unitNumber: number;
  title: string;
  route: string;
}): { updated: string; changed: boolean } {
  const { source, grade, unitNumber, title, route } = params;
  const escapedRoute = route.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (new RegExp(`\\bpath\\s*:\\s*['"]${escapedRoute}['"]`).test(source)) {
    return { updated: source, changed: false };
  }

  const gradeListAnchor = source.indexOf('export const GRADE_LIST');
  if (gradeListAnchor === -1) {
    throw new Error('Could not locate export const GRADE_LIST in curriculum.ts');
  }
  const gradeAnchorRe = new RegExp(`\\bgrade\\s*:\\s*${grade}\\b`, 'g');
  gradeAnchorRe.lastIndex = gradeListAnchor;
  const gradeMatch = gradeAnchorRe.exec(source);
  if (!gradeMatch) {
    throw new Error(`Could not locate grade: ${grade} inside GRADE_LIST in curriculum.ts`);
  }

  const unitAnchorRe = new RegExp(`\\bunitNumber\\s*:\\s*${unitNumber}\\b`, 'g');
  unitAnchorRe.lastIndex = gradeMatch.index;
  const unitMatch = unitAnchorRe.exec(source);
  if (!unitMatch) {
    throw new Error(`Could not locate unitNumber: ${unitNumber} under grade: ${grade} in curriculum.ts`);
  }

  const studiosKeyIdx = source.indexOf('studios:', unitMatch.index);
  if (studiosKeyIdx === -1) {
    throw new Error(`Could not locate studios: under grade ${grade} unit ${unitNumber}`);
  }
  const openIdx = source.indexOf('[', studiosKeyIdx);
  let depth = 0;
  let quote: "'" | '"' | '`' | null = null;
  let closeIdx = -1;
  for (let i = openIdx; i < source.length; i++) {
    const ch = source[i];
    if (quote) {
      if (ch === '\\') {
        i += 1;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
      continue;
    }
    if (ch === '[') depth += 1;
    else if (ch === ']') {
      depth -= 1;
      if (depth === 0) {
        closeIdx = i;
        break;
      }
    }
  }
  if (closeIdx === -1) {
    throw new Error(`Unclosed studios array under grade ${grade} unit ${unitNumber}`);
  }

  const ccssPrefix = grade === 0 ? 'K' : String(grade);
  const safeTitle = escapeSingleQuote(title);
  const studioDef = [
    `          {`,
    `            title: '${safeTitle}',`,
    `            standardTag: '${ccssPrefix}.OA.A.1',`,
    `            standardsFull: '${ccssPrefix}.OA.A.1',`,
    `            skillsSummary: '${safeTitle} interactive modeling and practice',`,
    `            desc: 'Explore ${safeTitle} with visual modeling, step-through demo, guided builder, and sprint.',`,
    `            path: '${escapeSingleQuote(route)}',`,
    `            primaryMode: 'explore',`,
    `            accentBox: 'border-teal-300 bg-teal-50 text-teal-800',`,
    `            primaryBtn: 'bg-teal-700 hover:bg-teal-800',`,
    `            icon: Sparkles,`,
    `          },`,
  ].join('\n');

  return {
    updated: source.slice(0, closeIdx) + `\n${studioDef}\n        ` + source.slice(closeIdx),
    changed: true,
  };
}

function patchArithmeticChainAuditSource(params: {
  source: string;
  route: string;
  camelSlug: string;
  pascalSlug: string;
}): { updated: string; changed: boolean } {
  const { source, route, camelSlug, pascalSlug } = params;
  const escapedRoute = route.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (new RegExp(`['"]${escapedRoute}['"]\\s*:`).test(source)) {
    return { updated: source, changed: false };
  }

  const importSnippet = `import {\n  ${pascalSlug.toUpperCase()}_PRESETS,\n  check${pascalSlug}Answer,\n  generate${pascalSlug}SprintItem,\n  solve${pascalSlug},\n} from './${camelSlug}.ts';\n`;
  const firstExportIdx = source.indexOf('export interface ArithmeticChainFailure');
  if (firstExportIdx === -1) {
    throw new Error('Could not locate ArithmeticChainFailure in arithmeticChainAudit.ts');
  }

  const auditorFnName = `audit${pascalSlug}`;
  const auditorFn = `function ${auditorFnName}(ctx: AuditCtx): void {\n  for (const preset of ${pascalSlug.toUpperCase()}_PRESETS) {\n    ctx.bumpCase();\n    const sol = solve${pascalSlug}(preset.a, preset.b);\n    checkStepsEquations(sol.steps, \`preset-\${preset.id}\`, ctx);\n    if (sol.total !== preset.a + preset.b) {\n      failOracle(ctx, \`preset-\${preset.id}\`, \`Expected \${preset.a + preset.b}, got \${sol.total}\`);\n    }\n    if (!check${pascalSlug}Answer(String(sol.total), sol.total).ok) {\n      failGuided(ctx, \`preset-\${preset.id}\`, 'Answer check rejected valid solution.');\n    }\n  }\n  ctx.bumpCase();\n  const sprint = generate${pascalSlug}SprintItem(1);\n  if (!check${pascalSlug}Answer(String(sprint.total), sprint.total).ok) {\n    ctx.fail({ caseId: 'sprint', category: 'sprint-generator-error', message: 'Sprint answer rejected.' });\n  }\n}\n\n`;

  const auditorsAnchor = source.indexOf('const STUDIO_AUDITORS');
  if (auditorsAnchor === -1) {
    throw new Error('Could not locate STUDIO_AUDITORS in arithmeticChainAudit.ts');
  }

  let updated = source.slice(0, firstExportIdx) + importSnippet + source.slice(firstExportIdx);
  const shiftedAnchor = updated.indexOf('const STUDIO_AUDITORS');
  updated = updated.slice(0, shiftedAnchor) + auditorFn + updated.slice(shiftedAnchor);

  const mapStart = updated.indexOf('const STUDIO_AUDITORS');
  const mapEnd = updated.indexOf('};', mapStart);
  if (mapEnd === -1) {
    throw new Error('Could not locate end of STUDIO_AUDITORS in arithmeticChainAudit.ts');
  }
  const mapEntry = `  '${escapeSingleQuote(route)}': ${auditorFnName},\n`;
  updated = updated.slice(0, mapEnd) + mapEntry + updated.slice(mapEnd);

  return { updated, changed: true };
}

function patchAppTsxExtraComponents(params: {
  source: string;
  route: string;
  pascalSlug: string;
}): { updated: string; changed: boolean } {
  const { source, route, pascalSlug } = params;
  const escapedRoute = route.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (new RegExp(`['"]${escapedRoute}['"]\\s*:`).test(source)) {
    return { updated: source, changed: false };
  }

  const lazyName = `${pascalSlug}PageLazy`;
  const lazyDecl = `const ${lazyName} = retryableLazy(() =>\n  import('./pages/${pascalSlug}Page.tsx').then((m) => ({ default: m.${pascalSlug}Page }))\n);\n\n`;
  const anchor = source.indexOf('export interface ExtraAppComponentProps');
  if (anchor === -1) {
    throw new Error('Could not locate ExtraAppComponentProps in src/App.tsx');
  }
  let updated = source.slice(0, anchor) + lazyDecl + source.slice(anchor);

  const mapAnchor = updated.indexOf('export const EXTRA_APP_COMPONENTS');
  if (mapAnchor === -1) {
    throw new Error('Could not locate EXTRA_APP_COMPONENTS in src/App.tsx');
  }
  const eqIdx = updated.indexOf('=', mapAnchor);
  const openBrace = updated.indexOf('{', eqIdx);
  const closeBrace = updated.indexOf('};', openBrace);
  if (openBrace === -1 || closeBrace === -1) {
    throw new Error('Could not locate EXTRA_APP_COMPONENTS object body in src/App.tsx');
  }
  const inner = updated.slice(openBrace + 1, closeBrace);
  const prefix = inner.trim().length === 0 ? '\n' : inner.endsWith('\n') ? '' : '\n';
  const entrySnippet = `${prefix}  '${escapeSingleQuote(route)}': ${lazyName},\n`;
  updated = updated.slice(0, closeBrace) + entrySnippet + updated.slice(closeBrace);

  return { updated, changed: true };
}

export function scaffoldModule(options: ScaffoldModuleOptions): ScaffoldResult {
  if (!options || typeof options !== 'object') {
    throw new Error('scaffoldModule(options) requires an options object.');
  }
  if (!VALID_KINDS.has(options.kind)) {
    throw new Error(`Invalid kind "${String(options.kind)}". Expected studio, subject, or tool.`);
  }

  const slug = options.slug?.trim() ?? '';
  if (!SLUG_REGEX.test(slug)) {
    throw new Error(
      `Invalid slug "${options.slug ?? ''}". Expected kebab-case matching /^[a-z][a-z0-9-]*$/.`
    );
  }

  const title = options.title?.trim() ?? '';
  if (!title) {
    throw new Error('Invalid title: must be a non-empty string.');
  }

  const domain = resolveDefaultDomain(options.kind, options.domain);
  const grade = parseGradeInput(options.grade);
  const unitNumber =
    options.unitNumber !== undefined
      ? parseUnitInput(options.unitNumber)
      : domain === 'math' && options.kind === 'studio'
        ? 1
        : undefined;

  if (domain === 'math' && options.kind === 'studio' && grade === undefined) {
    throw new Error('Grade (--grade <k|0..5>) is required when domain === "math" and kind === "studio".');
  }

  const route = resolveRoute(options.kind, domain, slug, grade, unitNumber, options.route);
  const capabilities = resolveCapabilities(options.kind, domain, grade, options.capabilities);
  const outRoot = path.resolve(options.outRoot ?? DEFAULT_REPO_ROOT);
  const dryRun = options.dryRun === true;

  const pascalSlug = toPascalCase(slug);
  const camelSlug = toCamelCase(slug);
  const engineSubdir = domain === 'math' ? 'src/math' : `src/${domain}`;
  const enginePath = `${engineSubdir}/${camelSlug}.ts`;
  const engineTestPath = `${engineSubdir}/${camelSlug}.test.ts`;
  const uiPath =
    options.kind === 'tool'
      ? `src/pages/${pascalSlug}Page.tsx`
      : `src/units/${slug}/${pascalSlug}Studio.tsx`;
  const exportName =
    options.kind === 'tool' ? `${pascalSlug}Page` : `${pascalSlug}Studio`;
  const worksheetPath =
    capabilities.hasWorksheet && options.kind !== 'tool'
      ? `src/units/${slug}/worksheet.ts`
      : undefined;

  const pluginCandidatePath = `src/audit/plugins/${domain}.plugin.ts`;
  const pluginAbsCandidate = path.join(outRoot, ...pluginCandidatePath.split('/'));
  const needsPlugin =
    options.kind === 'subject' &&
    domain !== 'math' &&
    domain !== 'tool' &&
    !fs.existsSync(pluginAbsCandidate);
  const pluginPath = needsPlugin ? pluginCandidatePath : undefined;

  const moduleKind: AppModuleKind = options.kind === 'tool' ? 'tool' : 'studio';
  const manifestEntry: AppModuleEntry = {
    id: `${domain}-${slug}`,
    path: route,
    title,
    domain,
    kind: moduleKind,
    ...(grade !== undefined ? { grade } : {}),
    ...(unitNumber !== undefined ? { unitId: `unit-${unitNumber}`, unitNumber } : {}),
    ...(options.kind !== 'tool' ? { unitDir: `src/units/${slug}` } : {}),
    componentPath: uiPath,
    exportName,
    capabilities,
  };

  const subjectEntry: SubjectDefinition | undefined =
    options.kind === 'subject'
      ? {
          id: domain,
          label: `${domain.toUpperCase()} Studio`,
          basePath: `/${domain}`,
          enabled: true,
          engineDir: engineSubdir,
          defaultCapabilities: capabilities,
          modules: [manifestEntry],
        }
      : undefined;

  const files: ScaffoldGeneratedFile[] = [
    {
      relPath: enginePath,
      absPath: path.join(outRoot, ...enginePath.split('/')),
      content: generateEngineSource({ title, pascalSlug, camelSlug, domain, grade }),
      action: 'create',
    },
    {
      relPath: engineTestPath,
      absPath: path.join(outRoot, ...engineTestPath.split('/')),
      content: generateEngineTestSource({ camelSlug, pascalSlug }),
      action: 'create',
    },
    {
      relPath: uiPath,
      absPath: path.join(outRoot, ...uiPath.split('/')),
      content:
        options.kind === 'tool'
          ? generateToolPageSource({ pascalSlug, camelSlug, title, domain })
          : generateStudioSource({
              pascalSlug,
              camelSlug,
              title,
              domain,
              grade,
              unitNumber,
              capabilities,
            }),
      action: 'create',
    },
  ];

  if (worksheetPath) {
    files.push({
      relPath: worksheetPath,
      absPath: path.join(outRoot, ...worksheetPath.split('/')),
      content: generateWorksheetSource({ pascalSlug, title, grade, unitNumber }),
      action: 'create',
    });
  }

  if (pluginPath) {
    files.push({
      relPath: pluginPath,
      absPath: path.join(outRoot, ...pluginPath.split('/')),
      content: generateDomainPluginSource(domain),
      action: 'create',
    });
  }

  const wiredPatches: ScaffoldPatchRecord[] = [];
  const appRegistryRel = 'src/data/appRegistry.ts';
  const appRegistryAbs = path.join(outRoot, ...appRegistryRel.split('/'));
  const hasRepoRegistry = fs.existsSync(appRegistryAbs);

  if (hasRepoRegistry) {
    if (domain !== 'math' || options.kind !== 'studio') {
      const regSrc = fs.readFileSync(appRegistryAbs, 'utf8');
      const regPatch = patchAppRegistrySource(regSrc, manifestEntry, subjectEntry);
      wiredPatches.push({
        targetFile: appRegistryRel,
        description: `Register ${manifestEntry.id} in EXTRA_APP_MODULES${
          subjectEntry ? ' and EXTRA_SUBJECTS' : ''
        }`,
        applied: !dryRun && regPatch.changed,
        preview: formatAppModuleLiteral(manifestEntry),
      });
      if (regPatch.changed) {
        files.push({
          relPath: appRegistryRel,
          absPath: appRegistryAbs,
          content: regPatch.updated,
          action: 'update',
        });
      }
    }

    if (options.kind === 'studio' || options.kind === 'subject') {
      const routesRel = 'src/data/studioRoutes.ts';
      const routesAbs = path.join(outRoot, ...routesRel.split('/'));
      if (fs.existsSync(routesAbs)) {
        const routesSrc = fs.readFileSync(routesAbs, 'utf8');
        const routesPatch = patchStudioRoutesSource({
          source: routesSrc,
          route,
          domain,
          grade,
          slug,
          pascalSlug,
          capabilities,
        });
        wiredPatches.push({
          targetFile: routesRel,
          description: `Wire lazy import & route ${route} into ${
            domain === 'math' ? 'STUDIO_ROUTE_LIST' : 'EXTRA_STUDIO_ROUTES'
          }`,
          applied: !dryRun && routesPatch.changed,
          preview: `${pascalSlug}StudioLazy -> ${route}`,
        });
        if (routesPatch.changed) {
          files.push({
            relPath: routesRel,
            absPath: routesAbs,
            content: routesPatch.updated,
            action: 'update',
          });
        }
      }
    }

    if (domain === 'math' && options.kind === 'studio' && grade !== undefined && unitNumber !== undefined) {
      const currRel = 'src/data/curriculum.ts';
      const currAbs = path.join(outRoot, ...currRel.split('/'));
      if (fs.existsSync(currAbs)) {
        const currSrc = fs.readFileSync(currAbs, 'utf8');
        const currPatch = patchCurriculumSource({
          source: currSrc,
          grade,
          unitNumber,
          title,
          route,
        });
        wiredPatches.push({
          targetFile: currRel,
          description: `Attach ${route} studio card to GRADE_LIST grade=${grade} unit=${unitNumber}`,
          applied: !dryRun && currPatch.changed,
          preview: `${title} (${route})`,
        });
        if (currPatch.changed) {
          files.push({
            relPath: currRel,
            absPath: currAbs,
            content: currPatch.updated,
            action: 'update',
          });
        }
      }

      if (capabilities.has4Modes) {
        const chainRel = 'src/math/arithmeticChainAudit.ts';
        const chainAbs = path.join(outRoot, ...chainRel.split('/'));
        if (fs.existsSync(chainAbs)) {
          const chainSrc = fs.readFileSync(chainAbs, 'utf8');
          const chainPatch = patchArithmeticChainAuditSource({
            source: chainSrc,
            route,
            camelSlug,
            pascalSlug,
          });
          wiredPatches.push({
            targetFile: chainRel,
            description: `Register STUDIO_AUDITORS['${route}'] arithmetic chain auditor`,
            applied: !dryRun && chainPatch.changed,
            preview: `STUDIO_AUDITORS['${route}'] = audit${pascalSlug}`,
          });
          if (chainPatch.changed) {
            files.push({
              relPath: chainRel,
              absPath: chainAbs,
              content: chainPatch.updated,
              action: 'update',
            });
          }
        }
      }
    }

    if (options.kind === 'tool') {
      const appRel = 'src/App.tsx';
      const appAbs = path.join(outRoot, ...appRel.split('/'));
      if (fs.existsSync(appAbs)) {
        const appSrc = fs.readFileSync(appAbs, 'utf8');
        const appPatch = patchAppTsxExtraComponents({
          source: appSrc,
          route,
          pascalSlug,
        });
        wiredPatches.push({
          targetFile: appRel,
          description: `Register ${route} in EXTRA_APP_COMPONENTS`,
          applied: !dryRun && appPatch.changed,
          preview: `'${route}': ${pascalSlug}PageLazy`,
        });
        if (appPatch.changed) {
          files.push({
            relPath: appRel,
            absPath: appAbs,
            content: appPatch.updated,
            action: 'update',
          });
        }
      }
    }
  } else {
    wiredPatches.push({
      targetFile: appRegistryRel,
      description: 'Emit standalone scaffold-manifest.json (target registry files not present in outRoot)',
      applied: !dryRun,
      preview: JSON.stringify(manifestEntry, null, 2),
    });
  }

  const shouldWriteManifest = options.writeManifest === true || !hasRepoRegistry;
  let manifestPath: string | undefined;
  if (shouldWriteManifest) {
    manifestPath = 'scaffold-manifest.json';
    const manifestPayload = {
      manifestEntry,
      ...(subjectEntry ? { subjectEntry } : {}),
      wiredPatches,
      files: files.map((f) => f.relPath),
    };
    files.push({
      relPath: manifestPath,
      absPath: path.join(outRoot, manifestPath),
      content: `${JSON.stringify(manifestPayload, null, 2)}\n`,
      action: 'create',
    });
  }

  const writtenPaths: string[] = [];
  if (!dryRun) {
    for (const file of files) {
      fs.mkdirSync(path.dirname(file.absPath), { recursive: true });
      fs.writeFileSync(file.absPath, file.content, 'utf8');
      writtenPaths.push(file.relPath);
    }
  }

  return {
    ok: true,
    dryRun,
    outRoot,
    kind: options.kind,
    domain,
    slug,
    pascalSlug,
    camelSlug,
    title,
    route,
    ...(grade !== undefined ? { grade } : {}),
    ...(unitNumber !== undefined ? { unitNumber } : {}),
    capabilities,
    enginePath,
    engineTestPath,
    uiPath,
    ...(worksheetPath ? { worksheetPath } : {}),
    ...(pluginPath ? { pluginPath } : {}),
    ...(manifestPath ? { manifestPath } : {}),
    manifestEntry,
    ...(subjectEntry ? { subjectEntry } : {}),
    files,
    wiredPatches,
    writtenPaths,
  };
}

const isDirectRun = process.argv[1] ? path.resolve(process.argv[1]) === __filename : false;

if (isDirectRun) {
  try {
    const parsed = parseScaffoldCliArgs(process.argv.slice(2));
    if (parsed.help || !parsed.options) {
      console.log(formatScaffoldHelp());
      process.exit(0);
    } else {
      const result = scaffoldModule(parsed.options);
      console.log(
        JSON.stringify(
          {
            ok: result.ok,
            dryRun: result.dryRun,
            kind: result.kind,
            domain: result.domain,
            route: result.route,
            grade: result.grade,
            capabilities: result.capabilities,
            enginePath: result.enginePath,
            engineTestPath: result.engineTestPath,
            uiPath: result.uiPath,
            worksheetPath: result.worksheetPath,
            pluginPath: result.pluginPath,
            manifestPath: result.manifestPath,
            wiredPatches: result.wiredPatches.map((p) => ({
              targetFile: p.targetFile,
              description: p.description,
              applied: p.applied,
            })),
            writtenPaths: result.writtenPaths,
          },
          null,
          2
        )
      );
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`scaffold:module error: ${msg}`);
    process.exit(1);
  }
}
