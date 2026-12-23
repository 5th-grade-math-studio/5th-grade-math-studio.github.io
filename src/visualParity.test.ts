/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import { GRADE_LIST } from './data/curriculum.ts';
import { EXIT_TICKET_TOPICS, generateExitTicket, type ExitTicketTopic } from './math/exitTicket.ts';
import curriculum from './data/curriculum.ts?raw';
import launchPage from './pages/LaunchPage.tsx?raw';
import gradeHubPage from './pages/GradeHubPage.tsx?raw';
import schoolApprovalModal from './components/SchoolApprovalModal.tsx?raw';
import exitTicketPage from './pages/ExitTicketPage.tsx?raw';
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
    const standardTags = curriculum.match(/standardTag:\s*'[^']+'/g) ?? [];
    expect(standardTags).toHaveLength(27);
    expect(curriculum).not.toMatch(/\btag:\s*'New'/);
    expect(curriculum).not.toMatch(/\b(?:bg|border|text)-orange-/);
    expect(curriculum).not.toMatch(/\bbg-amber-600\b/);
    const explorePrimary = curriculum.match(/primaryMode:\s*'explore'/g) ?? [];
    expect(explorePrimary).toHaveLength(27);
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

  it('confirms all 21 units and 27 studios across Grades 3–5 are active with zero comingSoon copy', () => {
    expect(curriculum).not.toMatch(/comingSoon/i);
    expect(GRADE_LIST.map((g) => g.grade)).toEqual([3, 4, 5]);

    const unitCounts = GRADE_LIST.map((g) => g.units.length);
    const studioCounts = GRADE_LIST.map((g) => g.units.reduce((sum, u) => sum + u.studios.length, 0));
    expect(unitCounts).toEqual([7, 7, 7]);
    expect(studioCounts).toEqual([8, 7, 12]);
    expect(unitCounts.reduce((a, b) => a + b, 0)).toBe(21);
    expect(studioCounts.reduce((a, b) => a + b, 0)).toBe(27);

    for (const [name, src] of [
      ['LaunchPage.tsx', launchPage],
      ['GradeHubPage.tsx', gradeHubPage],
      ['SchoolApprovalModal.tsx', schoolApprovalModal],
    ] as const) {
      expect(src, `${name} should contain no comingSoon references`).not.toMatch(/coming\s*soon/i);
    }
    expect(schoolApprovalModal).toContain('21 Units / 27 Studios');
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

  it('covers all 24 Exit Ticket topics across Grades 3, 4, and 5', () => {
    const expectedTopics: ExitTicketTopic[] = [
      'g3-mixed',
      'g3-unit-1',
      'g3-unit-2',
      'g3-unit-3',
      'g3-unit-4',
      'g3-unit-5',
      'g3-unit-6',
      'g3-unit-7',
      'g4-mixed',
      'g4-unit-1',
      'g4-unit-2',
      'g4-unit-3',
      'g4-unit-4',
      'g4-unit-5',
      'g4-unit-6',
      'g4-unit-7',
      'mixed',
      'unit-1',
      'unit-2',
      'unit-3',
      'unit-4',
      'unit-5',
      'unit-6',
      'unit-7',
    ];

    expect(EXIT_TICKET_TOPICS).toHaveLength(24);
    expect(EXIT_TICKET_TOPICS.map((t) => t.id)).toEqual(expectedTopics);

    for (const topic of expectedTopics) {
      const qs = generateExitTicket(topic, 3, 202605);
      expect(qs, `${topic} should generate 3 questions`).toHaveLength(3);
      for (const q of qs) {
        expect(q.checkAnswer(q.expectedDisplay).ok, `${topic} (${q.id}) expectedDisplay should pass`).toBe(true);
      }
    }
  });
});
