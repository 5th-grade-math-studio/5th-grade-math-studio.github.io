import { createElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderHighlightedSegments } from '../components/StoryContextCard.tsx';
import { ClassroomProvider } from '../context/ClassroomContext.tsx';
import { EXIT_TICKET_TOPICS, generateExitTicket } from '../math/exitTicket.ts';
import type { PdfWorksheetRequest } from '../services/cloudApi.ts';
import {
  extractRequiredNumbers,
  WordProblemPrintSheet,
  WordProblemStudioPage,
} from './WordProblemStudioPage.tsx';

describe('WordProblemStudioPage extractRequiredNumbers', () => {
  it('does not extract placeholder 0 from decimal format hint 0.xx', () => {
    const prompt = 'Add: 1/10 + 82/100 = ? (write as a decimal like 0.xx)';
    expect(extractRequiredNumbers(prompt)).toEqual(['1/10', '82/100']);
  });

  it('extracts valid requiredNumbers within prompt slice bounds across all 24 topics', () => {
    const seeds = [202605, 1, 2, 42, 999];
    for (const meta of EXIT_TICKET_TOPICS) {
      for (const seed of seeds) {
        for (const q of generateExitTicket(meta.id, 6, seed)) {
          const nums = extractRequiredNumbers(q.prompt);
          if (nums.length > 8) continue;
          const slicedPrompt = q.prompt.slice(0, 400);
          for (const n of nums) {
            expect(slicedPrompt).toContain(n);
          }
        }
      }
    }
  });
});

describe('WordProblemStudioPage & StoryContextCard bilingual EN/ES UI', () => {
  afterEach(() => {
    vi.doUnmock('react');
    vi.doUnmock('../components/SpeakButton.tsx');
    vi.doUnmock('../context/ClassroomContext.tsx');
    vi.doUnmock('../services/cloudApi.ts');
    vi.resetModules();
  });

  it('renders Story Language selector with English UI chrome, aria-pressed, and zero AI/inline-style copy', () => {
    const enHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(WordProblemStudioPage, {
          params: { grade: '5', u: 'unit-4', n: '3', s: '42' },
          updateParams: vi.fn(),
        })
      )
    );
    expect(enHtml).toContain('Story Language');
    expect(enHtml).toContain('English');
    expect(enHtml).toContain('Spanish (Español)');
    expect(enHtml).toContain('Word Problem &amp; PDF Studio');
    expect(enHtml).toContain('Teacher Answer Key');
    expect(enHtml).toContain('Highlight Math Clues');
    expect(enHtml).toContain('compact-print-visual');
    expect(enHtml).not.toMatch(/\b(?:Gemini|LLM|Amplify)\b|Powered by AI/i);
    expect(enHtml).not.toMatch(/\sstyle\s*=/i);

    const esHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(WordProblemStudioPage, {
          params: { grade: '5', u: 'unit-4', n: '3', s: '42', lang: 'es' },
          updateParams: vi.fn(),
        })
      )
    );
    expect(esHtml).toContain('Spanish (Español)');
    expect(esHtml).toContain('aria-pressed="true"');
  });

  it('derives WordProblemPrintSheet and Cloud PDF workspace from canonical English prompt under lang=es remix without exposing expectedDisplay', async () => {
    const unit7Questions = generateExitTicket('unit-7', 3, 202605);
    const spanishRemixedProblems = unit7Questions.map((q, idx) => ({
      question: q,
      activePrompt: `Problema espacial ${idx + 1}: texto completamente traducido al español sin coordenadas en inglés.`,
      cluePhrases: ['1', '2'],
      clueReason: 'Usa la cuadrícula.',
      isRemixed: true,
    }));

    const printHtml = renderToStaticMarkup(
      createElement(WordProblemPrintSheet, {
        topic: 'unit-7',
        title: 'Grade 5 Word Problems',
        subtitle: 'Unit 7 · Set #202605',
        problems: spanishRemixedProblems,
        vocab: [],
        showKey: false,
      })
    );

    expect(printHtml).toContain('compact-print-visual');
    expect(printHtml).toContain('Work space / Answer:');
    expect(printHtml).toContain('Problema espacial 1');
    expect(printHtml).not.toMatch(/\sstyle\s*=/i);
    expect(printHtml).not.toMatch(/\b(?:AI|Gemini|LLM|Amplify)\b|Powered by AI/i);
    for (const q of unit7Questions) {
      expect(printHtml).not.toContain(`>${q.expectedDisplay}<`);
    }

    // Also verify handleDownloadPdf derives workspace from canonical English prompt under lang=es remix
    vi.resetModules();
    const downloadWorksheetPdf = vi.fn().mockResolvedValue({
      blob: new Blob(['%PDF-1.4'], { type: 'application/pdf' }),
      filename: 'word-problems.pdf',
    });
    const savePdfBlob = vi.fn();

    vi.doMock('../context/ClassroomContext.tsx', () => ({
      useClassroom: () => ({
        playSound: vi.fn(),
        setActiveSpeechText: vi.fn(),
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
        savePdfBlob,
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
                [unit7Questions[0].id]: {
                  id: unit7Questions[0].id,
                  scenario: 'Un astronauta traza un punto en el plano cartesiano español.',
                  cluePhrases: ['2', '3'],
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
        useEffect: vi.fn(),
        useMemo: <T,>(factory: () => T) => factory(),
        useCallback: <T,>(fn: T) => fn,
      };
    });

    const { WordProblemStudioPage: CloudWordProblemStudioPage } = await import(
      './WordProblemStudioPage.tsx'
    );
    const tree = CloudWordProblemStudioPage({
      params: { grade: '5', u: 'unit-7', n: '3', s: '202605', lang: 'es' },
      updateParams: vi.fn(),
    });

    // R3-P2-1: Teacher preview renders non-spoiling visual aid even when remixed in Spanish
    const previewHtml = renderToStaticMarkup(tree);
    expect(previewHtml).toContain('compact-print-visual');
    expect(previewHtml).not.toMatch(/\sstyle\s*=/i);
    for (const q of unit7Questions) {
      expect(previewHtml).not.toContain(`>${q.expectedDisplay}<`);
    }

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

    expect(downloadWorksheetPdf).toHaveBeenCalledTimes(1);
    const sentPayload = downloadWorksheetPdf.mock.calls[0][0] as PdfWorksheetRequest;
    expect(sentPayload.language).toBe('es');
    expect(sentPayload.problems[0].prompt).toBe(
      'Un astronauta traza un punto en el plano cartesiano español.'
    );
    expect(sentPayload.problems[0].workspace).toBeDefined();
    expect(sentPayload.problems[0].workspace?.kind).toBe('coordinate-plane');
  });

  it('forwards lang="es" with Spanish Problema wrapper to setActiveSpeechText and SpeakButton only for Spanish remixed stories', async () => {
    vi.resetModules();
    const setActiveSpeechTextMock = vi.fn();
    const speakNowMock = vi.fn();
    const speakButtonCalls: Array<{ text: string | null | undefined; lang?: string }> = [];
    const effects: Array<() => unknown> = [];
    const remixedScenario = 'Un robot organiza 768 libros en 24 cajas iguales.';
    const questions = generateExitTicket('unit-4', 3, 42);

    vi.doMock('../components/SpeakButton.tsx', () => ({
      SpeakButton: (props: { text: string | null | undefined; lang?: string }) => {
        speakButtonCalls.push({ text: props.text, lang: props.lang });
        return null;
      },
    }));

    vi.doMock('../context/ClassroomContext.tsx', () => ({
      useClassroom: () => ({
        playSound: vi.fn(),
        setActiveSpeechText: setActiveSpeechTextMock,
        speakNow: speakNowMock,
      }),
    }));

    vi.doMock('react', async () => {
      const actual = await vi.importActual<typeof import('react')>('react');
      let stateCall = 0;
      return {
        ...actual,
        useState: (initial: unknown) => {
          stateCall += 1;
          // 1: highlightClues (false), 2: remixedById, 3: remixedMeta
          if (stateCall === 2) {
            return [
              {
                [questions[0].id]: {
                  id: questions[0].id,
                  scenario: remixedScenario,
                  cluePhrases: ['768', '24'],
                  clueReason: 'Divide 768 entre 24.',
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
        useEffect: (fn: () => unknown) => {
          effects.push(fn);
        },
      };
    });

    const { WordProblemStudioPage: IsolatedPage } = await import('./WordProblemStudioPage.tsx');
    const html = renderToStaticMarkup(
      createElement(IsolatedPage, {
        params: { grade: '5', u: 'unit-4', n: '3', s: '42', lang: 'es' },
        updateParams: vi.fn(),
      })
    );

    expect(html).toContain('Space · Standard · Spanish (Español)');
    expect(html).toContain(remixedScenario);

    // Remixed Spanish problem gets lang="es"; built-in English problems stay lang="en"
    expect(speakButtonCalls).toEqual([
      { text: remixedScenario, lang: 'es' },
      { text: questions[1].prompt, lang: 'en' },
      { text: questions[2].prompt, lang: 'en' },
    ]);

    // Speech summary effect uses Spanish Problema wrapper and 'es'
    effects[3]?.();
    expect(setActiveSpeechTextMock).toHaveBeenCalledTimes(1);
    const [spokenSummary, spokenLang] = setActiveSpeechTextMock.mock.calls[0];
    expect(spokenLang).toBe('es');
    expect(spokenSummary).toContain(`Problema 1: ${remixedScenario}`);
    expect(spokenSummary).not.toContain('theme.');
    expect(spokenSummary).not.toContain('Problem 1:');
  });

  it('StoryContextCard handles Spanish diacritic word boundaries and exposes Language selector with SpeakButton lang wiring', async () => {
    // 1. Spanish accented boundary checks
    expect(
      renderHighlightedSegments('¿Cuál es el área total de estas áreas?', ['área'])
        .filter((s) => s.highlight)
        .map((s) => s.text)
    ).toEqual(['área']);

    expect(
      renderHighlightedSegments('¿Cuántos kilómetros recorrió el camión?', ['kilómetros', 'camión'])
        .filter((s) => s.highlight)
        .map((s) => s.text)
    ).toEqual(['kilómetros', 'camión']);

    // 2. StoryContextCard Language drawer & SpeakButton lang prop
    vi.resetModules();
    const speakNowMock = vi.fn();
    const storySpeakCalls: Array<{ text: string | null | undefined; lang?: string }> = [];
    vi.doMock('../components/SpeakButton.tsx', () => ({
      SpeakButton: (props: { text: string | null | undefined; lang?: string }) => {
        storySpeakCalls.push({ text: props.text, lang: props.lang });
        return null;
      },
    }));
    vi.doMock('../context/ClassroomContext.tsx', () => ({
      useClassroom: () => ({
        playSound: vi.fn(),
        speakNow: speakNowMock,
      }),
    }));

    vi.doMock('../services/cloudApi.ts', async () => {
      const actual = await vi.importActual<typeof import('../services/cloudApi.ts')>('../services/cloudApi.ts');
      return {
        ...actual,
        isCloudServiceEnabled: () => true,
      };
    });

    vi.doMock('react', async () => {
      const actual = await vi.importActual<typeof import('react')>('react');
      let stateCall = 0;
      return {
        ...actual,
        useState: (initial: unknown) => {
          stateCall += 1;
          // 1: open (true), 2: showClues (false), 3: remixDrawerOpen (true),
          // 4: theme, 5: readingLevel, 6: language ('es'), 7: variationSeed,
          // 8: remixed, 9: remixedMeta
          if (stateCall === 1 || stateCall === 3) return [true, vi.fn()];
          if (stateCall === 6) return ['es', vi.fn()];
          if (stateCall === 8) {
            return [
              {
                scenario: '¿Cuántos metros mide el patio de 12 metros?',
                cluePhrases: ['12'],
                clueReason: 'Multiplica.',
                vocab: [],
                usedFallback: false,
              },
              vi.fn(),
            ];
          }
          if (stateCall === 9) {
            return [{ theme: 'space', readingLevel: 'standard', language: 'es' }, vi.fn()];
          }
          return [initial, vi.fn()];
        },
        useEffect: () => {},
      };
    });

    const { StoryContextCard } = await import('../components/StoryContextCard.tsx');
    const html = renderToStaticMarkup(
      createElement(StoryContextCard, {
        problem: {
          category: 'Division',
          grade: 5,
          operationSummary: '768 ÷ 24',
          requiredNumbers: ['768', '24'],
          scenario: 'A library packs 768 books into 24 boxes.',
          cluePhrases: ['768', '24'],
          clueReason: 'Divide 768 by 24.',
        },
      })
    );

    expect(html).toContain('Language');
    expect(html).toContain('English');
    expect(html).toContain('Spanish (Español)');
    expect(html).toContain('Space · Standard · Spanish (Español)');
    expect(html).toContain('¿Cuántos metros mide el patio de 12 metros?');
    expect(storySpeakCalls).toEqual([
      { text: '¿Cuántos metros mide el patio de 12 metros?', lang: 'es' },
    ]);
    expect(html).not.toMatch(/\b(?:Gemini|LLM)\b|Powered by AI/i);
    expect(html).not.toMatch(/\sstyle\s*=/i);
  });
});
