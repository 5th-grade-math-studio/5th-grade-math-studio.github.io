import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import {
  BookOpen,
  Check,
  Download,
  Eye,
  EyeOff,
  Highlighter,
  Link2,
  Printer,
  RefreshCw,
  RotateCcw,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import { SpeakButton } from '../components/SpeakButton.tsx';
import { renderHighlightedScenario } from '../components/StoryContextCard.tsx';
import { ProblemVisual } from '../components/worksheet/WorksheetPrintLayout.tsx';
import { useClassroom } from '../context/ClassroomContext.tsx';
import { GRADE_ACCENTS, GRADE_LIST, formatGradeLabel, formatGradeParam, getCurriculumTotals } from '../data/curriculum.ts';
import { buildHash } from '../hooks/useHashRoute.ts';
import {
  EXIT_TICKET_TOPICS,
  generateExitTicket,
  getDefaultTopicForGrade,
  getExitTicketTopicsForGrade,
  parseExitTicketGrade,
  parseExitTicketSeed,
  parseExitTicketTopic,
  randomSeed,
  type ExitTicketGrade,
  type ExitTicketQuestion,
  type ExitTicketTopic,
} from '../math/exitTicket.ts';
import {
  deriveTopicPdfWorkspace,
  deriveTopicPrintVisual,
} from '../math/printWorkspace.ts';
import {
  getWorksheetUiStrings,
  translateChoiceLabel,
} from '../math/spanishRemixLabels.ts';
import {
  CloudApiError,
  downloadWorksheetPdf,
  formatStoryRemixErrorNotice,
  generateWorksheetStories,
  isCloudServiceEnabled,
  READING_LEVEL_OPTIONS,
  savePdfBlob,
  STORY_LANGUAGE_OPTIONS,
  STORY_THEME_OPTIONS,
  type PdfWorksheetRequest,
  type ReadingLevel,
  type StoryLanguage,
  type StoryTheme,
  type VocabItem,
  type WorksheetStoryItem,
  type WorksheetStoryResultItem,
} from '../services/cloudApi.ts';
import { stopSpeaking, type SpeechLanguage } from '../utils/speech.ts';

interface WordProblemStudioPageProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

type StudioProblemCount = 3 | 4 | 6;

const NUMBER_TOKEN_REGEX = /^[\d,./()-]{1,20}$/;
const REMIX_FALLBACK_NOTICE = 'Story Remix is unavailable right now — showing built-in stories.';
const PDF_FALLBACK_NOTICE = 'PDF download is unavailable right now — use Print instead.';

function parseStudioCount(raw?: string): StudioProblemCount {
  if (raw === '3') return 3;
  if (raw === '6') return 6;
  return 4;
}

function parseTheme(raw?: string): StoryTheme {
  const match = STORY_THEME_OPTIONS.find((opt) => opt.id === raw);
  return match ? match.id : 'space';
}

function parseReadingLevel(raw?: string): ReadingLevel {
  const match = READING_LEVEL_OPTIONS.find((opt) => opt.id === raw);
  return match ? match.id : 'standard';
}

function parseLanguage(raw?: string): StoryLanguage {
  return raw === 'es' ? 'es' : 'en';
}

export function buildStudentWordProblemUrl(
  baseHref: string,
  opts: {
    grade: ExitTicketGrade;
    topic: ExitTicketTopic;
    count: StudioProblemCount;
    seed: number;
    theme: StoryTheme;
    level: ReadingLevel;
    lang: StoryLanguage;
  }
): string {
  const base = baseHref.split('#')[0];
  const hash = buildHash('/word-problems', {
    grade: formatGradeParam(opts.grade),
    u: opts.topic,
    n: String(opts.count),
    s: String(opts.seed),
    theme: opts.theme,
    level: opts.level,
    lang: opts.lang === 'es' ? 'es' : undefined,
    student: '1',
  });
  return `${base}${hash}`;
}

export function extractRequiredNumbers(text: string): string[] {
  const matches = text.match(/\d+\/\d+|\d+(?:,\d{3})*(?:\.(?:\d+|[a-zA-Z]+))?/g) ?? [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of matches) {
    const token = raw.trim();
    if (!token || !NUMBER_TOKEN_REGEX.test(token) || seen.has(token)) continue;
    seen.add(token);
    out.push(token);
  }
  return out;
}

interface ResolvedStudioProblem {
  question: ExitTicketQuestion;
  activePrompt: string;
  cluePhrases: string[];
  clueReason: string;
  isRemixed: boolean;
}

function inferTopicForQuestion(topic: ExitTicketTopic | undefined, standard: string): ExitTicketTopic {
  if (topic) return topic;
  if (standard.startsWith('K.')) return 'gk-mixed';
  if (standard.startsWith('1.')) return 'g1-mixed';
  if (standard.startsWith('2.')) return 'g2-mixed';
  if (standard.startsWith('3.')) return 'g3-mixed';
  if (standard.startsWith('4.')) return 'g4-mixed';
  return 'mixed';
}

export function WordProblemPrintSheet({
  topic,
  title,
  subtitle,
  keySubtitle,
  problems,
  vocab,
  showKey,
  theme,
  language = 'en',
}: {
  topic?: ExitTicketTopic;
  title: string;
  subtitle: string;
  keySubtitle?: string;
  problems: ResolvedStudioProblem[];
  vocab: VocabItem[];
  showKey: boolean;
  theme?: StoryTheme;
  language?: StoryLanguage;
}) {
  const isCompactGrid = problems.length >= 4;
  const ui = getWorksheetUiStrings(language);
  return (
    <div id="print-worksheet-root" className={`print-only mx-auto bg-white text-slate-900 ${isCompactGrid ? 'p-4' : 'p-6'}`}>
      {/* Page 1: Student Word Problem Sheet */}
      <div>
        <div className={`flex items-end justify-between border-b-2 border-slate-900 ${isCompactGrid ? 'pb-2' : 'pb-2.5'}`}>
          <div>
            <h1 className={isCompactGrid ? 'text-lg font-black' : 'text-xl font-black'}>{title}</h1>
            <p className={isCompactGrid ? 'text-[11px] font-semibold text-slate-700' : 'text-xs font-semibold text-slate-700'}>{subtitle}</p>
          </div>
          <div className={isCompactGrid ? 'text-right text-[11px] font-bold' : 'text-right text-xs font-bold'}>
            <div>{ui.nameLabel} _______________________</div>
            <div className="mt-1">{ui.dateLabel} _______________________</div>
          </div>
        </div>

        {vocab.length > 0 && (
          <div className={`rounded-xl border border-slate-300 bg-slate-50 ${isCompactGrid ? 'mt-2 px-2.5 py-1.5 text-[10px] leading-tight' : 'mt-3 p-2.5 text-xs'}`}>
            <div className="font-black uppercase tracking-wide text-slate-800">{ui.mathWordsLabel}</div>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5">
              {vocab.map((v) => (
                <span key={v.term}>
                  <strong>{v.term}:</strong> {v.definition}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className={isCompactGrid ? 'mt-3 grid grid-cols-2 gap-2.5' : 'mt-4 space-y-3'}>
          {problems.map((item, idx) => {
            const effectiveTopic = inferTopicForQuestion(topic, item.question.standard);
            const itemLang: StoryLanguage = item.isRemixed && language === 'es' ? 'es' : 'en';
            const itemUi = getWorksheetUiStrings(itemLang);
            const visual = deriveTopicPrintVisual(
              effectiveTopic,
              item.question.prompt,
              item.question.standard,
              {
                activePrompt: item.activePrompt,
                theme: item.isRemixed ? theme : undefined,
                language: itemLang,
              }
            );
            return (
              <div
                key={item.question.id}
                className={`print-card rounded-xl border-2 border-slate-400 ${isCompactGrid ? 'p-2' : 'p-3'}`}
              >
                <div className={`flex items-center justify-between font-extrabold text-slate-600 ${isCompactGrid ? 'text-[10px]' : 'text-[11px]'}`}>
                  <span>
                    #{idx + 1} · {item.question.unitLabel}
                  </span>
                  <span className="font-mono">{item.question.standard}</span>
                </div>
                <p className={`mt-1 font-bold text-slate-900 ${isCompactGrid ? 'text-xs leading-snug' : 'text-sm'}`}>{item.activePrompt}</p>
                {item.question.choices && (
                  <div className={`flex flex-wrap font-bold ${isCompactGrid ? 'mt-1.5 gap-2 text-[10px]' : 'mt-2 gap-3 text-xs'}`}>
                    {item.question.choices.map((c) => (
                      <span key={c} className={`rounded border border-slate-400 ${isCompactGrid ? 'px-1.5 py-0.5' : 'px-2 py-0.5'}`}>
                        ☐ {translateChoiceLabel(c, itemLang)}
                      </span>
                    ))}
                  </div>
                )}
                {visual ? (
                  <div className={isCompactGrid ? 'mt-1.5 space-y-1' : 'mt-2 space-y-1.5'}>
                    <div className="compact-print-visual">
                      <ProblemVisual visual={visual} language={itemLang} />
                    </div>
                    <div className={`text-right font-bold text-slate-600 ${isCompactGrid ? 'text-[10px]' : 'text-xs'}`}>
                      {isCompactGrid ? `${itemUi.answerLabel} ________` : `${itemUi.workSpaceAnswerLabel} ______________________`}
                    </div>
                  </div>
                ) : (
                  <div className={`flex items-end justify-end rounded-lg border border-dashed border-slate-300 font-bold text-slate-600 ${isCompactGrid ? 'mt-2 min-h-[42px] p-1.5 text-[10px]' : 'mt-3 min-h-[70px] p-2 text-xs'}`}>
                    {isCompactGrid ? `${itemUi.answerLabel} ________` : `${itemUi.workSpaceAnswerLabel} ______________________`}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Page 2: Teacher Answer Key */}
      {showKey && (
        <div className="print-page-break">
          <div className={`border-b-2 border-slate-900 ${isCompactGrid ? 'pb-2' : 'pb-2.5'}`}>
            <h1 className={isCompactGrid ? 'text-lg font-black' : 'text-xl font-black'}>{ui.teacherKeyTitle} — {title}</h1>
            <p className={isCompactGrid ? 'text-[11px] font-semibold text-slate-600' : 'text-xs font-semibold text-slate-600'}>{keySubtitle ?? subtitle}</p>
          </div>

          <div className={isCompactGrid ? 'mt-3 grid grid-cols-2 gap-2' : 'mt-4 space-y-2.5'}>
            {problems.map((item, idx) => {
              const itemLang: StoryLanguage = item.isRemixed && language === 'es' ? 'es' : 'en';
              const itemUi = getWorksheetUiStrings(itemLang);
              const expectedText =
                item.question.inputKind === 'choice'
                  ? translateChoiceLabel(item.question.expectedDisplay, itemLang)
                  : item.question.expectedDisplay;
              return (
                <div
                  key={item.question.id}
                  className={`print-card rounded-xl border border-slate-300 ${isCompactGrid ? 'p-2 text-[11px] leading-snug' : 'p-3 text-xs'}`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="font-extrabold">
                      #{idx + 1} · {item.question.unitLabel} ({item.question.standard})
                    </span>
                    <span className={`shrink-0 rounded border border-emerald-500 bg-emerald-50 font-mono font-black text-emerald-950 ${isCompactGrid ? 'px-1.5 py-0.5 text-xs' : 'px-2 py-0.5 text-sm'}`}>
                      {expectedText}
                    </span>
                  </div>
                  <p className="mt-1 font-medium text-slate-700">{item.activePrompt}</p>
                  <p className="mt-1 text-slate-600">
                    <strong>{itemUi.strategyLabel}</strong> {item.clueReason}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function WordProblemStudioPage({ params, updateParams }: WordProblemStudioPageProps) {
  const { playSound, setActiveSpeechText } = useClassroom();

  const grade: ExitTicketGrade = parseExitTicketGrade(params.grade, params.u);
  const topic: ExitTicketTopic = parseExitTicketTopic(params.u, grade);
  const count: StudioProblemCount = parseStudioCount(params.n);
  const seed: number = parseExitTicketSeed(params.s);
  const theme: StoryTheme = parseTheme(params.theme);
  const readingLevel: ReadingLevel = parseReadingLevel(params.level);
  const language: StoryLanguage = parseLanguage(params.lang);

  const cloudEnabled = isCloudServiceEnabled();
  const gradeRangeLabel = getCurriculumTotals(GRADE_LIST).gradeRangeLabel;

  const [highlightClues, setHighlightClues] = useState(false);
  const [remixedById, setRemixedById] = useState<Record<string, WorksheetStoryResultItem>>({});
  const [remixedMeta, setRemixedMeta] = useState<{
    theme: StoryTheme;
    readingLevel: ReadingLevel;
    language: StoryLanguage;
  } | null>(null);
  const [vocab, setVocab] = useState<VocabItem[]>([]);
  const [variationSeed, setVariationSeed] = useState(1);
  const [remixLoading, setRemixLoading] = useState(false);
  const [remixNotice, setRemixNotice] = useState<string | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);
  const [printing, setPrinting] = useState(false);
  const [showScreenKey, setShowScreenKey] = useState(false);
  const [includePdfKey, setIncludePdfKey] = useState(true);
  const [copiedStudentLink, setCopiedStudentLink] = useState(false);
  const [studentLinkLocked, setStudentLinkLocked] = useState(params.student === '1');

  const isStudentView = studentLinkLocked || params.student === '1';
  const effectiveShowScreenKey = !isStudentView && showScreenKey;
  const effectiveIncludePdfKey = !isStudentView && includePdfKey;

  const remixAbortRef = useRef<AbortController | null>(null);
  const pdfAbortRef = useRef<AbortController | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const gradeTopics = useMemo(() => getExitTicketTopicsForGrade(grade), [grade]);
  const questions = useMemo(() => generateExitTicket(topic, count, seed), [topic, count, seed]);
  const topicMeta = EXIT_TICKET_TOPICS.find((t) => t.id === topic) ?? gradeTopics[0] ?? EXIT_TICKET_TOPICS[0];

  const themeLabel = STORY_THEME_OPTIONS.find((t) => t.id === theme)?.label ?? 'Space';
  const readingLevelLabel = READING_LEVEL_OPTIONS.find((l) => l.id === readingLevel)?.label ?? 'Standard';
  const activeRemixedThemeLabel =
    STORY_THEME_OPTIONS.find((t) => t.id === (remixedMeta?.theme ?? theme))?.label ?? themeLabel;
  const activeRemixedLevelLabel =
    READING_LEVEL_OPTIONS.find((l) => l.id === (remixedMeta?.readingLevel ?? readingLevel))?.label ??
    readingLevelLabel;

  // Abort in-flight remix/PDF requests and reset remixed stories when math parameters change
  useEffect(() => {
    remixAbortRef.current?.abort();
    remixAbortRef.current = null;
    pdfAbortRef.current?.abort();
    pdfAbortRef.current = null;
    setRemixedById({});
    setRemixedMeta(null);
    setVocab([]);
    setRemixLoading(false);
    setRemixNotice(null);
    setPdfLoading(false);
    setPdfNotice(null);
  }, [grade, topic, count, seed]);

  // Abort in-flight requests if theme, reading level, or language changes
  useEffect(() => {
    remixAbortRef.current?.abort();
    remixAbortRef.current = null;
    pdfAbortRef.current?.abort();
    pdfAbortRef.current = null;
    setRemixLoading(false);
    setPdfLoading(false);
  }, [theme, readingLevel, language]);

  useEffect(() => {
    return () => {
      remixAbortRef.current?.abort();
      remixAbortRef.current = null;
      pdfAbortRef.current?.abort();
      pdfAbortRef.current = null;
      if (copyTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
      setActiveSpeechText(null);
      stopSpeaking();
    };
  }, [setActiveSpeechText]);

  const resolvedProblems: ResolvedStudioProblem[] = useMemo(() => {
    return questions.map((q) => {
      const remixed = remixedById[q.id];
      if (remixed && !remixed.usedFallback) {
        return {
          question: q,
          activePrompt: remixed.scenario,
          cluePhrases: remixed.cluePhrases.length > 0 ? remixed.cluePhrases : extractRequiredNumbers(remixed.scenario),
          clueReason: remixed.clueReason || q.hint,
          isRemixed: true,
        };
      }
      return {
        question: q,
        activePrompt: q.prompt,
        cluePhrases: extractRequiredNumbers(q.prompt),
        clueReason: q.hint,
        isRemixed: false,
      };
    });
  }, [questions, remixedById]);

  const hasRemixed = Object.keys(remixedById).length > 0;
  const sheetLanguage: StoryLanguage =
    hasRemixed && remixedMeta?.language === 'es' ? 'es' : 'en';
  const sheetUi = getWorksheetUiStrings(sheetLanguage);
  const activeSheetTheme = remixedMeta?.theme ?? theme;
  const activeSheetLevel = remixedMeta?.readingLevel ?? readingLevel;
  const sheetTitle = (
    sheetLanguage === 'es'
      ? `${sheetUi.gradeLabel(grade)} ${sheetUi.wordProblemsHeading} — ${topicMeta.shortLabel}`
      : `${formatGradeLabel(grade)} Word Problems — ${topicMeta.shortLabel}`
  ).slice(0, 120);
  const sheetSubtitle = (
    sheetLanguage === 'es'
      ? `${sheetUi.gradeLabel(grade)} · ${topicMeta.label} · ${topicMeta.standards}`
      : `${formatGradeLabel(grade)} · ${topicMeta.label} · ${topicMeta.standards}`
  ).slice(0, 160);
  const sheetPrintSubtitle = (
    sheetLanguage === 'es'
      ? `${sheetUi.gradeLabel(grade)} · ${topicMeta.label} (${topicMeta.standards})`
      : `${formatGradeLabel(grade)} · ${topicMeta.label} (${topicMeta.standards})`
  ).slice(0, 160);
  const sheetKeySubtitle = (
    sheetLanguage === 'es'
      ? `${sheetUi.gradeLabel(grade)} · ${topicMeta.label} · ${topicMeta.standards} · ${sheetUi.setPrefix}${seed}`
      : `${formatGradeLabel(grade)} · ${topicMeta.label} · ${topicMeta.standards} · Set #${seed}`
  ).slice(0, 160);

  useEffect(() => {
    const activeLang: SpeechLanguage = hasRemixed && remixedMeta?.language === 'es' ? 'es' : 'en';
    if (activeLang === 'es') {
      const spanishSummary = resolvedProblems
        .map((item, idx) => `Problema ${idx + 1}: ${item.activePrompt}`)
        .join(' ');
      setActiveSpeechText(spanishSummary, 'es');
      return;
    }
    const summary = resolvedProblems
      .map((item, idx) => `Problem ${idx + 1}: ${item.activePrompt}`)
      .join(' ');
    setActiveSpeechText(
      `${formatGradeLabel(grade)} ${topicMeta.label}, ${themeLabel} theme. ${summary}`,
      'en'
    );
  }, [grade, topicMeta.label, themeLabel, resolvedProblems, hasRemixed, remixedMeta, setActiveSpeechText]);

  useEffect(() => {
    if (params.student === '1') {
      setStudentLinkLocked(true);
      setShowScreenKey(false);
      setPrinting(false);
    }
  }, [params.student]);

  const syncParams = useCallback(
    (patch: {
      grade?: ExitTicketGrade;
      topic?: ExitTicketTopic;
      count?: StudioProblemCount;
      seed?: number;
      theme?: StoryTheme;
      level?: ReadingLevel;
      lang?: StoryLanguage;
    }) => {
      if (isStudentView) return;
      const nextGrade = patch.grade ?? grade;
      const nextTopic = patch.topic ?? topic;
      const nextCount = patch.count ?? count;
      const nextSeed = patch.seed ?? seed;
      const nextTheme = patch.theme ?? theme;
      const nextLevel = patch.level ?? readingLevel;
      const nextLang = patch.lang ?? language;

      updateParams({
        grade: formatGradeParam(nextGrade),
        u: nextTopic,
        n: String(nextCount),
        s: String(nextSeed),
        theme: nextTheme,
        level: nextLevel,
        lang: nextLang === 'es' ? 'es' : undefined,
        key: undefined,
      });
    },
    [isStudentView, grade, topic, count, seed, theme, readingLevel, language, updateParams]
  );

  const handleSelectGrade = (nextGrade: ExitTicketGrade) => {
    if (isStudentView) return;
    playSound('click');
    const nextTopic = getDefaultTopicForGrade(nextGrade);
    syncParams({ grade: nextGrade, topic: nextTopic });
  };

  const handleShuffle = () => {
    if (isStudentView) return;
    playSound('click');
    syncParams({ seed: randomSeed() });
  };

  const handleGenerateStories = async () => {
    if (isStudentView || !cloudEnabled || remixLoading) return;

    playSound('click');
    const eligibleItems: WorksheetStoryItem[] = [];
    for (const q of questions) {
      const nums = extractRequiredNumbers(q.prompt);
      if (nums.length > 8) {
        continue;
      }
      eligibleItems.push({
        id: q.id,
        unitLabel: q.unitLabel.slice(0, 60),
        standard: q.standard.slice(0, 40),
        basePrompt: q.prompt.slice(0, 400),
        requiredNumbers: nums,
        expectedDisplay: q.expectedDisplay.slice(0, 60),
        hint: q.hint.slice(0, 300),
      });
    }

    if (eligibleItems.length === 0) {
      setRemixedById({});
      setRemixedMeta(null);
      setVocab([]);
      setRemixNotice(REMIX_FALLBACK_NOTICE);
      return;
    }

    remixAbortRef.current?.abort();
    const controller = new AbortController();
    remixAbortRef.current = controller;

    const requestedTheme = theme;
    const requestedLevel = readingLevel;
    const requestedLanguage = language;
    const nextSeed = (variationSeed % 999) + 1;
    setVariationSeed(nextSeed);
    setRemixLoading(true);
    setRemixNotice(null);

    try {
      const result = await generateWorksheetStories(
        {
          grade,
          topicLabel: topicMeta.label.slice(0, 80),
          theme: requestedTheme,
          readingLevel: requestedLevel,
          language: requestedLanguage,
          variationSeed: nextSeed,
          items: eligibleItems,
        },
        { signal: controller.signal }
      );

      if (controller.signal.aborted) return;

      const nextMap: Record<string, WorksheetStoryResultItem> = {};
      for (const item of result.items) {
        if (!item.usedFallback) {
          nextMap[item.id] = item;
        }
      }

      if (Object.keys(nextMap).length === 0) {
        setRemixedById({});
        setRemixedMeta(null);
        setVocab([]);
        setRemixNotice(REMIX_FALLBACK_NOTICE);
      } else {
        setRemixedById(nextMap);
        setRemixedMeta({
          theme: requestedTheme,
          readingLevel: requestedLevel,
          language: requestedLanguage,
        });
        setVocab((result.vocab ?? []).slice(0, 6));
        setRemixNotice(
          result.usedFallbackCount > 0 || eligibleItems.length < questions.length
            ? 'Some problems kept built-in wording to preserve exact math values.'
            : null
        );
      }
    } catch (err) {
      if (err instanceof CloudApiError && err.code === 'ABORTED') {
        return;
      }
      if (controller.signal.aborted) return;
      const isRetryableTransient =
        err instanceof CloudApiError && (err.code === 'RATE_LIMITED' || err.code === 'TIMEOUT');
      if (!isRetryableTransient) {
        setRemixedById({});
        setRemixedMeta(null);
        setVocab([]);
      }
      setRemixNotice(formatStoryRemixErrorNotice(err, true));
    } finally {
      if (remixAbortRef.current === controller) {
        setRemixLoading(false);
        remixAbortRef.current = null;
      }
    }
  };

  const handleResetStories = () => {
    if (isStudentView) return;
    playSound('click');
    remixAbortRef.current?.abort();
    remixAbortRef.current = null;
    setRemixedById({});
    setRemixedMeta(null);
    setVocab([]);
    setRemixLoading(false);
    setRemixNotice(null);
  };

  const handleCopyStudentLink = async () => {
    if (isStudentView) return;
    playSound('click');
    const baseHref = typeof window !== 'undefined' ? window.location.href : '/';
    const url = buildStudentWordProblemUrl(baseHref, {
      grade,
      topic,
      count,
      seed,
      theme,
      level: readingLevel,
      lang: language,
    });
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else if (typeof document !== 'undefined') {
        const el = document.createElement('input');
        el.value = url;
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      setCopiedStudentLink(true);
      if (typeof window !== 'undefined') {
        if (copyTimerRef.current !== null) {
          window.clearTimeout(copyTimerRef.current);
        }
        copyTimerRef.current = window.setTimeout(() => {
          setCopiedStudentLink(false);
          copyTimerRef.current = null;
        }, 1800);
      }
    } catch {
      setCopiedStudentLink(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (isStudentView || !cloudEnabled || pdfLoading) return;

    playSound('click');
    pdfAbortRef.current?.abort();
    const controller = new AbortController();
    pdfAbortRef.current = controller;

    setPdfLoading(true);
    setPdfNotice(null);

    const payload: PdfWorksheetRequest = {
      title: sheetTitle,
      subtitle: sheetSubtitle,
      answerKeySubtitle: sheetKeySubtitle,
      directions: sheetUi.defaultDirections.slice(0, 400),
      grade,
      themeLabel: (hasRemixed
        ? sheetLanguage === 'es'
          ? sheetUi.themeLabels[activeSheetTheme]
          : activeRemixedThemeLabel
        : sheetUi.builtInClassroomTheme
      ).slice(0, 40),
      readingLevelLabel: (hasRemixed
        ? sheetLanguage === 'es'
          ? sheetUi.readingLevelLabels[activeSheetLevel]
          : activeRemixedLevelLabel
        : sheetUi.readingLevelLabels.standard
      ).slice(0, 40),
      language: sheetLanguage,
      includeAnswerKey: effectiveIncludePdfKey,
      vocab: vocab.slice(0, 6),
      problems: resolvedProblems.slice(0, 8).map((item) => {
        const activeLang: StoryLanguage =
          item.isRemixed && remixedMeta?.language === 'es' ? 'es' : 'en';
        const workspace = deriveTopicPdfWorkspace(
          topic,
          item.question.prompt,
          item.question.standard,
          {
            activePrompt: item.activePrompt,
            theme: item.isRemixed ? remixedMeta?.theme : undefined,
            language: activeLang,
          }
        );
        const expectedDisplay = (
          item.question.inputKind === 'choice'
            ? translateChoiceLabel(item.question.expectedDisplay, activeLang)
            : item.question.expectedDisplay
        ).slice(0, 80);
        return {
          id: item.question.id,
          unitLabel: item.question.unitLabel.slice(0, 60),
          standard: item.question.standard.slice(0, 40),
          prompt: item.activePrompt.slice(0, 600),
          choices: item.question.choices
            ?.slice(0, 6)
            .map((c) => translateChoiceLabel(c, activeLang).slice(0, 60)),
          expectedDisplay,
          hint: item.question.hint.slice(0, 400),
          clueReason: item.isRemixed ? item.clueReason.slice(0, 400) : undefined,
          workStyle: 'box',
          ...(workspace ? { workspace } : {}),
        };
      }),
    };

    try {
      const { blob, filename } = await downloadWorksheetPdf(payload, { signal: controller.signal });
      if (controller.signal.aborted) return;
      savePdfBlob(blob, filename);
    } catch (err) {
      if (err instanceof CloudApiError && err.code === 'ABORTED') {
        return;
      }
      if (controller.signal.aborted) return;
      setPdfNotice(PDF_FALLBACK_NOTICE);
    } finally {
      if (pdfAbortRef.current === controller) {
        setPdfLoading(false);
        pdfAbortRef.current = null;
      }
    }
  };

  const handlePrint = () => {
    if (isStudentView) return;
    playSound('click');
    flushSync(() => setPrinting(true));
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
    window.setTimeout(() => setPrinting(false), 300);
  };

  return (
    <main className="mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6 xl:max-w-[78rem] 2xl:max-w-[84rem]">
      <section className="studio-card space-y-4 rounded-3xl p-4 sm:p-6">
        {/* Header & Print / PDF Actions */}
        <div className="flex flex-col gap-3 @min-[640px]:flex-row @min-[640px]:items-start @min-[640px]:justify-between">
          <div>
            {isStudentView ? (
              <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-950">
                <BookOpen className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                <span>
                  Student View · {formatGradeLabel(grade)} · {topicMeta.shortLabel} · {themeLabel} Theme
                </span>
              </div>
            ) : (
              <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-extrabold text-indigo-900">
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                Themed {gradeRangeLabel} Word Problems &amp; Printable PDFs
              </div>
            )}
            <h1 className="text-xl font-black text-[var(--ink)] sm:text-2xl">
              {isStudentView ? `${formatGradeLabel(grade)} Word Problems — ${topicMeta.shortLabel}` : 'Word Problem & PDF Studio'}
            </h1>
            <p className="mt-1 text-xs font-medium text-[var(--ink-muted)] sm:text-sm">
              {isStudentView
                ? 'Read each problem carefully, listen with Read Aloud, highlight math clues, and use the Scratch Pad to show your thinking.'
                : `Generate exact ${gradeRangeLabel} math problem sets, customize classroom story themes and reading levels, and print or download clean worksheets with optional Teacher Answer Keys.`}
            </p>
          </div>

          {isStudentView ? (
            <div className="no-print flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={highlightClues}
                onClick={() => {
                  playSound('click');
                  setHighlightClues((v) => !v);
                }}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-extrabold transition ${
                  highlightClues
                    ? 'border-amber-400 bg-amber-100 text-amber-950'
                    : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-amber-50'
                }`}
              >
                <Highlighter className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
                <span>Highlight Math Clues</span>
              </button>
            </div>
          ) : (
            <div className="no-print flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="PDF and print answer key option"
                className="inline-flex flex-wrap gap-0.5 rounded-xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-0.5 text-xs font-extrabold"
              >
                <button
                  type="button"
                  aria-pressed={includePdfKey}
                  onClick={() => {
                    playSound('click');
                    setIncludePdfKey(true);
                  }}
                  className={`min-h-[44px] rounded-lg px-3 py-1 transition ${
                    includePdfKey
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'text-[var(--ink-muted)] hover:bg-white'
                  }`}
                >
                  Include Teacher Answer Key (Page 2)
                </button>
                <button
                  type="button"
                  aria-pressed={!includePdfKey}
                  onClick={() => {
                    playSound('click');
                    setIncludePdfKey(false);
                  }}
                  className={`min-h-[44px] rounded-lg px-3 py-1 transition ${
                    !includePdfKey
                      ? 'bg-slate-800 text-white shadow-xs'
                      : 'text-[var(--ink-muted)] hover:bg-white'
                  }`}
                >
                  Student Copy Only (No Key)
                </button>
              </div>
              {cloudEnabled && (
                <button
                  type="button"
                  disabled={pdfLoading}
                  onClick={() => void handleDownloadPdf()}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Download className={`h-4 w-4 ${pdfLoading ? 'animate-pulse' : ''}`} aria-hidden="true" />
                  <span>{pdfLoading ? 'Creating PDF...' : 'Download PDF'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-3.5 py-2 text-xs font-extrabold text-[var(--ink)] shadow-xs transition hover:border-teal-600/50 hover:bg-teal-50/70"
              >
                <Printer className="h-4 w-4 text-teal-700" aria-hidden="true" />
                <span>Print</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCopyStudentLink()}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                  copiedStudentLink
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'border-[1.5px] border-teal-700 bg-teal-50 text-teal-950 hover:bg-teal-100'
                }`}
              >
                {copiedStudentLink ? (
                  <Check className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Link2 className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{copiedStudentLink ? 'Student Link Copied!' : 'Copy Student Link'}</span>
              </button>
            </div>
          )}
        </div>

        {!isStudentView && pdfNotice && (
          <div
            role="status"
            className="no-print rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-950"
          >
            {pdfNotice}
          </div>
        )}

        {/* Configuration Panel */}
        {!isStudentView && (
        <div className="no-print space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3.5 sm:p-4">
          {/* Grade Selector */}
          <div>
            <div className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
              1. Grade
            </div>
            <div
              role="tablist"
              aria-label="Word problem grade"
              className="inline-flex flex-wrap gap-1 rounded-xl border border-[var(--border-warm)] bg-white p-1"
            >
              {GRADE_LIST.filter(
                (item): item is typeof item & { grade: ExitTicketGrade } =>
                  item.grade === 0 || item.grade === 1 || item.grade === 2 || item.grade === 3 || item.grade === 4 || item.grade === 5
              ).map((item) => (
                <button
                  key={item.grade}
                  type="button"
                  role="tab"
                  aria-selected={grade === item.grade}
                  aria-label={item.label}
                  title={item.label}
                  onClick={() => handleSelectGrade(item.grade)}
                  className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg px-3 py-1 text-xs font-extrabold transition ${
                    grade === item.grade
                      ? `${GRADE_ACCENTS[item.grade].badgeCls} shadow-xs`
                      : 'text-[var(--ink-muted)] hover:bg-slate-100'
                  }`}
                >
                  <span className="@min-[640px]:hidden">{item.shortLabel}</span>
                  <span className="hidden @min-[640px]:inline">{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Topic Selector */}
          <div>
            <div className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
              2. Topic
            </div>
            <div className="flex flex-wrap gap-1.5">
              {gradeTopics.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={topic === item.id}
                  onClick={() => {
                    playSound('click');
                    syncParams({ topic: item.id });
                  }}
                  className={`min-h-[44px] rounded-xl border px-2.5 py-1 text-xs font-extrabold transition ${
                    topic === item.id
                      ? 'border-teal-700 bg-teal-700 text-white shadow-xs'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-teal-50'
                  }`}
                >
                  <span className="@min-[640px]:hidden">{item.shortLabel}</span>
                  <span className="hidden @min-[640px]:inline">{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Count + Seed + Shuffle */}
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="mb-1 text-[11px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                3. Problem Count
              </div>
              <div className="inline-flex flex-wrap gap-0.5 rounded-xl border border-[var(--border-warm)] bg-white p-0.5 text-xs font-bold">
                {([3, 4, 6] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={count === n}
                    onClick={() => {
                      playSound('click');
                      syncParams({ count: n });
                    }}
                    className={`min-h-[44px] rounded-lg px-2.5 py-1 sm:px-3.5 ${
                      count === n ? 'bg-slate-800 text-white' : 'text-[var(--ink-soft)]'
                    }`}
                  >
                    {n} Problems
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="tabular-nums rounded-lg border border-[var(--border-warm)] bg-white px-2.5 py-1.5 font-mono text-[11px] font-bold text-[var(--ink-soft)]">
                Set #{seed}
              </span>
              <button
                type="button"
                onClick={handleShuffle}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink)] hover:bg-slate-50"
              >
                <Shuffle className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                <span>Shuffle Problems</span>
              </button>
            </div>
          </div>

          {/* Theme + Reading Level */}
          <div className="grid gap-3 border-t border-[var(--border-warm)] pt-3 @min-[768px]:grid-cols-2">
            <div>
              <div className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                Theme
              </div>
              <div className="flex flex-wrap gap-1.5">
                {STORY_THEME_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={theme === opt.id}
                    onClick={() => {
                      playSound('click');
                      syncParams({ theme: opt.id });
                    }}
                    className={`min-h-[44px] rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                      theme === opt.id
                        ? 'border-teal-700 bg-teal-700 text-white shadow-2xs'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-teal-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                Reading Level
              </div>
              <div className="flex flex-wrap gap-1.5">
                {READING_LEVEL_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={readingLevel === opt.id}
                    onClick={() => {
                      playSound('click');
                      syncParams({ level: opt.id });
                    }}
                    className={`min-h-[44px] rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                      readingLevel === opt.id
                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-2xs'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-indigo-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="@min-[768px]:col-span-2">
              <div className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                Story Language
              </div>
              <div className="flex flex-wrap gap-1.5">
                {STORY_LANGUAGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={language === opt.id}
                    onClick={() => {
                      playSound('click');
                      syncParams({ lang: opt.id });
                    }}
                    className={`min-h-[44px] rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                      language === opt.id
                        ? 'border-slate-800 bg-slate-800 text-white shadow-2xs'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Story Remix + View Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-warm)] pt-3">
            <div className="flex flex-wrap items-center gap-2">
              {cloudEnabled && (
                <button
                  type="button"
                  disabled={remixLoading}
                  onClick={() => void handleGenerateStories()}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {remixLoading ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {remixLoading
                      ? 'Generating Stories...'
                      : hasRemixed
                        ? 'Remix Stories'
                        : 'Generate Fresh Stories'}
                  </span>
                </button>
              )}

              {(hasRemixed || remixNotice) && (
                <button
                  type="button"
                  onClick={handleResetStories}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink-muted)] hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset Stories</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={highlightClues}
                onClick={() => {
                  playSound('click');
                  setHighlightClues((v) => !v);
                }}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-extrabold transition ${
                  highlightClues
                    ? 'border-amber-400 bg-amber-100 text-amber-950'
                    : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-amber-50'
                }`}
              >
                <Highlighter className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
                <span>Highlight Math Clues</span>
              </button>

              <button
                type="button"
                aria-pressed={showScreenKey}
                onClick={() => {
                  playSound('click');
                  setShowScreenKey((v) => !v);
                }}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-extrabold transition ${
                  showScreenKey
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                    : 'border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-slate-50'
                }`}
              >
                {showScreenKey ? (
                  <EyeOff className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                ) : (
                  <Eye className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
                )}
                <span>{showScreenKey ? 'Hide Answer Key' : 'Show Answer Key'}</span>
              </button>
            </div>
          </div>
        </div>
        )}

        {!isStudentView && remixNotice && (
          <div
            role="status"
            className="no-print rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-950"
          >
            {remixNotice}
          </div>
        )}

        {/* Math Words Box */}
        {vocab.length > 0 && (
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-3.5">
            <div className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wider text-indigo-900">
              {sheetUi.mathWordsLabel}
            </div>
            <div className="flex flex-wrap gap-2">
              {vocab.map((item) => (
                <span
                  key={item.term}
                  className="inline-flex flex-wrap items-baseline gap-1 rounded-xl border border-indigo-200 bg-white px-2.5 py-1 text-xs text-indigo-950"
                >
                  <strong className="font-extrabold">{item.term}:</strong>
                  <span className="font-medium text-[var(--ink-muted)]">{item.definition}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Problem Cards */}
        <div className="grid grid-cols-1 gap-3 @min-[1280px]:grid-cols-2">
          {resolvedProblems.map((item, idx) => {
            const activeLang: StoryLanguage =
              item.isRemixed && remixedMeta?.language === 'es' ? 'es' : 'en';
            const itemUi = getWorksheetUiStrings(activeLang);
            const previewVisual = deriveTopicPrintVisual(
              topic,
              item.question.prompt,
              item.question.standard,
              {
                activePrompt: item.activePrompt,
                theme: item.isRemixed ? remixedMeta?.theme : undefined,
                language: activeLang,
              }
            );
            const expectedDisplay =
              item.question.inputKind === 'choice'
                ? translateChoiceLabel(item.question.expectedDisplay, activeLang)
                : item.question.expectedDisplay;
            return (
              <article
                key={item.question.id}
                className="min-w-0 rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-4 shadow-2xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold text-[var(--ink-soft)]">
                    <span className="role-slate tabular-nums rounded-md border px-2 py-0.5">
                      #{idx + 1}
                    </span>
                    <span>{item.question.unitLabel}</span>
                    <span className="role-indigo rounded-md border px-1.5 py-0.5 font-mono text-[10px]">
                      {item.question.standard}
                    </span>
                    {item.isRemixed && (
                      <span className="rounded-full border border-teal-300 bg-teal-50 px-2 py-0.5 text-[10px] font-extrabold text-teal-900">
                        {activeRemixedThemeLabel} · {activeRemixedLevelLabel}
                        {remixedMeta?.language === 'es' ? ' · Spanish (Español)' : ''}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <SpeakButton
                      text={item.activePrompt}
                      lang={activeLang}
                    />
                    {effectiveShowScreenKey && (
                      <span className="role-emerald tabular-nums rounded-xl border px-3 py-1 text-xs font-black sm:text-sm">
                        {itemUi.answerLabel} {expectedDisplay}
                      </span>
                    )}
                  </div>
                </div>

                <p className="mt-2.5 text-sm font-bold leading-relaxed text-[var(--ink)] sm:text-base">
                  {highlightClues
                    ? renderHighlightedScenario(item.activePrompt, item.cluePhrases)
                    : item.activePrompt}
                </p>

                {previewVisual && (
                  <div className="mt-2.5 rounded-xl border border-[var(--border-warm)] bg-white p-2.5">
                    <div className="compact-print-visual">
                      <ProblemVisual visual={previewVisual} language={activeLang} />
                    </div>
                  </div>
                )}

                {item.question.choices && (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {item.question.choices.map((choice) => (
                      <span
                        key={choice}
                        className="rounded-lg border border-[var(--border-warm)] bg-white px-2.5 py-1 text-xs font-bold text-[var(--ink-muted)]"
                      >
                        {translateChoiceLabel(choice, activeLang)}
                      </span>
                    ))}
                  </div>
                )}

                {(highlightClues || effectiveShowScreenKey) && (
                  <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-xs font-semibold text-emerald-950">
                    <strong>{item.isRemixed ? itemUi.clueLabel : itemUi.strategyLabel}</strong> {item.clueReason}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {!isStudentView && printing && typeof document !== 'undefined'
        ? createPortal(
            <WordProblemPrintSheet
              topic={topic}
              title={sheetTitle}
              subtitle={sheetPrintSubtitle}
              keySubtitle={sheetKeySubtitle}
              problems={resolvedProblems}
              vocab={vocab}
              showKey={effectiveIncludePdfKey}
              theme={hasRemixed ? activeSheetTheme : undefined}
              language={sheetLanguage}
            />,
            document.body
          )
        : null}
    </main>
  );
}
