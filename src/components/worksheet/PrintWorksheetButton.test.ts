/// <reference types="vite/client" />
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ClassroomProvider } from '../../context/ClassroomContext.tsx';
import { GRADE_LIST, type GradeId } from '../../data/curriculum.ts';
import { STUDIO_ROUTE_LIST } from '../../data/studioRoutes.ts';
import studioRoutesSource from '../../data/studioRoutes.ts?raw';
import {
  discoverWorksheetBuildersFromModules,
  parseStudioRoutesSource,
} from '../../math/diagramAudit/auditor.ts';
import { buildBoxDivisionWorksheet } from '../../units/box-division/worksheet.ts';
import { ModeSwitcher } from '../ModeSwitcher.tsx';
import {
  PDF_FALLBACK_NOTICE,
  PrintWorksheetButton,
  WorksheetActionButtons,
  buildWorksheetPdfRequest,
  executeWorksheetPdfDownload,
  executeWorksheetPrint,
  extractStandards,
  formatWorksheetPromptForPdf,
  resolveWorksheetGrade,
  selectWorkStyle,
} from './PrintWorksheetButton.tsx';
import type { WorksheetProblem, WorksheetSpec } from './types.ts';

const FORBIDDEN_AI_WORDS = /\b(?:AI|Gemini|LLM)\b|Powered by AI/i;

const studioSources = import.meta.glob<string>('../../units/**/*Studio.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const worksheetModules = import.meta.glob<Record<string, unknown>>('../../units/*/worksheet.ts', {
  eager: true,
});
const parsedRoutes = parseStudioRoutesSource(studioRoutesSource);
const discoveredBuilders = discoverWorksheetBuildersFromModules(worksheetModules, parsedRoutes);
const builderByUnitDir = new Map(discoveredBuilders.map((b) => [b.id, b]));

const WORKSHEET_BUILDERS: Record<string, { grade: GradeId; build: () => WorksheetSpec }> =
  Object.fromEntries(
    parsedRoutes.flatMap((route) => {
      const found = builderByUnitDir.get(route.unitDir);
      return found ? [[route.path, { grade: found.grade, build: found.build }]] : [];
    })
  );

const ALL_STUDIOS = GRADE_LIST.flatMap((g) =>
  g.units.flatMap((u) =>
    u.studios.map((s) => ({
      grade: g.grade,
      path: s.path,
      title: s.title,
      builder: WORKSHEET_BUILDERS[s.path],
    }))
  )
);

describe('PrintWorksheetButton PDF payload mapping across all studios', () => {
  it('auto-discovers worksheet builders with exact set equality against STUDIO_ROUTE_LIST and GRADE_LIST', () => {
    const curriculumPaths = ALL_STUDIOS.map((s) => s.path).sort();
    const routePaths = STUDIO_ROUTE_LIST.map((r) => r.path).sort();
    const builderPaths = Object.keys(WORKSHEET_BUILDERS).sort();
    expect(routePaths).toEqual(curriculumPaths);
    expect(builderPaths).toEqual(curriculumPaths);
    expect(discoveredBuilders.map((b) => b.id).sort()).toEqual(
      parsedRoutes.map((r) => r.unitDir).sort()
    );
  });
  it.each(ALL_STUDIOS)(
    '$path maps to a bounded, valid PdfWorksheetRequest with exact grade and punctuation-free standard',
    ({ grade, path, builder }) => {
      expect(builder, `Missing builder for ${path}`).toBeDefined();
      expect(builder.grade).toBe(grade);

      const spec = builder.build();
      const req = buildWorksheetPdfRequest(spec);

      expect(req.grade).toBe(grade);
      expect(req.includeAnswerKey).toBe(true);
      expect(req.title.trim().length).toBeGreaterThan(0);
      expect(req.title.length).toBeLessThanOrEqual(120);
      expect(req.subtitle.trim().length).toBeGreaterThan(0);
      expect(req.subtitle.length).toBeLessThanOrEqual(160);
      expect(req.directions.trim().length).toBeGreaterThan(0);
      expect(req.directions.length).toBeLessThanOrEqual(400);
      expect(req.problems.length).toBeGreaterThanOrEqual(6);
      expect(req.problems.length).toBeLessThanOrEqual(8);

      for (const prob of req.problems) {
        expect(prob.unitLabel.trim().length).toBeGreaterThan(0);
        expect(prob.unitLabel.length).toBeLessThanOrEqual(60);
        expect(prob.unitLabel).not.toMatch(/[,.;:)\s]$/);

        expect(prob.standard.trim().length).toBeGreaterThan(0);
        expect(prob.standard.length).toBeLessThanOrEqual(40);
        expect(prob.standard).not.toMatch(/[,.;:)\s-]$/);

        expect(prob.prompt.trim().length).toBeGreaterThan(0);
        expect(prob.prompt.length).toBeLessThanOrEqual(600);
        expect(prob.expectedDisplay.trim().length).toBeGreaterThan(0);
        expect(prob.expectedDisplay.length).toBeLessThanOrEqual(80);
        expect(prob.hint).toBeDefined();
        expect(prob.hint!.trim().length).toBeGreaterThan(0);
        expect(prob.hint!.length).toBeLessThanOrEqual(400);
        expect(['box', 'grid', 'lines']).toContain(prob.workStyle);
        expect(prob.workspace).toBeDefined();
      }
    }
  );

  it('attaches workspace on visual problems without redundant reading clues and falls back to formatWorksheetPromptForPdf when workspace is undefined', () => {
    const req = buildWorksheetPdfRequest({
      title: 'Test Visual Sheet',
      subtitle: 'Unit 7 · 5.G.A.1',
      directions: 'Solve each problem.',
      columns: 2,
      problems: [
        {
          id: 1,
          prompt: 'Write the ordered pair for point P.',
          answer: '(4, 7)',
          stepsSummary: 'Move 4 right, 7 up.',
          visual: {
            kind: 'coordinate-plane',
            variant: 'read',
            points: [{ x: 4, y: 7, label: 'P' }],
          },
        },
        {
          id: 2,
          prompt: 'Plot point Q at (6, 2).',
          answer: '(6, 2)',
          stepsSummary: 'Move 6 right, 2 up.',
          visual: {
            kind: 'coordinate-plane',
            variant: 'plot',
            points: [{ x: 6, y: 2, label: 'Q' }],
          },
        },
        {
          id: 3,
          prompt: 'What time is shown on the analog clock?',
          answer: '3:42',
          stepsSummary: 'Read hour and minute hands.',
          visual: {
            kind: 'g3-measurement-time',
            variant: 'clock',
            hour: 3,
            minute: 42,
          },
        },
        {
          id: 4,
          prompt: 'Measure the angle shown on the protractor.',
          answer: '125°',
          stepsSummary: 'Read 125 degrees.',
          visual: {
            kind: 'g4-angles-shapes',
            variant: 'protractor',
            angleA: 125,
          },
        },
      ],
    });

    expect(req.problems[0].workspace).toEqual({
      kind: 'coordinate-plane',
      maxAxis: 10,
      connectPolygon: false,
      points: [{ x: 4, y: 7, label: 'P' }],
    });
    expect(req.problems[0].prompt).toBe('Write the ordered pair for point P.');
    expect(req.problems[0].prompt).not.toContain('along the x-axis');

    expect(req.problems[1].workspace).toEqual({
      kind: 'coordinate-plane',
      maxAxis: 10,
      connectPolygon: false,
      points: [],
    });

    expect(req.problems[2].workspace).toEqual({
      kind: 'clock',
      hour: 3,
      minute: 42,
    });
    expect(req.problems[2].prompt).toBe('What time is shown on the analog clock?');
    expect(req.problems[2].prompt).not.toContain('Clock hands:');

    expect(req.problems[3].workspace).toEqual({
      kind: 'protractor',
      angleDeg: 125,
      showRay: true,
    });
    expect(req.problems[3].prompt).toBe('Measure the angle shown on the protractor.');
    expect(req.problems[3].prompt).not.toContain('Protractor:');

    // Fallback when workspace is undefined -> formatWorksheetPromptForPdf is used
    const fallbackProblem: WorksheetProblem = {
      id: 1,
      prompt: 'Solve the word problem.',
      answer: '24',
      stepsSummary: 'Show your steps.',
      visual: { kind: 'synthetic-unmapped' } as unknown as WorksheetProblem['visual'],
    };
    const fallbackReq = buildWorksheetPdfRequest({
      title: 'Fallback Check',
      subtitle: 'Unit 1',
      directions: 'Solve.',
      columns: 2,
      problems: [fallbackProblem],
    });
    expect(fallbackReq.problems[0].workspace).toBeUndefined();
    expect(fallbackReq.problems[0].prompt).toBe(formatWorksheetPromptForPdf(fallbackProblem));
  });

  it('enriches diagram-dependent prompts with non-spoiling textual givens and selects appropriate workStyle', () => {
    const diagramCases: Array<{
      label: string;
      problem: WorksheetProblem;
      mustInclude: string[];
      mustNotInclude: string[];
      expectedWorkStyle: 'box' | 'grid' | 'lines';
    }> = [
      {
        label: 'g3-scaled-graphs picture',
        problem: {
          id: 1,
          prompt: 'How many total stickers do Lions and Tigers have?',
          answer: '35',
          stepsSummary: 'Multiply icon counts by 5 and add.',
          visual: {
            kind: 'g3-scaled-graphs',
            graphType: 'picture',
            scale: 5,
            title: 'Class Stickers',
            symbolLabel: 'stickers',
            categories: [
              { label: 'Lions', iconCount: 3 },
              { label: 'Tigers', iconCount: 4 },
            ],
          },
        },
        mustInclude: ['1 symbol = 5 stickers', 'Lions: 3 symbols', 'Tigers: 4 symbols'],
        mustNotInclude: ['35'],
        expectedWorkStyle: 'box',
      },
      {
        label: 'g3-shapes-perimeter missing-side',
        problem: {
          id: 2,
          prompt: 'Find the missing side when the perimeter is 26 cm.',
          answer: '8 cm',
          stepsSummary: 'Subtract known sides from 26.',
          visual: {
            kind: 'g3-shapes-perimeter',
            variant: 'missing-side',
            sides: [5, 7, 8, 6],
            missingIndex: 2,
            knownPerimeter: 26,
          },
        },
        mustInclude: ['Known sides: 5, 7, 6.'],
        mustNotInclude: ['8 cm'],
        expectedWorkStyle: 'box',
      },
      {
        label: 'g3-fractions-number-line',
        problem: {
          id: 3,
          prompt: 'What fraction is marked on the number line?',
          answer: '3/4',
          stepsSummary: 'Count 3 spaces of 1/4.',
          visual: {
            kind: 'g3-fractions-number-line',
            variant: 'number-line',
            numA: 3,
            denA: 4,
            maxWhole: 1,
            hidePointLabel: true,
          },
        },
        mustInclude: ['each whole from 0 to 1 has 4 equal spaces', 'point is 3 steps right of 0'],
        mustNotInclude: ['3/4'],
        expectedWorkStyle: 'box',
      },
      {
        label: 'g3-measurement-time clock',
        problem: {
          id: 4,
          prompt: 'What time is shown on the analog clock?',
          answer: '3:42',
          stepsSummary: 'Hour hand past 3, 2 ticks past 8.',
          visual: {
            kind: 'g3-measurement-time',
            variant: 'clock',
            hour: 3,
            minute: 42,
          },
        },
        mustInclude: ['hour hand is past 3', 'minute hand is 2 ticks past 8'],
        mustNotInclude: ['3:42', ':42'],
        expectedWorkStyle: 'box',
      },
      {
        label: 'g3-measurement-time ruler',
        problem: {
          id: 5,
          prompt: 'Measure the ribbon to the nearest quarter inch.',
          answer: '2 3/4 in',
          stepsSummary: '2 whole inches plus 3 quarter-inch marks.',
          visual: {
            kind: 'g3-measurement-time',
            variant: 'ruler',
            quarterInches: 11,
          },
        },
        mustInclude: ['passes 2 whole inches', 'reaches 3 quarter-inch marks past 2'],
        mustNotInclude: ['2 3/4'],
        expectedWorkStyle: 'box',
      },
      {
        label: 'g3-measurement-time line-plot',
        problem: {
          id: 6,
          prompt: 'How many ribbons are longer than 1 inch?',
          answer: '3',
          stepsSummary: 'Count Xs above 1.',
          visual: {
            kind: 'g3-measurement-time',
            variant: 'line-plot',
            linePlotQuarters: [4, 5, 5, 6],
          },
        },
        mustInclude: ['Line plot X-marks (in):', '1 (1 X)', '1 1/4 (2 Xs)', '1 1/2 (1 X)'],
        mustNotInclude: ['3'],
        expectedWorkStyle: 'box',
      },
      {
        label: 'g3-measurement-time beaker',
        problem: {
          id: 7,
          prompt: 'Read the liquid volume in the beaker.',
          answer: '450 mL',
          stepsSummary: '2 major marks of 200 mL plus 1 small tick of 50 mL.',
          visual: {
            kind: 'g3-measurement-time',
            variant: 'beaker',
            measureValue: 450,
            measureMax: 1000,
            unit: 'mL',
          },
        },
        mustInclude: ['Beaker (0–1,000 mL', '2 major marks and 1 small tick above 0'],
        mustNotInclude: ['450'],
        expectedWorkStyle: 'box',
      },
      {
        label: 'g3-measurement-time scale',
        problem: {
          id: 8,
          prompt: 'Read the mass on the scale.',
          answer: '650 g',
          stepsSummary: '3 major intervals plus 1 small tick.',
          visual: {
            kind: 'g3-measurement-time',
            variant: 'scale',
            measureValue: 650,
            measureMax: 1000,
            unit: 'g',
          },
        },
        mustInclude: ['Scale (0–1,000 g dial', '3 major intervals and 1 small tick clockwise from 0'],
        mustNotInclude: ['650'],
        expectedWorkStyle: 'box',
      },
      {
        label: 'g4-angles-shapes protractor',
        problem: {
          id: 9,
          prompt: 'Measure the angle shown on the protractor.',
          answer: '125°',
          stepsSummary: 'Read 5° past 120°.',
          visual: {
            kind: 'g4-angles-shapes',
            variant: 'protractor',
            angleA: 125,
          },
        },
        mustInclude: ['Protractor: base ray at 0°, second ray at 5° past 120°.'],
        mustNotInclude: ['125°'],
        expectedWorkStyle: 'box',
      },
      {
        label: 'coordinate-plane read',
        problem: {
          id: 10,
          prompt: 'Write the ordered pair for point P.',
          answer: '(4, 7)',
          stepsSummary: 'Move 4 right, 7 up.',
          visual: {
            kind: 'coordinate-plane',
            variant: 'read',
            points: [{ x: 4, y: 7, label: 'P' }],
          },
        },
        mustInclude: ['move 4 units right along the x-axis, then 7 units up along the y-axis'],
        mustNotInclude: ['(4, 7)'],
        expectedWorkStyle: 'grid',
      },
    ];

    for (const tc of diagramCases) {
      const enriched = formatWorksheetPromptForPdf(tc.problem);
      expect(enriched.length, tc.label).toBeLessThanOrEqual(600);
      for (const snippet of tc.mustInclude) {
        expect(enriched, `${tc.label} missing "${snippet}"`).toContain(snippet);
      }
      for (const forbidden of tc.mustNotInclude) {
        expect(enriched, `${tc.label} leaked "${forbidden}"`).not.toContain(forbidden);
      }
      expect(selectWorkStyle(tc.problem.visual), tc.label).toBe(tc.expectedWorkStyle);
    }

    // Also verify grid workStyle for area/multiply visuals
    expect(
      selectWorkStyle({
        kind: 'g3-equal-groups',
        variant: 'array',
        groups: 3,
        size: 4,
        itemLabel: 'stars',
      })
    ).toBe('grid');
    expect(
      selectWorkStyle({
        kind: 'g4-multi-digit-ops',
        variant: 'area-2d',
        a: 24,
        b: 15,
      })
    ).toBe('grid');
  });

  it('resolves K-2 grades and extracts K/1/2 CCSS standards cleanly', () => {
    expect(extractStandards('Kindergarten · Unit 2 · K.CC.B.4 / K.OA.A.1')).toBe('K.CC.B.4, K.OA.A.1');
    expect(extractStandards('Grade 1 · Unit 3 · 1.OA.C.6, 1.NBT.B.2')).toBe('1.OA.C.6, 1.NBT.B.2');
    expect(extractStandards('Grade 2 · Unit 6 · 2.MD.C.7 / 2.MD.C.8')).toBe('2.MD.C.7, 2.MD.C.8');

    const kSpec: WorksheetSpec = {
      title: 'Kindergarten Ten Frame Sheet',
      subtitle: 'Kindergarten · Unit 2 · K.OA.A.1',
      directions: 'Count the dots.',
      columns: 2,
      problems: [
        {
          id: 1,
          prompt: 'How many counters?',
          answer: '7',
          stepsSummary: '5 + 2 = 7',
          visual: { kind: 'ten-frame', frameSize: 10, filledA: 5, filledB: 2, hideCount: true },
        },
      ],
    };
    expect(resolveWorksheetGrade(kSpec)).toBe(0);
    const kReq = buildWorksheetPdfRequest(kSpec);
    expect(kReq.grade).toBe(0);
    expect(kReq.problems[0].standard).toBe('K.OA.A.1');
    expect(kReq.problems[0].workspace?.kind).toBe('ten-frame');

    const g1Spec: WorksheetSpec = {
      title: 'Grade 1 Number Line',
      subtitle: 'Grade 1 · Unit 4 · 1.NBT.C.4',
      directions: 'Add using jumps.',
      columns: 2,
      problems: [
        {
          id: 1,
          prompt: 'Start at 14 and jump +10, +2.',
          answer: '26',
          stepsSummary: '14 + 10 + 2 = 26',
          visual: { kind: 'open-number-line', min: 0, max: 50, start: 14, jumps: [10, 2], hideEnd: true },
        },
      ],
    };
    expect(resolveWorksheetGrade(g1Spec)).toBe(1);
    expect(buildWorksheetPdfRequest(g1Spec).grade).toBe(1);

    const g2Spec: WorksheetSpec = {
      title: 'Grade 2 Coins & Measurement',
      subtitle: 'Grade 2 · Unit 6 · 2.MD.C.8',
      directions: 'Find the total value.',
      columns: 2,
      problems: [
        {
          id: 1,
          prompt: 'Count the coins.',
          answer: '35¢',
          stepsSummary: '25 + 10 = 35',
          visual: { kind: 'coin-tray', coins: ['quarter', 'dime'], hideTotal: true },
        },
      ],
    };
    expect(resolveWorksheetGrade(g2Spec)).toBe(2);
    expect(buildWorksheetPdfRequest(g2Spec).grade).toBe(2);
  });
});

describe('PrintWorksheetButton, ModeSwitcher, and PDF download orchestration', () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.stubEnv('VITE_API_BASE_URL', '');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('hides Download PDF and keeps Print Worksheet when VITE_API_BASE_URL is unconfigured', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    const buttonHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(PrintWorksheetButton, {
          buildWorksheet: buildBoxDivisionWorksheet,
        })
      )
    );

    expect(buttonHtml).toContain('Print Worksheet');
    expect(buttonHtml).not.toContain('Download PDF');
    expect(buttonHtml).not.toMatch(/\sstyle\s*=/i);
    expect(buttonHtml).not.toMatch(FORBIDDEN_AI_WORDS);

    const modeHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(ModeSwitcher, {
          mode: 'guided',
          onChange: vi.fn(),
          colorKey: [],
          onPrintWorksheet: vi.fn(),
          onDownloadPdf: vi.fn(),
        })
      )
    );
    expect(modeHtml).toContain('Print Worksheet');
    expect(modeHtml).not.toContain('Download PDF');

    const printMock = vi.fn();
    vi.stubGlobal('window', { print: printMock });
    const setSheetMock = vi.fn();
    executeWorksheetPrint(buildBoxDivisionWorksheet, setSheetMock);
    expect(setSheetMock).toHaveBeenCalledTimes(1);
    expect(printMock).toHaveBeenCalledTimes(1);

    const pdfOutcome = await executeWorksheetPdfDownload(buildBoxDivisionWorksheet);
    expect(pdfOutcome).toEqual({
      ok: false,
      aborted: false,
      notice: PDF_FALLBACK_NOTICE,
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('renders Download PDF + loading/notice states and executes POST /api/v1/pdf/worksheet when configured', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.elementarymath.org');

    // 1. Default configured UI
    const readyHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(PrintWorksheetButton, {
          buildWorksheet: buildBoxDivisionWorksheet,
        })
      )
    );
    expect(readyHtml).toContain('Download PDF');
    expect(readyHtml).toContain('Print Worksheet');
    expect(readyHtml).toContain('min-h-[44px]');
    expect(readyHtml).not.toMatch(/\sstyle\s*=/i);

    // 2. Loading state (Creating PDF... + disabled)
    const loadingHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(WorksheetActionButtons, {
          onPrint: vi.fn(),
          onDownloadPdf: vi.fn(),
          pdfLoading: true,
        })
      )
    );
    expect(loadingHtml).toContain('Creating PDF...');
    expect(loadingHtml).toMatch(/disabled=""|disabled(?:\s|>)/);

    // 3. ModeSwitcher places pdfNotice below the lg:flex-row mode/action bar
    const modeNoticeHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(ModeSwitcher, {
          mode: 'guided',
          onChange: vi.fn(),
          colorKey: [],
          onPrintWorksheet: vi.fn(),
          onDownloadPdf: vi.fn(),
          pdfLoading: false,
          pdfNotice: PDF_FALLBACK_NOTICE,
        })
      )
    );
    expect(modeNoticeHtml).toContain('Download PDF');
    expect(modeNoticeHtml).toContain('Print Worksheet');
    expect(modeNoticeHtml).toContain('role="status"');
    expect(modeNoticeHtml).toContain(PDF_FALLBACK_NOTICE);
    expect(modeNoticeHtml.indexOf('Print Worksheet')).toBeLessThan(
      modeNoticeHtml.indexOf(PDF_FALLBACK_NOTICE)
    );
    expect(modeNoticeHtml).not.toMatch(FORBIDDEN_AI_WORDS);

    // 4. Successful executeWorksheetPdfDownload -> POST with credentials omit + savePdfBlob
    const clickMock = vi.fn();
    const removeMock = vi.fn();
    const appendChildMock = vi.fn();
    const fakeAnchor = {
      href: '',
      download: '',
      rel: '',
      click: clickMock,
      remove: removeMock,
    };
    vi.stubGlobal('document', {
      createElement: vi.fn().mockReturnValue(fakeAnchor),
      body: { appendChild: appendChildMock },
    });
    const createUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:worksheet-1');
    const revokeUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    const pdfBlob = new Blob(['%PDF-1.4 worksheet'], { type: 'application/pdf' });
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(pdfBlob, {
        status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': 'attachment; filename="box-division-sheet.pdf"',
        },
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    const okResult = await executeWorksheetPdfDownload(buildBoxDivisionWorksheet);
    expect(okResult).toEqual({
      ok: true,
      aborted: false,
      notice: null,
      filename: 'box-division-sheet.pdf',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.elementarymath.org/api/v1/pdf/worksheet');
    expect(init.method).toBe('POST');
    expect(init.credentials).toBe('omit');
    expect(createUrlSpy).toHaveBeenCalledTimes(1);
    expect(fakeAnchor.download).toBe('box-division-sheet.pdf');
    expect(clickMock).toHaveBeenCalledTimes(1);
    expect(revokeUrlSpy).toHaveBeenCalledWith('blob:worksheet-1');

    // 5. ABORTED signal returns silently with notice: null
    const abortCtrl = new AbortController();
    abortCtrl.abort();
    const abortedResult = await executeWorksheetPdfDownload(buildBoxDivisionWorksheet, {
      signal: abortCtrl.signal,
    });
    expect(abortedResult).toEqual({
      ok: false,
      aborted: true,
      notice: null,
    });

    // 6. HTTP error and network error return PDF_FALLBACK_NOTICE
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('Service Unavailable', { status: 503 }))
    );
    const httpErrResult = await executeWorksheetPdfDownload(buildBoxDivisionWorksheet);
    expect(httpErrResult).toEqual({
      ok: false,
      aborted: false,
      notice: PDF_FALLBACK_NOTICE,
    });

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    const netErrResult = await executeWorksheetPdfDownload(buildBoxDivisionWorksheet);
    expect(netErrResult).toEqual({
      ok: false,
      aborted: false,
      notice: PDF_FALLBACK_NOTICE,
    });
  });

  it('wires triggerDownloadPdf, pdfLoading, and pdfNotice to ModeSwitcher across all studios', () => {
    const entries = Object.entries(studioSources);
    const expectedStudioFiles = parsedRoutes
      .map((r) => `../../units/${r.unitDir}/${r.studioFile}`)
      .sort();
    expect(entries.map(([file]) => file).sort()).toEqual(expectedStudioFiles);
    expect(entries).toHaveLength(STUDIO_ROUTE_LIST.length);

    for (const [file, src] of entries) {
      expect(src, `${file} must destructure triggerDownloadPdf`).toContain('triggerDownloadPdf');
      expect(src, `${file} must destructure pdfLoading`).toContain('pdfLoading');
      expect(src, `${file} must destructure pdfNotice`).toContain('pdfNotice');
      expect(src, `${file} must pass triggerDownloadPdf to onDownloadPdf`).toMatch(
        /onDownloadPdf=\{(?:triggerDownloadPdf\b|[\s\S]{0,60}triggerDownloadPdf\s*\(\s*\))/
      );
      expect(src, `${file} must pass pdfLoading={pdfLoading}`).toContain('pdfLoading={pdfLoading}');
      expect(src, `${file} must pass pdfNotice={pdfNotice}`).toContain('pdfNotice={pdfNotice}');
    }
  });
});
