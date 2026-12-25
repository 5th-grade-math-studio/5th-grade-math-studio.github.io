import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import {
  Check,
  Download,
  Eye,
  EyeOff,
  Layers,
  Link2,
  Printer,
  QrCode,
  Shuffle,
} from 'lucide-react';
import { QrShareModal } from '../components/QrShareModal.tsx';
import { ProblemVisual } from '../components/worksheet/WorksheetPrintLayout.tsx';
import { useClassroom } from '../context/ClassroomContext.tsx';
import { GRADE_ACCENTS, GRADE_LIST, formatGradeLabel, formatGradeParam } from '../data/curriculum.ts';
import { buildHash } from '../hooks/useHashRoute.ts';
import { randomSeed, type ExitTicketTopic } from '../math/exitTicket.ts';
import {
  deriveTopicPdfWorkspace,
  deriveTopicPrintVisual,
} from '../math/printWorkspace.ts';
import {
  generateReviewPacket,
  getReviewPacketUnitsForGrade,
  normalizeReviewUnits,
  parseReviewPacketCount,
  parseReviewPacketGrade,
  parseReviewPacketSeed,
  type ReviewPacketCount,
  type ReviewPacketGrade,
  type ReviewPacketSpec,
  type ReviewUnitId,
} from '../math/reviewPacket.ts';
import {
  CloudApiError,
  downloadWorksheetPdf,
  isCloudServiceEnabled,
  savePdfBlob,
  type PdfWorksheetRequest,
} from '../services/cloudApi.ts';
import { stopSpeaking } from '../utils/speech.ts';

export interface ReviewPacketPageProps {
  params: Record<string, string>;
  updateParams: (patch: Record<string, string | undefined>) => void;
}

const PDF_FALLBACK_NOTICE = 'PDF download is unavailable right now — use Print Packet instead.';

export function buildReviewPacketUrl(
  baseHref: string,
  grade: ReviewPacketGrade,
  units: readonly ReviewUnitId[],
  count: ReviewPacketCount,
  seed: number
): string {
  const base = baseHref.split('#')[0];
  const normalizedUnits = normalizeReviewUnits(units, grade);
  const hash = buildHash('/review-packet', {
    grade: formatGradeParam(grade),
    units: normalizedUnits.join(','),
    n: String(count),
    s: String(seed),
  });
  return `${base}${hash}`;
}

export function toggleReviewUnitSelection(
  currentUnits: readonly ReviewUnitId[],
  targetUnit: ReviewUnitId,
  grade: ReviewPacketGrade
): { nextUnits: ReviewUnitId[]; limitNotice: string | null } {
  const normalized = normalizeReviewUnits(currentUnits, grade);
  const isSelected = normalized.includes(targetUnit);

  if (isSelected) {
    if (normalized.length <= 2) {
      return {
        nextUnits: normalized,
        limitNotice: 'Select at least 2 units',
      };
    }
    const nextUnits = normalizeReviewUnits(
      normalized.filter((u) => u !== targetUnit),
      grade
    );
    return { nextUnits, limitNotice: null };
  }

  if (normalized.length >= 4) {
    return {
      nextUnits: normalized,
      limitNotice: 'Maximum 4 units selected',
    };
  }

  const nextUnits = normalizeReviewUnits([...normalized, targetUnit], grade);
  return { nextUnits, limitNotice: null };
}

function buildSyncKey(
  grade: ReviewPacketGrade,
  units: readonly ReviewUnitId[],
  count: ReviewPacketCount,
  seed: number
): string {
  return `${grade}|${units.join(',')}|${count}|${seed}`;
}

function parseRouteState(params: Record<string, string | undefined>) {
  const grade = parseReviewPacketGrade(params.grade);
  const units = normalizeReviewUnits(params.units, grade);
  const count = parseReviewPacketCount(params.n);
  const seed = parseReviewPacketSeed(params.s);
  return {
    grade,
    units,
    count,
    seed,
    syncKey: buildSyncKey(grade, units, count, seed),
  };
}

export function ReviewPacketPrintSheet({ packet }: { packet: ReviewPacketSpec }) {
  return (
    <div id="print-worksheet-root" className="print-only mx-auto bg-white p-5 text-slate-900">
      {/* Page 1: Student Front */}
      <div>
        <div className="flex items-end justify-between border-b-2 border-slate-900 pb-2">
          <div>
            <h1 className="text-lg font-black">{packet.title}</h1>
            <p className="text-[11px] font-semibold text-slate-700">{packet.subtitle}</p>
          </div>
          <div className="text-right text-[11px] font-bold">
            <div>Name: _______________________</div>
            <div className="mt-1">Date: _______________________</div>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2.5">
          {packet.problems.map((p) => {
            const topic = (
              packet.grade === 5
                ? p.unitId
                : packet.grade === 0
                  ? `gk-${p.unitId}`
                  : `g${packet.grade}-${p.unitId}`
            ) as ExitTicketTopic;
            const visual = deriveTopicPrintVisual(topic, p.prompt, p.standard);
            return (
              <div key={p.id} className="print-card rounded-xl border-2 border-slate-400 p-2.5">
                <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold text-slate-600">
                  <span>
                    #{p.number} · Unit {p.unitNumber}
                  </span>
                  <span className="font-mono">{p.standard}</span>
                </div>
                <p className="mt-1 text-xs font-bold leading-snug text-slate-900">{p.prompt}</p>
                {p.choices && (
                  <div className="mt-1.5 flex flex-wrap gap-2 text-[10px] font-bold">
                    {p.choices.map((c) => (
                      <span key={c} className="rounded border border-slate-400 px-1.5 py-0.5">
                        ☐ {c}
                      </span>
                    ))}
                  </div>
                )}
                {visual ? (
                  <div className="mt-1.5 space-y-1">
                    <div className="compact-print-visual">
                      <ProblemVisual visual={visual} />
                    </div>
                    <div className="text-right text-[10px] font-bold text-slate-600">
                      Answer: ________
                    </div>
                  </div>
                ) : (
                  <div className="mt-2 flex min-h-[46px] items-end justify-end rounded-lg border border-dashed border-slate-300 p-1.5 text-[10px] font-bold text-slate-600">
                    Answer: ________
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Page 2: Teacher Answer Key Back */}
      <div className="print-page-break">
        <div className="border-b-2 border-slate-900 pb-2">
          <h1 className="text-lg font-black">Teacher Answer Key — {packet.title}</h1>
          <p className="text-[11px] font-semibold text-slate-600">{packet.subtitle}</p>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          {packet.problems.map((p) => (
            <div key={p.id} className="print-card rounded-lg border border-slate-300 p-2 text-[11px] leading-snug">
              <div className="flex items-center justify-between gap-1.5">
                <span className="font-extrabold text-slate-800">
                  #{p.number} · Unit {p.unitNumber} ({p.standard})
                </span>
                <span className="shrink-0 rounded border border-emerald-500 bg-emerald-50 px-1.5 py-0.5 font-mono text-xs font-black text-emerald-950">
                  {p.expectedDisplay}
                </span>
              </div>
              <p className="mt-1 font-medium text-slate-700">{p.prompt}</p>
              <p className="mt-1 text-slate-600">
                <strong>Strategy:</strong> {p.hint}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ReviewPacketPage({ params, updateParams }: ReviewPacketPageProps) {
  const { playSound, setActiveSpeechText } = useClassroom();

  const initialRoute = parseRouteState(params);
  const [grade, setGrade] = useState<ReviewPacketGrade>(() => initialRoute.grade);
  const [selectedUnits, setSelectedUnits] = useState<ReviewUnitId[]>(() => initialRoute.units);
  const [count, setCount] = useState<ReviewPacketCount>(() => initialRoute.count);
  const [seed, setSeed] = useState<number>(() => initialRoute.seed);
  const [showKey, setShowKey] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);
  const [unitLimitNotice, setUnitLimitNotice] = useState<string | null>(null);

  const lastAppliedSyncKeyRef = useRef<string>(initialRoute.syncKey);
  const pdfAbortRef = useRef<AbortController | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const cloudEnabled = isCloudServiceEnabled();

  const gradeUnits = useMemo(() => getReviewPacketUnitsForGrade(grade), [grade]);
  const packet = useMemo(
    () =>
      generateReviewPacket({
        grade,
        units: selectedUnits,
        count,
        seed,
      }),
    [grade, selectedUnits, count, seed]
  );

  const selectedUnitsShort = packet.unitMetas.map((u) => u.shortLabel).join(', ');
  const shareUrl = buildReviewPacketUrl(
    typeof window !== 'undefined' ? window.location.href : '/',
    grade,
    selectedUnits,
    count,
    seed
  );
  const qrTitle = `${formatGradeLabel(grade)} Spiral Review Packet`;
  const qrSubtitle = `${selectedUnitsShort} · ${count} Problems · Set #${seed}`;

  const syncUrl = useCallback(
    (
      nextGrade: ReviewPacketGrade,
      nextUnits: readonly ReviewUnitId[],
      nextCount: ReviewPacketCount,
      nextSeed: number
    ) => {
      const normalized = normalizeReviewUnits(nextUnits, nextGrade);
      lastAppliedSyncKeyRef.current = buildSyncKey(nextGrade, normalized, nextCount, nextSeed);
      updateParams({
        grade: formatGradeParam(nextGrade),
        units: normalized.join(','),
        n: String(nextCount),
        s: String(nextSeed),
      });
    },
    [updateParams]
  );

  useEffect(() => {
    const incoming = parseRouteState({
      grade: params.grade,
      units: params.units,
      n: params.n,
      s: params.s,
    });
    if (incoming.syncKey === lastAppliedSyncKeyRef.current) return;
    lastAppliedSyncKeyRef.current = incoming.syncKey;
    setGrade(incoming.grade);
    setSelectedUnits(incoming.units);
    setCount(incoming.count);
    setSeed(incoming.seed);
    setQrOpen(false);
    setPrinting(false);
    setCopiedLink(false);
    setUnitLimitNotice(null);
  }, [params.grade, params.units, params.n, params.s]);

  useEffect(() => {
    pdfAbortRef.current?.abort();
    pdfAbortRef.current = null;
    setPdfLoading(false);
    setPdfNotice(null);
  }, [grade, selectedUnits, count, seed]);

  useEffect(() => {
    return () => {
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

  useEffect(() => {
    setActiveSpeechText(
      `${formatGradeLabel(grade)} Spiral Review Packet across ${selectedUnitsShort} with ${count} problems.`
    );
  }, [grade, selectedUnitsShort, count, setActiveSpeechText]);

  const handleSelectGrade = (nextGrade: ReviewPacketGrade) => {
    playSound('click');
    const normalizedUnits = normalizeReviewUnits(selectedUnits, nextGrade);
    setGrade(nextGrade);
    setSelectedUnits(normalizedUnits);
    setUnitLimitNotice(null);
    syncUrl(nextGrade, normalizedUnits, count, seed);
  };

  const handleToggleUnit = (unitId: ReviewUnitId) => {
    playSound('click');
    const { nextUnits, limitNotice } = toggleReviewUnitSelection(selectedUnits, unitId, grade);
    setUnitLimitNotice(limitNotice);
    if (limitNotice) return;
    setSelectedUnits(nextUnits);
    syncUrl(grade, nextUnits, count, seed);
  };

  const handleSelectCount = (nextCount: ReviewPacketCount) => {
    playSound('click');
    setCount(nextCount);
    syncUrl(grade, selectedUnits, nextCount, seed);
  };

  const handleShuffle = () => {
    playSound('click');
    const nextSeed = randomSeed();
    setSeed(nextSeed);
    syncUrl(grade, selectedUnits, count, nextSeed);
  };

  const handleCopyLink = async () => {
    playSound('click');
    const url = buildReviewPacketUrl(
      typeof window !== 'undefined' ? window.location.href : '/',
      grade,
      selectedUnits,
      count,
      seed
    );
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else if (typeof document !== 'undefined') {
        const el = document.createElement('input');
        el.value = url;
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      setCopiedLink(true);
      if (typeof window !== 'undefined') {
        if (copyTimerRef.current !== null) {
          window.clearTimeout(copyTimerRef.current);
        }
        copyTimerRef.current = window.setTimeout(() => setCopiedLink(false), 1800);
      }
    } catch {
      setCopiedLink(false);
    }
  };

  const handlePrint = () => {
    playSound('click');
    flushSync(() => setPrinting(true));
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
    window.setTimeout(() => setPrinting(false), 300);
  };

  const handleDownloadPdf = async () => {
    if (!cloudEnabled || pdfLoading) return;
    playSound('click');
    pdfAbortRef.current?.abort();
    const controller = new AbortController();
    pdfAbortRef.current = controller;

    setPdfLoading(true);
    setPdfNotice(null);

    const payload: PdfWorksheetRequest = {
      title: packet.title.slice(0, 120),
      subtitle: packet.subtitle.slice(0, 160),
      directions: packet.directions.slice(0, 400),
      grade: packet.grade,
      includeAnswerKey: true,
      problems: packet.problems.slice(0, 8).map((p) => {
        const topic = (
          packet.grade === 5
            ? p.unitId
            : packet.grade === 0
              ? `gk-${p.unitId}`
              : `g${packet.grade}-${p.unitId}`
        ) as ExitTicketTopic;
        const workspace = deriveTopicPdfWorkspace(topic, p.prompt, p.standard);
        return {
          id: p.id,
          unitLabel: p.unitLabel.slice(0, 60),
          standard: p.standard.slice(0, 40),
          prompt: p.prompt.slice(0, 600),
          choices: p.choices?.slice(0, 6).map((c) => c.slice(0, 60)),
          expectedDisplay: p.expectedDisplay.slice(0, 80),
          hint: p.hint.slice(0, 400),
          workStyle: p.workStyle,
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

  const limitStatusText =
    unitLimitNotice ??
    (selectedUnits.length <= 2
      ? 'Select at least 2 units'
      : selectedUnits.length >= 4
        ? 'Maximum 4 units selected'
        : null);

  return (
    <main className="mx-auto max-w-6xl px-2.5 py-3 sm:px-5 sm:py-6 xl:max-w-[78rem] 2xl:max-w-[84rem]">
      <section className="studio-card space-y-4 rounded-3xl p-4 sm:p-6">
        {/* Header & Print / PDF Actions */}
        <div className="flex flex-col gap-3 @min-[640px]:flex-row @min-[640px]:items-start @min-[640px]:justify-between">
          <div>
            <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-900">
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              2–4 Units · 1-Page Student Front + Teacher Answer Key Back
            </div>
            <h1 className="text-xl font-black text-[var(--ink)] sm:text-2xl">
              Spiral Review Packet Builder
            </h1>
            <p className="mt-1 text-xs font-medium text-[var(--ink-muted)] sm:text-sm">
              Combine 2 to 4 curriculum units into one balanced printable practice packet with a matching Teacher Answer Key.
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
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
              <span>Print Packet</span>
            </button>
          </div>
        </div>

        {pdfNotice && (
          <div
            role="status"
            className="no-print rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-950"
          >
            {pdfNotice}
          </div>
        )}

        {/* Builder Controls */}
        <div className="no-print space-y-3.5 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-3.5 sm:p-4">
          {/* 1. Grade Selector */}
          <div>
            <div className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
              1. Choose Grade
            </div>
            <div
              role="tablist"
              aria-label="Spiral review grade"
              className="inline-flex flex-wrap gap-1 rounded-xl border border-[var(--border-warm)] bg-white p-1"
            >
              {GRADE_LIST.map((item) => (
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

          {/* 2. Multi-Select Units (2–4) */}
          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                2. Select 2–4 Units
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="tabular-nums rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[11px] font-extrabold text-teal-900">
                  {selectedUnits.length} / 4 units selected · Balanced across {selectedUnits.length} units
                </span>
                {limitStatusText && (
                  <span
                    role="status"
                    className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-950"
                  >
                    {limitStatusText}
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 @min-[640px]:grid-cols-2 @min-[1024px]:grid-cols-3">
              {gradeUnits.map((unit) => {
                const isSelected = selectedUnits.includes(unit.id);
                const lockedAtMin = isSelected && selectedUnits.length <= 2;
                const lockedAtMax = !isSelected && selectedUnits.length >= 4;
                const isDisabled = lockedAtMin || lockedAtMax;

                return (
                  <label
                    key={unit.id}
                    className={`flex min-h-[44px] cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 transition ${
                      isSelected
                        ? 'border-teal-700 bg-teal-50/90 text-teal-950 shadow-2xs'
                        : lockedAtMax
                          ? 'cursor-not-allowed border-[var(--border-warm)] bg-white/60 text-[var(--ink-soft)] opacity-60'
                          : 'border-[var(--border-warm)] bg-white text-[var(--ink)] hover:border-teal-600/40 hover:bg-teal-50/40'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      disabled={isDisabled}
                      onChange={() => handleToggleUnit(unit.id)}
                      aria-label={`Unit ${unit.unitNumber}: ${unit.title}`}
                      className="mt-1 h-4 w-4 shrink-0 accent-teal-700"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold">
                        <span aria-hidden="true">{unit.emoji}</span>
                        <span>Unit {unit.unitNumber}</span>
                        <span className="role-slate rounded border px-1.5 py-0.5 font-mono text-[10px]">
                          {unit.standards}
                        </span>
                      </span>
                      <span className="mt-0.5 block text-xs font-semibold leading-snug text-[var(--ink-muted)]">
                        {unit.title}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* 3. Problem Count + Seed + Answer Key Toggle */}
          <div className="flex flex-wrap items-end justify-between gap-3 border-t border-[var(--border-warm)] pt-3">
            <div>
              <div className="mb-1 text-[11px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                3. Problem Count
              </div>
              <div className="inline-flex flex-wrap gap-0.5 rounded-xl border border-[var(--border-warm)] bg-white p-0.5 text-xs font-bold">
                {([4, 6, 8] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={count === n}
                    onClick={() => handleSelectCount(n)}
                    className={`min-h-[44px] rounded-lg px-3 py-1 transition sm:px-3.5 ${
                      count === n ? 'bg-slate-800 text-white' : 'text-[var(--ink-soft)] hover:bg-slate-100'
                    }`}
                  >
                    {n} Problems
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="tabular-nums rounded-lg border border-[var(--border-warm)] bg-white px-2.5 py-2 font-mono text-[11px] font-bold text-[var(--ink-soft)]">
                Set #{seed}
              </span>
              <button
                type="button"
                onClick={handleShuffle}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink)] hover:bg-slate-50"
              >
                <Shuffle className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                <span>Shuffle Set</span>
              </button>
              <button
                type="button"
                aria-pressed={showKey}
                onClick={() => {
                  playSound('click');
                  setShowKey((v) => !v);
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-white px-3 text-xs font-extrabold text-[var(--ink-muted)] hover:bg-slate-50"
              >
                {showKey ? (
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{showKey ? 'Hide Answer Key' : 'Show Answer Key'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Share Actions */}
        <div className="no-print grid grid-cols-1 gap-2.5 @min-[640px]:flex @min-[640px]:flex-wrap @min-[640px]:items-center">
          <button
            type="button"
            onClick={() => void handleCopyLink()}
            className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-extrabold transition @min-[640px]:w-auto ${
              copiedLink
                ? 'bg-emerald-700 text-white'
                : 'border-2 border-teal-700 bg-teal-50 text-teal-950 hover:bg-teal-100'
            }`}
          >
            {copiedLink ? (
              <Check className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Link2 className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{copiedLink ? 'Link Copied!' : 'Copy Link'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playSound('click');
              setQrOpen(true);
            }}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border-2 border-indigo-600 bg-indigo-50 px-4 text-sm font-extrabold text-indigo-950 transition hover:bg-indigo-100 @min-[640px]:w-auto"
          >
            <QrCode className="h-4 w-4" aria-hidden="true" />
            <span>Show QR Code</span>
          </button>

          <span className="text-xs font-medium text-[var(--ink-soft)]">
            {packet.subtitle}
          </span>
        </div>

        {/* Preview Cards */}
        <div
          className={`grid gap-2.5 @min-[640px]:grid-cols-2 ${
            packet.problems.length === 6 ? '@min-[1280px]:grid-cols-3' : ''
          }`}
        >
          {packet.problems.map((p) => (
            <div
              key={p.id}
              className="flex min-w-0 flex-col justify-between gap-2 rounded-2xl border border-[var(--border-warm)] bg-[#fffdf9] p-3.5"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-extrabold text-[var(--ink-soft)]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="role-slate rounded-md border px-1.5 py-0.5 tabular-nums">
                      #{p.number}
                    </span>
                    <span className="role-amber rounded-md border px-1.5 py-0.5">
                      Unit {p.unitNumber}
                    </span>
                    <span>{p.unitTitle}</span>
                  </div>
                  <span className="role-indigo rounded-md border px-1.5 py-0.5 font-mono text-[10px]">
                    {p.standard}
                  </span>
                </div>
                <p className="mt-2 text-sm font-bold leading-snug text-[var(--ink)]">{p.prompt}</p>
                {p.choices && (
                  <div className="mt-2 flex flex-wrap gap-1.5 text-xs font-bold text-[var(--ink-muted)]">
                    {p.choices.map((c) => (
                      <span
                        key={c}
                        className="rounded-lg border border-[var(--border-warm)] bg-white px-2 py-0.5"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {showKey && (
                <div className="mt-1 space-y-1 border-t border-[var(--border-warm)] pt-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                      Answer
                    </span>
                    <span className="role-emerald tabular-nums rounded-lg border px-2.5 py-0.5 text-xs font-black">
                      {p.expectedDisplay}
                    </span>
                  </div>
                  <p className="text-[11px] font-medium text-[var(--ink-muted)]">
                    <strong>Strategy:</strong> {p.hint}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <QrShareModal
        open={qrOpen}
        url={shareUrl}
        title={qrTitle}
        subtitle={qrSubtitle}
        onClose={() => setQrOpen(false)}
      />

      {printing && typeof document !== 'undefined'
        ? createPortal(<ReviewPacketPrintSheet packet={packet} />, document.body)
        : null}
    </main>
  );
}
