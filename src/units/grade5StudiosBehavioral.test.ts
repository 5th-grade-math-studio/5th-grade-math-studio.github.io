/// <reference types="vite/client" />
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { STUDIO_ROUTE_LIST } from '../data/studioRoutes.ts';
import {
  ALL_STUDIO_SPECS,
  createStudioHarnessController,
  GRADE_5_STUDIO_SPECS,
  verifyStudioBehavioralContract,
  type StudioComponent,
  type StudioHarnessController,
} from './studioBehavioralHarness.ts';

describe('Grade 5 studios behavioral contract & route registry completeness', () => {
  let controller: StudioHarnessController;

  beforeAll(async () => {
    controller = await createStudioHarnessController();
  });

  afterAll(() => {
    controller.teardown();
  });

  it('covers 100% of STUDIO_ROUTE_LIST entries with zero missing or duplicate paths', () => {
    const registryPaths = STUDIO_ROUTE_LIST.map((r) => r.path).sort();
    const specPaths = ALL_STUDIO_SPECS.map((s) => s.path).sort();
    expect(specPaths.length).toBeGreaterThan(0);
    expect(new Set(specPaths).size).toBe(specPaths.length);
    expect(specPaths).toHaveLength(STUDIO_ROUTE_LIST.length);
    expect(specPaths).toEqual(registryPaths);
  });

  for (const spec of GRADE_5_STUDIO_SPECS) {
    it(`${spec.exportName} (${spec.path}) passes mount, explore, 4-mode switching, demo, guided, sprint, tabs, and unmount`, async () => {
      const mod = (await import(/* @vite-ignore */ spec.modulePath)) as Record<
        string,
        StudioComponent
      >;
      const session = controller.mount(mod[spec.exportName]);
      verifyStudioBehavioralContract(session, spec);
    });
  }
});
