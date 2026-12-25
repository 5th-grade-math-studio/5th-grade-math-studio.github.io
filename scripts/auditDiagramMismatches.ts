import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { GradeId } from '../src/data/curriculum.ts';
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
  buildFreeSamplerHtml,
  buildFullBundleHtml,
  buildPreviewHtml,
  buildSku4CoverHtml,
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

  return buildReportFromSurfaces([
    { surface: 'unit-worksheet', ...unitRes },
    { surface: 'exit-ticket', ...exitRes },
    { surface: 'review-packet', ...reviewRes },
    { surface: 'word-problem-studio', ...wpRes },
    { surface: 'store-kit-pdf', ...storePdfRes },
    { surface: 'store-kit-anchor', ...storeAnchorRes },
    { surface: 'store-kit-manifest', ...storeManifestRes },
    { surface: 'server-pdf', ...serverPdfRes },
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
