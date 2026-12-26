import { describe, expect, it } from 'vitest';
import { EXIT_TICKET_TOPICS, generateExitTicket } from './exitTicket.ts';
import { G1_SHAPES_2D, G1_SHAPES_3D } from './g1GeometryTime.ts';
import { ORDER_THREE_PRESETS, UNIT_CUBES_PRESETS } from './g1LengthMeasurement.ts';
import { GRAPH_DATASETS } from './g2AddSubData.ts';
import { G2_SHAPES } from './g2GeometryTimeMoney.ts';
import { G4_SHAPES } from './g4AnglesShapes.ts';
import { GK_FLAT_SHAPES, GK_POSITION_SCENES } from './gkFlatShapes.ts';
import { GK_MEASURE_COMPARE_PRESETS, GK_SOLID_SHAPES } from './gkSolidShapesMeasure.ts';
import {
  CANONICAL_CHOICE_TRANSLATIONS_ES,
  deriveRemixedDiagramLabels,
  getWorksheetUiStrings,
  sanitizeWinAnsiLabel,
  translateChoiceLabel,
  translateDiagramLabel,
} from './spanishRemixLabels.ts';

const WIN_ANSI_DISALLOWED_RE = /[^\x20-\x7E\xA0-\xFF]/;
const INVARIANT_CHOICES = new Set(['<', '=', '>']);

describe('spanishRemixLabels — K–5 choice translations, UI strings & remixed label extraction', () => {
  it('translates 100% of EXIT_TICKET_TOPICS choices across all units and seeds without hardcoded counts', () => {
    const seeds = [202605, 1, 7, 42, 777];
    const seenChoices = new Set<string>();

    for (const topicMeta of EXIT_TICKET_TOPICS) {
      for (const seed of seeds) {
        const questions = generateExitTicket(topicMeta.id, 12, seed);
        for (const q of questions) {
          if (q.inputKind !== 'choice' || !q.choices) continue;
          for (const choice of q.choices) {
            seenChoices.add(choice);
            expect(translateChoiceLabel(choice, 'en')).toBe(choice);

            const es = translateChoiceLabel(choice, 'es');
            expect(es.trim().length, `Empty ES translation for "${choice}" (${topicMeta.id})`).toBeGreaterThan(0);
            expect(es).not.toMatch(WIN_ANSI_DISALLOWED_RE);
            if (INVARIANT_CHOICES.has(choice)) {
              expect(es).toBe(choice);
            } else {
              expect(
                es,
                `Untranslated choice "${choice}" in ${topicMeta.id} (${q.standard})`
              ).not.toBe(choice);
            }
          }

          if (!INVARIANT_CHOICES.has(q.expectedDisplay)) {
            expect(translateChoiceLabel(q.expectedDisplay, 'es')).not.toBe(q.expectedDisplay);
          }
        }
      }
    }

    expect(seenChoices.size).toBeGreaterThan(20);
  });

  it('covers 100% of canonical K–5 shape, position, measurement, and comma-joined order pools', () => {
    for (const s of GK_FLAT_SHAPES) {
      expect(translateChoiceLabel(s.name, 'es')).not.toBe(s.name);
      expect(CANONICAL_CHOICE_TRANSLATIONS_ES[s.name]).toBe(translateChoiceLabel(s.name, 'es'));
    }
    for (const s of GK_SOLID_SHAPES) {
      expect(translateChoiceLabel(s.name, 'es')).not.toBe(s.name);
    }
    for (const scene of GK_POSITION_SCENES) {
      expect(translateChoiceLabel(scene.positionWord, 'es')).not.toBe(scene.positionWord);
    }
    for (const preset of GK_MEASURE_COMPARE_PRESETS) {
      expect(translateChoiceLabel(preset.labelA, 'es')).not.toBe(preset.labelA);
      expect(translateChoiceLabel(preset.labelB, 'es')).not.toBe(preset.labelB);
    }
    for (const s of [...G1_SHAPES_2D, ...G1_SHAPES_3D]) {
      expect(translateChoiceLabel(s.name, 'es')).not.toBe(s.name);
    }
    for (const preset of ORDER_THREE_PRESETS) {
      for (const item of preset.items) {
        expect(translateChoiceLabel(item.label, 'es')).not.toBe(item.label);
      }
      const joined = preset.items.map((it) => it.label).join(', ');
      const translatedJoined = translateChoiceLabel(joined, 'es');
      const parts = translatedJoined.split(', ');
      expect(parts).toHaveLength(preset.items.length);
      preset.items.forEach((item, idx) => {
        expect(parts[idx]).toBe(translateChoiceLabel(item.label, 'es'));
        expect(parts[idx]).not.toBe(item.label);
      });
    }
    expect(translateChoiceLabel('Crayon, Marker, Pencil', 'es')).toBe('Crayón, Marcador, Lápiz');

    for (const s of G2_SHAPES) {
      expect(translateChoiceLabel(s.name, 'es')).not.toBe(s.name);
    }
    for (const s of G4_SHAPES) {
      expect(CANONICAL_CHOICE_TRANSLATIONS_ES[s.name]).toBeDefined();
      expect(translateChoiceLabel(s.name, 'es')).not.toBe(s.name);
    }
    expect(translateChoiceLabel('Isosceles Trapezoid', 'es')).toBe('Trapecio isósceles');

    for (const [en, es] of Object.entries(CANONICAL_CHOICE_TRANSLATIONS_ES)) {
      expect(es, `Canonical choice "${en}" stayed identical in Spanish`).not.toBe(en);
    }

    for (const preset of UNIT_CUBES_PRESETS) {
      const translated = translateDiagramLabel(preset.objectLabel, 'es');
      expect(translated, `UNIT_CUBES_PRESETS "${preset.objectLabel}" stayed English`).not.toBe(preset.objectLabel);
      expect(translated).not.toMatch(WIN_ANSI_DISALLOWED_RE);
    }
    expect(translateDiagramLabel('New Pencil', 'es')).not.toBe('New Pencil');
    expect(translateDiagramLabel('Paper Strip', 'es')).not.toBe('Paper Strip');

    const expectedGraphTitles = [
      'Favorite Snack Fruit',
      'Class Pets Survey',
      'April Weather Days',
      'Books Checked Out',
    ];
    for (const title of expectedGraphTitles) {
      expect(GRAPH_DATASETS.some((ds) => ds.title === title)).toBe(true);
    }
    for (const ds of GRAPH_DATASETS) {
      const translated = translateDiagramLabel(ds.title, 'es');
      expect(translated, `GRAPH_DATASETS "${ds.title}" stayed English`).not.toBe(ds.title);
      expect(translated).not.toMatch(WIN_ANSI_DISALLOWED_RE);
    }
  });

  it('preserves Total: ? / ?° / ?¢ invariants in getWorksheetUiStrings("en" | "es") and localizes chrome', () => {
    const en = getWorksheetUiStrings('en');
    const es = getWorksheetUiStrings('es');

    expect(en.totalQuestion).toBe('Total: ?');
    expect(en.totalDegreesQuestion).toBe('Total: ?°');
    expect(en.totalCentsQuestion).toBe('Total: ?¢');

    expect(es.totalQuestion).toBe('Total: ?');
    expect(es.totalDegreesQuestion).toBe('Total: ?°');
    expect(es.totalCentsQuestion).toBe('Total: ?¢');

    expect(es.nameLabel).toBe('Nombre:');
    expect(es.dateLabel).toBe('Fecha:');
    expect(es.mathWordsBannerLabel).toBe('PALABRAS MATEMÁTICAS');
    expect(es.teacherKeyTitle).toBe('Clave de respuestas para docentes');
    expect(es.strategyLabel).toBe('Estrategia:');
    expect(es.groupA).toBe('Grupo A');
    expect(es.groupB).toBe('Grupo B');
    expect(es.landing).toBe('Llegada');
    expect(es.start).toBe('Inicio');
    expect(es.hundreds).toBe('Centenas');
    expect(es.tens).toBe('Decenas');
    expect(es.ones).toBe('Unidades');

    // Falsy-zero Kindergarten safety
    expect(en.gradeLabel(0)).toBe('Kindergarten');
    expect(es.gradeLabel(0)).toBe('Kindergarten');
    expect(es.gradeLabel(5)).toBe('Grado 5');
  });

  it('extracts Space/Cooking/Sports/Animals & Spanish remixed diagram labels with HTML-stripping, <=22-char bounds, WinAnsi safety, and zero numerical mutation', () => {
    const cases = [
      {
        theme: 'space',
        language: 'en' as const,
        basePrompt: 'There are 6 crates with 8 books in each crate. How many books in all?',
        activePrompt: 'There are 6 crates with <b>8 star charts</b> in each crate. How many star charts in all?',
        expectItem: 'star charts',
        expectContainer: 'crates',
      },
      {
        theme: 'cooking',
        language: 'es' as const,
        basePrompt: 'There are 4 trays with 9 cookies in each tray.',
        activePrompt: 'Hay 4 bandejas con 9 galletas estelares de chocolate súper deliciosas en cada bandeja.',
        expectItemContains: 'galletas',
        expectContainer: 'bandejas',
      },
      {
        theme: 'sports',
        language: 'es' as const,
        basePrompt: 'Group A has 4 bears and Group B has 7 frogs. Does Group A have MORE, FEWER, or the SAME as Group B?',
        activePrompt:
          'Grupo A tiene 4 balones y Grupo B tiene 7 trofeos dorados. ¿El Grupo A tiene MÁS, MENOS o IGUAL?',
        expectGroupA: 'Grupo A: balones',
        expectGroupB: 'Grupo B: trofeos',
      },
      {
        theme: 'animals',
        language: 'es' as const,
        basePrompt:
          'Picture graph — Class Pets (Each symbol = 5 votes. Dogs: 4 symbols, Cats: 3 symbols, Birds: 2 symbols)',
        activePrompt:
          'Gráfica de dibujos — Mascotas del Bosque (Cada símbolo = 5 bellotas; Zorros: 4 símbolos, Búhos: 3 símbolos, Venados: 2 símbolos)',
        expectCategories: ['Zorros', 'Búhos', 'Venados'],
        expectSymbol: 'bellotas',
        expectGraphTitle: 'Mascotas del Bosque',
      },
      {
        theme: 'space',
        language: 'es' as const,
        basePrompt: 'Measure the New Pencil starting at 0 on the ruler.',
        activePrompt: 'Alinea el Lápiz nuevo en 0 en la regla y mide su longitud.',
        expectObjectLabel: 'Lápiz nuevo',
      },
      {
        theme: 'school',
        language: 'es' as const,
        basePrompt: 'Where is the Star compared to the Box?',
        activePrompt: '¿Dónde está el Cohete respecto a la Caja?',
        expectSubjectLabel: 'Cohete',
        expectAnchorLabel: 'Caja',
      },
    ];

    for (const tc of cases) {
      const labels = deriveRemixedDiagramLabels({
        basePrompt: tc.basePrompt,
        activePrompt: tc.activePrompt,
        theme: tc.theme,
        language: tc.language,
      });

      const allStrings = [
        labels.itemLabel,
        labels.containerLabel,
        labels.symbolLabel,
        labels.graphTitle,
        labels.unitWord,
        labels.objectLabel,
        labels.subjectLabel,
        labels.anchorLabel,
        ...labels.groupLabels,
        ...(labels.categoryLabels ?? []),
      ].filter((v): v is string => typeof v === 'string');

      for (const s of allStrings) {
        expect(s.length, `Label "${s}" exceeded 22 chars`).toBeLessThanOrEqual(22);
        expect(s, `Label "${s}" contained raw HTML`).not.toMatch(/[<>]/);
        expect(s, `Label "${s}" violated WinAnsi`).not.toMatch(WIN_ANSI_DISALLOWED_RE);
        expect(s, `Label "${s}" leaked digits`).not.toMatch(/\b(?:4|6|7|8|9)\b/);
      }

      if (tc.expectItem) expect(labels.itemLabel).toBe(tc.expectItem);
      if (tc.expectItemContains) expect(labels.itemLabel?.toLowerCase()).toContain(tc.expectItemContains);
      if (tc.expectContainer) expect(labels.containerLabel?.toLowerCase()).toContain(tc.expectContainer);
      if (tc.expectGroupA) expect(labels.groupLabels[0]).toBe(tc.expectGroupA);
      if (tc.expectGroupB) expect(labels.groupLabels[1]).toBe(tc.expectGroupB);
      if (tc.expectCategories) expect(labels.categoryLabels).toEqual(tc.expectCategories);
      if (tc.expectSymbol) expect(labels.symbolLabel).toBe(tc.expectSymbol);
      if (tc.expectGraphTitle) expect(labels.graphTitle).toBe(tc.expectGraphTitle);
      if (tc.expectObjectLabel) expect(labels.objectLabel).toBe(tc.expectObjectLabel);
      if (tc.expectSubjectLabel) expect(labels.subjectLabel).toBe(tc.expectSubjectLabel);
      if (tc.expectAnchorLabel) expect(labels.anchorLabel).toBe(tc.expectAnchorLabel);
    }

    // Direct sanitizeWinAnsiLabel checks
    expect(sanitizeWinAnsiLabel('  <b>🚀 Cohete Estelar Super Largo De Prueba</b>  ', 22).length).toBeLessThanOrEqual(22);
    expect(sanitizeWinAnsiLabel('<b>🚀 Cohete — “4×3”</b>')).not.toMatch(WIN_ANSI_DISALLOWED_RE);
    expect(sanitizeWinAnsiLabel('<b>Test</b>')).toBe('Test');
  });
});
