/// <reference types="vite/client" />
import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseHash } from '../hooks/useHashRoute.ts';
import {
  decodePointsParam,
  encodePointsParam,
  MAX_POINTS_PARAM_LENGTH,
  parseCoordPoint,
} from '../math/coordinatePlane.ts';
import {
  buildFairShareSteps,
  buildWholeFracSteps,
  solveFairShare,
  solveWholeTimesFraction,
  validateFairShare,
  validateWholeFrac,
} from '../math/fractionsDivision.ts';
import {
  buildAreaOpsSteps,
  buildScalingSteps,
  buildUnitDivSteps,
  checkAreaStepAnswer,
  normalizeScalingStart,
  solveAreaFractionMultiply,
  solveScaling,
  solveUnitFractionDivision,
} from '../math/fractionsOps.ts';
import {
  buildMetricSteps,
  buildPowerShiftSteps,
  exactNumericStringsEqual,
  shiftByPowerOfTen,
  solveCustomMetricConversion,
} from '../math/powersOfTen.ts';
import {
  buildCompositeSteps,
  buildPrismSteps,
  parsePrismDimsParams,
  solveCompositePrism,
  solveSinglePrism,
  COMPOSITE_PRESETS,
} from '../math/volume.ts';

type GenericEl = ReactElement<{
  'aria-label'?: string;
  onClick?: (event?: unknown) => unknown;
  children?: ReactNode;
}>;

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

function depsChanged(prev: readonly unknown[] | undefined, next: readonly unknown[] | undefined): boolean {
  if (prev === undefined || next === undefined) return true;
  if (prev.length !== next.length) return true;
  for (let i = 0; i < prev.length; i++) {
    if (!Object.is(prev[i], next[i])) return true;
  }
  return false;
}

async function mountStudioHarness(modulePath: string, exportName: string) {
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
    innerWidth: 1280,
    location: { href: 'https://elementarymath.org/#/', hash: '#/' },
    setTimeout: vi.fn(() => 1),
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
      useId: () => `probe-id-${idCounter++}`,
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

describe('Gate 2 Empirical Challenger Probes — Grade 5 Polish & URL Sync', () => {
  describe('1. powersOfTen.ts exact string/integer & metric boundary probes', () => {
    it('normalizes leading/trailing zeros, handles float-trap values without IEEE-754 drift, and enforces 10^5 & digit bounds', () => {
      // Leading/trailing zeros & leading dot
      const c1 = solveCustomMetricConversion('004.50', 'm', 'cm');
      expect(c1.valid).toBe(true);
      expect(c1.preset?.value).toBe('4.5');
      expect(c1.preset?.result).toBe('450');

      const c2 = solveCustomMetricConversion('.5', 'm', 'cm');
      expect(c2.valid).toBe(true);
      expect(c2.preset?.value).toBe('0.5');
      expect(c2.preset?.result).toBe('50');

      // km <-> cm (10^5) boundary
      const kmCmSmall = solveCustomMetricConversion('0.0001', 'km', 'cm');
      expect(kmCmSmall.valid).toBe(true);
      expect(kmCmSmall.preset?.exponent).toBe(5);
      expect(kmCmSmall.preset?.result).toBe('10');

      const kmCmMax = solveCustomMetricConversion('9', 'km', 'cm');
      expect(kmCmMax.valid).toBe(true);
      expect(kmCmMax.preset?.result).toBe('900000');

      expect(solveCustomMetricConversion('10', 'km', 'cm').valid).toBe(false);
      expect(solveCustomMetricConversion('1000', 'km', 'cm').valid).toBe(false);
      expect(solveCustomMetricConversion('1000', 'm', 'cm').valid).toBe(true);

      // km <-> mm (10^6) rejected
      expect(solveCustomMetricConversion('1', 'km', 'mm').valid).toBe(false);
      expect(solveCustomMetricConversion('1000', 'mm', 'km').valid).toBe(false);

      // Float-trap exactness (4.005 * 100 === 400.5, 0.3 * 10 === 3) and fracPart > 4 rejection
      expect(shiftByPowerOfTen('4.005', 'mul', 2).result).toBe('400.5');
      expect(shiftByPowerOfTen('0.3', 'mul', 3).result).toBe('300');
      expect(solveCustomMetricConversion('0.05', 'cm', 'm').preset?.result).toBe('0.0005');
      expect(solveCustomMetricConversion('0.0005', 'cm', 'm').valid).toBe(false);
      expect(solveCustomMetricConversion('0.005', 'cm', 'm').valid).toBe(false);

      // Invalid strings
      for (const bad of ['1e3', '-5', 'NaN', 'Infinity', '', '.', '0', '0.000']) {
        expect(solveCustomMetricConversion(bad, 'm', 'cm').valid, `bad=${bad}`).toBe(false);
      }

      // exactNumericStringsEqual normalization
      expect(exactNumericStringsEqual('004.750', '4.75')).toBe(true);
      expect(exactNumericStringsEqual('07.68', '7.680')).toBe(true);

      // Step builders do not leak future answers in earlier step prompts
      const pSteps = buildPowerShiftSteps(shiftByPowerOfTen('4.75', 'mul', 2));
      expect(pSteps[0].promptTitle).not.toContain('100');
      expect(pSteps[0].promptTitle).not.toContain('475');
      expect(pSteps[1].promptTitle).not.toContain('LEFT');
      expect(pSteps[1].promptTitle).not.toContain('475');

      const mSteps = buildMetricSteps(c1.preset!);
      expect(mSteps[0].promptTitle).not.toContain('100');
      expect(mSteps[0].promptTitle).not.toContain('450');
    });
  });

  describe('2. fractionsDivision.ts & fractionsOps.ts boundary & anti-spoiler probes', () => {
    it('validates boundary fractions, normalizes scaling start, and verifies non-spoiling step prompts', () => {
      expect(validateFairShare('1', '2')).toEqual({ valid: true, a: 1, b: 2 });
      expect(validateFairShare('8', '8')).toEqual({ valid: true, a: 8, b: 8 });
      expect(validateFairShare('1', '8')).toEqual({ valid: true, a: 1, b: 8 });
      expect(validateFairShare('0', '2').valid).toBe(false);
      expect(validateFairShare('9', '2').valid).toBe(false);
      expect(validateFairShare('3', '1').valid).toBe(false);
      expect(validateFairShare('3', '9').valid).toBe(false);

      expect(validateWholeFrac('1', '1', '2')).toEqual({ valid: true, w: 1, n: 1, d: 2 });
      expect(validateWholeFrac('6', '7', '8')).toEqual({ valid: true, w: 6, n: 7, d: 8 });
      expect(validateWholeFrac('1', '8', '8').valid).toBe(false);

      const fs88 = solveFairShare(8, 8);
      expect(fs88.isWhole).toBe(true);
      expect(buildFairShareSteps(fs88).map((s) => s.phase)).toEqual(['bars', 'slice', 'simplify']);

      const fs12 = solveFairShare(1, 2);
      expect(fs12.narration).toContain('1 sandwich ');
      expect(buildFairShareSteps(fs12)[0].narration).toContain('1 whole sandwich is shared');

      // normalizeScalingStart boundary cases
      expect(normalizeScalingStart('004.50')).toBe('4.5');
      expect(normalizeScalingStart('1000')).toBe('1000');
      expect(normalizeScalingStart('10000')).toBeNull();
      expect(normalizeScalingStart('0')).toBeNull();
      expect(normalizeScalingStart('0.000')).toBeNull();
      expect(normalizeScalingStart('.5')).toBeNull();
      expect(normalizeScalingStart('4.1234')).toBeNull();

      // Step anti-spoiler checks
      const areaSol = solveAreaFractionMultiply({ num: 5, den: 2 }, { num: 3, den: 4 });
      const areaSteps = buildAreaOpsSteps(areaSol);
      expect(areaSteps[0].promptTitle).not.toContain('15');
      expect(areaSteps[1].promptTitle).not.toContain('8');
      expect(areaSteps[2].promptTitle).not.toContain('1 7/8');
      expect(checkAreaStepAnswer(areaSol, areaSteps[2], '15/8')).toBe(false);
      expect(checkAreaStepAnswer(areaSol, areaSteps[2], '1 7/8')).toBe(true);

      const scaleSteps = buildScalingSteps(solveScaling('8', { num: 3, den: 4 }));
      expect(scaleSteps[0].promptTitle).not.toContain('<');
      expect(scaleSteps[1].promptTitle).not.toContain('Less');

      const divSteps = buildUnitDivSteps(solveUnitFractionDivision('unit-by-whole', 3, 4));
      expect(divSteps[0].promptTitle).not.toContain('1/12');
      expect(divSteps[1].promptTitle).not.toContain('1/12');
    });
  });

  describe('3. coordinatePlane.ts pts encoding cap & validation probes', () => {
    it('caps >12 points to <= 64 chars and round-trips cleanly through parseHash and decodePointsParam', () => {
      const pts = Array.from({ length: 18 }, (_, i) => ({
        x: Math.floor(i / 2),
        y: (i * 3) % 11,
        label: String.fromCharCode(65 + i),
      }));
      const encoded = encodePointsParam(pts);
      expect(encoded.length).toBeGreaterThan(0);
      expect(encoded.length).toBeLessThanOrEqual(MAX_POINTS_PARAM_LENGTH);

      const route = parseHash(`#/coordinate-plane?mode=explore&tab=plot&pts=${encoded}`);
      expect(route.params.pts).toBe(encoded);

      const decoded = decodePointsParam(route.params.pts);
      expect(decoded.length).toBeGreaterThan(10);
      expect(encodePointsParam(decoded)).toBe(encoded);

      for (const [x, y] of [
        ['-1', '5'],
        ['11', '5'],
        ['1.5', '5'],
        ['', '5'],
        ['5', '11'],
        ['5', '-1'],
      ]) {
        expect(parseCoordPoint(x, y).valid).toBe(false);
      }
      expect(parseCoordPoint('0', '10')).toEqual({ valid: true, point: { x: 0, y: 10 } });
    });
  });

  describe('4. volume.ts bounds & pluralization probes', () => {
    it('validates bounds (0, 9, 3.5 rejected; 1..8 accepted) and singular/plural narration', () => {
      expect(parsePrismDimsParams('0', '2', '3')).toBeNull();
      expect(parsePrismDimsParams('9', '2', '3')).toBeNull();
      expect(parsePrismDimsParams('3.5', '2', '3')).toBeNull();
      expect(parsePrismDimsParams('1', '8', '1')).toEqual({ l: 1, w: 8, h: 1 });

      const oneLayer = solveSinglePrism({ l: 3, w: 2, h: 1 });
      expect(oneLayer.baseFormulaLabel).toContain('1 layer ');
      expect(oneLayer.baseFormulaLabel).not.toContain('1 layers');
      const oneSteps = buildPrismSteps(oneLayer);
      expect(oneSteps[1].promptTitle).toContain('1 layer ');
      expect(oneSteps[1].promptTitle).not.toContain('1 layers');

      const twoLayers = solveSinglePrism({ l: 3, w: 2, h: 2 });
      expect(twoLayers.baseFormulaLabel).toContain('2 layers');

      const compSteps = buildCompositeSteps(solveCompositePrism(COMPOSITE_PRESETS[0]));
      expect(compSteps.map((s) => s.expectedValue)).toEqual([12, 6, 18]);
    });
  });

  describe('5. URL Hash Sync & Normalized Comparison Probes across all 7 studios', () => {
    it('does not clobber or call updateParams on equivalent non-canonical numeric strings (07.68, 4.0, 4.750, 03)', async () => {
      const pot = await mountStudioHarness('./powers-of-ten/PowersOfTenStudio.tsx', 'PowersOfTenStudio');
      pot.render({ mode: 'guided', tab: 'exponents', v: '4.75', op: 'mul', exp: '2' });
      pot.runEffects();
      pot.updateParams.mockClear();
      pot.render({ mode: 'guided', tab: 'exponents', v: '004.750', op: 'mul', exp: '2' });
      pot.runEffects();
      expect(pot.updateParams).not.toHaveBeenCalled();

      const dec = await mountStudioHarness('./decimals-divide/DecimalsDivideStudio.tsx', 'DecimalsDivideStudio');
      dec.render({ mode: 'sprint', a: '7.68', b: '4' });
      dec.runEffects();
      dec.updateParams.mockClear();
      dec.render({ mode: 'sprint', a: '07.68', b: '4.0' });
      dec.runEffects();
      expect(dec.updateParams).not.toHaveBeenCalled();

      const cp = await mountStudioHarness('./coordinate-plane/CoordinatePlaneStudio.tsx', 'CoordinatePlaneStudio');
      cp.render({ mode: 'guided', tab: 'plot', x: '3', y: '7' });
      cp.runEffects();
      cp.updateParams.mockClear();
      cp.render({ mode: 'guided', tab: 'plot', x: '03', y: '07' });
      cp.runEffects();
      expect(cp.updateParams).not.toHaveBeenCalled();
    });
  });

  describe('6. REGRESSION BUGS Discovered by Gate 2 Probes', () => {
    it('REGRESSION BUG 1: Sprint Peek toggles in VolumeStudio (Layers Peek) and FractionsDivisionStudio (Share Peek) leak exact Sprint answers', async () => {
      // VolumeStudio single prism Sprint: 3 x 2 x 4 -> answer is 24 (Base = 6)
      const volPrism = await mountStudioHarness('./volume/VolumeStudio.tsx', 'VolumeStudio');
      let tree = volPrism.render({ mode: 'sprint', tab: 'prism', l: '3', w: '2', h: '4' });
      volPrism.runEffects();
      findButton(tree, 'Layers Peek')!.props.onClick!();
      tree = volPrism.render({ mode: 'sprint', tab: 'prism', l: '3', w: '2', h: '4' });
      const volPrismAsideHtml = renderToStaticMarkup(tree).match(/<aside[\s\S]*?<\/aside>/)?.[0] ?? '';
      expect(volPrismAsideHtml).not.toContain('= 24');

      // VolumeStudio composite Sprint: l-shape -> Prism A = 12, Prism B = 6, Total = 18
      const volComp = await mountStudioHarness('./volume/VolumeStudio.tsx', 'VolumeStudio');
      tree = volComp.render({ mode: 'sprint', tab: 'composite', comp: 'l-shape' });
      volComp.runEffects();
      findButton(tree, 'Layers Peek')!.props.onClick!();
      tree = volComp.render({ mode: 'sprint', tab: 'composite', comp: 'l-shape' });
      const volCompAsideHtml = renderToStaticMarkup(tree).match(/<aside[\s\S]*?<\/aside>/)?.[0] ?? '';
      expect(volCompAsideHtml).not.toContain('= 18');
      expect(volCompAsideHtml).not.toContain('= 12');

      // FractionsDivisionStudio fair-share Sprint: 3 / 4 -> answer is 3/4
      const fdFair = await mountStudioHarness(
        './fractions-division/FractionsDivisionStudio.tsx',
        'FractionsDivisionStudio'
      );
      tree = fdFair.render({ mode: 'sprint', tab: 'fair-share', a: '3', b: '4' });
      fdFair.runEffects();
      findButton(tree, 'Share Peek')!.props.onClick!();
      tree = fdFair.render({ mode: 'sprint', tab: 'fair-share', a: '3', b: '4' });
      const fdFairAsideHtml = renderToStaticMarkup(tree).match(/<aside[\s\S]*?<\/aside>/)?.[0] ?? '';
      expect(fdFairAsideHtml).not.toContain('= 3/4');

      // FractionsDivisionStudio whole-frac Sprint: 3 x 2/5 -> product is 6/5
      const fdWhole = await mountStudioHarness(
        './fractions-division/FractionsDivisionStudio.tsx',
        'FractionsDivisionStudio'
      );
      tree = fdWhole.render({ mode: 'sprint', tab: 'whole-frac', w: '3', n: '2', d: '5' });
      fdWhole.runEffects();
      findButton(tree, 'Share Peek')!.props.onClick!();
      tree = fdWhole.render({ mode: 'sprint', tab: 'whole-frac', w: '3', n: '2', d: '5' });
      const fdWholeAsideHtml = renderToStaticMarkup(tree).match(/<aside[\s\S]*?<\/aside>/)?.[0] ?? '';
      expect(fdWholeAsideHtml).not.toContain('= 6/5');

      // FractionsOpsStudio unit-div Sprint: 1/4 ÷ 3 -> answer is 1/12; 3 ÷ 1/4 -> answer is 12
      const foUnitByWhole = await mountStudioHarness(
        './fractions-ops/FractionsOpsStudio.tsx',
        'FractionsOpsStudio'
      );
      tree = foUnitByWhole.render({ mode: 'sprint', tab: 'unit-div', dk: 'unit-by-whole', dw: '3', dd: '4' });
      foUnitByWhole.runEffects();
      findButton(tree, 'Helper Peek')!.props.onClick!();
      tree = foUnitByWhole.render({ mode: 'sprint', tab: 'unit-div', dk: 'unit-by-whole', dw: '3', dd: '4' });
      const foUnitByWholeAsideHtml = renderToStaticMarkup(tree).match(/<aside[\s\S]*?<\/aside>/)?.[0] ?? '';
      expect(foUnitByWholeAsideHtml).not.toContain('= 1/12');

      const foWholeByUnit = await mountStudioHarness(
        './fractions-ops/FractionsOpsStudio.tsx',
        'FractionsOpsStudio'
      );
      tree = foWholeByUnit.render({ mode: 'sprint', tab: 'unit-div', dk: 'whole-by-unit', dw: '3', dd: '4' });
      foWholeByUnit.runEffects();
      findButton(tree, 'Helper Peek')!.props.onClick!();
      tree = foWholeByUnit.render({ mode: 'sprint', tab: 'unit-div', dk: 'whole-by-unit', dw: '3', dd: '4' });
      const foWholeByUnitAsideHtml = renderToStaticMarkup(tree).match(/<aside[\s\S]*?<\/aside>/)?.[0] ?? '';
      expect(foWholeByUnitAsideHtml).not.toContain('= 12');
    });

    it('REGRESSION BUG 2: PowersOfTenStudio fails to reset mode when external hash navigation removes ?mode= (e.g. Back to bare #/powers-of-ten)', async () => {
      const pot = await mountStudioHarness('./powers-of-ten/PowersOfTenStudio.tsx', 'PowersOfTenStudio');
      pot.render({ mode: 'sprint', tab: 'exponents', v: '4.75', op: 'mul', exp: '2' });
      pot.runEffects();

      // External navigation back to bare URL where params.mode is undefined
      pot.render({});
      pot.runEffects();
      const tree = pot.render({});
      const html = renderToStaticMarkup(tree);
      // Should return to default 'explore' mode (Reveal All / Hide All present), NOT stay stuck in 'sprint'
      expect(html).toContain('Reveal All');
      expect(html).not.toContain('Sprint Scoreboard');
    });

    it('REGRESSION BUG 3: Singular/plural grammar defects for w=1 in fractionsDivision and 1x1=1 overlap in fractionsOps', () => {
      const wf1 = solveWholeTimesFraction(1, 1, 2);
      expect(wf1.unitCopyLabel).not.toContain('1 copies');

      const wf1Steps = buildWholeFracSteps(wf1);
      expect(wf1Steps[0].narration).not.toContain('1 total shaded pieces');

      const area1 = solveAreaFractionMultiply({ num: 1, den: 2 }, { num: 1, den: 3 });
      expect(area1.narration).not.toContain('1 overlap squares');

      const area1Steps = buildAreaOpsSteps(area1);
      expect(area1Steps[0].narration).not.toContain('1 overlapping squares');
    });
  });
});
