/// <reference types="vite/client" />
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import appSource from '../App.tsx?raw';
import { ClassroomProvider } from '../context/ClassroomContext.tsx';
import {
  createInitialScratchPadState,
  resolveEffectiveScratchPadPolicy,
  SCRATCH_INKS,
  type ScratchPadPolicy,
  type ScratchPadState,
} from '../utils/scratchPad.ts';
import { AppHeader } from './AppHeader.tsx';
import appHeaderSource from './AppHeader.tsx?raw';
import onScreenKeypadSource from './OnScreenKeypad.tsx?raw';
import { ScratchPadOverlay } from './ScratchPadOverlay.tsx';
import scratchPadOverlaySource from './ScratchPadOverlay.tsx?raw';

async function readIndexCss(): Promise<string> {
  const fsModuleId: string = 'node:fs';
  const fs = (await import(/* @vite-ignore */ fsModuleId)) as {
    readFileSync: (path: URL, encoding: 'utf8') => string;
  };
  return fs.readFileSync(new URL('../index.css', import.meta.url), 'utf8');
}

const mockClassroomOverride = vi.hoisted(() => ({
  current: null as null | {
    classDisplay?: boolean;
    keypadOpen?: boolean;
    scratchPadOpen?: boolean;
    scratchPadPolicy?: ScratchPadPolicy;
    scratchPadFocusMode?: boolean;
    effectiveScratchPadPolicy?: ScratchPadPolicy;
    scratchPadState?: ScratchPadState;
  },
}));

vi.mock('../context/ClassroomContext.tsx', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../context/ClassroomContext.tsx')>();
  return {
    ...actual,
    useClassroom: () => {
      if (!mockClassroomOverride.current) {
        return actual.useClassroom();
      }
      const routePolicy = mockClassroomOverride.current.scratchPadPolicy ?? ('standard' as ScratchPadPolicy);
      const focusToggle = mockClassroomOverride.current.scratchPadFocusMode ?? false;
      return {
        classDisplay: false,
        toggleClassDisplay: () => {},
        soundEnabled: true,
        toggleSound: () => {},
        playSound: () => {},
        readAloudEnabled: false,
        toggleReadAloud: () => {},
        setActiveSpeechText: () => {},
        speakNow: () => {},
        scribblesEnabled: true,
        toggleScribbles: () => {},
        keypadOpen: false,
        toggleKeypad: () => {},
        closeKeypad: () => {},
        registerKeypadHandler: () => {},
        dispatchKeypadKey: () => {},
        scratchPadOpen: false,
        scratchPadPolicy: routePolicy,
        scratchPadFocusMode: focusToggle,
        effectiveScratchPadPolicy: resolveEffectiveScratchPadPolicy(routePolicy, focusToggle),
        setScratchPadPolicy: () => {},
        toggleScratchPadFocus: () => {},
        toggleScratchPad: () => {},
        closeScratchPad: () => {},
        scratchPadState: createInitialScratchPadState(),
        commitScratchStroke: () => {},
        undoScratchStroke: () => {},
        redoScratchStroke: () => {},
        clearScratchPad: () => {},
        setScratchTool: () => {},
        setScratchInk: () => {},
        setScratchDockMode: () => {},
        setScratchFloatOffset: () => {},
        setScratchFloatSize: () => {},
        ...mockClassroomOverride.current,
      };
    },
  };
});

afterEach(() => {
  mockClassroomOverride.current = null;
});

describe('ScratchPadOverlay SSR & Classroom integration', () => {
  it('renders nothing by default when closed inside ClassroomProvider', () => {
    const html = renderToStaticMarkup(
      createElement(ClassroomProvider, null, createElement(ScratchPadOverlay))
    );
    expect(html).toBe('');
  });

  it('renders all drawing tools, 6 ink swatches, dock controls, canvas, and zero inline styles when open', () => {
    mockClassroomOverride.current = {
      scratchPadOpen: true,
      scratchPadState: createInitialScratchPadState(),
    };
    const html = renderToStaticMarkup(createElement(ScratchPadOverlay));

    expect(html).toContain('role="region"');
    expect(html).toContain('aria-label="Scratch pad"');
    expect(html).toContain('no-print');
    expect(html).toContain('scratch-paper-bg');
    expect(html).toContain('scratch-dock-right');
    expect(html).toContain('aria-label="Scratch pad drawing canvas"');
    expect(html).toContain('touch-none');
    expect(html).toContain('select-none');
    expect(html).toContain('Write or sketch here — stays saved while you solve.');

    // Essential tools & ARIA labels
    for (const label of [
      'Pen tool',
      'Eraser tool',
      'Undo last stroke',
      'Redo stroke',
      'Clear scratch pad',
      'Dock scratch pad to left',
      'Dock scratch pad to bottom',
      'Dock scratch pad to right',
      'Float scratch pad window',
      'Close scratch pad',
    ]) {
      expect(html).toContain(`aria-label="${label}"`);
    }

    // All 6 ink colors and static CSS swatch classes
    for (const ink of SCRATCH_INKS) {
      expect(html).toContain(`aria-label="${ink.label}"`);
      expect(html).toContain(ink.swatchClass);
    }

    // Empty pad has Undo, Redo, and Clear disabled
    expect(html).toMatch(/disabled=""[^>]*aria-label="Undo last stroke"|aria-label="Undo last stroke"[^>]*disabled=""/);
    expect(html).toMatch(/disabled=""[^>]*aria-label="Redo stroke"|aria-label="Redo stroke"[^>]*disabled=""/);
    expect(html).toMatch(/disabled=""[^>]*aria-label="Clear scratch pad"|aria-label="Clear scratch pad"[^>]*disabled=""/);

    // Mobile 44px touch targets and zero inline style= attributes
    expect(html).toContain('min-h-[44px]');
    expect(html).not.toMatch(/\sstyle\s*=/i);
  });

  it('reflects eraser state, non-empty stroke/redo history, and dock + keypad CSS classes accurately', () => {
    const base = createInitialScratchPadState();
    mockClassroomOverride.current = {
      scratchPadOpen: true,
      keypadOpen: true,
      scratchPadState: {
        ...base,
        tool: 'eraser',
        inkId: 'rose',
        dockMode: 'bottom',
        strokes: [{ id: 1, tool: 'pen', inkId: 'rose', width: 3, points: [{ x: 10, y: 10 }] }],
        redoStack: [{ id: 2, tool: 'pen', inkId: 'teal', width: 3, points: [{ x: 20, y: 20 }] }],
        nextStrokeId: 3,
      },
    };
    const html = renderToStaticMarkup(createElement(ScratchPadOverlay));

    expect(html).toContain('scratch-dock-bottom-keypad');
    expect(html).not.toContain('Write or sketch here — stays saved while you solve.');

    // Eraser active, Pen inactive, Rose ink swatch not pressed while tool === 'eraser'
    expect(html).toMatch(/aria-pressed="true"[^>]*aria-label="Eraser tool"|aria-label="Eraser tool"[^>]*aria-pressed="true"/);
    expect(html).toMatch(/aria-pressed="false"[^>]*aria-label="Pen tool"|aria-label="Pen tool"[^>]*aria-pressed="false"/);
    expect(html).toMatch(/aria-pressed="false"[^>]*aria-label="Rose Ink"|aria-label="Rose Ink"[^>]*aria-pressed="false"/);

    // Dock right + keypad class
    mockClassroomOverride.current = {
      scratchPadOpen: true,
      keypadOpen: true,
      scratchPadState: { ...base, dockMode: 'right' },
    };
    expect(renderToStaticMarkup(createElement(ScratchPadOverlay))).toContain('scratch-dock-right-keypad');

    // Dock left & float classes
    mockClassroomOverride.current = {
      scratchPadOpen: true,
      scratchPadState: { ...base, dockMode: 'left' },
    };
    expect(renderToStaticMarkup(createElement(ScratchPadOverlay))).toContain('scratch-dock-left');

    mockClassroomOverride.current = {
      scratchPadOpen: true,
      scratchPadState: { ...base, dockMode: 'float' },
    };
    const floatHtml = renderToStaticMarkup(createElement(ScratchPadOverlay));
    expect(floatHtml).toContain('scratch-dock-float');
    expect(floatHtml).toContain('aria-label="Resize floating scratch pad"');
    expect(floatHtml).not.toMatch(/\sstyle\s*=/i);
  });

  it('exposes Scratch Pad toggle in AppHeader with aria-pressed and mobile tray indicator across all routes', () => {
    mockClassroomOverride.current = { scratchPadOpen: false };
    const closedHeader = renderToStaticMarkup(
      createElement(AppHeader, {
        title: 'Exit Ticket · Grade 5',
        subtitle: 'Student Check',
        showBack: true,
        onBack: () => {},
        shareUrl: 'https://elementarymath.org/#/exit-ticket?grade=5&u=unit-4&n=3&s=4242&go=1',
      })
    );
    expect(closedHeader).toContain('Scratch Pad');
    expect(closedHeader).toContain('aria-label="Scratch Pad Closed — click to open"');
    expect(closedHeader).not.toMatch(/\sstyle\s*=/i);

    mockClassroomOverride.current = { scratchPadOpen: true };
    const openHeader = renderToStaticMarkup(
      createElement(AppHeader, {
        title: 'Exit Ticket · Grade 5',
        subtitle: 'Student Check',
        showBack: true,
        onBack: () => {},
        shareUrl: 'https://elementarymath.org/#/exit-ticket?grade=5&u=unit-4&n=3&s=4242&go=1',
      })
    );
    expect(openHeader).toContain('aria-label="Scratch Pad Open — click to hide"');
    // Mobile tools indicator dot lights up when scratchPadOpen is true
    expect(openHeader).toContain('bg-teal-600 ring-2 ring-white');
    expect(openHeader).not.toMatch(/\sstyle\s*=/i);

    // Mobile tray includes 44px Scratch Pad button and balanced grid-cols-2 layout
    expect(appHeaderSource).toContain('inline-flex min-h-[44px]');
    expect(appHeaderSource).toContain('toggleScratchPad()');
    expect(appHeaderSource).toContain('qrSpansTwoCols');

    // App.tsx mounts AppHeader above all routes (Exit Tickets, Student Links, Word Problems, Grade 3-5 Studios)
    // and mounts ScratchPadOverlay in a silent StudioErrorBoundary with shell dock padding
    expect(appSource).toContain('<AppHeader');
    expect(appSource).toContain('<ScratchPadOverlay />');
    expect(appSource).toContain('app-shell-dock-right');
    expect(appSource).toContain('app-shell-dock-left');
    expect(appSource).toContain('app-shell-dock-bottom');
    expect(appSource).toContain('app-shell-dock-bottom-keypad');
  });

  it('enforces Focus Mode guardrails in ScratchPadOverlay and AppHeader (graph paper, 2 inks, no float, high-visibility open label)', () => {
    const base = createInitialScratchPadState();
    mockClassroomOverride.current = {
      scratchPadOpen: true,
      scratchPadPolicy: 'focus',
      scratchPadState: { ...base, dockMode: 'float', inkId: 'rose' },
    };

    const html = renderToStaticMarkup(createElement(ScratchPadOverlay));
    expect(html).toContain('scratch-paper-grid-bg');
    expect(html).toContain('scratch-dock-focus-right');
    expect(html).toContain('Focus');
    expect(html).toContain('Math scratch paper — clears when closed or on next problem.');
    expect(html).not.toContain('scratch-dock-float');
    expect(html).not.toContain('aria-label="Float scratch pad window"');

    // Only Slate + Teal inks appear in Focus Mode
    expect(html).toContain('aria-label="Slate Ink"');
    expect(html).toContain('aria-label="Teal Ink"');
    for (const removed of ['Indigo Ink', 'Amber Ink', 'Rose Ink', 'Emerald Ink']) {
      expect(html).not.toContain(`aria-label="${removed}"`);
    }
    expect(html).not.toMatch(/\sstyle\s*=/i);

    const headerHtml = renderToStaticMarkup(
      createElement(AppHeader, {
        title: 'Exit Ticket · Grade 5',
        subtitle: 'Student Check',
        showBack: true,
        onBack: () => {},
        shareUrl: 'https://elementarymath.org/#/exit-ticket?grade=5&u=unit-4&n=3&s=4242&go=1',
      })
    );
    expect(headerHtml).toContain('Scratch Pad Open');
    expect(headerHtml).toContain('aria-label="Scratch Pad Open (Focus Mode) — click to hide and clear"');
    expect(headerHtml).not.toMatch(/\sstyle\s*=/i);

    // Locked Exit Ticket Focus Mode hides toggle button and shows non-interactive Locked pill
    expect(html).toContain('Locked');
    expect(html).not.toContain('aria-label="Focus Mode On — click to switch back to standard Scratch Pad"');
    expect(html).not.toContain('aria-label="Focus Mode Off — click to switch to graph paper and 2-color fine pencil"');
  });

  it('exposes Focus Mode toggle inside regular studio Scratch Pad (OFF and ON states) and clears resize grip in float mode', () => {
    const base = createInitialScratchPadState();

    // Regular studio standard mode: Focus Mode toggle OFF, float resize grip gets pr-8 footer clearance
    mockClassroomOverride.current = {
      scratchPadOpen: true,
      scratchPadPolicy: 'standard',
      scratchPadFocusMode: false,
      scratchPadState: { ...base, dockMode: 'float' },
    };
    const standardHtml = renderToStaticMarkup(createElement(ScratchPadOverlay));
    expect(standardHtml).toContain('aria-pressed="false"');
    expect(standardHtml).toContain('aria-label="Focus Mode Off — click to switch to graph paper and 2-color fine pencil"');
    expect(standardHtml).toContain('Dot grid · 6 colors');
    expect(standardHtml).toContain(' · saved in tab');
    expect(standardHtml).not.toContain('Lined paper');
    expect(standardHtml).toContain('pr-8');
    expect(standardHtml).not.toContain('Locked');
    expect(standardHtml).not.toMatch(/\sstyle\s*=/i);

    // Regular studio user-toggled Focus Mode ON: graph paper, 2 inks, no float, toggle stays interactive, clears-on-close copy
    mockClassroomOverride.current = {
      scratchPadOpen: true,
      scratchPadPolicy: 'standard',
      scratchPadFocusMode: true,
      scratchPadState: { ...base, dockMode: 'float', inkId: 'rose' },
    };
    const toggledFocusHtml = renderToStaticMarkup(createElement(ScratchPadOverlay));
    expect(toggledFocusHtml).toContain('scratch-paper-grid-bg');
    expect(toggledFocusHtml).toContain('scratch-dock-focus-right');
    expect(toggledFocusHtml).not.toContain('scratch-dock-float');
    expect(toggledFocusHtml).toContain('aria-label="Slate Ink"');
    expect(toggledFocusHtml).toContain('aria-label="Teal Ink"');
    expect(toggledFocusHtml).not.toContain('aria-label="Rose Ink"');
    expect(toggledFocusHtml).toContain('Math scratch paper — clears when closed.');
    expect(toggledFocusHtml).not.toContain('or on next problem');
    expect(toggledFocusHtml).toContain('aria-label="Focus Mode On — click to switch back to standard Scratch Pad"');
    expect(toggledFocusHtml.replace(/<[^>]+>/g, '')).toContain('Focus Mode On');
    expect(toggledFocusHtml).toContain('Graph · 2 colors');
    expect(toggledFocusHtml).toContain(' · clears on close');
    expect(toggledFocusHtml).not.toContain('Locked');
    expect(toggledFocusHtml).not.toMatch(/\sstyle\s*=/i);

    const toggledHeaderHtml = renderToStaticMarkup(
      createElement(AppHeader, {
        title: 'Box Division',
        subtitle: 'Guided Builder',
        showBack: true,
        onBack: () => {},
        shareUrl: 'https://elementarymath.org/#/division',
      })
    );
    expect(toggledHeaderHtml).toContain('Scratch Pad Open');
    expect(toggledHeaderHtml).toContain('aria-label="Scratch Pad Open (Focus Mode) — click to hide and clear"');
  });

  it('hides Scratch Pad completely across ScratchPadOverlay and AppHeader when policy is off', () => {
    mockClassroomOverride.current = {
      scratchPadOpen: true,
      scratchPadPolicy: 'off',
      scratchPadState: createInitialScratchPadState(),
    };

    expect(renderToStaticMarkup(createElement(ScratchPadOverlay))).toBe('');

    const headerHtml = renderToStaticMarkup(
      createElement(AppHeader, {
        title: 'Exit Ticket · Grade 5',
        subtitle: 'Student Check',
        showBack: true,
        onBack: () => {},
        shareUrl: 'https://elementarymath.org/#/exit-ticket?grade=5&u=unit-4&n=3&s=4242&go=1&pad=off',
      })
    );
    expect(headerHtml).not.toContain('Scratch Pad');
    expect(headerHtml).not.toContain('bg-teal-600 ring-2 ring-white');
    expect(headerHtml).not.toMatch(/\sstyle\s*=/i);
  });

  it('maintains wide-screen CSSOM cleanup, container-query workspace shell, keypad print-safety, and responsive split-pane rules', async () => {
    const indexCssSource = await readIndexCss();
    // Non-float modes omit resize handle
    mockClassroomOverride.current = {
      scratchPadOpen: true,
      scratchPadState: { ...createInitialScratchPadState(), dockMode: 'right' },
    };
    expect(renderToStaticMarkup(createElement(ScratchPadOverlay))).not.toContain(
      'aria-label="Resize floating scratch pad"'
    );

    // CSSOM cleanup clears width/height when leaving float and keeps passive resize visual-only
    expect(scratchPadOverlaySource).toContain("panel.style.width = ''");
    expect(scratchPadOverlaySource).toContain("panel.style.height = ''");
    expect(scratchPadOverlaySource).toContain("panel.style.transform = ''");
    expect(scratchPadOverlaySource).toContain('clampFloatSize(');
    // Drag start clamps stale stored floatOffset to the current viewport bounds (B1 regression)
    expect(scratchPadOverlaySource).toMatch(/const baseOffset = clampFloatOffset\([\s\S]*scratchPadState\.floatOffset/);

    // Shell workspace container & dock modifier classes + keypad clearance
    expect(appSource).toContain('id="app-shell-workspace"');
    expect(appSource).toContain('className="@container min-w-0"');
    expect(appSource).toContain('app-shell-scratch-right');
    expect(appSource).toContain('app-shell-scratch-left');
    expect(appSource).toContain('app-shell-scratch-bottom');
    expect(appSource).toContain('app-shell-scratch-float');
    expect(appSource).toContain('pb-[296px] sm:pb-[360px]');
    expect(appSource).toContain('pb-[344px] sm:pb-[420px]');

    // OnScreenKeypad hides in print
    expect(onScreenKeypadSource).toContain('no-print');

    // Wide-screen CSS variables, paired split-pane alignment, and bottom-keypad transform reset
    expect(indexCssSource).toContain('--scratch-dock-w');
    expect(indexCssSource).toContain('--scratch-dock-focus-w');
    expect(indexCssSource).toContain('--split-edge-offset');
    expect(indexCssSource).toContain('.app-shell-dock-right #app-shell-workspace > main');
    expect(indexCssSource).toContain('.app-shell-dock-left #app-shell-workspace > main');
    expect(indexCssSource).toContain('.app-shell-dock-focus-right #app-shell-workspace > main');
    expect(indexCssSource).toContain('.app-shell-dock-focus-left #app-shell-workspace > main');
    expect(indexCssSource).toContain('transform: none;');
  });

  it('prevents narrow Scratch Pad title truncation via @container header wrap and keeps Class Display AppHeader titles roomy below 2xl', () => {
    const base = createInitialScratchPadState();
    mockClassroomOverride.current = {
      scratchPadOpen: true,
      scratchPadPolicy: 'standard',
      scratchPadFocusMode: true,
      scratchPadState: { ...base, dockMode: 'right' },
    };
    const padHtml = renderToStaticMarkup(createElement(ScratchPadOverlay));
    expect(padHtml).toContain('@container');
    expect(padHtml).toContain('flex-wrap');
    expect(padHtml).toContain('whitespace-nowrap');
    expect(padHtml).toContain('@[380px]:order-2');
    expect(padHtml).toContain('@[380px]:basis-auto');
    expect(padHtml).toContain('@[380px]:hidden');
    expect(padHtml).toContain('@[380px]:order-3');
    expect(padHtml).toContain('>Dock</span>');
    expect(padHtml).toContain('min-w-[30px] items-center justify-center rounded-lg px-1 py-1');
    expect(padHtml).not.toContain('min-w-[30px] items-center justify-center rounded-lg px-1.5 py-1');
    expect(padHtml).not.toMatch(/\sstyle\s*=/i);

    mockClassroomOverride.current = {
      classDisplay: true,
      scratchPadOpen: true,
      scratchPadPolicy: 'standard',
      scratchPadFocusMode: true,
      scratchPadState: { ...base, dockMode: 'right' },
    };
    const cdHeaderHtml = renderToStaticMarkup(
      createElement(AppHeader, {
        title: 'Box Division Studio',
        subtitle: 'Grade 5 · Unit 4 · Multi-Digit Whole Numbers',
        showBack: true,
        onBack: () => {},
        onOpenGlossary: () => {},
        shareUrl: 'https://elementarymath.org/#/division',
      })
    );
    expect(cdHeaderHtml).toContain('Scratch Pad Open');
    expect(cdHeaderHtml).toContain('sm:px-3');
    expect(cdHeaderHtml).toContain('h-[36px] w-[36px]');
    expect(cdHeaderHtml).toContain('h-[13px] w-[13px]');
    expect(cdHeaderHtml).toContain('px-[5px]');
    expect(cdHeaderHtml).toContain('gap-[3px]');
    expect(cdHeaderHtml).toContain('2xl:px-3');
    expect(cdHeaderHtml).toContain('2xl:h-3.5');
    expect(cdHeaderHtml).not.toMatch(/\sstyle\s*=/i);
  });
});
