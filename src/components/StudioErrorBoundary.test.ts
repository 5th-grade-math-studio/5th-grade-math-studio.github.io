import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { resetFailedLazyModules, retryableLazy } from '../utils/retryableLazy.ts';
import { isChunkLoadError, StudioErrorBoundary } from './StudioErrorBoundary.tsx';

describe('StudioErrorBoundary', () => {
  it('detects dynamic import and chunk load errors across browsers', () => {
    expect(
      isChunkLoadError(
        new TypeError('Failed to fetch dynamically imported module: https://elementarymath.org/assets/GradeHubPage.js')
      )
    ).toBe(true);
    expect(isChunkLoadError(new TypeError('Importing a module script failed.'))).toBe(true);
    expect(isChunkLoadError(new TypeError('error loading dynamically imported module'))).toBe(true);
    expect(isChunkLoadError(new Error('Unable to preload CSS for assets/index.css'))).toBe(true);
    expect(
      isChunkLoadError(
        new TypeError(
          'Failed to load module script: Expected a JavaScript module script but the server responded with a MIME type of "text/html".'
        )
      )
    ).toBe(true);
    expect(isChunkLoadError(new TypeError("'text/html' is not a valid JavaScript MIME type"))).toBe(true);
    expect(
      isChunkLoadError(
        new TypeError('Loading module from "https://elementarymath.org/assets/x.js" was blocked because of a disallowed MIME type')
      )
    ).toBe(true);

    const webpackLike = new Error('Loading chunk 42 failed');
    webpackLike.name = 'ChunkLoadError';
    expect(isChunkLoadError(webpackLike)).toBe(true);

    expect(isChunkLoadError('Failed to fetch dynamically imported module')).toBe(true);
  });

  it('returns false for unrelated errors and empty values', () => {
    expect(isChunkLoadError(null)).toBe(false);
    expect(isChunkLoadError(undefined)).toBe(false);
    expect(isChunkLoadError('')).toBe(false);
    expect(isChunkLoadError(new Error('Division by zero'))).toBe(false);
    expect(isChunkLoadError(42)).toBe(false);
  });

  it('renders children transparently when there is no error', () => {
    const html = renderToStaticMarkup(
      createElement(StudioErrorBoundary, {
        resetKey: '/grade-5',
        onGoHome: () => {},
        children: createElement('div', null, 'Grade 5 Hub'),
      })
    );
    expect(html).toContain('Grade 5 Hub');
    expect(html).not.toContain('role="alert"');
  });

  it('renders a classroom-friendly reload fallback without inline styles when error state is set', () => {
    const chunkBoundary = new StudioErrorBoundary({
      resetKey: '/grade-5',
      onGoHome: () => {},
      children: createElement('div', null, 'Hidden child'),
    });
    chunkBoundary.state = StudioErrorBoundary.getDerivedStateFromError(
      new TypeError('Failed to fetch dynamically imported module: https://elementarymath.org/assets/GradeHubPage.js')
    );

    const chunkHtml = renderToStaticMarkup(chunkBoundary.render() as ReactElement);
    expect(chunkHtml).toContain('role="alert"');
    expect(chunkHtml).toContain('This lesson needs a quick refresh');
    expect(chunkHtml).toContain('Reload Page');
    expect(chunkHtml).toContain('Try Again');
    expect(chunkHtml).toContain('Back to All Grades');
    expect(chunkHtml).not.toMatch(/\sstyle\s*=/i);

    const genericBoundary = new StudioErrorBoundary({
      resetKey: '/division',
      onGoHome: () => {},
      children: createElement('div', null, 'Hidden child'),
    });
    genericBoundary.state = StudioErrorBoundary.getDerivedStateFromError(new Error('Unexpected render bug'));

    const genericHtml = renderToStaticMarkup(genericBoundary.render() as ReactElement);
    expect(genericHtml).toContain('Something went wrong loading this page');
    expect(genericHtml).toContain('Reload Page');
    expect(genericHtml).toContain('Try Again');
    expect(genericHtml).toContain('Back to All Grades');
    expect(genericHtml).not.toMatch(/\sstyle\s*=/i);
  });

  it('returns null in silent mode when error state is set', () => {
    const silentBoundary = new StudioErrorBoundary({
      resetKey: '/grade-5',
      silent: true,
      children: createElement('div', null, 'Keypad'),
    });
    silentBoundary.state = StudioErrorBoundary.getDerivedStateFromError(
      new TypeError('Failed to fetch dynamically imported module')
    );
    expect(silentBoundary.render()).toBeNull();
  });

  it('clears error state when resetKey changes so navigating via AppHeader recovers cleanly', () => {
    const boundary = new StudioErrorBoundary({
      resetKey: '/#0',
      onGoHome: () => {},
      children: createElement('div', null, 'Home'),
    });
    boundary.state = StudioErrorBoundary.getDerivedStateFromError(
      new TypeError('Failed to fetch dynamically imported module')
    );

    let clearedState: { error: unknown } | null = null;
    boundary.setState = ((partial: { error: unknown }) => {
      clearedState = partial;
      boundary.state = { ...boundary.state, ...partial };
    }) as typeof boundary.setState;

    // Same resetKey should not clear error
    boundary.componentDidUpdate({ resetKey: '/#0', children: null });
    expect(clearedState).toBeNull();

    // Changing resetKey (e.g., same path with incremented Home-logo reset nonce /#0 -> /#1) clears error
    boundary.componentDidUpdate({ resetKey: '/#1', children: null });
    expect(clearedState).toEqual({ error: null });
    expect(boundary.state.error).toBeNull();
  });

  it('resets failed retryableLazy modules on recovery and silent unmount', async () => {
    const FailingComp = retryableLazy(async () => {
      throw new TypeError('Failed to fetch dynamically imported module');
    });
    const el = (FailingComp as unknown as (props: Record<string, never>) => ReactElement)({});
    const lazyType = el.type as unknown as { _init: (p: unknown) => unknown; _payload: unknown };
    try {
      await (lazyType._init(lazyType._payload) as Promise<unknown>);
    } catch {
      // expected
    }

    // Unmounting a silent boundary (e.g. toggling OnScreenKeypad off after a failed chunk) resets failed lazy modules
    const silentBoundary = new StudioErrorBoundary({
      resetKey: '/#0',
      silent: true,
      children: null,
    });
    silentBoundary.state = StudioErrorBoundary.getDerivedStateFromError(
      new TypeError('Failed to fetch dynamically imported module')
    );
    silentBoundary.componentWillUnmount();
    expect(resetFailedLazyModules()).toBe(0);
  });
});
