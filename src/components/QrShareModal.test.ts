import { createElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ClassroomProvider } from '../context/ClassroomContext.tsx';
import { generateQrMatrix } from '../utils/qrCode.ts';
import { QrShareModal } from './QrShareModal.tsx';

type ElementWithProps = ReactElement<{
  className?: string;
  role?: string;
  'aria-label'?: string;
  onClick?: (event: { stopPropagation?: () => void }) => void;
  children?: ReactNode;
}>;

function collectElements(
  node: ReactNode,
  tag: string,
  out: ElementWithProps[] = []
): ElementWithProps[] {
  if (Array.isArray(node)) {
    for (const child of node) {
      collectElements(child, tag, out);
    }
    return out;
  }
  if (!isValidElement(node)) {
    return out;
  }
  if (node.type === tag) {
    out.push(node as ElementWithProps);
  }
  const props = node.props as { children?: ReactNode };
  if (props && props.children !== undefined) {
    collectElements(props.children, tag, out);
  }
  return out;
}

function getTextContent(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(getTextContent).join('');
  }
  if (!isValidElement(node)) {
    return '';
  }
  const props = node.props as { children?: ReactNode };
  return props && props.children !== undefined ? getTextContent(props.children) : '';
}

describe('QrShareModal', () => {
  afterEach(() => {
    vi.doUnmock('react');
    vi.doUnmock('react-dom');
    vi.doUnmock('../context/ClassroomContext.tsx');
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('renders nothing when closed', () => {
    const html = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(QrShareModal, {
          open: false,
          url: 'https://elementarymath.org/#/division?mode=guided&a=768&b=24',
          title: 'Box Division',
          subtitle: 'Guided Builder',
          onClose: vi.fn(),
        })
      )
    );
    expect(html).toBe('');
  });

  it('renders accessible dialog chrome, inline SVG QR path, title/subtitle, URL preview, and zero inline styles', () => {
    const url = 'https://elementarymath.org/#/exit-ticket?grade=5&u=unit-4&n=4&s=202605&go=1';
    const expectedQr = generateQrMatrix(url);

    const html = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(QrShareModal, {
          open: true,
          url,
          title: 'Grade 5 Exit Ticket',
          subtitle: 'Unit 4 · Set #202605 · Focus Mode',
          onClose: vi.fn(),
        })
      )
    );

    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('aria-labelledby="qr-share-modal-title"');
    expect(html).toContain('Grade 5 Exit Ticket');
    expect(html).toContain('Unit 4 · Set #202605 · Focus Mode');
    expect(html).toContain('border-2 border-slate-900');
    expect(html).toContain(`viewBox="0 0 ${expectedQr.svgViewBoxSize} ${expectedQr.svgViewBoxSize}"`);
    expect(html).toContain('aria-label="QR code for Grade 5 Exit Ticket"');
    expect(html).toContain(`d="${expectedQr.pathData}"`);
    expect(html).toContain('fill="#FFFFFF"');
    expect(html).toContain('fill="#0F172A"');
    expect(html).toContain(url.replace(/&/g, '&amp;'));
    expect(html).toContain('Copy Link');
    expect(html).toContain('min-h-[44px]');
    expect(html).not.toMatch(/\sstyle\s*=/i);
    expect(html).not.toMatch(/\b(?:AI|Gemini|LLM)\b|Powered by AI/i);
  });

  it('supports long 250+ byte stateless hash URLs without truncation or error', () => {
    const longUrl =
      'https://elementarymath.org/#/review-packet?grade=5&units=unit-1,unit-2,unit-4,unit-6&n=8&s=9876543&pad=focus&extra=' +
      'x'.repeat(160);
    expect(longUrl.length).toBeGreaterThan(250);

    const html = renderToStaticMarkup(
      createElement(QrShareModal, {
        open: true,
        url: longUrl,
        title: 'Spiral Review Packet',
        onClose: vi.fn(),
      })
    );

    expect(html).not.toContain('role="alert"');
    expect(html).toContain('<path d="M');
    expect(html).not.toMatch(/\sstyle\s*=/i);
  });

  it('renders an accessible fallback alert when QR generation fails while keeping Copy Link and Close', () => {
    const html = renderToStaticMarkup(
      createElement(QrShareModal, {
        open: true,
        url: '',
        title: 'Empty Link Test',
        onClose: vi.fn(),
      })
    );

    expect(html).toContain('role="alert"');
    expect(html).toContain('Unable to generate a QR code for this link');
    expect(html).toContain('Copy Link');
    expect(html).toContain('aria-label="Close QR code dialog"');
  });

  it('handles Copy Link, backdrop click, Escape close, Tab/Shift+Tab focus trap, modal-open scroll lock, and portal rendering', async () => {
    const onClose = vi.fn();
    const setCopied = vi.fn();
    const playSound = vi.fn();
    const writeText = vi.fn(async () => {});

    const classSet = new Set<string>();
    const listeners = new Map<string, (e: unknown) => void>();

    const opener = {
      isConnected: true,
      focus: vi.fn(),
    };
    const closeBtnEl = {
      focus: vi.fn(),
      closest: () => null,
    };
    const copyBtnEl = {
      focus: vi.fn(),
      closest: () => null,
    };

    const fakeDoc = {
      body: { nodeType: 1 },
      activeElement: opener as unknown,
      documentElement: {
        classList: {
          add: (cls: string) => classSet.add(cls),
          remove: (cls: string) => classSet.delete(cls),
        },
      },
    };
    const fakeWindow = {
      addEventListener: (ev: string, fn: (e: unknown) => void) => listeners.set(ev, fn),
      removeEventListener: (ev: string) => listeners.delete(ev),
      setTimeout: vi.fn(() => 1),
      clearTimeout: vi.fn(),
      getComputedStyle: () => ({ display: 'block', visibility: 'visible' }),
    };

    vi.stubGlobal('document', fakeDoc);
    vi.stubGlobal('window', fakeWindow);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    vi.stubGlobal('HTMLElement', Object);

    const dialogNode = {
      focus: vi.fn(),
      contains: (el: unknown) => el === closeBtnEl || el === copyBtnEl,
      querySelectorAll: () => [closeBtnEl, copyBtnEl],
    };

    const cleanups: Array<() => void> = [];
    let refIdx = 0;

    vi.resetModules();
    vi.doMock('react', async () => {
      const actual = await vi.importActual<typeof import('react')>('react');
      return {
        ...actual,
        useState: <T,>(initialState: T | (() => T)) => [
          typeof initialState === 'function' ? (initialState as () => T)() : initialState,
          setCopied,
        ],
        useRef: <T,>(initialValue: T) => {
          refIdx += 1;
          // 1: dialogRef, 2: closeButtonRef, 3: previousFocusRef, 4: onCloseRef, 5: copyTimerRef
          if (refIdx === 1) return { current: dialogNode };
          if (refIdx === 2) return { current: closeBtnEl };
          return { current: initialValue };
        },
        useEffect: (fn: () => void | (() => void)) => {
          const cleanup = fn();
          if (typeof cleanup === 'function') cleanups.push(cleanup);
        },
        useMemo: <T,>(factory: () => T) => factory(),
      };
    });
    vi.doMock('react-dom', async () => {
      const actual = await vi.importActual<typeof import('react-dom')>('react-dom');
      return {
        ...actual,
        createPortal: (node: ReactNode, container: unknown) => ({
          __portal: true,
          container,
          node,
        }),
      };
    });
    vi.doMock('../context/ClassroomContext.tsx', () => ({
      useClassroom: () => ({ playSound }),
    }));

    const { QrShareModal: IsolatedModal } = await import('./QrShareModal.tsx');
    const portalResult = IsolatedModal({
      open: true,
      url: 'https://elementarymath.org/#/division?a=768&b=24',
      title: 'Box Division',
      onClose,
    }) as unknown as { __portal: boolean; container: unknown; node: ReactNode };

    expect(portalResult.__portal).toBe(true);
    expect(portalResult.container).toBe(fakeDoc.body);

    // Modal-open scroll lock & initial focus moved to Close button
    expect(classSet.has('modal-open')).toBe(true);
    expect(closeBtnEl.focus).toHaveBeenCalledTimes(1);

    // Tab from last focusable wraps to first; Shift+Tab from first wraps to last
    const keydownHandler = listeners.get('keydown');
    expect(keydownHandler).toBeDefined();

    fakeDoc.activeElement = copyBtnEl;
    const tabPreventDefault = vi.fn();
    keydownHandler!({ key: 'Tab', shiftKey: false, preventDefault: tabPreventDefault });
    expect(tabPreventDefault).toHaveBeenCalledTimes(1);
    expect(closeBtnEl.focus).toHaveBeenCalledTimes(2);

    fakeDoc.activeElement = closeBtnEl;
    const shiftTabPreventDefault = vi.fn();
    keydownHandler!({ key: 'Tab', shiftKey: true, preventDefault: shiftTabPreventDefault });
    expect(shiftTabPreventDefault).toHaveBeenCalledTimes(1);
    expect(copyBtnEl.focus).toHaveBeenCalledTimes(1);

    // Escape triggers onClose
    keydownHandler!({ key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    // Backdrop click triggers onClose; inner dialog click stops propagation
    const divs = collectElements(portalResult.node, 'div');
    const backdrop = divs[0];
    const dialogEl = divs.find((d) => d.props.role === 'dialog');
    expect(dialogEl).toBeDefined();

    const stopPropagation = vi.fn();
    dialogEl!.props.onClick!({ stopPropagation });
    expect(stopPropagation).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);

    backdrop.props.onClick!({});
    expect(onClose).toHaveBeenCalledTimes(2);

    // Copy Link copies URL and marks copied=true
    const buttons = collectElements(portalResult.node, 'button');
    const copyBtn = buttons.find((b) => getTextContent(b).includes('Copy Link'));
    expect(copyBtn).toBeDefined();
    await copyBtn!.props.onClick!({});
    expect(writeText).toHaveBeenCalledWith('https://elementarymath.org/#/division?a=768&b=24');
    expect(setCopied).toHaveBeenCalledWith(true);

    // Unmount cleanup removes modal-open and restores focus to opener
    for (const cleanup of cleanups) cleanup();
    expect(classSet.has('modal-open')).toBe(false);
    expect(opener.focus).toHaveBeenCalledTimes(1);
  });

  it('wires AppHeader desktop and mobile QR Code buttons to open QrShareModal', async () => {
    const playSound = vi.fn();
    const setMobileToolsOpen = vi.fn();
    const setQrOpen = vi.fn();

    vi.resetModules();
    let useStateCall = 0;
    vi.doMock('react', async () => {
      const actual = await vi.importActual<typeof import('react')>('react');
      return {
        ...actual,
        useState: <T,>(initialState: T | (() => T)) => {
          useStateCall += 1;
          // 1: copied=false, 2: mobileToolsOpen=true, 3: qrOpen=true
          if (useStateCall === 2) {
            return [true as unknown as T, setMobileToolsOpen];
          }
          if (useStateCall === 3) {
            return [true as unknown as T, setQrOpen];
          }
          return [
            typeof initialState === 'function' ? (initialState as () => T)() : initialState,
            vi.fn(),
          ];
        },
        useRef: <T,>(initialValue: T) => ({ current: initialValue }),
        useEffect: vi.fn(),
        useLayoutEffect: vi.fn(),
      };
    });
    vi.doMock('../context/ClassroomContext.tsx', () => ({
      useClassroom: () => ({
        classDisplay: false,
        toggleClassDisplay: vi.fn(),
        soundEnabled: true,
        toggleSound: vi.fn(),
        readAloudEnabled: false,
        toggleReadAloud: vi.fn(),
        keypadOpen: false,
        toggleKeypad: vi.fn(),
        scratchPadOpen: false,
        scratchPadPolicy: 'normal',
        toggleScratchPad: vi.fn(),
        playSound,
      }),
    }));

    const { QrShareModal: IsolatedQrShareModal } = await import('./QrShareModal.tsx');
    const { AppHeader: IsolatedHeader } = await import('./AppHeader.tsx');
    const tree = IsolatedHeader({
      title: 'Box Division',
      subtitle: 'Unit 4 · Area Model',
      shareUrl: 'https://elementarymath.org/#/division?a=768&b=24',
    });

    const navs = collectElements(tree, 'nav');
    expect(navs).toHaveLength(2);

    const desktopQrBtn = collectElements(navs[0], 'button').find((b) =>
      getTextContent(b).includes('QR Code')
    );
    expect(desktopQrBtn).toBeDefined();
    desktopQrBtn!.props.onClick!({});
    expect(setQrOpen).toHaveBeenCalledWith(true);

    const mobileQrBtn = collectElements(navs[1], 'button').find((b) =>
      getTextContent(b).includes('QR Code')
    );
    expect(mobileQrBtn).toBeDefined();
    mobileQrBtn!.props.onClick!({});
    expect(setMobileToolsOpen).toHaveBeenCalledWith(false);
    expect(setQrOpen).toHaveBeenCalledWith(true);

    const modal = collectElements(tree, IsolatedQrShareModal as unknown as string);
    expect(modal).toHaveLength(1);
    expect(modal[0].props).toMatchObject({
      open: true,
      url: 'https://elementarymath.org/#/division?a=768&b=24',
      title: 'Box Division',
      subtitle: 'Unit 4 · Area Model',
    });
  });
});
