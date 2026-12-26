import { describe, expect, it } from 'vitest';
import { getModulesByCapability } from '../data/appRegistry.ts';
import { CURRICULUM_BY_GRADE } from '../data/curriculum.ts';
import { STUDIO_ROUTE_LIST } from '../data/studioRoutes.ts';
import {
  assertIntermediateNumbersInNarration,
  extractArithmeticEquationsAndVerify,
  hasStandaloneToken,
  runArithmeticChainAudit,
  type ArithmeticChainFailure,
} from './arithmeticChainAudit.ts';

function assertExactSortedSetEquality(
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

describe('Arithmetic-Chain Invariance Audit (R1 — Registry-Driven All Studios)', () => {
  it('catches synthetic equation mismatches, missing intermediate tokens, and boundary bugs', () => {
    // 1. Mismatched equation in narration (e.g. stale carry or wrong partial product)
    const badPartial = extractArithmeticEquationsAndVerify(
      'Multiply tens: 30 × 24 = 710, then add 12 to get 722.'
    );
    expect(badPartial.ok).toBe(false);
    expect(badPartial.failures.length).toBeGreaterThan(0);

    // 2. False division remainder statement
    const badDivRem = extractArithmeticEquationsAndVerify('Check: 14 ÷ 4 = 3 R 3');
    expect(badDivRem.ok).toBe(false);

    // 2b. False inequality in borrow/comparison narration
    const badIneq = extractArithmeticEquationsAndVerify(
      'Ones needs more (10 < 4). Regroup 1 from Tens (10 → 9).'
    );
    expect(badIneq.ok).toBe(false);

    // 3. Missing standalone intermediate token (should not substring-match "4" inside "14")
    expect(hasStandaloneToken('We regroup to get 14 ones.', '4')).toBe(false);
    expect(hasStandaloneToken('We regroup to get 14 ones and 4 tens.', '4')).toBe(true);

    const failures: ArithmeticChainFailure[] = [];
    assertIntermediateNumbersInNarration(
      'Multiply 40 × 30 = 1200.',
      ['1,200', '40'],
      { studioId: 'test', caseId: 'c1', stepIndex: 0 },
      failures
    );
    expect(failures).toEqual([]);

    assertIntermediateNumbersInNarration(
      'Borrow 1 ten so 13 − 5 = 8.',
      ['13', '9'],
      { studioId: 'test', caseId: 'c2', stepIndex: 1 },
      failures
    );
    expect(failures.length).toBe(1);
    expect(failures[0].category).toBe('intermediate-number-missing');
  });

  it('passes arithmetic-chain invariance across all Grades K–5 math 4-mode studios in APP_REGISTRY, STUDIO_ROUTE_LIST, and CURRICULUM_BY_GRADE', () => {
    const report = runArithmeticChainAudit();
    const math4ModeRegistryPaths = getModulesByCapability('has4Modes', 'math').map((m) => m.path);
    const math4ModeRoutePaths = STUDIO_ROUTE_LIST.filter(
      (r) => (r.domain ?? 'math') === 'math' && (r.capabilities?.has4Modes ?? true)
    ).map((r) => r.path);
    const curriculumPaths = Object.values(CURRICULUM_BY_GRADE).flatMap((curr) =>
      curr.units.flatMap((u) =>
        u.studios
          .filter((s) => (s.domain ?? curr.domain ?? 'math') === 'math' && (s.capabilities?.has4Modes ?? true))
          .map((s) => s.path)
      )
    );

    expect(report.studiosCovered).toBe(math4ModeRegistryPaths.length);
    assertExactSortedSetEquality(report.studioIds, math4ModeRegistryPaths, 'report.studioIds vs APP_REGISTRY math has4Modes');
    assertExactSortedSetEquality(report.studioIds, math4ModeRoutePaths, 'report.studioIds vs STUDIO_ROUTE_LIST');
    assertExactSortedSetEquality(report.studioIds, curriculumPaths, 'report.studioIds vs CURRICULUM_BY_GRADE');
    expect(report.casesChecked).toBeGreaterThan(400);
    expect(report.stepsChecked).toBeGreaterThan(1500);
    expect(report.failures).toEqual([]);
  });
});
