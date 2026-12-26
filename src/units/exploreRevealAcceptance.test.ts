/// <reference types="vite/client" />
import { createElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ExploreRevealToggle, type ExploreRevealAccent } from '../components/ExploreRevealToggle.tsx';
import { NumberBondSvg } from '../components/manipulatives/NumberBondSvg.tsx';

type GenericEl = ReactElement<{
  type?: string;
  role?: string;
  tabIndex?: number;
  disabled?: boolean;
  value?: string | number;
  className?: string;
  'aria-label'?: string;
  'aria-pressed'?: boolean;
  'aria-selected'?: boolean;
  onClick?: (event?: unknown) => unknown;
  onChange?: (event: { target: { value: string } }) => unknown;
  onKeyDown?: (event: { key: string; preventDefault: () => void }) => unknown;
  children?: ReactNode;
}>;

function maybeExpandPureSubcomponent(node: ReactElement): ReactNode | null {
  if (typeof node.type !== 'function') return null;
  const name = node.type.name ?? '';
  if (
    name === 'EarlyReaderToggle' ||
    name === 'ExploreRevealToggle' ||
    name === 'SpeakButton' ||
    name === 'StoryContextCard' ||
    name.endsWith('Helper') ||
    name.endsWith('Svg')
  ) {
    return (node.type as (props: unknown) => ReactNode)(node.props);
  }
  return null;
}

function collectByTag(node: ReactNode, tag: string, out: GenericEl[] = []): GenericEl[] {
  if (Array.isArray(node)) {
    for (const child of node) collectByTag(child, tag, out);
    return out;
  }
  if (!isValidElement(node)) return out;
  if (node.type === tag) out.push(node as GenericEl);
  const expanded = maybeExpandPureSubcomponent(node);
  if (expanded !== null) {
    collectByTag(expanded, tag, out);
    return out;
  }
  const props = node.props as { children?: ReactNode };
  if (props?.children !== undefined) collectByTag(props.children, tag, out);
  return out;
}

function getText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(getText).join('');
  if (!isValidElement(node)) return '';
  const expanded = maybeExpandPureSubcomponent(node);
  if (expanded !== null) return getText(expanded);
  const props = node.props as { children?: ReactNode };
  return props?.children !== undefined ? getText(props.children) : '';
}

function findButton(node: ReactNode, text: string): GenericEl | undefined {
  return collectByTag(node, 'button').find((b) => getText(b).includes(text));
}

function findButtonByAria(node: ReactNode, ariaSubstring: string): GenericEl | undefined {
  return collectByTag(node, 'button').find((b) =>
    (b.props['aria-label'] ?? '').includes(ariaSubstring)
  );
}

function findInputByAria(node: ReactNode, ariaSubstring: string): GenericEl | undefined {
  return collectByTag(node, 'input').find((inp) =>
    (inp.props['aria-label'] ?? '').includes(ariaSubstring)
  );
}

function depsChanged(
  prev: readonly unknown[] | undefined,
  next: readonly unknown[] | undefined
): boolean {
  if (prev === undefined || next === undefined) return true;
  if (prev.length !== next.length) return true;
  for (let i = 0; i < prev.length; i++) {
    if (!Object.is(prev[i], next[i])) return true;
  }
  return false;
}

interface MountedHarness {
  render: (params: Record<string, string>) => ReactElement;
  runEffects: () => void;
  updateParams: ReturnType<typeof vi.fn>;
  playSound: ReturnType<typeof vi.fn>;
  speakNow: ReturnType<typeof vi.fn>;
  setActiveSpeechText: ReturnType<typeof vi.fn>;
  latestGlobalSpeech: () => string;
  speakButtonTexts: (tree: ReactElement) => string[];
}

async function mountStudioHarness(
  modulePath: string,
  exportName: string
): Promise<MountedHarness> {
  vi.resetModules();

  const stateSlots: unknown[] = [];
  const refSlots: Array<{ current: unknown }> = [];
  const memoSlots: Array<{ deps: readonly unknown[] | undefined; value: unknown }> = [];
  const effectSlots: Array<{
    deps: readonly unknown[] | undefined;
    cleanup: (() => void) | void;
  }> = [];
  const pendingEffects: Array<{
    idx: number;
    fn: () => unknown;
    deps: readonly unknown[] | undefined;
  }> = [];

  let stateIdx = 0;
  let refIdx = 0;
  let memoIdx = 0;
  let effectIdx = 0;

  const updateParams = vi.fn();
  const playSound = vi.fn();
  const speakNow = vi.fn();
  const setActiveSpeechText = vi.fn();

  vi.stubGlobal('window', {
    innerWidth: 1280,
    location: { href: 'https://elementarymath.org/#/', hash: '#/' },
    setTimeout: vi.fn((fn: () => void) => {
      if (typeof fn === 'function') fn();
      return 1;
    }),
    clearTimeout: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    print: vi.fn(),
    speechSynthesis: {
      speak: vi.fn(),
      cancel: vi.fn(),
      getVoices: vi.fn(() => []),
    },
  });
  vi.stubGlobal('document', {
    body: {},
    documentElement: { classList: { toggle: vi.fn(), add: vi.fn(), remove: vi.fn() } },
  });

  let idCounter = 0;

  vi.doMock('react', async () => {
    const actual = await vi.importActual<typeof import('react')>('react');
    return {
      ...actual,
      useId: () => `reveal-id-${idCounter++}`,
      useState: (initial: unknown) => {
        const idx = stateIdx++;
        if (!(idx in stateSlots)) {
          stateSlots[idx] =
            typeof initial === 'function' ? (initial as () => unknown)() : initial;
        }
        const setter = (updater: unknown) => {
          stateSlots[idx] =
            typeof updater === 'function'
              ? (updater as (prev: unknown) => unknown)(stateSlots[idx])
              : updater;
        };
        return [stateSlots[idx], setter];
      },
      useRef: <T,>(initialValue: T) => {
        const idx = refIdx++;
        if (!(idx in refSlots)) {
          refSlots[idx] = { current: initialValue };
        }
        return refSlots[idx] as { current: T };
      },
      useMemo: <T,>(factory: () => T, deps?: readonly unknown[]) => {
        const idx = memoIdx++;
        if (!(idx in memoSlots) || depsChanged(memoSlots[idx].deps, deps)) {
          memoSlots[idx] = { deps, value: factory() };
        }
        return memoSlots[idx].value as T;
      },
      useCallback: <T,>(fn: T) => fn,
      useEffect: (fn: () => unknown, deps?: readonly unknown[]) => {
        const idx = effectIdx++;
        pendingEffects.push({ idx, fn, deps });
      },
    };
  });

  vi.doMock('react-dom', async () => {
    const actual = await vi.importActual<typeof import('react-dom')>('react-dom');
    return {
      ...actual,
      createPortal: () => null,
    };
  });

  vi.doMock('../context/ClassroomContext.tsx', () => ({
    useClassroom: () => ({
      playSound,
      registerKeypadHandler: vi.fn(),
      setActiveSpeechText,
      speakNow,
    }),
  }));

  const mod = (await import(/* @vite-ignore */ modulePath)) as Record<
    string,
    (props: {
      params: Record<string, string>;
      updateParams: (patch: Record<string, string | undefined>) => void;
    }) => ReactElement
  >;
  const Comp = mod[exportName];
  if (!Comp) throw new Error(`Missing export ${exportName} in ${modulePath}`);

  const runEffects = () => {
    const queued = pendingEffects.splice(0, pendingEffects.length);
    for (const item of queued) {
      const prev = effectSlots[item.idx];
      if (!prev || depsChanged(prev.deps, item.deps)) {
        if (prev && typeof prev.cleanup === 'function') {
          prev.cleanup();
        }
        const cleanup = item.fn();
        effectSlots[item.idx] = {
          deps: item.deps,
          cleanup: typeof cleanup === 'function' ? (cleanup as () => void) : undefined,
        };
      }
    }
  };

  const render = (params: Record<string, string>): ReactElement => {
    stateIdx = 0;
    refIdx = 0;
    memoIdx = 0;
    effectIdx = 0;
    pendingEffects.length = 0;
    return Comp({ params, updateParams });
  };

  const latestGlobalSpeech = (): string => {
    const calls = setActiveSpeechText.mock.calls;
    for (let i = calls.length - 1; i >= 0; i--) {
      const val = calls[i][0];
      if (typeof val === 'string') return val;
    }
    return '';
  };

  const speakButtonTexts = (tree: ReactElement): string[] => {
    speakNow.mockClear();
    const btns = collectByTag(tree, 'button').filter((b) =>
      (b.props['aria-label'] ?? '').includes('read this aloud')
    );
    for (const b of btns) b.props.onClick?.();
    return speakNow.mock.calls.map((c) => String(c[0] ?? ''));
  };

  return {
    render,
    runEffects,
    updateParams,
    playSound,
    speakNow,
    setActiveSpeechText,
    latestGlobalSpeech,
    speakButtonTexts,
  };
}

afterEach(() => {
  vi.doUnmock('react');
  vi.doUnmock('react-dom');
  vi.doUnmock('../context/ClassroomContext.tsx');
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.resetModules();
});

describe('ExploreRevealToggle & NumberBondSvg contracts', () => {
  it('ExploreRevealToggle exposes aria-pressed, min-h-[44px], Eye/EyeOff SVG icons, labels, and zero inline styles', () => {
    const onToggle = vi.fn();
    const accents: ExploreRevealAccent[] = ['rose', 'sky', 'emerald', 'amber', 'indigo', 'teal'];

    for (const accent of accents) {
      const hiddenHtml = renderToStaticMarkup(
        createElement(ExploreRevealToggle, {
          revealed: false,
          onToggle,
          accent,
        })
      );
      expect(hiddenHtml).toContain('aria-pressed="false"');
      expect(hiddenHtml).toContain('min-h-[44px]');
      expect(hiddenHtml).toContain('Reveal Missing Part (?)');
      expect(hiddenHtml).toContain('lucide-eye');
      expect(hiddenHtml).not.toContain('lucide-eye-off');
      expect(hiddenHtml).not.toMatch(/\sstyle\s*=/i);
      expect(hiddenHtml).not.toMatch(/\bbg-amber-600\b|\bbg-amber-500\b|\borange-/);

      const revealedHtml = renderToStaticMarkup(
        createElement(ExploreRevealToggle, {
          revealed: true,
          onToggle,
          accent,
        })
      );
      expect(revealedHtml).toContain('aria-pressed="true"');
      expect(revealedHtml).toContain('Hide Missing Part (?)');
      expect(revealedHtml).toContain('lucide-eye-off');
      expect(revealedHtml).not.toMatch(/\sstyle\s*=/i);
      expect(revealedHtml).not.toMatch(/\bbg-amber-600\b|\bbg-amber-500\b|\borange-/);
    }

    const customHtml = renderToStaticMarkup(
      createElement(ExploreRevealToggle, {
        revealed: false,
        onToggle,
        revealText: 'Reveal Part B',
        hideText: 'Hide Part B',
        className: 'min-h-[48px]',
      })
    );
    expect(customHtml).toContain('Reveal Part B');
    expect(customHtml).toContain('min-h-[48px]');

    const tree = ExploreRevealToggle({ revealed: false, onToggle, unknownLabel: 'Answer' });
    tree.props.onClick();
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('NumberBondSvg supports highlightSlot concentric ring and accessible onUnknownClick tap/keyboard reveal', async () => {
    const onUnknownClick = vi.fn();

    const clickableHtml = renderToStaticMarkup(
      createElement(NumberBondSvg, {
        whole: 13,
        partA: 8,
        partB: null,
        unknownSlot: 'partB',
        onUnknownClick,
      })
    );
    expect(clickableHtml).toContain('role="group"');
    expect(clickableHtml).toContain('role="button"');
    expect(clickableHtml).toContain('tabindex="0"');
    expect(clickableHtml).toContain('aria-label="Reveal Part 2 unknown"');
    expect(clickableHtml).not.toMatch(/\sstyle\s*=/i);

    const highlightedHtml = renderToStaticMarkup(
      createElement(NumberBondSvg, {
        whole: 13,
        partA: 8,
        partB: 5,
        highlightSlot: 'partB',
      })
    );
    expect(highlightedHtml).toContain('r="35"');
    expect(highlightedHtml).toContain('stroke-dasharray="4 2"');
    expect(highlightedHtml).toContain('stroke-width="4"');
    expect(highlightedHtml).not.toMatch(/\sstyle\s*=/i);

    vi.resetModules();
    vi.doMock('react', async () => {
      const actual = await vi.importActual<typeof import('react')>('react');
      return {
        ...actual,
        useId: () => 'test-bond-id',
      };
    });

    try {
      const { NumberBondSvg: MockedNumberBondSvg } = await import(
        '../components/manipulatives/NumberBondSvg.tsx'
      );
      const clickableTree = MockedNumberBondSvg({
        whole: 13,
        partA: 8,
        partB: null,
        unknownSlot: 'partB',
        onUnknownClick,
      });

      const unknownGroup = collectByTag(clickableTree, 'g').find(
        (g) => g.props['aria-label'] === 'Reveal Part 2 unknown'
      );
      expect(unknownGroup).toBeDefined();
      expect(unknownGroup!.props.role).toBe('button');
      expect(unknownGroup!.props.tabIndex).toBe(0);

      unknownGroup!.props.onClick?.();
      expect(onUnknownClick).toHaveBeenCalledWith('partB');

      const enterPrevent = vi.fn();
      unknownGroup!.props.onKeyDown?.({ key: 'Enter', preventDefault: enterPrevent });
      expect(enterPrevent).toHaveBeenCalledTimes(1);
      expect(onUnknownClick).toHaveBeenCalledWith('partB');

      const spacePrevent = vi.fn();
      unknownGroup!.props.onKeyDown?.({ key: ' ', preventDefault: spacePrevent });
      expect(spacePrevent).toHaveBeenCalledTimes(1);
      expect(onUnknownClick).toHaveBeenCalledTimes(3);
    } finally {
      vi.doUnmock('react');
      vi.resetModules();
    }
  });
});

describe('Explore non-spoiling reveal acceptance across all 8 target studios', () => {
  it('1a. StoryProblemsStudio Tab 1 (Unknown Addend): hides 5 initially, reveals via toggle & NumberBondSvg tap, and resets on preset/mode change', async () => {
    const h = await mountStudioHarness('../units/g1-story-problems/StoryProblemsStudio.tsx', 'StoryProblemsStudio');
    let tree = h.render({ mode: 'explore', tab: 'number-bonds' });
    h.runEffects();
    let html = renderToStaticMarkup(tree);

    expect(html).toContain('8 + ? = 13');
    expect(html).not.toContain('8 + 5 = 13');
    expect(html).not.toContain('jump 1 to 10, then 5 more');
    expect(html).toContain('Reveal Missing Part (?)');
    expect(html).toContain('aria-label="Reveal Part 2 unknown"');

    const hiddenSpeech = [h.latestGlobalSpeech(), ...h.speakButtonTexts(tree)];
    for (const s of hiddenSpeech) {
      expect(s).not.toContain('8 + 5 = 13');
      expect(s).not.toMatch(/\b5\b/);
    }

    // Reveal via ExploreRevealToggle
    findButton(tree, 'Reveal Missing Part (?)')!.props.onClick!();
    tree = h.render({ mode: 'explore', tab: 'number-bonds' });
    h.runEffects();
    html = renderToStaticMarkup(tree);
    expect(html).toContain('Hide Missing Part (?)');
    expect(html).toContain('role-indigo');
    expect(html).toContain('stroke-dasharray="4 2"');
    expect(h.latestGlobalSpeech()).toContain('8 + 5 = 13');
    expect(h.speakButtonTexts(tree).some((s) => s.includes('8 + 5 = 13'))).toBe(true);

    // Preset switch resets reveal state to hidden
    findButton(tree, '9 + ? = 15')!.props.onClick!();
    tree = h.render({ mode: 'explore', tab: 'number-bonds' });
    h.runEffects();
    html = renderToStaticMarkup(tree);
    expect(html).toContain('9 + ? = 15');
    expect(html).not.toContain('jump 1 to 10, then 5 more');
    expect(h.latestGlobalSpeech()).not.toContain('9 + 6 = 15');

    // Reveal via tapping '?' on NumberBondSvg
    const unknownBond = collectByTag(tree, 'g').find(
      (g) => g.props['aria-label'] === 'Reveal Part 2 unknown'
    );
    expect(unknownBond).toBeDefined();
    unknownBond!.props.onClick!();
    tree = h.render({ mode: 'explore', tab: 'number-bonds' });
    h.runEffects();
    html = renderToStaticMarkup(tree);
    expect(html).toContain('Hide Missing Part (?)');
    expect(html).toContain('jump 1 to 10, then 5 more');
    expect(h.latestGlobalSpeech()).toContain('9 + 6 = 15');
  });

  it('1b. StoryProblemsStudio Tab 2 (True/False & Find Missing Number): hides verdict & unknown initially, reveals cleanly, and resets on preset switch', async () => {
    const h = await mountStudioHarness('../units/g1-story-problems/StoryProblemsStudio.tsx', 'StoryProblemsStudio');
    let tree = h.render({ mode: 'explore', tab: 'equal-balance' });
    h.runEffects();
    let html = renderToStaticMarkup(tree);

    // Default preset 0: 7 = 3 + 4 (True/False)
    expect(html).toContain('Reveal Answer');
    expect(html).not.toContain('True (=)');
    expect(html).not.toContain('Equations work both ways!');
    expect(h.latestGlobalSpeech()).not.toContain('Both sides match');

    findButton(tree, 'Reveal Answer')!.props.onClick!();
    tree = h.render({ mode: 'explore', tab: 'equal-balance' });
    h.runEffects();
    html = renderToStaticMarkup(tree);
    expect(html).toContain('Hide Answer');
    expect(html).toContain('True (=)');
    expect(html).toContain('role-emerald');
    expect(html).toContain('Equations work both ways!');

    // Switch to preset 1 (5 + 3 = 4 + 4) -> resets exploreRevealed and masks "Both sides make 8"
    findButton(tree, '5 + 3 = 4 + 4')!.props.onClick!();
    tree = h.render({ mode: 'explore', tab: 'equal-balance' });
    h.runEffects();
    html = renderToStaticMarkup(tree);
    expect(html).toContain('Reveal Answer');
    expect(html).not.toContain('Both sides make 8');

    // Switch to Missing Number preset (9 + ? = 14) -> resets exploreRevealed
    findButton(tree, '9 + ? = 14')!.props.onClick!();
    tree = h.render({ mode: 'explore', tab: 'equal-balance' });
    h.runEffects();
    html = renderToStaticMarkup(tree);
    expect(html).toContain('Reveal Missing Number (?)');
    expect(html).toContain('9 + ? = 14');
    expect(html).not.toContain('9 + 5 = 14');
    for (const s of [h.latestGlobalSpeech(), ...h.speakButtonTexts(tree)]) {
      expect(s).not.toMatch(/\b5\b/);
    }

    findButton(tree, 'Reveal Missing Number (?)')!.props.onClick!();
    tree = h.render({ mode: 'explore', tab: 'equal-balance' });
    h.runEffects();
    html = renderToStaticMarkup(tree);
    expect(html).toContain('Hide Missing Number (?)');
    expect(html).toContain('role-indigo');
    expect(h.latestGlobalSpeech()).toContain('5');
  });

  it('2. Make10Studio Tab 1 (Make 10 (?)): hides 4 in equation/TenFrame/NumberBond/presets/speech, reveals on toggle & NumberBond tap, resets on stepper', async () => {
    const h = await mountStudioHarness('../units/gk-make-10/Make10Studio.tsx', 'Make10Studio');
    let tree = h.render({ mode: 'explore', tab: 'make-10' });
    h.runEffects();
    let html = renderToStaticMarkup(tree);

    expect(html).toContain('Total: ?');
    expect(html).toContain('Reveal Missing Part (?)');
    expect(html).not.toContain('6 + 4 = 10');
    expect(html).not.toContain('6 and 4 make 10!');
    for (const s of [h.latestGlobalSpeech(), ...h.speakButtonTexts(tree)]) {
      expect(s).not.toContain('6 + 4 = 10');
      expect(s).not.toMatch(/\b4\b/);
    }

    // Reveal via NumberBondSvg tap
    const unknownBond = collectByTag(tree, 'g').find(
      (g) => g.props['aria-label'] === 'Reveal Part 2 unknown'
    );
    expect(unknownBond).toBeDefined();
    unknownBond!.props.onClick!();
    tree = h.render({ mode: 'explore', tab: 'make-10' });
    h.runEffects();
    html = renderToStaticMarkup(tree);
    expect(html).toContain('Hide Missing Part (?)');
    expect(html).not.toContain('Total: ?');
    expect(html).toContain('(6 + 4)');
    expect(html).toContain('role-indigo');
    expect(html).toContain('stroke-dasharray="4 2"');
    expect(h.latestGlobalSpeech()).toContain('6 + 4 = 10');
    expect(h.speakButtonTexts(tree).some((s) => s.includes('6 + 4 = 10'))).toBe(true);

    // Stepper change resets to hidden
    findButtonByAria(tree, 'Increase part 1')!.props.onClick!();
    tree = h.render({ mode: 'explore', tab: 'make-10' });
    h.runEffects();
    html = renderToStaticMarkup(tree);
    expect(html).toContain('Total: ?');
    expect(html).toContain('Reveal Missing Part (?)');
    expect(html).not.toContain('7 + 3 = 10');
  });

  it('3. TeenNumbersStudio Tab 1 (Teen = 10 + ?): hides ones in TenFrame/Rekenrek/NumberBond/stepper/StoryContextCard/presets/speech and reveals cleanly', async () => {
    const h = await mountStudioHarness('../units/gk-teen-numbers/TeenNumbersStudio.tsx', 'TeenNumbersStudio');
    let tree = h.render({ mode: 'explore', tab: 'compose-teens' });
    h.runEffects();

    // Switch sub-mode to Teen = 10 + ?
    findButton(tree, 'Teen = 10 + ?')!.props.onClick!();
    tree = h.render({ mode: 'explore', tab: 'compose-teens' });
    h.runEffects();
    let html = renderToStaticMarkup(tree);

    expect(html).toContain('Total: ?');
    expect(html).toContain('Teen Number:');
    expect(html).not.toContain('Extra Ones:');
    expect(html).not.toContain('14 = 10 + 4');
    expect(html).not.toContain('puts 4 more');
    expect(html).not.toContain('6 extra ones');
    expect(html).toContain('Reveal Missing Part (?)');

    const expectedHiddenSpeech =
      'Solve 14 = 10 + ?. Start with 1 full ten (10). How many extra ones make 14?';
    expect(h.latestGlobalSpeech()).toBe(expectedHiddenSpeech);
    for (const s of [h.latestGlobalSpeech(), ...h.speakButtonTexts(tree)]) {
      expect(s).toBe(expectedHiddenSpeech);
      expect(s).not.toContain('second 10-frame');
      expect(s).not.toContain('14 = 10 + 4');
      expect(s).not.toMatch(/\b4\b/);
    }

    // Switch to Rekenrek model and verify Left: ? and both speech channels remain identical & non-spoiling
    findButton(tree, '20-Bead Rekenrek')!.props.onClick!();
    tree = h.render({ mode: 'explore', tab: 'compose-teens' });
    h.runEffects();
    html = renderToStaticMarkup(tree);
    expect(html).toContain('Left: ?');
    expect(html).not.toContain('Left: 14');
    expect(h.latestGlobalSpeech()).toBe(expectedHiddenSpeech);
    for (const s of [h.latestGlobalSpeech(), ...h.speakButtonTexts(tree)]) {
      expect(s).toBe(expectedHiddenSpeech);
      expect(s).not.toContain('second 10-frame');
    }

    // Reveal via ExploreRevealToggle
    findButton(tree, 'Reveal Missing Part (?)')!.props.onClick!();
    tree = h.render({ mode: 'explore', tab: 'compose-teens' });
    h.runEffects();
    html = renderToStaticMarkup(tree);
    expect(html).toContain('Hide Missing Part (?)');
    expect(html).toContain('Left: 14');
    expect(html).toContain('role-indigo');
    expect(html).toContain('stroke-dasharray="4 2"');
    expect(h.latestGlobalSpeech()).toContain('14 = 10 + 4');
    expect(h.speakButtonTexts(tree).some((s) => s.includes('14 = 10 + 4'))).toBe(true);

    // Increase teen number stepper resets to hidden
    findButtonByAria(tree, 'Increase teen number')!.props.onClick!();
    tree = h.render({ mode: 'explore', tab: 'compose-teens' });
    h.runEffects();
    html = renderToStaticMarkup(tree);
    expect(html).toContain('Left: ?');
    expect(html).toContain('Reveal Missing Part (?)');
    expect(h.latestGlobalSpeech()).not.toContain('15 = 10 + 5');
  });

  it('4. Within20Studio Tab 2 (Think Addition (?)): hides 6 across manipulatives, commutative note, preset note & speech; reveals & resets cleanly', async () => {
    const h = await mountStudioHarness('../units/g1-within-20/Within20Studio.tsx', 'Within20Studio');
    let tree = h.render({ mode: 'explore', tab: 'take-from-20' });
    h.runEffects();

    findButton(tree, 'Think Addition (?)')!.props.onClick!();
    tree = h.render({ mode: 'explore', tab: 'take-from-20' });
    h.runEffects();
    let html = renderToStaticMarkup(tree);

    expect(html).toContain('Total: ?');
    expect(html).toContain('Reveal Missing Part (?)');
    expect(html).not.toContain('8 + 6 = 14');
    expect(html).not.toContain('jump 2 to 10, then 4 more');
    const expectedHiddenSpeech =
      'Solve 8 + ? = 14. Bridge from 8 through 10 to reach 14. How many more counters are needed?';
    expect(h.latestGlobalSpeech()).toBe(expectedHiddenSpeech);
    for (const s of [h.latestGlobalSpeech(), ...h.speakButtonTexts(tree)]) {
      expect(s).toBe(expectedHiddenSpeech);
      expect(s).not.toContain('8 + 6 = 14');
      expect(s).not.toMatch(/\b6\b/);
      expect(s).not.toContain('Jump 2');
      expect(s).not.toContain('jump 4');
    }

    // Reveal via NumberBondSvg tap
    const unknownBond = collectByTag(tree, 'g').find(
      (g) => g.props['aria-label'] === 'Reveal Part 2 unknown'
    );
    expect(unknownBond).toBeDefined();
    unknownBond!.props.onClick!();
    tree = h.render({ mode: 'explore', tab: 'take-from-20' });
    h.runEffects();
    html = renderToStaticMarkup(tree);
    expect(html).toContain('Hide Missing Part (?)');
    expect(html).not.toContain('Total: ?');
    expect(html).toContain('(8 + 6)');
    expect(html).toContain('role-indigo');
    expect(html).toContain('stroke-dasharray="4 2"');
    expect(h.latestGlobalSpeech()).toContain('8 + 6 = 14');
    expect(h.speakButtonTexts(tree).some((s) => s.includes('8 + 6 = 14'))).toBe(true);

    // Stepper change resets to hidden
    findButtonByAria(tree, 'Increase second number')!.props.onClick!();
    tree = h.render({ mode: 'explore', tab: 'take-from-20' });
    h.runEffects();
    html = renderToStaticMarkup(tree);
    expect(html).toContain('Total: ?');
    expect(html).toContain('Reveal Missing Part (?)');
    expect(h.latestGlobalSpeech()).not.toContain('8 + 7 = 15');
  });

  it('5a. AddSubDataStudio Tab 1 (Missing Part (?)): hides answer in visuals/preset note/speech and reveals cleanly', async () => {
    const h = await mountStudioHarness('../units/g2-add-sub-data/AddSubDataStudio.tsx', 'AddSubDataStudio');
    let tree = h.render({ mode: 'explore', tab: 'within-20' });
    h.runEffects();

    findButton(tree, 'Missing Part (?)')!.props.onClick!();
    tree = h.render({ mode: 'explore', tab: 'within-20' });
    h.runEffects();
    let html = renderToStaticMarkup(tree);

    // Default Missing Part (?): 9 + ? = 16
    expect(html).toContain('Total: ?');
    expect(html).toContain('Reveal Missing Part (?)');
    expect(html).not.toContain('Jump 1 to 10, then 6 more');
    const expectedHiddenSpeech =
      'Solve 9 + ? = 16. Start at 9 and bridge through 10 to reach 16. How many more fill the missing part?';
    expect(h.latestGlobalSpeech()).toBe(expectedHiddenSpeech);
    for (const s of [h.latestGlobalSpeech(), ...h.speakButtonTexts(tree)]) {
      expect(s).toBe(expectedHiddenSpeech);
      expect(s).not.toMatch(/\b7\b/);
      expect(s).not.toContain('Jump 1');
      expect(s).not.toContain('jump 6');
      expect(s).not.toContain('9 + 7 = 16');
    }

    findButton(tree, 'Reveal Missing Part (?)')!.props.onClick!();
    tree = h.render({ mode: 'explore', tab: 'within-20' });
    h.runEffects();
    html = renderToStaticMarkup(tree);
    expect(html).toContain('Hide Missing Part (?)');
    expect(html).toContain('role-indigo');
    expect(html).toContain('stroke-dasharray="4 2"');
    expect(h.latestGlobalSpeech()).toContain('9 + 7 = 16');
    expect(h.speakButtonTexts(tree).some((s) => s.includes('9 + 7 = 16'))).toBe(true);

    // Stepper resets to hidden
    findButtonByAria(tree, 'Increase second number')!.props.onClick!();
    tree = h.render({ mode: 'explore', tab: 'within-20' });
    h.runEffects();
    expect(renderToStaticMarkup(tree)).toContain('Total: ?');
    expect(renderToStaticMarkup(tree)).toContain('Reveal Missing Part (?)');
  });

  it('5b. AddSubDataStudio Tab 2 (Question Explorer): masks Answer badge & speech until Reveal Answer is clicked, then resets on question/graph switch', async () => {
    const h = await mountStudioHarness('../units/g2-add-sub-data/AddSubDataStudio.tsx', 'AddSubDataStudio');
    let tree = h.render({ mode: 'explore', tab: 'graphs' });
    h.runEffects();
    let html = renderToStaticMarkup(tree);

    expect(html).toContain('Reveal Answer');
    expect(html).not.toContain('Answer: 4');
    for (const s of [h.latestGlobalSpeech(), ...h.speakButtonTexts(tree)]) {
      expect(s).not.toContain('Answer:');
    }

    findButton(tree, 'Reveal Answer')!.props.onClick!();
    tree = h.render({ mode: 'explore', tab: 'graphs' });
    h.runEffects();
    html = renderToStaticMarkup(tree);
    expect(html).toContain('Hide Answer');
    expect(html).toContain('role-indigo');
    expect(h.latestGlobalSpeech()).toContain('Answer:');
    expect(h.speakButtonTexts(tree).some((s) => s.includes('Answer:'))).toBe(true);

    // Switching question kind resets reveal state
    findButton(tree, 'How Many Fewer')!.props.onClick!();
    tree = h.render({ mode: 'explore', tab: 'graphs' });
    h.runEffects();
    expect(renderToStaticMarkup(tree)).toContain('Reveal Answer');
    expect(h.latestGlobalSpeech()).not.toContain('Answer:');
  });

  it('6. NumberLineOpsStudio Tab 3 (Missing Jump (?)): hides 27 across number line, Target stepper, presets, StoryContextCard & speech; reveals & resets cleanly', async () => {
    const h = await mountStudioHarness('../units/g2-number-line-ops/NumberLineOpsStudio.tsx', 'NumberLineOpsStudio');
    let tree = h.render({ mode: 'explore', tab: 'add-jumps' });
    h.runEffects();

    // Switch to Missing Jump (?) tab (sets 34 + ? = 61, delta 27)
    findButton(tree, 'Missing Jump (?)')!.props.onClick!();
    tree = h.render({ mode: 'explore', tab: 'missing-jump' });
    h.runEffects();
    let html = renderToStaticMarkup(tree);

    expect(html).toContain('Target:');
    expect(html).not.toContain('Jump:');
    expect(getText(tree)).toContain('34 +?= 61');
    expect(html).toContain('35 + ? = 62');
    expect(html).not.toContain('Hop +6 to 40');
    expect(html).not.toContain('hops forward 27');
    expect(html).toContain('Reveal Missing Jump (?)');
    for (const s of [h.latestGlobalSpeech(), ...h.speakButtonTexts(tree)]) {
      expect(s).not.toMatch(/\b27\b/);
    }

    findButton(tree, 'Reveal Missing Jump (?)')!.props.onClick!();
    tree = h.render({ mode: 'explore', tab: 'missing-jump' });
    h.runEffects();
    html = renderToStaticMarkup(tree);
    expect(html).toContain('Hide Missing Jump (?)');
    expect(html).toContain('role-indigo');
    expect(getText(tree)).toContain('34 +27= 61');
    expect(h.latestGlobalSpeech()).toContain('make 4 jumps (+6, +10, +10, +1), and land on 61');
    expect(
      h.speakButtonTexts(tree).some((s) => s.includes('make 4 jumps (+6, +10, +10, +1), and land on 61'))
    ).toBe(true);

    // Changing Target stepper resets to hidden
    findButtonByAria(tree, 'Increase target')!.props.onClick!();
    tree = h.render({ mode: 'explore', tab: 'missing-jump' });
    h.runEffects();
    html = renderToStaticMarkup(tree);
    expect(html).toContain('Reveal Missing Jump (?)');
    expect(h.latestGlobalSpeech()).not.toContain('make 4 jumps');
    expect(h.latestGlobalSpeech()).not.toContain('28');
  });

  it('7. ShapesPerimeterStudio Tab 2 (Hide Last Side (?)): masks last side readout, disables its steppers, hides equation/speech answer, reveals & resets cleanly', async () => {
    const h = await mountStudioHarness('../units/g3-shapes-perimeter/ShapesPerimeterStudio.tsx', 'ShapesPerimeterStudio');
    let tree = h.render({ mode: 'explore', tab: 'perimeter' });
    h.runEffects();

    // Activate Hide Last Side (?) on default rectangle [9, 5, 9, 5] (missing = 5)
    findButton(tree, 'Hide Last Side (?)')!.props.onClick!();
    tree = h.render({ mode: 'explore', tab: 'perimeter' });
    h.runEffects();
    let html = renderToStaticMarkup(tree);

    expect(html).toContain('Missing Side (?): On');
    expect(html).toContain('Reveal Missing Side (?)');
    expect(html).toContain('aria-label="Side 4 hidden"');
    expect(findButtonByAria(tree, 'Decrease side 4')?.props.disabled).toBe(true);
    expect(findButtonByAria(tree, 'Increase side 4')?.props.disabled).toBe(true);
    expect(html).not.toContain('28 − 23 = 5');

    for (const s of [h.latestGlobalSpeech(), ...h.speakButtonTexts(tree)]) {
      expect(s).toContain('Total perimeter is 28 units');
      expect(s).not.toContain('28 − 23 = 5');
    }

    findButton(tree, 'Reveal Missing Side (?)')!.props.onClick!();
    tree = h.render({ mode: 'explore', tab: 'perimeter' });
    h.runEffects();
    html = renderToStaticMarkup(tree);
    expect(html).toContain('Hide Missing Side (?)');
    expect(html).toContain('role-indigo');
    expect(html).toContain('28 − 23 =');
    expect(h.latestGlobalSpeech()).toContain('Missing side equation:');
    expect(h.speakButtonTexts(tree).some((s) => s.includes('Missing side equation:'))).toBe(true);

    // Adjusting side 1 resets reveal state back to hidden
    findButtonByAria(tree, 'Increase side 1')!.props.onClick!();
    tree = h.render({ mode: 'explore', tab: 'perimeter' });
    h.runEffects();
    html = renderToStaticMarkup(tree);
    expect(html).toContain('Reveal Missing Side (?)');
    expect(html).toContain('aria-label="Side 4 hidden"');
    expect(h.latestGlobalSpeech()).not.toContain('Missing side equation:');
  });

  it('8. AnglesShapesStudio Tab 2 (Hide Part B (?)): masks Part B readout, slider/lock label, equation, StoryContextCard & speech; reveals & resets cleanly', async () => {
    const h = await mountStudioHarness('../units/g4-angles-shapes/AnglesShapesStudio.tsx', 'AnglesShapesStudio');
    let tree = h.render({ mode: 'explore', tab: 'angle-sums' });
    h.runEffects();

    // Activate Hide Part B (?) on default right-90 (35° + 55° = 90°)
    findButton(tree, 'Hide Part B (?)')!.props.onClick!();
    tree = h.render({ mode: 'explore', tab: 'angle-sums' });
    h.runEffects();
    let html = renderToStaticMarkup(tree);

    expect(html).toContain('Missing Part B (?): On');
    expect(html).toContain('Reveal Part B');
    expect(html).toContain('Locked to 90° − 35° = ?°');
    expect(html).not.toContain('90° − 35° = 55°');
    for (const s of [h.latestGlobalSpeech(), ...h.speakButtonTexts(tree)]) {
      expect(s).not.toContain('55');
    }

    // Switch to Custom Total -> Part B slider is masked with helper prompt
    findButton(tree, 'Custom Total')!.props.onClick!();
    tree = h.render({ mode: 'explore', tab: 'angle-sums' });
    h.runEffects();
    html = renderToStaticMarkup(tree);
    expect(html).toContain('Part B is hidden (?°). Click Reveal Part B to show or adjust it.');
    expect(findInputByAria(tree, 'Part B angle degrees')).toBeUndefined();

    // Reveal Part B
    findButton(tree, 'Reveal Part B')!.props.onClick!();
    tree = h.render({ mode: 'explore', tab: 'angle-sums' });
    h.runEffects();
    html = renderToStaticMarkup(tree);
    expect(html).toContain('Hide Part B');
    expect(html).toContain('role-indigo');
    expect(findInputByAria(tree, 'Part B angle degrees')).toBeDefined();
    expect(h.latestGlobalSpeech()).toContain('35 degrees plus 55 degrees equals 90 degrees.');
    expect(
      h.speakButtonTexts(tree).some((s) => s.includes('35 degrees plus 55 degrees equals 90 degrees.'))
    ).toBe(true);

    // Changing Part A slider resets exploreRevealPartB to false
    findInputByAria(tree, 'Part A angle degrees')!.props.onChange!({ target: { value: '40' } });
    tree = h.render({ mode: 'explore', tab: 'angle-sums' });
    h.runEffects();
    html = renderToStaticMarkup(tree);
    expect(html).toContain('Reveal Part B');
    expect(html).toContain('Part B is hidden (?°). Click Reveal Part B to show or adjust it.');
    expect(h.latestGlobalSpeech()).not.toContain('55');
  });

  it('9. External hash/back-button [mode, tab] transitions reset explore reveal & clear manual NumberLine hops', async () => {
    const hashResetCases = [
      {
        name: 'StoryProblemsStudio',
        path: '../units/g1-story-problems/StoryProblemsStudio.tsx',
        exportName: 'StoryProblemsStudio',
        initialParams: { mode: 'explore', tab: 'number-bonds' },
        revealText: 'Reveal Missing Part (?)',
        hideText: 'Hide Missing Part (?)',
        externalNextParams: { mode: 'explore', tab: 'equal-balance' },
        externalNextExpectedBtn: 'Reveal Answer',
      },
      {
        name: 'Make10Studio',
        path: '../units/gk-make-10/Make10Studio.tsx',
        exportName: 'Make10Studio',
        initialParams: { mode: 'explore', tab: 'make-10' },
        revealText: 'Reveal Missing Part (?)',
        hideText: 'Hide Missing Part (?)',
        externalNextParams: { mode: 'demo', tab: 'make-10' },
        externalReturnParams: { mode: 'explore', tab: 'make-10' },
        externalNextExpectedBtn: 'Reveal Missing Part (?)',
      },
      {
        name: 'TeenNumbersStudio',
        path: '../units/gk-teen-numbers/TeenNumbersStudio.tsx',
        exportName: 'TeenNumbersStudio',
        initialParams: { mode: 'explore', tab: 'compose-teens' },
        preClickText: 'Teen = 10 + ?',
        revealText: 'Reveal Missing Part (?)',
        hideText: 'Hide Missing Part (?)',
        externalNextParams: { mode: 'demo', tab: 'compose-teens' },
        externalReturnParams: { mode: 'explore', tab: 'compose-teens' },
        externalNextExpectedBtn: 'Reveal Missing Part (?)',
      },
      {
        name: 'ShapesPerimeterStudio',
        path: '../units/g3-shapes-perimeter/ShapesPerimeterStudio.tsx',
        exportName: 'ShapesPerimeterStudio',
        initialParams: { mode: 'explore', tab: 'perimeter' },
        preClickText: 'Hide Last Side (?)',
        revealText: 'Reveal Missing Side (?)',
        hideText: 'Hide Missing Side (?)',
        externalNextParams: { mode: 'explore', tab: 'classify' },
        externalReturnParams: { mode: 'explore', tab: 'perimeter' },
        externalNextExpectedBtn: 'Reveal Missing Side (?)',
      },
      {
        name: 'AnglesShapesStudio',
        path: '../units/g4-angles-shapes/AnglesShapesStudio.tsx',
        exportName: 'AnglesShapesStudio',
        initialParams: { mode: 'explore', tab: 'angle-sums' },
        preClickText: 'Hide Part B (?)',
        revealText: 'Reveal Part B',
        hideText: 'Hide Part B',
        externalNextParams: { mode: 'explore', tab: 'protractor' },
        externalReturnParams: { mode: 'explore', tab: 'angle-sums' },
        externalNextExpectedBtn: 'Reveal Part B',
      },
    ] as const;

    for (const c of hashResetCases) {
      const h = await mountStudioHarness(c.path, c.exportName);
      let tree = h.render(c.initialParams);
      h.runEffects();

      if ('preClickText' in c && c.preClickText) {
        findButton(tree, c.preClickText)!.props.onClick!();
        tree = h.render(c.initialParams);
        h.runEffects();
      }

      findButton(tree, c.revealText)!.props.onClick!();
      tree = h.render(c.initialParams);
      h.runEffects();
      expect(renderToStaticMarkup(tree), `${c.name} should show ${c.hideText}`).toContain(c.hideText);

      // Simulate external hash/back-button navigation changing [mode, tab]
      // Flush 2 render+effect cycles (useStudioShell syncs [mode, tab], then studio useEffect resets reveal)
      h.render(c.externalNextParams);
      h.runEffects();
      tree = h.render(c.externalNextParams);
      h.runEffects();
      if ('externalReturnParams' in c && c.externalReturnParams) {
        h.render(c.externalReturnParams);
        h.runEffects();
        tree = h.render(c.externalReturnParams);
        h.runEffects();
      }
      const finalParams =
        'externalReturnParams' in c && c.externalReturnParams
          ? c.externalReturnParams
          : c.externalNextParams;
      tree = h.render(finalParams);
      h.runEffects();

      const afterHtml = renderToStaticMarkup(tree);
      expect(afterHtml, `${c.name} must reset reveal on external [mode, tab] change`).not.toContain(
        c.hideText
      );
      expect(afterHtml, `${c.name} must show unrevealed toggle after external transition`).toContain(
        c.externalNextExpectedBtn
      );
    }

    // NumberLineOpsStudio: manual hops created in add-jumps must clear on external [mode, tab] change to missing-jump
    const nl = await mountStudioHarness(
      '../units/g2-number-line-ops/NumberLineOpsStudio.tsx',
      'NumberLineOpsStudio'
    );
    let nlTree = nl.render({ mode: 'explore', tab: 'add-jumps' });
    nl.runEffects();

    findButtonByAria(nlTree, 'Jump +10 on number line')!.props.onClick!();
    nlTree = nl.render({ mode: 'explore', tab: 'add-jumps' });
    nl.runEffects();
    expect(renderToStaticMarkup(nlTree)).toContain('Custom Hops: 28 + 10 = 38');

    // External hash/back-button switch to missing-jump (flush useStudioShell + studio useEffect)
    nl.render({ mode: 'explore', tab: 'missing-jump' });
    nl.runEffects();
    nl.render({ mode: 'explore', tab: 'missing-jump' });
    nl.runEffects();
    nlTree = nl.render({ mode: 'explore', tab: 'missing-jump' });
    nl.runEffects();

    const nlHtml = renderToStaticMarkup(nlTree);
    expect(nlHtml).not.toContain('Custom Hops:');
    expect(nlHtml).not.toContain('Clear Hops');
    expect(nlHtml).toContain('Reveal Missing Jump (?)');
    expect(nl.latestGlobalSpeech()).not.toContain('34');
  });
});
