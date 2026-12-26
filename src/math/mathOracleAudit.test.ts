import { describe, expect, it } from 'vitest';
import { CURRICULUM_BY_GRADE, GRADE_LIST, getGradeRoutePrefix } from '../data/curriculum.ts';
import { STUDIO_ROUTE_LIST } from '../data/studioRoutes.ts';
import {
  loadParsedStudioRoutes,
  REVIEW_PACKET_SEEDS,
  REVIEW_PACKET_UNIT_SETS,
  WORKSHEET_BUILDERS,
  withSeededMathRandom,
} from './diagramAudit/auditor.ts';
import { EXIT_TICKET_TOPICS, generateExitTicket } from './exitTicket.ts';
import {
  classifyAngleOracle,
  evaluateArithmeticExpr,
  G3_QUAD_HIERARCHY_ORACLE,
  G4_SYMMETRY_ORACLE,
  getFactorPairsOracle,
  getFactorsOracle,
  isPrimeOracle,
  K_SOLID_SHAPES_ORACLE,
  lcmOracle,
  parseMathAnswer,
  ratCmp,
  ratEq,
  ratFromDecimalStr,
  ratFromInt,
  ratFromMixedOrFrac,
  ratMul,
  ratNormalize,
  ratRoundAtPlace,
  ratToCanonicalString,
  UNIT_CONVERSION_FACTORS_ORACLE,
  US_COIN_CENTS_ORACLE,
  verifyCompoundNumberAnswer,
  verifyStepsSummaryEquations,
  verifyTextPromptWithOracle,
} from './mathOracle.ts';
import { generateReviewPacket } from './reviewPacket.ts';
import {
  getWarmUpPrompts,
  WARM_UP_ROUTINES,
  type WarmUpGrade,
  type WarmUpPrompt,
  type WarmUpUnitNumber,
} from './warmUp.ts';
import { generateWarmUpBatch } from './warmUpGenerator.ts';
import { buildWordProblem, type WordProblemSpec } from './wordProblems.ts';
import type { WorksheetProblem } from '../components/worksheet/types.ts';

const WORKSHEET_SEEDS = [202605, 101, 202, 777, 1337] as const;
const EXIT_TICKET_SEEDS = Array.from({ length: 20 }, (_, i) => 202601 + i * 37);

function numFromMatch(raw: string): number {
  return Number.parseInt(raw.replace(/,/g, ''), 10);
}

function format12HrTime(totalMins: number): string {
  const normalized = ((totalMins % 720) + 720) % 720;
  const h = Math.floor(normalized / 60) || 12;
  const m = normalized % 60;
  return `${h}:${String(m).padStart(2, '0')}`;
}

function parse12HrTime(raw: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(raw.trim());
  if (!m) return null;
  const h = Number.parseInt(m[1], 10);
  const min = Number.parseInt(m[2], 10);
  if (h < 1 || h > 12 || min < 0 || min >= 60) return null;
  return (h % 12) * 60 + min;
}

// ============================================================================
// Independent Worksheet Oracle
// ============================================================================

function verifyWorksheetProblemWithOracle(
  builderId: string,
  prob: WorksheetProblem
): { matched: boolean; ok: boolean; reason?: string } {
  const prompt = prob.prompt.trim();
  const ans = prob.answer.trim();
  const v = prob.visual;

  // --- Diagram-referenced prompts (where operands live in visual) ---
  if (v.kind === 'ten-frame') {
    const make10M = /\((\d+)\s*\+\s*___\s*=\s*10\)/.exec(prompt);
    if (make10M) {
      const a = Number.parseInt(make10M[1], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(10 - a)) };
    }
    const oeM = /Is\s+(\d+)\s+Even\s+or\s+Odd\?/i.exec(prompt);
    if (oeM) {
      const n = Number.parseInt(oeM[1], 10);
      const expected = n % 2 === 0 ? 'Even' : 'Odd';
      return { matched: true, ok: ans === expected, reason: `Expected ${expected}, got ${ans}` };
    }
    const eqAddM = /(\d+)\s*\+\s*(\d+)\s*=\s*___/.exec(prompt);
    if (eqAddM) {
      const expected = ratFromInt(Number.parseInt(eqAddM[1], 10) + Number.parseInt(eqAddM[2], 10));
      return { matched: true, ...verifyCompoundNumberAnswer(ans, expected) };
    }
    const storyEqM = /\((\d+)\s*([+\-−])\s*(\d+)\s*=\s*(?:___|(?:\?))\)/.exec(prompt);
    if (storyEqM) {
      const a = Number.parseInt(storyEqM[1], 10);
      const b = Number.parseInt(storyEqM[3], 10);
      const val = storyEqM[2] === '+' ? a + b : a - b;
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
    const cmpFrameM = /Does the (?:5|10)-frame have MORE, FEWER, or the SAME as (\d+)\?/i.exec(prompt);
    if (cmpFrameM) {
      const actual = v.filledA + (v.filledB ?? 0);
      const target = Number.parseInt(cmpFrameM[1], 10);
      const expected = actual > target ? 'More' : actual < target ? 'Fewer' : 'Same';
      return { matched: true, ok: ans === expected, reason: `Expected ${expected} (${actual} vs ${target}), got "${ans}"` };
    }
    if (/Count the .+ in the (?:5|10)-frame|count the counters on the 10-frame|Count the counters in the (?:5|10)-frame/i.test(prompt)) {
      const expectedCount = v.filledA + (v.filledB ?? 0);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(expectedCount)) };
    }
  }

  if (v.kind === 'base-ten-chart') {
    if (/Add\s+(\d+)\s*\+\s*(\d+)/i.test(prompt)) {
      const m = /Add\s+(\d+)\s*\+\s*(\d+)/i.exec(prompt)!;
      const expected = ratFromInt(Number.parseInt(m[1], 10) + Number.parseInt(m[2], 10));
      return { matched: true, ...verifyCompoundNumberAnswer(ans, expected) };
    }
    if (/Combine\s+(\d+)\s*\+\s*(\d+)/i.test(prompt)) {
      const m = /Combine\s+(\d+)\s*\+\s*(\d+)/i.exec(prompt)!;
      const expected = ratFromInt(Number.parseInt(m[1], 10) + Number.parseInt(m[2], 10));
      return { matched: true, ...verifyCompoundNumberAnswer(ans, expected) };
    }
    const teenM = /1 ten and (\d+|one|two|three|four|five|six|seven|eight|nine)\s+one/i.exec(prompt);
    if (teenM) {
      const wordMap: Record<string, number> = {
        one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
      };
      const ones = wordMap[teenM[1].toLowerCase()] ?? Number.parseInt(teenM[1], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(10 + ones)) };
    }
    const total = (v.hundreds ?? 0) * 100 + (v.tens ?? 0) * 10 + (v.ones ?? 0);
    return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(total)) };
  }

  if (v.kind === 'clock-face') {
    const expectedTime = `${v.hour}:${String(v.minute).padStart(2, '0')}`;
    return {
      matched: true,
      ok: ans === expectedTime,
      reason: `Expected clock time ${expectedTime}, got "${ans}"`,
    };
  }

  if (v.kind === 'coin-tray') {
    const totalCents = v.coins.reduce((sum, c) => sum + US_COIN_CENTS_ORACLE[c], 0);
    const parsed = parseMathAnswer(ans);
    const ok =
      (parsed.kind === 'money' && parsed.cents === BigInt(totalCents)) ||
      (parsed.kind === 'rational' && ratEq(parsed.value, ratFromInt(totalCents)));
    return { matched: true, ok, reason: `Expected ${totalCents}¢, got "${ans}"` };
  }

  if (v.kind === 'ruler-measure' && /(?:How many .* long is it\?|Measure the .+ from 0 on the ruler\.|find how long the .+ is\.)/i.test(prompt)) {
    const len = v.objectUnits ?? 0;
    return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(len)) };
  }

  if (v.kind === 'g3-scaled-graphs') {
    const catTotals = new Map(v.categories.map((c) => [c.label, c.iconCount * v.scale]));
    let m = /How many more .+ (?:does|did|has|have|chose|are)\s+(.+?)\s+(?:(?:have|get|collect|read|choose|score)\s+)?than\s+(.+?)\?/i.exec(prompt);
    if (m) {
      const valA = catTotals.get(m[1].trim());
      const valB = catTotals.get(m[2].trim());
      if (valA !== undefined && valB !== undefined) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(Math.abs(valA - valB))) };
      }
    }
    if (/altogether|in all|total/i.test(prompt)) {
      const mentioned = v.categories.filter((c) => {
        const idx = prompt.indexOf(').');
        const qPart = idx >= 0 ? prompt.slice(idx + 2) : prompt;
        return qPart.includes(c.label);
      });
      const sum =
        mentioned.length >= 2
          ? mentioned.reduce((s, c) => s + c.iconCount * v.scale, 0)
          : v.categories.reduce((s, c) => s + c.iconCount * v.scale, 0);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(sum)) };
    }
    m = /How many .+ (?:are in|are shown for|shown for|chose|got|did)\s+(.+?)\?/i.exec(prompt);
    if (m && !/altogether|in all|total|\bmore\b/i.test(prompt)) {
      const cat = v.categories.find((c) => prompt.includes(c.label));
      if (cat) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(cat.iconCount * v.scale)) };
      }
    }
  }

  if (v.kind === 'g3-measurement-time') {
    if (v.variant === 'clock') {
      const expected = `${v.hour}:${String(v.minute ?? 0).padStart(2, '0')}`;
      return { matched: true, ok: ans === expected, reason: `Expected ${expected}, got "${ans}"` };
    }
    if (v.variant === 'ruler') {
      const q = v.quarterInches ?? 0;
      const expected = ratNormalize(BigInt(q), 4n);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, expected) };
    }
    if (v.variant === 'line-plot') {
      const vals = v.linePlotQuarters ?? [];
      if (/difference between the longest and shortest/i.test(prompt)) {
        const rangeQ = Math.max(...vals) - Math.min(...vals);
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratNormalize(BigInt(rangeQ), 4n)) };
      }
      if (/appears most often/i.test(prompt)) {
        const counts = new Map<number, number>();
        for (const x of vals) counts.set(x, (counts.get(x) ?? 0) + 1);
        let best = vals[0];
        let bestCount = -1;
        for (const [k, c] of counts.entries()) {
          if (c > bestCount) {
            bestCount = c;
            best = k;
          }
        }
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratNormalize(BigInt(best), 4n)) };
      }
    }
    if (v.variant === 'beaker' || v.variant === 'scale') {
      const a = v.measureValue ?? 0;
      const b = v.secondValue;
      if (b !== undefined) {
        const expected = /together|in all|combined/i.test(prompt) ? a + b : Math.abs(a - b);
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(expected)) };
      }
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(a)) };
    }
  }

  if (v.kind === 'g3-fractions-number-line' && v.variant === 'number-line') {
    const expected = ratNormalize(BigInt(v.numA), BigInt(v.denA));
    return { matched: true, ...verifyCompoundNumberAnswer(ans, expected) };
  }

  if (v.kind === 'g3-shapes-perimeter' && v.variant === 'quad-classify' && v.shapeId) {
    const expectedList = G3_QUAD_HIERARCHY_ORACLE[v.shapeId] ?? [];
    const actualList = ans.split(',').map((s) => s.trim()).filter(Boolean);
    const ok =
      expectedList.length === actualList.length &&
      expectedList.every((e) => actualList.includes(e));
    return { matched: true, ok, reason: `Expected [${expectedList.join(', ')}], got "${ans}"` };
  }

  if (v.kind === 'g4-angles-shapes' && v.variant === 'protractor') {
    const expectedCls = classifyAngleOracle(v.angleA);
    return {
      matched: true,
      ...verifyCompoundNumberAnswer(ans, ratFromInt(v.angleA), { expectedAngleClass: expectedCls }),
    };
  }

  if (v.kind === 'coordinate-plane' && v.variant === 'read' && v.points.length === 1) {
    const pt = v.points[0];
    const parsed = parseMathAnswer(ans);
    const ok =
      parsed.kind === 'pair' &&
      ratEq(parsed.x, ratFromInt(pt.x)) &&
      ratEq(parsed.y, ratFromInt(pt.y));
    return { matched: true, ok, reason: `Expected (${pt.x}, ${pt.y}), got "${ans}"` };
  }

  // --- Self-contained text prompts ---
  {
    let m = /(\d+)\s*\+\s*(\d+)\s*=\s*(\d+)\s*\+\s*___/.exec(prompt);
    if (m) {
      const val = Number.parseInt(m[1], 10) + Number.parseInt(m[2], 10) - Number.parseInt(m[3], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
    m = /(\d+)\s*=\s*(\d+)\s*\+\s*___/.exec(prompt);
    if (m) {
      const val = Number.parseInt(m[1], 10) - Number.parseInt(m[2], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
    m = /(\d+)\s*\+\s*___\s*=\s*(\d+)/.exec(prompt);
    if (m) {
      const val = Number.parseInt(m[2], 10) - Number.parseInt(m[1], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
    m = /10\s+(less|more)\s+than\s+(\d+)/i.exec(prompt);
    if (m) {
      const base = Number.parseInt(m[2], 10);
      const val = m[1].toLowerCase() === 'less' ? base - 10 : base + 10;
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
  }

  {
    let m = /Start at (\d+) and count forward (\d+|1) step/i.exec(prompt);
    if (m) {
      const val = Number.parseInt(m[1], 10) + Number.parseInt(m[2], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
    m = /Start at (\d+) and count forward (one|two|three|four) step/i.exec(prompt);
    if (m) {
      const wMap: Record<string, number> = { one: 1, two: 2, three: 3, four: 4 };
      const val = Number.parseInt(m[1], 10) + wMap[m[2].toLowerCase()];
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
    m = /Start at (\d+) and jump ([+\-−]\d+) on the number line/i.exec(prompt);
    if (m) {
      const start = Number.parseInt(m[1], 10);
      const delta = Number.parseInt(m[2].replace('−', '-'), 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(start + delta)) };
    }
    m = /(?:Start at|Begin at) (\d+)[.,]?\s*(?:and\s+)?(?:skip-count|Jump|Count) (forward|backward) by (\d+)s (?:for )?\(?(\d+) hops\)?/i.exec(prompt);
    if (!m) {
      m = /Count (forward|backward) by (\d+)s from (\d+) \((\d+) hops\)/i.exec(prompt);
      if (m) {
        const dir = m[1].toLowerCase() === 'forward' ? 1 : -1;
        const step = Number.parseInt(m[2], 10);
        const start = Number.parseInt(m[3], 10);
        const hops = Number.parseInt(m[4], 10);
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(start + dir * step * hops)) };
      }
      m = /Follow (\d+) hops (forward|backward) by (\d+)s starting at (\d+)/i.exec(prompt);
      if (m) {
        const hops = Number.parseInt(m[1], 10);
        const dir = m[2].toLowerCase() === 'forward' ? 1 : -1;
        const step = Number.parseInt(m[3], 10);
        const start = Number.parseInt(m[4], 10);
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(start + dir * step * hops)) };
      }
    }
    if (m) {
      const start = Number.parseInt(m[1], 10);
      const dir = m[2].toLowerCase() === 'forward' ? 1 : -1;
      const step = Number.parseInt(m[3], 10);
      const hops = Number.parseInt(m[4], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(start + dir * step * hops)) };
    }
    m = /open number line to solve:\s*(\d+)\s*([+\-−])\s*(\d+)/i.exec(prompt);
    if (m) {
      const a = Number.parseInt(m[1], 10);
      const b = Number.parseInt(m[3], 10);
      const val = m[2] === '+' ? a + b : a - b;
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
  }

  {
    let m = /Compare the numbers (\d+) and (\d+)/i.exec(prompt);
    if (m) {
      const a = Number.parseInt(m[1], 10);
      const b = Number.parseInt(m[2], 10);
      const sym = a > b ? '>' : a < b ? '<' : '=';
      return { matched: true, ok: ans === sym, reason: `Expected ${sym}, got "${ans}"` };
    }
    m = /Compare (\d+) and (\d+) on the 0–10 line.*Which number is greater/i.exec(prompt);
    if (m) {
      const val = Math.max(Number.parseInt(m[1], 10), Number.parseInt(m[2], 10));
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
    if (builderId === 'gk-flat-shapes') {
      if (/triangle has 3 .* square has 4 .*(?:together|in all)/i.test(prompt)) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(7)) };
      }
      if (/hexagon has 6 corners\.\s*(?:If you already counted|You count) 4/i.test(prompt)) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(2)) };
      }
      if (/Two triangles .*(?:Each triangle|Each) has 3 sides/i.test(prompt)) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(6)) };
      }
      if (/rectangle and a square each have 4 (?:square )?corners/i.test(prompt)) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(8)) };
      }
      if (/hexagon needs 6 triangles\.\s*(?:You )?(?:placed|place) 2/i.test(prompt)) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(4)) };
      }
      if (/Two squares each have 4 corners\./i.test(prompt)) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(8)) };
      }
    }
    m = /3D\s+(\w+)\s+has\s+(\d+)\s+total\s+surfaces?\s*\((\d+)\s+curved\)/i.exec(prompt);
    if (m) {
      const rule = K_SOLID_SHAPES_ORACLE[m[1].toLowerCase()];
      if (rule) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(rule.flatFaces)) };
      }
    }
    m = /(?:3 categories:\s*([^)]+)\)|:\s*([^.]+))\.\s*(.+)$/i.exec(prompt);
    if (m && builderId === 'g1-add-sub-data') {
      const catList = m[1] ?? m[2];
      const catPairs = catList.split(',').map((part) => {
        const pm = /^(.+?)\s+(\d+)$/.exec(part.trim())!;
        return { label: pm[1].trim(), count: Number.parseInt(pm[2], 10) };
      });
      const q = m[3];
      const matchedCats = catPairs.filter((c) => q.includes(c.label));
      if (matchedCats.length === 2) {
        const val = /together|in all/i.test(q)
          ? matchedCats[0].count + matchedCats[1].count
          : Math.abs(matchedCats[0].count - matchedCats[1].count);
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
      }
    }
    m = /:\s*([A-Za-z\s]+)\s+has\s+(\d+)\s+and\s+([A-Za-z\s]+)\s+has\s+(\d+)\.\s*(.+)$/i.exec(prompt);
    if (m) {
      const c1 = Number.parseInt(m[2], 10);
      const c2 = Number.parseInt(m[4], 10);
      const val = /in all/i.test(m[5]) ? c1 + c2 : Math.abs(c1 - c2);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
    m = /is (\d+) (?:unit\s+)?cubes? long\. .* is (\d+) (?:unit\s+)?cubes? longer\./i.exec(prompt);
    if (m) {
      const val = Number.parseInt(m[1], 10) + Number.parseInt(m[2], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
    m = /is (\d+) (?:inches|inch|in|cm) long and .* is (\d+) (?:in|cm) longer\./i.exec(prompt);
    if (m) {
      const val = Number.parseInt(m[1], 10) + Number.parseInt(m[2], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
    if (builderId === 'g1-geometry-time') {
      if (/cut into 2 equal shares\. 1 half is eaten/i.test(prompt)) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(1)) };
      }
      if (/4 equal shares \(fourths\)\. 1 fourth/i.test(prompt)) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(3)) };
      }
      if (/4 equal quarters\. 2 quarters/i.test(prompt)) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(2)) };
      }
      if (/4 equal fourths\. If 3 fourths are shaded/i.test(prompt)) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(1)) };
      }
      if (/triangle has 3 corners and a square has 4 corners/i.test(prompt)) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(7)) };
      }
      if (/half-circle has 1 straight side and a trapezoid has 4/i.test(prompt)) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(5)) };
      }
    }
    m = /library shelf has (\d+) books\.\s*(\d+) are checked out/i.exec(prompt);
    if (m) {
      const val = Number.parseInt(m[1], 10) - Number.parseInt(m[2], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
    m = /array has (\d+) rows? with (\d+) tiles in each row/i.exec(prompt);
    if (m) {
      const val = Number.parseInt(m[1], 10) * Number.parseInt(m[2], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
  }

  {
    let m =
      /(?:total number of .+ in|Count|How many .+ are in) (\d+) equal \w+ (?:of|with) (\d+)/i.exec(prompt);
    if (m) {
      const g = Number.parseInt(m[1], 10);
      const s = Number.parseInt(m[2], 10);
      const val = g * s;
      const eq = evaluateArithmeticExpr(ans.split('=')[0]);
      const rhs = parseMathAnswer(ans.split('=')[1] ?? '');
      const ok = eq !== null && ratEq(eq, ratFromInt(val)) && rhs.kind === 'rational' && ratEq(rhs.value, ratFromInt(val));
      return { matched: true, ok, reason: `Expected ${g} × ${s} = ${val}, got "${ans}"` };
    }
    m = /(?:array (?:with|of|has)|Count the tiles in) (\d+) rows (?:and|with) (\d+) (?:columns|per row)/i.exec(prompt);
    if (m) {
      const r = Number.parseInt(m[1], 10);
      const c = Number.parseInt(m[2], 10);
      const val = r * c;
      const eq = evaluateArithmeticExpr(ans.split('=')[0]);
      const rhs = parseMathAnswer(ans.split('=')[1] ?? '');
      const ok = eq !== null && ratEq(eq, ratFromInt(val)) && rhs.kind === 'rational' && ratEq(rhs.value, ratFromInt(val));
      return { matched: true, ok, reason: `Expected ${r} × ${c} = ${val}, got "${ans}"` };
    }
    m = /rectangle has (\d+) rows of (\d+) unit squares/i.exec(prompt);
    if (m) {
      const val = Number.parseInt(m[1], 10) * Number.parseInt(m[2], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
    m = /Split the (\d+) × (\d+) rectangle into \d+ × \((\d+) \+ (\d+)\)/i.exec(prompt);
    if (m) {
      const val = Number.parseInt(m[1], 10) * (Number.parseInt(m[3], 10) + Number.parseInt(m[4], 10));
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(val)) };
    }
    m = /L-shaped figure \(outer (\d+) × (\d+), corner cut (\d+) × (\d+)\)/i.exec(prompt);
    if (m) {
      const outer = Number.parseInt(m[1], 10) * Number.parseInt(m[2], 10);
      const cut = Number.parseInt(m[3], 10) * Number.parseInt(m[4], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(outer - cut)) };
    }
    m = /missing product at the top of the triangle \((\d+) and (\d+)\)/i.exec(prompt);
    if (m) {
      const a = Number.parseInt(m[1], 10);
      const b = Number.parseInt(m[2], 10);
      const prod = a * b;
      const [leadStr, eqsStr] = ans.split(';').map((s) => s.trim());
      const leadOk = verifyCompoundNumberAnswer(leadStr, ratFromInt(prod)).ok;
      const eqCheck = verifyStepsSummaryEquations(eqsStr ?? '');
      return {
        matched: true,
        ok: leadOk && eqCheck.ok && eqCheck.checkedCount >= (a === b ? 2 : 4),
        reason: `Fact triangle ${a},${b}: "${ans}"`,
      };
    }
    m = /missing factor in the triangle \((\d+) at the top, (\d+) on the left\)/i.exec(prompt);
    if (m) {
      const prod = Number.parseInt(m[1], 10);
      const a = Number.parseInt(m[2], 10);
      const b = prod / a;
      const [leadStr, eqsStr] = ans.split(';').map((s) => s.trim());
      const leadOk = verifyCompoundNumberAnswer(leadStr, ratFromInt(b)).ok;
      const eqCheck = verifyStepsSummaryEquations(eqsStr ?? '');
      return {
        matched: true,
        ok: leadOk && eqCheck.ok && eqCheck.checkedCount >= (a === b ? 2 : 4),
        reason: `Fact triangle ${prod}/${a}: "${ans}"`,
      };
    }
    m = /(?:Equal Sharing|Equal Grouping):\s*(.+?)\s+Write a division equation\./i.exec(prompt);
    if (m) {
      const nums = m[1].match(/\d+/g)?.map(Number) ?? [];
      if (nums.length >= 2) {
        const expectedQ = nums[0] / nums[1];
        const eqPart = ans.split('(')[0].trim();
        const [lhs, rhs] = eqPart.split('=').map((s) => s.trim());
        const lhsVal = evaluateArithmeticExpr(lhs);
        const rhsVal = evaluateArithmeticExpr(rhs);
        const ok =
          lhsVal !== null &&
          rhsVal !== null &&
          ratEq(lhsVal, ratFromInt(expectedQ)) &&
          ratEq(rhsVal, ratFromInt(expectedQ));
        return { matched: true, ok, reason: `Expected quotient ${expectedQ}, got "${ans}"` };
      }
    }
    m = /Solve using multiplication and division:\s*(\d+)\s*÷\s*(\d+)\s*=\s*\?/i.exec(prompt);
    if (m) {
      const expected = Number.parseInt(m[1], 10) / Number.parseInt(m[2], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(expected)) };
    }
    m = /starts at (\d{1,2}:\d{2}) and lasts (\d+) minutes/i.exec(prompt);
    if (m) {
      const startMins = parse12HrTime(m[1])!;
      const expected = format12HrTime(startMins + Number.parseInt(m[2], 10));
      return { matched: true, ok: ans === expected, reason: `Expected ${expected}, got "${ans}"` };
    }
    m = /starts at (\d{1,2}:\d{2}) and ends at (\d{1,2}:\d{2})\. How many minutes/i.exec(prompt);
    if (m) {
      const s = parse12HrTime(m[1])!;
      const e = parse12HrTime(m[2])!;
      const diff = ((e - s) + 720) % 720 || 720;
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(diff)) };
    }
    m = /Find the total perimeter of this .+ with sides ([\d,\s]+)\./i.exec(prompt);
    if (m) {
      const sides = m[1].split(',').map((s) => Number.parseInt(s.trim(), 10));
      const sum = sides.reduce((a, b) => a + b, 0);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(sum)) };
    }
    if (v.kind === 'g3-shapes-perimeter' && v.variant === 'missing-side' && v.sides && v.missingIndex !== undefined) {
      const mPer = /perimeter of (\d+) units/i.exec(prompt);
      const totalPerim = mPer ? Number.parseInt(mPer[1], 10) : v.knownPerimeter ?? 0;
      const knownSum = v.sides.filter((_, i) => i !== v.missingIndex).reduce((a, b) => a + b, 0);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(totalPerim - knownSum)) };
    }
    m = /Rect A \((\d+) × (\d+)\) and Rect B \((\d+) × (\d+)\) have the SAME (perimeter|area)/i.exec(prompt);
    if (m) {
      const rA = Number.parseInt(m[1], 10);
      const cA = Number.parseInt(m[2], 10);
      const rB = Number.parseInt(m[3], 10);
      const cB = Number.parseInt(m[4], 10);
      const askArea = m[5].toLowerCase() === 'perimeter';
      const valA = askArea ? rA * cA : 2 * (rA + cA);
      const valB = askArea ? rB * cB : 2 * (rB + cB);
      const pairM = /Rect A:\s*(\d+)\s*(?:sq units|units),\s*Rect B:\s*(\d+)\s*(?:sq units|units)/i.exec(ans);
      const ok =
        pairM !== null &&
        Number.parseInt(pairM[1], 10) === valA &&
        Number.parseInt(pairM[2], 10) === valB;
      return { matched: true, ok, reason: `Expected Rect A: ${valA}, Rect B: ${valB}, got "${ans}"` };
    }
  }

  {
    let m = /List all factor pairs and all factors of (\d+)\./i.exec(prompt);
    if (m) {
      const n = Number.parseInt(m[1], 10);
      const expFactors = getFactorsOracle(n);
      const expPairs = getFactorPairsOracle(n).length;
      const ansM = /^Factors:\s*([\d,\s]+)\s*\((\d+)\s+pairs\)$/i.exec(ans);
      const gotFactors = ansM ? ansM[1].split(',').map((s) => Number.parseInt(s.trim(), 10)) : [];
      const gotPairs = ansM ? Number.parseInt(ansM[2], 10) : -1;
      const ok =
        gotPairs === expPairs &&
        gotFactors.length === expFactors.length &&
        gotFactors.every((v, idx) => v === expFactors[idx]);
      return { matched: true, ok, reason: `Expected Factors ${expFactors.join(',')} (${expPairs} pairs), got "${ans}"` };
    }
    m = /Is (\d+) prime or composite\?/i.exec(prompt);
    if (m) {
      const n = Number.parseInt(m[1], 10);
      const exp = isPrimeOracle(n) ? 'Prime' : 'Composite';
      return { matched: true, ok: ans === exp, reason: `Expected ${exp}, got "${ans}"` };
    }
    m = /first 6 multiples of (\d+)\./i.exec(prompt);
    if (m) {
      const base = Number.parseInt(m[1], 10);
      const exp = [1, 2, 3, 4, 5, 6].map((k) => base * k);
      const got = ans.split(',').map((s) => Number.parseInt(s.trim(), 10));
      const ok = got.length === 6 && got.every((v, idx) => v === exp[idx]);
      return { matched: true, ok, reason: `Expected ${exp.join(', ')}, got "${ans}"` };
    }
    m = /first 3 common multiples and the LCM of (\d+) and (\d+)\./i.exec(prompt);
    if (m) {
      const a = Number.parseInt(m[1], 10);
      const b = Number.parseInt(m[2], 10);
      const expLcm = lcmOracle(a, b);
      const ansM = /^LCM\s*=\s*(\d+)\s*\(\s*Common:\s*([\d,\s]+)\)$/i.exec(ans);
      const gotLcm = ansM ? Number.parseInt(ansM[1], 10) : -1;
      const gotCommon = ansM ? ansM[2].split(',').map((s) => Number.parseInt(s.trim(), 10)) : [];
      const ok =
        gotLcm === expLcm &&
        gotCommon.length === 3 &&
        gotCommon.every((v, idx) => v === expLcm * (idx + 1));
      return { matched: true, ok, reason: `Expected LCM=${expLcm} (${expLcm},${expLcm * 2},${expLcm * 3}), got "${ans}"` };
    }
    m = /(\d+\/\d+)\s*=\s*\?\/(\d+)/.exec(prompt);
    if (m) {
      const base = ratFromMixedOrFrac(m[1])!;
      const targetDen = BigInt(m[2]);
      const scaled = ratMul(base, { num: targetDen, den: 1n });
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, base, { expectedMissingNumerator: scaled.num }),
      };
    }
    m = /Write in standard form:\s*(.+)$/i.exec(prompt);
    if (m) {
      const val = evaluateArithmeticExpr(m[1]);
      if (val) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, val) };
      }
    }
    if (builderId === 'g4-comparison-measurement' && v.kind === 'g4-comparison-measurement' && v.variant === 'tape-diagram') {
      const base = v.baseVal;
      const times = v.times;
      const total = v.totalVal;
      if (base !== undefined && times !== undefined) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(base * times)) };
      }
      if (total !== undefined && times !== undefined) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(total / times)) };
      }
    }
    m = /(\d+)\s+([a-zA-Z]+)\s*=\s*____\s+([a-zA-Z]+)/.exec(prompt);
    if (m) {
      const amt = Number.parseInt(m[1], 10);
      const fromU = m[2].toLowerCase();
      const toU = m[3].toLowerCase();
      const factor = UNIT_CONVERSION_FACTORS_ORACLE[`${fromU}->${toU}`];
      if (factor !== undefined) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(amt * factor)) };
      }
    }
    m = /90° right angle is split into (\d+)° and an unknown part/i.exec(prompt);
    if (m) {
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(90 - Number.parseInt(m[1], 10))) };
    }
    m = /180° straight angle is split into (\d+)° and an unknown part/i.exec(prompt);
    if (m) {
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(180 - Number.parseInt(m[1], 10))) };
    }
    m = /Two adjacent angles make (\d+)° total\. If one part is (\d+)°/i.exec(prompt);
    if (m) {
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratFromInt(Number.parseInt(m[1], 10) - Number.parseInt(m[2], 10))),
      };
    }
    m = /Two non-overlapping angles measure (\d+)° and (\d+)°/i.exec(prompt);
    if (m) {
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratFromInt(Number.parseInt(m[1], 10) + Number.parseInt(m[2], 10))),
      };
    }
    m = /How many lines of symmetry does an? (.+?) have\?/i.exec(prompt) ??
      /How many lines of symmetry does this (.+?) have\?/i.exec(prompt);
    if (m) {
      const key = m[1].trim().toLowerCase();
      const expected = G4_SYMMETRY_ORACLE[key];
      if (expected !== undefined) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(expected)) };
      }
    }
  }

  {
    const m = /Round ([\d,]+(?:\.\d+)?) to the nearest ([\d,]+|Ones|Tenths|Hundredths)\./i.exec(prompt);
    if (m) {
      const val = ratFromDecimalStr(m[1])!;
      const targetRaw = m[2].toLowerCase();
      const place =
        targetRaw === 'ones'
          ? 1
          : targetRaw === 'tenths'
            ? 0.1
            : targetRaw === 'hundredths'
              ? 0.01
              : numFromMatch(m[2]);
      const rounded = ratRoundAtPlace(val, place);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, rounded) };
    }
  }

  {
    let m = /(?:base area and (?:total )?volume (?:of the|for a)|unit cubes fill a) (\d+)\s*×\s*(\d+)\s*×\s*(\d+)\s*(?:(?:rectangular )?prism|box)/i.exec(prompt);
    if (m) {
      const l = Number.parseInt(m[1], 10);
      const w = Number.parseInt(m[2], 10);
      const h = Number.parseInt(m[3], 10);
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratFromInt(l * w * h), {
          expectedBaseArea: ratFromInt(l * w),
        }),
      };
    }
    m = /composite figure \(A:\s*(\d+)×(\d+)×(\d+)\s*\|\s*B:\s*(\d+)×(\d+)×(\d+)\)/i.exec(prompt);
    if (m) {
      const volA = Number.parseInt(m[1], 10) * Number.parseInt(m[2], 10) * Number.parseInt(m[3], 10);
      const volB = Number.parseInt(m[4], 10) * Number.parseInt(m[5], 10) * Number.parseInt(m[6], 10);
      return { matched: true, ...verifyCompoundNumberAnswer(ans, ratFromInt(volA + volB)) };
    }
    m = /Plot and label point [A-Z]\((\d+),\s*(\d+)\)/i.exec(prompt);
    if (m) {
      const parsed = parseMathAnswer(ans);
      const ok =
        parsed.kind === 'pair' &&
        ratEq(parsed.x, ratFromInt(Number.parseInt(m[1], 10))) &&
        ratEq(parsed.y, ratFromInt(Number.parseInt(m[2], 10)));
      return { matched: true, ok, reason: `Expected (${m[1]}, ${m[2]}), got "${ans}"` };
    }
    m = /Three corners of a (rectangle|square|parallelogram) (?:\(([A-Z]\(\d+,\s*\d+\)(?:,\s*[A-Z]\(\d+,\s*\d+\))*)\) are plotted|are plotted:\s*([A-Z]\(\d+,\s*\d+\)(?:,\s*[A-Z]\(\d+,\s*\d+\))*))\.\s*Find (?:the )?missing vertex ([A-Z])\./i.exec(prompt);
    if (m) {
      const pts = Array.from((m[2] ?? m[3]).matchAll(/([A-Z])\((\d+),\s*(\d+)\)/g)).map((pm) => ({
        label: pm[1],
        x: Number.parseInt(pm[2], 10),
        y: Number.parseInt(pm[3], 10),
      }));
      if (pts.length === 3) {
        const missX = pts[0].x + pts[2].x - pts[1].x;
        const missY = pts[0].y + pts[2].y - pts[1].y;
        const parsed = parseMathAnswer(ans);
        const ok =
          parsed.kind === 'pair' &&
          ratEq(parsed.x, ratFromInt(missX)) &&
          ratEq(parsed.y, ratFromInt(missY));
        return { matched: true, ok, reason: `Expected (${missX}, ${missY}), got "${ans}"` };
      }
    }
    m = /Convert\s+([\d.,]+)\s+[a-zA-Z]+\s+to\s+[a-zA-Z]+\s+\(([^)]+)\)/i.exec(prompt);
    if (m) {
      const val = evaluateArithmeticExpr(m[2]);
      if (val) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, val) };
      }
    }
    m = /Evaluate\s+([\d.,]+\s*[×÷]\s*10[⁰¹²³⁴⁵])/i.exec(prompt);
    if (m) {
      const val = evaluateArithmeticExpr(m[1]);
      if (val) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, val) };
      }
    }
  }

  {
    let m = /Compare(?:\s+without\s+multiplying)?:\s*(.+?)\s*(?:○|___)\s*(.+)$/i.exec(prompt);
    if (m) {
      const left = evaluateArithmeticExpr(m[1]);
      const right = evaluateArithmeticExpr(m[2]);
      if (left && right) {
        const cmp = ratCmp(left, right);
        const sym: '<' | '=' | '>' = cmp < 0 ? '<' : cmp > 0 ? '>' : '=';
        return {
          matched: true,
          ...verifyCompoundNumberAnswer(ans, left, {
            expectedCmpSymbol: sym,
            expectedCmpWords: ['Less than', 'Equal to', 'Greater than'],
          }),
        };
      }
    }
    m = /Compare\s+([\d.,/]+)\s+and\s+([\d.,/]+)\s+\(<,\s*=,\s*or\s*>\)/i.exec(prompt);
    if (m) {
      const left = ratFromMixedOrFrac(m[1]);
      const right = ratFromMixedOrFrac(m[2]);
      if (left && right) {
        const cmp = ratCmp(left, right);
        const sym: '<' | '=' | '>' = cmp < 0 ? '<' : cmp > 0 ? '>' : '=';
        return { matched: true, ...verifyCompoundNumberAnswer(ans, left, { expectedCmpSymbol: sym }) };
      }
    }
    m = /compare(?:\s+with\s+<,\s*=,\s*or\s*>|\s*\(<,\s*=,\s*>\))?:\s*(\d+\/\d+)\s+___\s+(\d+\/\d+)/i.exec(prompt);
    if (m) {
      const left = ratFromMixedOrFrac(m[1])!;
      const right = ratFromMixedOrFrac(m[2])!;
      const cmp = ratCmp(left, right);
      const sym: '<' | '=' | '>' = cmp < 0 ? '<' : cmp > 0 ? '>' : '=';
      return { matched: true, ...verifyCompoundNumberAnswer(ans, left, { expectedCmpSymbol: sym }) };
    }
  }

  {
    const boxM = /(?:Divide using Box Division|Find the quotient with (?:a )?Box Division(?: grid)?|Use a place-value box grid to divide|Solve with partial-quotient boxes|Split into place-value boxes and divide|Complete the Box Division steps for|Divide using place-value boxes):?\s*([\d,]+)\s*÷\s*(\d+)/i.exec(prompt);
    if (boxM) {
      const dividend = BigInt(boxM[1].replace(/,/g, ''));
      const divisor = BigInt(boxM[2]);
      const q = dividend / divisor;
      const r = dividend % divisor;
      return {
        matched: true,
        ...verifyCompoundNumberAnswer(ans, ratNormalize(dividend, divisor), {
          expectedQuotient: q,
          expectedRemainder: r,
          expectedDivisor: divisor,
        }),
      };
    }
  }

  {
    const exprMatch =
      /(?:Find|Add|Subtract|Multiply|Divide|Solve|Share .*?|Shade .*? to find|Find the (?:sum|difference)|Add and regroup|Subtract and regroup|Find the area|Use the 10×10 grid to find|Use the area model to multiply|place-value chart):?\s*([\d,./\s]+(?:\s+[+\-−×÷]\s+[\d,./\s]+)+)/i.exec(
        prompt
      ) ??
      /^\s*([\d,./\s]+\s+[+\-−×÷]\s+[\d,./\s]+?)\s*(?:=\s*(?:___|\?))?\.?\s*$/.exec(prompt);

    if (exprMatch) {
      const cleanedExpr = exprMatch[1]
        .replace(/=\s*(?:___|\?)\s*$/g, '')
        .replace(/using.*$/i, '')
        .replace(/\.\s*$/, '')
        .trim();
      const val = evaluateArithmeticExpr(cleanedExpr);
      if (val) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, val) };
      }
    }

    const exprSearchText = prompt.replace(/\b(?:2×2 area model|10×10 grid|overlap grid)\b/gi, '');
    const numTok = String.raw`(?:\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:,\d{3})*(?:\.\d+)?(?!\s*\/\s*\d))`;
    const inlineOpM = new RegExp(`(${numTok})\\s*([+\\-−×÷])\\s*(${numTok})`).exec(exprSearchText);
    if (inlineOpM) {
      const val = evaluateArithmeticExpr(inlineOpM[0]);
      if (val) {
        return { matched: true, ...verifyCompoundNumberAnswer(ans, val) };
      }
    }
  }

  return { matched: false, ok: false, reason: `Unrecognized worksheet prompt [${builderId}]: "${prompt}"` };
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

function deriveExpectedExitTicketTopicIds(): string[] {
  return Object.values(CURRICULUM_BY_GRADE).flatMap((curr) => {
    const routePrefix = getGradeRoutePrefix(curr.grade);
    const topicPrefix = routePrefix ? `${routePrefix.slice(1)}-` : '';
    return [`${topicPrefix}mixed`, ...curr.units.map((u) => `${topicPrefix}${u.id}`)];
  });
}

describe('R1 Independent Math-Oracle Answer-Key Audit', () => {
  it('audits all auto-discovered worksheet.ts builders across 5 deterministic seeds (answer keys + stepsSummary equations)', () => {
    const parsedRoutes = loadParsedStudioRoutes();
    const routeByUnitDir = new Map(parsedRoutes.map((r) => [r.unitDir, r]));
    const unmappedBuilders = WORKSHEET_BUILDERS.filter((b) => !routeByUnitDir.has(b.id)).map((b) => b.id);
    expect(unmappedBuilders, `Unmapped worksheet builders: [${unmappedBuilders.join(', ')}]`).toEqual([]);

    const builderPaths = WORKSHEET_BUILDERS.map((b) => routeByUnitDir.get(b.id)!.path);
    const studioRoutePaths = STUDIO_ROUTE_LIST.map((r) => r.path);
    const curriculumPaths = Object.values(CURRICULUM_BY_GRADE).flatMap((curr) =>
      curr.units.flatMap((u) => u.studios.map((s) => s.path))
    );

    assertExactSortedSetEquality(builderPaths, studioRoutePaths, 'WORKSHEET_BUILDERS vs STUDIO_ROUTE_LIST');
    assertExactSortedSetEquality(builderPaths, curriculumPaths, 'WORKSHEET_BUILDERS vs CURRICULUM_BY_GRADE');
    assertExactSortedSetEquality(studioRoutePaths, curriculumPaths, 'STUDIO_ROUTE_LIST vs CURRICULUM_BY_GRADE');

    const unmatched: string[] = [];
    const failures: string[] = [];

    for (const builder of WORKSHEET_BUILDERS) {
      for (const seed of WORKSHEET_SEEDS) {
        const spec = withSeededMathRandom(seed, () => builder.build());
        for (const prob of spec.problems) {
          const res = verifyWorksheetProblemWithOracle(builder.id, prob);
          if (!res.matched) {
            unmatched.push(`${builder.id} seed=${seed} #${prob.id}: ${res.reason}`);
          } else if (!res.ok) {
            failures.push(`${builder.id} seed=${seed} #${prob.id} ("${prob.prompt}") -> ${res.reason}`);
          }

          const eqCheck = verifyStepsSummaryEquations(prob.stepsSummary);
          if (!eqCheck.ok) {
            failures.push(
              `${builder.id} seed=${seed} #${prob.id} stepsSummary equation error: ${eqCheck.failures.join('; ')}`
            );
          }
        }
      }
    }

    expect(unmatched).toEqual([]);
    expect(failures).toEqual([]);
  });

  it('audits all registry-derived exitTicket topics across 20 seeds (text-self-contained questions)', () => {
    assertExactSortedSetEquality(
      EXIT_TICKET_TOPICS.map((t) => t.id),
      deriveExpectedExitTicketTopicIds(),
      'EXIT_TICKET_TOPICS vs CURRICULUM_BY_GRADE'
    );

    const unmatched: string[] = [];
    const failures: string[] = [];

    for (const topicMeta of EXIT_TICKET_TOPICS) {
      for (const seed of EXIT_TICKET_SEEDS) {
        const qs = generateExitTicket(topicMeta.id, 5, seed);
        expect(qs).toHaveLength(5);
        for (const q of qs) {
          const res = verifyTextPromptWithOracle(q.prompt, q.expectedDisplay);
          if (!res.matched) {
            unmatched.push(`${topicMeta.id} seed=${seed} (${q.standard}): ${res.reason}`);
          } else if (!res.ok) {
            failures.push(
              `${topicMeta.id} seed=${seed} (${q.standard}) "${q.prompt}" expectedDisplay="${q.expectedDisplay}" -> ${res.reason}`
            );
          }

          const selfCheck = q.checkAnswer(q.expectedDisplay);
          if (!selfCheck.ok) {
            failures.push(
              `${topicMeta.id} seed=${seed} checkAnswer(expectedDisplay="${q.expectedDisplay}") returned ok=false: ${selfCheck.feedback}`
            );
          }

          if (q.choices && (q.expectedDisplay === 'beside' || q.expectedDisplay === 'next to')) {
            const conflicting = q.expectedDisplay === 'beside' ? 'next to' : 'beside';
            if (q.choices.includes(conflicting)) {
              failures.push(
                `${topicMeta.id} seed=${seed} ambiguous side-position choices: expected "${q.expectedDisplay}" but choices also include "${conflicting}"`
              );
            }
          }
        }
      }
    }

    expect(unmatched).toEqual([]);
    expect(failures).toEqual([]);
  });

  it('audits reviewPacket across all 6 grades × 3 unit sets × 4 seeds × counts (4, 6, 8)', () => {
    const failures: string[] = [];

    for (const gradeEntry of GRADE_LIST) {
      for (const units of REVIEW_PACKET_UNIT_SETS) {
        for (const seed of REVIEW_PACKET_SEEDS) {
          for (const count of [4, 6, 8] as const) {
            const packet = generateReviewPacket({
              grade: gradeEntry.grade,
              units,
              count,
              seed,
            });
            for (const prob of packet.problems) {
              const res = verifyTextPromptWithOracle(prob.prompt, prob.expectedDisplay);
              if (!res.matched || !res.ok) {
                failures.push(
                  `reviewPacket g=${gradeEntry.grade} u=${units.join(',')} seed=${seed} n=${count} #${prob.number} ("${prob.prompt}"): ${res.reason}`
                );
              }
            }
          }
        }
      }
    }

    expect(failures).toEqual([]);
  });

  it('audits buildWordProblem across all 48+ kinds/sub-cases × 10 variations (scenario numbers, operationSummary, clueReason)', () => {
    const buildSpecsForVariation = (v: number): WordProblemSpec[] => {
      const a = 3 + (v % 4);
      const b = 4 + ((v * 3) % 5);
      const dividend = 240 + v * 37;
      const divisor = 12 + (v % 7);
      return [
        { kind: 'box-division', dividend: (12 + v) * divisor, divisor },
        { kind: 'box-division', dividend: dividend * divisor + 5, divisor },
        { kind: 'whole-multiply', a: 23 + v * 3, b: 14 + v },
        { kind: 'fractions-division', sub: 'fair-share', a, b: b + 1 },
        { kind: 'fractions-division', sub: 'whole-frac', w: a, n: 2, d: 3 + (v % 3) },
        { kind: 'fractions-ops', sub: 'area', aLabel: '2/3', bLabel: `${(v % 3) + 1}/4` },
        { kind: 'fractions-ops', sub: 'scaling', startValue: String(6 + v), factorLabel: '3/4' },
        { kind: 'fractions-ops', sub: 'unit-div', divKind: 'whole-by-unit', whole: a, unitDen: 4 },
        { kind: 'fractions-ops', sub: 'unit-div', divKind: 'unit-by-whole', whole: a, unitDen: 3 },
        { kind: 'powers-of-ten', sub: 'exponents', input: `${2 + v}.45`, op: v % 2 === 0 ? 'mul' : 'div', exp: (v % 3) + 1, powerSymbol: '10²' },
        { kind: 'powers-of-ten', sub: 'metric', value: `${3 + v}.5`, fromUnit: 'm', toUnit: 'cm', op: 'mul', exp: 2 },
        { kind: 'coordinate-plane', sub: 'plot', x: 2 + (v % 6), y: 3 + (v % 5) },
        { kind: 'coordinate-plane', sub: 'shapes', shapeName: 'rectangle', missingLabel: 'D' },
        { kind: 'coordinate-plane', sub: 'patterns', ruleLabel: 'Add 2, Add 4', ruleX: '+2', ruleY: '+4' },
        { kind: 'volume', l: 3 + (v % 4), w: 2 + (v % 3), h: 2 + (v % 3) },
        { kind: 'volume', l: 4, w: 3, h: 2, isComposite: true, secondLabel: '2 × 2 × 3' },
        { kind: 'decimals-add-sub', op: v % 2 === 0 ? 'add' : 'sub', a: `${12 + v}.5`, b: `${3 + (v % 4)}.28` },
        { kind: 'decimals-multiply', a: `2.${(v % 8) + 1}`, b: `1.${(v % 7) + 2}` },
        { kind: 'decimals-divide', dividend: '7.68', divisor: '4' },
        { kind: 'decimals-place-value', sub: 'shift', input: '4.67', factorLabel: '× 10', shift: 1 },
        { kind: 'decimals-place-value', sub: 'digit', number: '4.672', placeLabel: 'hundredths' },
        { kind: 'decimals-place-value', sub: 'compare', a: '3.4', b: '3.38' },
        { kind: 'decimals-place-value', sub: 'round', value: '4.672', targetLabel: 'tenths' },
        { kind: 'fractions-unlike', op: v % 2 === 0 ? 'add' : 'sub', aLabel: '3/4', bLabel: '1/3' },
        { kind: 'g3-equal-groups', groups: a, size: b },
        { kind: 'g3-scaled-graphs', title: 'Books', scale: 5, categoryLabel: 'Fiction', iconCount: a, unitWord: 'books' },
        { kind: 'g3-area-multiplication', sub: 'tiling', rows: a, cols: b },
        { kind: 'g3-area-multiplication', sub: 'distributive', rows: a, cols: 7, splitCol: 5 },
        { kind: 'g3-area-multiplication', sub: 'composite', outerRows: 7, outerCols: 8, cutRows: 2, cutCols: 3 },
        { kind: 'g3-add-sub-1000', sub: 'round', value: 342 + v * 17, nearest: 10 },
        { kind: 'g3-add-sub-1000', sub: 'add', a: 245 + v * 11, b: 178 + v * 9 },
        { kind: 'g3-add-sub-1000', sub: 'sub', a: 620 + v * 13, b: 245 + v * 7 },
        { kind: 'g3-multiplication-division', sub: 'share', total: 24, knownA: 4 },
        { kind: 'g3-multiplication-division', sub: 'unknown-factor', total: 36, knownA: 6, unknownRole: 'factorB' },
        { kind: 'g3-fractions-number-line', sub: 'number-line', num: 3, den: 4 },
        { kind: 'g3-fractions-number-line', sub: 'equivalence', numA: 1, denA: 2, denB: 6 },
        { kind: 'g3-fractions-number-line', sub: 'compare', aLabel: '2/3', bLabel: '2/6' },
        { kind: 'g3-measurement-time', sub: 'time', startLabel: '2:15', elapsedMinutes: 35 },
        { kind: 'g3-measurement-time', sub: 'ruler-plot', measureLabel: '2 1/4' },
        { kind: 'g3-measurement-time', sub: 'volume-mass', value: 350, unit: 'mL', secondValue: 200 },
        { kind: 'g3-shapes-perimeter', sub: 'classify', shapeName: 'Rhombus' },
        { kind: 'g3-shapes-perimeter', sub: 'perimeter', shapeName: 'rectangle', sidesLabel: '8, 5, 8, 5' },
        { kind: 'g3-shapes-perimeter', sub: 'missing-side', shapeName: 'triangle', knownPerimeter: 20, knownSidesLabel: '6, 8' },
        { kind: 'g3-shapes-perimeter', sub: 'area-perim', rectALabel: '3 × 8', rectBLabel: '4 × 6' },
        { kind: 'g4-factors-multiples', sub: 'factors', target: 24 },
        { kind: 'g4-factors-multiples', sub: 'prime', value: 17 },
        { kind: 'g4-factors-multiples', sub: 'multiples', a: 4, b: 6 },
        { kind: 'g4-fraction-equivalence', sub: 'equivalent', num: 2, den: 3, targetDen: 12 },
        { kind: 'g4-fraction-equivalence', sub: 'benchmarks', num: 5, den: 8 },
        { kind: 'g4-fraction-equivalence', sub: 'compare', aLabel: '3/4', bLabel: '5/8' },
        { kind: 'g4-fraction-operations', sub: 'add-sub', op: 'add', aLabel: '3/8', bLabel: '4/8' },
        { kind: 'g4-fraction-operations', sub: 'mixed', op: 'sub', aLabel: '3 1/4', bLabel: '1 3/4' },
        { kind: 'g4-fraction-operations', sub: 'whole-times', k: 3, fracLabel: '2/5' },
        { kind: 'g4-place-value-decimals', sub: 'place-value', value: 45210 + v * 100 },
        { kind: 'g4-place-value-decimals', sub: 'round-whole', value: 46720 + v * 15, roundTo: 1000 },
        { kind: 'g4-place-value-decimals', sub: 'decimals', tenthsOrA: '0.4', hundredthsOrB: '0.38', decKind: 'compare' },
        { kind: 'g4-comparison-measurement', sub: 'times-as-many', base: a, times: b, unknown: 'total' },
        { kind: 'g4-comparison-measurement', sub: 'conversion', major: a, fromUnit: 'km', toUnit: 'm' },
        { kind: 'g4-multi-digit-ops', sub: 'multiply', a: 24 + v, b: 36 },
        { kind: 'g4-multi-digit-ops', sub: 'divide', dividend: 847, divisor: 4 },
        { kind: 'g4-angles-shapes', sub: 'protractor', deg: 120 },
        { kind: 'g4-angles-shapes', sub: 'angle-sums', partA: 35, partB: 55, total: 90, unknown: 'partB' },
        { kind: 'g4-angles-shapes', sub: 'shapes-symmetry', shapeName: 'Rectangle' },
        { kind: 'g1-add-sub-data', sub: 'within-10', op: 'add', a: 4, b: 5 },
        { kind: 'g1-add-sub-data', sub: 'data', title: 'Pets', catA: 'Cats', countA: 6, catB: 'Dogs', countB: 4 },
        { kind: 'g1-story-problems', sub: 'bond', bondKind: 'put-together', a: 7, b: 5 },
        { kind: 'g1-story-problems', sub: 'balance', leftText: '7 + 5', rightText: '4 + ?' },
        { kind: 'g1-within-20', op: 'add', a: 8, b: 5 },
        { kind: 'g1-numbers-to-99', sub: 'tens-ones', a: 47 },
        { kind: 'g1-adding-within-100', sub: 'make-new-ten', a: 28, b: 7 },
        { kind: 'g1-length-measurement', sub: 'unit-cubes', lenA: 7, itemLabel: 'crayon' },
        { kind: 'g1-geometry-time', sub: 'time', label: '3:30', valueA: 3, valueB: 30 },
        { kind: 'g2-add-sub-data', sub: 'within-20', op: 'sub', a: 15, b: 8 },
        { kind: 'g2-add-sub-100', op: 'add', a: 37, b: 28 },
        { kind: 'g2-measuring-length', sub: 'measure', unit: 'cm', lenA: 12, itemLabel: 'pencil' },
        { kind: 'g2-number-line-ops', op: 'add', start: 28, change: 34 },
        { kind: 'g2-numbers-to-1000', sub: 'place-value', a: 342 },
        { kind: 'g2-geometry-time-money', sub: 'money', label: 'coins', valueA: 68 },
        { kind: 'g2-add-sub-1000-arrays', sub: 'arrays', a: 4, b: 5 },
        { kind: 'gk-counting-10', sub: 'count', count: 7 },
        { kind: 'gk-compare-numbers', sub: 'compare-groups', a: 6, b: 4 },
        { kind: 'gk-flat-shapes', sub: 'identify', shapeName: 'Hexagon', sides: 6 },
        { kind: 'gk-add-sub-stories', op: 'add', a: 4, b: 3 },
        { kind: 'gk-make-10', sub: 'make-10', whole: 10, partA: 6 },
        { kind: 'gk-teen-numbers', sub: 'compose', ones: 7 },
        { kind: 'gk-solid-shapes-measure', sub: 'solid-shape', labelA: 'Cube', countA: 6 },
      ];
    };

    const failures: string[] = [];

    for (let v = 0; v < 10; v++) {
      for (const spec of buildSpecsForVariation(v)) {
        const ctx = buildWordProblem(spec);
        for (const reqNum of ctx.requiredNumbers ?? []) {
          const normScenario = ctx.scenario.replace(/,/g, '');
          const normReq = reqNum.replace(/,/g, '');
          if (!ctx.scenario.includes(reqNum) && !normScenario.includes(normReq)) {
            failures.push(
              `wordProblem(${spec.kind}) v=${v}: requiredNumber "${reqNum}" missing from scenario "${ctx.scenario}"`
            );
          }
        }
        const eqCheck = verifyStepsSummaryEquations(ctx.clueReason);
        if (!eqCheck.ok) {
          failures.push(
            `wordProblem(${spec.kind}) v=${v}: false equation in clueReason: ${eqCheck.failures.join('; ')}`
          );
        }
      }
    }

    expect(failures).toEqual([]);
  });

  it('audits all curated Warm-Ups and seeded generated Warm-Ups across all curriculum grades and units', () => {
    const failures: string[] = [];

    const checkWarmUpPrompt = (p: WarmUpPrompt, sourceTag: string) => {
      if (p.visual) {
        if (p.visual.kind === 'array') {
          if (p.visual.rows <= 0 || p.visual.cols <= 0) {
            failures.push(`${sourceTag} ${p.id}: invalid array ${p.visual.rows}×${p.visual.cols}`);
          }
          if (p.visual.splitCol !== undefined && (p.visual.splitCol <= 0 || p.visual.splitCol >= p.visual.cols)) {
            failures.push(`${sourceTag} ${p.id}: invalid array splitCol=${p.visual.splitCol}`);
          }
        } else if (p.visual.kind === 'prism-dims') {
          if (p.visual.l <= 0 || p.visual.w <= 0 || p.visual.h <= 0) {
            failures.push(`${sourceTag} ${p.id}: invalid prism dims`);
          }
          const vol = p.visual.l * p.visual.w * p.visual.h;
          if (/^\d+\s+cubic\b/i.test(p.revealAnswer)) {
            const leadM = /^(\d+)/.exec(p.revealAnswer);
            if (leadM && Number.parseInt(leadM[1], 10) !== vol) {
              failures.push(
                `${sourceTag} ${p.id}: prism ${p.visual.l}×${p.visual.w}×${p.visual.h} volume=${vol} != revealAnswer "${p.revealAnswer}"`
              );
            }
          }
        } else if (p.visual.kind === 'fraction-bars') {
          for (const b of p.visual.bars) {
            if (b.den <= 0 || b.num < 0) {
              failures.push(`${sourceTag} ${p.id}: invalid fraction bar ${b.num}/${b.den}`);
            }
          }
        } else if (p.visual.kind === 'decimal-grid') {
          if (p.visual.shadedHundredths < 0 || p.visual.shadedHundredths > 100) {
            failures.push(`${sourceTag} ${p.id}: decimal-grid shadedHundredths=${p.visual.shadedHundredths} out of 0..100`);
          }
        } else if (p.visual.kind === 'number-line') {
          if (p.visual.min >= p.visual.max) {
            failures.push(`${sourceTag} ${p.id}: number-line min >= max`);
          }
          for (const mk of p.visual.markers) {
            if (mk.pos < p.visual.min || mk.pos > p.visual.max) {
              failures.push(`${sourceTag} ${p.id}: marker pos=${mk.pos} outside [${p.visual.min}, ${p.visual.max}]`);
            }
          }
        } else if (p.visual.kind === 'equation-card') {
          const isTrueFalseJudgment =
            /true or false/i.test(p.stimulus) || /^(?:True|False)\b/i.test(p.revealAnswer);
          if (isTrueFalseJudgment && p.visual.expression.includes('=')) {
            const sides = p.visual.expression.split('=').map((s) => evaluateArithmeticExpr(s.trim()));
            if (sides.length === 2 && sides[0] && sides[1]) {
              const actualTrue = ratEq(sides[0], sides[1]);
              const revealedTrue = /^True\b/i.test(p.revealAnswer.trim());
              if (actualTrue !== revealedTrue) {
                failures.push(
                  `${sourceTag} ${p.id} equation-card True/False mismatch: "${p.visual.expression}" is ${actualTrue} vs revealAnswer "${p.revealAnswer}"`
                );
              }
            }
          } else if (
            !p.visual.expression.includes('?') &&
            !p.visual.expression.includes('_') &&
            p.visual.expression.includes('=')
          ) {
            const eqCheck = verifyStepsSummaryEquations(p.visual.expression);
            if (!eqCheck.ok) {
              failures.push(`${sourceTag} ${p.id} equation-card: ${eqCheck.failures.join('; ')}`);
            }
          }
          if (p.routine === 'mental-math') {
            const eqM = /^([^=?]+)=\s*\?$/.exec(p.visual.expression.trim());
            if (eqM) {
              const lhsVal = evaluateArithmeticExpr(eqM[1]);
              if (lhsVal) {
                const leadAns = p.revealAnswer.split(/[;(]|\bor\b|,\s+(?=[A-Za-z])/i)[0].trim();
                const parsed = parseMathAnswer(leadAns);
                if (parsed.kind === 'rational' && !ratEq(parsed.value, lhsVal)) {
                  failures.push(
                    `${sourceTag} ${p.id}: equation-card "${p.visual.expression}"=${ratToCanonicalString(lhsVal)} != revealAnswer "${p.revealAnswer}"`
                  );
                }
              }
            }
          }
        }
      }

      for (const strat of p.revealStrategies) {
        if (p.routine === 'find-error' && /\b(?:instead of|wrong|mistake|wrote|claimed|incorrect)\b/i.test(strat)) {
          continue;
        }
        const eqCheck = verifyStepsSummaryEquations(strat);
        if (!eqCheck.ok) {
          failures.push(`${sourceTag} ${p.id} revealStrategy "${strat}": ${eqCheck.failures.join('; ')}`);
        }
      }

      if (p.routine !== 'find-error') {
        const ansEqCheck = verifyStepsSummaryEquations(p.revealAnswer);
        if (!ansEqCheck.ok) {
          failures.push(`${sourceTag} ${p.id} revealAnswer "${p.revealAnswer}": ${ansEqCheck.failures.join('; ')}`);
        }
      }

      if (p.routine === 'wodb' && p.wodbItems) {
        expect(p.wodbItems).toHaveLength(4);
        const displays = new Set(p.wodbItems.map((it) => it.display.trim()));
        const reasons = new Set(p.wodbItems.map((it) => it.whyUnique.trim()));
        if (displays.size !== 4) {
          failures.push(`${sourceTag} ${p.id}: duplicate WODB display`);
        }
        if (reasons.size !== 4) {
          failures.push(`${sourceTag} ${p.id}: duplicate WODB whyUnique`);
        }
        const evals = p.wodbItems.map((it) => evaluateArithmeticExpr(it.display));
        p.wodbItems.forEach((it, idx) => {
          const val = evals[idx];
          if (val && /Only (?:expression|card|one) (?:equal to|with value|whose (?:product|sum|value) is)\s+([\d.,/]+)/i.test(it.whyUnique)) {
            const matchCount = evals.filter((other) => other && ratEq(other, val)).length;
            if (matchCount > 1) {
              failures.push(
                `${sourceTag} ${p.id} WODB ${it.label}: claims unique value "${it.whyUnique}", but ${matchCount} items equal ${ratToCanonicalString(val)}`
              );
            }
          }
        });
      }
    };

    let curatedCount = 0;
    const curriculumGrades = Object.values(CURRICULUM_BY_GRADE);
    const totalCurriculumUnits = curriculumGrades.reduce((sum, curr) => sum + curr.units.length, 0);

    for (const curr of curriculumGrades) {
      const g = curr.grade as WarmUpGrade;
      for (const unitDef of curr.units) {
        const u = unitDef.unitNumber as WarmUpUnitNumber;
        for (const r of WARM_UP_ROUTINES) {
          const prompts = getWarmUpPrompts(g, u, r.id);
          expect(
            prompts.length,
            `Expected >= 2 curated warm-up prompts for grade=${g} unit=${u} routine=${r.id}`
          ).toBeGreaterThanOrEqual(2);
          curatedCount += prompts.length;
          for (const p of prompts) {
            checkWarmUpPrompt(p, 'curated');
          }
          for (const seed of WORKSHEET_SEEDS) {
            const batch = generateWarmUpBatch(g, u, r.id, seed);
            for (const p of batch) {
              checkWarmUpPrompt(p, `batch:${seed}`);
            }
          }
        }
      }
    }

    expect(curatedCount).toBeGreaterThanOrEqual(totalCurriculumUnits * WARM_UP_ROUTINES.length * 2);
    expect(failures).toEqual([]);
  });
});
