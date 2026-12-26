import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { WorksheetSpec, WorksheetVisual } from '../components/worksheet/types.ts';
import { ProblemVisual, WorksheetPrintLayout } from '../components/worksheet/WorksheetPrintLayout.tsx';
import { CURRICULUM_BY_GRADE, GRADE_LIST } from '../data/curriculum.ts';
import { auditSvgMarkup } from '../math/diagramAudit/svgLayoutAudit.ts';
import { EXIT_TICKET_TOPICS, generateExitTicket, type ExitTicketTopic } from '../math/exitTicket.ts';
import { deriveTopicPdfWorkspace, deriveTopicPrintVisual } from '../math/printWorkspace.ts';
import { getWorksheetUiStrings, translateChoiceLabel } from '../math/spanishRemixLabels.ts';

function buildExpectedExitTicketTopicIds(): ExitTicketTopic[] {
  const ids: ExitTicketTopic[] = [];
  for (const gradeDef of GRADE_LIST) {
    const grade = gradeDef.grade;
    const mixedId: ExitTicketTopic =
      grade === 0 ? 'gk-mixed' : grade === 5 ? 'mixed' : (`g${grade}-mixed` as ExitTicketTopic);
    ids.push(mixedId);
    for (const unit of CURRICULUM_BY_GRADE[grade].units) {
      const unitTopicId = (
        grade === 0 ? `gk-${unit.id}` : grade === 5 ? unit.id : `g${grade}-${unit.id}`
      ) as ExitTicketTopic;
      ids.push(unitTopicId);
    }
  }
  return ids.sort();
}

const THEMES = ['space', 'cooking', 'sports', 'animals'] as const;

const THEME_SPANISH_PREFIXES: Record<(typeof THEMES)[number], { noun: string; container: string }> = {
  space: { noun: 'mapas estelares', container: 'cohetes' },
  cooking: { noun: 'galletas doradas', container: 'bandejas' },
  sports: { noun: 'balones', container: 'canastas' },
  animals: { noun: 'bellotas', container: 'nidos' },
};

function makeSpanishThemedPrompt(basePrompt: string, theme: (typeof THEMES)[number]): string {
  const nums = basePrompt.match(/\d+(?:,\d{3})*(?:\.\d+)?/g) ?? [];
  const { noun, container } = THEME_SPANISH_PREFIXES[theme];
  if (nums.length >= 2) {
    return `En este reto (${theme}), hay ${nums[0]} ${container} con ${nums[1]} ${noun} en cada uno. ¿Cuántos hay en total?`;
  }
  if (nums.length === 1) {
    return `En este reto (${theme}), un equipo cuenta ${nums[0]} ${noun}. Resuelve con el modelo.`;
  }
  return `En este reto (${theme}), usa el modelo visual para resolver el problema en español.`;
}

describe('Self-expanding Remix ↔ Visual ↔ Spanish Parity Audit', () => {
  it('enforces exact sorted set equality between EXIT_TICKET_TOPICS and CURRICULUM_BY_GRADE (zero magic counts)', () => {
    const actualTopics = EXIT_TICKET_TOPICS.map((t) => t.id).sort();
    const expectedTopics = buildExpectedExitTicketTopicIds();
    const missing = expectedTopics.filter((id) => !actualTopics.includes(id));
    const extra = actualTopics.filter((id) => !expectedTopics.includes(id));
    expect({ missing, extra }).toEqual({ missing: [], extra: [] });
  });

  it('derives synced, non-spoiling Spanish print visuals & PdfWorkspaceSpecs across 100% of EXIT_TICKET_TOPICS with valid SVG geometry', () => {
    const seeds = [202605, 42];
    const uiEs = getWorksheetUiStrings('es');

    for (const topicMeta of EXIT_TICKET_TOPICS) {
      for (const seed of seeds) {
        const questions = generateExitTicket(topicMeta.id, 6, seed);
        questions.forEach((q, qIdx) => {
          const theme = THEMES[(qIdx + seed) % THEMES.length];
          const activePrompt = makeSpanishThemedPrompt(q.prompt, theme);

          const baseVisual = deriveTopicPrintVisual(topicMeta.id, q.prompt, q.standard);
          const esVisual = deriveTopicPrintVisual(topicMeta.id, q.prompt, q.standard, {
            activePrompt,
            theme,
            language: 'es',
          });
          const esWs = deriveTopicPdfWorkspace(topicMeta.id, q.prompt, q.standard, {
            activePrompt,
            theme,
            language: 'es',
          });

          if (/Which quadrilateral|Which (?:flat |3D solid )?shape/i.test(q.prompt)) {
            expect(baseVisual).toBeUndefined();
            expect(esVisual).toBeUndefined();
            expect(esWs).toBeUndefined();
            return;
          }

          expect(esVisual, `${topicMeta.id} (${q.standard}) missing ES visual`).toBeDefined();
          expect(esWs, `${topicMeta.id} (${q.standard}) missing ES PdfWorkspaceSpec`).toBeDefined();
          expect(esWs!.kind).toBeDefined();

          // Render ProblemVisual in Spanish and check zero inline styles, valid SVG geometry, and zero leaks
          const html = renderToStaticMarkup(
            createElement(ProblemVisual, { visual: esVisual!, language: 'es' })
          );
          expect(html, `${topicMeta.id} emitted inline style`).not.toMatch(/\sstyle\s*=/i);

          const svgAudit = auditSvgMarkup(html, {
            surface: 'remix-spanish-visual',
            source: `${topicMeta.id}:${q.id}:${theme}`,
          });
          expect(
            svgAudit.violations,
            `${topicMeta.id} (${q.standard}) SVG violations: ${svgAudit.violations.map((v) => v.message).join('; ')}`
          ).toEqual([]);

          if (
            esVisual!.kind === 'ten-frame' ||
            esVisual!.kind === 'base-ten-chart'
          ) {
            expect(html).toContain(uiEs.totalQuestion);
          } else if (esVisual!.kind === 'coin-tray') {
            expect(html).toContain(uiEs.totalCentsQuestion);
          }

          if (!q.prompt.includes(q.expectedDisplay)) {
            if (esVisual!.kind === 'ruler-measure') {
              expect(html).not.toContain(`(${q.expectedDisplay} ${esVisual!.unit})`);
            } else if (
              !(esVisual!.kind === 'g3-measurement-time' && esVisual!.variant === 'line-plot') &&
              !(esVisual!.kind === 'k2-compare' && esVisual!.variant === 'number-line')
            ) {
              expect(
                html,
                `${topicMeta.id} (${q.standard}) leaked >${q.expectedDisplay}< in Spanish render`
              ).not.toContain(`>${q.expectedDisplay}<`);
            }
          }
        });
      }
    }
  });

  it('syncs Space/Cooking/Sports/Animals themed entity labels across print visuals and PdfWorkspaceSpec without breaking math values', () => {
    const spaceEqualGroups = deriveTopicPrintVisual(
      'g3-unit-1',
      'There are 6 crates with 8 books in each crate.',
      '3.OA.A.1',
      {
        activePrompt: 'There are 6 crates with 8 star charts in each crate.',
        theme: 'space',
        language: 'en',
      }
    );
    expect(spaceEqualGroups).toMatchObject({
      kind: 'g3-equal-groups',
      groups: 6,
      size: 8,
      itemLabel: 'star charts',
    });

    const sportsCompare = deriveTopicPrintVisual(
      'gk-unit-2',
      'Group A has 4 bears and Group B has 7 frogs. Does Group A have MORE, FEWER, or the SAME as Group B?',
      'K.CC.C.6',
      {
        activePrompt:
          'Grupo A tiene 4 balones y Grupo B tiene 7 trofeos. ¿El Grupo A tiene MÁS, MENOS o IGUAL?',
        theme: 'sports',
        language: 'es',
      }
    );
    expect(sportsCompare).toMatchObject({
      kind: 'k2-compare',
      variant: 'ten-frames',
      labelA: 'Grupo A: balones',
      labelB: 'Grupo B: trofeos',
      valueA: 4,
      valueB: 7,
      hideComparison: true,
    });
    const sportsCompareWs = deriveTopicPdfWorkspace(
      'gk-unit-2',
      'Group A has 4 bears and Group B has 7 frogs. Does Group A have MORE, FEWER, or the SAME as Group B?',
      'K.CC.C.6',
      {
        activePrompt:
          'Grupo A tiene 4 balones y Grupo B tiene 7 trofeos. ¿El Grupo A tiene MÁS, MENOS o IGUAL?',
        theme: 'sports',
        language: 'es',
      }
    );
    expect(sportsCompareWs).toMatchObject({
      kind: 'k2-compare',
      labelA: 'Grupo A: balones',
      labelB: 'Grupo B: trofeos',
      valueA: 4,
      valueB: 7,
    });

    const animalsGraph = deriveTopicPrintVisual(
      'g3-unit-1',
      'Picture graph — Class Pets (Each symbol = 5 votes. Dogs: 4 symbols, Cats: 3 symbols)',
      '3.MD.B.3',
      {
        activePrompt:
          'Gráfica de dibujos — Mascotas (Cada símbolo = 5 bellotas; Zorros: 4 símbolos, Búhos: 3 símbolos)',
        theme: 'animals',
        language: 'es',
      }
    );
    expect(animalsGraph).toMatchObject({
      kind: 'g3-scaled-graphs',
      symbolLabel: 'bellotas',
      categories: [
        { label: 'Zorros', iconCount: 4 },
        { label: 'Búhos', iconCount: 3 },
      ],
    });
  });

  it('renders WorksheetPrintLayout in Spanish ("es") with localized diagram labels, invariant Total: ?/?°/?¢, zero inline styles, and clean SVG geometry', () => {
    const visuals: Array<{ id: number; prompt: string; answer: string; steps: string; visual: WorksheetVisual }> = [
      {
        id: 1,
        prompt: 'Grupo A tiene 4 fichas y Grupo B tiene 7 fichas. ¿Qué grupo tiene MÁS?',
        answer: translateChoiceLabel('Fewer', 'es'),
        steps: 'Compara 4 y 7.',
        visual: {
          kind: 'k2-compare',
          variant: 'ten-frames',
          labelA: 'Grupo A',
          valueA: 4,
          labelB: 'Grupo B',
          valueB: 7,
          hideComparison: true,
        },
      },
      {
        id: 2,
        prompt: 'Empieza en 24 y da saltos de +10, +10, +3 en la recta numérica abierta.',
        answer: '47',
        steps: '24 + 20 + 3 = 47',
        visual: {
          kind: 'open-number-line',
          min: 0,
          max: 100,
          start: 24,
          jumps: [10, 10, 3],
          hideEnd: true,
        },
      },
      {
        id: 3,
        prompt: '¿Qué número está modelado en la tabla de valor posicional?',
        answer: '137',
        steps: '100 + 30 + 7 = 137',
        visual: {
          kind: 'base-ten-chart',
          hundreds: 1,
          tens: 3,
          ones: 7,
          showValueBoxes: true,
          hideTotal: true,
        },
      },
      {
        id: 4,
        prompt: 'Cuenta las monedas de la bandeja.',
        answer: '35¢',
        steps: '25 + 10 = 35',
        visual: {
          kind: 'coin-tray',
          coins: ['quarter', 'dime'],
          hideTotal: true,
        },
      },
      {
        id: 5,
        prompt: 'Dos ángulos miden 35° y 55°. ¿Cuál es el ángulo total?',
        answer: '90°',
        steps: '35° + 55° = 90°',
        visual: {
          kind: 'g4-angles-shapes',
          variant: 'angle-sum',
          angleA: 35,
          angleB: 55,
        },
      },
      {
        id: 6,
        prompt: 'Lee el punto de inicio en el plano de coordenadas.',
        answer: '(2, 3)',
        steps: '2 a la derecha y 3 arriba.',
        visual: {
          kind: 'coordinate-plane',
          variant: 'read',
          points: [{ x: 2, y: 3, label: 'Inicio' }],
        },
      },
    ];

    const spec: WorksheetSpec = {
      title: 'Práctica Bilingüe K–5',
      subtitle: 'Modelos Visuales en Español',
      directions: 'Usa cada diagrama para resolver.',
      language: 'es',
      columns: 2,
      problems: visuals.map((v) => ({
        id: v.id,
        prompt: v.prompt,
        answer: v.answer,
        stepsSummary: v.steps,
        visual: v.visual,
      })),
    };

    const html = renderToStaticMarkup(createElement(WorksheetPrintLayout, { spec }));
    expect(html).not.toMatch(/\sstyle\s*=/i);

    const [studentHtml, keyHtml] = html.split('aria-label="Teacher Answer Key"');
    expect(studentHtml).toContain('Nombre:');
    expect(studentHtml).toContain('Fecha:');
    expect(studentHtml).toContain('Instrucciones:');
    expect(studentHtml).toContain('Grupo A');
    expect(studentHtml).toContain('Grupo B');
    expect(studentHtml).toContain('Llegada:');
    expect(studentHtml).toContain('Inicio');
    expect(studentHtml).toContain('Centenas');
    expect(studentHtml).toContain('Decenas');
    expect(studentHtml).toContain('Unidades');
    expect(studentHtml).toContain('Total: ?');
    expect(studentHtml).toContain('Total: ?¢');
    expect(studentHtml).toContain('Total: ?°');

    expect(keyHtml).toContain('Clave de respuestas para docentes');
    expect(keyHtml).toContain('Página 2 · Clave');
    expect(keyHtml).toContain('Respuesta: Menos');
    expect(keyHtml).toContain('Pasos:');

    const svgAudit = auditSvgMarkup(html, {
      surface: 'remix-spanish-worksheet',
      source: 'WorksheetPrintLayout:es',
    });
    expect(svgAudit.violations).toEqual([]);
  });

  it('renders Spanish k2-shape-diagram targets as true polygon/circle SVG geometry and renders itemLabel in g3-equal-groups', () => {
    const hexHtml = renderToStaticMarkup(
      createElement(ProblemVisual, {
        language: 'es',
        visual: {
          kind: 'k2-shape-diagram',
          variant: 'shape-puzzle',
          targetName: 'Hexágono',
          pieceName: 'triángulos',
        },
      })
    );
    const hexPoints = hexHtml.match(/<polygon[^>]*points="([^"]+)"/i)?.[1] ?? '';
    expect(hexPoints.trim().split(/\s+/)).toHaveLength(6);
    expect(hexHtml).not.toContain('width="92" height="46"');

    const triHtml = renderToStaticMarkup(
      createElement(ProblemVisual, {
        language: 'es',
        visual: {
          kind: 'k2-shape-diagram',
          variant: 'shape-puzzle',
          targetName: 'Triángulo',
          pieceName: 'triángulos',
        },
      })
    );
    const triPoints = triHtml.match(/<polygon[^>]*points="([^"]+)"/i)?.[1] ?? '';
    expect(triPoints.trim().split(/\s+/)).toHaveLength(3);
    expect(triHtml).not.toContain('width="92" height="46"');

    const sqHtml = renderToStaticMarkup(
      createElement(ProblemVisual, {
        language: 'es',
        visual: {
          kind: 'k2-shape-diagram',
          variant: 'shape-puzzle',
          targetName: 'Cuadrado',
          pieceName: 'triángulos rectángulos',
        },
      })
    );
    expect(sqHtml).toContain('width="56" height="56"');
    expect(sqHtml).not.toContain('width="92" height="46"');

    const circHtml = renderToStaticMarkup(
      createElement(ProblemVisual, {
        language: 'es',
        visual: {
          kind: 'k2-shape-diagram',
          variant: 'shape-puzzle',
          targetName: 'Círculo',
          pieceName: 'semicírculos',
        },
      })
    );
    expect(circHtml).toContain('<circle');
    expect(circHtml).not.toContain('width="92" height="46"');

    for (const [label, html] of [
      ['Hexágono', hexHtml],
      ['Triángulo', triHtml],
      ['Cuadrado', sqHtml],
      ['Círculo', circHtml],
    ] as const) {
      const audit = auditSvgMarkup(html, {
        surface: 'remix-spanish-k2-shape',
        source: `k2-shape-diagram:${label}`,
      });
      expect(audit.violations).toEqual([]);
    }

    const groupsHtml = renderToStaticMarkup(
      createElement(ProblemVisual, {
        language: 'es',
        visual: {
          kind: 'g3-equal-groups',
          variant: 'groups',
          groups: 4,
          size: 6,
          itemLabel: 'mapas estelares',
        },
      })
    );
    expect(groupsHtml).toContain('mapas estelares');

    const arrayHtml = renderToStaticMarkup(
      createElement(ProblemVisual, {
        language: 'es',
        visual: {
          kind: 'g3-equal-groups',
          variant: 'array',
          groups: 4,
          size: 6,
          itemLabel: 'galletas doradas',
        },
      })
    );
    expect(arrayHtml).toContain('galletas doradas');
  });
});
