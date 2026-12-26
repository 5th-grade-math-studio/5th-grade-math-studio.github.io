/// <reference types="vite/client" />
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ProblemVisual } from '../components/worksheet/WorksheetPrintLayout.tsx';
import type { WorksheetSpec } from '../components/worksheet/types.ts';
import worksheetTypesSource from '../components/worksheet/types.ts?raw';
import { getAppModule, getModulesByCapability } from '../data/appRegistry.ts';
import { GRADE_LIST, type GradeId } from '../data/curriculum.ts';
import { STUDIO_ROUTE_LIST, STUDIO_ROUTES, getStudioRoute } from '../data/studioRoutes.ts';
import studioRoutesSource from '../data/studioRoutes.ts?raw';
import appSource from '../App.tsx?raw';
import { evaluateQuestionCraftSet, type QuestionCraftInputItem } from '../audit/questionCraft.ts';
import {
  discoverWorksheetBuildersFromModules,
  parseStudioRoutesSource,
  withSeededMathRandom,
} from '../math/diagramAudit/auditor.ts';
import { GRAPH_DATASETS } from '../math/g2AddSubData.ts';
import { shiftByPowerOfTen } from '../math/powersOfTen.ts';
import { buildG1NumbersTo99Worksheet } from './g1-numbers-to-99/worksheet.ts';
import { buildG2AddSubDataWorksheet } from './g2-add-sub-data/worksheet.ts';
import { buildG3ScaledGraphsWorksheet } from './g3-scaled-graphs/worksheet.ts';
import { buildPowersOfTenWorksheet } from './powers-of-ten/worksheet.ts';

interface BuilderEntry {
  name: string;
  grade: GradeId;
  build: () => WorksheetSpec;
}

const VALID_VISUAL_KINDS = new Set(
  Array.from(worksheetTypesSource.matchAll(/\bkind:\s*'([^']+)'/g), (m) => m[1])
);

const worksheetModules = import.meta.glob<Record<string, unknown>>('./*/worksheet.ts', {
  eager: true,
});
const parsedRoutes = parseStudioRoutesSource(studioRoutesSource);
const discoveredBuilders = discoverWorksheetBuildersFromModules(worksheetModules, parsedRoutes);
const builderByUnitDir = new Map(discoveredBuilders.map((b) => [b.id, b]));

const WORKSHEET_BUILDERS: Record<string, BuilderEntry> = Object.fromEntries(
  parsedRoutes.flatMap((route) => {
    const found = builderByUnitDir.get(route.unitDir);
    if (!found) return [];
    return [
      [
        route.path,
        {
          name: found.id,
          grade: found.grade,
          build: found.build,
        },
      ],
    ];
  })
);

const EXPECTED_WORKSHEET_MODULES = getModulesByCapability('hasWorksheet');
const EXPECTED_WORKSHEET_PATHS = new Set(EXPECTED_WORKSHEET_MODULES.map((m) => m.path));

const LIVE_CURRICULUM_STUDIOS = GRADE_LIST.flatMap((g) =>
  g.units.flatMap((u) =>
    u.studios
      .filter((s) => (getAppModule(s.path)?.capabilities.hasWorksheet ?? true) === true)
      .map((s) => ({
        grade: g.grade,
        unitNumber: u.unitNumber,
        title: s.title,
        path: s.path,
        entry: WORKSHEET_BUILDERS[s.path],
      }))
  )
);

function sheetSignature(spec: WorksheetSpec): string {
  return spec.problems.map((p) => `${p.prompt}::${p.answer}`).join('||');
}

describe('worksheet builders black-box acceptance', () => {
  it('maps every live studio in GRADE_LIST to a STUDIO_ROUTES / App.tsx route and an auto-discovered worksheet.ts builder', () => {
    expect(LIVE_CURRICULUM_STUDIOS.length).toBeGreaterThan(0);
    expect(VALID_VISUAL_KINDS.size).toBeGreaterThan(0);
    expect(appSource).toContain('getStudioRoute(path)');
    expect(appSource).toContain('GRADE_LIST.find');

    for (const studio of LIVE_CURRICULUM_STUDIOS) {
      const routeEntry = getStudioRoute(studio.path);
      expect(
        routeEntry,
        `Studio "${studio.title}" (${studio.path}) from curriculum.ts is missing a route in src/data/studioRoutes.ts`
      ).toBeDefined();
      expect(routeEntry?.grade).toBe(studio.grade);
      expect(
        studio.entry,
        `Studio "${studio.title}" (${studio.path}) from curriculum.ts is missing an auto-discovered worksheet.ts builder`
      ).toBeDefined();
    }

    const curriculumPaths = LIVE_CURRICULUM_STUDIOS.map((s) => s.path).sort();
    const expectedWorksheetPaths = EXPECTED_WORKSHEET_MODULES.map((m) => m.path).sort();
    const routedWorksheetPaths = Array.from(STUDIO_ROUTES.values())
      .filter((r) => r.capabilities?.hasWorksheet ?? EXPECTED_WORKSHEET_PATHS.has(r.path))
      .map((r) => r.path)
      .sort();
    const parsedWorksheetRoutes = parsedRoutes.filter((r) => EXPECTED_WORKSHEET_PATHS.has(r.path));
    const parsedRoutePaths = parsedWorksheetRoutes.map((r) => r.path).sort();
    const builderPaths = Object.keys(WORKSHEET_BUILDERS).sort();

    expect(expectedWorksheetPaths).toEqual(curriculumPaths);
    expect(routedWorksheetPaths).toEqual(curriculumPaths);
    expect(parsedRoutePaths).toEqual(curriculumPaths);
    expect(builderPaths).toEqual(curriculumPaths);
    expect(
      STUDIO_ROUTE_LIST.filter((r) => r.capabilities?.hasWorksheet ?? EXPECTED_WORKSHEET_PATHS.has(r.path))
        .map((r) => r.path)
        .sort()
    ).toEqual(curriculumPaths);

    const parsedUnitDirs = parsedWorksheetRoutes.map((r) => r.unitDir).sort();
    const discoveredUnitDirs = discoveredBuilders.map((b) => b.id).sort();
    expect(discoveredUnitDirs).toEqual(parsedUnitDirs);
  });

  it.each(LIVE_CURRICULUM_STUDIOS)(
    '$path produces 6–8 deduplicated, well-formed problems with valid non-fallback visuals and fresh variation',
    ({ grade, path, entry }) => {
      expect(entry, `Missing auto-discovered worksheet.ts builder for ${path}`).toBeDefined();
      const { name, build } = entry;
      const sheet1 = build();
      const sheet2 = build();

      for (const sheet of [sheet1, sheet2]) {
        expect(sheet.title.trim().length).toBeGreaterThan(0);
        expect(sheet.subtitle.trim().length).toBeGreaterThan(0);
        expect(sheet.directions.trim().length).toBeGreaterThan(0);

        expect(sheet.problems.length).toBeGreaterThanOrEqual(6);
        expect(sheet.problems.length).toBeLessThanOrEqual(8);

        const prompts = sheet.problems.map((p) => p.prompt.trim());
        expect(new Set(prompts).size).toBe(prompts.length);

        for (const p of sheet.problems) {
          expect(p.prompt.trim().length).toBeGreaterThan(0);
          expect(p.answer.trim().length).toBeGreaterThan(0);
          expect(p.stepsSummary.trim().length).toBeGreaterThan(0);
          expect(VALID_VISUAL_KINDS.has(p.visual.kind)).toBe(true);
          if (grade >= 3 && VALID_VISUAL_KINDS.has(name)) {
            expect(p.visual.kind).toBe(name);
          }

          const visualHtml = renderToStaticMarkup(createElement(ProblemVisual, { visual: p.visual }));
          expect(visualHtml.trim().length).toBeGreaterThan(0);
          expect(visualHtml).not.toMatch(/\bstyle\s*=/i);
        }
      }

      // Consecutive calls should vary rather than repeating identical problem sets
      const sig1 = sheetSignature(sheet1);
      let varied = sheetSignature(sheet2) !== sig1;
      if (!varied) {
        varied = sheetSignature(build()) !== sig1;
      }
      expect(varied).toBe(true);
    }
  );

  it('powers-of-ten worksheet keeps original and shifted values bounded within TTh..th columns', () => {
    for (let run = 0; run < 10; run += 1) {
      const sheet = buildPowersOfTenWorksheet();
      for (const p of sheet.problems) {
        expect(p.visual.kind).toBe('powers-of-ten');
        if (p.visual.kind !== 'powers-of-ten') continue;

        const sol = shiftByPowerOfTen(p.visual.value, p.visual.op, p.visual.exponent);
        expect(sol.valid).toBe(true);

        for (const numStr of [sol.input, sol.result]) {
          const [intPart = '0', fracPart = ''] = numStr.split('.');
          expect(intPart.length).toBeLessThanOrEqual(5); // TTh, Th, H, T, O
          expect(fracPart.length).toBeLessThanOrEqual(3); // t, h, th
        }
      }
    }
  });

  it('buildG3ScaledGraphsWorksheet aligns stepsSummary unit terminology with bar vs picture graphType', () => {
    let sawBarRead = false;
    let sawBarTotal = false;
    let sawPicture = false;

    for (let run = 0; run < 20; run += 1) {
      const sheet = buildG3ScaledGraphsWorksheet();
      for (const p of sheet.problems) {
        expect(p.visual.kind).toBe('g3-scaled-graphs');
        if (p.visual.kind !== 'g3-scaled-graphs') continue;

        if (p.visual.graphType === 'bar') {
          expect(p.stepsSummary).toMatch(/grid\s?steps?|gridline/i);
          expect(p.stepsSummary).not.toMatch(/\bsymbols?\b/i);
          if (/are shown for|did .+ read\?/i.test(p.prompt)) {
            sawBarRead = true;
            expect(p.stepsSummary).toMatch(/\bgrid\s?steps?\b/i);
          }
          if (/in all across the graph/i.test(p.prompt)) {
            sawBarTotal = true;
            expect(p.stepsSummary).toMatch(/\bgrid\s?steps?\b/i);
          }
        } else {
          sawPicture = true;
          expect(p.stepsSummary).toMatch(/\bsymbols?\b/i);
          expect(p.stepsSummary).not.toMatch(/grid\s?steps?|gridline/i);
        }
      }
    }

    expect(sawBarRead).toBe(true);
    expect(sawBarTotal).toBe(true);
    expect(sawPicture).toBe(true);
  });

  it('buildG1NumbersTo99Worksheet uses number-line jump wording for open-number-line problems without 120-chart wrap/square wording', () => {
    for (let run = 0; run < 15; run += 1) {
      const sheet = buildG1NumbersTo99Worksheet();
      const lineProblems = sheet.problems.filter((p) => p.visual.kind === 'open-number-line');
      expect(lineProblems.length).toBeGreaterThan(0);

      for (const p of lineProblems) {
        expect(p.stepsSummary).toMatch(/jump .+ on the number line to land on \d+/i);
        expect(p.stepsSummary).not.toMatch(/square to the|wrap down|wrap up/i);
      }
    }
  });

  it('buildG2AddSubDataWorksheet matches bar vs picture prompt copy to dataset graphType', () => {
    const seenGraphTypes = new Set<'picture' | 'bar'>();
    const seenDatasetIds = new Set<string>();

    const checkSheet = (sheet: WorksheetSpec) => {
      const dataProblems = sheet.problems.filter((p) =>
        GRAPH_DATASETS.some((ds) => p.prompt.startsWith(`${ds.title} (`))
      );
      expect(dataProblems.length).toBe(1);

      const dataProblem = dataProblems[0];
      const ds = GRAPH_DATASETS.find((d) => dataProblem.prompt.startsWith(`${d.title} (`));
      expect(ds).toBeDefined();
      if (!ds) return;

      seenGraphTypes.add(ds.graphType);
      seenDatasetIds.add(ds.id);

      if (ds.graphType === 'bar') {
        expect(dataProblem.prompt).toContain('1 bar square = 1');
        expect(dataProblem.prompt).not.toContain('1 symbol = 1');
      } else {
        expect(dataProblem.prompt).toContain('1 symbol = 1');
        expect(dataProblem.prompt).not.toContain('1 bar square = 1');
      }
    };

    for (let seed = 1; seed <= 24; seed += 1) {
      let state = (seed * 1103515245 + 12345) >>> 0;
      const randomSpy = vi.spyOn(Math, 'random').mockImplementation(() => {
        state = (state * 1664525 + 1013904223) >>> 0;
        return state / 4294967296;
      });
      try {
        checkSheet(buildG2AddSubDataWorksheet());
      } finally {
        randomSpy.mockRestore();
      }
    }

    for (let run = 0; run < 10; run += 1) {
      checkSheet(buildG2AddSubDataWorksheet());
    }

    expect(seenGraphTypes).toEqual(new Set(['picture', 'bar']));
    expect(seenDatasetIds.size).toBe(GRAPH_DATASETS.length);
  });

  it('produces zero back-to-back character names or opening nouns across all auto-discovered worksheets and multiple seeds', () => {
    const seeds = [20261226, 20261327, 20261437, 20261533, 20261635] as const;
    const violations: string[] = [];

    for (const builder of discoveredBuilders) {
      for (const seed of seeds) {
        const sheet = withSeededMathRandom(seed, () => builder.build());
        const setId = `${builder.id}:${seed}`;
        const items: QuestionCraftInputItem[] = sheet.problems.map((p, idx) => ({
          id: `${setId}:p${idx + 1}`,
          domain: 'math',
          surface: 'worksheet',
          grade: builder.grade,
          setId,
          prompt: p.prompt,
          hint: p.stepsSummary,
          hintRole: 'steps-summary',
          expectedDisplay: p.answer,
          singleBlank: true,
        }));

        const penalties = evaluateQuestionCraftSet(items);
        for (const [itemId, pen] of penalties.entries()) {
          if (pen.hardDefect) {
            violations.push(`${itemId}: [FAIL:${pen.hardDefect.rule}] ${pen.hardDefect.message}`);
          }
          for (const w of pen.warnings) {
            if (w.rule === 'back-to-back-name-or-scenario') {
              violations.push(`${itemId}: [WARN:${w.rule}] ${w.message}`);
            }
          }
        }
      }
    }

    expect(violations).toEqual([]);
  });
});
