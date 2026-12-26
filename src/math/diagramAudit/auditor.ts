/// <reference types="vite/client" />
import type { AppDomain } from '../../data/appRegistry.ts';
import { formatGradeLabel, GRADE_LIST, type GradeId } from '../../data/curriculum.ts';
import type { WorksheetSpec } from '../../components/worksheet/types.ts';
import {
  buildWorksheetPdfRequest,
  resolveWorksheetGrade,
} from '../../components/worksheet/worksheetPdfRequest.ts';
import {
  EXIT_TICKET_TOPICS,
  generateExitTicket,
  type ExitTicketTopic,
} from '../exitTicket.ts';
import {
  deriveTopicPdfWorkspace,
  deriveTopicPrintVisual,
  worksheetVisualToPdfWorkspace,
} from '../printWorkspace.ts';
import { generateReviewPacket, type ReviewUnitId } from '../reviewPacket.ts';

import { evaluateQuestionDiagram, sortFindingsDeterministically } from './rules.ts';
import type {
  AuditSurfaceId,
  DiagramAuditReport,
  MismatchCategory,
  MismatchFinding,
  PdfAuditInputItem,
  SurfaceAuditSummary,
} from './types.ts';

export interface WorksheetBuilderEntry {
  id: string;
  grade: GradeId;
  file: string;
  build: () => WorksheetSpec;
}

export interface ParsedStudioRoute {
  path: string;
  grade?: GradeId;
  domain?: AppDomain;
  unitDir: string;
  studioFile: string;
  exportName: string;
  routeIndex: number;
}

interface NodeProcessLike {
  cwd: () => string;
  getBuiltinModule?: (id: string) => unknown;
}

interface NodeFsLike {
  existsSync: (filePath: string) => boolean;
  readFileSync: (filePath: string, encoding: 'utf8') => string;
  readdirSync: (
    dirPath: string,
    opts: { withFileTypes: true }
  ) => Array<{ name: string; isDirectory: () => boolean; isSymbolicLink: () => boolean }>;
  statSync: (filePath: string) => { isDirectory: () => boolean };
}

interface NodePathLike {
  dirname: (p: string) => string;
  join: (...parts: string[]) => string;
  resolve: (...parts: string[]) => string;
}

interface NodeUrlLike {
  fileURLToPath: (url: string | URL) => string;
  pathToFileURL: (filePath: string) => URL;
}

function getNodeBuiltin<T>(id: string): T | undefined {
  const proc = (globalThis as { process?: NodeProcessLike }).process;
  return proc?.getBuiltinModule?.(id) as T | undefined;
}

function resolveSrcRootDir(): string {
  const pathMod = getNodeBuiltin<NodePathLike>('node:path');
  const urlMod = getNodeBuiltin<NodeUrlLike>('node:url');
  const proc = (globalThis as { process?: NodeProcessLike }).process;
  if (!pathMod) {
    throw new Error('node:path builtin is required to discover unit files.');
  }
  if (urlMod && typeof import.meta.url === 'string' && import.meta.url.startsWith('file:')) {
    const currentDir = pathMod.dirname(urlMod.fileURLToPath(import.meta.url));
    return pathMod.resolve(currentDir, '..', '..');
  }
  if (proc) {
    return pathMod.resolve(proc.cwd(), 'src');
  }
  throw new Error('Unable to resolve src directory without import.meta.url or process.cwd().');
}

function stripJsComments(source: string): string {
  let out = '';
  let i = 0;
  let quote: "'" | '"' | '`' | null = null;
  while (i < source.length) {
    const ch = source[i];
    const next = source[i + 1];
    if (quote) {
      out += ch;
      if (ch === '\\' && i + 1 < source.length) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === quote) {
        quote = null;
      }
      i += 1;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
      out += ch;
      i += 1;
      continue;
    }
    if (ch === '/' && next === '/') {
      while (i < source.length && source[i] !== '\n') i += 1;
      continue;
    }
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < source.length && !(source[i] === '*' && source[i + 1] === '/')) i += 1;
      i += 2;
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}

function extractBalancedBlock(
  source: string,
  openIndex: number,
  openChar: string,
  closeChar: string
): { content: string; endIndex: number } {
  let depth = 0;
  let quote: "'" | '"' | '`' | null = null;
  for (let i = openIndex; i < source.length; i++) {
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
    if (ch === openChar) {
      depth += 1;
    } else if (ch === closeChar) {
      depth -= 1;
      if (depth === 0) {
        return { content: source.slice(openIndex + 1, i), endIndex: i };
      }
    }
  }
  throw new Error(`Unclosed "${openChar}...${closeChar}" block while parsing studioRoutes.ts.`);
}

function parseRouteArrayBody(
  listBody: string,
  lazyBindings: ReadonlyMap<string, { unitDir: string; studioFile: string; exportName: string }>,
  routes: ParsedStudioRoute[]
): void {
  let quote: "'" | '"' | '`' | null = null;
  for (let i = 0; i < listBody.length; i++) {
    const ch = listBody[i];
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
    if (ch !== '{') continue;

    const { content: entryBody, endIndex } = extractBalancedBlock(listBody, i, '{', '}');
    i = endIndex;

    const pathMatch = /\bpath\s*:\s*(['"])([^'"]+)\1/.exec(entryBody);
    const routePath = pathMatch?.[2];
    const gradeMatch = /\bgrade\s*:\s*(\d+)\b/.exec(entryBody);
    const gradeNum = gradeMatch ? Number(gradeMatch[1]) : undefined;
    if (gradeNum !== undefined && (!Number.isInteger(gradeNum) || gradeNum < 0)) {
      throw new Error(
        `Invalid grade "${gradeMatch?.[1]}" in STUDIO_ROUTE_LIST entry for path "${routePath ?? '<unknown>'}" in src/data/studioRoutes.ts.`
      );
    }
    const domainMatch = /\bdomain\s*:\s*(['"])([^'"]+)\1/.exec(entryBody);
    const domain = domainMatch ? (domainMatch[2] as AppDomain) : undefined;

    const inlineLazyMatch =
      /\bcomponent\s*:\s*retryableLazy\s*\(\s*\(\)\s*=>\s*import\s*\(\s*(['"])\.\.\/units\/([^/'"]+)\/([^/'"]+\.tsx)\1\s*\)\s*\.then\s*\(\s*\(?([A-Za-z_$][\w$]*)\)?\s*=>\s*\(\s*\{\s*default\s*:\s*\4\.([A-Za-z_$][\w$]*)\s*,?\s*\}\s*\)\s*\)\s*\)/.exec(
        entryBody
      );

    let resolved: { unitDir: string; studioFile: string; exportName: string } | undefined;
    if (inlineLazyMatch) {
      resolved = {
        unitDir: inlineLazyMatch[2],
        studioFile: inlineLazyMatch[3],
        exportName: inlineLazyMatch[5],
      };
    } else {
      const compMatch = /\bcomponent\s*:\s*([A-Za-z_$][\w$]*)\b/.exec(entryBody);
      if (compMatch) {
        resolved = lazyBindings.get(compMatch[1]);
      }
    }

    if (!routePath || !resolved) {
      throw new Error(
        `Unresolved STUDIO_ROUTE_LIST entry for path "${routePath ?? '<unknown>'}" in src/data/studioRoutes.ts.`
      );
    }

    routes.push({
      path: routePath,
      ...(gradeNum !== undefined ? { grade: gradeNum as GradeId } : {}),
      ...(domain !== undefined ? { domain } : {}),
      unitDir: resolved.unitDir,
      studioFile: resolved.studioFile,
      exportName: resolved.exportName,
      routeIndex: routes.length,
    });
  }
}

export function parseStudioRoutesSource(source: string): ParsedStudioRoute[] {
  const clean = stripJsComments(source);
  const lazyBindings = new Map<string, { unitDir: string; studioFile: string; exportName: string }>();

  const bindingRegex =
    /\bconst\s+([A-Za-z_$][\w$]*)\s*=\s*retryableLazy\s*\(\s*\(\)\s*=>\s*import\s*\(\s*(['"])\.\.\/units\/([^/'"]+)\/([^/'"]+\.tsx)\2\s*\)\s*\.then\s*\(\s*\(?([A-Za-z_$][\w$]*)\)?\s*=>\s*\(\s*\{\s*default\s*:\s*\5\.([A-Za-z_$][\w$]*)\s*,?\s*\}\s*\)\s*\)\s*\)/g;

  for (const m of clean.matchAll(bindingRegex)) {
    lazyBindings.set(m[1], {
      unitDir: m[3],
      studioFile: m[4],
      exportName: m[6],
    });
  }

  const routes: ParsedStudioRoute[] = [];

  const listDeclMatch = /\bexport\s+const\s+STUDIO_ROUTE_LIST\b[^=]*=/.exec(clean);
  if (!listDeclMatch) {
    throw new Error('Could not locate export const STUDIO_ROUTE_LIST in src/data/studioRoutes.ts.');
  }
  const arrayOpenIdx = clean.indexOf('[', listDeclMatch.index + listDeclMatch[0].length);
  if (arrayOpenIdx < 0) {
    throw new Error('Could not locate STUDIO_ROUTE_LIST array literal in src/data/studioRoutes.ts.');
  }
  const { content: listBody } = extractBalancedBlock(clean, arrayOpenIdx, '[', ']');
  parseRouteArrayBody(listBody, lazyBindings, routes);

  const extraDeclMatch = /\bexport\s+const\s+EXTRA_STUDIO_ROUTES\b[^=]*=/.exec(clean);
  if (extraDeclMatch) {
    const extraOpenIdx = clean.indexOf('[', extraDeclMatch.index + extraDeclMatch[0].length);
    if (extraOpenIdx >= 0) {
      const { content: extraBody } = extractBalancedBlock(clean, extraOpenIdx, '[', ']');
      parseRouteArrayBody(extraBody, lazyBindings, routes);
    }
  }

  if (routes.length === 0) {
    throw new Error('Parsed zero routes from STUDIO_ROUTE_LIST in src/data/studioRoutes.ts.');
  }

  return routes;
}

export function loadParsedStudioRoutes(): ParsedStudioRoute[] {
  const fsMod = getNodeBuiltin<NodeFsLike>('node:fs');
  const pathMod = getNodeBuiltin<NodePathLike>('node:path');
  if (!fsMod || !pathMod) {
    throw new Error('node:fs and node:path builtins are required to read src/data/studioRoutes.ts.');
  }
  const routesPath = pathMod.join(resolveSrcRootDir(), 'data', 'studioRoutes.ts');
  const source = fsMod.readFileSync(routesPath, 'utf8');
  return parseStudioRoutesSource(source);
}

function inferGradeFromSlug(slug: string): GradeId | undefined {
  if (slug.startsWith('gk-')) return 0;
  const m = /^g(\d+)-/.exec(slug);
  if (m) return Number(m[1]) as GradeId;
  return undefined;
}

export function discoverWorksheetBuildersFromModules(
  modulesByPath: Record<string, Record<string, unknown>>,
  parsedRoutes: readonly ParsedStudioRoute[] = []
): WorksheetBuilderEntry[] {
  const routeByUnitDir = new Map<string, ParsedStudioRoute>();
  for (const r of parsedRoutes) {
    if (!routeByUnitDir.has(r.unitDir)) {
      routeByUnitDir.set(r.unitDir, r);
    }
  }

  const entries: WorksheetBuilderEntry[] = [];
  for (const [rawPath, mod] of Object.entries(modulesByPath)) {
    const slugMatch = /(?:^|[\\/])(?:(?:\.\.[\\/])*units|\.)[\\/]([^\\/]+)[\\/]worksheet\.ts$/.exec(
      rawPath
    );
    if (!slugMatch) {
      throw new Error(`Unexpected worksheet module path "${rawPath}" during discovery.`);
    }
    const slug = slugMatch[1];
    const normalizedFile = `src/units/${slug}/worksheet.ts`;

    const buildKeys = Object.keys(mod).filter(
      (key) => /^build.*Worksheet$/.test(key) && typeof mod[key] === 'function'
    );
    if (buildKeys.length !== 1) {
      throw new Error(
        `Expected exactly 1 exported build*Worksheet function in ${normalizedFile}, found ${buildKeys.length}${
          buildKeys.length > 0 ? ` (${buildKeys.join(', ')})` : ''
        }.`
      );
    }

    const build = mod[buildKeys[0]] as () => WorksheetSpec;
    const matchedRoute = routeByUnitDir.get(slug);
    const grade =
      matchedRoute?.grade !== undefined
        ? matchedRoute.grade
        : (inferGradeFromSlug(slug) ?? resolveWorksheetGrade(build()));

    entries.push({
      id: slug,
      grade,
      file: normalizedFile,
      build,
    });
  }

  entries.sort((a, b) => {
    if (a.grade !== b.grade) return a.grade - b.grade;
    const ra = routeByUnitDir.get(a.id)?.routeIndex;
    const rb = routeByUnitDir.get(b.id)?.routeIndex;
    if (ra !== undefined && rb !== undefined && ra !== rb) return ra - rb;
    if (ra !== undefined && rb === undefined) return -1;
    if (ra === undefined && rb !== undefined) return 1;
    return a.id.localeCompare(b.id);
  });

  return entries;
}

async function loadWorksheetModules(): Promise<Record<string, Record<string, unknown>>> {
  try {
    // Vite/Vitest statically replaces literal import.meta.glob(...) calls at transform time.
    // In plain Node v26 / tsx, import.meta.glob is undefined so calling it throws TypeError -> node:fs fallback.
    return import.meta.glob<Record<string, unknown>>('../../units/*/worksheet.ts', { eager: true });
  } catch {
    const fsMod = getNodeBuiltin<NodeFsLike>('node:fs');
    const pathMod = getNodeBuiltin<NodePathLike>('node:path');
    const urlMod = getNodeBuiltin<NodeUrlLike>('node:url');
    if (!fsMod || !pathMod || !urlMod) {
      throw new Error(
        'Cannot discover worksheet builders: neither Vite import.meta.glob nor Node builtins (fs/path/url) are available.'
      );
    }
    const unitsDir = pathMod.join(resolveSrcRootDir(), 'units');
    const dirEntries = fsMod.readdirSync(unitsDir, { withFileTypes: true });
    const modulesByPath: Record<string, Record<string, unknown>> = {};
    const sortedSlugs = dirEntries
      .filter((entry) => {
        if (entry.isDirectory()) return true;
        if (entry.isSymbolicLink()) {
          return fsMod.statSync(pathMod.join(unitsDir, entry.name)).isDirectory();
        }
        return false;
      })
      .map((entry) => entry.name)
      .sort((a, b) => a.localeCompare(b));

    for (const slug of sortedSlugs) {
      const absWorksheetPath = pathMod.join(unitsDir, slug, 'worksheet.ts');
      if (!fsMod.existsSync(absWorksheetPath)) continue;
      const mod = (await import(/* @vite-ignore */ urlMod.pathToFileURL(absWorksheetPath).href)) as Record<
        string,
        unknown
      >;
      modulesByPath[`src/units/${slug}/worksheet.ts`] = mod;
    }
    return modulesByPath;
  }
}

const parsedStudioRoutes = loadParsedStudioRoutes();
const discoveredWorksheetModules = await loadWorksheetModules();

export const WORKSHEET_BUILDERS: readonly WorksheetBuilderEntry[] =
  discoverWorksheetBuildersFromModules(discoveredWorksheetModules, parsedStudioRoutes);

export const UNIT_WORKSHEET_SEEDS = [
  101, 202, 303, 404, 505, 606, 707, 808, 909, 1010, 1111, 1212,
] as const;

export const EXIT_TICKET_SEEDS = [
  202605, 1, 7, 42, 101, 314, 777, 1337, 4096, 9001,
] as const;

export const REVIEW_PACKET_UNIT_SETS: readonly (readonly ReviewUnitId[])[] = [
  ['unit-1', 'unit-2', 'unit-3', 'unit-4'],
  ['unit-4', 'unit-5', 'unit-6', 'unit-7'],
  ['unit-1', 'unit-3', 'unit-5', 'unit-7'],
] as const;

export const REVIEW_PACKET_SEEDS = [202603, 202604, 202605, 9001] as const;

export const WORD_PROBLEM_SEEDS = [202605, 1, 42, 777, 9001] as const;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function withSeededMathRandom<T>(seed: number, fn: () => T): T {
  const originalRandom = Math.random;
  Math.random = mulberry32(seed);
  try {
    return fn();
  } finally {
    Math.random = originalRandom;
  }
}

function extractStandardsFromSubtitle(subtitle: string): string {
  const matches = subtitle.match(/\b(?:K|[1-5])\.[A-Z]{1,3}(?:\.[A-Z0-9\u2013-]+)*/gi) ?? [];
  const cleaned = Array.from(new Set(matches.map((m) => m.replace(/[,.;:)\s-]+$/, '')))).filter(Boolean);
  return cleaned.length > 0 ? cleaned.join(', ').slice(0, 40) : 'CCSS';
}

function inferGradeFromTopic(topic: ExitTicketTopic): GradeId {
  if (topic.startsWith('gk-')) return 0;
  if (topic.startsWith('g1-')) return 1;
  if (topic.startsWith('g2-')) return 2;
  if (topic.startsWith('g3-')) return 3;
  if (topic.startsWith('g4-')) return 4;
  return 5;
}

function inferTopicForWordProblem(topic: ExitTicketTopic | undefined, standard: string): ExitTicketTopic {
  if (topic) return topic;
  if (standard.startsWith('K.')) return 'gk-mixed';
  if (standard.startsWith('1.')) return 'g1-mixed';
  if (standard.startsWith('2.')) return 'g2-mixed';
  if (standard.startsWith('3.')) return 'g3-mixed';
  if (standard.startsWith('4.')) return 'g4-mixed';
  return 'mixed';
}

function printWorkspaceFilesForGrade(grade: GradeId): string[] {
  if (grade === 0) return ['src/math/printWorkspace/gradeK.ts', 'src/math/printWorkspace/k2.ts'];
  if (grade === 1) return ['src/math/printWorkspace/grade1.ts', 'src/math/printWorkspace/k2.ts'];
  if (grade === 2) return ['src/math/printWorkspace/grade2.ts', 'src/math/printWorkspace/k2.ts'];
  if (grade === 3) return ['src/math/printWorkspace/grade3.ts'];
  if (grade === 4) return ['src/math/printWorkspace/grade4.ts'];
  return ['src/math/printWorkspace/grade5.ts'];
}

export function auditUnitWorksheets(): { checkedItems: number; findings: MismatchFinding[] } {
  let checkedItems = 0;
  const findings: MismatchFinding[] = [];

  for (const builder of WORKSHEET_BUILDERS) {
    for (const seed of UNIT_WORKSHEET_SEEDS) {
      const spec = withSeededMathRandom(seed, () => builder.build());
      const standard = extractStandardsFromSubtitle(spec.subtitle);

      for (const prob of spec.problems) {
        checkedItems++;
        const pdfWorkspace = worksheetVisualToPdfWorkspace(prob.visual);
        findings.push(
          ...evaluateQuestionDiagram({
            surface: 'unit-worksheet',
            generator: `unit-worksheet:${builder.id}`,
            grade: builder.grade,
            unitOrTopic: spec.title,
            standard,
            seed,
            prompt: prob.prompt,
            expectedDisplay: prob.answer,
            printVisual: prob.visual,
            pdfWorkspace,
            suspectedFiles: [
              builder.file,
              ...printWorkspaceFilesForGrade(builder.grade),
            ],
          })
        );
      }
    }
  }

  return { checkedItems, findings };
}

export function auditExitTickets(): { checkedItems: number; findings: MismatchFinding[] } {
  let checkedItems = 0;
  const findings: MismatchFinding[] = [];

  for (const topicMeta of EXIT_TICKET_TOPICS) {
    const topic = topicMeta.id;
    const grade = topicMeta.grade;
    for (const seed of EXIT_TICKET_SEEDS) {
      const questions = generateExitTicket(topic, 12, seed);
      for (const q of questions) {
        checkedItems++;
        const printVisual = deriveTopicPrintVisual(topic, q.prompt, q.standard);
        const pdfWorkspace = deriveTopicPdfWorkspace(topic, q.prompt, q.standard);
        findings.push(
          ...evaluateQuestionDiagram({
            surface: 'exit-ticket',
            generator: topic,
            grade,
            unitOrTopic: q.unitLabel,
            standard: q.standard,
            seed,
            prompt: q.prompt,
            choices: q.choices,
            expectedDisplay: q.expectedDisplay,
            printVisual,
            pdfWorkspace,
            suspectedFiles: [
              ...printWorkspaceFilesForGrade(grade),
              'src/pages/ExitTicketPage.tsx',
            ],
          })
        );
      }
    }
  }

  return { checkedItems, findings };
}

export function auditReviewPackets(): { checkedItems: number; findings: MismatchFinding[] } {
  let checkedItems = 0;
  const findings: MismatchFinding[] = [];

  for (const gradeEntry of GRADE_LIST) {
    const grade = gradeEntry.grade;
    for (const unitSet of REVIEW_PACKET_UNIT_SETS) {
      for (const seed of REVIEW_PACKET_SEEDS) {
        const packet = generateReviewPacket({
          grade,
          units: unitSet,
          count: 8,
          seed,
        });
        for (const p of packet.problems) {
          checkedItems++;
          const topic = (
            grade === 5
              ? p.unitId
              : grade === 0
                ? `gk-${p.unitId}`
                : `g${grade}-${p.unitId}`
          ) as ExitTicketTopic;
          const printVisual = deriveTopicPrintVisual(topic, p.prompt, p.standard);
          const pdfWorkspace = deriveTopicPdfWorkspace(topic, p.prompt, p.standard);
          findings.push(
            ...evaluateQuestionDiagram({
              surface: 'review-packet',
              generator: `${topic} (${unitSet.join(',')})`,
              grade,
              unitOrTopic: p.unitLabel,
              standard: p.standard,
              seed,
              prompt: p.prompt,
              choices: p.choices,
              expectedDisplay: p.expectedDisplay,
              printVisual,
              pdfWorkspace,
              suspectedFiles: [
                ...printWorkspaceFilesForGrade(grade),
                'src/pages/ReviewPacketPage.tsx',
              ],
            })
          );
        }
      }
    }
  }

  return { checkedItems, findings };
}

export function auditWordProblemStudio(): { checkedItems: number; findings: MismatchFinding[] } {
  let checkedItems = 0;
  const findings: MismatchFinding[] = [];

  for (const topicMeta of EXIT_TICKET_TOPICS) {
    const topic = topicMeta.id;
    const grade = inferGradeFromTopic(topic);
    for (const seed of WORD_PROBLEM_SEEDS) {
      const questions = generateExitTicket(topic, 6, seed);
      for (const q of questions) {
        // Path A: explicit topic (WordProblemStudioPage handleDownloadPdf / explicit topic)
        checkedItems++;
        const explicitPrint = deriveTopicPrintVisual(topic, q.prompt, q.standard);
        const explicitPdf = deriveTopicPdfWorkspace(topic, q.prompt, q.standard);
        findings.push(
          ...evaluateQuestionDiagram({
            surface: 'word-problem-studio',
            generator: `${topic}:explicit`,
            grade,
            unitOrTopic: q.unitLabel,
            standard: q.standard,
            seed,
            prompt: q.prompt,
            choices: q.choices,
            expectedDisplay: q.expectedDisplay,
            printVisual: explicitPrint,
            pdfWorkspace: explicitPdf,
            suspectedFiles: [
              ...printWorkspaceFilesForGrade(grade),
              'src/pages/WordProblemStudioPage.tsx',
            ],
          })
        );

        // Path B: topic = undefined -> inferTopicForQuestion(undefined, q.standard) -> *-mixed
        checkedItems++;
        const inferredTopic = inferTopicForWordProblem(undefined, q.standard);
        const inferredPrint = deriveTopicPrintVisual(inferredTopic, q.prompt, q.standard);
        const inferredPdf = deriveTopicPdfWorkspace(inferredTopic, q.prompt, q.standard);
        findings.push(
          ...evaluateQuestionDiagram({
            surface: 'word-problem-studio',
            generator: `${topic}:inferred(${inferredTopic})`,
            grade,
            unitOrTopic: q.unitLabel,
            standard: q.standard,
            seed,
            prompt: q.prompt,
            choices: q.choices,
            expectedDisplay: q.expectedDisplay,
            printVisual: inferredPrint,
            pdfWorkspace: inferredPdf,
            suspectedFiles: [
              ...printWorkspaceFilesForGrade(grade),
              'src/math/printWorkspace/shared.ts',
              'src/pages/WordProblemStudioPage.tsx',
            ],
          })
        );
      }
    }
  }

  return { checkedItems, findings };
}

export function buildSummaryForSurface(
  surface: AuditSurfaceId,
  checkedItems: number,
  findings: readonly MismatchFinding[]
): SurfaceAuditSummary {
  const uniquePrompts = new Set(findings.map((f) => `${f.category}|${f.prompt}`));
  const byCategory: Partial<Record<MismatchCategory, number>> = {};
  let criticalCount = 0;
  let majorCount = 0;
  for (const f of findings) {
    byCategory[f.category] = (byCategory[f.category] ?? 0) + 1;
    if (f.severity === 'critical') criticalCount++;
    else majorCount++;
  }
  return {
    surface,
    checkedItems,
    findingCount: findings.length,
    uniquePromptFindings: uniquePrompts.size,
    criticalCount,
    majorCount,
    byCategory,
  };
}

export function buildReportFromSurfaces(
  entries: Array<{ surface: AuditSurfaceId; checkedItems: number; findings: MismatchFinding[] }>
): DiagramAuditReport {
  const allFindings = sortFindingsDeterministically(entries.flatMap((e) => e.findings));
  const surfaceSummaries = entries.map((e) =>
    buildSummaryForSurface(e.surface, e.checkedItems, e.findings)
  );
  const uniqueKeys = new Set(
    allFindings.map((f) => `${f.surface}|${f.grade}|${f.category}|${f.prompt}|${f.actualVisualKind}`)
  );

  return {
    schemaVersion: '1.0.0',
    totalChecked: entries.reduce((sum, e) => sum + e.checkedItems, 0),
    totalFindings: allFindings.length,
    uniqueFindings: uniqueKeys.size,
    surfaceSummaries,
    findings: allFindings,
  };
}

export function runAppDiagramAudit(): DiagramAuditReport {
  const unitRes = auditUnitWorksheets();
  const exitRes = auditExitTickets();
  const reviewRes = auditReviewPackets();
  const wpRes = auditWordProblemStudio();

  return buildReportFromSurfaces([
    { surface: 'unit-worksheet', ...unitRes },
    { surface: 'exit-ticket', ...exitRes },
    { surface: 'review-packet', ...reviewRes },
    { surface: 'word-problem-studio', ...wpRes },
  ]);
}

export function buildPdfAuditRequests(): PdfAuditInputItem[] {
  const requests: PdfAuditInputItem[] = [];

  // 1. All auto-discovered Unit Worksheets across all grades x 3 seeds using real buildWorksheetPdfRequest()
  for (const builder of WORKSHEET_BUILDERS) {
    for (const seed of [101, 202, 303] as const) {
      const spec = withSeededMathRandom(seed, () => builder.build());
      requests.push({
        surface: 'unit-worksheet',
        generator: `unit-worksheet:${builder.id}`,
        request: buildWorksheetPdfRequest(spec),
      });
    }
  }

  // 2. All Exit Ticket topics across all grades x 3 seeds
  for (const topicMeta of EXIT_TICKET_TOPICS) {
    const topic = topicMeta.id;
    const grade = topicMeta.grade;
    for (const seed of [202605, 1, 42] as const) {
      const qs = generateExitTicket(topic, 6, seed);
      requests.push({
        surface: 'exit-ticket',
        generator: `${topic}:s${seed}`,
        request: {
          title: `Exit Ticket - ${topic}`,
          subtitle: `${formatGradeLabel(grade)} · ${topic} · Seed ${seed}`,
          directions: 'Show your work cleanly in each box.',
          grade,
          includeAnswerKey: true,
          problems: qs.map((q) => {
            const ws = deriveTopicPdfWorkspace(topic, q.prompt, q.standard);
            return {
              id: q.id,
              unitLabel: q.unitLabel.slice(0, 60),
              standard: q.standard.slice(0, 40),
              prompt: q.prompt.slice(0, 600),
              ...(q.choices ? { choices: q.choices.slice(0, 6) } : {}),
              expectedDisplay: q.expectedDisplay.slice(0, 80),
              hint: q.hint.slice(0, 400),
              workStyle: 'box',
              ...(ws ? { workspace: ws } : {}),
            };
          }),
        },
      });
    }
  }

  // 3. Review Packets across Grades 0..5 x multiple unit combinations & seeds
  for (const g of GRADE_LIST) {
    for (const units of [
      ['unit-1', 'unit-2', 'unit-3', 'unit-7'],
      ['unit-4', 'unit-5', 'unit-6', 'unit-7'],
    ] as const) {
      for (const seed of [202605, 202603] as const) {
        const packet = generateReviewPacket({
          grade: g.grade,
          units: [...units],
          count: 6,
          seed,
        });
        requests.push({
          surface: 'review-packet',
          generator: `review-packet:g${g.grade}:${units.join(',')}:s${seed}`,
          request: {
            title: packet.title.slice(0, 120),
            subtitle: packet.subtitle.slice(0, 160),
            directions: packet.directions.slice(0, 400),
            grade: g.grade,
            includeAnswerKey: true,
            problems: packet.problems.map((p) => {
              const topic = (
                g.grade === 5
                  ? p.unitId
                  : g.grade === 0
                    ? `gk-${p.unitId}`
                    : `g${g.grade}-${p.unitId}`
              ) as ExitTicketTopic;
              const ws = deriveTopicPdfWorkspace(topic, p.prompt, p.standard);
              return {
                id: p.id,
                unitLabel: p.unitLabel.slice(0, 60),
                standard: p.standard.slice(0, 40),
                prompt: p.prompt.slice(0, 600),
                ...(p.choices ? { choices: p.choices.slice(0, 6) } : {}),
                expectedDisplay: p.expectedDisplay.slice(0, 80),
                hint: p.hint.slice(0, 400),
                workStyle: 'box',
                ...(ws ? { workspace: ws } : {}),
              };
            }),
          },
        });
      }
    }
  }

  // 4. Word Problem Studio inferred mixed path (0..5), explicit topic path, & Spanish vocab variant
  const mixedTopics: ExitTicketTopic[] = ['gk-mixed', 'g1-mixed', 'g2-mixed', 'g3-mixed', 'g4-mixed', 'mixed'];
  for (const topic of mixedTopics) {
    const grade = inferGradeFromTopic(topic);
    const qs = generateExitTicket(topic, 6, 202605);
    requests.push({
      surface: 'word-problem-studio',
      generator: `word-problem-studio:${topic}`,
      request: {
        title: `Word Problem Studio - ${topic}`,
        subtitle: `${formatGradeLabel(grade)} · Word Problems`,
        directions: 'Solve each word problem.',
        grade,
        includeAnswerKey: true,
        problems: qs.map((q) => {
          const inferred = inferTopicForWordProblem(undefined, q.standard);
          const ws = deriveTopicPdfWorkspace(inferred, q.prompt, q.standard);
          return {
            id: q.id,
            unitLabel: q.unitLabel.slice(0, 60),
            standard: q.standard.slice(0, 40),
            prompt: q.prompt.slice(0, 600),
            ...(q.choices ? { choices: q.choices.slice(0, 6) } : {}),
            expectedDisplay: q.expectedDisplay.slice(0, 80),
            hint: q.hint.slice(0, 400),
            workStyle: 'box',
            ...(ws ? { workspace: ws } : {}),
          };
        }),
      },
    });
  }

  const explicitWpTopics: ExitTicketTopic[] = [
    'gk-unit-3',
    'g1-unit-6',
    'g2-unit-6',
    'g3-unit-6',
    'g4-unit-7',
    'unit-4',
  ];
  for (const topic of explicitWpTopics) {
    const grade = inferGradeFromTopic(topic);
    const qs = generateExitTicket(topic, 6, 42);
    requests.push({
      surface: 'word-problem-studio',
      generator: `word-problem-studio:explicit:${topic}:es`,
      request: {
        title: `Taller de Problemas - ${topic}`,
        subtitle: `${formatGradeLabel(grade)} · Problemas en Español`,
        directions: 'Muestra tu trabajo en cada cuadro y escribe la respuesta.',
        grade,
        language: 'es',
        themeLabel: 'Space',
        readingLevelLabel: 'ELL',
        includeAnswerKey: true,
        vocab: [
          { term: 'Cociente', definition: 'El resultado de una división.' },
          { term: 'Área', definition: 'La cantidad de superficie dentro de una figura 2D.' },
        ],
        problems: qs.map((q) => {
          const ws = deriveTopicPdfWorkspace(topic, q.prompt, q.standard);
          return {
            id: q.id,
            unitLabel: q.unitLabel.slice(0, 60),
            standard: q.standard.slice(0, 40),
            prompt: q.prompt.slice(0, 600),
            ...(q.choices ? { choices: q.choices.slice(0, 6) } : {}),
            expectedDisplay: q.expectedDisplay.slice(0, 80),
            hint: q.hint.slice(0, 400),
            workStyle: 'box',
            ...(ws ? { workspace: ws } : {}),
          };
        }),
      },
    });
  }

  return requests;
}
