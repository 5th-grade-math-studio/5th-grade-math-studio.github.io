import { describe, expect, it } from 'vitest';
import { buildWordProblem, type WordProblemSpec } from './wordProblems.ts';

describe('wordProblems generator', () => {
  const cases: WordProblemSpec[] = [
    { kind: 'box-division', dividend: 768, divisor: 24 },
    { kind: 'whole-multiply', a: 34, b: 26 },
    { kind: 'fractions-division', sub: 'fair-share', a: 3, b: 4 },
    { kind: 'fractions-division', sub: 'whole-frac', w: 3, n: 2, d: 5 },
    { kind: 'fractions-ops', sub: 'area', aLabel: '2/3', bLabel: '3/4' },
    { kind: 'fractions-ops', sub: 'scaling', startValue: '8', factorLabel: '3/4' },
    { kind: 'fractions-ops', sub: 'unit-div', divKind: 'whole-by-unit', whole: 3, unitDen: 4 },
    { kind: 'fractions-ops', sub: 'unit-div', divKind: 'unit-by-whole', whole: 4, unitDen: 3 },
    { kind: 'powers-of-ten', sub: 'exponents', input: '4.75', op: 'mul', exp: 2, powerSymbol: '10²' },
    { kind: 'powers-of-ten', sub: 'exponents', input: '540', op: 'div', exp: 3, powerSymbol: '10³' },
    { kind: 'powers-of-ten', sub: 'metric', value: '3.4', fromUnit: 'm', toUnit: 'cm', op: 'mul', exp: 2 },
    { kind: 'coordinate-plane', sub: 'plot', x: 3, y: 7 },
    { kind: 'coordinate-plane', sub: 'shapes', shapeName: 'Rectangle', missingLabel: 'D' },
    { kind: 'coordinate-plane', sub: 'patterns', ruleLabel: 'y = 2x', ruleX: 'Start 0, +1', ruleY: 'Start 0, +2' },
    { kind: 'volume', l: 4, w: 3, h: 2 },
    { kind: 'volume', l: 4, w: 3, h: 2, isComposite: true, secondLabel: '2 × 3 × 5' },
    { kind: 'decimals-add-sub', op: 'add', a: '3.45', b: '1.8' },
    { kind: 'decimals-add-sub', op: 'sub', a: '5.2', b: '1.75' },
    { kind: 'decimals-multiply', a: '0.4', b: '0.6' },
    { kind: 'decimals-divide', dividend: '3.75', divisor: '0.25' },
  ];

  it('produces valid scenarios with verbatim clue phrases for every studio kind', () => {
    for (const spec of cases) {
      const result = buildWordProblem(spec);
      expect(result.scenario.length).toBeGreaterThan(25);
      expect(result.clueReason.length).toBeGreaterThan(15);
      expect(result.cluePhrases.length).toBeGreaterThan(0);
      expect(result.scenario).not.toMatch(/\d+\.\d{5,}/);
      for (const phrase of result.cluePhrases) {
        expect(result.scenario).toContain(phrase);
      }
    }
  });

  it('fixes fair-share wording cleanly with no awkward placeholder', () => {
    const res = buildWordProblem({ kind: 'fractions-division', sub: 'fair-share', a: 3, b: 4 });
    expect(res.scenario).not.toContain('— wait');
  });

  it('uses continuous ribbon context for box division with remainders and crates for exact division', () => {
    const exact = buildWordProblem({ kind: 'box-division', dividend: 768, divisor: 24 });
    expect(exact.scenario).toContain('books');
    const rem = buildWordProblem({ kind: 'box-division', dividend: 857, divisor: 32 });
    expect(rem.scenario).toContain('meters of craft ribbon');
    expect(rem.scenario).toContain('fraction of a meter');
  });
});
