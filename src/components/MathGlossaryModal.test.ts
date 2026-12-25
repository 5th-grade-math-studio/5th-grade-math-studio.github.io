import { createElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ClassroomProvider } from '../context/ClassroomContext.tsx';
import { GradeHubPage } from '../pages/GradeHubPage.tsx';
import { LaunchPage } from '../pages/LaunchPage.tsx';
import { AppHeader } from './AppHeader.tsx';
import { MathGlossaryModal } from './MathGlossaryModal.tsx';

type ElementWithProps = ReactElement<{
  className?: string;
  type?: string;
  role?: string;
  'aria-label'?: string;
  onClick?: (event: unknown) => void;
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

describe('MathGlossaryModal and shared glossary navigation', () => {
  afterEach(() => {
    vi.doUnmock('react');
    vi.doUnmock('../context/ClassroomContext.tsx');
    vi.resetModules();
  });

  it('renders nothing when closed', () => {
    const html = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(MathGlossaryModal, {
          open: false,
          onClose: vi.fn(),
          onNavigate: vi.fn(),
        })
      )
    );
    expect(html).toBe('');
  });

  it('renders accessible bilingual dialog chrome, English/Spanish SpeakButtons, and zero inline styles', () => {
    const html = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(MathGlossaryModal, {
          open: true,
          initialGrade: 3,
          onClose: vi.fn(),
          onNavigate: vi.fn(),
        })
      )
    );

    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('aria-labelledby="glossary-modal-title"');
    expect(html).toContain('Math Vocabulary Glossary (EN ↔ ES)');
    expect(html).toContain('type="text"');
    expect(html).not.toContain('type="number"');
    expect(html).toContain('role="status"');
    expect(html).toContain('All Grades');
    expect(html).toContain('Kindergarten');
    expect(html).toContain('Grade 1');
    expect(html).toContain('Grade 2');
    expect(html).toContain('Grade 3');
    expect(html).toContain('Grade 4');
    expect(html).toContain('Grade 5');
    expect(html).toContain('All Units');
    expect(html).toContain('Unit 1');
    expect(html).toContain('Unit 7');
    expect(html).toContain('bg-amber-700');
    expect(html).not.toContain('bg-amber-600');
    expect(html).not.toMatch(/\b(?:bg|border|text|ring)-orange-/);
    expect(html).toContain('Listen EN');
    expect(html).toContain('Listen ES');
    expect(html).toContain('Open Studio');
    expect(html).not.toMatch(/\sstyle\s*=/i);
    expect(html).not.toMatch(/\b(?:AI|Gemini|LLM)\b|Powered by AI/i);
  });

  it('closes modal and navigates to studioPath when an Open Studio button is clicked', async () => {
    const playSound = vi.fn();
    const onClose = vi.fn();
    const onNavigate = vi.fn();

    vi.resetModules();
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
        useLayoutEffect: vi.fn(),
        useMemo: <T,>(factory: () => T) => factory(),
      };
    });
    vi.doMock('../context/ClassroomContext.tsx', () => ({
      useClassroom: () => ({ playSound, speakNow: vi.fn() }),
    }));

    const { MathGlossaryModal: IsolatedModal } = await import('./MathGlossaryModal.tsx');
    const tree = IsolatedModal({
      open: true,
      initialGrade: 5,
      onClose,
      onNavigate,
    });

    const buttons = collectElements(tree, 'button');
    const openStudioBtn = buttons.find((b) => getTextContent(b).includes('Open Studio'));
    expect(openStudioBtn).toBeDefined();

    openStudioBtn!.props.onClick!({});
    expect(playSound).toHaveBeenCalledWith('click');
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onNavigate).toHaveBeenCalledTimes(1);
    expect(typeof onNavigate.mock.calls[0][0]).toBe('string');
    expect(onNavigate.mock.calls[0][0]).toMatch(/^\//);
  });

  it('wires AppHeader Glossary button in desktop nav and balanced mobile grid-cols-2 tray', async () => {
    const playSound = vi.fn();
    const onOpenGlossary = vi.fn();
    const setMobileToolsOpen = vi.fn();

    const makeMockContext = (scratchPadPolicy: 'normal' | 'off') => ({
      classDisplay: false,
      toggleClassDisplay: vi.fn(),
      soundEnabled: true,
      toggleSound: vi.fn(),
      readAloudEnabled: false,
      toggleReadAloud: vi.fn(),
      keypadOpen: false,
      toggleKeypad: vi.fn(),
      scratchPadOpen: false,
      scratchPadPolicy,
      effectiveScratchPadPolicy: scratchPadPolicy,
      scratchPadFocusMode: false,
      toggleScratchPadFocus: vi.fn(),
      toggleScratchPad: vi.fn(),
      playSound,
    });

    vi.resetModules();
    let useStateCall = 0;
    vi.doMock('react', async () => {
      const actual = await vi.importActual<typeof import('react')>('react');
      return {
        ...actual,
        useState: <T,>(initialState: T | (() => T)) => {
          useStateCall += 1;
          // 1st is copied=false, 2nd is mobileToolsOpen=true
          if (useStateCall % 2 === 0) {
            return [true as unknown as T, setMobileToolsOpen];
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
      useClassroom: () => makeMockContext('normal'),
    }));

    const { AppHeader: IsolatedHeaderNormal } = await import('./AppHeader.tsx');
    const treeNormal = IsolatedHeaderNormal({
      title: 'Elementary Math',
      subtitle: 'Grades 3–5',
      shareUrl: 'https://elementarymath.org/#/',
      onOpenGlossary,
    });

    const navsNormal = collectElements(treeNormal, 'nav');
    expect(navsNormal).toHaveLength(2);
    const desktopButtonsNormal = collectElements(navsNormal[0], 'button');
    expect(desktopButtonsNormal.some((b) => getTextContent(b).includes('QR Code'))).toBe(true);
    const desktopLabels = desktopButtonsNormal.map((b) => getTextContent(b));
    expect(desktopLabels).toEqual([
      'Class Display',
      'Sound On',
      'Read Aloud',
      'Keypad',
      'Glossary',
      'Copy Link',
      'QR Code',
      'Scratch Pad',
    ]);
    // Verify normal mode expands labels at xl: (1280px)
    expect(desktopButtonsNormal[0].props.className).toContain('xl:px-3');
    expect(navsNormal[0].props.className).toContain('xl:gap-1.5');

    const mobileTrayNormal = navsNormal[1];
    const mobileButtonsNormal = collectElements(mobileTrayNormal, 'button');
    expect(mobileButtonsNormal).toHaveLength(7);
    const mobileGlossaryNormal = mobileButtonsNormal.find((b) => getTextContent(b).includes('Glossary'));
    expect(mobileGlossaryNormal).toBeDefined();
    expect(mobileGlossaryNormal!.props.className).not.toContain('col-span-2');
    expect(mobileGlossaryNormal!.props.className).toContain('min-h-[44px]');

    const mobileQrNormal = mobileButtonsNormal.find((b) => getTextContent(b).includes('QR Code'));
    expect(mobileQrNormal).toBeDefined();
    expect(mobileQrNormal!.props.className).toContain('col-span-2');
    expect(mobileQrNormal!.props.className).toContain('min-h-[44px]');

    mobileGlossaryNormal!.props.onClick!({});
    expect(setMobileToolsOpen).toHaveBeenCalledWith(false);
    expect(onOpenGlossary).toHaveBeenCalledTimes(1);

    // When scratchPadPolicy === 'off', Glossary + QR Code form a balanced 6-button (3x2) tray without col-span-2
    vi.resetModules();
    useStateCall = 0;
    vi.doMock('react', async () => {
      const actual = await vi.importActual<typeof import('react')>('react');
      return {
        ...actual,
        useState: <T,>(initialState: T | (() => T)) => {
          useStateCall += 1;
          if (useStateCall % 2 === 0) {
            return [true as unknown as T, setMobileToolsOpen];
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
      useClassroom: () => makeMockContext('off'),
    }));

    const { AppHeader: IsolatedHeaderOff } = await import('./AppHeader.tsx');
    const treeOff = IsolatedHeaderOff({
      title: 'Exit Ticket Check',
      subtitle: 'Student',
      shareUrl: 'https://elementarymath.org/#/exit-ticket',
      onOpenGlossary,
    });
    const mobileTrayOff = collectElements(treeOff, 'nav')[1];
    const mobileButtonsOff = collectElements(mobileTrayOff, 'button');
    expect(mobileButtonsOff).toHaveLength(6);
    const mobileGlossaryOff = mobileButtonsOff.find((b) => getTextContent(b).includes('Glossary'));
    expect(mobileGlossaryOff!.props.className).not.toContain('col-span-2');
    const mobileQrOff = mobileButtonsOff.find((b) => getTextContent(b).includes('QR Code'));
    expect(mobileQrOff).toBeDefined();
    expect(mobileQrOff!.props.className).not.toContain('col-span-2');

    // When classDisplay is true (20px root font), desktop labels defer expansion from xl: (1280px) to 2xl: (1536px)
    // so the 8-button toolbar never crowds the logo or crushes the title at 1280px/1440px.
    vi.resetModules();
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
        useLayoutEffect: vi.fn(),
      };
    });
    vi.doMock('../context/ClassroomContext.tsx', () => ({
      useClassroom: () => ({ ...makeMockContext('normal'), classDisplay: true }),
    }));
    const { AppHeader: IsolatedHeaderClass } = await import('./AppHeader.tsx');
    const treeClass = IsolatedHeaderClass({
      title: 'Box Division Studio',
      subtitle: 'Grade 5 · Unit 4',
      shareUrl: 'https://elementarymath.org/#/division',
      onOpenGlossary,
    });
    const navClass = collectElements(treeClass, 'nav')[0];
    const btnsClass = collectElements(navClass, 'button');
    expect(navClass.props.className).toContain('2xl:gap-1.5');
    expect(navClass.props.className).not.toMatch(/(?:^|\s)xl:gap-1\.5(?:\s|$)/);
    expect(btnsClass[0].props.className).toContain('2xl:px-3');
    expect(btnsClass[0].props.className).not.toMatch(/(?:^|\s)xl:px-3(?:\s|$)/);
    expect(btnsClass.map((b) => getTextContent(b))).toEqual([
      'Class Display',
      'Sound On',
      'Read Aloud',
      'Keypad',
      'Glossary',
      'Copy Link',
      'QR Code',
      'Scratch Pad',
    ]);
  });

  it('renders dedicated Glossary sections/buttons in LaunchPage and GradeHubPage', () => {
    const launchHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(LaunchPage, { onNavigate: vi.fn(), onOpenGlossary: vi.fn() })
      )
    );
    expect(launchHtml).toContain('aria-label="Bilingual Math Vocabulary Glossary"');
    expect(launchHtml).toContain('Open Math Glossary');

    const gradeHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(GradeHubPage, { grade: 4, onNavigate: vi.fn(), onOpenGlossary: vi.fn() })
      )
    );
    expect(gradeHtml).toContain('Math Glossary (EN ↔ ES)');
  });

  it('renders AppHeader Glossary button in static markup when onOpenGlossary is passed', () => {
    const html = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(AppHeader, {
          title: 'Elementary Math',
          subtitle: 'Interactive Visual Math Lab',
          shareUrl: 'https://elementarymath.org/#/',
          onOpenGlossary: vi.fn(),
        })
      )
    );
    expect(html).toContain('Glossary');
    expect(html).not.toMatch(/\sstyle\s*=/i);
  });
});
