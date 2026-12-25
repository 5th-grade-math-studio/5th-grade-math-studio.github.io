/// <reference types="vite/client" />
import { createElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ClassroomProvider } from '../context/ClassroomContext.tsx';
import { parseHash } from '../hooks/useHashRoute.ts';
import {
  decodePointsParam,
  encodePointsParam,
  MAX_POINTS_PARAM_LENGTH,
} from '../math/coordinatePlane.ts';
import { solveCustomMetricConversion } from '../math/powersOfTen.ts';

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

const targetStudioSources = import.meta.glob<string>(
  [
    './fractions-division/**/*.tsx',
    './powers-of-ten/**/*.tsx',
    './fractions-ops/**/*.tsx',
    './coordinate-plane/**/*.tsx',
    './volume/**/*.tsx',
    './fractions-unlike/**/*.tsx',
    './decimals-divide/**/*.tsx',
  ],
  { query: '?raw', import: 'default', eager: true }
);

function maybeExpandPureSubcomponent(node: ReactElement): ReactNode | null {
  if (typeof node.type !== 'function') return null;
  const name = node.type.name ?? '';
  if (name.endsWith('Helper') || name.endsWith('Svg')) {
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

function collectAllElements(node: ReactNode, out: GenericEl[] = []): GenericEl[] {
  if (Array.isArray(node)) {
    for (const child of node) collectAllElements(child, out);
    return out;
  }
  if (!isValidElement(node)) return out;
  out.push(node as GenericEl);
  const expanded = maybeExpandPureSubcomponent(node);
  if (expanded !== null) {
    collectAllElements(expanded, out);
    return out;
  }
  const props = node.props as { children?: ReactNode };
  if (props?.children !== undefined) collectAllElements(props.children, out);
  return out;
}

function getText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(getText).join('');
  if (!isValidElement(node)) return '';
  const props = node.props as { children?: ReactNode };
  return props?.children !== undefined ? getText(props.children) : '';
}

function findButton(node: ReactNode, text: string): GenericEl | undefined {
  return collectByTag(node, 'button').find((b) => getText(b).includes(text));
}

function findInputByAria(node: ReactNode, labelSubstring: string): GenericEl | undefined {
  return collectByTag(node, 'input').find((inp) =>
    (inp.props['aria-label'] ?? '').includes(labelSubstring)
  );
}

function assertUiCompliance(html: string, label: string): void {
  expect(html, `${label} must have zero inline styles`).not.toMatch(/\sstyle\s*=/i);
  expect(html, `${label} must have zero <input type="number">`).not.toMatch(
    /<input\b[^>]*\btype=["']number["']/i
  );
  expect(html, `${label} must not render Hint button`).not.toMatch(
    /<button\b[^>]*>\s*(?:Show\s+|Hide\s+)?Hint\s*<\/button>/i
  );
  expect(html, `${label} must not leak AI/LLM brand terms`).not.toMatch(
    /\b(?:Gemini|LLM|Amplify)\b|Powered by AI/i
  );
}

function depsChanged(prev: readonly unknown[] | undefined, next: readonly unknown[] | undefined): boolean {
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
  const pendingEffects: Array<{ idx: number; fn: () => unknown; deps: readonly unknown[] | undefined }> = [];

  let stateIdx = 0;
  let refIdx = 0;
  let memoIdx = 0;
  let effectIdx = 0;

  const updateParams = vi.fn();
  const playSound = vi.fn();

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
      useId: () => `test-id-${idCounter++}`,
      useState: (initial: unknown) => {
        const idx = stateIdx++;
        if (!(idx in stateSlots)) {
          stateSlots[idx] = typeof initial === 'function' ? (initial as () => unknown)() : initial;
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
      speakNow: vi.fn(),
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

  return { render, runEffects, updateParams, playSound };
}

afterEach(() => {
  vi.doUnmock('react');
  vi.doUnmock('react-dom');
  vi.doUnmock('../context/ClassroomContext.tsx');
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.resetModules();
});

describe('Grade 5 Polish & URL Hash Sync Acceptance (M7)', () => {
  it('1. FractionsDivisionStudio & PowersOfTenStudio expose Slow/Normal/Fast + Auto-Play with aria-pressed, Guided Show Step visual reveal, and Metric custom loader', async () => {
    const { FractionsDivisionStudio } = await import(
      './fractions-division/FractionsDivisionStudio.tsx'
    );
    const { PowersOfTenStudio } = await import('./powers-of-ten/PowersOfTenStudio.tsx');

    // Demo speed controls + aria-pressed check via SSR
    for (const [label, Comp] of [
      ['FractionsDivisionStudio', FractionsDivisionStudio],
      ['PowersOfTenStudio', PowersOfTenStudio],
    ] as const) {
      const html = renderToStaticMarkup(
        createElement(
          ClassroomProvider,
          null,
          createElement(Comp, { params: { mode: 'demo' }, updateParams: vi.fn() })
        )
      );
      assertUiCompliance(html, `${label} demo`);
      expect(html).toContain('Auto-Play');
      expect(html).toMatch(/aria-pressed="(?:true|false)"[^>]*>[\s\S]*?Auto-Play/);
      for (const spd of ['slow', 'normal', 'fast']) {
        expect(html.toLowerCase()).toContain(spd);
      }
    }

    // FractionsDivisionStudio Guided Show Step advances step & reveals visual model without spoiling
    const fd = await mountStudioHarness(
      './fractions-division/FractionsDivisionStudio.tsx',
      'FractionsDivisionStudio'
    );
    let tree = fd.render({ mode: 'guided', tab: 'fair-share', a: '3', b: '4' });
    fd.runEffects();
    let html = renderToStaticMarkup(tree);
    expect(html).toContain('Step 1: How many wholes are shared (numerator)?');
    expect(html).toContain('3 whole bars — how many wholes go on top?');

    findButton(tree, 'Show Step')!.props.onClick!();
    tree = fd.render({ mode: 'guided', tab: 'fair-share', a: '3', b: '4' });
    html = renderToStaticMarkup(tree);
    expect(html).toContain('Step 2: How many equal parts per bar (denominator)?');
    expect(html).toContain('Count how many equal slices each bar is cut into');

    // PowersOfTenStudio Metric custom loader + Guided Show Step
    const pot = await mountStudioHarness('./powers-of-ten/PowersOfTenStudio.tsx', 'PowersOfTenStudio');
    tree = pot.render({ mode: 'guided', tab: 'metric', mv: '3.4', from: 'm', to: 'cm' });
    pot.runEffects();
    expect(renderToStaticMarkup(tree)).toContain('Step 1: Which operation and power of 10 converts m to cm?');

    // Load custom 1.25 km -> cm via Metric custom loader
    findInputByAria(tree, 'Custom metric measurement value')!.props.onChange!({
      target: { value: '1.25' },
    });
    const selects = collectByTag(tree, 'select');
    expect(selects.length).toBeGreaterThanOrEqual(2);
    selects[0].props.onChange!({ target: { value: 'km' } });
    tree = pot.render({ mode: 'guided', tab: 'metric', mv: '3.4', from: 'm', to: 'cm' });
    collectByTag(tree, 'select')[1].props.onChange!({ target: { value: 'cm' } });
    tree = pot.render({ mode: 'guided', tab: 'metric', mv: '3.4', from: 'm', to: 'cm' });
    findButton(tree, 'Load')!.props.onClick!();

    expect(pot.updateParams).toHaveBeenCalledWith(
      expect.objectContaining({
        tab: 'metric',
        mv: '1.25',
        from: 'km',
        to: 'cm',
      })
    );

    tree = pot.render({ mode: 'guided', tab: 'metric', mv: '1.25', from: 'km', to: 'cm' });
    html = renderToStaticMarkup(tree);
    expect(html).toContain('Step 1: Which operation and power of 10 converts km to cm?');
    findButton(tree, 'Show Step')!.props.onClick!();
    tree = pot.render({ mode: 'guided', tab: 'metric', mv: '1.25', from: 'km', to: 'cm' });
    html = renderToStaticMarkup(tree);
    expect(html).toContain('Step 2: Calculate 1.25 × 10⁵ in cm.');
    expect(html).toContain('× 10⁵');
  });

  it('2. powersOfTen.ts Metric custom loader validates bounds, enforces 10^5 cap, and computes zero-float exact conversions', () => {
    const validCases: Array<{
      raw: string;
      from: string;
      to: string;
      op: 'mul' | 'div';
      exp: number;
      result: string;
    }> = [
      { raw: '0.0045', from: 'km', to: 'cm', op: 'mul', exp: 5, result: '450' },
      { raw: '25000', from: 'cm', to: 'km', op: 'div', exp: 5, result: '0.25' },
      { raw: '1.2', from: 'km', to: 'cm', op: 'mul', exp: 5, result: '120000' },
      { raw: '0.0001', from: 'km', to: 'cm', op: 'mul', exp: 5, result: '10' },
      { raw: '2.75', from: 'km', to: 'm', op: 'mul', exp: 3, result: '2750' },
      { raw: '0.3', from: 'L', to: 'mL', op: 'mul', exp: 3, result: '300' },
      { raw: '450', from: 'cm', to: 'm', op: 'div', exp: 2, result: '4.5' },
      { raw: '1850', from: 'g', to: 'kg', op: 'div', exp: 3, result: '1.85' },
      { raw: '14.5', from: 'cm', to: 'mm', op: 'mul', exp: 1, result: '145' },
    ];

    for (const c of validCases) {
      const res = solveCustomMetricConversion(c.raw, c.from, c.to);
      expect(res.valid, `${c.raw} ${c.from}->${c.to} should be valid`).toBe(true);
      expect(res.preset?.op).toBe(c.op);
      expect(res.preset?.exponent).toBe(c.exp);
      expect(res.preset?.result).toBe(c.result);
    }

    const invalidCases: Array<{ raw: string; from: string; to: string; note: string }> = [
      { raw: '2', from: 'km', to: 'mm', note: '10^6 jump exceeds 10^5 cap' },
      { raw: '5000', from: 'mm', to: 'km', note: '10^6 reverse jump exceeds 10^5 cap' },
      { raw: '5', from: 'm', to: 'g', note: 'cross-family length -> mass' },
      { raw: '3', from: 'kg', to: 'L', note: 'cross-family mass -> capacity' },
      { raw: '4', from: 'm', to: 'm', note: 'identical units' },
      { raw: '0', from: 'm', to: 'cm', note: 'zero measurement' },
      { raw: '-2.5', from: 'm', to: 'cm', note: 'negative measurement' },
      { raw: 'abc', from: 'm', to: 'cm', note: 'non-numeric' },
      { raw: '.', from: 'm', to: 'cm', note: 'bare dot' },
      { raw: '1e3', from: 'm', to: 'cm', note: 'scientific notation' },
      { raw: '1234567', from: 'm', to: 'cm', note: 'exceeds 6 whole digits' },
      { raw: '0.00001', from: 'm', to: 'cm', note: 'exceeds 4 decimal places' },
    ];

    for (const c of invalidCases) {
      const res = solveCustomMetricConversion(c.raw, c.from, c.to);
      expect(res.valid, `Expected invalid (${c.note}): ${c.raw} ${c.from}->${c.to}`).toBe(false);
      expect(res.error).toBeTruthy();
    }
  });

  it('3. All 5 target studios implement Explore Reveal/Hide + click-to-reveal, clickable Guided sidekick helpers, multi-step Guided Show Step, and Sprint Peek aria-pressed', async () => {
    interface TargetSpec {
      id: string;
      path: string;
      exportName: string;
      exploreParams: Record<string, string>;
      guidedParams: Record<string, string>;
      sprintParams: Record<string, string>;
      helperLabel: string;
      peekLabel: string;
      clickHelperToFill: (tree: ReactElement) => void;
      expectedGuidedFeedbackText: string;
      expectedHideMarker: string;
    }

    const targets: TargetSpec[] = [
      {
        id: 'fractions-division',
        path: './fractions-division/FractionsDivisionStudio.tsx',
        exportName: 'FractionsDivisionStudio',
        exploreParams: { mode: 'explore', tab: 'fair-share', a: '3', b: '4' },
        guidedParams: { mode: 'guided', tab: 'fair-share', a: '3', b: '4' },
        sprintParams: { mode: 'sprint', tab: 'fair-share', a: '3', b: '4' },
        helperLabel: 'Share Helper',
        peekLabel: 'Share Peek',
        clickHelperToFill: (tree) => {
          const row = findButton(tree, 'Bar 3:')!;
          expect(row).toBeDefined();
          row.props.onClick!();
        },
        expectedGuidedFeedbackText: 'Selected 3 from the helper. Press Check!',
        expectedHideMarker: 'Tap any bar (or Reveal All) to slice and share',
      },
      {
        id: 'powers-of-ten',
        path: './powers-of-ten/PowersOfTenStudio.tsx',
        exportName: 'PowersOfTenStudio',
        exploreParams: { mode: 'explore', tab: 'exponents', v: '4.75', op: 'mul', exp: '2' },
        guidedParams: { mode: 'guided', tab: 'exponents', v: '4.75', op: 'mul', exp: '2' },
        sprintParams: { mode: 'sprint', tab: 'exponents', v: '4.75', op: 'mul', exp: '2' },
        helperLabel: 'Powers Chart',
        peekLabel: 'Chart Peek',
        clickHelperToFill: (tree) => {
          const row = findButton(tree, '= 100')!;
          expect(row).toBeDefined();
          row.props.onClick!();
        },
        expectedGuidedFeedbackText: 'Selected 10² = 100. Press Check!',
        expectedHideMarker: 'direction ?',
      },
      {
        id: 'fractions-ops',
        path: './fractions-ops/FractionsOpsStudio.tsx',
        exportName: 'FractionsOpsStudio',
        exploreParams: { mode: 'explore', tab: 'area', an: '2', ad: '3', bn: '3', bd: '4' },
        guidedParams: { mode: 'guided', tab: 'area', an: '2', ad: '3', bn: '3', bd: '4' },
        sprintParams: { mode: 'sprint', tab: 'area', an: '2', ad: '3', bn: '3', bd: '4' },
        helperLabel: 'Ops Helper',
        peekLabel: 'Helper Peek',
        clickHelperToFill: (tree) => {
          const row = findButton(tree, 'Overlap (2×3)')!;
          expect(row).toBeDefined();
          row.props.onClick!();
        },
        expectedGuidedFeedbackText: 'Filled 6 from Area Helper. Press Check!',
        expectedHideMarker: 'Teacher Sandbox: Tap columns, rows, or overlap',
      },
      {
        id: 'coordinate-plane',
        path: './coordinate-plane/CoordinatePlaneStudio.tsx',
        exportName: 'CoordinatePlaneStudio',
        exploreParams: { mode: 'explore', tab: 'shapes', shape: 'rect' },
        guidedParams: { mode: 'guided', tab: 'plot', x: '3', y: '7' },
        sprintParams: { mode: 'sprint', tab: 'plot', x: '3', y: '7' },
        helperLabel: 'Pair Helper',
        peekLabel: 'Axis Peek',
        clickHelperToFill: (tree) => {
          const chip = collectByTag(tree, 'button').find(
            (b) => b.props['aria-label'] === 'Select x coordinate 3'
          )!;
          expect(chip).toBeDefined();
          chip.props.onClick!();
        },
        expectedGuidedFeedbackText: 'Selected x = 3. Press Check!',
        expectedHideMarker: '(?, ?)',
      },
      {
        id: 'volume',
        path: './volume/VolumeStudio.tsx',
        exportName: 'VolumeStudio',
        exploreParams: { mode: 'explore', tab: 'prism', l: '3', w: '2', h: '4' },
        guidedParams: { mode: 'guided', tab: 'prism', l: '3', w: '2', h: '4' },
        sprintParams: { mode: 'sprint', tab: 'prism', l: '3', w: '2', h: '4' },
        helperLabel: 'Layer Helper',
        peekLabel: 'Layers Peek',
        clickHelperToFill: (tree) => {
          const row = findButton(tree, '1 layer')!;
          expect(row).toBeDefined();
          row.props.onClick!();
        },
        expectedGuidedFeedbackText: 'Selected 1 layer = 6. Press Check!',
        expectedHideMarker: 'Tap the dashed base grid to add Layer 1',
      },
    ];

    for (const spec of targets) {
      // A) Explore Reveal All / Hide All + click-to-reveal target preservation
      const exploreH = await mountStudioHarness(spec.path, spec.exportName);
      let tree = exploreH.render(spec.exploreParams);
      exploreH.runEffects();
      expect(findButton(tree, 'Reveal All')).toBeDefined();
      expect(findButton(tree, 'Hide All')).toBeDefined();
      expect(findButton(tree, spec.helperLabel)?.props['aria-pressed']).toBe(true);

      findButton(tree, 'Hide All')!.props.onClick!();
      tree = exploreH.render(spec.exploreParams);
      const hiddenHtml = renderToStaticMarkup(tree);
      assertUiCompliance(hiddenHtml, `${spec.id} explore hidden`);
      expect(hiddenHtml).toContain(spec.expectedHideMarker);

      if (spec.id === 'coordinate-plane') {
        // Hidden shape vertices remain individually clickable via dashed ? markers & helper rows
        expect(hiddenHtml).toContain('Reveal hidden point A');
        const hiddenVertMarker = collectAllElements(tree).find(
          (el) => el.props['aria-label'] === 'Reveal hidden point B'
        );
        expect(hiddenVertMarker).toBeDefined();
        hiddenVertMarker!.props.onClick!();
        const hiddenVertRow = findButton(tree, 'Vertex A')!;
        expect(hiddenVertRow).toBeDefined();
        hiddenVertRow.props.onClick!();
        tree = exploreH.render(spec.exploreParams);
        const afterRevealHtml = renderToStaticMarkup(tree);
        expect(afterRevealHtml).toContain('A(2, 2)');
        expect(afterRevealHtml).toContain('B(7, 2)');
      } else if (spec.id === 'volume') {
        // Hidden prism preserves clickable dashed base footprint grid
        const footprintBtn = collectAllElements(tree).find((el) =>
          (el.props['aria-label'] ?? '').includes('base footprint to reveal Layer 1')
        );
        expect(footprintBtn).toBeDefined();
        footprintBtn!.props.onClick!();
        tree = exploreH.render(spec.exploreParams);
        expect(renderToStaticMarkup(tree)).toContain('3 × 2 × 1 (1 / 4 layers)');
      }

      findButton(tree, 'Reveal All')!.props.onClick!();
      tree = exploreH.render(spec.exploreParams);
      expect(renderToStaticMarkup(tree)).not.toContain(spec.expectedHideMarker);

      // B) Guided clickable sidekick helper + multi-step Show Step
      const guidedH = await mountStudioHarness(spec.path, spec.exportName);
      tree = guidedH.render(spec.guidedParams);
      guidedH.runEffects();
      spec.clickHelperToFill(tree);
      tree = guidedH.render(spec.guidedParams);
      const afterHelperHtml = renderToStaticMarkup(tree);
      expect(afterHelperHtml).toContain(spec.expectedGuidedFeedbackText);

      // Advance via Show Step
      const showStepBtn = findButton(tree, 'Show Step');
      expect(showStepBtn).toBeDefined();
      showStepBtn!.props.onClick!();
      tree = guidedH.render(spec.guidedParams);
      const afterShowStepHtml = renderToStaticMarkup(tree);
      assertUiCompliance(afterShowStepHtml, `${spec.id} guided step 2`);
      expect(afterShowStepHtml).toContain('Step 2');

      // C) Sprint Peek toggle (aria-pressed) + read-only peek aside
      const sprintH = await mountStudioHarness(spec.path, spec.exportName);
      tree = sprintH.render(spec.sprintParams);
      sprintH.runEffects();
      const peekBtn = findButton(tree, spec.peekLabel);
      expect(peekBtn).toBeDefined();
      expect(peekBtn!.props['aria-pressed']).toBe(false);
      expect(collectByTag(tree, 'aside')).toHaveLength(0);

      peekBtn!.props.onClick!();
      tree = sprintH.render(spec.sprintParams);
      const peekBtnOn = findButton(tree, spec.peekLabel);
      expect(peekBtnOn!.props['aria-pressed']).toBe(true);
      const sprintHtml = renderToStaticMarkup(tree);
      assertUiCompliance(sprintHtml, `${spec.id} sprint peek`);
      expect(sprintHtml).toContain('<aside');
    }
  });

  it('4. All 7 studios encode and restore problem params in URL hash (including Sprint mode, <=64-char pts cap, volume sprintQ.kind, decimals-divide 4.0 classification) and single-tab studios avoid params.tab', async () => {
    // 4a. CoordinatePlane points cap <= 64 chars
    const manyPoints = Array.from({ length: 20 }, (_, i) => ({
      x: i % 11,
      y: (i * 3) % 11,
      label: String.fromCharCode(65 + i),
    }));
    const encodedPts = encodePointsParam(manyPoints);
    expect(encodedPts.length).toBeLessThanOrEqual(MAX_POINTS_PARAM_LENGTH);
    const decodedPts = decodePointsParam(encodedPts);
    expect(decodedPts.length).toBeGreaterThan(5);
    const parsedRoute = parseHash(`#/coordinate-plane?mode=explore&tab=plot&pts=${encodedPts}`);
    expect(parsedRoute.params.pts).toBe(encodedPts);

    // 4b. Verify all 7 studios restore explicit Sprint params & handle external params updates without calling updateParams
    const studioRestoreCases: Array<{
      id: string;
      path: string;
      exportName: string;
      bareParams: Record<string, string>;
      sprintParams: Record<string, string>;
      expectedSprintText: string;
      externalParams: Record<string, string>;
      expectedExternalText: string;
    }> = [
      {
        id: 'fractions-division',
        path: './fractions-division/FractionsDivisionStudio.tsx',
        exportName: 'FractionsDivisionStudio',
        bareParams: {},
        sprintParams: { mode: 'sprint', tab: 'whole-frac', w: '4', n: '2', d: '7' },
        expectedSprintText: '4 × 2/7',
        externalParams: { mode: 'sprint', tab: 'whole-frac', w: '5', n: '3', d: '8' },
        expectedExternalText: '5 × 3/8',
      },
      {
        id: 'powers-of-ten',
        path: './powers-of-ten/PowersOfTenStudio.tsx',
        exportName: 'PowersOfTenStudio',
        bareParams: {},
        sprintParams: { mode: 'sprint', tab: 'metric', mv: '1.25', from: 'km', to: 'cm' },
        expectedSprintText: '1.25 km = ? cm',
        externalParams: { mode: 'sprint', tab: 'metric', mv: '0.75', from: 'L', to: 'mL' },
        expectedExternalText: '0.75 L = ? mL',
      },
      {
        id: 'fractions-ops',
        path: './fractions-ops/FractionsOpsStudio.tsx',
        exportName: 'FractionsOpsStudio',
        bareParams: {},
        sprintParams: { mode: 'sprint', tab: 'unit-div', dk: 'whole-by-unit', dw: '5', dd: '4' },
        expectedSprintText: '5 ÷ 1/4',
        externalParams: { mode: 'sprint', tab: 'unit-div', dk: 'unit-by-whole', dw: '3', dd: '5' },
        expectedExternalText: '1/5 ÷ 3',
      },
      {
        id: 'coordinate-plane',
        path: './coordinate-plane/CoordinatePlaneStudio.tsx',
        exportName: 'CoordinatePlaneStudio',
        bareParams: {},
        sprintParams: { mode: 'sprint', tab: 'plot', x: '2', y: '9' },
        expectedSprintText: '(2, 9)',
        externalParams: { mode: 'sprint', tab: 'plot', x: '8', y: '4' },
        expectedExternalText: '(8, 4)',
      },
      {
        id: 'volume',
        path: './volume/VolumeStudio.tsx',
        exportName: 'VolumeStudio',
        bareParams: {},
        sprintParams: { mode: 'sprint', tab: 'prism', comp: 'step-tower' },
        expectedSprintText: 'Prism A (4 × 2 × 2)',
        externalParams: { mode: 'sprint', tab: 'composite', l: '5', w: '3', h: '2' },
        expectedExternalText: 'bottom layer (5 × 3)',
      },
      {
        id: 'fractions-unlike',
        path: './fractions-unlike/FractionsUnlikeStudio.tsx',
        exportName: 'FractionsUnlikeStudio',
        bareParams: {},
        sprintParams: {
          mode: 'sprint',
          op: 'sub',
          w1: '3',
          n1: '1',
          d1: '4',
          w2: '1',
          n2: '2',
          d2: '3',
        },
        expectedSprintText: '3 1/4 − 1 2/3',
        externalParams: {
          mode: 'sprint',
          op: 'add',
          w1: '0',
          n1: '2',
          d1: '5',
          w2: '0',
          n2: '1',
          d2: '2',
        },
        expectedExternalText: '2/5 + 1/2',
      },
      {
        id: 'decimals-divide',
        path: './decimals-divide/DecimalsDivideStudio.tsx',
        exportName: 'DecimalsDivideStudio',
        bareParams: {},
        sprintParams: { mode: 'sprint', a: '07.68', b: '4.0' },
        expectedSprintText: '7.68 ÷ 4',
        externalParams: { mode: 'sprint', a: '9.6', b: '0.8' },
        expectedExternalText: '9.6 ÷ 0.8',
      },
    ];

    for (const c of studioRestoreCases) {
      // Mount-once populates missing URL params
      const bareH = await mountStudioHarness(c.path, c.exportName);
      bareH.render(c.bareParams);
      bareH.runEffects();
      expect(bareH.updateParams, `${c.id} mount-once must populate URL params`).toHaveBeenCalled();

      // Sprint mode initialization + external hash sync without calling updateParams
      const sprintH = await mountStudioHarness(c.path, c.exportName);
      const sprintTree = sprintH.render(c.sprintParams);
      sprintH.runEffects();
      const sprintHtml = renderToStaticMarkup(sprintTree);
      expect(sprintHtml, `${c.id} Sprint load`).toContain(c.expectedSprintText);

      // Trailing-zero 4.0 classification check in decimals-divide
      if (c.id === 'decimals-divide') {
        expect(sprintHtml).toContain('Decimal ÷ Whole');
        expect(sprintHtml).not.toContain('Decimal ÷ Decimal');
      }

      sprintH.updateParams.mockClear();
      sprintH.playSound.mockClear();
      sprintH.render(c.externalParams);
      sprintH.runEffects();
      const updatedTree = sprintH.render(c.externalParams);
      expect(renderToStaticMarkup(updatedTree), `${c.id} external hash sync`).toContain(
        c.expectedExternalText
      );
      expect(sprintH.updateParams, `${c.id} external sync must not call updateParams`).not.toHaveBeenCalled();
      expect(sprintH.playSound, `${c.id} external sync must not call playSound`).not.toHaveBeenCalled();
    }

    // 4c. Volume Sprint mode outbound updateParams keys off sprintQ.kind (not tab)
    const volH = await mountStudioHarness('./volume/VolumeStudio.tsx', 'VolumeStudio');
    const volTree = volH.render({ mode: 'sprint', tab: 'prism', comp: 'step-tower' });
    volH.runEffects();
    volH.updateParams.mockClear();
    findButton(volTree, 'New Problem')!.props.onClick!();
    expect(volH.updateParams).toHaveBeenCalledTimes(1);
    const patch = volH.updateParams.mock.calls[0][0] as Record<string, string | undefined>;
    const isCompositePatch = patch.comp !== undefined && patch.l === undefined && patch.w === undefined && patch.h === undefined;
    const isPrismPatch = patch.comp === undefined && patch.l !== undefined && patch.w !== undefined && patch.h !== undefined;
    expect(isCompositePatch || isPrismPatch).toBe(true);

    // 4d. FractionsUnlike word problem (wp) restore
    const unlikeWpH = await mountStudioHarness(
      './fractions-unlike/FractionsUnlikeStudio.tsx',
      'FractionsUnlikeStudio'
    );
    const wpTree = unlikeWpH.render({ mode: 'explore', wp: 'trail-mix' });
    unlikeWpH.runEffects();
    expect(renderToStaticMarkup(wpTree)).toContain('Trail Mix');

    // 4e. Single-tab studios must not reference params.tab
    const unlikeSrc = targetStudioSources['./fractions-unlike/FractionsUnlikeStudio.tsx'];
    const decDivSrc = targetStudioSources['./decimals-divide/DecimalsDivideStudio.tsx'];
    expect(unlikeSrc).toBeDefined();
    expect(decDivSrc).toBeDefined();
    expect(unlikeSrc).not.toContain('params.tab');
    expect(decDivSrc).not.toContain('params.tab');
  });

  it('5. All 7 Grade 5 target studio and helper sources enforce zero inline styles, zero number inputs, zero Hint copy, and zero persistent client storage', () => {
    const entries = Object.entries(targetStudioSources);
    expect(entries.length).toBeGreaterThanOrEqual(20);

    for (const [file, src] of entries) {
      expect(src, `${file} inline style`).not.toMatch(/\bstyle\s*=\s*(?:\{\{|["'])/);
      expect(src, `${file} type="number"`).not.toMatch(/\btype\s*=\s*["']number["']/);
      expect(src, `${file} Hint button/label`).not.toMatch(/>\s*(?:Show\s+|Hide\s+)?Hint\s*</);
      expect(src, `${file} Show/Hide Hint copy`).not.toMatch(/['"](?:Show|Hide)\s+[Hh]int['"]/);
      expect(src, `${file} persistent storage`).not.toMatch(
        /\b(?:window\.)?(?:localStorage|sessionStorage|indexedDB)\s*(?:\.|\[)|\bdocument\.cookie\b/
      );
      expect(src, `${file} AI/LLM copy`).not.toMatch(/\b(?:Gemini|LLM|Amplify)\b|Powered by AI/i);
    }
  });
});
