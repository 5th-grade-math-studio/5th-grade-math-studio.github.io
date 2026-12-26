import { describe, expect, it } from 'vitest';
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
import { MATH_GLOSSARY_ENTRIES } from '../src/data/mathGlossary.ts';
import { STRATEGY_ANCHOR_CHARTS } from './templates/anchorDiagrams.ts';
import { renderSpiralWorkspaceHtml } from './templates/spiralWorkspaces.ts';

interface ParsedCard {
  number: string;
  unitLabel: string;
  standard: string;
  prompt: string;
  workspaceHtml: string;
}

function decodeHtml(text: string): string {
  return text
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&nbsp;', ' ')
    .trim();
}

function stripTags(html: string): string {
  return decodeHtml(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
}

function parseProblemCards(html: string): ParsedCard[] {
  const cards: ParsedCard[] = [];
  const parts = html.split('<div class="problem-card">');
  for (let i = 1; i < parts.length; i++) {
    const chunk = parts[i].split('<div class="answer-line">')[0] ?? parts[i];
    const numM = chunk.match(/<span class="problem-num">(\d+)<\/span>/);
    const unitM = chunk.match(/<span class="problem-num">\d+<\/span>\s*<span[^>]*>([\s\S]*?)<\/span>/);
    const stdM = chunk.match(/<span class="pill pill-slate-soft">([\s\S]*?)<\/span>/);
    const promptM = chunk.match(/<p class="problem-prompt">([\s\S]*?)<\/p>/);
    if (!promptM) continue;

    const afterPrompt = chunk.slice((promptM.index ?? 0) + promptM[0].length);
    const wsStart = afterPrompt.indexOf('<div class="ws-wrap');
    const workspaceHtml = wsStart >= 0 ? afterPrompt.slice(wsStart) : afterPrompt;

    cards.push({
      number: numM?.[1] ?? String(i),
      unitLabel: stripTags(unitM?.[1] ?? 'Spiral Review'),
      standard: stripTags(stdM?.[1] ?? 'CCSS'),
      prompt: stripTags(promptM[1]),
      workspaceHtml,
    });
  }
  return cards;
}

function detectSpiralWorkspaceMismatches(prompt: string, wsHtml: string): string[] {
  const issues: string[] = [];

  if (wsHtml.includes('ws-fallback') || wsHtml.includes('class="work-box"')) {
    issues.push('blank-fallback: generic fallback workspace');
  }

  // Hardcoded Picture Graph check (Zoo / Museum / Farm / Park, Key = 2)
  if (wsHtml.includes('ws-pic-graph')) {
    const hasZooMuseum =
      /Zoo/i.test(prompt) &&
      /Museum/i.test(prompt) &&
      /Farm/i.test(prompt) &&
      /Park/i.test(prompt);
    const hasKey2 = /Each symbol\s*=\s*2\b/i.test(prompt);
    if (!hasZooMuseum || !hasKey2) {
      issues.push('hardcoded-template: ws-pic-graph hardcodes Zoo/Museum/Farm/Park and KEY=2');
    }
  }

  // Hardcoded Hundredths Compare check (0.4 and 0.38)
  if (wsHtml.includes('0.4 = ___ / 100') && wsHtml.includes('0.38 = ___ / 100')) {
    if (!/\b0\.4\b/.test(prompt) || !/\b0\.38\b/.test(prompt)) {
      issues.push('hardcoded-template: ws-hundredths-compare hardcodes 0.4 and 0.38');
    }
  }

  // Hardcoded Hundredths Add check (6/10 + 8/100)
  if (wsHtml.includes('ws-hundredths-add')) {
    const addM = prompt.match(/(\d+)\/10\s*\+\s*(\d+)\/100/i);
    if (addM && (addM[1] !== '6' || addM[2] !== '8')) {
      issues.push(`hardcoded-template: ws-hundredths-add hardcodes 6/10 + 8/100 instead of ${addM[1]}/10 + ${addM[2]}/100`);
    }
  }

  // Box division operand parity
  if (wsHtml.includes('box-div-frame')) {
    const divM = prompt.match(/Divide:\s*([\d,]+)\s*÷\s*(\d+)/i);
    const renderedDivisor = wsHtml.match(/<span class="box-div-div-num">(\d+)<\/span>/)?.[1];
    const renderedDigits = Array.from(
      wsHtml.matchAll(/<span class="box-div-digit">(\d+)<\/span>/g)
    ).map((m) => m[1]);
    if (divM) {
      const expDividend = divM[1].replaceAll(',', '');
      const expDivisor = divM[2];
      if (renderedDivisor !== expDivisor || renderedDigits.join('') !== expDividend) {
        issues.push(`value-mismatch: box-div-frame ${renderedDigits.join('')}÷${renderedDivisor} != ${expDividend}÷${expDivisor}`);
      }
    }
  }

  // Prism volume operand parity + anti-spoiler
  if (wsHtml.includes('vol-workspace')) {
    const prismM = prompt.match(/(\d+)\s+units\s+long,\s*(\d+)\s+units\s+wide,\s*and\s*(\d+)\s+units\s+tall/i);
    if (prismM) {
      const l = Number(prismM[1]);
      const w = Number(prismM[2]);
      const h = Number(prismM[3]);
      const vol = l * w * h;
      if (
        !wsHtml.includes(`l = ${l}`) ||
        !wsHtml.includes(`w = ${w}`) ||
        !wsHtml.includes(`h = ${h}`) ||
        !wsHtml.includes(`aria-label="Rectangular prism ${l} by ${w} by ${h}"`)
      ) {
        issues.push(`value-mismatch: vol-workspace dimensions do not match ${l}×${w}×${h}`);
      }
      if (new RegExp(`\\b${vol}\\b`).test(stripTags(wsHtml))) {
        issues.push(`answer-leak: vol-workspace leaks volume ${vol}`);
      }
    }
  }

  // Area model 2x2 operand parity + anti-spoiler
  if (wsHtml.includes('area-model-tbl')) {
    const mulM = prompt.match(/Multiply:\s*(\d+)\s*[×x]\s*(\d+)(?!\s*\/)/i);
    if (mulM) {
      const a = Number(mulM[1]);
      const b = Number(mulM[2]);
      const aTens = Math.floor(a / 10) * 10;
      const aOnes = a % 10;
      const bTens = Math.floor(b / 10) * 10;
      const bOnes = b % 10;
      const product = a * b;
      const wsText = stripTags(wsHtml);
      if (
        !wsHtml.includes(`for ${a} times ${b}`) ||
        !wsHtml.includes(`<th>${aTens}</th>`) ||
        !wsHtml.includes(`<th>${aOnes}</th>`) ||
        !wsHtml.includes(`<th>${bTens}</th>`) ||
        !wsHtml.includes(`<th>${bOnes}</th>`)
      ) {
        issues.push(`value-mismatch: area-model-tbl does not match ${a} × ${b}`);
      }
      if (wsText.includes(String(product)) || wsText.includes(product.toLocaleString('en-US'))) {
        issues.push(`answer-leak: area-model-tbl leaks product ${product}`);
      }
    }
  }

  // Skip-count strip parity + anti-spoiler
  if (wsHtml.includes('skip-strip')) {
    const lcmM = prompt.match(/\(LCM\)\s*of\s*(\d+)\s*and\s*(\d+)/i);
    if (lcmM) {
      const a = Number(lcmM[1]);
      const b = Number(lcmM[2]);
      const gcd = (x: number, y: number): number => (y === 0 ? x : gcd(y, x % y));
      const lcm = (a * b) / gcd(a, b);
      const emptyCells = (wsHtml.match(/<span class="skip-cell"><\/span>/g) ?? []).length;
      if (!wsHtml.includes(`×${a}:`) || !wsHtml.includes(`×${b}:`) || emptyCells !== 10) {
        issues.push(`value-mismatch: skip-strip does not match LCM(${a}, ${b})`);
      }
      if (lcm !== a && lcm !== b && new RegExp(`\\b${lcm}\\b`).test(stripTags(wsHtml))) {
        issues.push(`answer-leak: skip-strip leaks LCM ${lcm}`);
      }
    }
  }

  // Fraction number line parity + anti-spoiler
  if (wsHtml.includes('Draw jumps of 1/')) {
    const nlM = prompt.match(/(?:from|mark)\s*(\d+)\s*to\s*(\d+)[^.]*?\b(\d+)\s*equal\s*(?:parts|spaces)/i);
    if (nlM) {
      const min = Number(nlM[1]);
      const max = Number(nlM[2]);
      const denom = Number(nlM[3]);
      const expectedTicks = (max - min) * denom + 1;
      const tickCount = (wsHtml.match(/<line\b/g) ?? []).length - 1;
      if (!wsHtml.includes(`Draw jumps of 1/${denom} starting at 0`) || tickCount !== expectedTicks) {
        issues.push(`value-mismatch: number-line ticks (${tickCount}) != ${expectedTicks}`);
      }
      const jumpM = prompt.match(/(?:make|hop|take)\s*(\d+)\s*jumps?\s*of\s*1\/(\d+)/i);
      if (jumpM && (stripTags(wsHtml).includes(`${jumpM[1]}/${jumpM[2]}`) || wsHtml.includes('<circle'))) {
        issues.push(`answer-leak: number-line leaks ${jumpM[1]}/${jumpM[2]}`);
      }
    }
  }

  // L-shape cutout grid parity + anti-spoiler
  if (wsHtml.includes('ws-lshape')) {
    const lM = prompt.match(/(\d+)\s*[×x]\s*(\d+)\s+rectangle\s+with\s+a\s*(\d+)\s*[×x]\s*(\d+)\s+corner\s+cut\s+out/i);
    if (lM) {
      const outerW = Number(lM[1]);
      const outerH = Number(lM[2]);
      const cutW = Number(lM[3]);
      const cutH = Number(lM[4]);
      const totalArea = outerW * outerH - cutW * cutH;
      const cells = (wsHtml.match(/<rect x="[^"]+" y="[^"]+" width="[^"]+" height="[^"]+" fill="#(?:EEF2F6|FFE4E6)"/g) ?? []).length;
      const cutCells = (wsHtml.match(/fill="#FFE4E6"/g) ?? []).length;
      if (
        !wsHtml.includes(`${outerW} units`) ||
        !wsHtml.includes(`cut: ${cutW}×${cutH}`) ||
        cells !== outerW * outerH ||
        cutCells !== cutW * cutH
      ) {
        issues.push(`value-mismatch: ws-lshape grid does not match ${outerW}×${outerH} minus ${cutW}×${cutH}`);
      }
      if (new RegExp(`\\b${totalArea}\\b`).test(stripTags(wsHtml))) {
        issues.push(`answer-leak: ws-lshape leaks total area ${totalArea}`);
      }
    }
  }

  // Unknown factor tape diagram parity
  if (wsHtml.includes('ws-unknown-factor')) {
    const eqM = prompt.match(/(\d+|\?)\s*[×x*]\s*(\d+|\?)\s*=\s*(\d+)/i);
    const totalM = wsHtml.match(/Total = (\d+)/);
    if (eqM && totalM && totalM[1] !== eqM[3]) {
      issues.push(`value-mismatch: ws-unknown-factor Total=${totalM[1]} != ${eqM[3]}`);
    }
  }

  // Factor pairs grid parity
  if (wsHtml.includes('ws-factor-grid')) {
    const areaM = prompt.match(/area of\s*(\d+)/i);
    const renderedAreaM = wsHtml.match(/FACTOR PAIRS \((\d+)\)/);
    if (areaM && renderedAreaM && areaM[1] !== renderedAreaM[1]) {
      issues.push(`value-mismatch: ws-factor-grid area ${renderedAreaM[1]} != ${areaM[1]}`);
    }
  }

  return issues;
}

describe('store-kit diagram audit black-box tests', () => {
  it('parses all .problem-card entries across Free Sampler, Full Bundle, and Preview with zero prompt-to-diagram mismatches', () => {
    const docs = [
      { id: 'free-sampler', html: buildFreeSamplerHtml(), expectedCards: 4 },
      { id: 'full-bundle', html: buildFullBundleHtml(), expectedCards: 18 },
      { id: 'preview', html: buildPreviewHtml(), expectedCards: 6 },
    ] as const;

    for (const doc of docs) {
      const cards = parseProblemCards(doc.html);
      expect(cards).toHaveLength(doc.expectedCards);

      for (const card of cards) {
        const issues = detectSpiralWorkspaceMismatches(card.prompt, card.workspaceHtml);
        expect(issues, `${doc.id} card #${card.number} (${card.prompt})`).toEqual([]);
      }
    }
  });

  it('detects synthetic hardcoded spiralWorkspaces.ts mismatches and generic fallbacks', () => {
    // 1. Hardcoded Zoo/Museum/Farm/Park picture graph on an unrelated dataset prompt
    const picPrompt = 'Picture graph — Library Books (Each symbol = 5 books): Fiction: 3, Sci-Fi: 2.';
    const picWs = renderSpiralWorkspaceHtml('g3', 2, picPrompt);
    expect(detectSpiralWorkspaceMismatches(picPrompt, picWs)).toEqual([
      expect.stringContaining('hardcoded-template: ws-pic-graph'),
    ]);

    // 2. Hardcoded 0.4 vs 0.38 hundredths grid on different decimal operands
    const decCmpPrompt = 'Compare: 0.7 ___ 0.52';
    const decCmpWs = renderSpiralWorkspaceHtml('g4', 0, decCmpPrompt);
    expect(detectSpiralWorkspaceMismatches(decCmpPrompt, decCmpWs)).toEqual([
      expect.stringContaining('hardcoded-template: ws-hundredths-compare'),
    ]);

    // 3. Hardcoded 6/10 + 8/100 hundredths addition grid on different fraction operands
    const decAddPrompt = 'Add: 3/10 + 45/100 = ?';
    const decAddWs = renderSpiralWorkspaceHtml('g4', 4, decAddPrompt);
    expect(detectSpiralWorkspaceMismatches(decAddPrompt, decAddWs)).toEqual([
      expect.stringContaining('hardcoded-template: ws-hundredths-add'),
    ]);

    // 4. Unmatched prompt hitting generic ws-fallback
    const fallbackPrompt = 'Classify the angle as acute, right, or obtuse.';
    const fallbackWs = renderSpiralWorkspaceHtml('g4', 5, fallbackPrompt);
    expect(detectSpiralWorkspaceMismatches(fallbackPrompt, fallbackWs)).toEqual([
      expect.stringContaining('blank-fallback'),
    ]);
  });

  it('verifies all 5 STRATEGY_ANCHOR_CHARTS and buildSku4CoverHtml() match their equations and diagrams cleanly', () => {
    expect(STRATEGY_ANCHOR_CHARTS).toHaveLength(5);

    const chartChecks: Record<string, (svg: string) => void> = {
      'equal-groups-arrays': (svg) => {
        const rects = svg.match(/<rect x="(?:44|88|132|176|220|323)"/g) ?? [];
        expect(rects).toHaveLength(24);
        expect(svg).toContain('4 × 6 = ?');
        expect(svg).toContain('20 + 4 = 24');
      },
      'area-model-standard-algo': (svg) => {
        expect(svg).toContain('600');
        expect(svg).toContain('80');
        expect(svg).toContain('180');
        expect(svg).toContain('24');
        expect(svg).toContain('600 + 80 + 180 + 24 = 884');
      },
      'box-division-fractions': (svg) => {
        expect(svg).toContain('36');
        expect(svg).toContain('1/4');
        expect(svg).toContain('r = 1');
      },
      'fractions-equivalent-unlike': (svg) => {
        expect(svg).toContain('1/2 = 3/6');
        expect(svg).toContain('1/3 = 2/6');
        expect(svg).toContain('SUM: 5/6');
      },
      'decimal-place-value-volume': (svg) => {
        expect(svg).toContain('4.67 × 10');
        expect(svg).toContain('Base (3 × 2 = 6) × 4 layers = 24 cu units');
      },
    };

    for (const chart of STRATEGY_ANCHOR_CHARTS) {
      const check = chartChecks[chart.id];
      expect(check, `Missing anchor check for ${chart.id}`).toBeDefined();
      check(chart.svgDiagram);
    }

    const sku4Html = buildSku4CoverHtml();
    expect(sku4Html).toContain('3 × 2/5 = 6/5 = 1 1/5');
    expect(sku4Html).toContain('1 whole (5/5)');
    expect(sku4Html).toContain('6/5');
    expect(sku4Html).toContain('1 1/5');
  });

  it('verifies all 4 covers, TpT banner, and all 10 Pinterest pins match equations, diagrams, and stats', () => {
    const g3ToG5Glossary = MATH_GLOSSARY_ENTRIES.filter((entry) =>
      entry.unitRefs.some((ref) => ref.grade >= 3)
    );

    const coverVariants: CoverVariant[] = ['bundle', 'sampler', 'thumb-anchors', 'thumb-glossary'];
    for (const v of coverVariants) {
      const html = buildCoverHtml(v);
      if (v === 'bundle') {
        expect(html).toContain('<strong>28</strong><span>Print-Ready Pages</span>');
        expect(html).toContain('<strong>70</strong><span>Glossary Terms</span>');
        expect(html).toContain('<strong>27</strong><span>Free QR Studios</span>');
        expect(html).toContain('600 + 80 + 180 + 24 = 884');
      } else if (v === 'sampler') {
        expect(html).toContain('<strong>4</strong><span>Print-Ready Pages</span>');
        expect(html).toContain('<strong>$0</strong><span>Free Download</span>');
        expect(html).toContain('r = 1');
      } else if (v === 'thumb-anchors') {
        expect(html).toContain('4 × 6 = ?');
        expect(html).toContain('600 + 80 + 180 + 24 = 884');
        expect(html).toContain('SUM: 5/6');
      } else {
        expect(html).toContain('70 Terms');
        expect(html).toContain('<strong>21</strong><span>Unit Roadmaps</span>');
        for (const entry of g3ToG5Glossary.slice(0, 4)) {
          expect(html).toContain(entry.termEn);
        }
      }
    }

    const bannerHtml = buildTptBannerHtml();
    expect((bannerHtml.match(/class="tile"/g) ?? []).length).toBe(20);
    expect((bannerHtml.match(/class="tile tile-e"/g) ?? []).length).toBe(4);
    expect(bannerHtml).toContain('(4 × 5) + (4 × 1) = 24');

    const pinVariants: Array<[PinterestPinVariant, string[]]> = [
      ['box-division', ['145 ÷ 4 = 36 1/4', 'r = 1', '<strong>4</strong><span>Free PDF Pages</span>']],
      ['five-roles', ['1 · SLATE', '2 · AMBER', '3 · EMERALD', '4 · ROSE', '5 · INDIGO']],
      ['area-model', ['34 × 26 = 884', '600 + 80 + 180 + 24 = 884', '<strong>28</strong><span>Print Pages</span>']],
      ['bilingual-glossary', ['<strong>70</strong><span>EN/ES Cards</span>', g3ToG5Glossary[0].termEn]],
      ['unlike-fractions', ['1/2 + 1/3 = 5/6', 'SUM: 5/6', '<strong>$0</strong><span>Free Sampler</span>']],
      ['decimals-volume', ['4.67 × 10 = 46.7', 'Base (3 × 2 = 6) × 4 layers = 24 cu units']],
      ['sku2-box-division-pack', ['145 ÷ 4 = 36 1/4', '<strong>8</strong><span>Print Pages</span>', '<strong>$5</strong><span>Skill Pack</span>']],
      ['sku3-g3-fractions-line', ['>5/4</text>', '>1 1/4</text>', '<strong>16</strong><span>Task Cards</span>']],
      ['sku4-g4-multiply-fractions', ['3 × 2/5 = 6/5 = 1 1/5', '1 whole (5/5)', '<strong>4.NF.B.4</strong><span>CCSS Aligned</span>']],
      ['sku5-g5-geometry-coords', ['A (1, 2)', 'cx="122" cy="138"', 'B (3, 4)', 'cx="214" cy="82"', '<strong>5.G.A.2</strong><span>CCSS Aligned</span>']],
    ];
    for (const [variant, needles] of pinVariants) {
      const html = buildPinterestPinHtml(variant);
      for (const needle of needles) {
        expect(html, `Pin ${variant} missing ${needle}`).toContain(needle);
      }
    }
  });
});
