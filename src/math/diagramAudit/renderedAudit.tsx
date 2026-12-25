import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { GRADE_LIST, type GradeId } from '../../data/curriculum.ts';
import { WarmUpVisualBoard } from '../../components/warmUp/WarmUpVisualBoard.tsx';
import { ProblemVisual, WorksheetPrintLayout } from '../../components/worksheet/WorksheetPrintLayout.tsx';
import { EXIT_TICKET_TOPICS, generateExitTicket, type ExitTicketTopic } from '../exitTicket.ts';
import { deriveTopicPrintVisual } from '../printWorkspace.ts';
import { generateReviewPacket } from '../reviewPacket.ts';
import {
  WARM_UP_ROUTINES,
  generateWarmUpBatch,
  getWarmUpPrompts,
  type WarmUpGrade,
  type WarmUpPrompt,
  type WarmUpUnitNumber,
} from '../warmUp.ts';
import { WORKSHEET_BUILDERS, withSeededMathRandom } from './auditor.ts';
import { fnv1aHash } from './rules.ts';
import type { MismatchFinding } from './types.ts';

function decodeHtml(html: string): string {
  return html
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#x27;', "'")
    .replaceAll('&#39;', "'")
    .replaceAll('&nbsp;', ' ');
}

function stripTags(html: string): string {
  return decodeHtml(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function normWs(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function makeRenderFinding(
  surface: MismatchFinding['surface'],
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
  suspectedFiles: string[],
  seed?: number
): MismatchFinding {
  const key = ['rendered-jsx', surface, generator, grade, category, prompt, actualVisualKind, reason].join('|');
  return {
    id: fnv1aHash(key),
    surface,
    generator,
    grade,
    unitOrTopic,
    standard,
    ...(seed !== undefined ? { seed } : {}),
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

export function checkRenderedProblemVisual(
  args: {
    surface: MismatchFinding['surface'];
    generator: string;
    grade: GradeId;
    unitOrTopic: string;
    standard: string;
    seed?: number;
    prompt: string;
    expectedDisplay: string;
    choices?: readonly string[];
    visual: Parameters<typeof ProblemVisual>[0]['visual'];
    suspectedFiles: string[];
  },
  findings: MismatchFinding[]
): void {
  const { visual, prompt, expectedDisplay, choices, surface, generator, grade, unitOrTopic, standard, seed, suspectedFiles } = args;
  const visualHtml = renderToStaticMarkup(createElement(ProblemVisual, { visual }));
  const text = stripTags(visualHtml);

  const push = (
    category: MismatchFinding['category'],
    severity: MismatchFinding['severity'],
    expectedDiagram: string,
    actualDiagram: string,
    reason: string
  ) => {
    findings.push(
      makeRenderFinding(
        surface,
        generator,
        grade,
        unitOrTopic,
        standard,
        prompt,
        expectedDiagram,
        actualDiagram,
        visual.kind,
        category,
        severity,
        reason,
        suspectedFiles,
        seed
      )
    );
  };

  if (/\bstyle\s*=/i.test(visualHtml)) {
    push('wrong-model', 'critical', 'Zero inline style attributes', 'inline-style attribute found', 'ProblemVisual emitted inline style attribute.');
  }

  if (/\bNaN\b|\bundefined\b|\[object Object\]/.test(text)) {
    push('value-mismatch', 'critical', 'Clean rendered text without NaN/undefined', text.slice(0, 120), 'ProblemVisual rendered NaN/undefined/[object Object].');
  }

  if (!(visual.kind === 'volume' && visual.cubes.length === 0) && visualHtml.trim().length === 0) {
    push('blank-fallback', 'critical', 'Non-empty ProblemVisual markup', 'empty markup', 'ProblemVisual rendered empty markup.');
    return;
  }

  const promptLower = prompt.toLowerCase();
  const ansLower = expectedDisplay.toLowerCase();
  const promptContainsAnswer = ansLower.length > 0 && promptLower.includes(ansLower);
  const choicesContainAnswer = Boolean(choices && choices.includes(expectedDisplay));

  // Anti-spoiler checks on rendered HTML
  if (!promptContainsAnswer) {
    if (visual.kind === 'ten-frame' && !visualHtml.includes('Total: ?')) {
      push('answer-leak', 'critical', 'Total: ? badge', text.slice(0, 100), 'Rendered ten-frame did not show Total: ?.');
    } else if (visual.kind === 'base-ten-chart' && !visualHtml.includes('Total: ?')) {
      push('answer-leak', 'critical', 'Total: ? badge', text.slice(0, 100), 'Rendered base-ten-chart did not show Total: ?.');
    } else if (visual.kind === 'coin-tray' && !visualHtml.includes('Total: ?¢')) {
      push('answer-leak', 'critical', 'Total: ?¢ badge', text.slice(0, 100), 'Rendered coin-tray did not show Total: ?¢.');
    } else if (visual.kind === 'clock-face' && !visualHtml.includes('?:??')) {
      push('answer-leak', 'critical', '?:?? readout', text.slice(0, 100), 'Rendered clock-face did not show ?:??.');
    } else if (visual.kind === 'open-number-line') {
      const landingMatch = visualHtml.match(/Landing:\s*(-?\d+)/);
      if (landingMatch && (!prompt.includes(landingMatch[1]) || landingMatch[1] === expectedDisplay)) {
        push('answer-leak', 'critical', 'Blank Landing line', landingMatch[0], `Rendered open-number-line leaked ${landingMatch[0]}.`);
      }
    } else if (visual.kind === 'ruler-measure' && /Length:\s*\d+\s*(?:in|cm)/.test(visualHtml)) {
      push('answer-leak', 'critical', 'Length: ? placeholder', text.slice(0, 100), 'Rendered ruler-measure leaked numeric length.');
    } else if (
      visual.kind === 'g3-fractions-number-line' &&
      visual.variant === 'number-line' &&
      !choicesContainAnswer &&
      !visualHtml.includes('>?<')
    ) {
      push('answer-leak', 'critical', 'Fraction point badge ?', text.slice(0, 100), 'Rendered fraction number line leaked point label.');
    } else if (
      visual.kind === 'g4-angles-shapes' &&
      visual.variant === 'angle-sum' &&
      visual.totalAngle === undefined &&
      !visualHtml.includes('Total: ?°')
    ) {
      push('answer-leak', 'critical', 'Total: ?°', text.slice(0, 100), 'Rendered angle-sum leaked total angle.');
    } else if (visual.kind === 'whole-multiply') {
      const cleanAns = expectedDisplay.replace(/,/g, '');
      if (cleanAns.length > 0 && !prompt.replace(/,/g, '').includes(cleanAns) && text.includes(cleanAns)) {
        push('answer-leak', 'critical', 'Blank product cells', text.slice(0, 100), `Rendered whole-multiply leaked ${expectedDisplay}.`);
      }
    }
  }

  // Operand preservation checks
  if (visual.kind === 'box-division') {
    if (!text.includes(String(visual.divisor))) {
      push('missing-operand', 'critical', `Divisor ${visual.divisor}`, text.slice(0, 100), `Rendered box-division omitted divisor ${visual.divisor}.`);
    }
  } else if (visual.kind === 'g3-scaled-graphs') {
    if (!text.includes(`= ${visual.scale}`)) {
      push('missing-operand', 'critical', `Scale = ${visual.scale}`, text.slice(0, 100), `Rendered scaled-graph omitted scale ${visual.scale}.`);
    }
    for (const c of visual.categories) {
      if (!text.includes(c.label)) {
        push('missing-operand', 'major', `Category ${c.label}`, text.slice(0, 100), `Rendered scaled-graph omitted category ${c.label}.`);
      }
    }
  } else if (visual.kind === 'g3-equal-groups' && visual.variant === 'array') {
    if (!text.includes(String(visual.groups)) || !text.includes(String(visual.size))) {
      push('missing-operand', 'major', `${visual.groups} × ${visual.size}`, text.slice(0, 100), 'Rendered array omitted row/col label.');
    }
  } else if (visual.kind === 'g3-area-multiplication') {
    if (visual.variant === 'tile-count' && (!text.includes(String(visual.rows)) || !text.includes(String(visual.cols)))) {
      push('missing-operand', 'major', `${visual.rows} × ${visual.cols}`, text.slice(0, 100), 'Rendered tile-count omitted dimension labels.');
    }
  } else if (visual.kind === 'g4-angles-shapes' && visual.variant === 'angle-sum') {
    if (!text.includes(`${visual.angleA}°`)) {
      push('missing-operand', 'major', `${visual.angleA}°`, text.slice(0, 100), `Rendered angle-sum omitted ${visual.angleA}°.`);
    }
  } else if (visual.kind === 'k2-compare' && visual.variant === 'balance-eq') {
    if (visual.labelA && !text.includes(visual.labelA)) {
      push('missing-operand', 'major', visual.labelA, text.slice(0, 100), `Rendered balance-eq omitted "${visual.labelA}".`);
    }
    if (visual.labelB && !text.includes(visual.labelB)) {
      push('missing-operand', 'major', visual.labelB, text.slice(0, 100), `Rendered balance-eq omitted "${visual.labelB}".`);
    }
  } else if (visual.kind === 'coordinate-plane' && (visual.variant === 'read' || visual.variant === 'missing-vertex')) {
    for (const pt of visual.points) {
      if (pt.label && !text.includes(pt.label)) {
        push('missing-operand', 'major', `Point ${pt.label}`, text.slice(0, 100), `Rendered coordinate-plane omitted point label ${pt.label}.`);
      }
    }
  }
}

function checkWarmUpPromptRender(prompt: WarmUpPrompt, sourceTag: string, findings: MismatchFinding[]): void {
  const grade = prompt.grade as GradeId;
  const suspectedFiles = ['src/components/warmUp/WarmUpVisualBoard.tsx', 'src/math/warmUp.ts'];

  const push = (
    category: MismatchFinding['category'],
    severity: MismatchFinding['severity'],
    expectedDiagram: string,
    actualDiagram: string,
    reason: string
  ) => {
    findings.push(
      makeRenderFinding(
        'unit-worksheet',
        `warm-up:${sourceTag}:${prompt.id}`,
        grade,
        `Unit ${prompt.unitNumber}: ${prompt.unitTitle}`,
        prompt.standard,
        prompt.headline,
        expectedDiagram,
        actualDiagram,
        prompt.wodbItems ? 'wodb' : prompt.visual?.kind ?? 'none',
        category,
        severity,
        reason,
        suspectedFiles
      )
    );
  };

  for (const revealed of [false, true] as const) {
    const html = renderToStaticMarkup(
      createElement(WarmUpVisualBoard, {
        visual: prompt.visual,
        wodbItems: prompt.wodbItems,
        revealed,
      })
    );
    const text = stripTags(html);

    if (/\bstyle\s*=/i.test(html)) {
      push('wrong-model', 'critical', 'Zero inline style attributes', 'inline-style attribute found', `WarmUpVisualBoard(revealed=${revealed}) emitted inline style.`);
    }
    if (/\bNaN\b|\bundefined\b|\[object Object\]/.test(text)) {
      push('value-mismatch', 'critical', 'Clean text without NaN/undefined', text.slice(0, 100), `WarmUpVisualBoard(revealed=${revealed}) rendered NaN/undefined.`);
    }
    if ((prompt.wodbItems || prompt.visual) && html.trim().length === 0) {
      push('blank-fallback', 'critical', 'Non-empty WarmUpVisualBoard', 'empty markup', `WarmUpVisualBoard(revealed=${revealed}) rendered empty.`);
      continue;
    }

    if (prompt.wodbItems) {
      for (const item of prompt.wodbItems) {
        if (!text.includes(item.label) || !text.includes(normWs(item.display))) {
          push('missing-operand', 'critical', `WODB ${item.label}: ${item.display}`, text.slice(0, 100), `WODB omitted ${item.label} or ${item.display}.`);
        }
        const revealHeader = `Why ${item.label} is unique:`;
        if (!revealed && html.includes(revealHeader)) {
          push('answer-leak', 'critical', 'whyUnique hidden before reveal', revealHeader, `WODB leaked ${revealHeader} when revealed=false.`);
        }
        if (revealed && !html.includes(revealHeader)) {
          push('missing-diagram', 'major', revealHeader, text.slice(0, 100), `WODB omitted ${revealHeader} when revealed=true.`);
        }
      }
    }

    if (prompt.visual) {
      const v = prompt.visual;
      if (v.kind === 'equation-card') {
        if (!text.includes(normWs(v.expression))) {
          push('missing-operand', 'critical', v.expression, text.slice(0, 100), `equation-card omitted "${v.expression}".`);
        }
      } else if (v.kind === 'student-work') {
        if (!text.includes(normWs(v.studentName)) || !text.includes(normWs(v.claim))) {
          push('missing-operand', 'critical', `${v.studentName}: ${v.claim}`, text.slice(0, 100), 'student-work omitted studentName or claim.');
        }
      } else if (v.kind === 'data-table') {
        for (const h of v.headers) {
          if (!text.includes(normWs(h))) {
            push('missing-operand', 'major', `Header ${h}`, text.slice(0, 100), `data-table omitted header "${h}".`);
          }
        }
      } else if (v.kind === 'array') {
        const rectCount = (html.match(/<rect\b/g) ?? []).length;
        if (rectCount !== v.rows * v.cols) {
          push('value-mismatch', 'critical', `${v.rows * v.cols} array cells`, `${rectCount} rects`, `array rendered ${rectCount} cells instead of ${v.rows * v.cols}.`);
        }
      } else if (v.kind === 'fraction-bars') {
        const svgCount = (html.match(/<svg\b/g) ?? []).length;
        if (svgCount !== v.bars.length) {
          push('missing-diagram', 'critical', `${v.bars.length} fraction bar SVGs`, `${svgCount} SVGs`, `fraction-bars rendered ${svgCount} SVGs instead of ${v.bars.length}.`);
        }
        for (const bar of v.bars) {
          if (!text.includes(normWs(bar.label))) {
            push('missing-operand', 'major', bar.label, text.slice(0, 100), `fraction-bars omitted "${bar.label}".`);
          }
          if (!revealed && bar.hideCountBeforeReveal && !html.includes('stroke-dasharray=')) {
            push('answer-leak', 'critical', 'Dashed unshaded cells before reveal', 'solid shaded bars', 'fraction-bars revealed shaded amount before reveal.');
          }
        }
      } else if (v.kind === 'decimal-grid') {
        const expectedSvgs = v.mode === 'compare' && v.secondaryHundredths !== undefined ? 2 : 1;
        const svgCount = (html.match(/<svg\b/g) ?? []).length;
        if (svgCount !== expectedSvgs) {
          push('missing-diagram', 'critical', `${expectedSvgs} decimal grid SVG(s)`, `${svgCount} SVGs`, `decimal-grid rendered ${svgCount} SVGs instead of ${expectedSvgs}.`);
        }
      } else if (v.kind === 'prism-dims') {
        if (!text.includes(`${v.l} ${v.unit}`) || !text.includes(`${v.w} ${v.unit}`) || !text.includes(`${v.h} ${v.unit}`)) {
          push('missing-operand', 'critical', `${v.l}×${v.w}×${v.h} ${v.unit}`, text.slice(0, 100), 'prism-dims omitted dimension label.');
        }
      } else if (v.kind === 'coordinate-mini') {
        const circleCount = (html.match(/<circle\b/g) ?? []).length;
        if (circleCount !== v.points.length) {
          push('missing-operand', 'major', `${v.points.length} plotted points`, `${circleCount} circles`, `coordinate-mini rendered ${circleCount} circles instead of ${v.points.length}.`);
        }
        for (const pt of v.points) {
          if (!text.includes(normWs(pt.label))) {
            push('missing-operand', 'major', pt.label, text.slice(0, 100), `coordinate-mini omitted point label "${pt.label}".`);
          }
        }
      } else if (v.kind === 'angle-sketch') {
        if (!html.includes('<svg')) {
          push('missing-diagram', 'critical', 'angle-sketch SVG', 'missing svg', 'angle-sketch omitted SVG.');
        }
        if (v.labelA && !text.includes(normWs(v.labelA))) {
          push('missing-operand', 'major', v.labelA, text.slice(0, 100), `angle-sketch omitted "${v.labelA}".`);
        }
        if (v.degB !== undefined && v.labelB && !text.includes(normWs(v.labelB))) {
          push('missing-operand', 'major', v.labelB, text.slice(0, 100), `angle-sketch omitted "${v.labelB}".`);
        }
      } else if (v.kind === 'number-line') {
        for (const m of v.markers) {
          if (m.label && !text.includes(normWs(m.label))) {
            push('missing-operand', 'major', m.label, text.slice(0, 100), `number-line omitted marker "${m.label}".`);
          }
        }
      }
    }
  }
}

export interface RenderedVisualAuditResult {
  checkedItems: number;
  findings: MismatchFinding[];
}

export function auditRenderedVisuals(): RenderedVisualAuditResult {
  let checkedItems = 0;
  const findings: MismatchFinding[] = [];

  // 1. Unit worksheets (48 studios x 3 seeds)
  for (const builder of WORKSHEET_BUILDERS) {
    for (const seed of [101, 202, 303] as const) {
      const spec = withSeededMathRandom(seed, () => builder.build());
      const layoutHtml = renderToStaticMarkup(createElement(WorksheetPrintLayout, { spec }));
      if (/\bstyle\s*=/i.test(layoutHtml)) {
        findings.push(
          makeRenderFinding(
            'unit-worksheet',
            `unit-worksheet:${builder.id}`,
            builder.grade,
            spec.title,
            'CCSS',
            spec.title,
            'Zero inline style attributes in WorksheetPrintLayout',
            'inline-style attribute found',
            'layout',
            'wrong-model',
            'critical',
            'WorksheetPrintLayout emitted inline style.',
            [builder.file, 'src/components/worksheet/WorksheetPrintLayout.tsx'],
            seed
          )
        );
      }

      for (const prob of spec.problems) {
        checkedItems++;
        checkRenderedProblemVisual(
          {
            surface: 'unit-worksheet',
            generator: `unit-worksheet:${builder.id}`,
            grade: builder.grade,
            unitOrTopic: spec.title,
            standard: spec.subtitle,
            seed,
            prompt: prob.prompt,
            expectedDisplay: prob.answer,
            visual: prob.visual,
            suspectedFiles: [builder.file, 'src/components/worksheet/WorksheetPrintLayout.tsx'],
          },
          findings
        );
      }
    }
  }

  // 2. Exit Tickets (48 topics x 3 seeds)
  for (const topicMeta of EXIT_TICKET_TOPICS) {
    for (const seed of [202605, 1, 42] as const) {
      const questions = generateExitTicket(topicMeta.id, 6, seed);
      for (const q of questions) {
        const printVisual = deriveTopicPrintVisual(topicMeta.id, q.prompt, q.standard);
        if (!printVisual) continue;
        checkedItems++;
        checkRenderedProblemVisual(
          {
            surface: 'exit-ticket',
            generator: topicMeta.id,
            grade: topicMeta.grade,
            unitOrTopic: q.unitLabel,
            standard: q.standard,
            seed,
            prompt: q.prompt,
            expectedDisplay: q.expectedDisplay,
            choices: q.choices,
            visual: printVisual,
            suspectedFiles: ['src/math/printWorkspace/index.ts', 'src/components/worksheet/WorksheetPrintLayout.tsx'],
          },
          findings
        );
      }
    }
  }

  // 3. Review Packets (Grades 0..5 x 2 unit sets x 2 seeds)
  for (const g of GRADE_LIST) {
    for (const units of [
      ['unit-1', 'unit-2', 'unit-3'],
      ['unit-4', 'unit-5', 'unit-6', 'unit-7'],
    ] as const) {
      for (const seed of [202605, 202603] as const) {
        const packet = generateReviewPacket({ grade: g.grade, units: [...units], count: 6, seed });
        for (const p of packet.problems) {
          const topic = (
            g.grade === 5 ? p.unitId : g.grade === 0 ? `gk-${p.unitId}` : `g${g.grade}-${p.unitId}`
          ) as ExitTicketTopic;
          const printVisual = deriveTopicPrintVisual(topic, p.prompt, p.standard);
          if (!printVisual) continue;
          checkedItems++;
          checkRenderedProblemVisual(
            {
              surface: 'review-packet',
              generator: `${topic} (${units.join(',')})`,
              grade: g.grade,
              unitOrTopic: p.unitLabel,
              standard: p.standard,
              seed,
              prompt: p.prompt,
              expectedDisplay: p.expectedDisplay,
              choices: p.choices,
              visual: printVisual,
              suspectedFiles: ['src/math/printWorkspace/index.ts'],
            },
            findings
          );
        }
      }
    }
  }

  // 4. WarmUpVisualBoard (Grades 0..5 x Units 1..7 x 4 routines, static + batch)
  const grades: readonly WarmUpGrade[] = [0, 1, 2, 3, 4, 5];
  const units: readonly WarmUpUnitNumber[] = [1, 2, 3, 4, 5, 6, 7];
  for (const g of grades) {
    for (const u of units) {
      for (const routine of WARM_UP_ROUTINES) {
        for (const p of getWarmUpPrompts(g, u, routine.id)) {
          checkedItems++;
          checkWarmUpPromptRender(p, 'static', findings);
        }
        for (const p of generateWarmUpBatch(g, u, routine.id, 202605)) {
          checkedItems++;
          checkWarmUpPromptRender(p, 'batch', findings);
        }
      }
    }
  }

  return { checkedItems, findings };
}
