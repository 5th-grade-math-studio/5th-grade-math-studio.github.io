import type { UsCoinKind } from '../../components/manipulatives/CoinsAndClockSvg.tsx';
import type { WorksheetProblem, WorksheetSpec, WorksheetVisual } from '../../components/worksheet/types.ts';
import {
  computeMoneyTotalCents,
  formatCentsAsDollarsOrCents,
  formatCoinLabel,
  formatTime5Min,
} from '../../math/g2GeometryTimeMoney.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

const COIN_POOL: ReadonlyArray<{ coins: UsCoinKind[]; note: string }> = [
  { coins: ['quarter', 'quarter', 'dime', 'nickel', 'penny'], note: 'quarters, dime, nickel, penny' },
  { coins: ['quarter', 'dime', 'dime', 'nickel', 'penny', 'penny'], note: 'quarter, dimes, nickel, pennies' },
  { coins: ['quarter', 'quarter', 'quarter', 'nickel', 'penny', 'penny'], note: 'quarters, nickel, pennies' },
  { coins: ['dime', 'dime', 'dime', 'dime', 'nickel', 'penny', 'penny', 'penny'], note: 'dimes, nickel, pennies' },
  { coins: ['quarter', 'quarter', 'dime', 'dime', 'penny'], note: 'quarters, dimes, penny' },
  { coins: ['quarter', 'dime', 'nickel', 'nickel', 'penny', 'penny', 'penny'], note: 'quarter, dime, nickels, pennies' },
  { coins: ['quarter', 'quarter', 'nickel', 'nickel', 'nickel'], note: 'quarters and nickels' },
  { coins: ['dime', 'dime', 'dime', 'nickel', 'nickel', 'penny', 'penny'], note: 'dimes, nickels, pennies' },
];

export function buildG2GeometryTimeMoneyWorksheet(): WorksheetSpec {
  const problems: WorksheetProblem[] = [];
  const usedPrompts = new Set<string>();

  // 4 Clock problems to the nearest 5 minutes
  const clockContexts = ['Morning Circle', 'Art Class', 'Lunch Time', 'Reading Club'];
  for (let i = 0; i < 4; i++) {
    for (let attempt = 0; attempt < 30; attempt++) {
      const hour = randInt(1, 12);
      const minute = randInt(0, 11) * 5;
      const timeStr = formatTime5Min(hour, minute);
      const ctx = clockContexts[i % clockContexts.length];
      const clockStems = [
        `Read the analog clock for ${ctx}. Write the time to the nearest 5 minutes.`,
        `What time does the ${ctx} clock show? Write it to the nearest 5 minutes.`,
        `Check the clock hands for ${ctx}. Record the time to the nearest 5 minutes.`,
        `Tell the time for ${ctx} to the nearest 5 minutes using the clock face.`,
      ];
      const prompt = clockStems[i % clockStems.length];
      if (usedPrompts.has(prompt)) {
        // Vary context or avoid exact prompt duplicate by including problem slot context
        const altPrompt = `${ctx} (#${i + 1}): Read the clock hands and write the time to the nearest 5 minutes.`;
        if (usedPrompts.has(altPrompt)) continue;
        usedPrompts.add(altPrompt);
        const visual: WorksheetVisual = {
          kind: 'clock-face',
          hour,
          minute,
          precision: '5-min',
          hideDigital: true,
        };
        problems.push({
          id: problems.length + 1,
          prompt: altPrompt,
          answer: timeStr,
          stepsSummary: `Short hour hand points to ${hour}; long minute hand at ${
            minute === 0 ? 12 : Math.floor(minute / 5)
          } counts ${minute} minutes (${timeStr}).`,
          visual,
        });
        break;
      }

      usedPrompts.add(prompt);
      const visual: WorksheetVisual = {
        kind: 'clock-face',
        hour,
        minute,
        precision: '5-min',
        hideDigital: true,
      };
      problems.push({
        id: problems.length + 1,
        prompt,
        answer: timeStr,
        stepsSummary: `Short hour hand points to ${hour}; long minute hand at ${
          minute === 0 ? 12 : Math.floor(minute / 5)
        } counts ${minute} minutes (${timeStr}).`,
        visual,
      });
      break;
    }
  }

  // 4 US Coin counting problems
  const shuffledCoins = [...COIN_POOL].sort(() => Math.random() - 0.5);
  for (let i = 0; i < 4; i++) {
    const entry = shuffledCoins[i];
    const counts = {
      quarter: entry.coins.filter((c) => c === 'quarter').length,
      dime: entry.coins.filter((c) => c === 'dime').length,
      nickel: entry.coins.filter((c) => c === 'nickel').length,
      penny: entry.coins.filter((c) => c === 'penny').length,
    };
    const parts: string[] = [];
    if (counts.quarter > 0) parts.push(formatCoinLabel('quarter', counts.quarter));
    if (counts.dime > 0) parts.push(formatCoinLabel('dime', counts.dime));
    if (counts.nickel > 0) parts.push(formatCoinLabel('nickel', counts.nickel));
    if (counts.penny > 0) parts.push(formatCoinLabel('penny', counts.penny));

    const totalCents = computeMoneyTotalCents(entry.coins);
    const formatted = formatCentsAsDollarsOrCents(totalCents);
    const coinStems = [
      `Count the coins in Tray ${i + 1} (${parts.join(', ')}). Write the total amount in cents.`,
      `Find the value of Tray ${i + 1} (${parts.join(', ')}). Write the total in cents.`,
      `Add up Tray ${i + 1} (${parts.join(', ')}). How many cents altogether?`,
      `Sort and count Tray ${i + 1} (${parts.join(', ')}). Record the total in cents.`,
    ];
    const prompt = coinStems[i % coinStems.length];

    if (usedPrompts.has(prompt)) continue;
    usedPrompts.add(prompt);

    const visual: WorksheetVisual = {
      kind: 'coin-tray',
      coins: entry.coins,
      hideTotal: true,
    };

    problems.push({
      id: problems.length + 1,
      prompt,
      answer: formatted,
      stepsSummary: `Sort greatest to least (${parts.join(', ')}) and skip-count to ${formatted}.`,
      visual,
    });
  }

  return {
    title: 'Time to 5 Minutes & Counting Coins',
    subtitle: 'Grade 2 · Unit 6 · 2.G.A.1–3, 2.MD.C.7–8',
    directions:
      'Read each analog clock by checking the short hour hand and skip-counting by 5s for the minute hand. Count each coin tray from greatest value to least.',
    columns: 2,
    problems,
  };
}
