/// <reference types="vite/client" />
import { createElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ClassroomProvider } from '../context/ClassroomContext.tsx';
import type { GradeId } from '../data/curriculum.ts';
import { GradeHubPage } from '../pages/GradeHubPage.tsx';
import { LaunchPage } from '../pages/LaunchPage.tsx';
import { CurriculumSearchBar } from './CurriculumSearchBar.tsx';
import { SchoolApprovalModal } from './SchoolApprovalModal.tsx';
import schoolApprovalModalSource from './SchoolApprovalModal.tsx?raw';

type ElementWithProps = ReactElement<{
  type?: string;
  value?: string;
  className?: string;
  'aria-label'?: string;
  'aria-pressed'?: boolean;
  onClick?: (event?: unknown) => void;
  onKeyDown?: (event: unknown) => void;
  onChange?: (event: unknown) => void;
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

const GRADE_CHIPS: Record<GradeId, readonly string[]> = {
  0: ['K.CC', 'K.OA.A.1', 'Ten Frame', 'Counting'],
  1: ['1.OA', '1.NBT.B.2', 'Number Bond', 'Place Value'],
  2: ['2.NBT', '2.MD.C.7', 'Base-Ten', 'Coins & Clock'],
  3: ['3.MD.C.7', '3.NF.A.1', 'Equal Groups', 'Elapsed Time'],
  4: ['4.NF', '4.OA.B.4', 'Factors', 'Protractor'],
  5: ['5.NBT.B.6', '5.NF.A.1', 'Volume', 'Powers of 10'],
};

describe('CurriculumSearchBar', () => {
  afterEach(() => {
    vi.doUnmock('react');
    vi.doUnmock('react-dom');
    vi.doUnmock('../context/ClassroomContext.tsx');
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  describe('SSR rendering & accessibility', () => {
    it('renders accessible search input, aria-live status region, 4 Launch Page chips, 44px touch targets, and zero inline styles', () => {
      const html = renderToStaticMarkup(
        createElement(
          ClassroomProvider,
          null,
          createElement(CurriculumSearchBar, { onNavigate: vi.fn() })
        )
      );

      expect(html).toContain('Instant Standards &amp; Skill Search');
      expect(html).toMatch(/<input\b[^>]*type="text"[^>]*aria-label="Search standards, skills, or studios"/);
      expect(html).not.toMatch(/type="number"/i);
      expect(html).toContain('min-h-[44px]');
      expect(html).toContain('role="status"');
      expect(html).toContain('aria-live="polite"');
      expect(html).not.toContain('Search all grades');

      for (const chip of ['5.NBT.B.6', '4.NF', 'Area Model', 'Rounding']) {
        expect(html).toMatch(new RegExp(`<button\\b[^>]*min-h-\\[44px\\][^>]*>${chip}<\\/button>`));
      }

      expect(html).not.toMatch(/\sstyle\s*=/i);
      expect(html).not.toContain('bg-amber-600');
      expect(html).not.toMatch(/\borange-/);
    });

    it.each([0, 1, 2, 3, 4, 5] as const)(
      'renders Grade %i tailored chips and Search all grades toggle when gradeFilter is set',
      (grade) => {
        const html = renderToStaticMarkup(
          createElement(
            ClassroomProvider,
            null,
            createElement(CurriculumSearchBar, { onNavigate: vi.fn(), gradeFilter: grade })
          )
        );

        expect(html).toContain('Search all grades');
        expect(html).toContain('aria-pressed="false"');
        expect(html).toContain(grade === 0 ? 'K only' : `G${grade} only`);

        const decodedHtml = html.replaceAll('&amp;', '&');
        for (const chip of GRADE_CHIPS[grade]) {
          expect(decodedHtml).toContain(`>${chip}<`);
        }

        expect(html).not.toMatch(/\sstyle\s*=/i);
        expect(html).not.toContain('bg-amber-600');
        expect(html).not.toMatch(/\borange-/);
      }
    );
  });

  describe('interactive behavior', () => {
    async function setupIsolatedSearchBar(options: {
      query?: string;
      searchAllGrades?: boolean;
      gradeFilter?: GradeId;
    }) {
      const playSound = vi.fn();
      const onNavigate = vi.fn();
      const setQuery = vi.fn();
      const setSearchAllGrades = vi.fn();
      const focusMock = vi.fn();

      const stateValues: unknown[] = [
        options.query ?? '',
        options.searchAllGrades ?? false,
      ];
      const setters = [setQuery, setSearchAllGrades];
      let stateCall = 0;

      vi.resetModules();
      vi.doMock('react', async () => {
        const actual = await vi.importActual<typeof import('react')>('react');
        return {
          ...actual,
          useState: <T,>(initial: T | (() => T)) => {
            const idx = stateCall++;
            const val = idx < stateValues.length ? stateValues[idx] : typeof initial === 'function' ? (initial as () => T)() : initial;
            const setter = setters[idx] ?? vi.fn();
            return [val, setter];
          },
          useRef: () => ({ current: { focus: focusMock } }),
          useEffect: () => {},
          useMemo: <T,>(factory: () => T) => factory(),
        };
      });
      vi.doMock('../context/ClassroomContext.tsx', () => ({
        useClassroom: () => ({ playSound }),
      }));

      const { CurriculumSearchBar: IsolatedSearchBar } = await import('./CurriculumSearchBar.tsx');
      const tree = IsolatedSearchBar({
        onNavigate,
        gradeFilter: options.gradeFilter,
      });

      return {
        tree,
        playSound,
        onNavigate,
        setQuery,
        setSearchAllGrades,
        focusMock,
      };
    }

    it('populates query and plays click sound when an example chip is clicked', async () => {
      const { tree, playSound, setQuery, focusMock } = await setupIsolatedSearchBar({});
      const buttons = collectElements(tree, 'button');
      const chipBtn = buttons.find((b) => getTextContent(b) === '5.NBT.B.6');

      expect(chipBtn).toBeDefined();
      chipBtn!.props.onClick!({});

      expect(playSound).toHaveBeenCalledWith('click');
      expect(setQuery).toHaveBeenCalledWith('5.NBT.B.6');
      expect(focusMock).toHaveBeenCalledTimes(1);
    });

    it('clears query on Escape key and via the explicit Clear button', async () => {
      const { tree, playSound, setQuery, focusMock } = await setupIsolatedSearchBar({
        query: '4.NF',
      });

      const input = collectElements(tree, 'input')[0];
      expect(input).toBeDefined();

      const preventDefault = vi.fn();
      input.props.onKeyDown!({ key: 'Escape', preventDefault });
      expect(preventDefault).toHaveBeenCalledTimes(1);
      expect(playSound).toHaveBeenCalledWith('click');
      expect(setQuery).toHaveBeenCalledWith('');

      playSound.mockClear();
      setQuery.mockClear();

      const clearBtn = collectElements(tree, 'button').find(
        (b) => b.props['aria-label'] === 'Clear search'
      );
      expect(clearBtn).toBeDefined();
      expect(clearBtn!.props.className).toContain('min-h-[44px]');
      expect(clearBtn!.props.className).toContain('min-w-[44px]');

      clearBtn!.props.onClick!({});
      expect(playSound).toHaveBeenCalledWith('click');
      expect(setQuery).toHaveBeenCalledWith('');
      expect(focusMock).toHaveBeenCalledTimes(1);
    });

    it('renders matching studio card with badges, font-mono CCSS tag, skills summary, and Open Studio + Exit Ticket navigation', async () => {
      const { tree, playSound, onNavigate } = await setupIsolatedSearchBar({
        query: '5.NBT.B.6',
      });

      const html = renderToStaticMarkup(tree);
      expect(html).toContain('Showing 1 studio across Grades K–5.');
      expect(html).toContain('Grade 5');
      expect(html).toContain('Unit 4');
      expect(html).toContain('font-mono');
      expect(html).toContain('5.NBT.B.6');
      expect(html).toContain('Box Division Studio');
      expect(html).toContain('3- and 4-digit ÷ 2-digit with difference &lt; divisor check');
      expect(html).not.toMatch(/\sstyle\s*=/i);

      const buttons = collectElements(tree, 'button');
      const openStudioBtn = buttons.find((b) => getTextContent(b).includes('Open Studio'));
      const exitTicketBtn = buttons.find((b) => getTextContent(b).includes('Exit Ticket'));

      expect(openStudioBtn).toBeDefined();
      expect(openStudioBtn!.props.className).toContain('min-h-[44px]');
      openStudioBtn!.props.onClick!({});
      expect(playSound).toHaveBeenCalledWith('click');
      expect(onNavigate).toHaveBeenCalledWith('/division');

      playSound.mockClear();
      onNavigate.mockClear();

      expect(exitTicketBtn).toBeDefined();
      expect(exitTicketBtn!.props.className).toContain('min-h-[44px]');
      exitTicketBtn!.props.onClick!({});
      expect(playSound).toHaveBeenCalledWith('click');
      expect(onNavigate).toHaveBeenCalledWith('/exit-ticket', {
        grade: '5',
        u: 'unit-4',
      });
    });

    it('toggles Search all grades and surfaces cross-grade prompt when otherGradeMatches > 0', async () => {
      const { tree, playSound, setSearchAllGrades } = await setupIsolatedSearchBar({
        query: '5.NBT.B.6',
        gradeFilter: 3,
        searchAllGrades: false,
      });

      const html = renderToStaticMarkup(tree);
      expect(html).toContain('No studios matched &quot;5.NBT.B.6&quot; in Grade 3.');
      expect(html).toContain('1 match found in other grades.');

      const buttons = collectElements(tree, 'button');
      const headerToggle = buttons.find((b) => b.props['aria-pressed'] !== undefined);
      expect(headerToggle).toBeDefined();
      expect(headerToggle!.props['aria-pressed']).toBe(false);

      headerToggle!.props.onClick!({});
      expect(playSound).toHaveBeenCalledWith('click');
      expect(setSearchAllGrades).toHaveBeenCalledTimes(1);
      const updater = setSearchAllGrades.mock.calls[0][0] as (prev: boolean) => boolean;
      expect(updater(false)).toBe(true);

      playSound.mockClear();
      setSearchAllGrades.mockClear();

      const promptAllGradesBtn = buttons.find(
        (b) => b.props['aria-pressed'] === undefined && getTextContent(b) === 'Search all grades'
      );
      expect(promptAllGradesBtn).toBeDefined();
      expect(promptAllGradesBtn!.props.className).toContain('min-h-[44px]');
      promptAllGradesBtn!.props.onClick!({});
      expect(playSound).toHaveBeenCalledWith('click');
      expect(setSearchAllGrades).toHaveBeenCalledWith(true);
    });
  });
});

describe('LaunchPage and GradeHubPage search integration', () => {
  it('renders <section aria-label="Search standards and skills"> in LaunchPage with zero inline styles', () => {
    const html = renderToStaticMarkup(
      createElement(ClassroomProvider, null, createElement(LaunchPage, { onNavigate: vi.fn() }))
    );

    expect(html).toMatch(/<section\b[^>]*aria-label="Search standards and skills"[^>]*>/);
    expect(html).toContain('Instant Standards &amp; Skill Search');
    expect(html).toContain('5.NBT.B.6');
    expect(html).not.toMatch(/\sstyle\s*=/i);
  });

  it.each([0, 1, 2, 3, 4, 5] as const)(
    'renders <section aria-label="Search standards and skills"> in GradeHubPage (Grade %i) with zero inline styles',
    (grade) => {
      const html = renderToStaticMarkup(
        createElement(
          ClassroomProvider,
          null,
          createElement(GradeHubPage, { grade, onNavigate: vi.fn() })
        )
      );

      expect(html).toMatch(/<section\b[^>]*aria-label="Search standards and skills"[^>]*>/);
      expect(html).toContain('Search all grades');
      expect(html).toContain(grade === 0 ? 'K only' : `G${grade} only`);
      expect(html).not.toMatch(/\sstyle\s*=/i);
    }
  );
});

describe('SchoolApprovalModal updated IT summary & Classroom Controls copy', () => {
  afterEach(() => {
    vi.doUnmock('react');
    vi.doUnmock('react-dom');
    vi.doUnmock('../context/ClassroomContext.tsx');
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  function assertSafeCopy(text: string) {
    const cleaned = text.replace(/http:\/\/www\.w3\.org\/2000\/svg/g, '');
    expect(cleaned).not.toMatch(/\bAI\b/i);
    expect(cleaned).not.toMatch(/gemini/i);
    expect(cleaned).not.toMatch(/\bLLM\b/i);
    expect(cleaned).not.toMatch(/https?:\/\//i);
    expect(cleaned).not.toMatch(/\sstyle\s*=/i);
  }

  it('includes first-party api.elementarymath.org, *.elementarymath.org, and Classroom Controls in the Privacy & IT tab', () => {
    const html = renderToStaticMarkup(
      createElement(
        ClassroomProvider,
        null,
        createElement(SchoolApprovalModal, {
          open: true,
          initialGrade: 5,
          onClose: vi.fn(),
          onNavigate: vi.fn(),
        })
      )
    );

    expect(html).toContain('elementarymath.org');
    expect(html).toContain('api.elementarymath.org');
    expect(html).toContain('*.elementarymath.org');
    expect(html).toContain('zero third-party domains, zero CDNs, zero Google Fonts, and zero analytics beacons');

    expect(html).toContain('Classroom Controls');
    expect(html).toContain('Locked Student Exit Tickets (&amp;go=1)');
    expect(html).toContain('Teacher Builder');
    expect(html).toContain('Print/PDF export');
    expect(html).toContain('Answer Keys');
    expect(html).toContain('Classroom-Safe Scratch Pad (Focus Mode &amp; &amp;pad=off)');
    expect(html).toContain('graph paper');
    expect(html).toContain('2-color fine pencil');
    expect(html).toContain('docked-only');
    expect(html).toContain('auto-clears');
    expect(html).toContain('sticky');

    assertSafeCopy(html);
  });

  it('renders refreshed Playbook Cards 2 and 4 and the 1-page printable ItSummaryPrintSheet', async () => {
    async function renderModalState(tab: 'privacy' | 'playbook', printingItSheet: boolean) {
      const stateValues: unknown[] = [tab, 5 as GradeId, printingItSheet];
      let stateCall = 0;

      vi.resetModules();
      vi.doMock('react', async () => {
        const actual = await vi.importActual<typeof import('react')>('react');
        return {
          ...actual,
          useState: <T,>(initial: T | (() => T)) => {
            const idx = stateCall++;
            const val =
              idx < stateValues.length
                ? stateValues[idx]
                : typeof initial === 'function'
                  ? (initial as () => T)()
                  : initial;
            return [val, vi.fn()];
          },
          useRef: (initial: unknown) => ({ current: initial }),
          useEffect: () => {},
        };
      });
      vi.doMock('react-dom', async () => {
        const actual = await vi.importActual<typeof import('react-dom')>('react-dom');
        return {
          ...actual,
          createPortal: (node: ReactNode) => node,
        };
      });
      vi.doMock('../context/ClassroomContext.tsx', () => ({
        useClassroom: () => ({ playSound: vi.fn() }),
      }));
      vi.stubGlobal('document', {
        body: {},
        activeElement: null,
        documentElement: { classList: { add: vi.fn(), remove: vi.fn() } },
      });

      const { SchoolApprovalModal: IsolatedModal } = await import('./SchoolApprovalModal.tsx');
      return renderToStaticMarkup(
        createElement(IsolatedModal, {
          open: true,
          initialGrade: 5,
          onClose: vi.fn(),
          onNavigate: vi.fn(),
        })
      );
    }

    const playbookHtml = await renderModalState('playbook', false);
    expect(playbookHtml).toContain('2 · Google Classroom Links');
    expect(playbookHtml).toContain('locked Student Exit Ticket link (&amp;go=1)');
    expect(playbookHtml).toContain('Focus Mode / Off Scratch Pad toggle (&amp;pad=off)');
    expect(playbookHtml).toContain('4 · ELL &amp; IEP Accommodations');
    expect(playbookHtml).toContain('Read Aloud');
    expect(playbookHtml).toContain('on-screen Keypad');
    expect(playbookHtml).toContain('native mouse/touch Scratch Pad');
    assertSafeCopy(playbookHtml);

    const printSheetHtml = await renderModalState('privacy', true);
    expect(printSheetHtml).toContain('id="print-worksheet-root"');
    expect(printSheetHtml).toContain('42 Units / 48 Studios');
    expect(printSheetHtml).toContain('api.elementarymath.org');
    expect(printSheetHtml).toContain('*.elementarymath.org');
    expect(printSheetHtml).toContain('Classroom Controls:');
    expect(printSheetHtml).toContain('Locked Student Exit Tickets (&amp;go=1)');
    expect(printSheetHtml).toContain('Classroom-Safe Scratch Pad (Focus Mode &amp; &amp;pad=off)');
    expect(printSheetHtml).toContain('graph paper');
    expect(printSheetHtml).toContain('2-color fine pencil');
    expect(printSheetHtml).toContain('docked-only');
    expect(printSheetHtml).toContain('auto-clears');
    assertSafeCopy(printSheetHtml);

    assertSafeCopy(schoolApprovalModalSource);
  });
});
