/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import appSource from '../App.tsx?raw';
import {
  CURRICULUM_BY_GRADE,
  GRADE_ACCENTS,
  GRADE_LIST,
  REVIEW_PACKET_PATH,
  TARGET_UNITS_PER_GRADE,
  formatGradeLabel,
  formatGradeParam,
  formatGradeShort,
  getCurriculumTotals,
  getGradeAccent,
  getGradeCcssPrefix,
  getGradeCurriculum,
  getGradeHubPath,
  getGradeRoutePrefix,
  getRouteMeta,
  parseGradeId,
  type GradeCurriculum,
  type GradeId,
} from './curriculum.ts';
import { STUDIO_ROUTES, STUDIO_ROUTE_LIST, getStudioRoute } from './studioRoutes.ts';

function makeMockGrade(grade: GradeId, unitCount: number, studiosPerUnit: number): GradeCurriculum {
  const accent = getGradeAccent(grade);
  return {
    grade,
    label: accent.label,
    shortLabel: accent.shortLabel,
    hubPath: accent.hubPath,
    routePrefix: accent.routePrefix,
    badgeCls: accent.badgeCls,
    accentBorder: accent.accentBorder,
    accentBg: accent.accentBg,
    accentText: accent.accentText,
    buttonCls: accent.buttonCls,
    ringCls: accent.ringCls,
    pillActiveCls: accent.pillActiveCls,
    tagline: 'Test tagline',
    heroSummary: 'Test summary',
    units: Array.from({ length: unitCount }, (_, idx) => ({
      id: `unit-${idx + 1}`,
      unitNumber: idx + 1,
      emoji: '🔢',
      title: `Unit ${idx + 1}`,
      summary: 'Summary',
      badgeCls: accent.badgeCls,
      studios: Array.from({ length: studiosPerUnit }, (__, sIdx) => ({
        title: `Studio ${sIdx + 1}`,
        desc: 'Desc',
        path: `${accent.routePrefix}/unit-${idx + 1}/studio-${sIdx + 1}`,
        primaryMode: 'explore' as const,
        accentBox: '',
        primaryBtn: '',
        icon: GRADE_LIST[0].units[0].studios[0].icon,
        standardTag: `${accent.ccssPrefix}.OA.A.1`,
        standardsFull: `${accent.ccssPrefix}.OA.A.1`,
        skillsSummary: 'Skills',
      })),
    })),
  };
}

describe('K-5 curriculum foundation & helpers', () => {
  it('keeps GRADE_LIST ordered [0, 1, 2, 3, 4, 5] in Phase 3 with 42 units and 48 studios', () => {
    expect(TARGET_UNITS_PER_GRADE).toBe(7);
    expect(GRADE_LIST.map((g) => g.grade)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(getCurriculumTotals()).toEqual({
      gradeCount: 6,
      unitCount: 42,
      studioCount: 48,
      gradeRangeLabel: 'Grades K–5',
    });
  });

  it('exposes CURRICULUM_BY_GRADE and getGradeCurriculum safely for 0..5', () => {
    expect(CURRICULUM_BY_GRADE[0].grade).toBe(0);
    expect(CURRICULUM_BY_GRADE[1].grade).toBe(1);
    expect(CURRICULUM_BY_GRADE[2].grade).toBe(2);
    expect(CURRICULUM_BY_GRADE[3].grade).toBe(3);
    expect(CURRICULUM_BY_GRADE[4].grade).toBe(4);
    expect(CURRICULUM_BY_GRADE[5].grade).toBe(5);

    expect(getGradeCurriculum(0)).toBe(GRADE_LIST[0]);
    expect(getGradeCurriculum(1)).toBe(GRADE_LIST[1]);
    expect(getGradeCurriculum(2)).toBe(GRADE_LIST[2]);
    expect(getGradeCurriculum(3)).toBe(GRADE_LIST[3]);
    expect(getGradeCurriculum(4)).toBe(GRADE_LIST[4]);
    expect(getGradeCurriculum(5)).toBe(GRADE_LIST[5]);
  });

  it('parses Kindergarten and Grades 1–5 tokens via parseGradeId', () => {
    const kInputs = [0, '0', 'k', 'K', 'kindergarten', 'Kindergarten', 'kinder', 'gk', 'grade-k', '  K  '];
    for (const raw of kInputs) {
      expect(parseGradeId(raw)).toBe(0);
    }

    for (const grade of [1, 2, 3, 4, 5] as const) {
      expect(parseGradeId(grade)).toBe(grade);
      expect(parseGradeId(String(grade))).toBe(grade);
      expect(parseGradeId(`g${grade}`)).toBe(grade);
      expect(parseGradeId(`G${grade}`)).toBe(grade);
      expect(parseGradeId(`grade-${grade}`)).toBe(grade);
      expect(parseGradeId(`  Grade-${grade} `)).toBe(grade);
    }

    const invalidInputs = [null, undefined, '', '   ', -1, 6, 3.5, Number.NaN, '6', 'grade-6', 'grade-0', 'abc'];
    for (const raw of invalidInputs) {
      expect(parseGradeId(raw)).toBeNull();
    }
  });

  it('formats short labels, full labels, URL params, CCSS prefixes, hub paths, and route prefixes', () => {
    expect(formatGradeShort(0)).toBe('K');
    expect(formatGradeShort(1)).toBe('G1');
    expect(formatGradeShort(2)).toBe('G2');
    expect(formatGradeShort(3)).toBe('G3');
    expect(formatGradeShort(4)).toBe('G4');
    expect(formatGradeShort(5)).toBe('G5');

    expect(formatGradeLabel(0)).toBe('Kindergarten');
    expect(formatGradeLabel(1)).toBe('Grade 1');
    expect(formatGradeLabel(5)).toBe('Grade 5');

    expect(formatGradeParam(0)).toBe('k');
    expect(formatGradeParam(1)).toBe('1');
    expect(formatGradeParam(5)).toBe('5');

    expect(getGradeCcssPrefix(0)).toBe('K');
    expect(getGradeCcssPrefix(1)).toBe('1');
    expect(getGradeCcssPrefix(2)).toBe('2');
    expect(getGradeCcssPrefix(3)).toBe('3');
    expect(getGradeCcssPrefix(4)).toBe('4');
    expect(getGradeCcssPrefix(5)).toBe('5');

    expect(getGradeHubPath(0)).toBe('/grade-k');
    expect(getGradeHubPath(1)).toBe('/grade-1');
    expect(getGradeHubPath(2)).toBe('/grade-2');
    expect(getGradeHubPath(3)).toBe('/grade-3');
    expect(getGradeHubPath(4)).toBe('/grade-4');
    expect(getGradeHubPath(5)).toBe('/grade-5');

    expect(getGradeRoutePrefix(0)).toBe('/gk');
    expect(getGradeRoutePrefix(1)).toBe('/g1');
    expect(getGradeRoutePrefix(2)).toBe('/g2');
    expect(getGradeRoutePrefix(3)).toBe('/g3');
    expect(getGradeRoutePrefix(4)).toBe('/g4');
    expect(getGradeRoutePrefix(5)).toBe('');
  });

  it('defines WCAG AA grade accents across K–5 without altering G3–G5 tokens', () => {
    expect(GRADE_ACCENTS[0].buttonCls).toContain('bg-rose-700');
    expect(GRADE_ACCENTS[0].buttonCls).toContain('hover:bg-rose-800');
    expect(GRADE_ACCENTS[1].buttonCls).toContain('bg-sky-700');
    expect(GRADE_ACCENTS[1].buttonCls).toContain('hover:bg-sky-800');
    expect(GRADE_ACCENTS[2].buttonCls).toContain('bg-emerald-700');
    expect(GRADE_ACCENTS[2].buttonCls).toContain('hover:bg-emerald-800');
    expect(GRADE_ACCENTS[3].buttonCls).toContain('bg-amber-700');
    expect(GRADE_ACCENTS[3].buttonCls).not.toContain('bg-amber-600');
    expect(GRADE_ACCENTS[4].buttonCls).toContain('bg-indigo-600');
    expect(GRADE_ACCENTS[5].buttonCls).toContain('bg-teal-700');

    for (const grade of [0, 1, 2, 3, 4, 5] as const) {
      expect(getGradeAccent(grade)).toEqual(GRADE_ACCENTS[grade]);
    }
  });

  it('computes dynamic getCurriculumTotals across K–5, single-grade, and empty inputs', () => {
    const k5 = ([0, 1, 2, 3, 4, 5] as const).map((g) => makeMockGrade(g, 7, 1));
    expect(getCurriculumTotals(k5)).toEqual({
      gradeCount: 6,
      unitCount: 42,
      studioCount: 42,
      gradeRangeLabel: 'Grades K–5',
    });

    expect(getCurriculumTotals([makeMockGrade(0, 7, 2)])).toEqual({
      gradeCount: 1,
      unitCount: 7,
      studioCount: 14,
      gradeRangeLabel: 'Kindergarten',
    });

    expect(getCurriculumTotals([])).toEqual({
      gradeCount: 0,
      unitCount: 0,
      studioCount: 0,
      gradeRangeLabel: 'Grades K–5',
    });
  });

  it('derives route metadata dynamically from GRADE_LIST and getCurriculumTotals', () => {
    expect(getRouteMeta('/grade-k')).toEqual({
      title: 'Kindergarten Math',
      subtitle: 'Elementary Math · All 7 Units Active',
      showBack: true,
      backPath: '/',
      grade: 0,
    });
    expect(getRouteMeta('/grade-1')).toEqual({
      title: 'Grade 1 Math',
      subtitle: 'Elementary Math · All 7 Units Active',
      showBack: true,
      backPath: '/',
      grade: 1,
    });
    expect(getRouteMeta('/grade-2')).toEqual({
      title: 'Grade 2 Math',
      subtitle: 'Elementary Math · All 7 Units Active',
      showBack: true,
      backPath: '/',
      grade: 2,
    });
    expect(getRouteMeta('/grade-3')).toEqual({
      title: 'Grade 3 Math',
      subtitle: 'Elementary Math · All 7 Units Active',
      showBack: true,
      backPath: '/',
      grade: 3,
    });
    expect(getRouteMeta('/grade-4')).toEqual({
      title: 'Grade 4 Math',
      subtitle: 'Elementary Math · All 7 Units Active',
      showBack: true,
      backPath: '/',
      grade: 4,
    });
    expect(getRouteMeta('/grade-5')).toEqual({
      title: 'Grade 5 Math',
      subtitle: 'Elementary Math · All 7 Units Active',
      showBack: true,
      backPath: '/',
      grade: 5,
    });
    expect(getRouteMeta(REVIEW_PACKET_PATH)).toEqual({
      title: 'Spiral Review Packet',
      subtitle: 'Multi-Unit Practice Sheet & Teacher Answer Key',
      showBack: true,
      backPath: '/',
    });
    expect(getRouteMeta('/word-problems')).toEqual({
      title: 'Word Problem & PDF Studio',
      subtitle: 'Themed Grades K–5 Word Problems & Printable PDFs',
      showBack: true,
      backPath: '/',
    });
    expect(getRouteMeta('/division')).toMatchObject({
      title: 'Box Division Studio',
      showBack: true,
      backPath: '/grade-5',
      grade: 5,
    });
    expect(getRouteMeta('/gk/unit-1/counting-10')).toMatchObject({
      title: 'Counting & Subitizing 1–10',
      showBack: true,
      backPath: '/grade-k',
      grade: 0,
    });
    expect(getRouteMeta('/g1/unit-1/add-sub-data')).toMatchObject({
      title: 'Add, Subtract & Organize Data',
      showBack: true,
      backPath: '/grade-1',
      grade: 1,
    });
    expect(getRouteMeta('/')).toEqual({
      title: 'Elementary Math',
      subtitle: 'Interactive Visual Math Lab · Grades K–5',
      showBack: false,
      backPath: '/',
    });
  });
});

describe('declarative STUDIO_ROUTES registry & App.tsx routing', () => {
  it('registers all 48 live studios with unique paths and preserves all legacy Grade 5 URLs', () => {
    expect(STUDIO_ROUTE_LIST).toHaveLength(48);
    expect(STUDIO_ROUTES.size).toBe(48);

    const gkUrls = [
      '/gk/unit-1/counting-10',
      '/gk/unit-2/compare-numbers',
      '/gk/unit-3/flat-shapes',
      '/gk/unit-4/add-sub-stories',
      '/gk/unit-5/make-10',
      '/gk/unit-6/teen-numbers',
      '/gk/unit-7/solid-shapes-measure',
    ];
    for (const url of gkUrls) {
      const entry = getStudioRoute(url);
      expect(entry, `Missing Kindergarten URL: ${url}`).toBeDefined();
      expect(entry?.grade).toBe(0);
    }

    const g1Urls = [
      '/g1/unit-1/add-sub-data',
      '/g1/unit-2/story-problems',
      '/g1/unit-3/within-20',
      '/g1/unit-4/numbers-to-99',
      '/g1/unit-5/adding-within-100',
      '/g1/unit-6/length-measurement',
      '/g1/unit-7/geometry-time',
    ];
    for (const url of g1Urls) {
      const entry = getStudioRoute(url);
      expect(entry, `Missing Grade 1 URL: ${url}`).toBeDefined();
      expect(entry?.grade).toBe(1);
    }

    const legacyGrade5Urls = [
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
    for (const url of legacyGrade5Urls) {
      const entry = getStudioRoute(url);
      expect(entry, `Missing legacy Grade 5 URL: ${url}`).toBeDefined();
      expect(entry?.grade).toBe(5);
    }

    expect(getStudioRoute('/does-not-exist')).toBeUndefined();
  });

  it('keeps App.tsx free of /grade-${...} or hardcoded grade === "3" checks', () => {
    expect(appSource).not.toMatch(/\/grade-\$\{/);
    expect(appSource).not.toMatch(/params\.grade\s*===\s*['"]3['"]/);
    expect(appSource).toContain('getStudioRoute(path)');
    expect(appSource).toContain('getGradeHubPath(');
    expect(appSource).toContain('formatGradeLabel(');
    expect(appSource).toContain('parseGradeId(params.grade)');
  });
});
