import { createElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ClassroomProvider } from '../context/ClassroomContext.tsx';
import { getRouteMeta, REVIEW_PACKET_PATH } from '../data/curriculum.ts';
import { parseHash } from '../hooks/useHashRoute.ts';
import { generateReviewPacket } from '../math/reviewPacket.ts';
import type { PdfWorksheetRequest } from '../services/cloudApi.ts';
import { GradeHubPage } from './GradeHubPage.tsx';
import {
  buildReviewPacketUrl,
  ReviewPacketPage,
  ReviewPacketPrintSheet,
  toggleReviewUnitSelection,
} from './ReviewPacketPage.tsx';

function collectNodes<T = ReactElement>(
  node: ReactNode,
  match: (el: ReactElement) => boolean,
  out: T[] = []
): T[] {
  if (Array.isArray(node)) {
    for (const child of node) collectNodes(child, match, out);
    return out;
  }
  if (!isValidElement(node)) return out;
  if (match(node)) out.push(node as unknown as T);
  const props = node.props as { children?: ReactNode };
  if (props?.children !== undefined) collectNodes(props.children, match, out);
  return out;
}

function getText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(getText).join('');
  if (!isValidElement(node)) return '';
  const props = node.props as { children?: ReactNode };
  return props?.children !== undefined ? getText(props.children) : '';
}

describe('ReviewPacketPage', () => {
  afterEach(() => {
    vi.doUnmock('react');
    vi.doUnmock('../context/ClassroomContext.tsx');
    vi.doUnmock('../services/cloudApi.ts');
    vi.resetModules();
  });

  it('round-trips buildReviewPacketUrl -> parseHash -> ReviewPacketPage SSR with explicit canonical parameters', () => {
    const defaultUrl = buildReviewPacketUrl(
      'https://elementarymath.org/',
      5,
      ['unit-1', 'unit-2', 'unit-3'],
      6,
      202605
    );
    const defaultParsed = parseHash(new URL(defaultUrl).hash);
    expect(defaultParsed.path).toBe('/review-packet');
    expect(defaultParsed.params).toEqual({
      grade: '5',
      units: 'unit-1,unit-2,unit-3',
      n: '6',
      s: '202605',
    });

    const customUrl = buildReviewPacketUrl(
      'https://elementarymath.org/',
      4,
      ['unit-1', 'unit-4', 'unit-6'],
      8,
      4242
    );
    const parsed = parseHash(new URL(customUrl).hash);
    expect(parsed.path).toBe('/review-packet');
    expect(parsed.params).toEqual({
      grade: '4',
      units: 'unit-1,unit-4,unit-6',
      n: '8',
      s: '4242',
    });

    const packet = generateReviewPacket({
      grade: 4,
      units: ['unit-1', 'unit-4', 'unit-6'],
      count: 8,
      seed: 4242,
    });

    const html = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(ReviewPacketPage, {
          params: parsed.params,
          updateParams: vi.fn(),
        })
      )
    );

    expect(html).toContain('Spiral Review Packet Builder');
    expect(html).toContain('3 / 4 units selected · Balanced across 3 units');
    expect(html).toContain('Set #4242');
    expect(html).toContain('4 Problems');
    expect(html).toContain('6 Problems');
    expect(html).toContain('8 Problems');
    expect(html).toContain('Show Answer Key');
    expect(html).toContain('Print Packet');
    expect(html).toContain('Copy Link');
    expect(html).toContain('Show QR Code');
    expect(html.indexOf('Copy Link')).toBeLessThan(html.indexOf('Show QR Code'));

    for (const p of packet.problems) {
      expect(html).toContain(p.prompt);
    }

    // Answer key hidden initially
    expect(html).not.toContain('role-emerald');
    expect(html).not.toMatch(/\sstyle\s*=/i);
    expect(html).not.toMatch(/type="number"/i);
  });

  it('enforces 2–4 unit selection bounds in toggleReviewUnitSelection and rendered checkboxes', () => {
    const downToTwo = toggleReviewUnitSelection(['unit-1', 'unit-2', 'unit-3'], 'unit-2', 5);
    expect(downToTwo).toEqual({ nextUnits: ['unit-1', 'unit-3'], limitNotice: null });

    const blockedMin = toggleReviewUnitSelection(['unit-1', 'unit-3'], 'unit-1', 5);
    expect(blockedMin).toEqual({
      nextUnits: ['unit-1', 'unit-3'],
      limitNotice: 'Select at least 2 units',
    });

    const upToFour = toggleReviewUnitSelection(['unit-1', 'unit-2', 'unit-3'], 'unit-5', 5);
    expect(upToFour).toEqual({
      nextUnits: ['unit-1', 'unit-2', 'unit-3', 'unit-5'],
      limitNotice: null,
    });

    const blockedMax = toggleReviewUnitSelection(
      ['unit-1', 'unit-2', 'unit-3', 'unit-5'],
      'unit-7',
      5
    );
    expect(blockedMax).toEqual({
      nextUnits: ['unit-1', 'unit-2', 'unit-3', 'unit-5'],
      limitNotice: 'Maximum 4 units selected',
    });

    const twoUnitHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(ReviewPacketPage, {
          params: { grade: '5', units: 'unit-1,unit-3', n: '4', s: '202605' },
          updateParams: vi.fn(),
        })
      )
    );
    expect(twoUnitHtml).toContain('2 / 4 units selected · Balanced across 2 units');
    expect(twoUnitHtml).toContain('Select at least 2 units');

    const fourUnitHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(ReviewPacketPage, {
          params: { grade: '5', units: 'unit-1,unit-2,unit-4,unit-6', n: '8', s: '202605' },
          updateParams: vi.fn(),
        })
      )
    );
    expect(fourUnitHtml).toContain('4 / 4 units selected · Balanced across 4 units');
    expect(fourUnitHtml).toContain('Maximum 4 units selected');
  });

  it('renders ReviewPacketPrintSheet with 1-page 2-column student front (zero answer leaks) and compact 2-column Teacher Answer Key back at n=8', () => {
    const packet = generateReviewPacket({
      grade: 5,
      units: ['unit-1', 'unit-4', 'unit-5', 'unit-7'],
      count: 8,
      seed: 9001,
    });
    expect(packet.problems).toHaveLength(8);

    const html = renderToStaticMarkup(createElement(ReviewPacketPrintSheet, { packet }));
    const parts = html.split('class="print-page-break"');
    expect(parts).toHaveLength(2);

    const [studentFrontHtml, teacherBackHtml] = parts;

    // Page 1: Student Front
    expect(studentFrontHtml).toContain('id="print-worksheet-root"');
    expect(studentFrontHtml).toContain('grid-cols-2 gap-2.5');
    expect(studentFrontHtml).toContain('compact-print-visual');
    expect(studentFrontHtml).toContain('Name:');
    expect(studentFrontHtml).toContain('Date:');
    expect(studentFrontHtml).toContain('Answer: ________');
    expect(studentFrontHtml).not.toContain('Teacher Answer Key');
    expect(studentFrontHtml).not.toContain('Strategy:');
    const cards = studentFrontHtml
      .split('<div class="print-card rounded-xl border-2 border-slate-400 p-2.5">')
      .slice(1);
    expect(cards).toHaveLength(8);

    for (let i = 0; i < packet.problems.length; i++) {
      const p = packet.problems[i];
      const cardHtml = cards[i];
      expect(cardHtml).toContain(`#${p.number}`);
      expect(cardHtml).toContain(p.prompt);
      if (!p.prompt.includes(p.expectedDisplay)) {
        expect(cardHtml).not.toContain(`>${p.expectedDisplay}<`);
      }
      expect(cardHtml).not.toContain(p.hint);
    }

    // Verify Grades 3 and 4 print sheets also render compact visuals cleanly at n=8
    for (const g of [3, 4] as const) {
      const gPacket = generateReviewPacket({
        grade: g,
        units: ['unit-1', 'unit-4', 'unit-5', 'unit-7'],
        count: 8,
        seed: 9001,
      });
      const gHtml = renderToStaticMarkup(createElement(ReviewPacketPrintSheet, { packet: gPacket }));
      const [gFront] = gHtml.split('class="print-page-break"');
      expect(gFront).toContain('compact-print-visual');
      expect(gFront).toContain('grid-cols-2 gap-2.5');
      expect(gHtml).not.toMatch(/\sstyle\s*=/i);
    }

    // Page 2: Teacher Answer Key Back (compact 2-column grid)
    expect(teacherBackHtml).toContain('Teacher Answer Key');
    expect(teacherBackHtml).toContain('grid-cols-2 gap-2');
    for (const p of packet.problems) {
      expect(teacherBackHtml).toContain(`#${p.number}`);
      expect(teacherBackHtml).toContain(p.expectedDisplay);
      expect(teacherBackHtml).toContain(p.hint);
    }
    expect(html).not.toMatch(/\sstyle\s*=/i);
  });

  it('toggles Show/Hide Answer Key, wires 4/6/8 count buttons, and passes canonical URL to QrShareModal', async () => {
    vi.resetModules();
    const setShowKey = vi.fn();
    const setQrOpen = vi.fn();
    const updateParams = vi.fn();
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
            // 1: showKey, 2: copiedLink, 3: qrOpen, 4: printing, 5: pdfLoading
            if (booleanCallIdx === 1) return [true as unknown as T, setShowKey];
            if (booleanCallIdx === 3) return [true as unknown as T, setQrOpen];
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
        setActiveSpeechText: vi.fn(),
      }),
    }));

    const { QrShareModal: IsolatedQrShareModal } = await import('../components/QrShareModal.tsx');
    const { ReviewPacketPage: IsolatedReviewPacketPage } = await import('./ReviewPacketPage.tsx');

    // Empty params -> default state still emits canonical parameters in Share/QR URL
    const tree = IsolatedReviewPacketPage({ params: {}, updateParams });
    const html = renderToStaticMarkup(tree);
    expect(html).toContain('Hide Answer Key');
    expect(html).toContain('Strategy:');
    expect(html).toContain('role-emerald');

    const buttons = collectNodes<
      ReactElement<{ onClick?: () => void; 'aria-pressed'?: boolean; children?: ReactNode }>
    >(tree, (el) => el.type === 'button');

    const count8Btn = buttons.find((b) => getText(b).includes('8 Problems'));
    expect(count8Btn).toBeDefined();
    count8Btn!.props.onClick!();
    expect(updateParams).toHaveBeenCalledWith({
      grade: '5',
      units: 'unit-1,unit-2,unit-3',
      n: '8',
      s: '202605',
    });

    const toggleKeyBtn = buttons.find((b) => getText(b).includes('Hide Answer Key'));
    expect(toggleKeyBtn).toBeDefined();
    expect(toggleKeyBtn!.props['aria-pressed']).toBe(true);
    toggleKeyBtn!.props.onClick!();
    expect(setShowKey).toHaveBeenCalledTimes(1);

    const copyIdx = buttons.findIndex((b) => getText(b).includes('Copy Link'));
    const qrIdx = buttons.findIndex((b) => getText(b).includes('Show QR Code'));
    expect(copyIdx).toBeGreaterThan(-1);
    expect(qrIdx).toBe(copyIdx + 1);
    buttons[qrIdx].props.onClick!();
    expect(setQrOpen).toHaveBeenCalledWith(true);

    const modals = collectNodes<
      ReactElement<{ open: boolean; url: string; title: string; subtitle?: string }>
    >(tree, (el) => el.type === IsolatedQrShareModal);
    expect(modals).toHaveLength(1);
    expect(modals[0].props.open).toBe(true);
    expect(modals[0].props.title).toBe('Grade 5 Spiral Review Packet');
    expect(modals[0].props.subtitle).toBe('Unit 1, Unit 2, Unit 3 · 6 Problems · Set #202605');

    const modalUrl = modals[0].props.url;
    expect(modalUrl).toContain('#/review-packet?');
    const parsedModalHash = parseHash(modalUrl.slice(modalUrl.indexOf('#')));
    expect(parsedModalHash).toEqual({
      path: '/review-packet',
      params: {
        grade: '5',
        units: 'unit-1,unit-2,unit-3',
        n: '6',
        s: '202605',
      },
    });
  });

  it('gates Download PDF via cloudApi.ts and triggers downloadWorksheetPdf + amber fallback on failure', async () => {
    // 1. Disabled when cloudApi.isCloudServiceEnabled() returns false (even if VITE_API_BASE_URL is set in CI/Cloudflare)
    vi.resetModules();
    vi.doMock('../services/cloudApi.ts', async () => {
      const actual = await vi.importActual<typeof import('../services/cloudApi.ts')>(
        '../services/cloudApi.ts'
      );
      return {
        ...actual,
        isCloudServiceEnabled: () => false,
      };
    });
    const { ClassroomProvider: OfflineClassroomProvider } = await import(
      '../context/ClassroomContext.tsx'
    );
    const { ReviewPacketPage: OfflineReviewPacketPage } = await import('./ReviewPacketPage.tsx');
    const offlineHtml = renderToStaticMarkup(
      createElement(
        OfflineClassroomProvider,
        null,
        createElement(OfflineReviewPacketPage, { params: {}, updateParams: vi.fn() })
      )
    );
    expect(offlineHtml).not.toContain('Download PDF');
    expect(offlineHtml).toContain('Print Packet');

    // 2. Enabled when cloudApi.isCloudServiceEnabled() returns true
    vi.resetModules();
    const downloadWorksheetPdf = vi.fn().mockRejectedValue(new Error('network error'));
    const savePdfBlob = vi.fn();
    const setPdfNotice = vi.fn();

    vi.doMock('react', async () => {
      const actual = await vi.importActual<typeof import('react')>('react');
      return {
        ...actual,
        useState: <T,>(initialState: T | (() => T)) => {
          const resolved =
            typeof initialState === 'function' ? (initialState as () => T)() : initialState;
          if (resolved === null) {
            return [null as unknown as T, setPdfNotice];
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
        setActiveSpeechText: vi.fn(),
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

    const { ReviewPacketPage: CloudReviewPacketPage } = await import('./ReviewPacketPage.tsx');
    const tree = CloudReviewPacketPage({ params: {}, updateParams: vi.fn() });
    const buttons = collectNodes<ReactElement<{ onClick?: () => Promise<void>; children?: ReactNode }>>(
      tree,
      (el) => el.type === 'button'
    );
    const pdfBtn = buttons.find((b) => getText(b).includes('Download PDF'));
    expect(pdfBtn).toBeDefined();

    await pdfBtn!.props.onClick!();
    expect(downloadWorksheetPdf).toHaveBeenCalledTimes(1);
    const sentPayload = downloadWorksheetPdf.mock.calls[0][0] as PdfWorksheetRequest;
    expect(sentPayload.problems.length).toBeGreaterThanOrEqual(4);
    for (const prob of sentPayload.problems) {
      expect(prob.workStyle).toBe('box');
      expect(prob.workspace).toBeDefined();
    }
    expect(setPdfNotice).toHaveBeenCalledWith(
      'PDF download is unavailable right now — use Print Packet instead.'
    );
  });

  it('wires REVIEW_PACKET_PATH in curriculum.ts and Spiral Review Packet CTA on GradeHubPage', async () => {
    expect(REVIEW_PACKET_PATH).toBe('/review-packet');
    expect(getRouteMeta('/review-packet')).toEqual({
      title: 'Spiral Review Packet',
      subtitle: 'Multi-Unit Practice Sheet & Teacher Answer Key',
      showBack: true,
      backPath: '/',
    });

    const onNavigate = vi.fn();
    const hubHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(GradeHubPage, { grade: 4, onNavigate })
      )
    );
    expect(hubHtml).toContain('Spiral Review Packet');

    vi.resetModules();
    vi.doMock('react', async () => {
      const actual = await vi.importActual<typeof import('react')>('react');
      return {
        ...actual,
        useState: <T,>(initialState: T | (() => T)) => [
          typeof initialState === 'function' ? (initialState as () => T)() : initialState,
          vi.fn(),
        ],
      };
    });
    vi.doMock('../context/ClassroomContext.tsx', () => ({
      useClassroom: () => ({ playSound: vi.fn() }),
    }));
    const { GradeHubPage: IsolatedGradeHubPage } = await import('./GradeHubPage.tsx');
    const hubTree = IsolatedGradeHubPage({ grade: 4, onNavigate });
    const hubButtons = collectNodes<ReactElement<{ onClick?: () => void; children?: ReactNode }>>(
      hubTree,
      (el) => el.type === 'button'
    );
    const reviewBtn = hubButtons.find((b) => getText(b).includes('Spiral Review Packet'));
    expect(reviewBtn).toBeDefined();
    reviewBtn!.props.onClick!();
    expect(onNavigate).toHaveBeenCalledWith('/review-packet', { grade: '4' });
  });
});
