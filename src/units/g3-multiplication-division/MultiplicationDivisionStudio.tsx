import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dices,
  Eye,
  Lightbulb,
  Minus,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { ModeSwitcher, type ColorKeyItem, type StudioMode } from '../../components/ModeSwitcher.tsx';
import { QuickTipCard } from '../../components/QuickTipCard.tsx';
import { SpeakButton } from '../../components/SpeakButton.tsx';
import {
  INITIAL_SPRINT_STATS,
  SprintScoreboard,
  type SprintStats,
} from '../../components/SprintScoreboard.tsx';
import { StoryContextCard } from '../../components/StoryContextCard.tsx';
import { useWorksheetPrint } from '../../components/worksheet/PrintWorksheetButton.tsx';
import { useClassroom, type KeypadKey } from '../../context/ClassroomContext.tsx';
import { buildWordProblem, type WordProblemSpec } from '../../math/wordProblems.ts';
import {
  FACT_FAMILY_PRESETS,
  FACTOR_MAX,
  FACTOR_MIN,
  SHARE_GROUP_PRESETS,
  SHARE_GROUP_THEMES,
  SHARE_GROUP_THEME_LIST,
  UNKNOWN_FACTOR_PRESETS,
  buildDivisionInterpretation,
  buildFactFamily,
  buildFactFamilyDemoSteps,
  buildShareGroupDemoSteps,
  buildUnknownFactorDemoSteps,
  buildUnknownFactorProblem,
  clampFactor,
  generateG3Unit4SprintProblem,
  getMultiplicationDivisionFeedback,
  validateDivisionPair,
  validateFactors,
  type DivisionKind,
  type G3Unit4Tab,
  type MultiplicationDivisionSprintProblem,
  type ShareGroupThemeId,
  type SprintTopicFilter,
  type UnknownRole,
} from '../../math/g3MultiplicationDivision.ts';
import { isEditableEventTarget } from '../../utils/keyboard.ts';
import { stopSpeaking } from '../../utils/speech.ts';
import { FactTriangleSvg } from './components/FactTriangleSvg.tsx';
import { ShareGroupVisual } from './components/ShareGroupVisual.tsx';
import { buildG3MultiplicationDivisionWorksheet } from './worksheet.ts';

interface MultiplicationDivisionStudioProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

type SpeedKey = 'slow' | 'normal' | 'fast';
type GuidedStep = 1 | 2 | 3;

const SPEED_MS: Record<SpeedKey, number> = {
  slow: 2500,
  normal: 1600,
  fast: 900,
};

const COLOR_KEY: ColorKeyItem[] = [
  { label: 'Product / Total', swatchClass: 'role-emerald' },
  { label: 'Factor A / Groups', swatchClass: 'role-amber' },
  { label: 'Factor B / Size', swatchClass: 'role-slate' },
  { label: 'Missing / Quotient', swatchClass: 'role-indigo' },
  { label: 'Check / Trap', swatchClass: 'role-rose' },
];

const TABS: Array<{ id: G3Unit4Tab; label: string; shortLabel: string }> = [
  { id: 'fact-family', label: 'Fact Families', shortLabel: 'Fact Families' },
  { id: 'share-group', label: 'Sharing vs. Grouping', shortLabel: 'Share vs. Group' },
  { id: 'unknown-factor', label: 'Unknown Factor', shortLabel: 'Unknown Factor' },
];

const SPRINT_FILTERS: Array<{ id: SprintTopicFilter; label: string }> = [
  { id: 'all', label: 'All Topics' },
  { id: 'fact-family', label: 'Fact Families' },
  { id: 'share-group', label: 'Sharing & Grouping' },
  { id: 'unknown-factor', label: 'Unknown Factor' },
];

function parseMode(raw?: string): StudioMode {
  if (raw === 'explore' || raw === 'demo' || raw === 'guided' || raw === 'sprint') return raw;
  return 'explore';
}

function parseTab(raw?: string): G3Unit4Tab {
  if (raw === 'fact-family' || raw === 'share-group' || raw === 'unknown-factor') return raw;
  return 'fact-family';
}

function parseKind(raw?: string): DivisionKind {
  return raw === 'group' ? 'group' : 'share';
}

function parseMissing(raw?: string): UnknownRole {
  if (raw === 'factorA' || raw === 'factorB' || raw === 'product') return raw;
  return 'factorA';
}

function parseFactorParam(raw: string | undefined, fallback: number): number {
  if (!raw || !/^\d+$/.test(raw)) return fallback;
  return clampFactor(Number.parseInt(raw, 10));
}

export function MultiplicationDivisionStudio({
  params,
  updateParams,
}: MultiplicationDivisionStudioProps) {
  const { playSound, registerKeypadHandler, setActiveSpeechText } = useClassroom();
  const { triggerPrint, triggerDownloadPdf, pdfLoading, pdfNotice, printOverlay } = useWorksheetPrint(buildG3MultiplicationDivisionWorksheet);

  const [mode, setMode] = useState<StudioMode>(() => parseMode(params.mode));
  const [tab, setTab] = useState<G3Unit4Tab>(() => parseTab(params.tab));
  const [factorA, setFactorA] = useState<number>(() => parseFactorParam(params.a, 4));
  const [factorB, setFactorB] = useState<number>(() => parseFactorParam(params.b, 6));
  const [divKind, setDivKind] = useState<DivisionKind>(() => parseKind(params.kind));
  const [missingRole, setMissingRole] = useState<UnknownRole>(() => parseMissing(params.missing));
  const [themeId, setThemeId] = useState<ShareGroupThemeId>('apples');

  // Explore visual toggles
  const [activeEqIdx, setActiveEqIdx] = useState<number | null>(null);
  const [showArrayPreview, setShowArrayPreview] = useState<boolean>(true);
  const [exploreRevealUnknown, setExploreRevealUnknown] = useState<boolean>(false);
  const [showSkipBridge, setShowSkipBridge] = useState<boolean>(true);

  // Demo state
  const [demoStepIdx, setDemoStepIdx] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [speed, setSpeed] = useState<SpeedKey>('normal');
  const [draftA, setDraftA] = useState(() => String(parseFactorParam(params.a, 4)));
  const [draftB, setDraftB] = useState(() => String(parseFactorParam(params.b, 6)));
  const [draftProd, setDraftProd] = useState(() =>
    String(parseFactorParam(params.a, 4) * parseFactorParam(params.b, 6))
  );
  const [draftDiv, setDraftDiv] = useState(() => String(parseFactorParam(params.a, 4)));
  const [customError, setCustomError] = useState<string | null>(null);

  // Guided state
  const [guidedStep, setGuidedStep] = useState<GuidedStep>(1);
  const [guidedInput, setGuidedInput] = useState('');
  const [guidedFeedback, setGuidedFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [guidedDone, setGuidedDone] = useState(false);
  const guidedInputRef = useRef<HTMLInputElement | null>(null);

  // Sprint state (in-memory only)
  const [sprintStats, setSprintStats] = useState<SprintStats>(INITIAL_SPRINT_STATS);
  const [sprintFilter, setSprintFilter] = useState<SprintTopicFilter>('all');
  const [sprintProblem, setSprintProblem] = useState<MultiplicationDivisionSprintProblem>(() =>
    generateG3Unit4SprintProblem('all')
  );
  const [sprintInput, setSprintInput] = useState('');
  const [sprintFeedback, setSprintFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [sprintSolved, setSprintSolved] = useState(false);
  const sprintInputRef = useRef<HTMLInputElement | null>(null);

  const product = factorA * factorB;
  const factFamily = useMemo(() => buildFactFamily(factorA, factorB), [factorA, factorB]);
  const shareGroupDivisor = divKind === 'share' ? factorA : factorB;
  const divisionInterp = useMemo(
    () => buildDivisionInterpretation(product, shareGroupDivisor, divKind, themeId),
    [product, shareGroupDivisor, divKind, themeId]
  );
  const unknownProblem = useMemo(
    () => buildUnknownFactorProblem(factorA, factorB, missingRole),
    [factorA, factorB, missingRole]
  );

  // Demo steps for current tab
  const demoSteps = useMemo(() => {
    if (tab === 'fact-family') return buildFactFamilyDemoSteps(factorA, factorB);
    if (tab === 'share-group') {
      return buildShareGroupDemoSteps(product, shareGroupDivisor, divKind, themeId);
    }
    return buildUnknownFactorDemoSteps(factorA, factorB, missingRole);
  }, [tab, factorA, factorB, product, shareGroupDivisor, divKind, themeId, missingRole]);

  const currentDemoStep = demoSteps[demoStepIdx] ?? demoSteps[0];

  const syncFactors = useCallback(
    (
      nextA: number,
      nextB: number,
      extra?: Partial<{
        tab: G3Unit4Tab;
        kind: DivisionKind;
        missing: UnknownRole;
      }>
    ) => {
      const a = clampFactor(nextA);
      const b = clampFactor(nextB);
      const nextKind = extra?.kind ?? divKind;
      setFactorA(a);
      setFactorB(b);
      setDraftA(String(a));
      setDraftB(String(b));
      setDraftProd(String(a * b));
      setDraftDiv(String(nextKind === 'share' ? a : b));
      setCustomError(null);
      setDemoStepIdx(0);
      setIsAutoPlaying(false);
      setActiveEqIdx(null);
      updateParams({
        a: String(a),
        b: String(b),
        ...(extra?.tab ? { tab: extra.tab } : {}),
        ...(extra?.kind ? { kind: extra.kind } : {}),
        ...(extra?.missing ? { missing: extra.missing } : {}),
      });
    },
    [divKind, updateParams]
  );

  const resetGuidedForCurrentProblem = useCallback(() => {
    setGuidedStep(1);
    setGuidedInput('');
    setGuidedFeedback(null);
    setGuidedDone(false);
  }, []);

  const tabRef = useRef(tab);
  tabRef.current = tab;

  useEffect(() => {
    const nextTab = parseTab(params.tab);
    if (nextTab === tabRef.current) return;
    setTab(nextTab);
    setIsAutoPlaying(false);
    setDemoStepIdx(0);
    setCustomError(null);
    setActiveEqIdx(null);
    setExploreRevealUnknown(false);
    resetGuidedForCurrentProblem();
  }, [params.tab, resetGuidedForCurrentProblem]);

  const handleModeChange = (nextMode: StudioMode) => {
    setMode(nextMode);
    setIsAutoPlaying(false);
    setDemoStepIdx(0);
    setCustomError(null);
    resetGuidedForCurrentProblem();
    setSprintInput('');
    setSprintFeedback(null);
    setSprintSolved(false);
    updateParams({
      mode: nextMode,
      tab,
      a: String(factorA),
      b: String(factorB),
      kind: divKind,
      missing: missingRole,
    });
  };

  const handleTabChange = (nextTab: G3Unit4Tab) => {
    playSound('click');
    setTab(nextTab);
    setIsAutoPlaying(false);
    setDemoStepIdx(0);
    setCustomError(null);
    setActiveEqIdx(null);
    setExploreRevealUnknown(false);
    resetGuidedForCurrentProblem();
    updateParams({ tab: nextTab });
  };

  // Auto-play timer in Demo mode
  useEffect(() => {
    if (mode !== 'demo' || !isAutoPlaying) return;
    if (demoStepIdx >= demoSteps.length - 1) {
      setIsAutoPlaying(false);
      return;
    }
    const next = Math.min(demoSteps.length - 1, demoStepIdx + 1);
    const timer = window.setTimeout(() => {
      setDemoStepIdx(next);
      playSound(next === demoSteps.length - 1 ? 'complete' : 'step');
    }, SPEED_MS[speed]);
    return () => window.clearTimeout(timer);
  }, [mode, isAutoPlaying, demoStepIdx, demoSteps.length, speed, playSound]);

  // Demo keyboard shortcuts (ArrowLeft / ArrowRight)
  useEffect(() => {
    if (mode !== 'demo') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableEventTarget(e)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setIsAutoPlaying(false);
        if (demoStepIdx < demoSteps.length - 1) {
          const next = Math.min(demoSteps.length - 1, demoStepIdx + 1);
          setDemoStepIdx(next);
          playSound(next === demoSteps.length - 1 ? 'complete' : 'step');
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIsAutoPlaying(false);
        if (demoStepIdx > 0) {
          setDemoStepIdx(demoStepIdx - 1);
          playSound('click');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, demoStepIdx, demoSteps.length, playSound]);

  const applyCustomDemo = () => {
    if (tab === 'share-group') {
      const res = validateDivisionPair(draftProd, draftDiv);
      if (!res.ok) {
        playSound('nudge');
        setCustomError(res.error);
        return;
      }
      playSound('click');
      const { divisor, quotient } = res.value;
      if (divKind === 'share') {
        syncFactors(divisor, quotient);
      } else {
        syncFactors(quotient, divisor);
      }
      return;
    }

    const res = validateFactors(draftA, draftB);
    if (!res.ok) {
      playSound('nudge');
      setCustomError(res.error);
      return;
    }
    playSound('click');
    syncFactors(res.value.factorA, res.value.factorB);
  };

  // Guided mode step checking
  const guidedNeedsNumericInput = useMemo(() => {
    if (mode !== 'guided' || guidedDone) return false;
    if (tab === 'fact-family') return true;
    if (tab === 'share-group') return guidedStep >= 2;
    return guidedStep >= 2;
  }, [mode, guidedDone, tab, guidedStep]);

  const handleGuidedChoice = (choice: string) => {
    if (guidedDone) return;
    if (tab === 'share-group' && guidedStep === 1) {
      if (choice === divKind) {
        playSound('correct');
        setGuidedFeedback({
          kind: 'ok',
          text:
            divKind === 'share'
              ? `Right! We know there are ${divisionInterp.containerCount} equal ${divisionInterp.theme.containerPlural}, so we find how many go in each.`
              : `Right! Each ${divisionInterp.theme.containerSingular} holds ${divisionInterp.itemsPerContainer}, so we find how many ${divisionInterp.theme.containerPlural} we fill.`,
        });
        setGuidedStep(2);
        setGuidedInput('');
      } else {
        playSound('nudge');
        setGuidedFeedback({
          kind: 'err',
          text:
            divKind === 'share'
              ? `Read carefully: the story says "${product} shared equally into ${divisionInterp.divisor} ${divisionInterp.theme.containerPlural}." That means ${divisionInterp.divisor} is the number of containers!`
              : `Read carefully: the story says "${divisionInterp.divisor} in each ${divisionInterp.theme.containerSingular}." That means ${divisionInterp.divisor} is the size of each group!`,
        });
      }
      return;
    }

    if (tab === 'unknown-factor' && guidedStep === 1) {
      if (choice === 'bridge') {
        playSound('correct');
        setGuidedFeedback({
          kind: 'ok',
          text: `Yes! ${unknownProblem.divisionEquation} means the same thing as ${unknownProblem.multiplicationEquation}.`,
        });
        setGuidedStep(2);
        setGuidedInput('');
      } else {
        playSound('nudge');
        setGuidedFeedback({
          kind: 'err',
          text:
            unknownProblem.missing === 'product'
              ? `Careful! ${factorA} + ${factorB} adds instead of multiplying — look at the × / ÷ Fact Triangle! Multiply ${factorA} × ${factorB} to find the total product.`
              : `Careful! ${product} is already the total at the top of the Fact Triangle — it should sit on the right side of the equals sign (= ${product}).`,
        });
      }
    }
  };

  const handleGuidedCheck = useCallback(() => {
    if (guidedDone || !guidedNeedsNumericInput) return;

    if (tab === 'fact-family') {
      if (guidedStep === 1) {
        const fb = getMultiplicationDivisionFeedback({
          userInput: guidedInput,
          expected: product,
          product,
          knownValue: factorB,
          mode: 'fact-family',
          isFindingProduct: true,
        });
        if (fb.ok) {
          playSound('correct');
          setGuidedFeedback({
            kind: 'ok',
            text: `Great! ${factorA} × ${factorB} = ${product}. Now use the Fact Triangle to divide ${product} ÷ ${factorA}.`,
          });
          setGuidedStep(2);
          setGuidedInput('');
        } else {
          playSound('nudge');
          setGuidedFeedback({ kind: 'err', text: fb.message });
        }
        return;
      }

      if (guidedStep === 2) {
        const fb = getMultiplicationDivisionFeedback({
          userInput: guidedInput,
          expected: factorB,
          product,
          knownValue: factorA,
          mode: 'fact-family',
        });
        if (fb.ok) {
          playSound('correct');
          setGuidedFeedback({
            kind: 'ok',
            text: factFamily.isSquare
              ? `Yes! ${product} ÷ ${factorA} = ${factorB}. Now check the turnaround multiplication fact: ${factorB} × ${factorA} = ?`
              : `Yes! ${product} ÷ ${factorA} = ${factorB}. Now complete the partner division fact: ${product} ÷ ${factorB} = ?`,
          });
          setGuidedStep(3);
          setGuidedInput('');
        } else {
          playSound('nudge');
          setGuidedFeedback({ kind: 'err', text: fb.message });
        }
        return;
      }

      const expectedStep3 = factFamily.isSquare ? product : factorA;
      const fb = getMultiplicationDivisionFeedback({
        userInput: guidedInput,
        expected: expectedStep3,
        product,
        knownValue: factorB,
        mode: 'fact-family',
        isFindingProduct: factFamily.isSquare,
      });
      if (fb.ok) {
        playSound('complete');
        setGuidedDone(true);
        setGuidedFeedback({
          kind: 'ok',
          text: factFamily.isSquare
            ? `Fact family complete! ${factorA} × ${factorA} = ${product} and ${product} ÷ ${factorA} = ${factorA}.`
            : `Fact family complete! All 4 facts link ${factorA}, ${factorB}, and ${product}.`,
        });
      } else {
        playSound('nudge');
        setGuidedFeedback({ kind: 'err', text: fb.message });
      }
      return;
    }

    if (tab === 'share-group') {
      if (guidedStep === 2) {
        const fb = getMultiplicationDivisionFeedback({
          userInput: guidedInput,
          expected: divisionInterp.quotient,
          product,
          knownValue: divisionInterp.divisor,
          mode: divKind,
        });
        if (fb.ok) {
          playSound('correct');
          setGuidedFeedback({
            kind: 'ok',
            text: `Spot on! ${divisionInterp.equation}. Now confirm the matching multiplication fact!`,
          });
          setGuidedStep(3);
          setGuidedInput('');
        } else {
          playSound('nudge');
          setGuidedFeedback({ kind: 'err', text: fb.message });
        }
        return;
      }

      // Step 3: confirm product in multiplication check
      const fb = getMultiplicationDivisionFeedback({
        userInput: guidedInput,
        expected: product,
        product,
        knownValue: divisionInterp.divisor,
        mode: divKind,
        isFindingProduct: true,
      });
      if (fb.ok) {
        playSound('complete');
        setGuidedDone(true);
        setGuidedFeedback({
          kind: 'ok',
          text: `Verified! ${divisionInterp.completedLink}, so ${divisionInterp.equation}.`,
        });
      } else {
        playSound('nudge');
        setGuidedFeedback({ kind: 'err', text: fb.message });
      }
      return;
    }

    // unknown-factor
    if (guidedStep === 2) {
      const fb = getMultiplicationDivisionFeedback({
        userInput: guidedInput,
        expected: unknownProblem.answer,
        product,
        knownValue: unknownProblem.knownFactor,
        mode: 'unknown-factor',
        isFindingProduct: unknownProblem.missing === 'product',
      });
      if (fb.ok) {
        playSound('correct');
        setGuidedFeedback({
          kind: 'ok',
          text: `Nice! ${unknownProblem.completedMultiplication}. Now write the missing quotient for ${
            unknownProblem.missing === 'product'
              ? `${product} ÷ ${factorA} = ?`
              : unknownProblem.divisionEquation
          }`,
        });
        setGuidedStep(3);
        setGuidedInput('');
      } else {
        playSound('nudge');
        setGuidedFeedback({ kind: 'err', text: fb.message });
      }
      return;
    }

    // Step 3: confirm division answer
    const expectedDiv =
      unknownProblem.missing === 'product' ? factorB : unknownProblem.answer;
    const fb = getMultiplicationDivisionFeedback({
      userInput: guidedInput,
      expected: expectedDiv,
      product,
      knownValue: unknownProblem.knownFactor,
      mode: 'unknown-factor',
    });
    if (fb.ok) {
      playSound('complete');
      setGuidedDone(true);
      setGuidedFeedback({
        kind: 'ok',
        text: `Solved! ${unknownProblem.completedMultiplication} and ${unknownProblem.completedDivision}.`,
      });
    } else {
      playSound('nudge');
      setGuidedFeedback({ kind: 'err', text: fb.message });
    }
  }, [
    guidedDone,
    guidedNeedsNumericInput,
    tab,
    guidedStep,
    guidedInput,
    product,
    factorA,
    factorB,
    factFamily.isSquare,
    divisionInterp,
    divKind,
    unknownProblem,
    playSound,
  ]);

  const handleShowGuidedStep = () => {
    if (guidedDone) return;
    playSound('step');

    if (tab === 'fact-family') {
      if (guidedStep === 1) {
        setGuidedFeedback({
          kind: 'ok',
          text: `Step 1 revealed: ${factorA} × ${factorB} = ${product}. Now find ${product} ÷ ${factorA}.`,
        });
        setGuidedStep(2);
        setGuidedInput('');
      } else if (guidedStep === 2) {
        setGuidedFeedback({
          kind: 'ok',
          text: `Step 2 revealed: ${product} ÷ ${factorA} = ${factorB}.`,
        });
        setGuidedStep(3);
        setGuidedInput('');
      } else {
        setGuidedDone(true);
        setGuidedFeedback({
          kind: 'ok',
          text: `Step 3 revealed: ${
            factFamily.isSquare ? `${factorB} × ${factorA} = ${product}` : `${product} ÷ ${factorB} = ${factorA}`
          }. Fact family complete!`,
        });
        setGuidedInput('');
      }
      return;
    }

    if (tab === 'share-group') {
      if (guidedStep === 1) {
        setGuidedFeedback({
          kind: 'ok',
          text:
            divKind === 'share'
              ? `Step 1 revealed: ${divisionInterp.divisor} is the number of equal ${divisionInterp.theme.containerPlural}.`
              : `Step 1 revealed: ${divisionInterp.divisor} is the number of ${divisionInterp.theme.plural} in each ${divisionInterp.theme.containerSingular}.`,
        });
        setGuidedStep(2);
        setGuidedInput('');
      } else if (guidedStep === 2) {
        setGuidedFeedback({
          kind: 'ok',
          text: `Step 2 revealed: ${divisionInterp.equation}.`,
        });
        setGuidedStep(3);
        setGuidedInput('');
      } else {
        setGuidedDone(true);
        setGuidedFeedback({
          kind: 'ok',
          text: `Step 3 revealed: ${divisionInterp.completedLink}.`,
        });
        setGuidedInput('');
      }
      return;
    }

    // unknown-factor
    if (guidedStep === 1) {
      setGuidedFeedback({
        kind: 'ok',
        text: `Step 1 revealed: Use ${unknownProblem.multiplicationEquation} to solve ${unknownProblem.divisionEquation}.`,
      });
      setGuidedStep(2);
      setGuidedInput('');
    } else if (guidedStep === 2) {
      setGuidedFeedback({
        kind: 'ok',
        text: `Step 2 revealed: Skip-counting by ${unknownProblem.knownFactor} (${unknownProblem.skipCounts.join(', ')}) gives ${unknownProblem.answer}!`,
      });
      setGuidedStep(3);
      setGuidedInput('');
    } else {
      setGuidedDone(true);
      setGuidedFeedback({
        kind: 'ok',
        text: `Step 3 revealed: ${unknownProblem.completedMultiplication} and ${unknownProblem.completedDivision}.`,
      });
      setGuidedInput('');
    }
  };

  const handleNextGuidedProblem = () => {
    playSound('click');
    const next = generateG3Unit4SprintProblem(tab);
    const nextKind: DivisionKind = next.variant === 'equal-group' ? 'group' : 'share';
    const nextMissing: UnknownRole = next.unknown;
    setThemeId(next.theme);
    if (tab === 'share-group') {
      setDivKind(nextKind);
    }
    if (tab === 'unknown-factor') {
      setMissingRole(nextMissing);
    }
    syncFactors(next.factorA, next.factorB, {
      kind: tab === 'share-group' ? nextKind : divKind,
      missing: tab === 'unknown-factor' ? nextMissing : missingRole,
    });
    resetGuidedForCurrentProblem();
  };

  // Sprint checking
  const handleSprintCheck = useCallback(() => {
    if (sprintSolved) return;
    const isProduct = sprintProblem.unknown === 'product';
    const modeTag =
      sprintProblem.variant === 'equal-share'
        ? 'share'
        : sprintProblem.variant === 'equal-group'
          ? 'group'
          : sprintProblem.topic === 'unknown-factor'
            ? 'unknown-factor'
            : 'fact-family';

    const fb = getMultiplicationDivisionFeedback({
      userInput: sprintInput,
      expected: sprintProblem.expected,
      product: sprintProblem.product,
      knownValue: sprintProblem.knownValue,
      mode: modeTag,
      isFindingProduct: isProduct,
    });

    if (fb.ok) {
      playSound('correct');
      setSprintSolved(true);
      setSprintFeedback({
        kind: 'ok',
        text: `${fb.message} (${sprintProblem.equationHint})`,
      });
      setSprintStats((prev) => ({
        score: prev.score + 20,
        streak: prev.streak + 1,
        attempts: prev.attempts + 1,
        correct: prev.correct + 1,
        solved: prev.solved + 1,
      }));
    } else {
      playSound('nudge');
      setSprintFeedback({ kind: 'err', text: fb.message });
      setSprintStats((prev) => ({
        ...prev,
        streak: 0,
        attempts: prev.attempts + 1,
      }));
    }
  }, [sprintSolved, sprintProblem, sprintInput, playSound]);

  const handleNextSprintProblem = (nextFilter: SprintTopicFilter = sprintFilter) => {
    playSound('click');
    setSprintProblem((prev) =>
      generateG3Unit4SprintProblem(nextFilter, Math.random, prev.key)
    );
    setSprintInput('');
    setSprintFeedback(null);
    setSprintSolved(false);
    window.setTimeout(() => sprintInputRef.current?.focus(), 0);
  };

  // On-screen keypad handler
  useEffect(() => {
    if (mode === 'guided' && guidedNeedsNumericInput) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') handleGuidedCheck();
        else if (key === 'BACKSPACE') setGuidedInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setGuidedInput('');
        else if (key !== '.') setGuidedInput((v) => (v.length < 3 ? v + key : v));
      });
      return () => registerKeypadHandler(null);
    }
    if (mode === 'sprint' && !sprintSolved) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') handleSprintCheck();
        else if (key === 'BACKSPACE') setSprintInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setSprintInput('');
        else if (key !== '.') setSprintInput((v) => (v.length < 3 ? v + key : v));
      });
      return () => registerKeypadHandler(null);
    }
    registerKeypadHandler(null);
    return () => registerKeypadHandler(null);
  }, [
    mode,
    guidedNeedsNumericInput,
    sprintSolved,
    handleGuidedCheck,
    handleSprintCheck,
    registerKeypadHandler,
  ]);

  // Speech text
  const activeSpeechText = useMemo(() => {
    if (mode === 'explore') {
      if (tab === 'fact-family') {
        return `Fact family for ${factorA}, ${factorB}, and ${product}. ${factFamily.uniqueEquations
          .map((eq) => eq.text)
          .join('. ')}.`;
      }
      if (tab === 'share-group') {
        return divisionInterp.summary;
      }
      return `${unknownProblem.thinkPrompt} ${unknownProblem.divisionEquation}.`;
    }
    if (mode === 'demo') {
      return `Step ${currentDemoStep.stepNumber}: ${currentDemoStep.title}. ${currentDemoStep.narration}`;
    }
    if (mode === 'guided') {
      if (guidedFeedback?.text) return guidedFeedback.text;
      if (tab === 'fact-family') {
        if (guidedStep === 1) return `Step 1: Multiply ${factorA} times ${factorB}.`;
        if (guidedStep === 2) return `Step 2: Divide ${product} by ${factorA}.`;
        return factFamily.isSquare
          ? `Step 3: Check the turnaround multiplication ${factorB} times ${factorA}.`
          : `Step 3: Complete the partner division fact ${product} divided by ${factorB}.`;
      }
      if (tab === 'share-group') {
        if (guidedStep === 1) return `Step 1: Decide what the divisor ${divisionInterp.divisor} means in ${divisionInterp.questionPrompt}`;
        if (guidedStep === 2) return `Step 2: Solve ${product} divided by ${divisionInterp.divisor}.`;
        return `Step 3: Verify ${divisionInterp.divisor} times ${divisionInterp.quotient} equals what total?`;
      }
      if (guidedStep === 1) return `Step 1: Pick the multiplication equation that matches ${unknownProblem.divisionEquation}.`;
      if (guidedStep === 2) return `Step 2: ${unknownProblem.thinkPrompt}`;
      return `Step 3: Complete the division fact using ${unknownProblem.knownFactor} and ${product}.`;
    }
    if (sprintFeedback?.text) return sprintFeedback.text;
    return sprintProblem.prompt;
  }, [
    mode,
    tab,
    factorA,
    factorB,
    product,
    factFamily,
    divisionInterp,
    unknownProblem,
    currentDemoStep,
    guidedFeedback,
    guidedStep,
    sprintFeedback,
    sprintProblem,
  ]);

  useEffect(() => {
    setActiveSpeechText(activeSpeechText);
  }, [activeSpeechText, setActiveSpeechText]);

  useEffect(() => {
    return () => {
      setActiveSpeechText(null);
      stopSpeaking();
    };
  }, [setActiveSpeechText]);

  // Guided prompt text helpers
  const guidedPromptText = useMemo(() => {
    if (guidedDone) {
      return `Completed! ${factorA} × ${factorB} = ${product} and ${product} ÷ ${factorA} = ${factorB}.`;
    }
    if (tab === 'fact-family') {
      if (guidedStep === 1) return `Step 1: Multiply the two bottom factors: ${factorA} × ${factorB} = ?`;
      if (guidedStep === 2) return `Step 2: Divide from the apex product: ${product} ÷ ${factorA} = ?`;
      return factFamily.isSquare
        ? `Step 3: Square fact check! What is ${factorB} × ${factorA}?`
        : `Step 3: Complete the partner division fact: ${product} ÷ ${factorB} = ?`;
    }
    if (tab === 'share-group') {
      if (guidedStep === 1) {
        return `Step 1: "${divisionInterp.questionPrompt}" What does ${divisionInterp.divisor} tell us?`;
      }
      if (guidedStep === 2) {
        return `Step 2: Solve ${product} ÷ ${divisionInterp.divisor} = ?`;
      }
      return `Step 3: Verify with multiplication: ${
        divKind === 'share'
          ? `${divisionInterp.divisor} × ${divisionInterp.quotient} = ?`
          : `${divisionInterp.quotient} × ${divisionInterp.divisor} = ?`
      }`;
    }
    if (guidedStep === 1) {
      return `Step 1: Which multiplication equation matches ${unknownProblem.divisionEquation}?`;
    }
    if (guidedStep === 2) {
      return `Step 2: Solve ${unknownProblem.multiplicationEquation} — what is the missing number?`;
    }
    return `Step 3: Complete the division equation: ${
      unknownProblem.missing === 'product'
        ? `${product} ÷ ${factorA} = ?`
        : unknownProblem.divisionEquation
    }`;
  }, [
    guidedDone,
    tab,
    guidedStep,
    factorA,
    factorB,
    product,
    factFamily.isSquare,
    divisionInterp,
    divKind,
    unknownProblem,
  ]);

  // Determine visual props across modes for the right-hand / primary stage
  const triangleUnknownCorner: UnknownRole | null = useMemo(() => {
    if (mode === 'explore') {
      if (tab === 'unknown-factor') return exploreRevealUnknown ? null : missingRole;
      return null;
    }
    if (mode === 'demo') {
      if (tab === 'unknown-factor') {
        const step = currentDemoStep as ReturnType<typeof buildUnknownFactorDemoSteps>[number];
        return step.revealed ? null : missingRole;
      }
      return null;
    }
    if (mode === 'guided') {
      if (guidedDone) return null;
      if (tab === 'fact-family') {
        if (guidedStep === 1) return 'product';
        if (guidedStep === 2) return 'factorB';
        return factFamily.isSquare ? 'product' : 'factorA';
      }
      if (tab === 'unknown-factor') {
        return guidedStep === 3 && unknownProblem.missing === 'product'
          ? 'factorB'
          : unknownProblem.missing;
      }
      return null;
    }
    return sprintSolved ? null : sprintProblem.unknown;
  }, [
    mode,
    tab,
    exploreRevealUnknown,
    missingRole,
    currentDemoStep,
    guidedDone,
    guidedStep,
    factFamily.isSquare,
    unknownProblem.missing,
    sprintSolved,
    sprintProblem.unknown,
  ]);

  return (
    <main className="mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6">
      {/* Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wide text-amber-900">
            Grade 3 · Unit 4
          </span>
          <span className="rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[var(--ink-muted)]">
            3.OA.A–C
          </span>
          <h1 className="text-lg font-black tracking-tight text-[var(--ink)] sm:text-xl">
            Relating Multiplication &amp; Division
          </h1>
        </div>
      </div>

      <ModeSwitcher
        mode={mode}
        onChange={handleModeChange}
        colorKey={COLOR_KEY}
        onPrintWorksheet={triggerPrint}
        onDownloadPdf={triggerDownloadPdf}
        pdfLoading={pdfLoading}
        pdfNotice={pdfNotice}
      />

      <div className="mb-1 flex flex-wrap items-start gap-2">
        <QuickTipCard
          title="How Multiplication & Division Connect"
          steps={[
            {
              label: 'Read the Fact Triangle',
              detail: 'The total product sits at the emerald top. Both factors sit at the bottom corners.',
              roleClass: 'role-emerald',
            },
            {
              label: 'Share vs. Group',
              detail: 'Equal sharing finds how many in each bag. Equal grouping finds how many bags you fill.',
              roleClass: 'role-amber',
            },
            {
              label: 'Think Multiplication!',
              detail: 'Turn any division like 42 ÷ 6 = ? into ? × 6 = 42 and skip-count up to 42.',
              roleClass: 'role-indigo',
            },
          ]}
          commonMistake="Don't multiply 42 × 6 or subtract 42 − 6 when dividing! The top number (42) is already the total product."
        />
        <StoryContextCard
          className="mb-3"
          problem={buildWordProblem(
            ((): WordProblemSpec => {
              if (mode === 'sprint') {
                if (sprintProblem.variant === 'equal-share') {
                  return {
                    kind: 'g3-multiplication-division',
                    sub: 'share',
                    total: sprintProblem.product,
                    knownA: sprintProblem.divisor,
                  };
                }
                if (sprintProblem.variant === 'equal-group') {
                  return {
                    kind: 'g3-multiplication-division',
                    sub: 'group',
                    total: sprintProblem.product,
                    knownB: sprintProblem.divisor,
                  };
                }
                const sub =
                  sprintProblem.variant === 'fact-triangle' ? 'fact-family' : 'unknown-factor';
                if (sprintSolved && sub === 'fact-family') {
                  return {
                    kind: 'g3-multiplication-division',
                    sub: 'fact-family',
                    total: sprintProblem.product,
                    knownA: sprintProblem.factorA,
                    knownB: sprintProblem.factorB,
                  };
                }
                if (sprintProblem.unknown === 'product') {
                  return {
                    kind: 'g3-multiplication-division',
                    sub,
                    knownA: sprintProblem.factorA,
                    knownB: sprintProblem.factorB,
                    unknownRole: 'product',
                  };
                }
                if (sprintProblem.unknown === 'factorA') {
                  return {
                    kind: 'g3-multiplication-division',
                    sub,
                    total: sprintProblem.product,
                    knownB: sprintProblem.factorB,
                    unknownRole: 'factorA',
                  };
                }
                return {
                  kind: 'g3-multiplication-division',
                  sub,
                  total: sprintProblem.product,
                  knownA: sprintProblem.factorA,
                  unknownRole: 'factorB',
                };
              }

              if (tab === 'share-group') {
                return divKind === 'share'
                  ? {
                      kind: 'g3-multiplication-division',
                      sub: 'share',
                      total: product,
                      knownA: shareGroupDivisor,
                    }
                  : {
                      kind: 'g3-multiplication-division',
                      sub: 'group',
                      total: product,
                      knownB: shareGroupDivisor,
                    };
              }

              if (tab === 'fact-family') {
                if (mode === 'guided' && !guidedDone) {
                  if (guidedStep === 1 || (guidedStep === 3 && factFamily.isSquare)) {
                    return {
                      kind: 'g3-multiplication-division',
                      sub: 'fact-family',
                      knownA: factorA,
                      knownB: factorB,
                      unknownRole: 'product',
                    };
                  }
                  if (guidedStep === 2) {
                    return {
                      kind: 'g3-multiplication-division',
                      sub: 'fact-family',
                      total: product,
                      knownA: factorA,
                      unknownRole: 'factorB',
                    };
                  }
                  return {
                    kind: 'g3-multiplication-division',
                    sub: 'fact-family',
                    total: product,
                    knownB: factorB,
                    unknownRole: 'factorA',
                  };
                }
                return {
                  kind: 'g3-multiplication-division',
                  sub: 'fact-family',
                  total: product,
                  knownA: factorA,
                  knownB: factorB,
                };
              }

              // unknown-factor
              const activeUnknown: UnknownRole =
                mode === 'guided' && !guidedDone && guidedStep === 3 && missingRole === 'product'
                  ? 'factorB'
                  : missingRole;
              if (activeUnknown === 'product') {
                return {
                  kind: 'g3-multiplication-division',
                  sub: 'unknown-factor',
                  knownA: factorA,
                  knownB: factorB,
                  unknownRole: 'product',
                };
              }
              if (activeUnknown === 'factorA') {
                return {
                  kind: 'g3-multiplication-division',
                  sub: 'unknown-factor',
                  total: product,
                  knownB: factorB,
                  unknownRole: 'factorA',
                };
              }
              return {
                kind: 'g3-multiplication-division',
                sub: 'unknown-factor',
                total: product,
                knownA: factorA,
                unknownRole: 'factorB',
              };
            })()
          )}
        />
      </div>

      <section className="studio-card min-w-0 rounded-3xl p-3 sm:p-5">
        {mode === 'sprint' && (
          <SprintScoreboard
            stats={sprintStats}
            onReset={() => {
              playSound('click');
              setSprintStats(INITIAL_SPRINT_STATS);
            }}
          />
        )}

        {/* 3-Tab Sub-Switcher + SpeakButton */}
        {mode !== 'sprint' ? (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div
              role="tablist"
              aria-label="Unit 4 concept tabs"
              className="inline-flex flex-wrap gap-1 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1"
            >
              {TABS.map((t) => {
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleTabChange(t.id)}
                    className={`min-h-[44px] rounded-xl px-3 py-1.5 text-xs font-extrabold transition sm:text-sm ${
                      active
                        ? 'bg-amber-700 text-white shadow-sm'
                        : 'text-[var(--ink-muted)] hover:bg-white/70 hover:text-[var(--ink)]'
                    }`}
                  >
                    <span className="sm:hidden">{t.shortLabel}</span>
                    <span className="hidden sm:inline">{t.label}</span>
                  </button>
                );
              })}
            </div>

            <SpeakButton text={activeSpeechText} />
          </div>
        ) : (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Sprint topic filter">
              {SPRINT_FILTERS.map((f) => {
                const active = sprintFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setSprintFilter(f.id);
                      handleNextSprintProblem(f.id);
                    }}
                    className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                      active
                        ? 'border-amber-700 bg-amber-700 text-white shadow-xs'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-amber-50'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            <SpeakButton text={activeSpeechText} />
          </div>
        )}

        {/* MODE: EXPLORE */}
        {mode === 'explore' && (
          <div className="space-y-4">
            {/* Explore controls */}
            <div className="grid gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/80 p-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.15fr)]">
              {/* Factor A slider */}
              <div className="min-w-0 rounded-xl border border-amber-300/80 bg-white p-2.5">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label htmlFor="u4-factor-a" className="text-xs font-extrabold text-amber-900">
                    {tab === 'share-group' && divKind === 'share'
                      ? 'Equal Containers (2–10)'
                      : 'Factor A (2–10)'}
                  </label>
                  <span className="tabular-nums rounded-md border border-amber-300 bg-amber-100 px-2 py-0.5 text-sm font-black text-amber-950">
                    {factorA}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Decrease Factor A"
                    disabled={factorA <= FACTOR_MIN}
                    onClick={() => {
                      playSound('click');
                      syncFactors(factorA - 1, factorB);
                    }}
                    className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-amber-50 disabled:opacity-40"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    id="u4-factor-a"
                    type="range"
                    min={FACTOR_MIN}
                    max={FACTOR_MAX}
                    value={factorA}
                    onChange={(e) => syncFactors(Number(e.target.value), factorB)}
                    className="w-full accent-amber-700"
                  />
                  <button
                    type="button"
                    aria-label="Increase Factor A"
                    disabled={factorA >= FACTOR_MAX}
                    onClick={() => {
                      playSound('click');
                      syncFactors(factorA + 1, factorB);
                    }}
                    className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-amber-50 disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Factor B slider */}
              <div className="min-w-0 rounded-xl border border-slate-300/80 bg-white p-2.5">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label htmlFor="u4-factor-b" className="text-xs font-extrabold text-slate-800">
                    {tab === 'share-group' && divKind === 'group'
                      ? 'Items per Container (2–10)'
                      : 'Factor B (2–10)'}
                  </label>
                  <span className="tabular-nums rounded-md border border-slate-300 bg-slate-100 px-2 py-0.5 text-sm font-black text-slate-900">
                    {factorB}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Decrease Factor B"
                    disabled={factorB <= FACTOR_MIN}
                    onClick={() => {
                      playSound('click');
                      syncFactors(factorA, factorB - 1);
                    }}
                    className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-slate-100 disabled:opacity-40"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    id="u4-factor-b"
                    type="range"
                    min={FACTOR_MIN}
                    max={FACTOR_MAX}
                    value={factorB}
                    onChange={(e) => syncFactors(factorA, Number(e.target.value))}
                    className="w-full accent-slate-700"
                  />
                  <button
                    type="button"
                    aria-label="Increase Factor B"
                    disabled={factorB >= FACTOR_MAX}
                    onClick={() => {
                      playSound('click');
                      syncFactors(factorA, factorB + 1);
                    }}
                    className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-warm)] bg-white text-[var(--ink)] hover:bg-slate-100 disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Tab-specific Explore options */}
              {tab === 'fact-family' && (
                <div className="flex min-w-0 flex-col justify-between gap-2 rounded-xl border border-emerald-300/80 bg-emerald-50/70 p-2.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wide text-emerald-800">
                      Product Apex
                    </span>
                    <span className="tabular-nums text-lg font-black text-emerald-950">
                      {factorA} × {factorB} = {product}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        syncFactors(factorB, factorA);
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-amber-400 bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-950 hover:bg-amber-200"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Swap Factors
                    </button>
                    <span className="tabular-nums rounded-full border border-emerald-300 bg-white px-2 py-0.5 text-[11px] font-extrabold text-emerald-900">
                      {factFamily.uniqueCount} unique equations
                    </span>
                  </div>
                </div>
              )}

              {tab === 'share-group' && (
                <div className="flex min-w-0 flex-col justify-between gap-2 rounded-xl border border-amber-300 bg-white p-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-[11px] font-extrabold uppercase tracking-wide text-amber-900">
                      Division Meaning ({product} total)
                    </span>
                    <div className="inline-flex rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-0.5">
                      {(
                        [
                          { id: 'share', label: 'Equal Sharing' },
                          { id: 'group', label: 'Equal Grouping' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={divKind === opt.id}
                          onClick={() => {
                            playSound('click');
                            setDivKind(opt.id);
                            setDraftDiv(String(opt.id === 'share' ? factorA : factorB));
                            updateParams({ kind: opt.id });
                          }}
                          className={`min-h-[44px] rounded-lg px-2.5 py-1 text-xs font-extrabold transition ${
                            divKind === opt.id
                              ? 'bg-amber-700 text-white shadow-2xs'
                              : 'text-[var(--ink-muted)] hover:bg-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {SHARE_GROUP_THEME_LIST.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        aria-pressed={themeId === t.id}
                        onClick={() => {
                          playSound('click');
                          setThemeId(t.id);
                        }}
                        className={`min-h-[44px] rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                          themeId === t.id
                            ? 'border-amber-500 bg-amber-100 text-amber-950'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-amber-50'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'unknown-factor' && (
                <div className="flex min-w-0 flex-col justify-between gap-2 rounded-xl border border-indigo-300 bg-indigo-50/60 p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wide text-indigo-900">
                      Hide Corner
                    </span>
                    <button
                      type="button"
                      aria-pressed={exploreRevealUnknown}
                      onClick={() => {
                        playSound('click');
                        setExploreRevealUnknown((v) => !v);
                      }}
                      className={`inline-flex min-h-[44px] items-center gap-1 rounded-lg border px-3 py-1 text-xs font-extrabold transition ${
                        exploreRevealUnknown
                          ? 'border-emerald-600 bg-emerald-700 text-white'
                          : 'border-indigo-400 bg-white text-indigo-950 hover:bg-indigo-100'
                      }`}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      {exploreRevealUnknown ? 'Answer Shown' : 'Reveal ?'}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {(
                      [
                        { id: 'factorA', label: '? × b = p' },
                        { id: 'factorB', label: 'a × ? = p' },
                        { id: 'product', label: 'a × b = ?' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={missingRole === opt.id}
                        onClick={() => {
                          playSound('click');
                          setMissingRole(opt.id);
                          setExploreRevealUnknown(false);
                          updateParams({ missing: opt.id });
                        }}
                        className={`tabular-nums min-h-[44px] rounded-lg border px-2.5 py-1 text-xs font-extrabold transition ${
                          missingRole === opt.id
                            ? 'border-amber-700 bg-amber-700 text-white'
                            : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-amber-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Explore interactive stage */}
            {tab === 'fact-family' && (
              <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
                <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-white p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wide text-amber-900">
                      Interactive Fact Triangle
                    </span>
                    <span className="text-[11px] font-semibold text-[var(--ink-soft)]">
                      Tap any equation card
                    </span>
                  </div>
                  <FactTriangleSvg
                    factorA={factorA}
                    factorB={factorB}
                    activeEquationIndex={activeEqIdx}
                    onEquationSelect={(idx) => {
                      playSound('click');
                      setActiveEqIdx((prev) => (prev === idx ? null : idx));
                    }}
                  />
                </div>

                <div className="min-w-0 space-y-3">
                  <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-3">
                    <div className="mb-1 text-xs font-black uppercase tracking-wide text-indigo-900">
                      Why Multiplication &amp; Division Are Opposites
                    </div>
                    <p className="text-sm font-semibold text-[var(--ink)]">
                      {activeEqIdx !== null && factFamily.equations[activeEqIdx]
                        ? factFamily.equations[activeEqIdx].kind === 'mul'
                          ? `Multiplying combines ${factFamily.equations[activeEqIdx].left} equal groups of ${factFamily.equations[activeEqIdx].right} to land on the total ${product}.`
                          : `Dividing starts with the total ${product} at the top and splits by ${factFamily.equations[activeEqIdx].right} to find the other factor ${factFamily.equations[activeEqIdx].result}!`
                        : `${factorA} groups of ${factorB} equals ${product}, so splitting ${product} by either factor brings you right back to the other factor.`}
                    </p>
                  </div>

                  <ShareGroupVisual
                    product={product}
                    divisor={factorA}
                    kind="share"
                    themeId={themeId}
                    showQuotient={true}
                    showArrayPreview={showArrayPreview}
                    onToggleArrayPreview={() => {
                      playSound('click');
                      setShowArrayPreview((v) => !v);
                    }}
                  />
                </div>
              </div>
            )}

            {tab === 'share-group' && (
              <div className="space-y-3">
                <ShareGroupVisual
                  product={product}
                  divisor={shareGroupDivisor}
                  kind={divKind}
                  themeId={themeId}
                  showQuotient={true}
                  showArrayPreview={showArrayPreview}
                  onToggleArrayPreview={() => {
                    playSound('click');
                    setShowArrayPreview((v) => !v);
                  }}
                />
                <div className="grid min-w-0 gap-2.5 sm:grid-cols-2">
                  <div className="rounded-2xl border border-amber-300 bg-amber-50/80 p-3">
                    <div className="text-xs font-black uppercase tracking-wide text-amber-900">
                      Equal Sharing View
                    </div>
                    <p className="tabular-nums mt-1 text-sm font-bold text-amber-950">
                      {product} ÷ {factorA} = {factorB}: {factorA} {SHARE_GROUP_THEMES[themeId].containerPlural},{' '}
                      {factorB} in each.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-300 bg-slate-50 p-3">
                    <div className="text-xs font-black uppercase tracking-wide text-slate-800">
                      Equal Grouping View
                    </div>
                    <p className="tabular-nums mt-1 text-sm font-bold text-slate-900">
                      {product} ÷ {factorB} = {factorA}: {factorB} in each{' '}
                      {SHARE_GROUP_THEMES[themeId].containerSingular}, {factorA}{' '}
                      {SHARE_GROUP_THEMES[themeId].containerPlural}.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {tab === 'unknown-factor' && (
              <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
                <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-white p-3">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wide text-indigo-900">
                      Think Multiplication Triangle
                    </span>
                    <span className="text-[11px] font-semibold text-[var(--ink-soft)]">
                      Tap corners to switch ?
                    </span>
                  </div>
                  <FactTriangleSvg
                    factorA={factorA}
                    factorB={factorB}
                    unknownCorner={missingRole}
                    revealed={exploreRevealUnknown}
                    showEquations={false}
                    onCornerClick={(corner) => {
                      playSound('click');
                      setMissingRole(corner);
                      setExploreRevealUnknown(false);
                      updateParams({ missing: corner });
                    }}
                  />
                </div>

                <div className="min-w-0 space-y-3">
                  <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-3.5">
                    <div className="text-xs font-black uppercase tracking-wide text-indigo-900">
                      Linked Equations
                    </div>
                    <div className="tabular-nums mt-2 grid gap-2 sm:grid-cols-2">
                      <div className="rounded-xl border border-indigo-300 bg-white p-2.5 text-center">
                        <div className="text-[10px] font-extrabold uppercase text-indigo-700">
                          Division Puzzle
                        </div>
                        <div className="mt-0.5 text-lg font-black text-indigo-950">
                          {exploreRevealUnknown
                            ? unknownProblem.completedDivision
                            : unknownProblem.divisionEquation}
                        </div>
                      </div>
                      <div className="rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-center">
                        <div className="text-[10px] font-extrabold uppercase text-amber-800">
                          Think Multiplication
                        </div>
                        <div className="mt-0.5 text-lg font-black text-amber-950">
                          {exploreRevealUnknown
                            ? unknownProblem.completedMultiplication
                            : unknownProblem.multiplicationEquation}
                        </div>
                      </div>
                    </div>
                    <p className="mt-2.5 text-xs font-bold text-indigo-950 sm:text-sm">
                      {unknownProblem.thinkPrompt}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[var(--border-warm)] bg-white p-3">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-black uppercase tracking-wide text-[var(--ink-soft)]">
                        Skip-Count Bridge (by {unknownProblem.knownFactor})
                      </span>
                      <button
                        type="button"
                        aria-pressed={showSkipBridge}
                        onClick={() => {
                          playSound('click');
                          setShowSkipBridge((v) => !v);
                        }}
                        className="min-h-[44px] rounded-lg border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3 py-1 text-[11px] font-bold text-[var(--ink-muted)] hover:bg-amber-50"
                      >
                        {showSkipBridge ? 'Hide' : 'Show'}
                      </button>
                    </div>
                    {showSkipBridge && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {unknownProblem.skipCounts.map((val, idx) => (
                          <div key={val} className="inline-flex items-center gap-1">
                            {idx > 0 && <span className="text-xs font-bold text-indigo-400">→</span>}
                            <span
                              className={`tabular-nums rounded-lg border px-2 py-1 text-xs font-black ${
                                val === product && !exploreRevealUnknown
                                  ? 'role-emerald'
                                  : 'border-indigo-200 bg-indigo-50 text-indigo-950'
                              }`}
                            >
                              {val}
                              <span className="ml-1 text-[10px] font-bold text-indigo-600">
                                ({idx + 1}×)
                              </span>
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* MODE: DEMO */}
        {mode === 'demo' && (
          <div className="space-y-4">
            <div className="space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/80 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                    Presets:
                  </span>
                  {tab === 'fact-family' &&
                    FACT_FAMILY_PRESETS.map((preset) => {
                      const active = factorA === preset.factorA && factorB === preset.factorB;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            playSound('click');
                            syncFactors(preset.factorA, preset.factorB);
                          }}
                          className={`tabular-nums min-h-[44px] rounded-lg border px-2.5 py-1 text-xs font-extrabold transition ${
                            active
                              ? 'border-amber-700 bg-amber-700 text-white'
                              : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-amber-50'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}

                  {tab === 'share-group' &&
                    SHARE_GROUP_PRESETS.map((preset) => {
                      const active =
                        product === preset.product &&
                        shareGroupDivisor === preset.divisor &&
                        divKind === preset.kind;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setDivKind(preset.kind);
                            setThemeId(preset.theme);
                            const q = preset.product / preset.divisor;
                            if (preset.kind === 'share') {
                              syncFactors(preset.divisor, q, { kind: preset.kind });
                            } else {
                              syncFactors(q, preset.divisor, { kind: preset.kind });
                            }
                          }}
                          className={`tabular-nums min-h-[44px] rounded-lg border px-2.5 py-1 text-xs font-extrabold transition ${
                            active
                              ? 'border-amber-700 bg-amber-700 text-white'
                              : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-amber-50'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}

                  {tab === 'unknown-factor' &&
                    UNKNOWN_FACTOR_PRESETS.map((preset) => {
                      const active =
                        factorA === preset.factorA &&
                        factorB === preset.factorB &&
                        missingRole === preset.missing;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setMissingRole(preset.missing);
                            syncFactors(preset.factorA, preset.factorB, { missing: preset.missing });
                          }}
                          className={`tabular-nums min-h-[44px] rounded-lg border px-2.5 py-1 text-xs font-extrabold transition ${
                            active
                              ? 'border-amber-700 bg-amber-700 text-white'
                              : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-amber-50'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                </div>

                {/* Custom loader */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {tab === 'share-group' ? (
                    <>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={draftProd}
                        aria-label="Custom total items"
                        onChange={(e) => setDraftProd(e.target.value.replace(/[^\d]/g, ''))}
                        className="tabular-nums w-14 rounded-lg border border-[var(--border-warm)] bg-white px-2 py-1 text-center text-xs font-black"
                      />
                      <span className="text-xs font-black text-[var(--ink-soft)]">÷</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={draftDiv}
                        aria-label="Custom divisor"
                        onChange={(e) => setDraftDiv(e.target.value.replace(/[^\d]/g, ''))}
                        className="tabular-nums w-12 rounded-lg border border-[var(--border-warm)] bg-white px-2 py-1 text-center text-xs font-black"
                      />
                    </>
                  ) : (
                    <>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={draftA}
                        aria-label="Custom Factor A"
                        onChange={(e) => setDraftA(e.target.value.replace(/[^\d]/g, ''))}
                        className="tabular-nums w-12 rounded-lg border border-[var(--border-warm)] bg-white px-2 py-1 text-center text-xs font-black"
                      />
                      <span className="text-xs font-black text-[var(--ink-soft)]">×</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={draftB}
                        aria-label="Custom Factor B"
                        onChange={(e) => setDraftB(e.target.value.replace(/[^\d]/g, ''))}
                        className="tabular-nums w-12 rounded-lg border border-[var(--border-warm)] bg-white px-2 py-1 text-center text-xs font-black"
                      />
                    </>
                  )}
                  <button
                    type="button"
                    onClick={applyCustomDemo}
                    className="min-h-[44px] rounded-lg bg-amber-700 px-3.5 py-1 text-xs font-extrabold text-white hover:bg-amber-800"
                  >
                    Load
                  </button>
                </div>
              </div>

              {customError && (
                <div role="status" aria-live="polite" className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-950">
                  {customError}
                </div>
              )}

              {/* Narration banner */}
              <div className="animate-step-pop rounded-xl border border-indigo-200 bg-white p-3">
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black uppercase tracking-wide text-indigo-800">
                    Step {currentDemoStep.stepNumber} of {demoSteps.length}: {currentDemoStep.title}
                  </span>
                  <span className="tabular-nums rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-xs font-black text-emerald-900">
                    {tab === 'share-group'
                      ? `${product} ÷ ${shareGroupDivisor} = ${divisionInterp.quotient}`
                      : `${factorA} × ${factorB} = ${product}`}
                  </span>
                </div>
                <p className="text-sm font-semibold text-[var(--ink)]">{currentDemoStep.narration}</p>
              </div>

              {/* Demo playback controls */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAutoPlaying(false);
                      if (demoStepIdx > 0) {
                        playSound('click');
                        setDemoStepIdx(demoStepIdx - 1);
                      }
                    }}
                    disabled={demoStepIdx === 0}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1 text-xs font-extrabold text-[var(--ink)] hover:bg-slate-100 disabled:opacity-40"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Prev Step
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAutoPlaying(false);
                      if (demoStepIdx < demoSteps.length - 1) {
                        const next = Math.min(demoSteps.length - 1, demoStepIdx + 1);
                        setDemoStepIdx(next);
                        playSound(next === demoSteps.length - 1 ? 'complete' : 'step');
                      }
                    }}
                    disabled={demoStepIdx >= demoSteps.length - 1}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-amber-700 px-3 py-1 text-xs font-extrabold text-white hover:bg-amber-800 disabled:opacity-40"
                  >
                    Next Step
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-pressed={isAutoPlaying}
                    onClick={() => {
                      playSound('click');
                      if (demoStepIdx >= demoSteps.length - 1) setDemoStepIdx(0);
                      setIsAutoPlaying((v) => !v);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-teal-700 px-3 py-1 text-xs font-extrabold text-white hover:bg-teal-800"
                  >
                    {isAutoPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    {isAutoPlaying ? 'Pause' : 'Auto-Play'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setIsAutoPlaying(false);
                      setDemoStepIdx(0);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-2.5 py-1 text-xs font-bold text-[var(--ink-muted)] hover:bg-slate-100"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white p-1">
                    {(['slow', 'normal', 'fast'] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        aria-pressed={speed === s}
                        onClick={() => setSpeed(s)}
                        className={`min-h-[44px] rounded-lg px-2.5 py-1 text-[11px] font-bold capitalize transition ${
                          speed === s
                            ? 'bg-indigo-100 text-indigo-900'
                            : 'text-[var(--ink-soft)] hover:bg-slate-100'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                  <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-white px-2.5 py-1 text-xs font-extrabold text-[var(--ink)]">
                    Step {demoStepIdx + 1} / {demoSteps.length}
                  </span>
                  <span className="hidden text-[11px] font-semibold text-[var(--ink-soft)] md:inline">
                    Keys: ← →
                  </span>
                </div>
              </div>
            </div>

            {/* Demo Visuals */}
            {tab === 'fact-family' && (
              <div className="rounded-2xl border border-[var(--border-warm)] bg-white p-3">
                <FactTriangleSvg
                  factorA={factorA}
                  factorB={factorB}
                  highlightEquationIndices={
                    (currentDemoStep as ReturnType<typeof buildFactFamilyDemoSteps>[number])
                      .highlightEquations
                  }
                  showDivisionEquations={
                    (currentDemoStep as ReturnType<typeof buildFactFamilyDemoSteps>[number])
                      .showDivision
                  }
                />
              </div>
            )}

            {tab === 'share-group' && (
              <ShareGroupVisual
                product={product}
                divisor={shareGroupDivisor}
                kind={divKind}
                themeId={themeId}
                showQuotient={
                  (currentDemoStep as ReturnType<typeof buildShareGroupDemoSteps>[number])
                    .showQuotient
                }
                revealedItems={
                  (currentDemoStep as ReturnType<typeof buildShareGroupDemoSteps>[number])
                    .revealedItems
                }
                revealedContainers={
                  (currentDemoStep as ReturnType<typeof buildShareGroupDemoSteps>[number])
                    .revealedContainers
                }
                showArrayPreview={
                  (currentDemoStep as ReturnType<typeof buildShareGroupDemoSteps>[number]).showArray
                }
              />
            )}

            {tab === 'unknown-factor' && (
              <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
                <div className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-white p-3">
                  <FactTriangleSvg
                    factorA={factorA}
                    factorB={factorB}
                    unknownCorner={triangleUnknownCorner}
                    revealed={
                      (currentDemoStep as ReturnType<typeof buildUnknownFactorDemoSteps>[number])
                        .revealed
                    }
                    showEquations={false}
                  />
                </div>
                <div className="min-w-0 space-y-3">
                  <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-3">
                    <div className="text-xs font-black uppercase tracking-wide text-indigo-900">
                      Multiplication Bridge
                    </div>
                    <div className="tabular-nums mt-1 text-lg font-black text-indigo-950">
                      {(currentDemoStep as ReturnType<typeof buildUnknownFactorDemoSteps>[number])
                        .revealed
                        ? `${unknownProblem.completedMultiplication} ↔ ${unknownProblem.completedDivision}`
                        : (currentDemoStep as ReturnType<typeof buildUnknownFactorDemoSteps>[number])
                              .showMultiplicationBridge
                          ? `${unknownProblem.divisionEquation}  →  ${unknownProblem.multiplicationEquation}`
                          : unknownProblem.divisionEquation}
                    </div>
                  </div>
                  {(currentDemoStep as ReturnType<typeof buildUnknownFactorDemoSteps>[number])
                    .skipCountStep > 0 && (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3">
                      <div className="mb-1.5 text-xs font-black uppercase tracking-wide text-amber-900">
                        Skip-Count by {unknownProblem.knownFactor}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {unknownProblem.skipCounts.map((val, idx) => (
                          <span
                            key={val}
                            className="tabular-nums rounded-lg border border-amber-300 bg-white px-2 py-1 text-xs font-black text-amber-950"
                          >
                            {val} ({idx + 1}×)
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* MODE: GUIDED */}
        {mode === 'guided' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/80 p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {([1, 2, 3] as const).map((st) => (
                    <span
                      key={st}
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-black ${
                        guidedDone || guidedStep > st
                          ? 'border-emerald-400 bg-emerald-100 text-emerald-900'
                          : guidedStep === st
                            ? 'border-amber-500 bg-amber-100 text-amber-950'
                            : 'border-slate-200 bg-white text-[var(--ink-soft)]'
                      }`}
                    >
                      Step {st}
                    </span>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleNextGuidedProblem}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-1 text-xs font-extrabold text-[var(--ink)] hover:bg-amber-50"
                >
                  <Dices className="h-3.5 w-3.5 text-amber-700" />
                  Next Problem
                </button>
              </div>

              <p className="mb-3 text-sm font-extrabold text-[var(--ink)] sm:text-base">
                {guidedPromptText}
              </p>

              {/* Guided choice controls for Step 1 on share-group and unknown-factor */}
              {!guidedDone && tab === 'share-group' && guidedStep === 1 && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleGuidedChoice('share')}
                    className="min-h-[44px] rounded-xl border-2 border-amber-400 bg-white px-3 py-2 text-xs font-extrabold text-amber-950 hover:bg-amber-50 sm:text-sm"
                  >
                    {divisionInterp.divisor} equal {divisionInterp.theme.containerPlural} (Sharing)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGuidedChoice('group')}
                    className="min-h-[44px] rounded-xl border-2 border-slate-400 bg-white px-3 py-2 text-xs font-extrabold text-slate-900 hover:bg-slate-100 sm:text-sm"
                  >
                    {divisionInterp.divisor} {divisionInterp.theme.plural} per{' '}
                    {divisionInterp.theme.containerSingular} (Grouping)
                  </button>
                  <button
                    type="button"
                    onClick={handleShowGuidedStep}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 text-xs font-extrabold text-amber-950 hover:bg-amber-100"
                  >
                    <Lightbulb className="h-3.5 w-3.5" />
                    Show Step
                  </button>
                </div>
              )}

              {!guidedDone && tab === 'unknown-factor' && guidedStep === 1 && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleGuidedChoice('bridge')}
                    className="tabular-nums min-h-[44px] rounded-xl border-2 border-indigo-400 bg-white px-3 py-2 text-xs font-extrabold text-indigo-950 hover:bg-indigo-50 sm:text-sm"
                  >
                    {unknownProblem.multiplicationEquation}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGuidedChoice('trap')}
                    className="tabular-nums min-h-[44px] rounded-xl border-2 border-slate-300 bg-white px-3 py-2 text-xs font-extrabold text-slate-800 hover:bg-slate-100 sm:text-sm"
                  >
                    {unknownProblem.missing === 'product'
                      ? `${factorA} + ${factorB} = ?`
                      : `${product} × ${unknownProblem.knownFactor} = ?`}
                  </button>
                  <button
                    type="button"
                    onClick={handleShowGuidedStep}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 text-xs font-extrabold text-amber-950 hover:bg-amber-100"
                  >
                    <Lightbulb className="h-3.5 w-3.5" />
                    Show Step
                  </button>
                </div>
              )}

              {!guidedDone && guidedNeedsNumericInput && (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={guidedInputRef}
                    type="text"
                    inputMode="numeric"
                    value={guidedInput}
                    onChange={(e) => setGuidedInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleGuidedCheck();
                    }}
                    placeholder="Type answer"
                    aria-label="Guided step answer"
                    className="tabular-nums min-h-[44px] w-32 rounded-xl border-2 border-[var(--border-warm)] bg-white px-3 text-base font-black text-[var(--ink)] focus:border-amber-700"
                  />
                  <button
                    type="button"
                    onClick={handleGuidedCheck}
                    className="min-h-[44px] rounded-xl bg-amber-700 px-4 text-sm font-extrabold text-white shadow-xs hover:bg-amber-800"
                  >
                    Check
                  </button>
                  <button
                    type="button"
                    onClick={handleShowGuidedStep}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 text-xs font-extrabold text-amber-950 hover:bg-amber-100"
                  >
                    <Lightbulb className="h-3.5 w-3.5" />
                    Show Step
                  </button>
                </div>
              )}

              {guidedFeedback && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`mt-2.5 flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold sm:text-sm ${
                    guidedFeedback.kind === 'ok'
                      ? 'role-emerald'
                      : 'role-rose'
                  }`}
                >
                  <span className="flex items-start gap-2">
                    {guidedFeedback.kind === 'ok' && (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                    )}
                    <span>{guidedFeedback.text}</span>
                  </span>
                  <SpeakButton text={guidedFeedback.text} />
                </div>
              )}
            </div>

            {/* Guided visual support */}
            {tab === 'share-group' ? (
              <ShareGroupVisual
                product={product}
                divisor={shareGroupDivisor}
                kind={divKind}
                themeId={themeId}
                showQuotient={guidedDone}
                showArrayPreview={guidedDone}
              />
            ) : (
              <div className="rounded-2xl border border-[var(--border-warm)] bg-white p-3">
                <FactTriangleSvg
                  factorA={factorA}
                  factorB={factorB}
                  unknownCorner={triangleUnknownCorner}
                  revealed={guidedDone}
                  showEquations={tab === 'fact-family' && guidedDone}
                />
              </div>
            )}
          </div>
        )}

        {/* MODE: SPRINT */}
        {mode === 'sprint' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)]/80 p-3">
              <div className="mb-1 text-[11px] font-black uppercase tracking-wide text-amber-900">
                {sprintProblem.variant === 'equal-share'
                  ? 'Equal Sharing Sprint'
                  : sprintProblem.variant === 'equal-group'
                    ? 'Equal Grouping Sprint'
                    : sprintProblem.topic === 'unknown-factor'
                      ? 'Think Multiplication Sprint'
                      : 'Fact Family Sprint'}
              </div>
              <div className="mb-3 text-base font-extrabold text-[var(--ink)] sm:text-lg">
                {sprintProblem.prompt}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!sprintSolved ? (
                  <>
                    <input
                      ref={sprintInputRef}
                      type="text"
                      inputMode="numeric"
                      value={sprintInput}
                      onChange={(e) => setSprintInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSprintCheck();
                      }}
                      placeholder="Answer"
                      aria-label="Sprint answer"
                      className="tabular-nums min-h-[44px] w-32 rounded-xl border-2 border-[var(--border-warm)] bg-white px-3 text-base font-black text-[var(--ink)] focus:border-amber-700"
                    />
                    <button
                      type="button"
                      onClick={handleSprintCheck}
                      className="min-h-[44px] rounded-xl bg-amber-700 px-4 text-sm font-extrabold text-white shadow-xs hover:bg-amber-800"
                    >
                      Check
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNextSprintProblem()}
                      className="min-h-[44px] rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink-muted)] hover:bg-slate-100"
                    >
                      Skip / New
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleNextSprintProblem()}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-700 px-4 text-sm font-extrabold text-white shadow-xs hover:bg-amber-800"
                  >
                    <Dices className="h-4 w-4" />
                    Next Problem
                  </button>
                )}
              </div>

              {sprintFeedback && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`mt-2.5 flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold sm:text-sm ${
                    sprintFeedback.kind === 'ok' ? 'role-emerald' : 'role-rose'
                  }`}
                >
                  <span className="flex items-start gap-2">
                    {sprintFeedback.kind === 'ok' && (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                    )}
                    <span>{sprintFeedback.text}</span>
                  </span>
                  <SpeakButton text={sprintFeedback.text} />
                </div>
              )}
            </div>

            {sprintProblem.variant === 'equal-share' || sprintProblem.variant === 'equal-group' ? (
              <ShareGroupVisual
                product={sprintProblem.product}
                divisor={sprintProblem.divisor}
                kind={sprintProblem.variant === 'equal-share' ? 'share' : 'group'}
                themeId={sprintProblem.theme}
                showQuotient={sprintSolved}
                showArrayPreview={sprintSolved}
              />
            ) : (
              <div className="rounded-2xl border border-[var(--border-warm)] bg-white p-3">
                <FactTriangleSvg
                  factorA={sprintProblem.factorA}
                  factorB={sprintProblem.factorB}
                  unknownCorner={sprintProblem.unknown}
                  revealed={sprintSolved}
                  showEquations={sprintSolved}
                />
              </div>
            )}
          </div>
        )}
      </section>

      {printOverlay}
    </main>
  );
}
