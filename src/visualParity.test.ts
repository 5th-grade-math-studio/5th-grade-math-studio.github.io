/// <reference types="vite/client" />
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { WorksheetPrintLayout } from './components/worksheet/WorksheetPrintLayout.tsx';
import type { WorksheetSpec } from './components/worksheet/types.ts';
import { SchoolApprovalModal } from './components/SchoolApprovalModal.tsx';
import { ClassroomProvider } from './context/ClassroomContext.tsx';
import { GRADE_LIST, getCurriculumTotals } from './data/curriculum.ts';
import { STUDIO_ROUTES, getStudioRoute } from './data/studioRoutes.ts';
import { EXIT_TICKET_TOPICS, generateExitTicket, type ExitTicketTopic } from './math/exitTicket.ts';
import { NumbersTo99Studio } from './units/g1-numbers-to-99/NumbersTo99Studio.tsx';
import { EqualGroupsStudio } from './units/g3-equal-groups/EqualGroupsStudio.tsx';
import { ScaledGraphsStudio } from './units/g3-scaled-graphs/ScaledGraphsStudio.tsx';
import { buildWholeMultiplyWorksheet } from './units/whole-multiply/worksheet.ts';
import appSource from './App.tsx?raw';
import curriculum from './data/curriculum.ts?raw';
import launchPage from './pages/LaunchPage.tsx?raw';
import gradeHubPage from './pages/GradeHubPage.tsx?raw';
import schoolApprovalModal from './components/SchoolApprovalModal.tsx?raw';
import renderG5VisualSource from './components/worksheet/renderG5Visual.tsx?raw';
import exitTicketPage from './pages/ExitTicketPage.tsx?raw';
import numbersTo99Studio from './units/g1-numbers-to-99/NumbersTo99Studio.tsx?raw';
import geometryTimeStudio from './units/g1-geometry-time/GeometryTimeStudio.tsx?raw';
import equalGroupsStudio from './units/g3-equal-groups/EqualGroupsStudio.tsx?raw';
import scaledGraphsStudio from './units/g3-scaled-graphs/ScaledGraphsStudio.tsx?raw';
import fractionNumberLineSvg from './units/g3-fractions-number-line/components/FractionNumberLineSvg.tsx?raw';
import boxAreaBoard from './units/box-division/BoxAreaBoard.tsx?raw';
import decimalBoxBoard from './units/decimals-divide/components/DecimalBoxBoard.tsx?raw';
import wholeAreaModelBoard from './units/whole-multiply/components/WholeAreaModelBoard.tsx?raw';
import standardAlgorithmCard from './units/whole-multiply/components/StandardAlgorithmCard.tsx?raw';
import decimalAreaModelBoard from './units/decimals-multiply/components/DecimalAreaModelBoard.tsx?raw';
import alignedColumnGrid from './units/decimals-add-sub/components/AlignedColumnGrid.tsx?raw';
import wholeMultiplyStudio from './units/whole-multiply/WholeMultiplyStudio.tsx?raw';
import decimalsMultiplyStudio from './units/decimals-multiply/DecimalsMultiplyStudio.tsx?raw';
import fractionsOpsStudio from './units/fractions-ops/FractionsOpsStudio.tsx?raw';
import exponentShiftBoard from './units/powers-of-ten/components/ExponentShiftBoard.tsx?raw';
import comparisonPlaceGrid from './units/decimals-place-value/components/ComparisonPlaceGrid.tsx?raw';
import overlapHundredthsGrid from './units/decimals-multiply/components/OverlapHundredthsGrid.tsx?raw';

describe('visual parity and cross-mode regression guards', () => {
  it('preserves dashed role-tinted styling on unrevealed cells and avoids invisible border-transparent cells', () => {
    const boxBoards = [
      { name: 'BoxAreaBoard.tsx', src: boxAreaBoard },
      { name: 'DecimalBoxBoard.tsx', src: decimalBoxBoard },
    ];
    for (const { name, src } of boxBoards) {
      expect(src, `${name} should not revert to invisible border-transparent`).not.toContain('border-transparent bg-transparent');
      expect(src, `${name} unrevealed quotient needs dashed emerald`).toContain('border-dashed border-emerald-400/80');
      expect(src, `${name} unrevealed product needs dashed rose`).toContain('border-dashed border-rose-300/80');
      expect(src, `${name} unrevealed remainder needs dashed indigo`).toContain('border-dashed border-indigo-300/80');
    }

    expect(boxAreaBoard).toContain('border-dashed border-amber-300');
    expect(wholeAreaModelBoard).toContain('border-dashed border-emerald-400/80');
    expect(wholeAreaModelBoard).toContain('border-dashed border-emerald-300');
    expect(standardAlgorithmCard).toContain('border-dashed border-emerald-300');
    expect(standardAlgorithmCard).toContain('border-dashed border-amber-300');
    expect(decimalAreaModelBoard).toContain('border-dashed border-emerald-400/80');
    expect(alignedColumnGrid).toContain('border-dashed border-emerald-400/80');

    const unrevealedResultSlots = [
      { name: 'ExponentShiftBoard.tsx', src: exponentShiftBoard },
      { name: 'ComparisonPlaceGrid.tsx', src: comparisonPlaceGrid },
      { name: 'OverlapHundredthsGrid.tsx', src: overlapHundredthsGrid },
    ];
    for (const { name, src } of unrevealedResultSlots) {
      expect(src, `${name} unrevealed ? slot needs dashed emerald`).toContain('border-dashed border-emerald-400/80');
      expect(src, `${name} should not revert to warm gray strip on unrevealed ? slot`).not.toContain(
        'border-dashed border-[var(--border-warm)] bg-[var(--surface-strip)]'
      );
    }
    expect(exponentShiftBoard).toContain('bg-amber-700');
    expect(exponentShiftBoard).not.toContain('bg-amber-600');
  });

  it('enforces uniform CCSS standard pills and harmonized accessible palette in curriculum registry', () => {
    const totalStudios = GRADE_LIST.reduce(
      (sum, g) => sum + g.units.reduce((uSum, u) => uSum + u.studios.length, 0),
      0
    );
    const standardTags = curriculum.match(/standardTag:\s*'[^']+'/g) ?? [];
    expect(standardTags).toHaveLength(totalStudios);
    expect(curriculum).not.toMatch(/\btag:\s*'New'/);
    expect(curriculum).not.toMatch(/\b(?:bg|border|text)-orange-/);
    expect(curriculum).not.toMatch(/\bbg-amber-600\b/);
    const explorePrimary = curriculum.match(/primaryMode:\s*'explore'/g) ?? [];
    expect(explorePrimary).toHaveLength(totalStudios);
    expect(curriculum).not.toContain("primaryMode: 'guided'");
  });

  it('initializes revealed partial-product cell sets dynamically in Whole and Decimal Multiply studios', () => {
    expect(wholeMultiplyStudio).not.toContain('new Set([0, 1, 2, 3])');
    expect(wholeMultiplyStudio).toContain('sol.cells.map((_, i) => i)');
    expect(decimalsMultiplyStudio).not.toContain('new Set([0, 1, 2, 3])');
    expect(decimalsMultiplyStudio).toContain('initialAreaSol.cells.map((_, i) => i)');

    const resetGuidedStart = decimalsMultiplyStudio.indexOf('const resetGuided =');
    const resetGuidedEnd = decimalsMultiplyStudio.indexOf('const applyAreaCustom =', resetGuidedStart);
    expect(resetGuidedStart).toBeGreaterThan(-1);
    expect(resetGuidedEnd).toBeGreaterThan(resetGuidedStart);
    const resetGuidedBlock = decimalsMultiplyStudio.slice(resetGuidedStart, resetGuidedEnd);
    expect(resetGuidedBlock).toContain('solveAreaModelMultiply(q.a, q.b)');
    expect(resetGuidedBlock).toContain('setExploreCells(');
    expect(resetGuidedBlock).toContain('nextSol.cells.map((_, i) => i)');

    expect(decimalsMultiplyStudio).toContain('exploreCells.size !== areaSol.cells.length');
  });

  it('keeps FractionsOpsStudio unit-div Guided Hint bound to divSol without areaSol leak', () => {
    const unitDivStart = fractionsOpsStudio.indexOf("{/* TAB 3: UNIT FRACTION DIVISION */}");
    const unitDivEnd = fractionsOpsStudio.indexOf("{/* Feedback + Next */}", unitDivStart);
    expect(unitDivStart).toBeGreaterThan(-1);
    expect(unitDivEnd).toBeGreaterThan(unitDivStart);

    const unitDivBlock = fractionsOpsStudio.slice(unitDivStart, unitDivEnd);
    expect(unitDivBlock).toContain("divSol.kind === 'whole-by-unit'");
    expect(unitDivBlock).not.toContain('areaSol');
  });

  it('defines Class Display high-contrast ink and slate-border tokens in index.css', () => {
    const proc = (
      globalThis as {
        process?: {
          cwd: () => string;
          getBuiltinModule?: (id: string) => {
            readFileSync: (filePath: string, encoding: 'utf8') => string;
          };
        };
      }
    ).process;
    const fsMod = proc?.getBuiltinModule?.('node:fs');
    const pathMod = proc?.getBuiltinModule?.('node:path') as
      | { resolve: (...parts: string[]) => string }
      | undefined;
    expect(fsMod).toBeDefined();
    expect(pathMod).toBeDefined();
    const indexCss = fsMod!.readFileSync(pathMod!.resolve(proc!.cwd(), 'src', 'index.css'), 'utf8');
    const cdMatch = indexCss.match(/html\.class-display\s*\{([^}]*)\}/);
    expect(cdMatch).not.toBeNull();
    const block = cdMatch![1];
    expect(block).toContain('--ink-soft:');
    expect(block).toContain('--role-slate-border:');
  });

  it('confirms all units and studios across Grades K–5 are active, routed in App.tsx, and have zero comingSoon copy', () => {
    expect(curriculum).not.toMatch(/comingSoon/i);
    expect(GRADE_LIST.map((g) => g.grade)).toEqual([0, 1, 2, 3, 4, 5]);

    const unitCounts = GRADE_LIST.map((g) => g.units.length);
    const studioCounts = GRADE_LIST.map((g) => g.units.reduce((sum, u) => sum + u.studios.length, 0));
    const totalUnits = unitCounts.reduce((a, b) => a + b, 0);
    const totalStudios = studioCounts.reduce((a, b) => a + b, 0);

    for (const g of GRADE_LIST) {
      expect(g.units.length).toBeGreaterThan(0);
      for (const u of g.units) {
        expect(u.studios.length).toBeGreaterThan(0);
      }
    }

    expect(appSource).toContain('getStudioRoute(path)');
    expect(appSource).toContain('GRADE_LIST.find');

    for (const g of GRADE_LIST) {
      for (const u of g.units) {
        for (const s of u.studios) {
          const routeEntry = getStudioRoute(s.path);
          expect(routeEntry, `Missing studio route ${s.path} in src/data/studioRoutes.ts`).toBeDefined();
          expect(routeEntry?.grade).toBe(g.grade);
        }
      }
    }
    expect(STUDIO_ROUTES.size).toBe(totalStudios);

    for (const [name, src] of [
      ['LaunchPage.tsx', launchPage],
      ['GradeHubPage.tsx', gradeHubPage],
      ['SchoolApprovalModal.tsx', schoolApprovalModal],
    ] as const) {
      expect(src, `${name} should contain no comingSoon references`).not.toMatch(/coming\s*soon/i);
    }

    const totals = getCurriculumTotals(GRADE_LIST);
    expect(totals.unitCount).toBe(totalUnits);
    expect(totals.studioCount).toBe(totalStudios);
    expect(schoolApprovalModal).toContain('getCurriculumTotals(GRADE_LIST)');
    expect(schoolApprovalModal).toContain('{totals.unitCount} Units / {totals.studioCount} Studios');

    const modalHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(SchoolApprovalModal, {
          open: true,
          onClose: () => {},
          onNavigate: () => {},
        })
      )
    );
    expect(modalHtml).toContain('For Teachers &amp; School IT');
    expect(modalHtml).not.toMatch(/coming\s*soon/i);
  });

  it('enforces Grade 3 accessible amber (no bg-amber-600, bg-amber-500 text-white, or orange-*)', () => {
    const targets = [
      { name: 'ScaledGraphsStudio.tsx', src: scaledGraphsStudio },
      { name: 'ExitTicketPage.tsx', src: exitTicketPage },
      { name: 'LaunchPage.tsx', src: launchPage },
      { name: 'GradeHubPage.tsx', src: gradeHubPage },
      { name: 'SchoolApprovalModal.tsx', src: schoolApprovalModal },
    ];

    for (const { name, src } of targets) {
      expect(src, `${name} must not use bg-amber-600`).not.toMatch(/\bbg-amber-600\b/);
      expect(src, `${name} must not pair bg-amber-500 with text-white`).not.toMatch(
        /\bbg-amber-500\b[^"'`]*\btext-white\b|\btext-white\b[^"'`]*\bbg-amber-500\b/
      );
      expect(src, `${name} must not use orange-* classes`).not.toMatch(/\b(?:bg|border|text|ring|accent)-orange-/);
    }

    expect(scaledGraphsStudio).toContain('bg-amber-700');
  });

  it('prevents FractionNumberLineSvg from enabling showEveryTickLabel or leaking tick labels when hidePointLabel is true', () => {
    expect(fractionNumberLineSvg).toMatch(/showEveryTickLabel\s*=\s*!hidePointLabel\b/);
    expect(fractionNumberLineSvg).toContain('!hidePointLabel && isWhole');
    expect(fractionNumberLineSvg).toContain("hidePointLabel && isSelected ? '?'");
    expect(fractionNumberLineSvg).not.toMatch(/showEveryTickLabel\s*=\s*totalTicks/);
  });

  it('dynamically covers mixed and every unit across all grades in GRADE_LIST for Exit Tickets', () => {
    const expectedTopics: ExitTicketTopic[] = GRADE_LIST.flatMap((g) => {
      const prefix = g.grade === 0 ? 'gk-' : `g${g.grade}-`;
      const mixedId = (g.grade === 5 ? 'mixed' : `${prefix}mixed`) as ExitTicketTopic;
      const unitIds = g.units.map(
        (u) => (g.grade === 5 ? `unit-${u.unitNumber}` : `${prefix}unit-${u.unitNumber}`) as ExitTicketTopic
      );
      return [mixedId, ...unitIds];
    });

    expect(EXIT_TICKET_TOPICS).toHaveLength(expectedTopics.length);
    expect(EXIT_TICKET_TOPICS.map((t) => t.id)).toEqual(expectedTopics);

    for (const topic of expectedTopics) {
      const qs = generateExitTicket(topic, 3, 202605);
      expect(qs, `${topic} should generate 3 questions`).toHaveLength(3);
      for (const q of qs) {
        expect(q.checkAnswer(q.expectedDisplay).ok, `${topic} (${q.id}) expectedDisplay should pass`).toBe(true);
      }
    }
  });

  it('enforces rem-scaled, WCAG-AA carry clarity, lane scoping, and Area Model cell sync in Whole-Number Multiplication', () => {
    // R1: StandardAlgorithmCard rem typography, chip clarity, WCAG AA crossed-out carries, and activeCarryCol lane scoping
    expect(standardAlgorithmCard).not.toContain('opacity-45');
    expect(standardAlgorithmCard).not.toMatch(/text-\[\d+px\]/);
    expect(standardAlgorithmCard).not.toContain('max-w-[340px]');
    expect(standardAlgorithmCard).toContain('activeCarryCol');
    expect(standardAlgorithmCard).toContain('revealedOnesCols !== undefined');
    expect(standardAlgorithmCard).toContain('justify-start sm:justify-center');
    expect(standardAlgorithmCard).toContain('Tens row carry plus');
    expect(standardAlgorithmCard).toContain('Ones row carry plus');
    expect(standardAlgorithmCard).toContain(', crossed out');
    expect(standardAlgorithmCard).toContain('Addition carry plus');

    const carryChipMatches = standardAlgorithmCard.match(/animate-carry-in[^"'\n]*/g) ?? [];
    expect(carryChipMatches.length).toBeGreaterThanOrEqual(3);
    for (const cls of carryChipMatches) {
      expect(cls).not.toContain('rounded-full');
    }

    // R2: WholeAreaModelBoard activeCellIdx sync, scroll-safe centering, and rem card track in WholeMultiplyStudio
    expect(wholeAreaModelBoard).toContain('activeCellIdx');
    expect(wholeAreaModelBoard).toContain('justify-start sm:justify-center');
    expect(wholeMultiplyStudio).toContain('activeCellIdx');
    expect(wholeMultiplyStudio).toContain('activeCarryCol');
    expect(wholeMultiplyStudio).not.toContain('lg:grid-cols-[minmax(0,1fr)_340px]');
  });

  it('renders PrintWholeMultiply as a column-aligned HTML table with stacked T+/O+ carry guides and zero Page-1 answer leaks', () => {
    const start = renderG5VisualSource.indexOf('function PrintWholeMultiply');
    const end = renderG5VisualSource.indexOf('function PrintPowersOfTen', start);
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    const printWholeBlock = renderG5VisualSource.slice(start, end);
    expect(printWholeBlock).toContain('<table');
    expect(printWholeBlock).toContain('T+');
    expect(printWholeBlock).toContain('O+');
    expect(printWholeBlock).toContain('border-dashed');
    expect(printWholeBlock).not.toContain('w-24 flex-col items-end');

    const spec: WorksheetSpec = buildWholeMultiplyWorksheet();
    const html = renderToStaticMarkup(createElement(WorksheetPrintLayout, { spec }));
    const studentSplit = html.split('aria-label="Teacher Answer Key"');
    expect(studentSplit).toHaveLength(2);
    const [studentPageHtml, answerKeyHtml] = studentSplit;

    const studentTables = studentPageHtml.match(/<table\b[\s\S]*?<\/table>/g) ?? [];
    expect(studentTables).toHaveLength(spec.problems.length);
    for (let i = 0; i < spec.problems.length; i++) {
      const tableHtml = studentTables[i];
      const prob = spec.problems[i];
      expect(tableHtml).toContain('T+');
      expect(tableHtml).toContain('O+');
      expect(tableHtml).toContain('×');
      expect(tableHtml).toContain('+');
      expect(tableHtml).toContain('border-dashed');
      const tableVisibleText = tableHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      expect(tableVisibleText).not.toContain(prob.answer.replace(/,/g, ''));
      expect(answerKeyHtml).toContain(`Answer: ${prob.answer}`);
    }

    const deterministicSpec: WorksheetSpec = {
      title: 'Deterministic Whole Multiply Check',
      subtitle: 'Unit 4',
      directions: 'Multiply.',
      columns: 2,
      problems: [
        {
          id: 1,
          prompt: 'Multiply: 34 × 26',
          answer: '884',
          stepsSummary: '204 + 680 = 884',
          visual: { kind: 'whole-multiply', a: 34, b: 26, colLabels: ['30', '4'], rowLabels: ['20', '6'] },
        },
        {
          id: 2,
          prompt: 'Multiply: 342 × 26',
          answer: '8,892',
          stepsSummary: '2,052 + 6,840 = 8,892',
          visual: { kind: 'whole-multiply', a: 342, b: 26, colLabels: ['300', '40', '2'], rowLabels: ['20', '6'] },
        },
      ],
    };
    const detHtml = renderToStaticMarkup(createElement(WorksheetPrintLayout, { spec: deterministicSpec }));
    const [detStudent, detKey] = detHtml.split('aria-label="Teacher Answer Key"');
    const detTables = detStudent.match(/<table\b[\s\S]*?<\/table>/g) ?? [];
    expect(detTables).toHaveLength(2);
    expect(detTables[0]).not.toContain('884');
    expect(detTables[1]).not.toContain('8892');
    expect(detKey).toContain('Answer: 884');
    expect(detKey).toContain('Answer: 8,892');
  });

  it('enforces branch-exact narration parity in NumbersTo99, EqualGroups, ScaledGraphs, and WholeMultiply studios', () => {
    // 1. NumbersTo99Studio: Explore & Demo chart-120 59 -> 60 vs 60 -> 61 and guidedHintText
    const explore59Html = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(NumbersTo99Studio, {
          params: { mode: 'explore', tab: 'chart-120', c: '59' },
          updateParams: () => {},
        })
      )
    );
    expect(explore59Html).toContain('Start at 59 and move 1 square to the right to land on 60.');

    const explore60Html = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(NumbersTo99Studio, {
          params: { mode: 'explore', tab: 'chart-120', c: '60' },
          updateParams: () => {},
        })
      )
    );
    expect(explore60Html).toContain(
      'Start at 60 at the end of the row and wrap down to the start of the next row to land on 61.'
    );

    const demo59Html = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(NumbersTo99Studio, {
          params: { mode: 'demo', tab: 'chart-120', c: '59' },
          updateParams: () => {},
        })
      )
    );
    const demo60Html = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(NumbersTo99Studio, {
          params: { mode: 'demo', tab: 'chart-120', c: '60' },
          updateParams: () => {},
        })
      )
    );
    expect(demo59Html).toContain('Find 59 on the 120-chart');
    expect(demo60Html).toContain('Find 60 on the 120-chart');

    const hintStart = numbersTo99Studio.indexOf('const guidedHintText = useMemo');
    const hintEnd = numbersTo99Studio.indexOf('const storySpec = useMemo', hintStart);
    expect(hintStart).toBeGreaterThan(-1);
    expect(hintEnd).toBeGreaterThan(hintStart);
    const hintBlock = numbersTo99Studio.slice(hintStart, hintEnd);
    expect(hintBlock).toContain('guidedChartRes.crossedTen');
    expect(hintBlock).not.toContain('right (or to the next row)');
    expect(hintBlock).not.toContain('left (or to the previous row)');
    expect(hintBlock).not.toContain('+10 jumps 1 row straight down and −10 jumps 1 row straight up');

    // 2. EqualGroupsStudio: view='groups' vs view='array' Guided and Demo parity
    const egGuidedGroupsHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(EqualGroupsStudio, {
          params: { mode: 'guided', view: 'groups', g: '3', s: '4' },
          updateParams: () => {},
        })
      )
    );
    expect(egGuidedGroupsHtml).toContain('Step 1: How many equal bags do you see?');
    expect(egGuidedGroupsHtml).not.toContain('horizontal rows');

    const egGuidedArrayHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(EqualGroupsStudio, {
          params: { mode: 'guided', view: 'array', g: '3', s: '4' },
          updateParams: () => {},
        })
      )
    );
    expect(egGuidedArrayHtml).toContain('Step 1: How many horizontal rows do you see?');
    expect(egGuidedArrayHtml).not.toContain('equal bags');

    const egDemoGroupsHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(EqualGroupsStudio, {
          params: { mode: 'demo', view: 'groups', g: '3', s: '4' },
          updateParams: () => {},
        })
      )
    );
    expect(egDemoGroupsHtml).toContain('Count the equal groups');
    expect(egDemoGroupsHtml).toContain('We see 3 equal bags.');
    expect(egDemoGroupsHtml).not.toContain('(or rows)');

    const egDemoArrayHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(EqualGroupsStudio, {
          params: { mode: 'demo', view: 'array', g: '3', s: '4' },
          updateParams: () => {},
        })
      )
    );
    expect(egDemoArrayHtml).toContain('Count the rows');
    expect(egDemoArrayHtml).toContain('We see 3 equal rows.');
    expect(egDemoArrayHtml).not.toContain('(or rows)');
    expect(equalGroupsStudio).not.toContain('(or rows)');

    const egSpeechStart = equalGroupsStudio.indexOf('const activeSpeechText = useMemo');
    const egSpeechEnd = equalGroupsStudio.indexOf('setActiveSpeechText(activeSpeechText)', egSpeechStart);
    expect(egSpeechStart).toBeGreaterThan(-1);
    expect(egSpeechEnd).toBeGreaterThan(egSpeechStart);
    const egSpeechBlock = equalGroupsStudio.slice(egSpeechStart, egSpeechEnd);
    expect(egSpeechBlock).toContain("if (mode === 'explore')");
    expect(egSpeechBlock).toContain("if (view === 'array')");
    expect(egSpeechBlock).toContain('rows of ${baseProblem.size} tiles');

    // 2b. GeometryTimeStudio: guidedShareKind === 'shares' non-spoiling guidedHint
    const gtHintStart = geometryTimeStudio.indexOf('const guidedHint =');
    const gtHintEnd = geometryTimeStudio.indexOf('const sprint2DSpec =', gtHintStart);
    expect(gtHintStart).toBeGreaterThan(-1);
    expect(gtHintEnd).toBeGreaterThan(gtHintStart);
    const gtHintBlock = geometryTimeStudio.slice(gtHintStart, gtHintEnd);
    expect(gtHintBlock).toContain("guidedShareKind === 'shares'");
    expect(gtHintBlock).toContain('Count how many equal shares make the whole shape to name them.');
    expect(geometryTimeStudio).not.toContain('2 equal shares are called halves');

    // 3. ScaledGraphsStudio: bar vs picture Explore Graph Total banner, SpeakButton, demoGraphType & aria-labels
    const sgBarHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(ScaledGraphsStudio, {
          params: { mode: 'explore', view: 'bar' },
          updateParams: () => {},
        })
      )
    );
    expect(sgBarHtml).toContain('Graph Total:');
    expect(sgBarHtml).toContain('grid steps');
    expect(sgBarHtml).not.toContain('symbols ×');
    expect(sgBarHtml).toContain('Remove one grid step from');
    expect(sgBarHtml).toContain('Add one grid step to');
    expect(sgBarHtml).not.toContain('Remove one symbol from');

    const sgPicHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(ScaledGraphsStudio, {
          params: { mode: 'explore', view: 'picture' },
          updateParams: () => {},
        })
      )
    );
    expect(sgPicHtml).toContain('Graph Total:');
    expect(sgPicHtml).toContain('symbols');
    expect(sgPicHtml).not.toContain('grid steps');
    expect(sgPicHtml).toContain('Remove one symbol from');
    expect(sgPicHtml).toContain('Add one symbol to');
    expect(sgPicHtml).not.toContain('Remove one grid step from');

    const sgDemoQStart = scaledGraphsStudio.indexOf('const demoQuestion = useMemo');
    const sgDemoQEnd = scaledGraphsStudio.indexOf('const demoSteps = useMemo', sgDemoQStart);
    expect(sgDemoQStart).toBeGreaterThan(-1);
    expect(sgDemoQEnd).toBeGreaterThan(sgDemoQStart);
    const sgDemoQBlock = scaledGraphsStudio.slice(sgDemoQStart, sgDemoQEnd);
    const buildQuestionMatches = sgDemoQBlock.match(/buildGraphQuestion\(/g) ?? [];
    expect(buildQuestionMatches).toHaveLength(2);
    expect(sgDemoQBlock).toContain('demoGraphType');

    expect(scaledGraphsStudio).toContain("aria-label={`${cat.label} ${draftGraphType === 'bar' ? 'grid step' : 'symbol'} count`}");

    const sgBannerStart = scaledGraphsStudio.indexOf('{/* Total Banner */}');
    const sgBannerEnd = scaledGraphsStudio.indexOf('{/* DEMO MODE */}', sgBannerStart);
    expect(sgBannerStart).toBeGreaterThan(-1);
    expect(sgBannerEnd).toBeGreaterThan(sgBannerStart);
    const sgBannerBlock = scaledGraphsStudio.slice(sgBannerStart, sgBannerEnd);
    expect(sgBannerBlock).toContain('<SpeakButton');
    expect(sgBannerBlock).toContain("graphType === 'picture'");
    expect(sgBannerBlock).toContain("'grid step'");
    expect(sgBannerBlock).toContain("'grid steps'");
    expect(scaledGraphsStudio).not.toContain('count the highlighted symbols or grid steps');

    // 4. WholeMultiplyStudio: view='area' Explore summary guard
    const wmSummaryStart = wholeMultiplyStudio.indexOf('const exploreSummary =');
    const wmSummaryEnd = wholeMultiplyStudio.indexOf('const exploreOnesRowRevealed =', wmSummaryStart);
    expect(wmSummaryStart).toBeGreaterThan(-1);
    expect(wmSummaryEnd).toBeGreaterThan(wmSummaryStart);
    const wmSummaryBlock = wholeMultiplyStudio.slice(wmSummaryStart, wmSummaryEnd);
    expect(wmSummaryBlock).toContain("view === 'area'");
    expect(wmSummaryBlock).toContain(
      'Area model for ${a} × ${b}. Click any box to reveal or hide its partial product.'
    );
  });
});
