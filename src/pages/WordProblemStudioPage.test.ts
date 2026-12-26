import { createElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderHighlightedSegments } from '../components/StoryContextCard.tsx';
import { ClassroomProvider } from '../context/ClassroomContext.tsx';
import { parseHash } from '../hooks/useHashRoute.ts';
import { EXIT_TICKET_TOPICS, generateExitTicket } from '../math/exitTicket.ts';
import type { PdfWorksheetRequest } from '../services/cloudApi.ts';
import {
  buildStudentWordProblemUrl,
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

function collectButtons(
  node: ReactNode,
  out: ReactElement<{
    onClick?: () => unknown;
    disabled?: boolean;
    'aria-label'?: string;
    'aria-pressed'?: boolean;
    children?: ReactNode;
  }>[] = []
) {
  if (Array.isArray(node)) {
    for (const child of node) collectButtons(child, out);
    return out;
  }
  if (!isValidElement(node)) return out;
  if (node.type === 'button') {
    out.push(
      node as ReactElement<{
        onClick?: () => unknown;
        disabled?: boolean;
        'aria-label'?: string;
        'aria-pressed'?: boolean;
        children?: ReactNode;
      }>
    );
  }
  const props = node.props as { children?: ReactNode };
  if (props?.children !== undefined) collectButtons(props.children, out);
  return out;
}

function extractNodeText(n: ReactNode): string {
  if (typeof n === 'string' || typeof n === 'number') return String(n);
  if (Array.isArray(n)) return n.map(extractNodeText).join('');
  if (!isValidElement(n)) return '';
  const p = n.props as { children?: ReactNode };
  return p?.children !== undefined ? extractNodeText(p.children) : '';
}

describe('WordProblemStudioPage R1–R3: Answer Key Decoupling, Page 2 Set #, & Locked Student View', () => {
  afterEach(() => {
    vi.doUnmock('react');
    vi.doUnmock('react-dom');
    vi.doUnmock('../context/ClassroomContext.tsx');
    vi.doUnmock('../services/cloudApi.ts');
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('R1: keeps on-screen answers hidden by default even with &key=1 in URL, and decouples screen key from PDF/print key', async () => {
    const questions = generateExitTicket('unit-4', 3, 42);
    const defaultHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(WordProblemStudioPage, {
          params: { grade: '5', u: 'unit-4', n: '3', s: '42', key: '1' },
          updateParams: vi.fn(),
        })
      )
    );

    // On-screen answers & strategy notes must be hidden on initial load even if key=1 is in URL
    expect(defaultHtml).not.toContain('Answer:');
    expect(defaultHtml).not.toContain('Strategy:');
    for (const q of questions) {
      expect(defaultHtml).not.toContain(`>${q.expectedDisplay}<`);
    }
    expect(defaultHtml).toContain('Show Answer Key');
    expect(defaultHtml).not.toContain('Hide Answer Key');

    // Segmented PDF/print answer key toggle sits in the header action bar with Page 2 key active by default
    expect(defaultHtml).toContain('aria-label="PDF and print answer key option"');
    expect(defaultHtml).toContain('Include Teacher Answer Key (Page 2)');
    expect(defaultHtml).toContain('Student Copy Only (No Key)');
    expect(defaultHtml).toContain('Copy Student Link');
    expect(defaultHtml).toContain('Set #42');
    expect(defaultHtml).not.toMatch(/\sstyle\s*=/i);

    // Stateful harness to verify interactive decoupling between on-screen key and PDF/print key
    vi.resetModules();
    const stateSlots: unknown[] = [];
    let stateIdx = 0;
    const downloadWorksheetPdf = vi.fn().mockResolvedValue({
      blob: new Blob(['%PDF-1.4'], { type: 'application/pdf' }),
      filename: 'word-problems.pdf',
    });
    const savePdfBlob = vi.fn();
    const updateParams = vi.fn();
    let capturedPortalNode: ReactNode = null;

    vi.doMock('react', async () => {
      const actual = await vi.importActual<typeof import('react')>('react');
      return {
        ...actual,
        useState: (initial: unknown) => {
          const idx = stateIdx++;
          if (!(idx in stateSlots)) {
            stateSlots[idx] = typeof initial === 'function' ? (initial as () => unknown)() : initial;
          }
          const setSlot = (updater: unknown) => {
            stateSlots[idx] =
              typeof updater === 'function'
                ? (updater as (prev: unknown) => unknown)(stateSlots[idx])
                : updater;
          };
          return [stateSlots[idx], setSlot];
        },
        useRef: <T,>(initialValue: T) => ({ current: initialValue }),
        useEffect: vi.fn(),
        useMemo: <T,>(factory: () => T) => factory(),
        useCallback: <T,>(fn: T) => fn,
      };
    });

    vi.doMock('react-dom', async () => {
      const actual = await vi.importActual<typeof import('react-dom')>('react-dom');
      return {
        ...actual,
        flushSync: (fn: () => void) => fn(),
        createPortal: (node: ReactNode) => {
          capturedPortalNode = node;
          return null;
        },
      };
    });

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

    vi.stubGlobal('document', { body: {} });
    vi.stubGlobal('window', {
      location: { href: 'https://elementarymath.org/#/word-problems?grade=5&u=unit-4&n=3&s=42' },
      print: vi.fn(),
      setTimeout: vi.fn(() => 1),
      clearTimeout: vi.fn(),
    });

    const { WordProblemStudioPage: StatefulPage } = await import('./WordProblemStudioPage.tsx');
    const renderPage = (params: Record<string, string>) => {
      stateIdx = 0;
      capturedPortalNode = null;
      return StatefulPage({ params, updateParams });
    };

    // 1. Initial render: screen key is OFF, PDF key is ON by default
    let tree = renderPage({ grade: '5', u: 'unit-4', n: '3', s: '42', key: '1' });
    let buttons = collectButtons(tree);
    const includeKeyBtn = buttons.find((b) =>
      extractNodeText(b).includes('Include Teacher Answer Key (Page 2)')
    );
    const studentOnlyBtn = buttons.find((b) =>
      extractNodeText(b).includes('Student Copy Only (No Key)')
    );
    const screenKeyBtn = buttons.find((b) => extractNodeText(b).includes('Show Answer Key'));
    expect(includeKeyBtn?.props['aria-pressed']).toBe(true);
    expect(studentOnlyBtn?.props['aria-pressed']).toBe(false);
    expect(screenKeyBtn?.props['aria-pressed']).toBe(false);

    // Download PDF while on-screen key is hidden -> sends includeAnswerKey: true
    await buttons.find((b) => extractNodeText(b).includes('Download PDF'))!.props.onClick!();
    expect(downloadWorksheetPdf).toHaveBeenCalledTimes(1);
    expect((downloadWorksheetPdf.mock.calls[0][0] as PdfWorksheetRequest).includeAnswerKey).toBe(
      true
    );

    // 2. Toggle on-screen key ON -> reveals on-screen Answer: badges without touching updateParams or PDF key
    screenKeyBtn!.props.onClick!();
    expect(updateParams).not.toHaveBeenCalled();
    tree = renderPage({ grade: '5', u: 'unit-4', n: '3', s: '42', key: '1' });
    const revealedHtml = renderToStaticMarkup(tree);
    expect(revealedHtml).toContain('Hide Answer Key');
    expect(revealedHtml).toContain('Answer:');
    expect(revealedHtml).toContain('Strategy:');

    // Changing a param clears key: undefined in syncParams
    buttons = collectButtons(tree);
    buttons
      .find((b) => b.props['aria-label'] === 'Grade 4' || extractNodeText(b).includes('Grade 4'))!
      .props.onClick!();
    expect(updateParams).toHaveBeenCalledWith(expect.objectContaining({ grade: '4', key: undefined }));

    // 3. Switch PDF/print toggle to Student Copy Only (No Key) -> PDF & Print omit Page 2 even while on-screen key is ON
    buttons.find((b) => extractNodeText(b).includes('Student Copy Only (No Key)'))!.props.onClick!();
    tree = renderPage({ grade: '5', u: 'unit-4', n: '3', s: '42' });
    buttons = collectButtons(tree);
    expect(
      buttons.find((b) => extractNodeText(b).includes('Include Teacher Answer Key (Page 2)'))?.props[
        'aria-pressed'
      ]
    ).toBe(false);
    expect(
      buttons.find((b) => extractNodeText(b).includes('Student Copy Only (No Key)'))?.props[
        'aria-pressed'
      ]
    ).toBe(true);

    await buttons.find((b) => extractNodeText(b).includes('Download PDF'))!.props.onClick!();
    expect((downloadWorksheetPdf.mock.calls[1][0] as PdfWorksheetRequest).includeAnswerKey).toBe(
      false
    );

    buttons.find((b) => extractNodeText(b) === 'Print')!.props.onClick!();
    renderPage({ grade: '5', u: 'unit-4', n: '3', s: '42' });
    expect(capturedPortalNode).not.toBeNull();
    const noKeyPrintHtml = renderToStaticMarkup(capturedPortalNode);
    expect(noKeyPrintHtml).not.toContain('Teacher Answer Key');
    for (const q of questions) {
      expect(noKeyPrintHtml).not.toContain(`>${q.expectedDisplay}<`);
    }
  });

  it('R2: omits Set # from Page 1 (Student Sheet & PDF subtitle) and displays Set # on Page 2 (Teacher Key & answerKeySubtitle)', async () => {
    vi.resetModules();
    const stateSlots: unknown[] = [];
    let stateIdx = 0;
    const downloadWorksheetPdf = vi.fn().mockResolvedValue({
      blob: new Blob(['%PDF-1.4'], { type: 'application/pdf' }),
      filename: 'word-problems.pdf',
    });
    let capturedPortalNode: ReactNode = null;

    vi.doMock('react', async () => {
      const actual = await vi.importActual<typeof import('react')>('react');
      return {
        ...actual,
        useState: (initial: unknown) => {
          const idx = stateIdx++;
          if (!(idx in stateSlots)) {
            stateSlots[idx] = typeof initial === 'function' ? (initial as () => unknown)() : initial;
          }
          const setSlot = (updater: unknown) => {
            stateSlots[idx] =
              typeof updater === 'function'
                ? (updater as (prev: unknown) => unknown)(stateSlots[idx])
                : updater;
          };
          return [stateSlots[idx], setSlot];
        },
        useRef: <T,>(initialValue: T) => ({ current: initialValue }),
        useEffect: vi.fn(),
        useMemo: <T,>(factory: () => T) => factory(),
        useCallback: <T,>(fn: T) => fn,
      };
    });

    vi.doMock('react-dom', async () => {
      const actual = await vi.importActual<typeof import('react-dom')>('react-dom');
      return {
        ...actual,
        flushSync: (fn: () => void) => fn(),
        createPortal: (node: ReactNode) => {
          capturedPortalNode = node;
          return null;
        },
      };
    });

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
        savePdfBlob: vi.fn(),
      };
    });

    vi.stubGlobal('document', { body: {} });
    vi.stubGlobal('window', {
      location: { href: 'https://elementarymath.org/#/word-problems?grade=5&u=unit-4&n=4&s=9876' },
      print: vi.fn(),
      setTimeout: vi.fn(() => 1),
      clearTimeout: vi.fn(),
    });

    const { WordProblemStudioPage: PrintTestPage } = await import('./WordProblemStudioPage.tsx');
    const renderPage = () => {
      stateIdx = 0;
      capturedPortalNode = null;
      return PrintTestPage({
        params: { grade: '5', u: 'unit-4', n: '4', s: '9876' },
        updateParams: vi.fn(),
      });
    };

    const tree = renderPage();
    const buttons = collectButtons(tree);

    // Cloud PDF request keeps Set # off subtitle (Page 1) and puts Set # on answerKeySubtitle (Page 2)
    await buttons.find((b) => extractNodeText(b).includes('Download PDF'))!.props.onClick!();
    const sentPayload = downloadWorksheetPdf.mock.calls[0][0] as PdfWorksheetRequest;
    expect(sentPayload.subtitle).toContain('Grade 5');
    expect(sentPayload.subtitle).not.toContain('Set #');
    expect(sentPayload.answerKeySubtitle).toContain('Set #9876');

    // Print sheet omits Set # on Page 1 and shows Set #9876 on Page 2
    buttons.find((b) => extractNodeText(b) === 'Print')!.props.onClick!();
    renderPage();
    expect(capturedPortalNode).not.toBeNull();
    const printHtml = renderToStaticMarkup(capturedPortalNode);
    const split = printHtml.split('Teacher Answer Key —');
    expect(split).toHaveLength(2);
    const [page1Html, page2Html] = split;
    expect(page1Html).toContain('Grade 5');
    expect(page1Html).not.toContain('Set #');
    expect(page2Html).toContain('Set #9876');
  });

  it('R3: Copy Student Link emits &student=1 (without key), and locked Student View hides builder/key/print/answers while keeping Read Aloud, math clues, Scratch Pad, and sticky guards intact', async () => {
    const studentUrl = buildStudentWordProblemUrl('https://elementarymath.org/#/word-problems?key=1', {
      grade: 5,
      topic: 'unit-4',
      count: 4,
      seed: 4242,
      theme: 'cooking',
      level: 'ell',
      lang: 'es',
    });
    expect(studentUrl).toBe(
      'https://elementarymath.org/#/word-problems?grade=5&u=unit-4&n=4&s=4242&theme=cooking&level=ell&lang=es&student=1'
    );
    expect(studentUrl).not.toContain('key=');

    const parsed = parseHash(new URL(studentUrl).hash);
    expect(parsed.path).toBe('/word-problems');
    expect(parsed.params.student).toBe('1');

    // 1. SSR check on locked student link (even if attacker appends &key=1)
    const questions = generateExitTicket('unit-4', 4, 4242);
    const studentHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(WordProblemStudioPage, {
          params: { ...parsed.params, key: '1' },
          updateParams: vi.fn(),
        })
      )
    );

    expect(studentHtml).toContain('Student View · Grade 5');
    expect(studentHtml).toContain('Highlight Math Clues');
    expect(studentHtml).toContain('Listen');
    expect(studentHtml).toContain(questions[0].prompt);
    expect(studentHtml).not.toMatch(/\sstyle\s*=/i);

    const forbiddenInStudentView = [
      'Show Answer Key',
      'Hide Answer Key',
      'Teacher Answer Key',
      'Include Teacher Answer Key (Page 2)',
      'Student Copy Only (No Key)',
      'Download PDF',
      'Print',
      'Copy Student Link',
      'Shuffle Problems',
      '1. Grade',
      '2. Topic',
      '3. Problem Count',
      'Story Language',
      'Set #4242',
      'Answer:',
    ];
    for (const label of forbiddenInStudentView) {
      expect(studentHtml).not.toContain(label);
    }
    for (const q of questions) {
      expect(studentHtml).not.toContain(`>${q.expectedDisplay}<`);
    }

    // 2. Stateful check: Copy Student Link, Highlight Math Clues in Student View, sticky lock, and handler guards
    vi.resetModules();
    const stateSlots: unknown[] = [];
    let stateIdx = 0;
    const effects: Array<() => unknown> = [];
    const writeText = vi.fn().mockResolvedValue(undefined);
    const setActiveSpeechText = vi.fn();
    const updateParams = vi.fn();
    const downloadWorksheetPdf = vi.fn();
    const generateWorksheetStories = vi.fn();
    let portalCalled = false;

    vi.doMock('react', async () => {
      const actual = await vi.importActual<typeof import('react')>('react');
      return {
        ...actual,
        useState: (initial: unknown) => {
          const idx = stateIdx++;
          if (!(idx in stateSlots)) {
            stateSlots[idx] = typeof initial === 'function' ? (initial as () => unknown)() : initial;
          }
          const setSlot = (updater: unknown) => {
            stateSlots[idx] =
              typeof updater === 'function'
                ? (updater as (prev: unknown) => unknown)(stateSlots[idx])
                : updater;
          };
          return [stateSlots[idx], setSlot];
        },
        useRef: <T,>(initialValue: T) => ({ current: initialValue }),
        useEffect: (fn: () => unknown) => {
          effects.push(fn);
        },
        useMemo: <T,>(factory: () => T) => factory(),
        useCallback: <T,>(fn: T) => fn,
      };
    });

    vi.doMock('react-dom', async () => {
      const actual = await vi.importActual<typeof import('react-dom')>('react-dom');
      return {
        ...actual,
        flushSync: (fn: () => void) => fn(),
        createPortal: () => {
          portalCalled = true;
          return null;
        },
      };
    });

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
        generateWorksheetStories,
      };
    });

    vi.stubGlobal('navigator', { clipboard: { writeText } });
    vi.stubGlobal('document', { body: {} });
    vi.stubGlobal('window', {
      location: { href: 'https://elementarymath.org/#/word-problems?grade=5&u=unit-4&n=4&s=4242' },
      print: vi.fn(),
      setTimeout: vi.fn(() => 1),
      clearTimeout: vi.fn(),
    });

    const { WordProblemStudioPage: InteractivePage } = await import('./WordProblemStudioPage.tsx');

    // First verify Copy Student Link from teacher view
    stateIdx = 0;
    effects.length = 0;
    let tree = InteractivePage({
      params: { grade: '5', u: 'unit-4', n: '4', s: '4242', theme: 'space', level: 'standard' },
      updateParams,
    });
    const copyBtn = collectButtons(tree).find((b) =>
      extractNodeText(b).includes('Copy Student Link')
    );
    expect(copyBtn).toBeDefined();
    await copyBtn!.props.onClick!();
    expect(writeText).toHaveBeenCalledWith(
      'https://elementarymath.org/#/word-problems?grade=5&u=unit-4&n=4&s=4242&theme=space&level=standard&student=1'
    );

    stateIdx = 0;
    effects.length = 0;
    tree = InteractivePage({
      params: { grade: '5', u: 'unit-4', n: '4', s: '4242', theme: 'space', level: 'standard' },
      updateParams,
    });
    expect(renderToStaticMarkup(tree)).toContain('Student Link Copied!');

    // Now simulate navigating in-tab to &student=1 -> sticky effect locks studentLinkLocked = true
    stateIdx = 0;
    effects.length = 0;
    InteractivePage({
      params: { grade: '5', u: 'unit-4', n: '4', s: '4242', student: '1' },
      updateParams,
    });
    // Run sticky student-lock effect (index 4) and speech summary effect (index 3)
    effects[3]?.();
    expect(setActiveSpeechText).toHaveBeenCalled();
    effects[4]?.();

    // Even if student=1 is removed from params in-tab, sticky studentLinkLocked keeps Student View locked!
    stateIdx = 0;
    effects.length = 0;
    const lockedAfterHashEdit = InteractivePage({
      params: { grade: '5', u: 'unit-4', n: '4', s: '4242', key: '1' },
      updateParams,
    });
    const lockedHtml = renderToStaticMarkup(lockedAfterHashEdit);
    expect(lockedHtml).toContain('Student View · Grade 5');
    expect(lockedHtml).not.toContain('Show Answer Key');
    expect(lockedHtml).not.toContain('Download PDF');
    expect(lockedHtml).not.toContain('Answer:');
    expect(portalCalled).toBe(false);

    // Highlight Math Clues still toggles cleanly in locked Student View without exposing answers
    const clueBtn = collectButtons(lockedAfterHashEdit).find((b) =>
      extractNodeText(b).includes('Highlight Math Clues')
    );
    expect(clueBtn).toBeDefined();
    clueBtn!.props.onClick!();
    stateIdx = 0;
    const highlightedTree = InteractivePage({
      params: { grade: '5', u: 'unit-4', n: '4', s: '4242' },
      updateParams,
    });
    const highlightedHtml = renderToStaticMarkup(highlightedTree);
    expect(highlightedHtml).toContain('aria-pressed="true"');
    expect(highlightedHtml).not.toContain('Answer:');
    expect(updateParams).not.toHaveBeenCalled();
    expect(downloadWorksheetPdf).not.toHaveBeenCalled();
    expect(generateWorksheetStories).not.toHaveBeenCalled();
  });

  it('R1: syncs remixed previewVisual, translates non-interactive choices, enforces per-problem activeLang guard, and localizes PrintSheet & PdfWorksheetRequest in Spanish', async () => {
    vi.resetModules();
    const downloadWorksheetPdf = vi.fn().mockResolvedValue({
      blob: new Blob(['%PDF-1.4'], { type: 'application/pdf' }),
      filename: 'word-problems-es.pdf',
    });
    const savePdfBlob = vi.fn();

    const gkCompareQuestions = generateExitTicket('gk-unit-2', 3, 202605);
    // Ensure index 0 is choice-based (mode === 0 for idx === 0 in buildGkUnit2)
    expect(gkCompareQuestions[0].inputKind).toBe('choice');
    const remixedPromptEs =
      'Grupo A tiene 4 balones y Grupo B tiene 7 trofeos. ¿El Grupo A tiene MÁS, MENOS o IGUAL que el Grupo B?';

    const { WordProblemPrintSheet: PrintSheetEs } = await import('./WordProblemStudioPage.tsx');
    const printEsHtml = renderToStaticMarkup(
      createElement(PrintSheetEs, {
        topic: 'gk-unit-2',
        title: 'Problemas de Kindergarten',
        subtitle: 'Unidad 2',
        theme: 'sports',
        language: 'es',
        problems: [
          {
            question: gkCompareQuestions[0],
            activePrompt: remixedPromptEs,
            cluePhrases: ['4 balones', '7 trofeos'],
            clueReason: 'Compara los dos grupos.',
            isRemixed: true,
          },
          {
            // Un-remixed card must stay English even when language === 'es'
            question: gkCompareQuestions[1],
            activePrompt: gkCompareQuestions[1].prompt,
            cluePhrases: [],
            clueReason: gkCompareQuestions[1].hint,
            isRemixed: false,
          },
        ],
        vocab: [{ term: 'Grupo', definition: 'Conjunto de objetos.' }],
        showKey: true,
      })
    );

    const [printStudentHtml, printKeyHtml] = printEsHtml.split('Clave de respuestas para docentes —');
    expect(printStudentHtml).toContain('Nombre:');
    expect(printStudentHtml).toContain('Fecha:');
    expect(printStudentHtml).toContain('Palabras matemáticas');
    expect(printStudentHtml).toContain('Grupo A: balones');
    expect(printStudentHtml).toContain('Grupo B: trofeos');
    expect(printStudentHtml).toContain('☐ Más');
    expect(printStudentHtml).toContain('☐ Menos');
    expect(printStudentHtml).toContain('☐ Igual');
    expect(printStudentHtml).toContain('Respuesta:');
    expect(printKeyHtml).toContain('Estrategia:');
    expect(printKeyHtml).toContain('>Más<');
    expect(printKeyHtml).toContain('Strategy:');
    expect(printEsHtml).not.toMatch(/\sstyle\s*=/i);

    vi.resetModules();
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
          // 1: highlightClues, 2: remixedById, 3: remixedMeta
          if (stateCall === 2) {
            return [
              {
                [gkCompareQuestions[0].id]: {
                  id: gkCompareQuestions[0].id,
                  scenario: remixedPromptEs,
                  cluePhrases: ['4 balones', '7 trofeos'],
                  clueReason: 'Compara los dos grupos.',
                  usedFallback: false,
                },
              },
              vi.fn(),
            ];
          }
          if (stateCall === 3) {
            return [{ theme: 'sports', readingLevel: 'ell', language: 'es' }, vi.fn()];
          }
          return [initial, vi.fn()];
        },
        useRef: <T,>(initialValue: T) => ({ current: initialValue }),
        useEffect: vi.fn(),
        useMemo: <T,>(factory: () => T) => factory(),
        useCallback: <T,>(fn: T) => fn,
      };
    });

    const { WordProblemStudioPage: CloudStudioEs } = await import('./WordProblemStudioPage.tsx');
    const tree = CloudStudioEs({
      params: { grade: '0', u: 'gk-unit-2', n: '3', s: '202605', theme: 'sports', level: 'ell', lang: 'es' },
      updateParams: vi.fn(),
    });
    const screenHtml = renderToStaticMarkup(tree);
    expect(screenHtml).toContain('Grupo A: balones');
    expect(screenHtml).toContain('Grupo B: trofeos');
    expect(screenHtml).toContain('>Más<');
    expect(screenHtml).toContain('>Menos<');
    expect(screenHtml).toContain('>Igual<');
    // Un-remixed question[2] remains English
    expect(screenHtml).toContain(gkCompareQuestions[2].prompt);
    expect(screenHtml).not.toMatch(/\sstyle\s*=/i);

    const pdfBtn = collectButtons(tree).find((b) => extractNodeText(b).includes('Download PDF'));
    expect(pdfBtn).toBeDefined();
    await pdfBtn!.props.onClick!();

    expect(downloadWorksheetPdf).toHaveBeenCalledTimes(1);
    const payload = downloadWorksheetPdf.mock.calls[0][0] as PdfWorksheetRequest;
    expect(payload.language).toBe('es');
    expect(payload.themeLabel).toBe('Deportes');
    expect(payload.readingLevelLabel).toBe('Apoyo ELL');
    expect(payload.directions).toContain('Lee cada problema');
    expect(payload.problems[0].choices).toEqual(['Más', 'Menos', 'Igual']);
    expect(payload.problems[0].workspace).toMatchObject({
      kind: 'k2-compare',
      labelA: 'Grupo A: balones',
      labelB: 'Grupo B: trofeos',
    });
  });
});
