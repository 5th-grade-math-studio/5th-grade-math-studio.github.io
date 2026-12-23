import { describe, expect, it } from 'vitest';
import { EXIT_TICKET_TOPICS, generateExitTicket } from '../math/exitTicket.ts';
import { extractRequiredNumbers } from './WordProblemStudioPage.tsx';

describe('WordProblemStudioPage extractRequiredNumbers', () => {
  it('does not extract placeholder 0 from decimal format hint 0.xx', () => {
    const prompt = 'Add: 1/10 + 82/100 = ? (write as a decimal like 0.xx)';
    expect(extractRequiredNumbers(prompt)).toEqual(['1/10', '82/100']);
  });

  it('extracts valid requiredNumbers within prompt slice bounds across all 24 topics', () => {
    const seeds = [202605, 1, 2, 42, 999];
    for (const meta of EXIT_TICKET_TOPICS) {
      for (const seed of seeds) {
        for (const q of generateExitTicket(meta.id, 6, seed)) {
          const nums = extractRequiredNumbers(q.prompt);
          if (nums.length > 8) continue;
          const slicedPrompt = q.prompt.slice(0, 400);
          for (const n of nums) {
            expect(slicedPrompt).toContain(n);
          }
        }
      }
    }
  });
});
