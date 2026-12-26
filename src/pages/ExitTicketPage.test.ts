import { createElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ClassroomProvider } from '../context/ClassroomContext.tsx';
import { parseHash } from '../hooks/useHashRoute.ts';
import { generateExitTicket, type ExitTicketTopic } from '../math/exitTicket.ts';
import type { PdfWorksheetRequest } from '../services/cloudApi.ts';
import {
  buildStudentExitTicketUrl,
  ExitTicketPage,
  ExitTicketPrintSheet,
  getExitTicketQuickInsertSpec,
  getExitTicketUiFlags,
  parseExitTicketRouteState,
  resolveExitTicketRouteSync,
  supportsExitTicketKeypad,
} from './ExitTicketPage.tsx';

const FIXED_TOPIC = 'unit-4' as const;
const FIXED_GRADE = 5 as const;
const FIXED_COUNT = 3 as const;
const FIXED_SEED = 4242;

describe('ExitTicketPage student link isolation', () => {
  afterEach(() => {
    vi.doUnmock('react');
    vi.doUnmock('../context/ClassroomContext.tsx');
    vi.resetModules();
  });

  it('isolates generated student link round-trip (buildStudentExitTicketUrl -> parseHash -> ExitTicketPage SSR)', () => {
    const studentUrl = buildStudentExitTicketUrl(
      'https://elementarymath.org/',
      FIXED_GRADE,
      FIXED_TOPIC,
      FIXED_COUNT,
      FIXED_SEED
    );
    expect(studentUrl).toBe('https://elementarymath.org/#/exit-ticket?grade=5&u=unit-4&n=3&s=4242&go=1');

    const parsed = parseHash(new URL(studentUrl).hash);
    expect(parsed.path).toBe('/exit-ticket');
    expect(parsed.params).toEqual({
      grade: '5',
      u: 'unit-4',
      n: '3',
      s: '4242',
      go: '1',
    });

    const questions = generateExitTicket(FIXED_TOPIC, FIXED_COUNT, FIXED_SEED);
    expect(questions).toHaveLength(FIXED_COUNT);

    const html = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(ExitTicketPage, {
          params: parsed.params,
          updateParams: vi.fn(),
        })
      )
    );

    // Student status pill and active question prompt are rendered
    expect(html).toContain(`Exit Ticket · Grade ${FIXED_GRADE}`);
    expect(html).toContain(`Set #${FIXED_SEED}`);
    expect(html).toContain(questions[0].prompt);
    expect(html).toContain(`0 / ${FIXED_COUNT} Solved`);

    // Teacher builder, mode toggle, QR share, and answer-key surfaces must be completely absent
    const forbiddenControls = [
      'Teacher Builder',
      'Show Answer Key',
      'Hide Answer Key',
      'Teacher Answer Key',
      'Print Exit Ticket',
      'Download PDF',
      'Back to Teacher Builder',
      'Show QR Code',
      'role-emerald',
    ];
    for (const label of forbiddenControls) {
      expect(html).not.toContain(label);
    }

    // None of the generated answer strings should appear anywhere in the student HTML
    for (const q of questions) {
      expect(q.prompt).not.toContain(q.expectedDisplay);
      expect(html).not.toContain(q.expectedDisplay);
    }

    // Strict CSP: zero inline style= attributes
    expect(html).not.toMatch(/\sstyle\s*=/i);
  });

  it('retains Teacher Builder controls and mode toggle on normal teacher route without go=1', () => {
    const html = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(ExitTicketPage, {
          params: {
            grade: String(FIXED_GRADE),
            u: FIXED_TOPIC,
            n: String(FIXED_COUNT),
            s: String(FIXED_SEED),
          },
          updateParams: vi.fn(),
        })
      )
    );

    const expectedTeacherControls = [
      'Teacher Builder',
      'Student Check',
      'Show Answer Key',
      'Copy Student Link',
      'Show QR Code',
      'Start Student Check',
      'Print Exit Ticket',
      'Exit Ticket Builder',
      '4. Student Scratch Pad',
      'Focus Mode',
      'Off',
    ];
    for (const label of expectedTeacherControls) {
      expect(html).toContain(label);
    }
    expect(html.indexOf('Copy Student Link')).toBeLessThan(html.indexOf('Show QR Code'));
    expect(html).not.toMatch(/\sstyle\s*=/i);
  });

  it('wires Show QR Code in Teacher Builder with locked student URL (&go=1) and Focus Mode / Scratch Pad Off subtitle', async () => {
    const inspectBuilderQr = async (params: Record<string, string>) => {
      vi.resetModules();
      const setQrOpen = vi.fn();
      let booleanCallIdx = 0;

      vi.doMock('react', async () => {
        const actual = await vi.importActual<typeof import('react')>('react');
        return {
          ...actual,
          useState: <T,>(initialState: T | (() => T)) => {
            const resolved =
              typeof initialState === 'function' ? (initialState as () => T)() : initialState;
            if (typeof resolved === 'boolean') {
              booleanCallIdx += 1;
              // 1: studentMode, 2: studentLinkLocked, 3: showKey, 4: copiedLink, 5: qrOpen
              if (booleanCallIdx === 5) {
                return [true as unknown as T, setQrOpen];
              }
            }
            return [resolved, vi.fn()];
          },
          useRef: <T,>(initialValue: T) => ({ current: initialValue }),
          useEffect: vi.fn(),
          useMemo: <T,>(factory: () => T) => factory(),
          useCallback: <T,>(fn: T) => fn,
        };
      });

      vi.doMock('../context/ClassroomContext.tsx', () => ({
        useClassroom: () => ({
          playSound: vi.fn(),
          registerKeypadHandler: vi.fn(),
          setActiveSpeechText: vi.fn(),
          speakNow: vi.fn(),
          clearScratchPad: vi.fn(),
          setScratchPadPolicy: vi.fn(),
        }),
      }));

      const { QrShareModal: IsolatedQrShareModal } = await import('../components/QrShareModal.tsx');
      const { ExitTicketPage: IsolatedExitTicketPage } = await import('./ExitTicketPage.tsx');
      const tree = IsolatedExitTicketPage({
        params,
        updateParams: vi.fn(),
      });

      const findNodes = <T,>(
        node: ReactNode,
        match: (el: ReactElement) => boolean,
        out: T[] = []
      ): T[] => {
        if (Array.isArray(node)) {
          for (const child of node) findNodes(child, match, out);
          return out;
        }
        if (!isValidElement(node)) return out;
        if (match(node)) out.push(node as unknown as T);
        const props = node.props as { children?: ReactNode };
        if (props?.children !== undefined) findNodes(props.children, match, out);
        return out;
      };

      const buttons = findNodes<ReactElement<{ onClick?: () => void; children?: ReactNode }>>(
        tree,
        (el) => el.type === 'button'
      );
      const getText = (n: ReactNode): string => {
        if (typeof n === 'string' || typeof n === 'number') return String(n);
        if (Array.isArray(n)) return n.map(getText).join('');
        if (!isValidElement(n)) return '';
        const p = n.props as { children?: ReactNode };
        return p?.children !== undefined ? getText(p.children) : '';
      };

      const copyIdx = buttons.findIndex((b) => getText(b).includes('Copy Student Link'));
      const qrIdx = buttons.findIndex((b) => getText(b).includes('Show QR Code'));
      expect(copyIdx).toBeGreaterThan(-1);
      expect(qrIdx).toBe(copyIdx + 1);

      buttons[qrIdx].props.onClick!();
      expect(setQrOpen).toHaveBeenCalledWith(true);

      const modals = findNodes<
        ReactElement<{ open: boolean; url: string; title: string; subtitle?: string }>
      >(tree, (el) => el.type === IsolatedQrShareModal);
      expect(modals).toHaveLength(1);
      return modals[0].props;
    };

    const focusModal = await inspectBuilderQr({
      grade: '5',
      u: 'unit-4',
      n: '3',
      s: '4242',
    });
    expect(focusModal.open).toBe(true);
    expect(focusModal.title).toBe('Grade 5 Exit Ticket');
    expect(focusModal.url).toContain('#/exit-ticket?grade=5&u=unit-4&n=3&s=4242&go=1');
    expect(focusModal.url).not.toContain('&pad=off');
    expect(focusModal.subtitle).toContain('Set #4242');
    expect(focusModal.subtitle).toContain('Focus Mode');

    const padOffModal = await inspectBuilderQr({
      grade: '3',
      u: 'g3-unit-2',
      n: '4',
      s: '1357',
      pad: 'off',
    });
    expect(padOffModal.open).toBe(true);
    expect(padOffModal.title).toBe('Grade 3 Exit Ticket');
    expect(padOffModal.url).toContain('#/exit-ticket?grade=3&u=g3-unit-2&n=4&s=1357&go=1&pad=off');
    expect(padOffModal.subtitle).toContain('Set #1357');
    expect(padOffModal.subtitle).toContain('Scratch Pad Off');
  });

  it('gates Page-2 Teacher Answer Key in ExitTicketPrintSheet via includeAnswerKey', () => {
    const questions = generateExitTicket(FIXED_TOPIC, FIXED_COUNT, FIXED_SEED);

    const withKeyHtml = renderToStaticMarkup(
      createElement(ExitTicketPrintSheet, {
        topicLabel: 'Unit 4 · Multiplication & Box Division',
        questions,
        includeAnswerKey: true,
      })
    );
    expect(withKeyHtml).toContain('Teacher Answer Key');
    for (const q of questions) {
      expect(withKeyHtml).toContain(q.prompt);
      expect(withKeyHtml).toContain(q.expectedDisplay);
    }

    const withoutKeyHtml = renderToStaticMarkup(
      createElement(ExitTicketPrintSheet, {
        topicLabel: 'Unit 4 · Multiplication & Box Division',
        questions,
        includeAnswerKey: false,
      })
    );
    expect(withoutKeyHtml).not.toContain('Teacher Answer Key');
    for (const q of questions) {
      expect(withoutKeyHtml).toContain(q.prompt);
      expect(withoutKeyHtml).not.toContain(q.expectedDisplay);
    }
  });

  it('renders structured compact print visuals across topics in ExitTicketPrintSheet without leaking expectedDisplay or inline styles', () => {
    const topicsToCheck: ExitTicketTopic[] = ['unit-7', 'unit-4', 'unit-1', 'g3-unit-5', 'g4-unit-7'];
    for (const topic of topicsToCheck) {
      const questions = generateExitTicket(topic, 5, 202605);
      const html = renderToStaticMarkup(
        createElement(ExitTicketPrintSheet, {
          topic,
          topicLabel: topic,
          questions,
          includeAnswerKey: false,
        })
      );
      expect(html, `${topic} should render compact-print-visual`).toContain('compact-print-visual');
      expect(html, `${topic} must have zero style= attributes`).not.toMatch(/\sstyle\s*=/i);
      const cards = html.split('<div class="print-card rounded-xl border-2 border-slate-400 p-3">').slice(1);
      expect(cards).toHaveLength(questions.length);
      for (let i = 0; i < questions.length; i++) {
        const q = questions[i];
        const cardHtml = cards[i];
        if (!q.prompt.includes(q.expectedDisplay)) {
          expect(cardHtml, `${topic} #${i + 1} leaked >${q.expectedDisplay}<`).not.toContain(
            `>${q.expectedDisplay}<`
          );
        }
      }
    }
  });

  it('populates PdfProblem.workspace via deriveTopicPdfWorkspace in handleDownloadPdf', async () => {
    vi.resetModules();
    const downloadWorksheetPdf = vi.fn().mockResolvedValue({
      blob: new Blob(['%PDF-1.4'], { type: 'application/pdf' }),
      filename: 'exit-ticket.pdf',
    });
    const savePdfBlob = vi.fn();

    vi.doMock('react', async () => {
      const actual = await vi.importActual<typeof import('react')>('react');
      return {
        ...actual,
        useState: <T,>(initialState: T | (() => T)) => [
          typeof initialState === 'function' ? (initialState as () => T)() : initialState,
          vi.fn(),
        ],
        useRef: <T,>(initialValue: T) => ({ current: initialValue }),
        useEffect: vi.fn(),
        useMemo: <T,>(factory: () => T) => factory(),
        useCallback: <T,>(fn: T) => fn,
      };
    });

    vi.doMock('../context/ClassroomContext.tsx', () => ({
      useClassroom: () => ({
        playSound: vi.fn(),
        registerKeypadHandler: vi.fn(),
        setActiveSpeechText: vi.fn(),
        speakNow: vi.fn(),
        clearScratchPad: vi.fn(),
        setScratchPadPolicy: vi.fn(),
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

    const { ExitTicketPage: CloudExitTicketPage } = await import('./ExitTicketPage.tsx');
    const tree = CloudExitTicketPage({
      params: { grade: '5', u: 'unit-7', n: '3', s: '202605' },
      updateParams: vi.fn(),
    });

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
    expect(sentPayload.problems).toHaveLength(3);
    for (const prob of sentPayload.problems) {
      expect(prob.workspace).toBeDefined();
      expect(prob.workspace?.kind).toBe('coordinate-plane');
    }
  });

  it('omits Back to Teacher Builder when studentLinkLocked is true on completion and retains it in teacher preview', async () => {
    expect(
      getExitTicketUiFlags({
        studentMode: true,
        studentLinkLocked: true,
        allComplete: true,
        cloudEnabled: true,
      })
    ).toEqual({
      showModeToggle: false,
      showTeacherBuilder: false,
      showStudentRunner: true,
      showPrintButton: false,
      showDownloadPdfButton: false,
      showBackToBuilderOnComplete: false,
      includePrintAnswerKey: false,
      allowPrintPortal: false,
    });

    expect(
      getExitTicketUiFlags({
        studentMode: true,
        studentLinkLocked: false,
        allComplete: true,
        cloudEnabled: true,
      })
    ).toEqual({
      showModeToggle: true,
      showTeacherBuilder: false,
      showStudentRunner: true,
      showPrintButton: false,
      showDownloadPdfButton: false,
      showBackToBuilderOnComplete: true,
      includePrintAnswerKey: false,
      allowPrintPortal: false,
    });

    const renderCompletionHtml = async (options: {
      params: Record<string, string>;
      forceStudentMode?: boolean;
    }) => {
      vi.resetModules();
      let setCallIdx = 0;
      let booleanCallIdx = 0;

      vi.doMock('react', async () => {
        const actual = await vi.importActual<typeof import('react')>('react');
        return {
          ...actual,
          useState: <T,>(initialState: T | (() => T)) => {
            const resolved =
              typeof initialState === 'function' ? (initialState as () => T)() : initialState;
            if (resolved instanceof Set) {
              setCallIdx += 1;
              if (setCallIdx === 1) {
                return [new Set([0, 1, 2]) as unknown as T, vi.fn()];
              }
            }
            if (typeof resolved === 'boolean') {
              booleanCallIdx += 1;
              // 1st boolean state is studentMode, 2nd is studentLinkLocked
              if (options.forceStudentMode && booleanCallIdx === 1) {
                return [true as unknown as T, vi.fn()];
              }
            }
            return [resolved, vi.fn()];
          },
        };
      });

      vi.doMock('../context/ClassroomContext.tsx', () => ({
        useClassroom: () => ({
          playSound: vi.fn(),
          registerKeypadHandler: vi.fn(),
          setActiveSpeechText: vi.fn(),
          speakNow: vi.fn(),
          clearScratchPad: vi.fn(),
          setScratchPadPolicy: vi.fn(),
        }),
      }));

      const { ExitTicketPage: IsolatedExitTicketPage } = await import('./ExitTicketPage.tsx');
      return renderToStaticMarkup(
        createElement(IsolatedExitTicketPage, {
          params: options.params,
          updateParams: vi.fn(),
        })
      );
    };

    const lockedCompleteHtml = await renderCompletionHtml({
      params: {
        grade: String(FIXED_GRADE),
        u: FIXED_TOPIC,
        n: String(FIXED_COUNT),
        s: String(FIXED_SEED),
        go: '1',
      },
    });
    expect(lockedCompleteHtml).toContain('Exit Ticket Complete!');
    expect(lockedCompleteHtml).not.toContain('Back to Teacher Builder');
    expect(lockedCompleteHtml).not.toContain('Teacher Builder');

    const teacherPreviewCompleteHtml = await renderCompletionHtml({
      params: {
        grade: String(FIXED_GRADE),
        u: FIXED_TOPIC,
        n: String(FIXED_COUNT),
        s: String(FIXED_SEED),
      },
      forceStudentMode: true,
    });
    expect(teacherPreviewCompleteHtml).toContain('Exit Ticket Complete!');
    expect(teacherPreviewCompleteHtml).toContain('Back to Teacher Builder');
    expect(teacherPreviewCompleteHtml).toContain('Teacher Builder');
  });

  it('resolves route sync with StrictMode idempotency, external go=1 locking, sticky in-tab lock, and non-locking teacher preview', () => {
    const teacherParams = { grade: '5', u: 'unit-4', n: '3', s: '4242' };
    const teacherState = parseExitTicketRouteState(teacherParams);
    expect(teacherState).toEqual({
      grade: 5,
      topic: 'unit-4',
      count: 3,
      seed: 4242,
      isStudentLink: false,
      padSetting: 'focus',
      syncKey: '5|unit-4|3|4242|0|focus',
    });

    // 1. StrictMode / no-op idempotency
    expect(resolveExitTicketRouteSync(teacherParams, teacherState.syncKey, false)).toEqual({
      shouldSync: false,
      nextSyncKey: teacherState.syncKey,
    });

    // 2. External navigation/hashchange to a go=1 student link locks studentMode and studentLinkLocked (default focus)
    const studentParams = { grade: '5', u: 'unit-4', n: '3', s: '4242', go: '1' };
    const studentLockSync = resolveExitTicketRouteSync(studentParams, teacherState.syncKey, false);
    expect(studentLockSync).toEqual({
      shouldSync: true,
      nextSyncKey: '5|unit-4|3|4242|1|focus',
      grade: 5,
      topic: 'unit-4',
      count: 3,
      seed: 4242,
      studentMode: true,
      studentLinkLocked: true,
      padSetting: 'focus',
    });

    // 3. Sticky lock: removing go=1 in-tab after lock keeps studentLinkLocked=true & studentMode=true
    const removedGoSync = resolveExitTicketRouteSync(
      teacherParams,
      '5|unit-4|3|4242|1|focus',
      true,
      'focus'
    );
    expect(removedGoSync).toEqual({
      shouldSync: true,
      nextSyncKey: '5|unit-4|3|4242|0|focus',
      grade: 5,
      topic: 'unit-4',
      count: 3,
      seed: 4242,
      studentMode: true,
      studentLinkLocked: true,
      padSetting: 'focus',
    });

    // 4. Sticky pad=off lock: student stripping &pad=off or go=1 cannot re-enable Scratch Pad
    const offStudentUrl = buildStudentExitTicketUrl(
      'https://elementarymath.org/',
      FIXED_GRADE,
      FIXED_TOPIC,
      FIXED_COUNT,
      FIXED_SEED,
      'off'
    );
    expect(offStudentUrl).toBe('https://elementarymath.org/#/exit-ticket?grade=5&u=unit-4&n=3&s=4242&go=1&pad=off');
    expect(parseExitTicketRouteState(parseHash(new URL(offStudentUrl).hash).params).padSetting).toBe('off');

    const strippedPadSync = resolveExitTicketRouteSync(
      studentParams,
      '5|unit-4|3|4242|1|off',
      true,
      'off'
    );
    expect(strippedPadSync).toEqual({
      shouldSync: true,
      nextSyncKey: '5|unit-4|3|4242|1|focus',
      grade: 5,
      topic: 'unit-4',
      count: 3,
      seed: 4242,
      studentMode: true,
      studentLinkLocked: true,
      padSetting: 'off',
    });

    // 5. Internal teacher preview sets lastAppliedSyncKey before updateParams, so useEffect short-circuits without locking
    const internalPreviewSyncKey = '5|unit-4|3|4242|1|focus';
    expect(resolveExitTicketRouteSync(studentParams, internalPreviewSyncKey, false)).toEqual({
      shouldSync: false,
      nextSyncKey: internalPreviewSyncKey,
    });
  });

  it('supports keypad input and quick-insert helper buttons for time, fraction, and pair questions', () => {
    expect(supportsExitTicketKeypad('number')).toBe(true);
    expect(supportsExitTicketKeypad('decimal')).toBe(true);
    expect(supportsExitTicketKeypad('fraction')).toBe(true);
    expect(supportsExitTicketKeypad('pair')).toBe(true);
    expect(supportsExitTicketKeypad('time')).toBe(true);
    expect(supportsExitTicketKeypad('choice')).toBe(false);
    expect(supportsExitTicketKeypad(undefined)).toBe(false);

    expect(getExitTicketQuickInsertSpec('fraction')).toEqual({
      char: '/',
      ariaLabel: 'Insert fraction slash /',
    });
    expect(getExitTicketQuickInsertSpec('pair')).toEqual({
      char: ',',
      ariaLabel: 'Insert comma ,',
    });
    expect(getExitTicketQuickInsertSpec('time')).toEqual({
      char: ':',
      ariaLabel: 'Insert colon :',
    });
    expect(getExitTicketQuickInsertSpec('number')).toBeNull();
    expect(getExitTicketQuickInsertSpec('decimal')).toBeNull();
    expect(getExitTicketQuickInsertSpec('choice')).toBeNull();
    expect(getExitTicketQuickInsertSpec(undefined)).toBeNull();

    // Find a deterministic seed where the first Grade 3 Unit 6 question has inputKind === 'time'
    let timeSeed = 100001;
    while (generateExitTicket('g3-unit-6', 3, timeSeed)[0].inputKind !== 'time' && timeSeed < 100200) {
      timeSeed += 1;
    }
    const qs = generateExitTicket('g3-unit-6', 3, timeSeed);
    expect(qs[0].inputKind).toBe('time');

    const html = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(ExitTicketPage, {
          params: {
            grade: '3',
            u: 'g3-unit-6',
            n: '3',
            s: String(timeSeed),
            go: '1',
          },
          updateParams: vi.fn(),
        })
      )
    );

    expect(html).toContain('aria-label="Insert colon :"');
    expect(html).toContain('>:');
    expect(html).not.toMatch(/\sstyle\s*=/i);
  });

  it('supports Kindergarten falsy-zero (grade: 0, k, gk-unit-1) without dropping grade to Grade 5', () => {
    const syncRes = resolveExitTicketRouteSync(
      { grade: 'k', u: 'gk-unit-1', n: '3', s: '4242', go: '1' },
      'initial',
      false
    );
    expect(syncRes).toEqual({
      shouldSync: true,
      nextSyncKey: '0|gk-unit-1|3|4242|1|focus',
      grade: 0,
      topic: 'gk-unit-1',
      count: 3,
      seed: 4242,
      studentMode: true,
      studentLinkLocked: true,
      padSetting: 'focus',
    });

    const html = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(ExitTicketPage, {
          params: { grade: 'k', u: 'gk-unit-1', n: '3', s: '4242' },
          updateParams: vi.fn(),
        })
      )
    );
    expect(html).toContain('Kindergarten');
    expect(html).toContain('Counting &amp; Subitizing 1–10');
    expect(html).not.toMatch(/\sstyle\s*=/i);
  });

  it('parses ?topic=unit-2&go=1 identically to ?u=unit-2&go=1 across route state, sync, and student-locked SSR', () => {
    const uParams = { u: 'unit-2', s: '202605', go: '1' };
    const topicParams = { topic: 'unit-2', s: '202605', go: '1' };

    const uState = parseExitTicketRouteState(uParams);
    const topicState = parseExitTicketRouteState(topicParams);
    expect(topicState).toEqual(uState);
    expect(topicState).toEqual({
      grade: 5,
      topic: 'unit-2',
      count: 5,
      seed: 202605,
      isStudentLink: true,
      padSetting: 'focus',
      syncKey: '5|unit-2|5|202605|1|focus',
    });

    const uSync = resolveExitTicketRouteSync(uParams, 'initial', false);
    const topicSync = resolveExitTicketRouteSync(topicParams, 'initial', false);
    expect(topicSync).toEqual(uSync);
    expect(topicSync).toEqual({
      shouldSync: true,
      nextSyncKey: '5|unit-2|5|202605|1|focus',
      grade: 5,
      topic: 'unit-2',
      count: 5,
      seed: 202605,
      studentMode: true,
      studentLinkLocked: true,
      padSetting: 'focus',
    });

    // Idempotent when switching between topic= and canonical u= with identical values
    expect(resolveExitTicketRouteSync(uParams, topicState.syncKey, true)).toEqual({
      shouldSync: false,
      nextSyncKey: topicState.syncKey,
    });

    // SSR isolation matches ?u=unit-2&go=1 with zero teacher controls
    const topicHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(ExitTicketPage, {
          params: topicParams,
          updateParams: vi.fn(),
        })
      )
    );
    const uHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(ExitTicketPage, {
          params: uParams,
          updateParams: vi.fn(),
        })
      )
    );
    expect(topicHtml).toBe(uHtml);
    expect(topicHtml).toContain('Unit 2');
    expect(topicHtml).toContain('Set #202605');
    expect(topicHtml).not.toContain('Teacher Builder');
    expect(topicHtml).not.toContain('Show Answer Key');
    expect(topicHtml).not.toContain('Print Exit Ticket');
    expect(topicHtml).not.toMatch(/\sstyle\s*=/i);
  });
});
