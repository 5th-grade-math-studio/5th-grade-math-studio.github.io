import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Eye,
  EyeOff,
  Lightbulb,
  Link2,
  Play,
  Printer,
  QrCode,
  RotateCcw,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import { QrShareModal } from '../components/QrShareModal.tsx';
import { SpeakButton } from '../components/SpeakButton.tsx';
import { ProblemVisual } from '../components/worksheet/WorksheetPrintLayout.tsx';
import { useClassroom, type KeypadKey } from '../context/ClassroomContext.tsx';
import { GRADE_ACCENTS, GRADE_LIST, formatGradeLabel, formatGradeParam } from '../data/curriculum.ts';
import {
  EXIT_TICKET_TOPICS,
  generateExitTicket,
  getDefaultTopicForGrade,
  getExitTicketTopicsForGrade,
  parseExitTicketCount,
  parseExitTicketGrade,
  parseExitTicketSeed,
  parseExitTicketTopic,
  randomSeed,
  type ExitTicketGrade,
  type ExitTicketInputKind,
  type ExitTicketQuestion,
  type ExitTicketTopic,
} from '../math/exitTicket.ts';
import {
  deriveTopicPdfWorkspace,
  deriveTopicPrintVisual,
} from '../math/printWorkspace.ts';
import {
  CloudApiError,
  downloadWorksheetPdf,
  isCloudServiceEnabled,
  savePdfBlob,
  type PdfWorksheetRequest,
} from '../services/cloudApi.ts';
import {
  parseExitTicketPadSetting,
  type ExitTicketPadSetting,
} from '../utils/scratchPad.ts';
import { stopSpeaking } from '../utils/speech.ts';

interface ExitTicketPageProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

export interface ExitTicketRouteState {
  grade: ExitTicketGrade;
  topic: ExitTicketTopic;
  count: 3 | 4 | 5;
  seed: number;
  isStudentLink: boolean;
  padSetting: ExitTicketPadSetting;
  syncKey: string;
}

export type ExitTicketRouteSyncResult =
  | { shouldSync: false; nextSyncKey: string }
  | {
      shouldSync: true;
      nextSyncKey: string;
      grade: ExitTicketGrade;
      topic: ExitTicketTopic;
      count: 3 | 4 | 5;
      seed: number;
      studentMode: boolean;
      studentLinkLocked: boolean;
      padSetting: ExitTicketPadSetting;
    };

export interface ExitTicketUiFlagsInput {
  studentMode: boolean;
  studentLinkLocked: boolean;
  allComplete: boolean;
  cloudEnabled: boolean;
}

export interface ExitTicketUiFlags {
  showModeToggle: boolean;
  showTeacherBuilder: boolean;
  showStudentRunner: boolean;
  showPrintButton: boolean;
  showDownloadPdfButton: boolean;
  showBackToBuilderOnComplete: boolean;
  includePrintAnswerKey: boolean;
  allowPrintPortal: boolean;
}

export function buildStudentExitTicketUrl(
  baseHref: string,
  grade: ExitTicketGrade,
  topic: ExitTicketTopic,
  count: 3 | 4 | 5,
  seed: number,
  padSetting: ExitTicketPadSetting = 'focus'
): string {
  const base = baseHref.split('#')[0];
  const padSuffix = padSetting === 'off' ? '&pad=off' : '';
  return `${base}#/exit-ticket?grade=${formatGradeParam(grade)}&u=${encodeURIComponent(topic)}&n=${count}&s=${seed}&go=1${padSuffix}`;
}

function buildExitTicketSyncKey(
  grade: ExitTicketGrade,
  topic: ExitTicketTopic,
  count: 3 | 4 | 5,
  seed: number,
  go: boolean,
  padSetting: ExitTicketPadSetting = 'focus'
): string {
  return `${grade}|${topic}|${count}|${seed}|${go ? '1' : '0'}|${padSetting}`;
}

export function parseExitTicketRouteState(
  params: Record<string, string | undefined>
): ExitTicketRouteState {
  const rawUnit = params.u ?? params.topic;
  const grade = parseExitTicketGrade(params.grade, rawUnit);
  const topic = parseExitTicketTopic(rawUnit, grade);
  const count = parseExitTicketCount(params.n);
  const seed = parseExitTicketSeed(params.s);
  const isStudentLink = params.go === '1';
  const padSetting = parseExitTicketPadSetting(params.pad);
  return {
    grade,
    topic,
    count,
    seed,
    isStudentLink,
    padSetting,
    syncKey: buildExitTicketSyncKey(grade, topic, count, seed, isStudentLink, padSetting),
  };
}

export function resolveExitTicketRouteSync(
  params: Record<string, string | undefined>,
  lastAppliedSyncKey: string,
  prevLocked: boolean,
  prevPadSetting: ExitTicketPadSetting = 'focus'
): ExitTicketRouteSyncResult {
  const incoming = parseExitTicketRouteState(params);
  if (incoming.syncKey === lastAppliedSyncKey) {
    return { shouldSync: false, nextSyncKey: lastAppliedSyncKey };
  }
  const nextLocked = prevLocked || incoming.isStudentLink;
  const nextStudentMode = nextLocked ? true : incoming.isStudentLink;
  const nextPadSetting: ExitTicketPadSetting =
    prevLocked && prevPadSetting === 'off' ? 'off' : incoming.padSetting;
  return {
    shouldSync: true,
    nextSyncKey: incoming.syncKey,
    grade: incoming.grade,
    topic: incoming.topic,
    count: incoming.count,
    seed: incoming.seed,
    studentMode: nextStudentMode,
    studentLinkLocked: nextLocked,
    padSetting: nextPadSetting,
  };
}

export function getExitTicketUiFlags({
  studentMode,
  studentLinkLocked,
  allComplete,
  cloudEnabled,
}: ExitTicketUiFlagsInput): ExitTicketUiFlags {
  return {
    showModeToggle: !studentLinkLocked,
    showTeacherBuilder: !studentMode && !studentLinkLocked,
    showStudentRunner: studentMode,
    showPrintButton: !studentMode && !studentLinkLocked,
    showDownloadPdfButton: !studentMode && !studentLinkLocked && cloudEnabled,
    showBackToBuilderOnComplete: studentMode && allComplete && !studentLinkLocked,
    includePrintAnswerKey: !studentMode && !studentLinkLocked,
    allowPrintPortal: !studentMode && !studentLinkLocked,
  };
}

export function supportsExitTicketKeypad(inputKind?: ExitTicketInputKind): boolean {
  return (
    inputKind === 'number' ||
    inputKind === 'decimal' ||
    inputKind === 'fraction' ||
    inputKind === 'pair' ||
    inputKind === 'time'
  );
}

export function getExitTicketQuickInsertSpec(
  inputKind?: ExitTicketInputKind
): { char: '/' | ',' | ':'; ariaLabel: string } | null {
  if (inputKind === 'fraction') {
    return { char: '/', ariaLabel: 'Insert fraction slash /' };
  }
  if (inputKind === 'pair') {
    return { char: ',', ariaLabel: 'Insert comma ,' };
  }
  if (inputKind === 'time') {
    return { char: ':', ariaLabel: 'Insert colon :' };
  }
  return null;
}

export function ExitTicketPrintSheet({
  topic,
  topicLabel,
  questions,
  includeAnswerKey,
}: {
  topic?: ExitTicketTopic;
  topicLabel: string;
  questions: ExitTicketQuestion[];
  includeAnswerKey: boolean;
}) {
  return (
    <div id="print-worksheet-root" className="print-only mx-auto bg-white p-6 text-slate-900">
      {/* Page 1: Student Exit Ticket */}
      <div>
        <div className="flex items-end justify-between border-b-2 border-slate-900 pb-2.5">
          <div>
            <h1 className="text-xl font-black">Exit Ticket — {topicLabel}</h1>
            <p className="text-xs font-semibold text-slate-700">
              Show your thinking cleanly in each box. Zero accounts or logins needed.
            </p>
          </div>
          <div className="text-right text-xs font-bold">
            <div>Name: _______________________</div>
            <div className="mt-1">Date: _______________________</div>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          {questions.map((q, idx) => {
            const inferredTopic: ExitTicketTopic =
              topic ??
              (q.standard.startsWith('K.')
                ? 'gk-mixed'
                : q.standard.startsWith('1.')
                  ? 'g1-mixed'
                  : q.standard.startsWith('2.')
                    ? 'g2-mixed'
                    : q.standard.startsWith('3.')
                      ? 'g3-mixed'
                      : q.standard.startsWith('4.')
                        ? 'g4-mixed'
                        : 'mixed');
            const visual = deriveTopicPrintVisual(inferredTopic, q.prompt, q.standard);
            return (
              <div key={q.id} className="print-card rounded-xl border-2 border-slate-400 p-3">
                <div className="flex items-center justify-between text-[11px] font-extrabold text-slate-600">
                  <span>
                    #{idx + 1} · {q.unitLabel}
                  </span>
                  <span className="font-mono">{q.standard}</span>
                </div>
                <p className="mt-1 text-sm font-bold text-slate-900">{q.prompt}</p>
                {q.choices && (
                  <div className="mt-2 flex flex-wrap gap-3 text-xs font-bold">
                    {q.choices.map((c) => (
                      <span key={c} className="rounded border border-slate-400 px-2 py-0.5">
                        ☐ {c}
                      </span>
                    ))}
                  </div>
                )}
                {visual ? (
                  <div className="mt-2 space-y-1.5">
                    <div className="compact-print-visual">
                      <ProblemVisual visual={visual} />
                    </div>
                    <div className="text-right text-xs font-bold text-slate-600">
                      Answer: ______________________
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 flex min-h-[70px] items-end justify-end rounded-lg border border-dashed border-slate-300 p-2 text-xs font-bold text-slate-600">
                    Answer: ______________________
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Page 2: Teacher Answer Key */}
      {includeAnswerKey && (
        <div className="print-page-break">
          <div className="border-b-2 border-slate-900 pb-2.5">
            <h1 className="text-xl font-black">Teacher Answer Key — {topicLabel}</h1>
            <p className="text-xs font-semibold text-slate-600">Elementary Math · Stateless Exit Ticket Key</p>
          </div>

          <div className="mt-4 space-y-2.5">
            {questions.map((q, idx) => (
              <div key={q.id} className="print-card rounded-xl border border-slate-300 p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold">
                    #{idx + 1} · {q.unitLabel} ({q.standard})
                  </span>
                  <span className="rounded border border-emerald-500 bg-emerald-50 px-2 py-0.5 font-mono text-sm font-black text-emerald-950">
                    {q.expectedDisplay}
                  </span>
                </div>
                <p className="mt-1 font-medium text-slate-700">{q.prompt}</p>
                <p className="mt-1 text-slate-600">
                  <strong>Hint / Strategy:</strong> {q.hint}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function ExitTicketPage({ params, updateParams }: ExitTicketPageProps) {
  const {
    playSound,
    registerKeypadHandler,
    setActiveSpeechText,
    clearScratchPad,
    setScratchPadPolicy,
  } = useClassroom();

  const initialRouteState = parseExitTicketRouteState(params);
  const [grade, setGrade] = useState<ExitTicketGrade>(() => initialRouteState.grade);
  const [topic, setTopic] = useState<ExitTicketTopic>(() => initialRouteState.topic);
  const [count, setCount] = useState<3 | 4 | 5>(() => initialRouteState.count);
  const [seed, setSeed] = useState<number>(() => initialRouteState.seed);
  const [padSetting, setPadSetting] = useState<ExitTicketPadSetting>(() => initialRouteState.padSetting);
  const [studentMode, setStudentMode] = useState<boolean>(() => initialRouteState.isStudentLink);
  const [studentLinkLocked, setStudentLinkLocked] = useState<boolean>(() => initialRouteState.isStudentLink);
  const [showKey, setShowKey] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);
  const pdfAbortRef = useRef<AbortController | null>(null);
  const lastAppliedSyncKeyRef = useRef<string>(initialRouteState.syncKey);
  const studentLinkLockedRef = useRef<boolean>(initialRouteState.isStudentLink);
  const padSettingRef = useRef<ExitTicketPadSetting>(initialRouteState.padSetting);
  const cloudEnabled = isCloudServiceEnabled();

  // Student check state (in-memory only!)
  const [currentIdx, setCurrentIdx] = useState(0);
  const [input, setInput] = useState('');
  const [hintOpen, setHintOpen] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [solvedSet, setSolvedSet] = useState<Set<number>>(new Set());
  const [firstTryWrong, setFirstTryWrong] = useState<Set<number>>(new Set());
  const solvedIdxLockRef = useRef<number | null>(null);

  const gradeTopics = useMemo(() => getExitTicketTopicsForGrade(grade), [grade]);
  const questions = useMemo(() => generateExitTicket(topic, count, seed), [topic, count, seed]);
  const topicMeta = EXIT_TICKET_TOPICS.find((t) => t.id === topic) ?? gradeTopics[0] ?? EXIT_TICKET_TOPICS[0];

  const allComplete = studentMode && solvedSet.size >= questions.length;
  const activeQ = studentMode && !allComplete ? questions[currentIdx] : null;
  const activeSolved = solvedSet.has(currentIdx);

  const uiFlags = getExitTicketUiFlags({
    studentMode,
    studentLinkLocked,
    allComplete,
    cloudEnabled,
  });

  const studentShareUrl = buildStudentExitTicketUrl(
    typeof window !== 'undefined' ? window.location.href : '/',
    grade,
    topic,
    count,
    seed,
    padSetting
  );
  const qrTitle = `${formatGradeLabel(grade)} Exit Ticket`;
  const qrSubtitle = `${formatGradeLabel(grade)} Exit Ticket · ${topicMeta.shortLabel} · Set #${seed} · ${
    padSetting === 'off' ? 'Scratch Pad Off' : 'Focus Mode'
  }`;

  const firstTryScore = useMemo(() => {
    let score = 0;
    for (let i = 0; i < questions.length; i++) {
      if (solvedSet.has(i) && !firstTryWrong.has(i)) score += 1;
    }
    return score;
  }, [questions.length, solvedSet, firstTryWrong]);

  const resetRunner = useCallback(() => {
    solvedIdxLockRef.current = null;
    setCurrentIdx(0);
    setInput('');
    setHintOpen(false);
    setFeedback(null);
    setSolvedSet(new Set());
    setFirstTryWrong(new Set());
    clearScratchPad();
  }, [clearScratchPad]);

  studentLinkLockedRef.current = studentLinkLocked;
  padSettingRef.current = padSetting;

  useEffect(() => {
    setScratchPadPolicy(studentMode || studentLinkLocked ? padSetting : 'standard');
  }, [studentMode, studentLinkLocked, padSetting, setScratchPadPolicy]);

  useEffect(() => {
    return () => {
      setScratchPadPolicy('standard');
    };
  }, [setScratchPadPolicy]);

  useEffect(() => {
    if (allComplete && padSetting === 'focus') {
      clearScratchPad();
    }
  }, [allComplete, padSetting, clearScratchPad]);

  useEffect(() => {
    const syncResult = resolveExitTicketRouteSync(
      {
        grade: params.grade,
        u: params.u ?? params.topic,
        n: params.n,
        s: params.s,
        go: params.go,
        pad: params.pad,
      },
      lastAppliedSyncKeyRef.current,
      studentLinkLockedRef.current,
      padSettingRef.current
    );
    if (!syncResult.shouldSync) return;
    lastAppliedSyncKeyRef.current = syncResult.nextSyncKey;
    studentLinkLockedRef.current = studentLinkLockedRef.current || syncResult.studentLinkLocked;
    padSettingRef.current = syncResult.padSetting;
    setGrade(syncResult.grade);
    setTopic(syncResult.topic);
    setCount(syncResult.count);
    setSeed(syncResult.seed);
    setPadSetting(syncResult.padSetting);
    setStudentMode(syncResult.studentMode);
    setStudentLinkLocked((prev) => prev || syncResult.studentLinkLocked);
    setShowKey(false);
    setPrinting(false);
    setCopiedLink(false);
    setQrOpen(false);
    resetRunner();
  }, [params.grade, params.u, params.topic, params.n, params.s, params.go, params.pad, resetRunner]);

  const syncUrl = useCallback(
    (
      nextTopic: ExitTicketTopic,
      nextCount: 3 | 4 | 5,
      nextSeed: number,
      go: boolean,
      nextGrade: ExitTicketGrade = grade,
      nextPadSetting: ExitTicketPadSetting = padSetting
    ) => {
      const effectiveGo = studentLinkLocked ? true : go;
      const effectivePad: ExitTicketPadSetting =
        studentLinkLocked && padSettingRef.current === 'off' ? 'off' : nextPadSetting;
      lastAppliedSyncKeyRef.current = buildExitTicketSyncKey(
        nextGrade,
        nextTopic,
        nextCount,
        nextSeed,
        effectiveGo,
        effectivePad
      );
      updateParams({
        grade: formatGradeParam(nextGrade),
        u: nextTopic,
        topic: undefined,
        n: String(nextCount),
        s: String(nextSeed),
        go: effectiveGo ? '1' : undefined,
        pad: effectivePad === 'off' ? 'off' : undefined,
      });
    },
    [grade, padSetting, studentLinkLocked, updateParams]
  );

  const handleSelectPadSetting = (nextPadSetting: ExitTicketPadSetting) => {
    if (studentLinkLocked) return;
    playSound('click');
    padSettingRef.current = nextPadSetting;
    setPadSetting(nextPadSetting);
    syncUrl(topic, count, seed, studentMode, grade, nextPadSetting);
  };

  const handleSelectGrade = (nextGrade: ExitTicketGrade) => {
    if (studentLinkLocked) return;
    playSound('click');
    const nextTopic = getDefaultTopicForGrade(nextGrade);
    setGrade(nextGrade);
    setTopic(nextTopic);
    resetRunner();
    syncUrl(nextTopic, count, seed, false, nextGrade);
  };

  const handleShuffle = () => {
    playSound('click');
    const nextSeed = randomSeed();
    setSeed(nextSeed);
    resetRunner();
    syncUrl(topic, count, nextSeed, studentLinkLocked ? true : studentMode);
  };

  const handleCopyStudentLink = async () => {
    playSound('click');
    const url = buildStudentExitTicketUrl(window.location.href, grade, topic, count, seed, padSetting);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const el = document.createElement('input');
        el.value = url;
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      setCopiedLink(false);
    }
  };

  const handlePrint = () => {
    if (studentMode || studentLinkLocked) return;
    playSound('click');
    flushSync(() => setPrinting(true));
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
    window.setTimeout(() => setPrinting(false), 300);
  };

  const handleDownloadPdf = async () => {
    if (studentMode || studentLinkLocked || !cloudEnabled || pdfLoading) return;
    playSound('click');
    pdfAbortRef.current?.abort();
    const controller = new AbortController();
    pdfAbortRef.current = controller;

    setPdfLoading(true);
    setPdfNotice(null);

    const payload: PdfWorksheetRequest = {
      title: `Exit Ticket — ${topicMeta.label}`.slice(0, 120),
      subtitle: `${formatGradeLabel(grade)} · ${topicMeta.standards} · Set #${seed}`.slice(0, 160),
      directions: 'Show your thinking cleanly in each box. Zero accounts or logins needed.',
      grade,
      includeAnswerKey: true,
      problems: questions.slice(0, 8).map((q) => {
        const workspace = deriveTopicPdfWorkspace(topic, q.prompt, q.standard);
        return {
          id: q.id,
          unitLabel: q.unitLabel.slice(0, 60),
          standard: q.standard.slice(0, 40),
          prompt: q.prompt.slice(0, 600),
          choices: q.choices?.slice(0, 6).map((c) => c.slice(0, 60)),
          expectedDisplay: q.expectedDisplay.slice(0, 80),
          hint: q.hint.slice(0, 400),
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
      setPdfNotice('PDF download is unavailable right now — use Print instead.');
    } finally {
      if (pdfAbortRef.current === controller) {
        setPdfLoading(false);
        pdfAbortRef.current = null;
      }
    }
  };

  useEffect(() => {
    pdfAbortRef.current?.abort();
    pdfAbortRef.current = null;
    setPdfLoading(false);
    setPdfNotice(null);
  }, [grade, topic, count, seed, studentMode]);

  useEffect(() => {
    return () => {
      pdfAbortRef.current?.abort();
      pdfAbortRef.current = null;
    };
  }, []);

  const submitAnswer = useCallback(
    (rawVal: string) => {
      if (!activeQ || activeSolved || solvedIdxLockRef.current === currentIdx || !rawVal.trim()) return;
      const result = activeQ.checkAnswer(rawVal);
      if (result.ok) {
        solvedIdxLockRef.current = currentIdx;
        playSound(solvedSet.size + 1 === questions.length ? 'complete' : 'correct');
        setFeedback({ ok: true, text: result.feedback });
        setSolvedSet((prev) => {
          const n = new Set(prev);
          n.add(currentIdx);
          return n;
        });
      } else {
        playSound('nudge');
        setFeedback({ ok: false, text: result.feedback });
        setFirstTryWrong((prev) => {
          const n = new Set(prev);
          n.add(currentIdx);
          return n;
        });
      }
    },
    [activeQ, activeSolved, solvedSet.size, questions.length, currentIdx, playSound]
  );

  // Wire On-Screen Keypad in Student mode for numeric/decimal/fraction/pair/time inputs (exclude choice)
  useEffect(() => {
    const supportsKeypad = supportsExitTicketKeypad(activeQ?.inputKind);
    if (studentMode && activeQ && !activeSolved && supportsKeypad) {
      registerKeypadHandler((key: KeypadKey) => {
        if (key === 'ENTER') submitAnswer(input);
        else if (key === 'BACKSPACE') setInput((v) => v.slice(0, -1));
        else if (key === 'CLEAR') setInput('');
        else setInput((v) => (v.length < 12 ? v + key : v));
      });
      return () => registerKeypadHandler(null);
    }
    registerKeypadHandler(null);
  }, [studentMode, activeQ, activeSolved, input, submitAnswer, registerKeypadHandler]);

  // Wire Read Aloud speech text
  const activeSpeech = studentMode
    ? feedback?.text ?? activeQ?.prompt ?? (allComplete ? `Exit Ticket Complete! ${firstTryScore} out of ${questions.length} solved on the first try.` : null)
    : `Exit Ticket Builder for ${topicMeta.label} with ${count} problems.`;

  useEffect(() => {
    setActiveSpeechText(activeSpeech);
  }, [activeSpeech, setActiveSpeechText]);

  useEffect(() => {
    return () => {
      setActiveSpeechText(null);
      stopSpeaking();
    };
  }, [setActiveSpeechText]);

  return (
    <main className="mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6 xl:max-w-[78rem] 2xl:max-w-[84rem]">
      {/* Mode Banner */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 sm:mb-4">
        {uiFlags.showModeToggle ? (
          <div className="inline-flex rounded-2xl border-[1.5px] border-[var(--border-warm)] bg-white p-1 shadow-xs">
            <button
              type="button"
              aria-pressed={!studentMode}
              onClick={() => {
                if (studentLinkLocked) return;
                playSound('click');
                setStudentMode(false);
                syncUrl(topic, count, seed, false);
              }}
              className={`min-h-[44px] rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition sm:text-sm ${
                !studentMode ? 'bg-slate-800 text-white shadow-xs' : 'text-[var(--ink-muted)] hover:bg-[var(--surface-strip)]'
              }`}
            >
              Teacher Builder
            </button>
            <button
              type="button"
              aria-pressed={studentMode}
              onClick={() => {
                playSound('click');
                setStudentMode(true);
                setShowKey(false);
                setQrOpen(false);
                resetRunner();
                syncUrl(topic, count, seed, true);
              }}
              className={`min-h-[44px] rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition sm:text-sm ${
                studentMode ? 'bg-teal-700 text-white shadow-xs' : 'text-[var(--ink-muted)] hover:bg-[var(--surface-strip)]'
              }`}
            >
              Student Check
            </button>
          </div>
        ) : (
          <div className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border-[1.5px] border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-extrabold text-emerald-950 shadow-xs sm:text-sm">
            <ClipboardCheck className="h-4 w-4 shrink-0 text-teal-700" />
            <span>
              Exit Ticket · {formatGradeLabel(grade)} · {topicMeta.shortLabel} · Set #{seed}
            </span>
          </div>
        )}

        {(uiFlags.showDownloadPdfButton || uiFlags.showPrintButton) && (
          <div className="no-print flex flex-wrap items-center gap-2">
            {uiFlags.showDownloadPdfButton && (
              <button
                type="button"
                disabled={pdfLoading}
                onClick={() => void handleDownloadPdf()}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Download className={`h-4 w-4 ${pdfLoading ? 'animate-pulse' : ''}`} />
                <span>{pdfLoading ? 'Creating PDF...' : 'Download PDF'}</span>
              </button>
            )}
            {uiFlags.showPrintButton && (
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-[1.5px] border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-extrabold text-[var(--ink)] shadow-xs hover:border-teal-600/50 hover:bg-teal-50/70"
              >
                <Printer className="h-4 w-4 text-teal-700" />
                Print Exit Ticket
              </button>
            )}
          </div>
        )}
      </div>

      {uiFlags.showTeacherBuilder && pdfNotice && (
        <div
          role="status"
          aria-live="polite"
          className="no-print mb-3 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-950"
        >
          {pdfNotice}
        </div>
      )}

      {/* ==================== TEACHER BUILDER VIEW ==================== */}
      {uiFlags.showTeacherBuilder && (
        <section className="studio-card space-y-4 rounded-3xl p-4 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-900">
                <ClipboardCheck className="h-3.5 w-3.5" />
                Stateless Link · Zero Accounts or Data Saved
              </div>
              <h1 className="text-xl font-black text-[var(--ink)] sm:text-2xl">Exit Ticket Builder</h1>
              <p className="mt-1 text-xs font-medium text-[var(--ink-muted)] sm:text-sm">
                Pick a unit and number of questions. Every Chromebook opening the copied link gets this exact same set
                — powered only by the URL hash!
              </p>
            </div>
          </div>

          {/* Grade & Topic Selector */}
          <div className="space-y-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3.5">
            <div>
              <div className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                1. Choose Grade
              </div>
              <div role="tablist" aria-label="Exit ticket grade" className="inline-flex flex-wrap gap-1 rounded-xl border border-[var(--border-warm)] bg-white p-1">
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

            <div>
              <div className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                2. Choose Topic
              </div>
              <div className="flex flex-wrap gap-1.5">
                {gradeTopics.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={topic === item.id}
                    onClick={() => {
                      playSound('click');
                      setTopic(item.id);
                      resetRunner();
                      syncUrl(item.id, count, seed, false, grade);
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

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="mb-1 text-[11px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                  3. Problem Count
                </div>
                <div className="inline-flex flex-wrap gap-0.5 rounded-xl border border-[var(--border-warm)] bg-white p-0.5 text-xs font-bold">
                  {([3, 4, 5] as const).map((n) => (
                    <button
                      key={n}
                      type="button"
                      aria-pressed={count === n}
                      onClick={() => {
                        playSound('click');
                        setCount(n);
                        resetRunner();
                        syncUrl(topic, n, seed, false);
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
                  <Shuffle className="h-3.5 w-3.5 text-indigo-600" />
                  Shuffle Problems
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setShowKey((v) => !v);
                  }}
                  aria-pressed={showKey}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink-muted)] hover:bg-slate-50"
                >
                  {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {showKey ? 'Hide Answer Key' : 'Show Answer Key'}
                </button>
              </div>
            </div>

            <div>
              <div className="mb-1 text-[11px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                4. Student Scratch Pad
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <div
                  role="group"
                  aria-label="Student scratch pad setting"
                  className="inline-flex flex-wrap gap-0.5 rounded-xl border border-[var(--border-warm)] bg-white p-0.5 text-xs font-bold"
                >
                  <button
                    type="button"
                    aria-pressed={padSetting === 'focus'}
                    onClick={() => handleSelectPadSetting('focus')}
                    className={`min-h-[44px] rounded-lg px-3 py-1 transition ${
                      padSetting === 'focus'
                        ? 'bg-amber-700 text-white shadow-xs'
                        : 'text-[var(--ink-soft)] hover:bg-amber-50'
                    }`}
                  >
                    Focus Mode
                  </button>
                  <button
                    type="button"
                    aria-pressed={padSetting === 'off'}
                    onClick={() => handleSelectPadSetting('off')}
                    className={`min-h-[44px] min-w-[44px] rounded-lg px-3 py-1 transition ${
                      padSetting === 'off'
                        ? 'bg-slate-800 text-white shadow-xs'
                        : 'text-[var(--ink-soft)] hover:bg-slate-100'
                    }`}
                  >
                    Off
                  </button>
                </div>
                <span className="text-xs font-medium text-[var(--ink-muted)]">
                  {padSetting === 'focus'
                    ? 'Graph paper · 2 colors · clears on close & next problem'
                    : 'Scratch Pad hidden on student link'}
                </span>
              </div>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="grid grid-cols-1 gap-2.5 @min-[640px]:flex @min-[640px]:flex-wrap @min-[640px]:items-center">
            <button
              type="button"
              onClick={() => void handleCopyStudentLink()}
              className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-extrabold transition @min-[640px]:w-auto ${
                copiedLink
                  ? 'bg-emerald-700 text-white'
                  : 'border-2 border-teal-700 bg-teal-50 text-teal-950 hover:bg-teal-100'
              }`}
            >
              {copiedLink ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
              {copiedLink ? 'Student Link Copied!' : 'Copy Student Link'}
            </button>

            <button
              type="button"
              onClick={() => {
                playSound('click');
                setQrOpen(true);
              }}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border-2 border-indigo-600 bg-indigo-50 px-4 text-sm font-extrabold text-indigo-950 transition hover:bg-indigo-100 @min-[640px]:w-auto"
            >
              <QrCode className="h-4 w-4" />
              Show QR Code
            </button>

            <button
              type="button"
              onClick={() => {
                playSound('step');
                setStudentMode(true);
                setShowKey(false);
                setQrOpen(false);
                resetRunner();
                syncUrl(topic, count, seed, true);
              }}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-teal-700 px-4 text-sm font-extrabold text-white shadow-xs hover:bg-teal-800 @min-[640px]:w-auto"
            >
              <Play className="h-4 w-4" />
              Start Student Check
            </button>
          </div>

          {/* Preview List */}
          <div className="space-y-2.5">
            {questions.map((q, idx) => (
              <div
                key={q.id}
                className="flex flex-col gap-2 rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-3.5 @min-[640px]:flex-row @min-[640px]:items-center @min-[640px]:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold text-[var(--ink-soft)]">
                    <span className="role-slate rounded-md border px-1.5 py-0.5">#{idx + 1}</span>
                    <span>{q.unitLabel}</span>
                    <span className="role-indigo rounded-md border px-1.5 py-0.5 font-mono text-[10px]">
                      {q.standard}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-bold text-[var(--ink)]">{q.prompt}</p>
                </div>
                {showKey && (
                  <span className="role-emerald tabular-nums shrink-0 rounded-xl border px-3 py-1 text-sm font-black">
                    {q.expectedDisplay}
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ==================== STUDENT CHECK RUNNER ==================== */}
      {uiFlags.showStudentRunner && (
        <section className="studio-card rounded-3xl p-4 sm:p-6">
          {/* Progress Pills */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {questions.map((_, idx) => {
                const isDone = solvedSet.has(idx);
                const isCurrent = !allComplete && idx === currentIdx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      playSound('click');
                      if (idx !== currentIdx) {
                        clearScratchPad();
                      }
                      setCurrentIdx(idx);
                      setInput('');
                      setHintOpen(false);
                      setFeedback(null);
                    }}
                    className={`tabular-nums flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border-2 text-xs font-black transition ${
                      isDone
                        ? 'border-emerald-500 bg-emerald-100 text-emerald-950'
                        : isCurrent
                          ? 'border-teal-700 bg-teal-700 text-white shadow-xs'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink-soft)]'
                    }`}
                    aria-label={`Problem ${idx + 1}${isDone ? ' solved' : ''}`}
                  >
                    {isDone ? '✓' : idx + 1}
                  </button>
                );
              })}
            </div>

            <span className="tabular-nums rounded-full border border-[var(--border-warm)] bg-[var(--surface-strip)] px-3 py-1 text-xs font-extrabold text-[var(--ink-muted)]">
              {solvedSet.size} / {questions.length} Solved
            </span>
          </div>

          {!allComplete && activeQ && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-4 sm:p-6">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold text-[var(--ink-soft)]">
                    <span className="role-amber rounded-md border px-2 py-0.5">
                      Problem {currentIdx + 1}
                    </span>
                    <span>{activeQ.unitLabel}</span>
                    <span className="role-indigo rounded-md border px-1.5 py-0.5 font-mono text-[10px]">
                      {activeQ.standard}
                    </span>
                  </div>
                  <SpeakButton text={activeQ.prompt} />
                </div>

                <h2 className="text-lg font-black leading-snug text-[var(--ink)] sm:text-2xl">
                  {activeQ.prompt}
                </h2>

                {hintOpen && (
                  <div className="animate-step-pop mt-3 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-950 sm:text-sm">
                    Hint: {activeQ.hint}
                  </div>
                )}

                <div className="mt-5">
                  {activeQ.inputKind === 'choice' && activeQ.choices ? (
                    <div className="space-y-3">
                      <div
                        className={`grid grid-cols-1 gap-2 ${
                          activeQ.choices.length === 4
                            ? '@min-[640px]:max-w-xl @min-[640px]:grid-cols-2 @min-[768px]:grid-cols-4'
                            : '@min-[640px]:max-w-md @min-[640px]:grid-cols-3'
                        }`}
                      >
                        {activeQ.choices.map((choice) => (
                          <button
                            key={choice}
                            type="button"
                            disabled={activeSolved}
                            onClick={() => submitAnswer(choice)}
                            className="min-h-[48px] rounded-2xl border-2 border-teal-600 bg-white px-3 py-2 text-sm font-extrabold text-teal-950 transition hover:bg-teal-50 disabled:opacity-50"
                          >
                            {choice}
                          </button>
                        ))}
                      </div>
                      {!activeSolved && (
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setHintOpen((v) => !v);
                          }}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3.5 text-xs font-extrabold text-[var(--ink-muted)] hover:bg-amber-50"
                        >
                          <Lightbulb className="h-4 w-4 text-amber-600" />
                          {hintOpen ? 'Hide Hint' : 'Show Hint'}
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={input}
                        disabled={activeSolved}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && submitAnswer(input)}
                        placeholder={activeQ.placeholder ?? 'Answer'}
                        aria-label={`Answer for problem ${currentIdx + 1}`}
                        className="tabular-nums h-12 w-40 rounded-xl border-2 border-teal-600 bg-white px-3 text-center text-lg font-black text-[var(--ink)] disabled:bg-emerald-50"
                      />
                      {(() => {
                        const quickInsert = !activeSolved
                          ? getExitTicketQuickInsertSpec(activeQ.inputKind)
                          : null;
                        return quickInsert ? (
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              playSound('click');
                              setInput((v) => (v.length < 12 ? `${v}${quickInsert.char}` : v));
                            }}
                            aria-label={quickInsert.ariaLabel}
                            className="tabular-nums flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border-2 border-[var(--border-warm)] bg-white px-3 text-lg font-black text-[var(--ink)] shadow-2xs transition hover:border-teal-600/50 hover:bg-teal-50"
                          >
                            {quickInsert.char}
                          </button>
                        ) : null;
                      })()}
                      {!activeSolved && (
                        <button
                          type="button"
                          onClick={() => submitAnswer(input)}
                          className="min-h-[48px] rounded-xl bg-teal-700 px-5 text-sm font-extrabold text-white hover:bg-teal-800"
                        >
                          Check
                        </button>
                      )}
                      {!activeSolved && (
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setHintOpen((v) => !v);
                          }}
                          className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3.5 text-xs font-extrabold text-[var(--ink-muted)] hover:bg-amber-50"
                        >
                          <Lightbulb className="h-4 w-4 text-amber-600" />
                          {hintOpen ? 'Hide Hint' : 'Show Hint'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {feedback && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 px-4 py-3 text-xs font-bold sm:text-sm ${
                    feedback.ok
                      ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                      : 'border-rose-300 bg-rose-50 text-rose-900'
                  }`}
                >
                  <span>
                    {feedback.ok && <CheckCircle2 className="mr-1 inline h-4 w-4 text-emerald-700" />}
                    {feedback.text}
                  </span>
                  <div className="flex items-center gap-2">
                    <SpeakButton text={feedback.text} />
                    {activeSolved && solvedSet.size < questions.length && (
                      <button
                        type="button"
                        onClick={() => {
                          playSound('step');
                          clearScratchPad();
                          const next = questions.findIndex((_, i) => i > currentIdx && !solvedSet.has(i));
                          const fallback = questions.findIndex((_, i) => !solvedSet.has(i));
                          setCurrentIdx(next >= 0 ? next : fallback >= 0 ? fallback : currentIdx + 1);
                          setInput('');
                          setHintOpen(false);
                          setFeedback(null);
                        }}
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-emerald-700 px-3.5 text-xs font-extrabold text-white hover:bg-emerald-800"
                      >
                        Next Problem
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {allComplete && (
            <div className="animate-step-pop rounded-3xl border-2 border-emerald-400 bg-emerald-50 p-6 text-center sm:p-8">
              <div className="mx-auto mb-2 inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-white px-3 py-1 text-xs font-extrabold text-emerald-900">
                <Sparkles className="h-4 w-4 text-emerald-600" />
                Show This Screen to Your Teacher!
              </div>
              <h2 className="text-2xl font-black text-emerald-950 sm:text-3xl">
                Exit Ticket Complete!
              </h2>
              <p className="tabular-nums mt-2 text-lg font-extrabold text-emerald-900">
                {firstTryScore} / {questions.length} Solved on First Try
              </p>
              <p className="mt-1 text-xs font-semibold text-emerald-800">
                Topic: {topicMeta.label} · Set #{seed} (no student name or data saved)
              </p>

              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={handleShuffle}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 text-sm font-extrabold text-white hover:bg-teal-800"
                >
                  <Shuffle className="h-4 w-4" />
                  Try Another Set
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    resetRunner();
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-emerald-400 bg-white px-4 text-sm font-extrabold text-emerald-950 hover:bg-emerald-100"
                >
                  <RotateCcw className="h-4 w-4" />
                  Redo This Set
                </button>
                {uiFlags.showBackToBuilderOnComplete && (
                  <button
                    type="button"
                    onClick={() => {
                      if (studentLinkLocked) return;
                      playSound('click');
                      setStudentMode(false);
                      syncUrl(topic, count, seed, false);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-4 text-sm font-extrabold text-[var(--ink-muted)] hover:bg-slate-50"
                  >
                    Back to Teacher Builder
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {uiFlags.showTeacherBuilder && (
        <QrShareModal
          open={qrOpen}
          url={studentShareUrl}
          title={qrTitle}
          subtitle={qrSubtitle}
          onClose={() => setQrOpen(false)}
        />
      )}

      {printing && uiFlags.allowPrintPortal && typeof document !== 'undefined'
        ? createPortal(
            <ExitTicketPrintSheet
              topic={topic}
              topicLabel={topicMeta.label}
              questions={questions}
              includeAnswerKey={uiFlags.includePrintAnswerKey}
            />,
            document.body
          )
        : null}
    </main>
  );
}
