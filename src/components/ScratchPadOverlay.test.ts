/// <reference types="vite/client" />
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import appSource from '../App.tsx?raw';
import { ClassroomProvider } from '../context/ClassroomContext.tsx';
import {
  createInitialScratchPadState,
  SCRATCH_INKS,
  type ScratchPadPolicy,
  type ScratchPadState,
} from '../utils/scratchPad.ts';
import { AppHeader } from './AppHeader.tsx';
import appHeaderSource from './AppHeader.tsx?raw';
import { ScratchPadOverlay } from './ScratchPadOverlay.tsx';

const mockClassroomOverride = vi.hoisted(() => ({
  current: null as null | {
    classDisplay?: boolean;
    keypadOpen?: boolean;
    scratchPadOpen?: boolean;
    scratchPadPolicy?: ScratchPadPolicy;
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
        scratchPadPolicy: 'standard' as ScratchPadPolicy,
        setScratchPadPolicy: () => {},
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
    expect(renderToStaticMarkup(createElement(ScratchPadOverlay))).toContain('scratch-dock-float');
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
});
