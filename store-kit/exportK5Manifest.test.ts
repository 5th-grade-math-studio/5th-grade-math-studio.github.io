import { describe, expect, it } from 'vitest';
import { MATH_GLOSSARY_ENTRIES } from '../src/data/mathGlossary.ts';
import { buildK5CurriculumManifest } from './exportK5Manifest.ts';

const FORBIDDEN_CONTENT_REGEX = /\b(?:ai|gemini|llm|amplify)\b|powered by ai/i;
const FORBIDDEN_COLOR_REGEX = /\bbg-amber-600\b|\b(?:bg|border|text|ring|accent)-orange-/;

function extractUrls(raw: string): string[] {
  return raw.match(/https?:\/\/[^\s"'<>)\]]+/gi) ?? [];
}

describe('store-kit K-5 curriculum manifest exporter', () => {
  it('exports deterministic complete K-5 metadata, glossary, and guardrails', () => {
    const first = buildK5CurriculumManifest();
    const second = buildK5CurriculumManifest();

    expect(JSON.stringify(first)).toBe(JSON.stringify(second));
    expect(first.schemaVersion).toBe('1.0.0');
    expect(first.totals).toEqual({
      gradeCount: 6,
      unitCount: 42,
      studioCount: 48,
      glossaryCount: MATH_GLOSSARY_ENTRIES.length,
      gradeRangeLabel: 'Grades K–5',
    });
    expect(first.guardrails.ccssAttribution).toContain('© Copyright 2010.');
    expect(first.guardrails.forbiddenTerms.length).toBeGreaterThanOrEqual(4);
    expect(first.manipulatives).toHaveLength(7);
    expect(first.workspaceReference.k2Kinds).toHaveLength(9);
  });

  it('covers all 6 grades (0..5) and 42 units with valid topics, problems, workspaces, and warm-ups', () => {
    const manifest = buildK5CurriculumManifest();
    expect(manifest.grades.map((g) => g.grade)).toEqual([0, 1, 2, 3, 4, 5]);

    for (const grade of manifest.grades) {
      expect(grade.label).not.toContain('Grade 0');
      expect(grade.exitTicketMixedTopic).not.toContain('g0-');
      expect(grade.earlyReaderDefault).toBe(grade.grade <= 2);
      expect(grade.units).toHaveLength(7);
      expect(grade.hubUrl).toMatch(/^https:\/\/elementarymath\.org\/#\/grade-(?:k|[1-5])$/);

      for (const unit of grade.units) {
        expect(unit.exitTicketTopic).not.toContain('g0-');
        expect(unit.studios.length).toBeGreaterThanOrEqual(1);
        expect(unit.sampleProblems).toHaveLength(4);

        const prompts = new Set(unit.sampleProblems.map((p) => p.prompt));
        expect(prompts.size, `Duplicate prompts in ${unit.exitTicketTopic}`).toBe(4);

        let hasWorkspace = false;
        for (const p of unit.sampleProblems) {
          expect(p.prompt.trim().length).toBeGreaterThan(0);
          expect(p.hint.trim().length).toBeGreaterThan(0);
          expect(p.expectedDisplay.trim().length).toBeGreaterThan(0);
          if (p.printVisual || p.pdfWorkspace) {
            hasWorkspace = true;
          }
        }
        expect(hasWorkspace, `Missing workspace for ${unit.exitTicketTopic}`).toBe(true);
        expect(unit.sampleWarmUps).toHaveLength(2);
      }
    }
  });

  it('keeps content sections free of forbidden terms, unsafe colors, and external URLs', () => {
    const manifest = buildK5CurriculumManifest();
    const contentJson = JSON.stringify({
      designSystem: manifest.designSystem,
      manipulatives: manifest.manipulatives,
      workspaceReference: manifest.workspaceReference,
      grades: manifest.grades,
      glossary: manifest.glossary,
    });

    expect(contentJson).not.toMatch(FORBIDDEN_CONTENT_REGEX);
    expect(contentJson).not.toMatch(FORBIDDEN_COLOR_REGEX);

    const urls = extractUrls(JSON.stringify(manifest));
    expect(urls.length).toBeGreaterThan(48);
    for (const url of urls) {
      expect(url.startsWith('https://elementarymath.org'), `Unexpected URL: ${url}`).toBe(true);
    }
  });
});
