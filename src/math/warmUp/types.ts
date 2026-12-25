export type WarmUpGrade = 0 | 1 | 2 | 3 | 4 | 5;
export type WarmUpUnitNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type WarmUpRoutine = 'mental-math' | 'find-error' | 'notice-wonder' | 'wodb';
export type WarmUpDurationMinutes = 1 | 2 | 3;

export interface WarmUpRoutineMeta {
  id: WarmUpRoutine;
  label: string;
  shortLabel: string;
  description: string;
}

export interface WodbItem {
  label: 'A' | 'B' | 'C' | 'D';
  display: string;
  sublabel?: string;
  whyUnique: string; // Shown ONLY after Reveal Answer
}

export type WarmUpVisual =
  | { kind: 'equation-card'; expression: string; note?: string }
  | { kind: 'student-work'; studentName: string; claim: string; steps: string[] }
  | { kind: 'array'; rows: number; cols: number; splitCol?: number; caption?: string }
  | {
      kind: 'number-line';
      min: number;
      max: number;
      stepLabel?: string;
      markers: Array<{ pos: number; label: string; highlight?: boolean }>;
    }
  | {
      kind: 'fraction-bars';
      bars: Array<{
        label: string;
        num: number;
        den: number;
        tone: 'amber' | 'indigo' | 'teal' | 'rose';
        splitAt?: number;
        hideCountBeforeReveal?: boolean;
      }>;
    }
  | {
      kind: 'decimal-grid';
      shadedHundredths: number;
      secondaryHundredths?: number;
      mode?: 'combine' | 'compare';
      caption?: string;
    }
  | { kind: 'data-table'; headers: string[]; rows: string[][] }
  | { kind: 'prism-dims'; l: number; w: number; h: number; unit: string }
  | { kind: 'coordinate-mini'; points: Array<{ x: number; y: number; label: string }> }
  | { kind: 'angle-sketch'; degA: number; degB?: number; labelA?: string; labelB?: string };

export interface WarmUpPrompt {
  id: string;
  grade: WarmUpGrade;
  unitNumber: WarmUpUnitNumber;
  routine: WarmUpRoutine;
  variationIndex: number;
  standard: string;
  unitTitle: string;
  headline: string;
  stimulus: string;
  visual?: WarmUpVisual;
  wodbItems?: readonly [WodbItem, WodbItem, WodbItem, WodbItem];
  talkQuestions: readonly string[];
  revealAnswer: string;
  revealStrategies: readonly string[];
}

export interface WarmUpTimerState {
  durationMinutes: WarmUpDurationMinutes;
  totalSeconds: number;
  remainingSeconds: number;
  running: boolean;
}

export type PromptSeed = Omit<WarmUpPrompt, 'id' | 'grade' | 'unitNumber' | 'routine' | 'variationIndex' | 'standard' | 'unitTitle'>;

export function buildPrompts(
  grade: WarmUpGrade,
  unitNumber: WarmUpUnitNumber,
  standard: string,
  unitTitle: string,
  routines: Record<WarmUpRoutine, [PromptSeed, PromptSeed, ...PromptSeed[]]>
): WarmUpPrompt[] {
  const out: WarmUpPrompt[] = [];
  for (const routine of ['mental-math', 'find-error', 'notice-wonder', 'wodb'] as const) {
    const seeds = routines[routine];
    seeds.forEach((seed, variationIndex) => {
      out.push({
        id: `g${grade}-u${unitNumber}-${routine}-${variationIndex}`,
        grade,
        unitNumber,
        routine,
        variationIndex,
        standard,
        unitTitle,
        ...seed,
      });
    });
  }
  return out;
}
