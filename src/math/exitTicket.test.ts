import { describe, expect, it } from 'vitest';
import { evaluateQuestionCraftItem, evaluateQuestionCraftSet } from '../audit/questionCraft.ts';
import { extractCharacterName, getLeadingScenarioNoun } from './antiAdjacency.ts';
import { evaluateQuestionDiagram } from './diagramAudit/rules.ts';
import {
  EXIT_TICKET_TOPICS,
  generateExitTicket,
  getDefaultTopicForGrade,
  getExitTicketTopicsForGrade,
  parseExitTicketCount,
  parseExitTicketGrade,
  parseExitTicketSeed,
  parseExitTicketTopic,
  type ExitTicketTopic,
} from './exitTicket.ts';
import { verifyTextPromptWithOracle } from './mathOracle.ts';
import { deriveTopicPdfWorkspace, deriveTopicPrintVisual } from './printWorkspace.ts';

const TEST_SEEDS = [202605, 111111, 345678, 777999, 901234] as const;

describe('exitTicket engine', () => {
  it('exposes all 48 topics (8 per grade across Kindergarten and Grades 1, 2, 3, 4, and 5)', () => {
    expect(EXIT_TICKET_TOPICS).toHaveLength(48);
    expect(getExitTicketTopicsForGrade(0).map((t) => t.id)).toEqual([
      'gk-mixed',
      'gk-unit-1',
      'gk-unit-2',
      'gk-unit-3',
      'gk-unit-4',
      'gk-unit-5',
      'gk-unit-6',
      'gk-unit-7',
    ]);
    expect(getExitTicketTopicsForGrade(1).map((t) => t.id)).toEqual([
      'g1-mixed',
      'g1-unit-1',
      'g1-unit-2',
      'g1-unit-3',
      'g1-unit-4',
      'g1-unit-5',
      'g1-unit-6',
      'g1-unit-7',
    ]);
    expect(getExitTicketTopicsForGrade(2).map((t) => t.id)).toEqual([
      'g2-mixed',
      'g2-unit-1',
      'g2-unit-2',
      'g2-unit-3',
      'g2-unit-4',
      'g2-unit-5',
      'g2-unit-6',
      'g2-unit-7',
    ]);
    expect(getExitTicketTopicsForGrade(3).map((t) => t.id)).toEqual([
      'g3-mixed',
      'g3-unit-1',
      'g3-unit-2',
      'g3-unit-3',
      'g3-unit-4',
      'g3-unit-5',
      'g3-unit-6',
      'g3-unit-7',
    ]);
    expect(getExitTicketTopicsForGrade(4).map((t) => t.id)).toEqual([
      'g4-mixed',
      'g4-unit-1',
      'g4-unit-2',
      'g4-unit-3',
      'g4-unit-4',
      'g4-unit-5',
      'g4-unit-6',
      'g4-unit-7',
    ]);
    expect(getExitTicketTopicsForGrade(5).map((t) => t.id)).toEqual([
      'mixed',
      'unit-1',
      'unit-2',
      'unit-3',
      'unit-4',
      'unit-5',
      'unit-6',
      'unit-7',
    ]);
  });

  it('generates identical questions deterministically for the same topic, count, and seed across all 48 topics', () => {
    for (const meta of EXIT_TICKET_TOPICS) {
      const a = generateExitTicket(meta.id, 5, 123456);
      const b = generateExitTicket(meta.id, 5, 123456);
      expect(a).toHaveLength(5);
      expect(a.map((q) => q.prompt)).toEqual(b.map((q) => q.prompt));
      expect(a.map((q) => q.expectedDisplay)).toEqual(b.map((q) => q.expectedDisplay));

      const c = generateExitTicket(meta.id, 5, 654321);
      expect(c.map((q) => q.prompt)).not.toEqual(a.map((q) => q.prompt));
    }
  });

  it('spirals across all 7 units in gk-mixed, g1-mixed, g2-mixed, g3-mixed, g4-mixed, and mixed', () => {
    const checkSpiral = (mixedTopic: ExitTicketTopic, expectedPrefix: string) => {
      const seenUnits = new Set<string>();
      for (const seed of TEST_SEEDS) {
        const qs = generateExitTicket(mixedTopic, 5, seed);
        expect(qs).toHaveLength(5);
        for (const q of qs) {
          seenUnits.add(q.id.split('-')[0]);
        }
      }
      expect(seenUnits.size).toBe(7);
      for (let u = 1; u <= 7; u++) {
        expect(seenUnits.has(`${expectedPrefix}${u}`)).toBe(true);
      }
    };

    checkSpiral('gk-mixed', 'gku');
    checkSpiral('g1-mixed', 'g1u');
    checkSpiral('g2-mixed', 'g2u');
    checkSpiral('g3-mixed', 'g3u');
    checkSpiral('g4-mixed', 'g4u');
    checkSpiral('mixed', 'u');
  });

  it('produces valid gradable questions across all 48 topics and multiple seeds', () => {
    for (const meta of EXIT_TICKET_TOPICS) {
      for (const seed of TEST_SEEDS) {
        const qs = generateExitTicket(meta.id, 5, seed);
        expect(qs).toHaveLength(5);
        for (const q of qs) {
          expect(q.prompt.length).toBeGreaterThan(10);
          expect(q.expectedDisplay.length).toBeGreaterThan(0);
          expect(q.checkAnswer(q.expectedDisplay).ok, `${meta.id} seed=${seed} prompt=${q.prompt}`).toBe(true);
          expect(q.checkAnswer(`  ${q.expectedDisplay}  `).ok).toBe(true);
          expect(q.checkAnswer('definitely-wrong').ok).toBe(false);
        }
      }
    }
  });

  it('preserves Grade 5 URLs, Milestone A URLs, Kindergarten falsy-zero, and grade-switch defaults', () => {
    expect(getDefaultTopicForGrade(0)).toBe('gk-mixed');
    expect(getDefaultTopicForGrade(1)).toBe('g1-mixed');
    expect(getDefaultTopicForGrade(2)).toBe('g2-mixed');
    expect(getDefaultTopicForGrade(3)).toBe('g3-mixed');
    expect(getDefaultTopicForGrade(4)).toBe('g4-mixed');
    expect(getDefaultTopicForGrade(5)).toBe('mixed');

    expect(parseExitTicketGrade('0')).toBe(0);
    expect(parseExitTicketGrade('k')).toBe(0);
    expect(parseExitTicketGrade('K')).toBe(0);
    expect(parseExitTicketGrade('1')).toBe(1);
    expect(parseExitTicketGrade('2')).toBe(2);
    expect(parseExitTicketGrade('3')).toBe(3);
    expect(parseExitTicketGrade('4')).toBe(4);
    expect(parseExitTicketGrade('5')).toBe(5);
    expect(parseExitTicketGrade(undefined, 'gk-unit-1')).toBe(0);
    expect(parseExitTicketGrade(undefined, 'gk-mixed')).toBe(0);
    expect(parseExitTicketGrade(undefined, 'g1-unit-1')).toBe(1);
    expect(parseExitTicketGrade(undefined, 'g1-mixed')).toBe(1);
    expect(parseExitTicketGrade(undefined, 'g2-unit-1')).toBe(2);
    expect(parseExitTicketGrade(undefined, 'g2-mixed')).toBe(2);
    expect(parseExitTicketGrade(undefined, 'g3-unit-1')).toBe(3);
    expect(parseExitTicketGrade(undefined, 'g3-mixed')).toBe(3);
    expect(parseExitTicketGrade(undefined, 'g4-unit-1')).toBe(4);
    expect(parseExitTicketGrade(undefined, 'g4-mixed')).toBe(4);
    expect(parseExitTicketGrade(undefined, 'unit-4')).toBe(5);
    expect(parseExitTicketGrade(undefined, 'mixed')).toBe(5);

    expect(parseExitTicketTopic('unit-4')).toBe('unit-4');
    expect(parseExitTicketTopic('mixed')).toBe('mixed');
    expect(parseExitTicketTopic('gk-mixed', 0)).toBe('gk-mixed');
    expect(parseExitTicketTopic('gk-unit-1', 0)).toBe('gk-unit-1');
    expect(parseExitTicketTopic('gk-unit-7', 0)).toBe('gk-unit-7');
    expect(parseExitTicketTopic('g1-unit-1', 1)).toBe('g1-unit-1');
    expect(parseExitTicketTopic('g1-unit-7', 1)).toBe('g1-unit-7');
    expect(parseExitTicketTopic('g2-unit-1', 2)).toBe('g2-unit-1');
    expect(parseExitTicketTopic('g2-unit-7', 2)).toBe('g2-unit-7');
    expect(parseExitTicketTopic('g3-unit-1', 3)).toBe('g3-unit-1');
    expect(parseExitTicketTopic('g3-unit-6', 3)).toBe('g3-unit-6');
    expect(parseExitTicketTopic('g4-unit-1', 4)).toBe('g4-unit-1');
    expect(parseExitTicketTopic('g4-unit-7', 4)).toBe('g4-unit-7');

    // Cross-grade mismatch falls back to that grade's default Mixed topic
    expect(parseExitTicketTopic('unit-4', 0)).toBe('gk-mixed');
    expect(parseExitTicketTopic('unit-4', 1)).toBe('g1-mixed');
    expect(parseExitTicketTopic('unit-4', 2)).toBe('g2-mixed');
    expect(parseExitTicketTopic('unit-4', 3)).toBe('g3-mixed');
    expect(parseExitTicketTopic('unit-4', 4)).toBe('g4-mixed');
    expect(parseExitTicketTopic('g3-unit-1', 5)).toBe('mixed');
    expect(parseExitTicketTopic('gk-unit-1', 5)).toBe('mixed');
  });

  it('trims whitespace, strips commas on whole numbers, and rejects malformed strings', () => {
    const g4u6 = generateExitTicket('g4-unit-6', 5, 202605);
    for (const q of g4u6) {
      const noComma = q.expectedDisplay.replace(/,/g, '');
      expect(q.checkAnswer(`  ${noComma}  `).ok).toBe(true);
      expect(q.checkAnswer(` ${q.expectedDisplay} `).ok).toBe(true);
      expect(q.checkAnswer('12abc').ok).toBe(false);
      expect(q.checkAnswer('0.75').ok).toBe(false);
      expect(q.checkAnswer('   ').ok).toBe(false);
    }

    const g3u6 = generateExitTicket('g3-unit-6', 5, 202605);
    const timeQ = g3u6.find((q) => q.inputKind === 'time');
    expect(timeQ).toBeDefined();
    if (timeQ) {
      expect(timeQ.checkAnswer(` ${timeQ.expectedDisplay} `).ok).toBe(true);
      expect(timeQ.checkAnswer('10:0').ok).toBe(false);
      expect(timeQ.checkAnswer('10:0').feedback).toContain('h:mm');
      expect(timeQ.checkAnswer('3abc').ok).toBe(false);
      expect(timeQ.checkAnswer('4:ab').ok).toBe(false);
      expect(timeQ.checkAnswer('99').ok).toBe(false);
    }

    for (const topic of ['g3-unit-2', 'g3-unit-3', 'g3-unit-4', 'g3-unit-7', 'g4-unit-1', 'g4-unit-4', 'g4-unit-5', 'g4-unit-7'] as const) {
      const qs = generateExitTicket(topic, 5, 202605);
      for (const q of qs) {
        if (q.inputKind === 'number') {
          expect(q.checkAnswer('12abc').ok, `${topic} should reject 12abc`).toBe(false);
          expect(q.checkAnswer('0.75').ok, `${topic} should reject 0.75`).toBe(false);
        }
      }
    }
  });

  it('accepts equivalent fractions, quarter-inch forms, and trailing-zero decimals', () => {
    // Grade 3 Unit 5 number line fractions accept equivalent forms (e.g. 2/4 -> 1/2, 4/4 -> 1)
    let checkedG3Frac = false;
    for (const seed of [202605, 111111, 222222, 333333]) {
      const qs = generateExitTicket('g3-unit-5', 5, seed);
      for (const q of qs) {
        if (q.inputKind === 'fraction') {
          const [nStr, dStr] = q.expectedDisplay.split('/');
          const n = Number(nStr);
          const d = Number(dStr);
          expect(q.checkAnswer(` ${n * 2}/${d * 2} `).ok).toBe(true);
          if (n === d) {
            expect(q.checkAnswer('1').ok).toBe(true);
          }
          checkedG3Frac = true;
        }
      }
    }
    expect(checkedG3Frac).toBe(true);

    // Grade 3 Unit 6 line plot quarter-inch questions accept unsimplified/improper equivalents
    let checkedQuarterInch = false;
    for (let s = 100; s < 140; s++) {
      const qs = generateExitTicket('g3-unit-6', 5, s);
      for (const q of qs) {
        if (q.inputKind === 'fraction') {
          expect(q.checkAnswer(`  ${q.expectedDisplay}  `).ok).toBe(true);
          if (q.expectedDisplay === '1 1/2') {
            expect(q.checkAnswer('1 2/4').ok).toBe(true);
            expect(q.checkAnswer('6/4').ok).toBe(true);
          } else if (q.expectedDisplay === '1') {
            expect(q.checkAnswer('4/4').ok).toBe(true);
          } else if (q.expectedDisplay === '1/2') {
            expect(q.checkAnswer('2/4').ok).toBe(true);
          }
          checkedQuarterInch = true;
        }
      }
    }
    expect(checkedQuarterInch).toBe(true);

    // Grade 4 Unit 3 fraction operations accept unsimplified & mixed equivalents
    const g4u3 = generateExitTicket('g4-unit-3', 5, 202605);
    for (const q of g4u3) {
      expect(q.inputKind).toBe('fraction');
      expect(q.checkAnswer(` ${q.expectedDisplay} `).ok).toBe(true);
    }

    // Grade 4 Unit 4 tenths + hundredths decimal input accepts equivalent decimal representations
    let checkedDecimal = false;
    for (let s = 202600; s < 202620; s++) {
      const qs = generateExitTicket('g4-unit-4', 5, s);
      for (const q of qs) {
        if (q.inputKind === 'decimal') {
          expect(q.checkAnswer(` ${q.expectedDisplay} `).ok).toBe(true);
          if (q.expectedDisplay.endsWith('0')) {
            expect(q.checkAnswer(q.expectedDisplay.slice(0, -1)).ok).toBe(true);
          }
          checkedDecimal = true;
        }
      }
    }
    expect(checkedDecimal).toBe(true);
  });

  it('never leaks expectedDisplay in hints or wrong-answer feedback across all 40 topics', () => {
    const isSingleDigit = (val: string) => /^\d$/.test(val);
    const isG1234 = (id: ExitTicketTopic) =>
      id.startsWith('g1-') || id.startsWith('g2-') || id.startsWith('g3-') || id.startsWith('g4-');

    for (const meta of EXIT_TICKET_TOPICS) {
      for (const seed of TEST_SEEDS) {
        const qs = generateExitTicket(meta.id, 5, seed);
        for (const q of qs) {
          const expected = q.expectedDisplay;

          if (q.inputKind === 'choice' && q.choices) {
            const isNeutralList = (msg: string) =>
              q.choices!.every((c) => msg.toLowerCase().includes(c.toLowerCase()));
            if (!isNeutralList(q.hint)) {
              expect(q.hint.toLowerCase(), `${meta.id} choice hint leaked`).not.toContain(expected.toLowerCase());
            }
            for (const wrongChoice of q.choices.filter((c) => c !== expected)) {
              const fb = q.checkAnswer(wrongChoice);
              expect(fb.ok).toBe(false);
              if (!isNeutralList(fb.feedback)) {
                expect(fb.feedback.toLowerCase(), `${meta.id} wrong choice leaked`).not.toContain(
                  expected.toLowerCase()
                );
              }
            }
          } else if (isG1234(meta.id)) {
            if (!isSingleDigit(expected)) {
              expect(q.hint, `${meta.id} hint leaked ${expected}`).not.toContain(expected);
            }
            const wrongInputs =
              q.inputKind === 'time'
                ? ['12:59', '1:01', '3abc']
                : q.inputKind === 'pair'
                  ? ['99, 99', '0, 0']
                  : q.inputKind === 'fraction'
                    ? ['99/100', '1/99']
                    : q.inputKind === 'decimal'
                      ? ['9.99', '0.01']
                      : ['999999', '1'];

            for (const wrongVal of wrongInputs) {
              if (wrongVal === expected) continue;
              const fb = q.checkAnswer(wrongVal);
              if (!fb.ok && !isSingleDigit(expected)) {
                expect(fb.feedback, `${meta.id} wrong feedback for ${wrongVal} leaked ${expected}`).not.toContain(
                  expected
                );
              }
            }
          }
        }
      }
    }

    // Legacy Grade 5 wording checks
    const u6 = generateExitTicket('unit-6', 5, 202605);
    for (const q of u6) {
      const fb = q.checkAnswer('999999').feedback;
      expect(fb).not.toContain('Shift the decimal');
      expect(fb).not.toMatch(/\bthen sub\./i);
      expect(q.hint).not.toContain('place(s)');
      expect(fb).not.toContain('place(s)');
    }
    const u6PluralSamples = Array.from({ length: 20 }, (_, i) => generateExitTicket('unit-6', 5, 1000 + i)).flat();
    expect(u6PluralSamples.some((q) => q.hint.includes('1 place ') || q.checkAnswer('999999').feedback.includes('1 place '))).toBe(true);
    expect(u6PluralSamples.some((q) => q.hint.includes('2 places') || q.checkAnswer('999999').feedback.includes('2 places'))).toBe(true);
    expect(u6PluralSamples.some((q) => q.hint.includes('3 places') || q.checkAnswer('999999').feedback.includes('3 places'))).toBe(true);
    for (const q of u6PluralSamples) {
      expect(q.hint).not.toContain('1 places');
      expect(q.checkAnswer('999999').feedback).not.toContain('1 places');
    }

    // Grade 1 & 2 graphType-matched hints (picture vs bar)
    const g1u1Samples = Array.from({ length: 24 }, (_, i) => generateExitTicket('g1-unit-1', 5, 3000 + i)).flat();
    const g1Pic = g1u1Samples.filter((q) => q.prompt.startsWith('1:1 picture chart'));
    const g1Bar = g1u1Samples.filter((q) => q.prompt.startsWith('1:1 bar chart'));
    expect(g1Pic.length).toBeGreaterThan(0);
    expect(g1Bar.length).toBeGreaterThan(0);
    for (const q of g1Pic) {
      expect(q.hint).toContain('Each picture symbol stands for 1.');
      expect(q.hint).not.toContain('Each mark or square');
    }
    for (const q of g1Bar) {
      expect(q.hint).toContain('Each bar square stands for 1.');
      expect(q.hint).not.toContain('Each mark or square');
    }

    const g2u1Samples = Array.from({ length: 24 }, (_, i) => generateExitTicket('g2-unit-1', 5, 4000 + i)).flat();
    const g2Pic = g2u1Samples.filter((q) => q.prompt.startsWith('1:1 picture graph'));
    const g2Bar = g2u1Samples.filter((q) => q.prompt.startsWith('1:1 bar graph'));
    expect(g2Pic.length).toBeGreaterThan(0);
    expect(g2Bar.length).toBeGreaterThan(0);
    for (const q of g2Pic) {
      expect(q.hint).toContain('Each picture symbol stands for 1.');
      expect(q.hint).not.toContain('Each picture or bar square');
    }
    for (const q of g2Bar) {
      expect(q.hint).toContain('Each bar square stands for 1.');
      expect(q.hint).not.toContain('Each picture or bar square');
    }

    // Grade 3 Unit 1 Picture graph feedback uses symbol(s) and never grid step(s)
    const g3u1PictureQs = Array.from({ length: 40 }, (_, i) => generateExitTicket('g3-unit-1', 5, 6000 + i))
      .flat()
      .filter((q) => q.prompt.startsWith('Picture graph —'));
    expect(g3u1PictureQs.length).toBeGreaterThan(10);
    for (const q of g3u1PictureQs) {
      const okFb = q.checkAnswer(q.expectedDisplay);
      expect(okFb.ok).toBe(true);
      expect(okFb.feedback).not.toMatch(/\bgrid steps?\b/);
    }
    expect(g3u1PictureQs.some((q) => /\bsymbols?\b/.test(q.checkAnswer(q.expectedDisplay).feedback))).toBe(true);

    // Grade 1 Unit 4 120-chart specialized hint & feedback by move + crossedTen
    const g1u4ChartQs = Array.from({ length: 60 }, (_, i) => generateExitTicket('g1-unit-4', 5, 5000 + i))
      .flat()
      .filter((q) => q.prompt.includes('On the 120-chart'));
    expect(g1u4ChartQs.length).toBeGreaterThan(10);
    for (const q of g1u4ChartQs) {
      expect(q.hint).not.toContain('Moving up or down 1 row');
      expect(q.hint).not.toContain('forward (+1) or backward (−1)');
      const match = q.prompt.match(/start at (\d+) and move (\+1|-1|\+10|-10)\./);
      expect(match).not.toBeNull();
      if (match) {
        const from = Number(match[1]);
        const move = match[2];
        const expected = Number(q.expectedDisplay);
        const crossed = Math.floor((from - 1) / 10) !== Math.floor((expected - 1) / 10);
        if (move === '+10') {
          expect(q.hint).toContain('Moving down 1 row');
          expect(q.checkAnswer(String(from + 1)).feedback).toContain('Moving down 1 row');
        } else if (move === '-10') {
          expect(q.hint).toContain('Moving up 1 row');
          expect(q.checkAnswer(String(from - 1)).feedback).toContain('Moving up 1 row');
        } else if (move === '+1') {
          expect(q.hint).toContain(crossed ? 'wraps down' : 'to the right along the same row');
        } else {
          expect(q.hint).toContain(crossed ? 'wraps up' : 'to the left along the same row');
        }
      }
    }
    const u2 = generateExitTicket('unit-2', 5, 202605);
    for (const q of u2) {
      expect(q.hint).not.toContain(`= ${q.expectedDisplay}`);
    }
    const u7 = generateExitTicket('unit-7', 5, 202605);
    for (const q of u7) {
      expect(q.hint).not.toContain(q.expectedDisplay);
    }
  });

  it('provides misconception-aware diagnostic feedback without spoiling answers', () => {
    // G3 Unit 2 tiling perimeter trap
    const g3u2 = generateExitTicket('g3-unit-2', 3, 202605);
    const tilingQ = g3u2[0];
    const match = tilingQ.prompt.match(/(\d+) rows and (\d+) columns/);
    expect(match).not.toBeNull();
    if (match) {
      const r = Number(match[1]);
      const c = Number(match[2]);
      const perimTrap = tilingQ.checkAnswer(String(2 * (r + c)));
      expect(perimTrap.ok).toBe(false);
      expect(perimTrap.feedback.toLowerCase()).toContain('perimeter');
      expect(perimTrap.feedback).not.toContain(tilingQ.expectedDisplay);
    }

    // G4 Unit 7 rectangle diagonal symmetry trap
    let foundRect = false;
    for (let s = 1; s < 40; s++) {
      const qs = generateExitTicket('g4-unit-7', 3, s);
      const rectQ = qs.find((q) => q.prompt.includes('Rectangle'));
      if (rectQ) {
        const fb = rectQ.checkAnswer('4');
        expect(fb.ok).toBe(false);
        expect(fb.feedback.toLowerCase()).toContain('diagonal');
        expect(fb.feedback).not.toContain('2');
        foundRect = true;
        break;
      }
    }
    expect(foundRect).toBe(true);
  });

  it('never leaks unrendered studio terms, partial-product answers, or "1 inches" across G3/G4 tickets', () => {
    const forbiddenStudioTerms = [
      'Fact Triangle',
      'top of the triangle',
      'shaded inside',
      'tick interval',
      'highlighted categories',
    ];

    for (const meta of EXIT_TICKET_TOPICS) {
      if (
        !meta.id.startsWith('g1-') &&
        !meta.id.startsWith('g2-') &&
        !meta.id.startsWith('g3-') &&
        !meta.id.startsWith('g4-')
      ) {
        continue;
      }
      for (const seed of TEST_SEEDS) {
        const qs = generateExitTicket(meta.id, 5, seed);
        for (const q of qs) {
          expect(q.prompt).not.toMatch(/\b1 inches\b/i);
          expect(q.hint).not.toMatch(/\b1 inches\b/i);
          const wrongProbes =
            q.inputKind === 'choice' && q.choices
              ? q.choices.filter((c) => c !== q.expectedDisplay)
              : q.inputKind === 'time'
                ? ['10:0', '12:59']
                : q.inputKind === 'fraction'
                  ? ['bad-input', '99/100']
                  : ['999999', '1', '0'];

          for (const probe of wrongProbes) {
            if (probe === q.expectedDisplay) continue;
            const fb = q.checkAnswer(probe);
            if (!fb.ok) {
              for (const term of forbiddenStudioTerms) {
                expect(fb.feedback.toLowerCase(), `${meta.id} seed=${seed} leaked "${term}"`).not.toContain(
                  term.toLowerCase()
                );
              }
              expect(fb.feedback, `${meta.id} wrong feedback leaked "1 inches"`).not.toMatch(/\b1 inches\b/i);
              if (meta.id === 'g3-unit-2') {
                expect(fb.feedback).not.toMatch(/\(\d+\s*×\s*\d+\s*=\s*\d+\)/);
              }
              if (meta.id === 'g4-unit-3') {
                expect(fb.feedback).not.toContain('5/4');
                expect(fb.feedback).not.toContain('1 1/4');
              }
            }
          }
        }
      }
    }

    // Verify 4-quarter line plot questions use "1 inch" (singular), never "1 inches"
    let checkedOneInchCount = false;
    for (let s = 1; s < 300; s++) {
      const qs = generateExitTicket('g3-unit-6', 5, s);
      for (const q of qs) {
        if (q.prompt.includes('measure exactly 1 inch?')) {
          expect(q.prompt).not.toContain('1 inches');
          expect(q.checkAnswer(q.expectedDisplay).feedback).toContain('1 inch');
          expect(q.checkAnswer(q.expectedDisplay).feedback).not.toContain('1 inches');
          checkedOneInchCount = true;
        }
        if (q.unitLabel.includes('Line Plots') && q.inputKind === 'fraction' && q.expectedDisplay === '1') {
          const okFb = q.checkAnswer('1').feedback;
          expect(okFb).toContain('1 inch');
          expect(okFb).not.toContain('1 inches');
        }
      }
      if (checkedOneInchCount) break;
    }
    expect(checkedOneInchCount).toBe(true);
  });

  it('supports count = 6 deterministically across all 48 topics while keeping parseExitTicketCount at 3 | 4 | 5', () => {
    for (const meta of EXIT_TICKET_TOPICS) {
      const a = generateExitTicket(meta.id, 6, 202605);
      const b = generateExitTicket(meta.id, 6, 202605);
      expect(a).toHaveLength(6);
      expect(a.map((q) => q.prompt)).toEqual(b.map((q) => q.prompt));
      for (const q of a) {
        expect(q.prompt.length).toBeGreaterThan(10);
        expect(q.checkAnswer(q.expectedDisplay).ok, `${meta.id} count=6 prompt=${q.prompt}`).toBe(true);
      }
    }

    for (const mixedTopic of ['gk-mixed', 'g1-mixed', 'g2-mixed', 'g3-mixed', 'g4-mixed', 'mixed'] as const) {
      const qs = generateExitTicket(mixedTopic, 6, 202605);
      const unitIds = new Set(qs.map((q) => q.id.split('-')[0]));
      expect(unitIds.size).toBe(6);
    }

    expect(parseExitTicketCount('3')).toBe(3);
    expect(parseExitTicketCount('4')).toBe(4);
    expect(parseExitTicketCount('5')).toBe(5);
    expect(parseExitTicketCount('6')).toBe(5);
  });

  it('safely parses route parameters with defaults', () => {
    expect(parseExitTicketTopic('unit-4')).toBe('unit-4');
    expect(parseExitTicketTopic('bogus')).toBe('mixed');
    expect(parseExitTicketCount('3')).toBe(3);
    expect(parseExitTicketCount('4')).toBe(4);
    expect(parseExitTicketCount('99')).toBe(5);
    expect(parseExitTicketSeed('555123')).toBe(555123);
    expect(parseExitTicketSeed('-5')).toBe(202605);
  });

  it('never emits duplicate prompts in 5-question unit-7 tickets across 1,000 seeds and passes checkAnswer across all 48 topics', () => {
    for (let seed = 100001; seed < 101001; seed++) {
      const qs = generateExitTicket('unit-7', 5, seed);
      expect(qs).toHaveLength(5);
      const prompts = qs.map((q) => q.prompt);
      expect(new Set(prompts).size, `unit-7 seed=${seed} emitted duplicate prompt`).toBe(5);
      for (const q of qs) {
        expect(q.checkAnswer(q.expectedDisplay).ok, `unit-7 seed=${seed} failed checkAnswer`).toBe(true);
      }
    }

    for (const meta of EXIT_TICKET_TOPICS) {
      for (let i = 0; i < 45; i++) {
        const seed = 200000 + i * 7919;
        const qs = generateExitTicket(meta.id, 5, seed);
        expect(qs).toHaveLength(5);
        for (const q of qs) {
          expect(
            q.checkAnswer(q.expectedDisplay).ok,
            `${meta.id} seed=${seed} (${q.id}) expectedDisplay=${q.expectedDisplay} failed`
          ).toBe(true);
        }
      }
    }
  });

  it('enforces anti-adjacency and zero question-craft defects/WARNs across all 48 topics and rotating seeds', () => {
    const craftSeeds = [202601, 202602, 202603, 202605, 20261226, 20270101, 99991] as const;
    for (const seed of craftSeeds) {
      for (const meta of EXIT_TICKET_TOPICS) {
        const qs = generateExitTicket(meta.id, 5, seed);
        expect(qs).toHaveLength(5);

        for (let i = 1; i < qs.length; i++) {
          const prevName = extractCharacterName(qs[i - 1].prompt);
          const currName = extractCharacterName(qs[i].prompt);
          if (prevName && currName) {
            expect(
              currName.toLowerCase(),
              `${meta.id} seed=${seed} repeated name "${currName}" at index ${i}`
            ).not.toBe(prevName.toLowerCase());
          }
          const prevNoun = getLeadingScenarioNoun(qs[i - 1].prompt);
          const currNoun = getLeadingScenarioNoun(qs[i].prompt);
          if (prevNoun && currNoun) {
            expect(
              currNoun,
              `${meta.id} seed=${seed} repeated leading noun "${currNoun}" at index ${i}`
            ).not.toBe(prevNoun);
          }
        }

        const craftItems = qs.map((q, idx) => ({
          id: `${meta.id}:${seed}:${idx}:${q.id}`,
          domain: 'math' as const,
          surface: 'exit-ticket' as const,
          grade: meta.grade,
          setId: `${meta.id}:${seed}`,
          prompt: q.prompt,
          hint: q.hint,
          hintRole: 'student-hint' as const,
          choices: q.choices,
          expectedDisplay: q.expectedDisplay,
          inputKind: q.inputKind,
          singleBlank: true,
        }));
        const penalties = evaluateQuestionCraftSet(craftItems);
        for (const item of craftItems) {
          const res = evaluateQuestionCraftItem(item, penalties.get(item.id));
          expect(
            res.hardDefects,
            `${item.id} hard defects: ${res.hardDefects.map((d) => d.message).join('; ')}`
          ).toHaveLength(0);
          expect(
            res.warnings,
            `${item.id} warnings: ${res.warnings.map((w) => `${w.rule}:${w.message}`).join('; ')}`
          ).toHaveLength(0);
        }
      }
    }
  });

  it('keeps gk-unit-7 "Classroom 3D Shapes" sorted-category prompts aligned with diagramAudit, mathOracle, and Question Craft', () => {
    let seenClassroom3DShapes = false;
    for (const seed of [20261226, 20261327, 20270101, 99991, 424242, 1357911]) {
      const qs = generateExitTicket('gk-unit-7', 5, seed);
      for (const q of qs) {
        if (!q.prompt.includes('Classroom 3D Shapes')) continue;
        seenClassroom3DShapes = true;
        expect(q.prompt).toMatch(/^Sorted\b/);

        const printVisual = deriveTopicPrintVisual('gk-unit-7', q.prompt);
        const pdfWorkspace = deriveTopicPdfWorkspace('gk-unit-7', q.prompt);
        expect(printVisual?.kind).toBe('ten-frame');
        if (printVisual?.kind === 'ten-frame') {
          expect(printVisual.filledA).toBe(Number(q.expectedDisplay));
        }

        const diagramFindings = evaluateQuestionDiagram({
          surface: 'exit-ticket',
          generator: 'gk-unit-7',
          grade: 0,
          unitOrTopic: q.unitLabel,
          standard: q.standard,
          seed,
          prompt: q.prompt,
          expectedDisplay: q.expectedDisplay,
          choices: q.choices,
          printVisual,
          pdfWorkspace,
          suspectedFiles: ['src/math/exitTicket/gradeK.ts'],
        });
        expect(diagramFindings, `seed=${seed} diagram findings: ${JSON.stringify(diagramFindings)}`).toHaveLength(0);

        const oracleRes = verifyTextPromptWithOracle(q.prompt, q.expectedDisplay);
        expect(oracleRes.matched).toBe(true);
        expect(oracleRes.ok).toBe(true);

        const craftRes = evaluateQuestionCraftItem({
          id: `gk-unit-7:${seed}:${q.id}`,
          domain: 'math',
          surface: 'exit-ticket',
          grade: 0,
          setId: `gk-unit-7:${seed}`,
          prompt: q.prompt,
          hint: q.hint,
          hintRole: 'student-hint',
          choices: q.choices,
          expectedDisplay: q.expectedDisplay,
          inputKind: q.inputKind,
          singleBlank: true,
        });
        expect(craftRes.hardDefects).toHaveLength(0);
        expect(craftRes.warnings).toHaveLength(0);
        expect(craftRes.metrics.fleschKincaid).toBeLessThanOrEqual(5.0);
        expect(craftRes.metrics.maxSentenceWords).toBeLessThanOrEqual(20);
        expect(craftRes.metrics.wordCount).toBeLessThanOrEqual(28);
      }
    }
    expect(seenClassroom3DShapes).toBe(true);
  });
});
