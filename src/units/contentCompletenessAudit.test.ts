/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import {
  APP_REGISTRY,
  APP_REGISTRY_BY_PATH,
  SUBJECT_REGISTRY,
  getActiveDomains,
  getAppModule,
  getModulesByCapability,
  getModulesByDomain,
  type AppDomain,
} from '../data/appRegistry.ts';
import {
  CURRICULUM_BY_GRADE,
  getGradeRoutePrefix,
  type GradeId,
} from '../data/curriculum.ts';
import { STUDIO_ROUTE_LIST, STUDIO_ROUTES } from '../data/studioRoutes.ts';
import {
  WORKSHEET_BUILDERS,
  loadParsedStudioRoutes,
  withSeededMathRandom,
} from '../math/diagramAudit/auditor.ts';
import {
  EXIT_TICKET_TOPICS,
  generateExitTicket,
  type ExitTicketTopic,
} from '../math/exitTicket.ts';
import {
  deriveTopicPdfWorkspace,
  deriveTopicPrintVisual,
  worksheetVisualToPdfWorkspace,
} from '../math/printWorkspace.ts';
import {
  generateReviewPacket,
  getReviewPacketUnitsForGrade,
  type ReviewUnitId,
} from '../math/reviewPacket.ts';
import {
  WARM_UP_ROUTINES,
  getWarmUpPrompts,
  type WarmUpGrade,
  type WarmUpUnitNumber,
} from '../math/warmUp.ts';
import {
  WARM_UP_BATCH_SIZE,
  generateWarmUpBatch,
} from '../math/warmUpGenerator.ts';

interface NodeProcessLike {
  cwd: () => string;
  getBuiltinModule?: (id: string) => unknown;
}

interface NodeFsLike {
  existsSync: (filePath: string) => boolean;
  readdirSync: (
    dirPath: string,
    opts: { withFileTypes: true }
  ) => Array<{
    name: string;
    isDirectory: () => boolean;
    isFile: () => boolean;
    isSymbolicLink: () => boolean;
  }>;
  statSync: (filePath: string) => { isDirectory: () => boolean; isFile: () => boolean };
}

interface NodePathLike {
  join: (...parts: string[]) => string;
  resolve: (...parts: string[]) => string;
}

function getNodeBuiltin<T>(id: string): T {
  const proc = (globalThis as { process?: NodeProcessLike }).process;
  const mod = proc?.getBuiltinModule?.(id) as T | undefined;
  if (!mod) {
    throw new Error(`Node builtin "${id}" is required in contentCompletenessAudit.test.ts.`);
  }
  return mod;
}

function getProcessCwd(): string {
  const proc = (globalThis as { process?: NodeProcessLike }).process;
  if (!proc?.cwd) {
    throw new Error('process.cwd() is required in contentCompletenessAudit.test.ts.');
  }
  return proc.cwd();
}

function assertExactSortedSetEquality(
  actual: readonly string[],
  expected: readonly string[],
  context: string
): void {
  const actualSet = new Set(actual);
  const expectedSet = new Set(expected);
  const missing = expected.filter((item) => !actualSet.has(item)).sort();
  const extra = actual.filter((item) => !expectedSet.has(item)).sort();
  expect(
    [...actual].sort(),
    `${context} mismatch — missing: [${missing.join(', ')}], extra: [${extra.join(', ')}]`
  ).toEqual([...expected].sort());
}

function toExitTicketTopicPrefix(grade: GradeId): string {
  const routePrefix = getGradeRoutePrefix(grade);
  return routePrefix ? `${routePrefix.slice(1)}-` : '';
}

const VALID_APP_DOMAINS = new Set<AppDomain>([
  'math',
  'ela',
  'phonics',
  'science',
  'game',
  'simulation',
  'tool',
]);

describe('Single Content-Completeness Gate (Grades K–5)', () => {
  it('0. validates APP_REGISTRY & SUBJECT_REGISTRY uniqueness, domain validity, and explicit boolean capabilities', () => {
    expect(APP_REGISTRY.length).toBeGreaterThan(0);
    expect(getActiveDomains()).toContain('math');

    const ids = new Set<string>();
    const paths = new Set<string>();

    for (const entry of APP_REGISTRY) {
      expect(entry.id.trim().length, `Empty id for ${entry.path}`).toBeGreaterThan(0);
      expect(ids.has(entry.id), `Duplicate APP_REGISTRY id: ${entry.id}`).toBe(false);
      ids.add(entry.id);

      expect(entry.path.startsWith('/'), `Invalid path "${entry.path}"`).toBe(true);
      expect(paths.has(entry.path), `Duplicate APP_REGISTRY path: ${entry.path}`).toBe(false);
      paths.add(entry.path);

      expect(VALID_APP_DOMAINS.has(entry.domain), `Invalid domain "${entry.domain}"`).toBe(true);
      expect(typeof entry.capabilities.has4Modes).toBe('boolean');
      expect(typeof entry.capabilities.hasWorksheet).toBe('boolean');
      expect(typeof entry.capabilities.hasPrintLayout).toBe('boolean');
      expect(typeof entry.capabilities.hasReadAloud).toBe('boolean');
      expect(typeof entry.capabilities.hasBilingualGlossary).toBe('boolean');

      expect(APP_REGISTRY_BY_PATH.get(entry.path)).toBe(entry);
      expect(getAppModule(entry.path)).toBe(entry);
    }

    for (const [domainKey, subject] of Object.entries(SUBJECT_REGISTRY)) {
      if (!subject) continue;
      expect(subject.id).toBe(domainKey);
      expect(VALID_APP_DOMAINS.has(subject.id)).toBe(true);
      if (subject.enabled) {
        expect(getModulesByDomain(subject.id).length).toBeGreaterThan(0);
      }
    }

    // Verify hasWorksheet: false modules (e.g. standalone tools) are never in getModulesByCapability('hasWorksheet')
    const worksheetPaths = new Set(getModulesByCapability('hasWorksheet').map((m) => m.path));
    for (const mod of APP_REGISTRY.filter((m) => !m.capabilities.hasWorksheet)) {
      expect(worksheetPaths.has(mod.path), `${mod.path} has hasWorksheet=false`).toBe(false);
    }
  });

  it('1. enforces bidirectional completeness across src/units/*/*Studio.tsx, STUDIO_ROUTE_LIST, CURRICULUM_BY_GRADE, APP_REGISTRY, and capability-gated worksheet.ts', () => {
    const fs = getNodeBuiltin<NodeFsLike>('node:fs');
    const path = getNodeBuiltin<NodePathLike>('node:path');
    const rootDir = getProcessCwd();
    const unitsDir = path.join(rootDir, 'src', 'units');

    const unitDirEntries = fs
      .readdirSync(unitsDir, { withFileTypes: true })
      .filter((entry) => {
        if (entry.isDirectory()) return true;
        if (entry.isSymbolicLink()) {
          return fs.statSync(path.join(unitsDir, entry.name)).isDirectory();
        }
        return false;
      })
      .map((entry) => entry.name)
      .sort((a, b) => a.localeCompare(b));

    expect(unitDirEntries.length).toBeGreaterThan(0);

    const parsedRoutes = loadParsedStudioRoutes();
    const routeByPath = new Map(parsedRoutes.map((r) => [r.path, r]));
    const routeByUnitDir = new Map(parsedRoutes.map((r) => [r.unitDir, r]));
    const builderByUnitDir = new Map(WORKSHEET_BUILDERS.map((b) => [b.id, b]));

    const diskStudioFiles: string[] = [];
    const dirsMissingStudio: string[] = [];
    const dirsMissingWorksheet: string[] = [];

    for (const slug of unitDirEntries) {
      const slugDir = path.join(unitsDir, slug);
      const files = fs
        .readdirSync(slugDir, { withFileTypes: true })
        .filter((f) => {
          if (f.isFile()) return true;
          if (f.isSymbolicLink()) return fs.statSync(path.join(slugDir, f.name)).isFile();
          return false;
        })
        .map((f) => f.name);

      const studioFiles = files.filter((f) => f.endsWith('Studio.tsx') && !f.endsWith('.test.tsx'));
      if (studioFiles.length === 0) {
        dirsMissingStudio.push(`src/units/${slug}`);
      } else {
        for (const sf of studioFiles) {
          diskStudioFiles.push(`src/units/${slug}/${sf}`);
        }
      }

      const mappedRoute = routeByUnitDir.get(slug);
      const appMod = mappedRoute ? getAppModule(mappedRoute.path) : undefined;
      const requiresWorksheet = appMod ? appMod.capabilities.hasWorksheet : true;
      if (requiresWorksheet && !files.includes('worksheet.ts')) {
        dirsMissingWorksheet.push(`src/units/${slug}/worksheet.ts`);
      }
    }

    expect(dirsMissingStudio, `Unit directories missing *Studio.tsx: [${dirsMissingStudio.join(', ')}]`).toEqual([]);
    expect(dirsMissingWorksheet, `Worksheet-enabled unit directories missing worksheet.ts: [${dirsMissingWorksheet.join(', ')}]`).toEqual([]);

    const math4ModeModules = APP_REGISTRY.filter(
      (m) => m.domain === 'math' && m.kind === 'studio' && m.capabilities.has4Modes
    );
    const math4ModeModuleByPath = new Map(math4ModeModules.map((m) => [m.path, m]));
    const worksheetModulePaths = new Set(getModulesByCapability('hasWorksheet').map((m) => m.path));

    const curriculumStudios = Object.values(CURRICULUM_BY_GRADE).flatMap((curr) =>
      curr.units.flatMap((u) =>
        u.studios
          .filter((s) => {
            const mod = getAppModule(s.path);
            const domain = s.domain ?? curr.domain ?? mod?.domain ?? 'math';
            const has4Modes = s.capabilities?.has4Modes ?? mod?.capabilities.has4Modes ?? true;
            return domain === 'math' && has4Modes;
          })
          .map((s) => ({
            grade: curr.grade,
            unitId: u.id,
            title: s.title,
            path: s.path,
          }))
      )
    );
    const curriculumByPath = new Map(curriculumStudios.map((s) => [s.path, s]));

    const missingOnDiskStudio: string[] = [];
    const missingBuilder: string[] = [];
    const gradeMismatches: string[] = [];

    const math4ModeRoutes = STUDIO_ROUTE_LIST.filter((route) => {
      const mod = getAppModule(route.path);
      const domain = route.domain ?? mod?.domain ?? 'math';
      const has4Modes = route.capabilities?.has4Modes ?? mod?.capabilities.has4Modes ?? true;
      return domain === 'math' && has4Modes;
    });

    for (const route of math4ModeRoutes) {
      expect(route.grade !== undefined, `Math studio route ${route.path} missing grade`).toBe(true);
      expect(STUDIO_ROUTES.get(route.path)).toBeDefined();
      expect(math4ModeModuleByPath.get(route.path), `Route ${route.path} missing from APP_REGISTRY`).toBeDefined();

      const parsed = routeByPath.get(route.path);
      expect(parsed, `Route ${route.path} missing from parsed studioRoutes.ts`).toBeDefined();
      if (parsed) {
        expect(parsed.grade).toBe(route.grade);
        const expectedStudioPath = path.join(unitsDir, parsed.unitDir, parsed.studioFile);
        if (!fs.existsSync(expectedStudioPath)) {
          missingOnDiskStudio.push(`src/units/${parsed.unitDir}/${parsed.studioFile} (route ${route.path})`);
        }
        if (worksheetModulePaths.has(route.path)) {
          const builder = builderByUnitDir.get(parsed.unitDir);
          if (!builder) {
            missingBuilder.push(`src/units/${parsed.unitDir}/worksheet.ts (route ${route.path})`);
          } else if (builder.grade !== route.grade) {
            gradeMismatches.push(
              `Builder ${builder.file} grade=${builder.grade} !== route ${route.path} grade=${route.grade}`
            );
          }
        }
      }

      const currStudio = curriculumByPath.get(route.path);
      if (currStudio && currStudio.grade !== route.grade) {
        gradeMismatches.push(
          `CURRICULUM_BY_GRADE ${route.path} grade=${currStudio.grade} !== STUDIO_ROUTE_LIST grade=${route.grade}`
        );
      }
    }

    expect(missingOnDiskStudio, `Missing Studio files: [${missingOnDiskStudio.join(', ')}]`).toEqual([]);
    expect(missingBuilder, `Missing worksheet builders: [${missingBuilder.join(', ')}]`).toEqual([]);
    expect(gradeMismatches, `Grade mismatches: [${gradeMismatches.join('; ')}]`).toEqual([]);

    // Exact bidirectional set equality across disk *Studio.tsx, parsedRoutes, STUDIO_ROUTE_LIST, CURRICULUM_BY_GRADE, APP_REGISTRY, and capability-gated WORKSHEET_BUILDERS
    const parsedStudioFiles = parsedRoutes.map((r) => `src/units/${r.unitDir}/${r.studioFile}`);
    assertExactSortedSetEquality(
      diskStudioFiles,
      parsedStudioFiles,
      'src/units/*/*Studio.tsx vs STUDIO_ROUTE_LIST imports'
    );

    const studioRoutePaths = math4ModeRoutes.map((r) => r.path);
    const parsedMathRoutePaths = parsedRoutes
      .filter((r) => {
        const mod = getAppModule(r.path);
        const domain = r.domain ?? mod?.domain ?? 'math';
        const has4Modes = mod?.capabilities.has4Modes ?? true;
        return domain === 'math' && has4Modes;
      })
      .map((r) => r.path);
    const curriculumPaths = curriculumStudios.map((s) => s.path);
    const registryMathPaths = math4ModeModules.map((m) => m.path);
    const unmappedBuilders = WORKSHEET_BUILDERS.filter((b) => !routeByUnitDir.has(b.id)).map((b) => b.file);
    expect(unmappedBuilders, `Orphaned worksheet builders: [${unmappedBuilders.join(', ')}]`).toEqual([]);
    const builderRoutePaths = WORKSHEET_BUILDERS.map((b) => routeByUnitDir.get(b.id)!.path);

    assertExactSortedSetEquality(parsedMathRoutePaths, studioRoutePaths, 'parsed math studioRoutes vs STUDIO_ROUTE_LIST');
    assertExactSortedSetEquality(studioRoutePaths, curriculumPaths, 'STUDIO_ROUTE_LIST vs CURRICULUM_BY_GRADE');
    assertExactSortedSetEquality(registryMathPaths, studioRoutePaths, 'APP_REGISTRY math 4-mode vs STUDIO_ROUTE_LIST');
    assertExactSortedSetEquality(
      builderRoutePaths,
      Array.from(worksheetModulePaths),
      'WORKSHEET_BUILDERS vs APP_REGISTRY hasWorksheet'
    );
  });

  it('2. verifies every curriculum unit in CURRICULUM_BY_GRADE has exitTicket, warmUp, warmUpGenerator, printWorkspace, and reviewPacket coverage', () => {
    const exitTopicMap = new Map(EXIT_TICKET_TOPICS.map((t) => [t.id, t]));
    const expectedExitTopicIds: string[] = [];

    for (const curr of Object.values(CURRICULUM_BY_GRADE)) {
      const grade = curr.grade;
      expect(grade !== undefined).toBe(true);
      const topicPrefix = toExitTicketTopicPrefix(grade);

      // Grade mixed Exit Ticket topic
      const mixedTopic = `${topicPrefix}mixed` as ExitTicketTopic;
      expectedExitTopicIds.push(mixedTopic);
      const mixedMeta = exitTopicMap.get(mixedTopic);
      expect(mixedMeta, `Missing mixed Exit Ticket topic "${mixedTopic}"`).toBeDefined();
      expect(mixedMeta?.grade).toBe(grade);

      // Review Packet unit list for grade
      const reviewUnitMetas = getReviewPacketUnitsForGrade(grade);
      const reviewUnitIds = reviewUnitMetas.map((m) => m.id);
      assertExactSortedSetEquality(
        reviewUnitIds,
        curr.units.map((u) => u.id),
        `getReviewPacketUnitsForGrade(${grade}) vs CURRICULUM_BY_GRADE`
      );

      for (const unit of curr.units) {
        const unitTopic = `${topicPrefix}${unit.id}` as ExitTicketTopic;
        expectedExitTopicIds.push(unitTopic);

        // 2a. exitTicket coverage
        const topicMeta = exitTopicMap.get(unitTopic);
        expect(topicMeta, `Missing Exit Ticket topic "${unitTopic}"`).toBeDefined();
        expect(topicMeta?.grade).toBe(grade);

        const exitQuestions = generateExitTicket(unitTopic, 3, 202605);
        expect(exitQuestions, `generateExitTicket(${unitTopic}) count`).toHaveLength(3);
        for (const q of exitQuestions) {
          expect(q.prompt.trim().length, `${unitTopic} ${q.id} prompt`).toBeGreaterThan(0);
          expect(q.expectedDisplay.trim().length, `${unitTopic} ${q.id} expectedDisplay`).toBeGreaterThan(0);
          const check = q.checkAnswer(q.expectedDisplay);
          expect(
            check.ok,
            `${unitTopic} ${q.id} checkAnswer(expectedDisplay="${q.expectedDisplay}") failed: ${check.feedback}`
          ).toBe(true);
        }

        // 2b. warmUp & warmUpGenerator coverage for every routine
        const wuGrade = grade as WarmUpGrade;
        const wuUnit = unit.unitNumber as WarmUpUnitNumber;
        for (const routine of WARM_UP_ROUTINES) {
          const curated = getWarmUpPrompts(wuGrade, wuUnit, routine.id);
          expect(
            curated.length,
            `getWarmUpPrompts(${wuGrade}, ${wuUnit}, ${routine.id}) must have >= 1 prompt`
          ).toBeGreaterThanOrEqual(1);

          const batch = generateWarmUpBatch(wuGrade, wuUnit, routine.id, 202605);
          expect(
            batch,
            `generateWarmUpBatch(${wuGrade}, ${wuUnit}, ${routine.id}) length`
          ).toHaveLength(WARM_UP_BATCH_SIZE);
          for (const prompt of batch) {
            expect(prompt.headline.trim().length, `${prompt.id} headline`).toBeGreaterThan(0);
            expect(prompt.stimulus.trim().length, `${prompt.id} stimulus`).toBeGreaterThan(0);
            expect(prompt.revealAnswer.trim().length, `${prompt.id} revealAnswer`).toBeGreaterThan(0);
          }
        }

        // 2c. printWorkspace coverage (at least 1 Exit Ticket item yields non-null print visual & PDF workspace)
        const printSample = generateExitTicket(unitTopic, 6, 202605);
        const hasPrintVisual = printSample.some(
          (q) => deriveTopicPrintVisual(unitTopic, q.prompt, q.standard) !== undefined
        );
        const hasPdfWorkspace = printSample.some(
          (q) => deriveTopicPdfWorkspace(unitTopic, q.prompt, q.standard) !== undefined
        );
        expect(
          hasPrintVisual,
          `${unitTopic}: expected at least 1 question with defined deriveTopicPrintVisual`
        ).toBe(true);
        expect(
          hasPdfWorkspace,
          `${unitTopic}: expected at least 1 question with defined deriveTopicPdfWorkspace`
        ).toBe(true);

        // 2d. reviewPacket coverage (explicitly verify unit appears in unitMetas AND problems to defeat fallback padding)
        const packet = generateReviewPacket({
          grade,
          units: [unit.id as ReviewUnitId],
          count: 4,
          seed: 202605,
        });
        expect(
          packet.unitMetas.some((m) => m.id === unit.id),
          `ReviewPacket for grade=${grade} unit=${unit.id} missing from packet.unitMetas`
        ).toBe(true);
        expect(
          packet.problems.some((p) => p.unitId === unit.id),
          `ReviewPacket for grade=${grade} unit=${unit.id} produced no problems for ${unit.id}`
        ).toBe(true);
      }
    }

    assertExactSortedSetEquality(
      EXIT_TICKET_TOPICS.map((t) => t.id),
      expectedExitTopicIds,
      'EXIT_TICKET_TOPICS vs CURRICULUM_BY_GRADE'
    );

    // 2e. Verify worksheetVisualToPdfWorkspace coverage across all WORKSHEET_BUILDERS
    for (const builder of WORKSHEET_BUILDERS) {
      const spec = withSeededMathRandom(101, () => builder.build());
      expect(spec.problems.length, `${builder.file} problems`).toBeGreaterThan(0);
      const mappedWorkspaces = spec.problems.map((prob) => worksheetVisualToPdfWorkspace(prob.visual));
      const definedCount = mappedWorkspaces.filter((w) => w !== undefined).length;
      expect(
        definedCount,
        `${builder.file}: expected worksheetVisualToPdfWorkspace coverage across all problems`
      ).toBe(spec.problems.length);
    }
  });

  it('3. verifies every top-level non-test *.ts engine module across every active SubjectDefinition.engineDir has a matching <name>.test.ts suite', () => {
    const fs = getNodeBuiltin<NodeFsLike>('node:fs');
    const path = getNodeBuiltin<NodePathLike>('node:path');
    const cwd = getProcessCwd();

    const activeEngineDirs = Object.values(SUBJECT_REGISTRY)
      .filter((s): s is NonNullable<typeof s> => Boolean(s && s.enabled && s.engineDir))
      .map((s) => s.engineDir!);
    expect(activeEngineDirs).toContain('src/math');

    for (const relEngineDir of activeEngineDirs) {
      const engineDir = path.join(cwd, ...relEngineDir.split('/'));
      expect(fs.existsSync(engineDir), `Missing active engineDir ${relEngineDir}`).toBe(true);

      const engineFiles = fs
        .readdirSync(engineDir, { withFileTypes: true })
        .filter((entry) => {
          if (entry.isFile()) return true;
          if (entry.isSymbolicLink()) return fs.statSync(path.join(engineDir, entry.name)).isFile();
          return false;
        })
        .map((entry) => entry.name)
        .filter((name) => name.endsWith('.ts'))
        .sort((a, b) => a.localeCompare(b));

      const fileSet = new Set(engineFiles);
      const nonTestModules = engineFiles.filter((name) => !name.endsWith('.test.ts'));
      expect(nonTestModules.length, `${relEngineDir} has zero non-test modules`).toBeGreaterThan(0);

      const unpairedModules = nonTestModules.filter((name) => {
        const expectedTest = name.replace(/\.ts$/, '.test.ts');
        return !fileSet.has(expectedTest);
      });

      expect(
        unpairedModules,
        `Top-level ${relEngineDir}/*.ts modules missing matching *.test.ts suite: [${unpairedModules.join(', ')}]`
      ).toEqual([]);
    }
  });
});
