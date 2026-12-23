import { createElement, type ReactElement } from 'react';
import { describe, expect, it } from 'vitest';
import { resetFailedLazyModules, retryableLazy } from './retryableLazy.ts';

interface LazyInternals {
  _init: (payload: unknown) => unknown;
  _payload: unknown;
}

function triggerLazyLoad(element: ReactElement): Promise<unknown> | unknown {
  const lazyType = element.type as unknown as LazyInternals;
  try {
    return lazyType._init(lazyType._payload);
  } catch (thrown) {
    if (thrown && typeof (thrown as PromiseLike<unknown>).then === 'function') {
      return thrown;
    }
    throw thrown;
  }
}

describe('retryableLazy', () => {
  it('marks rejected imports as failed without looping, and retries cleanly after resetFailedLazyModules()', async () => {
    let attempts = 0;
    const DemoComponent = ({ label }: { label: string }) => createElement('div', null, label);

    const LazyDemo = retryableLazy(async () => {
      attempts += 1;
      if (attempts === 1) {
        throw new TypeError('Failed to fetch dynamically imported module: https://elementarymath.org/assets/demo.js');
      }
      return { default: DemoComponent };
    });

    // First attempt rejects
    const firstEl = (LazyDemo as unknown as (props: { label: string }) => ReactElement)({ label: 'v1' });
    await expect(triggerLazyLoad(firstEl)).rejects.toThrow('Failed to fetch dynamically imported module');
    expect(attempts).toBe(1);

    // Re-rendering BEFORE reset reuses the rejected wrapper (no infinite retry loop during Suspense unwinding)
    const beforeResetEl = (LazyDemo as unknown as (props: { label: string }) => ReactElement)({ label: 'v1' });
    expect(beforeResetEl.type).toBe(firstEl.type);
    expect(() => triggerLazyLoad(beforeResetEl)).toThrow('Failed to fetch dynamically imported module');
    expect(attempts).toBe(1);

    // Resetting failed modules replaces ONLY failed wrappers
    expect(resetFailedLazyModules()).toBeGreaterThanOrEqual(1);
    expect(resetFailedLazyModules()).toBe(0);

    // Next attempt gets a fresh lazy wrapper and succeeds
    const retryEl = (LazyDemo as unknown as (props: { label: string }) => ReactElement)({ label: 'v2' });
    expect(retryEl.type).not.toBe(firstEl.type);
    await triggerLazyLoad(retryEl);
    const resolved = triggerLazyLoad(retryEl);
    expect(resolved).toBe(DemoComponent);
    expect(attempts).toBe(2);

    // Subsequent reset does not discard successfully loaded modules
    expect(resetFailedLazyModules()).toBe(0);
    const afterSuccessEl = (LazyDemo as unknown as (props: { label: string }) => ReactElement)({ label: 'v3' });
    expect(afterSuccessEl.type).toBe(retryEl.type);
  });
});
