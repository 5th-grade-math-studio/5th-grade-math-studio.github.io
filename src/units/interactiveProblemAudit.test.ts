/// <reference types="vite/client" />
import type { ReactElement } from 'react';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getModulesByCapability } from '../data/appRegistry.ts';
import { withSeededMathRandom } from '../math/diagramAudit/auditor.ts';
import { gcd, lcm, simplifyFraction, toMixedNumber } from '../math/fractions.ts';
import { solveCompositeLShape } from '../math/g3AreaMultiplication.ts';
import {
  generateG3Unit6SprintProblem,
  MEASURE_SCALES,
  solveElapsedTime,
  type MeasureUnit,
} from '../math/g3MeasurementTime.ts';
import { QUAD_CATEGORIES } from '../math/g3ShapesPerimeter.ts';
import { generateG4Unit7SprintProblem } from '../math/g4AnglesShapes.ts';
import { generateGkUnit2SprintProblem } from '../math/gkCompareNumbers.ts';
import { generateGkUnit3SprintProblem } from '../math/gkFlatShapes.ts';
import { generateGkUnit7SprintProblem } from '../math/gkSolidShapesMeasure.ts';
import { generateG1Unit6SprintProblem } from '../math/g1LengthMeasurement.ts';
import { generateG1Unit7SprintProblem } from '../math/g1GeometryTime.ts';
import { generateG2Unit6SprintProblem } from '../math/g2GeometryTimeMoney.ts';
import { solveBoxDivision } from '../math/boxDivision.ts';
import { solveDecimalAddSub } from '../math/decimalsAddSub.ts';
import { solveDecimalDivision } from '../math/decimalsDivide.ts';
import { solveAreaModelMultiply } from '../math/decimalsMultiply.ts';
import { roundDecimal, shiftDecimalPowerOf10 } from '../math/decimalsPlaceValue.ts';
import { solveUnlikeFractions } from '../math/fractionsUnlike.ts';
import { solveWholeMultiply } from '../math/wholeMultiply.ts';
import {
  ALL_STUDIO_SPECS,
  assertExactSortedSetEquality,
  createStudioHarnessController,
  findAllButtons,
  findForms,
  findTextInputs,
  renderAndFlush,
  stripHtmlTags,
  triggerSubmitOrClick,
  type GenericEl,
  type StudioComponent,
  type StudioHarnessController,
  type StudioSession,
} from './studioBehavioralHarness.ts';

const AUDIT_SEED = 202605;
const CHAOTIC_INPUTS = ['', 'abc', '0/0', '-5', '999999', '1..2'] as const;
const SUBMIT_BUTTON_RE =
  /^(?:Check(?:\s+(?:Answer|Step\s*\d*|Order|Measure|Count|Factor|Equivalent|Difference|Number))?|Submit|Plot Point)\b/i;

const CUSTOM_LOADER_INPUT_RE =
  /^(?:Custom\b|Number to round|First addend|Second addend|Top number|Bottom number|Multi-digit factor|1-digit multiplier|First 2-digit factor|Second 2-digit factor|Dividend|Divisor|Decimal dividend|Whole or decimal divisor|First decimal|Second decimal|First factor|Second factor|Factor A|Factor B|Scaling start|Scaling factor|Whole number \(|Unit denominator|Sandwiches|People sharing|Decimal value|Compare first|Compare second|First 3-digit|Second 3-digit)/i;

interface SprintScoreSnapshot {
  score: number;
  streak: number;
  accuracy: string;
  solved: number;
}

interface StepProbe {
  kind: 'text' | 'multi-text' | 'choice' | 'action-step';
  expected: string;
  operands: readonly string[];
  validMessyInputs?: readonly (string | readonly string[])[];
  wrongSubmission?:
    | { type: 'text'; values: readonly string[] }
    | { type: 'choice'; buttonLabel: string | RegExp };
  inputLabels?: readonly (string | RegExp)[];
  submitButton?: string | RegExp;
  validChoiceButton?: string | RegExp;
  preClicks?: readonly (string | RegExp)[];
  wrongPreClicks?: readonly (string | RegExp)[];
}

interface ExtractContext {
  mode: 'guided' | 'sprint';
  tab?: string;
  tree: ReactElement;
  html: string;
  visible: string;
  stepIndex: number;
}

interface StudioProblemAdapter {
  /** Override tabs to exercise (defaults to spec.tabs ?? [undefined]) */
  tabs?: readonly (string | undefined)[];
  /** Optional custom params merged onto { mode, tab } for deterministic guided/sprint setup */
  guidedParams?: Record<string, string>;
  extractStep: (ctx: ExtractContext) => StepProbe | null;
}

// ---------------------------------------------------------------------------
// DOM / HTML Extraction & Assertion Helpers
// ---------------------------------------------------------------------------

function findAnswerInputs(tree: ReactElement, inputLabels?: readonly (string | RegExp)[]): GenericEl[] {
  const all = findTextInputs(tree);
  if (inputLabels && inputLabels.length > 0) {
    return inputLabels
      .map((pat) =>
        all.find((inp) => {
          const aria = inp.props['aria-label'] ?? '';
          return typeof pat === 'string' ? aria.includes(pat) : pat.test(aria);
        })
      )
      .filter((x): x is GenericEl => Boolean(x));
  }
  return all.filter((inp) => !CUSTOM_LOADER_INPUT_RE.test(inp.props['aria-label'] ?? ''));
}

function findPrimarySubmitButton(tree: ReactElement, matcher?: string | RegExp): GenericEl | undefined {
  const pattern = matcher ?? SUBMIT_BUTTON_RE;
  return findAllButtons(tree, pattern).find((b) => !b.props.disabled);
}

function decodeHtmlEntities(raw: string): string {
  return raw
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#x27;', "'")
    .replaceAll('&#39;', "'")
    .replaceAll('&nbsp;', ' ');
}

function extractSprintStats(html: string): SprintScoreSnapshot | null {
  const scoreM = /Score<\/div>\s*<div[^>]*>(\d+)<\/div>/.exec(html);
  const streakM = /Streak<\/div>\s*<div[^>]*>(\d+)/.exec(html);
  const accM = /Accuracy<\/div>\s*<div[^>]*>([^<]+)<\/div>/.exec(html);
  const solvedM = /Solved<\/div>\s*<div[^>]*>(\d+)<\/div>/.exec(html);
  if (!scoreM || !streakM || !accM || !solvedM) return null;
  return {
    score: Number.parseInt(scoreM[1], 10),
    streak: Number.parseInt(streakM[1], 10),
    accuracy: decodeHtmlEntities(accM[1].trim()),
    solved: Number.parseInt(solvedM[1], 10),
  };
}

function tokenizeVisibleSegments(html: string): string[] {
  const stripped = html
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<div class="mb-4 grid grid-cols-2[\s\S]*?Reset Stats[\s\S]*?<\/button>\s*<\/div>/gi, ' ');
  return stripped
    .split(/<[^>]+>/)
    .map((chunk) => decodeHtmlEntities(chunk).replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

function extractAddedFeedback(beforeHtml: string, afterHtml: string): string {
  const beforeCounts = new Map<string, number>();
  for (const seg of tokenizeVisibleSegments(beforeHtml)) {
    beforeCounts.set(seg, (beforeCounts.get(seg) ?? 0) + 1);
  }
  const added: string[] = [];
  for (const seg of tokenizeVisibleSegments(afterHtml)) {
    const count = beforeCounts.get(seg) ?? 0;
    if (count > 0) {
      beforeCounts.set(seg, count - 1);
    } else if (!/^(?:0%|\d+%)$/.test(seg)) {
      added.push(seg);
    }
  }
  return added.join(' ').trim();
}

function countRoseBanners(html: string): number {
  const statusMatches = html.match(/<(?:div|p)\b[^>]*\brole="(?:status|alert)"[^>]*>/gi) ?? [];
  return statusMatches.filter((tag) =>
    /(?:\brole-rose\b|\bbg-rose-50\b|\bborder-rose-(?:300|400)\b)/.test(tag)
  ).length;
}

function countEmeraldBanners(html: string): number {
  const statusMatches = html.match(/<(?:div|p)\b[^>]*\brole="(?:status|alert)"[^>]*>/gi) ?? [];
  return statusMatches.filter((tag) =>
    /(?:\brole-emerald\b|\bbg-emerald-50\b|\bborder-emerald-(?:300|400|500)\b)/.test(tag)
  ).length;
}

const ERROR_FEEDBACK_RE =
  /\b(?:Not quite|Try again|Double-check|Count again|Check your|Off by \d+|Almost!|Oops|Enter a whole number|Remember:)\b/i;

const POSITIVE_GUIDED_RE =
  /\b(?:Complete|Great|Solved|Exact|Correct|Nice|Awesome|Spot on|Spot-on|Well done|Yes!|Good job|Next Problem|Next Shape|Next Point|Next Pattern|Next Step|Step \d+|Carry Up|Bring Up|Find (?:next )?y|Plot)\b/i;

function hasNewRoseErrorBanner(beforeHtml: string, afterHtml: string, addedText: string): boolean {
  if (countRoseBanners(afterHtml) > countRoseBanners(beforeHtml)) return true;
  if (ERROR_FEEDBACK_RE.test(addedText)) return true;
  return false;
}

function hasPositiveGuidedProgress(beforeHtml: string, afterHtml: string, addedText: string): boolean {
  if (hasNewRoseErrorBanner(beforeHtml, afterHtml, addedText)) return false;
  if (countEmeraldBanners(afterHtml) > countEmeraldBanners(beforeHtml)) return true;
  if (POSITIVE_GUIDED_RE.test(addedText)) return true;
  // Also accept when step prompt changed cleanly (e.g. Next Step or completed state)
  const beforeVisible = stripHtmlTags(beforeHtml);
  const afterVisible = stripHtmlTags(afterHtml);
  if (beforeVisible !== afterVisible && addedText.length > 0) return true;
  return false;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function assertNoAnswerLeak(
  feedbackText: string,
  expected: string,
  operands: readonly string[],
  context: string
): void {
  const trimmedFb = feedbackText.trim();
  expect(trimmedFb.length, `${context}: expected non-empty diagnostic feedback`).toBeGreaterThan(0);

  const exp = expected.trim();
  if (!exp) return;

  // Comparison symbol answers (<, =, >)
  if (exp === '<' || exp === '=' || exp === '>') {
    const leakSymRe = new RegExp(
      `(?:answer\\s+is|pick|choose|symbol\\s+is)\\s+${escapeRegExp(exp)}`,
      'i'
    );
    expect(
      trimmedFb,
      `${context}: feedback leaked comparison symbol "${exp}": "${trimmedFb}"`
    ).not.toMatch(leakSymRe);
    return;
  }

  // Scaling relation labels (< 1, = 1, > 1): allow only when all three general rules are stated together
  if (exp === '< 1' || exp === '= 1' || exp === '> 1') {
    const leakScaleRe = new RegExp(
      `(?:answer\\s+is|pick|choose|symbol\\s+is)\\s+${escapeRegExp(exp)}`,
      'i'
    );
    expect(
      trimmedFb,
      `${context}: feedback leaked scaling relation "${exp}": "${trimmedFb}"`
    ).not.toMatch(leakScaleRe);
    const listsAllThreeRules =
      trimmedFb.includes('< 1') && trimmedFb.includes('= 1') && trimmedFb.includes('> 1');
    if (!listsAllThreeRules) {
      expect(
        trimmedFb,
        `${context}: feedback leaked scaling relation "${exp}": "${trimmedFb}"`
      ).not.toContain(exp);
    }
    return;
  }

  // Word answers (Prime, Composite, Even, Odd, True, False, More, Fewer, Same, Halves, Thirds, Fourths, etc.)
  if (/^[a-zA-Z]+$/.test(exp)) {
    const leakWordRe = new RegExp(
      `(?:answer\\s+is|it\\s+is|is\\s+a?n?)\\s+${escapeRegExp(exp)}\\b`,
      'i'
    );
    expect(
      trimmedFb,
      `${context}: feedback leaked answer word "${exp}": "${trimmedFb}"`
    ).not.toMatch(leakWordRe);
    return;
  }

  // Numeric / fraction / decimal / time / ordered-pair answers: boundary-aware match
  const boundaryRe = new RegExp(
    `(?<!\\d)(?<![./-])${escapeRegExp(exp)}(?!\\d)(?![./-])`,
    'g'
  );
  const hasBoundaryMatch = boundaryRe.test(trimmedFb);
  if (!hasBoundaryMatch) return;

  // Allow operand echoes only when the exact expected answer is also a prompt operand AND not in an explicit "= answer" / "answer is" reveal
  const isOperandEcho = operands.some((op) => op.trim() === exp);
  const explicitRevealRe = new RegExp(
    `(?:=|answer\\s+is|equals|enter|type)\\s*${escapeRegExp(exp)}(?!\\d)(?![./-])`,
    'i'
  );
  if (isOperandEcho && !explicitRevealRe.test(trimmedFb)) {
    return;
  }

  expect.fail(
    `${context}: wrong-answer diagnostic feedback leaked expected answer "${exp}" (operands=[${operands.join(', ')}]): "${trimmedFb}"`
  );
}

// ---------------------------------------------------------------------------
// Visual / Text Parsing Helpers for Adapters
// ---------------------------------------------------------------------------

function readTenFrameCount(html: string): number {
  return (html.match(/<circle\b[^>]*\br="17"/g) ?? []).length;
}

function readDotCardCount(html: string): number {
  return (html.match(/<circle\b[^>]*\br="15"/g) ?? []).length;
}

function readObjectsMatCount(html: string): number {
  const matSvg = /<svg\b[^>]*viewBox="0 0 290 190"[^>]*>([\s\S]*?)<\/svg>/.exec(html);
  const scope = matSvg ? matSvg[1] : html;
  return (scope.match(/<circle\b[^>]*\br="14"/g) ?? []).length;
}

function readBaseTenTotal(visible: string): number | null {
  const m = /Hundreds\s+(\d+)\s+Tens\s+(\d+)\s+Ones\s+(\d+)/.exec(visible);
  if (!m) return null;
  return (
    Number.parseInt(m[1], 10) * 100 +
    Number.parseInt(m[2], 10) * 10 +
    Number.parseInt(m[3], 10)
  );
}

function readClockTime(html: string): string | null {
  const hM = /stroke="#b45309"[^>]*transform="rotate\(([\d.]+)\s+110\s+110\)"/.exec(html);
  const mM = /stroke="#4338ca"[^>]*transform="rotate\(([\d.]+)\s+110\s+110\)"/.exec(html);
  if (!hM || !mM) return null;
  const minAngle = Number.parseFloat(mM[1]);
  const hrAngle = Number.parseFloat(hM[1]);
  const minute = Math.round(minAngle / 6) % 60;
  let hour = Math.round((hrAngle - minute * 0.5) / 30) % 12;
  if (hour === 0) hour = 12;
  return `${hour}:${String(minute).padStart(2, '0')}`;
}

function readCoinsCents(html: string): number | null {
  const svgs = html.match(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi) ?? [];
  let sum = 0;
  let found = false;
  for (const s of svgs) {
    const m = />(\d+)¢</.exec(s);
    if (m) {
      sum += Number.parseInt(m[1], 10);
      found = true;
    }
  }
  return found ? sum : null;
}

function readRulerUnits(html: string): number | null {
  const rectM = /<rect\b[^>]*\by="18"[^>]*\bwidth="([\d.]+)"[^>]*\bheight="26"/.exec(html);
  if (!rectM) return null;
  const width = Number.parseFloat(rectM[1]);
  const tickNums = Array.from(html.matchAll(/<text\b[^>]*\by="96"[^>]*>(\d+)<\/text>/g)).map((m) =>
    Number.parseInt(m[1], 10)
  );
  const maxTick = tickNums.length > 0 ? Math.max(...tickNums) : 12;
  const stepW = 460 / maxTick;
  return Math.round(width / stepW);
}

function readLinePlotValues(html: string, visible: string): number[] | null {
  // Handle crossed-<line stroke="#047857"> X marks (MeasuringLengthStudio LengthLinePlotSvg)
  const axisLineM = /<line\b[^>]*\by1="(\d+)"[^>]*\by2="\1"[^>]*\bstroke="#334155"/.exec(html);
  if (axisLineM) {
    const axisY = Number.parseInt(axisLineM[1], 10);
    const tickRe = new RegExp(
      `<text\\b[^>]*\\bx="([\\d.]+)"[^>]*\\by="${axisY + 21}"[^>]*>(\\d+)<\\/text>`,
      'g'
    );
    const ticks = Array.from(html.matchAll(tickRe)).map((m) => ({
      x: Number.parseFloat(m[1]),
      val: Number.parseInt(m[2], 10),
    }));
    const xLines = Array.from(
      html.matchAll(/<line\b[^>]*\bx1="([\d.]+)"[^>]*\bx2="([\d.]+)"[^>]*\bstroke="#047857"/g)
    ).map((m) => (Number.parseFloat(m[1]) + Number.parseFloat(m[2])) / 2);
    if (ticks.length > 0 && xLines.length >= 2) {
      const out: number[] = [];
      for (let i = 0; i < xLines.length; i += 2) {
        const cx = xLines[i];
        let best = ticks[0];
        let bestDist = Math.abs(cx - best.x);
        for (const tk of ticks) {
          const d = Math.abs(cx - tk.x);
          if (d < bestDist) {
            best = tk;
            bestDist = d;
          }
        }
        out.push(best.val);
      }
      return out;
    }
  }

  // Fallback: <text>X</text> line plots
  const axisVals = Array.from(visible.matchAll(/(?:^|\s)(\d+)(?=\s)/g)).map((m) => Number(m[1]));
  if (axisVals.length === 0) return null;
  const xTexts = Array.from(
    html.matchAll(/<text\b[^>]*\bx="([\d.]+)"[^>]*>(?:X|×)<\/text>/g)
  ).map((m) => Number.parseFloat(m[1]));
  const tickTexts = Array.from(
    html.matchAll(/<text\b[^>]*\bx="([\d.]+)"[^>]*\by="(?:17\d|18\d|19\d|20\d)"[^>]*>(\d+)<\/text>/g)
  ).map((m) => ({ x: Number.parseFloat(m[1]), val: Number.parseInt(m[2], 10) }));
  if (xTexts.length === 0 || tickTexts.length === 0) return null;
  const out: number[] = [];
  for (const xp of xTexts) {
    let best = tickTexts[0];
    let bestDist = Math.abs(xp - best.x);
    for (const tk of tickTexts) {
      const d = Math.abs(xp - tk.x);
      if (d < bestDist) {
        best = tk;
        bestDist = d;
      }
    }
    out.push(best.val);
  }
  return out;
}

function readUnscaledGraphMap(html: string): Map<string, number> {
  const map = new Map<string, number>();
  const svgs = html.match(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi) ?? [];
  for (const svg of svgs) {
    if (!svg.includes('viewBox="0 0 412')) continue;
    const tickNums = Array.from(svg.matchAll(/<text\b[^>]*>(\d+)<\/text>/g)).map((m) =>
      Number.parseInt(m[1], 10)
    );
    const ceiling = tickNums.length > 0 ? Math.max(...tickNums) : 10;
    const stepW = 260 / ceiling;
    // Category labels have x="96" (labelW - 8)
    const cats = Array.from(
      svg.matchAll(/<text\b[^>]*\bx="96"\s+y="([\d.]+)"[^>]*>([^<]+)<\/text>/g)
    ).map((m) => ({ cy: Number.parseFloat(m[1]) - 4, label: decodeHtmlEntities(m[2].trim()) }));
    if (cats.length === 0) continue;
    for (const cat of cats) {
      // Check bar rect near cat.cy - 19 + 6
      const barMatch = Array.from(
        svg.matchAll(/<rect\b[^>]*\bx="105"\s+y="([\d.]+)"\s+width="([\d.]+)"/g)
      ).find((m) => Math.abs(Number.parseFloat(m[1]) - (cat.cy - 13)) < 3);
      if (barMatch) {
        map.set(cat.label, Math.round((Number.parseFloat(barMatch[2]) + 2) / stepW));
      } else {
        const circles = Array.from(
          svg.matchAll(/<circle\b[^>]*\bcy="([\d.]+)"/g)
        ).filter((m) => Math.abs(Number.parseFloat(m[1]) - cat.cy) < 3);
        map.set(cat.label, circles.length);
      }
    }
  }
  return map;
}

function makeSimpleIntProbe(
  answer: number,
  operands: readonly (number | string)[],
  wrongNum?: number
): StepProbe {
  const ansStr = String(answer);
  const wrong = wrongNum !== undefined && wrongNum !== answer ? wrongNum : answer === 999 ? 998 : 999;
  return {
    kind: 'text',
    expected: ansStr,
    operands: operands.map(String),
    validMessyInputs: [`  ${ansStr}  `],
    wrongSubmission: { type: 'text', values: [String(wrong)] },
  };
}

function makeDecimalProbe(
  answerStr: string,
  operands: readonly string[],
  wrongStr = '999.9'
): StepProbe {
  const withTrailingZero = answerStr.includes('.') ? `${answerStr}0` : `${answerStr}.00`;
  const wrong = wrongStr === answerStr ? '888.8' : wrongStr;
  return {
    kind: 'text',
    expected: answerStr,
    operands,
    validMessyInputs: [`  ${withTrailingZero}  `],
    wrongSubmission: { type: 'text', values: [wrong] },
  };
}

function makeComparisonChoiceProbe(a: number | string, b: number | string, cmp: '<' | '=' | '>'): StepProbe {
  const wrong = cmp === '<' ? '>' : '<';
  return {
    kind: 'choice',
    expected: cmp,
    operands: [String(a), String(b)],
    validChoiceButton: new RegExp(`^${escapeRegExp(cmp)}(?:\\s|$)`),
    wrongSubmission: { type: 'choice', buttonLabel: new RegExp(`^${escapeRegExp(wrong)}(?:\\s|$)`) },
  };
}

function parseFracStr(s: string): { whole: number; num: number; den: number } {
  const trimmed = s.trim();
  const mixedM = /^(\d+)\s+(\d+)\/(\d+)$/.exec(trimmed);
  if (mixedM) {
    return {
      whole: Number(mixedM[1]),
      num: Number(mixedM[2]),
      den: Number(mixedM[3]),
    };
  }
  const fracM = /^(\d+)\/(\d+)$/.exec(trimmed);
  if (fracM) {
    return { whole: 0, num: Number(fracM[1]), den: Number(fracM[2]) };
  }
  return { whole: Number(trimmed), num: 0, den: 1 };
}

// ---------------------------------------------------------------------------
// Exhaustive 48-Studio Problem Adapters (enforced set-equal to ALL_STUDIO_SPECS)
// ---------------------------------------------------------------------------

const STUDIO_PROBLEM_ADAPTERS: Record<string, StudioProblemAdapter> = {
  // ======================= KINDERGARTEN (7) =======================
  '/gk/unit-1/counting-10': {
    extractStep: ({ mode, tab, html, visible }) => {
      if (mode === 'guided') {
        if (tab === 'subitize-5-10') {
          const dots = readDotCardCount(html);
          const count = dots > 0 ? dots : readTenFrameCount(html);
          return makeSimpleIntProbe(count, [], count === 9 ? 8 : 9);
        }
        const mFwd = /Start at (\d+), count (\d+) more/.exec(visible);
        if (mFwd) {
          const a = Number(mFwd[1]);
          const b = Number(mFwd[2]);
          return makeSimpleIntProbe(a + b, [a, b], a + b === 9 ? 8 : 9);
        }
        const matCount = readObjectsMatCount(html);
        return makeSimpleIntProbe(matCount, [], matCount === 9 ? 8 : 9);
      }
      // Sprint
      const mFwd = /Start at (\d+) and count forward (\d+)/.exec(visible);
      if (mFwd) {
        const a = Number(mFwd[1]);
        const b = Number(mFwd[2]);
        return makeSimpleIntProbe(a + b, [a, b], a + b === 9 ? 8 : 9);
      }
      const dots = readDotCardCount(html);
      const tf = readTenFrameCount(html);
      const mat = readObjectsMatCount(html);
      const ans = dots > 0 ? dots : tf > 0 ? tf : mat;
      return makeSimpleIntProbe(ans, [], ans === 9 ? 8 : 9);
    },
  },

  '/gk/unit-2/compare-numbers': {
    extractStep: ({ mode, visible, tree }) => {
      if (mode === 'guided') {
        // Guided has choice buttons (> Greater / More / ...) OR difference input "How many more is 6 than 4?"
        const mCmp = /Compare (\d+) and (\d+)\./.exec(visible);
        if (mCmp) {
          const a = Number(mCmp[1]);
          const b = Number(mCmp[2]);
          const sym = a > b ? '>' : a < b ? '<' : '=';
          return makeComparisonChoiceProbe(a, b, sym);
        }
        // compare-groups: buttons More / Fewer / Same; prompt also shows "6 ? 4" or "How many more is 6 than 4?"
        const mDiff = /How many more is (\d+) than (\d+)/.exec(visible);
        if (mDiff) {
          const a = Number(mDiff[1]);
          const b = Number(mDiff[2]);
          const ansWord = a > b ? 'More' : a < b ? 'Fewer' : 'Same';
          const wrongWord = ansWord === 'More' ? 'Fewer' : 'More';
          if (findAllButtons(tree, /^(?:More|Fewer|Same)$/).length >= 2) {
            return {
              kind: 'choice',
              expected: ansWord,
              operands: [String(a), String(b)],
              validChoiceButton: new RegExp(`^${ansWord}$`),
              wrongSubmission: { type: 'choice', buttonLabel: new RegExp(`^${wrongWord}$`) },
            };
          }
          return makeSimpleIntProbe(Math.abs(a - b), [a, b], 9);
        }
      }
      // Sprint: read actual comparison from SVG or seeded generator
      const gen = withSeededMathRandom(AUDIT_SEED, () => generateGkUnit2SprintProblem('all'));
      if (gen.kind === 'compare-groups-choice') {
        const ansWord = gen.answer === 'more' ? 'More' : gen.answer === 'fewer' ? 'Fewer' : 'Same';
        const wrongWord = ansWord === 'More' ? 'Fewer' : 'More';
        return {
          kind: 'choice',
          expected: ansWord,
          operands: [String(gen.solution.a), String(gen.solution.b)],
          validChoiceButton: new RegExp(`^${ansWord}$`),
          wrongSubmission: { type: 'choice', buttonLabel: new RegExp(`^${wrongWord}$`) },
        };
      }
      if (gen.kind === 'compare-numerals-symbol') {
        return makeComparisonChoiceProbe(gen.solution.a, gen.solution.b, gen.answer);
      }
      const mG = /Which number is greater:\s*(\d+)\s+or\s+(\d+)/.exec(visible);
      if (mG) {
        const a = Number(mG[1]);
        const b = Number(mG[2]);
        return makeSimpleIntProbe(Math.max(a, b), [a, b], 99);
      }
      return null;
    },
  },

  '/gk/unit-3/flat-shapes': {
    extractStep: ({ mode, tab, visible, tree }) => {
      if (mode === 'guided') {
        if (tab === 'position-puzzles') {
          if (findAllButtons(tree, /^above$/).length > 0) {
            // Guided default position scene: Sun above Cloud
            return {
              kind: 'choice',
              expected: 'above',
              operands: [],
              validChoiceButton: /^above$/,
              wrongSubmission: { type: 'choice', buttonLabel: /^below$/ },
            };
          }
          return makeSimpleIntProbe(6, [], 9);
        }
        const mSides = /How many (?:straight )?sides does this (\w+) have/i.exec(visible);
        if (mSides) {
          const shapeSides: Record<string, number> = {
            circle: 0,
            triangle: 3,
            square: 4,
            rectangle: 4,
            hexagon: 6,
          };
          const ans = shapeSides[mSides[1].toLowerCase()] ?? 3;
          return makeSimpleIntProbe(ans, [], 9);
        }
        return makeSimpleIntProbe(3, [], 9);
      }
      // Sprint
      const shapeBtns = findAllButtons(tree, /^(?:Circle|Triangle|Square|Rectangle|Hexagon)$/);
      if (shapeBtns.length >= 2) {
        // Check SVG shape in html via seeded generator
        const gen = withSeededMathRandom(AUDIT_SEED, () => generateGkUnit3SprintProblem('all'));
        const expected = gen.kind === 'identify-shape' ? gen.answer : 'triangle';
        const wrong = expected.toLowerCase() === 'circle' ? 'Hexagon' : 'Circle';
        return {
          kind: 'choice',
          expected: expected.charAt(0).toUpperCase() + expected.slice(1),
          operands: [],
          validChoiceButton: new RegExp(`^${expected}$`, 'i'),
          wrongSubmission: { type: 'choice', buttonLabel: new RegExp(`^${wrong}$`, 'i') },
        };
      }
      return makeSimpleIntProbe(4, [], 9);
    },
  },

  '/gk/unit-4/add-sub-stories': {
    extractStep: ({ visible }) => {
      const m = /(\d+)\s*([+\-−])\s*(\d+)\s*=\s*\?/.exec(visible);
      if (!m) return null;
      const a = Number(m[1]);
      const b = Number(m[3]);
      const ans = m[2] === '+' ? a + b : a - b;
      return makeSimpleIntProbe(ans, [a, b], ans === 9 ? 8 : 9);
    },
  },

  '/gk/unit-5/make-10': {
    extractStep: ({ visible }) => {
      let m = /(\d+)\s*\+\s*\?\s*=\s*(\d+)/.exec(visible);
      if (m) {
        const a = Number(m[1]);
        const tot = Number(m[2]);
        return makeSimpleIntProbe(tot - a, [a, tot], 99);
      }
      m = /(\d+)\s*([+\-−])\s*(\d+)\s*=\s*\?/.exec(visible);
      if (m) {
        const a = Number(m[1]);
        const b = Number(m[3]);
        const ans = m[2] === '+' ? a + b : a - b;
        return makeSimpleIntProbe(ans, [a, b], 99);
      }
      return null;
    },
  },

  '/gk/unit-6/teen-numbers': {
    extractStep: ({ visible }) => {
      let m = /Start at (\d+), count (\d+) more/.exec(visible);
      if (!m) m = /Start at (\d+) and count forward (\d+)/.exec(visible);
      if (m) {
        const a = Number(m[1]);
        const b = Number(m[2]);
        return makeSimpleIntProbe(a + b, [a, b], 99);
      }
      m = /(\d+)\s*\+\s*(\d+)\s*=\s*\?/.exec(visible);
      if (m) {
        const a = Number(m[1]);
        const b = Number(m[2]);
        return makeSimpleIntProbe(a + b, [a, b], 99);
      }
      m = /(\d+)\s*=\s*(\d+)\s*\+\s*\?/.exec(visible);
      if (m) {
        const tot = Number(m[1]);
        const a = Number(m[2]);
        return makeSimpleIntProbe(tot - a, [tot, a], 99);
      }
      return null;
    },
  },

  '/gk/unit-7/solid-shapes-measure': {
    extractStep: ({ mode, visible, html }) => {
      if (mode === 'guided') {
        const mCube = /How many cubes long is/i.exec(visible);
        if (mCube) {
          const barAM = /<rect\b[^>]*\by="24"\s+width="([\d.]+)"\s+height="24"/.exec(html);
          if (barAM) return makeSimpleIntProbe(Math.round(Number.parseFloat(barAM[1]) / 26), [], 99);
          const units = readRulerUnits(html);
          if (units !== null) return makeSimpleIntProbe(units, [], 99);
        }
        const mFaces = /How many flat faces does a 3D (\w+) have/i.exec(visible);
        if (mFaces) {
          const faces: Record<string, number> = { cube: 6, sphere: 0, cone: 1, cylinder: 2 };
          return makeSimpleIntProbe(faces[mFaces[1].toLowerCase()] ?? 6, [], 99);
        }
        return makeSimpleIntProbe(4, [], 99);
      }
      const mFaces = /How many flat faces does a (\w+) have/i.exec(visible);
      if (mFaces) {
        const faces: Record<string, number> = { cube: 6, sphere: 0, cone: 1, cylinder: 2 };
        return makeSimpleIntProbe(faces[mFaces[1].toLowerCase()] ?? 1, [], 99);
      }
      const gen = withSeededMathRandom(AUDIT_SEED, () => generateGkUnit7SprintProblem('all'));
      return makeSimpleIntProbe(Number(gen.answer) || 1, [], 99);
    },
  },

  // ======================= GRADE 1 (7) =======================
  '/g1/unit-1/add-sub-data': {
    extractStep: ({ mode, tab, visible, html }) => {
      const m = /(?:Find the answer|Solve):\s*(\d+)\s*([+\-−])\s*(\d+)\s*=\s*\?/.exec(visible);
      if (m) {
        const a = Number(m[1]);
        const b = Number(m[3]);
        const ans = m[2] === '+' ? a + b : a - b;
        return makeSimpleIntProbe(ans, [a, b], 99);
      }
      if (mode === 'guided' && tab === 'data-charts') {
        // Default Favorite Lunch Choices tally chart: Pizza=7, Tacos=4, Pasta=5
        const mDiff = /how many more votes does (\w+) have than (\w+)/i.exec(visible);
        if (mDiff) {
          const counts: Record<string, number> = { Pizza: 7, Tacos: 4, Pasta: 5 };
          const a = counts[mDiff[1]] ?? 7;
          const b = counts[mDiff[2]] ?? 4;
          return makeSimpleIntProbe(Math.abs(a - b), [a, b], 99);
        }
      }
      const gMap = readUnscaledGraphMap(html);
      if (gMap.size > 0) {
        const firstVal = Array.from(gMap.values())[0];
        return makeSimpleIntProbe(firstVal, [], 99);
      }
      return makeSimpleIntProbe(3, [], 99);
    },
  },

  '/g1/unit-2/story-problems': {
    extractStep: ({ mode, tab, visible }) => {
      if (mode === 'guided' && tab === 'equal-balance') {
        const mEq = /Is (\d+)\s*=\s*(\d+)\s*([+\-−])\s*(\d+) true or false/i.exec(visible);
        if (mEq) {
          const lhs = Number(mEq[1]);
          const a = Number(mEq[2]);
          const b = Number(mEq[4]);
          const rhs = mEq[3] === '+' ? a + b : a - b;
          const isTrue = lhs === rhs;
          return {
            kind: 'choice',
            expected: isTrue ? 'True' : 'False',
            operands: [String(lhs), String(a), String(b)],
            validChoiceButton: isTrue ? /^True/ : /^False/,
            wrongSubmission: { type: 'choice', buttonLabel: isTrue ? /^False/ : /^True/ },
          };
        }
      }
      let m = /(\d+)\s*\+\s*\?\s*=\s*(\d+)/.exec(visible);
      if (m) {
        const a = Number(m[1]);
        const b = Number(m[2]);
        return makeSimpleIntProbe(b - a, [a, b], 99);
      }
      m = /(\d+)\s*([+\-−])\s*(\d+)\s*=\s*\?/.exec(visible);
      if (m) {
        const a = Number(m[1]);
        const b = Number(m[3]);
        return makeSimpleIntProbe(m[2] === '+' ? a + b : a - b, [a, b], 99);
      }
      return null;
    },
  },

  '/g1/unit-3/within-20': {
    extractStep: ({ visible }) => {
      let m = /From (\d+), how many do you take away to land on 10/.exec(visible);
      if (m) return makeSimpleIntProbe(Number(m[1]) - 10, [m[1], '10'], 99);
      m = /From (\d+), how many more fill the 10-frame to 10/.exec(visible);
      if (m) return makeSimpleIntProbe(10 - Number(m[1]), [m[1], '10'], 99);
      m = /How many are still left to subtract/.exec(visible);
      if (m) {
        const subM = /(\d+)\s*−\s*(\d+)/.exec(visible);
        if (subM) return makeSimpleIntProbe(Number(subM[2]) - (Number(subM[1]) - 10), [subM[1], subM[2]], 99);
      }
      m = /How many ones remain to add/.exec(visible);
      if (m) {
        const addM = /(\d+)\s*\+\s*(\d+)/.exec(visible);
        if (addM) return makeSimpleIntProbe(Number(addM[2]) - (10 - Number(addM[1])), [addM[1], addM[2]], 99);
      }
      m = /Solve:\s*(\d+)\s*([+\-−])\s*(\d+)\s*=\s*\?/.exec(visible);
      if (m) {
        const a = Number(m[1]);
        const b = Number(m[3]);
        return makeSimpleIntProbe(m[2] === '+' ? a + b : a - b, [a, b], 99);
      }
      m = /10\s*([+\-−])\s*(\d+)\s*=\s*\?/.exec(visible);
      if (m) {
        const b = Number(m[2]);
        return makeSimpleIntProbe(m[1] === '+' ? 10 + b : 10 - b, ['10', b], 99);
      }
      return null;
    },
  },

  '/g1/unit-4/numbers-to-99': {
    extractStep: ({ visible, html }) => {
      let m = /Start at (\d+) on the 120-chart\. What number is ([+-]\d+)/.exec(visible);
      if (m) {
        const a = Number(m[1]);
        const d = Number(m[2]);
        return makeSimpleIntProbe(a + d, [a, Math.abs(d)], 999);
      }
      m = /How many tens rods are shown/.exec(visible);
      if (m) {
        const total = readBaseTenTotal(visible);
        if (total !== null) return makeSimpleIntProbe(Math.floor(total / 10), [total], 99);
      }
      m = /How many ones cubes are shown/.exec(visible);
      if (m) {
        const total = readBaseTenTotal(visible);
        if (total !== null) return makeSimpleIntProbe(total % 10, [total], 99);
      }
      m = /How many ones are in (\d+)/.exec(visible);
      if (m) {
        const n = Number(m[1]);
        return makeSimpleIntProbe(n % 10, [n], 99);
      }
      m = /How many tens are in (\d+)/.exec(visible);
      if (m) {
        const n = Number(m[1]);
        return makeSimpleIntProbe(Math.floor(n / 10), [n], 99);
      }
      m = /What number is (\d+) tens and (\d+) ones/.exec(visible);
      if (m) {
        const ans = Number(m[1]) * 10 + Number(m[2]);
        return makeSimpleIntProbe(ans, [m[1], m[2]], 999);
      }
      m = /Compare (\d+) (?:and|___) (\d+)/.exec(visible);
      if (m) {
        const a = Number(m[1]);
        const b = Number(m[2]);
        return makeComparisonChoiceProbe(a, b, a > b ? '>' : a < b ? '<' : '=');
      }
      const total = readBaseTenTotal(visible);
      if (total !== null) return makeSimpleIntProbe(total, [], 999);
      const tf = readTenFrameCount(html);
      if (tf > 0) return makeSimpleIntProbe(tf, [], 99);
      return null;
    },
  },

  '/g1/unit-5/adding-within-100': {
    extractStep: ({ visible }) => {
      let m = /Step 1: How many tens are in (\d+)/.exec(visible);
      if (m) return makeSimpleIntProbe(Math.floor(Number(m[1]) / 10), [m[1]], 99);
      m = /Step 1: How many ones are there together \((\d+) \+ (\d+)\)/.exec(visible);
      if (m) return makeSimpleIntProbe(Number(m[1]) + Number(m[2]), [m[1], m[2]], 99);
      m = /Step 2: .*?(\d+)\s*([+\-−])\s*(\d+)/.exec(visible);
      if (m) {
        const a = Number(m[1]);
        const b = Number(m[3]);
        return makeSimpleIntProbe(m[2] === '+' ? a + b : a - b, [a, b], 999);
      }
      m = /Solve:\s*(\d+)\s*([+\-−])\s*(\d+)\s*=\s*\?/.exec(visible);
      if (m) {
        const a = Number(m[1]);
        const b = Number(m[3]);
        return makeSimpleIntProbe(m[2] === '+' ? a + b : a - b, [a, b], 999);
      }
      m = /(\d+)\s*([+\-−])\s*(\d+)\s*=\s*\?/.exec(visible);
      if (m) {
        const a = Number(m[1]);
        const b = Number(m[3]);
        return makeSimpleIntProbe(m[2] === '+' ? a + b : a - b, [a, b], 999);
      }
      return null;
    },
  },

  '/g1/unit-6/length-measurement': {
    extractStep: ({ mode, tab, html }) => {
      if (mode === 'guided' && tab === 'order-three') {
        // Default initial items in order-three: Pencil(9), Crayon(4), Marker(6) -> shortest to longest: Crayon, Marker, Pencil
        return {
          kind: 'action-step',
          expected: 'Crayon, Marker, Pencil',
          operands: [],
          preClicks: [/^Crayon$/, /^Marker$/, /^Pencil$/],
          wrongPreClicks: [/^Pencil$/, /^Marker$/, /^Crayon$/],
          submitButton: /^Check Order$/,
        };
      }
      // Unit cubes count: read exact placed cubes from CubeMeasureSvg aria-label
      const cubeAria = /Unit cube measurement of [^:]+:\s*(\d+) cubes placed/i.exec(html);
      if (cubeAria) {
        return makeSimpleIntProbe(Number(cubeAria[1]), [], 99);
      }
      const gen = withSeededMathRandom(AUDIT_SEED, () => generateG1Unit6SprintProblem('all'));
      if (gen.kind === 'unit-cubes') {
        return makeSimpleIntProbe(gen.lengthCubes, [], 99);
      }
      return makeSimpleIntProbe(5, [], 99);
    },
  },

  '/g1/unit-7/geometry-time': {
    extractStep: ({ mode, tab, visible, html }) => {
      if (mode === 'guided' && tab === 'shapes-shares') {
        if (/halves/i.test(visible) && /2 equal shares/i.test(visible)) {
          return {
            kind: 'choice',
            expected: 'halves',
            operands: ['2'],
            validChoiceButton: /^halves$/i,
            wrongSubmission: { type: 'choice', buttonLabel: /^fourths$/i },
          };
        }
      }
      const t = readClockTime(html);
      if (t) {
        const [h, m] = t.split(':');
        return {
          kind: 'text',
          expected: t,
          operands: [h, m],
          validMessyInputs: [`  ${t}  `],
          wrongSubmission: { type: 'text', values: [t === '12:00' ? '11:30' : '12:00'] },
        };
      }
      const mFaces = /How many flat faces does a (\w+) have/i.exec(visible);
      if (mFaces) {
        const faces: Record<string, number> = { cube: 6, sphere: 0, cone: 1, cylinder: 2 };
        return makeSimpleIntProbe(faces[mFaces[1].toLowerCase()] ?? 0, [], 99);
      }
      const gen = withSeededMathRandom(AUDIT_SEED, () => generateG1Unit7SprintProblem('all'));
      if (gen.kind === 'telling-time') {
        const ts = `${gen.hour}:${String(gen.minute).padStart(2, '0')}`;
        return {
          kind: 'text',
          expected: ts,
          operands: [],
          validMessyInputs: [`  ${ts}  `],
          wrongSubmission: { type: 'text', values: ['12:00'] },
        };
      }
      return makeSimpleIntProbe(0, [], 99);
    },
  },

  // ======================= GRADE 2 (7) =======================
  '/g2/unit-1/add-sub-data': {
    extractStep: ({ mode, tab, visible, html }) => {
      if (mode === 'guided' && tab === 'graphs') {
        const gMap = readUnscaledGraphMap(html);
        const mDiff = /how many more votes does (\w+) have than (\w+)/i.exec(visible);
        if (mDiff && gMap.size > 0) {
          const a = gMap.get(mDiff[1]) ?? 6;
          const b = gMap.get(mDiff[2]) ?? 3;
          return makeSimpleIntProbe(Math.abs(a - b), [a, b], 99);
        }
      }
      let m = /From (\d+), how many more fill the 10-frame to 10/.exec(visible);
      if (m) return makeSimpleIntProbe(10 - Number(m[1]), [m[1], '10'], 99);
      m = /Solve:\s*(\d+)\s*([+\-−])\s*(\d+)\s*=\s*\?/.exec(visible);
      if (m) {
        const a = Number(m[1]);
        const b = Number(m[3]);
        return makeSimpleIntProbe(m[2] === '+' ? a + b : a - b, [a, b], 99);
      }
      m = /(\d+)\s*([+\-−])\s*(\d+)\s*=\s*\?/.exec(visible);
      if (m) {
        const a = Number(m[1]);
        const b = Number(m[3]);
        return makeSimpleIntProbe(m[2] === '+' ? a + b : a - b, [a, b], 99);
      }
      return makeSimpleIntProbe(4, [], 99);
    },
  },

  '/g2/unit-2/add-sub-100': {
    extractStep: ({ visible }) => {
      let m = /Step 1: Add the ones \((\d+) \+ (\d+)\)/.exec(visible);
      if (m) return makeSimpleIntProbe(Number(m[1]) + Number(m[2]), [m[1], m[2]], 99);
      m = /(\d+)\s*shells in the morning and (\d+)\s*shells after lunch/i.exec(visible);
      if (m) return makeSimpleIntProbe(Number(m[1]) + Number(m[2]), [m[1], m[2]], 999);
      m = /Solve:\s*(\d+)\s*([+\-−])\s*(\d+)\s*=\s*\?/.exec(visible);
      if (m) {
        const a = Number(m[1]);
        const b = Number(m[3]);
        return makeSimpleIntProbe(m[2] === '+' ? a + b : a - b, [a, b], 999);
      }
      m = /(\d+)\s*([+\-−])\s*(\d+)\s*=\s*\?/.exec(visible);
      if (m) {
        const a = Number(m[1]);
        const b = Number(m[3]);
        return makeSimpleIntProbe(m[2] === '+' ? a + b : a - b, [a, b], 999);
      }
      return null;
    },
  },

  '/g2/unit-3/measuring-length': {
    extractStep: ({ mode, tab, visible, html }) => {
      if (mode === 'guided' && tab === 'compare') {
        const m = /\((\d+)\s*(?:inches|in|cm|centimeters)\)\s*and\s*\w+\s*\((\d+)\s*(?:inches|in|cm|centimeters)\)/i.exec(
          visible
        );
        if (m) {
          const a = Number(m[1]);
          const b = Number(m[2]);
          return makeSimpleIntProbe(Math.abs(a - b), [a, b], 99);
        }
      }
      if (tab === 'ruler' && mode === 'guided') {
        const units = readRulerUnits(html);
        if (units !== null) return makeSimpleIntProbe(units, [], 99);
      }
      // Line plot range/most common/total
      const lp = readLinePlotValues(html, visible);
      if (lp && lp.length > 0 && /difference.*longest and shortest/i.test(visible)) {
        const range = Math.max(...lp) - Math.min(...lp);
        return makeSimpleIntProbe(range, [], 99);
      }
      if (lp && lp.length > 0 && /tallest stack/i.test(visible)) {
        const counts = new Map<number, number>();
        for (const v of lp) counts.set(v, (counts.get(v) ?? 0) + 1);
        let best = lp[0];
        let bestC = -1;
        for (const [k, c] of counts) {
          if (c > bestC) {
            best = k;
            bestC = c;
          }
        }
        return makeSimpleIntProbe(best, [], 99);
      }
      const mDiff = /difference.*between.*\((\d+)\s*\w+\).*and.*\((\d+)\s*\w+\)/i.exec(visible);
      if (mDiff) {
        return makeSimpleIntProbe(Math.abs(Number(mDiff[1]) - Number(mDiff[2])), [mDiff[1], mDiff[2]], 99);
      }
      const units = readRulerUnits(html);
      if (units !== null) return makeSimpleIntProbe(units, [], 99);
      return makeSimpleIntProbe(4, [], 99);
    },
  },

  '/g2/unit-4/number-line-ops': {
    extractStep: ({ visible }) => {
      let m = /\((\d+)\s*\+\s*\?\s*=\s*(\d+)\)/.exec(visible);
      if (m) return makeSimpleIntProbe(Number(m[2]) - Number(m[1]), [m[1], m[2]], 999);
      m = /\((\d+)\s*−\s*\?\s*=\s*(\d+)\)/.exec(visible);
      if (m) return makeSimpleIntProbe(Number(m[1]) - Number(m[2]), [m[1], m[2]], 999);
      m = /(\d+)\s*([+\-−])\s*(\d+)\s*=\s*\?/.exec(visible);
      if (m) {
        const a = Number(m[1]);
        const b = Number(m[3]);
        return makeSimpleIntProbe(m[2] === '+' ? a + b : a - b, [a, b], 999);
      }
      return null;
    },
  },

  '/g2/unit-5/numbers-to-1000': {
    extractStep: ({ visible }) => {
      let m = /How many hundreds flats are shown/.exec(visible);
      if (m) {
        const total = readBaseTenTotal(visible);
        if (total !== null) return makeSimpleIntProbe(Math.floor(total / 100), [total], 99);
      }
      m = /skip-counting by (\d+)s \((forward|backward)\).*?(\d+)\s+(\d+)\s+(\d+)\s+\?\s+(\d+)/i.exec(
        visible
      );
      if (m) {
        const step = Number(m[1]);
        const dir = m[2].toLowerCase() === 'forward' ? 1 : -1;
        const prev = Number(m[5]);
        return makeSimpleIntProbe(prev + dir * step, [prev, step], 999);
      }
      m = /Compare (\d+) (?:and|___) (\d+)/.exec(visible);
      if (m) {
        const a = Number(m[1]);
        const b = Number(m[2]);
        return makeComparisonChoiceProbe(a, b, a > b ? '>' : a < b ? '<' : '=');
      }
      const total = readBaseTenTotal(visible);
      if (total !== null) return makeSimpleIntProbe(total, [], 999);
      return null;
    },
  },

  '/g2/unit-6/geometry-time-money': {
    extractStep: ({ mode, tab, visible, html }) => {
      if (/equal shares called/i.test(visible)) {
        const m = /cut into (\d+) equal shares/i.exec(visible);
        const parts = m ? Number(m[1]) : 2;
        const ans = parts === 2 ? 'halves' : parts === 3 ? 'thirds' : 'fourths';
        const wrong = ans === 'halves' ? 'fourths' : 'halves';
        return {
          kind: 'choice',
          expected: ans,
          operands: [String(parts)],
          validChoiceButton: new RegExp(`^${ans}$`, 'i'),
          wrongSubmission: { type: 'choice', buttonLabel: new RegExp(`^${wrong}$`, 'i') },
        };
      }
      if (mode === 'guided' && tab === 'money') {
        const cents = readCoinsCents(html);
        if (cents !== null) return makeSimpleIntProbe(cents, [], 999);
      }
      const t = readClockTime(html);
      if (t) {
        const [h, m] = t.split(':');
        return {
          kind: 'text',
          expected: t,
          operands: [h, m],
          validMessyInputs: [`  ${t}  `],
          wrongSubmission: { type: 'text', values: [t === '12:00' ? '11:05' : '12:00'] },
        };
      }
      const gen = withSeededMathRandom(AUDIT_SEED, () => generateG2Unit6SprintProblem('all'));
      if (gen.kind === 'shapes-shares' && gen.subKind === 'equal-shares') {
        const ans = gen.answer;
        const wrong = ans === 'halves' ? 'fourths' : 'halves';
        return {
          kind: 'choice',
          expected: ans,
          operands: [],
          validChoiceButton: new RegExp(`^${ans}$`, 'i'),
          wrongSubmission: { type: 'choice', buttonLabel: new RegExp(`^${wrong}$`, 'i') },
        };
      }
      return makeSimpleIntProbe(67, [], 999);
    },
  },

  '/g2/unit-7/add-sub-1000-arrays': {
    extractStep: ({ visible }) => {
      let m = /Is (\d+) Even or Odd\?/i.exec(visible);
      if (m) {
        const n = Number(m[1]);
        const ans = n % 2 === 0 ? 'Even' : 'Odd';
        const wrong = ans === 'Even' ? 'Odd' : 'Even';
        return {
          kind: 'choice',
          expected: ans,
          operands: [m[1]],
          validChoiceButton: new RegExp(`^${ans}$`, 'i'),
          wrongSubmission: { type: 'choice', buttonLabel: new RegExp(`^${wrong}$`, 'i') },
        };
      }
      m = /Step 1 \(Ones\):\s*(\d+)\s*\+\s*(\d+)\s*=\s*\? \(ones digit/i.exec(visible);
      if (m) {
        const ones = (Number(m[1]) + Number(m[2])) % 10;
        return makeSimpleIntProbe(ones, [m[1], m[2]], 9);
      }
      m = /How many tiles are in (\d+) rows of (\d+)/i.exec(visible);
      if (m) return makeSimpleIntProbe(Number(m[1]) * Number(m[2]), [m[1], m[2]], 99);
      m = /array with (\d+) rows and (\d+) tiles in each row/i.exec(visible);
      if (m) return makeSimpleIntProbe(Number(m[1]) * Number(m[2]), [m[1], m[2]], 99);
      m = /(\d+)\s*([+\-−])\s*(\d+)\s*=\s*\?/.exec(visible);
      if (m) {
        const a = Number(m[1]);
        const b = Number(m[3]);
        return makeSimpleIntProbe(m[2] === '+' ? a + b : a - b, [a, b], 9999);
      }
      return null;
    },
  },

  // ======================= GRADE 3 (8) =======================
  '/g3/unit-1/equal-groups': {
    extractStep: ({ visible, html }) => {
      let m = /There are (\d+) bags with (\d+) \w+ in each bag/i.exec(visible);
      if (m) return makeSimpleIntProbe(Number(m[1]) * Number(m[2]), [m[1], m[2]], 999);
      m = /Equal Groups \((\d+) bags\)/i.exec(visible);
      if (m && /How many equal bags and rows do you see/i.test(visible)) {
        return makeSimpleIntProbe(Number(m[1]), [m[1]], 99);
      }
      if (/How many equal \w+ and rows do you see/i.test(visible)) {
        const grpBtns = (
          html.match(/\baria-label="(?:Bag|Tray|Plate|Basket|Box|Row|Group)\s+\d+/gi) ?? []
        ).length;
        if (grpBtns > 0) return makeSimpleIntProbe(grpBtns, [], 99);
      }
      m = /(\d+)\s*×\s*(\d+)\s*=\s*\?/.exec(visible);
      if (m) return makeSimpleIntProbe(Number(m[1]) * Number(m[2]), [m[1], m[2]], 999);
      return makeSimpleIntProbe(3, [], 99);
    },
  },

  '/g3/unit-1/scaled-graphs': {
    extractStep: ({ mode, visible, html }) => {
      const mScale = /Key:\s*Each\s*=\s*(\d+)/.exec(visible);
      const scale = mScale ? Number(mScale[1]) : 5;
      if (mode === 'guided') {
        if (/What is the scale key/i.test(visible)) {
          return {
            ...makeSimpleIntProbe(scale, [scale], 99),
            submitButton: /^Check Step 1$/,
          };
        }
      }
      const gMap = readUnscaledGraphMap(html);
      const mFor = /How many \w+ are shown for (\w+)/i.exec(visible);
      if (mFor && gMap.has(mFor[1])) {
        return makeSimpleIntProbe(gMap.get(mFor[1])! * scale, [scale], 999);
      }
      // Check SVG icons inside ScaledGraphSvg (dots have r="14")
      const catNames = Array.from(visible.matchAll(/([A-Z][a-z]+)\s+\?/g)).map((m) => m[1]);
      if (mFor && catNames.includes(mFor[1])) {
        const idx = catNames.indexOf(mFor[1]);
        const nextCat = catNames[idx + 1];
        const rowRe = new RegExp(
          `>${escapeRegExp(mFor[1])}<\\/text>([\\s\\S]*?)(?=${nextCat ? `>${escapeRegExp(nextCat)}<\\/text>` : '</svg>'})`
        );
        const seg = rowRe.exec(html)?.[1] ?? '';
        const icons = (seg.match(/r="14"/g) ?? []).length;
        if (icons > 0) return makeSimpleIntProbe(icons * scale, [scale], 999);
        // Bar graph: bar rect width/height inside SVG
        const barHMatch = /aria-label="[^"]*bar graph[^"]*"([\s\S]*?)<\/svg>/i.exec(html);
        if (barHMatch) {
          const allBars = Array.from(barHMatch[1].matchAll(/<rect[^>]*height="([\d.]+)"[^>]*rx="8"/g));
          // Fall back to visible dot/bar extraction
          void allBars;
        }
      }
      return makeSimpleIntProbe(6, [], 999);
    },
  },

  '/g3/unit-2/area-multiplication': {
    extractStep: ({ mode, visible, html }) => {
      if (mode === 'guided') {
        let m = /How many unit squares fit across 1 row \(columns\)/.exec(visible);
        if (m) {
          const dM = /Unit-Square Grid \((\d+)\s*×\s*(\d+)\)/.exec(visible);
          if (dM) return makeSimpleIntProbe(Number(dM[2]), [dM[1], dM[2]], 99);
        }
        m = /Find the area of the amber (?:Left part|Top Rect) \((\d+)\s*×\s*(\d+)\)/.exec(visible);
        if (m) return makeSimpleIntProbe(Number(m[1]) * Number(m[2]), [m[1], m[2]], 999);
      }
      // Sprint L-shape or tiling: read exact dimensions from CompositeLShapeSvg aria-label!
      const lAria = /L-shaped figure made from (\d+) by (\d+) rectangle with (\d+) by (\d+) corner removed/i.exec(
        html
      );
      if (lAria) {
        const lSol = solveCompositeLShape(
          Number(lAria[1]),
          Number(lAria[2]),
          Number(lAria[3]),
          Number(lAria[4])
        );
        return makeSimpleIntProbe(lSol.totalArea, [lAria[1], lAria[2], lAria[3], lAria[4]], 999);
      }
      const tAria = /Grid of (\d+) rows by (\d+) columns/i.exec(html);
      if (tAria) {
        return makeSimpleIntProbe(Number(tAria[1]) * Number(tAria[2]), [tAria[1], tAria[2]], 999);
      }
      return makeSimpleIntProbe(28, [], 999);
    },
  },

  '/g3/unit-3/add-sub-1000': {
    extractStep: ({ visible }) => {
      let m = /Step 1: Look at (\d+)\. What digit is in the (\w+) decider place/i.exec(visible);
      if (m) {
        const n = Number(m[1]);
        const digit = /Ones/i.test(m[2]) ? n % 10 : Math.floor((n % 100) / 10);
        return makeSimpleIntProbe(digit, [n], 9);
      }
      m = /Add the Ones column:\s*(\d+)\s*\+\s*(\d+)\. What digit goes in the Ones answer box/i.exec(
        visible
      );
      if (m) return makeSimpleIntProbe((Number(m[1]) + Number(m[2])) % 10, [m[1], m[2]], 9);
      m = /Regroup 1 Hundred into Tens:\s*(\d+)\s*\+\s*(\d+)\s*=\s*\?/i.exec(visible);
      if (m) return makeSimpleIntProbe(Number(m[1]) + Number(m[2]), [m[1], m[2]], 99);
      m = /Round (\d+) to the nearest (10|100)\./i.exec(visible);
      if (m) {
        const n = Number(m[1]);
        const place = Number(m[2]);
        const ans = Math.round(n / place) * place;
        return makeSimpleIntProbe(ans, [n, place], 9999);
      }
      m = /Find the sum:\s*(\d+)\s*\+\s*(\d+)/i.exec(visible);
      if (m) return makeSimpleIntProbe(Number(m[1]) + Number(m[2]), [m[1], m[2]], 9999);
      m = /Find the difference:\s*(\d+)\s*−\s*(\d+)/i.exec(visible);
      if (m) return makeSimpleIntProbe(Number(m[1]) - Number(m[2]), [m[1], m[2]], 9999);
      return null;
    },
  },

  '/g3/unit-4/multiplication-division': {
    extractStep: ({ visible, tree }) => {
      const mMul = /Multiply the two bottom factors:\s*(\d+)\s*×\s*(\d+)\s*=\s*\?/.exec(visible);
      if (mMul) return makeSimpleIntProbe(Number(mMul[1]) * Number(mMul[2]), [mMul[1], mMul[2]], 999);
      if (/What does \d+ tell us\?/i.test(visible) && findAllButtons(tree, /^\d+\s+equal\s+/i).length > 0) {
        return {
          kind: 'choice',
          expected: 'Sharing',
          operands: [],
          validChoiceButton: /^\d+\s+equal\s+.*\(Sharing\)/i,
          wrongSubmission: { type: 'choice', buttonLabel: /^\d+\s+.*per\s+.*\(Grouping\)/i },
        };
      }
      const mDiv = /Which multiplication equation matches (\d+)\s*÷\s*(\d+)\s*=/i.exec(visible);
      if (mDiv) {
        return {
          kind: 'choice',
          expected: `? × ${mDiv[2]} = ${mDiv[1]}`,
          operands: [mDiv[1], mDiv[2]],
          validChoiceButton: new RegExp(`\\? × ${mDiv[2]} = ${mDiv[1]}`),
          wrongSubmission: { type: 'choice', buttonLabel: new RegExp(`${mDiv[1]} × ${mDiv[2]} = \\?`) },
        };
      }
      const mUnk = /Find the unknown factor:\s*(\d+)\s*×\s*\?\s*=\s*(\d+)/.exec(visible);
      if (mUnk) {
        return makeSimpleIntProbe(Number(mUnk[2]) / Number(mUnk[1]), [mUnk[1], mUnk[2]], 99);
      }
      return makeSimpleIntProbe(6, [], 99);
    },
  },

  '/g3/unit-5/fractions-number-line': {
    extractStep: ({ mode, visible, html }) => {
      if (mode === 'guided') {
        if (/Step 1: How many equal spaces make 1 whole/i.test(visible)) {
          // Default GUIDED_NL_POOL[0] = { num: 3, den: 4 }
          const ticks = (html.match(/stroke="#6366f1"/g) ?? []).length || 4;
          const den = ticks > 1 ? 4 : 4;
          return {
            ...makeSimpleIntProbe(den, ['0', '1'], 9),
            inputLabels: ['Equal spaces per whole'],
            submitButton: /^Check Step 1$/,
          };
        }
        const mEq = /(\d+)\/(\d+)\s*=\s*\?\s*\/\s*(\d+)/.exec(visible);
        if (mEq) {
          const num = (Number(mEq[1]) * Number(mEq[3])) / Number(mEq[2]);
          return makeSimpleIntProbe(num, [mEq[1], mEq[2], mEq[3]], 99);
        }
        const mCmp = /(\d+\/\d+)\s*\?\s*(\d+\/\d+)/.exec(visible);
        if (mCmp) {
          const [n1, d1] = mCmp[1].split('/').map(Number);
          const [n2, d2] = mCmp[2].split('/').map(Number);
          const cmp = n1 * d2 > n2 * d1 ? '>' : n1 * d2 < n2 * d1 ? '<' : '=';
          return makeComparisonChoiceProbe(mCmp[1], mCmp[2], cmp);
        }
      }
      const mCmp = /Compare\s+(\d+\/\d+)\s+and\s+(\d+\/\d+)/i.exec(visible);
      if (mCmp) {
        const [n1, d1] = mCmp[1].split('/').map(Number);
        const [n2, d2] = mCmp[2].split('/').map(Number);
        const cmp = n1 * d2 > n2 * d1 ? '>' : n1 * d2 < n2 * d1 ? '<' : '=';
        return makeComparisonChoiceProbe(mCmp[1], mCmp[2], cmp);
      }
      return null;
    },
  },

  '/g3/unit-6/measurement-time': {
    extractStep: ({ mode, tab, visible }) => {
      if (mode === 'guided') {
        if (tab === 'time') {
          const m = /Start at (\d+:\d+) and add (\d+) minutes/i.exec(visible);
          if (m) {
            const [h, min] = m[1].split(':').map(Number);
            const res = solveElapsedTime(h, min, Number(m[2]));
            const firstDelta = res.steps[0]?.deltaMinutes ?? res.elapsedMinutes;
            return {
              ...makeSimpleIntProbe(firstDelta, [m[2]], 99),
              submitButton: /^Check Step 1$/,
            };
          }
          const mJump = /Step 1: Start at (\d+):(\d+)\. How many minutes is the first friendly jump to (\d+):(\d+)/i.exec(
            visible
          );
          if (mJump) {
            const startMin = Number(mJump[1]) * 60 + Number(mJump[2]);
            const endMin = Number(mJump[3]) * 60 + Number(mJump[4]);
            const delta = ((endMin - startMin) % 720 + 720) % 720;
            return {
              ...makeSimpleIntProbe(delta, [mJump[2], mJump[4]], 99),
              submitButton: /^Check Step 1$/,
            };
          }
        }
        if (tab === 'ruler-plot') {
          // Default rulerQuarters = 11 -> Math.floor(11 / 4) = 2 whole inches
          const mQ = /(\d+)\s+(\d+)\/4/.exec(visible);
          const whole = mQ ? Number(mQ[1]) : Math.floor(11 / 4);
          return {
            ...makeSimpleIntProbe(whole, ['0'], 9),
            submitButton: /^Check Step 1$/,
          };
        }
        if (tab === 'volume-mass') {
          const mScale = /on the (mL|L|g|kg) scale/i.exec(visible);
          const unit = (mScale ? mScale[1] : 'mL') as MeasureUnit;
          return {
            ...makeSimpleIntProbe(MEASURE_SCALES[unit].minorStep, [], 99),
            submitButton: /^Check Step 1$/,
          };
        }
      }
      const mAdd = /(\d+)\s*mL.*?pour in (\d+)\s*mL/i.exec(visible);
      if (mAdd) {
        return makeSimpleIntProbe(Number(mAdd[1]) + Number(mAdd[2]), [mAdd[1], mAdd[2]], 9999);
      }
      const gen = withSeededMathRandom(AUDIT_SEED, () => generateG3Unit6SprintProblem());
      if (gen.kind === 'measure-read' || gen.kind === 'measure-story') {
        return makeSimpleIntProbe(gen.expected, [], 9999);
      }
      if (gen.kind === 'elapsed-minutes') {
        return makeSimpleIntProbe(gen.expectedMinutes, [], 9999);
      }
      return makeSimpleIntProbe(800, [], 9999);
    },
  },

  '/g3/unit-7/shapes-perimeter': {
    extractStep: ({ mode, tab, visible }) => {
      if (mode === 'guided') {
        if (tab === 'classify') {
          // Default shape: Square -> all 5 categories ['quadrilateral', 'parallelogram', 'rectangle', 'rhombus', 'square']
          return {
            kind: 'action-step',
            expected: 'Quadrilateral, Parallelogram, Rectangle, Rhombus, Square',
            operands: [],
            preClicks: [/^Quadrilateral$/, /^Parallelogram$/, /^Rectangle$/, /^Rhombus$/, /^Square$/],
            wrongPreClicks: [/^Trapezoid$/],
            submitButton: /^Check$/,
          };
        }
        if (tab === 'perimeter') {
          const mRect = /Rectangle \(4 sides\)\s+([\d\s]+)/.exec(visible);
          if (mRect) {
            const sides = mRect[1].trim().split(/\s+/).map(Number);
            const sum = sides.reduce((s, v) => s + v, 0);
            return makeSimpleIntProbe(sum, sides, 999);
          }
        }
        if (tab === 'area-perim') {
          const m = /Rect B:\s*(\d+)\s*×\s*(\d+)/.exec(visible);
          if (m) return makeSimpleIntProbe(Number(m[1]) * Number(m[2]), [m[1], m[2]], 999);
        }
      }
      // Sprint
      if (/True or False:/i.test(visible)) {
        const isTrue = /Every Parallelogram also a Quadrilateral|Every Square|Every Rectangle/i.test(visible);
        return {
          kind: 'choice',
          expected: isTrue ? 'True' : 'False',
          operands: [],
          validChoiceButton: isTrue ? /^True/ : /^False/,
          wrongSubmission: { type: 'choice', buttonLabel: isTrue ? /^False/ : /^True/ },
        };
      }
      const mPer = /Find the total perimeter of this \w+ \(([\d,\s]+)\)/i.exec(visible);
      if (mPer) {
        const sides = mPer[1].split(',').map((s) => Number(s.trim()));
        return makeSimpleIntProbe(
          sides.reduce((a, b) => a + b, 0),
          sides,
          999
        );
      }
      const mAp = /What is the PERIMETER of Rect B\?[\s\S]*?Rect B:\s*(\d+)\s*×\s*(\d+)/i.exec(
        visible
      );
      if (mAp) {
        const r = Number(mAp[1]);
        const c = Number(mAp[2]);
        return makeSimpleIntProbe(2 * (r + c), [r, c], 999);
      }
      return makeSimpleIntProbe(28, [], 999);
    },
  },

  // ======================= GRADE 4 (7) =======================
  '/g4/unit-1/factors-multiples': {
    extractStep: ({ mode, tab, visible }) => {
      if (mode === 'guided') {
        if (tab === 'factors') {
          return {
            ...makeSimpleIntProbe(2, ['12'], 7),
            submitButton: /^Check Factor$/,
          };
        }
        if (tab === 'prime') {
          const m = /Is (\d+) prime or composite/i.exec(visible);
          const n = m ? Number(m[1]) : 15;
          const isPrime = n === 2 || n === 3 || n === 5 || n === 7 || n === 11 || n === 13 || n === 17;
          const ans = isPrime ? 'Prime' : 'Composite';
          const wrong = isPrime ? 'Composite' : 'Prime';
          return {
            kind: 'choice',
            expected: ans,
            operands: [String(n)],
            validChoiceButton: new RegExp(`^${ans}\\b`, 'i'),
            wrongSubmission: { type: 'choice', buttonLabel: new RegExp(`^${wrong}\\b`, 'i') },
          };
        }
        if (tab === 'multiples') {
          return {
            ...makeSimpleIntProbe(12, ['3', '4'], 99),
            submitButton: /^Check$/,
          };
        }
      }
      // Sprint
      const mFac = /Find the missing factor:\s*(\d+)\s*×\s*___\s*=\s*(\d+)/.exec(visible);
      if (mFac) return makeSimpleIntProbe(Number(mFac[2]) / Number(mFac[1]), [mFac[1], mFac[2]], 99);
      const mPrime = /Is (\d+) prime or composite/i.exec(visible);
      if (mPrime) {
        const n = Number(mPrime[1]);
        let prime = n > 1;
        for (let i = 2; i * i <= n; i++) if (n % i === 0) prime = false;
        return {
          kind: 'choice',
          expected: prime ? 'Prime' : 'Composite',
          operands: [mPrime[1]],
          validChoiceButton: prime ? /^Prime$/ : /^Composite$/,
          wrongSubmission: { type: 'choice', buttonLabel: prime ? /^Composite$/ : /^Prime$/ },
        };
      }
      const mLcm = /least common multiple \(LCM\) of (\d+) and (\d+)/i.exec(visible);
      if (mLcm) {
        return makeSimpleIntProbe(lcm(Number(mLcm[1]), Number(mLcm[2])), [mLcm[1], mLcm[2]], 999);
      }
      return null;
    },
  },

  '/g4/unit-2/fraction-equivalence': {
    extractStep: ({ mode, tab, visible }) => {
      if (mode === 'guided') {
        if (tab === 'equivalent') {
          const m = /(\d+)\/(\d+)\s*=\s*\?\/(\d+)/.exec(visible);
          if (m) {
            return makeSimpleIntProbe((Number(m[1]) * Number(m[3])) / Number(m[2]), [m[1], m[2], m[3]], 99);
          }
        }
        if (tab === 'benchmarks') {
          const m = /Where does (\d+)\/(\d+) land against 1\/2/.exec(visible);
          if (m) {
            const val = Number(m[1]) / Number(m[2]);
            const ans = val < 0.5 ? 'Less' : val > 0.5 ? 'Greater' : 'Equal';
            const wrong = ans === 'Greater' ? /^Less/ : /^Greater/;
            return {
              kind: 'choice',
              expected: ans,
              operands: [m[1], m[2]],
              validChoiceButton: new RegExp(`^${ans}`),
              wrongSubmission: { type: 'choice', buttonLabel: wrong },
            };
          }
        }
      }
      const mCmp = /Compare:\s*(\d+\/\d+)\s*\[\s*\?\s*\]\s*(\d+\/\d+)/.exec(visible);
      if (mCmp) {
        const [n1, d1] = mCmp[1].split('/').map(Number);
        const [n2, d2] = mCmp[2].split('/').map(Number);
        return makeComparisonChoiceProbe(mCmp[1], mCmp[2], n1 * d2 > n2 * d1 ? '>' : n1 * d2 < n2 * d1 ? '<' : '=');
      }
      return null;
    },
  },

  '/g4/unit-3/fraction-operations': {
    extractStep: ({ mode, visible }) => {
      if (mode === 'guided') {
        // Step 1: single step1 input ("Keep denominator 5. What is 2 + 1?" or "Multiply ... 3 × 2 = ?")
        let m = /What is (\d+)\s*([+\-−])\s*(\d+)\?/.exec(visible);
        if (m) {
          const a = Number(m[1]);
          const b = Number(m[3]);
          return {
            ...makeSimpleIntProbe(m[2] === '+' ? a + b : a - b, [a, b], 99),
            inputLabels: ['Step 1 answer'],
            submitButton: /^Check Step 1$/,
          };
        }
        m = /new first numerator \((\d+) \+ (\d+)\)/.exec(visible);
        if (m) {
          return {
            ...makeSimpleIntProbe(Number(m[1]) + Number(m[2]), [m[1], m[2]], 99),
            inputLabels: ['Step 1 answer'],
            submitButton: /^Check Step 1$/,
          };
        }
        m = /Add the fraction numerators first:\s*(\d+)\s*\+\s*(\d+)\s*=\s*\?/.exec(visible);
        if (m) {
          return {
            ...makeSimpleIntProbe(Number(m[1]) + Number(m[2]), [m[1], m[2]], 99),
            inputLabels: ['Step 1 answer'],
            submitButton: /^Check Step 1$/,
          };
        }
        m = /Multiply the whole number by the numerator:\s*(\d+)\s*×\s*(\d+)\s*=\s*\?/.exec(visible);
        if (m) {
          return {
            ...makeSimpleIntProbe(Number(m[1]) * Number(m[2]), [m[1], m[2]], 99),
            inputLabels: ['Step 1 answer'],
            submitButton: /^Check Step 1$/,
          };
        }
      }
      // Sprint: "2 × 5/6 = ?" or "a/d + b/d = ?" -> unsimplified fraction accepted!
      let mMul = /(\d+)\s*×\s*(\d+)\/(\d+)\s*=\s*\?/.exec(visible);
      if (mMul) {
        const k = Number(mMul[1]);
        const n = Number(mMul[2]);
        const d = Number(mMul[3]);
        const num = k * n;
        return {
          kind: 'multi-text',
          expected: `${num}/${d}`,
          operands: [mMul[1], mMul[2], mMul[3]],
          inputLabels: ['Whole number part', 'Numerator', 'Denominator'],
          validMessyInputs: [['', String(num * 2), String(d * 2)]],
          wrongSubmission: { type: 'text', values: ['', '99', String(d)] },
        };
      }
      // Sprint: "a/d + b/d = ?" or "w1 a/d ± w2 b/d = ?" -> unsimplified fraction accepted!
      const mExpr = /(?:(\d+)\s+(\d+)\/(\d+)|(\d+)\/(\d+)|(\d+))\s*([+\-−])\s*(?:(\d+)\s+(\d+)\/(\d+)|(\d+)\/(\d+)|(\d+))\s*=\s*\?/.exec(
        visible
      );
      if (mExpr) {
        const w1 = Number(mExpr[1] || mExpr[6] || 0);
        const n1 = Number(mExpr[2] || mExpr[4] || 0);
        const d1 = Number(mExpr[3] || mExpr[5] || 0);
        const op = mExpr[7] === '+' ? 'add' : 'sub';
        const w2 = Number(mExpr[8] || mExpr[13] || 0);
        const n2 = Number(mExpr[9] || mExpr[11] || 0);
        const d2 = Number(mExpr[10] || mExpr[12] || 0);
        const den = d1 || d2 || 1;
        const tot1 = w1 * den + n1;
        const tot2 = w2 * den + n2;
        const resNum = op === 'add' ? tot1 + tot2 : tot1 - tot2;
        const operands = [w1, n1, d1, w2, n2, d2].filter((x) => x > 0).map(String);
        return {
          kind: 'multi-text',
          expected: `${resNum}/${den}`,
          operands,
          inputLabels: ['Whole number part', 'Numerator', 'Denominator'],
          validMessyInputs: [['', String(resNum * 2), String(den * 2)]],
          wrongSubmission: { type: 'text', values: ['', '99', String(den)] },
        };
      }
      return null;
    },
  },

  '/g4/unit-4/place-value-decimals': {
    extractStep: ({ mode, tab, visible }) => {
      if (mode === 'guided') {
        if (tab === 'place-value') {
          // "40,000 + 500 + 6" -> 40506
          const m = /Expanded & Word Form\s+([\d,+\s]+)\s+“/.exec(visible);
          if (m) {
            const sum = m[1]
              .split('+')
              .map((p) => Number(p.replace(/,/g, '').trim()))
              .reduce((a, b) => a + b, 0);
            return makeSimpleIntProbe(sum, [], 999999);
          }
          return makeSimpleIntProbe(40506, [], 999999);
        }
        if (tab === 'round-whole') {
          const m = /Identify the decider digit \((\w+) place\) in ([\d,]+)/i.exec(visible);
          if (m) {
            const n = Number(m[2].replace(/,/g, ''));
            const d = Math.floor(n / 100) % 10;
            return makeSimpleIntProbe(d, [m[2]], 9);
          }
        }
        if (tab === 'decimals') {
          const m = /Add (\d+)\/10 \+ (\d+)\/100/.exec(visible);
          if (m) {
            const num = Number(m[1]) * 10 + Number(m[2]);
            return {
              kind: 'multi-text',
              expected: `${num}/100`,
              operands: [m[1], m[2], '10', '100'],
              inputLabels: ['Fraction numerator', 'Fraction denominator'],
              validMessyInputs: [[`  ${num}  `, '  100  ']],
              wrongSubmission: { type: 'text', values: ['99', '100'] },
              submitButton: /^Check Step$/,
            };
          }
        }
      }
      // Sprint
      const mCmp = /Compare ([\d,.]+) and ([\d,.]+):/.exec(visible);
      if (mCmp) {
        const a = Number(mCmp[1].replace(/,/g, ''));
        const b = Number(mCmp[2].replace(/,/g, ''));
        return makeComparisonChoiceProbe(mCmp[1], mCmp[2], a > b ? '>' : a < b ? '<' : '=');
      }
      const mRnd = /Round ([\d,]+) to the nearest ([\d,]+)\./.exec(visible);
      if (mRnd) {
        const n = Number(mRnd[1].replace(/,/g, ''));
        const p = Number(mRnd[2].replace(/,/g, ''));
        return makeSimpleIntProbe(Math.round(n / p) * p, [mRnd[1], mRnd[2]], 999999);
      }
      return null;
    },
  },

  '/g4/unit-5/comparison-measurement': {
    extractStep: ({ visible, html }) => {
      const m = /holds (\d+) \w+\.\s*A \w+ \w+ holds (\d+) times as many/i.exec(visible);
      if (m) return makeSimpleIntProbe(Number(m[1]) * Number(m[2]), [m[1], m[2]], 999);
      const mConv = /Convert (\d+) (\w+) (\d+) (\w+) to (\w+)/i.exec(visible);
      if (mConv) {
        const factors: Record<string, number> = {
          'cm->mm': 10,
          'm->cm': 100,
          'km->m': 1000,
          'kg->g': 1000,
          'L->mL': 1000,
          'l->ml': 1000,
          'gal->qt': 4,
          'yd->ft': 3,
          'ft->in': 12,
          'lb->oz': 16,
          'hr->min': 60,
          'min->sec': 60,
        };
        const f = factors[`${mConv[2]}->${mConv[4]}`] ?? factors[`${mConv[2].toLowerCase()}->${mConv[4].toLowerCase()}`] ?? 10;
        const ans = Number(mConv[1]) * f + Number(mConv[3]);
        return makeSimpleIntProbe(ans, [mConv[1], mConv[3]], 99999);
      }
      const tapeM = /aria-label="Tape diagram comparing base (\d+|\?) with (\d+|\?)× groups"/.exec(html);
      if (tapeM) {
        if (tapeM[1] !== '?' && tapeM[2] !== '?') {
          return makeSimpleIntProbe(Number(tapeM[1]) * Number(tapeM[2]), [tapeM[1], tapeM[2]], 999);
        }
        const totM = /fill="#d1fae5"[^>]*\/>[\s\S]*?<text[^>]*>(\d+)(?:\s+[^<]+)?<\/text>/.exec(html);
        if (totM) {
          const total = Number(totM[1]);
          if (tapeM[1] === '?' && tapeM[2] !== '?') {
            return makeSimpleIntProbe(total / Number(tapeM[2]), [total, tapeM[2]], 999);
          }
          if (tapeM[2] === '?' && tapeM[1] !== '?') {
            return makeSimpleIntProbe(total / Number(tapeM[1]), [total, tapeM[1]], 999);
          }
        }
      }
      return null;
    },
  },

  '/g4/unit-6/multi-digit-ops': {
    extractStep: ({ mode, visible }) => {
      if (mode === 'guided') {
        let m = /Multiply (?:ones|tens|hundreds|thousands):\s*(\d+)\s*×\s*(\d+)\s*=\s*\?/i.exec(visible);
        if (m) return makeSimpleIntProbe(Number(m[1]) * Number(m[2]), [m[1], m[2]], 999);
        m = /Divide \(\w+\):\s*How many groups of (\d+) fit in(?:to)? (\d+)/i.exec(visible);
        if (m) {
          const d = Number(m[1]);
          const w = Number(m[2]);
          return makeSimpleIntProbe(Math.floor(w / d), [d, w], 99);
        }
      }
      let mMul = /Multiply:\s*([\d,]+)\s*×\s*([\d,]+)/i.exec(visible);
      if (mMul) {
        const a = Number(mMul[1].replace(/,/g, ''));
        const b = Number(mMul[2].replace(/,/g, ''));
        return makeSimpleIntProbe(a * b, [a, b], 999999);
      }
      const mDiv = /Divide:\s*([\d,]+)\s*÷\s*(\d+)/i.exec(visible);
      if (mDiv) {
        const a = Number(mDiv[1].replace(/,/g, ''));
        const b = Number(mDiv[2]);
        const q = Math.floor(a / b);
        const r = a % b;
        return {
          kind: 'multi-text',
          expected: `${q} R ${r}`,
          operands: [String(a), String(b)],
          inputLabels: ['Quotient', 'Remainder'],
          validMessyInputs: [[`  ${q}  `, `  ${r}  `]],
          wrongSubmission: { type: 'text', values: ['999', '0'] },
        };
      }
      return null;
    },
  },

  '/g4/unit-7/angles-shapes': {
    extractStep: ({ mode, tab, visible, html }) => {
      if (mode === 'guided') {
        if (tab === 'protractor') {
          const rayM = /<line\b[^>]*\bx1="175"[^>]*\by1="166"[^>]*\bx2="([\d.-]+)"[^>]*\by2="([\d.-]+)"[^>]*\bstroke="#4f46e5"/.exec(
            html
          );
          const deg = rayM
            ? Math.round((Math.atan2(166 - Number.parseFloat(rayM[2]), Number.parseFloat(rayM[1]) - 175) * 180) / Math.PI)
            : 40;
          return {
            ...makeSimpleIntProbe(deg, [], deg === 175 ? 160 : 175),
            submitButton: /^Check Measure$/,
          };
        }
        if (tab === 'angle-sums') {
          const m = /(\d+)°\s*\+\s*\?°\s*=\s*(\d+)°/.exec(visible);
          if (m) return makeSimpleIntProbe(Number(m[2]) - Number(m[1]), [m[1], m[2]], 175);
        }
        if (tab === 'shapes-symmetry') {
          // Default shape is Rectangle -> 2 lines of symmetry
          return {
            ...makeSimpleIntProbe(2, [], 9),
            submitButton: /^Check Count$/,
          };
        }
      }
      const mSplit = /A (\d+)° \w+ angle is split into (\d+)° and \?°/.exec(visible);
      if (mSplit) return makeSimpleIntProbe(Number(mSplit[1]) - Number(mSplit[2]), [mSplit[1], mSplit[2]], 175);
      const mSym = /How many lines of symmetry does an? ([\w\s-]+?) have\?/i.exec(visible);
      if (mSym) {
        const symMap: Record<string, number> = {
          square: 4,
          rectangle: 2,
          rhombus: 2,
          'equilateral triangle': 3,
          'isosceles triangle': 1,
          'scalene triangle': 0,
          'isosceles trapezoid': 1,
          parallelogram: 0,
          'regular hexagon': 6,
          circle: 0,
        };
        return makeSimpleIntProbe(symMap[mSym[1].trim().toLowerCase()] ?? 2, [], 9);
      }
      const rayM = /<line\b[^>]*\bx1="175"[^>]*\by1="166"[^>]*\bx2="([\d.-]+)"[^>]*\by2="([\d.-]+)"[^>]*\bstroke="#4f46e5"/.exec(
        html
      );
      if (rayM) {
        const tx = Number.parseFloat(rayM[1]);
        const ty = Number.parseFloat(rayM[2]);
        const deg = Math.round((Math.atan2(166 - ty, tx - 175) * 180) / Math.PI);
        return makeSimpleIntProbe(deg, [], deg === 175 ? 160 : 175);
      }
      const gen = withSeededMathRandom(AUDIT_SEED, () => generateG4Unit7SprintProblem('protractor'));
      if (gen.kind === 'protractor-measure') {
        return makeSimpleIntProbe(gen.deg, [], 175);
      }
      return makeSimpleIntProbe(45, [], 175);
    },
  },

  // ======================= GRADE 5 (12) =======================
  '/unit-1/volume': {
    extractStep: ({ visible }) => {
      let m = /bottom layer \((\d+)\s*×\s*(\d+)\)/.exec(visible);
      if (m) return makeSimpleIntProbe(Number(m[1]) * Number(m[2]), [m[1], m[2]], 999);
      m = /Multiply base \((\d+)\)\s*×\s*(\d+)\s*layer/i.exec(visible);
      if (m) return makeSimpleIntProbe(Number(m[1]) * Number(m[2]), [m[1], m[2]], 999);
      m = /volume of (?:green )?Prism [AB] \((\d+)\s*×\s*(\d+)\s*×\s*(\d+)\)/.exec(visible);
      if (m) return makeSimpleIntProbe(Number(m[1]) * Number(m[2]) * Number(m[3]), [m[1], m[2], m[3]], 999);
      m = /Add Prism A \((\d+)\)\s*\+\s*Prism B \((\d+)\)/.exec(visible);
      if (m) return makeSimpleIntProbe(Number(m[1]) + Number(m[2]), [m[1], m[2]], 999);
      return null;
    },
  },

  '/unit-2/fractions-division': {
    extractStep: ({ visible }) => {
      let m = /Multiply (\d+)\s*×\s*(\d+) for total shaded pieces/i.exec(visible);
      if (m) return makeSimpleIntProbe(Number(m[1]) * Number(m[2]), [m[1], m[2]], 99);
      m = /How many wholes are shared \(numerator\)\?[\s\S]*?(\d+)\s*÷\s*(\d+)/i.exec(visible);
      if (!m && /How many wholes are shared/i.test(visible)) {
        const divM = /(\d+)\s*÷\s*(\d+)\s*=\s*\?/.exec(visible);
        if (divM) return makeSimpleIntProbe(Number(divM[1]), [divM[1], divM[2]], 99);
      }
      if (m) return makeSimpleIntProbe(Number(m[1]), [m[1], m[2]], 99);
      m = /How many equal slices per bar \(denominator\)\?[\s\S]*?(\d+)\s*÷\s*(\d+)/i.exec(visible);
      if (m) return makeSimpleIntProbe(Number(m[2]), [m[1], m[2]], 99);
      return makeSimpleIntProbe(3, [], 99);
    },
  },

  '/unit-3/fraction-ops': {
    extractStep: ({ mode, visible }) => {
      let m = /Compare the scaling factor (\d+)\/(\d+) to 1/.exec(visible);
      if (m) {
        const n = Number(m[1]);
        const d = Number(m[2]);
        const ans = n < d ? '< 1' : n > d ? '> 1' : '= 1';
        const wrong = ans === '< 1' ? '> 1' : '< 1';
        if (mode === 'guided') {
          return {
            kind: 'action-step',
            expected: ans,
            operands: [m[1], m[2]],
            preClicks: [new RegExp(`^${escapeRegExp(ans)}$`)],
            wrongPreClicks: [new RegExp(`^${escapeRegExp(wrong)}$`)],
            submitButton: /^Check$/,
          };
        }
        return {
          kind: 'choice',
          expected: ans,
          operands: [m[1], m[2]],
          validChoiceButton: new RegExp(`^${escapeRegExp(ans)}$`),
          wrongSubmission: { type: 'choice', buttonLabel: new RegExp(`^${escapeRegExp(wrong)}$`) },
        };
      }
      m = /Into how many 1\/(\d+) pieces is each 1 whole bar cut/i.exec(visible);
      if (m) return makeSimpleIntProbe(Number(m[1]), [m[1]], 99);
      m = /How many overlapping squares \((\d+)\s*×\s*(\d+)\)/.exec(visible);
      if (m) return makeSimpleIntProbe(Number(m[1]) * Number(m[2]), [m[1], m[2]], 99);
      return makeSimpleIntProbe(6, [], 99);
    },
  },

  '/unit-4/multiply': {
    extractStep: ({ mode, visible }) => {
      if (mode === 'guided') {
        const m = /Multiply (?:ones|tens|hundreds|thousands).*?:\s*(\d+)\s*×\s*(\d+)(?:\s*\+\s*(\d+))?\s*=\s*\?/i.exec(
          visible
        );
        if (m) {
          const val = Number(m[1]) * Number(m[2]) + (m[3] ? Number(m[3]) : 0);
          return makeSimpleIntProbe(val, [m[1], m[2]], 999);
        }
        if (/Zero placeholder/i.test(visible)) {
          return makeSimpleIntProbe(0, [], 9);
        }
      }
      const m = /Find (\d+)\s*×\s*(\d+)/.exec(visible);
      if (m) {
        const sol = solveWholeMultiply(Number(m[1]), Number(m[2]));
        return makeSimpleIntProbe(sol.product, [m[1], m[2]], 999999);
      }
      return null;
    },
  },

  '/division': {
    guidedParams: { a: '768', b: '24' },
    extractStep: ({ visible }) => {
      const mProb = /([\d,]+)\s*÷\s*(\d+)/.exec(visible);
      if (!mProb) return null;
      const dividend = Number(mProb[1].replace(/,/g, ''));
      const divisor = Number(mProb[2]);
      const sol = solveBoxDivision(dividend, divisor);

      const mDiv = /Divide \((\w+)\):\s*How many groups of (\d+) fit into (\d+)/.exec(visible);
      if (mDiv) {
        const step = sol.steps.find(
          (s) => s.phase === 'divide' && s.placeLabel === mDiv[1]
        );
        if (step) {
          return makeSimpleIntProbe(step.expectedValue, [divisor, mDiv[3]], 9);
        }
      }
      const mMul = /Multiply \((\w+)\):\s*What is (\d+)\s*×\s*(\d+)/.exec(visible);
      if (mMul) {
        return makeSimpleIntProbe(Number(mMul[2]) * Number(mMul[3]), [mMul[2], mMul[3]], 999);
      }
      const mSub = /Subtract \((\w+)\):\s*What is (\d+)\s*−\s*(\d+)/.exec(visible);
      if (mSub) {
        return makeSimpleIntProbe(Number(mSub[2]) - Number(mSub[3]), [mSub[2], mSub[3]], 999);
      }
      const mChk = /Check \((\w+)\):/.exec(visible);
      if (mChk) {
        return {
          kind: 'choice',
          expected: 'Yes',
          operands: [],
          validChoiceButton: /^Yes,/,
          wrongSubmission: { type: 'choice', buttonLabel: /^No,/ },
        };
      }
      if (/Bring Up/i.test(visible)) {
        return {
          kind: 'action-step',
          expected: 'Bring Up',
          operands: [],
          submitButton: /^Bring Up/i,
          wrongSubmission: { type: 'text', values: [] },
        };
      }
      return null;
    },
  },

  '/decimals/place-value': {
    extractStep: ({ mode, tab, visible }) => {
      if (mode === 'guided') {
        if (tab === 'place-value') {
          const m = /What is ([\d.]+) (×|÷) (10|100) \?/.exec(visible);
          if (m) {
            const shift = m[2] === '×' ? (m[3] === '10' ? 1 : 2) : m[3] === '10' ? -1 : -2;
            const res = shiftDecimalPowerOf10(m[1], shift as -2 | -1 | 1 | 2);
            return makeDecimalProbe(res.result, [m[1], m[3]]);
          }
        }
        if (tab === 'round') {
          const m = /decider \((\w+)\) digit in ([\d.]+)/i.exec(visible);
          if (m) {
            const target = /Thousandths/i.test(m[1])
              ? 'hundredths'
              : /Hundredths/i.test(m[1])
                ? 'tenths'
                : 'ones';
            const r = roundDecimal(m[2], target);
            return makeSimpleIntProbe(r.deciderDigit, [m[2]], 9);
          }
        }
      }
      const mCmp = /Compare ([\d.]+) and ([\d.]+)/.exec(visible);
      if (mCmp) {
        const a = Number(mCmp[1]);
        const b = Number(mCmp[2]);
        return makeComparisonChoiceProbe(mCmp[1], mCmp[2], a > b ? '>' : a < b ? '<' : '=');
      }
      const mShift = /What is ([\d.]+) (×|÷) (10|100)/.exec(visible);
      if (mShift) {
        const shift = mShift[2] === '×' ? (mShift[3] === '10' ? 1 : 2) : mShift[3] === '10' ? -1 : -2;
        const res = shiftDecimalPowerOf10(mShift[1], shift as -2 | -1 | 1 | 2);
        return makeDecimalProbe(res.result, [mShift[1], mShift[3]]);
      }
      const mRnd = /Round ([\d.]+) to the nearest (\w+)/i.exec(visible);
      if (mRnd) {
        const target = mRnd[2].toLowerCase() as 'ones' | 'tenths' | 'hundredths';
        const r = roundDecimal(mRnd[1], target);
        return makeDecimalProbe(r.roundedStr, [mRnd[1]]);
      }
      return null;
    },
  },

  '/decimals/add-subtract': {
    extractStep: ({ mode, visible }) => {
      if (mode === 'guided') {
        const m = /(?:Add|Subtract) \((\w+)\):\s*(\d+)\s*([+\-−])\s*(\d+)/.exec(visible);
        if (m) {
          const a = Number(m[2]);
          const b = Number(m[4]);
          const val = m[3] === '+' ? (a + b) % 10 : a - b;
          return makeSimpleIntProbe(val, [a, b], 9);
        }
      }
      const mSprint = /Solve:\s*([\d.]+)\s*([+\-−])\s*([\d.]+)/.exec(visible);
      if (mSprint) {
        const sol = solveDecimalAddSub(
          mSprint[1],
          mSprint[3],
          mSprint[2] === '+' ? 'add' : 'sub'
        );
        return makeDecimalProbe(sol.resultCompact, [mSprint[1], mSprint[3]]);
      }
      return null;
    },
  },

  '/unit-6/unlike-fractions': {
    guidedParams: { op: 'add', w1: '0', n1: '1', d1: '2', w2: '0', n2: '1', d2: '3' },
    extractStep: ({ mode, visible }) => {
      if (mode === 'guided') {
        const mLcd = /Least Common Denominator \(LCD\) for (\d+) and (\d+)/.exec(visible);
        if (mLcd) return makeSimpleIntProbe(lcm(Number(mLcd[1]), Number(mLcd[2])), [mLcd[1], mLcd[2]], 99);
        const mConv = /Convert (\d+)\/(\d+) to an equivalent fraction out of (\d+)/.exec(visible);
        if (mConv) {
          const num = (Number(mConv[1]) * Number(mConv[3])) / Number(mConv[2]);
          return makeSimpleIntProbe(num, [mConv[1], mConv[2], mConv[3]], 99);
        }
      }
      const mEq = /(?:(\d+)\s+)?(\d+)\/(\d+)\s*([+\-−])\s*(?:(\d+)\s+)?(\d+)\/(\d+)\s*=\s*\?/.exec(
        visible
      );
      if (mEq) {
        const op = mEq[4] === '+' ? 'add' : 'sub';
        const a = { whole: Number(mEq[1] || 0), num: Number(mEq[2]), den: Number(mEq[3]) };
        const b = { whole: Number(mEq[5] || 0), num: Number(mEq[6]), den: Number(mEq[7]) };
        const sol = solveUnlikeFractions(op, a, b);
        const mRes = toMixedNumber(sol.simplified);
        const unsimpNum = mRes.num > 0 ? mRes.num * 2 : 0;
        const unsimpDen = mRes.num > 0 ? mRes.den * 2 : 1;
        return {
          kind: 'multi-text',
          expected: sol.formattedAnswer,
          operands: [String(a.num), String(a.den), String(b.num), String(b.den)],
          inputLabels: ['Whole number part', 'Numerator', 'Denominator'],
          validMessyInputs: [
            mRes.num > 0
              ? [mRes.whole > 0 ? String(mRes.whole) : '', String(unsimpNum), String(unsimpDen)]
              : [String(mRes.whole), '', ''],
          ],
          wrongSubmission: { type: 'text', values: ['', '99', String(sol.lcd)] },
          submitButton: /^Check/,
        };
      }
      return null;
    },
  },

  '/unit-6/powers-of-10': {
    extractStep: ({ mode, tab, visible }) => {
      if (mode === 'guided') {
        if (tab === 'exponents') {
          const m = /What is 10([¹²³⁴⁵]) as a standard number/i.exec(visible);
          if (m) {
            const expMap: Record<string, number> = { '¹': 1, '²': 2, '³': 3, '⁴': 4, '⁵': 5 };
            const ans = 10 ** (expMap[m[1]] ?? 2);
            return makeSimpleIntProbe(ans, ['10'], 99);
          }
          return makeSimpleIntProbe(475, [], 999);
        }
        // Metric step 1 uses buttons (× Multiply / ÷ Divide + 10²) -> Check
        if (/Which operation and power of 10/i.test(visible)) {
          return {
            kind: 'action-step',
            expected: '× 10²',
            operands: [],
            preClicks: [/^× Multiply$/, /^10²$/],
            wrongPreClicks: [/^÷ Divide$/, /^10¹$/],
            submitButton: /^Check$/,
          };
        }
      }
      // Sprint
      if (tab === 'metric') {
        return {
          kind: 'action-step',
          expected: '× 10²',
          operands: [],
          preClicks: [/^× Multiply$/, /^10²$/],
          wrongPreClicks: [/^÷ Divide$/, /^10¹$/],
          submitButton: /^Check$/,
        };
      }
      return {
        kind: 'choice',
        expected: 'LEFT',
        operands: [],
        validChoiceButton: /Shift LEFT/i,
        wrongSubmission: { type: 'choice', buttonLabel: /Shift RIGHT/i },
      };
    },
  },

  '/decimals/multiply': {
    extractStep: ({ mode, visible }) => {
      if (mode === 'guided') {
        let m = /Partial Product \d+:\s*([\d.]+)\s*×\s*([\d.]+)/.exec(visible);
        if (m) {
          const sol = solveAreaModelMultiply(m[1], m[2]);
          return makeDecimalProbe(sol.productStr, [m[1], m[2]]);
        }
        m = /Count (\d+) rows × (\d+) columns/.exec(visible);
        if (m) return makeSimpleIntProbe(Number(m[1]) * Number(m[2]), [m[1], m[2]], 99);
      }
      const mSprint = /([\d.]+)\s*×\s*([\d.]+)\s*=\s*\?/.exec(visible);
      if (mSprint) {
        const sol = solveAreaModelMultiply(mSprint[1], mSprint[2]);
        return makeDecimalProbe(sol.productStr, [mSprint[1], mSprint[2]]);
      }
      return null;
    },
  },

  '/decimals/divide': {
    extractStep: ({ mode, visible }) => {
      if (mode === 'guided') {
        const mDiv = /Divide \(\w+\):\s*How many groups of (\d+) fit into (\d+)/.exec(visible);
        if (mDiv) {
          return makeSimpleIntProbe(Math.floor(Number(mDiv[2]) / Number(mDiv[1])), [mDiv[1], mDiv[2]], 9);
        }
      }
      const mSprint = /([\d.]+)\s*÷\s*([\d.]+)\s*=\s*\?/.exec(visible);
      if (mSprint) {
        const sol = solveDecimalDivision(mSprint[1], mSprint[2]);
        return makeDecimalProbe(sol.quotientStr, [mSprint[1], mSprint[2]]);
      }
      return null;
    },
  },

  '/unit-7/coordinate-plane': {
    guidedParams: { tab: 'plot', x: '9', y: '6' },
    extractStep: ({ visible }) => {
      const mPlotX = /Find x \(across →\) for \((\d+),\s*(\d+)\)/.exec(visible);
      const mPlotY = /Find y \(up ↑\) for \((\d+),\s*(\d+)\)/.exec(visible);
      const mPlotBoth = /Plot \((\d+),\s*(\d+)\) on the grid/.exec(visible);
      if (mPlotX) {
        return {
          kind: 'multi-text',
          expected: mPlotX[1],
          operands: [mPlotX[1], mPlotX[2]],
          inputLabels: ['x coordinate'],
          validMessyInputs: [[`  ${mPlotX[1]}  `]],
          wrongSubmission: { type: 'text', values: [mPlotX[1] === '1' ? '2' : '1'] },
          submitButton: /^Check$/,
        };
      }
      if (mPlotY) {
        return {
          kind: 'multi-text',
          expected: mPlotY[2],
          operands: [mPlotY[1], mPlotY[2]],
          inputLabels: ['y coordinate'],
          validMessyInputs: [[`  ${mPlotY[2]}  `]],
          wrongSubmission: { type: 'text', values: [mPlotY[2] === '1' ? '2' : '1'] },
          submitButton: /^Check$/,
        };
      }
      if (mPlotBoth) {
        return {
          kind: 'multi-text',
          expected: `(${mPlotBoth[1]}, ${mPlotBoth[2]})`,
          operands: [mPlotBoth[1], mPlotBoth[2]],
          inputLabels: ['x coordinate', 'y coordinate'],
          validMessyInputs: [[`  ${mPlotBoth[1]}  `, `  ${mPlotBoth[2]}  `]],
          wrongSubmission: { type: 'text', values: ['1', '1'] },
          submitButton: /^Plot Point$/,
        };
      }
      if (/missing vertex \w+/i.test(visible)) {
        // Default Rectangle A(2, 2) B(7, 2) C(7, 6) -> missing vertex D(2, 6)
        if (/Step 1: Find x/i.test(visible)) {
          return {
            kind: 'multi-text',
            expected: '2',
            operands: ['2', '7', '6'],
            inputLabels: ['x coordinate'],
            validMessyInputs: [['  2  ']],
            wrongSubmission: { type: 'text', values: ['9'] },
            submitButton: /^Check$/,
          };
        }
        if (/Step 2: Find y/i.test(visible)) {
          return {
            kind: 'multi-text',
            expected: '6',
            operands: ['2', '7', '6'],
            inputLabels: ['y coordinate'],
            validMessyInputs: [['  6  ']],
            wrongSubmission: { type: 'text', values: ['9'] },
            submitButton: /^Check$/,
          };
        }
        return {
          kind: 'multi-text',
          expected: '(2, 6)',
          operands: ['2', '7', '6'],
          inputLabels: ['x coordinate', 'y coordinate'],
          validMessyInputs: [['  2  ', '  6  ']],
          wrongSubmission: { type: 'text', values: ['9', '9'] },
          submitButton: /^Plot Point$/,
        };
      }
      // Patterns: y = 2x -> next point after (4, 8) is (5, 10)
      if (/y = 2x/.test(visible)) {
        if (/Step 1: Find (?:next )?x/i.test(visible)) {
          return {
            kind: 'multi-text',
            expected: '5',
            operands: ['4', '8'],
            inputLabels: ['x coordinate'],
            validMessyInputs: [['  5  ']],
            wrongSubmission: { type: 'text', values: ['9'] },
            submitButton: /^Check$/,
          };
        }
        if (/Step 2: Find (?:next )?y/i.test(visible)) {
          return {
            kind: 'multi-text',
            expected: '10',
            operands: ['4', '8'],
            inputLabels: ['y coordinate'],
            validMessyInputs: [['  10  ']],
            wrongSubmission: { type: 'text', values: ['9'] },
            submitButton: /^Check$/,
          };
        }
        return {
          kind: 'multi-text',
          expected: '(5, 10)',
          operands: ['4', '8'],
          inputLabels: ['x coordinate', 'y coordinate'],
          validMessyInputs: [['  5  ', '  10  ']],
          wrongSubmission: { type: 'text', values: ['9', '9'] },
          submitButton: /^Plot Point$/,
        };
      }
      return null;
    },
  },
};

// Suppress unused imports check while retaining explicit math engine links if needed
void gcd;
void simplifyFraction;
void QUAD_CATEGORIES;
void parseFracStr;

// ---------------------------------------------------------------------------
// Execution Helpers for Chaotic, Wrong-Answer, and Messy-Valid Sweeps
// ---------------------------------------------------------------------------

function applyInputsAndSubmit(
  session: StudioSession,
  tree: ReactElement,
  params: Record<string, string>,
  values: readonly string[],
  probe: StepProbe,
  context: string
): { tree: ReactElement; html: string } {
  let current = tree;
  const targets = findAnswerInputs(current, probe.inputLabels);
  for (let i = 0; i < targets.length; i++) {
    const refreshed = findAnswerInputs(current, probe.inputLabels);
    const inp = refreshed[i];
    if (!inp) break;
    const val = values[Math.min(i, values.length - 1)] ?? '';
    inp.props.onChange?.({ target: { value: val } });
    current = renderAndFlush(session, params, `${context} type[${i}]=${JSON.stringify(val)}`).tree;
  }

  const submitBtn = findPrimarySubmitButton(current, probe.submitButton);
  if (submitBtn) {
    triggerSubmitOrClick(current, submitBtn);
    return renderAndFlush(session, params, `${context} submit`);
  }
  const forms = findForms(current);
  if (forms.length > 0 && typeof forms[0].props.onSubmit === 'function') {
    forms[0].props.onSubmit({ preventDefault: () => {} });
    return renderAndFlush(session, params, `${context} formSubmit`);
  }
  return renderAndFlush(session, params, `${context} after`);
}

function submitChoice(
  session: StudioSession,
  tree: ReactElement,
  params: Record<string, string>,
  matcher: string | RegExp,
  context: string
): { tree: ReactElement; html: string } {
  const btn = findAllButtons(tree, matcher).find(
    (b) => !b.props.disabled && b.props.role !== 'tab'
  );
  expect(btn, `${context}: could not find choice button matching ${String(matcher)}`).toBeDefined();
  triggerSubmitOrClick(tree, btn!);
  return renderAndFlush(session, params, `${context} choice=${String(matcher)}`);
}

describe('Interactive Problem-Solving Audit Across All Registered Studios (R1)', () => {
  let controller: StudioHarnessController;

  beforeAll(async () => {
    controller = await createStudioHarnessController();
  });

  afterAll(() => {
    controller.teardown();
  });

  it('discovers 100% of 4-mode studios and enforces 1-to-1 adapter coverage', () => {
    const registryPaths = getModulesByCapability('has4Modes').map((m) => m.path);
    const specPaths = ALL_STUDIO_SPECS.map((s) => s.path);
    expect(specPaths.length).toBeGreaterThan(0);
    assertExactSortedSetEquality(specPaths, registryPaths, 'ALL_STUDIO_SPECS vs APP_REGISTRY has4Modes');
    assertExactSortedSetEquality(
      Object.keys(STUDIO_PROBLEM_ADAPTERS),
      specPaths,
      'STUDIO_PROBLEM_ADAPTERS vs ALL_STUDIO_SPECS'
    );
  });

  for (const spec of ALL_STUDIO_SPECS) {
    it(`${spec.exportName} (${spec.path}) passes chaotic inputs, wrong-answer non-spoiling diagnostics, and messy valid acceptance across Guided & Sprint`, async () => {
      const mod = (await import(/* @vite-ignore */ spec.modulePath)) as Record<
        string,
        StudioComponent
      >;
      const Comp = mod[spec.exportName];
      expect(Comp, `Missing export ${spec.exportName}`).toBeDefined();

      const adapter = STUDIO_PROBLEM_ADAPTERS[spec.path];
      const tabsToProbe = adapter.tabs ?? (spec.tabs && spec.tabs.length > 0 ? spec.tabs : [undefined]);

      for (const mode of ['guided', 'sprint'] as const) {
        for (const tab of tabsToProbe) {
          const baseParams: Record<string, string> = {
            ...(mode === 'guided' ? adapter.guidedParams : undefined),
            mode,
            ...(tab ? { tab } : {}),
          };
          const ctxLabel = `${spec.exportName} (${spec.path}) ${mode}${tab ? ` tab=${tab}` : ''}`;

          // ------------------------------------------------------------------
          // 1. Chaotic Inputs Sweep + Anti-Freeze + No False Solve
          // ------------------------------------------------------------------
          {
            const session = controller.mount(Comp);
            try {
              let state = withSeededMathRandom(AUDIT_SEED, () =>
                renderAndFlush(session, baseParams, `${ctxLabel} chaotic init`)
              );
              const initialStats = mode === 'sprint' ? extractSprintStats(state.html) : null;

              for (const chaotic of CHAOTIC_INPUTS) {
                const inputs = findAnswerInputs(state.tree);
                if (inputs.length === 0) break;
                for (let i = 0; i < inputs.length; i++) {
                  const refreshed = findAnswerInputs(state.tree);
                  refreshed[i]?.props.onChange?.({ target: { value: chaotic } });
                  state = renderAndFlush(
                    session,
                    baseParams,
                    `${ctxLabel} chaotic type=${JSON.stringify(chaotic)}`
                  );
                }
                const submitBtn = findPrimarySubmitButton(state.tree);
                if (submitBtn) {
                  triggerSubmitOrClick(state.tree, submitBtn);
                  state = renderAndFlush(
                    session,
                    baseParams,
                    `${ctxLabel} chaotic submit=${JSON.stringify(chaotic)}`
                  );
                }
                if (mode === 'sprint' && initialStats) {
                  const afterStats = extractSprintStats(state.html);
                  if (afterStats) {
                    expect(
                      afterStats.solved,
                      `${ctxLabel}: chaotic input ${JSON.stringify(chaotic)} falsely incremented Sprint Solved`
                    ).toBe(initialStats.solved);
                  }
                }
              }

              // Anti-freeze check
              const afterInputs = findAnswerInputs(state.tree);
              if (afterInputs.length > 0) {
                afterInputs[0].props.onChange?.({ target: { value: '7' } });
                const afterType = renderAndFlush(session, baseParams, `${ctxLabel} anti-freeze`);
                const refreshed = findAnswerInputs(afterType.tree);
                if (refreshed.length > 0) {
                  expect(String(refreshed[0].props.value ?? ''), `${ctxLabel}: input froze`).toContain('7');
                }
              }
            } finally {
              session.unmount();
            }
          }

          // ------------------------------------------------------------------
          // 2. Wrong-Answer Non-Spoiling Diagnostic + Valid Messy Acceptance
          // ------------------------------------------------------------------
          const session = controller.mount(Comp);
          try {
            let state = withSeededMathRandom(AUDIT_SEED, () =>
              renderAndFlush(session, baseParams, `${ctxLabel} solve init`)
            );
            const initialSprintStats = mode === 'sprint' ? extractSprintStats(state.html) : null;
            if (mode === 'sprint') {
              expect(initialSprintStats, `${ctxLabel}: missing SprintScoreboard`).not.toBeNull();
            }

            const probe = adapter.extractStep({
              mode,
              tab,
              tree: state.tree,
              html: state.html,
              visible: stripHtmlTags(state.html),
              stepIndex: 0,
            });
            expect(probe, `${ctxLabel}: adapter returned null StepProbe`).not.toBeNull();
            if (!probe) continue;

            // 2a. Submit wrong answer & verify non-empty non-spoiling diagnostic
            const beforeWrongHtml = state.html;
            let wrongState = state;
            if (probe.wrongSubmission?.type === 'choice') {
              wrongState = withSeededMathRandom(AUDIT_SEED, () =>
                submitChoice(
                  session,
                  wrongState.tree,
                  baseParams,
                  probe.wrongSubmission?.type === 'choice' ? probe.wrongSubmission.buttonLabel : '',
                  `${ctxLabel} wrong`
                )
              );
            } else if (probe.wrongPreClicks && probe.wrongPreClicks.length > 0) {
              for (const clk of probe.wrongPreClicks) {
                wrongState = submitChoice(session, wrongState.tree, baseParams, clk, `${ctxLabel} wrongPre`);
              }
              const btn = findPrimarySubmitButton(wrongState.tree, probe.submitButton);
              if (btn) {
                triggerSubmitOrClick(wrongState.tree, btn);
                wrongState = renderAndFlush(session, baseParams, `${ctxLabel} wrongSubmit`);
              }
            } else if (probe.wrongSubmission && probe.wrongSubmission.values.length > 0) {
              wrongState = withSeededMathRandom(AUDIT_SEED, () =>
                applyInputsAndSubmit(
                  session,
                  wrongState.tree,
                  baseParams,
                  probe.wrongSubmission?.type === 'text' ? probe.wrongSubmission.values : [],
                  probe,
                  `${ctxLabel} wrong`
                )
              );
            }

            if (probe.kind !== 'action-step' || (probe.wrongPreClicks && probe.wrongPreClicks.length > 0)) {
              const fbText = extractAddedFeedback(beforeWrongHtml, wrongState.html);
              assertNoAnswerLeak(fbText, probe.expected, probe.operands, `${ctxLabel} wrong-answer`);
            }

            // 2b. Fresh mount for valid messy-input acceptance
            session.unmount();
          } finally {
            session.unmount();
          }

          // Fresh session for clean valid-messy test (stepping up to 5 steps for multi-step Sprint/Guided)
          const validSession = controller.mount(Comp);
          try {
            let state = withSeededMathRandom(AUDIT_SEED, () =>
              renderAndFlush(validSession, baseParams, `${ctxLabel} valid init`)
            );
            const startStats = mode === 'sprint' ? extractSprintStats(state.html) : null;
            const beforeValidHtml = state.html;
            let firstProbeExpected = '';
            let lastStepHtml = beforeValidHtml;

            for (let stepIdx = 0; stepIdx < 5; stepIdx++) {
              const probe = adapter.extractStep({
                mode,
                tab,
                tree: state.tree,
                html: state.html,
                visible: stripHtmlTags(state.html),
                stepIndex: stepIdx,
              });
              if (!probe) break;
              if (stepIdx === 0) firstProbeExpected = probe.expected;

              const prevHtml = state.html;
              if (probe.kind === 'choice' && probe.validChoiceButton) {
                state = withSeededMathRandom(AUDIT_SEED, () =>
                  submitChoice(
                    validSession,
                    state.tree,
                    baseParams,
                    probe.validChoiceButton!,
                    `${ctxLabel} valid choice[${stepIdx}]`
                  )
                );
              } else if (probe.kind === 'action-step') {
                for (const clk of probe.preClicks ?? []) {
                  state = submitChoice(validSession, state.tree, baseParams, clk, `${ctxLabel} valid pre[${stepIdx}]`);
                }
                const btn = findPrimarySubmitButton(state.tree, probe.submitButton);
                expect(btn, `${ctxLabel}: missing action submit button`).toBeDefined();
                triggerSubmitOrClick(state.tree, btn!);
                state = renderAndFlush(validSession, baseParams, `${ctxLabel} valid action[${stepIdx}]`);
              } else {
                const messySample = probe.validMessyInputs?.[0] ?? `  ${probe.expected}  `;
                const values = Array.isArray(messySample) ? messySample : [messySample as string];
                state = withSeededMathRandom(AUDIT_SEED, () =>
                  applyInputsAndSubmit(
                    validSession,
                    state.tree,
                    baseParams,
                    values,
                    probe,
                    `${ctxLabel} valid messy[${stepIdx}]`
                  )
                );
              }
              lastStepHtml = state.html;
              if (mode === 'sprint' && startStats) {
                const curStats = extractSprintStats(state.html);
                if (
                  curStats &&
                  (curStats.score > startStats.score ||
                    curStats.solved > startStats.solved ||
                    curStats.streak > startStats.streak)
                ) {
                  break;
                }
              } else if (mode === 'guided' && prevHtml !== state.html) {
                const stepAdded = extractAddedFeedback(prevHtml, state.html);
                const roseError = hasNewRoseErrorBanner(prevHtml, state.html, stepAdded);
                expect(
                  roseError,
                  `${ctxLabel} step[${stepIdx}]: Guided rejected valid messy input (expected=${probe.expected}) with error banner: "${stepAdded}"`
                ).toBe(false);
                if (hasPositiveGuidedProgress(prevHtml, state.html, stepAdded)) {
                  break;
                }
              }
            }

            if (mode === 'sprint' && startStats) {
              const endStats = extractSprintStats(lastStepHtml);
              expect(endStats, `${ctxLabel}: SprintScoreboard vanished`).not.toBeNull();
              const progressed =
                endStats!.score > startStats.score ||
                endStats!.solved > startStats.solved ||
                endStats!.streak > startStats.streak;
              expect(
                progressed,
                `${ctxLabel}: Sprint did not increment Score/Solved/Streak on valid messy input (expected=${firstProbeExpected}). Before=${JSON.stringify(startStats)}, After=${JSON.stringify(endStats)}, Feedback="${extractAddedFeedback(beforeValidHtml, lastStepHtml)}"`
              ).toBe(true);
            } else if (mode === 'guided') {
              const added = extractAddedFeedback(beforeValidHtml, lastStepHtml);
              const roseError = hasNewRoseErrorBanner(beforeValidHtml, lastStepHtml, added);
              expect(
                roseError,
                `${ctxLabel}: Guided emitted rose/error feedback on valid messy input (expected=${firstProbeExpected}): "${added}"`
              ).toBe(false);
              const stepAdvancedOrSolved = hasPositiveGuidedProgress(beforeValidHtml, lastStepHtml, added);
              expect(
                stepAdvancedOrSolved,
                `${ctxLabel}: Guided did not show positive step progression or completion for valid messy input (expected=${firstProbeExpected}). Added="${added}"`
              ).toBe(true);
            }
          } finally {
            validSession.unmount();
          }
        }
      }
    });
  }

  it('DecimalsMultiplyStudio rejects malformed prefix-numeric inputs like "24/0", "24..2", and "24e2" on overlap count step', async () => {
    const spec = ALL_STUDIO_SPECS.find((s) => s.path === '/decimals/multiply');
    expect(spec).toBeDefined();
    const mod = (await import(/* @vite-ignore */ spec!.modulePath)) as Record<
      string,
      StudioComponent
    >;
    const Comp = mod[spec!.exportName];
    expect(Comp).toBeDefined();
    const session = controller.mount(Comp);
    try {
      let state = withSeededMathRandom(AUDIT_SEED, () =>
        renderAndFlush(session, { mode: 'guided', tab: 'overlap' }, 'DecimalsMultiplyStudio regression init')
      );
      const probe = STUDIO_PROBLEM_ADAPTERS['/decimals/multiply'].extractStep({
        mode: 'guided',
        tab: 'overlap',
        tree: state.tree,
        html: state.html,
        visible: stripHtmlTags(state.html),
        stepIndex: 0,
      });
      expect(probe).not.toBeNull();
      expect(probe!.expected).toBe('24');

      const initHtml = state.html;
      for (const badInput of ['24/0', '24..2', '24e2']) {
        state = applyInputsAndSubmit(
          session,
          state.tree,
          { mode: 'guided', tab: 'overlap' },
          [badInput],
          probe!,
          `DecimalsMultiplyStudio malformed=${badInput}`
        );
        const added = extractAddedFeedback(initHtml, state.html);
        expect(
          hasNewRoseErrorBanner(initHtml, state.html, added),
          `Expected malformed input "${badInput}" to be rejected with an error banner, got "${added}"`
        ).toBe(true);
        expect(stripHtmlTags(state.html)).not.toContain('Step 2:');
      }
    } finally {
      session.unmount();
    }
  });
});
