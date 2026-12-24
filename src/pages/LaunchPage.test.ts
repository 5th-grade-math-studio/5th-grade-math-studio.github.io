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

type ElementWithProps = ReactElement<{
  href?: string;
  draggable?: boolean;
  className?: string;
  type?: string;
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

const EXPECTED_HERO_ACTIONS: ReadonlyArray<{ label: string; route?: string }> = [
  { label: 'For Teachers & School IT' },
  { label: 'Exit Ticket Builder', route: '/exit-ticket' },
  { label: 'Word Problem & PDF Studio', route: '/word-problems' },
];

const EXPECTED_ROLE_CHIPS: ReadonlyArray<{ label: string; roleClass: string }> = [
  { label: 'Whole', roleClass: 'role-slate' },
  { label: 'Tenths / Divisor', roleClass: 'role-amber' },
  { label: 'Hundredths / Answer', roleClass: 'role-emerald' },
  { label: 'Subtracted / Shrink', roleClass: 'role-rose' },
  { label: 'Carry / Pattern', roleClass: 'role-indigo' },
];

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
    const anchors = collectElements(tree, 'a');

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

  it('renders the privacy badge, Elementary Math heading, intro copy, 3 action buttons, and 5 math role chips with balanced centered layout', () => {
    const html = renderToStaticMarkup(
      createElement(ClassroomProvider, null, createElement(LaunchPage, { onNavigate: vi.fn() }))
    );

    const heroMatch = html.match(/<section\b[^>]*>[\s\S]*?<\/section>/);
    expect(heroMatch, 'Expected top hero <section>').not.toBeNull();
    const heroHtml = heroMatch![0];

    expect(heroHtml).toContain('Zero Student Data Saved');
    expect(heroHtml).toMatch(/<h1\b[^>]*>\s*Elementary Math\s*<\/h1>/);
    expect(heroHtml).toContain('Pick your grade below to launch interactive visual math studios with');
    expect(heroHtml).toContain('Sandbox');
    expect(heroHtml).toContain('Demo');
    expect(heroHtml).toContain('Guided');
    expect(heroHtml).toContain('Sprint');

    for (const { label } of EXPECTED_HERO_ACTIONS) {
      const escapedLabel = label.replace('&', '(?:&amp;|&)');
      expect(heroHtml).toMatch(new RegExp(`<button\\b[^>]*>[\\s\\S]*?${escapedLabel}[\\s\\S]*?<\\/button>`));
    }

    for (const { label, roleClass } of EXPECTED_ROLE_CHIPS) {
      const chipRegex = new RegExp(
        `<span\\b[^>]*class="[^"]*\\b${roleClass}\\b[^"]*"[^>]*>\\s*${label.replace('/', '\\/')}\\s*<\\/span>`
      );
      expect(heroHtml, `Expected role chip "${label}" with class "${roleClass}"`).toMatch(chipRegex);
    }

    expect(heroHtml).toContain('text-center');
    expect(heroHtml).toContain('items-center');
    expect(heroHtml).toContain('justify-center');
    expect(heroHtml).not.toContain('md:max-w-[19rem]');
    expect(heroHtml).not.toContain('md:flex-row');
  });

  it('enforces 44px mobile touch-target classes on all hero bookmark pills and action buttons and preserves CTA actions', async () => {
    const playSound = vi.fn();
    const onNavigate = vi.fn();
    const setApprovalOpen = vi.fn();

    vi.resetModules();
    vi.doMock('react', async () => {
      const actual = await vi.importActual<typeof import('react')>('react');
      return {
        ...actual,
        useState: <T,>(initialState: T | (() => T)) => [
          typeof initialState === 'function' ? (initialState as () => T)() : initialState,
          setApprovalOpen,
        ],
      };
    });
    vi.doMock('../context/ClassroomContext.tsx', () => ({
      useClassroom: () => ({ playSound }),
    }));

    const { LaunchPage: IsolatedLaunchPage } = await import('./LaunchPage.tsx');
    const tree = IsolatedLaunchPage({ onNavigate });
    const heroSection = collectElements(tree, 'section')[0];
    expect(heroSection, 'Expected hero <section> element').toBeDefined();

    const heroAnchors = collectElements(heroSection, 'a');
    expect(heroAnchors).toHaveLength(EXPECTED_GRADE_LINKS.length);
    for (const { href } of EXPECTED_GRADE_LINKS) {
      const anchor = heroAnchors.find((el) => el.props.href === href);
      expect(anchor, `Expected hero bookmark anchor ${href}`).toBeDefined();
      expect(anchor!.props.className).toContain('min-h-[44px]');
    }

    const heroButtons = collectElements(heroSection, 'button');
    expect(heroButtons).toHaveLength(EXPECTED_HERO_ACTIONS.length);
    for (const { label, route } of EXPECTED_HERO_ACTIONS) {
      const btn = heroButtons.find((el) => getTextContent(el).includes(label));
      expect(btn, `Expected hero action button "${label}"`).toBeDefined();
      expect(btn!.props.className).toContain('min-h-[44px]');
      expect(typeof btn!.props.onClick).toBe('function');

      playSound.mockClear();
      onNavigate.mockClear();
      setApprovalOpen.mockClear();
      btn!.props.onClick!({});

      expect(playSound).toHaveBeenCalledWith('click');
      if (route) {
        expect(onNavigate).toHaveBeenCalledWith(route);
      } else {
        expect(setApprovalOpen).toHaveBeenCalledWith(true);
      }
    }
  });

  it('renders the Multi-Unit Spiral Review Packet Builder section below the hero and routes to /review-packet', async () => {
    const html = renderToStaticMarkup(
      createElement(ClassroomProvider, null, createElement(LaunchPage, { onNavigate: vi.fn() }))
    );
    expect(html).toContain('aria-label="Multi-Unit Spiral Review Packet Builder"');
    expect(html).toContain('Open Review Packet Builder');
    expect(html).toContain('Grade 3 Review Packet');
    expect(html).toContain('Grade 4 Review Packet');
    expect(html).toContain('Grade 5 Review Packet');

    const playSound = vi.fn();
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
      };
    });
    vi.doMock('../context/ClassroomContext.tsx', () => ({
      useClassroom: () => ({ playSound }),
    }));

    const { LaunchPage: IsolatedLaunchPage } = await import('./LaunchPage.tsx');
    const tree = IsolatedLaunchPage({ onNavigate });
    const sections = collectElements(tree, 'section');
    const reviewSection = sections.find(
      (s) => (s.props as { 'aria-label'?: string })['aria-label'] === 'Multi-Unit Spiral Review Packet Builder'
    );
    expect(reviewSection).toBeDefined();
    expect(sections.indexOf(reviewSection!)).toBeGreaterThan(0);

    const buttons = collectElements(reviewSection!, 'button');
    const openBtn = buttons.find((b) => getTextContent(b).includes('Open Review Packet Builder'));
    expect(openBtn).toBeDefined();
    expect(openBtn!.props.className).toContain('min-h-[44px]');
    openBtn!.props.onClick!({});
    expect(onNavigate).toHaveBeenCalledWith('/review-packet');

    for (const g of [3, 4, 5]) {
      onNavigate.mockClear();
      const gradeBtn = buttons.find((b) => getTextContent(b).includes(`Grade ${g} Review Packet`));
      expect(gradeBtn).toBeDefined();
      expect(gradeBtn!.props.className).toContain('min-h-[44px]');
      gradeBtn!.props.onClick!({});
      expect(onNavigate).toHaveBeenCalledWith('/review-packet', { grade: String(g) });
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
