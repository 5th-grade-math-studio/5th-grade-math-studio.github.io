/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import { GRADE_LIST, type GradeId } from '../data/curriculum.ts';
import { EXIT_TICKET_TOPICS } from '../math/exitTicket.ts';
import curriculumSearchSource from './curriculumSearch.ts?raw';
import {
  CURRICULUM_SEARCH_INDEX,
  normalizeCcssCode,
  normalizeSearchText,
  searchCurriculum,
  tokenizeSearchQuery,
} from './curriculumSearch.ts';

describe('curriculumSearch', () => {
  describe('CURRICULUM_SEARCH_INDEX completeness & exitTicketTopic mapping', () => {
    it('indexes all 42 units and 48 studios (7 Kindergarten, 7 Grade 1, 7 Grade 2, 8 Grade 3, 7 Grade 4, 12 Grade 5)', () => {
      const expectedStudioCount = GRADE_LIST.reduce(
        (sum, grade) => sum + grade.units.reduce((uSum, unit) => uSum + unit.studios.length, 0),
        0
      );
      const uniqueUnits = new Set(
        CURRICULUM_SEARCH_INDEX.map((item) => `${item.grade}:${item.unitNumber}`)
      );

      expect(uniqueUnits.size).toBe(42);
      expect(expectedStudioCount).toBe(48);
      expect(CURRICULUM_SEARCH_INDEX).toHaveLength(48);

      const counts: Partial<Record<GradeId, number>> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
      for (const item of CURRICULUM_SEARCH_INDEX) {
        counts[item.grade] = (counts[item.grade] ?? 0) + 1;
      }

      expect(counts).toEqual({ 0: 7, 1: 7, 2: 7, 3: 8, 4: 7, 5: 12 });
    });

    it('maps every studio exitTicketTopic to a matching EXIT_TICKET_TOPICS entry with grade and unit number', () => {
      const topicsById = new Map(EXIT_TICKET_TOPICS.map((topic) => [topic.id, topic]));

      for (const item of CURRICULUM_SEARCH_INDEX) {
        const expectedTopicId =
          item.grade === 5
            ? `unit-${item.unitNumber}`
            : item.grade === 0
              ? `gk-unit-${item.unitNumber}`
              : `g${item.grade}-unit-${item.unitNumber}`;

        expect(item.exitTicketTopic).toBe(expectedTopicId);

        const topicMeta = topicsById.get(item.exitTicketTopic as (typeof EXIT_TICKET_TOPICS)[number]['id']);
        expect(topicMeta, `Expected EXIT_TICKET_TOPICS entry for ${item.exitTicketTopic}`).toBeDefined();
        expect(topicMeta!.grade).toBe(item.grade);
        expect(topicMeta!.shortLabel).toBe(`Unit ${item.unitNumber}`);
      }
    });

    it('does not import exitTicket.ts or any src/units module into src/utils/curriculumSearch.ts', () => {
      expect(curriculumSearchSource).not.toMatch(/from\s+['"][^'"]*exitTicket/i);
      expect(curriculumSearchSource).not.toContain('exitTicket.ts');
      expect(curriculumSearchSource).not.toMatch(/['"]\.\.\/units\//);
      expect(curriculumSearchSource).not.toMatch(/src\/units\//);
    });
  });

  describe('normalization and tokenization helpers', () => {
    it('normalizes ×/x, ÷//, en/em dashes, whitespace, and case in normalizeSearchText', () => {
      expect(normalizeSearchText('  10×10   Grids  ')).toBe('10x10 grids');
      expect(normalizeSearchText('Whole × Fraction')).toBe('whole x fraction');
      expect(normalizeSearchText('  a ÷ b  ')).toBe('a / b');
      expect(normalizeSearchText('3.OA.A.1–3')).toBe('3.oa.a.1-3');
      expect(normalizeSearchText('0—3   Number\tLine')).toBe('0-3 number line');
    });

    it('normalizes CCSS codes across dots, spaces, hyphens, and slashes in normalizeCcssCode', () => {
      expect(normalizeCcssCode('5.NBT.B.6')).toBe('5nbtb6');
      expect(normalizeCcssCode('5 nbt b 6')).toBe('5nbtb6');
      expect(normalizeCcssCode('5nbtb6')).toBe('5nbtb6');
      expect(normalizeCcssCode('3.OA.A.1–3')).toBe('3oaa13');
      expect(normalizeCcssCode('4.NBT.A / 4.NF.C')).toBe('4nbta4nfc');
      expect(normalizeCcssCode('K.CC.A.1')).toBe('kcca1');
      expect(normalizeCcssCode('1.OA.C.6')).toBe('1oac6');
      expect(normalizeCcssCode('2.NBT.B.5')).toBe('2nbtb5');
    });

    it('tokenizes queries while preserving internal dots, slashes, and hyphens', () => {
      expect(tokenizeSearchQuery('   ')).toEqual([]);
      expect(tokenizeSearchQuery('  "5.NBT.B.6", (1/2)  3.OA.A.1–3;  ')).toEqual([
        '5.nbt.b.6',
        '1/2',
        '3.oa.a.1-3',
      ]);
      expect(tokenizeSearchQuery('10×10  ×10/÷10')).toEqual(['10x10', 'x10//10']);
    });
  });

  describe('case-insensitive multi-token queries across CCSS, titles, skills, units, and grades', () => {
    it('returns empty results for empty or whitespace-only queries', () => {
      for (const q of ['', '   ', '\t\n']) {
        const res = searchCurriculum(q);
        expect(res.tokens).toEqual([]);
        expect(res.matches).toEqual([]);
        expect(res.totalMatchesAllGrades).toBe(0);
        expect(res.countsByGrade).toEqual({ 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 });
        expect(res.otherGradeMatches).toBe(0);
      }
    });

    it.each([
      ['5.NBT.B.6', '/division'],
      ['5nbtb6', '/division'],
      ['5.nbt.b.6', '/division'],
      ['3.MD.C.7', '/g3/unit-2/area-multiplication'],
      ['4.OA.B.4', '/g4/unit-1/factors-multiples'],
    ])('matches exact CCSS query "%s" to %s', (query, expectedPath) => {
      const res = searchCurriculum(query);
      expect(res.matches.length).toBeGreaterThan(0);
      expect(res.matches[0].path).toBe(expectedPath);
      expect(res.matches[0].tier).toBe('exact-ccss');
    });

    it('matches prefix CCSS queries such as "4.NF" across Grade 4 fraction studios', () => {
      const res = searchCurriculum('4.nf');
      const paths = res.matches.map((m) => m.path);

      expect(paths).toContain('/g4/unit-2/fraction-equivalence');
      expect(paths).toContain('/g4/unit-3/fraction-operations');
      expect(paths).toContain('/g4/unit-4/place-value-decimals');
      expect(res.matches.every((m) => m.tier === 'prefix-ccss')).toBe(true);
    });

    it('matches studio titles, skills, units, and grade aliases case-insensitively with AND semantics', () => {
      const boxDiv = searchCurriculum('BOX division');
      expect(boxDiv.matches[0]?.path).toBe('/division');
      expect(boxDiv.matches[0]?.tier).toBe('title');
      expect(boxDiv.matches.map((m) => m.path)).toEqual(
        expect.arrayContaining(['/division', '/g4/unit-6/multi-digit-ops', '/decimals/divide'])
      );

      const areaModel = searchCurriculum('Area Model');
      expect(areaModel.matches.map((m) => m.path)).toEqual(
        expect.arrayContaining(['/unit-4/multiply', '/g4/unit-6/multi-digit-ops'])
      );

      const protractor = searchCurriculum('PROTRACTOR');
      expect(protractor.matches.map((m) => m.path)).toEqual(['/g4/unit-7/angles-shapes']);

      const rounding = searchCurriculum('rounding');
      expect(rounding.matches.map((m) => m.path)).toEqual(
        expect.arrayContaining([
          '/g3/unit-3/add-sub-1000',
          '/g4/unit-4/place-value-decimals',
          '/decimals/place-value',
        ])
      );

      const unit4 = searchCurriculum('unit 4');
      expect(unit4.matches.length).toBe(7);
      expect(unit4.matches.every((m) => m.unitNumber === 4)).toBe(true);

      for (const gradeQuery of ['grade 4', 'g4', '4th']) {
        const gradeRes = searchCurriculum(gradeQuery);
        expect(gradeRes.matches).toHaveLength(7);
        expect(gradeRes.matches.every((m) => m.grade === 4)).toBe(true);
      }

      const multiToken = searchCurriculum('grade 4 unit 6 area model');
      expect(multiToken.matches.map((m) => m.path)).toEqual(['/g4/unit-6/multi-digit-ops']);
    });

    it('matches punctuation-normalized queries (10x10 / 10×10, a / b / a ÷ b, 0-3 / 0–3, 3.OA.A.1-3 / 3.OA.A.1–3)', () => {
      const grid10x10 = searchCurriculum('10x10');
      const grid10mul10 = searchCurriculum('10×10');
      expect(grid10x10.matches.map((m) => m.path)).toEqual(grid10mul10.matches.map((m) => m.path));
      expect(grid10x10.matches.map((m) => m.path)).toEqual(
        expect.arrayContaining([
          '/g4/unit-4/place-value-decimals',
          '/decimals/add-subtract',
          '/decimals/multiply',
        ])
      );

      const divSlash = searchCurriculum('a / b');
      const divSign = searchCurriculum('a ÷ b');
      expect(divSlash.matches.map((m) => m.path)).toContain('/unit-2/fractions-division');
      expect(divSign.matches.map((m) => m.path)).toEqual(divSlash.matches.map((m) => m.path));

      const wholeMulFrac = searchCurriculum('whole x fraction');
      expect(wholeMulFrac.matches.map((m) => m.path)).toEqual(
        expect.arrayContaining(['/g4/unit-3/fraction-operations', '/unit-2/fractions-division'])
      );

      const dashRange = searchCurriculum('0-3');
      const enDashRange = searchCurriculum('0–3');
      expect(dashRange.matches.map((m) => m.path)).toContain('/g3/unit-5/fractions-number-line');
      expect(enDashRange.matches.map((m) => m.path)).toEqual(dashRange.matches.map((m) => m.path));

      const tagAscii = searchCurriculum('3.OA.A.1-3');
      const tagEnDash = searchCurriculum('3.OA.A.1–3');
      expect(tagAscii.matches[0]?.path).toBe('/g3/unit-1/equal-groups');
      expect(tagEnDash.matches.map((m) => m.path)).toEqual(tagAscii.matches.map((m) => m.path));
    });
  });

  describe('ranking tiers and deterministic tie-breaking', () => {
    it('strictly orders tiers: exact-ccss > prefix-ccss > title > skills-unit', () => {
      const rankByTier = {
        'exact-ccss': 4,
        'prefix-ccss': 3,
        title: 2,
        'skills-unit': 1,
      } as const;

      for (const query of ['5.NBT.B.7', '5.NBT.A', 'multiplication', 'fraction', 'decimal']) {
        const res = searchCurriculum(query);
        expect(res.matches.length).toBeGreaterThan(0);

        for (let i = 1; i < res.matches.length; i++) {
          const prev = res.matches[i - 1];
          const curr = res.matches[i];
          expect(rankByTier[prev.tier]).toBeGreaterThanOrEqual(rankByTier[curr.tier]);
          expect(prev.score).toBeGreaterThanOrEqual(curr.score);
        }
      }

      // Specifically verify exact-ccss beats prefix-ccss when querying a code like 5.NBT.A.2
      const exactVsPrefix = searchCurriculum('5.NBT.A.2');
      expect(exactVsPrefix.matches[0].path).toBe('/unit-6/powers-of-10');
      expect(exactVsPrefix.matches[0].tier).toBe('exact-ccss');

      // Title match beats skills-only match for "Volume"
      const volume = searchCurriculum('volume');
      const titleHitIdx = volume.matches.findIndex((m) => m.path === '/unit-1/volume');
      const skillsHitIdx = volume.matches.findIndex((m) => m.path === '/g3/unit-6/measurement-time');
      expect(titleHitIdx).toBe(0);
      expect(volume.matches[titleHitIdx].tier).toBe('title');
      expect(skillsHitIdx).toBeGreaterThan(titleHitIdx);
    });

    it('breaks identical-score ties deterministically in curriculum order', () => {
      const res = searchCurriculum('grade 3');
      expect(res.matches).toHaveLength(8);

      const indexOrder = new Map(CURRICULUM_SEARCH_INDEX.map((item, idx) => [item.id, idx]));
      for (let i = 1; i < res.matches.length; i++) {
        const prev = res.matches[i - 1];
        const curr = res.matches[i];
        if (prev.score === curr.score) {
          expect(indexOrder.get(prev.id)!).toBeLessThan(indexOrder.get(curr.id)!);
        }
      }
    });
  });

  describe('gradeFilter, countsByGrade, totalMatchesAllGrades, otherGradeMatches, and limit', () => {
    it('reports cross-grade counts accurately when filtering by gradeFilter', () => {
      const allRounding = searchCurriculum('rounding');
      expect(allRounding.totalMatchesAllGrades).toBe(allRounding.matches.length);
      expect(allRounding.countsByGrade).toEqual({ 0: 0, 1: 0, 2: 0, 3: 1, 4: 1, 5: 2 });
      expect(allRounding.otherGradeMatches).toBe(0);

      const g3Rounding = searchCurriculum('rounding', { gradeFilter: 3 });
      expect(g3Rounding.matches).toHaveLength(1);
      expect(g3Rounding.matches[0].grade).toBe(3);
      expect(g3Rounding.totalMatchesAllGrades).toBe(4);
      expect(g3Rounding.countsByGrade).toEqual({ 0: 0, 1: 0, 2: 0, 3: 1, 4: 1, 5: 2 });
      expect(g3Rounding.otherGradeMatches).toBe(3);

      const g3Only5Nbt = searchCurriculum('5.NBT.B.6', { gradeFilter: 3 });
      expect(g3Only5Nbt.matches).toHaveLength(0);
      expect(g3Only5Nbt.totalMatchesAllGrades).toBe(1);
      expect(g3Only5Nbt.countsByGrade).toEqual({ 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 1 });
      expect(g3Only5Nbt.otherGradeMatches).toBe(1);
    });

    it('matches Kindergarten aliases and K.CC prefixes alongside Grade 1 and Grade 2 aliases', () => {
      for (const q of ['k', 'kindergarten', 'kinder', 'grade k', 'grade 0', 'K.CC']) {
        const res = searchCurriculum(q);
        expect(res.tokens.length).toBeGreaterThan(0);
        expect(res.matches.length).toBeGreaterThan(0);
        expect(res.matches.every((m) => m.grade === 0)).toBe(true);
      }

      for (const q of ['1st', 'grade 1', '1.OA']) {
        const res = searchCurriculum(q);
        expect(res.matches.length).toBeGreaterThan(0);
        expect(res.matches.every((m) => m.grade === 1)).toBe(true);
      }

      for (const q of ['2nd', 'grade 2', '2.NBT']) {
        const res = searchCurriculum(q);
        expect(res.matches.length).toBeGreaterThan(0);
        expect(res.matches.every((m) => m.grade === 2)).toBe(true);
      }
    });

    it('applies limit after computing totalMatchesAllGrades, countsByGrade, and otherGradeMatches', () => {
      const limited = searchCurriculum('fraction', { gradeFilter: 5, limit: 2 });
      const unlimited = searchCurriculum('fraction', { gradeFilter: 5 });

      expect(limited.matches).toHaveLength(2);
      expect(limited.matches).toEqual(unlimited.matches.slice(0, 2));
      expect(limited.totalMatchesAllGrades).toBe(unlimited.totalMatchesAllGrades);
      expect(limited.countsByGrade).toEqual(unlimited.countsByGrade);
      expect(limited.otherGradeMatches).toBe(unlimited.otherGradeMatches);
    });
  });
});
