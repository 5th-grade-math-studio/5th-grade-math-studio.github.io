/// <reference types="vite/client" />
import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import appSource from '../App.tsx?raw';
import { getStudioRoute, STUDIO_ROUTE_LIST, STUDIO_ROUTES } from '../data/studioRoutes.ts';
import {
  ALL_STUDIO_SPECS,
  createStudioHarnessController,
  getStudioSpecsForExtraGrades,
  verifyStudioBehavioralContract,
  type StudioComponent,
} from './studioBehavioralHarness.ts';

type GenericEl = ReactElement<{
  id?: string;
  type?: string;
  value?: string;
  disabled?: boolean;
  className?: string;
  'aria-label'?: string;
  'aria-pressed'?: boolean;
  onClick?: (event?: unknown) => unknown;
  onChange?: (event: { target: { value: string } }) => unknown;
  children?: ReactNode;
}>;

const allUnitTsxSources = import.meta.glob<string>('./**/*.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const allUnitStudioSources = import.meta.glob<string>('./**/*Studio.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const nonTestSrcSources = import.meta.glob<string>(
  ['../**/*.ts', '../**/*.tsx', '!../**/*.test.ts', '!../**/*.test.tsx'],
  {
    query: '?raw',
    import: 'default',
    eager: true,
  }
);

const K2_STUDIO_SPECS = ALL_STUDIO_SPECS.filter(
  (spec) =>
    spec.capabilities.hasEarlyReader === true &&
    spec.hasExplicitGrade !== false &&
    spec.grade !== undefined &&
    spec.grade <= 2
);
const G3_PLUS_STUDIO_SPECS = ALL_STUDIO_SPECS.filter(
  (spec) => spec.capabilities.hasContainerQueryLayout === true
);
const K2_STUDIO_FILES = K2_STUDIO_SPECS.map((spec) => spec.modulePath);
const G3_PLUS_STUDIO_FILES = G3_PLUS_STUDIO_SPECS.map((spec) => spec.modulePath);
const MATH_K2_STUDIO_FILES = K2_STUDIO_SPECS.filter((spec) => spec.domain === 'math').map(
  (spec) => spec.modulePath
);
const MATH_G3_PLUS_STUDIO_FILES = G3_PLUS_STUDIO_SPECS.filter((spec) => spec.domain === 'math').map(
  (spec) => spec.modulePath
);
const G3_PLUS_UNIT_DIRS = new Set(G3_PLUS_STUDIO_FILES.map((file) => file.split('/')[1]));
const G3_PLUS_SUBCOMPONENT_FILES = Object.keys(allUnitTsxSources)
  .filter(
    (file) =>
      !file.endsWith('.test.tsx') &&
      !file.endsWith('Studio.tsx') &&
      G3_PLUS_UNIT_DIRS.has(file.split('/')[1])
  )
  .sort();

function extractRawDefaultModeFromUseStudioShell(src: string): 'explore' | 'guided' {
  const start = src.search(/\buseStudioShell\s*(?:<[^>]*>)?\s*\(/);
  if (start === -1) return 'explore';
  const openIdx = src.indexOf('(', start);
  let depth = 0;
  let endIdx = -1;
  for (let i = openIdx; i < src.length; i++) {
    const ch = src[i];
    if (ch === "'" || ch === '"' || ch === '`') {
      const q = ch;
      i++;
      while (i < src.length && src[i] !== q) {
        if (src[i] === '\\') i++;
        i++;
      }
      continue;
    }
    if (ch === '(') depth++;
    else if (ch === ')') {
      depth--;
      if (depth === 0) {
        endIdx = i + 1;
        break;
      }
    }
  }
  const block = endIdx === -1 ? src.slice(openIdx) : src.slice(openIdx, endIdx);
  const match = /\bdefaultMode\s*:\s*(['"])(explore|guided)\1/.exec(block);
  return match?.[2] === 'guided' ? 'guided' : 'explore';
}

const LEGACY_GRADE_5_ROUTES = [
  '/unit-1/volume',
  '/unit-2/fractions-division',
  '/unit-3/fraction-ops',
  '/unit-4/multiply',
  '/division',
  '/decimals/place-value',
  '/decimals/add-subtract',
  '/unit-6/unlike-fractions',
  '/unit-6/powers-of-10',
  '/decimals/multiply',
  '/decimals/divide',
  '/unit-7/coordinate-plane',
] as const;

function maybeExpandPureSubcomponent(node: ReactElement): ReactNode | null {
  if (typeof node.type !== 'function') return null;
  const name = node.type.name ?? '';
  if (
    name === 'EarlyReaderToggle' ||
    name === 'ExploreRevealToggle' ||
    name === 'SpeakButton' ||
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

function findButtonExact(node: ReactNode, text: string): GenericEl | undefined {
  return collectByTag(node, 'button').find((b) => getText(b).trim() === text);
}

function findInputByAria(node: ReactNode, labelSubstring: string): GenericEl | undefined {
  return collectByTag(node, 'input').find((inp) =>
    (inp.props['aria-label'] ?? '').includes(labelSubstring)
  );
}

function findSelectByAria(node: ReactNode, labelSubstring: string): GenericEl | undefined {
  return collectByTag(node, 'select').find((sel) =>
    (sel.props['aria-label'] ?? '').includes(labelSubstring)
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
  speechSpeakSpy: ReturnType<typeof vi.fn>;
}

async function mountStudioHarness(
  modulePath: string,
  exportName: string,
  initialWidth = 1280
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
  const speechSpeakSpy = vi.fn();

  vi.stubGlobal('window', {
    innerWidth: initialWidth,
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
      speak: speechSpeakSpy,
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
      useId: () => `parity-id-${idCounter++}`,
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
      setActiveSpeechText: vi.fn(),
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

  return { render, runEffects, updateParams, playSound, speakNow, speechSpeakSpy };
}

afterEach(() => {
  vi.doUnmock('react');
  vi.doUnmock('react-dom');
  vi.doUnmock('../context/ClassroomContext.tsx');
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.resetModules();
});

describe('Studio Parity Upgrade Acceptance Suite (R1–R6)', () => {
  it('R1: all Grades 3+ studios & subcomponents use @container + @min-[...] queries with zero md:/lg:/xl: or inner sm:grid-cols-* classes', () => {
    const fourModeRoutes = STUDIO_ROUTE_LIST.filter(
      (r) => r.capabilities?.has4Modes ?? true
    );
    expect(ALL_STUDIO_SPECS.map((s) => s.path)).toEqual(fourModeRoutes.map((r) => r.path));
    expect(G3_PLUS_STUDIO_FILES.length).toBeGreaterThan(0);
    expect(G3_PLUS_SUBCOMPONENT_FILES.length).toBeGreaterThan(0);

    for (const file of G3_PLUS_STUDIO_FILES) {
      const src = allUnitStudioSources[file];
      expect(src, `${file} missing`).toBeDefined();
      expect(src, `${file} root <main>/<section> must include @container`).toMatch(
        /<(?:main|section)\b[^>]*@container/
      );
      expect(src, `${file} must use @min-[...] container queries`).toContain('@min-[');
      expect(src, `${file} must not use md:/lg:/xl: layout classes`).not.toMatch(
        /\b(?:md|lg|xl):[^\s"'`]+/
      );
      expect(src, `${file} must not use inner sm:grid-cols-* grids`).not.toMatch(
        /\bsm:grid-cols-\S+/
      );
    }

    for (const file of G3_PLUS_SUBCOMPONENT_FILES) {
      const src = allUnitTsxSources[file];
      expect(src, `${file} missing`).toBeDefined();
      expect(src, `${file} must not use md:/lg:/xl: layout classes`).not.toMatch(
        /\b(?:md|lg|xl):[^\s"'`]+/
      );
      expect(src, `${file} must not use inner sm:grid-cols-* grids`).not.toMatch(
        /\bsm:grid-cols-\S+/
      );
    }

    // Also verify every remaining Grades 3+ unit component obeys R1
    const g3PlusUnitFiles = Object.entries(allUnitTsxSources).filter(
      ([file]) => !file.endsWith('.test.tsx') && G3_PLUS_UNIT_DIRS.has(file.split('/')[1])
    );
    for (const [file, src] of g3PlusUnitFiles) {
      expect(src, `${file} must not use md:/lg:/xl: layout classes`).not.toMatch(
        /\b(?:md|lg|xl):[^\s"'`]+/
      );
      expect(src, `${file} must not use inner sm:grid-cols-* grids`).not.toMatch(
        /\bsm:grid-cols-\S+/
      );
    }

    // Benchmark parity on MeasuringLengthStudio root <section>
    const measuringSrc = allUnitStudioSources['./g2-measuring-length/MeasuringLengthStudio.tsx'];
    expect(measuringSrc).toMatch(/<section\b[^>]*@container/);

    // Preserve WholeMultiplyStudio minmax(340px,23rem) track
    const wholeMultiplySrc = allUnitStudioSources['./whole-multiply/WholeMultiplyStudio.tsx'];
    expect(wholeMultiplySrc).toContain('minmax(340px,23rem)');
    expect(wholeMultiplySrc).not.toContain('lg:grid-cols-[minmax(0,1fr)_340px]');
  });

  it('R2: MeasuringLengthStudio upgrades primary interactive touch targets to min-h-[48px] across Explore, Demo, Guided, and Sprint', () => {
    const src = allUnitStudioSources['./g2-measuring-length/MeasuringLengthStudio.tsx'];
    expect(src).toBeDefined();

    const matches48 = src.match(/\bmin-h-\[48px\]/g) ?? [];
    expect(matches48.length).toBeGreaterThanOrEqual(15);

    // Key primary inputs and action buttons use min-h-[48px]
    const buttons = src.match(/<button\b[\s\S]*?<\/button>/g) ?? [];
    const brokenRulerBtn = buttons.find((b) => b.includes('Try Broken Ruler'));
    const loadBtn = buttons.find((b) => />\s*Load\s*<\/button>/.test(b));
    const checkBtn = buttons.find((b) => />\s*(?:<[^>]+>\s*)*Check\s*<\/button>/.test(b));
    expect(brokenRulerBtn).toContain('min-h-[48px]');
    expect(loadBtn).toContain('min-h-[48px]');
    expect(checkBtn).toContain('min-h-[48px]');
    expect(src).toMatch(/aria-label="Measured length"[\s\S]{0,160}min-h-\[48px\]/);
    expect(src).toMatch(/aria-label="Sprint answer"[\s\S]{0,160}min-h-\[48px\]/);

    // All K–2 studios include 48px+ primary targets (e.g. min-h-[48px], min-h-[52px], min-h-[56px])
    for (const file of K2_STUDIO_FILES) {
      expect(allUnitStudioSources[file], `${file} must include 48px+ touch target`).toMatch(
        /\bmin-h-\[(?:4[89]|[5-9]\d)px\]/
      );
    }
  });

  it('R3: all K–2 studios wire earlyReaderMode + EarlyReaderToggle + prominent SpeakButton + larger prompt text, with autoplay OFF by default', async () => {
    expect(K2_STUDIO_FILES.length).toBeGreaterThan(0);
    const math4ModeCount = ALL_STUDIO_SPECS.filter((s) => s.domain === 'math').length;
    expect(MATH_K2_STUDIO_FILES.length + MATH_G3_PLUS_STUDIO_FILES.length).toBe(math4ModeCount);

    for (const file of K2_STUDIO_FILES) {
      const src = allUnitStudioSources[file];
      expect(src, `${file} missing`).toBeDefined();
      expect(src, `${file} must destructure earlyReaderMode`).toContain('earlyReaderMode');
      expect(src, `${file} must destructure setEarlyReaderMode`).toContain('setEarlyReaderMode');
      expect(src, `${file} must render <EarlyReaderToggle`).toContain('<EarlyReaderToggle');
      expect(src, `${file} must pass prominent={earlyReaderMode} to SpeakButton`).toContain(
        'prominent={earlyReaderMode}'
      );
      expect(src, `${file} must include Read to Me toggle label`).toContain("'Read to Me'");
      expect(src, `${file} must enlarge prompt text in earlyReaderMode`).toContain('text-base font-black');
      expect(src, `${file} must have zero inline styles`).not.toMatch(/\bstyle\s*=\s*(?:\{\{|["'])/);
    }

    // Runtime verification across representative K, G1, and G2 studios
    const representativeK2 = [
      {
        label: 'Kindergarten Counting10Studio',
        path: './gk-counting-10/Counting10Studio.tsx',
        exportName: 'Counting10Studio',
        params: { mode: 'guided' },
      },
      {
        label: 'Grade 1 AddSubDataStudio',
        path: './g1-add-sub-data/AddSubDataStudio.tsx',
        exportName: 'AddSubDataStudio',
        params: { mode: 'guided' },
      },
      {
        label: 'Grade 2 MeasuringLengthStudio',
        path: './g2-measuring-length/MeasuringLengthStudio.tsx',
        exportName: 'MeasuringLengthStudio',
        params: { mode: 'guided' },
      },
    ] as const;

    for (const spec of representativeK2) {
      const h = await mountStudioHarness(spec.path, spec.exportName);
      let tree = h.render(spec.params);
      h.runEffects();
      let html = renderToStaticMarkup(tree);

      // Default earlyReaderMode is ON for K–2 and speech is never autoplayed
      expect(h.speechSpeakSpy, `${spec.label} must not autoplay speechSynthesis`).not.toHaveBeenCalled();
      expect(h.speakNow, `${spec.label} must not autoplay speakNow`).not.toHaveBeenCalled();
      expect(html).toContain('Early Reader: On');
      expect(html).toContain('Read to Me');
      expect(html).toContain('text-base font-black');
      expect(html).toContain('min-h-[48px]');

      const toggleBtn = findButton(tree, 'Early Reader:');
      expect(toggleBtn, `${spec.label} missing EarlyReaderToggle button`).toBeDefined();
      expect(toggleBtn!.props['aria-pressed']).toBe(true);

      // Toggle Early Reader OFF -> updates aria-pressed, prompt sizing, and SpeakButton label without speaking
      toggleBtn!.props.onClick!();
      tree = h.render(spec.params);
      h.runEffects();
      html = renderToStaticMarkup(tree);

      const toggleBtnAfter = findButton(tree, 'Early Reader:');
      expect(toggleBtnAfter!.props['aria-pressed']).toBe(false);
      expect(html).toContain('Early Reader: Off');
      expect(html).toContain('Listen');
      expect(html).not.toContain('Read to Me');
      expect(h.speechSpeakSpy).not.toHaveBeenCalled();
      expect(h.speakNow).not.toHaveBeenCalled();
    }
  });

  it('R4: all Grades 3+ studios use useStudioShell without duplicated boilerplate and preserve all legacy Grade 5 routes', () => {
    for (const spec of G3_PLUS_STUDIO_SPECS) {
      if (spec.domain !== 'math') continue;
      const file = spec.modulePath;
      const src = allUnitStudioSources[file];
      expect(src, `${file} must call useStudioShell`).toMatch(/\buseStudioShell\s*(?:<[^>]+>)?\s*\(/);
      expect(src, `${file} must not call useWorksheetPrint directly`).not.toContain('useWorksheetPrint');
      expect(src, `${file} must not import stopSpeaking directly`).not.toContain('stopSpeaking');
      expect(src, `${file} must not duplicate ArrowRight keydown listener`).not.toMatch(
        /e\.key\s*===\s*['"]ArrowRight['"]/
      );
      expect(src, `${file} must not define local SPEED_MS`).not.toContain('SPEED_MS');

      const expectedDefaultMode =
        file === './box-division/BoxDivisionStudio.tsx' ||
        file === './decimals-divide/DecimalsDivideStudio.tsx'
          ? 'guided'
          : 'explore';
      const rawDefaultMode = extractRawDefaultModeFromUseStudioShell(src);
      expect(rawDefaultMode, `${file} must preserve defaultMode: '${expectedDefaultMode}'`).toBe(
        expectedDefaultMode
      );
      expect(spec.defaultMode ?? 'explore', `${file} spec.defaultMode must match raw source`).toBe(
        rawDefaultMode
      );
    }

    // Legacy Grade 5 routes remain permanently registered in studioRoutes.ts and dispatched in App.tsx
    expect(appSource).toContain('getStudioRoute(path)');
    for (const routePath of LEGACY_GRADE_5_ROUTES) {
      const entry = getStudioRoute(routePath);
      expect(entry, `Missing legacy Grade 5 route ${routePath}`).toBeDefined();
      expect(entry?.grade).toBe(5);
      expect(STUDIO_ROUTES.has(routePath)).toBe(true);
    }
  });

  it('extra grades (grade > 5): dynamically runs verifyStudioBehavioralContract for any extra-grade studios', async () => {
    const extraSpecs = getStudioSpecsForExtraGrades();
    if (extraSpecs.length === 0) return;

    const controller = await createStudioHarnessController();
    try {
      for (const spec of extraSpecs) {
        const mod = (await import(/* @vite-ignore */ spec.modulePath)) as Record<
          string,
          StudioComponent
        >;
        const session = controller.mount(mod[spec.exportName]);
        verifyStudioBehavioralContract(session, spec);
      }
    } finally {
      controller.teardown();
    }
  });

  it('R5: all 5 older studios expose validated freeform custom problem loaders in Demo mode', async () => {
    // 1. DecimalsPlaceValueStudio (place-value, compare, round)
    {
      const h = await mountStudioHarness(
        './decimals-place-value/DecimalsPlaceValueStudio.tsx',
        'DecimalsPlaceValueStudio'
      );
      let tree = h.render({ mode: 'demo' });
      h.runEffects();

      // Invalid place-value decimal rejected with friendly error
      findInputByAria(tree, 'Custom decimal to shift')!.props.onChange!({
        target: { value: 'abc' },
      });
      tree = h.render({ mode: 'demo' });
      findButton(tree, 'Load')!.props.onClick!();
      tree = h.render({ mode: 'demo' });
      expect(renderToStaticMarkup(tree)).toContain('Use digits and at most one decimal point.');

      // Valid place-value decimal resets to Step 1 and renders custom number
      findInputByAria(tree, 'Custom decimal to shift')!.props.onChange!({
        target: { value: '1.25' },
      });
      tree = h.render({ mode: 'demo' });
      findButton(tree, 'Load')!.props.onClick!();
      tree = h.render({ mode: 'demo' });
      let html = renderToStaticMarkup(tree);
      expect(html).toContain('Start with 1.25 on the place-value chart.');
      expect(html).toContain('Step 1 / 3');

      // Compare custom loader: invalid vs valid
      findButton(tree, 'Compare')!.props.onClick!();
      tree = h.render({ mode: 'demo' });
      findInputByAria(tree, 'Custom first decimal to compare')!.props.onChange!({
        target: { value: 'xyz' },
      });
      tree = h.render({ mode: 'demo' });
      findButton(tree, 'Load')!.props.onClick!();
      tree = h.render({ mode: 'demo' });
      expect(renderToStaticMarkup(tree)).toContain('Use digits and at most one decimal point.');

      findInputByAria(tree, 'Custom first decimal to compare')!.props.onChange!({
        target: { value: '2.5' },
      });
      findInputByAria(tree, 'Custom second decimal to compare')!.props.onChange!({
        target: { value: '2.45' },
      });
      tree = h.render({ mode: 'demo' });
      findButton(tree, 'Load')!.props.onClick!();
      tree = h.render({ mode: 'demo' });
      html = renderToStaticMarkup(tree);
      expect(html).toContain('Compare 2.5 and 2.45.');
      expect(html).toContain('Step 1 / 4');

      // Round custom loader: invalid vs valid
      findButtonExact(tree, 'Round')!.props.onClick!();
      tree = h.render({ mode: 'demo' });
      findInputByAria(tree, 'Custom decimal to round')!.props.onChange!({
        target: { value: 'bad' },
      });
      tree = h.render({ mode: 'demo' });
      findButton(tree, 'Load')!.props.onClick!();
      tree = h.render({ mode: 'demo' });
      expect(renderToStaticMarkup(tree)).toContain('Use digits and at most one decimal point.');

      findInputByAria(tree, 'Custom decimal to round')!.props.onChange!({
        target: { value: '7.38' },
      });
      tree = h.render({ mode: 'demo' });
      findButton(tree, 'Load')!.props.onClick!();
      tree = h.render({ mode: 'demo' });
      expect(renderToStaticMarkup(tree)).toContain('Round 7.38 to the nearest');
    }

    // 2. DecimalsAddSubStudio
    {
      const h = await mountStudioHarness(
        './decimals-add-sub/DecimalsAddSubStudio.tsx',
        'DecimalsAddSubStudio'
      );
      let tree = h.render({ mode: 'demo' });
      h.runEffects();

      findInputByAria(tree, 'First decimal')!.props.onChange!({ target: { value: 'abc' } });
      tree = h.render({ mode: 'demo' });
      findButton(tree, 'Load')!.props.onClick!();
      tree = h.render({ mode: 'demo' });
      expect(renderToStaticMarkup(tree)).toContain('Use digits and at most one decimal point.');

      findInputByAria(tree, 'First decimal')!.props.onChange!({ target: { value: '1.5' } });
      findInputByAria(tree, 'Second decimal')!.props.onChange!({ target: { value: '2.25' } });
      tree = h.render({ mode: 'demo' });
      findButton(tree, 'Load')!.props.onClick!();
      tree = h.render({ mode: 'demo' });
      const html = renderToStaticMarkup(tree);
      expect(html).toContain('Step 0 /');
      expect(h.updateParams).toHaveBeenCalledWith(
        expect.objectContaining({ a: '1.5', b: '2.25', op: 'add' })
      );
    }

    // 3. DecimalsDivideStudio
    {
      const h = await mountStudioHarness(
        './decimals-divide/DecimalsDivideStudio.tsx',
        'DecimalsDivideStudio'
      );
      let tree = h.render({ mode: 'demo' });
      h.runEffects();

      findInputByAria(tree, 'Decimal dividend')!.props.onChange!({ target: { value: '1' } });
      findInputByAria(tree, 'Whole or decimal divisor')!.props.onChange!({ target: { value: '3' } });
      tree = h.render({ mode: 'demo' });
      findButton(tree, 'Load')!.props.onClick!();
      tree = h.render({ mode: 'demo' });
      expect(renderToStaticMarkup(tree)).toMatch(/divide evenly within hundredths/i);

      findInputByAria(tree, 'Decimal dividend')!.props.onChange!({ target: { value: '6.4' } });
      findInputByAria(tree, 'Whole or decimal divisor')!.props.onChange!({
        target: { value: '0.8' },
      });
      tree = h.render({ mode: 'demo' });
      findButton(tree, 'Load')!.props.onClick!();
      tree = h.render({ mode: 'demo' });
      expect(renderToStaticMarkup(tree)).toContain('Step 0 /');
      expect(h.updateParams).toHaveBeenCalledWith(
        expect.objectContaining({ a: '6.4', b: '0.8' })
      );
    }

    // 4. ScaledGraphsStudio
    {
      const h = await mountStudioHarness(
        './g3-scaled-graphs/ScaledGraphsStudio.tsx',
        'ScaledGraphsStudio'
      );
      let tree = h.render({ mode: 'demo' });
      h.runEffects();

      // Out-of-range count rejected with friendly error
      findInputByAria(tree, 'Apples symbol count')!.props.onChange!({ target: { value: '9' } });
      tree = h.render({ mode: 'demo' });
      findButton(tree, 'Load Custom Graph')!.props.onClick!();
      tree = h.render({ mode: 'demo' });
      expect(renderToStaticMarkup(tree)).toContain('Apples: symbol count must be between 1 and 8.');

      // Identical categories in Compare mode rejected
      findInputByAria(tree, 'Apples symbol count')!.props.onChange!({ target: { value: '4' } });
      findButtonExact(tree, 'Compare')!.props.onClick!();
      tree = h.render({ mode: 'demo' });
      findSelectByAria(tree, 'Target category B')!.props.onChange!({ target: { value: '0' } });
      tree = h.render({ mode: 'demo' });
      findButton(tree, 'Load Custom Graph')!.props.onClick!();
      tree = h.render({ mode: 'demo' });
      expect(renderToStaticMarkup(tree)).toContain('Pick two different categories to compare.');

      // Valid custom graph loads and resets to step 1
      findSelectByAria(tree, 'Target category B')!.props.onChange!({ target: { value: '2' } });
      tree = h.render({ mode: 'demo' });
      findButton(tree, 'Load Custom Graph')!.props.onClick!();
      tree = h.render({ mode: 'demo' });
      const html = renderToStaticMarkup(tree);
      expect(html).toContain('Custom Graph Active');
      expect(html).toContain('Step 1 / 4');
    }

    // 5. FactorsMultiplesStudio
    {
      const h = await mountStudioHarness(
        './g4-factors-multiples/FactorsMultiplesStudio.tsx',
        'FactorsMultiplesStudio'
      );
      let tree = h.render({ mode: 'demo', tab: 'factors' });
      h.runEffects();

      // Factors tab rejects decimal "12.5" and accepts "28"
      findInputByAria(tree, 'Custom target number N')!.props.onChange!({
        target: { value: '12.5' },
      });
      tree = h.render({ mode: 'demo', tab: 'factors' });
      findButton(tree, 'Load')!.props.onClick!();
      tree = h.render({ mode: 'demo', tab: 'factors' });
      expect(renderToStaticMarkup(tree)).toContain('no decimals, signs, or letters');

      findInputByAria(tree, 'Custom target number N')!.props.onChange!({ target: { value: '28' } });
      tree = h.render({ mode: 'demo', tab: 'factors' });
      findButton(tree, 'Load')!.props.onClick!();
      tree = h.render({ mode: 'demo', tab: 'factors' });
      let html = renderToStaticMarkup(tree);
      expect(html).toContain('Target Number: 28');
      expect(html).toContain('Step 1 /');

      // Prime tab rejects "4abc" and accepts "29"
      h.render({ mode: 'demo', tab: 'prime' });
      h.runEffects();
      tree = h.render({ mode: 'demo', tab: 'prime' });
      findInputByAria(tree, 'Custom number P')!.props.onChange!({ target: { value: '4abc' } });
      tree = h.render({ mode: 'demo', tab: 'prime' });
      findButton(tree, 'Load')!.props.onClick!();
      tree = h.render({ mode: 'demo', tab: 'prime' });
      expect(renderToStaticMarkup(tree)).toContain('no decimals, signs, or letters');

      findInputByAria(tree, 'Custom number P')!.props.onChange!({ target: { value: '29' } });
      tree = h.render({ mode: 'demo', tab: 'prime' });
      findButton(tree, 'Load')!.props.onClick!();
      tree = h.render({ mode: 'demo', tab: 'prime' });
      expect(renderToStaticMarkup(tree)).toContain('Target Number: 29');

      // Multiples tab rejects equal pair (4 & 4) and accepts (5 & 7)
      h.render({ mode: 'demo', tab: 'multiples' });
      h.runEffects();
      tree = h.render({ mode: 'demo', tab: 'multiples' });
      findInputByAria(tree, 'Custom first base A')!.props.onChange!({ target: { value: '4' } });
      findInputByAria(tree, 'Custom second base B')!.props.onChange!({ target: { value: '4' } });
      tree = h.render({ mode: 'demo', tab: 'multiples' });
      findButton(tree, 'Load')!.props.onClick!();
      tree = h.render({ mode: 'demo', tab: 'multiples' });
      expect(renderToStaticMarkup(tree)).toContain('Choose two different numbers');

      findInputByAria(tree, 'Custom first base A')!.props.onChange!({ target: { value: '5' } });
      findInputByAria(tree, 'Custom second base B')!.props.onChange!({ target: { value: '7' } });
      tree = h.render({ mode: 'demo', tab: 'multiples' });
      findButton(tree, 'Load')!.props.onClick!();
      tree = h.render({ mode: 'demo', tab: 'multiples' });
      html = renderToStaticMarkup(tree);
      expect(html).toContain('Multiples of 5');
      expect(html).toContain('Multiples of 7');
    }
  });

  it('R3/Non-spoiler regression: Make10Studio Demo step 0 SpeakButtons do not leak solved equation when hideVisualAnswer is true, while Explore and final Demo step speak cleanly', async () => {
    // 1) Demo mode at step 0 (hideVisualAnswer === true)
    const demoH = await mountStudioHarness('./gk-make-10/Make10Studio.tsx', 'Make10Studio');
    let tree = demoH.render({ mode: 'demo' });
    demoH.runEffects();
    const step0Html = renderToStaticMarkup(tree);
    expect(step0Html).not.toContain('6 + 4 = 10');
    expect(step0Html).not.toContain('= 10');

    const step0SpeakButtons = collectByTag(tree, 'button').filter((b) =>
      (b.props['aria-label'] ?? '').includes('read this aloud')
    );
    expect(step0SpeakButtons.length).toBeGreaterThanOrEqual(1);
    for (const btn of step0SpeakButtons) {
      btn.props.onClick?.();
    }
    const step0Spoken = demoH.speakNow.mock.calls.map((c) => String(c[0] ?? ''));
    expect(step0Spoken.length).toBeGreaterThanOrEqual(1);
    for (const text of step0Spoken) {
      expect(text, 'Demo step 0 SpeakButton must not spoil solved equation').not.toContain(
        '6 + 4 = 10'
      );
      expect(text, 'Demo step 0 SpeakButton must not spoil = 10').not.toContain('= 10');
    }

    // Advance to final Demo step (revealAnswer === true)
    for (let i = 0; i < 6; i++) {
      const nextBtn = findButtonExact(tree, 'Next');
      if (!nextBtn || nextBtn.props.disabled) break;
      nextBtn.props.onClick?.();
      tree = demoH.render({ mode: 'demo' });
    }
    demoH.speakNow.mockClear();
    const finalSpeakButtons = collectByTag(tree, 'button').filter((b) =>
      (b.props['aria-label'] ?? '').includes('read this aloud')
    );
    expect(finalSpeakButtons.length).toBeGreaterThanOrEqual(1);
    for (const btn of finalSpeakButtons) {
      btn.props.onClick?.();
    }
    const finalSpoken = demoH.speakNow.mock.calls.map((c) => String(c[0] ?? ''));
    expect(finalSpoken.some((text) => text.includes('6 + 4 = 10'))).toBe(true);

    // 2) Explore mode Make 10 (?) starts hidden (non-spoiling) and speaks '6 + 4 = 10' after Reveal
    const exploreH = await mountStudioHarness('./gk-make-10/Make10Studio.tsx', 'Make10Studio');
    let exploreTree = exploreH.render({ mode: 'explore' });
    exploreH.runEffects();
    const initialExploreHtml = renderToStaticMarkup(exploreTree);
    expect(initialExploreHtml).not.toContain('6 + 4 = 10');

    const hiddenExploreSpeakButtons = collectByTag(exploreTree, 'button').filter((b) =>
      (b.props['aria-label'] ?? '').includes('read this aloud')
    );
    expect(hiddenExploreSpeakButtons.length).toBeGreaterThanOrEqual(1);
    for (const btn of hiddenExploreSpeakButtons) {
      btn.props.onClick?.();
    }
    const hiddenExploreSpoken = exploreH.speakNow.mock.calls.map((c) => String(c[0] ?? ''));
    expect(hiddenExploreSpoken.length).toBeGreaterThanOrEqual(1);
    for (const text of hiddenExploreSpoken) {
      expect(text, 'Explore Make 10 (?) must not leak solved equation before reveal').not.toContain(
        '6 + 4 = 10'
      );
      expect(text, 'Explore Make 10 (?) must not leak answer 4 before reveal').not.toMatch(
        /\b4\b/
      );
    }

    // Reveal via ExploreRevealToggle ("Reveal Missing Part (?)")
    const revealBtn = findButton(exploreTree, 'Reveal Missing Part (?)');
    expect(revealBtn, 'ExploreRevealToggle button must be rendered').toBeDefined();
    revealBtn!.props.onClick?.();
    exploreTree = exploreH.render({ mode: 'explore' });
    exploreH.runEffects();

    exploreH.speakNow.mockClear();
    const revealedExploreSpeakButtons = collectByTag(exploreTree, 'button').filter((b) =>
      (b.props['aria-label'] ?? '').includes('read this aloud')
    );
    expect(revealedExploreSpeakButtons.length).toBeGreaterThanOrEqual(1);
    for (const btn of revealedExploreSpeakButtons) {
      btn.props.onClick?.();
    }
    const revealedExploreSpoken = exploreH.speakNow.mock.calls.map((c) => String(c[0] ?? ''));
    expect(revealedExploreSpoken.some((text) => text.includes('6 + 4 = 10'))).toBe(true);

    // Also verify tapping '?' directly on NumberBondSvg reveals and speaks '6 + 4 = 10'
    const bondTapH = await mountStudioHarness('./gk-make-10/Make10Studio.tsx', 'Make10Studio');
    let bondTapTree = bondTapH.render({ mode: 'explore' });
    bondTapH.runEffects();
    const unknownBondGroup = collectByTag(bondTapTree, 'g').find(
      (g) => g.props['aria-label'] === 'Reveal Part 2 unknown'
    );
    expect(unknownBondGroup, 'NumberBondSvg unknown slot must be clickable').toBeDefined();
    unknownBondGroup!.props.onClick?.();
    bondTapTree = bondTapH.render({ mode: 'explore' });
    bondTapH.runEffects();

    const bondTapSpeakButtons = collectByTag(bondTapTree, 'button').filter((b) =>
      (b.props['aria-label'] ?? '').includes('read this aloud')
    );
    for (const btn of bondTapSpeakButtons) {
      btn.props.onClick?.();
    }
    const bondTapSpoken = bondTapH.speakNow.mock.calls.map((c) => String(c[0] ?? ''));
    expect(bondTapSpoken.some((text) => text.includes('6 + 4 = 10'))).toBe(true);
  });

  it('R6: enforces zero inline style=, zero <input type="number">, zero bg-amber-600/orange-*, and zero AI/Gemini/LLM/Amplify in UI copy', () => {
    const entries = Object.entries(nonTestSrcSources);
    expect(entries.length).toBeGreaterThan(100);

    for (const [file, src] of entries) {
      expect(src, `${file} must have zero inline style=`).not.toMatch(/\bstyle\s*=\s*(?:\{\{|["'])/);
      if (file.endsWith('.tsx')) {
        expect(src, `${file} must have zero <input type="number">`).not.toMatch(
          /\btype\s*=\s*["']number["']/
        );
        expect(src, `${file} must not use bg-amber-600`).not.toMatch(/\bbg-amber-600\b/);
        expect(src, `${file} must not pair bg-amber-500 with text-white`).not.toMatch(
          /\bbg-amber-500\b[^"'`]*\btext-white\b|\btext-white\b[^"'`]*\bbg-amber-500\b/
        );
        expect(src, `${file} must not use orange-* classes`).not.toMatch(
          /\b(?:bg|border|text|ring|accent)-orange-/
        );
        expect(src, `${file} must not include AI/Gemini/LLM/Amplify in UI copy`).not.toMatch(
          /\b(?:Gemini|LLM|Amplify)\b|Powered by AI|['"`][^'"`\n]*\bAI\b[^'"`\n]*['"`]|>[^<\n]*\bAI\b[^<\n]*</
        );
      }
    }
  });
});
