import { createElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BookmarkToast } from '../components/BookmarkToast.tsx';
import { ClassroomProvider } from '../context/ClassroomContext.tsx';
import { GRADE_LIST, getCurriculumTotals, type GradeId } from '../data/curriculum.ts';
import { parseHash } from '../hooks/useHashRoute.ts';
import { LaunchPage } from './LaunchPage.tsx';

const EXPECTED_GRADE_LINKS: ReadonlyArray<{
  grade: GradeId;
  label: string;
  shortLabel: string;
  href: string;
  path: string;
}> = [
  { grade: 0, label: 'Kindergarten', shortLabel: 'K', href: '#/grade-k', path: '/grade-k' },
  { grade: 1, label: 'Grade 1', shortLabel: 'G1', href: '#/grade-1', path: '/grade-1' },
  { grade: 2, label: 'Grade 2', shortLabel: 'G2', href: '#/grade-2', path: '/grade-2' },
  { grade: 3, label: 'Grade 3', shortLabel: 'G3', href: '#/grade-3', path: '/grade-3' },
  { grade: 4, label: 'Grade 4', shortLabel: 'G4', href: '#/grade-4', path: '/grade-4' },
  { grade: 5, label: 'Grade 5', shortLabel: 'G5', href: '#/grade-5', path: '/grade-5' },
];

type ElementWithProps = ReactElement<{
  id?: string;
  href?: string;
  draggable?: boolean;
  className?: string;
  type?: string;
  hidden?: boolean;
  role?: string;
  title?: string;
  'aria-label'?: string;
  'aria-selected'?: boolean;
  'aria-expanded'?: boolean;
  'aria-controls'?: string;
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

const EXPECTED_HERO_ACTIONS: ReadonlyArray<{ label: string }> = [
  { label: 'For Teachers & School IT' },
];

const EXPECTED_ROLE_CHIPS: ReadonlyArray<{ label: string; roleClass: string }> = [
  { label: 'Whole / Total', roleClass: 'role-slate' },
  { label: 'Part / Divisor', roleClass: 'role-amber' },
  { label: 'Answer / Match', roleClass: 'role-emerald' },
  { label: 'Take Away / Product', roleClass: 'role-rose' },
  { label: 'Regroup / Pattern', roleClass: 'role-indigo' },
];

describe('LaunchPage hero draggable grade bookmark pills', () => {
  afterEach(() => {
    vi.doUnmock('react');
    vi.doUnmock('../context/ClassroomContext.tsx');
    vi.resetModules();
  });

  it('renders compact draggable K–G5 pills without raw #/grade- link text and uses compact grade cards & quick strips', () => {
    const html = renderToStaticMarkup(
      createElement(ClassroomProvider, null, createElement(LaunchPage, { onNavigate: vi.fn() }))
    );

    expect(html).toContain('Quick teacher bookmarks (drag to bar or click):');
    const totals = getCurriculumTotals(GRADE_LIST);
    expect(html).toContain(`Zero Student Data Saved · ${totals.gradeRangeLabel}`);
    expect(html).toContain(`${totals.unitCount} Units · ${totals.studioCount} Interactive Visual Studios`);
    expect(html).toContain('@min-[640px]:grid-cols-2 @min-[1024px]:grid-cols-3');
    expect(html).toContain('grid grid-cols-3 gap-1.5 @min-[480px]:grid-cols-6');
    expect(html).not.toContain('flex-1 min-w-[9.5rem]');
    expect(html).not.toContain('All 7 Units Active ·');
    expect(html).toContain('All (K–5)');
    expect(html).toContain('Primary (K–2)');
    expect(html).toContain('Upper (3–5)');
    for (const grade of GRADE_LIST) {
      const studioCount = grade.units.reduce((sum, u) => sum + u.studios.length, 0);
      expect(html).toContain(`${grade.units.length} Units · ${studioCount} Studios`);
      expect(html).toContain(`+${studioCount - 2} more`);
    }
    for (const { label, shortLabel, href } of EXPECTED_GRADE_LINKS) {
      const linkRegex = new RegExp(
        `<a\\b[^>]*href="${href}"[^>]*draggable="true"[^>]*title="Drag ${label} Math[^"]*"[^>]*aria-label="${label} Math[^"]*"[^>]*>[\\s\\S]*?>${shortLabel}<[\\s\\S]*?<\\/a>`
      );
      expect(html).toMatch(linkRegex);
      expect(html).not.toContain(`<code>${href}</code>`);
      expect(html).not.toContain(`>${href}<`);
      expect(html).toContain(`aria-label="Open ${label} Daily Warm-Up"`);
      expect(html).toContain(`aria-label="Open ${label} Review Packet"`);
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

  it('renders zero inline style= attributes and zero prohibited copy/colors for strict CSP and WCAG compliance', () => {
    const html = renderToStaticMarkup(
      createElement(ClassroomProvider, null, createElement(LaunchPage, { onNavigate: vi.fn() }))
    );

    expect(html).not.toMatch(/\sstyle\s*=/i);
    expect(html).not.toMatch(/\bbg-amber-600\b/);
    expect(html).not.toMatch(/\b(?:bg|border|text|ring|accent)-orange-/);
    expect(html).not.toMatch(/\b(?:AI|Gemini|LLM|Amplify)\b|Powered by AI/i);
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

  it('renders a clean Hero without Exit Ticket Builder or Word Problem & PDF Studio buttons, keeping For Teachers & School IT and role chips', () => {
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

    expect(heroHtml).not.toContain('Exit Ticket Builder');
    expect(heroHtml).not.toContain('Word Problem &amp; PDF Studio');
    expect(heroHtml).not.toContain('Word Problem & PDF Studio');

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
    const setTeacherToolsOpen = vi.fn();
    const setGradeBand = vi.fn();

    let stateCall = 0;
    vi.resetModules();
    vi.doMock('react', async () => {
      const actual = await vi.importActual<typeof import('react')>('react');
      return {
        ...actual,
        useState: <T,>(initialState: T | (() => T)) => {
          const idx = stateCall++;
          const val = typeof initialState === 'function' ? (initialState as () => T)() : initialState;
          const setter = idx === 0 ? setApprovalOpen : idx === 1 ? setTeacherToolsOpen : setGradeBand;
          return [val, setter];
        },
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
      expect(anchor!.props.className).toContain('min-w-[44px]');
    }

    const heroButtons = collectElements(heroSection, 'button');
    expect(heroButtons).toHaveLength(EXPECTED_HERO_ACTIONS.length);
    for (const { label } of EXPECTED_HERO_ACTIONS) {
      const btn = heroButtons.find((el) => getTextContent(el).includes(label));
      expect(btn, `Expected hero action button "${label}"`).toBeDefined();
      expect(btn!.props.className).toContain('min-h-[44px]');
      expect(typeof btn!.props.onClick).toBe('function');

      playSound.mockClear();
      onNavigate.mockClear();
      setApprovalOpen.mockClear();
      btn!.props.onClick!({});

      expect(playSound).toHaveBeenCalledWith('click');
      expect(setApprovalOpen).toHaveBeenCalledWith(true);
    }
  });

  it('elevates Grade 1/2/3/4/5 Studio Hubs directly below the Hero under "For Students" and keeps Search, Glossary, and Warm-Up intact', async () => {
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

    const sectionLabels = sections.map((s) => s.props['aria-label'] ?? 'hero');
    expect(sectionLabels).toEqual([
      'hero',
      'Choose a grade level',
      'Teacher Prep & Print Tools',
      'Search standards and skills',
      'Bilingual Math Vocabulary Glossary',
      'Bell-to-Bell Lesson Cycle and Daily Warm-Up',
    ]);

    const gradeHubsSection = sections[1];
    expect(getTextContent(gradeHubsSection)).toContain('For Students');

    const bandTabs = collectElements(gradeHubsSection, 'button').filter(
      (b) => b.props.role === 'tab'
    );
    expect(bandTabs.map((b) => getTextContent(b))).toEqual([
      'All (K–5)',
      'Primary (K–2)',
      'Upper (3–5)',
    ]);
    expect(bandTabs[0].props['aria-selected']).toBe(true);
    for (const tab of bandTabs) {
      expect(tab.props.className).toContain('min-h-[44px]');
    }

    const gradeButtons = collectElements(gradeHubsSection, 'button').filter((b) =>
      getTextContent(b).includes('Open ')
    );
    expect(gradeButtons).toHaveLength(6);
    for (const grade of GRADE_LIST) {
      const btn = gradeButtons.find((b) => getTextContent(b).includes(`Open ${grade.label}`));
      expect(btn, `Expected card button for ${grade.label}`).toBeDefined();
      expect(getTextContent(btn!)).toContain(`${grade.label} Math`);
      playSound.mockClear();
      onNavigate.mockClear();
      btn!.props.onClick!({});
      expect(playSound).toHaveBeenCalledWith('click');
      expect(onNavigate).toHaveBeenCalledWith(grade.hubPath);
    }
  });

  it('filters grade cards via Option A band tabs (All K–5, Primary K–2, Upper 3–5) while keeping Search, Glossary, and Warm-Up intact', async () => {
    const renderWithBand = async (band: 'all' | 'k2' | '35') => {
      const playSound = vi.fn();
      const setApprovalOpen = vi.fn();
      const setTeacherToolsOpen = vi.fn();
      const setGradeBand = vi.fn();
      let stateCall = 0;

      vi.resetModules();
      vi.doMock('react', async () => {
        const actual = await vi.importActual<typeof import('react')>('react');
        return {
          ...actual,
          useState: <T,>(initialState: T | (() => T)) => {
            const idx = stateCall++;
            const val =
              idx === 2
                ? (band as unknown as T)
                : typeof initialState === 'function'
                  ? (initialState as () => T)()
                  : initialState;
            const setter = idx === 0 ? setApprovalOpen : idx === 1 ? setTeacherToolsOpen : setGradeBand;
            return [val, setter];
          },
        };
      });
      vi.doMock('../context/ClassroomContext.tsx', () => ({
        useClassroom: () => ({ playSound }),
      }));

      const { LaunchPage: BandLaunchPage } = await import('./LaunchPage.tsx');
      const tree = BandLaunchPage({ onNavigate: vi.fn() });
      const gradeHubsSection = collectElements(tree, 'section')[1];
      const gradeButtons = collectElements(gradeHubsSection, 'button').filter((b) =>
        getTextContent(b).includes('Open ')
      );
      const bandTabs = collectElements(gradeHubsSection, 'button').filter(
        (b) => b.props.role === 'tab'
      );
      return { gradeButtons, bandTabs, playSound, setGradeBand };
    };

    const allState = await renderWithBand('all');
    expect(allState.gradeButtons).toHaveLength(6);
    expect(allState.bandTabs[0].props['aria-selected']).toBe(true);
    allState.bandTabs[1].props.onClick!({});
    expect(allState.playSound).toHaveBeenCalledWith('click');
    expect(allState.setGradeBand).toHaveBeenCalledWith('k2');
    allState.bandTabs[2].props.onClick!({});
    expect(allState.setGradeBand).toHaveBeenCalledWith('35');

    const k2State = await renderWithBand('k2');
    expect(k2State.bandTabs[1].props['aria-selected']).toBe(true);
    expect(k2State.gradeButtons.map((b) => getTextContent(b))).toHaveLength(3);
    for (const label of ['Kindergarten', 'Grade 1', 'Grade 2']) {
      expect(k2State.gradeButtons.some((b) => getTextContent(b).includes(`Open ${label}`))).toBe(true);
    }

    const upperState = await renderWithBand('35');
    expect(upperState.bandTabs[2].props['aria-selected']).toBe(true);
    expect(upperState.gradeButtons).toHaveLength(3);
    for (const label of ['Grade 3', 'Grade 4', 'Grade 5']) {
      expect(upperState.gradeButtons.some((b) => getTextContent(b).includes(`Open ${label}`))).toBe(true);
    }
  });

  it('collapses "Teacher Prep & Print Tools" by default and expands on toggle to expose Word Problem & PDF Studio, Review Packet Builder, and Exit Ticket Builder', async () => {
    // 1. Default collapsed SSR render
    const collapsedHtml = renderToStaticMarkup(
      createElement(ClassroomProvider, null, createElement(LaunchPage, { onNavigate: vi.fn() }))
    );

    const teacherSectionMatch = collapsedHtml.match(
      /<section\b[^>]*aria-label="Teacher Prep &amp; Print Tools"[^>]*>[\s\S]*?<\/section>/
    );
    expect(teacherSectionMatch, 'Expected Teacher Prep & Print Tools <section>').not.toBeNull();
    const teacherSectionHtml = teacherSectionMatch![0];

    expect(teacherSectionHtml).toContain('For Teachers');
    expect(teacherSectionHtml).toContain('Teacher Prep &amp; Print Tools');
    expect(teacherSectionHtml).toContain('aria-expanded="false"');
    expect(teacherSectionHtml).toContain('aria-controls="teacher-prep-tools-panel"');
    expect(teacherSectionHtml).toMatch(/<div\b[^>]*id="teacher-prep-tools-panel"[^>]*\bhidden(?:="")?[^>]*>/);
    expect(teacherSectionHtml).toContain('class="hidden"');

    // 2. Verify toggle button action in collapsed state
    const playSound = vi.fn();
    const onNavigate = vi.fn();
    const setApprovalOpen = vi.fn();
    const setTeacherToolsOpen = vi.fn();
    const setGradeBand = vi.fn();

    let stateCall = 0;
    vi.resetModules();
    vi.doMock('react', async () => {
      const actual = await vi.importActual<typeof import('react')>('react');
      return {
        ...actual,
        useState: <T,>(initialState: T | (() => T)) => {
          const idx = stateCall++;
          const val = typeof initialState === 'function' ? (initialState as () => T)() : initialState;
          const setter = idx === 0 ? setApprovalOpen : idx === 1 ? setTeacherToolsOpen : setGradeBand;
          return [val, setter];
        },
      };
    });
    vi.doMock('../context/ClassroomContext.tsx', () => ({
      useClassroom: () => ({ playSound }),
    }));

    const { LaunchPage: CollapsedLaunchPage } = await import('./LaunchPage.tsx');
    const collapsedTree = CollapsedLaunchPage({ onNavigate });
    const collapsedSection = collectElements(collapsedTree, 'section').find(
      (s) => s.props['aria-label'] === 'Teacher Prep & Print Tools'
    );
    expect(collapsedSection).toBeDefined();

    const toggleBtn = collectElements(collapsedSection!, 'button').find(
      (b) => b.props['aria-controls'] === 'teacher-prep-tools-panel'
    );
    expect(toggleBtn).toBeDefined();
    expect(toggleBtn!.props['aria-expanded']).toBe(false);
    expect(toggleBtn!.props.className).toContain('min-h-[44px]');

    toggleBtn!.props.onClick!({});
    expect(playSound).toHaveBeenCalledWith('click');
    expect(setTeacherToolsOpen).toHaveBeenCalledTimes(1);
    const updater = setTeacherToolsOpen.mock.calls[0][0] as (prev: boolean) => boolean;
    expect(updater(false)).toBe(true);
    expect(updater(true)).toBe(false);

    // 3. Expanded state (approvalOpen = false at index 0, teacherToolsOpen = true at index 1, gradeBand = 'all' at index 2)
    stateCall = 0;
    vi.resetModules();
    vi.doMock('react', async () => {
      const actual = await vi.importActual<typeof import('react')>('react');
      return {
        ...actual,
        useState: <T,>(initialState: T | (() => T)) => {
          const idx = stateCall++;
          const val =
            idx === 1
              ? (true as unknown as T)
              : typeof initialState === 'function'
                ? (initialState as () => T)()
                : initialState;
          const setter = idx === 0 ? setApprovalOpen : idx === 1 ? setTeacherToolsOpen : setGradeBand;
          return [val, setter];
        },
      };
    });
    vi.doMock('../context/ClassroomContext.tsx', () => ({
      useClassroom: () => ({ playSound }),
    }));

    const { LaunchPage: ExpandedLaunchPage } = await import('./LaunchPage.tsx');
    const expandedTree = ExpandedLaunchPage({ onNavigate });
    const expandedSection = collectElements(expandedTree, 'section').find(
      (s) => s.props['aria-label'] === 'Teacher Prep & Print Tools'
    );
    expect(expandedSection).toBeDefined();

    const expandedHtml = renderToStaticMarkup(expandedSection!);
    expect(expandedHtml).toContain('aria-expanded="true"');
    expect(expandedHtml).not.toMatch(/<div\b[^>]*id="teacher-prep-tools-panel"[^>]*\bhidden(?:="")?/);
    expect(expandedHtml).not.toMatch(/\sstyle\s*=/i);

    const expandedToggle = collectElements(expandedSection!, 'button').find(
      (b) => b.props['aria-controls'] === 'teacher-prep-tools-panel'
    );
    expect(expandedToggle!.props['aria-expanded']).toBe(true);

    const panelDiv = collectElements(expandedSection!, 'div').find(
      (d) => d.props.id === 'teacher-prep-tools-panel'
    );
    expect(panelDiv).toBeDefined();
    expect(panelDiv!.props.hidden).toBe(false);
    expect(panelDiv!.props.className).not.toBe('hidden');

    const panelButtons = collectElements(panelDiv!, 'button');
    for (const btn of panelButtons) {
      expect(btn.props.className).toContain('min-h-[44px]');
    }

    const wordProblemBtn = panelButtons.find((b) => getTextContent(b).includes('Word Problem & PDF Studio'));
    expect(wordProblemBtn).toBeDefined();
    onNavigate.mockClear();
    wordProblemBtn!.props.onClick!({});
    expect(onNavigate).toHaveBeenCalledWith('/word-problems');

    const openReviewBtn = panelButtons.find((b) => getTextContent(b).includes('Open Review Packet Builder'));
    expect(openReviewBtn).toBeDefined();
    onNavigate.mockClear();
    openReviewBtn!.props.onClick!({});
    expect(onNavigate).toHaveBeenCalledWith('/review-packet');

    const kinderReviewBtn = panelButtons.find(
      (b) => b.props['aria-label'] === 'Open Kindergarten Review Packet'
    );
    expect(kinderReviewBtn).toBeDefined();
    expect(getTextContent(kinderReviewBtn!)).toBe('K');
    onNavigate.mockClear();
    kinderReviewBtn!.props.onClick!({});
    expect(onNavigate).toHaveBeenCalledWith('/review-packet', { grade: 'k' });

    for (const g of [1, 2, 3, 4, 5]) {
      const gradeBtn = panelButtons.find(
        (b) => b.props['aria-label'] === `Open Grade ${g} Review Packet`
      );
      expect(gradeBtn).toBeDefined();
      expect(getTextContent(gradeBtn!)).toBe(`G${g}`);
      onNavigate.mockClear();
      gradeBtn!.props.onClick!({});
      expect(onNavigate).toHaveBeenCalledWith('/review-packet', { grade: String(g) });
    }

    const exitTicketBtn = panelButtons.find((b) => getTextContent(b).includes('Exit Ticket Builder'));
    expect(exitTicketBtn).toBeDefined();
    onNavigate.mockClear();
    exitTicketBtn!.props.onClick!({});
    expect(onNavigate).toHaveBeenCalledWith('/exit-ticket');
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

    const kHtml = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(BookmarkToast, {
          grade: 0,
          shareUrl: 'https://elementarymath.org/#/grade-k',
          onDismiss: vi.fn(),
        })
      )
    );
    expect(kHtml).toContain('Bookmark Kindergarten Math:');
    expect(kHtml).toContain('border-rose-300');
    expect(kHtml).not.toMatch(/\sstyle\s*=/i);
  });
});
