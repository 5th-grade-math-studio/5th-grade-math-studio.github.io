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
  placeholder?: string;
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

export interface CustomDemoInputAction {
  ariaPattern?: string | RegExp;
  index?: number;
  value: string;
}

export interface CustomDemoSelectAction {
  ariaPattern?: string | RegExp;
  index?: number;
  value: string;
}

export interface CustomDemoTrickyCase {
  label: string;
  tab?: string;
  initialParams?: Record<string, string>;
  loadInExplore?: boolean;
  clickBeforeLoad?: readonly (string | RegExp)[];
  inputs?: readonly CustomDemoInputAction[];
  selects?: readonly CustomDemoSelectAction[];
  loadButtonPattern?: string | RegExp | null;
  expectedSnippets: readonly string[];
  minSteps?: number;
}

export interface CustomDemoStepThroughResult {
  routePath: string;
  label: string;
  stepsVisited: number;
  finalHtml: string;
  finalNarration: string;
}

export const CUSTOM_DEMO_TRICKY_CASES: Readonly<Record<string, CustomDemoTrickyCase>> = {
  // Kindergarten (7 studios)
  '/gk/unit-1/counting-10': {
    label: 'Kindergarten full ten-frame count 10',
    inputs: [{ index: 0, value: '10' }],
    expectedSnippets: ['10'],
    minSteps: 1,
  },
  '/gk/unit-2/compare-numbers': {
    label: 'Kindergarten max spread 10 vs 1',
    inputs: [
      { index: 0, value: '10' },
      { index: 1, value: '1' },
    ],
    expectedSnippets: ['10', '1'],
    minSteps: 1,
  },
  '/gk/unit-3/flat-shapes': {
    label: 'Kindergarten hexagon corners and sides',
    clickBeforeLoad: [/Hexagon/i],
    loadButtonPattern: null,
    expectedSnippets: ['Hexagon', '6'],
    minSteps: 1,
  },
  '/gk/unit-4/add-sub-stories': {
    label: 'Kindergarten take-away to zero 7 - 7',
    clickBeforeLoad: [/Take Away|Subtract/i],
    inputs: [
      { index: 0, value: '7' },
      { index: 1, value: '7' },
    ],
    expectedSnippets: ['7', '0'],
    minSteps: 1,
  },
  '/gk/unit-5/make-10': {
    label: 'Kindergarten make 10 with 0 + 10 bond',
    inputs: [{ index: 0, value: '0' }],
    expectedSnippets: ['10', '0'],
    minSteps: 1,
  },
  '/gk/unit-6/teen-numbers': {
    label: 'Kindergarten compose 19 (10 + 9)',
    inputs: [{ index: 0, value: '9' }],
    expectedSnippets: ['19', '9'],
    minSteps: 1,
  },
  '/gk/unit-7/solid-shapes-measure': {
    label: 'Kindergarten compare length 9 vs 2 cubes',
    tab: 'compare-sort',
    inputs: [
      { index: 0, value: '9' },
      { index: 1, value: '2' },
    ],
    expectedSnippets: ['9', '2', '7'],
    minSteps: 1,
  },

  // Grade 1 (7 studios)
  '/g1/unit-1/add-sub-data': {
    label: 'Grade 1 add with zero 10 + 0',
    inputs: [
      { index: 0, value: '10' },
      { index: 1, value: '0' },
    ],
    expectedSnippets: ['10', '0'],
    minSteps: 1,
  },
  '/g1/unit-2/story-problems': {
    label: 'Grade 1 story bond 17 = 9 + 8',
    inputs: [
      { index: 0, value: '17' },
      { index: 1, value: '9' },
    ],
    expectedSnippets: ['17', '9', '8'],
    minSteps: 1,
  },
  '/g1/unit-3/within-20': {
    label: 'Grade 1 make-ten bridge 9 + 8 = 17',
    inputs: [
      { index: 0, value: '9' },
      { index: 1, value: '8' },
    ],
    expectedSnippets: ['9', '8', '17'],
    minSteps: 1,
  },
  '/g1/unit-4/numbers-to-99': {
    label: 'Grade 1 tens and ones 99',
    tab: 'tens-ones',
    inputs: [{ ariaPattern: /Custom number 0 to 99/i, value: '99' }],
    expectedSnippets: ['99', '9'],
    minSteps: 1,
  },
  '/g1/unit-5/adding-within-100': {
    label: 'Grade 1 adding 47 + 38 across ten',
    tab: 'make-new-ten',
    inputs: [
      { index: 0, value: '47' },
      { index: 1, value: '38' },
    ],
    expectedSnippets: ['47', '38', '85'],
    minSteps: 1,
  },
  '/g1/unit-6/length-measurement': {
    label: 'Grade 1 unit-cube length 12 cubes',
    tab: 'unit-cubes',
    inputs: [{ index: 0, value: '12' }],
    expectedSnippets: ['12'],
    minSteps: 1,
  },
  '/g1/unit-7/geometry-time': {
    label: 'Grade 1 half-hour clock 12:30',
    tab: 'telling-time',
    inputs: [{ ariaPattern: /Custom clock time/i, value: '12:30' }],
    loadButtonPattern: /^Load Clock$/i,
    expectedSnippets: ['12:30'],
    minSteps: 1,
  },

  // Grade 2 (7 studios)
  '/g2/unit-1/add-sub-data': {
    label: 'Grade 2 within-20 tricky 19 - 7',
    clickBeforeLoad: [/Subtract|Take Away/i],
    inputs: [
      { index: 0, value: '19' },
      { index: 1, value: '7' },
    ],
    expectedSnippets: ['19', '7', '12'],
    minSteps: 1,
  },
  '/g2/unit-2/add-sub-100': {
    label: 'Grade 2 regroup 84 - 59',
    clickBeforeLoad: [/Subtract/i],
    inputs: [
      { index: 0, value: '84' },
      { index: 1, value: '59' },
    ],
    expectedSnippets: ['84', '59', '25'],
    minSteps: 1,
  },
  '/g2/unit-3/measuring-length': {
    label: 'Grade 2 broken ruler starting at 3 length 7',
    inputs: [
      { index: 0, value: '3' },
      { index: 1, value: '7' },
    ],
    expectedSnippets: ['3', '7', '10'],
    minSteps: 1,
  },
  '/g2/unit-4/number-line-ops': {
    label: 'Grade 2 number line jump 94 - 38',
    tab: 'sub-jumps',
    inputs: [
      { index: 0, value: '94' },
      { index: 1, value: '38' },
    ],
    expectedSnippets: ['94', '30', '8', '56'],
    minSteps: 1,
  },
  '/g2/unit-5/numbers-to-1000': {
    label: 'Grade 2 3-digit zero placeholder 904',
    loadInExplore: true,
    inputs: [{ index: 0, value: '904' }],
    expectedSnippets: ['904'],
    minSteps: 1,
  },
  '/g2/unit-6/geometry-time-money': {
    label: 'Grade 2 5-minute clock 10:35',
    loadInExplore: true,
    inputs: [{ index: 0, value: '10:35' }],
    loadButtonPattern: /^Set Clock$/i,
    expectedSnippets: ['10:35'],
    minSteps: 1,
  },
  '/g2/unit-7/add-sub-1000-arrays': {
    label: 'Grade 2 subtract across zeros 400 - 167',
    loadInExplore: true,
    clickBeforeLoad: [/^Subtract\s*\(−\)$/i],
    inputs: [
      { ariaPattern: /First 3-digit number/i, value: '400' },
      { ariaPattern: /Second 3-digit number/i, value: '167' },
    ],
    loadButtonPattern: /^Update Model$/i,
    expectedSnippets: ['400', '167', '233'],
    minSteps: 1,
  },

  // Grade 3 (8 studios)
  '/g3/unit-1/equal-groups': {
    label: 'Grade 3 equal groups 9 x 8 = 72',
    inputs: [
      { ariaPattern: /Custom groups/i, value: '9' },
      { ariaPattern: /Custom size/i, value: '8' },
    ],
    expectedSnippets: ['9', '8', '72'],
    minSteps: 1,
  },
  '/g3/unit-1/scaled-graphs': {
    label: 'Grade 3 custom scaled picture graph',
    inputs: [
      { index: 0, value: '7' },
      { index: 1, value: '3' },
    ],
    loadButtonPattern: /^Load Custom Graph$/i,
    expectedSnippets: ['7', '3'],
    minSteps: 1,
  },
  '/g3/unit-2/area-multiplication': {
    label: 'Grade 3 distributive split 7 x 9 = 7 x (5 + 4)',
    tab: 'distributive',
    inputs: [
      { index: 0, value: '7' },
      { index: 1, value: '9' },
      { index: 2, value: '5' },
    ],
    expectedSnippets: ['7', '9', '63'],
    minSteps: 1,
  },
  '/g3/unit-3/add-sub-1000': {
    label: 'Grade 3 subtraction across zeros 400 - 167',
    tab: 'subtraction',
    inputs: [
      { index: 0, value: '400' },
      { index: 1, value: '167' },
    ],
    expectedSnippets: ['400', '167', '233'],
    minSteps: 1,
  },
  '/g3/unit-4/multiplication-division': {
    label: 'Grade 3 unknown factor 56 / 8 = 7',
    tab: 'unknown-factor',
    inputs: [
      { ariaPattern: /Custom Factor A/i, value: '8' },
      { ariaPattern: /Custom Factor B/i, value: '7' },
    ],
    expectedSnippets: ['8', '7', '56'],
    minSteps: 1,
  },
  '/g3/unit-5/fractions-number-line': {
    label: 'Grade 3 fraction greater than 1: 7/4',
    inputs: [
      { index: 0, value: '7' },
      { index: 1, value: '4' },
    ],
    expectedSnippets: ['7', '4'],
    minSteps: 1,
  },
  '/g3/unit-6/measurement-time': {
    label: 'Grade 3 elapsed time crossing hour 11:45 + 35 min',
    inputs: [
      { index: 0, value: '11' },
      { index: 1, value: '45' },
      { index: 2, value: '35' },
    ],
    expectedSnippets: ['11:45', '35', '12:20'],
    minSteps: 1,
  },
  '/g3/unit-7/shapes-perimeter': {
    label: 'Grade 3 perimeter irregular pentagon 6, 9, 4, 8, 5',
    tab: 'perimeter',
    inputs: [{ index: 0, value: '6, 9, 4, 8, 5' }],
    loadButtonPattern: /^Load Polygon$/i,
    expectedSnippets: ['32'],
    minSteps: 1,
  },

  // Grade 4 (7 studios)
  '/g4/unit-1/factors-multiples': {
    label: 'Grade 4 prime/composite factors of 36',
    inputs: [{ index: 0, value: '36' }],
    expectedSnippets: ['36', '6'],
    minSteps: 1,
  },
  '/g4/unit-2/fraction-equivalence': {
    label: 'Grade 4 equivalent fraction 3/4 x 3/3 = 9/12',
    inputs: [
      { index: 0, value: '3' },
      { index: 1, value: '4' },
      { index: 2, value: '3' },
    ],
    expectedSnippets: ['3', '4', '9', '12'],
    minSteps: 1,
  },
  '/g4/unit-3/fraction-operations': {
    label: 'Grade 4 like-denominator addition past 1 whole',
    selects: [{ ariaPattern: /Select denominator/i, value: '8' }],
    clickBeforeLoad: [/Increase first numerator/i, /Increase second numerator/i],
    loadButtonPattern: null,
    expectedSnippets: ['8'],
    minSteps: 1,
  },
  '/g4/unit-4/place-value-decimals': {
    label: 'Grade 4 10x place value 40500',
    inputs: [{ index: 0, value: '40500' }],
    expectedSnippets: ['40,500'],
    minSteps: 1,
  },
  '/g4/unit-5/comparison-measurement': {
    label: 'Grade 4 multiplicative comparison 7 times 9 = 63',
    inputs: [
      { index: 0, value: '7' },
      { index: 1, value: '9' },
    ],
    expectedSnippets: ['7', '9', '63'],
    minSteps: 1,
  },
  '/g4/unit-6/multi-digit-ops': {
    label: 'Grade 4 4-digit x 1-digit with zero 2048 x 6',
    inputs: [
      { index: 0, value: '2048' },
      { index: 1, value: '6' },
    ],
    expectedSnippets: ['2048', '6', '12,288'],
    minSteps: 1,
  },
  '/g4/unit-7/angles-shapes': {
    label: 'Grade 4 wide obtuse angle 179 degrees',
    inputs: [{ ariaPattern: /Custom angle degrees/i, value: '179' }],
    loadButtonPattern: null,
    expectedSnippets: ['179'],
    minSteps: 1,
  },

  // Grade 5 (12 studios)
  '/unit-1/volume': {
    label: 'Grade 5 prism 8 x 5 x 4 = 160 cubic units',
    loadInExplore: true,
    inputs: [
      { ariaPattern: /Custom Length/i, value: '8' },
      { ariaPattern: /Custom Width/i, value: '5' },
      { ariaPattern: /Custom Height/i, value: '4' },
    ],
    expectedSnippets: ['8', '5', '4', '160'],
    minSteps: 1,
  },
  '/unit-2/fractions-division': {
    label: 'Grade 5 fair share 5 / 8 = 5/8',
    inputs: [
      { index: 0, value: '5' },
      { index: 1, value: '8' },
    ],
    expectedSnippets: ['5', '8'],
    minSteps: 1,
  },
  '/unit-3/fraction-ops': {
    label: 'Grade 5 fraction area 3/4 x 2/5',
    inputs: [
      { index: 0, value: '3' },
      { index: 1, value: '4' },
      { index: 2, value: '2' },
      { index: 3, value: '5' },
    ],
    expectedSnippets: ['3', '4', '2', '5'],
    minSteps: 1,
  },
  '/unit-4/multiply': {
    label: 'Grade 5 multi-digit with zero 308 x 45 = 13860',
    inputs: [
      { index: 0, value: '308' },
      { index: 1, value: '45' },
    ],
    expectedSnippets: ['308', '45', '13,860'],
    minSteps: 1,
  },
  '/division': {
    label: 'Grade 5 box division 904 / 12 = 75 R 4',
    inputs: [
      { index: 0, value: '904' },
      { index: 1, value: '12' },
    ],
    expectedSnippets: ['904', '12', '75'],
    minSteps: 1,
  },
  '/decimals/place-value': {
    label: 'Grade 5 thousandths shift 0.005 x 100 = 0.5',
    inputs: [{ index: 0, value: '0.005' }],
    selects: [{ index: 0, value: '2' }],
    expectedSnippets: ['0.005', '0.5'],
    minSteps: 1,
  },
  '/decimals/add-subtract': {
    label: 'Grade 5 decimal annex zero subtraction 5.2 - 1.875',
    clickBeforeLoad: [/Sub/i],
    inputs: [
      { index: 0, value: '5.2' },
      { index: 1, value: '1.875' },
    ],
    expectedSnippets: ['5.2', '1.875', '3.325'],
    minSteps: 1,
  },
  '/unit-6/unlike-fractions': {
    label: 'Grade 5 unlike fractions 1/2 + 1/3 = 5/6',
    inputs: [
      { index: 0, value: '0' },
      { index: 1, value: '1' },
      { index: 2, value: '2' },
      { index: 3, value: '0' },
      { index: 4, value: '1' },
      { index: 5, value: '3' },
    ],
    loadButtonPattern: /^Load Problem$/i,
    expectedSnippets: ['1/2', '1/3', '5/6'],
    minSteps: 1,
  },
  '/unit-6/powers-of-10': {
    label: 'Grade 5 thousandths power shift 0.005 x 10^2 = 0.5',
    clickBeforeLoad: [/× Multiply/i, /10²/],
    inputs: [{ ariaPattern: /Decimal value/i, value: '0.005' }],
    loadButtonPattern: /^Show$/i,
    expectedSnippets: ['0.005', '0.5'],
    minSteps: 1,
  },
  '/decimals/multiply': {
    label: 'Grade 5 decimal area multiply 2.4 x 1.3 = 3.12',
    tab: 'area',
    clickBeforeLoad: [/2\.4 × 1\.3/i],
    loadButtonPattern: null,
    expectedSnippets: ['2.4', '1.3', '3.12'],
    minSteps: 1,
  },
  '/decimals/divide': {
    label: 'Grade 5 decimal division 6.4 / 0.8 = 8',
    inputs: [
      { index: 0, value: '6.4' },
      { index: 1, value: '0.8' },
    ],
    expectedSnippets: ['6.4', '0.8', '8'],
    minSteps: 1,
  },
  '/unit-7/coordinate-plane': {
    label: 'Grade 5 coordinate plane tricky point (9, 2)',
    initialParams: { x: '9', y: '2' },
    loadButtonPattern: null,
    expectedSnippets: ['(9, 2)'],
    minSteps: 1,
  },
};

function findTargetInput(tree: ReactNode, action: CustomDemoInputAction): GenericEl | undefined {
  const all = findInputs(tree).filter((inp) => !inp.props.disabled && typeof inp.props.onChange === 'function');
  if (action.ariaPattern !== undefined) {
    const pattern = action.ariaPattern;
    return all.find((inp) => {
      const label = `${inp.props['aria-label'] ?? ''} ${inp.props.placeholder ?? ''}`.trim();
      return typeof pattern === 'string' ? label.includes(pattern) : pattern.test(label);
    });
  }
  const textOnly = all.filter((inp) => {
    const t = inp.props.type ?? 'text';
    return t === 'text' || t === 'search';
  });
  const pool = textOnly.length > 0 ? textOnly : all;
  return pool[action.index ?? 0];
}

function findTargetSelect(tree: ReactNode, action: CustomDemoSelectAction): GenericEl | undefined {
  const all = collectByTag(tree, 'select').filter(
    (sel) => !sel.props.disabled && typeof sel.props.onChange === 'function'
  );
  if (action.ariaPattern !== undefined) {
    const pattern = action.ariaPattern;
    return all.find((sel) => {
      const label = sel.props['aria-label'] ?? '';
      return typeof pattern === 'string' ? label.includes(pattern) : pattern.test(label);
    });
  }
  return all[action.index ?? 0];
}

function findButtonByAriaOrLabel(node: ReactNode, pattern: string | RegExp): GenericEl | undefined {
  return collectByTag(node, 'button').find((b) => {
    if (b.props.disabled) return false;
    const text = `${getText(b).trim()} ${b.props['aria-label'] ?? ''}`.trim();
    return typeof pattern === 'string' ? text.includes(pattern) : pattern.test(text);
  });
}

function assertSvgGeometryHealthy(tree: ReactNode, html: string, context: string): void {
  const svgs = collectByTag(tree, 'svg');
  const canvases = collectByTag(tree, 'canvas');
  if (svgs.length === 0 && canvases.length === 0) {
    const hasVisualBoard =
      collectByTag(tree, 'table').length > 0 ||
      /\bgrid\b|role="img"|role="grid"|tabular-nums/i.test(html);
    expect(
      hasVisualBoard,
      `${context}: expected SVG, canvas, or structured HTML math board`
    ).toBe(true);
  }

  const viewBoxMatches = [...html.matchAll(/<svg\b[^>]*\bviewBox="([^"]+)"/gi)];
  for (const m of viewBoxMatches) {
    const parts = m[1].trim().split(/[\s,]+/).map(Number);
    expect(parts, `${context}: malformed SVG viewBox "${m[1]}"`).toHaveLength(4);
    expect(parts.every(Number.isFinite), `${context}: non-finite SVG viewBox "${m[1]}"`).toBe(true);
    expect(parts[2], `${context}: SVG viewBox width must be > 0 ("${m[1]}")`).toBeGreaterThan(0);
    expect(parts[3], `${context}: SVG viewBox height must be > 0 ("${m[1]}")`).toBeGreaterThan(0);
  }
}

function extractStepNumber(visibleText: string): number | null {
  const m = /\bStep\s+(\d+)\s*(?:\/|of)\s*(\d+)/i.exec(visibleText);
  return m ? Number.parseInt(m[1], 10) : null;
}

export function verifyCustomDemoStepThrough(
  session: StudioSession,
  spec: StudioBehavioralSpec,
  trickyCase: CustomDemoTrickyCase = CUSTOM_DEMO_TRICKY_CASES[spec.path]
): CustomDemoStepThroughResult {
  if (!trickyCase) {
    throw new Error(`CUSTOM_DEMO_TRICKY_CASES is missing an entry for "${spec.path}".`);
  }

  const label = `${spec.exportName} (${spec.path}) [${trickyCase.label}]`;
  const loadParams: Record<string, string> = {
    mode: trickyCase.loadInExplore ? 'explore' : 'demo',
    ...(trickyCase.tab ? { tab: trickyCase.tab } : {}),
    ...(trickyCase.initialParams ?? {}),
  };
  const demoParams: Record<string, string> = {
    mode: 'demo',
    ...(trickyCase.tab ? { tab: trickyCase.tab } : {}),
    ...(trickyCase.initialParams ?? {}),
  };

  let state = renderAndFlush(session, loadParams, `${label} initial`);

  if (trickyCase.clickBeforeLoad) {
    for (const pat of trickyCase.clickBeforeLoad) {
      const btn = findButtonByAriaOrLabel(state.tree, pat);
      expect(btn, `${label}: missing pre-load control matching ${String(pat)}`).toBeDefined();
      triggerSubmitOrClick(state.tree, btn!);
      state = renderAndFlush(session, loadParams, `${label} after clickBeforeLoad`);
    }
  }

  if (trickyCase.selects) {
    for (const selAction of trickyCase.selects) {
      const sel = findTargetSelect(state.tree, selAction);
      expect(sel, `${label}: missing select control (${String(selAction.ariaPattern ?? selAction.index ?? 0)})`).toBeDefined();
      sel!.props.onChange?.({ target: { value: selAction.value } });
      state = renderAndFlush(session, loadParams, `${label} after select=${selAction.value}`);
    }
  }

  if (trickyCase.inputs) {
    for (const inpAction of trickyCase.inputs) {
      const inp = findTargetInput(state.tree, inpAction);
      expect(
        inp,
        `${label}: missing custom input (${String(inpAction.ariaPattern ?? inpAction.index ?? 0)})`
      ).toBeDefined();
      inp!.props.onChange?.({ target: { value: inpAction.value } });
      state = renderAndFlush(session, loadParams, `${label} after input=${inpAction.value}`);
    }
  }

  if (trickyCase.loadButtonPattern !== null) {
    const loadPattern =
      trickyCase.loadButtonPattern ??
      /^(?:Load(?:\s+(?:Problem|Clock|Objects|Polygon|Custom Graph))?|Build|Compare Pair|Update Model|Set Clock|Apply)$/i;
    const loadBtn = findButton(state.tree, loadPattern);
    expect(loadBtn, `${label}: missing Load button matching ${String(loadPattern)}`).toBeDefined();
    expect(loadBtn!.props.disabled, `${label}: Load button should not be disabled`).not.toBe(true);
    triggerSubmitOrClick(state.tree, loadBtn!);
    state = renderAndFlush(session, loadParams, `${label} after Load`);
  }

  if (trickyCase.loadInExplore) {
    const tabs = findRoleTabs(state.tree);
    tabs[1]?.props.onClick?.();
    state = renderAndFlush(session, demoParams, `${label} switched to demo`);
  }

  // Step 1 through final step
  const stepSnapshots: string[] = [];
  let stepsVisited = 0;
  let prevStepNum = extractStepNumber(stripHtmlTags(state.html));
  let prevVisible = stripHtmlTags(state.html);
  stepSnapshots.push(prevVisible);
  assertSvgGeometryHealthy(state.tree, state.html, `${label} step-start`);

  const MAX_STEPS = 25;
  for (let iter = 0; iter < MAX_STEPS; iter++) {
    const nextBtn = findButton(state.tree, /^Next(?:\s+Step)?$/i);
    if (!nextBtn || nextBtn.props.disabled) break;

    triggerSubmitOrClick(state.tree, nextBtn);
    state = renderAndFlush(session, demoParams, `${label} step ${iter + 1}`);
    stepsVisited += 1;

    const visible = stripHtmlTags(state.html);
    expect(visible.length, `${label}: empty visible narration/content at step ${stepsVisited}`).toBeGreaterThan(20);
    assertSvgGeometryHealthy(state.tree, state.html, `${label} step-${stepsVisited}`);

    const curStepNum = extractStepNumber(visible);
    if (prevStepNum !== null && curStepNum !== null) {
      expect(
        curStepNum,
        `${label}: step counter must advance strictly from ${prevStepNum}`
      ).toBeGreaterThan(prevStepNum);
    } else {
      expect(
        visible,
        `${label}: visible Demo view did not change after clicking Next (step ${stepsVisited})`
      ).not.toBe(prevVisible);
    }

    prevStepNum = curStepNum;
    prevVisible = visible;
    stepSnapshots.push(visible);
  }

  const minSteps = trickyCase.minSteps ?? 1;
  expect(
    stepsVisited,
    `${label}: expected at least ${minSteps} step transitions, visited ${stepsVisited}`
  ).toBeGreaterThanOrEqual(minSteps);

  const combinedText = stepSnapshots.join(' \n ');
  const combinedCompact = combinedText.replace(/\s+/g, '');
  for (const snippet of trickyCase.expectedSnippets) {
    const compactSnippet = snippet.replace(/\s+/g, '');
    const matched = combinedText.includes(snippet) || combinedCompact.includes(compactSnippet);
    expect(
      matched,
      `${label}: missing expected numeric/narration parity snippet "${snippet}"`
    ).toBe(true);
  }

  return {
    routePath: spec.path,
    label: trickyCase.label,
    stepsVisited,
    finalHtml: state.html,
    finalNarration: prevVisible,
  };
}

export async function runCustomDemoStepThroughAudit(
  routePath: string,
  externalController?: StudioHarnessController
): Promise<CustomDemoStepThroughResult> {
  const spec = ALL_STUDIO_SPECS.find((s) => s.path === routePath);
  if (!spec) {
    throw new Error(`runCustomDemoStepThroughAudit: unknown studio route "${routePath}".`);
  }

  const controller = externalController ?? (await createStudioHarnessController());
  let session: StudioSession | null = null;
  try {
    const mod = (await import(/* @vite-ignore */ spec.modulePath)) as Record<
      string,
      StudioComponent
    >;
    const Comp = mod[spec.exportName];
    if (!Comp) {
      throw new Error(
        `runCustomDemoStepThroughAudit: missing export "${spec.exportName}" in ${spec.modulePath}`
      );
    }
    session = controller.mount(Comp);
    return verifyCustomDemoStepThrough(session, spec);
  } finally {
    session?.unmount();
    if (!externalController) {
      controller.teardown();
    }
  }
}
