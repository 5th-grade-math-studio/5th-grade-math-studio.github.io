import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { STUDIO_ROUTE_LIST } from '../data/studioRoutes.ts';
import {
  CUSTOM_DEMO_TRICKY_CASES,
  createStudioHarnessController,
  runCustomDemoStepThroughAudit,
  type StudioHarnessController,
} from './studioBehavioralHarness.ts';

describe('Self-expanding Custom Demo Step-Through Sweep across all registered studios', () => {
  let controller: StudioHarnessController;

  beforeAll(async () => {
    controller = await createStudioHarnessController();
  });

  afterAll(() => {
    controller.teardown();
  });

  it('enforces exact sorted set equality between CUSTOM_DEMO_TRICKY_CASES and STUDIO_ROUTE_LIST', () => {
    const expectedRoutes = STUDIO_ROUTE_LIST.map((r) => r.path).sort();
    const caseRoutes = Object.keys(CUSTOM_DEMO_TRICKY_CASES).sort();

    const missing = expectedRoutes.filter((r) => !caseRoutes.includes(r));
    const extra = caseRoutes.filter((r) => !expectedRoutes.includes(r));
    expect({ missing, extra }).toEqual({ missing: [], extra: [] });
  });

  for (const route of STUDIO_ROUTE_LIST) {
    const tricky = CUSTOM_DEMO_TRICKY_CASES[route.path];
    const caseLabel = tricky?.label ?? route.path;

    it(`${route.path} [${caseLabel}] steps cleanly from Step 1 through the final step`, async () => {
      const result = await runCustomDemoStepThroughAudit(route.path, controller);
      expect(result.stepsVisited).toBeGreaterThanOrEqual(tricky?.minSteps ?? 1);
      expect(result.finalNarration).not.toMatch(/\b(?:NaN|undefined)\b|\[object Object\]/);
      expect(result.finalHtml).not.toMatch(/\sstyle\s*=/i);
    });
  }
});
