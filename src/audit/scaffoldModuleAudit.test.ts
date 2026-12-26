import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import type { AppCapabilities, AppDomain, AppModuleEntry, SubjectDefinition } from '../data/appRegistry.ts';
import type { GradeId } from '../data/curriculum.ts';
import { discoverDomainPlugins, runDomainPlugins } from './pluginLoader.ts';
import type {
  AuditCheckContext,
  NodeChildProcessLike,
  NodeFsLike,
  NodePathLike,
  NodeProcessLike,
  NodeUrlLike,
} from './types.ts';
import { scanSourceFilesForUniversalHygiene } from './universalAudits.ts';

type ScaffoldKind = 'studio' | 'subject' | 'tool';

interface ScaffoldModuleOptions {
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

interface ScaffoldGeneratedFile {
  relPath: string;
  absPath: string;
  content: string;
  action: 'create' | 'update';
}

interface ScaffoldPatchRecord {
  targetFile: string;
  description: string;
  applied: boolean;
  preview: string;
}

interface ScaffoldResult {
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

interface ScaffoldModuleExports {
  formatScaffoldHelp: () => string;
  parseCapabilitiesInput: (raw: string) => Partial<AppCapabilities>;
  parseScaffoldCliArgs: (argv: readonly string[]) => {
    help: boolean;
    options?: ScaffoldModuleOptions;
  };
  scaffoldModule: (options: ScaffoldModuleOptions) => ScaffoldResult;
}

interface ExtendedNodeFsLike extends NodeFsLike {
  copyFileSync: (src: string, dest: string) => void;
  mkdirSync: (dirPath: string, opts?: { recursive?: boolean }) => void;
  mkdtempSync: (prefix: string) => string;
  rmSync: (targetPath: string, opts?: { recursive?: boolean; force?: boolean }) => void;
  writeFileSync: (filePath: string, data: string, encoding: 'utf8') => void;
}

interface NodeOsLike {
  tmpdir: () => string;
}

function getNodeBuiltin<T>(id: string): T {
  const proc = (globalThis as { process?: NodeProcessLike }).process;
  const mod = proc?.getBuiltinModule?.(id) as T | undefined;
  if (!mod) {
    throw new Error(`Node builtin "${id}" is required in scaffoldModuleAudit.test.ts.`);
  }
  return mod;
}

function getRepoRoot(): string {
  const proc = (globalThis as { process?: NodeProcessLike }).process;
  if (!proc?.cwd) {
    throw new Error('process.cwd() is required in scaffoldModuleAudit.test.ts.');
  }
  return proc.cwd();
}

function getProcessExecPath(): string {
  const proc = (globalThis as { process?: NodeProcessLike }).process;
  if (!proc?.execPath) {
    throw new Error('process.execPath is required in scaffoldModuleAudit.test.ts.');
  }
  return proc.execPath;
}

let cachedScaffolder: Promise<ScaffoldModuleExports> | undefined;

function loadScaffolder(): Promise<ScaffoldModuleExports> {
  if (!cachedScaffolder) {
    const pathMod = getNodeBuiltin<NodePathLike>('node:path');
    const urlMod = getNodeBuiltin<NodeUrlLike>('node:url');
    const scriptUrl = urlMod.pathToFileURL(
      pathMod.join(getRepoRoot(), 'scripts', 'scaffoldModule.ts')
    ).href;
    cachedScaffolder = import(/* @vite-ignore */ scriptUrl) as Promise<ScaffoldModuleExports>;
  }
  return cachedScaffolder;
}

function assertValidTypeScriptSyntax(filePath: string, source: string): void {
  const isTsx = filePath.endsWith('.tsx');
  const result = ts.transpileModule(source, {
    fileName: filePath,
    reportDiagnostics: true,
    compilerOptions: {
      target: ts.ScriptTarget.ESNext,
      module: ts.ModuleKind.ESNext,
      ...(isTsx ? { jsx: ts.JsxEmit.ReactJSX } : {}),
    },
  });
  const errors = (result.diagnostics ?? []).filter(
    (d) => d.category === ts.DiagnosticCategory.Error
  );
  const formatted = errors
    .map((d) => ts.flattenDiagnosticMessageText(d.messageText, '\n'))
    .join('; ');
  expect(errors, `TypeScript syntax errors in ${filePath}: ${formatted}`).toEqual([]);
}

function assertGeneratedSourceGuardrails(files: ReadonlyArray<{ relPath: string; content: string }>): void {
  const urlProtocolRegex = new RegExp('https?' + '://', 'i');
  const sourceMap: Record<string, string> = {};

  for (const file of files) {
    if (!file.relPath.endsWith('.ts') && !file.relPath.endsWith('.tsx')) continue;
    const isDetectorPlugin = file.relPath.startsWith('src/audit/plugins/');
    if (!isDetectorPlugin) {
      expect(file.content, `${file.relPath} must not contain inline style=`).not.toMatch(
        /\bstyle\s*=\s*(?:\{\{|["'])/
      );
      expect(file.content, `${file.relPath} must not use persistent client storage`).not.toMatch(
        /\b(?:window\.)?(?:localStorage|sessionStorage|indexedDB)\s*(?:\.|\[)|\bdocument\.cookie\b/
      );
    }
    expect(file.content, `${file.relPath} must not contain external http(s) URLs`).not.toMatch(
      urlProtocolRegex
    );
    assertValidTypeScriptSyntax(file.relPath, file.content);
    if (!file.relPath.endsWith('.test.ts')) {
      sourceMap[file.relPath] = file.content;
    }
  }

  const findings = scanSourceFilesForUniversalHygiene(sourceMap);
  expect(findings, `Universal hygiene findings: ${JSON.stringify(findings)}`).toEqual([]);
}

function copyDirRecursive(
  fsMod: ExtendedNodeFsLike,
  pathMod: NodePathLike,
  srcDir: string,
  destDir: string
): void {
  fsMod.mkdirSync(destDir, { recursive: true });
  for (const entry of fsMod.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = pathMod.join(srcDir, entry.name);
    const destPath = pathMod.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(fsMod, pathMod, srcPath, destPath);
    } else if (entry.isFile()) {
      fsMod.copyFileSync(srcPath, destPath);
    }
  }
}

function assertStudioContractMarkers(content: string, opts: { isEarlyReader: boolean }): void {
  expect(content).toContain('onChange={setMode}');
  expect(content).not.toContain('onModeChange');
  expect(content).toContain("playSound('nudge')");
  expect(content).toContain("playSound(res.ok ? 'correct' : 'nudge')");
  expect(content).not.toContain("playSound('wrong')");
  expect(content).toContain('attempts: prev.attempts + 1');
  expect(content).toContain('solved: prev.solved + (res.ok ? 1 : 0)');
  expect(content).not.toMatch(/\battempted\b/);
  if (opts.isEarlyReader) {
    expect(content).toContain('Read to Me');
    expect(content).toContain('text-base font-black');
  }
}

function countOccurrences(haystack: string, needle: string): number {
  let count = 0;
  let pos = 0;
  while ((pos = haystack.indexOf(needle, pos)) !== -1) {
    count += 1;
    pos += needle.length;
  }
  return count;
}

describe('R5: Contract-first module scaffolder (scripts/scaffoldModule.ts)', () => {
  it('scaffolds a Kindergarten math studio (grade === 0) with engine, test, @container UI, worksheet, and falsy-zero safety', async () => {
    const { scaffoldModule } = await loadScaffolder();
    const fsMod = getNodeBuiltin<ExtendedNodeFsLike>('node:fs');
    const pathMod = getNodeBuiltin<NodePathLike>('node:path');
    const osMod = getNodeBuiltin<NodeOsLike>('node:os');
    const tmpDir = fsMod.mkdtempSync(pathMod.join(osMod.tmpdir(), 'emath-scaffold-k-'));

    try {
      const result = scaffoldModule({
        kind: 'studio',
        domain: 'math',
        grade: 0,
        unitNumber: 2,
        slug: 'k-pattern-blocks',
        title: 'Pattern Blocks',
        outRoot: tmpDir,
      });

      expect(result.ok).toBe(true);
      expect(result.grade).toBe(0);
      expect(result.unitNumber).toBe(2);
      expect(result.route).toBe('/gk/unit-2/k-pattern-blocks');
      expect(result.route).not.toContain('/g0/');
      expect(result.capabilities.has4Modes).toBe(true);
      expect(result.capabilities.hasWorksheet).toBe(true);
      expect(result.capabilities.hasPrintLayout).toBe(true);
      expect(result.capabilities.hasEarlyReader).toBe(true);
      expect(result.capabilities.hasContainerQueryLayout).toBe(false);

      expect(result.enginePath).toBe('src/math/kPatternBlocks.ts');
      expect(result.engineTestPath).toBe('src/math/kPatternBlocks.test.ts');
      expect(result.uiPath).toBe('src/units/k-pattern-blocks/KPatternBlocksStudio.tsx');
      expect(result.worksheetPath).toBe('src/units/k-pattern-blocks/worksheet.ts');
      expect(result.manifestPath).toBe('scaffold-manifest.json');

      expect(result.manifestEntry.grade).toBe(0);
      expect(result.manifestEntry.unitNumber).toBe(2);
      expect(result.manifestEntry.domain).toBe('math');
      expect(result.manifestEntry.kind).toBe('studio');
      expect(result.wiredPatches.length).toBeGreaterThan(0);

      for (const file of result.files) {
        expect(fsMod.existsSync(file.absPath)).toBe(true);
      }

      const uiFile = result.files.find((f) => f.relPath === result.uiPath);
      expect(uiFile?.content).toContain('@container');
      expect(uiFile?.content).toContain('useStudioShell');
      expect(uiFile?.content).toContain('EarlyReaderToggle');
      expect(uiFile?.content).toContain('ModeSwitcher');
      expect(uiFile?.content).toContain('SprintScoreboard');
      expect(uiFile?.content).toContain('grade: 0');
      assertStudioContractMarkers(uiFile?.content ?? '', { isEarlyReader: true });

      const wsFile = result.files.find((f) => f.relPath === result.worksheetPath);
      expect(wsFile?.content).toContain('buildKPatternBlocksWorksheet');
      expect(wsFile?.content).toContain('Kindergarten');

      assertGeneratedSourceGuardrails(result.files);
    } finally {
      fsMod.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('scaffolds non-math subjects (science & ela) with engine, paired test, @container UI, optional worksheet, and active domain plugin', async () => {
    const { scaffoldModule } = await loadScaffolder();
    const fsMod = getNodeBuiltin<ExtendedNodeFsLike>('node:fs');
    const pathMod = getNodeBuiltin<NodePathLike>('node:path');
    const osMod = getNodeBuiltin<NodeOsLike>('node:os');
    const tmpDir = fsMod.mkdtempSync(pathMod.join(osMod.tmpdir(), 'emath-scaffold-subj-'));

    try {
      const scienceRes = scaffoldModule({
        kind: 'subject',
        domain: 'science',
        slug: 'states-of-matter',
        title: 'States of Matter',
        outRoot: tmpDir,
      });

      expect(scienceRes.ok).toBe(true);
      expect(scienceRes.domain).toBe('science');
      expect(scienceRes.route).toBe('/science/states-of-matter');
      expect(scienceRes.enginePath).toBe('src/science/statesOfMatter.ts');
      expect(scienceRes.engineTestPath).toBe('src/science/statesOfMatter.test.ts');
      expect(scienceRes.uiPath).toBe('src/units/states-of-matter/StatesOfMatterStudio.tsx');
      expect(scienceRes.worksheetPath).toBeUndefined();
      expect(scienceRes.pluginPath).toBe('src/audit/plugins/science.plugin.ts');
      expect(scienceRes.subjectEntry?.engineDir).toBe('src/science');
      expect(scienceRes.subjectEntry?.modules).toEqual([scienceRes.manifestEntry]);

      const scienceUi = scienceRes.files.find((f) => f.relPath === scienceRes.uiPath);
      expect(scienceUi?.content).toContain('@container');
      expect(scienceUi?.content).toContain('@min-[640px]');
      assertStudioContractMarkers(scienceUi?.content ?? '', { isEarlyReader: false });

      assertGeneratedSourceGuardrails(scienceRes.files);

      // Verify generated plugin is valid and passes against the scaffolded science module
      const plugins = await discoverDomainPlugins(pathMod.join(tmpDir, 'src', 'audit', 'plugins'));
      expect(plugins.map((p) => p.id)).toEqual(['science']);
      const ctx: AuditCheckContext = {
        repoRoot: tmpDir,
        isCiMode: true,
        activeDomains: ['science'],
        modules: [scienceRes.manifestEntry],
        getModulesByCapability: (cap, domain) =>
          [scienceRes.manifestEntry].filter(
            (m) => m.capabilities[cap] === true && (domain === undefined || m.domain === domain)
          ),
        getModulesByDomain: (domain) =>
          domain === 'science' ? [scienceRes.manifestEntry] : [],
      };
      const pluginRun = await runDomainPlugins(plugins, ctx);
      expect(pluginRun.overallOk).toBe(true);
      expect(pluginRun.plugins[0]?.status).toBe('PASS');

      // Also scaffold an ELA subject with worksheet enabled
      const elaRes = scaffoldModule({
        kind: 'subject',
        domain: 'ela',
        slug: 'phonics-blend',
        title: 'Phonics Blend',
        capabilities: { hasWorksheet: true, hasPrintLayout: true },
        outRoot: tmpDir,
      });
      expect(elaRes.enginePath).toBe('src/ela/phonicsBlend.ts');
      expect(elaRes.engineTestPath).toBe('src/ela/phonicsBlend.test.ts');
      expect(elaRes.worksheetPath).toBe('src/units/phonics-blend/worksheet.ts');
      expect(elaRes.pluginPath).toBe('src/audit/plugins/ela.plugin.ts');
      assertGeneratedSourceGuardrails(elaRes.files);
    } finally {
      fsMod.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('scaffolds a standalone classroom tool cleanly without worksheet or 4-mode boilerplate', async () => {
    const { scaffoldModule } = await loadScaffolder();
    const fsMod = getNodeBuiltin<ExtendedNodeFsLike>('node:fs');
    const pathMod = getNodeBuiltin<NodePathLike>('node:path');
    const osMod = getNodeBuiltin<NodeOsLike>('node:os');
    const tmpDir = fsMod.mkdtempSync(pathMod.join(osMod.tmpdir(), 'emath-scaffold-tool-'));

    try {
      const res = scaffoldModule({
        kind: 'tool',
        slug: 'fluency-timer',
        title: 'Fluency Timer',
        outRoot: tmpDir,
      });

      expect(res.ok).toBe(true);
      expect(res.domain).toBe('tool');
      expect(res.route).toBe('/fluency-timer');
      expect(res.capabilities.has4Modes).toBe(false);
      expect(res.capabilities.hasWorksheet).toBe(false);
      expect(res.capabilities.hasReadAloud).toBe(true);
      expect(res.enginePath).toBe('src/tool/fluencyTimer.ts');
      expect(res.engineTestPath).toBe('src/tool/fluencyTimer.test.ts');
      expect(res.uiPath).toBe('src/pages/FluencyTimerPage.tsx');
      expect(res.worksheetPath).toBeUndefined();
      expect(res.pluginPath).toBeUndefined();
      expect(res.manifestEntry.kind).toBe('tool');

      assertGeneratedSourceGuardrails(res.files);
    } finally {
      fsMod.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it(
    'patches a temporary copy of real src/ + tsconfig.json cleanly without duplicates, preserves non-TDZ order, and passes full semantic ts.createProgram typecheck',
    async () => {
      const { scaffoldModule } = await loadScaffolder();
      const fsMod = getNodeBuiltin<ExtendedNodeFsLike>('node:fs');
      const pathMod = getNodeBuiltin<NodePathLike>('node:path');
      const osMod = getNodeBuiltin<NodeOsLike>('node:os');
      const repoRoot = getRepoRoot();
      const tmpRepo = fsMod.mkdtempSync(pathMod.join(osMod.tmpdir(), 'emath-scaffold-patch-'));

      try {
        copyDirRecursive(
          fsMod,
          pathMod,
          pathMod.join(repoRoot, 'src'),
          pathMod.join(tmpRepo, 'src')
        );
        fsMod.copyFileSync(
          pathMod.join(repoRoot, 'tsconfig.json'),
          pathMod.join(tmpRepo, 'tsconfig.json')
        );
        fsMod.copyFileSync(
          pathMod.join(repoRoot, 'package.json'),
          pathMod.join(tmpRepo, 'package.json')
        );

        // 1. Kindergarten math studio patch
        const mathPatchRes = scaffoldModule({
          kind: 'studio',
          domain: 'math',
          grade: 0,
          unitNumber: 2,
          slug: 'k-patch-blocks',
          title: 'K Patch Blocks',
          outRoot: tmpRepo,
        });
        expect(mathPatchRes.wiredPatches.every((p) => p.applied)).toBe(true);
        expect(mathPatchRes.wiredPatches.map((p) => p.targetFile).sort()).toEqual([
          'src/data/curriculum.ts',
          'src/data/studioRoutes.ts',
          'src/math/arithmeticChainAudit.ts',
        ]);

        // 2. Science subject patch
        const sciencePatchRes = scaffoldModule({
          kind: 'subject',
          domain: 'science',
          slug: 'water-cycle',
          title: 'Water Cycle',
          outRoot: tmpRepo,
        });
        expect(sciencePatchRes.wiredPatches.every((p) => p.applied)).toBe(true);
        expect(sciencePatchRes.wiredPatches.map((p) => p.targetFile).sort()).toEqual([
          'src/data/appRegistry.ts',
          'src/data/studioRoutes.ts',
        ]);

        // 3. Standalone tool patch
        const toolPatchRes = scaffoldModule({
          kind: 'tool',
          slug: 'number-spinner',
          title: 'Number Spinner',
          outRoot: tmpRepo,
        });
        expect(toolPatchRes.wiredPatches.every((p) => p.applied)).toBe(true);
        expect(toolPatchRes.wiredPatches.map((p) => p.targetFile).sort()).toEqual([
          'src/App.tsx',
          'src/data/appRegistry.ts',
        ]);

        // Idempotency: re-running same scaffolds must not insert duplicates
        scaffoldModule({
          kind: 'studio',
          domain: 'math',
          grade: 0,
          unitNumber: 2,
          slug: 'k-patch-blocks',
          title: 'K Patch Blocks',
          outRoot: tmpRepo,
        });
        scaffoldModule({
          kind: 'subject',
          domain: 'science',
          slug: 'water-cycle',
          title: 'Water Cycle',
          outRoot: tmpRepo,
        });
        scaffoldModule({
          kind: 'tool',
          slug: 'number-spinner',
          title: 'Number Spinner',
          outRoot: tmpRepo,
        });

        const appRegistryAfter = fsMod.readFileSync(
          pathMod.join(tmpRepo, 'src', 'data', 'appRegistry.ts'),
          'utf8'
        );
        const studioRoutesAfter = fsMod.readFileSync(
          pathMod.join(tmpRepo, 'src', 'data', 'studioRoutes.ts'),
          'utf8'
        );
        const curriculumAfter = fsMod.readFileSync(
          pathMod.join(tmpRepo, 'src', 'data', 'curriculum.ts'),
          'utf8'
        );
        const chainAuditAfter = fsMod.readFileSync(
          pathMod.join(tmpRepo, 'src', 'math', 'arithmeticChainAudit.ts'),
          'utf8'
        );
        const appTsxAfter = fsMod.readFileSync(pathMod.join(tmpRepo, 'src', 'App.tsx'), 'utf8');

        expect(countOccurrences(appRegistryAfter, "path: '/science/water-cycle'")).toBe(1);
        expect(countOccurrences(appRegistryAfter, "path: '/number-spinner'")).toBe(1);
        expect(countOccurrences(appRegistryAfter, "id: 'science'")).toBe(1);
        expect(countOccurrences(studioRoutesAfter, "path: '/gk/unit-2/k-patch-blocks'")).toBe(1);
        expect(countOccurrences(studioRoutesAfter, "path: '/science/water-cycle'")).toBe(1);
        expect(countOccurrences(curriculumAfter, "path: '/gk/unit-2/k-patch-blocks'")).toBe(1);
        expect(countOccurrences(chainAuditAfter, "'/gk/unit-2/k-patch-blocks':")).toBe(1);
        expect(countOccurrences(appTsxAfter, "'/number-spinner':")).toBe(1);

        // Regression: Kindergarten math studio patched into GRADE_LIST (not GRADE_ACCENTS)
        const gradeListIdx = curriculumAfter.indexOf('export const GRADE_LIST');
        const kPatchIdx = curriculumAfter.indexOf("path: '/gk/unit-2/k-patch-blocks'");
        expect(gradeListIdx).toBeGreaterThan(-1);
        expect(kPatchIdx).toBeGreaterThan(gradeListIdx);

        // Regression: non-TDZ declaration order in studioRoutes.ts (const Lazy declared BEFORE EXTRA_STUDIO_ROUTES & STUDIO_ROUTE_LIST)
        const extraRoutesIdx = studioRoutesAfter.indexOf('export const EXTRA_STUDIO_ROUTES');
        const routeListIdx = studioRoutesAfter.indexOf('export const STUDIO_ROUTE_LIST');
        const mathLazyIdx = studioRoutesAfter.indexOf('const KPatchBlocksStudioLazy =');
        const scienceLazyIdx = studioRoutesAfter.indexOf('const WaterCycleStudioLazy =');
        expect(extraRoutesIdx).toBeGreaterThan(-1);
        expect(routeListIdx).toBeGreaterThan(extraRoutesIdx);
        expect(mathLazyIdx).toBeGreaterThan(-1);
        expect(mathLazyIdx).toBeLessThan(routeListIdx);
        expect(scienceLazyIdx).toBeGreaterThan(-1);
        expect(scienceLazyIdx).toBeLessThan(extraRoutesIdx);

        // Full semantic TypeScript check (equivalent to `tsc --noEmit`) on the patched temp src/
        const tsconfigPath = pathMod.join(tmpRepo, 'tsconfig.json');
        const configFile = ts.readConfigFile(tsconfigPath, (p) => fsMod.readFileSync(p, 'utf8'));
        expect(configFile.error).toBeUndefined();
        const parsedConfig = ts.parseJsonConfigFileContent(
          configFile.config,
          ts.sys,
          tmpRepo
        );
        expect(parsedConfig.errors).toEqual([]);

        const host = ts.createCompilerHost(parsedConfig.options);
        const repoAnchor = pathMod.join(repoRoot, 'src', '__anchor__.ts');
        const modCache = ts.createModuleResolutionCache(
          tmpRepo,
          (f) => host.getCanonicalFileName(f),
          parsedConfig.options
        );
        host.resolveModuleNames = (moduleNames, containingFile) =>
          moduleNames.map((name) => {
            const isRelative =
              name.startsWith('./') || name.startsWith('../') || name.startsWith('/');
            const firstAttempt = ts.resolveModuleName(
              name,
              isRelative ? containingFile : repoAnchor,
              parsedConfig.options,
              host,
              modCache
            ).resolvedModule;
            if (!firstAttempt && isRelative) {
              const repoContaining = pathMod.join(
                repoRoot,
                pathMod.relative(tmpRepo, containingFile)
              );
              return ts.resolveModuleName(
                name,
                repoContaining,
                parsedConfig.options,
                host,
                modCache
              ).resolvedModule;
            }
            return firstAttempt;
          });
        host.resolveTypeReferenceDirectives = (
          typeDirectiveNames,
          _containingFile,
          _redirectedReference,
          options
        ) =>
          typeDirectiveNames.map((name) => {
            const directiveName = typeof name === 'string' ? name : name.fileName;
            return ts.resolveTypeReferenceDirective(
              directiveName,
              repoAnchor,
              options,
              host
            ).resolvedTypeReferenceDirective;
          });

        const program = ts.createProgram(parsedConfig.fileNames, parsedConfig.options, host);
        const diagnostics = ts.getPreEmitDiagnostics(program);
        const errorDiagnostics = diagnostics
          .filter((d) => d.category === ts.DiagnosticCategory.Error)
          .map((d) => {
            const loc =
              d.file && d.start !== undefined
                ? `${pathMod.relative(tmpRepo, d.file.fileName)}:${d.file.getLineAndCharacterOfPosition(d.start).line + 1}`
                : 'global';
            return `${loc} TS${d.code}: ${ts.flattenDiagnosticMessageText(d.messageText, '\n')}`;
          });
        expect(
          errorDiagnostics,
          `Semantic TypeScript errors in scaffolded/patched temp repo:\n${errorDiagnostics.join('\n')}`
        ).toEqual([]);
      } finally {
        fsMod.rmSync(tmpRepo, { recursive: true, force: true });
      }
    },
    90_000
  );

  it('supports dry-run without writing any files to disk and executes cleanly via CLI', async () => {
    const { scaffoldModule } = await loadScaffolder();
    const fsMod = getNodeBuiltin<ExtendedNodeFsLike>('node:fs');
    const pathMod = getNodeBuiltin<NodePathLike>('node:path');
    const osMod = getNodeBuiltin<NodeOsLike>('node:os');
    const cpMod = getNodeBuiltin<NodeChildProcessLike>('node:child_process');
    const tmpDir = fsMod.mkdtempSync(pathMod.join(osMod.tmpdir(), 'emath-scaffold-dry-'));

    try {
      const res = scaffoldModule({
        kind: 'studio',
        domain: 'math',
        grade: 3,
        unitNumber: 1,
        slug: 'equal-arrays',
        title: 'Equal Arrays',
        outRoot: tmpDir,
        dryRun: true,
      });
      expect(res.dryRun).toBe(true);
      expect(res.writtenPaths).toEqual([]);
      expect(res.files.length).toBeGreaterThanOrEqual(4);
      expect(fsMod.readdirSync(tmpDir)).toEqual([]);

      const scriptPath = pathMod.join(getRepoRoot(), 'scripts', 'scaffoldModule.ts');
      const helpRun = cpMod.spawnSync(getProcessExecPath(), [scriptPath, '--help'], {
        cwd: getRepoRoot(),
        encoding: 'utf8',
      });
      expect(helpRun.status).toBe(0);
      expect(helpRun.stdout).toContain('Contract-First Module Scaffolder');

      const cliDryRun = cpMod.spawnSync(
        getProcessExecPath(),
        [
          scriptPath,
          '--kind',
          'tool',
          '--slug',
          'cli-dry-tool',
          '--title',
          'CLI Dry Tool',
          '--out-root',
          tmpDir,
          '--dry-run',
        ],
        {
          cwd: getRepoRoot(),
          encoding: 'utf8',
        }
      );
      expect(cliDryRun.status).toBe(0);
      const cliParsed = JSON.parse(cliDryRun.stdout ?? '{}') as {
        ok?: boolean;
        dryRun?: boolean;
        route?: string;
        writtenPaths?: string[];
      };
      expect(cliParsed.ok).toBe(true);
      expect(cliParsed.dryRun).toBe(true);
      expect(cliParsed.route).toBe('/cli-dry-tool');
      expect(cliParsed.writtenPaths).toEqual([]);
      expect(fsMod.readdirSync(tmpDir)).toEqual([]);
    } finally {
      fsMod.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('fails loudly on invalid inputs and malformed CLI arguments', async () => {
    const {
      formatScaffoldHelp,
      parseCapabilitiesInput,
      parseScaffoldCliArgs,
      scaffoldModule,
    } = await loadScaffolder();
    const osMod = getNodeBuiltin<NodeOsLike>('node:os');
    const safeOut = osMod.tmpdir();

    // Math studio missing required grade
    expect(() =>
      scaffoldModule({
        kind: 'studio',
        domain: 'math',
        slug: 'missing-grade',
        title: 'Missing Grade',
        outRoot: safeOut,
        dryRun: true,
      })
    ).toThrow(/Grade/i);

    // Invalid slugs
    for (const badSlug of ['', 'BadSlug', '1starts-with-num', 'bad slug', 'bad_slug']) {
      expect(() =>
        scaffoldModule({
          kind: 'tool',
          slug: badSlug,
          title: 'Bad Slug',
          outRoot: safeOut,
          dryRun: true,
        })
      ).toThrow(/Invalid slug/i);
    }

    // Invalid routes
    for (const badRoute of ['', 'no-leading-slash', '/', '/bad space']) {
      expect(() =>
        scaffoldModule({
          kind: 'tool',
          slug: 'valid-slug',
          title: 'Valid Title',
          route: badRoute,
          outRoot: safeOut,
          dryRun: true,
        })
      ).toThrow(/Invalid route/i);
    }

    // Empty title, invalid unit, invalid kind
    expect(() =>
      scaffoldModule({
        kind: 'tool',
        slug: 'valid-tool',
        title: '   ',
        outRoot: safeOut,
        dryRun: true,
      })
    ).toThrow(/Invalid title/i);

    expect(() =>
      scaffoldModule({
        kind: 'studio',
        domain: 'math',
        grade: 0,
        unitNumber: 8,
        slug: 'bad-unit',
        title: 'Bad Unit',
        outRoot: safeOut,
        dryRun: true,
      })
    ).toThrow(/Invalid --unit/i);

    expect(() =>
      scaffoldModule({
        kind: 'subject',
        slug: 'missing-domain',
        title: 'Missing Domain',
        outRoot: safeOut,
        dryRun: true,
      })
    ).toThrow(/--domain is required/i);

    // CLI parser checks
    expect(formatScaffoldHelp()).toContain('--kind');
    expect(parseScaffoldCliArgs(['--help']).help).toBe(true);
    const parsedK = parseScaffoldCliArgs([
      '--kind',
      'studio',
      '--domain',
      'math',
      '--grade',
      'k',
      '--unit',
      '2',
      '--slug',
      'k-cli-test',
      '--title',
      'K CLI Test',
      '--dry-run',
    ]);
    expect(parsedK.help).toBe(false);
    expect(parsedK.options?.grade).toBe(0);
    expect(parsedK.options?.unitNumber).toBe(2);
    expect(parsedK.options?.dryRun).toBe(true);

    expect(() => parseScaffoldCliArgs(['--kind', 'studio', '--slug', 'x'])).toThrow(/--title/);
    expect(() => parseScaffoldCliArgs(['--kind', 'studio', '--grade', '6', '--slug', 'x', '--title', 'X'])).toThrow(
      /Invalid --grade/i
    );
    expect(() => parseScaffoldCliArgs(['--unknown-flag'])).toThrow(/Unknown CLI flag/i);
    expect(() => parseCapabilitiesInput('{"hasWorksheet":"yes"}')).toThrow(/boolean/i);
    expect(() => parseCapabilitiesInput('unknownCap=true')).toThrow(/Unknown capability/i);
    expect(parseCapabilitiesInput('hasWorksheet=true,has4Modes=false')).toEqual({
      hasWorksheet: true,
      has4Modes: false,
    });
  });
});
