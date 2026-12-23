import {
  createElement,
  lazy,
  type ComponentProps,
  type ComponentType,
  type LazyExoticComponent,
} from 'react';

interface LazyEntry {
  failed: boolean;
  reset: () => void;
}

const registeredEntries = new Set<LazyEntry>();

/**
 * Resets any retryableLazy() wrappers whose previous import() rejected so the
 * next mount or retry performs a fresh dynamic import instead of re-throwing
 * React.lazy's permanently cached rejected promise.
 */
export function resetFailedLazyModules(): number {
  let resetCount = 0;
  for (const entry of registeredEntries) {
    if (entry.failed) {
      entry.reset();
      resetCount += 1;
    }
  }
  return resetCount;
}

/**
 * Drop-in wrapper around React.lazy() that tracks rejected imports without
 * mutating the lazy wrapper during Suspense unwinding (avoiding infinite retry
 * loops), while allowing StudioErrorBoundary recovery actions to clear failed
 * entries cleanly.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function retryableLazy<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>
): ComponentType<ComponentProps<T>> {
  let current: LazyExoticComponent<T>;

  const createLazy = (): LazyExoticComponent<T> =>
    lazy(() =>
      factory().catch((error: unknown) => {
        entry.failed = true;
        throw error;
      })
    );

  const entry: LazyEntry = {
    failed: false,
    reset() {
      entry.failed = false;
      current = createLazy();
    },
  };

  current = createLazy();
  registeredEntries.add(entry);

  function RetryableLazy(props: ComponentProps<T>) {
    return createElement(current, props);
  }
  RetryableLazy.displayName = 'RetryableLazy';

  return RetryableLazy;
}
