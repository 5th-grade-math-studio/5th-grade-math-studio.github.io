import { describe, expect, it } from 'vitest';
import { evaluateQuestionCraftItem, evaluateQuestionCraftSet } from '../audit/questionCraft.ts';
import { CURRICULUM_BY_GRADE } from '../data/curriculum.ts';
import {
  CHARACTER_NAMES,
  extractCharacterName,
  getLeadingScenarioNoun,
} from './antiAdjacency.ts';
import { generateExitTicket } from './exitTicket.ts';
import {
  generateReviewPacket,
  getReviewPacketUnitsForGrade,
  normalizeReviewUnits,
  parseReviewPacketCount,
  parseReviewPacketGrade,
  parseReviewPacketSeed,
  type ReviewPacketCount,
  type ReviewUnitId,
} from './reviewPacket.ts';

const ALL_GRADES = [0, 1, 2, 3, 4, 5] as const;
const ALL_COUNTS: readonly ReviewPacketCount[] = [4, 6, 8] as const;
const ALL_UNITS: readonly ReviewUnitId[] = [
  'unit-1',
  'unit-2',
  'unit-3',
  'unit-4',
  'unit-5',
  'unit-6',
  'unit-7',
] as const;

const ALL_NAMES_NORM_RE = new RegExp(`\\b(?:${[...CHARACTER_NAMES, 'Priya', 'Tessa', 'Mateo'].join('|')})\\b`, 'g');

function normalizePromptForSourceLookup(prompt: string): string {
  return prompt
    .trim()
    .replace(ALL_NAMES_NORM_RE, '<NAME>')
    .replace(/^(?:A|An|The|This|These)\s+([a-z]{3,})\b/i, '<ART> $1');
}

describe('reviewPacket engine', () => {
  it('exposes all 42 units (7 per grade across Kindergarten and Grades 1, 2, 3, 4, and 5) synced with CURRICULUM_BY_GRADE', () => {
    for (const grade of ALL_GRADES) {
      const metas = getReviewPacketUnitsForGrade(grade);
      const curriculumUnits = CURRICULUM_BY_GRADE[grade].units;
      expect(metas).toHaveLength(7);
      expect(metas.map((m) => m.id)).toEqual([...ALL_UNITS]);

      metas.forEach((meta, idx) => {
        const cu = curriculumUnits[idx];
        expect(meta.unitNumber).toBe(cu.unitNumber);
        expect(meta.emoji).toBe(cu.emoji);
        expect(meta.title).toBe(cu.title);
        expect(meta.shortLabel).toBe(`Unit ${cu.unitNumber}`);
        expect(meta.standards.length).toBeGreaterThan(0);

        const expectedTopic =
          grade === 5 ? meta.id : grade === 0 ? `gk-${meta.id}` : `g${grade}-${meta.id}`;
        expect(meta.exitTicketTopic).toBe(expectedTopic);
      });
    }
  });

  it('safely parses grade, count, and seed route parameters with defaults', () => {
    expect(parseReviewPacketGrade('0')).toBe(0);
    expect(parseReviewPacketGrade('k')).toBe(0);
    expect(parseReviewPacketGrade('K')).toBe(0);
    expect(parseReviewPacketGrade('gk')).toBe(0);
    expect(parseReviewPacketGrade('grade-k')).toBe(0);
    expect(parseReviewPacketGrade('kindergarten')).toBe(0);
    expect(parseReviewPacketGrade('1')).toBe(1);
    expect(parseReviewPacketGrade('g1')).toBe(1);
    expect(parseReviewPacketGrade('grade-1')).toBe(1);
    expect(parseReviewPacketGrade('2')).toBe(2);
    expect(parseReviewPacketGrade('3')).toBe(3);
    expect(parseReviewPacketGrade(' 4 ')).toBe(4);
    expect(parseReviewPacketGrade('5')).toBe(5);
    expect(parseReviewPacketGrade('g3')).toBe(3);
    expect(parseReviewPacketGrade('grade-4')).toBe(4);
    expect(parseReviewPacketGrade('9')).toBe(5);
    expect(parseReviewPacketGrade(undefined)).toBe(5);

    expect(parseReviewPacketCount('4')).toBe(4);
    expect(parseReviewPacketCount(' 6 ')).toBe(6);
    expect(parseReviewPacketCount('8')).toBe(8);
    expect(parseReviewPacketCount('5')).toBe(6);
    expect(parseReviewPacketCount(undefined)).toBe(6);

    expect(parseReviewPacketSeed('4242')).toBe(4242);
    expect(parseReviewPacketSeed(' 9999999 ')).toBe(9999999);
    expect(parseReviewPacketSeed('0')).toBe(202605);
    expect(parseReviewPacketSeed('-5')).toBe(202605);
    expect(parseReviewPacketSeed('10000000')).toBe(202605);
    expect(parseReviewPacketSeed('123abc')).toBe(202605);
    expect(parseReviewPacketSeed(undefined)).toBe(202605);
  });

  it('normalizes and clamps review units to 2–4 valid units in canonical order', () => {
    expect(normalizeReviewUnits(undefined, 5)).toEqual(['unit-1', 'unit-2', 'unit-3']);
    expect(normalizeReviewUnits('', 4)).toEqual(['unit-1', 'unit-2', 'unit-3']);
    expect(normalizeReviewUnits(' , ', 3)).toEqual(['unit-1', 'unit-2', 'unit-3']);
    expect(normalizeReviewUnits([], 5)).toEqual(['unit-1', 'unit-2', 'unit-3']);

    // Accepts gk-/g1-/g2-/g3-/g4- prefixes, deduplicates, and sorts canonically
    expect(normalizeReviewUnits('g3-unit-5, unit-2, g3-unit-5, unit-7', 3)).toEqual([
      'unit-2',
      'unit-5',
      'unit-7',
    ]);
    expect(normalizeReviewUnits('gk-unit-3, g1-unit-1, g2-unit-6', 3)).toEqual([
      'unit-1',
      'unit-3',
      'unit-6',
    ]);
    expect(normalizeReviewUnits(['g4-unit-6', 'unit-1'], 4)).toEqual(['unit-1', 'unit-6']);

    // Clamps > 4 units to 4 in canonical order
    expect(
      normalizeReviewUnits('unit-7, unit-6, unit-5, unit-4, unit-3, unit-2, unit-1', 5)
    ).toEqual(['unit-1', 'unit-2', 'unit-3', 'unit-4']);

    // Pads < 2 valid units deterministically to 2 units
    expect(normalizeReviewUnits(['unit-5'], 5)).toEqual(['unit-1', 'unit-5']);
    expect(normalizeReviewUnits(['unit-1'], 5)).toEqual(['unit-1', 'unit-2']);
    expect(normalizeReviewUnits('bogus,invalid', 5)).toEqual(['unit-1', 'unit-2']);
  });

  it('generates identical packets deterministically and varies across seeds', () => {
    for (const grade of ALL_GRADES) {
      const a = generateReviewPacket({
        grade,
        units: ['unit-2', 'unit-4', 'unit-6'],
        count: 6,
        seed: 123456,
      });
      const b = generateReviewPacket({
        grade,
        units: 'unit-6,unit-2,unit-4',
        count: 6,
        seed: 123456,
      });
      expect(a).toEqual(b);
      expect(a.problems).toHaveLength(6);

      const c = generateReviewPacket({
        grade,
        units: ['unit-2', 'unit-4', 'unit-6'],
        count: 6,
        seed: 654321,
      });
      expect(c.problems.map((p) => p.prompt)).not.toEqual(a.problems.map((p) => p.prompt));
    }
  });

  it('enforces even unit balance and spiral round-robin ordering across all (units 2..4 × count 4/6/8) combos', () => {
    const unitSets: ReviewUnitId[][] = [
      ['unit-1', 'unit-4'],
      ['unit-2', 'unit-5', 'unit-7'],
      ['unit-1', 'unit-3', 'unit-5', 'unit-6'],
    ];

    for (const grade of ALL_GRADES) {
      for (const units of unitSets) {
        for (const count of ALL_COUNTS) {
          for (const seed of [202605, 424242, 777111]) {
            const packet = generateReviewPacket({ grade, units, count, seed });
            expect(packet.problems).toHaveLength(count);
            expect(packet.units).toEqual(units);

            const countsByUnit = new Map<ReviewUnitId, number>(units.map((u) => [u, 0]));
            for (let i = 0; i < packet.problems.length; i++) {
              const p = packet.problems[i];
              expect(p.number).toBe(i + 1);
              expect(p.id).toBe(`rp-${grade === 0 ? 'gk' : `g${grade}`}-${p.unitId}-${i + 1}`);
              countsByUnit.set(p.unitId, (countsByUnit.get(p.unitId) ?? 0) + 1);

              if (i > 0) {
                expect(p.unitId).not.toBe(packet.problems[i - 1].unitId);
              }
            }

            const counts = Array.from(countsByUnit.values());
            const minCount = Math.min(...counts);
            const maxCount = Math.max(...counts);
            if (count % units.length === 0) {
              expect(maxCount - minCount).toBe(0);
            } else {
              expect(maxCount - minCount).toBe(1);
            }
          }
        }
      }
    }
  });

  it('covers all 35 units with valid Teacher Answer Key metadata, PDF bounds, and checkAnswer compatibility', () => {
    for (const grade of ALL_GRADES) {
      const metas = getReviewPacketUnitsForGrade(grade);
      for (const meta of metas) {
        const companion: ReviewUnitId = meta.id === 'unit-1' ? 'unit-2' : 'unit-1';
        const packet = generateReviewPacket({
          grade,
          units: [meta.id, companion],
          count: 8,
          seed: 314159,
        });

        const unitProblems = packet.problems.filter((p) => p.unitId === meta.id);
        expect(unitProblems).toHaveLength(4);

        // Verify checkAnswer compatibility by generating candidate exitTicket questions for this unit
        const candidateQuestions = new Map<string, ReturnType<typeof generateExitTicket>[number]>();
        const normalizedCandidates = new Map<string, ReturnType<typeof generateExitTicket>[number]>();
        for (let attempt = 0; attempt < 4; attempt++) {
          const mixed =
            (Math.imul(314159 >>> 0, 2654435761) ^
              Math.imul((meta.unitNumber + attempt * 17) >>> 0, 2246822519)) >>>
            0;
          const unitSeed = (mixed % 9000000) + 100000;
          for (const q of generateExitTicket(meta.exitTicketTopic, 8, unitSeed)) {
            candidateQuestions.set(q.prompt.trim(), q);
            normalizedCandidates.set(normalizePromptForSourceLookup(q.prompt), q);
          }
        }

        for (const p of unitProblems) {
          expect(p.unitTitle).toBe(meta.title);
          expect(p.unitLabel.length).toBeGreaterThan(0);
          expect(p.standard.length).toBeGreaterThan(0);
          expect(p.prompt.length).toBeGreaterThan(10);
          expect(p.hint.length).toBeGreaterThan(5);
          expect(p.expectedDisplay.length).toBeGreaterThan(0);
          expect(p.workStyle).toBe('box');

          // cloudApi.ts PDF export bounds
          expect(p.prompt.length).toBeLessThanOrEqual(600);
          expect(p.expectedDisplay.length).toBeLessThanOrEqual(80);
          expect(p.hint.length).toBeLessThanOrEqual(400);

          const sourceQ =
            candidateQuestions.get(p.prompt) ??
            normalizedCandidates.get(normalizePromptForSourceLookup(p.prompt));
          expect(sourceQ, `Missing exitTicket source question for ${meta.exitTicketTopic}`).toBeDefined();
          if (sourceQ) {
            expect(
              sourceQ.checkAnswer(p.expectedDisplay).ok,
              `${meta.exitTicketTopic} failed checkAnswer for expectedDisplay="${p.expectedDisplay}"`
            ).toBe(true);
            expect(sourceQ.checkAnswer('definitely-wrong').ok).toBe(false);
          }
        }
      }
    }
  });

  it('produces zero duplicate prompts and respects bounds across 120 randomized configurations', () => {
    let state = 987654321;
    const nextRand = () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };

    for (let i = 0; i < 120; i++) {
      const grade = ALL_GRADES[Math.floor(nextRand() * ALL_GRADES.length)];
      const count = ALL_COUNTS[Math.floor(nextRand() * ALL_COUNTS.length)];
      const unitSelectionSize = 2 + Math.floor(nextRand() * 3); // 2, 3, or 4
      const pool = [...ALL_UNITS];
      const selectedUnits: ReviewUnitId[] = [];
      while (selectedUnits.length < unitSelectionSize) {
        const idx = Math.floor(nextRand() * pool.length);
        selectedUnits.push(pool.splice(idx, 1)[0]);
      }
      const seed = 100000 + Math.floor(nextRand() * 899999);

      const packet = generateReviewPacket({
        grade,
        units: selectedUnits,
        count,
        seed,
      });

      expect(packet.problems).toHaveLength(count);
      expect(new Set(packet.problems.map((p) => p.prompt)).size).toBe(count);
      expect(new Set(packet.problems.map((p) => p.id)).size).toBe(count);

      const countsByUnit = new Map<ReviewUnitId, number>(packet.units.map((u) => [u, 0]));
      for (const p of packet.problems) {
        expect(p.prompt.length).toBeLessThanOrEqual(600);
        expect(p.expectedDisplay.length).toBeLessThanOrEqual(80);
        expect(p.hint.length).toBeLessThanOrEqual(400);
        countsByUnit.set(p.unitId, (countsByUnit.get(p.unitId) ?? 0) + 1);
      }

      const counts = Array.from(countsByUnit.values());
      const diff = Math.max(...counts) - Math.min(...counts);
      expect(diff).toBeLessThanOrEqual(1);
      if (count % packet.units.length === 0) {
        expect(diff).toBe(0);
      }
    }
  });

  it('enforces anti-adjacency while preserving spiral unit alternation and zero craft WARNs across Grades K–5', () => {
    const unitGroups: ReadonlyArray<readonly ReviewUnitId[]> = [
      ['unit-1', 'unit-2', 'unit-3', 'unit-4'],
      ['unit-5', 'unit-6', 'unit-7'],
    ];
    for (const seed of [202605, 20261226, 20270101, 99991]) {
      for (const grade of ALL_GRADES) {
        for (const units of unitGroups) {
          const packet = generateReviewPacket({ grade, units, count: 6, seed });
          for (let i = 1; i < packet.problems.length; i++) {
            expect(packet.problems[i].unitId).not.toBe(packet.problems[i - 1].unitId);
            const prevName = extractCharacterName(packet.problems[i - 1].prompt);
            const currName = extractCharacterName(packet.problems[i].prompt);
            if (prevName && currName) {
              expect(currName.toLowerCase()).not.toBe(prevName.toLowerCase());
            }
            const prevNoun = getLeadingScenarioNoun(packet.problems[i - 1].prompt);
            const currNoun = getLeadingScenarioNoun(packet.problems[i].prompt);
            if (prevNoun && currNoun) {
              expect(currNoun).not.toBe(prevNoun);
            }
          }

          const craftItems = packet.problems.map((p, idx) => ({
            id: `${p.id}:${seed}:${idx}`,
            domain: 'math' as const,
            surface: 'exit-ticket' as const,
            grade,
            unitId: p.unitId,
            setId: `rp:${grade}:${units.join(',')}:${seed}`,
            prompt: p.prompt,
            hint: p.hint,
            hintRole: 'student-hint' as const,
            choices: p.choices,
            expectedDisplay: p.expectedDisplay,
            singleBlank: true,
          }));
          const penalties = evaluateQuestionCraftSet(craftItems);
          for (const item of craftItems) {
            const res = evaluateQuestionCraftItem(item, penalties.get(item.id));
            expect(res.hardDefects).toHaveLength(0);
            expect(
              res.warnings,
              `${item.id} warnings: ${res.warnings.map((w) => `${w.rule}:${w.message}`).join('; ')}`
            ).toHaveLength(0);
          }
        }
      }
    }
  });
});
