import type { WorksheetProblem, WorksheetSpec, WorksheetVisual } from '../../components/worksheet/types.ts';
import { applyWorksheetAntiAdjacency } from '../../math/antiAdjacency.ts';
import { THEME_LIST, buildEqualGroupsProblem } from '../../math/g3EqualGroups.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function buildG3EqualGroupsWorksheet(): WorksheetSpec {
  const usedKeys = new Set<string>();
  const variants: Array<'groups' | 'array'> = ['groups', 'array', 'groups', 'array', 'groups', 'array'];
  const problems: WorksheetProblem[] = [];

  for (let i = 0; i < variants.length; i++) {
    const variant = variants[i];
    const theme = THEME_LIST[i % THEME_LIST.length];

    let groups = 3;
    let size = 4;
    for (let attempt = 0; attempt < 60; attempt++) {
      const g = randInt(2, 9);
      const s = randInt(2, 9);
      const key = `${g}x${s}`;
      const revKey = `${s}x${g}`;
      if (usedKeys.has(key) || usedKeys.has(revKey)) continue;
      usedKeys.add(key);
      groups = g;
      size = s;
      break;
    }

    const p = buildEqualGroupsProblem(groups, size, theme.id);
    const skipStr = p.skipCounts.join(', ');
    const groupStems = [
      `Find the total number of ${p.itemLabel} in ${p.groups} equal ${p.containerLabel} of ${p.size}. Write a multiplication equation.`,
      `Count ${p.groups} equal ${p.containerLabel} with ${p.size} ${p.itemLabel} each. Write the multiplication equation.`,
      `How many ${p.itemLabel} are in ${p.groups} equal ${p.containerLabel} of ${p.size}? Write an equation.`,
    ];
    const arrayStems = [
      `Look at the array of ${p.groups} rows and ${p.size} columns. Write a multiplication equation for the tiles.`,
      `Count the tiles in ${p.groups} rows with ${p.size} per row. Write a multiplication equation.`,
      `An array has ${p.groups} rows and ${p.size} columns. How many tiles are there in all?`,
    ];
    const prompt =
      variant === 'groups'
        ? groupStems[Math.floor(i / 2) % groupStems.length]
        : arrayStems[Math.floor(i / 2) % arrayStems.length];

    const visual: WorksheetVisual = {
      kind: 'g3-equal-groups',
      variant,
      groups: p.groups,
      size: p.size,
      itemLabel: variant === 'array' ? 'tiles' : p.itemLabel,
    };

    problems.push({
      id: i + 1,
      prompt,
      answer: `${p.groups} × ${p.size} = ${p.product}`,
      stepsSummary: `Skip-count by ${p.size} (${p.groups} times): ${skipStr}. Repeated addition: ${p.repeatedAddition} = ${p.product}.`,
      visual,
    });
  }

  return {
    title: 'Equal Groups & Arrays',
    subtitle: 'Grade 3 · Unit 1A · 3.OA.A.1–3',
    directions:
      'Count the number of equal groups (or rows) and how many are in each group (or column). Skip-count to find the total product, then write the multiplication equation.',
    columns: 2,
    problems: applyWorksheetAntiAdjacency(problems),
  };
}
