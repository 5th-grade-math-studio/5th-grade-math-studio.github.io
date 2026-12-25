import { describe, expect, it } from 'vitest';
import { GRADE_LIST } from './curriculum.ts';
import {
  MATH_GLOSSARY_ENTRIES,
  filterGlossaryEntries,
  normalizeGlossaryText,
} from './mathGlossary.ts';

describe('mathGlossary data and filtering', () => {
  it('covers all 42 units across Grades K–5 with at least 3 entries per unit and valid studioPaths', () => {
    const validStudiosByGradeUnit = new Map<string, Set<string>>();
    for (const grade of GRADE_LIST) {
      for (const unit of grade.units) {
        validStudiosByGradeUnit.set(
          `${grade.grade}-${unit.unitNumber}`,
          new Set(unit.studios.map((s) => s.path))
        );
      }
    }

    expect(validStudiosByGradeUnit.size).toBe(42);

    const seenIds = new Set<string>();
    const countPerUnit = new Map<string, number>();

    for (const entry of MATH_GLOSSARY_ENTRIES) {
      expect(seenIds.has(entry.id), `Duplicate glossary id: ${entry.id}`).toBe(false);
      seenIds.add(entry.id);

      expect(entry.termEn.trim().length).toBeGreaterThan(0);
      expect(entry.termEs.trim().length).toBeGreaterThan(0);
      expect(entry.defEn.trim().length).toBeGreaterThan(0);
      expect(entry.defEs.trim().length).toBeGreaterThan(0);
      expect(entry.example.trim().length).toBeGreaterThan(0);
      expect(entry.unitRefs.length).toBeGreaterThan(0);

      const combined = `${entry.termEn} ${entry.termEs} ${entry.defEn} ${entry.defEs} ${entry.example}`;
      expect(combined).not.toMatch(/\b(?:AI|Gemini|LLM)\b|Powered by AI/i);

      for (const ref of entry.unitRefs) {
        const key = `${ref.grade}-${ref.unitNumber}`;
        const validPaths = validStudiosByGradeUnit.get(key);
        expect(validPaths, `Unknown grade/unit ${key} in entry ${entry.id}`).toBeDefined();
        expect(
          validPaths!.has(ref.studioPath),
          `Invalid studioPath ${ref.studioPath} for ${key} in entry ${entry.id}`
        ).toBe(true);
        countPerUnit.set(key, (countPerUnit.get(key) ?? 0) + 1);
      }
    }

    for (const key of validStudiosByGradeUnit.keys()) {
      expect(countPerUnit.get(key) ?? 0, `Unit ${key} must have at least 3 glossary entries`).toBeGreaterThanOrEqual(3);
    }
  });

  it('normalizes accents and diacritics in normalizeGlossaryText', () => {
    expect(normalizeGlossaryText('  Fracción  ')).toBe('fraccion');
    expect(normalizeGlossaryText('Ángulo Recto')).toBe('angulo recto');
    expect(normalizeGlossaryText('Décima · Centésima')).toBe('decima · centesima');
  });

  it('filters entries by grade, unitNumber, and accent-insensitive query across EN/ES/example', () => {
    expect(filterGlossaryEntries(MATH_GLOSSARY_ENTRIES)).toHaveLength(MATH_GLOSSARY_ENTRIES.length);

    const gku1 = filterGlossaryEntries(MATH_GLOSSARY_ENTRIES, { grade: 0, unitNumber: 1 });
    expect(gku1.length).toBeGreaterThanOrEqual(3);
    expect(gku1.every((e) => e.unitRefs.some((r) => r.grade === 0 && r.unitNumber === 1))).toBe(true);

    const g4u1 = filterGlossaryEntries(MATH_GLOSSARY_ENTRIES, { grade: 4, unitNumber: 1 });
    expect(g4u1.length).toBeGreaterThanOrEqual(3);
    expect(g4u1.every((e) => e.unitRefs.some((r) => r.grade === 4 && r.unitNumber === 1))).toBe(true);

    // Accent-insensitive Spanish term match ("fraccion" -> "Fracción", etc.)
    const fracMatches = filterGlossaryEntries(MATH_GLOSSARY_ENTRIES, { query: 'fraccion' });
    expect(fracMatches.some((e) => e.id === 'fraction')).toBe(true);
    expect(fracMatches.some((e) => e.id === 'unit-fraction')).toBe(true);

    // Accent-insensitive uppercase Spanish match ("ANGULO" -> "Ángulo...")
    const angleMatches = filterGlossaryEntries(MATH_GLOSSARY_ENTRIES, { query: 'ANGULO' });
    expect(angleMatches.some((e) => e.id === 'right-angle')).toBe(true);

    // Spanish definition match ("cociente")
    const quotientMatches = filterGlossaryEntries(MATH_GLOSSARY_ENTRIES, { query: 'cociente' });
    expect(quotientMatches.some((e) => e.id === 'quotient')).toBe(true);

    // Example match
    const exampleMatches = filterGlossaryEntries(MATH_GLOSSARY_ENTRIES, { query: '768 ÷ 24' });
    expect(exampleMatches.length).toBeGreaterThanOrEqual(1);
    expect(exampleMatches.some((e) => e.id === 'quotient')).toBe(true);
  });
});
