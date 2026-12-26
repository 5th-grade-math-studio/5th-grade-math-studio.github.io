/// <reference types="vite/client" />
import type { AppDomain, SubjectDefinition } from '../data/appRegistry.ts';
import type {
  QuestionCraftInputItem,
} from './questionCraft.ts';
import type {
  AuditCheckContext,
  NodeFsLike,
  NodePathLike,
  NodeProcessLike,
  NodeUrlLike,
} from './types.ts';

export interface QuestionCraftProvider {
  readonly id: string;
  readonly domain: AppDomain;
  readonly collect: (
    ctx: AuditCheckContext
  ) => Promise<QuestionCraftInputItem[]> | QuestionCraftInputItem[];
}

interface ParsedStudioRouteMeta {
  path: string;
  grade?: number;
  domain?: AppDomain;
  unitDir: string;
}

interface WorksheetProblemLike {
  id: number | string;
  prompt: string;
  answer?: string;
  stepsSummary?: string;
}

interface WorksheetSpecLike {
  title: string;
  subtitle: string;
  directions: string;
  problems: WorksheetProblemLike[];
}

const WORKSHEET_SEEDS = [101, 202, 303] as const;

function getNodeBuiltin<T>(id: string): T | undefined {
  const proc = (globalThis as { process?: NodeProcessLike }).process;
  return proc?.getBuiltinModule?.(id) as T | undefined;
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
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

function withSeededMathRandom<T>(seed: number, fn: () => T): T {
  const originalRandom = Math.random;
  Math.random = mulberry32(seed);
  try {
    return fn();
  } finally {
    Math.random = originalRandom;
  }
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
      if (ch === quote) quote = null;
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
  lazyBindings: ReadonlyMap<string, string>,
  routes: ParsedStudioRouteMeta[]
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
    const domainMatch = /\bdomain\s*:\s*(['"])([^'"]+)\1/.exec(entryBody);
    const domain = domainMatch ? (domainMatch[2] as AppDomain) : undefined;

    const inlineLazyMatch =
      /\bcomponent\s*:\s*retryableLazy\s*\(\s*\(\)\s*=>\s*import\s*\(\s*(['"])\.\.\/units\/([^/'"]+)\/[^/'"]+\.tsx\1\s*\)/.exec(
        entryBody
      );

    let unitDir: string | undefined;
    if (inlineLazyMatch) {
      unitDir = inlineLazyMatch[2];
    } else {
      const compMatch = /\bcomponent\s*:\s*([A-Za-z_$][\w$]*)\b/.exec(entryBody);
      if (compMatch) {
        unitDir = lazyBindings.get(compMatch[1]);
      }
    }

    if (routePath && unitDir) {
      routes.push({
        path: routePath,
        ...(gradeNum !== undefined && Number.isInteger(gradeNum) && gradeNum >= 0
          ? { grade: gradeNum }
          : {}),
        ...(domain !== undefined ? { domain } : {}),
        unitDir,
      });
    }
  }
}

function parseStudioRoutesMeta(source: string): ParsedStudioRouteMeta[] {
  const clean = stripJsComments(source);
  const lazyBindings = new Map<string, string>();
  const bindingRegex =
    /\bconst\s+([A-Za-z_$][\w$]*)\s*=\s*retryableLazy\s*\(\s*\(\)\s*=>\s*import\s*\(\s*(['"])\.\.\/units\/([^/'"]+)\/[^/'"]+\.tsx\2\s*\)/g;
  for (const m of clean.matchAll(bindingRegex)) {
    lazyBindings.set(m[1], m[3]);
  }

  const routes: ParsedStudioRouteMeta[] = [];
  const listDeclMatch = /\bexport\s+const\s+STUDIO_ROUTE_LIST\b[^=]*=/.exec(clean);
  if (listDeclMatch) {
    const arrayOpenIdx = clean.indexOf('[', listDeclMatch.index + listDeclMatch[0].length);
    if (arrayOpenIdx >= 0) {
      const { content: listBody } = extractBalancedBlock(clean, arrayOpenIdx, '[', ']');
      parseRouteArrayBody(listBody, lazyBindings, routes);
    }
  }

  const extraDeclMatch = /\bexport\s+const\s+EXTRA_STUDIO_ROUTES\b[^=]*=/.exec(clean);
  if (extraDeclMatch) {
    const extraOpenIdx = clean.indexOf('[', extraDeclMatch.index + extraDeclMatch[0].length);
    if (extraOpenIdx >= 0) {
      const { content: extraBody } = extractBalancedBlock(clean, extraOpenIdx, '[', ']');
      parseRouteArrayBody(extraBody, lazyBindings, routes);
    }
  }

  return routes;
}

function inferGradeFromSlug(slug: string): number | undefined {
  if (slug.startsWith('gk-')) return 0;
  const m = /^g(\d+)-/.exec(slug);
  if (m) return Number(m[1]);
  return undefined;
}

function inferGradeFromSubtitle(subtitle: string): number | undefined {
  if (/\bkindergarten\b/i.test(subtitle)) return 0;
  const m = /\bgrade\s*(\d)\b/i.exec(subtitle);
  if (m) return Number(m[1]);
  return undefined;
}

function inferUnitIdFromPathOrSubtitle(routePath: string | undefined, subtitle: string): string | undefined {
  if (routePath) {
    const m = /\/(unit-\d+)\b/i.exec(routePath);
    if (m) return m[1].toLowerCase();
  }
  const subMatch = /\bunit\s+(\d+)\b/i.exec(subtitle);
  if (subMatch) return `unit-${subMatch[1]}`;
  return undefined;
}

async function collectWorksheetItems(ctx: AuditCheckContext): Promise<QuestionCraftInputItem[]> {
  const fsMod = getNodeBuiltin<NodeFsLike>('node:fs');
  const pathMod = getNodeBuiltin<NodePathLike>('node:path');
  const urlMod = getNodeBuiltin<NodeUrlLike>('node:url');

  const routeByUnitDir = new Map<string, ParsedStudioRouteMeta>();
  if (fsMod && pathMod) {
    const routesFile = pathMod.join(ctx.repoRoot, 'src', 'data', 'studioRoutes.ts');
    if (fsMod.existsSync(routesFile)) {
      try {
        const parsed = parseStudioRoutesMeta(fsMod.readFileSync(routesFile, 'utf8'));
        for (const r of parsed) {
          if (!routeByUnitDir.has(r.unitDir)) {
            routeByUnitDir.set(r.unitDir, r);
          }
        }
      } catch {
        // Fallback to module/slug/subtitle inference below
      }
    }
  }

  const moduleByPath = new Map(ctx.modules.map((m) => [m.path, m]));
  const worksheetModules: Array<{ slug: string; mod: Record<string, unknown> }> = [];

  if (fsMod && pathMod && urlMod) {
    const unitsDir = pathMod.join(ctx.repoRoot, 'src', 'units');
    if (fsMod.existsSync(unitsDir)) {
      const slugs = fsMod
        .readdirSync(unitsDir, { withFileTypes: true })
        .filter((entry) => {
          if (entry.isDirectory()) return true;
          if (entry.isSymbolicLink()) {
            return fsMod.statSync(pathMod.join(unitsDir, entry.name)).isDirectory();
          }
          return false;
        })
        .map((entry) => entry.name)
        .sort((a, b) => a.localeCompare(b));

      for (const slug of slugs) {
        const wsPath = pathMod.join(unitsDir, slug, 'worksheet.ts');
        if (!fsMod.existsSync(wsPath)) continue;
        const mod = (await import(/* @vite-ignore */ urlMod.pathToFileURL(wsPath).href)) as Record<
          string,
          unknown
        >;
        worksheetModules.push({ slug, mod });
      }
    }
  } else {
    try {
      const globbed = import.meta.glob<Record<string, unknown>>('../units/*/worksheet.ts', {
        eager: true,
      });
      for (const [rawPath, mod] of Object.entries(globbed)) {
        const m = /units\/([^/]+)\/worksheet\.ts$/.exec(rawPath);
        if (m) worksheetModules.push({ slug: m[1], mod });
      }
    } catch {
      return [];
    }
  }

  const items: QuestionCraftInputItem[] = [];

  for (const { slug, mod } of worksheetModules) {
    const buildKeys = Object.keys(mod).filter(
      (k) => /^build.*Worksheet$/.test(k) && typeof mod[k] === 'function'
    );
    if (buildKeys.length !== 1) continue;
    const buildFn = mod[buildKeys[0]] as () => WorksheetSpecLike;

    const routeMeta = routeByUnitDir.get(slug);
    const matchedMod =
      (routeMeta ? moduleByPath.get(routeMeta.path) : undefined) ??
      ctx.modules.find((m) => m.unitDir?.endsWith(`/${slug}`) || m.unitDir === `src/units/${slug}`);

    if (matchedMod && !matchedMod.capabilities.hasWorksheet) {
      continue;
    }

    for (const seed of WORKSHEET_SEEDS) {
      const spec = withSeededMathRandom(seed, () => buildFn());
      if (!spec || !Array.isArray(spec.problems)) continue;

      const resolvedGrade =
        matchedMod?.grade !== undefined
          ? matchedMod.grade
          : routeMeta?.grade !== undefined
            ? routeMeta.grade
            : inferGradeFromSlug(slug) ?? inferGradeFromSubtitle(spec.subtitle ?? '');

      const resolvedDomain: AppDomain =
        matchedMod?.domain ?? routeMeta?.domain ?? 'math';

      const resolvedUnitId =
        matchedMod?.unitId ?? inferUnitIdFromPathOrSubtitle(routeMeta?.path, spec.subtitle ?? '');

      const setId = `worksheet:${slug}:${seed}`;
      const sourcePath = `src/units/${slug}/worksheet.ts`;

      spec.problems.forEach((prob, idx) => {
        if (typeof prob?.prompt !== 'string') return;
        items.push({
          id: `${setId}:p${String(prob.id ?? idx + 1)}`,
          domain: resolvedDomain,
          surface: 'worksheet',
          ...(resolvedGrade !== undefined ? { grade: resolvedGrade } : {}),
          ...(resolvedUnitId !== undefined ? { unitId: resolvedUnitId } : {}),
          unitLabel: spec.title,
          setId,
          prompt: prob.prompt,
          ...(typeof prob.stepsSummary === 'string' && prob.stepsSummary.trim().length > 0
            ? { hint: prob.stepsSummary, hintRole: 'steps-summary' as const }
            : {}),
          ...(typeof prob.answer === 'string' ? { expectedDisplay: prob.answer } : {}),
          singleBlank: true,
          isOpenRoutine: false,
          sourcePath,
        });
      });
    }
  }

  return items;
}

async function collectScaffoldedNonMathEngineItems(
  ctx: AuditCheckContext
): Promise<QuestionCraftInputItem[]> {
  const fsMod = getNodeBuiltin<NodeFsLike>('node:fs');
  const pathMod = getNodeBuiltin<NodePathLike>('node:path');
  const urlMod = getNodeBuiltin<NodeUrlLike>('node:url');
  if (!fsMod || !pathMod || !urlMod) return [];

  const engineDirsByDomain = new Map<string, AppDomain>();
  for (const domain of ctx.activeDomains) {
    if (domain === 'math') continue;
    engineDirsByDomain.set(`src/${domain}`, domain);
  }

  const appRegistryPath = pathMod.join(ctx.repoRoot, 'src', 'data', 'appRegistry.ts');
  if (fsMod.existsSync(appRegistryPath)) {
    try {
      const regMod = (await import(
        /* @vite-ignore */ urlMod.pathToFileURL(appRegistryPath).href
      )) as { SUBJECT_REGISTRY?: Partial<Record<AppDomain, SubjectDefinition>> };
      if (isObjectRecord(regMod.SUBJECT_REGISTRY)) {
        for (const [domKey, subj] of Object.entries(regMod.SUBJECT_REGISTRY)) {
          if (domKey === 'math' || !subj || !subj.enabled || !subj.engineDir) continue;
          engineDirsByDomain.set(subj.engineDir.replaceAll('\\', '/'), subj.id);
        }
      }
    } catch {
      // Temp repos without full curriculum/appRegistry tree rely on ctx.activeDomains above
    }
  }

  const items: QuestionCraftInputItem[] = [];

  for (const [relEngineDir, domain] of engineDirsByDomain.entries()) {
    const absDir = pathMod.join(ctx.repoRoot, ...relEngineDir.split('/'));
    if (!fsMod.existsSync(absDir)) continue;

    const files = fsMod
      .readdirSync(absDir, { withFileTypes: true })
      .filter((e) => e.isFile() && e.name.endsWith('.ts') && !e.name.endsWith('.test.ts'))
      .map((e) => e.name)
      .sort((a, b) => a.localeCompare(b));

    const domainModules = ctx.getModulesByDomain(domain);

    for (const fileName of files) {
      const absFile = pathMod.join(absDir, fileName);
      const fileStem = fileName.replace(/\.ts$/, '');
      let mod: Record<string, unknown>;
      try {
        mod = (await import(/* @vite-ignore */ urlMod.pathToFileURL(absFile).href)) as Record<
          string,
          unknown
        >;
      } catch {
        continue;
      }
      if (!isObjectRecord(mod)) continue;

      const presetsKey = Object.keys(mod).find(
        (k) => k.endsWith('_PRESETS') && Array.isArray(mod[k])
      );
      const solveKey = Object.keys(mod).find(
        (k) => /^solve[A-Z]/.test(k) && typeof mod[k] === 'function'
      );
      if (!presetsKey || !solveKey) continue;

      const presets = mod[presetsKey] as unknown[];
      const solveFn = mod[solveKey] as (a: number, b: number) => unknown;

      const matchedMod =
        domainModules.length === 1
          ? domainModules[0]
          : domainModules.find((m) =>
              m.id.toLowerCase().replace(/[^a-z0-9]/g, '').includes(fileStem.toLowerCase())
            );
      const modGrade = matchedMod?.grade;
      const modUnitId = matchedMod?.unitId;
      const sourcePath = `${relEngineDir}/${fileName}`;

      presets.forEach((rawPreset, pIdx) => {
        if (!isObjectRecord(rawPreset)) return;
        const aVal = rawPreset.a;
        const bVal = rawPreset.b;
        if (typeof aVal !== 'number' || typeof bVal !== 'number') return;

        let sol: unknown;
        try {
          sol = solveFn(aVal, bVal);
        } catch {
          return;
        }
        if (!isObjectRecord(sol) || !Array.isArray(sol.steps)) return;

        const presetId =
          typeof rawPreset.id === 'string' && rawPreset.id.trim().length > 0
            ? rawPreset.id.trim()
            : `p${pIdx + 1}`;
        const setId = `engine:${domain}:${fileStem}:${presetId}`;

        sol.steps.forEach((rawStep, sIdx) => {
          if (!isObjectRecord(rawStep) || typeof rawStep.narration !== 'string') return;
          const narration = rawStep.narration.trim();
          if (narration.length === 0) return;

          items.push({
            id: `${setId}:s${sIdx}`,
            domain,
            surface: 'demo-narration',
            ...(modGrade !== undefined ? { grade: modGrade } : {}),
            ...(modUnitId !== undefined ? { unitId: modUnitId } : {}),
            ...(matchedMod ? { unitLabel: matchedMod.title } : {}),
            setId,
            prompt: narration,
            singleBlank: false,
            isOpenRoutine: false,
            sourcePath,
          });
        });
      });
    }
  }

  return items;
}

function extractProviderFromModule(
  mod: Record<string, unknown>,
  fileLabel: string
): QuestionCraftProvider {
  if (!isObjectRecord(mod) || !isObjectRecord(mod.questionCraftProvider)) {
    throw new Error(
      `Question craft provider "${fileLabel}" must export a "questionCraftProvider" object.`
    );
  }
  const raw = mod.questionCraftProvider;
  if (typeof raw.id !== 'string' || raw.id.trim().length === 0) {
    throw new Error(`Provider "${fileLabel}" questionCraftProvider.id must be a non-empty string.`);
  }
  if (typeof raw.domain !== 'string' || raw.domain.trim().length === 0) {
    throw new Error(`Provider "${fileLabel}" questionCraftProvider.domain must be a string.`);
  }
  if (typeof raw.collect !== 'function') {
    throw new Error(`Provider "${fileLabel}" questionCraftProvider.collect must be a function.`);
  }
  return raw as unknown as QuestionCraftProvider;
}

async function discoverQuestionCraftProviders(): Promise<QuestionCraftProvider[]> {
  let modulesByPath: Record<string, Record<string, unknown>> | undefined;
  try {
    modulesByPath = import.meta.glob<Record<string, unknown>>(
      './questionCraftProviders/*.provider.ts',
      { eager: true }
    );
  } catch {
    modulesByPath = undefined;
  }

  if (!modulesByPath) {
    const fsMod = getNodeBuiltin<NodeFsLike>('node:fs');
    const pathMod = getNodeBuiltin<NodePathLike>('node:path');
    const urlMod = getNodeBuiltin<NodeUrlLike>('node:url');
    if (!fsMod || !pathMod || !urlMod) return [];

    let providersDir: string;
    if (typeof import.meta.url === 'string' && import.meta.url.startsWith('file:')) {
      providersDir = pathMod.join(
        pathMod.dirname(urlMod.fileURLToPath(import.meta.url)),
        'questionCraftProviders'
      );
    } else {
      const proc = (globalThis as { process?: NodeProcessLike }).process;
      if (!proc) return [];
      providersDir = pathMod.join(proc.cwd(), 'src', 'audit', 'questionCraftProviders');
    }
    if (!fsMod.existsSync(providersDir)) return [];

    const files = fsMod
      .readdirSync(providersDir, { withFileTypes: true })
      .filter((e) => e.isFile() && e.name.endsWith('.provider.ts') && !e.name.endsWith('.test.ts'))
      .map((e) => e.name)
      .sort((a, b) => a.localeCompare(b));

    modulesByPath = {};
    for (const fileName of files) {
      const absPath = pathMod.join(providersDir, fileName);
      modulesByPath[absPath] = (await import(
        /* @vite-ignore */ urlMod.pathToFileURL(absPath).href
      )) as Record<string, unknown>;
    }
  }

  const providers: QuestionCraftProvider[] = [];
  const seenIds = new Set<string>();
  for (const [fileLabel, mod] of Object.entries(modulesByPath)) {
    const provider = extractProviderFromModule(mod, fileLabel);
    if (seenIds.has(provider.id)) {
      throw new Error(`Duplicate question craft provider id "${provider.id}" in "${fileLabel}".`);
    }
    seenIds.add(provider.id);
    providers.push(provider);
  }
  providers.sort((a, b) => a.id.localeCompare(b.id));
  return providers;
}

export async function collectQuestionCraftItems(
  ctx: AuditCheckContext
): Promise<QuestionCraftInputItem[]> {
  const [worksheetItems, nonMathEngineItems, providers] = await Promise.all([
    collectWorksheetItems(ctx),
    collectScaffoldedNonMathEngineItems(ctx),
    discoverQuestionCraftProviders(),
  ]);

  const providerItems: QuestionCraftInputItem[] = [];
  const activeDomainSet = new Set(ctx.activeDomains);
  for (const provider of providers) {
    if (!activeDomainSet.has(provider.domain) && ctx.getModulesByDomain(provider.domain).length === 0) {
      continue;
    }
    const collected = await provider.collect(ctx);
    providerItems.push(...collected);
  }

  return [...worksheetItems, ...nonMathEngineItems, ...providerItems];
}
