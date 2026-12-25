import { describe, expect, it } from 'vitest';
import type { WorksheetProblem, WorksheetSpec, WorksheetVisual } from '../components/worksheet/types.ts';
import { GRADE_LIST, type GradeId } from '../data/curriculum.ts';

// 48 Worksheet builders
import { buildBoxDivisionWorksheet } from '../units/box-division/worksheet.ts';
import { buildCoordinatePlaneWorksheet } from '../units/coordinate-plane/worksheet.ts';
import { buildDecimalsAddSubWorksheet } from '../units/decimals-add-sub/worksheet.ts';
import { buildDecimalsDivideWorksheet } from '../units/decimals-divide/worksheet.ts';
import { buildDecimalsMultiplyWorksheet } from '../units/decimals-multiply/worksheet.ts';
import { buildDecimalsPlaceValueWorksheet } from '../units/decimals-place-value/worksheet.ts';
import { buildFractionsDivisionWorksheet } from '../units/fractions-division/worksheet.ts';
import { buildFractionsOpsWorksheet } from '../units/fractions-ops/worksheet.ts';
import { buildFractionsUnlikeWorksheet } from '../units/fractions-unlike/worksheet.ts';
import { buildG1AddSubDataWorksheet } from '../units/g1-add-sub-data/worksheet.ts';
import { buildG1AddingWithin100Worksheet } from '../units/g1-adding-within-100/worksheet.ts';
import { buildG1GeometryTimeWorksheet } from '../units/g1-geometry-time/worksheet.ts';
import { buildG1LengthMeasurementWorksheet } from '../units/g1-length-measurement/worksheet.ts';
import { buildG1NumbersTo99Worksheet } from '../units/g1-numbers-to-99/worksheet.ts';
import { buildG1StoryProblemsWorksheet } from '../units/g1-story-problems/worksheet.ts';
import { buildG1Within20Worksheet } from '../units/g1-within-20/worksheet.ts';
import { buildG2AddSub100Worksheet } from '../units/g2-add-sub-100/worksheet.ts';
import { buildG2AddSub1000ArraysWorksheet } from '../units/g2-add-sub-1000-arrays/worksheet.ts';
import { buildG2AddSubDataWorksheet } from '../units/g2-add-sub-data/worksheet.ts';
import { buildG2GeometryTimeMoneyWorksheet } from '../units/g2-geometry-time-money/worksheet.ts';
import { buildG2MeasuringLengthWorksheet } from '../units/g2-measuring-length/worksheet.ts';
import { buildG2NumberLineOpsWorksheet } from '../units/g2-number-line-ops/worksheet.ts';
import { buildG2NumbersTo1000Worksheet } from '../units/g2-numbers-to-1000/worksheet.ts';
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
import { buildGkAddSubStoriesWorksheet } from '../units/gk-add-sub-stories/worksheet.ts';
import { buildGkCompareNumbersWorksheet } from '../units/gk-compare-numbers/worksheet.ts';
import { buildGkCounting10Worksheet } from '../units/gk-counting-10/worksheet.ts';
import { buildGkFlatShapesWorksheet } from '../units/gk-flat-shapes/worksheet.ts';
import { buildGkMake10Worksheet } from '../units/gk-make-10/worksheet.ts';
import { buildGkSolidShapesMeasureWorksheet } from '../units/gk-solid-shapes-measure/worksheet.ts';
import { buildGkTeenNumbersWorksheet } from '../units/gk-teen-numbers/worksheet.ts';
import { buildPowersOfTenWorksheet } from '../units/powers-of-ten/worksheet.ts';
import { buildVolumeWorksheet } from '../units/volume/worksheet.ts';
import { buildWholeMultiplyWorksheet } from '../units/whole-multiply/worksheet.ts';

// Exit Ticket, Review Packet, Word Problems, Warm-Up
import { EXIT_TICKET_TOPICS, generateExitTicket } from './exitTicket.ts';
import { generateReviewPacket, type ReviewUnitId } from './reviewPacket.ts';
import { buildWordProblem, type WordProblemSpec } from './wordProblems.ts';
import {
  getWarmUpPrompts,
  type WarmUpGrade,
  type WarmUpPrompt,
  type WarmUpRoutine,
  type WarmUpUnitNumber,
} from './warmUp.ts';
import { generateWarmUpBatch } from './warmUpGenerator.ts';

// K-5 Sprint generators
import { generateGkUnit1SprintProblem } from './gkCounting10.ts';
import { generateGkUnit2SprintProblem } from './gkCompareNumbers.ts';
import { generateGkUnit3SprintProblem } from './gkFlatShapes.ts';
import { generateGkUnit4SprintProblem } from './gkAddSubStories.ts';
import { generateGkUnit5SprintProblem } from './gkMake10.ts';
import { generateGkUnit6SprintProblem } from './gkTeenNumbers.ts';
import { generateGkUnit7SprintProblem } from './gkSolidShapesMeasure.ts';

import { generateG1Unit1SprintProblem } from './g1AddSubData.ts';
import { generateG1Unit2SprintProblem } from './g1StoryProblems.ts';
import { generateG1Unit3SprintProblem } from './g1Within20.ts';
import { generateG1Unit4SprintProblem } from './g1NumbersTo99.ts';
import { generateG1Unit5SprintProblem } from './g1AddingWithin100.ts';
import { generateG1Unit6SprintProblem } from './g1LengthMeasurement.ts';
import { generateG1Unit7SprintProblem } from './g1GeometryTime.ts';

import { generateG2Unit1SprintProblem } from './g2AddSubData.ts';
import { generateG2Unit2SprintProblem } from './g2AddSub100.ts';
import { generateG2Unit3SprintProblem } from './g2MeasuringLength.ts';
import { generateG2Unit4SprintProblem } from './g2NumberLineOps.ts';
import { generateG2Unit5SprintProblem } from './g2NumbersTo1000.ts';
import { generateG2Unit6SprintProblem } from './g2GeometryTimeMoney.ts';
import { generateG2Unit7SprintProblem } from './g2AddSub1000Arrays.ts';

import { generateEqualGroupsSprintProblem } from './g3EqualGroups.ts';
import { generateScaledGraphSprintItem } from './g3ScaledGraphs.ts';
import { generateG3Unit2SprintProblem } from './g3AreaMultiplication.ts';
import { generateG3Unit3SprintProblem } from './g3AddSub1000.ts';
import { generateG3Unit4SprintProblem } from './g3MultiplicationDivision.ts';
import { generateG3Unit5SprintProblem } from './g3FractionsNumberLine.ts';
import { generateG3Unit6SprintProblem } from './g3MeasurementTime.ts';
import { generateG3Unit7SprintProblem } from './g3ShapesPerimeter.ts';

import { generateG4Unit1SprintProblem } from './g4FactorsMultiples.ts';
import { generateG4Unit2SprintProblem } from './g4FractionEquivalence.ts';
import { generateG4Unit3SprintProblem } from './g4FractionOperations.ts';
import { generateG4Unit4SprintProblem } from './g4PlaceValueDecimals.ts';
import { generateG4Unit5SprintProblem } from './g4ComparisonMeasurement.ts';
import { generateG4Unit6SprintProblem } from './g4MultiDigitOps.ts';
import { generateG4Unit7SprintProblem } from './g4AnglesShapes.ts';

import { generateRandomComposite, generateRandomPrism } from './volume.ts';
import { generateFairShareProblem, generateWholeFracProblem } from './fractionsDivision.ts';
import {
  generateRandomAreaFraction,
  generateRandomScaling,
  generateRandomUnitDiv,
} from './fractionsOps.ts';
import { generateRandomWholeMultiply } from './wholeMultiply.ts';
import { generateRandomDivisionProblem } from './boxDivision.ts';
import {
  generateCompareQuestion,
  generateIdentifyDigitQuestion,
  generateRoundQuestion,
  generateShiftQuestion,
} from './decimalsPlaceValue.ts';
import { generateAddSubProblem } from './decimalsAddSub.ts';
import { generateRandomUnlikeProblem } from './fractionsUnlike.ts';
import { generateRandomMetricProblem, generateRandomPowerShift } from './powersOfTen.ts';
import { generateMultiplyProblem } from './decimalsMultiply.ts';
import { generateDecimalDivisionProblem } from './decimalsDivide.ts';
import { generateRandomPoint, isValidPoint } from './coordinatePlane.ts';

// ---------------------------------------------------------------------------
// Deterministic RNG & Pure Local Helpers (No external imports of mathOracle)
// ---------------------------------------------------------------------------

function makeSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface ParsedFraction {
  whole: number;
  num: number;
  den: number;
  improperNum: number;
  raw: string;
}

const G3_LEGAL_DENS = new Set([2, 3, 4, 6, 8]);
const G4_LEGAL_DENS = new Set([2, 3, 4, 5, 6, 8, 10, 12, 100]);
const G1_LEGAL_SHARES = new Set(['halves', 'half', 'fourths', 'fourth', 'quarters', 'quarter']);

function extractFractions(text: string): ParsedFraction[] {
  const out: ParsedFraction[] = [];
  // Match optional mixed whole + space + num/den OR plain num/den
  // Ignore things inside URLs or dates or standard codes (none expected here)
  const re = /(?:^|[^\d/.-])(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)(?=$|[^\d/])/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const whole = m[1] ? Number.parseInt(m[1], 10) : 0;
    const num = Number.parseInt(m[2], 10);
    const den = Number.parseInt(m[3], 10);
    if (den > 0) {
      out.push({
        whole,
        num,
        den,
        improperNum: whole * den + num,
        raw: m[0].trim(),
      });
    }
  }
  return out;
}

function extractDecimals(text: string): Array<{ raw: string; intPart: string; fracPart: string; value: number }> {
  const out: Array<{ raw: string; intPart: string; fracPart: string; value: number }> = [];
  // Avoid matching CCSS codes like 4.NBT.A.1 or 5.NF.B.7 (digits followed by letters or multiple dots)
  const re = /(?:^|[^\dA-Za-z.])(\d[\d,]*\.\d+)(?=$|[^\dA-Za-z.])/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const raw = m[1].replace(/,/g, '');
    const [intPart = '0', fracPart = ''] = raw.split('.');
    out.push({
      raw,
      intPart,
      fracPart,
      value: Number.parseFloat(raw),
    });
  }
  return out;
}

function extractNegativeNumbers(text: string): string[] {
  const out: string[] = [];
  // Match negative numbers like "-3" or "−4" that aren't subtraction operators between two numbers/expressions
  // E.g. start of string, after '=', ':', '(', '[', or ','
  const re = /(?:^|[=:(,\[])\s*[-−](\d+(?:,\d{3})*(?:\.\d+)?)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    out.push(`-${m[1]}`);
  }
  return out;
}

function extractClockTimes(text: string): Array<{ hour: number; minute: number; raw: string }> {
  const out: Array<{ hour: number; minute: number; raw: string }> = [];
  const re = /\b(\d{1,2}):(\d{2})\b/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const hour = Number.parseInt(m[1], 10);
    const minute = Number.parseInt(m[2], 10);
    if (hour >= 1 && hour <= 12 && minute >= 0 && minute <= 59) {
      out.push({ hour, minute, raw: m[0] });
    }
  }
  return out;
}

function extractNumbers(text: string): number[] {
  // Strip CCSS standard codes like K.CC.A.1 or 5.NBT.B.7 and time strings like 3:45 and fractions a/b
  const cleaned = text
    .replace(/\b(?:K|[1-5])\.[A-Z]{1,3}\.[A-Z](?:\.\d+[a-z]?)?(?:–\d+)?/g, ' ')
    .replace(/\b\d{1,2}:\d{2}\b/g, ' ')
    .replace(/\b\d+\s*\/\s*\d+\b/g, ' ')
    .replace(/\b10[¹²³⁴⁵⁰]/g, ' ');
  const out: number[] = [];
  const re = /\b\d[\d,]*(?:\.\d+)?\b/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(cleaned)) !== null) {
    const val = Number.parseFloat(m[0].replace(/,/g, ''));
    if (Number.isFinite(val)) out.push(val);
  }
  return out;
}

function extractBinaryOps(text: string): Array<{ a: number; op: '+' | '-' | '×' | '÷'; b: number; raw: string }> {
  const out: Array<{ a: number; op: '+' | '-' | '×' | '÷'; b: number; raw: string }> = [];
  const re = /(\d[\d,]*(?:\.\d+)?)\s*([+\-−×*÷/])\s*(\d[\d,]*(?:\.\d+)?)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    // Skip fractions like 3/4 (handled separately) and ranges like 1-10 or 0–3
    if (m[2] === '/' || m[2] === '-') continue;
    const rawOp = m[2];
    const op: '+' | '-' | '×' | '÷' =
      rawOp === '+' ? '+' : rawOp === '−' ? '-' : rawOp === '÷' ? '÷' : '×';
    const a = Number.parseFloat(m[1].replace(/,/g, ''));
    const b = Number.parseFloat(m[3].replace(/,/g, ''));
    if (Number.isFinite(a) && Number.isFinite(b)) {
      out.push({ a, op, b, raw: m[0] });
    }
  }
  return out;
}

function extractFractionBinaryOps(text: string): Array<{
  a: ParsedFraction;
  op: '+' | '-' | '×' | '÷';
  b: ParsedFraction;
  raw: string;
}> {
  const out: Array<{ a: ParsedFraction; op: '+' | '-' | '×' | '÷'; b: ParsedFraction; raw: string }> = [];
  const fracPat = '(?:(\\d+)\\s+)?(\\d+)\\s*/\\s*(\\d+)';
  const re = new RegExp(`(${fracPat})\\s*([+\\-−×÷])\\s*(${fracPat})`, 'g');
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const aWhole = m[2] ? Number.parseInt(m[2], 10) : 0;
    const aNum = Number.parseInt(m[3], 10);
    const aDen = Number.parseInt(m[4], 10);
    const rawOp = m[5];
    const op: '+' | '-' | '×' | '÷' =
      rawOp === '+' ? '+' : rawOp === '×' ? '×' : rawOp === '÷' ? '÷' : '-';
    const bWhole = m[7] ? Number.parseInt(m[7], 10) : 0;
    const bNum = Number.parseInt(m[8], 10);
    const bDen = Number.parseInt(m[9], 10);
    if (aDen > 0 && bDen > 0) {
      out.push({
        a: { whole: aWhole, num: aNum, den: aDen, improperNum: aWhole * aDen + aNum, raw: m[1].trim() },
        op,
        b: { whole: bWhole, num: bNum, den: bDen, improperNum: bWhole * bDen + bNum, raw: m[6].trim() },
        raw: m[0].trim(),
      });
    }
  }
  return out;
}

function hasStandard(std: string, prefix: string): boolean {
  return std.toUpperCase().includes(prefix.toUpperCase());
}

function snippet(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, 140);
}

// ---------------------------------------------------------------------------
// Core CCSS Bounds Auditor (Text + Standard + Visual)
// ---------------------------------------------------------------------------

interface AuditContext {
  source: string;
  grade: GradeId;
  standard: string;
  seed: number | string;
  prompt: string;
  answer?: string;
  hint?: string;
  choices?: readonly string[];
  visual?: WorksheetVisual;
}

function auditCcssItem(ctx: AuditContext, violations: string[]): void {
  const { source, grade, standard, seed, prompt, answer, hint, choices, visual } = ctx;
  const isNumberLineJumpHint =
    source.includes('number-line-ops') || /\b(?:jump|hop)s?\b/i.test(hint ?? '');
  const promptAndAnswer = [prompt, answer ?? ''].join(' ');
  const fullText = isNumberLineJumpHint ? promptAndAnswer : [prompt, answer ?? '', hint ?? ''].join(' ');
  const tag = `[${source}] std=${standard} seed=${seed}`;

  const fail = (rule: string, detail: string) => {
    violations.push(`${tag} | ${rule} | ${detail} | prompt="${snippet(prompt)}" ans="${answer ?? ''}"`);
  };

  // Universal non-negativity across K-5 elementary math (for number-line jumps, hops like "-10" in stepsSummary are directional delta labels, so check prompt+answer strictly)
  for (const neg of extractNegativeNumbers(promptAndAnswer)) {
    fail('NO_NEGATIVES', `Found negative value "${neg}"`);
  }
  if (!isNumberLineJumpHint && hint) {
    for (const neg of extractNegativeNumbers(hint)) {
      fail('NO_NEGATIVES', `Found negative value "${neg}" in hint`);
    }
  }

  // Standard prefix matches grade (if standard contains a grade prefix)
  const expectedGradePrefix = grade === 0 ? 'K' : String(grade);
  const stdPrefixMatch = /\b(K|[1-5])\.[A-Z]/.exec(standard);
  if (stdPrefixMatch && stdPrefixMatch[1] !== expectedGradePrefix) {
    fail('GRADE_STANDARD_MISMATCH', `Grade ${expectedGradePrefix} item tagged with standard "${standard}"`);
  }

  // =========================================================================
  // GRADE K (grade === 0)
  // =========================================================================
  if (grade === 0) {
    // Zero fractions or decimals in Kindergarten (strip "Compare Pairs Table (a/b, ...)" / "Four Pairs (a/b, ...)" pair-shorthand headlines)
    const textForFracCheck = /(?:Compare Pairs Table|Four Pairs)\s*\([^)]+\)/i.test(fullText)
      ? fullText.replace(/(?:Compare Pairs Table|Four Pairs)\s*\([^)]+\)/gi, ' ')
      : fullText;
    const fracs = extractFractions(textForFracCheck);
    if (fracs.length > 0) {
      fail('K.NO_FRACTIONS', `Found fraction(s) ${fracs.map((f) => f.raw).join(', ')}`);
    }
    const decs = extractDecimals(fullText);
    if (decs.length > 0) {
      fail('K.NO_DECIMALS', `Found decimal(s) ${decs.map((d) => d.raw).join(', ')}`);
    }

    // K.CC.B.4-5 & K.CC.C.6-7: 1..10 (allow 0..20 for K.CC.A / K.NBT.A.1)
    if (hasStandard(standard, 'K.CC.B') || hasStandard(standard, 'K.CC.C')) {
      for (const n of extractNumbers(fullText)) {
        if (n < 0 || n > 10 || !Number.isInteger(n)) {
          if (!(n === 10 && fullText.includes('10-frame'))) {
            fail('K.CC.BC_RANGE', `Value ${n} outside 0..10 for ${standard}`);
          }
        }
      }
    } else if (hasStandard(standard, 'K.CC')) {
      for (const n of extractNumbers(fullText)) {
        if (n < 0 || n > 20 || !Number.isInteger(n)) {
          fail('K.CC_RANGE', `Value ${n} outside 0..20`);
        }
      }
    }

    // K.OA.A.1-5: within 10; K.OA.A.5 fluency within 5
    if (hasStandard(standard, 'K.OA')) {
      for (const op of extractBinaryOps(prompt)) {
        if (op.op === '+') {
          if (op.a + op.b > 10) {
            fail('K.OA_SUM_OVER_10', `${op.raw} has sum ${op.a + op.b} > 10`);
          }
          if (hasStandard(standard, 'K.OA.A.5') && !hasStandard(standard, 'K.OA.A.3') && !hasStandard(standard, 'K.OA.A.4')) {
            if (op.a + op.b > 5) {
              fail('K.OA.A.5_WITHIN_5', `${op.raw} has sum ${op.a + op.b} > 5`);
            }
          }
        } else if (op.op === '-') {
          if (op.a > 10 || op.a - op.b < 0) {
            fail('K.OA_SUB_BOUNDS', `${op.raw} outside 0..10`);
          }
          if (hasStandard(standard, 'K.OA.A.5') && !hasStandard(standard, 'K.OA.A.3') && !hasStandard(standard, 'K.OA.A.4')) {
            if (op.a > 5 || op.a - op.b < 0) {
              fail('K.OA.A.5_SUB_WITHIN_5', `${op.raw} outside 0..5`);
            }
          }
        }
      }
      if (answer !== undefined && /^\d+$/.test(answer.trim())) {
        const ansNum = Number.parseInt(answer.trim(), 10);
        if (ansNum < 0 || ansNum > 10) {
          fail('K.OA_ANSWER_RANGE', `Answer ${ansNum} outside 0..10`);
        }
      }
    }

    // K.NBT.A.1: teen numbers 11..19 = 10 + (1..9) (note: K.CC.A counting to 20 may contrast 10 + 10 = 20)
    if (hasStandard(standard, 'K.NBT.A.1')) {
      for (const op of extractBinaryOps(prompt)) {
        if (op.op === '+') {
          const sum = op.a + op.b;
          if (hasStandard(standard, 'K.CC.A') && op.a === 10 && op.b === 10 && sum === 20) {
            continue;
          }
          if (!((op.a === 10 && op.b >= 1 && op.b <= 9) || (op.b === 10 && op.a >= 1 && op.a <= 9))) {
            fail('K.NBT.A.1_TEEN_FORM', `Teen composition "${op.raw}" is not 10 + (1..9)`);
          }
          if (sum < 11 || sum > 19) {
            fail('K.NBT.A.1_TEEN_SUM', `Sum ${sum} outside 11..19`);
          }
        }
      }
    }

    // K.MD / K.G: counts <= 10, K shapes only (allow 3D mentions like "3D" or "2D" as dimension labels, not counts)
    if (hasStandard(standard, 'K.MD') || hasStandard(standard, 'K.G')) {
      if (answer !== undefined && /^\d+$/.test(answer.trim())) {
        const ansNum = Number.parseInt(answer.trim(), 10);
        if (ansNum < 0 || ansNum > 10) {
          fail('K.MD_G_COUNT_OVER_10', `Count answer ${ansNum} > 10`);
        }
      }
      const forbiddenShapes = /\b(pentagon|octagon|trapezoid|rhombus|parallelogram|pyramid|prism)\b/i;
      const mShape = forbiddenShapes.exec(prompt);
      if (mShape) {
        fail('K.G_SHAPE_SCOPE', `Non-Kindergarten shape "${mShape[1]}" in prompt`);
      }
    }

    if (visual?.kind === 'ten-frame') {
      const total = visual.filledA + (visual.filledB ?? 0);
      if (total > visual.frameSize) {
        fail('K.VISUAL_TEN_FRAME', `Ten-frame total ${total} > frameSize ${visual.frameSize}`);
      }
    }
  }

  // =========================================================================
  // GRADE 1 (grade === 1)
  // =========================================================================
  if (grade === 1) {
    // No decimals or general fractions (only halves/fourths as words in 1.G.A.3; check no fraction slash a/b)
    const fracs = extractFractions(fullText);
    if (fracs.length > 0) {
      fail('G1.NO_FRACTION_NOTATION', `Found fraction notation "${fracs.map((f) => f.raw).join(', ')}" in Grade 1`);
    }
    const decs = extractDecimals(fullText);
    if (decs.length > 0) {
      fail('G1.NO_DECIMALS', `Found decimal(s) ${decs.map((d) => d.raw).join(', ')} in Grade 1`);
    }

    // 1.G.A.3: Halves and Fourths ONLY (no thirds!)
    if (hasStandard(standard, '1.G.A.3') || /\b(equal shares|partition|quarters|halves|fourths)\b/i.test(fullText)) {
      if (/\bthirds?\b/i.test(fullText)) {
        fail('G1.G.A.3_NO_THIRDS', `Grade 1 equal shares must be Halves/Fourths only, found thirds`);
      }
      if (choices) {
        for (const c of choices) {
          if (/\bthirds?\b/i.test(c)) {
            fail('G1.G.A.3_CHOICE_THIRDS', `Grade 1 choice contains thirds: "${c}"`);
          }
          if (/\b(halves|half|fourths|fourth|quarters|quarter)\b/i.test(c) && !G1_LEGAL_SHARES.has(c.trim().toLowerCase())) {
            // Check multi-word choice only if it names shares
          }
        }
      }
    }

    // 1.MD.B.3: hour and half-hour only (:00 or :30)
    if (hasStandard(standard, '1.MD.B.3') || /\bclock\b|\bhalf-hour\b|\bo'clock\b/i.test(prompt)) {
      for (const t of extractClockTimes(fullText)) {
        if (t.minute !== 0 && t.minute !== 30) {
          fail('G1.MD.B.3_TIME', `Grade 1 clock time ${t.raw} must be :00 or :30`);
        }
      }
      if (visual?.kind === 'clock-face' && visual.minute !== 0 && visual.minute !== 30) {
        fail('G1.MD.B.3_VISUAL_TIME', `Grade 1 clock visual minute=${visual.minute} must be 0 or 30`);
      }
    }

    // 1.OA: within 20 (U1 within 10, U3 within 20)
    if (hasStandard(standard, '1.OA')) {
      for (const op of extractBinaryOps(prompt)) {
        if (op.op === '+') {
          if (op.a + op.b > 20) {
            fail('G1.OA_SUM_OVER_20', `${op.raw} sum ${op.a + op.b} > 20`);
          }
        } else if (op.op === '-') {
          if (op.a > 20 || op.a - op.b < 0) {
            fail('G1.OA_SUB_BOUNDS', `${op.raw} outside 0..20`);
          }
        }
      }
    }

    // 1.NBT.A.1: 1..120 (when paired with 1.NBT.B.2-3 in a worksheet, only enforce 1..120 on 120-chart / number-line items)
    if (hasStandard(standard, '1.NBT.A.1')) {
      const is120Prompt = /\b(?:120-chart|number line)\b/i.test(prompt);
      if (is120Prompt || !hasStandard(standard, '1.NBT.B')) {
        for (const n of extractNumbers(fullText)) {
          if (n < 1 || n > 120 || !Number.isInteger(n)) {
            fail('G1.NBT.A.1_RANGE', `Value ${n} outside 1..120`);
          }
        }
      }
    }

    // 1.NBT.B.2-3: 10..99 (allow digit counts 0..9; skip 120-chart/number-line problems when standard tag is combined)
    if (hasStandard(standard, '1.NBT.B')) {
      const is120Prompt = /\b(?:120-chart|number line)\b/i.test(prompt);
      if (!is120Prompt || !hasStandard(standard, '1.NBT.A.1')) {
        for (const n of extractNumbers(fullText)) {
          if (n < 0 || n > 99 || !Number.isInteger(n)) {
            fail('G1.NBT.B_RANGE', `Value ${n} outside 0..99 for 1.NBT.B`);
          }
        }
      }
    }

    // 1.NBT.C.4: within 100 (a + b <= 100) AND CCSS 1.NBT.C.4 operand restriction:
    // "Add within 100, including adding a two-digit number and a one-digit number, and adding a two-digit number and a multiple of 10"
    if (hasStandard(standard, '1.NBT.C.4')) {
      for (const op of extractBinaryOps(prompt)) {
        if (op.op === '+') {
          if (op.a + op.b > 100) {
            fail('G1.NBT.C.4_SUM_OVER_100', `${op.raw} sum ${op.a + op.b} > 100`);
          }
          const bothTwoDigitNonMult10 =
            op.a >= 10 && op.b >= 10 && op.a % 10 !== 0 && op.b % 10 !== 0;
          if (bothTwoDigitNonMult10) {
            fail(
              'G1.NBT.C.4_TWO_DIGIT_PLUS_TWO_DIGIT',
              `1.NBT.C.4 requires 2-digit + 1-digit OR 2-digit + multiple of 10, found "${op.raw}"`
            );
          }
        }
      }
    }

    // 1.NBT.C.5: 10 more / 10 less within 1..100
    if (hasStandard(standard, '1.NBT.C.5')) {
      for (const op of extractBinaryOps(prompt)) {
        if (op.op === '+' && op.a + op.b > 100) {
          fail('G1.NBT.C.5_OVER_100', `${op.raw} sum > 100`);
        }
        if (op.op === '-' && (op.a > 100 || op.a - op.b < 0)) {
          fail('G1.NBT.C.5_SUB_BOUNDS', `${op.raw} outside 0..100`);
        }
      }
    }

    // 1.NBT.C.6: subtract multiples of 10 in 10..90, positive/non-negative difference
    if (hasStandard(standard, '1.NBT.C.6')) {
      for (const op of extractBinaryOps(prompt)) {
        if (op.op === '-') {
          if (op.a < 10 || op.a > 90 || op.a % 10 !== 0 || op.b < 10 || op.b > 90 || op.b % 10 !== 0 || op.a - op.b < 0) {
            fail('G1.NBT.C.6_MULT10', `1.NBT.C.6 subtraction "${op.raw}" must use multiples of 10 in 10..90 with diff >= 0`);
          }
        }
      }
    }
  }

  // =========================================================================
  // GRADE 2 (grade === 2)
  // =========================================================================
  if (grade === 2) {
    // No fraction slash notation or non-money decimals in Grade 2
    const fracs = extractFractions(fullText);
    if (fracs.length > 0) {
      fail('G2.NO_FRACTION_NOTATION', `Found fraction notation "${fracs.map((f) => f.raw).join(', ')}" in Grade 2`);
    }
    // Money like $1.25 has a '$' prefix; non-money decimals shouldn't appear
    const decs = extractDecimals(fullText.replace(/\$\d+(?:\.\d{2})?/g, ' '));
    if (decs.length > 0) {
      fail('G2.NO_DECIMALS', `Found non-money decimal(s) ${decs.map((d) => d.raw).join(', ')} in Grade 2`);
    }

    // 2.OA.B.2: within 20
    if (hasStandard(standard, '2.OA.B.2')) {
      for (const op of extractBinaryOps(prompt)) {
        if (op.op === '+' && op.a + op.b > 20) {
          fail('G2.OA.B.2_SUM_OVER_20', `${op.raw} sum > 20`);
        }
        if (op.op === '-' && (op.a > 20 || op.a - op.b < 0)) {
          fail('G2.OA.B.2_SUB_BOUNDS', `${op.raw} outside 0..20`);
        }
      }
    }

    // 2.OA.A.1 & 2.NBT.B.5: within 100
    if (
      (hasStandard(standard, '2.OA.A.1') || hasStandard(standard, '2.NBT.B.5')) &&
      !hasStandard(standard, '2.NBT.B.7')
    ) {
      for (const op of extractBinaryOps(prompt)) {
        if (op.op === '+' && op.a + op.b > 100) {
          fail('G2.WITHIN_100_SUM', `${op.raw} sum ${op.a + op.b} > 100`);
        }
        if (op.op === '-' && (op.a > 100 || op.a - op.b < 0)) {
          fail('G2.WITHIN_100_SUB', `${op.raw} outside 0..100`);
        }
      }
    }

    // 2.OA.C.3: odd/even <= 20
    if (/\b(odd|even)\b/i.test(prompt)) {
      for (const n of extractNumbers(prompt)) {
        if (n > 20 || !Number.isInteger(n)) {
          fail('G2.OA.C.3_ODD_EVEN_OVER_20', `Odd/even number ${n} > 20`);
        }
      }
    }

    // 2.OA.C.4: arrays max 5 x 5
    if (hasStandard(standard, '2.OA.C.4') || /\barray\b/i.test(prompt)) {
      for (const op of extractBinaryOps(prompt)) {
        if (op.op === '×' && (op.a > 5 || op.b > 5)) {
          fail('G2.OA.C.4_ARRAY_OVER_5X5', `Array ${op.raw} exceeds 5 × 5`);
        }
      }
      const rcMatch = /(\d+)\s+rows?\b.*?(\d+)\s+(?:columns?|in each row)/i.exec(prompt);
      if (rcMatch) {
        const r = Number.parseInt(rcMatch[1], 10);
        const c = Number.parseInt(rcMatch[2], 10);
        if (r > 5 || c > 5) {
          fail('G2.OA.C.4_ARRAY_DIMS', `Array ${r} rows × ${c} cols exceeds 5 × 5`);
        }
      }
    }

    // 2.NBT.A: 0..1000
    if (hasStandard(standard, '2.NBT.A')) {
      for (const n of extractNumbers(fullText)) {
        if (n < 0 || n > 1000 || !Number.isInteger(n)) {
          fail('G2.NBT.A_RANGE', `Value ${n} outside 0..1000`);
        }
      }
    }

    // 2.NBT.B.7-9: within 1000, non-negative
    if (hasStandard(standard, '2.NBT.B.7') || hasStandard(standard, '2.NBT.B.8') || hasStandard(standard, '2.NBT.B.9')) {
      for (const op of extractBinaryOps(prompt)) {
        if (op.op === '+' && op.a + op.b > 1000) {
          fail('G2.NBT.B.7_SUM_OVER_1000', `${op.raw} sum ${op.a + op.b} > 1000`);
        }
        if (op.op === '-' && (op.a > 1000 || op.a - op.b < 0)) {
          fail('G2.NBT.B.7_SUB_BOUNDS', `${op.raw} outside 0..1000`);
        }
      }
    }

    // 2.MD.C.7: nearest 5 minutes (minute % 5 === 0)
    if (hasStandard(standard, '2.MD.C.7') || /\bclock\b|\bnearest 5\b|\ba\.m\.\b|\bp\.m\.\b/i.test(prompt)) {
      for (const t of extractClockTimes(fullText)) {
        if (t.minute % 5 !== 0) {
          fail('G2.MD.C.7_5MIN', `Grade 2 clock time ${t.raw} is not a multiple of 5 minutes`);
        }
      }
      if (visual?.kind === 'clock-face' && visual.minute % 5 !== 0) {
        fail('G2.MD.C.7_VISUAL_5MIN', `Grade 2 clock visual minute=${visual.minute} not multiple of 5`);
      }
    }

    // 2.G.A.3: Halves, Thirds, Fourths only (no fifths/sixths/eighths)
    if (hasStandard(standard, '2.G.A.3') || /\b(halves|thirds|fourths|equal shares)\b/i.test(fullText)) {
      if (/\b(fifths|sixths|sevenths|eighths|tenths)\b/i.test(fullText)) {
        fail('G2.G.A.3_SHARES_SCOPE', `Grade 2 equal shares must be Halves/Thirds/Fourths only`);
      }
      if (choices) {
        for (const c of choices) {
          if (/\b(fifths|sixths|sevenths|eighths)\b/i.test(c)) {
            fail('G2.G.A.3_CHOICE_SHARES', `Grade 2 choice "${c}" outside Halves/Thirds/Fourths`);
          }
        }
      }
    }
  }

  // =========================================================================
  // GRADE 3 (grade === 3)
  // =========================================================================
  if (grade === 3) {
    // 3.OA: mult/div within 100 (factors 1..10, whole quotients, zero remainders)
    if (hasStandard(standard, '3.OA')) {
      for (const op of extractBinaryOps(prompt)) {
        if (op.op === '×') {
          if (op.a < 0 || op.b < 0 || op.a > 10 || op.b > 10 || op.a * op.b > 100) {
            fail('G3.OA_MULT_WITHIN_100', `${op.raw} outside 3.OA 1..10 × 1..10 <= 100`);
          }
        } else if (op.op === '÷') {
          if (op.b <= 0 || op.a > 100 || op.a % op.b !== 0 || op.a / op.b > 10 || op.b > 10) {
            fail('G3.OA_DIV_WITHIN_100', `${op.raw} outside 3.OA exact division within 100`);
          }
        }
      }
    }

    // 3.NBT.A.1-2: round nearest 10/100, add/sub within 1,000
    if (hasStandard(standard, '3.NBT.A')) {
      for (const op of extractBinaryOps(prompt)) {
        if (op.op === '+' && op.a + op.b > 1000) {
          fail('G3.NBT.A.2_SUM_OVER_1000', `${op.raw} sum ${op.a + op.b} > 1000`);
        }
        if (op.op === '-' && (op.a > 1000 || op.a - op.b < 0)) {
          fail('G3.NBT.A.2_SUB_BOUNDS', `${op.raw} outside 0..1000`);
        }
      }
      if (hasStandard(standard, '3.NBT.A.1') && /\bnearest\b/i.test(prompt)) {
        const nearestMatch = /\bnearest\s+(10|100|1,?000)\b/i.exec(prompt);
        if (nearestMatch && nearestMatch[1].replace(/,/g, '') === '1000') {
          fail('G3.NBT.A.1_ROUND_PLACE', `3.NBT.A.1 only rounds to nearest 10 or 100, found nearest 1000`);
        }
      }
    }

    // 3.NF.A: denominators STRICTLY in {2, 3, 4, 6, 8} (or 1 only for k/1 equivalence)
    if (hasStandard(standard, '3.NF')) {
      for (const f of extractFractions(fullText)) {
        if (f.den === 1) {
          const isEquivPrompt = /equivalent|=\s*\?|\?\s*\//i.test(prompt);
          if (!isEquivPrompt) {
            fail('G3.NF.A_DEN_1', `Fraction "${f.raw}" has denominator 1 outside equivalence`);
          }
        } else if (!G3_LEGAL_DENS.has(f.den)) {
          fail('G3.NF.A_ILLEGAL_DENOM', `Grade 3 fraction "${f.raw}" has illegal denominator ${f.den} (allowed: 2,3,4,6,8)`);
        }
      }
    }

    // 3.MD.B.3: scaled graphs scale in {2, 5, 10}
    if (hasStandard(standard, '3.MD.B.3') && visual?.kind === 'g3-scaled-graphs') {
      if (![2, 5, 10].includes(visual.scale)) {
        fail('G3.MD.B.3_SCALE', `Graph scale ${visual.scale} not in {2, 5, 10}`);
      }
    }

    // 3.MD.B.4: halves and quarter inches ONLY (denominators 2 or 4)
    if (hasStandard(standard, '3.MD.B.4')) {
      for (const f of extractFractions(fullText)) {
        if (f.den !== 2 && f.den !== 4) {
          fail('G3.MD.B.4_RULER_DENOM', `3.MD.B.4 measurement "${f.raw}" must use halves or quarter inches (den 2 or 4)`);
        }
      }
    }

    // 3.MD.C / D: whole-number area / perimeter
    if (hasStandard(standard, '3.MD.C') || hasStandard(standard, '3.MD.D')) {
      if (answer !== undefined && /^\d+(?:\.\d+)?$/.test(answer.trim())) {
        const val = Number.parseFloat(answer.trim());
        if (!Number.isInteger(val) || val <= 0) {
          fail('G3.MD.CD_WHOLE', `Area/perimeter answer "${answer}" must be positive whole number`);
        }
      }
    }
  }

  // =========================================================================
  // GRADE 4 (grade === 4)
  // =========================================================================
  if (grade === 4) {
    // 4.OA.B.4: factors/primes/multiples in 1..100 (ignore 0 in "0–N" number-line range labels)
    if (hasStandard(standard, '4.OA.B.4')) {
      const cleaned4Oa = prompt.replace(/\(\s*0\s*[–-]\s*\d+\s*\)/g, ' ');
      for (const n of extractNumbers(cleaned4Oa)) {
        if (n < 1 || n > 100 || !Number.isInteger(n)) {
          fail('G4.OA.B.4_RANGE', `4.OA.B.4 number ${n} outside 1..100`);
        }
      }
    }

    // 4.NBT: <= 1,000,000; 4.NBT.B.5 max 4x1 or 2x2; 4.NBT.B.6 max 4-digit ÷ 1-digit (1..9)
    if (hasStandard(standard, '4.NBT')) {
      for (const n of extractNumbers(fullText)) {
        if (n > 1_000_000) {
          fail('G4.NBT_OVER_1M', `Value ${n} exceeds 1,000,000`);
        }
      }
      if (hasStandard(standard, '4.NBT.B.5')) {
        for (const op of extractBinaryOps(prompt)) {
          if (op.op === '×') {
            const d1 = String(Math.floor(op.a)).length;
            const d2 = String(Math.floor(op.b)).length;
            const valid4x1 = (d1 <= 4 && d2 === 1) || (d2 <= 4 && d1 === 1);
            const valid2x2 = d1 <= 2 && d2 <= 2;
            if (!valid4x1 && !valid2x2) {
              fail('G4.NBT.B.5_MULT_DIMS', `4.NBT.B.5 multiplication "${op.raw}" exceeds 4×1 or 2×2`);
            }
          }
        }
      }
      if (hasStandard(standard, '4.NBT.B.6')) {
        for (const op of extractBinaryOps(prompt)) {
          if (op.op === '÷') {
            if (op.a > 9999 || op.b < 1 || op.b > 9) {
              fail('G4.NBT.B.6_DIV_DIMS', `4.NBT.B.6 division "${op.raw}" exceeds 4-digit ÷ 1-digit (1..9)`);
            }
          }
        }
      }
    }

    // 4.NF.A.1-2: denominators {2,3,4,5,6,8,10,12,100} (check prompt + answer operands, not hint common-denom explanations like 10/15)
    if (hasStandard(standard, '4.NF.A')) {
      for (const f of extractFractions(promptAndAnswer)) {
        if (!G4_LEGAL_DENS.has(f.den)) {
          fail('G4.NF.A_ILLEGAL_DENOM', `4.NF.A fraction "${f.raw}" has illegal denominator ${f.den}`);
        }
      }
    }

    // 4.NF.B.3: add/subtract fractions & mixed numbers STRICTLY with like denominators (d1 === d2)
    if (hasStandard(standard, '4.NF.B.3')) {
      for (const fop of extractFractionBinaryOps(prompt)) {
        if (fop.op === '+' || fop.op === '-') {
          if (fop.a.den !== fop.b.den) {
            fail('G4.NF.B.3_UNLIKE_DENOM', `4.NF.B.3 requires like denominators, found "${fop.raw}"`);
          }
          if (fop.op === '-' && fop.a.improperNum < fop.b.improperNum) {
            fail('G4.NF.B.3_NEGATIVE_DIFF', `4.NF.B.3 subtraction "${fop.raw}" produces negative result`);
          }
        }
      }
      for (const f of extractFractions(prompt)) {
        if (!G4_LEGAL_DENS.has(f.den)) {
          fail('G4.NF.B.3_ILLEGAL_DENOM', `4.NF.B.3 fraction "${f.raw}" has illegal denominator ${f.den}`);
        }
      }
    }

    // 4.NF.B.4: whole × fraction only
    if (hasStandard(standard, '4.NF.B.4')) {
      for (const fop of extractFractionBinaryOps(prompt)) {
        if (fop.op === '×') {
          fail('G4.NF.B.4_FRAC_X_FRAC', `4.NF.B.4 allows whole × fraction only, found "${fop.raw}"`);
        }
      }
    }

    // 4.NF.C.5-7: tenths/hundredths (<= 2 decimal places)
    if (hasStandard(standard, '4.NF.C')) {
      for (const d of extractDecimals(fullText)) {
        if (d.fracPart.length > 2) {
          fail('G4.NF.C_DECIMAL_PLACES', `4.NF.C decimal "${d.raw}" has ${d.fracPart.length} > 2 decimal places`);
        }
      }
      for (const f of extractFractions(fullText)) {
        if (f.den !== 10 && f.den !== 100) {
          fail('G4.NF.C_DENOM', `4.NF.C fraction "${f.raw}" must have denominator 10 or 100`);
        }
      }
    }

    // 4.MD.C: whole-degree angles 0..360
    if (hasStandard(standard, '4.MD.C')) {
      const degRe = /(\d+(?:\.\d+)?)\s*°/g;
      let dm: RegExpExecArray | null;
      while ((dm = degRe.exec(fullText)) !== null) {
        const deg = Number.parseFloat(dm[1]);
        if (!Number.isInteger(deg) || deg < 0 || deg > 360) {
          fail('G4.MD.C_ANGLE_BOUNDS', `Angle ${deg}° outside whole-degree 0..360`);
        }
      }
    }
  }

  // =========================================================================
  // GRADE 5 (grade === 5)
  // =========================================================================
  if (grade === 5) {
    // 5.OA.B.3 / 5.G.A.1-2: Quadrant I (x >= 0, y >= 0, 0..10)
    if (hasStandard(standard, '5.G.A') || hasStandard(standard, '5.OA.B.3')) {
      const pairRe = /\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/g;
      let pm: RegExpExecArray | null;
      while ((pm = pairRe.exec(fullText)) !== null) {
        const x = Number.parseFloat(pm[1]);
        const y = Number.parseFloat(pm[2]);
        if (x < 0 || y < 0 || x > 10 || y > 10) {
          fail('G5.G.A_QUADRANT_I', `Coordinate (${x}, ${y}) outside Quadrant I 0..10`);
        }
      }
    }

    // 5.NBT.A.3-4: <= 3 decimal places
    if (hasStandard(standard, '5.NBT.A.3') || hasStandard(standard, '5.NBT.A.4')) {
      for (const d of extractDecimals(fullText)) {
        if (d.fracPart.length > 3) {
          fail('G5.NBT.A_DECIMAL_PLACES', `5.NBT.A decimal "${d.raw}" has ${d.fracPart.length} > 3 decimal places`);
        }
      }
    }

    // 5.NBT.A.2: powers of 10 (10^1..10^5)
    if (hasStandard(standard, '5.NBT.A.2')) {
      const powRe = /10\s*\^\s*(\d+)|10([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g;
      let pm: RegExpExecArray | null;
      while ((pm = powRe.exec(fullText)) !== null) {
        const expStr = pm[1] ?? pm[2].replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (ch) => String('⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(ch)));
        const exp = Number.parseInt(expStr, 10);
        if (exp < 1 || exp > 5) {
          fail('G5.NBT.A.2_EXPONENT', `Exponent ${exp} outside 1..5 in "${pm[0]}"`);
        }
      }
    }

    // 5.NBT.B.6: up to 4-digit ÷ 2-digit whole division
    if (hasStandard(standard, '5.NBT.B.6')) {
      for (const op of extractBinaryOps(prompt)) {
        if (op.op === '÷') {
          if (!Number.isInteger(op.a) || !Number.isInteger(op.b) || op.a > 9999 || op.b < 10 || op.b > 99) {
            fail('G5.NBT.B.6_DIV_DIMS', `5.NBT.B.6 division "${op.raw}" outside up to 4-digit ÷ 2-digit`);
          }
        }
      }
    }

    // 5.NBT.B.7: decimal ops to hundredths (operands <= 2 decimal places; skip 5.NBT.A compare/round prompts when tag is combined)
    if (hasStandard(standard, '5.NBT.B.7')) {
      const isCompareOrRound5A =
        hasStandard(standard, '5.NBT.A') &&
        !/[+\-−×÷]/.test(prompt) &&
        /\b(?:round(?:ing|s)?|compare|decimal forms|decimal cards|tenths|hundredths|thousandths)\b/i.test(prompt);
      if (!isCompareOrRound5A) {
        for (const d of extractDecimals(prompt)) {
          if (d.fracPart.length > 2) {
            fail('G5.NBT.B.7_OPERAND_PLACES', `5.NBT.B.7 operand "${d.raw}" has ${d.fracPart.length} > 2 decimal places`);
          }
        }
        if (answer !== undefined) {
          for (const d of extractDecimals(answer)) {
            if (d.fracPart.length > 4) {
              fail('G5.NBT.B.7_ANS_PLACES', `5.NBT.B.7 answer "${d.raw}" has ${d.fracPart.length} decimal places`);
            }
          }
        }
      }
    }

    // 5.NF.A.1-2: non-negative unlike fraction ops
    if (hasStandard(standard, '5.NF.A')) {
      for (const fop of extractFractionBinaryOps(prompt)) {
        if (fop.op === '-' && fop.a.improperNum * fop.b.den < fop.b.improperNum * fop.a.den) {
          fail('G5.NF.A_NEGATIVE_DIFF', `5.NF.A subtraction "${fop.raw}" produces negative result`);
        }
      }
    }

    // 5.NF.B.7: STRICTLY unit-fraction (1/d, num === 1, d >= 2) ÷ non-zero whole OR non-zero whole ÷ unit-fraction (1/d)
    // NEVER general fraction ÷ fraction!
    if (hasStandard(standard, '5.NF.B.7')) {
      for (const fop of extractFractionBinaryOps(prompt)) {
        if (fop.op === '÷') {
          fail('G5.NF.B.7_FRAC_DIV_FRAC', `5.NF.B.7 forbids fraction ÷ fraction, found "${fop.raw}"`);
        }
      }
      const mixedDivFracRe = /(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)\s*÷\s*(\d+)|(\d+)\s*÷\s*(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)/g;
      let mdm: RegExpExecArray | null;
      while ((mdm = mixedDivFracRe.exec(prompt)) !== null) {
        if (mdm[2] !== undefined) {
          const wholePart = mdm[1] ? Number.parseInt(mdm[1], 10) : 0;
          const num = Number.parseInt(mdm[2], 10);
          const den = Number.parseInt(mdm[3], 10);
          const w = Number.parseInt(mdm[4], 10);
          if (wholePart !== 0 || num !== 1 || den < 2 || w <= 0) {
            fail('G5.NF.B.7_NOT_UNIT_DIV_WHOLE', `5.NF.B.7 requires unit fraction (1/d, d>=2) ÷ non-zero whole, found "${mdm[0]}"`);
          }
        } else if (mdm[5] !== undefined) {
          const w = Number.parseInt(mdm[5], 10);
          const wholePart = mdm[6] ? Number.parseInt(mdm[6], 10) : 0;
          const num = Number.parseInt(mdm[7], 10);
          const den = Number.parseInt(mdm[8], 10);
          if (w <= 0 || wholePart !== 0 || num !== 1 || den < 2) {
            fail('G5.NF.B.7_NOT_WHOLE_DIV_UNIT', `5.NF.B.7 requires non-zero whole ÷ unit fraction (1/d, d>=2), found "${mdm[0]}"`);
          }
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 48 Worksheet Builders Registry
// ---------------------------------------------------------------------------

const WORKSHEET_BUILDERS: Array<{ path: string; grade: GradeId; build: () => WorksheetSpec }> = [
  // Grade K
  { path: '/gk/unit-1/counting-10', grade: 0, build: buildGkCounting10Worksheet },
  { path: '/gk/unit-2/compare-numbers', grade: 0, build: buildGkCompareNumbersWorksheet },
  { path: '/gk/unit-3/flat-shapes', grade: 0, build: buildGkFlatShapesWorksheet },
  { path: '/gk/unit-4/add-sub-stories', grade: 0, build: buildGkAddSubStoriesWorksheet },
  { path: '/gk/unit-5/make-10', grade: 0, build: buildGkMake10Worksheet },
  { path: '/gk/unit-6/teen-numbers', grade: 0, build: buildGkTeenNumbersWorksheet },
  { path: '/gk/unit-7/solid-shapes-measure', grade: 0, build: buildGkSolidShapesMeasureWorksheet },
  // Grade 1
  { path: '/g1/unit-1/add-sub-data', grade: 1, build: buildG1AddSubDataWorksheet },
  { path: '/g1/unit-2/story-problems', grade: 1, build: buildG1StoryProblemsWorksheet },
  { path: '/g1/unit-3/within-20', grade: 1, build: buildG1Within20Worksheet },
  { path: '/g1/unit-4/numbers-to-99', grade: 1, build: buildG1NumbersTo99Worksheet },
  { path: '/g1/unit-5/adding-within-100', grade: 1, build: buildG1AddingWithin100Worksheet },
  { path: '/g1/unit-6/length-measurement', grade: 1, build: buildG1LengthMeasurementWorksheet },
  { path: '/g1/unit-7/geometry-time', grade: 1, build: buildG1GeometryTimeWorksheet },
  // Grade 2
  { path: '/g2/unit-1/add-sub-data', grade: 2, build: buildG2AddSubDataWorksheet },
  { path: '/g2/unit-2/add-sub-100', grade: 2, build: buildG2AddSub100Worksheet },
  { path: '/g2/unit-3/measuring-length', grade: 2, build: buildG2MeasuringLengthWorksheet },
  { path: '/g2/unit-4/number-line-ops', grade: 2, build: buildG2NumberLineOpsWorksheet },
  { path: '/g2/unit-5/numbers-to-1000', grade: 2, build: buildG2NumbersTo1000Worksheet },
  { path: '/g2/unit-6/geometry-time-money', grade: 2, build: buildG2GeometryTimeMoneyWorksheet },
  { path: '/g2/unit-7/add-sub-1000-arrays', grade: 2, build: buildG2AddSub1000ArraysWorksheet },
  // Grade 3
  { path: '/g3/unit-1/equal-groups', grade: 3, build: buildG3EqualGroupsWorksheet },
  { path: '/g3/unit-1/scaled-graphs', grade: 3, build: buildG3ScaledGraphsWorksheet },
  { path: '/g3/unit-2/area-multiplication', grade: 3, build: buildG3AreaMultiplicationWorksheet },
  { path: '/g3/unit-3/add-sub-1000', grade: 3, build: buildG3AddSub1000Worksheet },
  { path: '/g3/unit-4/multiplication-division', grade: 3, build: buildG3MultiplicationDivisionWorksheet },
  { path: '/g3/unit-5/fractions-number-line', grade: 3, build: buildG3FractionsNumberLineWorksheet },
  { path: '/g3/unit-6/measurement-time', grade: 3, build: buildG3MeasurementTimeWorksheet },
  { path: '/g3/unit-7/shapes-perimeter', grade: 3, build: buildG3ShapesPerimeterWorksheet },
  // Grade 4
  { path: '/g4/unit-1/factors-multiples', grade: 4, build: buildG4FactorsMultiplesWorksheet },
  { path: '/g4/unit-2/fraction-equivalence', grade: 4, build: buildG4FractionEquivalenceWorksheet },
  { path: '/g4/unit-3/fraction-operations', grade: 4, build: buildG4FractionOperationsWorksheet },
  { path: '/g4/unit-4/place-value-decimals', grade: 4, build: buildG4PlaceValueDecimalsWorksheet },
  { path: '/g4/unit-5/comparison-measurement', grade: 4, build: buildG4ComparisonMeasurementWorksheet },
  { path: '/g4/unit-6/multi-digit-ops', grade: 4, build: buildG4MultiDigitOpsWorksheet },
  { path: '/g4/unit-7/angles-shapes', grade: 4, build: buildG4AnglesShapesWorksheet },
  // Grade 5
  { path: '/unit-1/volume', grade: 5, build: buildVolumeWorksheet },
  { path: '/unit-2/fractions-division', grade: 5, build: buildFractionsDivisionWorksheet },
  { path: '/unit-3/fraction-ops', grade: 5, build: buildFractionsOpsWorksheet },
  { path: '/unit-4/multiply', grade: 5, build: buildWholeMultiplyWorksheet },
  { path: '/division', grade: 5, build: buildBoxDivisionWorksheet },
  { path: '/decimals/place-value', grade: 5, build: buildDecimalsPlaceValueWorksheet },
  { path: '/decimals/add-subtract', grade: 5, build: buildDecimalsAddSubWorksheet },
  { path: '/unit-6/unlike-fractions', grade: 5, build: buildFractionsUnlikeWorksheet },
  { path: '/unit-6/powers-of-10', grade: 5, build: buildPowersOfTenWorksheet },
  { path: '/decimals/multiply', grade: 5, build: buildDecimalsMultiplyWorksheet },
  { path: '/decimals/divide', grade: 5, build: buildDecimalsDivideWorksheet },
  { path: '/unit-7/coordinate-plane', grade: 5, build: buildCoordinatePlaneWorksheet },
];

function getStudioStandardTag(path: string, subtitle: string): string {
  for (const g of GRADE_LIST) {
    for (const u of g.units) {
      const studio = u.studios.find((s) => s.path === path);
      if (studio) return studio.standardTag;
    }
  }
  const m = /\(([^)]+)\)/.exec(subtitle);
  return m ? m[1] : '';
}

function getWorksheetProblemStandard(p: WorksheetProblem, fallbackStd: string): string {
  // Some worksheets vary across multiple standards in one sheet (e.g. 5.NF.B.4b vs 5.NF.B.5 vs 5.NF.B.7, or 1.NBT.C.4-6)
  if (p.visual?.kind === 'fractions-ops') {
    if (p.visual.variant === 'area') return '5.NF.B.4b';
    if (p.visual.variant === 'scaling') return '5.NF.B.5';
    if (p.visual.variant === 'unit-div') return '5.NF.B.7';
  }
  if (p.visual?.kind === 'clock-face' && fallbackStd.includes('1.MD.B.3')) return '1.MD.B.3';
  if (p.visual?.kind === 'k2-shape-diagram' && p.visual.variant === 'equal-shares' && fallbackStd.includes('1.G.A.3')) {
    return '1.G.A.3';
  }
  if (p.visual?.kind === 'k2-shape-diagram' && p.visual.variant === 'equal-shares' && fallbackStd.includes('2.G.A.3')) {
    return '2.G.A.3';
  }
  return fallbackStd;
}

// ---------------------------------------------------------------------------
// Audit Test Suites
// ---------------------------------------------------------------------------

describe('Grade-Level CCSS Scope & Domain-Bounds Audit (Grades K–5)', () => {
  it('1. Audits all 48 worksheet.ts builders × 5 runs each', () => {
    expect(WORKSHEET_BUILDERS).toHaveLength(48);
    const violations: string[] = [];

    for (const entry of WORKSHEET_BUILDERS) {
      for (let run = 1; run <= 5; run++) {
        const sheet = entry.build();
        const fallbackStd = getStudioStandardTag(entry.path, sheet.subtitle);
        for (const p of sheet.problems) {
          const std = getWorksheetProblemStandard(p, fallbackStd);
          auditCcssItem(
            {
              source: `worksheet:${entry.path}`,
              grade: entry.grade,
              standard: std,
              seed: run,
              prompt: p.prompt,
              answer: p.answer,
              hint: p.stepsSummary,
              visual: p.visual,
            },
            violations
          );
        }
      }
    }

    expect(
      violations,
      `Found ${violations.length} worksheet CCSS violation(s):\n${violations.slice(0, 50).join('\n')}`
    ).toEqual([]);
  });

  it('2. Audits all 48 Exit Ticket topics × 30 seeds (count = 5)', () => {
    expect(EXIT_TICKET_TOPICS).toHaveLength(48);
    const violations: string[] = [];

    for (const meta of EXIT_TICKET_TOPICS) {
      for (let s = 0; s < 30; s++) {
        const seed = 50000 + s * 97;
        const questions = generateExitTicket(meta.id, 5, seed);
        for (const q of questions) {
          auditCcssItem(
            {
              source: `exitTicket:${meta.id}:${q.id}`,
              grade: meta.grade,
              standard: q.standard,
              seed,
              prompt: q.prompt,
              answer: q.expectedDisplay,
              hint: q.hint,
              choices: q.choices,
            },
            violations
          );
        }
      }
    }

    expect(
      violations,
      `Found ${violations.length} Exit Ticket CCSS violation(s):\n${violations.slice(0, 50).join('\n')}`
    ).toEqual([]);
  });

  it('3. Audits Review Packets across all 6 grades × 3 unit sets × 5 seeds', () => {
    const unitSets: readonly (readonly ReviewUnitId[])[] = [
      ['unit-1', 'unit-2', 'unit-3'],
      ['unit-4', 'unit-5'],
      ['unit-6', 'unit-7'],
    ];
    const violations: string[] = [];

    for (const g of GRADE_LIST) {
      for (const units of unitSets) {
        for (let s = 0; s < 5; s++) {
          const seed = 202600 + g.grade * 1000 + s * 31;
          const packet = generateReviewPacket({
            grade: g.grade,
            units: [...units],
            count: 8,
            seed,
          });
          expect(packet.grade).toBe(g.grade);
          for (const p of packet.problems) {
            auditCcssItem(
              {
                source: `reviewPacket:g${g.grade === 0 ? 'k' : g.grade}:${p.unitId}`,
                grade: g.grade,
                standard: p.standard,
                seed,
                prompt: p.prompt,
                answer: p.expectedDisplay,
                hint: p.hint,
                choices: p.choices,
              },
              violations
            );
          }
        }
      }
    }

    expect(
      violations,
      `Found ${violations.length} Review Packet CCSS violation(s):\n${violations.slice(0, 50).join('\n')}`
    ).toEqual([]);
  });

  it('4. Audits buildWordProblem across all 48+ studio kinds × 10 seeds', () => {
    const rng = makeSeededRng(771133);
    const makeSpecs = (): Array<() => WordProblemSpec> => [
      // Kindergarten
      () => ({ kind: 'gk-counting-10', sub: rng() < 0.5 ? 'count' : 'count-forward', count: 1 + Math.floor(rng() * 9), start: 1 + Math.floor(rng() * 5), itemWord: 'apples' }),
      () => ({ kind: 'gk-compare-numbers', sub: rng() < 0.5 ? 'compare-groups' : 'compare-numerals', a: 1 + Math.floor(rng() * 9), b: 1 + Math.floor(rng() * 9), itemA: 'bears', itemB: 'frogs' }),
      () => ({ kind: 'gk-flat-shapes', sub: 'identify', shapeName: 'Triangle', sides: 3 }),
      () => ({ kind: 'gk-flat-shapes', sub: 'position', shapeName: 'Square', sides: 4, positionWord: 'above' }),
      () => {
        const op = rng() < 0.5 ? 'add' : 'sub';
        const a = op === 'add' ? 1 + Math.floor(rng() * 5) : 3 + Math.floor(rng() * 7);
        const b = op === 'add' ? 1 + Math.floor(rng() * (10 - a)) : 1 + Math.floor(rng() * (a - 1));
        return { kind: 'gk-add-sub-stories', op, a, b };
      },
      () => {
        const partA = 1 + Math.floor(rng() * 9);
        return { kind: 'gk-make-10', sub: 'make-10', whole: 10, partA };
      },
      () => {
        const whole = 5 + Math.floor(rng() * 5);
        return { kind: 'gk-make-10', sub: 'decompose', whole, partA: 1 + Math.floor(rng() * (whole - 1)) };
      },
      () => ({ kind: 'gk-teen-numbers', sub: 'compose', ones: 1 + Math.floor(rng() * 9) }),
      () => {
        const ones = 1 + Math.floor(rng() * 9);
        return { kind: 'gk-teen-numbers', sub: 'count-to-20', ones, count: 10 + ones };
      },
      () => ({ kind: 'gk-solid-shapes-measure', sub: 'solid-shape', labelA: 'Cube' }),
      () => ({ kind: 'gk-solid-shapes-measure', sub: 'compare-measure', labelA: 'pencil', countA: 2 + Math.floor(rng() * 7), attribute: 'longer' }),
      () => ({ kind: 'gk-solid-shapes-measure', sub: 'sort-count', labelA: 'Cubes', countA: 2 + Math.floor(rng() * 7) }),
      // Grade 1
      () => {
        const op = rng() < 0.5 ? 'add' : 'sub';
        const a = op === 'add' ? 2 + Math.floor(rng() * 5) : 4 + Math.floor(rng() * 6);
        const b = op === 'add' ? 1 + Math.floor(rng() * (10 - a)) : 1 + Math.floor(rng() * (a - 1));
        return { kind: 'g1-add-sub-data', sub: 'within-10', op, a, b };
      },
      () => ({ kind: 'g1-add-sub-data', sub: 'data', title: 'Favorite Lunch', catA: 'Pizza', countA: 3 + Math.floor(rng() * 6), catB: 'Tacos', countB: 1 + Math.floor(rng() * 5) }),
      () => ({ kind: 'g1-story-problems', sub: 'bond', bondKind: 'unknown-addend', a: 5 + Math.floor(rng() * 5), b: 11 + Math.floor(rng() * 7) }),
      () => ({ kind: 'g1-story-problems', sub: 'balance', leftText: '5 + 4', rightText: '6 + 3' }),
      () => ({ kind: 'g1-within-20', op: 'add', a: 6 + Math.floor(rng() * 6), b: 2 + Math.floor(rng() * 7) }),
      () => ({ kind: 'g1-numbers-to-99', sub: 'tens-ones', a: 12 + Math.floor(rng() * 85) }),
      () => ({ kind: 'g1-numbers-to-99', sub: 'compare', a: 15 + Math.floor(rng() * 40), b: 56 + Math.floor(rng() * 40) }),
      () => ({ kind: 'g1-adding-within-100', sub: 'make-new-ten', a: 24 + Math.floor(rng() * 40), b: 6 + Math.floor(rng() * 4) }),
      () => ({ kind: 'g1-adding-within-100', sub: 'ten-more-less', a: 25 + Math.floor(rng() * 60), b: 10 }),
      () => ({ kind: 'g1-length-measurement', sub: 'order-three', lenA: 3, lenB: 6, lenC: 9 }),
      () => ({ kind: 'g1-length-measurement', sub: 'unit-cubes', lenA: 4 + Math.floor(rng() * 8), itemLabel: 'crayon' }),
      () => ({ kind: 'g1-geometry-time', sub: 'shares', label: 'Circle', valueA: 4, valueB: 1 }),
      () => ({ kind: 'g1-geometry-time', sub: 'time', label: 'Math Time', valueA: 1 + Math.floor(rng() * 11), valueB: rng() < 0.5 ? 0 : 30 }),
      // Grade 2
      () => ({ kind: 'g2-add-sub-data', sub: 'within-20', op: 'add', a: 7 + Math.floor(rng() * 6), b: 3 + Math.floor(rng() * 5) }),
      () => ({ kind: 'g2-add-sub-data', sub: 'graph', title: 'Class Pets', catA: 'Dogs', countA: 4 + Math.floor(rng() * 6), catB: 'Cats', countB: 2 + Math.floor(rng() * 5) }),
      () => ({ kind: 'g2-add-sub-100', op: rng() < 0.5 ? 'add' : 'sub', a: 45 + Math.floor(rng() * 35), b: 12 + Math.floor(rng() * 20) }),
      () => ({ kind: 'g2-measuring-length', sub: rng() < 0.5 ? 'measure' : 'compare', unit: rng() < 0.5 ? 'in' : 'cm', lenA: 8 + Math.floor(rng() * 6), lenB: 3 + Math.floor(rng() * 4), itemLabel: 'crayon' }),
      () => ({ kind: 'g2-number-line-ops', op: rng() < 0.5 ? 'add' : 'sub', start: 40 + Math.floor(rng() * 30), change: 12 + Math.floor(rng() * 18) }),
      () => ({ kind: 'g2-numbers-to-1000', sub: 'place-value', a: 120 + Math.floor(rng() * 800) }),
      () => ({ kind: 'g2-numbers-to-1000', sub: 'skip-count', a: 100 + Math.floor(rng() * 600), step: 10 }),
      () => ({ kind: 'g2-numbers-to-1000', sub: 'compare', a: 200 + Math.floor(rng() * 300), b: 500 + Math.floor(rng() * 400) }),
      () => ({ kind: 'g2-geometry-time-money', sub: 'time', label: 'Art Class', valueA: 1 + Math.floor(rng() * 11), valueB: Math.floor(rng() * 12) * 5 }),
      () => ({ kind: 'g2-geometry-time-money', sub: 'money', label: 'coins', valueA: 25 + Math.floor(rng() * 70) }),
      () => ({ kind: 'g2-geometry-time-money', sub: 'shares', label: 'thirds', valueA: 3, valueB: 2 }),
      () => ({ kind: 'g2-add-sub-1000-arrays', sub: 'add-sub-1000', op: 'add', a: 200 + Math.floor(rng() * 300), b: 100 + Math.floor(rng() * 300) }),
      () => ({ kind: 'g2-add-sub-1000-arrays', sub: 'odd-even', a: 4 + Math.floor(rng() * 16) }),
      () => ({ kind: 'g2-add-sub-1000-arrays', sub: 'arrays', a: 2 + Math.floor(rng() * 4), b: 2 + Math.floor(rng() * 4) }),
      // Grade 3
      () => ({ kind: 'g3-equal-groups', groups: 2 + Math.floor(rng() * 8), size: 2 + Math.floor(rng() * 8), containerLabel: 'bags', itemLabel: 'apples' }),
      () => ({ kind: 'g3-scaled-graphs', title: 'Favorite Fruit', scale: 5, categoryLabel: 'Apples', iconCount: 2 + Math.floor(rng() * 6), unitWord: 'students' }),
      () => ({ kind: 'g3-area-multiplication', sub: 'tiling', rows: 2 + Math.floor(rng() * 7), cols: 2 + Math.floor(rng() * 7) }),
      () => ({ kind: 'g3-area-multiplication', sub: 'distributive', rows: 3 + Math.floor(rng() * 5), cols: 6 + Math.floor(rng() * 3), splitCol: 3 }),
      () => ({ kind: 'g3-area-multiplication', sub: 'composite', outerRows: 6, outerCols: 7, cutRows: 2, cutCols: 3 }),
      () => ({ kind: 'g3-add-sub-1000', sub: 'round', value: 120 + Math.floor(rng() * 700), nearest: rng() < 0.5 ? 10 : 100 }),
      () => ({ kind: 'g3-add-sub-1000', sub: 'add', a: 150 + Math.floor(rng() * 300), b: 150 + Math.floor(rng() * 300) }),
      () => ({ kind: 'g3-add-sub-1000', sub: 'sub', a: 600 + Math.floor(rng() * 350), b: 120 + Math.floor(rng() * 350) }),
      () => {
        const a = 2 + Math.floor(rng() * 8);
        const b = 2 + Math.floor(rng() * 8);
        return { kind: 'g3-multiplication-division', sub: 'share', total: a * b, knownA: a };
      },
      () => ({ kind: 'g3-fractions-number-line', sub: 'number-line', num: 1 + Math.floor(rng() * 3), den: 4 }),
      () => ({ kind: 'g3-fractions-number-line', sub: 'equivalence', numA: 1, denA: 3, denB: 6 }),
      () => ({ kind: 'g3-fractions-number-line', sub: 'compare', aLabel: '3/4', bLabel: '5/8' }),
      () => ({ kind: 'g3-measurement-time', sub: 'time', startLabel: '2:15', elapsedMinutes: 25 }),
      () => ({ kind: 'g3-measurement-time', sub: 'ruler-plot', measureLabel: '2 3/4' }),
      () => ({ kind: 'g3-measurement-time', sub: 'volume-mass', value: 350, unit: 'mL', secondValue: 200 }),
      () => ({ kind: 'g3-shapes-perimeter', sub: 'classify', shapeName: 'Rhombus' }),
      () => ({ kind: 'g3-shapes-perimeter', sub: 'perimeter', shapeName: 'Rectangle', sidesLabel: '8, 5, 8, 5' }),
      () => ({ kind: 'g3-shapes-perimeter', sub: 'missing-side', shapeName: 'Triangle', knownPerimeter: 21, knownSidesLabel: '6, 8' }),
      () => ({ kind: 'g3-shapes-perimeter', sub: 'area-perim', rectALabel: '2 × 6', rectBLabel: '3 × 4' }),
      // Grade 4
      () => ({ kind: 'g4-factors-multiples', sub: 'factors', target: 12 + Math.floor(rng() * 36) }),
      () => ({ kind: 'g4-factors-multiples', sub: 'prime', value: 11 + Math.floor(rng() * 25) }),
      () => ({ kind: 'g4-factors-multiples', sub: 'multiples', a: 4, b: 6 }),
      () => ({ kind: 'g4-fraction-equivalence', sub: 'equivalent', num: 2, den: 3, targetDen: 12 }),
      () => ({ kind: 'g4-fraction-equivalence', sub: 'benchmarks', num: 5, den: 8 }),
      () => ({ kind: 'g4-fraction-equivalence', sub: 'compare', aLabel: '2/3', bLabel: '3/5' }),
      () => ({ kind: 'g4-fraction-operations', sub: 'add-sub', op: 'add', aLabel: '3/5', bLabel: '4/5' }),
      () => ({ kind: 'g4-fraction-operations', sub: 'mixed', op: 'sub', aLabel: '3 1/5', bLabel: '1 3/5' }),
      () => ({ kind: 'g4-fraction-operations', sub: 'whole-times', k: 3, fracLabel: '2/5' }),
      () => ({ kind: 'g4-place-value-decimals', sub: 'place-value', value: 45820 }),
      () => ({ kind: 'g4-place-value-decimals', sub: 'round-whole', value: 348200, roundTo: 10000 }),
      () => ({ kind: 'g4-place-value-decimals', sub: 'decimals', tenthsOrA: '0.4', hundredthsOrB: '0.38', decKind: 'compare' }),
      () => ({ kind: 'g4-comparison-measurement', sub: 'times-as-many', base: 4, times: 5, unknown: 'total' }),
      () => ({ kind: 'g4-comparison-measurement', sub: 'conversion', major: 4, fromUnit: 'm', toUnit: 'cm', minor: 25 }),
      () => ({ kind: 'g4-multi-digit-ops', sub: 'multiply', a: 234, b: 6 }),
      () => ({ kind: 'g4-multi-digit-ops', sub: 'divide', dividend: 1428, divisor: 4 }),
      () => ({ kind: 'g4-angles-shapes', sub: 'protractor', deg: 65 }),
      () => ({ kind: 'g4-angles-shapes', sub: 'angle-sums', partA: 35, partB: 55, total: 90, unknown: 'total' }),
      () => ({ kind: 'g4-angles-shapes', sub: 'shapes-symmetry', shapeName: 'Rectangle' }),
      // Grade 5
      () => ({ kind: 'volume', l: 4, w: 3, h: 5 }),
      () => ({ kind: 'fractions-division', sub: 'fair-share', a: 3, b: 4 }),
      () => ({ kind: 'fractions-division', sub: 'whole-frac', w: 4, n: 2, d: 3 }),
      () => ({ kind: 'fractions-ops', sub: 'area', aLabel: '2/3', bLabel: '3/4' }),
      () => ({ kind: 'fractions-ops', sub: 'scaling', startValue: '8', factorLabel: '3/4' }),
      () => ({ kind: 'fractions-ops', sub: 'unit-div', divKind: 'whole-by-unit', whole: 3, unitDen: 4 }),
      () => ({ kind: 'whole-multiply', a: 234, b: 45 }),
      () => ({ kind: 'box-division', dividend: 768, divisor: 24 }),
      () => ({ kind: 'decimals-place-value', sub: 'shift', input: '3.4', factorLabel: '× 100', shift: 2 }),
      () => ({ kind: 'decimals-place-value', sub: 'round', value: '4.672', targetLabel: 'Tenth' }),
      () => ({ kind: 'decimals-add-sub', op: 'sub', a: '5.42', b: '1.78' }),
      () => ({ kind: 'fractions-unlike', op: 'add', aLabel: '2/3', bLabel: '1/4' }),
      () => ({ kind: 'powers-of-ten', sub: 'exponents', input: '4.75', op: 'mul', exp: 2, powerSymbol: '10²' }),
      () => ({ kind: 'decimals-multiply', a: '2.4', b: '1.3' }),
      () => ({ kind: 'decimals-divide', dividend: '6.48', divisor: '1.2' }),
      () => ({ kind: 'coordinate-plane', sub: 'plot', x: 4, y: 7 }),
    ];

    const specs = makeSpecs();
    const violations: string[] = [];

    for (let s = 0; s < 10; s++) {
      for (const makeSpec of specs) {
        const spec = makeSpec();
        const wp = buildWordProblem(spec);
        const expectedGrade: GradeId = spec.kind.startsWith('gk-')
          ? 0
          : spec.kind.startsWith('g1-')
            ? 1
            : spec.kind.startsWith('g2-')
              ? 2
              : spec.kind.startsWith('g3-')
                ? 3
                : spec.kind.startsWith('g4-')
                  ? 4
                  : 5;
        if (wp.grade !== expectedGrade) {
          violations.push(`[wordProblems:${spec.kind}] grade=${wp.grade} !== expected ${expectedGrade}`);
        }
        auditCcssItem(
          {
            source: `wordProblems:${spec.kind}`,
            grade: expectedGrade,
            standard: wp.standard ?? '',
            seed: s,
            prompt: wp.scenario,
            hint: wp.clueReason,
          },
          violations
        );
      }
    }

    expect(
      violations,
      `Found ${violations.length} Word Problem CCSS violation(s):\n${violations.slice(0, 50).join('\n')}`
    ).toEqual([]);
  });

  it('5. Audits all 336 curated warmUp prompts and generateWarmUpBatch (168 combos × 10 seeds)', () => {
    const grades: readonly WarmUpGrade[] = [0, 1, 2, 3, 4, 5];
    const units: readonly WarmUpUnitNumber[] = [1, 2, 3, 4, 5, 6, 7];
    const routines: readonly WarmUpRoutine[] = ['mental-math', 'find-error', 'notice-wonder', 'wodb'];
    const violations: string[] = [];

    let curatedCount = 0;

    const auditWarmUpPrompt = (p: WarmUpPrompt, source: string, seed: number | string) => {
      // Note: 'find-error' deliberately depicts a student's erroneous calculation/digits in the stimulus
      // (e.g. 8 + 5 = 13 or reversed teen digits 41 for 14), so only audit revealAnswer on find-error.
      // For 'wodb', exclude any individual card whose whyUnique explicitly marks it as an intentionally false equation.
      const wodbDisplays = p.wodbItems
        ? p.wodbItems
            .filter((item) => !/false/i.test(item.whyUnique))
            .map((item) => item.display)
            .join(' ')
        : '';
      const promptText =
        p.routine === 'find-error'
          ? ''
          : `${p.headline} ${p.stimulus}${wodbDisplays ? ' ' + wodbDisplays : ''}`;
      auditCcssItem(
        {
          source,
          grade: p.grade,
          standard: p.standard,
          seed,
          prompt: promptText,
          answer: p.revealAnswer,
        },
        violations
      );
    };

    for (const g of grades) {
      for (const u of units) {
        for (const r of routines) {
          const curated = getWarmUpPrompts(g, u, r);
          curatedCount += curated.length;
          for (const p of curated) {
            auditWarmUpPrompt(p, `warmUp:curated:${p.id}`, 'curated');
          }

          for (let s = 1; s <= 10; s++) {
            const seed = 100000 + s * 7919;
            const batch = generateWarmUpBatch(g, u, r, seed);
            for (const p of batch) {
              auditWarmUpPrompt(p, `warmUpGenerator:${p.id}`, seed);
            }
          }
        }
      }
    }

    expect(curatedCount).toBe(336);
    expect(
      violations,
      `Found ${violations.length} Warm-Up CCSS violation(s):\n${violations.slice(0, 50).join('\n')}`
    ).toEqual([]);
  });

  it('6. Audits all K–5 Sprint generators across 50 seeds each', () => {
    const violations: string[] = [];
    const rng = makeSeededRng(20261225);
    const RUNS = 50;

    // ---- Kindergarten (7) ----
    for (let i = 0; i < RUNS; i++) {
      const k1 = generateGkUnit1SprintProblem('all', rng);
      const ans1 = Number(k1.answer);
      if (!Number.isInteger(ans1) || ans1 < 1 || ans1 > 10) {
        violations.push(`[gkCounting10] K.CC.B.4-5 seed=${i} answer=${k1.answer} outside 1..10`);
      }

      const k2 = generateGkUnit2SprintProblem('all', rng);
      if (k2.solution.a < 1 || k2.solution.a > 10 || k2.solution.b < 1 || k2.solution.b > 10) {
        violations.push(`[gkCompareNumbers] K.CC.C.6-7 seed=${i} a=${k2.solution.a}, b=${k2.solution.b} outside 1..10`);
      }

      const k3 = generateGkUnit3SprintProblem('all', rng);
      if (k3.kind === 'identify-shape' || k3.kind === 'count-sides') {
        const legal = new Set(['circle', 'triangle', 'square', 'rectangle', 'hexagon']);
        if (!legal.has(k3.shape.id)) {
          violations.push(`[gkFlatShapes] K.G seed=${i} illegal shape ${k3.shape.id}`);
        }
      }

      const k4 = generateGkUnit4SprintProblem('all', rng);
      if (k4.solution.answer < 0 || k4.solution.answer > 10) {
        violations.push(`[gkAddSubStories] K.OA.A.1-2 seed=${i} answer=${k4.solution.answer} outside 0..10`);
      }

      const k5 = generateGkUnit5SprintProblem('all', rng);
      if (k5.solution.answer < 0 || k5.solution.answer > 10) {
        violations.push(`[gkMake10] K.OA.A.3-5 seed=${i} answer=${k5.solution.answer} outside 0..10`);
      }

      const k6 = generateGkUnit6SprintProblem('all', rng);
      if (k6.solution.answer < 1 || k6.solution.answer > 20) {
        violations.push(`[gkTeenNumbers] K.NBT.A.1/K.CC seed=${i} answer=${k6.solution.answer} outside 1..20`);
      }

      const k7 = generateGkUnit7SprintProblem('all', rng);
      if (k7.kind === 'solid-faces') {
        const legalSolids = new Set(['cube', 'sphere', 'cone', 'cylinder']);
        if (!k7.shapeId || !legalSolids.has(k7.shapeId)) {
          violations.push(`[gkSolidShapesMeasure] K.G.B.4 seed=${i} illegal solid ${String(k7.shapeId)}`);
        }
      } else if (k7.kind === 'measure-value') {
        const v = Number(k7.answer ?? '0');
        if (v <= 0 || v > 10) {
          violations.push(`[gkSolidShapesMeasure] K.MD.A seed=${i} value=${v} outside 1..10`);
        }
      }
    }

    // ---- Grade 1 (7) ----
    for (let i = 0; i < RUNS; i++) {
      const g1_1 = generateG1Unit1SprintProblem('all', rng);
      if (g1_1.kind === 'within-10' && (g1_1.solution.answer < 0 || g1_1.solution.answer > 10)) {
        violations.push(`[g1AddSubData] 1.OA.C.5-6 seed=${i} ans=${g1_1.solution.answer} outside 0..10`);
      }

      const g1_2 = generateG1Unit2SprintProblem('all', rng);
      if (g1_2.kind === 'number-bonds' && (g1_2.solution.answer < 0 || g1_2.solution.answer > 20)) {
        violations.push(`[g1StoryProblems] 1.OA.A.1-2 seed=${i} ans=${g1_2.solution.answer} outside 0..20`);
      }

      const g1_3 = generateG1Unit3SprintProblem('all', rng);
      if (g1_3.solution.answer < 0 || g1_3.solution.answer > 20) {
        violations.push(`[g1Within20] 1.OA.C.6 seed=${i} ans=${g1_3.solution.answer} outside 0..20`);
      }

      const g1_4 = generateG1Unit4SprintProblem('all', rng);
      if (g1_4.kind === 'tens-ones' && (g1_4.value < 10 || g1_4.value > 99)) {
        violations.push(`[g1NumbersTo99] 1.NBT.B.2 seed=${i} value=${g1_4.value} outside 10..99`);
      } else if (g1_4.kind === 'compare' && (g1_4.a < 10 || g1_4.a > 99 || g1_4.b < 10 || g1_4.b > 99)) {
        violations.push(`[g1NumbersTo99] 1.NBT.B.3 seed=${i} a=${g1_4.a}, b=${g1_4.b} outside 10..99`);
      } else if (g1_4.kind === 'chart-120' && g1_4.neighbor.to !== null && (g1_4.neighbor.to < 1 || g1_4.neighbor.to > 120)) {
        violations.push(`[g1NumbersTo99] 1.NBT.A.1 seed=${i} to=${g1_4.neighbor.to} outside 1..120`);
      }

      const g1_5 = generateG1Unit5SprintProblem('all', rng);
      if (g1_5.solution.answer < 0 || g1_5.solution.answer > 100) {
        violations.push(`[g1AddingWithin100] 1.NBT.C seed=${i} ans=${g1_5.solution.answer} outside 0..100`);
      }
      if (g1_5.solution.mode === 'add-within-100') {
        const { a, b } = g1_5.solution;
        if (a + b > 100) {
          violations.push(`[g1AddingWithin100] 1.NBT.C.4 seed=${i} ${a}+${b}=${a + b} > 100`);
        }
        if (a >= 10 && b >= 10 && a % 10 !== 0 && b % 10 !== 0) {
          violations.push(
            `[g1AddingWithin100] 1.NBT.C.4 seed=${i} ${a} + ${b} is non-multiple-of-10 2-digit + 2-digit`
          );
        }
      } else if (g1_5.solution.mode === 'sub-multiple-10') {
        const { a, b } = g1_5.solution;
        if (a < 10 || a > 90 || a % 10 !== 0 || b < 10 || b > 90 || b % 10 !== 0 || a - b < 0) {
          violations.push(`[g1AddingWithin100] 1.NBT.C.6 seed=${i} ${a} - ${b} illegal`);
        }
      }

      const g1_6 = generateG1Unit6SprintProblem('all', rng);
      if (g1_6.kind === 'unit-cubes' && (g1_6.lengthCubes < 1 || g1_6.lengthCubes > 20)) {
        violations.push(`[g1LengthMeasurement] 1.MD.A.2 seed=${i} lengthCubes=${g1_6.lengthCubes}`);
      }

      const g1_7 = generateG1Unit7SprintProblem('all', rng);
      if (g1_7.kind === 'telling-time' && g1_7.minute !== 0 && g1_7.minute !== 30) {
        violations.push(`[g1GeometryTime] 1.MD.B.3 seed=${i} minute=${g1_7.minute} not 0 or 30`);
      } else if (g1_7.kind === 'equal-shares' && g1_7.parts !== 2 && g1_7.parts !== 4) {
        violations.push(`[g1GeometryTime] 1.G.A.3 seed=${i} parts=${g1_7.parts} not 2 or 4`);
      }
    }

    // ---- Grade 2 (7) ----
    for (let i = 0; i < RUNS; i++) {
      const g2_1 = generateG2Unit1SprintProblem('all', rng);
      if (g2_1.kind === 'within-20' && (g2_1.solution.answer < 0 || g2_1.solution.answer > 20)) {
        violations.push(`[g2AddSubData] 2.OA.B.2 seed=${i} ans=${g2_1.solution.answer} outside 0..20`);
      }

      const g2_2 = generateG2Unit2SprintProblem('all', rng);
      if (g2_2.kind === 'base-ten' && (g2_2.solution.answer < 0 || g2_2.solution.answer > 100)) {
        violations.push(`[g2AddSub100] 2.NBT.B.5 seed=${i} ans=${g2_2.solution.answer} outside 0..100`);
      }

      const g2_3 = generateG2Unit3SprintProblem('all', rng);
      if (g2_3.kind === 'ruler' && (!Number.isInteger(g2_3.length) || g2_3.length <= 0)) {
        violations.push(`[g2MeasuringLength] 2.MD.A seed=${i} length=${g2_3.length}`);
      }

      const g2_4 = generateG2Unit4SprintProblem('all', rng);
      if (g2_4.solution.target < 0 || g2_4.solution.target > 100 || g2_4.solution.start < 0 || g2_4.solution.start > 100) {
        violations.push(`[g2NumberLineOps] 2.MD.B.6/2.NBT.B.5 seed=${i} start=${g2_4.solution.start} target=${g2_4.solution.target}`);
      }

      const g2_5 = generateG2Unit5SprintProblem('all', rng);
      if (g2_5.kind === 'compare' && (g2_5.a < 0 || g2_5.a > 1000 || g2_5.b < 0 || g2_5.b > 1000)) {
        violations.push(`[g2NumbersTo1000] 2.NBT.A.4 seed=${i} a=${g2_5.a} b=${g2_5.b}`);
      } else if (g2_5.kind === 'skip-count' && ![5, 10, 100].includes(g2_5.step)) {
        violations.push(`[g2NumbersTo1000] 2.NBT.A.2 seed=${i} step=${g2_5.step} not in {5,10,100}`);
      }

      const g2_6 = generateG2Unit6SprintProblem('all', rng);
      if (g2_6.kind === 'time' && g2_6.minute % 5 !== 0) {
        violations.push(`[g2GeometryTimeMoney] 2.MD.C.7 seed=${i} minute=${g2_6.minute} not multiple of 5`);
      } else if (g2_6.kind === 'shapes-shares' && g2_6.subKind === 'equal-shares' && g2_6.parts && ![2, 3, 4].includes(g2_6.parts)) {
        violations.push(`[g2GeometryTimeMoney] 2.G.A.3 seed=${i} parts=${g2_6.parts} not in {2,3,4}`);
      }

      const g2_7 = generateG2Unit7SprintProblem('all', rng);
      if (g2_7.kind === 'add-sub-1000' && (g2_7.solution.result < 0 || g2_7.solution.result > 1000)) {
        violations.push(`[g2AddSub1000Arrays] 2.NBT.B.7 seed=${i} result=${g2_7.solution.result} outside 0..1000`);
      } else if (g2_7.kind === 'odd-even' && (g2_7.n < 1 || g2_7.n > 20)) {
        violations.push(`[g2AddSub1000Arrays] 2.OA.C.3 seed=${i} n=${g2_7.n} outside 1..20`);
      } else if (g2_7.kind === 'arrays' && (g2_7.rows > 5 || g2_7.cols > 5)) {
        violations.push(`[g2AddSub1000Arrays] 2.OA.C.4 seed=${i} ${g2_7.rows}x${g2_7.cols} > 5x5`);
      }
    }

    // ---- Grade 3 (8) ----
    for (let i = 0; i < RUNS; i++) {
      const g3_1a = generateEqualGroupsSprintProblem(rng);
      if (g3_1a.groups < 1 || g3_1a.groups > 10 || g3_1a.size < 1 || g3_1a.size > 10 || g3_1a.product > 100) {
        violations.push(`[g3EqualGroups] 3.OA.A seed=${i} ${g3_1a.groups}x${g3_1a.size}=${g3_1a.product}`);
      }

      const g3_1b = generateScaledGraphSprintItem(rng);
      if (![2, 5, 10].includes(g3_1b.dataset.scale)) {
        violations.push(`[g3ScaledGraphs] 3.MD.B.3 seed=${i} scale=${g3_1b.dataset.scale}`);
      }

      const g3_2 = generateG3Unit2SprintProblem('all', rng);
      if (!Number.isInteger(g3_2.answer) || g3_2.answer <= 0) {
        violations.push(`[g3AreaMultiplication] 3.MD.C seed=${i} answer=${g3_2.answer}`);
      }

      const g3_3 = generateG3Unit3SprintProblem(undefined, rng);
      if (g3_3.kind === 'add' && g3_3.a + g3_3.b > 1000) {
        violations.push(`[g3AddSub1000] 3.NBT.A.2 seed=${i} ${g3_3.a}+${g3_3.b} > 1000`);
      } else if (g3_3.kind === 'sub' && (g3_3.a > 1000 || g3_3.a - g3_3.b < 0)) {
        violations.push(`[g3AddSub1000] 3.NBT.A.2 seed=${i} ${g3_3.a}-${g3_3.b}`);
      } else if (g3_3.kind === 'round' && g3_3.nearest !== 10 && g3_3.nearest !== 100) {
        violations.push(`[g3AddSub1000] 3.NBT.A.1 seed=${i} nearest=${g3_3.nearest}`);
      }

      const g3_4 = generateG3Unit4SprintProblem('all', rng);
      if (g3_4.factorA < 1 || g3_4.factorA > 10 || g3_4.factorB < 1 || g3_4.factorB > 10 || g3_4.product > 100) {
        violations.push(`[g3MultiplicationDivision] 3.OA seed=${i} ${g3_4.factorA}x${g3_4.factorB}=${g3_4.product}`);
      }

      const g3_5 = generateG3Unit5SprintProblem(undefined, rng);
      if (g3_5.kind === 'number-line' && !G3_LEGAL_DENS.has(g3_5.den)) {
        violations.push(`[g3FractionsNumberLine] 3.NF.A.2 seed=${i} illegal den=${g3_5.den}`);
      } else if (g3_5.kind === 'equivalence') {
        const okBase = G3_LEGAL_DENS.has(g3_5.baseDen) || (g3_5.baseDen === 1 && G3_LEGAL_DENS.has(g3_5.targetDen));
        const okTarget = G3_LEGAL_DENS.has(g3_5.targetDen) || (g3_5.targetDen === 1 && G3_LEGAL_DENS.has(g3_5.baseDen));
        if (!okBase || !okTarget) {
          violations.push(`[g3FractionsNumberLine] 3.NF.A.3 seed=${i} illegal dens ${g3_5.baseDen}->${g3_5.targetDen}`);
        }
      } else if (g3_5.kind === 'compare') {
        if (!G3_LEGAL_DENS.has(g3_5.a.den) || !G3_LEGAL_DENS.has(g3_5.b.den)) {
          violations.push(`[g3FractionsNumberLine] 3.NF.A.3d seed=${i} illegal dens ${g3_5.a.den}, ${g3_5.b.den}`);
        }
      }

      const g3_6 = generateG3Unit6SprintProblem(undefined, rng);
      if (g3_6.kind === 'clock-read' || g3_6.kind === 'add-time') {
        if (g3_6.expectedTime.minute < 0 || g3_6.expectedTime.minute > 59) {
          violations.push(`[g3MeasurementTime] 3.MD.A.1 seed=${i} minute=${g3_6.expectedTime.minute}`);
        }
      }

      const g3_7 = generateG3Unit7SprintProblem(undefined, rng);
      if (
        (g3_7.kind === 'perimeter' || g3_7.kind === 'missing-side' || g3_7.kind === 'same-area-perim') &&
        (!Number.isInteger(g3_7.answer) || g3_7.answer <= 0)
      ) {
        violations.push(`[g3ShapesPerimeter] 3.MD.D.8 seed=${i} answer=${g3_7.answer}`);
      }
    }

    // ---- Grade 4 (7) ----
    for (let i = 0; i < RUNS; i++) {
      const g4_1 = generateG4Unit1SprintProblem(undefined, rng);
      if (g4_1.kind === 'factor-pair' && (g4_1.target < 1 || g4_1.target > 100)) {
        violations.push(`[g4FactorsMultiples] 4.OA.B.4 seed=${i} target=${g4_1.target} > 100`);
      } else if (g4_1.kind === 'prime-check' && (g4_1.target < 1 || g4_1.target > 100)) {
        violations.push(`[g4FactorsMultiples] 4.OA.B.4 seed=${i} target=${g4_1.target} > 100`);
      }

      const g4_2 = generateG4Unit2SprintProblem(undefined, rng);
      if (g4_2.kind === 'equivalent-missing') {
        if (!G4_LEGAL_DENS.has(g4_2.baseDen) || !G4_LEGAL_DENS.has(g4_2.targetDen)) {
          violations.push(`[g4FractionEquivalence] 4.NF.A.1 seed=${i} dens ${g4_2.baseDen}, ${g4_2.targetDen}`);
        }
      } else if (g4_2.kind === 'benchmark-sort') {
        if (!G4_LEGAL_DENS.has(g4_2.den)) {
          violations.push(`[g4FractionEquivalence] 4.NF.A.2 seed=${i} den=${g4_2.den}`);
        }
      } else if (!G4_LEGAL_DENS.has(g4_2.a.den) || !G4_LEGAL_DENS.has(g4_2.b.den)) {
        violations.push(`[g4FractionEquivalence] 4.NF.A.2 seed=${i} dens ${g4_2.a.den}, ${g4_2.b.den}`);
      }

      const g4_3 = generateG4Unit3SprintProblem(undefined, rng);
      if (!G4_LEGAL_DENS.has(g4_3.den)) {
        violations.push(`[g4FractionOperations] 4.NF.B.3-4 seed=${i} illegal den=${g4_3.den}`);
      }

      const g4_4 = generateG4Unit4SprintProblem(undefined, rng);
      if (g4_4.kind === 'round-whole' && g4_4.value > 1_000_000) {
        violations.push(`[g4PlaceValueDecimals] 4.NBT.A.3 seed=${i} value=${g4_4.value} > 1,000,000`);
      }

      const g4_5 = generateG4Unit5SprintProblem(undefined, rng);
      if (g4_5.kind === 'conversion' && g4_5.spec.factor <= 0) {
        violations.push(`[g4ComparisonMeasurement] 4.MD.A.1 seed=${i} factor=${g4_5.spec.factor}`);
      }

      const g4_6 = generateG4Unit6SprintProblem(undefined, rng);
      if (g4_6.kind === 'multiply-1d' && (g4_6.a > 9999 || g4_6.b < 1 || g4_6.b > 9)) {
        violations.push(`[g4MultiDigitOps] 4.NBT.B.5 seed=${i} ${g4_6.a}x${g4_6.b}`);
      } else if (g4_6.kind === 'multiply-2d' && (g4_6.a > 99 || g4_6.b > 99)) {
        violations.push(`[g4MultiDigitOps] 4.NBT.B.5 seed=${i} ${g4_6.a}x${g4_6.b}`);
      } else if (g4_6.kind === 'divide-1d' && (g4_6.dividend > 9999 || g4_6.divisor < 1 || g4_6.divisor > 9)) {
        violations.push(`[g4MultiDigitOps] 4.NBT.B.6 seed=${i} ${g4_6.dividend}÷${g4_6.divisor}`);
      }

      const g4_7 = generateG4Unit7SprintProblem(undefined, rng);
      if ((g4_7.kind === 'protractor-measure' || g4_7.kind === 'protractor-classify') && (g4_7.deg < 0 || g4_7.deg > 360 || !Number.isInteger(g4_7.deg))) {
        violations.push(`[g4AnglesShapes] 4.MD.C seed=${i} deg=${g4_7.deg}`);
      }
    }

    // ---- Grade 5 (12) ----
    for (let i = 0; i < RUNS; i++) {
      const prism = generateRandomPrism();
      if (prism.l <= 0 || prism.w <= 0 || prism.h <= 0 || !Number.isInteger(prism.l * prism.w * prism.h)) {
        violations.push(`[volume] 5.MD.C.5 seed=${i} prism=${JSON.stringify(prism)}`);
      }
      const comp = generateRandomComposite();
      if (comp.prismA.l <= 0 || comp.prismB.l <= 0) {
        violations.push(`[volume] 5.MD.C.5c seed=${i} comp=${JSON.stringify(comp)}`);
      }

      const fs = generateFairShareProblem();
      if (fs.a <= 0 || fs.b <= 0) {
        violations.push(`[fractionsDivision] 5.NF.B.3 seed=${i} a=${fs.a}, b=${fs.b}`);
      }
      const wf = generateWholeFracProblem();
      if (wf.w <= 0 || wf.n <= 0 || wf.d <= 1) {
        violations.push(`[fractionsDivision] 5.NF.B.4a seed=${i} ${wf.w}x${wf.n}/${wf.d}`);
      }

      const areaF = generateRandomAreaFraction();
      if (areaF.a.den <= 0 || areaF.b.den <= 0) {
        violations.push(`[fractionsOps] 5.NF.B.4b seed=${i}`);
      }
      const scF = generateRandomScaling();
      if (scF.factor.den <= 0 || scF.factor.num <= 0) {
        violations.push(`[fractionsOps] 5.NF.B.5 seed=${i}`);
      }
      const ud = generateRandomUnitDiv();
      if (ud.whole <= 0 || !Number.isInteger(ud.whole) || ud.unitDen < 2 || !Number.isInteger(ud.unitDen)) {
        violations.push(`[fractionsOps] 5.NF.B.7 seed=${i} whole=${ud.whole} unitDen=${ud.unitDen}`);
      }

      const wm = generateRandomWholeMultiply(i % 2 === 0 ? '2x2' : '3x2');
      if (wm.a < 10 || wm.a > 999 || wm.b < 10 || wm.b > 99) {
        violations.push(`[wholeMultiply] 5.NBT.B.5 seed=${i} ${wm.a}x${wm.b}`);
      }

      const bd = generateRandomDivisionProblem({
        digits: i % 3 === 0 ? '3' : i % 3 === 1 ? '4' : 'mixed',
        remainderMode: i % 2 === 0 ? 'exact' : 'remainders',
      });
      if (bd.dividend > 9999 || bd.divisor < 10 || bd.divisor > 99) {
        violations.push(`[boxDivision] 5.NBT.B.6 seed=${i} ${bd.dividend}÷${bd.divisor}`);
      }

      const sq = generateShiftQuestion();
      const sqDec = extractDecimals(sq.number)[0];
      if (sqDec && sqDec.fracPart.length > 3) {
        violations.push(`[decimalsPlaceValue] 5.NBT.A.1 seed=${i} shift num=${sq.number}`);
      }
      const cq = generateCompareQuestion();
      for (const s of [cq.a, cq.b]) {
        const d = extractDecimals(s)[0];
        if (d && d.fracPart.length > 3) {
          violations.push(`[decimalsPlaceValue] 5.NBT.A.3 seed=${i} compare ${s}`);
        }
      }
      const rq = generateRoundQuestion();
      const rd = extractDecimals(rq.value)[0];
      if (rd && rd.fracPart.length > 3) {
        violations.push(`[decimalsPlaceValue] 5.NBT.A.4 seed=${i} round ${rq.value}`);
      }
      const dq = generateIdentifyDigitQuestion();
      const dd = extractDecimals(dq.number)[0];
      if (dd && dd.fracPart.length > 3) {
        violations.push(`[decimalsPlaceValue] 5.NBT.A.3 seed=${i} digit ${dq.number}`);
      }

      const das = generateAddSubProblem({ op: 'mixed' });
      for (const s of [das.a, das.b]) {
        const d = extractDecimals(s)[0];
        if (d && d.fracPart.length > 2) {
          violations.push(`[decimalsAddSub] 5.NBT.B.7 seed=${i} operand ${s} > 2 dec places`);
        }
      }

      const fu = generateRandomUnlikeProblem('all');
      if (fu.a.den === fu.b.den || fu.a.den <= 0 || fu.b.den <= 0) {
        violations.push(`[fractionsUnlike] 5.NF.A.1 seed=${i} ${fu.a.num}/${fu.a.den} vs ${fu.b.num}/${fu.b.den}`);
      }
      const aImp = fu.a.whole * fu.a.den + fu.a.num;
      const bImp = fu.b.whole * fu.b.den + fu.b.num;
      if (fu.op === 'sub' && aImp * fu.b.den < bImp * fu.a.den) {
        violations.push(`[fractionsUnlike] 5.NF.A.1 seed=${i} negative diff`);
      }

      const ps = generateRandomPowerShift();
      if (ps.exp < 1 || ps.exp > 5) {
        violations.push(`[powersOfTen] 5.NBT.A.2 seed=${i} exp=${ps.exp}`);
      }
      const mp = generateRandomMetricProblem();
      if (mp.exponent < 1 || mp.exponent > 5) {
        violations.push(`[powersOfTen] 5.MD.A.1 seed=${i} exp=${mp.exponent}`);
      }

      const dm = generateMultiplyProblem({ model: 'mixed' });
      for (const s of [dm.a, dm.b]) {
        const d = extractDecimals(s)[0];
        if (d && d.fracPart.length > 2) {
          violations.push(`[decimalsMultiply] 5.NBT.B.7 seed=${i} operand ${s}`);
        }
      }

      const ddiv = generateDecimalDivisionProblem({ kind: 'mixed' });
      for (const s of [ddiv.dividend, ddiv.divisor]) {
        const d = extractDecimals(s)[0];
        if (d && d.fracPart.length > 2) {
          violations.push(`[decimalsDivide] 5.NBT.B.7 seed=${i} operand ${s}`);
        }
      }

      const pt = generateRandomPoint();
      if (!isValidPoint(pt.x, pt.y) || pt.x < 0 || pt.y < 0 || pt.x > 10 || pt.y > 10) {
        violations.push(`[coordinatePlane] 5.G.A.1 seed=${i} (${pt.x}, ${pt.y})`);
      }
    }

    expect(
      violations,
      `Found ${violations.length} Sprint CCSS violation(s):\n${violations.slice(0, 50).join('\n')}`
    ).toEqual([]);
  }, 30_000);
});
