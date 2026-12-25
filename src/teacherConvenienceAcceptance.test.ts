import { createElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppHeader } from './components/AppHeader.tsx';
import { ScratchPadOverlay } from './components/ScratchPadOverlay.tsx';
import { ClassroomProvider } from './context/ClassroomContext.tsx';
import { GRADE_LIST } from './data/curriculum.ts';
import { parseHash } from './hooks/useHashRoute.ts';
import { generateExitTicket, type ExitTicketGrade, type ExitTicketTopic } from './math/exitTicket.ts';
import {
  buildStudentWordProblemUrl,
  WordProblemPrintSheet,
  WordProblemStudioPage,
} from './pages/WordProblemStudioPage.tsx';
import type { PdfWorksheetRequest } from './services/cloudApi.ts';

type GenericEl = ReactElement<{
  id?: string;
  href?: string;
  hidden?: boolean;
  disabled?: boolean;
  className?: string;
  type?: string;
  'aria-label'?: string;
  'aria-pressed'?: boolean;
  'aria-expanded'?: boolean;
  'aria-controls'?: string;
  onClick?: (event?: unknown) => unknown;
  children?: ReactNode;
}>;

function collectByTag(node: ReactNode, tag: string, out: GenericEl[] = []): GenericEl[] {
  if (Array.isArray(node)) {
    for (const child of node) collectByTag(child, tag, out);
    return out;
  }
  if (!isValidElement(node)) return out;
  if (node.type === tag) out.push(node as GenericEl);
  const props = node.props as { children?: ReactNode };
  if (props?.children !== undefined) collectByTag(props.children, tag, out);
  return out;
}

function getText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(getText).join('');
  if (!isValidElement(node)) return '';
  const props = node.props as { children?: ReactNode };
  return props?.children !== undefined ? getText(props.children) : '';
}

function findButton(node: ReactNode, text: string): GenericEl | undefined {
  return collectByTag(node, 'button').find((b) => getText(b).includes(text));
}

function assertUiCompliance(html: string): void {
  expect(html).not.toMatch(/\sstyle\s*=/i);
  expect(html).not.toMatch(/\bbg-amber-600\b/);
  expect(html).not.toMatch(/\b(?:bg|border|text|ring|accent)-orange-/);
  expect(html).not.toMatch(/\b(?:Gemini|LLM|Amplify)\b|Powered by AI/i);
}

afterEach(() => {
  vi.doUnmock('react');
  vi.doUnmock('react-dom');
  vi.doUnmock('./context/ClassroomContext.tsx');
  vi.doUnmock('./components/SpeakButton.tsx');
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.resetModules();
});

describe('Teacher Convenience & Student Safety Black-Box Acceptance', () => {
  it('R1: hides on-screen answers on initial load across grades while defaulting PDF/print Teacher Answer Key (Page 2) ON with 1-click Student Copy Only toggle', async () => {
    const gradeCases: Array<{ grade: ExitTicketGrade; topic: ExitTicketTopic; seed: number }> = [
      { grade: 0, topic: 'gk-unit-1', seed: 101 },
      { grade: 1, topic: 'g1-unit-2', seed: 101 },
      { grade: 2, topic: 'g2-unit-2', seed: 303 },
      { grade: 3, topic: 'g3-unit-1', seed: 101 },
      { grade: 4, topic: 'g4-unit-3', seed: 202 },
      { grade: 5, topic: 'unit-4', seed: 42 },
    ];

    for (const { grade, topic, seed } of gradeCases) {
      const qs = generateExitTicket(topic, 4, seed);
      const html = renderToStaticMarkup(
        createElement(
          ClassroomProvider,
          null,
          createElement(WordProblemStudioPage, {
            params: { grade: grade === 0 ? 'k' : String(grade), u: topic, n: '4', s: String(seed), key: '1' },
            updateParams: vi.fn(),
          })
        )
      );

      assertUiCompliance(html);
      expect(html).not.toMatch(/role-emerald[^>]*>\s*Answer:/);
      expect(html).not.toContain('Strategy:');
      for (const q of qs) {
        expect(html).not.toContain(`Answer: ${q.expectedDisplay}`);
      }
      expect(html).toContain('Show Answer Key');
      expect(html).not.toContain('Hide Answer Key');
      expect(html).toContain('aria-label="PDF and print answer key option"');
      expect(html).toContain('Include Teacher Answer Key (Page 2)');
      expect(html).toContain('Student Copy Only (No Key)');
    }

    // Stateful end-to-end check with real cloudApi.ts -> fetch() boundary and WordProblemPrintSheet portal
    vi.resetModules();
    const stateSlots: unknown[] = [];
    let stateIdx = 0;
    let portalNode: ReactNode = null;
    const updateParams = vi.fn();
    const realSetTimeout = globalThis.setTimeout;
    const fetchMock = vi.fn().mockImplementation(async () =>
      new Response(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]), {
        status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': 'attachment; filename="grade-5-box-division.pdf"',
        },
      })
    );

    const RealURL = globalThis.URL;
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.elementarymath.org');
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(RealURL, 'createObjectURL').mockReturnValue('blob:mock-pdf');
    vi.spyOn(RealURL, 'revokeObjectURL').mockImplementation(() => {});
    const fakeAnchor = { href: '', download: '', rel: '', click: vi.fn(), remove: vi.fn() };
    vi.stubGlobal('document', {
      body: { appendChild: vi.fn() },
      createElement: vi.fn(() => fakeAnchor),
    });
    vi.stubGlobal('window', {
      location: { href: 'https://elementarymath.org/#/word-problems?grade=5&u=unit-4&n=4&s=42' },
      print: vi.fn(),
      setTimeout: vi.fn(() => 1),
      clearTimeout: vi.fn(),
    });

    vi.doMock('react', async () => {
      const actual = await vi.importActual<typeof import('react')>('react');
      return {
        ...actual,
        useState: (initial: unknown) => {
          const idx = stateIdx++;
          if (!(idx in stateSlots)) {
            stateSlots[idx] = typeof initial === 'function' ? (initial as () => unknown)() : initial;
          }
          const setter = (updater: unknown) => {
            stateSlots[idx] =
              typeof updater === 'function'
                ? (updater as (prev: unknown) => unknown)(stateSlots[idx])
                : updater;
          };
          return [stateSlots[idx], setter];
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
          portalNode = node;
          return null;
        },
      };
    });

    vi.doMock('./context/ClassroomContext.tsx', () => ({
      useClassroom: () => ({
        playSound: vi.fn(),
        setActiveSpeechText: vi.fn(),
        speakNow: vi.fn(),
      }),
    }));

    const { WordProblemStudioPage: IntegratedStudio } = await import('./pages/WordProblemStudioPage.tsx');
    const renderStudio = (params: Record<string, string>) => {
      stateIdx = 0;
      portalNode = null;
      return IntegratedStudio({ params, updateParams });
    };

    // Initial load: on-screen key OFF, PDF/print Page 2 key ON
    let tree = renderStudio({ grade: '5', u: 'unit-4', n: '4', s: '42', key: '1' });
    const includeKeyBtn = findButton(tree, 'Include Teacher Answer Key (Page 2)');
    const studentOnlyBtn = findButton(tree, 'Student Copy Only (No Key)');
    const downloadBtn = findButton(tree, 'Download PDF');
    const printBtn = findButton(tree, 'Print');
    const screenKeyBtn = findButton(tree, 'Show Answer Key');

    expect(includeKeyBtn?.props['aria-pressed']).toBe(true);
    expect(studentOnlyBtn?.props['aria-pressed']).toBe(false);
    expect(screenKeyBtn?.props['aria-pressed']).toBe(false);
    expect(includeKeyBtn?.props.className).toContain('min-h-[44px]');
    expect(studentOnlyBtn?.props.className).toContain('min-h-[44px]');

    // Download PDF & Print while screen answers remain hidden -> both include Page 2 Answer Key
    downloadBtn!.props.onClick!();
    await new Promise((resolve) => realSetTimeout(resolve, 0));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const firstReq = JSON.parse(fetchMock.mock.calls[0][1].body as string) as PdfWorksheetRequest;
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.elementarymath.org/api/v1/pdf/worksheet');
    expect(firstReq.includeAnswerKey).toBe(true);

    printBtn!.props.onClick!();
    renderStudio({ grade: '5', u: 'unit-4', n: '4', s: '42' });
    const printWithKeyHtml = renderToStaticMarkup(portalNode);
    expect(printWithKeyHtml).toContain('Teacher Answer Key —');
    assertUiCompliance(printWithKeyHtml);

    // Toggle on-screen key ON -> reveals screen answers independently without touching PDF/print toggle or URL
    screenKeyBtn!.props.onClick!();
    expect(updateParams).not.toHaveBeenCalled();
    tree = renderStudio({ grade: '5', u: 'unit-4', n: '4', s: '42' });
    const screenRevealedHtml = renderToStaticMarkup(tree);
    expect(screenRevealedHtml).toContain('Hide Answer Key');
    expect(screenRevealedHtml).toContain('Answer:');
    expect(
      findButton(tree, 'Include Teacher Answer Key (Page 2)')?.props['aria-pressed']
    ).toBe(true);

    // 1-click switch to Student Copy Only (No Key) -> PDF and Print omit Page 2 even if screen key is ON
    findButton(tree, 'Student Copy Only (No Key)')!.props.onClick!();
    tree = renderStudio({ grade: '5', u: 'unit-4', n: '4', s: '42' });
    expect(
      findButton(tree, 'Include Teacher Answer Key (Page 2)')?.props['aria-pressed']
    ).toBe(false);
    expect(findButton(tree, 'Student Copy Only (No Key)')?.props['aria-pressed']).toBe(true);

    findButton(tree, 'Download PDF')!.props.onClick!();
    await new Promise((resolve) => realSetTimeout(resolve, 0));
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const secondReq = JSON.parse(fetchMock.mock.calls[1][1].body as string) as PdfWorksheetRequest;
    expect(secondReq.includeAnswerKey).toBe(false);

    findButton(tree, 'Print')!.props.onClick!();
    renderStudio({ grade: '5', u: 'unit-4', n: '4', s: '42' });
    expect(portalNode).not.toBeNull();
    const printNoKeyHtml = renderToStaticMarkup(portalNode);
    expect(printNoKeyHtml).not.toContain('Teacher Answer Key —');
    for (const q of generateExitTicket('unit-4', 4, 42)) {
      expect(printNoKeyHtml).not.toContain(`>${q.expectedDisplay}<`);
    }
  });

  it('R2: omits Set # from Page 1 (Student Sheet and PDF subtitle) and displays Set # only on Page 2 (Teacher Key)', async () => {
    const questions = generateExitTicket('g4-unit-6', 3, 7331);
    const problems = questions.map((q) => ({
      question: q,
      activePrompt: q.prompt,
      cluePhrases: [],
      clueReason: q.hint,
      isRemixed: false,
    }));

    // 1. Direct PrintSheet check (with Key ON and with Key OFF)
    const printHtml = renderToStaticMarkup(
      createElement(WordProblemPrintSheet, {
        topic: 'g4-unit-6',
        title: 'Grade 4 Word Problems — Multi-Digit Ops',
        subtitle: 'Grade 4 · Multi-Digit Operations (4.NBT.B.4–6)',
        keySubtitle: 'Grade 4 · Multi-Digit Operations (4.NBT.B.4–6) · Set #7331',
        problems,
        vocab: [],
        showKey: true,
      })
    );
    const pages = printHtml.split('Teacher Answer Key —');
    expect(pages).toHaveLength(2);
    expect(pages[0]).toContain('Grade 4 · Multi-Digit Operations');
    expect(pages[0]).not.toContain('Set #');
    expect(pages[1]).toContain('Set #7331');

    const studentOnlyPrintHtml = renderToStaticMarkup(
      createElement(WordProblemPrintSheet, {
        topic: 'g4-unit-6',
        title: 'Grade 4 Word Problems — Multi-Digit Ops',
        subtitle: 'Grade 4 · Multi-Digit Operations (4.NBT.B.4–6)',
        keySubtitle: 'Grade 4 · Multi-Digit Operations (4.NBT.B.4–6) · Set #7331',
        problems,
        vocab: [],
        showKey: false,
      })
    );
    expect(studentOnlyPrintHtml).not.toContain('Set #');
    expect(studentOnlyPrintHtml).not.toContain('Teacher Answer Key —');

    // 2. Integrated WordProblemStudioPage -> cloudApi PDF HTTP payload check
    vi.resetModules();
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(new Uint8Array([0x25, 0x50, 0x44, 0x46]), {
        status: 200,
        headers: { 'Content-Type': 'application/pdf' },
      })
    );
    const RealURL = globalThis.URL;
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.elementarymath.org');
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(RealURL, 'createObjectURL').mockReturnValue('blob:x');
    vi.spyOn(RealURL, 'revokeObjectURL').mockImplementation(() => {});
    vi.stubGlobal('document', {
      body: { appendChild: vi.fn() },
      createElement: vi.fn(() => ({ href: '', download: '', rel: '', click: vi.fn(), remove: vi.fn() })),
    });
    vi.stubGlobal('window', {
      location: { href: 'https://elementarymath.org/#/word-problems?grade=4&u=g4-unit-6&n=3&s=7331' },
      print: vi.fn(),
      setTimeout: vi.fn(() => 1),
      clearTimeout: vi.fn(),
    });
    vi.doMock('react', async () => {
      const actual = await vi.importActual<typeof import('react')>('react');
      return {
        ...actual,
        useState: (initial: unknown) => [
          typeof initial === 'function' ? (initial as () => unknown)() : initial,
          vi.fn(),
        ],
        useRef: <T,>(initialValue: T) => ({ current: initialValue }),
        useEffect: vi.fn(),
        useMemo: <T,>(factory: () => T) => factory(),
        useCallback: <T,>(fn: T) => fn,
      };
    });
    vi.doMock('./context/ClassroomContext.tsx', () => ({
      useClassroom: () => ({
        playSound: vi.fn(),
        setActiveSpeechText: vi.fn(),
        speakNow: vi.fn(),
      }),
    }));

    const { WordProblemStudioPage: Page } = await import('./pages/WordProblemStudioPage.tsx');
    const tree = Page({
      params: { grade: '4', u: 'g4-unit-6', n: '3', s: '7331' },
      updateParams: vi.fn(),
    });
    await findButton(tree, 'Download PDF')!.props.onClick!();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const pdfPayload = JSON.parse(fetchMock.mock.calls[0][1].body as string) as PdfWorksheetRequest;
    expect(pdfPayload.subtitle).toContain('Grade 4');
    expect(pdfPayload.subtitle).not.toContain('Set #');
    expect(pdfPayload.answerKeySubtitle).toContain('Set #7331');
  });

  it('R3: Copy Student Link generates &student=1, and locked Student View hides builder/key/print controls while keeping reading, Read Aloud, math clues, and Scratch Pad active', async () => {
    const shareUrl = buildStudentWordProblemUrl('https://elementarymath.org/#/word-problems?key=1', {
      grade: 5,
      topic: 'unit-4',
      count: 4,
      seed: 5511,
      theme: 'nature',
      level: 'ell',
      lang: 'en',
    });
    expect(shareUrl).toContain('&student=1');
    expect(shareUrl).not.toContain('key=');

    const parsed = parseHash(new URL(shareUrl).hash);
    expect(parsed.path).toBe('/word-problems');
    expect(parsed.params.student).toBe('1');

    // Integrated shell check: AppHeader + WordProblemStudioPage + ScratchPadOverlay inside ClassroomProvider
    // Note: WordProblemStudioPage uses standard scratchPadPolicy (never 'off'), so Scratch Pad & Read Aloud stay active
    const integratedStudentHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(
          'div',
          null,
          createElement(AppHeader, {
            title: 'Word Problem & PDF Studio',
            subtitle: 'Themed Story Studio',
            showBack: true,
            onBack: vi.fn(),
            shareUrl,
          }),
          createElement(WordProblemStudioPage, {
            params: { ...parsed.params, key: '1' },
            updateParams: vi.fn(),
          }),
          createElement(ScratchPadOverlay)
        )
      )
    );

    assertUiCompliance(integratedStudentHtml);
    // Header Read Aloud & Scratch Pad remain accessible
    expect(integratedStudentHtml).toContain('Read');
    expect(integratedStudentHtml).toContain('Aloud');
    expect(integratedStudentHtml).toContain('Scratch Pad');
    expect(integratedStudentHtml).toContain('aria-label="Scratch Pad Closed — click to open"');

    // Student View badge, prompts, Listen button, and Highlight Math Clues are present
    expect(integratedStudentHtml).toContain('Student View · Grade 5');
    expect(integratedStudentHtml).toContain('Highlight Math Clues');
    expect(integratedStudentHtml).toContain('Listen');
    const questions = generateExitTicket('unit-4', 4, 5511);
    for (const q of questions) {
      expect(integratedStudentHtml).toContain(q.prompt);
      expect(integratedStudentHtml).not.toContain(`>${q.expectedDisplay}<`);
    }

    // Builder controls, Print/PDF, Answer Key toggles, and Set # are completely absent
    expect(integratedStudentHtml).not.toMatch(/role-emerald[^>]*>\s*Answer:/);
    expect(integratedStudentHtml).not.toContain('>Theme<');
    for (const forbidden of [
      '1. Grade',
      '2. Topic',
      '3. Problem Count',
      'Shuffle Problems',
      'Reading Level',
      'Story Language',
      'Include Teacher Answer Key (Page 2)',
      'Student Copy Only (No Key)',
      'Download PDF',
      'Print',
      'Copy Student Link',
      'Show Answer Key',
      'Hide Answer Key',
      'Teacher Answer Key',
      'Set #5511',
    ]) {
      expect(integratedStudentHtml).not.toContain(forbidden);
    }

    // Verify Read Aloud speech wiring, Highlight Math Clues toggle, and sticky lock even if &student=1 is removed from params
    vi.resetModules();
    const stateSlots: unknown[] = [];
    let stateIdx = 0;
    const effects: Array<() => unknown> = [];
    const setActiveSpeechText = vi.fn();
    const speakNow = vi.fn();
    const updateParams = vi.fn();
    const writeText = vi.fn().mockResolvedValue(undefined);
    let portalTriggered = false;

    vi.stubEnv('VITE_API_BASE_URL', 'https://api.elementarymath.org');
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    vi.stubGlobal('document', { body: {} });
    vi.stubGlobal('window', {
      location: { href: shareUrl },
      print: vi.fn(),
      setTimeout: vi.fn(() => 1),
      clearTimeout: vi.fn(),
    });

    vi.doMock('react', async () => {
      const actual = await vi.importActual<typeof import('react')>('react');
      return {
        ...actual,
        useState: (initial: unknown) => {
          const idx = stateIdx++;
          if (!(idx in stateSlots)) {
            stateSlots[idx] = typeof initial === 'function' ? (initial as () => unknown)() : initial;
          }
          const setter = (updater: unknown) => {
            stateSlots[idx] =
              typeof updater === 'function'
                ? (updater as (prev: unknown) => unknown)(stateSlots[idx])
                : updater;
          };
          return [stateSlots[idx], setter];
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
          portalTriggered = true;
          return null;
        },
      };
    });

    vi.doMock('./context/ClassroomContext.tsx', () => ({
      useClassroom: () => ({
        playSound: vi.fn(),
        setActiveSpeechText,
        speakNow,
      }),
    }));

    const { WordProblemStudioPage: LockedPage } = await import('./pages/WordProblemStudioPage.tsx');

    // First verify Copy Student Link button in Teacher view copies a &student=1 URL
    stateIdx = 0;
    effects.length = 0;
    const teacherTree = LockedPage({
      params: { grade: '5', u: 'unit-4', n: '4', s: '5511', theme: 'nature', level: 'ell' },
      updateParams,
    });
    const copyStudentBtn = findButton(teacherTree, 'Copy Student Link');
    expect(copyStudentBtn).toBeDefined();
    await copyStudentBtn!.props.onClick!();
    expect(writeText).toHaveBeenCalledWith(shareUrl);

    // Mount fresh with &student=1 -> sticky lock captures studentLinkLocked = true & speech summary updates
    stateSlots.length = 0;
    stateIdx = 0;
    effects.length = 0;
    const initialTree = LockedPage({ params: { ...parsed.params }, updateParams });
    effects[3]?.();
    expect(setActiveSpeechText).toHaveBeenCalledTimes(1);
    expect(setActiveSpeechText.mock.calls[0][0]).toContain(questions[0].prompt);
    effects[4]?.();

    // Even if hash params later strip student=1 and add key=1, answers & builder stay locked out
    stateIdx = 0;
    effects.length = 0;
    const strippedTree = LockedPage({
      params: { grade: '5', u: 'unit-4', n: '4', s: '5511', key: '1' },
      updateParams,
    });
    const strippedHtml = renderToStaticMarkup(strippedTree);
    expect(strippedHtml).toContain('Student View · Grade 5');
    expect(strippedHtml).not.toContain('Show Answer Key');
    expect(strippedHtml).not.toContain('Download PDF');
    expect(strippedHtml).not.toContain('Answer:');
    expect(portalTriggered).toBe(false);

    // Highlight Math Clues toggles in Student View and shows Strategy note without revealing expectedDisplay
    const clueBtn = findButton(initialTree, 'Highlight Math Clues');
    expect(clueBtn).toBeDefined();
    expect(clueBtn!.props['aria-pressed']).toBe(false);
    clueBtn!.props.onClick!();

    stateIdx = 0;
    const highlightedTree = LockedPage({ params: { ...parsed.params }, updateParams });
    const highlightedHtml = renderToStaticMarkup(highlightedTree);
    expect(findButton(highlightedTree, 'Highlight Math Clues')?.props['aria-pressed']).toBe(true);
    expect(highlightedHtml).toContain('<mark');
    expect(highlightedHtml).toContain('Strategy:');
    expect(highlightedHtml).not.toContain('Answer:');
    for (const q of questions) {
      expect(highlightedHtml).not.toContain(`>${q.expectedDisplay}<`);
    }
    expect(updateParams).not.toHaveBeenCalled();
  });

  it('R4: Homepage keeps For Students Grade 1/2/3/4/5 hubs prominent below the Hero and collapses Teacher Prep & Print Tools directly above Standards & Skill Search', async () => {
    // 1. Integrated App render at default homepage route (#/)
    vi.resetModules();
    vi.stubGlobal('window', {
      location: { href: 'https://elementarymath.org/#/', hash: '#/', innerWidth: 1280 },
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      scrollTo: vi.fn(),
    });
    const { default: App } = await import('./App.tsx');
    const appHtml = renderToStaticMarkup(createElement(App));
    assertUiCompliance(appHtml);

    // Verify top-to-bottom section separation in integrated homepage
    const sections = appHtml.match(/<section\b[^>]*>[\s\S]*?<\/section>/g) ?? [];
    expect(sections.length).toBeGreaterThanOrEqual(6);

    const heroSection = sections[0];
    const studentHubsSection = sections[1];
    const teacherToolsSection = sections[2];
    const searchSection = sections[3];

    expect(heroSection).toContain('Elementary Math');
    expect(heroSection).not.toContain('Exit Ticket Builder');
    expect(heroSection).not.toContain('Word Problem &amp; PDF Studio');

    expect(studentHubsSection).toContain('For Students');
    expect(studentHubsSection).toContain('Choose Your Grade Studio Hub');
    expect(studentHubsSection).toContain('All (K–5)');
    expect(studentHubsSection).toContain('Primary (K–2)');
    expect(studentHubsSection).toContain('Upper (3–5)');
    for (const grade of GRADE_LIST) {
      expect(studentHubsSection).toContain(`${grade.label} Math`);
    }

    expect(teacherToolsSection).toContain('For Teachers');
    expect(teacherToolsSection).toContain('Teacher Prep &amp; Print Tools');
    expect(teacherToolsSection).toContain('aria-expanded="false"');
    expect(teacherToolsSection).toMatch(/id="teacher-prep-tools-panel"[^>]*hidden/);
    expect(searchSection).toContain('aria-label="Search standards and skills"');

    // 2. Interactive LaunchPage check: expanding Teacher Prep & Print Tools reveals & routes all 3 teacher tools
    vi.resetModules();
    const stateSlots: unknown[] = [];
    let stateIdx = 0;
    const onNavigate = vi.fn();

    vi.doMock('react', async () => {
      const actual = await vi.importActual<typeof import('react')>('react');
      return {
        ...actual,
        useState: (initial: unknown) => {
          const idx = stateIdx++;
          if (!(idx in stateSlots)) {
            stateSlots[idx] = typeof initial === 'function' ? (initial as () => unknown)() : initial;
          }
          const setter = (updater: unknown) => {
            stateSlots[idx] =
              typeof updater === 'function'
                ? (updater as (prev: unknown) => unknown)(stateSlots[idx])
                : updater;
          };
          return [stateSlots[idx], setter];
        },
      };
    });
    vi.doMock('./context/ClassroomContext.tsx', () => ({
      useClassroom: () => ({ playSound: vi.fn() }),
    }));

    const { LaunchPage: InteractiveLaunch } = await import('./pages/LaunchPage.tsx');
    const renderHome = () => {
      stateIdx = 0;
      return InteractiveLaunch({ onNavigate });
    };

    let tree = renderHome();
    const toggleBtn = collectByTag(tree, 'button').find(
      (b) => b.props['aria-controls'] === 'teacher-prep-tools-panel'
    );
    expect(toggleBtn).toBeDefined();
    expect(toggleBtn!.props['aria-expanded']).toBe(false);

    toggleBtn!.props.onClick!({});
    tree = renderHome();
    const expandedToggle = collectByTag(tree, 'button').find(
      (b) => b.props['aria-controls'] === 'teacher-prep-tools-panel'
    );
    expect(expandedToggle!.props['aria-expanded']).toBe(true);

    const panel = collectByTag(tree, 'div').find((d) => d.props.id === 'teacher-prep-tools-panel');
    expect(panel).toBeDefined();
    expect(panel!.props.hidden).toBe(false);

    const panelHtml = renderToStaticMarkup(panel!);
    assertUiCompliance(panelHtml);

    findButton(panel!, 'Word Problem & PDF Studio')!.props.onClick!({});
    expect(onNavigate).toHaveBeenLastCalledWith('/word-problems');

    findButton(panel!, 'Open Review Packet Builder')!.props.onClick!({});
    expect(onNavigate).toHaveBeenLastCalledWith('/review-packet');

    findButton(panel!, 'Exit Ticket Builder')!.props.onClick!({});
    expect(onNavigate).toHaveBeenLastCalledWith('/exit-ticket');
  });
});
