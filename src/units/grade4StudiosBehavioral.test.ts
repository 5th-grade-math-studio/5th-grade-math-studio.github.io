/// <reference types="vite/client" />
import { afterAll, beforeAll, describe, it } from 'vitest';
import {
  createStudioHarnessController,
  GRADE_4_STUDIO_SPECS,
  verifyStudioBehavioralContract,
  type StudioComponent,
  type StudioHarnessController,
} from './studioBehavioralHarness.ts';

describe('Grade 4 studios behavioral contract (7/7)', () => {
  let controller: StudioHarnessController;

  beforeAll(async () => {
    controller = await createStudioHarnessController();
  });

  afterAll(() => {
    controller.teardown();
  });

  for (const spec of GRADE_4_STUDIO_SPECS) {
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
