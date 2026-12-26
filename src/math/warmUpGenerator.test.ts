/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import { CURRICULUM_BY_GRADE } from '../data/curriculum.ts';
import { extractCharacterName, getLeadingScenarioNoun } from './antiAdjacency.ts';
import {
  WARM_UP_BATCH_SIZE,
  generateWarmUpBatch,
  getWarmUpBatchPrompt,
  parseWarmUpBatchSeed,
  pickNextWarmUpSeed,
  randomWarmUpSeed,
} from './warmUpGenerator.ts';
import warmUpGeneratorSource from './warmUpGenerator.ts?raw';
import {
  getWarmUpPrompts,
  type WarmUpGrade,
  type WarmUpPrompt,
  type WarmUpRoutine,
  type WarmUpUnitNumber,
} from './warmUp.ts';

const GRADES: readonly WarmUpGrade[] = [0, 1, 2, 3, 4, 5];
const UNITS: readonly WarmUpUnitNumber[] = [1, 2, 3, 4, 5, 6, 7];
const ROUTINES: readonly WarmUpRoutine[] = ['mental-math', 'find-error', 'notice-wonder', 'wodb'];
const TEST_SEEDS = [101_203, 246_810, 314_159, 424_242, 555_123, 678_901, 777_333, 888_444, 912_345, 999_001] as const;
const FORBIDDEN_AI_WORDS = /\b(?:AI|Gemini|LLM)\b|Powered by AI/i;
const BAD_TOKENS = /\bNaN\b|\bundefined\b/;

function extractDomainPrefixes(text: string, grade: WarmUpGrade): string[] {
  const gradePrefix = grade === 0 ? 'K' : String(grade);
  const matches = text.match(new RegExp(`\\b${gradePrefix}\\.[A-Z]{1,3}\\b`, 'g')) ?? [];
  return Array.from(new Set(matches));
}

function assertVisualInvariants(prompt: WarmUpPrompt): void {
  const v = prompt.visual;
  if (!v) return;

  switch (v.kind) {
    case 'equation-card': {
      expect(v.expression.trim().length).toBeGreaterThan(0);
      expect(v.expression).not.toMatch(BAD_TOKENS);
      expect(v.expression).not.toMatch(FORBIDDEN_AI_WORDS);
      expect(v.expression).not.toContain(prompt.revealAnswer);
      if (v.note !== undefined) {
        expect(v.note.trim().length).toBeGreaterThan(0);
        expect(v.note).not.toMatch(BAD_TOKENS);
        expect(v.note).not.toMatch(FORBIDDEN_AI_WORDS);
        expect(v.note).not.toContain(prompt.revealAnswer);
      }
      break;
    }
    case 'student-work': {
      expect(v.studentName.trim().length).toBeGreaterThan(0);
      expect(v.claim.trim().length).toBeGreaterThan(0);
      expect(v.steps.length).toBeGreaterThan(0);
      expect(v.claim).not.toBe(prompt.revealAnswer);
      expect(v.studentName).not.toMatch(BAD_TOKENS);
      expect(v.claim).not.toMatch(BAD_TOKENS);
      expect(v.claim).not.toMatch(FORBIDDEN_AI_WORDS);
      for (const step of v.steps) {
        expect(step.trim().length).toBeGreaterThan(0);
        expect(step).not.toMatch(BAD_TOKENS);
        expect(step).not.toMatch(FORBIDDEN_AI_WORDS);
      }
      break;
    }
    case 'array': {
      expect(v.rows).toBeGreaterThanOrEqual(2);
      expect(v.rows).toBeLessThanOrEqual(9);
      expect(v.cols).toBeGreaterThanOrEqual(2);
      expect(v.cols).toBeLessThanOrEqual(10);
      if (v.splitCol !== undefined) {
        expect(v.splitCol).toBeGreaterThanOrEqual(1);
        expect(v.splitCol).toBeLessThan(v.cols);
      }
      if (v.caption !== undefined) {
        expect(v.caption.trim().length).toBeGreaterThan(0);
        expect(v.caption).not.toMatch(BAD_TOKENS);
        expect(v.caption).not.toMatch(FORBIDDEN_AI_WORDS);
        expect(v.caption).not.toContain(prompt.revealAnswer);
      }
      break;
    }
    case 'number-line': {
      expect(v.min).toBeLessThan(v.max);
      const span = v.max - v.min;
      const sorted = [...v.markers].sort((a, b) => a.pos - b.pos);
      for (let i = 0; i < sorted.length; i += 1) {
        const m = sorted[i];
        expect(m.pos).toBeGreaterThanOrEqual(v.min);
        expect(m.pos).toBeLessThanOrEqual(v.max);
        expect(m.label).not.toMatch(BAD_TOKENS);
        expect(m.label).not.toMatch(FORBIDDEN_AI_WORDS);
        if (m.label) {
          expect(m.label).not.toContain(prompt.revealAnswer);
        }
        if (i > 0) {
          expect(sorted[i].pos - sorted[i - 1].pos).toBeGreaterThanOrEqual(span * 0.08 - 1e-9);
        }
      }
      if (v.stepLabel !== undefined) {
        expect(v.stepLabel).not.toMatch(BAD_TOKENS);
        expect(v.stepLabel).not.toMatch(FORBIDDEN_AI_WORDS);
      }
      break;
    }
    case 'fraction-bars': {
      expect(v.bars.length).toBeGreaterThan(0);
      for (const bar of v.bars) {
        expect(bar.label.trim().length).toBeGreaterThan(0);
        expect(bar.label).not.toMatch(BAD_TOKENS);
        expect(bar.label).not.toMatch(FORBIDDEN_AI_WORDS);
        expect(bar.label).not.toContain(prompt.revealAnswer);
        expect(bar.den).toBeGreaterThanOrEqual(2);
        expect(bar.den).toBeLessThanOrEqual(24);
        const totalUnits = Math.ceil(Math.max(bar.den, bar.num) / bar.den);
        expect(totalUnits * bar.den).toBeLessThanOrEqual(24);
        if (bar.label.includes('?')) {
          expect(bar.hideCountBeforeReveal).toBe(true);
        }
      }
      break;
    }
    case 'decimal-grid': {
      expect(v.shadedHundredths).toBeGreaterThanOrEqual(1);
      expect(v.shadedHundredths).toBeLessThanOrEqual(100);
      if (v.mode === 'compare') {
        expect(v.secondaryHundredths).toBeDefined();
        expect(v.secondaryHundredths!).toBeGreaterThanOrEqual(1);
        expect(v.secondaryHundredths!).toBeLessThanOrEqual(100);
        expect(v.secondaryHundredths).not.toBe(v.shadedHundredths);
      } else {
        expect(v.shadedHundredths + (v.secondaryHundredths ?? 0)).toBeLessThanOrEqual(100);
      }
      if (v.caption !== undefined) {
        expect(v.caption.trim().length).toBeGreaterThan(0);
        expect(v.caption).not.toMatch(BAD_TOKENS);
        expect(v.caption).not.toMatch(FORBIDDEN_AI_WORDS);
        expect(v.caption).not.toContain(prompt.revealAnswer);
      }
      break;
    }
    case 'data-table': {
      expect(v.headers.length).toBeGreaterThan(0);
      expect(new Set(v.headers).size).toBe(v.headers.length);
      for (const h of v.headers) {
        expect(h.trim().length).toBeGreaterThan(0);
        expect(h).not.toMatch(BAD_TOKENS);
        expect(h).not.toMatch(FORBIDDEN_AI_WORDS);
      }
      const targetCols = new Set<number>();
      for (const row of v.rows) {
        expect(row).toHaveLength(v.headers.length);
        row.forEach((cell, colIdx) => {
          expect(cell.trim().length).toBeGreaterThan(0);
          expect(cell).not.toMatch(BAD_TOKENS);
          expect(cell).not.toMatch(FORBIDDEN_AI_WORDS);
          expect(cell).not.toContain(prompt.revealAnswer);
          if (cell.includes('?')) targetCols.add(colIdx);
        });
      }
      const fullRowKeys = new Set(v.rows.map((r) => r.map((c) => c.trim()).join('\0')));
      expect(fullRowKeys.size).toBe(v.rows.length);
      if (targetCols.size < v.headers.length) {
        const nonTargetPrefixKeys = new Set(
          v.rows.map((r) =>
            r
              .filter((_, colIdx) => !targetCols.has(colIdx))
              .map((c) => c.trim())
              .join('\0')
          )
        );
        expect(nonTargetPrefixKeys.size).toBe(v.rows.length);
      }
      break;
    }
    case 'prism-dims': {
      expect(Number.isInteger(v.l)).toBe(true);
      expect(Number.isInteger(v.w)).toBe(true);
      expect(Number.isInteger(v.h)).toBe(true);
      expect(v.l).toBeGreaterThanOrEqual(1);
      expect(v.l).toBeLessThanOrEqual(12);
      expect(v.w).toBeGreaterThanOrEqual(1);
      expect(v.w).toBeLessThanOrEqual(12);
      expect(v.h).toBeGreaterThanOrEqual(1);
      expect(v.h).toBeLessThanOrEqual(12);
      expect(v.unit.trim().length).toBeGreaterThan(0);
      expect(v.unit).not.toMatch(BAD_TOKENS);
      expect(v.unit).not.toMatch(FORBIDDEN_AI_WORDS);
      break;
    }
    case 'coordinate-mini': {
      for (let i = 0; i < v.points.length; i += 1) {
        const p = v.points[i];
        expect(Number.isInteger(p.x)).toBe(true);
        expect(Number.isInteger(p.y)).toBe(true);
        expect(p.x).toBeGreaterThanOrEqual(0);
        expect(p.x).toBeLessThanOrEqual(10);
        expect(p.y).toBeGreaterThanOrEqual(0);
        expect(p.y).toBeLessThanOrEqual(10);
        expect(p.label.trim().length).toBeGreaterThan(0);
        expect(p.label).not.toMatch(BAD_TOKENS);
        expect(p.label).not.toMatch(FORBIDDEN_AI_WORDS);
        expect(p.label).not.toContain(prompt.revealAnswer);
        for (let j = i + 1; j < v.points.length; j += 1) {
          const q = v.points[j];
          expect(Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y))).toBeGreaterThanOrEqual(2);
        }
      }
      break;
    }
    case 'angle-sketch': {
      expect(v.degA).toBeGreaterThanOrEqual(20);
      expect(v.degA).toBeLessThanOrEqual(155);
      expect(v.labelA).toBeDefined();
      expect(v.labelA!.trim().length).toBeGreaterThan(0);
      expect(v.labelA!).not.toMatch(BAD_TOKENS);
      expect(v.labelA!).not.toMatch(FORBIDDEN_AI_WORDS);
      expect(v.labelA!).not.toContain(prompt.revealAnswer);
      if (v.degB !== undefined) {
        expect((v.degB >= 20 && v.degB <= 165) || v.degB === 180).toBe(true);
        expect(Math.abs(v.degA - v.degB)).toBeGreaterThanOrEqual(25);
        expect(v.labelB).toBeDefined();
        expect(v.labelB!.trim().length).toBeGreaterThan(0);
        expect(v.labelB!).not.toMatch(BAD_TOKENS);
        expect(v.labelB!).not.toMatch(FORBIDDEN_AI_WORDS);
        expect(v.labelB!).not.toContain(prompt.revealAnswer);
      }
      break;
    }
  }
}

describe('warmUpGenerator offline batch engine', () => {
  it('parses seeds safely and generates bounded random 6-digit seeds', () => {
    expect(WARM_UP_BATCH_SIZE).toBe(2);

    expect(parseWarmUpBatchSeed(undefined)).toBe(0);
    expect(parseWarmUpBatchSeed('')).toBe(0);
    expect(parseWarmUpBatchSeed('   ')).toBe(0);
    expect(parseWarmUpBatchSeed('0')).toBe(0);
    expect(parseWarmUpBatchSeed('-42')).toBe(0);
    expect(parseWarmUpBatchSeed('abc')).toBe(0);
    expect(parseWarmUpBatchSeed('12.5')).toBe(0);
    expect(parseWarmUpBatchSeed(' 123456 ')).toBe(123456);
    expect(parseWarmUpBatchSeed('9999999999')).toBe(999_999_999);

    for (let i = 0; i < 40; i += 1) {
      const seed = randomWarmUpSeed();
      expect(Number.isInteger(seed)).toBe(true);
      expect(seed).toBeGreaterThanOrEqual(100_000);
      expect(seed).toBeLessThanOrEqual(999_999);
    }
  });

  it('fuzzes all 168 (grade × unit × routine) combinations across 10 seeds for determinism, distinctness, visual bounds, anti-spoiler, and standards alignment', () => {
    let comboCount = 0;
    let promptCount = 0;

    for (const grade of GRADES) {
      const curriculum = CURRICULUM_BY_GRADE[grade];

      for (const unitNumber of UNITS) {
        const unitMeta = curriculum.units.find((u) => u.unitNumber === unitNumber)!;
        expect(unitMeta).toBeDefined();
        const expectedDomains = extractDomainPrefixes(
          unitMeta.studios.map((s) => s.standardsFull).join(' '),
          grade
        );

        for (const routine of ROUTINES) {
          comboCount += 1;

          for (const seed of TEST_SEEDS) {
            const batch = generateWarmUpBatch(grade, unitNumber, routine, seed);
            const repeat = generateWarmUpBatch(grade, unitNumber, routine, seed);

            // Determinism across repeated calls
            expect(repeat).toEqual(batch);
            expect(batch).toHaveLength(WARM_UP_BATCH_SIZE);

            const headlines = new Set<string>();
            const stimuli = new Set<string>();

            batch.forEach((prompt, idx) => {
              promptCount += 1;
              expect(prompt.id).toBe(`g${grade}-u${unitNumber}-${routine}-b${seed}-${idx}`);
              expect(prompt.grade).toBe(grade);
              expect(prompt.unitNumber).toBe(unitNumber);
              expect(prompt.routine).toBe(routine);
              expect(prompt.variationIndex).toBe(idx);
              expect(prompt.unitTitle).toBe(unitMeta.title);
              expect(prompt.standard.trim().length).toBeGreaterThan(0);

              const promptDomains = extractDomainPrefixes(prompt.standard, grade);
              expect(promptDomains.length).toBeGreaterThan(0);
              for (const d of promptDomains) {
                expect(
                  expectedDomains,
                  `Domain ${d} mismatch on G${grade} U${unitNumber} ${routine} seed ${seed}`
                ).toContain(d);
              }

              expect(prompt.headline.trim().length).toBeGreaterThan(0);
              expect(prompt.stimulus.trim().length).toBeGreaterThan(0);
              expect(prompt.revealAnswer.trim().length).toBeGreaterThan(0);
              expect(prompt.talkQuestions.length).toBeGreaterThanOrEqual(2);
              expect(prompt.revealStrategies.length).toBeGreaterThanOrEqual(2);

              headlines.add(prompt.headline.trim());
              stimuli.add(prompt.stimulus.trim());

              const textFields = [
                prompt.standard,
                prompt.unitTitle,
                prompt.headline,
                prompt.stimulus,
                prompt.revealAnswer,
                ...prompt.talkQuestions,
                ...prompt.revealStrategies,
              ];
              for (const f of textFields) {
                expect(f).not.toMatch(BAD_TOKENS);
                expect(f).not.toMatch(FORBIDDEN_AI_WORDS);
              }

              // Anti-spoiler checks
              expect(prompt.headline).not.toContain(prompt.revealAnswer);
              expect(prompt.stimulus).not.toContain(prompt.revealAnswer);
              for (const q of prompt.talkQuestions) {
                expect(q.trim().length).toBeGreaterThan(0);
                expect(q).not.toContain(prompt.revealAnswer);
              }
              for (const s of prompt.revealStrategies) {
                expect(s.trim().length).toBeGreaterThan(0);
              }

              if (routine === 'wodb') {
                expect(prompt.wodbItems).toHaveLength(4);
                expect(prompt.wodbItems!.map((i) => i.label)).toEqual(['A', 'B', 'C', 'D']);
                const displays = new Set<string>();
                const reasons = new Set<string>();
                for (const item of prompt.wodbItems!) {
                  expect(item.display.trim().length).toBeGreaterThan(0);
                  expect(item.whyUnique.trim().length).toBeGreaterThan(0);
                  expect(item.display).not.toMatch(BAD_TOKENS);
                  expect(item.whyUnique).not.toMatch(BAD_TOKENS);
                  expect(item.whyUnique).not.toMatch(FORBIDDEN_AI_WORDS);
                  expect(prompt.headline).not.toContain(item.whyUnique);
                  expect(prompt.stimulus).not.toContain(item.whyUnique);
                  for (const q of prompt.talkQuestions) {
                    expect(q).not.toContain(item.whyUnique);
                  }
                  displays.add(item.display.trim());
                  reasons.add(item.whyUnique.trim());
                }
                expect(displays.size).toBe(4);
                expect(reasons.size).toBe(4);
              } else {
                expect(prompt.wodbItems).toBeUndefined();
              }

              assertVisualInvariants(prompt);
            });

            expect(headlines.size).toBe(batch.length);
            expect(stimuli.size).toBe(batch.length);
          }
        }
      }
    }

    expect(comboCount).toBe(168);
    expect(promptCount).toBe(168 * TEST_SEEDS.length * WARM_UP_BATCH_SIZE);
  });

  it('supports count clamping and excludeStimuli / excludeHeadlines deduplication', () => {
    expect(generateWarmUpBatch(5, 1, 'mental-math', 123456, { count: 0 })).toHaveLength(1);
    expect(generateWarmUpBatch(5, 1, 'mental-math', 123456, { count: 3 })).toHaveLength(3);
    expect(generateWarmUpBatch(5, 1, 'mental-math', 123456, { count: 4 })).toHaveLength(4);
    expect(generateWarmUpBatch(5, 1, 'mental-math', 123456, { count: 99 })).toHaveLength(4);

    const idx0Prompt = getWarmUpBatchPrompt(5, 1, 'mental-math', 0, 123456);
    expect(idx0Prompt).toBeDefined();
    expect(getWarmUpBatchPrompt(5, 1, 'mental-math', Number.NaN, 123456)).toEqual(idx0Prompt);
    expect(getWarmUpBatchPrompt(5, 1, 'mental-math', Number.POSITIVE_INFINITY, 123456)).toEqual(
      idx0Prompt
    );

    const first = generateWarmUpBatch(4, 2, 'mental-math', 543210);
    const second = generateWarmUpBatch(4, 2, 'mental-math', 543210, {
      excludeHeadlines: first.map((p) => p.headline),
      excludeStimuli: first.map((p) => p.stimulus),
    });
    for (const p of second) {
      expect(first.some((f) => f.headline === p.headline)).toBe(false);
      expect(first.some((f) => f.stimulus === p.stimulus)).toBe(false);
    }
  });

  it('picks non-overlapping next seeds via pickNextWarmUpSeed across all 168 combinations', () => {
    for (const grade of GRADES) {
      for (const unitNumber of UNITS) {
        for (const routine of ROUTINES) {
          // 1. From curated batch (currentSeed = 0)
          const curated = getWarmUpPrompts(grade, unitNumber, routine);
          const firstSeed = pickNextWarmUpSeed(grade, unitNumber, routine, 0, curated);
          expect(firstSeed).toBeGreaterThanOrEqual(100_000);
          expect(firstSeed).toBeLessThanOrEqual(999_999);
          expect(firstSeed).not.toBe(0);

          const batch1 = generateWarmUpBatch(grade, unitNumber, routine, firstSeed);
          const curatedStimuli = new Set(curated.map((p) => p.stimulus.trim()));
          for (const p of batch1) {
            expect(curatedStimuli.has(p.stimulus.trim())).toBe(false);
          }

          // 2. From an active generated batch (currentSeed = firstSeed)
          const secondSeed = pickNextWarmUpSeed(grade, unitNumber, routine, firstSeed, batch1);
          expect(secondSeed).toBeGreaterThanOrEqual(100_000);
          expect(secondSeed).toBeLessThanOrEqual(999_999);
          expect(secondSeed).not.toBe(firstSeed);

          const batch2 = generateWarmUpBatch(grade, unitNumber, routine, secondSeed);
          const batch1Stimuli = new Set(batch1.map((p) => p.stimulus.trim()));
          for (const p of batch2) {
            expect(
              batch1Stimuli.has(p.stimulus.trim()),
              `Overlap on G${grade} U${unitNumber} ${routine} (${firstSeed} -> ${secondSeed})`
            ).toBe(false);
          }
        }
      }
    }
  });

  it('chains pickNextWarmUpSeed from G3 U2 notice-wonder seed 553741 with zero consecutive overlaps', () => {
    let seed = 553741;
    let prevBatch = generateWarmUpBatch(3, 2, 'notice-wonder', seed);
    for (let step = 0; step < 10; step += 1) {
      const nextSeed = pickNextWarmUpSeed(3, 2, 'notice-wonder', seed, prevBatch);
      expect(nextSeed).toBeGreaterThanOrEqual(100_000);
      expect(nextSeed).toBeLessThanOrEqual(999_999);
      expect(nextSeed).not.toBe(seed);

      const nextBatch = generateWarmUpBatch(3, 2, 'notice-wonder', nextSeed);
      const prevStimuli = new Set(prevBatch.map((p) => p.stimulus.trim()));
      for (const p of nextBatch) {
        expect(
          prevStimuli.has(p.stimulus.trim()),
          `Overlap on step ${step + 1} (${seed} -> ${nextSeed})`
        ).toBe(false);
      }
      seed = nextSeed;
      prevBatch = nextBatch;
    }
  });

  it('enforces Grade 1 Unit 1 and Unit 4 WODB uniqueness invariants across 30 seeds', () => {
    const evalSimpleExpr = (expr: string): number => {
      const addMatch = /^\s*(\d+)\s*\+\s*(\d+)\s*$/.exec(expr);
      if (addMatch) return Number(addMatch[1]) + Number(addMatch[2]);
      const subMatch = /^\s*(\d+)\s*[−-]\s*(\d+)\s*$/.exec(expr);
      if (subMatch) return Number(subMatch[1]) - Number(subMatch[2]);
      const numMatch = /^\s*(\d+)\s*$/.exec(expr);
      if (numMatch) return Number(numMatch[1]);
      throw new Error(`Unexpected WODB expression: "${expr}"`);
    };

    let u1T0Count = 0;
    let u1T1Count = 0;
    let u4T0Count = 0;

    for (let i = 0; i < 30; i += 1) {
      const seed = 100_001 + i * 7919;

      const u1Batch = generateWarmUpBatch(1, 1, 'wodb', seed);
      for (const prompt of u1Batch) {
        const items = prompt.wodbItems!;
        expect(items).toHaveLength(4);
        if (items[0].whyUnique.includes('Only number smaller than 5')) {
          u1T0Count += 1;
          for (const other of items.slice(1)) {
            const val = Number.parseInt(other.display, 10);
            expect(val, `U1 T0 seed=${seed} ${other.label}=${other.display}`).toBeGreaterThanOrEqual(5);
          }
        }
        if (items[1].whyUnique.includes('Only odd total')) {
          u1T1Count += 1;
          expect(evalSimpleExpr(items[1].display) % 2).toBe(1);
          for (const other of [items[0], items[2], items[3]]) {
            const val = evalSimpleExpr(other.display);
            expect(val % 2, `U1 T1 seed=${seed} ${other.label}=${other.display} (${val})`).toBe(0);
          }
        }
      }

      const u4Batch = generateWarmUpBatch(1, 4, 'wodb', seed);
      for (const prompt of u4Batch) {
        const items = prompt.wodbItems!;
        expect(items).toHaveLength(4);
        if (items[0].whyUnique.includes('Only teen number')) {
          u4T0Count += 1;
          for (const other of items.slice(1)) {
            const val = Number.parseInt(other.display, 10);
            expect(
              val < 11 || val > 19,
              `U4 T0 seed=${seed} ${other.label}=${other.display} should not be in 11..19`
            ).toBe(true);
          }
        }
      }
    }

    expect(u1T0Count).toBeGreaterThanOrEqual(15);
    expect(u1T1Count).toBeGreaterThanOrEqual(15);
    expect(u4T0Count).toBeGreaterThanOrEqual(15);
  });

  it('enforces anti-adjacency across all 168 combos and syncs visual.studentName with isAllowed exclusions', () => {
    const auditSeeds = [202601, 202602, 20261226, 20270101, 99991, 424242] as const;

    for (const seed of auditSeeds) {
      for (const grade of GRADES) {
        for (const unitNumber of UNITS) {
          for (const routine of ROUTINES) {
            for (const count of [2, 4] as const) {
              const batch = generateWarmUpBatch(grade, unitNumber, routine, seed, { count });
              for (let i = 1; i < batch.length; i += 1) {
                const prev = batch[i - 1];
                const curr = batch[i];
                const prevName = extractCharacterName(`${prev.stimulus}\n${prev.headline}`);
                const currName = extractCharacterName(`${curr.stimulus}\n${curr.headline}`);
                if (prevName && currName) {
                  expect(
                    currName.toLowerCase(),
                    `G${grade} U${unitNumber} ${routine} seed=${seed} c=${count} name collision`
                  ).not.toBe(prevName.toLowerCase());
                }
                const prevNoun = getLeadingScenarioNoun(prev.stimulus);
                const currNoun = getLeadingScenarioNoun(curr.stimulus);
                if (prevNoun && currNoun) {
                  expect(
                    currNoun,
                    `G${grade} U${unitNumber} ${routine} seed=${seed} c=${count} opener collision`
                  ).not.toBe(prevNoun);
                }
              }

              for (const wp of batch) {
                if (wp.visual?.kind === 'student-work') {
                  const stimName = extractCharacterName(wp.stimulus);
                  if (stimName) {
                    expect(
                      wp.visual.studentName,
                      `studentName mismatch on ${wp.id} seed=${seed}`
                    ).toBe(stimName);
                  }
                }
              }
            }
          }
        }
      }
    }

    // Verify isAllowed rejects renamed stimuli/headlines colliding with excludeStimuli / excludeHeadlines
    const baseline = generateWarmUpBatch(1, 3, 'find-error', 202601);
    const excluded = generateWarmUpBatch(1, 3, 'find-error', 202601, {
      excludeHeadlines: baseline.map((p) => p.headline),
      excludeStimuli: baseline.map((p) => p.stimulus),
    });
    const bannedHeadlines = new Set(baseline.map((p) => p.headline.trim()));
    const bannedStimuli = new Set(baseline.map((p) => p.stimulus.trim()));
    for (const item of excluded) {
      expect(bannedHeadlines.has(item.headline.trim())).toBe(false);
      expect(bannedStimuli.has(item.stimulus.trim())).toBe(false);
    }

    // Regression: fallback suffixing increments setNum when "(Set 2)" is already excluded (g2-u5-wodb)
    const g2Base = generateWarmUpBatch(2, 5, 'wodb', 1);
    expect(g2Base[1].headline).toBe('Four Ways to Write 3-Digit Numbers (Set 2)');
    const g2BannedHeadlines = new Set(g2Base.map((b) => b.headline.trim()));
    const g2BannedStimuli = new Set(g2Base.map((b) => b.stimulus.trim()));
    for (const nextSeed of [1, 2, 202601] as const) {
      const nextBatch = generateWarmUpBatch(2, 5, 'wodb', nextSeed, {
        excludeHeadlines: g2Base.map((b) => b.headline),
        excludeStimuli: g2Base.map((b) => b.stimulus),
      });
      expect(new Set(nextBatch.map((b) => b.headline.trim())).size).toBe(nextBatch.length);
      expect(new Set(nextBatch.map((b) => b.stimulus.trim())).size).toBe(nextBatch.length);
      for (const item of nextBatch) {
        expect(g2BannedHeadlines.has(item.headline.trim())).toBe(false);
        expect(g2BannedStimuli.has(item.stimulus.trim())).toBe(false);
      }
    }
  });

  it('uses zero network calls, zero client storage, zero inline styles, and zero AI copy in generator source', () => {
    expect(warmUpGeneratorSource).not.toMatch(/\bfetch\s*\(/);
    expect(warmUpGeneratorSource).not.toMatch(
      /\bXMLHttpRequest\b|\bWebSocket\b|navigator\.sendBeacon|\bEventSource\b/
    );
    expect(warmUpGeneratorSource).not.toMatch(
      /\b(?:localStorage|sessionStorage|indexedDB)\b|\bdocument\.cookie\b/
    );
    expect(warmUpGeneratorSource).not.toMatch(/\bstyle\s*=\s*(?:\{\{|["'])/);
    const sourceWithoutGuardRegex = warmUpGeneratorSource.replace(
      /const FORBIDDEN_AI_WORDS = \/[^\n]+\/i?;/g,
      ''
    );
    expect(sourceWithoutGuardRegex).not.toMatch(FORBIDDEN_AI_WORDS);
  });
});
