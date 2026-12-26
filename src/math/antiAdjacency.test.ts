import { describe, expect, it } from 'vitest';
import {
  evaluateQuestionCraftSet,
  type QuestionCraftInputItem,
} from '../audit/questionCraft.ts';
import {
  applyWorksheetAntiAdjacency,
  CHARACTER_NAMES,
  diversifyLeadingArticle,
  ensureAntiAdjacency,
  extractCharacterName,
  FEMALE_NAMES,
  getLeadingScenarioNoun,
  MALE_NAMES,
  NEUTRAL_NAMES,
  replaceWordInText,
} from './antiAdjacency.ts';

interface TestCard {
  id: number;
  prompt: string;
  hint?: string;
  stepsSummary: string;
  visual?: { kind: string; studentName?: string };
}

function toCraftItems(cards: readonly TestCard[], setId = 'test-set'): QuestionCraftInputItem[] {
  return cards.map((card, idx) => ({
    id: `item-${idx}`,
    domain: 'math',
    surface: 'worksheet',
    grade: 3,
    setId,
    prompt: card.prompt,
    hint: card.hint,
  }));
}

describe('antiAdjacency name pools & detection parity', () => {
  it('partitions name pools cleanly and covers all CHARACTER_NAMES', () => {
    const union = new Set<string>([...FEMALE_NAMES, ...MALE_NAMES, ...NEUTRAL_NAMES]);
    expect(union.size).toBe(FEMALE_NAMES.length + MALE_NAMES.length + NEUTRAL_NAMES.length);
    for (const name of CHARACTER_NAMES) {
      expect(union.has(name)).toBe(true);
    }
  });

  it('extracts character names and leading scenario nouns after routine prefixes and bilingual wrappers', () => {
    expect(extractCharacterName("Maya's stickers total 24.\nES: Las calcomanías de Maya son 24.")).toBe(
      'Maya'
    );
    expect(extractCharacterName('No names here.')).toBeUndefined();

    expect(getLeadingScenarioNoun('A rectangle is 6 cm long.')).toBe('rectangle');
    expect(
      getLeadingScenarioNoun('5-MINUTE WARM-UP (3.MD.C.7): An angle measures 45°. (Vocab: angle)')
    ).toBe('angle');
    expect(getLeadingScenarioNoun('The blocks are stacked 3 high.\nES: Los bloques...')).toBe(
      'blocks'
    );
    expect(getLeadingScenarioNoun("Maya's story: A garden has 4 rows.")).toBe('garden');
    expect(getLeadingScenarioNoun('This rectangle is 6 cm long.')).toBe('');
  });

  it('diversifies leading articles into This or These without losing routine prefixes or bilingual tails', () => {
    expect(diversifyLeadingArticle('A rectangle is 6 cm long.')).toBe(
      'This rectangle is 6 cm long.'
    );
    expect(diversifyLeadingArticle('An angle measures 45°.')).toBe('This angle measures 45°.');
    expect(diversifyLeadingArticle('The blocks are stacked 3 high.')).toBe(
      'These blocks are stacked 3 high.'
    );
    expect(diversifyLeadingArticle('The bus arrives at 3:15.')).toBe('This bus arrives at 3:15.');
    expect(diversifyLeadingArticle('The glass holds 8 oz.')).toBe('This glass holds 8 oz.');
    expect(
      diversifyLeadingArticle(
        "5-MINUTE WARM-UP (3.MD.C.7): A bin holds 24 apples.\nES: Una caja tiene 24 manzanas."
      )
    ).toBe("5-MINUTE WARM-UP (3.MD.C.7): This bin holds 24 apples.\nES: Una caja tiene 24 manzanas.");
  });

  it('replaces whole-word character names while preserving possessives', () => {
    expect(replaceWordInText("Maya gave Maya's friend 4 stickers.", 'Maya', 'Elena')).toBe(
      "Elena gave Elena's friend 4 stickers."
    );
    expect(replaceWordInText('Samson and Sam both count.', 'Sam', 'Liam')).toBe(
      'Samson and Liam both count.'
    );
  });
});

describe('ensureAntiAdjacency Pass A & Pass B', () => {
  it('uses Pass A minimal-disruption reorder when allowReorder !== false to avoid collisions without renaming', () => {
    const items = [
      { id: 1, prompt: 'Maya has 4 boxes of markers.' },
      { id: 2, prompt: 'Maya shares 12 apples equally.' },
      { id: 3, prompt: 'Owen reads 15 pages each day.' },
    ];
    const result = ensureAntiAdjacency(items, {
      allowReorder: true,
      getText: (it) => it.prompt,
      renameCharacter: (it, from, to) => ({
        ...it,
        prompt: replaceWordInText(it.prompt, from, to),
      }),
      diversifyOpener: (it, noun) => ({
        ...it,
        prompt: diversifyLeadingArticle(it.prompt, noun),
      }),
    });

    expect(result.map((r) => r.id)).toEqual([1, 3, 2]);
    expect(result[2].prompt).toBe('Maya shares 12 apples equally.');
  });

  it('preserves gender-matched pools, avoids next-item and currAllNames collisions, and supports isAllowed', () => {
    const items = [
      { id: 1, prompt: 'Maya has 8 stickers.', extra: '' },
      { id: 2, prompt: 'Maya gives Elena 3 stickers and keeps the rest.', extra: 'Hint for Leo' },
      { id: 3, prompt: 'Sofia counts 10 blocks.', extra: '' },
    ];
    const blockedNames = new Set(['Ava']);
    const result = ensureAntiAdjacency(items, {
      allowReorder: false,
      getText: (it) => it.prompt,
      getExtraNamesText: (it) => it.extra,
      renameCharacter: (it, from, to) => ({
        ...it,
        prompt: replaceWordInText(it.prompt, from, to),
      }),
      diversifyOpener: (it, noun) => ({
        ...it,
        prompt: diversifyLeadingArticle(it.prompt, noun),
      }),
      isAllowed: (it) => !blockedNames.has(extractCharacterName(it.prompt) ?? ''),
    });

    expect(result.map((r) => r.id)).toEqual([1, 2, 3]);
    // Maya -> skips Elena (in curr), Sofia (in next), Ava (blocked by isAllowed) -> Mia
    expect(result[1].prompt).toBe('Mia gives Elena 3 stickers and keeps the rest.');
    expect(extractCharacterName(result[1].prompt)).toBe('Mia');
    expect(FEMALE_NAMES as readonly string[]).toContain(extractCharacterName(result[1].prompt));
  });

  it('rotates male names within MALE_NAMES and falls back to CHARACTER_NAMES when gender pool is exhausted', () => {
    const maleChain = [
      { id: 1, prompt: 'Noah read 10 pages. How many pages did he read?' },
      { id: 2, prompt: 'Noah read 12 pages. How many pages did he read?' },
    ];
    const maleRes = ensureAntiAdjacency(maleChain, {
      allowReorder: false,
      getText: (it) => it.prompt,
      renameCharacter: (it, from, to) => ({
        ...it,
        prompt: replaceWordInText(it.prompt, from, to),
      }),
      diversifyOpener: (it, noun) => ({
        ...it,
        prompt: diversifyLeadingArticle(it.prompt, noun),
      }),
    });
    const renamed = extractCharacterName(maleRes[1].prompt)!;
    expect(MALE_NAMES as readonly string[]).toContain(renamed);
    expect(renamed).not.toBe('Noah');

    const exhausted = [
      { id: 1, prompt: 'Maya counted 2 blocks.' },
      {
        id: 2,
        prompt: 'Maya, Elena, Sofia, Ava, Mia, and Zoe each counted 3 blocks.',
      },
    ];
    const fallbackRes = ensureAntiAdjacency(exhausted, {
      allowReorder: false,
      getText: (it) => it.prompt,
      renameCharacter: (it, from, to) => ({
        ...it,
        prompt: replaceWordInText(it.prompt, from, to),
      }),
      diversifyOpener: (it, noun) => ({
        ...it,
        prompt: diversifyLeadingArticle(it.prompt, noun),
      }),
    });
    expect(extractCharacterName(fallbackRes[1].prompt)).toBe('Owen');
  });

  it('matches questionCraft evaluateQuestionCraftSet with zero back-to-back warnings after Pass A + Pass B', () => {
    const cards: TestCard[] = [
      {
        id: 1,
        prompt: 'Maya has 6 bags of apples.',
        stepsSummary: 'Maya multiplies 6 × 4.',
      },
      {
        id: 2,
        prompt: 'Maya buys 3 packs of cards.',
        stepsSummary: 'Maya multiplies 3 × 8.',
      },
      {
        id: 3,
        prompt: 'A rectangle is 5 cm long and 3 cm wide.',
        stepsSummary: 'Perimeter = 16 cm.',
      },
      {
        id: 4,
        prompt: 'A rectangle is 7 cm long and 2 cm wide.',
        stepsSummary: 'Perimeter = 18 cm.',
      },
      {
        id: 5,
        prompt: 'The blocks are grouped by 10.',
        stepsSummary: 'Count by tens.',
      },
      {
        id: 6,
        prompt: 'The blocks are stacked in 4 rows.',
        stepsSummary: '4 rows of 10.',
      },
    ];

    const fixed = applyWorksheetAntiAdjacency(cards);
    expect(fixed.map((c) => c.id)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(fixed[1].prompt).toBe('Elena buys 3 packs of cards.');
    expect(fixed[1].stepsSummary).toBe('Elena multiplies 3 × 8.');
    expect(fixed[3].prompt).toBe('This rectangle is 7 cm long and 2 cm wide.');
    expect(fixed[5].prompt).toBe('These blocks are stacked in 4 rows.');

    const penalties = evaluateQuestionCraftSet(toCraftItems(fixed));
    for (const pen of penalties.values()) {
      expect(pen.warnings.filter((w) => w.rule === 'back-to-back-name-or-scenario')).toEqual([]);
    }
  });
});

describe('applyWorksheetAntiAdjacency', () => {
  it('preserves order and id while updating prompt, hint, stepsSummary, and visual.studentName', () => {
    const cards: TestCard[] = [
      {
        id: 101,
        prompt: "Maya's grid shows 4 × 5.",
        hint: 'Help Maya count the rows.',
        stepsSummary: 'Maya finds 4 × 5 = 20.',
        visual: { kind: 'student-work', studentName: 'Maya' },
      },
      {
        id: 102,
        prompt: "Maya's array has 3 × 6.",
        hint: 'Ask how Maya split the columns.',
        stepsSummary: 'Maya multiplies 3 × 6 = 18.',
        visual: { kind: 'student-work', studentName: 'Maya' },
      },
    ];

    const out = applyWorksheetAntiAdjacency(cards);
    expect(out.map((c) => c.id)).toEqual([101, 102]);
    expect(out[1].id).toBe(102);
    expect(out[1].prompt).toBe("Elena's array has 3 × 6.");
    expect(out[1].hint).toBe('Ask how Elena split the columns.');
    expect(out[1].stepsSummary).toBe('Elena multiplies 3 × 6 = 18.');
    expect(out[1].visual?.studentName).toBe('Elena');
  });
});
