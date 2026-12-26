import {
  diversifyLeadingArticle,
  ensureAntiAdjacency,
  replaceWordInText,
} from '../antiAdjacency.ts';
import {
  getWarmUpPrompts,
  type WarmUpGrade,
  type WarmUpPrompt,
  type WarmUpRoutine,
  type WarmUpUnitNumber,
} from '../warmUp.ts';
import {
  WARM_UP_BATCH_SIZE,
  UNIT_META_BY_KEY,
  mulberry32,
  hashRoutine,
  isValidGeneratedPrompt,
  randomWarmUpSeed,
  type GenerateWarmUpBatchOptions,
  type PromptTemplateFn,
} from './helpers.ts';
import { GK_TEMPLATES_BY_UNIT } from './gradeK.ts';
import { G1_TEMPLATES_BY_UNIT } from './grade1.ts';
import { G2_TEMPLATES_BY_UNIT } from './grade2.ts';
import { G3_TEMPLATES_BY_UNIT } from './grade3.ts';
import { G4_TEMPLATES_BY_UNIT } from './grade4.ts';
import { G5_TEMPLATES_BY_UNIT } from './grade5.ts';

export {
  WARM_UP_BATCH_SIZE,
  parseWarmUpBatchSeed,
  randomWarmUpSeed,
  type GenerateWarmUpBatchOptions,
} from './helpers.ts';

const TEMPLATES_BY_KEY: Record<`${WarmUpGrade}-${WarmUpUnitNumber}`, Record<WarmUpRoutine, readonly PromptTemplateFn[]>> = {
  ...GK_TEMPLATES_BY_UNIT,
  ...G1_TEMPLATES_BY_UNIT,
  ...G2_TEMPLATES_BY_UNIT,
  ...G3_TEMPLATES_BY_UNIT,
  ...G4_TEMPLATES_BY_UNIT,
  ...G5_TEMPLATES_BY_UNIT,
};

export function generateWarmUpBatch(
  grade: WarmUpGrade,
  unitNumber: WarmUpUnitNumber,
  routine: WarmUpRoutine,
  seed: number,
  options?: GenerateWarmUpBatchOptions
): readonly WarmUpPrompt[] {
  const normalizedSeed =
    Number.isFinite(seed) && Math.floor(seed) > 0 ? Math.min(999_999_999, Math.floor(seed)) : 1;
  const rawCount = options?.count ?? WARM_UP_BATCH_SIZE;
  const count = Math.max(
    1,
    Math.min(4, Number.isFinite(rawCount) ? Math.floor(rawCount) : WARM_UP_BATCH_SIZE)
  );

  const key: `${WarmUpGrade}-${WarmUpUnitNumber}` = `${grade}-${unitNumber}`;
  const meta = UNIT_META_BY_KEY[key];
  const templates = TEMPLATES_BY_KEY[key][routine];
  const rng = mulberry32(
    (normalizedSeed ^ (grade * 1_000_003) ^ (unitNumber * 100_003) ^ hashRoutine(routine)) >>> 0
  );

  const externalExcludedHeadlines = new Set((options?.excludeHeadlines ?? []).map((h) => h.trim()));
  const externalExcludedStimuli = new Set((options?.excludeStimuli ?? []).map((s) => s.trim()));
  const usedHeadlines = new Set(externalExcludedHeadlines);
  const usedStimuli = new Set(externalExcludedStimuli);
  const results: WarmUpPrompt[] = [];

  for (let variationIndex = 0; variationIndex < count; variationIndex += 1) {
    let chosen: WarmUpPrompt | null = null;
    let fallback: WarmUpPrompt | null = null;

    for (let attempt = 0; attempt < 48; attempt += 1) {
      const templateIdx =
        attempt < 24
          ? variationIndex % templates.length
          : (variationIndex + attempt) % templates.length;
      const content = templates[templateIdx](rng);
      const candidate: WarmUpPrompt = {
        id: `g${grade}-u${unitNumber}-${routine}-b${normalizedSeed}-${variationIndex}`,
        grade,
        unitNumber,
        routine,
        variationIndex,
        standard: meta.standard,
        unitTitle: meta.unitTitle,
        ...content,
      };

      if (!isValidGeneratedPrompt(candidate)) continue;
      if (!fallback) fallback = candidate;

      const hKey = candidate.headline.trim();
      const sKey = candidate.stimulus.trim();
      if (!usedHeadlines.has(hKey) && !usedStimuli.has(sKey)) {
        chosen = candidate;
        break;
      }
    }

    if (!chosen) {
      const base =
        fallback ??
        (() => {
          const content = templates[variationIndex % templates.length](rng);
          return {
            id: `g${grade}-u${unitNumber}-${routine}-b${normalizedSeed}-${variationIndex}`,
            grade,
            unitNumber,
            routine,
            variationIndex,
            standard: meta.standard,
            unitTitle: meta.unitTitle,
            ...content,
          };
        })();
      let nextHeadline = base.headline;
      if (usedHeadlines.has(nextHeadline.trim())) {
        let setNum = variationIndex + 1;
        while (usedHeadlines.has(`${base.headline} (Set ${setNum})`.trim())) {
          setNum += 1;
        }
        nextHeadline = `${base.headline} (Set ${setNum})`;
      }

      let nextStimulus = base.stimulus;
      if (usedStimuli.has(nextStimulus.trim())) {
        let setNum = variationIndex + 1;
        while (usedStimuli.has(`${base.stimulus} (Set ${setNum})`.trim())) {
          setNum += 1;
        }
        nextStimulus = `${base.stimulus} (Set ${setNum})`;
      }

      chosen = {
        ...base,
        headline: nextHeadline,
        stimulus: nextStimulus,
      };
    }

    usedHeadlines.add(chosen.headline.trim());
    usedStimuli.add(chosen.stimulus.trim());
    results.push(chosen);
  }

  const acceptedById = new Map<string, { headline: string; stimulus: string }>();
  for (const item of results) {
    acceptedById.set(item.id, {
      headline: item.headline.trim(),
      stimulus: item.stimulus.trim(),
    });
  }

  return ensureAntiAdjacency(results, {
    allowReorder: false,
    getText: (item) => `${item.stimulus}\n${item.headline}`,
    getExtraNamesText: (item) => {
      const parts = [
        item.headline,
        item.revealAnswer,
        ...item.talkQuestions,
        ...item.revealStrategies,
      ];
      if (item.visual?.kind === 'student-work') {
        parts.push(item.visual.studentName);
        parts.push(item.visual.claim);
        parts.push(...item.visual.steps);
      }
      return parts.join('\n');
    },
    renameCharacter: (item, fromName, toName) => ({
      ...item,
      headline: replaceWordInText(item.headline, fromName, toName),
      stimulus: replaceWordInText(item.stimulus, fromName, toName),
      talkQuestions: item.talkQuestions.map((q) => replaceWordInText(q, fromName, toName)),
      revealAnswer: replaceWordInText(item.revealAnswer, fromName, toName),
      revealStrategies: item.revealStrategies.map((s) => replaceWordInText(s, fromName, toName)),
      ...(item.visual?.kind === 'student-work'
        ? {
            visual: {
              ...item.visual,
              studentName: replaceWordInText(item.visual.studentName, fromName, toName),
              claim: replaceWordInText(item.visual.claim, fromName, toName),
              steps: item.visual.steps.map((st) => replaceWordInText(st, fromName, toName)),
            },
          }
        : {}),
    }),
    diversifyOpener: (item, leadingNoun) => ({
      ...item,
      stimulus: diversifyLeadingArticle(item.stimulus, leadingNoun),
    }),
    isAllowed: (candidate) => {
      const hKey = candidate.headline.trim();
      const sKey = candidate.stimulus.trim();
      if (externalExcludedHeadlines.has(hKey) || externalExcludedStimuli.has(sKey)) {
        return false;
      }
      for (const [otherId, entry] of acceptedById.entries()) {
        if (otherId !== candidate.id && (entry.headline === hKey || entry.stimulus === sKey)) {
          return false;
        }
      }
      acceptedById.set(candidate.id, { headline: hKey, stimulus: sKey });
      return true;
    },
  });
}

export function getWarmUpBatchPrompts(
  grade: WarmUpGrade,
  unitNumber: WarmUpUnitNumber,
  routine: WarmUpRoutine,
  batchSeed = 0
): readonly WarmUpPrompt[] {
  if (!Number.isFinite(batchSeed) || batchSeed <= 0) {
    return getWarmUpPrompts(grade, unitNumber, routine);
  }
  return generateWarmUpBatch(grade, unitNumber, routine, batchSeed);
}

export function getWarmUpBatchPrompt(
  grade: WarmUpGrade,
  unitNumber: WarmUpUnitNumber,
  routine: WarmUpRoutine,
  variationIndex = 0,
  batchSeed = 0
): WarmUpPrompt {
  const list = getWarmUpBatchPrompts(grade, unitNumber, routine, batchSeed);
  const safeIndex = Number.isFinite(variationIndex) ? Math.floor(variationIndex) : 0;
  const wrappedIdx =
    list.length > 0 ? ((safeIndex % list.length) + list.length) % list.length : 0;
  return list[wrappedIdx];
}

export function pickNextWarmUpSeed(
  grade: WarmUpGrade,
  unitNumber: WarmUpUnitNumber,
  routine: WarmUpRoutine,
  currentSeed: number,
  currentPrompts?: readonly WarmUpPrompt[]
): number {
  const currentStimuli = new Set((currentPrompts ?? []).map((p) => p.stimulus.trim()));
  const currentTuples = new Set(
    (currentPrompts ?? []).map((p) => `${p.headline.trim()}\0${p.stimulus.trim()}`)
  );

  let bestSeed = 0;
  let bestOverlap = Number.POSITIVE_INFINITY;
  const triedSeeds = new Set<number>([currentSeed]);
  let lastSeed = randomWarmUpSeed();

  for (let attempt = 0; attempt < 48; attempt += 1) {
    let candidateSeed =
      attempt < 24
        ? randomWarmUpSeed()
        : 100_000 + ((lastSeed - 100_000 + 7919) % 900_000);
    while (triedSeeds.has(candidateSeed)) {
      candidateSeed = candidateSeed >= 999_999 ? 100_000 : candidateSeed + 1;
    }
    triedSeeds.add(candidateSeed);
    lastSeed = candidateSeed;

    if (!currentPrompts || currentPrompts.length === 0) {
      return candidateSeed;
    }

    const batch = generateWarmUpBatch(grade, unitNumber, routine, candidateSeed);
    let overlap = 0;
    for (const p of batch) {
      const sKey = p.stimulus.trim();
      const tKey = `${p.headline.trim()}\0${sKey}`;
      if (currentStimuli.has(sKey) || currentTuples.has(tKey)) {
        overlap += 1;
      }
    }

    if (overlap === 0) {
      return candidateSeed;
    }

    if (overlap < bestOverlap) {
      bestOverlap = overlap;
      bestSeed = candidateSeed;
    }
  }

  return bestSeed || (currentSeed === 100_001 ? 100_002 : 100_001);
}
