import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, vi } from 'vitest';
import type { GradeId } from '../data/curriculum.ts';

export interface StudioBehavioralSpec {
  path: string;
  grade: GradeId;
  modulePath: string;
  exportName: string;
  defaultMode?: 'explore' | 'guided';
  tabs?: readonly string[];
}

export const GRADE_K_STUDIO_SPECS: readonly StudioBehavioralSpec[] = [
  {
    path: '/gk/unit-1/counting-10',
    grade: 0,
    modulePath: './gk-counting-10/Counting10Studio.tsx',
    exportName: 'Counting10Studio',
    tabs: ['count-10', 'subitize-5-10'],
  },
  {
    path: '/gk/unit-2/compare-numbers',
    grade: 0,
    modulePath: './gk-compare-numbers/CompareNumbersStudio.tsx',
    exportName: 'CompareNumbersStudio',
    tabs: ['compare-groups', 'compare-numerals'],
  },
  {
    path: '/gk/unit-3/flat-shapes',
    grade: 0,
    modulePath: './gk-flat-shapes/FlatShapesStudio.tsx',
    exportName: 'FlatShapesStudio',
    tabs: ['flat-shapes', 'position-puzzles'],
  },
  {
    path: '/gk/unit-4/add-sub-stories',
    grade: 0,
    modulePath: './gk-add-sub-stories/AddSubStoriesStudio.tsx',
    exportName: 'AddSubStoriesStudio',
    tabs: ['add-stories', 'sub-stories'],
  },
  {
    path: '/gk/unit-5/make-10',
    grade: 0,
    modulePath: './gk-make-10/Make10Studio.tsx',
    exportName: 'Make10Studio',
    tabs: ['make-10', 'fluency-5'],
  },
  {
    path: '/gk/unit-6/teen-numbers',
    grade: 0,
    modulePath: './gk-teen-numbers/TeenNumbersStudio.tsx',
    exportName: 'TeenNumbersStudio',
    tabs: ['compose-teens', 'count-to-20'],
  },
  {
    path: '/gk/unit-7/solid-shapes-measure',
    grade: 0,
    modulePath: './gk-solid-shapes-measure/SolidShapesMeasureStudio.tsx',
    exportName: 'SolidShapesMeasureStudio',
    tabs: ['solid-shapes', 'compare-sort'],
  },
];

export const GRADE_1_STUDIO_SPECS: readonly StudioBehavioralSpec[] = [
  {
    path: '/g1/unit-1/add-sub-data',
    grade: 1,
    modulePath: './g1-add-sub-data/AddSubDataStudio.tsx',
    exportName: 'AddSubDataStudio',
    tabs: ['within-10', 'data-charts'],
  },
  {
    path: '/g1/unit-2/story-problems',
    grade: 1,
    modulePath: './g1-story-problems/StoryProblemsStudio.tsx',
    exportName: 'StoryProblemsStudio',
    tabs: ['number-bonds', 'equal-balance'],
  },
  {
    path: '/g1/unit-3/within-20',
    grade: 1,
    modulePath: './g1-within-20/Within20Studio.tsx',
    exportName: 'Within20Studio',
    tabs: ['make-ten', 'take-from-20'],
  },
  {
    path: '/g1/unit-4/numbers-to-99',
    grade: 1,
    modulePath: './g1-numbers-to-99/NumbersTo99Studio.tsx',
    exportName: 'NumbersTo99Studio',
    tabs: ['tens-ones', 'chart-120'],
  },
  {
    path: '/g1/unit-5/adding-within-100',
    grade: 1,
    modulePath: './g1-adding-within-100/AddingWithin100Studio.tsx',
    exportName: 'AddingWithin100Studio',
    tabs: ['add-tens', 'make-new-ten'],
  },
  {
    path: '/g1/unit-6/length-measurement',
    grade: 1,
    modulePath: './g1-length-measurement/LengthMeasurementStudio.tsx',
    exportName: 'LengthMeasurementStudio',
    tabs: ['order-three', 'unit-cubes'],
  },
  {
    path: '/g1/unit-7/geometry-time',
    grade: 1,
    modulePath: './g1-geometry-time/GeometryTimeStudio.tsx',
    exportName: 'GeometryTimeStudio',
    tabs: ['shapes-shares', 'telling-time'],
  },
];

export const GRADE_2_STUDIO_SPECS: readonly StudioBehavioralSpec[] = [
  {
    path: '/g2/unit-1/add-sub-data',
    grade: 2,
    modulePath: './g2-add-sub-data/AddSubDataStudio.tsx',
    exportName: 'AddSubDataStudio',
    tabs: ['within-20', 'graphs'],
  },
  {
    path: '/g2/unit-2/add-sub-100',
    grade: 2,
    modulePath: './g2-add-sub-100/AddSub100Studio.tsx',
    exportName: 'AddSub100Studio',
    tabs: ['base-ten', 'stories'],
  },
  {
    path: '/g2/unit-3/measuring-length',
    grade: 2,
    modulePath: './g2-measuring-length/MeasuringLengthStudio.tsx',
    exportName: 'MeasuringLengthStudio',
    tabs: ['ruler', 'compare', 'line-plot'],
  },
  {
    path: '/g2/unit-4/number-line-ops',
    grade: 2,
    modulePath: './g2-number-line-ops/NumberLineOpsStudio.tsx',
    exportName: 'NumberLineOpsStudio',
    tabs: ['add-jumps', 'sub-jumps', 'missing-jump'],
  },
  {
    path: '/g2/unit-5/numbers-to-1000',
    grade: 2,
    modulePath: './g2-numbers-to-1000/NumbersTo1000Studio.tsx',
    exportName: 'NumbersTo1000Studio',
    tabs: ['place-value', 'compare', 'skip-count'],
  },
  {
    path: '/g2/unit-6/geometry-time-money',
    grade: 2,
    modulePath: './g2-geometry-time-money/GeometryTimeMoneyStudio.tsx',
    exportName: 'GeometryTimeMoneyStudio',
    tabs: ['shapes-shares', 'time', 'money'],
  },
  {
    path: '/g2/unit-7/add-sub-1000-arrays',
    grade: 2,
    modulePath: './g2-add-sub-1000-arrays/AddSub1000ArraysStudio.tsx',
    exportName: 'AddSub1000ArraysStudio',
    tabs: ['add-sub-1000', 'odd-even', 'arrays'],
  },
];

export const GRADE_3_STUDIO_SPECS: readonly StudioBehavioralSpec[] = [
  {
    path: '/g3/unit-1/equal-groups',
    grade: 3,
    modulePath: './g3-equal-groups/EqualGroupsStudio.tsx',
    exportName: 'EqualGroupsStudio',
  },
  {
    path: '/g3/unit-1/scaled-graphs',
    grade: 3,
    modulePath: './g3-scaled-graphs/ScaledGraphsStudio.tsx',
    exportName: 'ScaledGraphsStudio',
  },
  {
    path: '/g3/unit-2/area-multiplication',
    grade: 3,
    modulePath: './g3-area-multiplication/AreaMultiplicationStudio.tsx',
    exportName: 'AreaMultiplicationStudio',
    tabs: ['tiling', 'distributive', 'composite'],
  },
  {
    path: '/g3/unit-3/add-sub-1000',
    grade: 3,
    modulePath: './g3-add-sub-1000/AddSub1000Studio.tsx',
    exportName: 'AddSub1000Studio',
    tabs: ['rounding', 'addition', 'subtraction'],
  },
  {
    path: '/g3/unit-4/multiplication-division',
    grade: 3,
    modulePath: './g3-multiplication-division/MultiplicationDivisionStudio.tsx',
    exportName: 'MultiplicationDivisionStudio',
    tabs: ['share-group', 'fact-family', 'unknown-factor'],
  },
  {
    path: '/g3/unit-5/fractions-number-line',
    grade: 3,
    modulePath: './g3-fractions-number-line/FractionsNumberLineStudio.tsx',
    exportName: 'FractionsNumberLineStudio',
    tabs: ['number-line', 'equivalence', 'compare'],
  },
  {
    path: '/g3/unit-6/measurement-time',
    grade: 3,
    modulePath: './g3-measurement-time/MeasurementTimeStudio.tsx',
    exportName: 'MeasurementTimeStudio',
    tabs: ['ruler-plot', 'time', 'volume-mass'],
  },
  {
    path: '/g3/unit-7/shapes-perimeter',
    grade: 3,
    modulePath: './g3-shapes-perimeter/ShapesPerimeterStudio.tsx',
    exportName: 'ShapesPerimeterStudio',
    tabs: ['classify', 'perimeter', 'area-perim'],
  },
];

export const GRADE_4_STUDIO_SPECS: readonly StudioBehavioralSpec[] = [
  {
    path: '/g4/unit-1/factors-multiples',
    grade: 4,
    modulePath: './g4-factors-multiples/FactorsMultiplesStudio.tsx',
    exportName: 'FactorsMultiplesStudio',
    tabs: ['factors', 'prime', 'multiples'],
  },
  {
    path: '/g4/unit-2/fraction-equivalence',
    grade: 4,
    modulePath: './g4-fraction-equivalence/FractionEquivalenceStudio.tsx',
    exportName: 'FractionEquivalenceStudio',
    tabs: ['equivalent', 'benchmarks', 'compare'],
  },
  {
    path: '/g4/unit-3/fraction-operations',
    grade: 4,
    modulePath: './g4-fraction-operations/FractionOperationsStudio.tsx',
    exportName: 'FractionOperationsStudio',
    tabs: ['add-sub', 'mixed', 'whole-times'],
  },
  {
    path: '/g4/unit-4/place-value-decimals',
    grade: 4,
    modulePath: './g4-place-value-decimals/PlaceValueDecimalsStudio.tsx',
    exportName: 'PlaceValueDecimalsStudio',
    tabs: ['place-value', 'round-whole', 'decimals'],
  },
  {
    path: '/g4/unit-5/comparison-measurement',
    grade: 4,
    modulePath: './g4-comparison-measurement/ComparisonMeasurementStudio.tsx',
    exportName: 'ComparisonMeasurementStudio',
    tabs: ['times-as-many', 'metric', 'customary'],
  },
  {
    path: '/g4/unit-6/multi-digit-ops',
    grade: 4,
    modulePath: './g4-multi-digit-ops/MultiDigitOpsStudio.tsx',
    exportName: 'MultiDigitOpsStudio',
    tabs: ['multiply-1d', 'multiply-2d', 'divide-1d'],
  },
  {
    path: '/g4/unit-7/angles-shapes',
    grade: 4,
    modulePath: './g4-angles-shapes/AnglesShapesStudio.tsx',
    exportName: 'AnglesShapesStudio',
    tabs: ['protractor', 'angle-sums', 'shapes-symmetry'],
  },
];

export const GRADE_5_STUDIO_SPECS: readonly StudioBehavioralSpec[] = [
  {
    path: '/unit-1/volume',
    grade: 5,
    modulePath: './volume/VolumeStudio.tsx',
    exportName: 'VolumeStudio',
    tabs: ['prism', 'composite'],
  },
  {
    path: '/unit-2/fractions-division',
    grade: 5,
    modulePath: './fractions-division/FractionsDivisionStudio.tsx',
    exportName: 'FractionsDivisionStudio',
    tabs: ['fair-share', 'whole-frac'],
  },
  {
    path: '/unit-3/fraction-ops',
    grade: 5,
    modulePath: './fractions-ops/FractionsOpsStudio.tsx',
    exportName: 'FractionsOpsStudio',
    tabs: ['area', 'scaling', 'unit-div'],
  },
  {
    path: '/unit-4/multiply',
    grade: 5,
    modulePath: './whole-multiply/WholeMultiplyStudio.tsx',
    exportName: 'WholeMultiplyStudio',
  },
  {
    path: '/division',
    grade: 5,
    modulePath: './box-division/BoxDivisionStudio.tsx',
    exportName: 'BoxDivisionStudio',
    defaultMode: 'guided',
  },
  {
    path: '/decimals/place-value',
    grade: 5,
    modulePath: './decimals-place-value/DecimalsPlaceValueStudio.tsx',
    exportName: 'DecimalsPlaceValueStudio',
    tabs: ['place-value', 'compare', 'round'],
  },
  {
    path: '/decimals/add-subtract',
    grade: 5,
    modulePath: './decimals-add-sub/DecimalsAddSubStudio.tsx',
    exportName: 'DecimalsAddSubStudio',
  },
  {
    path: '/unit-6/unlike-fractions',
    grade: 5,
    modulePath: './fractions-unlike/FractionsUnlikeStudio.tsx',
    exportName: 'FractionsUnlikeStudio',
  },
  {
    path: '/unit-6/powers-of-10',
    grade: 5,
    modulePath: './powers-of-ten/PowersOfTenStudio.tsx',
    exportName: 'PowersOfTenStudio',
    tabs: ['exponents', 'metric'],
  },
  {
    path: '/decimals/multiply',
    grade: 5,
    modulePath: './decimals-multiply/DecimalsMultiplyStudio.tsx',
    exportName: 'DecimalsMultiplyStudio',
    tabs: ['overlap', 'area'],
  },
  {
    path: '/decimals/divide',
    grade: 5,
    modulePath: './decimals-divide/DecimalsDivideStudio.tsx',
    exportName: 'DecimalsDivideStudio',
    defaultMode: 'guided',
  },
  {
    path: '/unit-7/coordinate-plane',
    grade: 5,
    modulePath: './coordinate-plane/CoordinatePlaneStudio.tsx',
    exportName: 'CoordinatePlaneStudio',
    tabs: ['plot', 'shapes', 'patterns'],
  },
];

export const ALL_48_STUDIO_SPECS: readonly StudioBehavioralSpec[] = [
  ...GRADE_K_STUDIO_SPECS,
  ...GRADE_1_STUDIO_SPECS,
  ...GRADE_2_STUDIO_SPECS,
  ...GRADE_3_STUDIO_SPECS,
  ...GRADE_4_STUDIO_SPECS,
  ...GRADE_5_STUDIO_SPECS,
];

export type GenericEl = ReactElement<{
  id?: string;
  type?: string;
  role?: string;
  value?: string | number;
  disabled?: boolean;
  className?: string;
  'aria-label'?: string;
  'aria-pressed'?: boolean;
  'aria-selected'?: boolean;
  onClick?: (event?: unknown) => unknown;
  onChange?: (event: { target: { value: string } }) => unknown;
  onSubmit?: (event: { preventDefault: () => void }) => unknown;
  children?: ReactNode;
}>;

export type StudioComponent = (props: {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}) => ReactElement;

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

interface InternalSessionState {
  stateSlots: unknown[];
  refSlots: Array<{ current: unknown }>;
  memoSlots: Array<{ deps: readonly unknown[] | undefined; value: unknown }>;
  effectSlots: Array<{
    deps: readonly unknown[] | undefined;
    cleanup: (() => void) | void;
  }>;
  pendingEffects: Array<{
    idx: number;
    fn: () => unknown;
    deps: readonly unknown[] | undefined;
  }>;
  stateIdx: number;
  refIdx: number;
  memoIdx: number;
  effectIdx: number;
  idCounter: number;
  updateParams: ReturnType<typeof vi.fn<(patch: Record<string, string | undefined>) => void>>;
  playSound: ReturnType<typeof vi.fn<(...args: unknown[]) => void>>;
  speakNow: ReturnType<typeof vi.fn<(...args: unknown[]) => void>>;
  setActiveSpeechText: ReturnType<typeof vi.fn<(...args: unknown[]) => void>>;
  speechSpeakSpy: ReturnType<typeof vi.fn<(...args: unknown[]) => void>>;
}

export interface StudioSession {
  render: (params: Record<string, string>) => ReactElement;
  runEffects: () => void;
  unmount: () => void;
  updateParams: ReturnType<typeof vi.fn<(patch: Record<string, string | undefined>) => void>>;
  playSound: ReturnType<typeof vi.fn<(...args: unknown[]) => void>>;
  speakNow: ReturnType<typeof vi.fn<(...args: unknown[]) => void>>;
  setActiveSpeechText: ReturnType<typeof vi.fn<(...args: unknown[]) => void>>;
  speechSpeakSpy: ReturnType<typeof vi.fn<(...args: unknown[]) => void>>;
}

export interface StudioHarnessController {
  mount: (Comp: StudioComponent) => StudioSession;
  teardown: () => void;
}

export async function createStudioHarnessController(
  initialWidth = 1280
): Promise<StudioHarnessController> {
  vi.resetModules();

  let active: InternalSessionState | null = null;
  const fallbackSpeechSpeakSpy = vi.fn<(...args: unknown[]) => void>();

  const stubWindow = {
    innerWidth: initialWidth,
    location: { href: '#/', hash: '#/' },
    setTimeout: vi.fn(() => 1),
    clearTimeout: vi.fn(),
    setInterval: vi.fn(() => 1),
    clearInterval: vi.fn(),
    requestAnimationFrame: vi.fn(() => 1),
    cancelAnimationFrame: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    print: vi.fn(),
    speechSynthesis: {
      speak: (...args: unknown[]) => {
        if (active) active.speechSpeakSpy(...args);
        else fallbackSpeechSpeakSpy(...args);
      },
      cancel: vi.fn(),
      getVoices: vi.fn(() => []),
    },
  };

  vi.stubGlobal('window', stubWindow);
  vi.stubGlobal('document', {
    body: {},
    documentElement: { classList: { toggle: vi.fn(), add: vi.fn(), remove: vi.fn() } },
  });

  vi.doMock('react', async () => {
    const actual = await vi.importActual<typeof import('react')>('react');
    return {
      ...actual,
      useId: () => {
        if (!active) return 'beh-id-0';
        return `beh-id-${active.idCounter++}`;
      },
      useState: (initial: unknown) => {
        if (!active) {
          const val = typeof initial === 'function' ? (initial as () => unknown)() : initial;
          return [val, vi.fn()];
        }
        const s = active;
        const idx = s.stateIdx++;
        if (!(idx in s.stateSlots)) {
          s.stateSlots[idx] =
            typeof initial === 'function' ? (initial as () => unknown)() : initial;
        }
        const setter = (updater: unknown) => {
          s.stateSlots[idx] =
            typeof updater === 'function'
              ? (updater as (prev: unknown) => unknown)(s.stateSlots[idx])
              : updater;
        };
        return [s.stateSlots[idx], setter];
      },
      useRef: <T,>(initialValue: T) => {
        if (!active) return { current: initialValue };
        const s = active;
        const idx = s.refIdx++;
        if (!(idx in s.refSlots)) {
          s.refSlots[idx] = { current: initialValue };
        }
        return s.refSlots[idx] as { current: T };
      },
      useMemo: <T,>(factory: () => T, deps?: readonly unknown[]) => {
        if (!active) return factory();
        const s = active;
        const idx = s.memoIdx++;
        if (!(idx in s.memoSlots) || depsChanged(s.memoSlots[idx].deps, deps)) {
          s.memoSlots[idx] = { deps, value: factory() };
        }
        return s.memoSlots[idx].value as T;
      },
      useCallback: <T,>(fn: T) => fn,
      useEffect: (fn: () => unknown, deps?: readonly unknown[]) => {
        if (!active) return;
        const s = active;
        const idx = s.effectIdx++;
        s.pendingEffects.push({ idx, fn, deps });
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
      playSound: active ? active.playSound : vi.fn(),
      registerKeypadHandler: vi.fn(),
      setActiveSpeechText: active ? active.setActiveSpeechText : vi.fn(),
      speakNow: active ? active.speakNow : vi.fn(),
    }),
  }));

  const mount = (Comp: StudioComponent): StudioSession => {
    const sessionState: InternalSessionState = {
      stateSlots: [],
      refSlots: [],
      memoSlots: [],
      effectSlots: [],
      pendingEffects: [],
      stateIdx: 0,
      refIdx: 0,
      memoIdx: 0,
      effectIdx: 0,
      idCounter: 0,
      updateParams: vi.fn<(patch: Record<string, string | undefined>) => void>(),
      playSound: vi.fn<(...args: unknown[]) => void>(),
      speakNow: vi.fn<(...args: unknown[]) => void>(),
      setActiveSpeechText: vi.fn<(...args: unknown[]) => void>(),
      speechSpeakSpy: vi.fn<(...args: unknown[]) => void>(),
    };

    const runEffects = () => {
      active = sessionState;
      const queued = sessionState.pendingEffects.splice(0, sessionState.pendingEffects.length);
      for (const item of queued) {
        const prev = sessionState.effectSlots[item.idx];
        if (!prev || depsChanged(prev.deps, item.deps)) {
          if (prev && typeof prev.cleanup === 'function') {
            prev.cleanup();
          }
          const cleanup = item.fn();
          sessionState.effectSlots[item.idx] = {
            deps: item.deps,
            cleanup: typeof cleanup === 'function' ? (cleanup as () => void) : undefined,
          };
        }
      }
    };

    const render = (params: Record<string, string>): ReactElement => {
      active = sessionState;
      sessionState.stateIdx = 0;
      sessionState.refIdx = 0;
      sessionState.memoIdx = 0;
      sessionState.effectIdx = 0;
      sessionState.pendingEffects.length = 0;
      return Comp({ params, updateParams: sessionState.updateParams });
    };

    const unmount = () => {
      active = sessionState;
      for (const slot of sessionState.effectSlots) {
        if (slot && typeof slot.cleanup === 'function') {
          slot.cleanup();
        }
      }
      sessionState.effectSlots.length = 0;
      if (active === sessionState) active = null;
    };

    return {
      render,
      runEffects,
      unmount,
      updateParams: sessionState.updateParams,
      playSound: sessionState.playSound,
      speakNow: sessionState.speakNow,
      setActiveSpeechText: sessionState.setActiveSpeechText,
      speechSpeakSpy: sessionState.speechSpeakSpy,
    };
  };

  const teardown = () => {
    active = null;
    vi.doUnmock('react');
    vi.doUnmock('react-dom');
    vi.doUnmock('../context/ClassroomContext.tsx');
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.resetModules();
  };

  return { mount, teardown };
}

function maybeExpandPureSubcomponent(node: ReactElement): ReactNode | null {
  if (typeof node.type !== 'function') return null;
  const name = node.type.name ?? '';
  // Only expand hook-free or useClassroom-only wrappers (never StoryContextCard).
  if (
    name === 'ModeSwitcher' ||
    name === 'SprintScoreboard' ||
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

export function collectByTag(
  node: ReactNode,
  tag: string,
  out: GenericEl[] = []
): GenericEl[] {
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

export function getText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(getText).join('');
  if (!isValidElement(node)) return '';
  const expanded = maybeExpandPureSubcomponent(node);
  if (expanded !== null) return getText(expanded);
  const props = node.props as { children?: ReactNode };
  return props?.children !== undefined ? getText(props.children) : '';
}

export function stripHtmlTags(html: string): string {
  return html
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function findRoleTabs(node: ReactNode): GenericEl[] {
  const findTablist = (cur: ReactNode): GenericEl | undefined => {
    if (Array.isArray(cur)) {
      for (const child of cur) {
        const hit = findTablist(child);
        if (hit) return hit;
      }
      return undefined;
    }
    if (!isValidElement(cur)) return undefined;
    const el = cur as GenericEl;
    if (el.props.role === 'tablist' && el.props['aria-label'] === 'Studio learning modes') {
      return el;
    }
    const expanded = maybeExpandPureSubcomponent(cur);
    if (expanded !== null) return findTablist(expanded);
    if (el.props.children !== undefined) return findTablist(el.props.children);
    return undefined;
  };
  const modeTablist = findTablist(node);
  const scope = modeTablist ? modeTablist.props.children : node;
  return collectByTag(scope, 'button').filter((b) => b.props.role === 'tab');
}

export function findButton(node: ReactNode, pattern: string | RegExp): GenericEl | undefined {
  return collectByTag(node, 'button').find((b) => {
    const label = getText(b).trim();
    return typeof pattern === 'string' ? label.includes(pattern) : pattern.test(label);
  });
}

export function findInputs(node: ReactNode): GenericEl[] {
  return collectByTag(node, 'input');
}

export function findForms(node: ReactNode): GenericEl[] {
  return collectByTag(node, 'form');
}

function findEnclosingForm(node: ReactNode, target: GenericEl): GenericEl | undefined {
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findEnclosingForm(child, target);
      if (found) return found;
    }
    return undefined;
  }
  if (!isValidElement(node)) return undefined;
  const props = node.props as { children?: ReactNode };
  if (node.type === 'form' && props?.children !== undefined) {
    if (collectByTag(props.children, 'button').includes(target)) {
      return node as GenericEl;
    }
  }
  if (props?.children !== undefined) {
    return findEnclosingForm(props.children, target);
  }
  return undefined;
}

export function triggerSubmitOrClick(tree: ReactNode, button: GenericEl): void {
  const preventDefault = vi.fn();
  const stopPropagation = vi.fn();
  if (typeof button.props.onClick === 'function') {
    button.props.onClick({ preventDefault, stopPropagation });
    return;
  }
  if (button.props.type === 'submit') {
    const form = findEnclosingForm(tree, button);
    if (form && typeof form.props.onSubmit === 'function') {
      form.props.onSubmit({ preventDefault });
    }
  }
}

function assertCleanHtml(html: string, context: string): void {
  expect(html.length, `${context}: empty HTML`).toBeGreaterThan(100);
  expect(html, `${context}: must not emit inline style=`).not.toMatch(/\bstyle\s*=\s*["']/i);
  expect(html, `${context}: must not render <input type="number">`).not.toMatch(
    /<input\b[^>]*\btype="number"/i
  );
  const visible = stripHtmlTags(html);
  expect(visible, `${context}: visible text leaked NaN`).not.toMatch(/\bNaN\b/);
  expect(visible, `${context}: visible text leaked undefined`).not.toMatch(/\bundefined\b/);
  expect(visible, `${context}: visible text leaked [object Object]`).not.toContain(
    '[object Object]'
  );
}

function findExploreControl(tree: ReactNode): GenericEl | undefined {
  return collectByTag(tree, 'button').find((b) => {
    if (b.props.disabled) return false;
    if (b.props.role === 'tab') return false;
    const label = getText(b).trim();
    const aria = b.props['aria-label'] ?? '';
    if (!label && !aria) return false;
    if (/Early Reader|Read to Me|Listen|Print|Download PDF|Copy Link/i.test(label)) {
      return false;
    }
    if (/read this aloud|nothing to read/i.test(aria)) {
      return false;
    }
    return typeof b.props.onClick === 'function';
  });
}

function findTextInput(tree: ReactNode): GenericEl | undefined {
  return findInputs(tree).find((inp) => {
    if (inp.props.disabled) return false;
    const type = inp.props.type ?? 'text';
    return (type === 'text' || type === 'search') && typeof inp.props.onChange === 'function';
  });
}

function renderAndFlush(
  session: StudioSession,
  params: Record<string, string>,
  context: string
): { tree: ReactElement; html: string } {
  const tree = session.render(params);
  session.runEffects();
  const html = renderToStaticMarkup(tree);
  assertCleanHtml(html, context);
  return { tree, html };
}

export function verifyStudioBehavioralContract(
  session: StudioSession,
  spec: StudioBehavioralSpec
): void {
  const label = `${spec.exportName} (${spec.path})`;

  try {
    // A. Default mount & zero autoplay speech
    const initial = renderAndFlush(session, {}, `${label} default mount`);
    if (spec.grade >= 3) {
      expect(initial.html, `${label}: root must contain @container`).toContain('@container');
    }
    expect(session.speechSpeakSpy, `${label}: must not autoplay speechSynthesis`).not.toHaveBeenCalled();
    expect(session.speakNow, `${label}: must not autoplay speakNow`).not.toHaveBeenCalled();

    // Ensure 4 ModeSwitcher tabs exist
    const initialTabs = findRoleTabs(initial.tree);
    expect(initialTabs, `${label}: must render 4 ModeSwitcher [role="tab"] buttons`).toHaveLength(4);

    // Switch to/ensure Explore mode and click a real interactive Explore control
    let exploreTree = initial.tree;
    if (spec.defaultMode === 'guided') {
      const sandboxTab = initialTabs[0];
      sandboxTab.props.onClick?.();
      exploreTree = renderAndFlush(session, { mode: 'explore' }, `${label} explore`).tree;
    }
    const exploreBtn = findExploreControl(exploreTree);
    if (exploreBtn) {
      triggerSubmitOrClick(exploreTree, exploreBtn);
      renderAndFlush(session, { mode: 'explore' }, `${label} explore after interaction`);
    }

    // B. K–2 Early Reader parity (spec.grade <= 2; safe for grade === 0)
    if (spec.grade <= 2) {
      let erTree = renderAndFlush(session, { mode: 'guided' }, `${label} K-2 early reader guided`).tree;
      expect(session.speechSpeakSpy, `${label}: K-2 must not autoplay speech`).not.toHaveBeenCalled();
      expect(session.speakNow, `${label}: K-2 must not autoplay speakNow`).not.toHaveBeenCalled();

      const erToggle = findButton(erTree, /Early Reader:/);
      expect(erToggle, `${label}: missing EarlyReaderToggle button`).toBeDefined();
      expect(erToggle!.props['aria-pressed']).toBe(true);
      const erHtmlOn = renderToStaticMarkup(erTree);
      expect(erHtmlOn, `${label}: Early Reader ON must show Read to Me`).toContain('Read to Me');

      erToggle!.props.onClick?.();
      erTree = renderAndFlush(session, { mode: 'guided' }, `${label} K-2 early reader toggled off`).tree;
      const erToggleOff = findButton(erTree, /Early Reader:/);
      expect(erToggleOff!.props['aria-pressed']).toBe(false);
      expect(renderToStaticMarkup(erTree)).toContain('Early Reader: Off');

      erToggleOff!.props.onClick?.();
      erTree = renderAndFlush(session, { mode: 'guided' }, `${label} K-2 early reader toggled on`).tree;
      expect(findButton(erTree, /Early Reader:/)!.props['aria-pressed']).toBe(true);
      expect(session.speechSpeakSpy, `${label}: toggling Early Reader must not autoplay`).not.toHaveBeenCalled();
      expect(session.speakNow, `${label}: toggling Early Reader must not autoplay`).not.toHaveBeenCalled();
    }

    // C. 4-Mode switching to Demo via ModeSwitcher [role="tab"]
    session.updateParams.mockClear();
    const tabsBeforeDemo = findRoleTabs(renderAndFlush(session, { mode: 'explore' }, `${label} pre-demo`).tree);
    tabsBeforeDemo[1].props.onClick?.();
    expect(session.updateParams).toHaveBeenCalledWith(expect.objectContaining({ mode: 'demo' }));
    const demoState = renderAndFlush(session, { mode: 'demo' }, `${label} demo`);
    expect(findRoleTabs(demoState.tree)[1].props['aria-selected']).toBe(true);

    // D. Demo mode stepping + invalid custom loader guard
    let demoTree = demoState.tree;
    const demoNext = findButton(demoTree, /^Next(?:\s+Step)?$/i);
    if (demoNext && !demoNext.props.disabled) {
      triggerSubmitOrClick(demoTree, demoNext);
      demoTree = renderAndFlush(session, { mode: 'demo' }, `${label} demo next step`).tree;
    }
    const demoPrevOrReset =
      findButton(demoTree, /^(?:Previous|Prev|Back|Reset)$/i);
    if (demoPrevOrReset && !demoPrevOrReset.props.disabled) {
      triggerSubmitOrClick(demoTree, demoPrevOrReset);
      demoTree = renderAndFlush(session, { mode: 'demo' }, `${label} demo reset/prev`).tree;
    }
    const demoInput = findTextInput(demoTree);
    const demoLoad = findButton(demoTree, /^Load\b/i);
    if (demoInput && demoLoad && !demoLoad.props.disabled) {
      demoInput.props.onChange?.({ target: { value: 'abc' } });
      demoTree = renderAndFlush(session, { mode: 'demo' }, `${label} demo invalid input`).tree;
      const refreshedLoad = findButton(demoTree, /^Load\b/i);
      if (refreshedLoad && !refreshedLoad.props.disabled) {
        triggerSubmitOrClick(demoTree, refreshedLoad);
        renderAndFlush(session, { mode: 'demo' }, `${label} demo after invalid Load`);
      }
    }

    // E. Guided mode switching + wrong-answer / hint diagnostic path
    session.updateParams.mockClear();
    const tabsBeforeGuided = findRoleTabs(renderAndFlush(session, { mode: 'demo' }, `${label} pre-guided`).tree);
    tabsBeforeGuided[2].props.onClick?.();
    expect(session.updateParams).toHaveBeenCalledWith(expect.objectContaining({ mode: 'guided' }));
    let guidedTree = renderAndFlush(session, { mode: 'guided' }, `${label} guided`).tree;
    expect(findRoleTabs(guidedTree)[2].props['aria-selected']).toBe(true);

    const guidedInput = findTextInput(guidedTree);
    const guidedCheck = findButton(guidedTree, /^Check\b|^Submit\b/i);
    if (guidedInput && guidedCheck && !guidedCheck.props.disabled) {
      guidedInput.props.onChange?.({ target: { value: '99999' } });
      guidedTree = renderAndFlush(session, { mode: 'guided' }, `${label} guided input typed`).tree;
      const refreshedCheck = findButton(guidedTree, /^Check\b|^Submit\b/i);
      if (refreshedCheck && !refreshedCheck.props.disabled) {
        triggerSubmitOrClick(guidedTree, refreshedCheck);
        guidedTree = renderAndFlush(session, { mode: 'guided' }, `${label} guided after check`).tree;
      }
    } else {
      const choiceBtn = findExploreControl(guidedTree);
      if (choiceBtn) {
        triggerSubmitOrClick(guidedTree, choiceBtn);
        guidedTree = renderAndFlush(session, { mode: 'guided' }, `${label} guided after choice`).tree;
      }
    }
    const hintBtn = findButton(guidedTree, /Show Step|Hint/i);
    if (hintBtn && !hintBtn.props.disabled) {
      triggerSubmitOrClick(guidedTree, hintBtn);
      renderAndFlush(session, { mode: 'guided' }, `${label} guided after hint`);
    }

    // F. Sprint mode switching + SprintScoreboard + submission + reset/new
    session.updateParams.mockClear();
    const tabsBeforeSprint = findRoleTabs(
      renderAndFlush(session, { mode: 'guided' }, `${label} pre-sprint`).tree
    );
    tabsBeforeSprint[3].props.onClick?.();
    expect(session.updateParams).toHaveBeenCalledWith(expect.objectContaining({ mode: 'sprint' }));
    const sprintState = renderAndFlush(session, { mode: 'sprint' }, `${label} sprint`);
    expect(findRoleTabs(sprintState.tree)[3].props['aria-selected']).toBe(true);
    expect(sprintState.html, `${label}: Sprint must show Score`).toContain('Score');
    expect(sprintState.html, `${label}: Sprint must show Streak`).toContain('Streak');
    expect(sprintState.html, `${label}: Sprint must show Accuracy`).toContain('Accuracy');
    expect(sprintState.html, `${label}: Sprint must show Solved`).toContain('Solved');

    let sprintTree = sprintState.tree;
    const sprintInput = findTextInput(sprintTree);
    const sprintCheck = findButton(sprintTree, /^Check\b|^Submit\b/i);
    if (sprintInput && sprintCheck && !sprintCheck.props.disabled) {
      sprintInput.props.onChange?.({ target: { value: '1' } });
      sprintTree = renderAndFlush(session, { mode: 'sprint' }, `${label} sprint input typed`).tree;
      const refreshedSprintCheck = findButton(sprintTree, /^Check\b|^Submit\b/i);
      if (refreshedSprintCheck && !refreshedSprintCheck.props.disabled) {
        triggerSubmitOrClick(sprintTree, refreshedSprintCheck);
        sprintTree = renderAndFlush(session, { mode: 'sprint' }, `${label} sprint after submit`).tree;
      }
    } else {
      const sprintChoice = findExploreControl(sprintTree);
      if (sprintChoice && !/Reset Stats/i.test(getText(sprintChoice))) {
        triggerSubmitOrClick(sprintTree, sprintChoice);
        sprintTree = renderAndFlush(session, { mode: 'sprint' }, `${label} sprint after choice`).tree;
      }
    }
    const resetOrNew = findButton(sprintTree, /Reset Stats|New Problem|Skip|^Next$/i);
    if (resetOrNew && !resetOrNew.props.disabled) {
      triggerSubmitOrClick(sprintTree, resetOrNew);
      renderAndFlush(session, { mode: 'sprint' }, `${label} sprint after reset/new`);
    }

    // G. Secondary ?tab=... views across Explore & Demo
    for (const tab of spec.tabs ?? []) {
      renderAndFlush(session, { mode: 'explore', tab }, `${label} tab=${tab} explore`);
      renderAndFlush(session, { mode: 'demo', tab }, `${label} tab=${tab} demo`);
    }
  } finally {
    // H. Unmount cleanup (verifies zero errors on effect teardown)
    session.unmount();
  }
}
