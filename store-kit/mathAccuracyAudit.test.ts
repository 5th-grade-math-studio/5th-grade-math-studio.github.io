import { describe, expect, it } from 'vitest';
import {
  evaluateArithmeticExpr,
  ratEq,
  ratFromInt,
  verifyStepsSummaryEquations,
  verifyTextPromptWithOracle,
} from '../src/math/mathOracle.ts';
import { generateReviewPacket } from '../src/math/reviewPacket.ts';
import {
  buildCoverHtml,
  buildFreeSamplerHtml,
  buildFullBundleHtml,
  buildPinterestPinHtml,
  buildPreviewHtml,
  buildSku4CoverHtml,
  buildTptBannerHtml,
  type CoverVariant,
  type PinterestPinVariant,
} from './buildProducts.ts';
import { buildK5CurriculumManifest } from './exportK5Manifest.ts';
import { STRATEGY_ANCHOR_CHARTS } from './templates/anchorDiagrams.ts';

function decodeHtml(text: string): string {
  return text
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('>', '>')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&nbsp;', ' ')
    .trim();
}

function stripTags(html: string): string {
  return decodeHtml(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
}

interface ParsedProblemCard {
  number: number;
  unitLabel: string;
  standard: string;
  prompt: string;
}

interface ParsedAnswerKeyEntry {
  number: number;
  expectedDisplay: string;
  standard: string;
  prompt?: string;
}

function parseCardsFromHtml(html: string): ParsedProblemCard[] {
  const cards: ParsedProblemCard[] = [];
  const parts = html.split('<div class="problem-card">');
  for (let i = 1; i < parts.length; i += 1) {
    const chunk = parts[i].split('<div class="answer-line">')[0] ?? parts[i];
    const numM = /<span class="problem-num">(\d+)<\/span>/.exec(chunk);
    const unitM = /<span class="problem-num">\d+<\/span>\s*<span[^>]*>([\s\S]*?)<\/span>/.exec(chunk);
    const stdM = /<span class="pill pill-slate-soft">([\s\S]*?)<\/span>/.exec(chunk);
    const promptM = /<p class="problem-prompt">([\s\S]*?)<\/p>/.exec(chunk);
    if (!promptM) continue;
    cards.push({
      number: numM ? Number.parseInt(numM[1], 10) : i,
      unitLabel: stripTags(unitM?.[1] ?? ''),
      standard: stripTags(stdM?.[1] ?? ''),
      prompt: stripTags(promptM[1]),
    });
  }
  return cards;
}

function parseCompactSamplerKey(html: string): ParsedAnswerKeyEntry[] {
  const keySectionStart = html.indexOf('Compact Answer Key');
  if (keySectionStart === -1) return [];
  const section = html.slice(keySectionStart, keySectionStart + 2500);
  const entries: ParsedAnswerKeyEntry[] = [];
  const regex = /<div><strong>#(\d+):<\/strong>\s*([\s\S]*?)\s*<span[^>]*>\(([^)]+)\)<\/span><\/div>/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(section)) !== null) {
    entries.push({
      number: Number.parseInt(m[1], 10),
      expectedDisplay: stripTags(m[2]),
      standard: stripTags(m[3]),
    });
  }
  return entries;
}

function parseBundleKeyTables(html: string): ParsedAnswerKeyEntry[][] {
  const tables: ParsedAnswerKeyEntry[][] = [];
  const tableParts = html.split('<table class="key-table">');
  for (let i = 1; i < tableParts.length; i += 1) {
    const tbody = tableParts[i].split('</table>')[0] ?? '';
    const rows: ParsedAnswerKeyEntry[] = [];
    const rowParts = tbody.split('<tr>');
    for (let r = 1; r < rowParts.length; r += 1) {
      const rowHtml = rowParts[r].split('</tr>')[0] ?? '';
      if (!rowHtml.includes('<td')) continue;
      const tds = Array.from(rowHtml.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)).map((m) => m[1]);
      if (tds.length < 4) continue;
      const num = Number.parseInt(stripTags(tds[0]), 10);
      const stdM = /<span[^>]*>([\s\S]*?)<\/span>/.exec(tds[1]);
      const expected = stripTags(tds[2]);
      const promptM = /<em>([\s\S]*?)<\/em>/.exec(tds[3]);
      rows.push({
        number: num,
        expectedDisplay: expected,
        standard: stripTags(stdM?.[1] ?? ''),
        prompt: promptM ? stripTags(promptM[1]) : undefined,
      });
    }
    tables.push(rows);
  }
  return tables;
}

function checkCcssBoundsForQuestion(
  grade: 0 | 1 | 2 | 3 | 4 | 5,
  standard: string,
  prompt: string,
  expectedDisplay: string
): string[] {
  const violations: string[] = [];
  const expectedPrefix = grade === 0 ? 'K.' : `${grade}.`;
  if (!standard.startsWith(expectedPrefix)) {
    violations.push(`Standard "${standard}" does not match grade ${grade}`);
    return violations;
  }

  // Extract fractions a/b
  const fracs = Array.from(prompt.matchAll(/\b(\d+)\/(\d+)\b/g)).map((m) => ({
    num: Number.parseInt(m[1], 10),
    den: Number.parseInt(m[2], 10),
  }));

  if (grade === 0) {
    if (/\bK\.CC\.(?:B|C)/.test(standard)) {
      const nums = (prompt.match(/\b\d+\b/g) ?? []).map(Number);
      for (const n of nums) {
        if (n > 10 && !prompt.includes('10-frame') && !prompt.includes('0–10')) {
          violations.push(`${standard}: number ${n} > 10 in "${prompt}"`);
        }
      }
    }
    if (/\bK\.OA\.A\.5\b/.test(standard)) {
      const nums = (prompt.match(/\b\d+\b/g) ?? []).map(Number);
      for (const n of nums) {
        if (n > 5 && !prompt.includes('5-frame')) {
          violations.push(`${standard}: number ${n} > 5 in "${prompt}"`);
        }
      }
    }
    if (/\bK\.NBT\.A\.1\b/.test(standard)) {
      const expNum = Number.parseInt(expectedDisplay, 10);
      if (/What teen number is 10 \+/i.test(prompt) && (expNum < 11 || expNum > 19)) {
        violations.push(`${standard}: teen composition result ${expNum} outside 11..19`);
      } else if (/Break (\d+) into 10/i.test(prompt) && (expNum < 1 || expNum > 9)) {
        violations.push(`${standard}: teen decomposition ones part ${expNum} outside 1..9`);
      }
    }
  }

  if (grade === 1) {
    if (/\b1\.NBT\.C\.4\b/.test(standard)) {
      const sumM = /(\d+)\s*\+\s*(\d+)/.exec(prompt);
      if (sumM && Number.parseInt(sumM[1], 10) + Number.parseInt(sumM[2], 10) > 100) {
        violations.push(`${standard}: sum exceeds 100 in "${prompt}"`);
      }
    }
    if (/\b1\.MD\.B\.3\b/.test(standard)) {
      if (!/:(?:00|30)$/.test(expectedDisplay)) {
        violations.push(`${standard}: time "${expectedDisplay}" not on :00 or :30`);
      }
    }
    if (/\b1\.G\.A\.3\b/.test(standard)) {
      if (!['Halves', 'Fourths'].includes(expectedDisplay)) {
        violations.push(`${standard}: share "${expectedDisplay}" not Halves/Fourths`);
      }
    }
  }

  if (grade === 2) {
    if (/\b2\.MD\.C\.7\b/.test(standard)) {
      const tm = /^\d{1,2}:(\d{2})$/.exec(expectedDisplay);
      if (!tm || Number.parseInt(tm[1], 10) % 5 !== 0) {
        violations.push(`${standard}: time "${expectedDisplay}" not nearest 5 minutes`);
      }
    }
    if (/\b2\.G\.A\.3\b/.test(standard)) {
      if (!['Halves', 'Thirds', 'Fourths'].includes(expectedDisplay)) {
        violations.push(`${standard}: share "${expectedDisplay}" not Halves/Thirds/Fourths`);
      }
    }
    if (/\b2\.OA\.C\.4\b/.test(standard)) {
      const arrM = /(\d+)\s+rows\s+with\s+(\d+)\s+tiles/.exec(prompt);
      if (arrM && (Number(arrM[1]) > 5 || Number(arrM[2]) > 5)) {
        violations.push(`${standard}: array exceeds 5x5 in "${prompt}"`);
      }
    }
  }

  if (grade === 3) {
    if (/\b3\.NF\.A/.test(standard)) {
      const allowedDens = new Set([2, 3, 4, 6, 8]);
      for (const f of fracs) {
        if (!allowedDens.has(f.den) && !(f.den === 1 && standard.includes('3.NF.A.3'))) {
          violations.push(`${standard}: illegal Grade 3 denominator ${f.num}/${f.den} in "${prompt}"`);
        }
      }
    }
    if (/\b3\.MD\.B\.3\b/.test(standard)) {
      const scaleM = /Each symbol = (\d+)/i.exec(prompt);
      if (scaleM && ![2, 5, 10].includes(Number(scaleM[1]))) {
        violations.push(`${standard}: unexpected graph scale ${scaleM[1]}`);
      }
    }
  }

  if (grade === 4) {
    if (/\b4\.NF\.B\.3/.test(standard)) {
      if (fracs.length >= 2 && fracs[0].den !== fracs[1].den) {
        violations.push(`${standard}: unlike denominators in Grade 4 4.NF.B.3 "${prompt}"`);
      }
    }
    if (/\b4\.NF\.C/.test(standard)) {
      const decs = prompt.match(/\b\d+\.\d+\b/g) ?? [];
      for (const d of decs) {
        if (d.split('.')[1].length > 2) {
          violations.push(`${standard}: decimal "${d}" exceeds hundredths`);
        }
      }
    }
    if (/\b4\.NBT\.B\.6\b/.test(standard)) {
      const divM = /([\d,]+)\s*÷\s*(\d+)/.exec(prompt);
      if (divM && Number(divM[2]) > 9) {
        violations.push(`${standard}: divisor ${divM[2]} exceeds 1-digit in Grade 4`);
      }
    }
  }

  if (grade === 5) {
    if (/\b5\.NF\.B\.7\b/.test(standard)) {
      const divM = /(?:(\d+)\s*÷\s*(\d+\/\d+)|(\d+\/\d+)\s*÷\s*(\d+))/.exec(prompt);
      if (!divM) {
        violations.push(`${standard}: 5.NF.B.7 prompt does not match unit-fraction/whole division: "${prompt}"`);
      } else {
        const fracStr = divM[2] ?? divM[3];
        const [n, d] = fracStr.split('/').map(Number);
        if (n !== 1 || d < 2) {
          violations.push(`${standard}: non-unit fraction ${fracStr} in 5.NF.B.7 "${prompt}"`);
        }
      }
    }
    if (/\b5\.NBT\.B\.6\b/.test(standard)) {
      const divM = /([\d,]+)\s*÷\s*(\d+)/.exec(prompt);
      if (divM) {
        const dvd = Number(divM[1].replace(/,/g, ''));
        const dvs = Number(divM[2]);
        if (dvd > 9999 || dvs < 10 || dvs > 99) {
          violations.push(`${standard}: 5.NBT.B.6 bounds exceeded (${dvd} ÷ ${dvs})`);
        }
      }
    }
  }

  return violations;
}

describe('store-kit Independent Math-Oracle & CCSS Audit', () => {
  it('recomputes every .problem-card answer from prompt text in Free Sampler and verifies exact match with Compact Answer Key & CCSS bounds', () => {
    const html = buildFreeSamplerHtml();
    const cards = parseCardsFromHtml(html);
    const keyEntries = parseCompactSamplerKey(html);

    expect(cards).toHaveLength(4);
    expect(keyEntries).toHaveLength(4);

    for (let i = 0; i < cards.length; i += 1) {
      const card = cards[i];
      const key = keyEntries[i];
      expect(key.number).toBe(card.number);
      expect(key.standard).toBe(card.standard);

      const oracle = verifyTextPromptWithOracle(card.prompt, key.expectedDisplay);
      expect(oracle.matched, `FreeSampler #${card.number}: ${oracle.reason}`).toBe(true);
      expect(oracle.ok, `FreeSampler #${card.number}: ${oracle.reason}`).toBe(true);

      const ccss = checkCcssBoundsForQuestion(5, card.standard, card.prompt, key.expectedDisplay);
      expect(ccss).toEqual([]);
    }
  });

  it('recomputes every .problem-card answer from prompt text in Full Bundle and verifies exact match with all 3 Teacher Answer Keys & CCSS bounds', () => {
    const html = buildFullBundleHtml();
    const cards = parseCardsFromHtml(html);
    const keyTables = parseBundleKeyTables(html);

    expect(cards).toHaveLength(18);
    expect(keyTables).toHaveLength(3);
    const allKeyRows = keyTables.flat();
    expect(allKeyRows).toHaveLength(18);

    const grades: Array<3 | 4 | 5> = [
      ...Array.from({ length: 6 }, () => 3 as const),
      ...Array.from({ length: 6 }, () => 4 as const),
      ...Array.from({ length: 6 }, () => 5 as const),
    ];

    for (let i = 0; i < cards.length; i += 1) {
      const card = cards[i];
      const keyRow = allKeyRows[i];
      expect(keyRow.number).toBe(card.number);
      expect(keyRow.standard).toBe(card.standard);
      if (keyRow.prompt) {
        expect(keyRow.prompt).toBe(card.prompt);
      }

      const oracle = verifyTextPromptWithOracle(card.prompt, keyRow.expectedDisplay);
      expect(oracle.matched, `FullBundle #${i + 1}: ${oracle.reason}`).toBe(true);
      expect(oracle.ok, `FullBundle #${i + 1}: ${oracle.reason}`).toBe(true);

      const ccss = checkCcssBoundsForQuestion(grades[i], card.standard, card.prompt, keyRow.expectedDisplay);
      expect(ccss).toEqual([]);
    }
  });

  it('verifies every .problem-card in Watermarked Preview against mathOracle and Grade 5 CCSS bounds', () => {
    const html = buildPreviewHtml();
    const cards = parseCardsFromHtml(html);
    const expectedPacket = generateReviewPacket({
      grade: 5,
      units: ['unit-1', 'unit-2', 'unit-4', 'unit-6'],
      count: 6,
      seed: 202605,
    });

    expect(cards).toHaveLength(6);
    for (let i = 0; i < cards.length; i += 1) {
      const card = cards[i];
      const refProb = expectedPacket.problems[i];
      expect(card.prompt).toBe(refProb.prompt);

      const oracle = verifyTextPromptWithOracle(card.prompt, refProb.expectedDisplay);
      expect(oracle.matched, `Preview #${i + 1}: ${oracle.reason}`).toBe(true);
      expect(oracle.ok, `Preview #${i + 1}: ${oracle.reason}`).toBe(true);

      const ccss = checkCcssBoundsForQuestion(5, card.standard, card.prompt, refProb.expectedDisplay);
      expect(ccss).toEqual([]);
    }
  });

  it('verifies buildK5CurriculumManifest() across all 42 units (sampleProblems + sampleWarmUps + CCSS bounds)', () => {
    const manifest = buildK5CurriculumManifest();
    expect(manifest.totals.unitCount).toBe(42);

    const failures: string[] = [];

    for (const gradeEntry of manifest.grades) {
      for (const unit of gradeEntry.units) {
        for (const prob of unit.sampleProblems) {
          const oracle = verifyTextPromptWithOracle(prob.prompt, prob.expectedDisplay);
          if (!oracle.matched || !oracle.ok) {
            failures.push(`manifest g=${gradeEntry.grade} ${unit.id} ${prob.id}: ${oracle.reason}`);
          }
          const ccss = checkCcssBoundsForQuestion(
            gradeEntry.grade,
            prob.standard,
            prob.prompt,
            prob.expectedDisplay
          );
          for (const v of ccss) {
            failures.push(`manifest CCSS g=${gradeEntry.grade} ${unit.id} ${prob.id}: ${v}`);
          }
        }

        for (const wu of unit.sampleWarmUps) {
          for (const strat of wu.revealStrategies) {
            if (wu.routine === 'find-error' && /\b(?:instead of|wrong|mistake|wrote|claimed|incorrect)\b/i.test(strat)) {
              continue;
            }
            const eq = verifyStepsSummaryEquations(strat);
            if (!eq.ok) {
              failures.push(`manifest warmUp g=${gradeEntry.grade} ${unit.id} ${wu.routine}: ${eq.failures.join('; ')}`);
            }
          }
          if (wu.routine !== 'find-error') {
            const ansEq = verifyStepsSummaryEquations(wu.revealAnswer);
            if (!ansEq.ok) {
              failures.push(
                `manifest warmUp answer g=${gradeEntry.grade} ${unit.id} ${wu.routine}: ${ansEq.failures.join('; ')}`
              );
            }
          }
        }
      }
    }

    expect(failures).toEqual([]);
  });

  it('verifies all equations and diagrams in STRATEGY_ANCHOR_CHARTS, covers, SKU4 cover, TpT banner, and all 10 Pinterest pins', () => {
    const failures: string[] = [];

    const checkHtmlEquations = (label: string, html: string) => {
      const text = stripTags(html);
      const eqCheck = verifyStepsSummaryEquations(text);
      if (!eqCheck.ok) {
        failures.push(`${label}: ${eqCheck.failures.join('; ')}`);
      }
    };

    for (const chart of STRATEGY_ANCHOR_CHARTS) {
      checkHtmlEquations(`AnchorChart#${chart.chartNumber}(${chart.id}):heading`, chart.exampleHeading);
      checkHtmlEquations(`AnchorChart#${chart.chartNumber}(${chart.id}):svg`, chart.svgDiagram);
      chart.stepsEn.forEach((s, i) => checkHtmlEquations(`AnchorChart#${chart.chartNumber}:stepEn${i}`, s));
      chart.stepsEs.forEach((s, i) => checkHtmlEquations(`AnchorChart#${chart.chartNumber}:stepEs${i}`, s));
    }

    const coverVariants: CoverVariant[] = ['bundle', 'sampler', 'thumb-anchors', 'thumb-glossary'];
    for (const v of coverVariants) {
      checkHtmlEquations(`Cover(${v})`, buildCoverHtml(v));
    }

    const sku4Html = buildSku4CoverHtml();
    checkHtmlEquations('Sku4Cover', sku4Html);
    const sku4Val = evaluateArithmeticExpr('3 × 2/5');
    expect(sku4Val && ratEq(sku4Val, { num: 6n, den: 5n })).toBe(true);

    const bannerHtml = buildTptBannerHtml();
    checkHtmlEquations('TptBanner', bannerHtml);
    const bannerVal = evaluateArithmeticExpr('(4 × 5) + (4 × 1)');
    expect(bannerVal && ratEq(bannerVal, ratFromInt(24))).toBe(true);

    const pinVariants: PinterestPinVariant[] = [
      'box-division',
      'five-roles',
      'area-model',
      'bilingual-glossary',
      'unlike-fractions',
      'decimals-volume',
      'sku2-box-division-pack',
      'sku3-g3-fractions-line',
      'sku4-g4-multiply-fractions',
      'sku5-g5-geometry-coords',
    ];
    for (const pv of pinVariants) {
      checkHtmlEquations(`Pin(${pv})`, buildPinterestPinHtml(pv));
    }

    expect(failures).toEqual([]);
  });
});
