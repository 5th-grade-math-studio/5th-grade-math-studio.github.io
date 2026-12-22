import { describe, expect, it } from 'vitest';
import {
  EXIT_TICKET_TOPICS,
  generateExitTicket,
  parseExitTicketCount,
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

  it('produces valid gradable questions across all 8 topics', () => {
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
