import { createElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BookmarkToast } from '../components/BookmarkToast.tsx';
import { ClassroomProvider } from '../context/ClassroomContext.tsx';
import { GRADE_LIST, type GradeId } from '../data/curriculum.ts';
import { parseHash } from '../hooks/useHashRoute.ts';
import { LaunchPage } from './LaunchPage.tsx';

const EXPECTED_GRADE_LINKS: ReadonlyArray<{ grade: GradeId; label: string; href: string; path: string }> = [
  { grade: 3, label: 'Grade 3', href: '#/grade-3', path: '/grade-3' },
  { grade: 4, label: 'Grade 4', href: '#/grade-4', path: '/grade-4' },
  { grade: 5, label: 'Grade 5', href: '#/grade-5', path: '/grade-5' },
];

type AnchorProps = {
  href?: string;
  draggable?: boolean;
  onClick?: (event: unknown) => void;
  children?: ReactNode;
};

function collectAnchors(node: ReactNode, out: ReactElement<AnchorProps>[] = []): ReactElement<AnchorProps>[] {
  if (Array.isArray(node)) {
    for (const child of node) {
      collectAnchors(child, out);
    }
    return out;
  }
  if (!isValidElement(node)) {
    return out;
  }
  if (node.type === 'a') {
    out.push(node as ReactElement<AnchorProps>);
  }
  const props = node.props as { children?: ReactNode };
  if (props && props.children !== undefined) {
    collectAnchors(props.children, out);
  }
  return out;
}

describe('LaunchPage hero draggable grade bookmark pills', () => {
  afterEach(() => {
    vi.doUnmock('react');
    vi.doUnmock('../context/ClassroomContext.tsx');
    vi.resetModules();
  });

  it('renders friendly draggable Grade 3, Grade 4, and Grade 5 pills without raw #/grade- link text', () => {
    const html = renderToStaticMarkup(
      createElement(ClassroomProvider, null, createElement(LaunchPage, { onNavigate: vi.fn() }))
    );

    expect(html).toContain('Quick teacher bookmarks (drag to bar or click):');
    for (const { label, href } of EXPECTED_GRADE_LINKS) {
      const linkRegex = new RegExp(
        `<a\\b[^>]*href="${href}"[^>]*draggable="true"[^>]*>[\\s\\S]*?${label}[\\s\\S]*?<\\/a>`
      );
      expect(html).toMatch(linkRegex);
      expect(html).not.toContain(`<code>${href}</code>`);
      expect(html).not.toContain(`>${href}<`);
    }
  });

  it('resolves every hero grade href via parseHash to a matching GRADE_LIST hubPath', () => {
    const curriculumHubPaths = GRADE_LIST.map((grade) => grade.hubPath);

    expect(EXPECTED_GRADE_LINKS.map((link) => link.path)).toEqual(curriculumHubPaths);
    for (const { href, path } of EXPECTED_GRADE_LINKS) {
      const parsed = parseHash(href);
      expect(parsed.path).toBe(path);
      expect(curriculumHubPaths).toContain(parsed.path);
    }
  });

  it('renders zero inline style= attributes for strict CSP compliance', () => {
    const html = renderToStaticMarkup(
      createElement(ClassroomProvider, null, createElement(LaunchPage, { onNavigate: vi.fn() }))
    );

    expect(html).not.toMatch(/\sstyle\s*=/i);
  });

  it('triggers onBookmarkGrade, click sound, and navigation on unmodified primary click while preserving drag and modified clicks', async () => {
    const playSound = vi.fn();
    const onNavigate = vi.fn();
    const onBookmarkGrade = vi.fn();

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
      useClassroom: () => ({ playSound }),
    }));

    const { LaunchPage: IsolatedLaunchPage } = await import('./LaunchPage.tsx');
    const tree = IsolatedLaunchPage({ onNavigate, onBookmarkGrade });
    const anchors = collectAnchors(tree);

    for (const { grade, href, path } of EXPECTED_GRADE_LINKS) {
      const anchor = anchors.find((el) => el.props.href === href);
      expect(anchor, `Expected anchor with href=${href}`).toBeDefined();
      expect(anchor!.props.draggable).toBe(true);
      expect(typeof anchor!.props.onClick).toBe('function');

      playSound.mockClear();
      onNavigate.mockClear();
      onBookmarkGrade.mockClear();

      const primaryPreventDefault = vi.fn();
      anchor!.props.onClick!({
        button: 0,
        metaKey: false,
        ctrlKey: false,
        shiftKey: false,
        altKey: false,
        preventDefault: primaryPreventDefault,
      });

      expect(primaryPreventDefault).toHaveBeenCalledTimes(1);
      expect(onBookmarkGrade).toHaveBeenCalledTimes(1);
      expect(onBookmarkGrade).toHaveBeenCalledWith(grade);
      expect(playSound).toHaveBeenCalledTimes(1);
      expect(playSound).toHaveBeenCalledWith('click');
      expect(onNavigate).toHaveBeenCalledTimes(1);
      expect(onNavigate).toHaveBeenCalledWith(path);

      const nonInterceptedClicks = [
        { button: 0, metaKey: false, ctrlKey: true, shiftKey: false, altKey: false },
        { button: 0, metaKey: true, ctrlKey: false, shiftKey: false, altKey: false },
        { button: 0, metaKey: false, ctrlKey: false, shiftKey: true, altKey: false },
        { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: true },
        { button: 1, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false },
      ];

      for (const clickEvent of nonInterceptedClicks) {
        playSound.mockClear();
        onNavigate.mockClear();
        onBookmarkGrade.mockClear();
        const preventDefault = vi.fn();

        anchor!.props.onClick!({ ...clickEvent, preventDefault });

        expect(preventDefault).not.toHaveBeenCalled();
        expect(onBookmarkGrade).not.toHaveBeenCalled();
        expect(playSound).not.toHaveBeenCalled();
        expect(onNavigate).not.toHaveBeenCalled();
      }
    }
  });
});

describe('BookmarkToast', () => {
  it('renders accessible bookmark shortcut instructions, Copy Link button, and dismiss button without inline styles', () => {
    const html = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(BookmarkToast, {
          grade: 3,
          shareUrl: 'https://elementarymath.org/#/grade-3',
          onDismiss: vi.fn(),
        })
      )
    );

    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('no-print');
    expect(html).toContain('Bookmark Grade 3 Math:');
    expect(html).toContain('Ctrl+D');
    expect(html).toContain('⌘+D');
    expect(html).toContain('Copy Link');
    expect(html).toContain('aria-label="Dismiss bookmark tip"');
    expect(html).not.toMatch(/\sstyle\s*=/i);
  });
});
