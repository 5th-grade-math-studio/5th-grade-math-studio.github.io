import { describe, expect, it } from 'vitest';
import {
  buildRoundingDemoSteps,
  generateG3Unit3SprintProblem,
  getAddSprintFeedback,
  getAddStepFeedback,
  getRoundingFeedback,
  getSubSprintFeedback,
  getSubStepFeedback,
  roundWithin1000,
  solveAddWithin1000,
  solveSubtractWithin1000,
  validateAddWithin1000,
  validateSubtractWithin1000,
  validateWholeInRange,
} from './g3AddSub1000.ts';
import { buildG3AddSub1000Worksheet } from '../units/g3-add-sub-1000/worksheet.ts';

describe('g3AddSub1000 rounding engine', () => {
  it('rounds numbers 1..999 to nearest 10 and 100 accurately', () => {
    const r1 = roundWithin1000(467, 10);
    expect(r1.lower).toBe(460);
    expect(r1.midpoint).toBe(465);
    expect(r1.upper).toBe(470);
    expect(r1.deciderDigit).toBe(7);
    expect(r1.direction).toBe('up');
    expect(r1.rounded).toBe(470);

    const r2 = roundWithin1000(467, 100);
    expect(r2.lower).toBe(400);
    expect(r2.midpoint).toBe(450);
    expect(r2.upper).toBe(500);
    expect(r2.deciderDigit).toBe(6);
    expect(r2.direction).toBe('up');
    expect(r2.rounded).toBe(500);

    const rLow = roundWithin1000(1, 10);
    expect(rLow.lower).toBe(0);
    expect(rLow.midpoint).toBe(5);
    expect(rLow.upper).toBe(10);
    expect(rLow.rounded).toBe(0);

    const rHigh = roundWithin1000(995, 10);
    expect(rHigh.isExactMidpoint).toBe(true);
    expect(rHigh.rounded).toBe(1000);

    const r999 = roundWithin1000(999, 100);
    expect(r999.lower).toBe(900);
    expect(r999.upper).toBe(1000);
    expect(r999.rounded).toBe(1000);
  });

  it('rounds exact midpoints up and throws outside 1..999', () => {
    const mid10 = roundWithin1000(745, 10);
    expect(mid10.isExactMidpoint).toBe(true);
    expect(mid10.direction).toBe('up');
    expect(mid10.rounded).toBe(750);

    const mid100 = roundWithin1000(350, 100);
    expect(mid100.isExactMidpoint).toBe(true);
    expect(mid100.direction).toBe('up');
    expect(mid100.rounded).toBe(400);

    expect(() => roundWithin1000(0, 10)).toThrow();
    expect(() => roundWithin1000(1000, 100)).toThrow();
  });

  it('builds 4 rounding demo steps and catches midpoint/wrong-place misconceptions', () => {
    const steps = buildRoundingDemoSteps(350, 100);
    expect(steps).toHaveLength(4);
    expect(steps[3].revealRounded).toBe(true);

    const resMid = roundWithin1000(350, 100);
    expect(getRoundingFeedback(resMid, '400').ok).toBe(true);
    expect(getRoundingFeedback(resMid, '300').kind).toBe('midpoint-down');

    const resPlace = roundWithin1000(467, 100);
    expect(getRoundingFeedback(resPlace, '470').kind).toBe('wrong-place');
    expect(getRoundingFeedback(resPlace, '400').kind).toBe('wrong-direction');
  });
});

describe('g3AddSub1000 addition engine', () => {
  it('validates addends within 10..999 and sum <= 1000', () => {
    expect(validateAddWithin1000(9, 50).valid).toBe(false);
    expect(validateAddWithin1000(500, 501).valid).toBe(false);
    expect(validateAddWithin1000(455, 545).valid).toBe(true);
    expect(validateWholeInRange('abc', 1, 999).valid).toBe(false);
  });

  it('solves multi-digit addition with carries and optional thousands column at 1,000', () => {
    const sol = solveAddWithin1000(348, 276);
    expect(sol.sum).toBe(624);
    expect(sol.hasThousands).toBe(false);
    expect(sol.steps.map((s) => s.place)).toEqual(['o', 't', 'h']);
    expect(sol.steps[0].carryOut).toBe(1);
    expect(sol.steps[1].carryIn).toBe(1);
    expect(sol.steps[1].carryOut).toBe(1);
    expect(sol.steps[2].resultDigit).toBe(6);

    const sol1000 = solveAddWithin1000(455, 545);
    expect(sol1000.sum).toBe(1000);
    expect(sol1000.hasThousands).toBe(true);
    expect(sol1000.columns.map((c) => c.place)).toEqual(['th', 'h', 't', 'o']);
    expect(sol1000.steps.map((s) => s.place)).toEqual(['o', 't', 'h', 'th']);
    expect(sol1000.steps[3].resultDigit).toBe(1);

    const sol2Digit = solveAddWithin1000(45, 38);
    expect(sol2Digit.sum).toBe(83);
    expect(sol2Digit.steps.map((s) => s.place)).toEqual(['o', 't']);
  });

  it('diagnoses forgot-carry and concatenated-sum mistakes in addition', () => {
    const sol = solveAddWithin1000(348, 276);
    const tensStep = sol.steps[1]; // 4 + 7 + 1 = 12 -> 2
    expect(getAddStepFeedback(tensStep, '1').kind).toBe('forgot-carry');
    expect(getAddStepFeedback(tensStep, '12').kind).toBe('concat-sum');
    const wrongFb = getAddStepFeedback(tensStep, '9');
    expect(wrongFb.ok).toBe(false);
    expect(wrongFb.kind).toBe('wrong');
    expect(wrongFb.message).not.toMatch(/try again/i);
    expect(wrongFb.message).not.toContain(`= ${tensStep.rawSum}`);
    expect(getAddStepFeedback(tensStep, '2').ok).toBe(true);

    expect(getAddSprintFeedback(sol, '614').kind).toBe('forgot-carry');
    expect(getAddSprintFeedback(sol, '624').ok).toBe(true);
  });
});

describe('g3AddSub1000 subtraction engine (including borrowing across zeros)', () => {
  it('validates 10 <= b < a <= 1000', () => {
    expect(validateSubtractWithin1000(300, 300).valid).toBe(false);
    expect(validateSubtractWithin1000(250, 300).valid).toBe(false);
    expect(validateSubtractWithin1000(500, 9).valid).toBe(false);
    expect(validateSubtractWithin1000(1000, 437).valid).toBe(true);
  });

  it('solves 500 - 264 with explicit cascading borrow across zeros (0 -> 10 -> 9)', () => {
    const sol = solveSubtractWithin1000(500, 264);
    expect(sol.difference).toBe(236);
    expect(sol.hasBorrowAcrossZero).toBe(true);
    expect(sol.hasThousands).toBe(false);

    // Step 1: borrow H->T (5->4, 0->10)
    expect(sol.steps[0].stepType).toBe('borrow');
    expect(sol.steps[0].topSnapshotAfter).toEqual({ h: 4, t: 10 });
    // Step 2: borrow T->O (10->9, 0->10)
    expect(sol.steps[1].stepType).toBe('borrow');
    expect(sol.steps[1].topSnapshotAfter).toEqual({ h: 4, t: 9, o: 10 });
    // Step 3: subtract ones 10 - 4 = 6
    expect(sol.steps[2].stepType).toBe('subtract');
    expect(sol.steps[2].resultDigit).toBe(6);
    // Step 4: subtract tens 9 - 6 = 3
    expect(sol.steps[3].stepType).toBe('subtract');
    expect(sol.steps[3].effectiveTop).toBe(9);
    expect(sol.steps[3].resultDigit).toBe(3);
    // Step 5: subtract hundreds 4 - 2 = 2
    expect(sol.steps[4].stepType).toBe('subtract');
    expect(sol.steps[4].effectiveTop).toBe(4);
    expect(sol.steps[4].resultDigit).toBe(2);
  });

  it('solves 703 - 348 and 1000 - 437 accurately across zeros', () => {
    const sol703 = solveSubtractWithin1000(703, 348);
    expect(sol703.difference).toBe(355);
    expect(sol703.hasBorrowAcrossZero).toBe(true);
    const onesSub = sol703.steps.find((s) => s.stepType === 'subtract' && s.place === 'o');
    const tensSub = sol703.steps.find((s) => s.stepType === 'subtract' && s.place === 't');
    expect(onesSub?.effectiveTop).toBe(13);
    expect(onesSub?.resultDigit).toBe(5);
    expect(tensSub?.effectiveTop).toBe(9);
    expect(tensSub?.resultDigit).toBe(5);

    const sol1000 = solveSubtractWithin1000(1000, 437);
    expect(sol1000.difference).toBe(563);
    expect(sol1000.hasThousands).toBe(true);
    expect(sol1000.hasBorrowAcrossZero).toBe(true);
    expect(sol1000.columns.map((c) => c.place)).toEqual(['th', 'h', 't', 'o']);
    const hSub = sol1000.steps.find((s) => s.stepType === 'subtract' && s.place === 'h');
    expect(hSub?.effectiveTop).toBe(9);
    expect(hSub?.resultDigit).toBe(5);
  });

  it('tracks intermediate crossed-out 10 history on across-zero double borrows (500 - 268, 1000 - 437)', () => {
    const sol500 = solveSubtractWithin1000(500, 268);
    expect(sol500.difference).toBe(232);
    expect(sol500.hasBorrowAcrossZero).toBe(true);
    // Step 1: H->T leaves T at 10 (not yet crossed out)
    expect(sol500.steps[0].topSnapshotAfter).toEqual({ h: 4, t: 10 });
    expect(sol500.steps[0].crossedIntermediate).toBeUndefined();
    // Step 2: T->O crosses out T=10 -> 9
    expect(sol500.steps[1].topSnapshotAfter).toEqual({ h: 4, t: 9, o: 10 });
    expect(sol500.steps[1].crossedIntermediate).toEqual({ t: 10 });
    expect(sol500.steps[2].crossedIntermediate).toEqual({ t: 10 });
    expect(sol500.columns.find((c) => c.place === 't')?.intermediateCrossedOut).toBe(10);
    expect(sol500.columns.find((c) => c.place === 'h')?.intermediateCrossedOut).toBeNull();
    expect(sol500.columns.find((c) => c.place === 'o')?.intermediateCrossedOut).toBeNull();

    const sol1000 = solveSubtractWithin1000(1000, 437);
    expect(sol1000.steps[0].topSnapshotAfter).toEqual({ th: 0, h: 10 });
    expect(sol1000.steps[0].crossedIntermediate).toBeUndefined();
    expect(sol1000.steps[1].topSnapshotAfter).toEqual({ th: 0, h: 9, t: 10 });
    expect(sol1000.steps[1].crossedIntermediate).toEqual({ h: 10 });
    expect(sol1000.steps[2].topSnapshotAfter).toEqual({ th: 0, h: 9, t: 9, o: 10 });
    expect(sol1000.steps[2].crossedIntermediate).toEqual({ h: 10, t: 10 });
    expect(sol1000.columns.find((c) => c.place === 'h')?.intermediateCrossedOut).toBe(10);
    expect(sol1000.columns.find((c) => c.place === 't')?.intermediateCrossedOut).toBe(10);
    expect(sol1000.columns.find((c) => c.place === 'o')?.intermediateCrossedOut).toBeNull();
  });

  it('diagnoses upside-down subtraction and leaving zero as 10 instead of 9', () => {
    const sol500 = solveSubtractWithin1000(500, 264);
    const onesSub = sol500.steps[2]; // 10 - 4 = 6 (orig 0, 4)
    expect(getSubStepFeedback(onesSub, '4').kind).toBe('upside-down-sub');

    const tensSub = sol500.steps[3]; // 9 - 6 = 3 (orig 0, effectiveTop 9)
    expect(getSubStepFeedback(tensSub, '4').kind).toBe('across-zero-10-trap');
    expect(getSubStepFeedback(tensSub, '3').ok).toBe(true);

    // Sprint diagnostics
    expect(getSubSprintFeedback(sol500, '364').kind).toBe('upside-down-sub'); // |5-2|, |0-6|, |0-4|
    expect(getSubSprintFeedback(sol500, '246').kind).toBe('across-zero-10-trap');
    expect(getSubSprintFeedback(sol500, '236').ok).toBe(true);
  });

  it('uses pre-borrow top digits in borrow narration inequalities (500 - 264, 900 - 10, 505 - 208)', () => {
    const s500 = solveSubtractWithin1000(500, 264);
    expect(s500.steps[0].narration).toContain('0 < 4');
    expect(s500.steps[1].narration).toContain('0 < 4');
    expect(s500.steps[1].narration).not.toContain('10 < 4');

    const s900 = solveSubtractWithin1000(900, 10);
    expect(s900.difference).toBe(890);
    expect(s900.steps[1].narration).toContain('0 < 1');
    expect(s900.steps[1].narration).not.toContain('10 < 1');

    const s505 = solveSubtractWithin1000(505, 208);
    expect(s505.difference).toBe(297);
    expect(s505.steps[0].narration).toContain('5 < 8');
    expect(s505.steps[1].narration).toContain('5 < 8');
    expect(s505.steps[1].narration).not.toContain('15 < 8');
  });
});

describe('g3AddSub1000 sprint generator', () => {
  it('generates valid problems across all three tabs and mixed mode', () => {
    for (const tab of ['rounding', 'addition', 'subtraction'] as const) {
      for (let i = 0; i < 6; i++) {
        const p = generateG3Unit3SprintProblem(tab, () => (i * 0.17) % 1);
        expect(p.tab).toBe(tab);
        expect(p.prompt.length).toBeGreaterThan(0);
        expect(Number(p.answer)).toBeGreaterThanOrEqual(0);
      }
    }
    const mixed = generateG3Unit3SprintProblem(undefined, () => 0.5);
    expect(['round', 'add', 'sub']).toContain(mixed.kind);
  });

  it('avoids consecutive sprint duplicates when prevKey is provided', () => {
    for (const tab of ['rounding', 'addition', 'subtraction'] as const) {
      let prevKey: string | undefined;
      for (let i = 0; i < 12; i++) {
        const p = generateG3Unit3SprintProblem(tab, () => 0.5, prevKey);
        expect(p.key).not.toBe(prevKey);
        prevKey = p.key;
      }
    }
  });
});

describe('buildG3AddSub1000Worksheet', () => {
  it('builds 6-8 unique problems covering round-10, round-100, add, and across-zero sub with fresh variation', () => {
    const s1 = buildG3AddSub1000Worksheet();
    const s2 = buildG3AddSub1000Worksheet();
    const s3 = buildG3AddSub1000Worksheet();

    for (const s of [s1, s2, s3]) {
      expect(s.problems.length).toBeGreaterThanOrEqual(6);
      expect(s.problems.length).toBeLessThanOrEqual(8);
      const prompts = s.problems.map((p) => p.prompt.trim());
      expect(new Set(prompts).size).toBe(prompts.length);
      for (const p of s.problems) {
        expect(p.answer.trim().length).toBeGreaterThan(0);
        expect(p.stepsSummary.trim().length).toBeGreaterThan(0);
        expect(p.visual.kind).toBe('g3-add-sub-1000');
      }
      const variants = s.problems.map((p) => (p.visual.kind === 'g3-add-sub-1000' ? p.visual.variant : ''));
      expect(variants).toContain('round-10');
      expect(variants).toContain('round-100');
      expect(variants).toContain('add');
      expect(variants).toContain('sub');
    }

    const sig = (spec: ReturnType<typeof buildG3AddSub1000Worksheet>) =>
      spec.problems.map((p) => `${p.prompt}::${p.answer}`).join('||');
    expect(sig(s1) !== sig(s2) || sig(s1) !== sig(s3)).toBe(true);
  });
});
