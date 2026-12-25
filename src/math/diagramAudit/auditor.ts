import { formatGradeLabel, GRADE_LIST, type GradeId } from '../../data/curriculum.ts';
import type { WorksheetSpec } from '../../components/worksheet/types.ts';
import { buildWorksheetPdfRequest } from '../../components/worksheet/worksheetPdfRequest.ts';
import {
  EXIT_TICKET_TOPICS,
  generateExitTicket,
  type ExitTicketTopic,
} from '../exitTicket.ts';
import {
  deriveTopicPdfWorkspace,
  deriveTopicPrintVisual,
  worksheetVisualToPdfWorkspace,
} from '../printWorkspace.ts';
import { generateReviewPacket, type ReviewUnitId } from '../reviewPacket.ts';

// All 48 Unit Worksheet builders (pure .ts)
import { buildGkCounting10Worksheet } from '../../units/gk-counting-10/worksheet.ts';
import { buildGkCompareNumbersWorksheet } from '../../units/gk-compare-numbers/worksheet.ts';
import { buildGkFlatShapesWorksheet } from '../../units/gk-flat-shapes/worksheet.ts';
import { buildGkAddSubStoriesWorksheet } from '../../units/gk-add-sub-stories/worksheet.ts';
import { buildGkMake10Worksheet } from '../../units/gk-make-10/worksheet.ts';
import { buildGkTeenNumbersWorksheet } from '../../units/gk-teen-numbers/worksheet.ts';
import { buildGkSolidShapesMeasureWorksheet } from '../../units/gk-solid-shapes-measure/worksheet.ts';

import { buildG1AddSubDataWorksheet } from '../../units/g1-add-sub-data/worksheet.ts';
import { buildG1StoryProblemsWorksheet } from '../../units/g1-story-problems/worksheet.ts';
import { buildG1Within20Worksheet } from '../../units/g1-within-20/worksheet.ts';
import { buildG1NumbersTo99Worksheet } from '../../units/g1-numbers-to-99/worksheet.ts';
import { buildG1AddingWithin100Worksheet } from '../../units/g1-adding-within-100/worksheet.ts';
import { buildG1LengthMeasurementWorksheet } from '../../units/g1-length-measurement/worksheet.ts';
import { buildG1GeometryTimeWorksheet } from '../../units/g1-geometry-time/worksheet.ts';

import { buildG2AddSubDataWorksheet } from '../../units/g2-add-sub-data/worksheet.ts';
import { buildG2AddSub100Worksheet } from '../../units/g2-add-sub-100/worksheet.ts';
import { buildG2MeasuringLengthWorksheet } from '../../units/g2-measuring-length/worksheet.ts';
import { buildG2NumberLineOpsWorksheet } from '../../units/g2-number-line-ops/worksheet.ts';
import { buildG2NumbersTo1000Worksheet } from '../../units/g2-numbers-to-1000/worksheet.ts';
import { buildG2GeometryTimeMoneyWorksheet } from '../../units/g2-geometry-time-money/worksheet.ts';
import { buildG2AddSub1000ArraysWorksheet } from '../../units/g2-add-sub-1000-arrays/worksheet.ts';

import { buildG3EqualGroupsWorksheet } from '../../units/g3-equal-groups/worksheet.ts';
import { buildG3ScaledGraphsWorksheet } from '../../units/g3-scaled-graphs/worksheet.ts';
import { buildG3AreaMultiplicationWorksheet } from '../../units/g3-area-multiplication/worksheet.ts';
import { buildG3AddSub1000Worksheet } from '../../units/g3-add-sub-1000/worksheet.ts';
import { buildG3MultiplicationDivisionWorksheet } from '../../units/g3-multiplication-division/worksheet.ts';
import { buildG3FractionsNumberLineWorksheet } from '../../units/g3-fractions-number-line/worksheet.ts';
import { buildG3MeasurementTimeWorksheet } from '../../units/g3-measurement-time/worksheet.ts';
import { buildG3ShapesPerimeterWorksheet } from '../../units/g3-shapes-perimeter/worksheet.ts';

import { buildG4FactorsMultiplesWorksheet } from '../../units/g4-factors-multiples/worksheet.ts';
import { buildG4FractionEquivalenceWorksheet } from '../../units/g4-fraction-equivalence/worksheet.ts';
import { buildG4FractionOperationsWorksheet } from '../../units/g4-fraction-operations/worksheet.ts';
import { buildG4PlaceValueDecimalsWorksheet } from '../../units/g4-place-value-decimals/worksheet.ts';
import { buildG4ComparisonMeasurementWorksheet } from '../../units/g4-comparison-measurement/worksheet.ts';
import { buildG4MultiDigitOpsWorksheet } from '../../units/g4-multi-digit-ops/worksheet.ts';
import { buildG4AnglesShapesWorksheet } from '../../units/g4-angles-shapes/worksheet.ts';

import { buildVolumeWorksheet } from '../../units/volume/worksheet.ts';
import { buildFractionsDivisionWorksheet } from '../../units/fractions-division/worksheet.ts';
import { buildFractionsOpsWorksheet } from '../../units/fractions-ops/worksheet.ts';
import { buildWholeMultiplyWorksheet } from '../../units/whole-multiply/worksheet.ts';
import { buildBoxDivisionWorksheet } from '../../units/box-division/worksheet.ts';
import { buildDecimalsPlaceValueWorksheet } from '../../units/decimals-place-value/worksheet.ts';
import { buildDecimalsAddSubWorksheet } from '../../units/decimals-add-sub/worksheet.ts';
import { buildFractionsUnlikeWorksheet } from '../../units/fractions-unlike/worksheet.ts';
import { buildPowersOfTenWorksheet } from '../../units/powers-of-ten/worksheet.ts';
import { buildDecimalsMultiplyWorksheet } from '../../units/decimals-multiply/worksheet.ts';
import { buildDecimalsDivideWorksheet } from '../../units/decimals-divide/worksheet.ts';
import { buildCoordinatePlaneWorksheet } from '../../units/coordinate-plane/worksheet.ts';

import { evaluateQuestionDiagram, sortFindingsDeterministically } from './rules.ts';
import type {
  AuditSurfaceId,
  DiagramAuditReport,
  MismatchCategory,
  MismatchFinding,
  PdfAuditInputItem,
  SurfaceAuditSummary,
} from './types.ts';

export interface WorksheetBuilderEntry {
  id: string;
  grade: GradeId;
  file: string;
  build: () => WorksheetSpec;
}

export const WORKSHEET_BUILDERS: readonly WorksheetBuilderEntry[] = [
  // Kindergarten (7)
  { id: 'gk-counting-10', grade: 0, file: 'src/units/gk-counting-10/worksheet.ts', build: buildGkCounting10Worksheet },
  { id: 'gk-compare-numbers', grade: 0, file: 'src/units/gk-compare-numbers/worksheet.ts', build: buildGkCompareNumbersWorksheet },
  { id: 'gk-flat-shapes', grade: 0, file: 'src/units/gk-flat-shapes/worksheet.ts', build: buildGkFlatShapesWorksheet },
  { id: 'gk-add-sub-stories', grade: 0, file: 'src/units/gk-add-sub-stories/worksheet.ts', build: buildGkAddSubStoriesWorksheet },
  { id: 'gk-make-10', grade: 0, file: 'src/units/gk-make-10/worksheet.ts', build: buildGkMake10Worksheet },
  { id: 'gk-teen-numbers', grade: 0, file: 'src/units/gk-teen-numbers/worksheet.ts', build: buildGkTeenNumbersWorksheet },
  { id: 'gk-solid-shapes-measure', grade: 0, file: 'src/units/gk-solid-shapes-measure/worksheet.ts', build: buildGkSolidShapesMeasureWorksheet },

  // Grade 1 (7)
  { id: 'g1-add-sub-data', grade: 1, file: 'src/units/g1-add-sub-data/worksheet.ts', build: buildG1AddSubDataWorksheet },
  { id: 'g1-story-problems', grade: 1, file: 'src/units/g1-story-problems/worksheet.ts', build: buildG1StoryProblemsWorksheet },
  { id: 'g1-within-20', grade: 1, file: 'src/units/g1-within-20/worksheet.ts', build: buildG1Within20Worksheet },
  { id: 'g1-numbers-to-99', grade: 1, file: 'src/units/g1-numbers-to-99/worksheet.ts', build: buildG1NumbersTo99Worksheet },
  { id: 'g1-adding-within-100', grade: 1, file: 'src/units/g1-adding-within-100/worksheet.ts', build: buildG1AddingWithin100Worksheet },
  { id: 'g1-length-measurement', grade: 1, file: 'src/units/g1-length-measurement/worksheet.ts', build: buildG1LengthMeasurementWorksheet },
  { id: 'g1-geometry-time', grade: 1, file: 'src/units/g1-geometry-time/worksheet.ts', build: buildG1GeometryTimeWorksheet },

  // Grade 2 (7)
  { id: 'g2-add-sub-data', grade: 2, file: 'src/units/g2-add-sub-data/worksheet.ts', build: buildG2AddSubDataWorksheet },
  { id: 'g2-add-sub-100', grade: 2, file: 'src/units/g2-add-sub-100/worksheet.ts', build: buildG2AddSub100Worksheet },
  { id: 'g2-measuring-length', grade: 2, file: 'src/units/g2-measuring-length/worksheet.ts', build: buildG2MeasuringLengthWorksheet },
  { id: 'g2-number-line-ops', grade: 2, file: 'src/units/g2-number-line-ops/worksheet.ts', build: buildG2NumberLineOpsWorksheet },
  { id: 'g2-numbers-to-1000', grade: 2, file: 'src/units/g2-numbers-to-1000/worksheet.ts', build: buildG2NumbersTo1000Worksheet },
  { id: 'g2-geometry-time-money', grade: 2, file: 'src/units/g2-geometry-time-money/worksheet.ts', build: buildG2GeometryTimeMoneyWorksheet },
  { id: 'g2-add-sub-1000-arrays', grade: 2, file: 'src/units/g2-add-sub-1000-arrays/worksheet.ts', build: buildG2AddSub1000ArraysWorksheet },

  // Grade 3 (8)
  { id: 'g3-equal-groups', grade: 3, file: 'src/units/g3-equal-groups/worksheet.ts', build: buildG3EqualGroupsWorksheet },
  { id: 'g3-scaled-graphs', grade: 3, file: 'src/units/g3-scaled-graphs/worksheet.ts', build: buildG3ScaledGraphsWorksheet },
  { id: 'g3-area-multiplication', grade: 3, file: 'src/units/g3-area-multiplication/worksheet.ts', build: buildG3AreaMultiplicationWorksheet },
  { id: 'g3-add-sub-1000', grade: 3, file: 'src/units/g3-add-sub-1000/worksheet.ts', build: buildG3AddSub1000Worksheet },
  { id: 'g3-multiplication-division', grade: 3, file: 'src/units/g3-multiplication-division/worksheet.ts', build: buildG3MultiplicationDivisionWorksheet },
  { id: 'g3-fractions-number-line', grade: 3, file: 'src/units/g3-fractions-number-line/worksheet.ts', build: buildG3FractionsNumberLineWorksheet },
  { id: 'g3-measurement-time', grade: 3, file: 'src/units/g3-measurement-time/worksheet.ts', build: buildG3MeasurementTimeWorksheet },
  { id: 'g3-shapes-perimeter', grade: 3, file: 'src/units/g3-shapes-perimeter/worksheet.ts', build: buildG3ShapesPerimeterWorksheet },

  // Grade 4 (7)
  { id: 'g4-factors-multiples', grade: 4, file: 'src/units/g4-factors-multiples/worksheet.ts', build: buildG4FactorsMultiplesWorksheet },
  { id: 'g4-fraction-equivalence', grade: 4, file: 'src/units/g4-fraction-equivalence/worksheet.ts', build: buildG4FractionEquivalenceWorksheet },
  { id: 'g4-fraction-operations', grade: 4, file: 'src/units/g4-fraction-operations/worksheet.ts', build: buildG4FractionOperationsWorksheet },
  { id: 'g4-place-value-decimals', grade: 4, file: 'src/units/g4-place-value-decimals/worksheet.ts', build: buildG4PlaceValueDecimalsWorksheet },
  { id: 'g4-comparison-measurement', grade: 4, file: 'src/units/g4-comparison-measurement/worksheet.ts', build: buildG4ComparisonMeasurementWorksheet },
  { id: 'g4-multi-digit-ops', grade: 4, file: 'src/units/g4-multi-digit-ops/worksheet.ts', build: buildG4MultiDigitOpsWorksheet },
  { id: 'g4-angles-shapes', grade: 4, file: 'src/units/g4-angles-shapes/worksheet.ts', build: buildG4AnglesShapesWorksheet },

  // Grade 5 (12)
  { id: 'volume', grade: 5, file: 'src/units/volume/worksheet.ts', build: buildVolumeWorksheet },
  { id: 'fractions-division', grade: 5, file: 'src/units/fractions-division/worksheet.ts', build: buildFractionsDivisionWorksheet },
  { id: 'fractions-ops', grade: 5, file: 'src/units/fractions-ops/worksheet.ts', build: buildFractionsOpsWorksheet },
  { id: 'whole-multiply', grade: 5, file: 'src/units/whole-multiply/worksheet.ts', build: buildWholeMultiplyWorksheet },
  { id: 'box-division', grade: 5, file: 'src/units/box-division/worksheet.ts', build: buildBoxDivisionWorksheet },
  { id: 'decimals-place-value', grade: 5, file: 'src/units/decimals-place-value/worksheet.ts', build: buildDecimalsPlaceValueWorksheet },
  { id: 'decimals-add-sub', grade: 5, file: 'src/units/decimals-add-sub/worksheet.ts', build: buildDecimalsAddSubWorksheet },
  { id: 'fractions-unlike', grade: 5, file: 'src/units/fractions-unlike/worksheet.ts', build: buildFractionsUnlikeWorksheet },
  { id: 'powers-of-ten', grade: 5, file: 'src/units/powers-of-ten/worksheet.ts', build: buildPowersOfTenWorksheet },
  { id: 'decimals-multiply', grade: 5, file: 'src/units/decimals-multiply/worksheet.ts', build: buildDecimalsMultiplyWorksheet },
  { id: 'decimals-divide', grade: 5, file: 'src/units/decimals-divide/worksheet.ts', build: buildDecimalsDivideWorksheet },
  { id: 'coordinate-plane', grade: 5, file: 'src/units/coordinate-plane/worksheet.ts', build: buildCoordinatePlaneWorksheet },
] as const;

export const UNIT_WORKSHEET_SEEDS = [
  101, 202, 303, 404, 505, 606, 707, 808, 909, 1010, 1111, 1212,
] as const;

export const EXIT_TICKET_SEEDS = [
  202605, 1, 7, 42, 101, 314, 777, 1337, 4096, 9001,
] as const;

export const REVIEW_PACKET_UNIT_SETS: readonly (readonly ReviewUnitId[])[] = [
  ['unit-1', 'unit-2', 'unit-3', 'unit-4'],
  ['unit-4', 'unit-5', 'unit-6', 'unit-7'],
  ['unit-1', 'unit-3', 'unit-5', 'unit-7'],
] as const;

export const REVIEW_PACKET_SEEDS = [202603, 202604, 202605, 9001] as const;

export const WORD_PROBLEM_SEEDS = [202605, 1, 42, 777, 9001] as const;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function withSeededMathRandom<T>(seed: number, fn: () => T): T {
  const originalRandom = Math.random;
  Math.random = mulberry32(seed);
  try {
    return fn();
  } finally {
    Math.random = originalRandom;
  }
}

function extractStandardsFromSubtitle(subtitle: string): string {
  const matches = subtitle.match(/\b(?:K|[1-5])\.[A-Z]{1,3}(?:\.[A-Z0-9\u2013-]+)*/gi) ?? [];
  const cleaned = Array.from(new Set(matches.map((m) => m.replace(/[,.;:)\s-]+$/, '')))).filter(Boolean);
  return cleaned.length > 0 ? cleaned.join(', ').slice(0, 40) : 'CCSS';
}

function inferGradeFromTopic(topic: ExitTicketTopic): GradeId {
  if (topic.startsWith('gk-')) return 0;
  if (topic.startsWith('g1-')) return 1;
  if (topic.startsWith('g2-')) return 2;
  if (topic.startsWith('g3-')) return 3;
  if (topic.startsWith('g4-')) return 4;
  return 5;
}

function inferTopicForWordProblem(topic: ExitTicketTopic | undefined, standard: string): ExitTicketTopic {
  if (topic) return topic;
  if (standard.startsWith('K.')) return 'gk-mixed';
  if (standard.startsWith('1.')) return 'g1-mixed';
  if (standard.startsWith('2.')) return 'g2-mixed';
  if (standard.startsWith('3.')) return 'g3-mixed';
  if (standard.startsWith('4.')) return 'g4-mixed';
  return 'mixed';
}

function printWorkspaceFilesForGrade(grade: GradeId): string[] {
  if (grade === 0) return ['src/math/printWorkspace/gradeK.ts', 'src/math/printWorkspace/k2.ts'];
  if (grade === 1) return ['src/math/printWorkspace/grade1.ts', 'src/math/printWorkspace/k2.ts'];
  if (grade === 2) return ['src/math/printWorkspace/grade2.ts', 'src/math/printWorkspace/k2.ts'];
  if (grade === 3) return ['src/math/printWorkspace/grade3.ts'];
  if (grade === 4) return ['src/math/printWorkspace/grade4.ts'];
  return ['src/math/printWorkspace/grade5.ts'];
}

export function auditUnitWorksheets(): { checkedItems: number; findings: MismatchFinding[] } {
  let checkedItems = 0;
  const findings: MismatchFinding[] = [];

  for (const builder of WORKSHEET_BUILDERS) {
    for (const seed of UNIT_WORKSHEET_SEEDS) {
      const spec = withSeededMathRandom(seed, () => builder.build());
      const standard = extractStandardsFromSubtitle(spec.subtitle);

      for (const prob of spec.problems) {
        checkedItems++;
        const pdfWorkspace = worksheetVisualToPdfWorkspace(prob.visual);
        findings.push(
          ...evaluateQuestionDiagram({
            surface: 'unit-worksheet',
            generator: `unit-worksheet:${builder.id}`,
            grade: builder.grade,
            unitOrTopic: spec.title,
            standard,
            seed,
            prompt: prob.prompt,
            expectedDisplay: prob.answer,
            printVisual: prob.visual,
            pdfWorkspace,
            suspectedFiles: [
              builder.file,
              ...printWorkspaceFilesForGrade(builder.grade),
            ],
          })
        );
      }
    }
  }

  return { checkedItems, findings };
}

export function auditExitTickets(): { checkedItems: number; findings: MismatchFinding[] } {
  let checkedItems = 0;
  const findings: MismatchFinding[] = [];

  for (const topicMeta of EXIT_TICKET_TOPICS) {
    const topic = topicMeta.id;
    const grade = topicMeta.grade;
    for (const seed of EXIT_TICKET_SEEDS) {
      const questions = generateExitTicket(topic, 12, seed);
      for (const q of questions) {
        checkedItems++;
        const printVisual = deriveTopicPrintVisual(topic, q.prompt, q.standard);
        const pdfWorkspace = deriveTopicPdfWorkspace(topic, q.prompt, q.standard);
        findings.push(
          ...evaluateQuestionDiagram({
            surface: 'exit-ticket',
            generator: topic,
            grade,
            unitOrTopic: q.unitLabel,
            standard: q.standard,
            seed,
            prompt: q.prompt,
            choices: q.choices,
            expectedDisplay: q.expectedDisplay,
            printVisual,
            pdfWorkspace,
            suspectedFiles: [
              ...printWorkspaceFilesForGrade(grade),
              'src/pages/ExitTicketPage.tsx',
            ],
          })
        );
      }
    }
  }

  return { checkedItems, findings };
}

export function auditReviewPackets(): { checkedItems: number; findings: MismatchFinding[] } {
  let checkedItems = 0;
  const findings: MismatchFinding[] = [];

  for (const gradeEntry of GRADE_LIST) {
    const grade = gradeEntry.grade;
    for (const unitSet of REVIEW_PACKET_UNIT_SETS) {
      for (const seed of REVIEW_PACKET_SEEDS) {
        const packet = generateReviewPacket({
          grade,
          units: unitSet,
          count: 8,
          seed,
        });
        for (const p of packet.problems) {
          checkedItems++;
          const topic = (
            grade === 5
              ? p.unitId
              : grade === 0
                ? `gk-${p.unitId}`
                : `g${grade}-${p.unitId}`
          ) as ExitTicketTopic;
          const printVisual = deriveTopicPrintVisual(topic, p.prompt, p.standard);
          const pdfWorkspace = deriveTopicPdfWorkspace(topic, p.prompt, p.standard);
          findings.push(
            ...evaluateQuestionDiagram({
              surface: 'review-packet',
              generator: `${topic} (${unitSet.join(',')})`,
              grade,
              unitOrTopic: p.unitLabel,
              standard: p.standard,
              seed,
              prompt: p.prompt,
              choices: p.choices,
              expectedDisplay: p.expectedDisplay,
              printVisual,
              pdfWorkspace,
              suspectedFiles: [
                ...printWorkspaceFilesForGrade(grade),
                'src/pages/ReviewPacketPage.tsx',
              ],
            })
          );
        }
      }
    }
  }

  return { checkedItems, findings };
}

export function auditWordProblemStudio(): { checkedItems: number; findings: MismatchFinding[] } {
  let checkedItems = 0;
  const findings: MismatchFinding[] = [];

  for (const topicMeta of EXIT_TICKET_TOPICS) {
    const topic = topicMeta.id;
    const grade = inferGradeFromTopic(topic);
    for (const seed of WORD_PROBLEM_SEEDS) {
      const questions = generateExitTicket(topic, 6, seed);
      for (const q of questions) {
        // Path A: explicit topic (WordProblemStudioPage handleDownloadPdf / explicit topic)
        checkedItems++;
        const explicitPrint = deriveTopicPrintVisual(topic, q.prompt, q.standard);
        const explicitPdf = deriveTopicPdfWorkspace(topic, q.prompt, q.standard);
        findings.push(
          ...evaluateQuestionDiagram({
            surface: 'word-problem-studio',
            generator: `${topic}:explicit`,
            grade,
            unitOrTopic: q.unitLabel,
            standard: q.standard,
            seed,
            prompt: q.prompt,
            choices: q.choices,
            expectedDisplay: q.expectedDisplay,
            printVisual: explicitPrint,
            pdfWorkspace: explicitPdf,
            suspectedFiles: [
              ...printWorkspaceFilesForGrade(grade),
              'src/pages/WordProblemStudioPage.tsx',
            ],
          })
        );

        // Path B: topic = undefined -> inferTopicForQuestion(undefined, q.standard) -> *-mixed
        checkedItems++;
        const inferredTopic = inferTopicForWordProblem(undefined, q.standard);
        const inferredPrint = deriveTopicPrintVisual(inferredTopic, q.prompt, q.standard);
        const inferredPdf = deriveTopicPdfWorkspace(inferredTopic, q.prompt, q.standard);
        findings.push(
          ...evaluateQuestionDiagram({
            surface: 'word-problem-studio',
            generator: `${topic}:inferred(${inferredTopic})`,
            grade,
            unitOrTopic: q.unitLabel,
            standard: q.standard,
            seed,
            prompt: q.prompt,
            choices: q.choices,
            expectedDisplay: q.expectedDisplay,
            printVisual: inferredPrint,
            pdfWorkspace: inferredPdf,
            suspectedFiles: [
              ...printWorkspaceFilesForGrade(grade),
              'src/math/printWorkspace/shared.ts',
              'src/pages/WordProblemStudioPage.tsx',
            ],
          })
        );
      }
    }
  }

  return { checkedItems, findings };
}

export function buildSummaryForSurface(
  surface: AuditSurfaceId,
  checkedItems: number,
  findings: readonly MismatchFinding[]
): SurfaceAuditSummary {
  const uniquePrompts = new Set(findings.map((f) => `${f.category}|${f.prompt}`));
  const byCategory: Partial<Record<MismatchCategory, number>> = {};
  let criticalCount = 0;
  let majorCount = 0;
  for (const f of findings) {
    byCategory[f.category] = (byCategory[f.category] ?? 0) + 1;
    if (f.severity === 'critical') criticalCount++;
    else majorCount++;
  }
  return {
    surface,
    checkedItems,
    findingCount: findings.length,
    uniquePromptFindings: uniquePrompts.size,
    criticalCount,
    majorCount,
    byCategory,
  };
}

export function buildReportFromSurfaces(
  entries: Array<{ surface: AuditSurfaceId; checkedItems: number; findings: MismatchFinding[] }>
): DiagramAuditReport {
  const allFindings = sortFindingsDeterministically(entries.flatMap((e) => e.findings));
  const surfaceSummaries = entries.map((e) =>
    buildSummaryForSurface(e.surface, e.checkedItems, e.findings)
  );
  const uniqueKeys = new Set(
    allFindings.map((f) => `${f.surface}|${f.grade}|${f.category}|${f.prompt}|${f.actualVisualKind}`)
  );

  return {
    schemaVersion: '1.0.0',
    totalChecked: entries.reduce((sum, e) => sum + e.checkedItems, 0),
    totalFindings: allFindings.length,
    uniqueFindings: uniqueKeys.size,
    surfaceSummaries,
    findings: allFindings,
  };
}

export function runAppDiagramAudit(): DiagramAuditReport {
  const unitRes = auditUnitWorksheets();
  const exitRes = auditExitTickets();
  const reviewRes = auditReviewPackets();
  const wpRes = auditWordProblemStudio();

  return buildReportFromSurfaces([
    { surface: 'unit-worksheet', ...unitRes },
    { surface: 'exit-ticket', ...exitRes },
    { surface: 'review-packet', ...reviewRes },
    { surface: 'word-problem-studio', ...wpRes },
  ]);
}

export function buildPdfAuditRequests(): PdfAuditInputItem[] {
  const requests: PdfAuditInputItem[] = [];

  // 1. All 48 Unit Worksheets across all 6 grades x 3 seeds using real buildWorksheetPdfRequest()
  for (const builder of WORKSHEET_BUILDERS) {
    for (const seed of [101, 202, 303] as const) {
      const spec = withSeededMathRandom(seed, () => builder.build());
      requests.push({
        surface: 'unit-worksheet',
        generator: `unit-worksheet:${builder.id}`,
        request: buildWorksheetPdfRequest(spec),
      });
    }
  }

  // 2. All 48 Exit Ticket topics across K-5 x 3 seeds
  for (const topicMeta of EXIT_TICKET_TOPICS) {
    const topic = topicMeta.id;
    const grade = topicMeta.grade;
    for (const seed of [202605, 1, 42] as const) {
      const qs = generateExitTicket(topic, 6, seed);
      requests.push({
        surface: 'exit-ticket',
        generator: `${topic}:s${seed}`,
        request: {
          title: `Exit Ticket - ${topic}`,
          subtitle: `${formatGradeLabel(grade)} · ${topic} · Seed ${seed}`,
          directions: 'Show your work cleanly in each box.',
          grade,
          includeAnswerKey: true,
          problems: qs.map((q) => {
            const ws = deriveTopicPdfWorkspace(topic, q.prompt, q.standard);
            return {
              id: q.id,
              unitLabel: q.unitLabel.slice(0, 60),
              standard: q.standard.slice(0, 40),
              prompt: q.prompt.slice(0, 600),
              ...(q.choices ? { choices: q.choices.slice(0, 6) } : {}),
              expectedDisplay: q.expectedDisplay.slice(0, 80),
              hint: q.hint.slice(0, 400),
              workStyle: 'box',
              ...(ws ? { workspace: ws } : {}),
            };
          }),
        },
      });
    }
  }

  // 3. Review Packets across Grades 0..5 x multiple unit combinations & seeds
  for (const g of GRADE_LIST) {
    for (const units of [
      ['unit-1', 'unit-2', 'unit-3', 'unit-7'],
      ['unit-4', 'unit-5', 'unit-6', 'unit-7'],
    ] as const) {
      for (const seed of [202605, 202603] as const) {
        const packet = generateReviewPacket({
          grade: g.grade,
          units: [...units],
          count: 6,
          seed,
        });
        requests.push({
          surface: 'review-packet',
          generator: `review-packet:g${g.grade}:${units.join(',')}:s${seed}`,
          request: {
            title: packet.title.slice(0, 120),
            subtitle: packet.subtitle.slice(0, 160),
            directions: packet.directions.slice(0, 400),
            grade: g.grade,
            includeAnswerKey: true,
            problems: packet.problems.map((p) => {
              const topic = (
                g.grade === 5
                  ? p.unitId
                  : g.grade === 0
                    ? `gk-${p.unitId}`
                    : `g${g.grade}-${p.unitId}`
              ) as ExitTicketTopic;
              const ws = deriveTopicPdfWorkspace(topic, p.prompt, p.standard);
              return {
                id: p.id,
                unitLabel: p.unitLabel.slice(0, 60),
                standard: p.standard.slice(0, 40),
                prompt: p.prompt.slice(0, 600),
                ...(p.choices ? { choices: p.choices.slice(0, 6) } : {}),
                expectedDisplay: p.expectedDisplay.slice(0, 80),
                hint: p.hint.slice(0, 400),
                workStyle: 'box',
                ...(ws ? { workspace: ws } : {}),
              };
            }),
          },
        });
      }
    }
  }

  // 4. Word Problem Studio inferred mixed path (0..5), explicit topic path, & Spanish vocab variant
  const mixedTopics: ExitTicketTopic[] = ['gk-mixed', 'g1-mixed', 'g2-mixed', 'g3-mixed', 'g4-mixed', 'mixed'];
  for (const topic of mixedTopics) {
    const grade = inferGradeFromTopic(topic);
    const qs = generateExitTicket(topic, 6, 202605);
    requests.push({
      surface: 'word-problem-studio',
      generator: `word-problem-studio:${topic}`,
      request: {
        title: `Word Problem Studio - ${topic}`,
        subtitle: `${formatGradeLabel(grade)} · Word Problems`,
        directions: 'Solve each word problem.',
        grade,
        includeAnswerKey: true,
        problems: qs.map((q) => {
          const inferred = inferTopicForWordProblem(undefined, q.standard);
          const ws = deriveTopicPdfWorkspace(inferred, q.prompt, q.standard);
          return {
            id: q.id,
            unitLabel: q.unitLabel.slice(0, 60),
            standard: q.standard.slice(0, 40),
            prompt: q.prompt.slice(0, 600),
            ...(q.choices ? { choices: q.choices.slice(0, 6) } : {}),
            expectedDisplay: q.expectedDisplay.slice(0, 80),
            hint: q.hint.slice(0, 400),
            workStyle: 'box',
            ...(ws ? { workspace: ws } : {}),
          };
        }),
      },
    });
  }

  const explicitWpTopics: ExitTicketTopic[] = [
    'gk-unit-3',
    'g1-unit-6',
    'g2-unit-6',
    'g3-unit-6',
    'g4-unit-7',
    'unit-4',
  ];
  for (const topic of explicitWpTopics) {
    const grade = inferGradeFromTopic(topic);
    const qs = generateExitTicket(topic, 6, 42);
    requests.push({
      surface: 'word-problem-studio',
      generator: `word-problem-studio:explicit:${topic}:es`,
      request: {
        title: `Taller de Problemas - ${topic}`,
        subtitle: `${formatGradeLabel(grade)} · Problemas en Español`,
        directions: 'Muestra tu trabajo en cada cuadro y escribe la respuesta.',
        grade,
        language: 'es',
        themeLabel: 'Space',
        readingLevelLabel: 'ELL',
        includeAnswerKey: true,
        vocab: [
          { term: 'Cociente', definition: 'El resultado de una división.' },
          { term: 'Área', definition: 'La cantidad de superficie dentro de una figura 2D.' },
        ],
        problems: qs.map((q) => {
          const ws = deriveTopicPdfWorkspace(topic, q.prompt, q.standard);
          return {
            id: q.id,
            unitLabel: q.unitLabel.slice(0, 60),
            standard: q.standard.slice(0, 40),
            prompt: q.prompt.slice(0, 600),
            ...(q.choices ? { choices: q.choices.slice(0, 6) } : {}),
            expectedDisplay: q.expectedDisplay.slice(0, 80),
            hint: q.hint.slice(0, 400),
            workStyle: 'box',
            ...(ws ? { workspace: ws } : {}),
          };
        }),
      },
    });
  }

  return requests;
}
