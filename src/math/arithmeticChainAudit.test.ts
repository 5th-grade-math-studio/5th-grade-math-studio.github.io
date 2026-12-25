import { describe, expect, it } from 'vitest';
import {
  assertIntermediateNumbersInNarration,
  extractArithmeticEquationsAndVerify,
  hasStandaloneToken,
  runArithmeticChainAudit,
  type ArithmeticChainFailure,
} from './arithmeticChainAudit.ts';

describe('Arithmetic-Chain Invariance Audit (R1 — All 48 Studios)', () => {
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

  it('passes arithmetic-chain invariance across all 48 Grades K–5 studios', () => {
    const report = runArithmeticChainAudit();
    expect(report.studiosCovered).toBe(48);
    expect(report.casesChecked).toBeGreaterThan(400);
    expect(report.stepsChecked).toBeGreaterThan(1500);
    expect(report.failures).toEqual([]);
  });
});
