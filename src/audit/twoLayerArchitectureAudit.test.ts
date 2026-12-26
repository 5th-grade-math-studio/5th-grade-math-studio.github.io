import { describe, expect, it } from 'vitest';
import {
  APP_REGISTRY,
  APP_REGISTRY_BY_PATH,
  DEFAULT_MATH_STUDIO_CAPABILITIES,
  SUBJECT_REGISTRY,
  getActiveDomains,
  getAppModule,
  getModulesByCapability,
  getModulesByDomain,
  type AppCapabilities,
  type AppDomain,
  type AppModuleEntry,
} from '../data/appRegistry.ts';
import { GRADE_LIST, getCurriculumTotals } from '../data/curriculum.ts';
import { STUDIO_ROUTE_LIST, getStudioRoute } from '../data/studioRoutes.ts';
import {
  discoverDomainPlugins,
  extractPluginFromModule,
  runDomainPlugins,
} from './pluginLoader.ts';
import type {
  AuditCheckContext,
  DomainAuditPlugin,
  NodeFsLike,
  NodePathLike,
  NodeProcessLike,
} from './types.ts';
import {
  UNIVERSAL_CORE_SUITES,
  collectPluginRequiredSuites,
  discoverRequiredSuites,
  runUniversalCopyAudit,
  scanSourceFilesForUniversalHygiene,
} from './universalAudits.ts';

interface ExtendedNodeFsLike extends NodeFsLike {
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
    throw new Error(`Node builtin "${id}" is required in twoLayerArchitectureAudit.test.ts.`);
  }
  return mod;
}

function getRepoRoot(): string {
  const proc = (globalThis as { process?: NodeProcessLike }).process;
  if (!proc?.cwd) {
    throw new Error('process.cwd() is required in twoLayerArchitectureAudit.test.ts.');
  }
  return proc.cwd();
}

function buildContext(
  repoRoot: string,
  modules: readonly AppModuleEntry[],
  isCiMode = false
): AuditCheckContext {
  const domainSet = new Set<AppDomain>();
  for (const mod of modules) {
    domainSet.add(mod.domain);
  }
  return {
    repoRoot,
    isCiMode,
    activeDomains: [...domainSet],
    modules,
    getModulesByCapability: (cap, domain) =>
      modules.filter(
        (m) => m.capabilities[cap] === true && (domain === undefined || m.domain === domain)
      ),
    getModulesByDomain: (domain) => modules.filter((m) => m.domain === domain),
  };
}

const LEGACY_GRADE_5_ROUTES: readonly string[] = [
  '/unit-1/volume',
  '/unit-2/fractions-division',
  '/unit-3/fraction-ops',
  '/unit-4/multiply',
  '/division',
  '/decimals/place-value',
  '/decimals/add-subtract',
  '/unit-6/unlike-fractions',
  '/unit-6/powers-of-10',
  '/decimals/multiply',
  '/decimals/divide',
  '/unit-7/coordinate-plane',
];

const EXPECTED_TOOL_PATHS: readonly string[] = [
  '/exit-ticket',
  '/review-packet',
  '/warm-up',
  '/word-problems',
];

describe('Two-Layer Universal + Domain Plugin Audit Architecture', () => {
  describe('R3: SUBJECT_REGISTRY & APP_REGISTRY capability declarations and legacy parity', () => {
    it('registers 48 math studios + 4 tools with unique IDs, unique paths, and explicit boolean capabilities', () => {
      expect(SUBJECT_REGISTRY.math).toBeDefined();
      expect(SUBJECT_REGISTRY.tool).toBeDefined();
      expect(SUBJECT_REGISTRY.math?.enabled).toBe(true);
      expect(SUBJECT_REGISTRY.math?.engineDir).toBe('src/math');
      expect(SUBJECT_REGISTRY.tool?.enabled).toBe(true);
      expect([...getActiveDomains()].sort()).toEqual(['math', 'tool']);

      const mathModules = getModulesByDomain('math');
      const toolModules = getModulesByDomain('tool');
      expect(mathModules.length).toBe(48);
      expect(toolModules.length).toBe(4);
      expect(APP_REGISTRY.length).toBe(52);
      expect(APP_REGISTRY_BY_PATH.size).toBe(52);

      const ids = new Set<string>();
      const paths = new Set<string>();
      const requiredCapKeys: ReadonlyArray<keyof AppCapabilities> = [
        'has4Modes',
        'hasWorksheet',
        'hasPrintLayout',
        'hasReadAloud',
        'hasBilingualGlossary',
      ];

      for (const mod of APP_REGISTRY) {
        expect(mod.id.trim().length).toBeGreaterThan(0);
        expect(mod.path.startsWith('/')).toBe(true);
        expect(ids.has(mod.id)).toBe(false);
        expect(paths.has(mod.path)).toBe(false);
        ids.add(mod.id);
        paths.add(mod.path);
        expect(getAppModule(mod.path)).toEqual(mod);
        for (const capKey of requiredCapKeys) {
          expect(typeof mod.capabilities[capKey]).toBe('boolean');
        }
      }

      expect(toolModules.map((m) => m.path).sort()).toEqual([...EXPECTED_TOOL_PATHS].sort());
      expect(getAppModule('/nonexistent-route')).toBeUndefined();
    });

    it('handles falsy-zero Kindergarten (grade === 0) safely with Early Reader enabled and no g0- prefix', () => {
      const kCaps = DEFAULT_MATH_STUDIO_CAPABILITIES(0);
      expect(kCaps.hasEarlyReader).toBe(true);
      expect(kCaps.hasContainerQueryLayout).toBe(false);
      expect(kCaps.has4Modes).toBe(true);
      expect(kCaps.hasWorksheet).toBe(true);

      const kModules = APP_REGISTRY.filter(
        (m) => m.domain === 'math' && m.grade !== undefined && m.grade === 0
      );
      expect(kModules.length).toBe(7);

      for (const mod of kModules) {
        expect(mod.grade).toBe(0);
        expect(mod.path.startsWith('/gk/')).toBe(true);
        expect(mod.path.includes('/g0/')).toBe(false);
        expect(mod.id.startsWith('math-gk-')).toBe(true);
        expect(mod.capabilities.hasEarlyReader).toBe(true);
        expect(mod.capabilities.hasContainerQueryLayout).toBe(false);
      }

      const k2Modules = APP_REGISTRY.filter(
        (m) => m.domain === 'math' && m.grade !== undefined && m.grade <= 2
      );
      const g35Modules = APP_REGISTRY.filter(
        (m) => m.domain === 'math' && m.grade !== undefined && m.grade >= 3
      );
      expect(k2Modules.length).toBe(21);
      expect(g35Modules.length).toBe(27);
      expect(k2Modules.every((m) => m.capabilities.hasEarlyReader === true)).toBe(true);
      expect(k2Modules.every((m) => m.capabilities.hasContainerQueryLayout === false)).toBe(true);
      expect(g35Modules.every((m) => m.capabilities.hasEarlyReader === false)).toBe(true);
      expect(g35Modules.every((m) => m.capabilities.hasContainerQueryLayout === true)).toBe(true);
    });

    it('returns exact capability sets from getModulesByCapability selectors', () => {
      const fourModes = getModulesByCapability('has4Modes');
      const worksheets = getModulesByCapability('hasWorksheet');
      const printLayouts = getModulesByCapability('hasPrintLayout');
      const readAlouds = getModulesByCapability('hasReadAloud');
      const bilingual = getModulesByCapability('hasBilingualGlossary');
      const earlyReaders = getModulesByCapability('hasEarlyReader');
      const containerQueries = getModulesByCapability('hasContainerQueryLayout');

      const mathPaths = getModulesByDomain('math')
        .map((m) => m.path)
        .sort();

      expect(fourModes.map((m) => m.path).sort()).toEqual(mathPaths);
      expect(getModulesByCapability('has4Modes', 'tool')).toEqual([]);
      expect(worksheets.map((m) => m.path).sort()).toEqual(mathPaths);
      expect(printLayouts.map((m) => m.path).sort()).toEqual(
        [...mathPaths, '/exit-ticket', '/review-packet', '/word-problems'].sort()
      );
      expect(readAlouds.map((m) => m.path).sort()).toEqual(
        APP_REGISTRY.map((m) => m.path).sort()
      );
      expect(bilingual.map((m) => m.path).sort()).toEqual(
        [...mathPaths, '/word-problems'].sort()
      );
      expect(earlyReaders.length).toBe(21);
      expect(containerQueries.length).toBe(27);
    });

    it('preserves K–5 curriculum totals (6 grades, 42 units, 48 studios) and all legacy Grade 5 routes', () => {
      const totals = getCurriculumTotals(GRADE_LIST);
      expect(totals.gradeCount).toBe(6);
      expect(totals.unitCount).toBe(42);
      expect(totals.studioCount).toBe(48);
      expect(totals.gradeRangeLabel).toBe('Grades K–5');

      const routeListPaths = STUDIO_ROUTE_LIST.map((r) => r.path).sort();
      const mathRegistryPaths = getModulesByDomain('math')
        .map((m) => m.path)
        .sort();
      expect(routeListPaths).toEqual(mathRegistryPaths);

      for (const legacyPath of LEGACY_GRADE_5_ROUTES) {
        const regMod = getAppModule(legacyPath);
        const routeEntry = getStudioRoute(legacyPath);
        expect(regMod, `Missing registry entry for legacy route ${legacyPath}`).toBeDefined();
        expect(regMod?.domain).toBe('math');
        expect(regMod?.grade).toBe(5);
        expect(routeEntry, `Missing studioRoute entry for legacy route ${legacyPath}`).toBeDefined();
        expect(routeEntry?.grade).toBe(5);
        expect(routeEntry?.domain).toBe('math');
      }
    });
  });

  describe('R4: Layer A / Layer B architectural separation', () => {
    it('keeps src/audit/universalAudits.ts free of domain-specific math/curriculum/store-kit/script imports and http(s) literals', () => {
      const fsMod = getNodeBuiltin<ExtendedNodeFsLike>('node:fs');
      const pathMod = getNodeBuiltin<NodePathLike>('node:path');
      const repoRoot = getRepoRoot();
      const universalPath = pathMod.join(repoRoot, 'src', 'audit', 'universalAudits.ts');
      const source = fsMod.readFileSync(universalPath, 'utf8');

      expect(source).not.toMatch(/from\s+['"][^'"]*src\/math/);
      expect(source).not.toMatch(/from\s+['"][^'"]*\.\.\/math\//);
      expect(source).not.toMatch(/from\s+['"][^'"]*curriculum/);
      expect(source).not.toMatch(/from\s+['"][^'"]*store-kit/);
      expect(source).not.toMatch(/from\s+['"][^'"]*scripts\//);

      const urlProtocolRegex = new RegExp('https?' + '://', 'i');
      expect(source).not.toMatch(urlProtocolRegex);

      expect(UNIVERSAL_CORE_SUITES).toContain('src/security.test.ts');
      expect(UNIVERSAL_CORE_SUITES).toContain('src/visualParity.test.ts');
      expect(UNIVERSAL_CORE_SUITES).toContain('server/src/app.test.ts');
      expect(UNIVERSAL_CORE_SUITES.some((s) => s.includes('src/math/'))).toBe(false);
    });

    it('keeps scripts/auditSite.ts free of direct curriculum, math, diagram/round-trip script, or store-kit imports', () => {
      const fsMod = getNodeBuiltin<ExtendedNodeFsLike>('node:fs');
      const pathMod = getNodeBuiltin<NodePathLike>('node:path');
      const repoRoot = getRepoRoot();
      const auditSitePath = pathMod.join(repoRoot, 'scripts', 'auditSite.ts');
      const source = fsMod.readFileSync(auditSitePath, 'utf8');

      const importLines = source
        .split(/\r?\n/)
        .filter((line) => /^\s*import\b/.test(line) || /\bfrom\s+['"]/.test(line))
        .join('\n');

      expect(importLines).not.toMatch(/curriculum\.ts/);
      expect(importLines).not.toMatch(/src\/math\//);
      expect(importLines).not.toMatch(/auditDiagramMismatches\.ts/);
      expect(importLines).not.toMatch(/auditServerRoundTrip\.ts/);
      expect(importLines).not.toMatch(/store-kit\//);

      expect(source).toContain('../src/data/appRegistry.ts');
      expect(source).toContain('../src/audit/universalAudits.ts');
      expect(source).toContain('../src/audit/pluginLoader.ts');
    });

    it('passes universal copy hygiene on live repo and catches falsy-zero, inline styles, and storage in synthetic files', () => {
      const repoRoot = getRepoRoot();
      const liveCtx = buildContext(repoRoot, APP_REGISTRY, true);
      const outcome = runUniversalCopyAudit(liveCtx);
      expect(outcome.status).toBe('PASS');
      expect(outcome.findingCount).toBe(0);
      expect(outcome.checkedCount).toBeGreaterThan(100);

      const syntheticFindings = scanSourceFilesForUniversalHygiene({
        'src/units/sample/BadFalsy.tsx': [
          'export function Bad({ grade }: { grade?: number }) {',
          '  if (grade) return <span>ok</span>;',
          '  return !grade ? null : <span>{`g${grade}-u1`}</span>;',
          '}',
        ].join('\n'),
        'src/units/sample/BadStyleAndStorage.tsx': [
          'export function Bad2() {',
          '  localStorage.setItem("x", "1");',
          '  return <div style={{ color: "red" }} />;',
          '}',
        ].join('\n'),
        'src/units/sample/GoodGrade.tsx': [
          'export function Good({ grade }: { grade?: number }) {',
          '  if (grade !== undefined) return <span>{grade === 0 ? "K" : grade}</span>;',
          '  return null;',
          '}',
        ].join('\n'),
      });

      const rules = new Set(syntheticFindings.map((f) => f.rule));
      expect(rules.has('falsy-if-grade')).toBe(true);
      expect(rules.has('falsy-not-grade')).toBe(true);
      expect(rules.has('g0-template-prefix')).toBe(true);
      expect(rules.has('forbidden-inline-style')).toBe(true);
      expect(rules.has('forbidden-persistent-storage')).toBe(true);
      expect(syntheticFindings.some((f) => f.file.endsWith('GoodGrade.tsx'))).toBe(false);
    });

    it('auto-discovers required suites dynamically including universal and plugin suites', () => {
      const repoRoot = getRepoRoot();
      const clientSuites = discoverRequiredSuites(repoRoot, 'src', [
        'src/security.test.ts',
        'src/visualParity.test.ts',
      ]);
      expect(clientSuites).toContain('src/audit/twoLayerArchitectureAudit.test.ts');
      expect(clientSuites).toContain('src/audit/scaffoldModuleAudit.test.ts');
      expect(clientSuites).toContain('src/units/contentCompletenessAudit.test.ts');
    });
  });

  describe('R4: Domain plugin auto-discovery, dispatch & strict export validation', () => {
    it('discovers ela, game, math, and science plugins deterministically and dispatches on live APP_REGISTRY', async () => {
      const plugins = await discoverDomainPlugins();
      expect(plugins.map((p) => p.id)).toEqual(['ela', 'game', 'math', 'science']);
      expect(plugins.map((p) => p.domain)).toEqual(['ela', 'game', 'math', 'science']);

      const repoRoot = getRepoRoot();
      const liveCtx = buildContext(repoRoot, APP_REGISTRY, true);

      const mathPlugin = plugins.find((p) => p.id === 'math');
      const nonMathPlugins = plugins.filter((p) => p.id !== 'math');
      expect(mathPlugin).toBeDefined();
      expect(mathPlugin?.isApplicable?.(liveCtx)).toBe(true);
      for (const nonMath of nonMathPlugins) {
        expect(nonMath.isApplicable?.(liveCtx)).toBe(false);
      }

      expect(collectPluginRequiredSuites(plugins, liveCtx)).toEqual([
        'src/math/mathOracle.test.ts',
      ]);

      // Exercise runDomainPlugins with an applicable math-domain plugin and non-applicable ela/science/game plugins
      const lightweightMathPlugin: DomainAuditPlugin = {
        ...mathPlugin!,
        async runChecks(ctx) {
          const mathMods = ctx.getModulesByDomain('math');
          return [
            {
              id: 'math-live-registry-check',
              name: 'Math Live Registry Applicability Check',
              layer: 'domain',
              domain: 'math',
              status: mathMods.length === 48 ? 'PASS' : 'FAIL',
              durationMs: 0,
              checkedCount: mathMods.length,
              findingCount: mathMods.length === 48 ? 0 : 1,
              summary: `${mathMods.length} math modules active`,
            },
          ];
        },
      };

      const dispatchResult = await runDomainPlugins(
        [...nonMathPlugins, lightweightMathPlugin],
        liveCtx
      );
      expect(dispatchResult.overallOk).toBe(true);
      const statusByPlugin = new Map(
        dispatchResult.plugins.map((entry) => [entry.id, entry.status])
      );
      expect(statusByPlugin.get('math')).toBe('PASS');
      expect(statusByPlugin.get('ela')).toBe('SKIP');
      expect(statusByPlugin.get('science')).toBe('SKIP');
      expect(statusByPlugin.get('game')).toBe('SKIP');
    });

    it('automatically activates ela, science, and game plugins when synthetic modules exist in temp repo', async () => {
      const fsMod = getNodeBuiltin<ExtendedNodeFsLike>('node:fs');
      const pathMod = getNodeBuiltin<NodePathLike>('node:path');
      const osMod = getNodeBuiltin<NodeOsLike>('node:os');

      const tmpRoot = fsMod.mkdtempSync(pathMod.join(osMod.tmpdir(), 'emath-plugin-ctx-'));
      try {
        const writeFile = (rel: string, content: string) => {
          const abs = pathMod.join(tmpRoot, ...rel.split('/'));
          fsMod.mkdirSync(pathMod.dirname(abs), { recursive: true });
          fsMod.writeFileSync(abs, content, 'utf8');
        };

        // Valid ELA engine + paired test + component
        writeFile('src/ela/phonicsBlend.ts', 'export const blend = (a: string, b: string) => a + b;\n');
        writeFile('src/ela/phonicsBlend.test.ts', 'import { blend } from "./phonicsBlend.ts";\n');
        writeFile(
          'src/units/phonics-blend/PhonicsBlendStudio.tsx',
          'export function PhonicsBlendStudio() { return <button className="min-h-[48px]">Tap</button>; }\n'
        );

        // Valid Science engine + paired test + component
        writeFile('src/science/statesMatter.ts', 'export const stateAt = (t: number) => (t < 0 ? "solid" : "liquid");\n');
        writeFile('src/science/statesMatter.test.ts', 'import { stateAt } from "./statesMatter.ts";\n');
        writeFile(
          'src/units/states-matter/StatesMatterStudio.tsx',
          'export function StatesMatterStudio() { return <main className="@container">States</main>; }\n'
        );

        // Valid Game engine + paired test + component
        writeFile('src/game/fractionSprint.ts', 'export const nextSeed = (s: number) => (s * 31 + 7) % 97;\n');
        writeFile('src/game/fractionSprint.test.ts', 'import { nextSeed } from "./fractionSprint.ts";\n');
        writeFile(
          'src/units/fraction-sprint/FractionSprintStudio.tsx',
          'export function FractionSprintStudio() { return <button className="min-h-[44px]">Play</button>; }\n'
        );

        const syntheticModules: AppModuleEntry[] = [
          {
            id: 'ela-phonics-blend',
            path: '/ela/phonics-blend',
            title: 'Phonics Blend',
            domain: 'ela',
            kind: 'studio',
            unitDir: 'src/units/phonics-blend',
            componentPath: 'src/units/phonics-blend/PhonicsBlendStudio.tsx',
            capabilities: {
              has4Modes: true,
              hasWorksheet: false,
              hasPrintLayout: false,
              hasReadAloud: true,
              hasBilingualGlossary: false,
            },
          },
          {
            id: 'science-states-matter',
            path: '/science/states-matter',
            title: 'States of Matter',
            domain: 'science',
            kind: 'studio',
            unitDir: 'src/units/states-matter',
            componentPath: 'src/units/states-matter/StatesMatterStudio.tsx',
            capabilities: {
              has4Modes: true,
              hasWorksheet: false,
              hasPrintLayout: false,
              hasReadAloud: true,
              hasBilingualGlossary: false,
            },
          },
          {
            id: 'game-fraction-sprint',
            path: '/game/fraction-sprint',
            title: 'Fraction Sprint',
            domain: 'game',
            kind: 'studio',
            unitDir: 'src/units/fraction-sprint',
            componentPath: 'src/units/fraction-sprint/FractionSprintStudio.tsx',
            capabilities: {
              has4Modes: false,
              hasWorksheet: false,
              hasPrintLayout: false,
              hasReadAloud: true,
              hasBilingualGlossary: false,
            },
          },
        ];

        const plugins = (await discoverDomainPlugins()).filter((p) => p.domain !== 'math');
        const syntheticCtx = buildContext(tmpRoot, syntheticModules, true);
        const passRes = await runDomainPlugins(plugins, syntheticCtx);

        expect(passRes.overallOk).toBe(true);
        expect(passRes.plugins.map((p) => [p.id, p.status])).toEqual([
          ['ela', 'PASS'],
          ['game', 'PASS'],
          ['science', 'PASS'],
        ]);
        expect(passRes.outcomes.every((o) => o.layer === 'domain' && o.status === 'PASS')).toBe(
          true
        );

        // Negative fixture: introduce autoplay + localStorage + missing paired test
        writeFile(
          'src/units/phonics-blend/PhonicsBlendStudio.tsx',
          'export function PhonicsBlendStudio() { useEffect(() => { speechSynthesis.speak(new SpeechSynthesisUtterance("hi")); }, []); return null; }\n'
        );
        writeFile(
          'src/units/fraction-sprint/FractionSprintStudio.tsx',
          'export function FractionSprintStudio() { localStorage.setItem("k", "v"); return null; }\n'
        );
        fsMod.rmSync(pathMod.join(tmpRoot, 'src', 'science', 'statesMatter.test.ts'));

        const failRes = await runDomainPlugins(plugins, syntheticCtx);
        expect(failRes.overallOk).toBe(false);
        expect(failRes.plugins.map((p) => [p.id, p.status])).toEqual([
          ['ela', 'FAIL'],
          ['game', 'FAIL'],
          ['science', 'FAIL'],
        ]);
      } finally {
        fsMod.rmSync(tmpRoot, { recursive: true, force: true });
      }
    });

    it('throws loudly in extractPluginFromModule on 0, >1, or invalid exports and handles plugin runner failures', async () => {
      expect(() => extractPluginFromModule({}, 'empty.plugin.ts')).toThrow(/found 0 plugin exports/i);

      const validPluginA: DomainAuditPlugin = {
        id: 'ela-a',
        domain: 'ela',
        displayName: 'ELA A',
        description: 'desc',
        runChecks: () => [],
      };
      const validPluginB: DomainAuditPlugin = {
        id: 'ela-b',
        domain: 'ela',
        displayName: 'ELA B',
        description: 'desc',
        runChecks: () => [],
      };

      expect(() =>
        extractPluginFromModule(
          { domainPlugin: validPluginA, extraPlugin: validPluginB },
          'multi.plugin.ts'
        )
      ).toThrow(/expected exactly 1/i);

      expect(() =>
        extractPluginFromModule(
          {
            domainPlugin: {
              id: '',
              domain: 'ela',
              displayName: 'Bad',
              description: '',
              runChecks: () => [],
            },
          },
          'bad-id.plugin.ts'
        )
      ).toThrow(/domainPlugin\.id/i);

      expect(() =>
        extractPluginFromModule(
          {
            domainPlugin: {
              id: 'bad-domain',
              domain: 'history',
              displayName: 'Bad Domain',
              description: '',
              runChecks: () => [],
            },
          },
          'bad-domain.plugin.ts'
        )
      ).toThrow(/domainPlugin\.domain/i);

      expect(() =>
        extractPluginFromModule(
          {
            domainPlugin: {
              id: 'bad-fn',
              domain: 'science',
              displayName: 'Bad Fn',
              description: '',
              runChecks: 'not-a-fn',
            },
          },
          'bad-fn.plugin.ts'
        )
      ).toThrow(/runChecks/i);

      expect(() =>
        extractPluginFromModule(
          {
            domainPlugin: {
              id: 'bad-suites',
              domain: 'science',
              displayName: 'Bad Suites',
              description: '',
              requiredSuites: [123],
              runChecks: () => [],
            },
          },
          'bad-suites.plugin.ts'
        )
      ).toThrow(/requiredSuites/i);

      // Verify custom temp plugin discovery in os.tmpdir() throws on invalid plugin files
      const fsMod = getNodeBuiltin<ExtendedNodeFsLike>('node:fs');
      const pathMod = getNodeBuiltin<NodePathLike>('node:path');
      const osMod = getNodeBuiltin<NodeOsLike>('node:os');
      const tmpPluginsDir = fsMod.mkdtempSync(pathMod.join(osMod.tmpdir(), 'emath-bad-plugin-'));
      try {
        fsMod.writeFileSync(
          pathMod.join(tmpPluginsDir, 'broken.plugin.ts'),
          'export const notAPlugin = 42;\n',
          'utf8'
        );
        await expect(discoverDomainPlugins(tmpPluginsDir)).rejects.toThrow(
          /found 0 plugin exports/i
        );
      } finally {
        fsMod.rmSync(tmpPluginsDir, { recursive: true, force: true });
      }

      // Verify runDomainPlugins fails loudly if an applicable plugin returns [] or throws
      const ctx = buildContext(getRepoRoot(), APP_REGISTRY, true);
      const emptyPlugin: DomainAuditPlugin = {
        id: 'empty-check',
        domain: 'tool',
        displayName: 'Empty Plugin',
        description: 'returns empty',
        runChecks: () => [],
      };
      const throwingPlugin: DomainAuditPlugin = {
        id: 'throwing-check',
        domain: 'tool',
        displayName: 'Throwing Plugin',
        description: 'throws',
        runChecks: () => {
          throw new Error('boom');
        },
      };
      const failRun = await runDomainPlugins([emptyPlugin, throwingPlugin], ctx);
      expect(failRun.overallOk).toBe(false);
      expect(failRun.plugins.every((p) => p.status === 'FAIL')).toBe(true);
    });
  });

  describe('R1: GitHub Actions CI gate workflow contract', () => {
    it('configures pull_request trigger, scoped concurrency, server ci, audit:site -- --ci, PR-gated deploy, and no audit:site:full workflow', () => {
      const fsMod = getNodeBuiltin<ExtendedNodeFsLike>('node:fs');
      const pathMod = getNodeBuiltin<NodePathLike>('node:path');
      const repoRoot = getRepoRoot();
      const workflowsDir = pathMod.join(repoRoot, '.github', 'workflows');
      const workflowFiles = fsMod
        .readdirSync(workflowsDir)
        .filter((f) => f.endsWith('.yml') || f.endsWith('.yaml'))
        .sort();

      expect(workflowFiles).not.toContain('audit-site-full.yml');
      for (const wf of workflowFiles) {
        const content = fsMod.readFileSync(pathMod.join(workflowsDir, wf), 'utf8');
        if (wf === 'scheduled-site-audit.yml') {
          expect(content).not.toMatch(/^\s*pull_request:/m);
          expect(content).toContain('timeout-minutes:');
          expect(content).toContain('full-site-audit:');
          expect(content).toContain('organic-fresh-seed:');
          expect(content).toContain('live-production-canary:');
          expect(content).toContain('cross-browser-audit:');
          const notifyIdx = content.indexOf('notify-on-failure:');
          expect(notifyIdx).toBeGreaterThan(-1);
          const parallelJobsBlock = content.slice(0, notifyIdx);
          const notifyBlock = content.slice(notifyIdx);
          expect(parallelJobsBlock).not.toMatch(/^\s*needs:/m);
          expect(notifyBlock).toContain(
            'needs: [full-site-audit, organic-fresh-seed, live-production-canary, cross-browser-audit]'
          );
          expect(notifyBlock).toMatch(/issues:\s*write/);
          expect(notifyBlock).toContain('audit-failure');
          expect(content).toContain('npm audit --audit-level=high');
          expect(content).toContain('npm audit --prefix server --audit-level=high');
          expect(content).toContain('npm run audit:site:full -- --ci');
          expect(content).toMatch(/CI:\s*['"]true['"]/);
          expect(content).toContain('npm run audit:organic');
          expect(content).toContain('npm run audit:canary');
          expect(content).toContain('npm run audit:cross-browser');
        } else {
          expect(content).not.toContain('audit:site:full');
        }
      }

      const deployYml = fsMod.readFileSync(
        pathMod.join(workflowsDir, 'deploy-pages.yml'),
        'utf8'
      );

      expect(deployYml).toMatch(/^\s*pull_request:\s*\r?\n\s*branches:\s*\[main\]/m);
      expect(deployYml).toMatch(/^\s*push:\s*\r?\n\s*branches:\s*\[main\]/m);
      expect(deployYml).toContain('group: pages-${{ github.ref }}');
      expect(deployYml).toContain('cancel-in-progress: true');
      expect(deployYml).toContain('run: npm ci --prefix server');
      expect(deployYml).toContain('run: npm audit --prefix server --audit-level=high');
      expect(deployYml).toContain('run: npm run audit:site -- --ci');
      expect(deployYml).toMatch(/CI:\s*['"]true['"]/);
      expect(deployYml).toMatch(
        /if:\s*github\.event_name\s*!=\s*['"]pull_request['"][\s\S]{0,120}upload-pages-artifact/
      );
      expect(deployYml).toMatch(
        /deploy:\s*\r?\n\s*if:\s*github\.event_name\s*!=\s*['"]pull_request['"]/
      );
      expect(deployYml).toMatch(
        /post-deploy-canary:\s*\r?\n\s*if:\s*github\.event_name\s*!=\s*['"]pull_request['"]\s*\r?\n\s*needs:\s*deploy/
      );
      expect(deployYml).toContain('npm run audit:canary');

      const deployCloudRunYml = fsMod.readFileSync(
        pathMod.join(workflowsDir, 'deploy-cloud-run.yml'),
        'utf8'
      );
      expect(deployCloudRunYml).toContain('run: npm audit --audit-level=high');
      expect(deployCloudRunYml).toContain('npm run audit:canary -- --api-only');
    });
  });
});
