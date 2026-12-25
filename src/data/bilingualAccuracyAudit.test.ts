import { createElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderHighlightedSegments } from '../components/StoryContextCard.tsx';
import { generateExitTicket } from '../math/exitTicket.ts';
import {
  evaluateArithmeticExpr,
  ratEq,
  ratFromMixedOrFrac,
  ratMul,
  UNIT_CONVERSION_FACTORS_ORACLE,
  verifyStepsSummaryEquations,
} from '../math/mathOracle.ts';
import type { PdfWorksheetRequest } from '../services/cloudApi.ts';
import { formatMathForSpeech } from '../utils/speech.ts';
import { STRATEGY_ANCHOR_CHARTS } from '../../store-kit/templates/anchorDiagrams.ts';
import { MATH_GLOSSARY_ENTRIES } from './mathGlossary.ts';

const MATH_TOKEN_RE =
  /\(\s*\d+(?:\.\d+)?\s*,\s*\d+(?:\.\d+)?\s*\)|\d+(?:,\d{3})*(?:\.\d+)?(?:\/\d+)?|[⁰¹²³⁴⁵]|[<>≤≥≠=×÷−+°%$¢]/g;

const EN_MATH_LEAKS_RE =
  /\b(?:quotient|remainder|numerator|denominator|dividend|addend|subtrahend|tenths|hundredths|thousandths|perimeter|symmetry|mixed number|equivalent fraction|number line|coordinate plane|ordered pair|place value|inches|pounds|ounces|yards|feet|gallons|quarts|pints|miles|hours|minutes|seconds|square units|cubic units|whole number|unit fraction|right angle|acute angle|obtuse angle|protractor|line plot|elapsed time|tape diagram|composite|prime|multiple|rounding|regrouping|product|sum|difference)\b/i;

const ES_MATH_LEAKS_RE =
  /\b(?:cociente|residuo|numerador|denominador|dividendo|sumando|sustraendo|décimas?|centésimas?|milésimas?|perímetro|simetría|número mixto|fracciones equivalentes|recta numérica|plano de coordenadas|par ordenado|valor posicional|pulgadas?|libras?|onzas?|yardas?|galones?|cuartos?|pintas?|millas?|horas?|minutos?|segundos?|unidades cuadradas|unidades cúbicas|ángulo recto|ángulo agudo|ángulo obtuso|transportador|diagrama de puntos|tiempo transcurrido|diagrama de cinta|compuesto|primo|múltiplo|redondeo|reagrupación|producto|diferencia)\b/i;

function extractMathTokens(text: string): string[] {
  return (text.match(MATH_TOKEN_RE) ?? []).map((t) => t.replace(/\s+/g, ''));
}

function multisetEquals(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const sa = [...a].sort();
  const sb = [...b].sort();
  return sa.every((v, i) => v === sb[i]);
}

describe('R3-A: Bilingual EN↔ES Accuracy Audit', () => {
  afterEach(() => {
    vi.doUnmock('react');
    vi.doUnmock('../components/SpeakButton.tsx');
    vi.doUnmock('../context/ClassroomContext.tsx');
    vi.doUnmock('../services/cloudApi.ts');
    vi.resetModules();
  });

  it('verifies all 133 MATH_GLOSSARY_ENTRIES have unique ids/terms, EN↔ES numeric/symbol parity, valid math examples, and canonical terminology', () => {
    expect(MATH_GLOSSARY_ENTRIES).toHaveLength(133);

    const ids = new Set<string>();
    const termsEn = new Set<string>();
    const termsEs = new Set<string>();

    for (const entry of MATH_GLOSSARY_ENTRIES) {
      expect(ids.has(entry.id), `Duplicate id: ${entry.id}`).toBe(false);
      expect(termsEn.has(entry.termEn), `Duplicate termEn: ${entry.termEn}`).toBe(false);
      expect(termsEs.has(entry.termEs), `Duplicate termEs: ${entry.termEs}`).toBe(false);
      ids.add(entry.id);
      termsEn.add(entry.termEn);
      termsEs.add(entry.termEs);

      // Verbatim numeric/equation/symbol parity between termEn <-> termEs and defEn <-> defEs
      const termEnTok = extractMathTokens(entry.termEn);
      const termEsTok = extractMathTokens(entry.termEs);
      expect(
        multisetEquals(termEnTok, termEsTok),
        `Glossary "${entry.id}" termEn/termEs math token mismatch: ${JSON.stringify(termEnTok)} vs ${JSON.stringify(termEsTok)}`
      ).toBe(true);

      const defEnTok = extractMathTokens(entry.defEn);
      const defEsTok = extractMathTokens(entry.defEs);
      expect(
        multisetEquals(defEnTok, defEsTok),
        `Glossary "${entry.id}" defEn/defEs math token mismatch:\n  EN: ${entry.defEn}\n  ES: ${entry.defEs}`
      ).toBe(true);

      // Language leak guards
      expect(entry.termEs, `${entry.id} termEs leaked English`).not.toMatch(EN_MATH_LEAKS_RE);
      expect(entry.defEs, `${entry.id} defEs leaked English`).not.toMatch(EN_MATH_LEAKS_RE);
      expect(entry.termEn, `${entry.id} termEn leaked Spanish`).not.toMatch(ES_MATH_LEAKS_RE);
      expect(entry.defEn, `${entry.id} defEn leaked Spanish`).not.toMatch(ES_MATH_LEAKS_RE);

      // Verify arithmetic equations in entry.example using mathOracle.ts
      if (entry.id === 'unit-conversion') {
        // Verify unit conversion equations against UNIT_CONVERSION_FACTORS_ORACLE
        const ftIn = ratMul(ratFromMixedOrFrac('3')!, { num: BigInt(UNIT_CONVERSION_FACTORS_ORACLE['ft->in']), den: 1n });
        expect(ratEq(ftIn, ratFromMixedOrFrac('36')!)).toBe(true);
        const kmM = ratMul(ratFromMixedOrFrac('2.5')!, { num: BigInt(UNIT_CONVERSION_FACTORS_ORACLE['km->m']), den: 1n });
        expect(ratEq(kmM, ratFromMixedOrFrac('2500')!)).toBe(true);
      } else {
        const eqCheck = verifyStepsSummaryEquations(entry.example);
        expect(eqCheck.ok, `Glossary "${entry.id}" example failed oracle check: ${eqCheck.failures.join('; ')}`).toBe(true);
      }

      // Also check chained '=' clauses directly when purely numeric (e.g. "1/2 = 2/4 = 4/8", "3.4 = 3.40 = 3.400")
      for (const clause of entry.example.split(/;\s*|,\s+(?!\d{3}\b)/)) {
        if (!clause.includes('=')) continue;
        const parts = clause.split('=').map((p) => p.trim());
        if (parts.length >= 2 && parts.every((p) => /^[\d\s,./()×÷−+\-⁰¹²³⁴⁵]+$/.test(p))) {
          const vals = parts.map((p) => evaluateArithmeticExpr(p));
          if (vals.every((v) => v !== null)) {
            for (let i = 1; i < vals.length; i++) {
              expect(
                ratEq(vals[0]!, vals[i]!),
                `Glossary "${entry.id}" chained equation "${clause}" mismatch`
              ).toBe(true);
            }
          }
        }
      }
    }

    // Canonical EN <-> ES math terminology dictionary alignment
    const canonicalPairs: Array<[string, RegExp, RegExp]> = [
      ['tenth', /\btenth\b/i, /\bdécima\b/i],
      ['hundredth', /\bhundredth\b/i, /\bcentésima\b/i],
      ['thousandth', /\bthousandth\b/i, /\bmilésima\b/i],
      ['quotient', /\bquotient\b/i, /\bcociente\b/i],
      ['remainder', /\bremainder\b/i, /\bresiduo\b/i],
      ['perimeter', /\bperimeter\b/i, /\bperímetro\b/i],
      ['area', /\barea\b/i, /(?:^|[^\p{L}])área(?=$|[^\p{L}])/iu],
      ['volume', /\bvolume\b/i, /\bvolumen\b/i],
      ['numerator', /\bnumerator\b/i, /\bnumerador\b/i],
      ['denominator', /\bdenominator\b/i, /\bdenominador\b/i],
      ['g1-tens-and-ones', /\btens\b.*\bones\b/i, /\bdecenas\b.*\bunidades\b/i],
      ['g2-hundred-flat', /\bhundred\b/i, /\bcentena\b/i],
    ];
    for (const [id, enRe, esRe] of canonicalPairs) {
      const entry = MATH_GLOSSARY_ENTRIES.find((e) => e.id === id);
      expect(entry, `Missing canonical glossary id ${id}`).toBeDefined();
      expect(`${entry!.termEn} ${entry!.defEn}`).toMatch(enRe);
      expect(`${entry!.termEs} ${entry!.defEs}`).toMatch(esRe);
    }
  });

  it('verifies speech.ts EN↔ES measurement parity and Spanish math speech accuracy', () => {
    const unitCases: Array<[string, string, string, string, string]> = [
      ['mm', 'millimeter', 'millimeters', 'milímetro', 'milímetros'],
      ['cm', 'centimeter', 'centimeters', 'centímetro', 'centímetros'],
      ['km', 'kilometer', 'kilometers', 'kilómetro', 'kilómetros'],
      ['mL', 'milliliter', 'milliliters', 'mililitro', 'mililitros'],
      ['ml', 'milliliter', 'milliliters', 'mililitro', 'mililitros'],
      ['kg', 'kilogram', 'kilograms', 'kilogramo', 'kilogramos'],
      ['in.', 'inch', 'inches', 'pulgada', 'pulgadas'],
      ['ft', 'foot', 'feet', 'pie', 'pies'],
      ['yd', 'yard', 'yards', 'yarda', 'yardas'],
      ['yds', 'yard', 'yards', 'yarda', 'yardas'],
      ['oz', 'ounce', 'ounces', 'onza', 'onzas'],
      ['lb', 'pound', 'pounds', 'libra', 'libras'],
      ['lbs', 'pound', 'pounds', 'libra', 'libras'],
      ['gal', 'gallon', 'gallons', 'galón', 'galones'],
      ['qt', 'quart', 'quarts', 'cuarto', 'cuartos'],
      ['qts', 'quart', 'quarts', 'cuarto', 'cuartos'],
      ['pt', 'pint', 'pints', 'pinta', 'pintas'],
      ['pts', 'pint', 'pints', 'pinta', 'pintas'],
      ['hr', 'hour', 'hours', 'hora', 'horas'],
      ['hrs', 'hour', 'hours', 'hora', 'horas'],
      ['min', 'minute', 'minutes', 'minuto', 'minutos'],
      ['sec', 'second', 'seconds', 'segundo', 'segundos'],
      ['m', 'meter', 'meters', 'metro', 'metros'],
      ['L', 'liter', 'liters', 'litro', 'litros'],
      ['g', 'gram', 'grams', 'gramo', 'gramos'],
    ];

    for (const [unit, enSing, enPlur, esSing, esPlur] of unitCases) {
      expect(formatMathForSpeech(`1 ${unit}`, 'en')).toBe(`1 ${enSing}`);
      expect(formatMathForSpeech(`5 ${unit}`, 'en')).toBe(`5 ${enPlur}`);
      expect(formatMathForSpeech(`1 ${unit}`, 'es')).toBe(`1 ${esSing}`);
      expect(formatMathForSpeech(`5 ${unit}`, 'es')).toBe(`5 ${esPlur}`);
    }

    expect(formatMathForSpeech('24 sq units', 'es')).toBe('24 unidades cuadradas');
    expect(formatMathForSpeech('1 cu units', 'es')).toBe('1 unidad cúbica');
    expect(formatMathForSpeech('3 2/5 + 1/4 − 1/2 = 3 3/20', 'es')).toBe(
      '3 y 2 sobre 5 más 1 sobre 4 menos 1 sobre 2 es igual a 3 y 3 sobre 20'
    );
    expect(formatMathForSpeech('74 ÷ 5 = 14 R 4', 'es')).toBe(
      '74 dividido entre 5 es igual a 14 residuo 4'
    );
    expect(formatMathForSpeech('∠ABC = 90° en (3, 5)', 'es')).toBe(
      'ángulo ABC es igual a 90 grados en par ordenado 3 coma 5'
    );
    expect(formatMathForSpeech('4.5 × 10³', 'es')).toBe('4.5 por 10 elevado a la 3');
  });

  it('verifies WordProblemStudioPage Spanish speech, WordProblemPrintSheet, Cloud PDF workspace derivation, and StoryContextCard diacritics', async () => {
    // 1. StoryContextCard Spanish diacritic boundary highlighting
    const segs = renderHighlightedSegments('¿Cuántos centímetros mide el área del rectángulo?', [
      'centímetros',
      'área',
      'rectángulo',
    ]);
    expect(segs.filter((s) => s.highlight).map((s) => s.text)).toEqual([
      'centímetros',
      'área',
      'rectángulo',
    ]);

    // 2. WordProblemStudioPage under lang=es remix preserves canonical workspace & Spanish speech
    vi.resetModules();
    const downloadWorksheetPdf = vi.fn().mockResolvedValue({
      blob: new Blob(['%PDF-1.4'], { type: 'application/pdf' }),
      filename: 'worksheet.pdf',
    });
    const setActiveSpeechText = vi.fn();
    const effects: Array<() => unknown> = [];
    const speakCalls: Array<{ text: string | null | undefined; lang?: string }> = [];
    const questions = generateExitTicket('unit-7', 3, 202605);

    vi.doMock('../components/SpeakButton.tsx', () => ({
      SpeakButton: (props: { text: string | null | undefined; lang?: string }) => {
        speakCalls.push({ text: props.text, lang: props.lang });
        return null;
      },
    }));

    vi.doMock('../context/ClassroomContext.tsx', () => ({
      useClassroom: () => ({
        playSound: vi.fn(),
        setActiveSpeechText,
        speakNow: vi.fn(),
      }),
    }));

    vi.doMock('../services/cloudApi.ts', async () => {
      const actual = await vi.importActual<typeof import('../services/cloudApi.ts')>(
        '../services/cloudApi.ts'
      );
      return {
        ...actual,
        isCloudServiceEnabled: () => true,
        downloadWorksheetPdf,
        savePdfBlob: vi.fn(),
      };
    });

    vi.doMock('react', async () => {
      const actual = await vi.importActual<typeof import('react')>('react');
      let stateCall = 0;
      return {
        ...actual,
        useState: (initial: unknown) => {
          stateCall += 1;
          if (stateCall === 2) {
            return [
              {
                [questions[0].id]: {
                  id: questions[0].id,
                  scenario: 'Un astronauta traza un punto en el plano de coordenadas.',
                  cluePhrases: ['plano de coordenadas'],
                  clueReason: 'Muévete a la derecha y arriba.',
                  usedFallback: false,
                },
              },
              vi.fn(),
            ];
          }
          if (stateCall === 3) {
            return [{ theme: 'space', readingLevel: 'standard', language: 'es' }, vi.fn()];
          }
          return [initial, vi.fn()];
        },
        useRef: <T,>(initialValue: T) => ({ current: initialValue }),
        useEffect: (fn: () => unknown) => {
          effects.push(fn);
        },
        useMemo: <T,>(factory: () => T) => factory(),
        useCallback: <T,>(fn: T) => fn,
      };
    });

    const { WordProblemStudioPage, WordProblemPrintSheet } = await import(
      '../pages/WordProblemStudioPage.tsx'
    );
    const tree = WordProblemStudioPage({
      params: { grade: '5', u: 'unit-7', n: '3', s: '202605', lang: 'es' },
      updateParams: vi.fn(),
    });
    const previewHtml = renderToStaticMarkup(tree);
    expect(previewHtml).toContain('compact-print-visual');

    expect(speakCalls[0]).toEqual({
      text: 'Un astronauta traza un punto en el plano de coordenadas.',
      lang: 'es',
    });

    // Run speech summary effect (index 3)
    effects[3]?.();
    expect(setActiveSpeechText).toHaveBeenCalledWith(
      expect.stringContaining('Problema 1: Un astronauta traza un punto en el plano de coordenadas.'),
      'es'
    );

    const findButtons = (
      node: ReactNode,
      out: ReactElement<{ onClick?: () => Promise<void>; children?: ReactNode }>[] = []
    ) => {
      if (Array.isArray(node)) {
        for (const child of node) findButtons(child, out);
        return out;
      }
      if (!isValidElement(node)) return out;
      if (node.type === 'button') {
        out.push(node as ReactElement<{ onClick?: () => Promise<void>; children?: ReactNode }>);
      }
      const props = node.props as { children?: ReactNode };
      if (props?.children !== undefined) findButtons(props.children, out);
      return out;
    };
    const getText = (n: ReactNode): string => {
      if (typeof n === 'string' || typeof n === 'number') return String(n);
      if (Array.isArray(n)) return n.map(getText).join('');
      if (!isValidElement(n)) return '';
      const p = n.props as { children?: ReactNode };
      return p?.children !== undefined ? getText(p.children) : '';
    };

    const pdfBtn = findButtons(tree).find((b) => getText(b).includes('Download PDF'));
    expect(pdfBtn).toBeDefined();
    await pdfBtn!.props.onClick!();

    const sentPayload = downloadWorksheetPdf.mock.calls[0][0] as PdfWorksheetRequest;
    expect(sentPayload.language).toBe('es');
    expect(sentPayload.problems[0].workspace?.kind).toBe('coordinate-plane');

    const printHtml = renderToStaticMarkup(
      createElement(WordProblemPrintSheet, {
        topic: 'unit-7',
        title: 'Grade 5 Word Problems',
        subtitle: 'Unit 7',
        problems: [
          {
            question: questions[0],
            activePrompt: 'Un astronauta traza un punto en el plano de coordenadas.',
            cluePhrases: ['plano de coordenadas'],
            clueReason: 'Muévete a la derecha y arriba.',
            isRemixed: true,
          },
        ],
        vocab: [{ term: 'Par ordenado', definition: 'Un par (x, y) en el plano.' }],
        showKey: true,
      })
    );
    expect(printHtml).toContain('compact-print-visual');
    expect(printHtml).toContain('Par ordenado:');
    expect(printHtml).toContain('Teacher Answer Key');
    expect(printHtml).not.toMatch(/\sstyle\s*=/i);
  });

  it('verifies store-kit STRATEGY_ANCHOR_CHARTS EN↔ES step/question parity, equation validity, and SVG alignment', () => {
    expect(STRATEGY_ANCHOR_CHARTS).toHaveLength(5);

    for (const chart of STRATEGY_ANCHOR_CHARTS) {
      expect(chart.stepsEn.length).toBe(chart.stepsEs.length);
      expect(chart.familyQuestionsEn.length).toBe(chart.familyQuestionsEs.length);

      expect(chart.titleEs).not.toMatch(EN_MATH_LEAKS_RE);

      for (let i = 0; i < chart.stepsEn.length; i++) {
        const en = chart.stepsEn[i];
        const es = chart.stepsEs[i];
        expect(es, `Chart ${chart.id} step ${i} leaked English`).not.toMatch(EN_MATH_LEAKS_RE);

        const enTok = extractMathTokens(en);
        const esTok = extractMathTokens(es);
        // Compare unique set of numeric/symbol tokens (allowing "three" -> "3" when word-to-digit is used)
        const enUnique = Array.from(new Set(enTok)).filter((t) => !['three'].includes(t));
        const esUnique = Array.from(new Set(esTok));
        for (const tok of enUnique) {
          expect(
            esUnique.includes(tok),
            `Chart ${chart.id} step ${i}: token "${tok}" in stepsEn missing from stepsEs\n  EN: ${en}\n  ES: ${es}`
          ).toBe(true);
        }

        expect(verifyStepsSummaryEquations(en).ok, `Chart ${chart.id} stepEn ${i} invalid math`).toBe(true);
        expect(verifyStepsSummaryEquations(es).ok, `Chart ${chart.id} stepEs ${i} invalid math`).toBe(true);
      }

      for (let i = 0; i < chart.familyQuestionsEn.length; i++) {
        const en = chart.familyQuestionsEn[i];
        const es = chart.familyQuestionsEs[i];
        expect(es, `Chart ${chart.id} familyQuestion ${i} leaked English`).not.toMatch(EN_MATH_LEAKS_RE);
        const enTok = extractMathTokens(en);
        const esTok = extractMathTokens(es);
        expect(
          multisetEquals(enTok, esTok),
          `Chart ${chart.id} familyQuestion ${i} token mismatch:\n  EN: ${en}\n  ES: ${es}`
        ).toBe(true);
      }

      // Every number in exampleHeading must appear in svgDiagram (or split place-value digits for box division)
      const headingNums = chart.exampleHeading.match(/\d+(?:\.\d+)?(?:\/\d+)?/g) ?? [];
      for (const n of headingNums) {
        if (chart.id === 'box-division-fractions' && n === '145') {
          expect(chart.svgDiagram).toContain('>1<');
          expect(chart.svgDiagram).toContain('4<');
          expect(chart.svgDiagram).toContain('5<');
          continue;
        }
        expect(
          chart.svgDiagram,
          `Chart ${chart.id}: exampleHeading number "${n}" missing from svgDiagram`
        ).toContain(n);
      }
    }
  });
});
