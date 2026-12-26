/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import {
  inspectTextForNarrationIssues,
  runNarrationAudit,
  runSpanishSpeechHygieneAudit,
  runSpeechHygieneAudit,
  scanFalsyZeroGradePatterns,
  scanUnsafeArticleInterpolations,
} from './narrationAudit.ts';

const nonTestSrcSources = import.meta.glob<string>(
  [
    '../**/*.ts',
    '../**/*.tsx',
    '../../server/src/**/*.ts',
    '../../store-kit/**/*.ts',
    '!../**/*.test.ts',
    '!../**/*.test.tsx',
    '!../../server/src/**/*.test.ts',
    '!../../store-kit/**/*.test.ts',
    '!../../store-kit/out/**',
  ],
  { query: '?raw', import: 'default', eager: true }
);

describe('narration, copy hygiene, and falsy-zero GradeId audit', () => {
  it('flags synthetic hedged phrasing, placeholder plurals, singular/plural bugs, broken interpolation, and forbidden copy', () => {
    const hedged = inspectTextForNarrationIssues(
      'Start at 59 and move 1 step forward (to the right, or down to the start of the next row) to land on 60.',
      'synthetic-hedged'
    );
    expect(hedged.some((f) => f.rule === 'hedged-chart120-wrap')).toBe(true);

    const placeholder = inspectTextForNarrationIssues('Shift 1 place(s) to the left.', 'synthetic-placeholder');
    expect(placeholder.some((f) => f.rule === 'placeholder-plural')).toBe(true);

    const layers = inspectTextForNarrationIssues('Stack 1 layers tall.', 'synthetic-layers');
    expect(layers.some((f) => f.rule === 'singular-plural-noun')).toBe(true);

    const landAmber = inspectTextForNarrationIssues(
      'Maya shakes and spills 10 counters: 1 land amber and the rest land rose.',
      'synthetic-land'
    );
    expect(landAmber.some((f) => f.rule === 'singular-plural-noun')).toBe(true);

    const broken = inspectTextForNarrationIssues('Count undefined apples and NaN pears.', 'synthetic-broken');
    expect(broken.some((f) => f.rule === 'broken-interpolation')).toBe(true);

    const aiCopy = inspectTextForNarrationIssues('Powered by AI tutoring', 'synthetic-ai');
    expect(aiCopy.some((f) => f.rule === 'forbidden-ai-or-trademark')).toBe(true);

    const storeLink = inspectTextForNarrationIssues(
      'Buy on https://elementarymathstudio.gumroad.com/l/demo',
      'synthetic-store'
    );
    expect(storeLink.some((f) => f.rule === 'forbidden-store-link')).toBe(true);

    // Legitimate math idioms must not false-positive
    expect(inspectTextForNarrationIssues('1 tens rod and 1 ones place make 11.', 'clean-pv')).toEqual([]);
    expect(inspectTextForNarrationIssues('Compare using <, =, or >.', 'clean-cmp')).toEqual([]);
    expect(inspectTextForNarrationIssues('1 lands amber and the rest land rose.', 'clean-land')).toEqual([]);
  });

  it('flags synthetic falsy-zero GradeId patterns (including || and aliased identifiers) and ignores safe checks', () => {
    const bad = scanFalsyZeroGradePatterns({
      './bad.ts': [
        'if (grade) return true;',
        'if (!gradeId) return false;',
        'const label = selectedGrade ? "hi" : "k";',
        'const g = targetGrade || 5;',
        'const id = `g${parsedGrade}-unit-1`;',
        'const x = item.grade || 1;',
      ].join('\n'),
    });
    expect(bad.map((f) => f.pattern)).toEqual([
      'falsy-if-grade',
      'falsy-not-grade',
      'falsy-ternary-grade',
      'falsy-or-grade',
      'g0-template-prefix',
      'falsy-or-grade',
    ]);

    const good = scanFalsyZeroGradePatterns({
      './good.ts': [
        'if (grade !== undefined) return true;',
        'if (gradeId === undefined) return false;',
        'const g = selectedGrade ?? 5;',
        'const id = getGradeRoutePrefix(targetGrade);',
        'const ok = g === grade || g === 0;',
        '// comment: if (grade) never triggers',
      ].join('\n'),
    });
    expect(good).toEqual([]);
  });

  it('passes live repository narration, grammar, and copy audit with zero findings', () => {
    const report = runNarrationAudit();
    expect(report.checked).toBeGreaterThan(10_000);
    expect(report.findings).toEqual([]);
  });

  it('finds zero falsy-zero GradeId bugs across all non-test src/, server/src/, and store-kit/ files', () => {
    expect(Object.keys(nonTestSrcSources).some((k) => k.includes('server/src/'))).toBe(true);
    expect(Object.keys(nonTestSrcSources).some((k) => k.includes('store-kit/'))).toBe(true);
    const findings = scanFalsyZeroGradePatterns(nonTestSrcSources);
    expect(findings).toEqual([]);
  });

  it('produces clean spoken read-aloud output with zero raw tally/math/blank symbol leaks (EN & ES)', () => {
    const speechEs = runSpanishSpeechHygieneAudit();
    expect(speechEs.checked).toBeGreaterThan(100);
    expect(speechEs.findings).toEqual([]);

    const speech = runSpeechHygieneAudit();
    expect(speech.checked).toBeGreaterThan(500 + speechEs.checked);
    expect(speech.findings).toEqual([]);
  });

  it('catches unsafe raw a/an template interpolations while allowing grammar helpers, SVG arcs, and Spanish fields', () => {
    const bad = scanUnsafeArticleInterpolations({
      'src/example.ts': [
        'const s1 = `Draw a ${shape}.`;',
        'const s2 = `Find the area of a ${rows} × ${cols} box.`;',
        'const s3 = `Draw ${articlePhrase(shape)}.`;',
        'const s4 = `promptEs: `De 0 a ${end}``;',
        'const s5 = `.path(`M ${x} ${y} A ${r} ${r} 0 0 1 ${x2} ${y2} Z`)`;',
      ].join('\n'),
    });
    expect(bad).toHaveLength(2);
    expect(bad[0].line).toBe(1);
    expect(bad[1].line).toBe(2);
  });

  it('finds zero unsafe raw a/an template interpolations across all non-test src/, server/src/, and store-kit/ files', () => {
    const findings = scanUnsafeArticleInterpolations(nonTestSrcSources);
    expect(findings).toEqual([]);
  });
});
