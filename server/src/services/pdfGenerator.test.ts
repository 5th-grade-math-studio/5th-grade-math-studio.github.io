import { describe, expect, it } from 'vitest';
import { generateWorksheetPdf } from './pdfGenerator.js';

describe('generateWorksheetPdf', () => {
  it('generates a valid multi-page PDF with student sheet and teacher answer key', async () => {
    const buffer = await generateWorksheetPdf({
      title: 'Grade 5 Space Fraction Practice',
      subtitle: 'Unit 3 · Fraction Operations',
      directions: 'Show your work cleanly in each box. Write your final answer on the line.',
      grade: 5,
      themeLabel: 'Space',
      readingLevelLabel: 'ELL Friendly',
      includeAnswerKey: true,
      vocab: [
        { term: 'Fraction', definition: 'A number that names equal parts of a whole.' },
        { term: 'Area', definition: 'The amount of space inside a flat shape.' },
      ],
      problems: [
        {
          id: 1,
          unitLabel: 'Unit 3',
          standard: '5.NF.B.4',
          prompt: 'A solar panel is 2/3 yard wide and 3/4 yard long. What is its area?',
          expectedDisplay: '1/2',
          hint: 'Multiply numerator × numerator and denominator × denominator.',
          clueReason: 'Width × length gives the area of a rectangle.',
          workStyle: 'grid',
        },
        {
          id: 2,
          unitLabel: 'Unit 4',
          standard: '5.NBT.B.6',
          prompt: 'A mission packs 768 snacks into 24 equal crates. How many snacks go in each crate?',
          choices: ['28', '30', '32', '34'],
          expectedDisplay: '32',
          hint: 'Divide 768 by 24 using partial quotients.',
          workStyle: 'box',
        },
        {
          id: 3,
          unitLabel: 'Unit 5',
          standard: '5.NBT.A.4',
          prompt: 'Round 4.672 to the nearest tenth.',
          expectedDisplay: '4.7',
          hint: 'Look at the hundredths digit (7).',
          workStyle: 'lines',
        },
      ],
    });

    expect(buffer.length).toBeGreaterThan(1000);
    expect(buffer.subarray(0, 6).toString('latin1')).toBe('%PDF-1');
    const raw = buffer.toString('latin1');
    const pageMatches = raw.match(/\/Type\s*\/Page\b/g) ?? [];
    expect(pageMatches.length).toBe(2);
    expect(raw).toMatch(/\/Count\s+2\b/);
  });

  it('supports omitting the teacher answer key', async () => {
    const buffer = await generateWorksheetPdf({
      title: 'Quick 1-Page Sheet',
      subtitle: 'Grade 3 Practice',
      directions: 'Solve each problem.',
      grade: 3,
      includeAnswerKey: false,
      problems: [
        {
          id: 1,
          unitLabel: 'Unit 1',
          standard: '3.OA.A.1',
          prompt: 'There are 4 bags with 6 apples in each bag. How many apples in all?',
          expectedDisplay: '24',
          workStyle: 'box',
        },
      ],
    });

    expect(buffer.subarray(0, 6).toString('latin1')).toBe('%PDF-1');
    const raw = buffer.toString('latin1');
    const pageMatches = raw.match(/\/Type\s*\/Page\b/g) ?? [];
    expect(pageMatches.length).toBe(1);
    expect(raw).toMatch(/\/Count\s+1\b/);
  });

  it('paginates 6-problem worksheets cleanly without overflow blank pages', async () => {
    const problems = Array.from({ length: 6 }, (_, i) => ({
      id: i + 1,
      unitLabel: `Unit ${i + 1}`,
      standard: '4.NBT.B.5',
      prompt: `Problem ${i + 1}: A school garden plants 24 rows with 16 seeds in each row. How many seeds are planted?`,
      expectedDisplay: '384',
      hint: 'Multiply 24 by 10 and 24 by 6, then add.',
      workStyle: 'box' as const,
    }));

    const buffer = await generateWorksheetPdf({
      title: 'Grade 4 Multiplication Practice',
      subtitle: '6-Problem Multi-Page Worksheet',
      directions: 'Show your work in each box.',
      grade: 4,
      includeAnswerKey: true,
      problems,
    });

    expect(buffer.subarray(0, 6).toString('latin1')).toBe('%PDF-1');
    const raw = buffer.toString('latin1');
    const pageMatches = raw.match(/\/Type\s*\/Page\b/g) ?? [];
    expect(pageMatches.length).toBe(3);
    expect(raw).toMatch(/\/Count\s+3\b/);
  });
});
