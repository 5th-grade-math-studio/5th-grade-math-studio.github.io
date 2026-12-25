import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { GradeId } from '../src/data/curriculum.ts';
import { MATH_GLOSSARY_ENTRIES } from '../src/data/mathGlossary.ts';
import type { ExitTicketTopic } from '../src/math/exitTicket.ts';
import {
  auditExitTickets,
  auditReviewPackets,
  auditUnitWorksheets,
  auditWordProblemStudio,
  buildPdfAuditRequests,
  buildReportFromSurfaces,
  evaluateQuestionDiagram,
  fnv1aHash,
  type DiagramAuditReport,
  type MismatchFinding,
} from '../src/math/diagramAudit/index.ts';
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
} from '../store-kit/buildProducts.ts';
import { buildK5CurriculumManifest } from '../store-kit/exportK5Manifest.ts';
import { STRATEGY_ANCHOR_CHARTS } from '../store-kit/templates/anchorDiagrams.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

function decodeHtmlEntities(text: string): string {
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
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
}

function makeStoreFinding(
  surface: 'store-kit-pdf' | 'store-kit-anchor',
  generator: string,
  grade: GradeId,
  unitOrTopic: string,
  standard: string,
  prompt: string,
  expectedDiagram: string,
  actualDiagram: string,
  actualVisualKind: string,
  category: MismatchFinding['category'],
  severity: MismatchFinding['severity'],
  reason: string,
  suspectedFiles: string[]
): MismatchFinding {
  const key = [surface, generator, grade, category, prompt, actualVisualKind, reason].join('|');
  return {
    id: fnv1aHash(key),
    surface,
    generator,
    grade,
    unitOrTopic,
    standard,
    prompt,
    expectedDiagram,
    actualDiagram,
    actualVisualKind,
    category,
    severity,
    reason,
    suspectedFiles,
  };
}

interface ParsedProblemCard {
  number: string;
  unitLabel: string;
  standard: string;
  prompt: string;
  workspaceHtml: string;
}

function parseProblemCardsFromHtml(html: string): ParsedProblemCard[] {
  const cards: ParsedProblemCard[] = [];
  const parts = html.split('<div class="problem-card">');
  for (let i = 1; i < parts.length; i++) {
    const chunk = parts[i].split('<div class="answer-line">')[0] ?? parts[i];
    const numM = chunk.match(/<span class="problem-num">(\d+)<\/span>/);
    const unitM = chunk.match(/<span class="problem-num">\d+<\/span>\s*<span[^>]*>([\s\S]*?)<\/span>/);
    const stdM = chunk.match(/<span class="pill pill-slate-soft">([\s\S]*?)<\/span>/);
    const promptM = chunk.match(/<p class="problem-prompt">([\s\S]*?)<\/p>/);
    if (!promptM) continue;

    const afterPrompt = chunk.slice((promptM.index ?? 0) + promptM[0].length);
    const choicesEndIdx = afterPrompt.indexOf('<div class="ws-wrap');
    const workspaceHtml = choicesEndIdx >= 0 ? afterPrompt.slice(choicesEndIdx) : afterPrompt;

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

function inferGradeFromStandardOrLabel(standard: string, unitLabel: string): GradeId {
  if (/^K\./.test(standard) || /Kindergarten/i.test(unitLabel)) return 0;
  if (/^1\./.test(standard) || /Grade 1/i.test(unitLabel)) return 1;
  if (/^2\./.test(standard) || /Grade 2/i.test(unitLabel)) return 2;
  if (/^3\./.test(standard) || /Grade 3/i.test(unitLabel)) return 3;
  if (/^4\./.test(standard) || /Grade 4/i.test(unitLabel)) return 4;
  return 5;
}

function auditStoreKitHtmlProducts(): { checkedItems: number; findings: MismatchFinding[] } {
  let checkedItems = 0;
  const findings: MismatchFinding[] = [];

  const products: Array<{ id: string; html: string }> = [
    { id: 'free-sampler', html: buildFreeSamplerHtml() },
    { id: 'full-bundle', html: buildFullBundleHtml() },
    { id: 'bundle-preview', html: buildPreviewHtml() },
  ];

  for (const prod of products) {
    const cards = parseProblemCardsFromHtml(prod.html);
    for (const card of cards) {
      checkedItems++;
      const grade = inferGradeFromStandardOrLabel(card.standard, card.unitLabel);
      const ws = card.workspaceHtml;
      const wsText = stripTags(ws);
      const prompt = card.prompt;

      if (ws.includes('ws-fallback') || ws.includes('class="work-box"')) {
        findings.push(
          makeStoreFinding(
            'store-kit-pdf',
            `store-kit:${prod.id}`,
            grade,
            card.unitLabel,
            card.standard,
            prompt,
            'Topic-matched structured spiral workspace matching prompt operands',
            wsText || 'ws-fallback',
            'ws-fallback',
            'blank-fallback',
            'critical',
            'Spiral workspace fell back to generic Structured Thinking Grid (ws-fallback).',
            ['store-kit/templates/spiralWorkspaces.ts', 'store-kit/buildProducts.ts']
          )
        );
        continue;
      }

      // Check hardcoded picture graph (Zoo / Museum / Farm / Park, KEY = 2)
      if (ws.includes('ws-pic-graph')) {
        const promptTitleM = prompt.match(/Picture graph\s*[—-]\s*([^(]+)\(([^)]+)\)/i);
        const hasZooMuseum = /Zoo/i.test(prompt) && /Museum/i.test(prompt) && /Farm/i.test(prompt) && /Park/i.test(prompt);
        const keyTwo = /Each symbol\s*=\s*2\b/i.test(prompt);
        if (!hasZooMuseum || !keyTwo) {
          findings.push(
            makeStoreFinding(
              'store-kit-pdf',
              `store-kit:${prod.id}`,
              grade,
              card.unitLabel,
              card.standard,
              prompt,
              `Scaled picture graph for "${promptTitleM?.[1]?.trim() ?? 'prompt dataset'}" with prompt scale & counts`,
              'Hardcoded Zoo/Museum/Farm/Park picture graph (Key: 1 circle = 2, Farm: ___, Park: ___)',
              'ws-pic-graph',
              'hardcoded-template',
              'critical',
              'renderPictureGraphWorkspace renders hardcoded Zoo/Museum/Farm/Park categories and KEY=2 instead of the prompt dataset.',
              ['store-kit/templates/spiralWorkspaces.ts']
            )
          );
        }
      }

      // Check hardcoded hundredths compare grid ("0.4 = ___ / 100" and "0.38 = ___ / 100")
      if (ws.includes('0.4 = ___ / 100') && ws.includes('0.38 = ___ / 100')) {
        if (!/\b0\.4\b/.test(prompt) || !/\b0\.38\b/.test(prompt)) {
          findings.push(
            makeStoreFinding(
              'store-kit-pdf',
              `store-kit:${prod.id}`,
              grade,
              card.unitLabel,
              card.standard,
              prompt,
              'Hundredths grids labeled with exact decimal values from the prompt',
              'Hardcoded hundredths grid labeled 0.4 and 0.38',
              'ws-hundredths-compare',
              'hardcoded-template',
              'critical',
              'renderHundredthsGridWorkspace("compare") hardcodes 0.4 and 0.38 instead of reading the decimals from the prompt.',
              ['store-kit/templates/spiralWorkspaces.ts']
            )
          );
        }
      }

      // Check hardcoded hundredths addition grid ("Shade 6/10 + 8/100")
      if (ws.includes('ws-hundredths-add')) {
        const addM = prompt.match(/(\d+)\/10\s*\+\s*(\d+)\/100/i);
        if (addM && (addM[1] !== '6' || addM[2] !== '8')) {
          findings.push(
            makeStoreFinding(
              'store-kit-pdf',
              `store-kit:${prod.id}`,
              grade,
              card.unitLabel,
              card.standard,
              prompt,
              `Hundredths addition grid labeled Shade ${addM[1]}/10 + ${addM[2]}/100`,
              'Hardcoded hundredths addition grid labeled Shade 6/10 + 8/100',
              'ws-hundredths-add',
              'hardcoded-template',
              'critical',
              `renderHundredthsGridWorkspace("add") hardcodes 6/10 + 8/100 while prompt asks for ${addM[1]}/10 + ${addM[2]}/100.`,
              ['store-kit/templates/spiralWorkspaces.ts']
            )
          );
        }
      }

      // Check unknown-factor workspace
      if (ws.includes('ws-unknown-factor')) {
        const totalM = ws.match(/Total = (\d+)/);
        const promptEq = prompt.match(/(\d+|\?)\s*[×x*]\s*(\d+|\?)\s*=\s*(\d+)/i);
        if (promptEq && totalM && totalM[1] !== promptEq[3]) {
          findings.push(
            makeStoreFinding(
              'store-kit-pdf',
              `store-kit:${prod.id}`,
              grade,
              card.unitLabel,
              card.standard,
              prompt,
              `Unknown factor tape diagram with Total = ${promptEq[3]}`,
              `Unknown factor tape diagram with Total = ${totalM[1]}`,
              'ws-unknown-factor',
              'value-mismatch',
              'critical',
              `Unknown-factor workspace shows Total = ${totalM[1]} instead of ${promptEq[3]}.`,
              ['store-kit/templates/spiralWorkspaces.ts']
            )
          );
        }
      }

      // Check box-division digits & divisor
      if (ws.includes('box-div-frame')) {
        const divM = prompt.match(/Divide:\s*([\d,]+)\s*÷\s*(\d+)/i);
        const renderedDivM = ws.match(/<span class="box-div-div-num">(\d+)<\/span>/);
        const renderedDigits = Array.from(ws.matchAll(/<span class="box-div-digit">(\d+)<\/span>/g)).map(
          (m) => m[1]
        );
        if (divM) {
          const expDividend = divM[1].replaceAll(',', '');
          const expDivisor = divM[2];
          if (renderedDivM?.[1] !== expDivisor || renderedDigits.join('') !== expDividend) {
            findings.push(
              makeStoreFinding(
                'store-kit-pdf',
                `store-kit:${prod.id}`,
                grade,
                card.unitLabel,
                card.standard,
                prompt,
                `Box division ${expDividend} ÷ ${expDivisor}`,
                `Box division ${renderedDigits.join('')} ÷ ${renderedDivM?.[1] ?? '?'}`,
                'box-div-frame',
                'value-mismatch',
                'critical',
                'Store-kit box division values do not match prompt.',
                ['store-kit/templates/spiralWorkspaces.ts']
              )
            );
          }
        }
      }

      // Check factor grid area
      if (ws.includes('ws-factor-grid')) {
        const areaM = prompt.match(/area of\s*(\d+)/i);
        const renderedAreaM = ws.match(/FACTOR PAIRS \((\d+)\)/);
        if (areaM && renderedAreaM && areaM[1] !== renderedAreaM[1]) {
          findings.push(
            makeStoreFinding(
              'store-kit-pdf',
              `store-kit:${prod.id}`,
              grade,
              card.unitLabel,
              card.standard,
              prompt,
              `Factor pairs grid for area ${areaM[1]}`,
              `Factor pairs grid for area ${renderedAreaM[1]}`,
              'ws-factor-grid',
              'value-mismatch',
              'critical',
              `Factor pairs workspace shows area ${renderedAreaM[1]} instead of ${areaM[1]}.`,
              ['store-kit/templates/spiralWorkspaces.ts']
            )
          );
        }
      }

      // Check prism volume workspace (vol-workspace)
      if (ws.includes('vol-workspace')) {
        const prismM = prompt.match(/(\d+)\s+units\s+long,\s*(\d+)\s+units\s+wide,\s*and\s*(\d+)\s+units\s+tall/i);
        if (prismM) {
          const l = Number(prismM[1]);
          const w = Number(prismM[2]);
          const h = Number(prismM[3]);
          const volume = l * w * h;
          const hasDims =
            ws.includes(`l = ${l}`) &&
            ws.includes(`w = ${w}`) &&
            ws.includes(`h = ${h}`) &&
            ws.includes(`aria-label="Rectangular prism ${l} by ${w} by ${h}"`);
          if (!hasDims) {
            findings.push(
              makeStoreFinding(
                'store-kit-pdf',
                `store-kit:${prod.id}`,
                grade,
                card.unitLabel,
                card.standard,
                prompt,
                `Rectangular prism workspace l=${l}, w=${w}, h=${h}`,
                wsText,
                'vol-workspace',
                'value-mismatch',
                'critical',
                `Volume workspace dimensions do not match ${l} × ${w} × ${h}.`,
                ['store-kit/templates/spiralWorkspaces.ts']
              )
            );
          }
          if (new RegExp(`\\b${volume}\\b`).test(wsText)) {
            findings.push(
              makeStoreFinding(
                'store-kit-pdf',
                `store-kit:${prod.id}`,
                grade,
                card.unitLabel,
                card.standard,
                prompt,
                `Non-spoiling volume workspace without answer ${volume}`,
                wsText,
                'vol-workspace',
                'answer-leak',
                'critical',
                `Volume workspace leaks answer ${volume} inside student workspace text.`,
                ['store-kit/templates/spiralWorkspaces.ts']
              )
            );
          }
        }
      }

      // Check 2x2 area model workspace (area-model-tbl)
      if (ws.includes('area-model-tbl')) {
        const mulM = prompt.match(/Multiply:\s*(\d+)\s*[×x]\s*(\d+)(?!\s*\/)/i);
        if (mulM) {
          const a = Number(mulM[1]);
          const b = Number(mulM[2]);
          const aTens = Math.floor(a / 10) * 10;
          const aOnes = a % 10;
          const bTens = Math.floor(b / 10) * 10;
          const bOnes = b % 10;
          const product = a * b;
          const productFormatted = product.toLocaleString('en-US');
          const hasHeaders =
            ws.includes(`aria-label="2 by 2 area model for ${a} times ${b}"`) &&
            ws.includes(`<th>${aTens}</th>`) &&
            ws.includes(`<th>${aOnes}</th>`) &&
            ws.includes(`<th>${bTens}</th>`) &&
            ws.includes(`<th>${bOnes}</th>`) &&
            ws.includes(`&nbsp;&nbsp;${a}`) &&
            ws.includes(`× ${b}`);
          if (!hasHeaders) {
            findings.push(
              makeStoreFinding(
                'store-kit-pdf',
                `store-kit:${prod.id}`,
                grade,
                card.unitLabel,
                card.standard,
                prompt,
                `2×2 area model for ${a} (${aTens}+${aOnes}) × ${b} (${bTens}+${bOnes})`,
                wsText,
                'area-model-tbl',
                'value-mismatch',
                'critical',
                `Area model table headers or standard algorithm factors do not match ${a} × ${b}.`,
                ['store-kit/templates/spiralWorkspaces.ts']
              )
            );
          }
          if (wsText.includes(String(product)) || wsText.includes(productFormatted)) {
            findings.push(
              makeStoreFinding(
                'store-kit-pdf',
                `store-kit:${prod.id}`,
                grade,
                card.unitLabel,
                card.standard,
                prompt,
                `Non-spoiling area model without product ${productFormatted}`,
                wsText,
                'area-model-tbl',
                'answer-leak',
                'critical',
                `Area model workspace leaks product ${productFormatted}.`,
                ['store-kit/templates/spiralWorkspaces.ts']
              )
            );
          }
        }
      }

      // Check skip-count multiples strip (skip-strip)
      if (ws.includes('skip-strip')) {
        const lcmM = prompt.match(/\(LCM\)\s*of\s*(\d+)\s*and\s*(\d+)/i);
        if (lcmM) {
          const a = Number(lcmM[1]);
          const b = Number(lcmM[2]);
          const gcd = (x: number, y: number): number => (y === 0 ? x : gcd(y, x % y));
          const lcm = (a * b) / gcd(a, b);
          const emptyCellCount = (ws.match(/<span class="skip-cell"><\/span>/g) ?? []).length;
          if (!ws.includes(`×${a}:`) || !ws.includes(`×${b}:`) || emptyCellCount !== 10) {
            findings.push(
              makeStoreFinding(
                'store-kit-pdf',
                `store-kit:${prod.id}`,
                grade,
                card.unitLabel,
                card.standard,
                prompt,
                `Skip-count strip for ×${a} and ×${b} with 10 blank cells`,
                wsText,
                'skip-strip',
                'value-mismatch',
                'critical',
                `Skip-count strip does not match LCM operands ${a} and ${b} or has wrong blank count (${emptyCellCount}).`,
                ['store-kit/templates/spiralWorkspaces.ts']
              )
            );
          }
          if (lcm !== a && lcm !== b && new RegExp(`\\b${lcm}\\b`).test(wsText)) {
            findings.push(
              makeStoreFinding(
                'store-kit-pdf',
                `store-kit:${prod.id}`,
                grade,
                card.unitLabel,
                card.standard,
                prompt,
                `Non-spoiling skip-count strip without LCM ${lcm}`,
                wsText,
                'skip-strip',
                'answer-leak',
                'critical',
                `Skip-count strip leaks LCM ${lcm}.`,
                ['store-kit/templates/spiralWorkspaces.ts']
              )
            );
          }
        }
      }

      // Check fraction number line workspace (Draw jumps of 1/${denom})
      if (ws.includes('Draw jumps of 1/')) {
        const nlM = prompt.match(/number line from\s*(\d+)\s*to\s*(\d+)\s*is split into\s*(\d+)\s*equal parts/i);
        if (nlM) {
          const min = Number(nlM[1]);
          const max = Number(nlM[2]);
          const denom = Number(nlM[3]);
          const expectedTicks = (max - min) * denom + 1;
          // Exclude the main axis line (1 line) -> remaining <line elements are ticks
          const lineCount = (ws.match(/<line\b/g) ?? []).length - 1;
          const wholeLabelsOk = Array.from({ length: max - min + 1 }, (_, i) => min + i).every((w) =>
            ws.includes(`>${w}</text>`)
          );
          if (!ws.includes(`Draw jumps of 1/${denom} starting at 0`) || lineCount !== expectedTicks || !wholeLabelsOk) {
            findings.push(
              makeStoreFinding(
                'store-kit-pdf',
                `store-kit:${prod.id}`,
                grade,
                card.unitLabel,
                card.standard,
                prompt,
                `Number line ${min}..${max} split into ${denom} equal parts (${expectedTicks} ticks)`,
                `ticks=${lineCount}, text=${wsText}`,
                'number-line',
                'value-mismatch',
                'critical',
                `Fraction number line ticks or labels do not match ${min}..${max} with denominator ${denom}.`,
                ['store-kit/templates/spiralWorkspaces.ts']
              )
            );
          }
          const jumpM = prompt.match(/make\s*(\d+)\s*jumps?\s*of\s*1\/(\d+)/i);
          if (jumpM) {
            const targetFrac = `${jumpM[1]}/${jumpM[2]}`;
            if (wsText.includes(targetFrac) || ws.includes('<circle')) {
              findings.push(
                makeStoreFinding(
                  'store-kit-pdf',
                  `store-kit:${prod.id}`,
                  grade,
                  card.unitLabel,
                  card.standard,
                  prompt,
                  `Non-spoiling number line without target fraction ${targetFrac}`,
                  wsText,
                  'number-line',
                  'answer-leak',
                  'critical',
                  `Fraction number line leaks target fraction ${targetFrac}.`,
                  ['store-kit/templates/spiralWorkspaces.ts']
                )
              );
            }
          }
        }
      }

      // Check L-shaped cutout workspace (ws-lshape)
      if (ws.includes('ws-lshape')) {
        const lM = prompt.match(/(\d+)\s*[×x]\s*(\d+)\s+rectangle\s+with\s+a\s*(\d+)\s*[×x]\s*(\d+)\s+corner\s+cut\s+out/i);
        if (lM) {
          const outerW = Number(lM[1]);
          const outerH = Number(lM[2]);
          const cutW = Number(lM[3]);
          const cutH = Number(lM[4]);
          const totalArea = outerW * outerH - cutW * cutH;
          const cellRectCount = (ws.match(/<rect x="[^"]+" y="[^"]+" width="[^"]+" height="[^"]+" fill="#(?:EEF2F6|FFE4E6)"/g) ?? []).length;
          const cutRectCount = (ws.match(/fill="#FFE4E6"/g) ?? []).length;
          const hasText =
            ws.includes(`${outerW} units`) &&
            ws.includes(`>${outerH}</text>`) &&
            ws.includes(`cut: ${cutW}×${cutH}`) &&
            ws.includes(`${outerW} × ${outerH} = ______`) &&
            ws.includes(`− (${cutW} × ${cutH}) = ______`);
          if (!hasText || cellRectCount !== outerW * outerH || cutRectCount !== cutW * cutH) {
            findings.push(
              makeStoreFinding(
                'store-kit-pdf',
                `store-kit:${prod.id}`,
                grade,
                card.unitLabel,
                card.standard,
                prompt,
                `L-shape ${outerW}×${outerH} minus ${cutW}×${cutH} (${outerW * outerH} cells, ${cutW * cutH} cut)`,
                `cells=${cellRectCount}, cut=${cutRectCount}, text=${wsText}`,
                'ws-lshape',
                'value-mismatch',
                'critical',
                'L-shape workspace grid cells or labels do not match prompt dimensions.',
                ['store-kit/templates/spiralWorkspaces.ts']
              )
            );
          }
          if (new RegExp(`\\b${totalArea}\\b`).test(wsText)) {
            findings.push(
              makeStoreFinding(
                'store-kit-pdf',
                `store-kit:${prod.id}`,
                grade,
                card.unitLabel,
                card.standard,
                prompt,
                `Non-spoiling L-shape workspace without answer ${totalArea}`,
                wsText,
                'ws-lshape',
                'answer-leak',
                'critical',
                `L-shape workspace leaks answer ${totalArea}.`,
                ['store-kit/templates/spiralWorkspaces.ts']
              )
            );
          }
        }
      }
    }
  }

  return { checkedItems, findings };
}

function auditStoreKitAnchorsAndSku4(): { checkedItems: number; findings: MismatchFinding[] } {
  let checkedItems = 0;
  const findings: MismatchFinding[] = [];

  for (const chart of STRATEGY_ANCHOR_CHARTS) {
    checkedItems++;
    const svg = chart.svgDiagram;
    const grade: GradeId = chart.chartNumber === 1 ? 3 : chart.chartNumber === 5 ? 5 : 4;

    if (chart.id === 'equal-groups-arrays') {
      const rectCount = (svg.match(/<rect x="(?:44|88|132|176|220|323)"/g) ?? []).length;
      if (rectCount !== 24 || !svg.includes('4 × 6 = ?') || !svg.includes('20 + 4 = 24')) {
        findings.push(
          makeStoreFinding(
            'store-kit-anchor',
            `anchor:${chart.id}`,
            grade,
            chart.titleEn,
            chart.standard,
            chart.exampleHeading,
            '4×6 array (24 tiles: 4×5 + 4×1)',
            `rectCount=${rectCount}`,
            'anchor-svg',
            'value-mismatch',
            'critical',
            'Anchor chart 1 tile count or equation text does not match 4 × 6 = 24.',
            ['store-kit/templates/anchorDiagrams.ts']
          )
        );
      }
    } else if (chart.id === 'area-model-standard-algo') {
      if (
        !svg.includes('600') ||
        !svg.includes('80') ||
        !svg.includes('180') ||
        !svg.includes('24') ||
        !svg.includes('600 + 80 + 180 + 24 = 884')
      ) {
        findings.push(
          makeStoreFinding(
            'store-kit-anchor',
            `anchor:${chart.id}`,
            grade,
            chart.titleEn,
            chart.standard,
            chart.exampleHeading,
            'Area model 34 × 26 = 884',
            'Missing expected partial products or sum',
            'anchor-svg',
            'value-mismatch',
            'critical',
            'Anchor chart 2 area model does not match 34 × 26 = 884.',
            ['store-kit/templates/anchorDiagrams.ts']
          )
        );
      }
    } else if (chart.id === 'box-division-fractions') {
      if (!svg.includes('36') || !svg.includes('1/4') || !svg.includes('r = 1')) {
        findings.push(
          makeStoreFinding(
            'store-kit-anchor',
            `anchor:${chart.id}`,
            grade,
            chart.titleEn,
            chart.standard,
            chart.exampleHeading,
            'Box division 145 ÷ 4 = 36 1/4',
            'Missing quotient or fractional remainder',
            'anchor-svg',
            'value-mismatch',
            'critical',
            'Anchor chart 3 box division does not match 145 ÷ 4 = 36 1/4.',
            ['store-kit/templates/anchorDiagrams.ts']
          )
        );
      }
    } else if (chart.id === 'fractions-equivalent-unlike') {
      if (!svg.includes('1/2 = 3/6') || !svg.includes('1/3 = 2/6') || !svg.includes('SUM: 5/6')) {
        findings.push(
          makeStoreFinding(
            'store-kit-anchor',
            `anchor:${chart.id}`,
            grade,
            chart.titleEn,
            chart.standard,
            chart.exampleHeading,
            'Unlike fractions 1/2 + 1/3 = 5/6',
            'Missing expected fraction strip labels',
            'anchor-svg',
            'value-mismatch',
            'critical',
            'Anchor chart 4 does not match 1/2 + 1/3 = 5/6.',
            ['store-kit/templates/anchorDiagrams.ts']
          )
        );
      }
    } else if (chart.id === 'decimal-place-value-volume') {
      if (!svg.includes('4.67 × 10') || !svg.includes('Base (3 × 2 = 6) × 4 layers = 24 cu units')) {
        findings.push(
          makeStoreFinding(
            'store-kit-anchor',
            `anchor:${chart.id}`,
            grade,
            chart.titleEn,
            chart.standard,
            chart.exampleHeading,
            '4.67 × 10 = 46.7 and 3×2×4 volume prism = 24',
            'Missing expected shift or volume text',
            'anchor-svg',
            'value-mismatch',
            'critical',
            'Anchor chart 5 does not match 4.67 × 10 or 3×2×4 volume.',
            ['store-kit/templates/anchorDiagrams.ts']
          )
        );
      }
    }
  }

  // SKU4 Cover HTML check
  checkedItems++;
  const sku4Html = buildSku4CoverHtml();
  if (
    !sku4Html.includes('3 × 2/5 = 6/5 = 1 1/5') ||
    !sku4Html.includes('6/5') ||
    !sku4Html.includes('1 1/5') ||
    !sku4Html.includes('1 whole (5/5)')
  ) {
    findings.push(
      makeStoreFinding(
        'store-kit-anchor',
        'store-kit:sku4-cover',
        4,
        'SKU4 Cover',
        '4.NF.B.4',
        'Multiply Fractions by Whole Numbers (3 × 2/5 = 6/5 = 1 1/5)',
        '3 repeated groups of 2/5 = 6/5 = 1 1/5',
        'SKU4 cover SVG mismatch',
        'sku4-cover-svg',
        'value-mismatch',
        'critical',
        'SKU4 cover SVG does not match 3 × 2/5 = 6/5 = 1 1/5.',
        ['store-kit/buildProducts.ts']
      )
    );
  }

  // Cover HTML checks (4 variants)
  const g3ToG5Glossary = MATH_GLOSSARY_ENTRIES.filter((entry) =>
    entry.unitRefs.some((ref) => ref.grade >= 3)
  );
  const coverChecks: Array<{
    variant: CoverVariant;
    grade: GradeId;
    standard: string;
    prompt: string;
    expected: string;
    check: (html: string) => boolean;
  }> = [
    {
      variant: 'bundle',
      grade: 5,
      standard: '3.OA–5.MD',
      prompt: 'Grades 3–5 Bilingual Math Companion Cover (28 Pages, 70 Terms, 27 Studios, 34×26=884)',
      expected: '28 pages, 70 terms, 27 studios, and 34 × 26 = 884 anchor diagram',
      check: (h) =>
        h.includes('<strong>28</strong><span>Print-Ready Pages</span>') &&
        h.includes('<strong>70</strong><span>Glossary Terms</span>') &&
        h.includes('<strong>27</strong><span>Free QR Studios</span>') &&
        h.includes('600 + 80 + 180 + 24 = 884'),
    },
    {
      variant: 'sampler',
      grade: 5,
      standard: '4.NBT.6 / 5.NF.3',
      prompt: 'Free Bilingual Math Sampler Cover (4 Pages, 27 Studios, 145÷4=36 1/4)',
      expected: '4 pages, 27 studios, $0, and 145 ÷ 4 = 36 1/4 anchor diagram',
      check: (h) =>
        h.includes('<strong>4</strong><span>Print-Ready Pages</span>') &&
        h.includes('<strong>27</strong><span>Free QR Studios</span>') &&
        h.includes('<strong>$0</strong><span>Free Download</span>') &&
        h.includes('36') &&
        h.includes('1/4') &&
        h.includes('r = 1'),
    },
    {
      variant: 'thumb-anchors',
      grade: 4,
      standard: '3.OA–5.MD',
      prompt: '5 Full-Page Bilingual Anchor Charts Thumbnail',
      expected: '4 embedded anchor diagrams (4×6=24, 34×26=884, 145÷4=36 1/4, 1/2+1/3=5/6) + Chart 5 mention',
      check: (h) =>
        h.includes('4 × 6 = ?') &&
        h.includes('600 + 80 + 180 + 24 = 884') &&
        h.includes('r = 1') &&
        h.includes('SUM: 5/6') &&
        h.includes('Decimal Place Value (×10 / ÷10) &amp; Volume Layers'),
    },
    {
      variant: 'thumb-glossary',
      grade: 5,
      standard: 'CCSS K–5',
      prompt: 'Bilingual Glossary, QR Roadmaps & Reviews Thumbnail (70 Terms, 21 Units, 3 Reviews)',
      expected: '70 Terms, 21 Unit Roadmaps, 3 Spiral Reviews, and first 4 G3–5 glossary entries',
      check: (h) =>
        h.includes('70 Terms') &&
        h.includes('<strong>21</strong><span>Unit Roadmaps</span>') &&
        h.includes('<strong>3</strong><span>Spiral Reviews + Keys</span>') &&
        g3ToG5Glossary.slice(0, 4).every((e) => h.includes(e.termEn) && h.includes(e.termEs)),
    },
  ];

  for (const cc of coverChecks) {
    checkedItems++;
    const html = buildCoverHtml(cc.variant);
    if (!cc.check(html)) {
      findings.push(
        makeStoreFinding(
          'store-kit-anchor',
          `store-kit:cover-${cc.variant}`,
          cc.grade,
          `Cover (${cc.variant})`,
          cc.standard,
          cc.prompt,
          cc.expected,
          'Cover HTML stats or embedded diagram mismatch',
          'cover-html',
          'value-mismatch',
          'critical',
          `Cover variant "${cc.variant}" failed equation/diagram/stat parity check.`,
          ['store-kit/buildProducts.ts']
        )
      );
    }
  }

  // TpT Banner HTML check
  checkedItems++;
  const bannerHtml = buildTptBannerHtml();
  const bannerAmberTiles = (bannerHtml.match(/class="tile"/g) ?? []).length;
  const bannerEmeraldTiles = (bannerHtml.match(/class="tile tile-e"/g) ?? []).length;
  const bannerHasRoles = ['Whole', 'Divisor', 'Answer', 'Product', 'Carry / r/d'].every((r) =>
    bannerHtml.includes(r)
  );
  if (
    bannerAmberTiles !== 20 ||
    bannerEmeraldTiles !== 4 ||
    !bannerHtml.includes('(4 × 5) + (4 × 1) = 24') ||
    !bannerHasRoles
  ) {
    findings.push(
      makeStoreFinding(
        'store-kit-anchor',
        'store-kit:tpt-banner',
        4,
        'TpT Store Banner',
        '3.OA.A.1',
        'TpT Banner 4×6 split array (4×5 + 4×1 = 24) and 5 role pills',
        '20 amber tiles + 4 emerald tiles, (4 × 5) + (4 × 1) = 24, 5 role chips',
        `amber=${bannerAmberTiles}, emerald=${bannerEmeraldTiles}`,
        'tpt-banner-html',
        'value-mismatch',
        'critical',
        'TpT banner array tile count, equation, or role pills do not match.',
        ['store-kit/buildProducts.ts']
      )
    );
  }

  // All 10 Pinterest Pin HTML variants (pin_01..pin_10)
  const pinChecks: Array<{
    variant: PinterestPinVariant;
    pinId: string;
    grade: GradeId;
    standard: string;
    prompt: string;
    expected: string;
    check: (html: string) => boolean;
  }> = [
    {
      variant: 'box-division',
      pinId: 'pin_01',
      grade: 5,
      standard: '4.NBT.6 / 5.NF.3',
      prompt: 'Pin 01 Box Division With Fractional Remainders (145 ÷ 4 = 36 1/4)',
      expected: '145 ÷ 4 = 36 1/4 diagram, r = 1, 4 Free PDF Pages, $0',
      check: (h) =>
        h.includes('145 ÷ 4 = 36 1/4') &&
        h.includes('r = 1') &&
        h.includes('<strong>4</strong><span>Free PDF Pages</span>') &&
        h.includes('<strong>$0</strong><span>Download Now</span>'),
    },
    {
      variant: 'five-roles',
      pinId: 'pin_02',
      grade: 4,
      standard: 'CCSS G3–5',
      prompt: 'Pin 02 5 Color-Coded Math Roles Poster',
      expected: 'All 5 role cards (Slate, Amber, Emerald, Rose, Indigo), 27 Free Studios, $0',
      check: (h) =>
        ['1 · SLATE', '2 · AMBER', '3 · EMERALD', '4 · ROSE', '5 · INDIGO'].every((b) => h.includes(b)) &&
        h.includes('<strong>27</strong><span>Free Studios</span>') &&
        h.includes('<strong>$0</strong><span>Free Poster</span>'),
    },
    {
      variant: 'area-model',
      pinId: 'pin_03',
      grade: 5,
      standard: '4.NBT.5 / 5.NBT.5',
      prompt: 'Pin 03 Area Model to Standard Algorithm (34 × 26 = 884)',
      expected: '34 × 26 = 884 diagram, 600+80+180+24=884, 28 Print Pages, 70 EN/ES Terms',
      check: (h) =>
        h.includes('34 × 26 = 884') &&
        h.includes('600 + 80 + 180 + 24 = 884') &&
        h.includes('<strong>28</strong><span>Print Pages</span>') &&
        h.includes('<strong>70</strong><span>EN/ES Terms</span>'),
    },
    {
      variant: 'bilingual-glossary',
      pinId: 'pin_04',
      grade: 4,
      standard: 'CCSS G3–5',
      prompt: 'Pin 04 70-Term Bilingual Math Glossary',
      expected: '70 EN/ES Cards, 21 Unit Roadmaps, 27 Free QR Studios, first 5 glossary terms',
      check: (h) =>
        h.includes('<strong>70</strong><span>EN/ES Cards</span>') &&
        h.includes('<strong>21</strong><span>Unit Roadmaps</span>') &&
        h.includes('<strong>27</strong><span>Free QR Studios</span>') &&
        g3ToG5Glossary.slice(0, 5).every((e) => h.includes(e.termEn) && h.includes(e.termEs)),
    },
    {
      variant: 'unlike-fractions',
      pinId: 'pin_05',
      grade: 5,
      standard: '3.NF.3 / 5.NF.1',
      prompt: 'Pin 05 Equivalent & Unlike Fractions Strip Model (1/2 + 1/3 = 5/6)',
      expected: '1/2 = 3/6, 1/3 = 2/6, SUM: 5/6, $0 Free Sampler',
      check: (h) =>
        h.includes('1/2 + 1/3 = 5/6') &&
        h.includes('1/2 = 3/6') &&
        h.includes('1/3 = 2/6') &&
        h.includes('SUM: 5/6') &&
        h.includes('<strong>$0</strong><span>Free Sampler</span>'),
    },
    {
      variant: 'decimals-volume',
      pinId: 'pin_06',
      grade: 5,
      standard: '5.NBT.A / 5.MD.C',
      prompt: 'Pin 06 Decimal Place Value (4.67 × 10 = 46.7) & Volume (3 × 2 × 4 = 24)',
      expected: '4.67 × 10 = 46.7, Base (3 × 2 = 6) × 4 layers = 24 cu units, 28 Print Pages',
      check: (h) =>
        h.includes('4.67 × 10 = 46.7') &&
        h.includes('Base (3 × 2 = 6) × 4 layers = 24 cu units') &&
        h.includes('<strong>28</strong><span>Print Pages</span>') &&
        h.includes('<strong>70</strong><span>EN/ES Terms</span>'),
    },
    {
      variant: 'sku2-box-division-pack',
      pinId: 'pin_07',
      grade: 5,
      standard: '5.NBT.B.6 / 5.NF.B.3',
      prompt: 'Pin 07 SKU2 Box Division & Remainders ($5, 8 Pages, 145 ÷ 4 = 36 1/4)',
      expected: '145 ÷ 4 = 36 1/4, r = 1, 8 Print Pages, 2 Worked Keys, $5',
      check: (h) =>
        h.includes('145 ÷ 4 = 36 1/4') &&
        h.includes('r = 1') &&
        h.includes('<strong>8</strong><span>Print Pages</span>') &&
        h.includes('<strong>2</strong><span>Worked Keys</span>') &&
        h.includes('<strong>$5</strong><span>Skill Pack</span>'),
    },
    {
      variant: 'sku3-g3-fractions-line',
      pinId: 'pin_08',
      grade: 3,
      standard: '3.NF.A.2',
      prompt: 'Pin 08 SKU3 Fractions on a Number Line (0 to 2 fourths, 5/4 = 1 1/4)',
      expected: '0/4..8/4 labels, 5 jump arcs, 5/4 = 1 1/4, 16 Task Cards, $3.50',
      check: (h) => {
        const arcCount = (h.match(/<path d="M \d+ 112 Q /g) ?? []).length;
        const labelsOk = ['0/4', '1/4', '2/4', '3/4', '4/4', '5/4', '6/4', '7/4', '8/4', '1 1/4'].every((l) =>
          h.includes(`>${l}</text>`)
        );
        return (
          arcCount === 5 &&
          labelsOk &&
          h.includes('<strong>16</strong><span>Task Cards</span>') &&
          h.includes('<strong>0–2</strong><span>Number Lines</span>') &&
          h.includes('<strong>$3.50</strong><span>Grab Now</span>')
        );
      },
    },
    {
      variant: 'sku4-g4-multiply-fractions',
      pinId: 'pin_09',
      grade: 4,
      standard: '4.NF.B.4',
      prompt: 'Pin 09 SKU4 Multiply Fractions by Whole Numbers (3 × 2/5 = 6/5 = 1 1/5)',
      expected: '3 × 2/5 = 6/5 = 1 1/5, 1 whole (5/5), 16 Task Cards, 4.NF.B.4, $3.50',
      check: (h) =>
        h.includes('3 × 2/5 = 6/5 = 1 1/5') &&
        h.includes('1 whole (5/5)') &&
        h.includes('<strong>16</strong><span>Task Cards</span>') &&
        h.includes('<strong>4.NF.B.4</strong><span>CCSS Aligned</span>') &&
        h.includes('<strong>$3.50</strong><span>Grab Now</span>'),
    },
    {
      variant: 'sku5-g5-geometry-coords',
      pinId: 'pin_10',
      grade: 5,
      standard: '5.G.A.2',
      prompt: 'Pin 10 SKU5 Geometry Coordinate Plane Cards (A(1, 2) and B(3, 4))',
      expected: 'A (1, 2) at (122,138), B (3, 4) at (214,82), Origin = (0, 0), 8 Task Cards, $3.50',
      check: (h) =>
        h.includes('A (1, 2)') &&
        h.includes('cx="122" cy="138"') &&
        h.includes('B (3, 4)') &&
        h.includes('cx="214" cy="82"') &&
        h.includes('Origin = (0, 0)') &&
        h.includes('<strong>8</strong><span>Task Cards</span>') &&
        h.includes('<strong>5.G.A.2</strong><span>CCSS Aligned</span>') &&
        h.includes('<strong>$3.50</strong><span>Grab Now</span>'),
    },
  ];

  for (const pc of pinChecks) {
    checkedItems++;
    const html = buildPinterestPinHtml(pc.variant);
    if (!pc.check(html)) {
      findings.push(
        makeStoreFinding(
          'store-kit-anchor',
          `store-kit:${pc.pinId}-${pc.variant}`,
          pc.grade,
          `Pinterest Pin (${pc.pinId})`,
          pc.standard,
          pc.prompt,
          pc.expected,
          'Pin HTML diagram, equation, or stat mismatch',
          'pinterest-pin-html',
          'value-mismatch',
          'critical',
          `Pinterest pin "${pc.pinId}" (${pc.variant}) failed equation/diagram/stat parity check.`,
          ['store-kit/buildProducts.ts']
        )
      );
    }
  }

  return { checkedItems, findings };
}

function auditStoreKitManifest(): { checkedItems: number; findings: MismatchFinding[] } {
  let checkedItems = 0;
  const findings: MismatchFinding[] = [];
  const manifest = buildK5CurriculumManifest();

  for (const gradeEntry of manifest.grades) {
    for (const unit of gradeEntry.units) {
      const topic = unit.exitTicketTopic as ExitTicketTopic;
      for (const prob of unit.sampleProblems) {
        checkedItems++;
        findings.push(
          ...evaluateQuestionDiagram({
            surface: 'store-kit-manifest',
            generator: `manifest:${topic}`,
            grade: gradeEntry.grade,
            unitOrTopic: `Unit ${unit.unitNumber}: ${unit.title}`,
            standard: prob.standard,
            prompt: prob.prompt,
            choices: prob.choices,
            expectedDisplay: prob.expectedDisplay,
            printVisual: prob.printVisual,
            pdfWorkspace: prob.pdfWorkspace,
            suspectedFiles: ['store-kit/exportK5Manifest.ts', 'src/math/printWorkspace/index.ts'],
          })
        );
      }
    }
  }

  return { checkedItems, findings };
}

function auditServerPdfRoundTrip(): { checkedItems: number; findings: MismatchFinding[] } {
  const requests = buildPdfAuditRequests();
  const tsxCli = path.join(REPO_ROOT, 'server', 'node_modules', 'tsx', 'dist', 'cli.mjs');
  const scriptPath = path.join(REPO_ROOT, 'server', 'scripts', 'auditPdfWorkspaces.ts');

  const stdout = execFileSync('node', [tsxCli, scriptPath], {
    cwd: REPO_ROOT,
    input: JSON.stringify({ requests }),
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  });

  const parsed = JSON.parse(stdout) as {
    checkedRequests: number;
    findings: MismatchFinding[];
  };

  return {
    checkedItems: parsed.checkedRequests,
    findings: parsed.findings,
  };
}

function auditRenderedJsxVisuals(): { checkedItems: number; findings: MismatchFinding[] } {
  const tsxCli = path.join(REPO_ROOT, 'server', 'node_modules', 'tsx', 'dist', 'cli.mjs');
  const scriptPath = path.join(REPO_ROOT, 'scripts', 'auditRenderedVisuals.tsx');

  const stdout = execFileSync('node', [tsxCli, scriptPath], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  });

  const parsed = JSON.parse(stdout) as {
    checkedItems?: number;
    findings?: MismatchFinding[];
  };

  if (typeof parsed.checkedItems !== 'number' || parsed.checkedItems <= 0 || !Array.isArray(parsed.findings)) {
    throw new Error(`Invalid output from scripts/auditRenderedVisuals.tsx: ${stdout.slice(0, 200)}`);
  }

  return {
    checkedItems: parsed.checkedItems,
    findings: parsed.findings,
  };
}

function formatGradeLabelShort(grade: GradeId): string {
  return grade === 0 ? 'Kindergarten' : `Grade ${grade}`;
}

function renderMarkdownReport(report: DiagramAuditReport): string {
  const lines: string[] = [];
  lines.push('# K–5 Question-to-Diagram Mismatch Audit Report');
  lines.push('');
  lines.push(`- **Schema Version:** ${report.schemaVersion}`);
  lines.push(`- **Total Items Checked:** ${report.totalChecked.toLocaleString('en-US')}`);
  lines.push(`- **Total Finding Instances (across seeds/surfaces):** ${report.totalFindings.toLocaleString('en-US')}`);
  lines.push(`- **Unique Prompt-Level Mismatches:** ${report.uniqueFindings.toLocaleString('en-US')}`);
  lines.push('');

  lines.push('## 1. Summary by Surface');
  lines.push('');
  lines.push('| Surface | Checked | Findings | Unique Prompts | Critical | Major | Categories |');
  lines.push('|---|---:|---:|---:|---:|---:|---|');
  for (const s of report.surfaceSummaries) {
    const cats = Object.entries(s.byCategory)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}: ${v}`)
      .join(', ');
    lines.push(
      `| \`${s.surface}\` | ${s.checkedItems} | ${s.findingCount} | ${s.uniquePromptFindings} | ${s.criticalCount} | ${s.majorCount} | ${cats || 'none'} |`
    );
  }
  lines.push('');

  // Group unique patterns by (surface, grade, unitOrTopic, category, actualVisualKind)
  interface PatternGroup {
    surface: string;
    grade: GradeId;
    generator: string;
    standard: string;
    category: string;
    severity: string;
    actualVisualKind: string;
    expectedDiagram: string;
    reason: string;
    suspectedFiles: string[];
    count: number;
    samplePrompt: string;
    sampleActual: string;
  }

  const groups = new Map<string, PatternGroup>();
  for (const f of report.findings) {
    const key = [
      f.surface,
      f.grade,
      f.generator.split(':')[0],
      f.standard,
      f.category,
      f.actualVisualKind,
      f.reason,
    ].join('|');
    const existing = groups.get(key);
    if (existing) {
      existing.count++;
    } else {
      groups.set(key, {
        surface: f.surface,
        grade: f.grade,
        generator: f.generator,
        standard: f.standard,
        category: f.category,
        severity: f.severity,
        actualVisualKind: f.actualVisualKind,
        expectedDiagram: f.expectedDiagram,
        reason: f.reason,
        suspectedFiles: f.suspectedFiles,
        count: 1,
        samplePrompt: f.prompt,
        sampleActual: f.actualDiagram,
      });
    }
  }

  const sortedGroups = Array.from(groups.values()).sort(
    (a, b) =>
      a.grade - b.grade ||
      a.surface.localeCompare(b.surface) ||
      a.generator.localeCompare(b.generator) ||
      a.category.localeCompare(b.category) ||
      a.samplePrompt.localeCompare(b.samplePrompt)
  );

  lines.push('## 2. Grouped Mismatch Inventory (by Grade & Surface)');
  lines.push('');
  let currentGrade = -1;
  for (const g of sortedGroups) {
    if (g.grade !== currentGrade) {
      currentGrade = g.grade;
      lines.push(`### ${formatGradeLabelShort(g.grade)}`);
      lines.push('');
    }
    lines.push(
      `- **[${g.severity.toUpperCase()}] \`${g.surface}\` · \`${g.generator}\` (${g.standard}) — \`${g.category}\` (${g.count}×)**`
    );
    lines.push(`  - **Sample Prompt:** ${g.samplePrompt}`);
    lines.push(`  - **Actual Diagram:** \`${g.sampleActual}\``);
    lines.push(`  - **Expected Diagram:** ${g.expectedDiagram}`);
    lines.push(`  - **Reason:** ${g.reason}`);
    lines.push(`  - **Suspected Files:** ${g.suspectedFiles.map((f) => `\`${f}\``).join(', ')}`);
  }
  lines.push('');

  return `${lines.join('\n')}\n`;
}

export function runFullDiagramAudit(): DiagramAuditReport {
  const unitRes = auditUnitWorksheets();
  const exitRes = auditExitTickets();
  const reviewRes = auditReviewPackets();
  const wpRes = auditWordProblemStudio();
  const storePdfRes = auditStoreKitHtmlProducts();
  const storeAnchorRes = auditStoreKitAnchorsAndSku4();
  const storeManifestRes = auditStoreKitManifest();
  const serverPdfRes = auditServerPdfRoundTrip();
  const renderedJsxRes = auditRenderedJsxVisuals();

  return buildReportFromSurfaces([
    { surface: 'unit-worksheet', ...unitRes },
    { surface: 'exit-ticket', ...exitRes },
    { surface: 'review-packet', ...reviewRes },
    { surface: 'word-problem-studio', ...wpRes },
    { surface: 'store-kit-pdf', ...storePdfRes },
    { surface: 'store-kit-anchor', ...storeAnchorRes },
    { surface: 'store-kit-manifest', ...storeManifestRes },
    { surface: 'server-pdf', ...serverPdfRes },
    { surface: 'rendered-jsx', ...renderedJsxRes },
  ]);
}

const isDirectRun =
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  const report = runFullDiagramAudit();
  const reportsDir = path.join(REPO_ROOT, 'reports');
  fs.mkdirSync(reportsDir, { recursive: true });

  const jsonPath = path.join(reportsDir, 'diagram-mismatch-report.json');
  const mdPath = path.join(reportsDir, 'diagram-mismatch-report.md');

  fs.writeFileSync(jsonPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  fs.writeFileSync(mdPath, renderMarkdownReport(report), 'utf8');

  console.log(`Diagram audit complete:`);
  console.log(`  Checked items: ${report.totalChecked}`);
  console.log(`  Total findings: ${report.totalFindings}`);
  console.log(`  Unique prompt findings: ${report.uniqueFindings}`);
  for (const s of report.surfaceSummaries) {
    console.log(
      `  - ${s.surface}: checked=${s.checkedItems}, findings=${s.findingCount}, unique=${s.uniquePromptFindings}`
    );
  }
  console.log(`Wrote ${jsonPath}`);
  console.log(`Wrote ${mdPath}`);
}
