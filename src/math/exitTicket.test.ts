import { describe, expect, it } from 'vitest';
import {
  EXIT_TICKET_TOPICS,
  generateExitTicket,
  getExitTicketTopicsForGrade,
  parseExitTicketCount,
  parseExitTicketGrade,
  parseExitTicketSeed,
  parseExitTicketTopic,
} from './exitTicket.ts';

describe('exitTicket engine', () => {
  it('generates identical questions deterministically for the same topic, count, and seed', () => {
    const a = generateExitTicket('mixed', 5, 123456);
    const b = generateExitTicket('mixed', 5, 123456);
    expect(a).toHaveLength(5);
    expect(a.map((q) => q.prompt)).toEqual(b.map((q) => q.prompt));
    expect(a.map((q) => q.expectedDisplay)).toEqual(b.map((q) => q.expectedDisplay));

    const c = generateExitTicket('mixed', 5, 654321);
    expect(c.map((q) => q.prompt)).not.toEqual(a.map((q) => q.prompt));
  });

  it('produces valid gradable questions across all topics (Grades 3, 4, and 5)', () => {
    for (const meta of EXIT_TICKET_TOPICS) {
      const qs = generateExitTicket(meta.id, 5, 202605);
      expect(qs).toHaveLength(5);
      for (const q of qs) {
        expect(q.prompt.length).toBeGreaterThan(10);
        expect(q.expectedDisplay.length).toBeGreaterThan(0);
        expect(q.checkAnswer(q.expectedDisplay).ok).toBe(true);
        expect(q.checkAnswer('definitely-wrong').ok).toBe(false);
      }
    }
  });

  it('filters topics by grade and parses grade/topic parameters with backward compatibility', () => {
    expect(getExitTicketTopicsForGrade(3).map((t) => t.id)).toEqual(['g3-unit-1']);
    expect(getExitTicketTopicsForGrade(4).map((t) => t.id)).toEqual(['g4-unit-1']);
    expect(getExitTicketTopicsForGrade(5).map((t) => t.id)).toContain('mixed');
    expect(parseExitTicketGrade('3')).toBe(3);
    expect(parseExitTicketGrade('4')).toBe(4);
    expect(parseExitTicketGrade(undefined, 'g3-unit-1')).toBe(3);
    expect(parseExitTicketGrade(undefined, 'g4-unit-1')).toBe(4);
    expect(parseExitTicketGrade(undefined, 'unit-4')).toBe(5);
    expect(parseExitTicketTopic('unit-4', 3)).toBe('g3-unit-1');
    expect(parseExitTicketTopic('g4-unit-1', 4)).toBe('g4-unit-1');
  });

  it('never leaks opposite decimal-shift wording or raw "sub" in feedback', () => {
    const u6 = generateExitTicket('unit-6', 5, 202605);
    for (const q of u6) {
      const fb = q.checkAnswer('999999').feedback;
      expect(fb).not.toContain('Shift the decimal');
      expect(fb).not.toMatch(/\bthen sub\./i);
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

  it('safely parses route parameters with defaults', () => {
    expect(parseExitTicketTopic('unit-4')).toBe('unit-4');
    expect(parseExitTicketTopic('bogus')).toBe('mixed');
    expect(parseExitTicketCount('3')).toBe(3);
    expect(parseExitTicketCount('4')).toBe(4);
    expect(parseExitTicketCount('99')).toBe(5);
    expect(parseExitTicketSeed('555123')).toBe(555123);
    expect(parseExitTicketSeed('-5')).toBe(202605);
  });
});
