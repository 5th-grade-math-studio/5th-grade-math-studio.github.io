import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { WorksheetSpec, WorksheetVisual } from '../components/worksheet/types.ts';
import { ProblemVisual, WorksheetPrintLayout } from '../components/worksheet/WorksheetPrintLayout.tsx';
import { buildBoxDivisionWorksheet } from '../units/box-division/worksheet.ts';
import { buildCoordinatePlaneWorksheet } from '../units/coordinate-plane/worksheet.ts';
import { buildDecimalsAddSubWorksheet } from '../units/decimals-add-sub/worksheet.ts';
import { buildDecimalsDivideWorksheet } from '../units/decimals-divide/worksheet.ts';
import { buildDecimalsMultiplyWorksheet } from '../units/decimals-multiply/worksheet.ts';
import { buildDecimalsPlaceValueWorksheet } from '../units/decimals-place-value/worksheet.ts';
import { buildFractionsDivisionWorksheet } from '../units/fractions-division/worksheet.ts';
import { buildFractionsOpsWorksheet } from '../units/fractions-ops/worksheet.ts';
import { buildFractionsUnlikeWorksheet } from '../units/fractions-unlike/worksheet.ts';
import { buildGkCounting10Worksheet } from '../units/gk-counting-10/worksheet.ts';
import { buildGkCompareNumbersWorksheet } from '../units/gk-compare-numbers/worksheet.ts';
import { buildGkFlatShapesWorksheet } from '../units/gk-flat-shapes/worksheet.ts';
import { buildGkAddSubStoriesWorksheet } from '../units/gk-add-sub-stories/worksheet.ts';
import { buildGkMake10Worksheet } from '../units/gk-make-10/worksheet.ts';
import { buildGkTeenNumbersWorksheet } from '../units/gk-teen-numbers/worksheet.ts';
import { buildGkSolidShapesMeasureWorksheet } from '../units/gk-solid-shapes-measure/worksheet.ts';
import { buildG1AddSubDataWorksheet } from '../units/g1-add-sub-data/worksheet.ts';
import { buildG1StoryProblemsWorksheet } from '../units/g1-story-problems/worksheet.ts';
import { buildG1Within20Worksheet } from '../units/g1-within-20/worksheet.ts';
import { buildG1NumbersTo99Worksheet } from '../units/g1-numbers-to-99/worksheet.ts';
import { buildG1AddingWithin100Worksheet } from '../units/g1-adding-within-100/worksheet.ts';
import { buildG1LengthMeasurementWorksheet } from '../units/g1-length-measurement/worksheet.ts';
import { buildG1GeometryTimeWorksheet } from '../units/g1-geometry-time/worksheet.ts';
import { buildG2AddSubDataWorksheet } from '../units/g2-add-sub-data/worksheet.ts';
import { buildG2AddSub100Worksheet } from '../units/g2-add-sub-100/worksheet.ts';
import { buildG2MeasuringLengthWorksheet } from '../units/g2-measuring-length/worksheet.ts';
import { buildG2NumberLineOpsWorksheet } from '../units/g2-number-line-ops/worksheet.ts';
import { buildG2NumbersTo1000Worksheet } from '../units/g2-numbers-to-1000/worksheet.ts';
import { buildG2GeometryTimeMoneyWorksheet } from '../units/g2-geometry-time-money/worksheet.ts';
import { buildG2AddSub1000ArraysWorksheet } from '../units/g2-add-sub-1000-arrays/worksheet.ts';
import { buildG3AddSub1000Worksheet } from '../units/g3-add-sub-1000/worksheet.ts';
import { buildG3AreaMultiplicationWorksheet } from '../units/g3-area-multiplication/worksheet.ts';
import { buildG3EqualGroupsWorksheet } from '../units/g3-equal-groups/worksheet.ts';
import { buildG3FractionsNumberLineWorksheet } from '../units/g3-fractions-number-line/worksheet.ts';
import { buildG3MeasurementTimeWorksheet } from '../units/g3-measurement-time/worksheet.ts';
import { buildG3MultiplicationDivisionWorksheet } from '../units/g3-multiplication-division/worksheet.ts';
import { buildG3ScaledGraphsWorksheet } from '../units/g3-scaled-graphs/worksheet.ts';
import { buildG3ShapesPerimeterWorksheet } from '../units/g3-shapes-perimeter/worksheet.ts';
import { buildG4AnglesShapesWorksheet } from '../units/g4-angles-shapes/worksheet.ts';
import { buildG4ComparisonMeasurementWorksheet } from '../units/g4-comparison-measurement/worksheet.ts';
import { buildG4FactorsMultiplesWorksheet } from '../units/g4-factors-multiples/worksheet.ts';
import { buildG4FractionEquivalenceWorksheet } from '../units/g4-fraction-equivalence/worksheet.ts';
import { buildG4FractionOperationsWorksheet } from '../units/g4-fraction-operations/worksheet.ts';
import { buildG4MultiDigitOpsWorksheet } from '../units/g4-multi-digit-ops/worksheet.ts';
import { buildG4PlaceValueDecimalsWorksheet } from '../units/g4-place-value-decimals/worksheet.ts';
import { buildPowersOfTenWorksheet } from '../units/powers-of-ten/worksheet.ts';
import { buildVolumeWorksheet } from '../units/volume/worksheet.ts';
import { buildWholeMultiplyWorksheet } from '../units/whole-multiply/worksheet.ts';
import type { PdfWorkspaceSpec } from '../services/cloudApi.ts';
import { EXIT_TICKET_TOPICS, generateExitTicket, type ExitTicketTopic } from './exitTicket.ts';
import {
  deriveTopicPdfWorkspace,
  deriveTopicPrintVisual,
  worksheetVisualToPdfWorkspace,
} from './printWorkspace.ts';
import { generateReviewPacket } from './reviewPacket.ts';

function assertPdfWorkspaceBounds(ws: PdfWorkspaceSpec): void {
  switch (ws.kind) {
    case 'box-division':
      expect(ws.dividend).toBeGreaterThanOrEqual(0);
      expect(ws.dividend).toBeLessThanOrEqual(9999999);
      expect(ws.divisor).toBeGreaterThan(0);
      expect(ws.divisor).toBeLessThanOrEqual(99999);
      expect(ws.digits).toBeGreaterThanOrEqual(1);
      expect(ws.digits).toBeLessThanOrEqual(8);
      break;
    case 'decimals-divide':
      expect(ws.dividendStr.length).toBeGreaterThan(0);
      expect(ws.dividendStr.length).toBeLessThanOrEqual(24);
      expect(ws.divisor).toBeGreaterThan(0);
      expect(ws.digits).toBeGreaterThanOrEqual(1);
      expect(ws.digits).toBeLessThanOrEqual(8);
      break;
    case 'decimals-add-sub':
      expect(ws.columns.length).toBeGreaterThanOrEqual(1);
      expect(ws.columns.length).toBeLessThanOrEqual(12);
      break;
    case 'area-model':
      expect(ws.factorA).toBeGreaterThan(0);
      expect(ws.factorA).toBeLessThanOrEqual(100000);
      expect(ws.factorB).toBeGreaterThan(0);
      expect(ws.factorB).toBeLessThanOrEqual(100000);
      break;
    case 'coordinate-plane':
      if (ws.maxAxis !== undefined) {
        expect(ws.maxAxis).toBeGreaterThanOrEqual(4);
        expect(ws.maxAxis).toBeLessThanOrEqual(20);
      }
      if (ws.points) {
        expect(ws.points.length).toBeLessThanOrEqual(16);
        for (const pt of ws.points) {
          expect(pt.x).toBeGreaterThanOrEqual(0);
          expect(pt.x).toBeLessThanOrEqual(20);
          expect(pt.y).toBeGreaterThanOrEqual(0);
          expect(pt.y).toBeLessThanOrEqual(20);
        }
      }
      break;
    case 'number-line':
      expect(ws.stepDenom).toBeGreaterThanOrEqual(1);
      expect(ws.stepDenom).toBeLessThanOrEqual(24);
      if (ws.tickLabels) expect(ws.tickLabels.length).toBeLessThanOrEqual(32);
      if (ws.highlightTicks) expect(ws.highlightTicks.length).toBeLessThanOrEqual(16);
      break;
    case 'fraction-bars':
      expect(ws.bars.length).toBeGreaterThanOrEqual(1);
      expect(ws.bars.length).toBeLessThanOrEqual(6);
      for (const b of ws.bars) {
        expect(b.total).toBeGreaterThanOrEqual(1);
        expect(b.total).toBeLessThanOrEqual(24);
        expect(b.shaded).toBeGreaterThanOrEqual(0);
        expect(b.shaded).toBeLessThanOrEqual(24);
      }
      break;
    case 'tape-diagram':
      expect(ws.parts).toBeGreaterThanOrEqual(1);
      expect(ws.parts).toBeLessThanOrEqual(16);
      break;
    case 'hundredths-grid':
      if (ws.shadedA !== undefined) {
        expect(ws.shadedA).toBeGreaterThanOrEqual(0);
        expect(ws.shadedA).toBeLessThanOrEqual(100);
      }
      if (ws.shadedB !== undefined) {
        expect(ws.shadedB).toBeGreaterThanOrEqual(0);
        expect(ws.shadedB).toBeLessThanOrEqual(100);
      }
      break;
    case 'place-value-table':
      expect(ws.columns.length).toBeGreaterThanOrEqual(1);
      expect(ws.columns.length).toBeLessThanOrEqual(12);
      break;
    case 'unit-grid':
      expect(ws.cols).toBeGreaterThanOrEqual(1);
      expect(ws.cols).toBeLessThanOrEqual(20);
      expect(ws.rows).toBeGreaterThanOrEqual(1);
      expect(ws.rows).toBeLessThanOrEqual(20);
      break;
    case 'shape-diagram':
      if (ws.sides) expect(ws.sides.length).toBeLessThanOrEqual(12);
      if (ws.gridCols !== undefined) expect(ws.gridCols).toBeLessThanOrEqual(20);
      if (ws.gridRows !== undefined) expect(ws.gridRows).toBeLessThanOrEqual(20);
      break;
    case 'protractor':
      if (ws.angleDeg !== undefined) {
        expect(ws.angleDeg).toBeGreaterThanOrEqual(0);
        expect(ws.angleDeg).toBeLessThanOrEqual(360);
      }
      break;
    case 'angle-diagram':
      expect(ws.totalDeg).toBeGreaterThan(0);
      expect(ws.totalDeg).toBeLessThanOrEqual(360);
      expect(ws.knownDeg).toBeGreaterThanOrEqual(0);
      expect(ws.knownDeg).toBeLessThanOrEqual(360);
      break;
    case 'clock':
      expect(ws.hour).toBeGreaterThanOrEqual(1);
      expect(ws.hour).toBeLessThanOrEqual(12);
      expect(ws.minute).toBeGreaterThanOrEqual(0);
      expect(ws.minute).toBeLessThanOrEqual(59);
      break;
    case 'ruler':
      if (ws.maxInches !== undefined) {
        expect(ws.maxInches).toBeGreaterThanOrEqual(1);
        expect(ws.maxInches).toBeLessThanOrEqual(12);
      }
      break;
    case 'line-plot':
      expect(ws.labels.length).toBeGreaterThanOrEqual(1);
      expect(ws.labels.length).toBeLessThanOrEqual(24);
      break;
    case 'beaker':
      expect(ws.capacityMl).toBeGreaterThan(0);
      expect(ws.capacityMl).toBeLessThanOrEqual(100000);
      expect(ws.fillMl).toBeGreaterThanOrEqual(0);
      expect(ws.fillMl).toBeLessThanOrEqual(100000);
      break;
    case 'scale':
      expect(ws.maxKg).toBeGreaterThan(0);
      expect(ws.maxKg).toBeLessThanOrEqual(100000);
      expect(ws.massKg).toBeGreaterThanOrEqual(0);
      expect(ws.massKg).toBeLessThanOrEqual(100000);
      break;
    case 'volume-prism':
      if (ws.length !== undefined) expect(ws.length).toBeGreaterThan(0);
      if (ws.width !== undefined) expect(ws.width).toBeGreaterThan(0);
      if (ws.height !== undefined) expect(ws.height).toBeGreaterThan(0);
      break;
    case 'conversion-table':
      expect(ws.rows.length).toBeGreaterThanOrEqual(1);
      expect(ws.rows.length).toBeLessThanOrEqual(8);
      break;
    case 'multiples-strip':
      expect(ws.numbers.length).toBeGreaterThanOrEqual(1);
      expect(ws.numbers.length).toBeLessThanOrEqual(4);
      break;
    case 'scaled-graph':
      expect(ws.categories.length).toBeGreaterThanOrEqual(1);
      expect(ws.categories.length).toBeLessThanOrEqual(8);
      break;
    case 'ten-frame':
      expect([5, 10, 20]).toContain(ws.frameSize);
      expect(ws.filledA).toBeGreaterThanOrEqual(0);
      expect(ws.filledA).toBeLessThanOrEqual(20);
      if (ws.filledB !== undefined) {
        expect(ws.filledB).toBeGreaterThanOrEqual(0);
        expect(ws.filledB).toBeLessThanOrEqual(20);
      }
      break;
    case 'number-bond':
      if (ws.whole !== undefined && ws.whole !== null) {
        expect(ws.whole).toBeGreaterThanOrEqual(0);
        expect(ws.whole).toBeLessThanOrEqual(1000);
      }
      if (ws.partA !== undefined && ws.partA !== null) {
        expect(ws.partA).toBeGreaterThanOrEqual(0);
        expect(ws.partA).toBeLessThanOrEqual(1000);
      }
      if (ws.partB !== undefined && ws.partB !== null) {
        expect(ws.partB).toBeGreaterThanOrEqual(0);
        expect(ws.partB).toBeLessThanOrEqual(1000);
      }
      break;
    case 'base-ten-chart':
      if (ws.hundreds !== undefined) {
        expect(ws.hundreds).toBeGreaterThanOrEqual(0);
        expect(ws.hundreds).toBeLessThanOrEqual(9);
      }
      if (ws.tens !== undefined) {
        expect(ws.tens).toBeGreaterThanOrEqual(0);
        expect(ws.tens).toBeLessThanOrEqual(20);
      }
      if (ws.ones !== undefined) {
        expect(ws.ones).toBeGreaterThanOrEqual(0);
        expect(ws.ones).toBeLessThanOrEqual(20);
      }
      break;
    case 'open-number-line':
      expect(ws.min).toBeGreaterThanOrEqual(-100);
      expect(ws.min).toBeLessThanOrEqual(1000);
      expect(ws.max).toBeGreaterThanOrEqual(-100);
      expect(ws.max).toBeLessThanOrEqual(1000);
      if (ws.jumps) expect(ws.jumps.length).toBeLessThanOrEqual(12);
      break;
    case 'coin-tray':
      expect(ws.coins.length).toBeGreaterThanOrEqual(1);
      expect(ws.coins.length).toBeLessThanOrEqual(20);
      break;
    case 'clock-face':
      expect(ws.hour).toBeGreaterThanOrEqual(1);
      expect(ws.hour).toBeLessThanOrEqual(12);
      expect(ws.minute).toBeGreaterThanOrEqual(0);
      expect(ws.minute).toBeLessThanOrEqual(59);
      break;
    case 'ruler-measure':
      expect(['cm', 'in']).toContain(ws.unit);
      expect(ws.maxUnits).toBeGreaterThanOrEqual(1);
      expect(ws.maxUnits).toBeLessThanOrEqual(30);
      if (ws.startUnit !== undefined) {
        expect(ws.startUnit).toBeGreaterThanOrEqual(0);
        expect(ws.startUnit).toBeLessThanOrEqual(29);
      }
      if (ws.objectUnits !== undefined) {
        expect(ws.objectUnits).toBeGreaterThanOrEqual(0);
        expect(ws.objectUnits).toBeLessThanOrEqual(30);
      }
      if (ws.objectLabel !== undefined) {
        expect(ws.objectLabel.length).toBeLessThanOrEqual(32);
      }
      break;
    case 'k2-compare':
      expect(['ten-frames', 'number-line', 'balance-eq', 'length-order', 'weight-capacity']).toContain(
        ws.variant
      );
      if (ws.labelA !== undefined) expect(ws.labelA.length).toBeLessThanOrEqual(32);
      if (ws.labelB !== undefined) expect(ws.labelB.length).toBeLessThanOrEqual(32);
      if (ws.valueA !== undefined) {
        expect(ws.valueA).toBeGreaterThanOrEqual(0);
        expect(ws.valueA).toBeLessThanOrEqual(1000);
      }
      if (ws.valueB !== undefined) {
        expect(ws.valueB).toBeGreaterThanOrEqual(0);
        expect(ws.valueB).toBeLessThanOrEqual(1000);
      }
      if (ws.items !== undefined) {
        expect(ws.items.length).toBeLessThanOrEqual(5);
        for (const item of ws.items) {
          expect(item.label.length).toBeGreaterThanOrEqual(1);
          expect(item.label.length).toBeLessThanOrEqual(24);
          expect(item.units).toBeGreaterThanOrEqual(0);
          expect(item.units).toBeLessThanOrEqual(100);
        }
      }
      if (ws.unitLabel !== undefined) expect(ws.unitLabel.length).toBeLessThanOrEqual(24);
      break;
    case 'k2-shape-diagram':
      expect(['flat-shape', 'solid-shape', 'position', 'shape-puzzle', 'equal-shares']).toContain(
        ws.variant
      );
      if (ws.rotationDeg !== undefined) {
        expect(ws.rotationDeg).toBeGreaterThanOrEqual(0);
        expect(ws.rotationDeg).toBeLessThanOrEqual(360);
      }
      if (ws.shares !== undefined) {
        expect([2, 3, 4]).toContain(ws.shares);
      }
      if (ws.subjectLabel !== undefined) expect(ws.subjectLabel.length).toBeLessThanOrEqual(32);
      if (ws.anchorLabel !== undefined) expect(ws.anchorLabel.length).toBeLessThanOrEqual(32);
      if (ws.targetName !== undefined) expect(ws.targetName.length).toBeLessThanOrEqual(32);
      if (ws.pieceName !== undefined) expect(ws.pieceName.length).toBeLessThanOrEqual(32);
      break;
  }
}

function assertVisualDoesNotLeakAnswer(
  html: string,
  visual: WorksheetVisual,
  prompt: string,
  expectedDisplay: string,
  contextLabel: string
): void {
  if (prompt.includes(expectedDisplay)) return;
  if (visual.kind === 'ruler-measure') {
    expect(html).toContain(`Length: ? ${visual.unit}`);
    expect(html).not.toMatch(/Length:\s*\d+/);
    expect(html).not.toContain(`(${expectedDisplay} ${visual.unit})`);
  } else if (
    (visual.kind === 'g3-measurement-time' && visual.variant === 'line-plot') ||
    (visual.kind === 'k2-compare' && visual.variant === 'number-line')
  ) {
    const textOnly = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    expect(textOnly).not.toContain(`Answer: ${expectedDisplay}`);
    expect(textOnly).not.toContain(`Total: ${expectedDisplay}`);
  } else {
    expect(html, `${contextLabel} leaked >${expectedDisplay}< for "${prompt}"`).not.toContain(
      `>${expectedDisplay}<`
    );
  }
}

describe('printWorkspace mapper across all 48 ExitTicketTopic topics & 34 WorksheetVisual kinds', () => {
  it('deterministically derives non-spoiling print visuals and PdfWorkspaceSpec across all 48 ExitTicketTopics', () => {
    const seeds = [202605, 1, 42, 777];

    for (const meta of EXIT_TICKET_TOPICS) {
      for (const seed of seeds) {
        const questions = generateExitTicket(meta.id, 6, seed);
        for (const q of questions) {
          const visual1 = deriveTopicPrintVisual(meta.id, q.prompt, q.standard);
          const visual2 = deriveTopicPrintVisual(meta.id, q.prompt, q.standard);
          expect(visual1).toEqual(visual2);

          const ws1 = deriveTopicPdfWorkspace(meta.id, q.prompt, q.standard);
          const ws2 = deriveTopicPdfWorkspace(meta.id, q.prompt, q.standard);
          expect(ws1).toEqual(ws2);

          if (/Which quadrilateral|Which (?:flat |3D solid )?shape/i.test(q.prompt)) {
            expect(visual1, `Geometry MCQ should not render a polygon: ${q.prompt}`).toBeUndefined();
            expect(ws1, `Geometry MCQ should not emit a polygon workspace: ${q.prompt}`).toBeUndefined();
            continue;
          }

          expect(visual1, `${meta.id} (${q.standard}) missing visual for: ${q.prompt}`).toBeDefined();
          expect(ws1, `${meta.id} (${q.standard}) missing PdfWorkspaceSpec for: ${q.prompt}`).toBeDefined();
          assertPdfWorkspaceBounds(ws1!);

          const html = renderToStaticMarkup(createElement(ProblemVisual, { visual: visual1! }));
          expect(html).not.toMatch(/\sstyle\s*=/i);
          assertVisualDoesNotLeakAnswer(html, visual1!, q.prompt, q.expectedDisplay, meta.id);
        }
      }
    }
  });

  it('covers ReviewPacket problems across Kindergarten and Grades 1, 2, 3, 4, and 5 with zero answer leaks', () => {
    const configs: Array<{ grade: 0 | 1 | 2 | 3 | 4 | 5; units: ('unit-1' | 'unit-2' | 'unit-3' | 'unit-4' | 'unit-5' | 'unit-6' | 'unit-7')[] }> = [
      { grade: 0, units: ['unit-1', 'unit-4', 'unit-5', 'unit-7'] },
      { grade: 1, units: ['unit-1', 'unit-4', 'unit-5', 'unit-7'] },
      { grade: 2, units: ['unit-1', 'unit-4', 'unit-5', 'unit-7'] },
      { grade: 3, units: ['unit-1', 'unit-4', 'unit-5', 'unit-7'] },
      { grade: 4, units: ['unit-1', 'unit-4', 'unit-5', 'unit-7'] },
      { grade: 5, units: ['unit-1', 'unit-4', 'unit-5', 'unit-7'] },
    ];

    for (const cfg of configs) {
      const packet = generateReviewPacket({
        grade: cfg.grade,
        units: cfg.units,
        count: 8,
        seed: 9001,
      });
      for (const p of packet.problems) {
        const topic = (
          cfg.grade === 5 ? p.unitId : cfg.grade === 0 ? `gk-${p.unitId}` : `g${cfg.grade}-${p.unitId}`
        ) as ExitTicketTopic;
        const visual = deriveTopicPrintVisual(topic, p.prompt, p.standard);
        const ws = deriveTopicPdfWorkspace(topic, p.prompt, p.standard);
        if (!/Which quadrilateral|Which (?:flat |3D solid )?shape/i.test(p.prompt)) {
          expect(visual).toBeDefined();
          expect(ws).toBeDefined();
          assertPdfWorkspaceBounds(ws!);
          const html = renderToStaticMarkup(createElement(ProblemVisual, { visual: visual! }));
          assertVisualDoesNotLeakAnswer(html, visual!, p.prompt, p.expectedDisplay, topic);
        }
      }
    }
  });

  it('enforces critical anti-spoiler invariants (§4.1 & §4.2)', () => {
    // 1. coordinate-plane variant === 'plot' MUST strip points
    const plotVisual: WorksheetVisual = {
      kind: 'coordinate-plane',
      variant: 'plot',
      points: [{ x: 6, y: 2, label: 'Q' }],
    };
    expect(worksheetVisualToPdfWorkspace(plotVisual)).toEqual({
      kind: 'coordinate-plane',
      maxAxis: 10,
      connectPolygon: false,
      points: [],
    });

    // read & missing-vertex keep points (and connectPolygon for missing-vertex)
    const mvVisual: WorksheetVisual = {
      kind: 'coordinate-plane',
      variant: 'missing-vertex',
      points: [
        { x: 2, y: 2, label: 'A' },
        { x: 7, y: 2, label: 'B' },
        { x: 7, y: 6, label: 'C' },
      ],
      connectPolygon: true,
    };
    expect(worksheetVisualToPdfWorkspace(mvVisual)).toEqual({
      kind: 'coordinate-plane',
      maxAxis: 10,
      connectPolygon: true,
      points: [
        { x: 2, y: 2, label: 'A' },
        { x: 7, y: 2, label: 'B' },
        { x: 7, y: 6, label: 'C' },
      ],
    });

    // 2. g3-unit-7 MCQ never leaks single polygon
    expect(
      deriveTopicPrintVisual(
        'g3-unit-7',
        'Which quadrilateral ALWAYS has 4 equal sides AND 4 right angles?',
        '3.G.A.1'
      )
    ).toBeUndefined();
    expect(
      deriveTopicPdfWorkspace(
        'g3-unit-7',
        'Which quadrilateral ALWAYS has 4 equal sides AND 4 right angles?',
        '3.G.A.1'
      )
    ).toBeUndefined();

    // 3. g3-unit-5 number line always sets hidePointLabel: true and never prints expectedDisplay
    const g3u5Vis = deriveTopicPrintVisual(
      'g3-unit-5',
      'A number line from 0 to 2 is split into 4 equal parts per whole. Starting at 0, you make 5 jumps of 1/4. What fraction do you land on?',
      '3.NF.A.2'
    );
    expect(g3u5Vis).toEqual({
      kind: 'g3-fractions-number-line',
      variant: 'number-line',
      numA: 5,
      denA: 4,
      maxWhole: 2,
      hidePointLabel: true,
    });
    const g3u5Ws = deriveTopicPdfWorkspace(
      'g3-unit-5',
      'A number line from 0 to 2 is split into 4 equal parts per whole. Starting at 0, you make 5 jumps of 1/4. What fraction do you land on?',
      '3.NF.A.2'
    );
    expect(g3u5Ws).toEqual({
      kind: 'number-line',
      min: 0,
      max: 2,
      stepDenom: 4,
      highlightTicks: [5 / 4],
    });

    // 4. unit-7 (5.G.A.1) plots ONLY starting coordinate, never target; 5.OA.B.3 > 10 scales maxAxis or strips points
    const u7Move = deriveTopicPrintVisual(
      'unit-7',
      'Start at (2, 3) on a coordinate grid. Move 4 units right along the x-axis and 5 units up along the y-axis. What ordered pair (x, y) do you land on?',
      '5.G.A.1'
    );
    expect(u7Move).toEqual({
      kind: 'coordinate-plane',
      variant: 'read',
      points: [{ x: 2, y: 3, label: 'Start' }],
    });

    const u7Origin = deriveTopicPrintVisual(
      'unit-7',
      'Starting from the origin (0, 0), a point is 6 units right along the x-axis and 3 units up along the y-axis. Write its ordered pair (x, y).',
      '5.G.A.1'
    );
    expect(u7Origin).toEqual({
      kind: 'coordinate-plane',
      variant: 'read',
      points: [{ x: 0, y: 0, label: 'Start' }],
    });

    const patternOver10Prompt =
      'Find the next ordered pair in the pattern (x: Start 1, +2; y: Start 2, +4): (1, 2), (3, 6), (5, 10), (7, 14), ___';
    const patternPrint = deriveTopicPrintVisual('unit-7', patternOver10Prompt, '5.OA.B.3');
    expect(patternPrint).toEqual({
      kind: 'coordinate-plane',
      variant: 'plot',
      points: [],
    });
    const patternPdf = deriveTopicPdfWorkspace('unit-7', patternOver10Prompt, '5.OA.B.3');
    expect(patternPdf).toEqual({
      kind: 'coordinate-plane',
      maxAxis: 16,
      connectPolygon: false,
      points: [
        { x: 1, y: 2 },
        { x: 3, y: 6 },
        { x: 5, y: 10 },
        { x: 7, y: 14 },
      ],
    });

    // 5. g4-unit-7 360° circle turns emit circle-turn (not 180° protractor)
    const circleTurnPrompt = 'An angle turns through 3/4 of a full circle (360°). How many degrees is that?';
    const circleVis = deriveTopicPrintVisual('g4-unit-7', circleTurnPrompt, '4.MD.C.5');
    expect(circleVis).toEqual({
      kind: 'g4-angles-shapes',
      variant: 'circle-turn',
      angleA: 360,
      turnNum: 3,
      turnDen: 4,
    });
    const circleWs = deriveTopicPdfWorkspace('g4-unit-7', circleTurnPrompt, '4.MD.C.5');
    expect(circleWs).toEqual({
      kind: 'protractor',
      angleDeg: 360,
      showRay: false,
    });
  });

  it('maps all 48 WorksheetVisual builders to valid PdfWorkspaceSpec objects', () => {
    const builders = [
      buildBoxDivisionWorksheet,
      buildWholeMultiplyWorksheet,
      buildVolumeWorksheet,
      buildFractionsDivisionWorksheet,
      buildFractionsOpsWorksheet,
      buildFractionsUnlikeWorksheet,
      buildDecimalsPlaceValueWorksheet,
      buildDecimalsAddSubWorksheet,
      buildPowersOfTenWorksheet,
      buildDecimalsMultiplyWorksheet,
      buildDecimalsDivideWorksheet,
      buildCoordinatePlaneWorksheet,
      buildGkCounting10Worksheet,
      buildGkCompareNumbersWorksheet,
      buildGkFlatShapesWorksheet,
      buildGkAddSubStoriesWorksheet,
      buildGkMake10Worksheet,
      buildGkTeenNumbersWorksheet,
      buildGkSolidShapesMeasureWorksheet,
      buildG1AddSubDataWorksheet,
      buildG1StoryProblemsWorksheet,
      buildG1Within20Worksheet,
      buildG1NumbersTo99Worksheet,
      buildG1AddingWithin100Worksheet,
      buildG1LengthMeasurementWorksheet,
      buildG1GeometryTimeWorksheet,
      buildG2AddSubDataWorksheet,
      buildG2AddSub100Worksheet,
      buildG2MeasuringLengthWorksheet,
      buildG2NumberLineOpsWorksheet,
      buildG2NumbersTo1000Worksheet,
      buildG2GeometryTimeMoneyWorksheet,
      buildG2AddSub1000ArraysWorksheet,
      buildG3EqualGroupsWorksheet,
      buildG3ScaledGraphsWorksheet,
      buildG3AreaMultiplicationWorksheet,
      buildG3AddSub1000Worksheet,
      buildG3MultiplicationDivisionWorksheet,
      buildG3FractionsNumberLineWorksheet,
      buildG3MeasurementTimeWorksheet,
      buildG3ShapesPerimeterWorksheet,
      buildG4FactorsMultiplesWorksheet,
      buildG4FractionEquivalenceWorksheet,
      buildG4FractionOperationsWorksheet,
      buildG4PlaceValueDecimalsWorksheet,
      buildG4ComparisonMeasurementWorksheet,
      buildG4MultiDigitOpsWorksheet,
      buildG4AnglesShapesWorksheet,
    ];

    const seenKinds = new Set<string>();
    for (const build of builders) {
      const spec = build();
      for (const p of spec.problems) {
        seenKinds.add(p.visual.kind);
        const ws = worksheetVisualToPdfWorkspace(p.visual);
        expect(ws, `Missing PdfWorkspaceSpec for ${p.visual.kind}`).toBeDefined();
        assertPdfWorkspaceBounds(ws!);

        if (p.visual.kind === 'coordinate-plane' && p.visual.variant === 'plot') {
          expect(ws?.kind).toBe('coordinate-plane');
          if (ws?.kind === 'coordinate-plane') {
            expect(ws.points).toEqual([]);
          }
        }
      }
    }
    expect(seenKinds.size).toBe(35);
  });

  it('renders Studio Print Visual Upgrades (R1-P1-1..5 & R1-P2-1) without inline styles', () => {
    // R1-P1-1: PrintCoordinatePlane h-36 w-36, x/y labels, 0..10 ticks
    const coordHtml = renderToStaticMarkup(
      createElement(ProblemVisual, {
        visual: { kind: 'coordinate-plane', variant: 'plot', points: [{ x: 4, y: 7, label: 'P' }] },
      })
    );
    expect(coordHtml).toContain('h-36 w-36');
    expect(coordHtml).toContain('>x<');
    expect(coordHtml).toContain('>y<');
    expect(coordHtml).toContain('>9<');
    expect(coordHtml).toContain('<polygon');

    // R1-P1-2: PrintG4AnglesShapes protractor h-28 + 10° labels
    const protHtml = renderToStaticMarkup(
      createElement(ProblemVisual, {
        visual: { kind: 'g4-angles-shapes', variant: 'protractor', angleA: 135 },
      })
    );
    expect(protHtml).toContain('h-28');
    expect(protHtml).toContain('>10<');
    expect(protHtml).toContain('>170<');

    // R1-P1-3: PrintG4FactorsMultiples SVG grid lines
    const factorHtml = renderToStaticMarkup(
      createElement(ProblemVisual, {
        visual: { kind: 'g4-factors-multiples', variant: 'factors', number: 24 },
      })
    );
    expect(factorHtml).toContain('Factor pairs (rows × cols):');
    expect(factorHtml).toContain('Factor pairs sketch grid');
    expect(factorHtml).toContain('<line');

    // R1-P1-4: 11-tick benchmark number lines on decimals-place-value round & g4-place-value-decimals round-whole
    const decRoundHtml = renderToStaticMarkup(
      createElement(ProblemVisual, {
        visual: {
          kind: 'decimals-place-value',
          variant: 'round',
          a: '4.67',
          lower: '4.6',
          mid: '4.65',
          upper: '4.7',
        },
      })
    );
    expect((decRoundHtml.match(/<line\b/g) ?? []).length).toBe(12); // 1 axis + 11 ticks

    const g4RoundHtml = renderToStaticMarkup(
      createElement(ProblemVisual, {
        visual: {
          kind: 'g4-place-value-decimals',
          variant: 'round-whole',
          value: '47,682',
          roundTo: 1000,
          lower: '47,000',
          mid: '47,500',
          upper: '48,000',
        },
      })
    );
    expect((g4RoundHtml.match(/<line\b/g) ?? []).length).toBe(12);

    // R1-P1-5: Tape diagram totalVal bracket when baseVal is undefined
    const tapeHtml = renderToStaticMarkup(
      createElement(ProblemVisual, {
        visual: { kind: 'g4-comparison-measurement', variant: 'tape-diagram', times: 4, totalVal: 36 },
      })
    );
    expect(tapeHtml).toContain('Total = 36');
    const g4CmpSheet = buildG4ComparisonMeasurementWorksheet();
    const g4CmpMarkup = renderToStaticMarkup(createElement(WorksheetPrintLayout, { spec: g4CmpSheet }));
    expect(g4CmpMarkup).toContain('Total = ');

    // R1-P2-1: PrintFractionsUnlike common-denominator dashed strip
    const unlikeHtml = renderToStaticMarkup(
      createElement(ProblemVisual, {
        visual: { kind: 'fractions-unlike', op: 'add', w1: 0, n1: 1, d1: 2, w2: 0, n2: 1, d2: 3 },
      })
    );
    expect(unlikeHtml).toContain('Common-denominator model (LCD =');
    expect(unlikeHtml).toContain('stroke-dasharray="3 2"');

    // Zero inline styles across all rendered visuals
    for (const html of [coordHtml, protHtml, factorHtml, decRoundHtml, g4RoundHtml, tapeHtml, unlikeHtml, g4CmpMarkup]) {
      expect(html).not.toMatch(/\sstyle\s*=/i);
    }
  });

  it('handles Cloud PDF / regression fixes: missing-total angle-diagram, dual beaker/scale + L/g units, symmetry polygon sides, and decimals-divide box digits', () => {
    // 1. angle-diagram missing-total vs known-total
    const missingTotalVis: WorksheetVisual = {
      kind: 'g4-angles-shapes',
      variant: 'angle-sum',
      angleA: 35,
      angleB: 55,
    };
    expect(worksheetVisualToPdfWorkspace(missingTotalVis)).toEqual({
      kind: 'angle-diagram',
      totalDeg: 90,
      knownDeg: 35,
      angleBDeg: 55,
      unknown: 'total',
    });

    const knownTotalVis: WorksheetVisual = {
      kind: 'g4-angles-shapes',
      variant: 'angle-sum',
      angleA: 40,
      totalAngle: 180,
    };
    expect(worksheetVisualToPdfWorkspace(knownTotalVis)).toEqual({
      kind: 'angle-diagram',
      totalDeg: 180,
      knownDeg: 40,
      unknown: 'part',
    });

    expect(
      deriveTopicPdfWorkspace(
        'g4-unit-7',
        'Two adjacent angles measure 30° and 45°. Find the missing total angle.',
        '4.MD.C.7'
      )
    ).toEqual({
      kind: 'angle-diagram',
      totalDeg: 75,
      knownDeg: 30,
      angleBDeg: 45,
      unknown: 'total',
    });

    // 2. dual beaker & scale with L and g units
    const dualBeakerVis: WorksheetVisual = {
      kind: 'g3-measurement-time',
      variant: 'beaker',
      measureValue: 3,
      secondValue: 7,
      measureMax: 10,
      unit: 'L',
    };
    expect(worksheetVisualToPdfWorkspace(dualBeakerVis)).toEqual({
      kind: 'beaker',
      capacityMl: 10,
      fillMl: 3,
      secondFillMl: 7,
      unit: 'L',
      hideLabel: true,
    });

    const dualScaleVis: WorksheetVisual = {
      kind: 'g3-measurement-time',
      variant: 'scale',
      measureValue: 250,
      secondValue: 650,
      measureMax: 1000,
      unit: 'g',
    };
    expect(worksheetVisualToPdfWorkspace(dualScaleVis)).toEqual({
      kind: 'scale',
      maxKg: 1000,
      massKg: 250,
      secondMassKg: 650,
      unit: 'g',
      hideLabel: true,
    });

    expect(
      deriveTopicPdfWorkspace('g3-unit-6', 'Read the beaker filled to 4 L.', '3.MD.A.2')
    ).toEqual({
      kind: 'beaker',
      capacityMl: 10,
      fillMl: 4,
      unit: 'L',
      hideLabel: true,
    });
    expect(
      deriveTopicPdfWorkspace('g3-unit-6', 'Read the scale showing 350 g.', '3.MD.A.2')
    ).toEqual({
      kind: 'scale',
      maxKg: 1000,
      massKg: 350,
      unit: 'g',
      hideLabel: true,
    });

    // 3. shape-symmetry true polygon sides (3 for triangles, 6 for hexagons)
    const triSymVis: WorksheetVisual = {
      kind: 'g4-angles-shapes',
      variant: 'shape-symmetry',
      angleA: 0,
      shapeId: 'equilateral-triangle',
    };
    expect(worksheetVisualToPdfWorkspace(triSymVis)).toEqual({
      kind: 'shape-diagram',
      shapeType: 'symmetry',
      sides: [1, 1, 1],
      shapeLabel: 'Equilateral Triangle',
    });

    const hexSymWs = deriveTopicPdfWorkspace(
      'g4-unit-7',
      'How many lines of symmetry does a Regular Hexagon have?',
      '4.G.A.3'
    );
    expect(hexSymWs).toEqual({
      kind: 'shape-diagram',
      shapeType: 'symmetry',
      sides: [1, 1, 1, 1, 1, 1],
      shapeLabel: 'Regular Hexagon',
    });

    // 4. decimals-divide preserves shifted/annexed box digits
    const decDivVis: WorksheetVisual = {
      kind: 'decimals-divide',
      dividend: '0.35',
      divisor: '25',
      boxes: [
        { label: 'T', digit: '3', decimalAfter: false },
        { label: 'O', digit: '5', decimalAfter: true },
        { label: 't', digit: '0', decimalAfter: false },
      ],
      shiftHint: 'Multiply both by 100: 35 ÷ 25',
    };
    const decDivWs = worksheetVisualToPdfWorkspace(decDivVis);
    expect(decDivWs).toEqual({
      kind: 'decimals-divide',
      dividendStr: '35.0',
      divisor: 25,
      digits: 3,
      decimalAfterBoxIndex: 1,
      shiftHint: 'Multiply both by 100: 35 ÷ 25',
    });
  });

  it('maps and renders all 7 K-2 print visuals and PdfWorkspaceSpec variants without inline styles or answer leaks', () => {
    const k2Cases: Array<{
      visual: WorksheetVisual;
      mustContain: string[];
      mustNotContain: string[];
    }> = [
      {
        visual: { kind: 'ten-frame', frameSize: 10, filledA: 6, filledB: 3, hideCount: true },
        mustContain: ['Total: ?'],
        mustNotContain: ['Total: 9'],
      },
      {
        visual: { kind: 'number-bond', whole: 10, partA: 4, partB: 6, unknown: 'partB' },
        mustContain: ['>10<', '>4<', '>?<', 'stroke-dasharray="3 2"'],
        mustNotContain: ['>6<'],
      },
      {
        visual: { kind: 'base-ten-chart', hundreds: 1, tens: 3, ones: 7, showValueBoxes: true, hideTotal: true },
        mustContain: ['Hundreds', 'Tens', 'Ones', 'Total: ?'],
        mustNotContain: ['137'],
      },
      {
        visual: { kind: 'open-number-line', min: 0, max: 100, start: 24, jumps: [10, 10, 3], hideEnd: true },
        mustContain: ['+10', '+3', '>?<', 'Landing:'],
        mustNotContain: ['>47<'],
      },
      {
        visual: { kind: 'coin-tray', coins: ['quarter', 'dime', 'nickel', 'penny'], hideTotal: true },
        mustContain: ['25¢', '10¢', '5¢', '1¢', 'Total: ?¢'],
        mustNotContain: ['41¢'],
      },
      {
        visual: { kind: 'clock-face', hour: 4, minute: 35, precision: '5-min', hideDigital: true },
        mustContain: ['?:??', '12'],
        mustNotContain: ['4:35'],
      },
      {
        visual: { kind: 'ruler-measure', unit: 'cm', maxUnits: 12, objectUnits: 7, objectLabel: 'Crayon', hideMeasurement: true },
        mustContain: ['Crayon: ?', 'Length: ? cm'],
        mustNotContain: ['7 cm'],
      },
    ];

    for (const tc of k2Cases) {
      const ws = worksheetVisualToPdfWorkspace(tc.visual);
      expect(ws).toBeDefined();
      assertPdfWorkspaceBounds(ws!);
      expect(ws!.kind).toBe(tc.visual.kind);

      const html = renderToStaticMarkup(createElement(ProblemVisual, { visual: tc.visual }));
      expect(html).not.toMatch(/\sstyle\s*=/i);
      for (const s of tc.mustContain) {
        expect(html, `${tc.visual.kind} missing ${s}`).toContain(s);
      }
      for (const s of tc.mustNotContain) {
        expect(html, `${tc.visual.kind} leaked ${s}`).not.toContain(s);
      }
    }

    // Empty coin-tray returns undefined PdfWorkspaceSpec to respect schema min(1)
    expect(worksheetVisualToPdfWorkspace({ kind: 'coin-tray', coins: [] })).toBeUndefined();

    // Full WorksheetPrintLayout render with K-2 visuals keeps Page 1 clean and puts answers on Page 2
    const k2Sheet: WorksheetSpec = {
      title: 'Kindergarten & Grade 1 Practice',
      subtitle: 'Grade 1 · Unit 2 · 1.OA.C.6',
      directions: 'Use the models to solve.',
      columns: 2,
      problems: [
        {
          id: 1,
          prompt: 'How many counters in all?',
          answer: '9',
          stepsSummary: '6 + 3 = 9',
          visual: { kind: 'ten-frame', frameSize: 10, filledA: 6, filledB: 3, hideCount: true },
        },
        {
          id: 2,
          prompt: 'Find the missing part.',
          answer: '6',
          stepsSummary: '10 - 4 = 6',
          visual: { kind: 'number-bond', whole: 10, partA: 4, partB: 6, unknown: 'partB' },
        },
      ],
    };
    const sheetHtml = renderToStaticMarkup(createElement(WorksheetPrintLayout, { spec: k2Sheet }));
    const [studentHtml, keyHtml] = sheetHtml.split('aria-label="Teacher Answer Key"');
    expect(studentHtml).not.toMatch(/\sstyle\s*=/i);
    expect(studentHtml).toContain('Total: ?');
    expect(keyHtml).toContain('Answer: 9');
    expect(keyHtml).toContain('Answer: 6');
  });

  it('handles K-2 boundary & sanitization cases: 20 tens/ones base-ten total, negative/NaN clock-face hour wrapping, and blank ruler-measure', () => {
    // 1. base-ten-chart supports up to 20 tens and 20 ones (matching PdfWorkspaceSchema)
    const btHtml = renderToStaticMarkup(
      createElement(ProblemVisual, {
        visual: {
          kind: 'base-ten-chart',
          hundreds: 9,
          tens: 20,
          ones: 20,
          hideTotal: false,
        },
      })
    );
    expect(btHtml).toContain('Total: 1120');
    expect(btHtml).not.toMatch(/\sstyle\s*=/i);

    // 2. clock-face wraps negative/out-of-range finite hours and defaults non-finite hours to 12
    const negClockWs = worksheetVisualToPdfWorkspace({
      kind: 'clock-face',
      hour: -13,
      minute: 0,
      hideDigital: false,
    });
    expect(negClockWs).toEqual({
      kind: 'clock-face',
      hour: 11,
      minute: 0,
      hideDigital: false,
    });
    assertPdfWorkspaceBounds(negClockWs!);

    const nanClockWs = worksheetVisualToPdfWorkspace({
      kind: 'clock-face',
      hour: Number.NaN,
      minute: 0,
      hideDigital: false,
    });
    expect(nanClockWs).toEqual({
      kind: 'clock-face',
      hour: 12,
      minute: 0,
      hideDigital: false,
    });
    assertPdfWorkspaceBounds(nanClockWs!);

    const negClockHtml = renderToStaticMarkup(
      createElement(ProblemVisual, {
        visual: { kind: 'clock-face', hour: -13, minute: 0, hideDigital: false },
      })
    );
    expect(negClockHtml).toContain('Time: 11:00');
    const nanClockHtml = renderToStaticMarkup(
      createElement(ProblemVisual, {
        visual: { kind: 'clock-face', hour: Number.NaN, minute: 0, hideDigital: false },
      })
    );
    expect(nanClockHtml).toContain('Time: 12:00');

    // 3. ruler-measure without objectUnits renders blank measurement prompt instead of "Ribbon: 0 in"
    const blankRulerHtml = renderToStaticMarkup(
      createElement(ProblemVisual, {
        visual: { unit: 'in', maxUnits: 12, kind: 'ruler-measure', hideMeasurement: false },
      })
    );
    expect(blankRulerHtml).not.toContain('Ribbon: 0 in');
    expect(blankRulerHtml).toContain('Length: ___ in');
    expect(blankRulerHtml).not.toMatch(/\sstyle\s*=/i);
  });

  it('passes Phase D regression checks: Screenshot Cases, dual hundredths-grid, k2-compare, k2-shape-diagram, broken ruler startUnit, whole-unit line-plot, and G3-G5 rounding tables', () => {
    // 1. Screenshot Case 1: rotated triangle (gk-unit-3) -> k2-shape-diagram without side-count spoiler
    const case1Prompt = 'How many straight sides does a triangle (turned 45°) have?';
    const case1Vis = deriveTopicPrintVisual('gk-unit-3', case1Prompt, 'K.G.B.4');
    expect(case1Vis).toEqual({
      kind: 'k2-shape-diagram',
      variant: 'flat-shape',
      shapeId: 'triangle',
      rotationDeg: 45,
    });
    const case1Ws = deriveTopicPdfWorkspace('gk-unit-3', case1Prompt, 'K.G.B.4');
    expect(case1Ws).toEqual({
      kind: 'k2-shape-diagram',
      variant: 'flat-shape',
      shapeId: 'triangle',
      rotationDeg: 45,
    });
    assertPdfWorkspaceBounds(case1Ws!);
    const case1Html = renderToStaticMarkup(createElement(ProblemVisual, { visual: case1Vis! }));
    expect(case1Html).toContain('rotate(45 60 46)');
    expect(case1Html).toContain('<polygon');
    expect(case1Html).not.toContain('>3<');
    expect(case1Html).not.toMatch(/\b(?:sides|triangle)\b/i);
    expect(case1Html).not.toMatch(/\sstyle\s*=/i);

    // 2. Screenshot Case 2: fewer comparison (gk-unit-2) -> k2-compare number-line, no Landing/jump arcs, plus equal-value rendering
    const case2Prompt = 'Which number is FEWER (less) between 1 apple and 3 pears?';
    const case2Vis = deriveTopicPrintVisual('gk-unit-2', case2Prompt, 'K.CC.C.7');
    expect(case2Vis).toEqual({
      kind: 'k2-compare',
      variant: 'number-line',
      valueA: 1,
      valueB: 3,
      hideComparison: true,
    });
    const case2Ws = deriveTopicPdfWorkspace('gk-unit-2', case2Prompt, 'K.CC.C.7');
    expect(case2Ws).toEqual({
      kind: 'k2-compare',
      variant: 'number-line',
      valueA: 1,
      valueB: 3,
      hideComparison: true,
    });
    assertPdfWorkspaceBounds(case2Ws!);
    const case2Html = renderToStaticMarkup(createElement(ProblemVisual, { visual: case2Vis! }));
    expect(case2Html).toContain('A: 1');
    expect(case2Html).toContain('B: 3');
    expect(case2Html).not.toContain('Landing:');
    expect(case2Html).not.toContain('<path');
    expect(case2Html).not.toMatch(/\sstyle\s*=/i);

    const equalLineVis = deriveTopicPrintVisual('gk-unit-2', 'Compare the numbers 6 and 6.', 'K.CC.C.7');
    expect(equalLineVis).toEqual({
      kind: 'k2-compare',
      variant: 'number-line',
      valueA: 6,
      valueB: 6,
      hideComparison: true,
    });
    const equalLineHtml = renderToStaticMarkup(createElement(ProblemVisual, { visual: equalLineVis! }));
    expect(equalLineHtml).toContain('A &amp; B: 6');
    expect(equalLineHtml).not.toContain('>A: 6<');
    expect(equalLineHtml).not.toContain('>B: 6<');

    // 3. Screenshot Baseline: 10 = 1 + ? (gk-unit-5) -> number-bond(10, 1, null, 'partB')
    const basePrompt = 'Maya shakes and spills 10 counters: 1 land amber and the rest land rose. Complete 10 = 1 + ?';
    const baseVis = deriveTopicPrintVisual('gk-unit-5', basePrompt, 'K.OA.A.3');
    expect(baseVis).toEqual({
      kind: 'number-bond',
      whole: 10,
      partA: 1,
      partB: null,
      unknown: 'partB',
    });

    // 4. Dual hundredths-grid comparison vs unshaded single Shade hundredths-grid (RC-4A)
    const cmpDecVis = deriveTopicPrintVisual('g4-unit-4', 'Compare: 1.4 ___ 1.35', '4.NF.C.7');
    expect(cmpDecVis).toEqual({
      kind: 'g4-place-value-decimals',
      variant: 'hundredths-grid',
      value: '1.4',
      secondValue: '1.35',
    });
    const cmpDecWs = worksheetVisualToPdfWorkspace(cmpDecVis!);
    expect(cmpDecWs).toEqual({
      kind: 'hundredths-grid',
      shadedA: 40,
      shadedB: 35,
      labelA: '1.4',
      labelB: '1.35',
    });
    assertPdfWorkspaceBounds(cmpDecWs!);
    const cmpDecHtml = renderToStaticMarkup(createElement(ProblemVisual, { visual: cmpDecVis! }));
    expect(cmpDecHtml).toContain('1 whole unit blocks for 1.4');
    expect(cmpDecHtml).toContain('1 whole unit blocks for 1.35');
    expect(cmpDecHtml).toContain('1.4');
    expect(cmpDecHtml).toContain('1.35');
    expect(cmpDecHtml).not.toMatch(/\sstyle\s*=/i);

    const cmp2DecWs = worksheetVisualToPdfWorkspace({
      kind: 'g4-place-value-decimals',
      variant: 'hundredths-grid',
      value: '2.08',
      secondValue: '2.8',
    });
    expect(cmp2DecWs).toEqual({
      kind: 'hundredths-grid',
      shadedA: 8,
      shadedB: 80,
      labelA: '2.08',
      labelB: '2.8',
    });

    const addDecVis = deriveTopicPrintVisual('g4-unit-4', 'Add: 3/10 + 45/100 = ?', '4.NF.C.5');
    expect(addDecVis).toEqual({
      kind: 'g4-place-value-decimals',
      variant: 'hundredths-grid',
      value: '0',
    });
    const addDecWs = worksheetVisualToPdfWorkspace(addDecVis!);
    expect(addDecWs).toEqual({ kind: 'hundredths-grid' });
    expect(addDecWs?.kind === 'hundredths-grid' ? addDecWs.shadedA : 'bad').toBeUndefined();
    const addDecHtml = renderToStaticMarkup(createElement(ProblemVisual, { visual: addDecVis! }));
    expect(addDecHtml).toContain('Show on grid and write:');
    expect((addDecHtml.match(/<rect\b/g) ?? []).length).toBe(1);
    expect(addDecHtml).not.toContain('0.75');

    // 5. All k2-compare variants & PDF mappings
    const tenFramesCmp = deriveTopicPrintVisual(
      'gk-unit-2',
      'Group A has 4 stars and Group B has 7 stars. Which group has MORE?',
      'K.CC.C.6'
    );
    expect(tenFramesCmp).toEqual({
      kind: 'k2-compare',
      variant: 'ten-frames',
      labelA: 'Group A',
      valueA: 4,
      labelB: 'Group B',
      valueB: 7,
      hideComparison: true,
    });
    assertPdfWorkspaceBounds(worksheetVisualToPdfWorkspace(tenFramesCmp!)!);

    const balEqVis = deriveTopicPrintVisual(
      'g1-unit-2',
      'Is this equation True or False? 5 + 3 = 4 + 4',
      '1.OA.D.7'
    );
    expect(balEqVis).toEqual({
      kind: 'k2-compare',
      variant: 'balance-eq',
      labelA: '5 + 3',
      labelB: '4 + 4',
      hideComparison: true,
    });
    assertPdfWorkspaceBounds(worksheetVisualToPdfWorkspace(balEqVis!)!);
    const balHtml = renderToStaticMarkup(createElement(ProblemVisual, { visual: balEqVis! }));
    expect(balHtml).toContain('5 + 3');
    expect(balHtml).toContain('4 + 4');
    expect(balHtml).not.toMatch(/\b(?:True|False)\b/i);

    const lenOrderVis = deriveTopicPrintVisual(
      'g1-unit-6',
      'Order these three objects from shortest to longest: Crayon (6 cubes), Pencil (9 cubes), Marker (4 cubes).',
      '1.MD.A.1'
    );
    expect(lenOrderVis).toEqual({
      kind: 'k2-compare',
      variant: 'length-order',
      items: [
        { label: 'Crayon', units: 6 },
        { label: 'Pencil', units: 9 },
        { label: 'Marker', units: 4 },
      ],
      unitLabel: 'cubes',
      hideComparison: true,
    });
    assertPdfWorkspaceBounds(worksheetVisualToPdfWorkspace(lenOrderVis!)!);

    const weightVis = deriveTopicPrintVisual(
      'gk-unit-7',
      'Compare Apple (4 blocks) and Shoe (9 blocks). Which one is heavier?',
      'K.MD.A.2'
    );
    expect(weightVis).toEqual({
      kind: 'k2-compare',
      variant: 'weight-capacity',
      labelA: 'Apple',
      valueA: 4,
      labelB: 'Shoe',
      valueB: 9,
      unitLabel: 'blocks',
      hideComparison: true,
    });
    assertPdfWorkspaceBounds(worksheetVisualToPdfWorkspace(weightVis!)!);

    const pvCmpVis = deriveTopicPrintVisual(
      'g2-unit-5',
      'Compare the two 3-digit numbers: 418 ___ 481',
      '2.NBT.A.4'
    );
    expect(pvCmpVis).toEqual({
      kind: 'k2-compare',
      variant: 'place-value',
      valueA: 418,
      valueB: 481,
      hideComparison: true,
    });
    const pvCmpWs = worksheetVisualToPdfWorkspace(pvCmpVis!);
    expect(pvCmpWs).toEqual({
      kind: 'place-value-table',
      columns: ['H', 'T', 'O'],
      seedRows: [
        ['4', '1', '8'],
        ['4', '8', '1'],
      ],
    });
    assertPdfWorkspaceBounds(pvCmpWs!);

    // 6. All k2-shape-diagram variants & non-spoiling HTML
    const solidVis = deriveTopicPrintVisual('gk-unit-7', 'How many flat faces does a 3D cube have?', 'K.G.B.4');
    expect(solidVis).toEqual({ kind: 'k2-shape-diagram', variant: 'solid-shape', shapeId: 'cube' });
    assertPdfWorkspaceBounds(worksheetVisualToPdfWorkspace(solidVis!)!);

    const posVis = deriveTopicPrintVisual(
      'gk-unit-3',
      'Picture clue: "above" — Which position word tells where the Bird is compared to the Tree?',
      'K.G.A.1'
    );
    expect(posVis).toEqual({
      kind: 'k2-shape-diagram',
      variant: 'position',
      subjectLabel: 'Bird',
      anchorLabel: 'Tree',
    });
    assertPdfWorkspaceBounds(worksheetVisualToPdfWorkspace(posVis!)!);

    const puzzleVis = deriveTopicPrintVisual(
      'gk-unit-3',
      'Shape puzzle: You match triangles edge-to-edge to build 1 Hexagon. How many triangles make this?',
      'K.G.B.6'
    );
    expect(puzzleVis).toEqual({
      kind: 'k2-shape-diagram',
      variant: 'shape-puzzle',
      targetName: 'Hexagon',
      pieceName: 'triangles',
    });
    assertPdfWorkspaceBounds(worksheetVisualToPdfWorkspace(puzzleVis!)!);

    const sharesVis = deriveTopicPrintVisual(
      'g2-unit-6',
      'A rectangle is partitioned into 3 equal shares. What is one share called?',
      '2.G.A.3'
    );
    expect(sharesVis).toEqual({
      kind: 'k2-shape-diagram',
      variant: 'equal-shares',
      shareShape: 'rectangle',
      shares: 3,
    });
    assertPdfWorkspaceBounds(worksheetVisualToPdfWorkspace(sharesVis!)!);
    const sharesHtml = renderToStaticMarkup(createElement(ProblemVisual, { visual: sharesVis! }));
    expect(sharesHtml).not.toMatch(/\b(?:thirds|third|halves|fourths)\b/i);

    // 7. Broken ruler startUnit (RC-2A)
    const brokenRulerVis = deriveTopicPrintVisual(
      'g2-unit-3',
      'A ribbon starts at 3 in and ends at 8 in on the inch ruler. How long is it?',
      '2.MD.A.1'
    );
    expect(brokenRulerVis).toEqual({
      kind: 'ruler-measure',
      unit: 'in',
      maxUnits: 12,
      startUnit: 3,
      objectUnits: 5,
      objectLabel: 'Ribbon',
      hideMeasurement: true,
    });
    const brokenRulerWs = worksheetVisualToPdfWorkspace(brokenRulerVis!);
    expect(brokenRulerWs).toEqual({
      kind: 'ruler-measure',
      unit: 'in',
      maxUnits: 12,
      startUnit: 3,
      objectUnits: 5,
      objectLabel: 'Ribbon',
      hideMeasurement: true,
    });
    assertPdfWorkspaceBounds(brokenRulerWs!);
    const brokenRulerHtml = renderToStaticMarkup(createElement(ProblemVisual, { visual: brokenRulerVis! }));
    expect(brokenRulerHtml).toContain('Ribbon: ?');
    expect(brokenRulerHtml).not.toContain('5 in');

    // 8. Grade 2 whole-unit line-plot including single-value zero-span guard (RC-2B)
    const lpVis = deriveTopicPrintVisual(
      'g2-unit-3',
      'Line plot lengths of straws (cm): 4, 5, 5, 7.',
      '2.MD.D.9'
    );
    expect(lpVis).toEqual({
      kind: 'g3-measurement-time',
      variant: 'line-plot',
      linePlotWholeValues: [4, 5, 5, 7],
      linePlotUnit: 'cm',
      linePlotLabel: 'straws (cm)',
    });
    const lpWs = worksheetVisualToPdfWorkspace(lpVis!);
    expect(lpWs).toEqual({
      kind: 'line-plot',
      labels: ['4', '5', '6', '7'],
      counts: [1, 2, 0, 1],
    });
    assertPdfWorkspaceBounds(lpWs!);

    const singleValLpVis: WorksheetVisual = {
      kind: 'g3-measurement-time',
      variant: 'line-plot',
      linePlotWholeValues: [5, 5, 5],
      linePlotUnit: 'in',
      linePlotLabel: 'ribbons (in)',
    };
    const singleValLpWs = worksheetVisualToPdfWorkspace(singleValLpVis);
    expect(singleValLpWs).toEqual({
      kind: 'line-plot',
      labels: ['5', '6'],
      counts: [3, 0],
    });
    const singleValLpHtml = renderToStaticMarkup(createElement(ProblemVisual, { visual: singleValLpVis }));
    expect(singleValLpHtml).not.toContain('NaN');
    expect(singleValLpHtml).not.toMatch(/\sstyle\s*=/i);

    // 9. G3-G5 rounding place-value-table fallback (RC-3A, RC-4B, RC-5A)
    expect(deriveTopicPdfWorkspace('g3-unit-3', 'Round 602 to the nearest 100.', '3.NBT.A.1')).toEqual({
      kind: 'place-value-table',
      columns: ['H', 'T', 'O'],
      seedRows: [['6', '0', '2']],
    });
    expect(deriveTopicPdfWorkspace('g4-unit-4', 'Round 8,247 to the nearest 10.', '4.NBT.A.3')).toEqual({
      kind: 'place-value-table',
      columns: ['HTh', 'TTh', 'Th', 'H', 'T', 'O'],
      seedRows: [['', '', '8', '2', '4', '7']],
    });
    expect(deriveTopicPdfWorkspace('unit-5', 'Round 12.481 to the nearest tenth.', '5.NBT.A.4')).toEqual({
      kind: 'place-value-table',
      columns: ['T', 'O', '.', 't', 'h', 'th'],
      seedRows: [['1', '2', '.', '4', '8', '1']],
    });
  });

  it('syncs opts={ activePrompt, theme, language } labels and Spanish place-value headers while keeping Total: ?/?°/?¢ invariant', () => {
    const spaceEqualGroups = deriveTopicPrintVisual(
      'g3-unit-1',
      'There are 5 crates with 6 books in each crate.',
      '3.OA.A.1',
      {
        activePrompt: 'There are 5 crates with 6 star charts in each crate.',
        theme: 'space',
        language: 'en',
      }
    );
    expect(spaceEqualGroups).toEqual({
      kind: 'g3-equal-groups',
      variant: 'groups',
      groups: 5,
      size: 6,
      itemLabel: 'star charts',
    });

    const esCompareVisual = deriveTopicPrintVisual(
      'gk-unit-2',
      'Group A has 3 bears and Group B has 8 frogs. Does Group A have MORE, FEWER, or the SAME as Group B?',
      'K.CC.C.6',
      {
        activePrompt: 'Grupo A tiene 3 balones y Grupo B tiene 8 trofeos. ¿El Grupo A tiene MÁS, MENOS o IGUAL?',
        theme: 'sports',
        language: 'es',
      }
    );
    expect(esCompareVisual).toEqual({
      kind: 'k2-compare',
      variant: 'ten-frames',
      labelA: 'Grupo A: balones',
      valueA: 3,
      labelB: 'Grupo B: trofeos',
      valueB: 8,
      hideComparison: true,
    });
    const esCompareHtml = renderToStaticMarkup(
      createElement(ProblemVisual, { visual: esCompareVisual!, language: 'es' })
    );
    expect(esCompareHtml).toContain('Grupo A: balones');
    expect(esCompareHtml).toContain('Grupo B: trofeos');
    expect(esCompareHtml).not.toMatch(/\sstyle\s*=/i);

    const esPlaceValWs = deriveTopicPdfWorkspace(
      'g4-unit-4',
      'Round 47,682 to the nearest 1,000.',
      '4.NBT.A.3',
      { language: 'es' }
    );
    expect(esPlaceValWs).toEqual({
      kind: 'place-value-table',
      columns: ['CM', 'DM', 'UM', 'C', 'D', 'U'],
      seedRows: [['', '4', '7', '6', '8', '2']],
    });

    const esDecimalPlaceWs = deriveTopicPdfWorkspace(
      'unit-5',
      'Round 12.481 to the nearest tenth.',
      '5.NBT.A.4',
      { language: 'es' }
    );
    expect(esDecimalPlaceWs).toEqual({
      kind: 'place-value-table',
      columns: ['D', 'U', '.', 'd', 'c', 'm'],
      seedRows: [['1', '2', '.', '4', '8', '1']],
    });

    const esCoordVis = deriveTopicPrintVisual(
      'unit-7',
      'Start at (2, 3) on a coordinate grid. Move 4 units right along the x-axis and 5 units up along the y-axis. What ordered pair (x, y) do you land on?',
      '5.G.A.1',
      { language: 'es' }
    );
    expect(esCoordVis).toEqual({
      kind: 'coordinate-plane',
      variant: 'read',
      points: [{ x: 2, y: 3, label: 'Inicio' }],
    });

    const esTenFrameHtml = renderToStaticMarkup(
      createElement(ProblemVisual, {
        visual: { kind: 'ten-frame', frameSize: 10, filledA: 4, filledB: 5, hideCount: true },
        language: 'es',
      })
    );
    expect(esTenFrameHtml).toContain('Total: ?');
    expect(esTenFrameHtml).toContain('Conteo:');

    const esCoinHtml = renderToStaticMarkup(
      createElement(ProblemVisual, {
        visual: { kind: 'coin-tray', coins: ['quarter', 'dime'], hideTotal: true },
        language: 'es',
      })
    );
    expect(esCoinHtml).toContain('Total: ?¢');

    const esAngleHtml = renderToStaticMarkup(
      createElement(ProblemVisual, {
        visual: { kind: 'g4-angles-shapes', variant: 'angle-sum', angleA: 35, angleB: 55 },
        language: 'es',
      })
    );
    expect(esAngleHtml).toContain('Total: ?°');
  });

  it('derives print visuals for diversified This/One openers in G3 Unit 7 and G4 Unit 7', () => {
    expect(
      deriveTopicPrintVisual(
        'g3-unit-7',
        'This rectangle is 8 cm long and 5 cm wide. What is its perimeter?',
        '3.MD.D.8'
      )
    ).toEqual({
      kind: 'g3-shapes-perimeter',
      variant: 'perimeter',
      shapeId: 'rectangle',
      sides: [8, 5, 8, 5],
    });

    expect(
      deriveTopicPrintVisual(
        'g3-unit-7',
        'One triangle has a perimeter of 20 cm and two sides measuring 6 cm and 7 cm. What is the missing side?',
        '3.MD.D.8'
      )
    ).toEqual({
      kind: 'g3-shapes-perimeter',
      variant: 'missing-side',
      shapeId: 'triangle',
      sides: [6, 7, 1],
      missingIndex: 2,
      knownPerimeter: 20,
    });

    expect(
      deriveTopicPrintVisual(
        'g4-unit-7',
        'This angle measures 120°. Classify it.',
        '4.G.A.1'
      )
    ).toEqual({
      kind: 'g4-angles-shapes',
      variant: 'protractor',
      angleA: 120,
    });

    expect(
      deriveTopicPrintVisual(
        'g4-unit-7',
        'One angle measures 35°. Classify it.',
        '4.G.A.1'
      )
    ).toEqual({
      kind: 'g4-angles-shapes',
      variant: 'protractor',
      angleA: 35,
    });
  });
});
