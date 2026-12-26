import { describe, expect, it } from 'vitest';
import { CURRICULUM_BY_GRADE } from '../data/curriculum.ts';
import { extractCharacterName, getLeadingScenarioNoun } from './antiAdjacency.ts';
import {
  WARM_UP_BATCH_SIZE,
  WARM_UP_DURATIONS,
  WARM_UP_ROUTINES,
  computeTimerBarWidth,
  createWarmUpTimerState,
  formatWarmUpTimer,
  getExitTicketTopicForWarmUp,
  getWarmUpBatchPrompt,
  getWarmUpBatchPrompts,
  getWarmUpPrompt,
  getWarmUpPrompts,
  parseWarmUpBatchSeed,
  parseWarmUpDuration,
  parseWarmUpGrade,
  parseWarmUpRoutine,
  parseWarmUpUnit,
  parseWarmUpVariation,
  pickNextWarmUpSeed,
  randomWarmUpSeed,
  resetWarmUpTimer,
  startOrPauseWarmUpTimer,
  tickWarmUpTimer,
  type WarmUpGrade,
  type WarmUpRoutine,
  type WarmUpUnitNumber,
} from './warmUp.ts';

const GRADES: readonly WarmUpGrade[] = [0, 1, 2, 3, 4, 5];
const UNITS: readonly WarmUpUnitNumber[] = [1, 2, 3, 4, 5, 6, 7];
const ROUTINES: readonly WarmUpRoutine[] = ['mental-math', 'find-error', 'notice-wonder', 'wodb'];
const FORBIDDEN_AI_WORDS = /\b(?:AI|Gemini|LLM)\b|Powered by AI/i;

function extractDomainPrefixes(text: string, grade: WarmUpGrade): string[] {
  const gradePrefix = grade === 0 ? 'K' : String(grade);
  const matches = text.match(new RegExp(`\\b${gradePrefix}\\.[A-Z]{1,3}\\b`, 'g')) ?? [];
  return Array.from(new Set(matches));
}

describe('warmUp curriculum bank and invariants', () => {
  it('exposes all 4 Number Talk routines and 1/2/3 min timer durations without AI branding', () => {
    expect(WARM_UP_ROUTINES.map((r) => r.id)).toEqual(ROUTINES);
    expect(WARM_UP_DURATIONS).toEqual([1, 2, 3]);

    for (const routine of WARM_UP_ROUTINES) {
      expect(routine.label.trim().length).toBeGreaterThan(0);
      expect(routine.shortLabel.trim().length).toBeGreaterThan(0);
      expect(routine.description.trim().length).toBeGreaterThan(0);
      expect(routine.label).not.toMatch(FORBIDDEN_AI_WORDS);
      expect(routine.description).not.toMatch(FORBIDDEN_AI_WORDS);
    }
  });

  it('covers all 168 (grade × unit × routine) combinations with >= 2 distinct, non-empty, standard-aligned, non-spoiling prompts', () => {
    let comboCount = 0;
    let totalPrompts = 0;
    const seenIds = new Set<string>();

    for (const grade of GRADES) {
      const curriculum = CURRICULUM_BY_GRADE[grade];

      for (const unitNumber of UNITS) {
        const unitMeta = curriculum.units.find((u) => u.unitNumber === unitNumber);
        expect(unitMeta, `Missing curriculum unit G${grade} U${unitNumber}`).toBeDefined();
        const unitStandardsPool = unitMeta!.studios.map((s) => s.standardsFull).join(' ');
        const expectedUnitDomains = extractDomainPrefixes(unitStandardsPool, grade);

        for (const routine of ROUTINES) {
          comboCount += 1;
          const prompts = getWarmUpPrompts(grade, unitNumber, routine);
          expect(
            prompts.length,
            `Expected >= 2 prompts for G${grade} U${unitNumber} ${routine}`
          ).toBeGreaterThanOrEqual(2);

          const headlines = new Set<string>();
          const stimuli = new Set<string>();

          prompts.forEach((prompt, idx) => {
            totalPrompts += 1;

            expect(seenIds.has(prompt.id), `Duplicate prompt id ${prompt.id}`).toBe(false);
            seenIds.add(prompt.id);

            expect(prompt.grade).toBe(grade);
            expect(prompt.unitNumber).toBe(unitNumber);
            expect(prompt.routine).toBe(routine);
            expect(prompt.variationIndex).toBe(idx);
            expect(prompt.unitTitle).toBe(unitMeta!.title);
            expect(prompt.standard.trim().length).toBeGreaterThan(0);

            // Standard domain alignment with src/data/curriculum.ts
            const promptDomains = extractDomainPrefixes(prompt.standard, grade);
            expect(promptDomains.length).toBeGreaterThan(0);
            for (const domain of promptDomains) {
              expect(
                expectedUnitDomains,
                `Standard domain ${domain} in G${grade} U${unitNumber} ${routine} must belong to ${unitStandardsPool}`
              ).toContain(domain);
            }

            // Non-empty fields & zero NaN/undefined leakage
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
            for (const field of textFields) {
              expect(field).not.toMatch(/\bNaN\b|\bundefined\b/);
              expect(field).not.toMatch(FORBIDDEN_AI_WORDS);
            }

            // Anti-spoiler check before Reveal (uniform across all prompts)
            expect(prompt.headline).not.toContain(prompt.revealAnswer);
            expect(prompt.stimulus).not.toContain(prompt.revealAnswer);
            for (const q of prompt.talkQuestions) {
              expect(q.trim().length).toBeGreaterThan(0);
              expect(q).not.toContain(prompt.revealAnswer);
            }
            for (const s of prompt.revealStrategies) {
              expect(s.trim().length).toBeGreaterThan(0);
            }

            // Routine-specific visual & WODB invariants
            if (routine === 'wodb') {
              expect(prompt.wodbItems).toBeDefined();
              expect(prompt.wodbItems).toHaveLength(4);
              const labels = prompt.wodbItems!.map((item) => item.label);
              expect(labels).toEqual(['A', 'B', 'C', 'D']);
              const displays = new Set<string>();
              for (const item of prompt.wodbItems!) {
                expect(item.display.trim().length).toBeGreaterThan(0);
                expect(item.whyUnique.trim().length).toBeGreaterThan(0);
                expect(item.display).not.toMatch(/\bNaN\b|\bundefined\b/);
                expect(item.whyUnique).not.toMatch(/\bNaN\b|\bundefined\b/);
                expect(item.whyUnique).not.toMatch(FORBIDDEN_AI_WORDS);
                expect(prompt.headline).not.toContain(item.whyUnique);
                expect(prompt.stimulus).not.toContain(item.whyUnique);
                for (const q of prompt.talkQuestions) {
                  expect(q).not.toContain(item.whyUnique);
                }
                displays.add(item.display.trim());
              }
              expect(displays.size).toBe(4);
            } else {
              expect(prompt.wodbItems).toBeUndefined();
            }

            if (routine === 'find-error' && prompt.visual?.kind === 'student-work') {
              expect(prompt.visual.studentName.trim().length).toBeGreaterThan(0);
              expect(prompt.visual.claim.trim().length).toBeGreaterThan(0);
              expect(prompt.visual.steps.length).toBeGreaterThan(0);
              expect(prompt.visual.claim).not.toBe(prompt.revealAnswer);
            }
          });

          // Ensure variations within a (grade, unit, routine) are genuinely distinct
          expect(headlines.size).toBe(prompts.length);
          expect(stimuli.size).toBe(prompts.length);

          // getWarmUpPrompt safely wraps negative and out-of-range indices
          expect(getWarmUpPrompt(grade, unitNumber, routine, 0)).toEqual(prompts[0]);
          expect(getWarmUpPrompt(grade, unitNumber, routine, 1)).toEqual(prompts[1]);
          expect(getWarmUpPrompt(grade, unitNumber, routine, prompts.length)).toEqual(prompts[0]);
          expect(getWarmUpPrompt(grade, unitNumber, routine, -1)).toEqual(prompts[prompts.length - 1]);
        }
      }
    }

    expect(comboCount).toBe(168);
    expect(totalPrompts).toBeGreaterThanOrEqual(336);
  });

  it('parses URL hash parameters with safe defaults and maps Exit Ticket topics accurately', () => {
    expect(parseWarmUpGrade(undefined)).toBe(5);
    expect(parseWarmUpGrade('0')).toBe(0);
    expect(parseWarmUpGrade('k')).toBe(0);
    expect(parseWarmUpGrade('K')).toBe(0);
    expect(parseWarmUpGrade('1')).toBe(1);
    expect(parseWarmUpGrade('2')).toBe(2);
    expect(parseWarmUpGrade('3')).toBe(3);
    expect(parseWarmUpGrade('4')).toBe(4);
    expect(parseWarmUpGrade('5')).toBe(5);
    expect(parseWarmUpGrade('99')).toBe(5);

    expect(parseWarmUpUnit(undefined)).toBe(1);
    for (const u of UNITS) {
      expect(parseWarmUpUnit(String(u))).toBe(u);
    }
    expect(parseWarmUpUnit('0')).toBe(1);
    expect(parseWarmUpUnit('8')).toBe(1);
    expect(parseWarmUpUnit('abc')).toBe(1);

    expect(parseWarmUpRoutine(undefined)).toBe('mental-math');
    for (const r of ROUTINES) {
      expect(parseWarmUpRoutine(r)).toBe(r);
    }
    expect(parseWarmUpRoutine('invalid')).toBe('mental-math');

    expect(parseWarmUpVariation(undefined, 2)).toBe(0);
    expect(parseWarmUpVariation('-3', 2)).toBe(0);
    expect(parseWarmUpVariation('abc', 2)).toBe(0);
    expect(parseWarmUpVariation('1', 2)).toBe(1);
    expect(parseWarmUpVariation('3', 2)).toBe(1);
    expect(parseWarmUpVariation('5')).toBe(5);

    expect(parseWarmUpDuration(undefined)).toBe(2);
    expect(parseWarmUpDuration('1')).toBe(1);
    expect(parseWarmUpDuration('2')).toBe(2);
    expect(parseWarmUpDuration('3')).toBe(3);
    expect(parseWarmUpDuration('10')).toBe(2);

    expect(getExitTicketTopicForWarmUp(0, 1)).toBe('gk-unit-1');
    expect(getExitTicketTopicForWarmUp(0, 7)).toBe('gk-unit-7');
    expect(getExitTicketTopicForWarmUp(1, 1)).toBe('g1-unit-1');
    expect(getExitTicketTopicForWarmUp(1, 7)).toBe('g1-unit-7');
    expect(getExitTicketTopicForWarmUp(2, 1)).toBe('g2-unit-1');
    expect(getExitTicketTopicForWarmUp(3, 4)).toBe('g3-unit-4');
    expect(getExitTicketTopicForWarmUp(4, 7)).toBe('g4-unit-7');
    expect(getExitTicketTopicForWarmUp(5, 1)).toBe('unit-1');
  });

  it('enforces Gate 2 R1 visual, anti-spoiler, and WODB uniqueness regressions', () => {
    const g3u7 = getWarmUpPrompt(3, 7, 'mental-math', 1);
    expect(g3u7.id).toBe('g3-u7-mental-math-1');
    expect(g3u7.revealAnswer).toBe('6 inches');
    expect(g3u7.stimulus).not.toContain(g3u7.revealAnswer);

    // g4-u1-mental-math-1: no highlight: true spoilers on answer values (12, 24)
    const g4u1 = getWarmUpPrompt(4, 1, 'mental-math', 1);
    expect(g4u1.id).toBe('g4-u1-mental-math-1');
    expect(g4u1.visual?.kind).toBe('number-line');
    if (g4u1.visual?.kind === 'number-line') {
      const answerMarkers = g4u1.visual.markers.filter((m) => m.pos === 12 || m.pos === 24);
      for (const marker of answerMarkers) {
        expect(marker.highlight).not.toBe(true);
      }
      expect(g4u1.visual.markers.some((m) => m.highlight === true)).toBe(false);
    }

    // g4-u3-notice-wonder-1: fraction bars all have num: 7, den: 6
    const g4u3 = getWarmUpPrompt(4, 3, 'notice-wonder', 1);
    expect(g4u3.id).toBe('g4-u3-notice-wonder-1');
    expect(g4u3.visual?.kind).toBe('fraction-bars');
    if (g4u3.visual?.kind === 'fraction-bars') {
      expect(g4u3.visual.bars.length).toBeGreaterThan(0);
      for (const bar of g4u3.visual.bars) {
        expect(bar.num).toBe(7);
        expect(bar.den).toBe(6);
      }
    }

    // g4-u4-find-error-0: decimal-grid uses mode: 'compare'
    const g4u4Err = getWarmUpPrompt(4, 4, 'find-error', 0);
    expect(g4u4Err.id).toBe('g4-u4-find-error-0');
    expect(g4u4Err.visual?.kind).toBe('decimal-grid');
    if (g4u4Err.visual?.kind === 'decimal-grid') {
      expect(g4u4Err.visual.mode).toBe('compare');
    }

    // Unknown '?' bars set hideCountBeforeReveal: true
    for (const [g, u] of [
      [3, 6],
      [4, 2],
      [5, 6],
    ] as const) {
      const p = getWarmUpPrompt(g, u, 'mental-math', 1);
      expect(p.visual?.kind).toBe('fraction-bars');
      if (p.visual?.kind === 'fraction-bars') {
        const questionBars = p.visual.bars.filter((b) => b.label.includes('?'));
        expect(questionBars.length).toBeGreaterThan(0);
        for (const qb of questionBars) {
          expect(qb.hideCountBeforeReveal).toBe(true);
        }
      }
    }

    // g4-u4-wodb-1 Item D & g3-u2-wodb-1 Item C have non-overlapping whyUnique explanations
    const g4u4Wodb = getWarmUpPrompt(4, 4, 'wodb', 1);
    expect(g4u4Wodb.id).toBe('g4-u4-wodb-1');
    const g4u4Reasons = g4u4Wodb.wodbItems!.map((i) => i.whyUnique);
    expect(new Set(g4u4Reasons).size).toBe(4);
    expect(g4u4Wodb.wodbItems![3].label).toBe('D');
    expect(g4u4Wodb.wodbItems![3].whyUnique.trim().length).toBeGreaterThan(0);
    for (const other of g4u4Wodb.wodbItems!.slice(0, 3)) {
      expect(other.whyUnique).not.toBe(g4u4Wodb.wodbItems![3].whyUnique);
    }

    const g3u2Wodb = getWarmUpPrompt(3, 2, 'wodb', 1);
    expect(g3u2Wodb.id).toBe('g3-u2-wodb-1');
    const g3u2Reasons = g3u2Wodb.wodbItems!.map((i) => i.whyUnique);
    expect(new Set(g3u2Reasons).size).toBe(4);
    expect(g3u2Wodb.wodbItems![2].label).toBe('C');
    expect(g3u2Wodb.wodbItems![2].whyUnique.trim().length).toBeGreaterThan(0);
    for (const other of g3u2Wodb.wodbItems!.filter((i) => i.label !== 'C')) {
      expect(other.whyUnique).not.toBe(g3u2Wodb.wodbItems![2].whyUnique);
    }
  });
});

describe('warmUp pure silent visual timer helpers', () => {
  it('initializes 1 / 2 / 3 min presets in paused state', () => {
    expect(createWarmUpTimerState(1)).toEqual({
      durationMinutes: 1,
      totalSeconds: 60,
      remainingSeconds: 60,
      running: false,
    });
    expect(createWarmUpTimerState(2)).toEqual({
      durationMinutes: 2,
      totalSeconds: 120,
      remainingSeconds: 120,
      running: false,
    });
    expect(createWarmUpTimerState(3)).toEqual({
      durationMinutes: 3,
      totalSeconds: 180,
      remainingSeconds: 180,
      running: false,
    });
  });

  it('supports start, pause, resume, and restart from 0 -> totalSeconds via startOrPauseWarmUpTimer', () => {
    const initial = createWarmUpTimerState(2);

    const started = startOrPauseWarmUpTimer(initial);
    expect(started).toEqual({ ...initial, running: true });

    const mid = { ...started, remainingSeconds: 45 };
    const paused = startOrPauseWarmUpTimer(mid);
    expect(paused).toEqual({ ...mid, running: false });

    const resumed = startOrPauseWarmUpTimer(paused);
    expect(resumed).toEqual({ ...mid, running: true });

    const finished = { ...initial, remainingSeconds: 0, running: false };
    const restarted = startOrPauseWarmUpTimer(finished);
    expect(restarted).toEqual({
      durationMinutes: 2,
      totalSeconds: 120,
      remainingSeconds: 120,
      running: true,
    });
  });

  it('decrements by 1 second, stops cleanly at 0, and clamps at 0 via tickWarmUpTimer', () => {
    const runningTwo = {
      durationMinutes: 1 as const,
      totalSeconds: 60,
      remainingSeconds: 2,
      running: true,
    };

    const oneLeft = tickWarmUpTimer(runningTwo);
    expect(oneLeft).toEqual({
      durationMinutes: 1,
      totalSeconds: 60,
      remainingSeconds: 1,
      running: true,
    });

    const done = tickWarmUpTimer(oneLeft);
    expect(done).toEqual({
      durationMinutes: 1,
      totalSeconds: 60,
      remainingSeconds: 0,
      running: false,
    });

    // Further ticks stay clamped at 0 and paused
    expect(tickWarmUpTimer(done)).toEqual(done);
    expect(tickWarmUpTimer({ ...done, running: true })).toEqual(done);

    // Paused timer with remaining > 0 does not decrement
    const paused = { ...oneLeft, running: false };
    expect(tickWarmUpTimer(paused)).toEqual(paused);
  });

  it('resets timer duration and pauses via resetWarmUpTimer', () => {
    const runningMid = {
      durationMinutes: 2 as const,
      totalSeconds: 120,
      remainingSeconds: 17,
      running: true,
    };

    expect(resetWarmUpTimer(runningMid)).toEqual({
      durationMinutes: 2,
      totalSeconds: 120,
      remainingSeconds: 120,
      running: false,
    });

    expect(resetWarmUpTimer(runningMid, 3)).toEqual({
      durationMinutes: 3,
      totalSeconds: 180,
      remainingSeconds: 180,
      running: false,
    });
  });

  it('formats M:SS countdown strings and computes clamped SVG progress bar widths', () => {
    expect(formatWarmUpTimer(180)).toBe('3:00');
    expect(formatWarmUpTimer(120)).toBe('2:00');
    expect(formatWarmUpTimer(65)).toBe('1:05');
    expect(formatWarmUpTimer(9)).toBe('0:09');
    expect(formatWarmUpTimer(0)).toBe('0:00');
    expect(formatWarmUpTimer(-5)).toBe('0:00');

    expect(computeTimerBarWidth(120, 120)).toBe(360);
    expect(computeTimerBarWidth(60, 120)).toBe(180);
    expect(computeTimerBarWidth(0, 120)).toBe(0);
    expect(computeTimerBarWidth(-10, 120)).toBe(0);
    expect(computeTimerBarWidth(200, 120)).toBe(360);
    expect(computeTimerBarWidth(30, 60, 200)).toBe(100);
    expect(computeTimerBarWidth(10, 0)).toBe(0);
  });
});

describe('warmUp batch API re-exports and 168-combo integration', () => {
  it('returns curated prompts for batchSeed <= 0 and deterministic generated prompts for batchSeed > 0 across all 168 combinations', () => {
    expect(WARM_UP_BATCH_SIZE).toBe(2);
    expect(parseWarmUpBatchSeed(undefined)).toBe(0);
    expect(parseWarmUpBatchSeed('0')).toBe(0);
    expect(parseWarmUpBatchSeed('246810')).toBe(246810);

    const randSeed = randomWarmUpSeed();
    expect(randSeed).toBeGreaterThanOrEqual(100_000);
    expect(randSeed).toBeLessThanOrEqual(999_999);

    const fixedSeed = 246810;
    let comboCount = 0;

    for (const grade of GRADES) {
      for (const unitNumber of UNITS) {
        for (const routine of ROUTINES) {
          comboCount += 1;
          const curated = getWarmUpPrompts(grade, unitNumber, routine);

          // batchSeed = 0 and negative batchSeed fall back to curated prompts
          expect(getWarmUpBatchPrompts(grade, unitNumber, routine, 0)).toEqual(curated);
          expect(getWarmUpBatchPrompts(grade, unitNumber, routine, -7)).toEqual(curated);
          expect(getWarmUpBatchPrompt(grade, unitNumber, routine, 0, 0)).toEqual(
            getWarmUpPrompt(grade, unitNumber, routine, 0)
          );
          expect(getWarmUpBatchPrompt(grade, unitNumber, routine, 1, 0)).toEqual(
            getWarmUpPrompt(grade, unitNumber, routine, 1)
          );

          // batchSeed > 0 returns deterministic generated prompts
          const generated = getWarmUpBatchPrompts(grade, unitNumber, routine, fixedSeed);
          expect(generated).toHaveLength(WARM_UP_BATCH_SIZE);
          expect(getWarmUpBatchPrompts(grade, unitNumber, routine, fixedSeed)).toEqual(generated);
          expect(generated[0].id).toBe(`g${grade}-u${unitNumber}-${routine}-b${fixedSeed}-0`);
          expect(generated[1].id).toBe(`g${grade}-u${unitNumber}-${routine}-b${fixedSeed}-1`);

          // Wrap-around indexing on getWarmUpBatchPrompt
          expect(getWarmUpBatchPrompt(grade, unitNumber, routine, 0, fixedSeed)).toEqual(generated[0]);
          expect(getWarmUpBatchPrompt(grade, unitNumber, routine, 1, fixedSeed)).toEqual(generated[1]);
          expect(getWarmUpBatchPrompt(grade, unitNumber, routine, generated.length, fixedSeed)).toEqual(
            generated[0]
          );
          expect(getWarmUpBatchPrompt(grade, unitNumber, routine, -1, fixedSeed)).toEqual(
            generated[generated.length - 1]
          );

          // pickNextWarmUpSeed yields a valid fresh seed distinct from fixedSeed
          const nextSeed = pickNextWarmUpSeed(grade, unitNumber, routine, fixedSeed, generated);
          expect(nextSeed).toBeGreaterThanOrEqual(100_000);
          expect(nextSeed).toBeLessThanOrEqual(999_999);
          expect(nextSeed).not.toBe(fixedSeed);
        }
      }
    }

    expect(comboCount).toBe(168);
  });

  it('has zero back-to-back character names or opening nouns across static warm-up lists', () => {
    for (const grade of GRADES) {
      for (const unitNumber of UNITS) {
        for (const routine of ROUTINES) {
          const prompts = getWarmUpPrompts(grade, unitNumber, routine);
          for (let i = 1; i < prompts.length; i += 1) {
            const prev = prompts[i - 1];
            const curr = prompts[i];
            const prevName = extractCharacterName(prev.stimulus);
            const currName = extractCharacterName(curr.stimulus);
            if (prevName && currName) {
              expect(
                currName.toLowerCase(),
                `Static G${grade} U${unitNumber} ${routine} name collision`
              ).not.toBe(prevName.toLowerCase());
            }
            const prevNoun = getLeadingScenarioNoun(prev.stimulus);
            const currNoun = getLeadingScenarioNoun(curr.stimulus);
            if (prevNoun && currNoun) {
              expect(
                currNoun,
                `Static G${grade} U${unitNumber} ${routine} opener collision`
              ).not.toBe(prevNoun);
            }
          }
        }
      }
    }
  });
});
