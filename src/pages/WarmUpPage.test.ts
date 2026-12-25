/// <reference types="vite/client" />
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ClassroomProvider } from '../context/ClassroomContext.tsx';
import { CURRICULUM_BY_GRADE, formatGradeLabel, getRouteMeta } from '../data/curriculum.ts';
import {
  getExitTicketTopicForWarmUp,
  getWarmUpBatchPrompt,
  getWarmUpPrompt,
  type WarmUpGrade,
  type WarmUpRoutine,
  type WarmUpUnitNumber,
} from '../math/warmUp.ts';
import warmUpEngineSource from '../math/warmUp.ts?raw';
import warmUpVisualBoardSource from '../components/warmUp/WarmUpVisualBoard.tsx?raw';
import warmUpPageSource from './WarmUpPage.tsx?raw';
import { GradeHubPage } from './GradeHubPage.tsx';
import { LaunchPage } from './LaunchPage.tsx';
import {
  WarmUpPage,
  buildWarmUpSpeechText,
  parseWarmUpRouteState,
  resolveWarmUpRouteSync,
} from './WarmUpPage.tsx';

const FORBIDDEN_AI_WORDS = /\b(?:AI|Gemini|LLM)\b|Powered by AI/i;

function decodeHtml(html: string): string {
  return html
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#x27;', "'")
    .replaceAll('&#39;', "'");
}

function renderWarmUp(params: Record<string, string>): string {
  return renderToStaticMarkup(
    createElement(
      ClassroomProvider,
      null,
      createElement(WarmUpPage, {
        params,
        updateParams: vi.fn(),
        onNavigate: vi.fn(),
      })
    )
  );
}

describe('WarmUpPage route sync & speech helpers', () => {
  afterEach(() => {
    vi.doUnmock('react');
    vi.doUnmock('../context/ClassroomContext.tsx');
    vi.resetModules();
  });

  it('parses route state and enforces StrictMode idempotent sync', () => {
    const defaultState = parseWarmUpRouteState({});
    expect(defaultState).toEqual({
      grade: 5,
      unitNumber: 1,
      routine: 'mental-math',
      variationIndex: 0,
      durationMinutes: 2,
      syncKey: '5|1|mental-math|0|2',
    });

    // StrictMode / matching syncKey short-circuits
    expect(resolveWarmUpRouteSync({}, defaultState.syncKey)).toEqual({
      shouldSync: false,
      nextSyncKey: defaultState.syncKey,
    });

    // External hash navigation to Grade 3 Unit 4 WODB v=1 t=3 triggers sync
    const incomingParams = {
      grade: '3',
      unit: '4',
      routine: 'wodb',
      v: '1',
      t: '3',
    };
    const nextSync = resolveWarmUpRouteSync(incomingParams, defaultState.syncKey);
    expect(nextSync).toEqual({
      shouldSync: true,
      nextSyncKey: '3|4|wodb|1|3',
      grade: 3,
      unitNumber: 4,
      routine: 'wodb',
      variationIndex: 1,
      durationMinutes: 3,
    });

    // Calling again with updated syncKey is idempotent
    expect(resolveWarmUpRouteSync(incomingParams, nextSync.nextSyncKey)).toEqual({
      shouldSync: false,
      nextSyncKey: '3|4|wodb|1|3',
    });
  });

  it('builds Read Aloud speech text with WODB A-D items and gates answer/whyUnique behind revealed', () => {
    const wodbPrompt = getWarmUpPrompt(5, 1, 'wodb', 0);
    const hiddenSpeech = buildWarmUpSpeechText(wodbPrompt, false);

    expect(hiddenSpeech).toContain(wodbPrompt.headline);
    expect(hiddenSpeech).toContain(wodbPrompt.stimulus);
    for (const item of wodbPrompt.wodbItems!) {
      expect(hiddenSpeech).toContain(`Option ${item.label}: ${item.display}`);
      expect(hiddenSpeech).not.toContain(item.whyUnique);
    }
    expect(hiddenSpeech).not.toContain(wodbPrompt.revealAnswer);

    const revealedSpeech = buildWarmUpSpeechText(wodbPrompt, true);
    expect(revealedSpeech).toContain(`Answer: ${wodbPrompt.revealAnswer}`);
    for (const item of wodbPrompt.wodbItems!) {
      expect(revealedSpeech).toContain(`Why ${item.label} is unique: ${item.whyUnique}`);
    }

    const mentalPrompt = getWarmUpPrompt(3, 2, 'mental-math', 0);
    const mentalHidden = buildWarmUpSpeechText(mentalPrompt, false);
    expect(mentalHidden).not.toContain(mentalPrompt.revealAnswer);
    for (const strategy of mentalPrompt.revealStrategies) {
      expect(mentalHidden).not.toContain(strategy);
    }

    const mentalRevealed = buildWarmUpSpeechText(mentalPrompt, true);
    expect(mentalRevealed).toContain(mentalPrompt.revealAnswer);
    for (const strategy of mentalPrompt.revealStrategies) {
      expect(mentalRevealed).toContain(strategy);
    }
  });
});

describe('WarmUpPage SSR projector UI, curtain, silent timer, and guardrails', () => {
  afterEach(() => {
    vi.doUnmock('react');
    vi.doUnmock('../context/ClassroomContext.tsx');
    vi.resetModules();
  });

  it('renders Kindergarten and Grades 1, 2, 3, 4, 5, Units 1-7, and all 4 routines cleanly with silent timer controls', () => {
    const cases: Array<{ grade: WarmUpGrade; unit: WarmUpUnitNumber; routine: WarmUpRoutine; t: string }> = [
      { grade: 0, unit: 1, routine: 'mental-math', t: '1' },
      { grade: 1, unit: 1, routine: 'mental-math', t: '1' },
      { grade: 2, unit: 1, routine: 'mental-math', t: '1' },
      { grade: 3, unit: 1, routine: 'mental-math', t: '1' },
      { grade: 4, unit: 4, routine: 'find-error', t: '2' },
      { grade: 5, unit: 6, routine: 'notice-wonder', t: '3' },
      { grade: 5, unit: 7, routine: 'wodb', t: '2' },
    ];

    for (const c of cases) {
      const prompt = getWarmUpPrompt(c.grade, c.unit, c.routine, 0);
      const html = renderWarmUp({
        grade: c.grade === 0 ? 'k' : String(c.grade),
        unit: String(c.unit),
        routine: c.routine,
        t: c.t,
      });

      const decodedHtml = decodeHtml(html);
      expect(decodedHtml).toContain('5-Minute Daily Warm-Up · Projector Mode');
      expect(decodedHtml).toContain(`${formatGradeLabel(c.grade)} · Unit ${c.unit}`);
      expect(decodedHtml).toContain(prompt.headline);
      expect(decodedHtml).toContain(prompt.stimulus);
      expect(decodedHtml).toContain('Silent Timer');
      expect(decodedHtml).toContain('No Audio Alert');
      expect(decodedHtml).toContain('1 min');
      expect(decodedHtml).toContain('2 min');
      expect(decodedHtml).toContain('3 min');
      expect(decodedHtml).toContain(`${c.t}:00`);
      expect(decodedHtml).toContain('Start');
      expect(decodedHtml).toContain('Reset');
      expect(decodedHtml).toContain('Mental Math');
      expect(decodedHtml).toContain('Find the Error');
      expect(decodedHtml).toContain('Notice & Wonder');
      expect(decodedHtml).toContain("Which One Doesn't Belong");

      // All 7 units rendered in selector
      for (let u = 1; u <= 7; u += 1) {
        expect(decodedHtml).toContain(`Unit ${u}`);
      }

      // Bell-to-bell multi-studio links + Exit Ticket link
      const unitMeta = CURRICULUM_BY_GRADE[c.grade].units.find((u) => u.unitNumber === c.unit)!;
      for (const studio of unitMeta.studios) {
        expect(decodedHtml).toContain(studio.title);
      }
      expect(decodedHtml).toContain('Open Exit Ticket');

      // Responsive 6-grade picker tabs (K..G5 shortLabel + full label + aria-label/title)
      expect(html).toContain('aria-label="Warm-Up grade level"');
      expect(html).toContain('@min-[640px]:hidden');
      expect(html).toContain('hidden @min-[640px]:inline');
      for (const g of [0, 1, 2, 3, 4, 5] as const) {
        const gLabel = formatGradeLabel(g);
        const gShort = g === 0 ? 'K' : `G${g}`;
        expect(html).toContain(`aria-label="${gLabel}"`);
        expect(html).toContain(`title="${gLabel}"`);
        expect(html).toContain(`>${gShort}<`);
      }

      // Strict CSP, AI-free, WCAG accessible amber
      expect(html).not.toMatch(/\sstyle\s*=/i);
      expect(html).not.toMatch(FORBIDDEN_AI_WORDS);
      expect(html).not.toMatch(/\bbg-amber-600\b/);
      expect(html).not.toMatch(/\b(?:bg|border|text|ring|accent)-orange-/);
    }

    // Grade 1 uses accessible bg-sky-700; Grade 2 uses bg-emerald-700; Grade 3 uses bg-amber-700
    const g1Html = renderWarmUp({ grade: '1', unit: '1', routine: 'mental-math' });
    expect(g1Html).toContain('bg-sky-700');
    const g2Html = renderWarmUp({ grade: '2', unit: '1', routine: 'mental-math' });
    expect(g2Html).toContain('bg-emerald-700');
    const g3Html = renderWarmUp({ grade: '3', unit: '1', routine: 'mental-math' });
    expect(g3Html).toContain('bg-amber-700');
  });

  it('hides revealAnswer, revealStrategies, and WODB whyUnique initially and reveals them when toggled', async () => {
    const prompt = getWarmUpPrompt(5, 1, 'wodb', 0);

    // 1. Initial SSR state (revealed = false)
    const hiddenHtml = renderWarmUp({ grade: '5', unit: '1', routine: 'wodb', v: '0' });
    expect(hiddenHtml).toContain('Answer Hidden — Think &amp; Discuss First');
    expect(hiddenHtml).toContain('Reveal Answer');
    expect(hiddenHtml).not.toContain('Hide Answer');
    expect(hiddenHtml).not.toContain(prompt.revealAnswer);
    for (const strategy of prompt.revealStrategies) {
      expect(hiddenHtml).not.toContain(strategy);
    }
    for (const item of prompt.wodbItems!) {
      expect(hiddenHtml).toContain(item.display);
      expect(hiddenHtml).not.toContain(item.whyUnique);
    }

    // 2. Revealed state (mocking the sole boolean useState in WarmUpPage to true)
    vi.resetModules();
    vi.doMock('react', async () => {
      const actual = await vi.importActual<typeof import('react')>('react');
      return {
        ...actual,
        useState: <T,>(initialState: T | (() => T)) => {
          const resolved =
            typeof initialState === 'function' ? (initialState as () => T)() : initialState;
          if (typeof resolved === 'boolean') {
            return [true as unknown as T, vi.fn()];
          }
          return [resolved, vi.fn()];
        },
      };
    });
    vi.doMock('../context/ClassroomContext.tsx', () => ({
      useClassroom: () => ({
        playSound: vi.fn(),
        setActiveSpeechText: vi.fn(),
        speakNow: vi.fn(),
      }),
    }));

    const { WarmUpPage: IsolatedWarmUpPage } = await import('./WarmUpPage.tsx');
    const revealedHtml = renderToStaticMarkup(
      createElement(IsolatedWarmUpPage, {
        params: { grade: '5', unit: '1', routine: 'wodb', v: '0' },
        updateParams: vi.fn(),
        onNavigate: vi.fn(),
      })
    );

    const decodedRevealed = decodeHtml(revealedHtml);
    expect(decodedRevealed).toContain('Hide Answer');
    expect(decodedRevealed).toContain('Answer & Strategies Revealed');
    expect(decodedRevealed).toContain(prompt.revealAnswer);
    for (const strategy of prompt.revealStrategies) {
      expect(decodedRevealed).toContain(strategy);
    }
    for (const item of prompt.wodbItems!) {
      expect(decodedRevealed).toContain(item.whyUnique);
    }
    expect(revealedHtml).not.toMatch(/\sstyle\s*=/i);
  });

  it('wires Bell-to-Bell navigation entry points across LaunchPage, GradeHubPage, and getRouteMeta', () => {
    expect(getRouteMeta('/warm-up')).toEqual({
      title: 'Daily Warm-Up',
      subtitle: '5-Minute Number Talk · Projector Mode',
      showBack: true,
      backPath: '/',
    });

    const launchHtml = renderToStaticMarkup(
      createElement(ClassroomProvider, null, createElement(LaunchPage, { onNavigate: vi.fn() }))
    );
    expect(launchHtml).toContain('Bell-to-Bell Lesson Cycle');
    expect(launchHtml).toContain('Open 5-Min Warm-Up');

    for (const grade of [0, 1, 2, 3, 4, 5] as const) {
      const hubHtml = renderToStaticMarkup(
        createElement(
          ClassroomProvider,
          null,
          createElement(GradeHubPage, { grade, onNavigate: vi.fn() })
        )
      );
      expect(hubHtml).toContain('5-Min Daily Warm-Up');
      expect(getExitTicketTopicForWarmUp(grade, 1)).toBe(
        grade === 5 ? 'unit-1' : grade === 0 ? 'gk-unit-1' : `g${grade}-unit-1`
      );
    }
  });

  it('enforces 44px touch targets, zero audio in timer tick/completion, and zero AI/inline-style/amber-600 violations in source', () => {
    const buttons = warmUpPageSource.match(/<button\b[\s\S]*?<\/button>/g) ?? [];
    expect(buttons.length).toBeGreaterThan(8);
    for (const btn of buttons) {
      expect(btn).toContain('min-h-[44px]');
    }

    // Silent timer must never invoke playSound or Web Audio APIs on tick/completion or duration controls
    const timerIntervalMatch = warmUpPageSource.match(
      /setInterval\([\s\S]*?tickWarmUpTimer[\s\S]*?\}\s*,\s*1000\)/
    );
    expect(timerIntervalMatch).not.toBeNull();
    expect(timerIntervalMatch![0]).not.toContain('playSound');
    expect(timerIntervalMatch![0]).not.toMatch(/AudioContext|createOscillator|Audio\(/i);

    for (const src of [warmUpEngineSource, warmUpVisualBoardSource, warmUpPageSource]) {
      expect(src).not.toMatch(/AudioContext|webkitAudioContext|createOscillator/);
      expect(src).not.toMatch(/\bstyle\s*=\s*(?:\{\{|["'])/);
      expect(src).not.toMatch(FORBIDDEN_AI_WORDS);
      expect(src).not.toMatch(/\bbg-amber-600\b/);
      expect(src).not.toMatch(/\b(?:bg|border|text|ring|accent)-orange-/);
    }

    expect(warmUpEngineSource).not.toContain('playSound');
    expect(warmUpVisualBoardSource).not.toContain('playSound');
  });

  it('captures Gate 2 R1 SSR rendering regressions for improper bars, compare grids, hidden ? bars, and angle labels', async () => {
    // 1. g4-u3-notice-wonder-1: renders 7 of 6 parts shaded across 12 sixth-cells (2 wholes, not clamped to 6/6)
    const g4u3Html = renderWarmUp({ grade: '4', unit: '3', routine: 'notice-wonder', v: '1' });
    expect(g4u3Html).toContain('7 of 6 parts shaded');
    const barSvgs = g4u3Html.match(/<svg[^>]*aria-label="[^"]*7 of 6 parts shaded"[^>]*>[\s\S]*?<\/svg>/g) ?? [];
    expect(barSvgs.length).toBeGreaterThan(0);
    const rectCount = (barSvgs[0]!.match(/<rect\b/g) ?? []).length;
    expect(rectCount).toBe(12);

    // 2. g4-u4-find-error-0: renders two side-by-side 10x10 comparison grids (40 vs 38 hundredths)
    const g4u4ErrHtml = renderWarmUp({ grade: '4', unit: '4', routine: 'find-error', v: '0' });
    expect(g4u4ErrHtml).toContain('First 10 by 10 grid with 40 shaded squares');
    expect(g4u4ErrHtml).toContain('Second 10 by 10 grid with 38 shaded squares');

    // 3. g4-u2-mental-math-1: hides '12 of 20 parts shaded' when revealed=false and exposes it when revealed=true
    const g4u2HiddenHtml = renderWarmUp({ grade: '4', unit: '2', routine: 'mental-math', v: '1' });
    expect(g4u2HiddenHtml).not.toContain('12 of 20 parts shaded');
    expect(g4u2HiddenHtml).toContain('?/20: 20 equal parts (reveal to show shaded amount)');

    vi.resetModules();
    vi.doMock('react', async () => {
      const actual = await vi.importActual<typeof import('react')>('react');
      return {
        ...actual,
        useState: <T,>(initialState: T | (() => T)) => {
          const resolved =
            typeof initialState === 'function' ? (initialState as () => T)() : initialState;
          if (typeof resolved === 'boolean') {
            return [true as unknown as T, vi.fn()];
          }
          return [resolved, vi.fn()];
        },
      };
    });
    vi.doMock('../context/ClassroomContext.tsx', () => ({
      useClassroom: () => ({
        playSound: vi.fn(),
        setActiveSpeechText: vi.fn(),
        speakNow: vi.fn(),
      }),
    }));
    const { WarmUpPage: IsolatedWarmUpPage } = await import('./WarmUpPage.tsx');
    const g4u2RevealedHtml = renderToStaticMarkup(
      createElement(IsolatedWarmUpPage, {
        params: { grade: '4', unit: '2', routine: 'mental-math', v: '1' },
        updateParams: vi.fn(),
        onNavigate: vi.fn(),
      })
    );
    expect(g4u2RevealedHtml).toContain('12 of 20 parts shaded');

    // 4. g4-u7-mental-math-0: angle sketch SVG label uses non-clipping text-anchor="start" and clamped x inside [12, 308]
    const g4u7Html = renderWarmUp({ grade: '4', unit: '7', routine: 'mental-math', v: '0' });
    const angleSvgMatch = g4u7Html.match(/<svg[^>]*aria-label="Angle diagram[^"]*"[^>]*>[\s\S]*?<\/svg>/);
    expect(angleSvgMatch).not.toBeNull();
    const angleTextMatches = Array.from(
      angleSvgMatch![0].matchAll(/<text\b[^>]*\bx="(\d+)"[^>]*\btext-anchor="(start|middle|end)"[^>]*>/g)
    );
    expect(angleTextMatches.length).toBeGreaterThan(0);
    expect(angleSvgMatch![0]).toContain('text-anchor="start"');
    for (const m of angleTextMatches) {
      const xVal = Number(m[1]);
      expect(xVal).toBeGreaterThanOrEqual(12);
      expect(xVal).toBeLessThanOrEqual(308);
    }
  });
});

describe('WarmUpPage offline question batch UI, reveal gating, and route-sync invariants', () => {
  afterEach(() => {
    vi.doUnmock('react');
    vi.doUnmock('../context/ClassroomContext.tsx');
    vi.resetModules();
  });

  it('renders New Question Batch on curated mode and renders Fresh Batch + Curated Set across all 168 (grade × unit × routine) combinations with b=<seed>', () => {
    const curatedHtml = decodeHtml(renderWarmUp({ grade: '5', unit: '1', routine: 'mental-math' }));
    expect(curatedHtml).toContain('New Question Batch');
    expect(curatedHtml).not.toContain('Fresh Batch');
    expect(curatedHtml).not.toContain('Curated Set');

    const seed = 314159;
    const grades: readonly WarmUpGrade[] = [0, 1, 2, 3, 4, 5];
    const units: readonly WarmUpUnitNumber[] = [1, 2, 3, 4, 5, 6, 7];
    const routines: readonly WarmUpRoutine[] = ['mental-math', 'find-error', 'notice-wonder', 'wodb'];
    let renderedCount = 0;

    for (const grade of grades) {
      for (const unit of units) {
        for (const routine of routines) {
          renderedCount += 1;
          const prompt = getWarmUpBatchPrompt(grade, unit, routine, 0, seed);
          const html = renderWarmUp({
            grade: grade === 0 ? 'k' : String(grade),
            unit: String(unit),
            routine,
            v: '0',
            b: String(seed),
          });
          const decoded = decodeHtml(html);

          expect(decoded).toContain('Fresh Batch');
          expect(decoded).toContain('New Question Batch');
          expect(decoded).toContain('Curated Set');
          expect(decoded).toContain(`${formatGradeLabel(grade)} · Unit ${unit}`);
          expect(decoded).toContain(prompt.headline);
          expect(decoded).toContain(prompt.stimulus);

          // Anti-spoiler check while revealed === false
          expect(decoded).toContain('Answer Hidden — Think & Discuss First');
          expect(decoded).not.toContain('Answer & Strategies Revealed');
          expect(prompt.headline).not.toContain(prompt.revealAnswer);
          expect(prompt.stimulus).not.toContain(prompt.revealAnswer);
          if (!/^\d{1,2}$/.test(prompt.revealAnswer)) {
            expect(decoded).not.toContain(prompt.revealAnswer);
          }
          for (const strategy of prompt.revealStrategies) {
            expect(decoded).not.toContain(strategy);
          }
          if (prompt.wodbItems) {
            for (const item of prompt.wodbItems) {
              expect(decoded).toContain(item.display);
              expect(decoded).not.toContain(item.whyUnique);
            }
          }

          // Strict CSP, AI-free, WCAG accessible amber
          expect(html).not.toMatch(/\sstyle\s*=/i);
          expect(html).not.toMatch(FORBIDDEN_AI_WORDS);
          expect(html).not.toMatch(/\bbg-amber-600\b/);
          expect(html).not.toMatch(/\b(?:bg|border|text|ring|accent)-orange-/);
          if (grade === 0) {
            expect(html).toContain('bg-rose-700');
          }
          if (grade === 1) {
            expect(html).toContain('bg-sky-700');
          }
          if (grade === 2) {
            expect(html).toContain('bg-emerald-700');
          }
          if (grade === 3) {
            expect(html).toContain('bg-amber-700');
          }
        }
      }
    }

    expect(renderedCount).toBe(168);
  });

  it('gates generated batch revealAnswer, strategies, WODB whyUnique, and Read Aloud speech behind revealed === true', async () => {
    const seed = 678901;
    const wodbPrompt = getWarmUpBatchPrompt(4, 5, 'wodb', 1, seed);

    // 1. Speech helper gating on generated prompt
    const hiddenSpeech = buildWarmUpSpeechText(wodbPrompt, false);
    expect(hiddenSpeech).toContain(wodbPrompt.headline);
    expect(hiddenSpeech).toContain(wodbPrompt.stimulus);
    expect(hiddenSpeech).not.toContain(wodbPrompt.revealAnswer);
    for (const item of wodbPrompt.wodbItems!) {
      expect(hiddenSpeech).toContain(`Option ${item.label}: ${item.display}`);
      expect(hiddenSpeech).not.toContain(item.whyUnique);
    }

    const revealedSpeech = buildWarmUpSpeechText(wodbPrompt, true);
    expect(revealedSpeech).toContain(`Answer: ${wodbPrompt.revealAnswer}`);
    for (const item of wodbPrompt.wodbItems!) {
      expect(revealedSpeech).toContain(`Why ${item.label} is unique: ${item.whyUnique}`);
    }

    // 2. Hidden SSR render
    const hiddenHtml = decodeHtml(
      renderWarmUp({ grade: '4', unit: '5', routine: 'wodb', v: '1', b: String(seed) })
    );
    expect(hiddenHtml).toContain(wodbPrompt.headline);
    expect(hiddenHtml).not.toContain(wodbPrompt.revealAnswer);
    for (const item of wodbPrompt.wodbItems!) {
      expect(hiddenHtml).not.toContain(item.whyUnique);
    }

    // 3. Revealed SSR render (confirming revealed remains the sole boolean useState)
    vi.resetModules();
    vi.doMock('react', async () => {
      const actual = await vi.importActual<typeof import('react')>('react');
      return {
        ...actual,
        useState: <T,>(initialState: T | (() => T)) => {
          const resolved =
            typeof initialState === 'function' ? (initialState as () => T)() : initialState;
          if (typeof resolved === 'boolean') {
            return [true as unknown as T, vi.fn()];
          }
          return [resolved, vi.fn()];
        },
      };
    });
    vi.doMock('../context/ClassroomContext.tsx', () => ({
      useClassroom: () => ({
        playSound: vi.fn(),
        setActiveSpeechText: vi.fn(),
        speakNow: vi.fn(),
      }),
    }));

    const { WarmUpPage: IsolatedWarmUpPage } = await import('./WarmUpPage.tsx');
    const revealedHtml = renderToStaticMarkup(
      createElement(IsolatedWarmUpPage, {
        params: { grade: '4', unit: '5', routine: 'wodb', v: '1', b: String(seed) },
        updateParams: vi.fn(),
        onNavigate: vi.fn(),
      })
    );
    const decodedRevealed = decodeHtml(revealedHtml);
    expect(decodedRevealed).toContain('Fresh Batch');
    expect(decodedRevealed).toContain('Answer & Strategies Revealed');
    expect(decodedRevealed).toContain(wodbPrompt.revealAnswer);
    for (const item of wodbPrompt.wodbItems!) {
      expect(decodedRevealed).toContain(item.whyUnique);
    }
    expect(revealedHtml).not.toMatch(/\sstyle\s*=/i);
  });

  it('preserves revealed as the sole boolean useState and syncs b=<seed> cleanly across handlers without breaking timer/route contracts', () => {
    // 1. Only a single useState<boolean>(...) in WarmUpPage.tsx
    const booleanStates = warmUpPageSource.match(/useState<boolean>\s*\(/g) ?? [];
    expect(booleanStates).toHaveLength(1);
    expect(warmUpPageSource).toContain('const [revealed, setRevealed] = useState<boolean>(false);');

    // 2. parseWarmUpRouteState & resolveWarmUpRouteSync preserve exact return structure
    expect(parseWarmUpRouteState({ grade: '4', unit: '3', routine: 'find-error', v: '1', t: '3', b: '555123' })).toEqual({
      grade: 4,
      unitNumber: 3,
      routine: 'find-error',
      variationIndex: 1,
      durationMinutes: 3,
      syncKey: '4|3|find-error|1|3',
    });

    // 3. Handler wiring: Next Prompt & Duration preserve batchSeed; Grade/Unit/Routine/Curated Set reset to 0; Generate preserves timer
    expect(warmUpPageSource).toMatch(
      /const handleNextPrompt = \(\) => \{[\s\S]*?syncHashParams\(grade, unitNumber, routine, nextVar, timerState\.durationMinutes, batchSeed\);[\s\S]*?\};/
    );
    expect(warmUpPageSource).toMatch(
      /const handleSelectDuration = \(nextDuration: WarmUpDurationMinutes\) => \{[\s\S]*?syncHashParams\(grade, unitNumber, routine, variationIndex, nextDuration, batchSeed\);[\s\S]*?\};/
    );
    expect(warmUpPageSource).toMatch(
      /const handleSelectGrade = \(nextGrade: WarmUpGrade\) => \{[\s\S]*?setBatchSeed\(0\);[\s\S]*?syncHashParams\(nextGrade, unitNumber, routine, 0, timerState\.durationMinutes, 0\);[\s\S]*?\};/
    );
    expect(warmUpPageSource).toMatch(
      /const handleSelectUnit = \(nextUnit: WarmUpUnitNumber\) => \{[\s\S]*?setBatchSeed\(0\);[\s\S]*?syncHashParams\(grade, nextUnit, routine, 0, timerState\.durationMinutes, 0\);[\s\S]*?\};/
    );
    expect(warmUpPageSource).toMatch(
      /const handleSelectRoutine = \(nextRoutine: WarmUpRoutine\) => \{[\s\S]*?setBatchSeed\(0\);[\s\S]*?syncHashParams\(grade, unitNumber, nextRoutine, 0, timerState\.durationMinutes, 0\);[\s\S]*?\};/
    );

    const genMatch = warmUpPageSource.match(/const handleGenerateNewBatch = \(\) => \{[\s\S]*?\};/);
    expect(genMatch).not.toBeNull();
    expect(genMatch![0]).toContain('pickNextWarmUpSeed(grade, unitNumber, routine, batchSeed, prompts)');
    expect(genMatch![0]).toContain('syncHashParams(grade, unitNumber, routine, 0, timerState.durationMinutes, nextSeed)');
    expect(genMatch![0]).not.toContain('setTimerState');
    expect(genMatch![0]).not.toContain('resetWarmUpTimer');

    const curatedMatch = warmUpPageSource.match(/const handleUseCuratedSet = \(\) => \{[\s\S]*?\};/);
    expect(curatedMatch).not.toBeNull();
    expect(curatedMatch![0]).toContain('setBatchSeed(0)');
    expect(curatedMatch![0]).toContain('syncHashParams(grade, unitNumber, routine, 0, timerState.durationMinutes, 0)');
    expect(curatedMatch![0]).not.toContain('setTimerState');

    // 4. External params.b route-sync effect listens to params.b
    expect(warmUpPageSource).toContain('}, [params.grade, params.unit, params.routine, params.v, params.t, params.b]);');
    expect(warmUpPageSource).toContain('const incomingBatchSeed = parseWarmUpBatchSeed(params.b);');
  });
});
