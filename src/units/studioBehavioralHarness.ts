/// <reference types="vite/client" />
import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, vi } from 'vitest';
import {
  DEFAULT_MATH_STUDIO_CAPABILITIES,
  getAppModule,
  type AppCapabilities,
  type AppDomain,
} from '../data/appRegistry.ts';
import type { GradeId } from '../data/curriculum.ts';
import { STUDIO_ROUTE_LIST } from '../data/studioRoutes.ts';
import studioRoutesRaw from '../data/studioRoutes.ts?raw';

export interface StudioBehavioralSpec {
  path: string;
  grade: GradeId;
  hasExplicitGrade?: boolean;
  domain: AppDomain;
  capabilities: AppCapabilities;
  modulePath: string;
  exportName: string;
  defaultMode?: 'explore' | 'guided';
  tabs?: readonly string[];
}

const allUnitStudioSources = import.meta.glob<string>('./**/*Studio.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
});

function stripCommentsPreservingStrings(src: string): string {
  let out = '';
  let i = 0;
  const n = src.length;
  while (i < n) {
    const ch = src[i];
    if (ch === "'" || ch === '"' || ch === '`') {
      const quote = ch;
      out += ch;
      i++;
      while (i < n) {
        const c = src[i];
        out += c;
        if (c === '\\' && i + 1 < n) {
          i++;
          out += src[i];
          i++;
          continue;
        }
        i++;
        if (c === quote) break;
      }
      continue;
    }
    if (ch === '/' && i + 1 < n && src[i + 1] === '/') {
      i += 2;
      while (i < n && src[i] !== '\n' && src[i] !== '\r') i++;
      continue;
    }
    if (ch === '/' && i + 1 < n && src[i + 1] === '*') {
      i += 2;
      while (i + 1 < n && !(src[i] === '*' && src[i + 1] === '/')) i++;
      i += 2;
      out += ' ';
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

function extractBalancedBlock(
  src: string,
  openIndex: number,
  openChar: string,
  closeChar: string
): string | null {
  if (openIndex < 0 || src[openIndex] !== openChar) return null;
  let depth = 0;
  let i = openIndex;
  const n = src.length;
  while (i < n) {
    const ch = src[i];
    if (ch === "'" || ch === '"' || ch === '`') {
      const quote = ch;
      i++;
      while (i < n) {
        const c = src[i];
        if (c === '\\' && i + 1 < n) {
          i += 2;
          continue;
        }
        i++;
        if (c === quote) break;
      }
      continue;
    }
    if (ch === '/' && i + 1 < n && src[i + 1] === '/') {
      i += 2;
      while (i < n && src[i] !== '\n' && src[i] !== '\r') i++;
      continue;
    }
    if (ch === '/' && i + 1 < n && src[i + 1] === '*') {
      i += 2;
      while (i + 1 < n && !(src[i] === '*' && src[i + 1] === '/')) i++;
      i += 2;
      continue;
    }
    if (ch === openChar) depth++;
    else if (ch === closeChar) {
      depth--;
      if (depth === 0) {
        return src.slice(openIndex, i + 1);
      }
    }
    i++;
  }
  return null;
}

function extractDefaultModeFromSource(src: string): 'explore' | 'guided' {
  const cleaned = stripCommentsPreservingStrings(src);
  const callMatch = /\buseStudioShell\s*(?:<[^>]*>)?\s*\(/.exec(cleaned);
  if (!callMatch) return 'explore';
  const openParenIdx = callMatch.index + callMatch[0].length - 1;
  const callBlock = extractBalancedBlock(cleaned, openParenIdx, '(', ')');
  if (!callBlock) return 'explore';
  const dmMatch = /\bdefaultMode\s*:\s*(['"])(explore|guided)\1/.exec(callBlock);
  return dmMatch?.[2] === 'guided' ? 'guided' : 'explore';
}

function extractParseTabTabs(src: string): string[] | undefined {
  const cleaned = stripCommentsPreservingStrings(src);
  const declMatch = /(?:^|[\r\n;])\s*(?:export\s+)?(?:function\s+parseTab\b|const\s+parseTab\s*=)/.exec(
    cleaned
  );
  if (!declMatch) return undefined;

  let cursor = declMatch.index + declMatch[0].length;
  // Advance past optional parameter list & return type to the function body `{` or `=>`
  while (cursor < cleaned.length) {
    const ch = cleaned[cursor];
    if (ch === '(') {
      const paren = extractBalancedBlock(cleaned, cursor, '(', ')');
      if (!paren) return undefined;
      cursor += paren.length;
      continue;
    }
    if (ch === '=' && cleaned[cursor + 1] === '>') {
      cursor += 2;
      while (cursor < cleaned.length && /\s/.test(cleaned[cursor])) cursor++;
      break;
    }
    if (ch === '{') break;
    cursor++;
  }

  let body: string | null = null;
  if (cleaned[cursor] === '{') {
    body = extractBalancedBlock(cleaned, cursor, '{', '}');
  } else {
    // Expression-bodied arrow function
    const endMatch = /[;\r\n]/.exec(cleaned.slice(cursor));
    body = endMatch ? cleaned.slice(cursor, cursor + endMatch.index) : cleaned.slice(cursor);
  }
  if (!body) return undefined;

  // Strip typeof type-guard comparisons so 'string' / 'undefined' are never misread as tab IDs
  const withoutTypeGuards = body
    .replace(
      /\btypeof\s+[\w$.]+\s*(?:===?|!==?)\s*(['"])(?:string|undefined|number|boolean|object|function|symbol|bigint)\1/g,
      ' '
    )
    .replace(
      /(['"])(?:string|undefined|number|boolean|object|function|symbol|bigint)\1\s*(?:===?|!==?)\s*typeof\s+[\w$.]+/g,
      ' '
    );

  const tabs: string[] = [];
  const seen = new Set<string>();
  const literalRe = /'([^'\\]+)'|"([^"\\]+)"/g;
  let m: RegExpExecArray | null;
  while ((m = literalRe.exec(withoutTypeGuards)) !== null) {
    const value = m[1] ?? m[2];
    if (value && value !== 'undefined' && !seen.has(value)) {
      seen.add(value);
      tabs.push(value);
    }
  }

  return tabs.length > 0 ? tabs : undefined;
}

function parseLazyImport(
  expr: string
): { modulePath: string; exportName: string } | null {
  const match =
    /retryableLazy\s*\(\s*\(\s*\)\s*=>\s*import\s*\(\s*(['"])([^'"]+)\1\s*\)\s*\.then\s*\(\s*\(?\s*(\w+)\s*\)?\s*=>\s*\(\s*\{\s*default\s*:\s*\3\.(\w+)\s*,?\s*\}\s*\)\s*\)\s*\)/.exec(
      expr
    );
  if (!match) return null;
  const rawImportPath = match[2];
  const exportName = match[4];
  const modulePath = rawImportPath.replace(/^\.\.\/units\//, './');
  return { modulePath, exportName };
}

function parseRouteArrayBlock(
  listBlock: string,
  lazyBindings: ReadonlyMap<string, { modulePath: string; exportName: string }>,
  parsedRouteMap: Map<string, { modulePath: string; exportName: string }>
): void {
  let idx = 1;
  while (idx < listBlock.length - 1) {
    if (listBlock[idx] === '{') {
      const objText = extractBalancedBlock(listBlock, idx, '{', '}');
      if (!objText) break;
      idx += objText.length;

      const pathMatch = /\bpath\s*:\s*(['"])([^'"]+)\1/.exec(objText);
      const compAnchor = /\bcomponent\s*:\s*/.exec(objText);
      if (pathMatch && compAnchor) {
        const routePath = pathMatch[2];
        const compExpr = objText
          .slice(compAnchor.index + compAnchor[0].length, -1)
          .replace(/,\s*$/, '')
          .trim();
        const resolved = lazyBindings.get(compExpr) ?? parseLazyImport(compExpr);
        if (resolved) {
          parsedRouteMap.set(routePath, resolved);
        }
      }
      continue;
    }
    idx++;
  }
}

function buildDynamicStudioSpecs(): readonly StudioBehavioralSpec[] {
  const cleanedRoutes = stripCommentsPreservingStrings(studioRoutesRaw);
  const lazyBindings = new Map<string, { modulePath: string; exportName: string }>();
  const constLazyAnchorRe = /\bconst\s+(\w+)\s*=\s*retryableLazy\s*\(/g;
  let bindingMatch: RegExpExecArray | null;
  while ((bindingMatch = constLazyAnchorRe.exec(cleanedRoutes)) !== null) {
    const openParenIdx = bindingMatch.index + bindingMatch[0].length - 1;
    const callArgs = extractBalancedBlock(cleanedRoutes, openParenIdx, '(', ')');
    if (!callArgs) continue;
    const parsed = parseLazyImport(`retryableLazy${callArgs}`);
    if (parsed) {
      lazyBindings.set(bindingMatch[1], parsed);
    }
  }

  const listAnchor = /\bexport\s+const\s+STUDIO_ROUTE_LIST\b[^=]*=\s*\[/.exec(cleanedRoutes);
  if (!listAnchor) {
    throw new Error('Could not locate STUDIO_ROUTE_LIST in src/data/studioRoutes.ts');
  }
  const listStartIdx = listAnchor.index + listAnchor[0].length - 1;
  const listBlock = extractBalancedBlock(cleanedRoutes, listStartIdx, '[', ']');
  if (!listBlock) {
    throw new Error('Could not extract STUDIO_ROUTE_LIST array literal from src/data/studioRoutes.ts');
  }

  const parsedRouteMap = new Map<string, { modulePath: string; exportName: string }>();
  parseRouteArrayBlock(listBlock, lazyBindings, parsedRouteMap);

  const extraAnchor = /\bexport\s+const\s+EXTRA_STUDIO_ROUTES\b[^=]*=\s*\[/.exec(cleanedRoutes);
  if (extraAnchor) {
    const extraStartIdx = extraAnchor.index + extraAnchor[0].length - 1;
    const extraBlock = extractBalancedBlock(cleanedRoutes, extraStartIdx, '[', ']');
    if (extraBlock) {
      parseRouteArrayBlock(extraBlock, lazyBindings, parsedRouteMap);
    }
  }

  const specs: StudioBehavioralSpec[] = [];
  for (const route of STUDIO_ROUTE_LIST) {
    const appMod = getAppModule(route.path);
    const domain: AppDomain = route.domain ?? appMod?.domain ?? 'math';
    const capabilities: AppCapabilities =
      route.capabilities ??
      appMod?.capabilities ??
      (route.grade !== undefined
        ? DEFAULT_MATH_STUDIO_CAPABILITIES(route.grade)
        : {
            has4Modes: true,
            hasWorksheet: false,
            hasPrintLayout: false,
            hasReadAloud: true,
            hasBilingualGlossary: false,
          });
    if (!capabilities.has4Modes) continue;

    const resolved = parsedRouteMap.get(route.path);
    if (!resolved) {
      throw new Error(
        `studioBehavioralHarness: could not resolve studio module for STUDIO_ROUTE_LIST entry "${route.path}"`
      );
    }
    const source = allUnitStudioSources[resolved.modulePath];
    if (!source) {
      throw new Error(
        `studioBehavioralHarness: missing studio source "${resolved.modulePath}" for route "${route.path}"`
      );
    }

    const defaultMode = extractDefaultModeFromSource(source);
    const tabs = extractParseTabTabs(source);
    const hasExplicitGrade = route.grade !== undefined;
    const effectiveGrade: GradeId =
      route.grade !== undefined
        ? route.grade
        : capabilities.hasContainerQueryLayout
          ? 3
          : 0;

    specs.push({
      path: route.path,
      grade: effectiveGrade,
      hasExplicitGrade,
      domain,
      capabilities,
      modulePath: resolved.modulePath,
      exportName: resolved.exportName,
      ...(defaultMode === 'guided' ? { defaultMode } : {}),
      ...(tabs ? { tabs } : {}),
    });
  }

  return specs;
}

export const ALL_STUDIO_SPECS: readonly StudioBehavioralSpec[] = buildDynamicStudioSpecs();

export const ALL_48_STUDIO_SPECS: readonly StudioBehavioralSpec[] = ALL_STUDIO_SPECS;

export function getStudioSpecsForGrade(grade: GradeId): readonly StudioBehavioralSpec[] {
  return ALL_STUDIO_SPECS.filter(
    (spec) => spec.hasExplicitGrade !== false && spec.grade === grade
  );
}

export function getStudioSpecsForExtraGrades(): readonly StudioBehavioralSpec[] {
  return ALL_STUDIO_SPECS.filter(
    (spec) => spec.hasExplicitGrade !== false && spec.grade > 5
  );
}

export const GRADE_K_STUDIO_SPECS: readonly StudioBehavioralSpec[] = getStudioSpecsForGrade(0);
export const GRADE_1_STUDIO_SPECS: readonly StudioBehavioralSpec[] = getStudioSpecsForGrade(1);
export const GRADE_2_STUDIO_SPECS: readonly StudioBehavioralSpec[] = getStudioSpecsForGrade(2);
export const GRADE_3_STUDIO_SPECS: readonly StudioBehavioralSpec[] = getStudioSpecsForGrade(3);
export const GRADE_4_STUDIO_SPECS: readonly StudioBehavioralSpec[] = getStudioSpecsForGrade(4);
export const GRADE_5_STUDIO_SPECS: readonly StudioBehavioralSpec[] = getStudioSpecsForGrade(5);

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
    name === 'BoxAreaBoard' ||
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

export function assertCleanHtml(html: string, context: string): void {
  expect(html.length, `${context}: empty HTML`).toBeGreaterThan(100);
  expect(html, `${context}: must not emit inline style=`).not.toMatch(/\bstyle\s*=\s*["']/i);
  expect(html, `${context}: must not render <input type="number">`).not.toMatch(
    /<input\b[^>]*\btype="number"/i
  );
  const visible = stripHtmlTags(html);
  expect(visible, `${context}: visible text leaked NaN`).not.toMatch(/\bNaN\b/);
  expect(visible, `${context}: visible text leaked Infinity`).not.toMatch(/\bInfinity\b/);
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

export function findTextInputs(tree: ReactNode): GenericEl[] {
  return findInputs(tree).filter((inp) => {
    if (inp.props.disabled) return false;
    const type = inp.props.type ?? 'text';
    return (type === 'text' || type === 'search') && typeof inp.props.onChange === 'function';
  });
}

export function findAllButtons(tree: ReactNode, pattern?: string | RegExp): GenericEl[] {
  const buttons = collectByTag(tree, 'button');
  if (!pattern) return buttons;
  return buttons.filter((b) => {
    const label = getText(b).trim();
    return typeof pattern === 'string' ? label.includes(pattern) : pattern.test(label);
  });
}

export function assertExactSortedSetEquality(
  actual: readonly string[],
  expected: readonly string[],
  context: string
): void {
  const actualSet = new Set(actual);
  const expectedSet = new Set(expected);
  const missing = expected.filter((item) => !actualSet.has(item)).sort();
  const extra = actual.filter((item) => !expectedSet.has(item)).sort();
  expect(
    [...actual].sort(),
    `${context} mismatch — missing: [${missing.join(', ')}], extra: [${extra.join(', ')}]`
  ).toEqual([...expected].sort());
}

function findTextInput(tree: ReactNode): GenericEl | undefined {
  return findTextInputs(tree)[0];
}

export function renderAndFlush(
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
    if (spec.capabilities.hasContainerQueryLayout) {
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

    // B. K–2 Early Reader parity (capabilities.hasEarlyReader; safe for grade === 0)
    if (
      spec.capabilities.hasEarlyReader &&
      (spec.hasExplicitGrade === false || (spec.grade !== undefined && spec.grade <= 2))
    ) {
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
