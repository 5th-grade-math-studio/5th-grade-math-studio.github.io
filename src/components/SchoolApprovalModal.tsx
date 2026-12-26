import { useEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { ArrowRight, BookOpenCheck, CheckCircle2, Printer, ShieldCheck, X } from 'lucide-react';
import { useClassroom } from '../context/ClassroomContext.tsx';
import {
  GRADE_LIST,
  getCurriculumTotals,
  getGradeCurriculum,
  type GradeCurriculum,
  type GradeId,
} from '../data/curriculum.ts';

type ModalTab = 'privacy' | 'standards' | 'playbook';

interface SchoolApprovalModalProps {
  open: boolean;
  initialGrade?: GradeId;
  onClose: () => void;
  onNavigate: (path: string, params?: Record<string, string>) => void;
}

interface StandardRow {
  key: string;
  unitLabel: string;
  title: string;
  standards: string;
  skills: string;
  path: string;
}

function getGradeStandardsRows(curriculum: GradeCurriculum): StandardRow[] {
  const rows: StandardRow[] = [];
  for (const unit of curriculum.units) {
    for (const studio of unit.studios) {
      rows.push({
        key: studio.path,
        unitLabel: `Unit ${unit.unitNumber}`,
        title: studio.title,
        standards: studio.standardsFull,
        skills: studio.skillsSummary,
        path: studio.path,
      });
    }
  }
  return rows;
}

const PRIVACY_ITEMS = [
  { title: 'Zero Accounts or PII', detail: 'No logins, student names, emails, profiles, rosters, or persistent identifiers.' },
  { title: 'Zero Client Storage', detail: 'Never writes to localStorage, sessionStorage, IndexedDB, Cache API, or cookies.' },
  { title: 'Zero Analytics or Trackers', detail: 'No third-party beacons, ad scripts, telemetry, or error-reporting SDKs.' },
  {
    title: 'Zero Third-Party Assets',
    detail:
      'Core studios run 100% client-side at elementarymath.org with all fonts, icons, SVGs, Web Audio chimes, and Speech Synthesis bundled locally—zero third-party domains, zero CDNs, zero Google Fonts, and zero analytics beacons.',
  },
  {
    title: 'Strict Content Security Policy',
    detail:
      "Production builds enforce script-src 'self', style-src 'self', frame-ancestors 'none', object-src 'none', form-action 'none', SHA-384 Subresource Integrity, and connect-src 'none' by default. Even when optional Story & PDF downloads are enabled, only first-party api.elementarymath.org is used alongside elementarymath.org, so school IT only needs to allow *.elementarymath.org.",
  },
  { title: 'HTTPS & Transport Security', detail: 'Served over TLS 1.3 with forced HTTPS redirect, 1-year HSTS (preload), no-referrer, X-Frame-Options: DENY, X-Content-Type-Options: nosniff, and locked-down Permissions-Policy.' },
];

const OPTIONAL_SERVICE_DISCLOSURE =
  "When enabled at build time, the optional \"Remix this story\", \"Word Problem & PDF Studio\", and \"Download PDF\" tools communicate only with first-party api.elementarymath.org alongside elementarymath.org—school IT only needs to allow *.elementarymath.org (zero third-party domains, zero CDNs, zero Google Fonts, zero analytics beacons). Requests send only structured math parameters (grade, CCSS standard, numbers, operation summary) and theme/reading-level chips using credentials: 'omit', with zero student PII, zero logins, zero cookies, zero client storage, and zero database or request-body persistence. When unconfigured, connect-src 'none' is enforced and all built-in stories and browser printing work 100% offline.";

function ItSummaryPrintSheet() {
  const totals = getCurriculumTotals(GRADE_LIST);
  return (
    <div id="print-worksheet-root" className="print-only mx-auto bg-white p-1.5 text-slate-900">
      <div className="border-b-2 border-slate-900 pb-1">
        <h1 className="text-sm font-black leading-tight">Elementary Math — School IT &amp; Privacy Approval Summary</h1>
        <p className="text-[9px] font-semibold leading-tight text-slate-700">
          Public URL: elementarymath.org (HTTPS / TLS 1.3) · Cost: $0/month · {totals.gradeRangeLabel} CCSS Math ·{' '}
          {totals.unitCount} Units / {totals.studioCount} Studios
        </p>
      </div>

      <section className="mt-1">
        <h2 className="text-[9.5px] font-black uppercase tracking-wide text-slate-900">Privacy &amp; Security Architecture</h2>
        <div className="mt-0.5 grid grid-cols-3 gap-1 text-[8px]">
          {PRIVACY_ITEMS.map((item) => (
            <div key={item.title} className="rounded border border-slate-300 px-1.5 py-0.5">
              <div className="font-extrabold leading-tight text-slate-900">✓ {item.title}</div>
              <div className="text-[7px] leading-[1.15] text-slate-700">{item.detail}</div>
            </div>
          ))}
        </div>
        <p className="mt-0.5 text-[7.5px] font-semibold leading-tight text-slate-700">
          FERPA &amp; COPPA Alignment: Because zero student records or personal data are collected, transmitted, or stored,
          the site operates strictly as a stateless, zero-data instructional manipulative. Automated CI security tests verify
          this policy on every build.
        </p>
        <p className="mt-0.5 text-[7.5px] leading-tight text-slate-700">
          <strong>Optional Stateless Story &amp; PDF Service:</strong> {OPTIONAL_SERVICE_DISCLOSURE}
        </p>
        <div className="mt-0.5 rounded border border-slate-300 bg-slate-50 px-1.5 py-0.5 text-[7.5px] leading-tight text-slate-700">
          <strong className="text-slate-900">Classroom Controls:</strong>{' '}
          <span>
            <strong>Locked Student Exit Tickets (&amp;go=1):</strong> Student links lock into Student Check mode, hiding
            Teacher Builder, Print/PDF export, and Answer Keys even if a student removes &amp;go=1 or edits the URL hash
            in-tab.
          </span>{' '}
          <span>
            <strong>Classroom-Safe Scratch Pad (Focus Mode &amp; &amp;pad=off):</strong> Strictly in-memory mouse and
            touchscreen canvas (zero storage, zero image uploads). In Exit Ticket Focus Mode, it uses graph paper, a
            2-color fine pencil (Slate &amp; Teal), docked-only positioning, and auto-clears on close or next problem;
            teachers can also toggle Scratch Pad Off (sticky &amp;pad=off) to hide it everywhere in-tab even if edited
            out of the hash.
          </span>
        </div>
      </section>

      <section className="mt-1">
        <h2 className="text-[9.5px] font-black uppercase tracking-wide text-slate-900">
          {totals.gradeRangeLabel} CCSS Curriculum Alignment ({totals.unitCount} Units · {totals.studioCount} Studios)
        </h2>
        <div className="mt-0.5 grid grid-cols-2 gap-x-2.5 gap-y-1">
          {GRADE_LIST.map((grade) => {
            const rows = getGradeStandardsRows(grade);
            return (
              <div key={grade.grade}>
                <h3 className="text-[8.5px] font-black leading-tight text-slate-900">
                  {grade.label} ({grade.units.length} Units · {rows.length} Studios)
                </h3>
                <table className="w-full border-collapse text-[7px] leading-[1.15]">
                  <thead>
                    <tr className="border-b border-slate-400 text-left">
                      <th className="py-[1px] pr-1 font-black whitespace-nowrap">Unit</th>
                      <th className="py-[1px] pr-1 font-black">Studio</th>
                      <th className="py-[1px] font-black">CCSS Standards</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={row.key} className="border-b border-slate-200">
                        <td className="py-[0.5px] pr-1 font-bold whitespace-nowrap">{row.unitLabel}</td>
                        <td className="py-[0.5px] pr-1 font-semibold">{row.title}</td>
                        <td className="py-[0.5px] font-mono text-slate-700">{row.standards}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mt-1 border-t border-slate-300 pt-0.5 text-[7.5px] leading-tight text-slate-600">
        <strong>Accessibility &amp; Accommodations:</strong> Keyboard navigation, Class Display projector mode (20px scaled
        contrast), built-in on-screen numeric keypad, local browser Read Aloud (Speech Synthesis), and 1-click printable
        practice worksheets with Page-2 Answer Keys.
      </section>
    </div>
  );
}

export function SchoolApprovalModal({
  open,
  initialGrade = 5,
  onClose,
  onNavigate,
}: SchoolApprovalModalProps) {
  const { playSound } = useClassroom();
  const [tab, setTab] = useState<ModalTab>('privacy');
  const [standardsGrade, setStandardsGrade] = useState<GradeId>(initialGrade);
  const [printingItSheet, setPrintingItSheet] = useState(false);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    setStandardsGrade(initialGrade);
  }, [open, initialGrade]);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.documentElement.classList.add('modal-open');
    contentRef.current?.scrollTo({ top: 0 });

    const focusTarget = closeButtonRef.current ?? dialogRef.current;
    if (focusTarget) {
      focusTarget.focus();
    }

    const getFocusableElements = (): HTMLElement[] => {
      const dialog = dialogRef.current;
      if (!dialog) return [];
      const candidates = dialog.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      return Array.from(candidates).filter(
        (el) => el.offsetParent !== null || el === document.activeElement
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab') return;

      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusables = getFocusableElements();
      if (focusables.length === 0) {
        e.preventDefault();
        dialog.focus();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (e.shiftKey) {
        if (active === first || !dialog.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (active === last || !dialog.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.documentElement.classList.remove('modal-open');
      window.removeEventListener('keydown', onKeyDown);
      const opener = previousFocusRef.current;
      previousFocusRef.current = null;
      if (opener && opener.isConnected) {
        opener.focus();
      }
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    contentRef.current?.scrollTo({ top: 0 });
  }, [open, tab, standardsGrade]);

  const handlePrintSummary = () => {
    playSound('click');
    flushSync(() => setPrintingItSheet(true));
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
    window.setTimeout(() => setPrintingItSheet(false), 300);
  };

  if (!open) return null;

  const modalOverlay = (
    <div
      className="no-print fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-xs sm:items-center sm:p-5"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="approval-modal-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[calc(100dvh-1rem)] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border-2 border-[var(--border-warm)] bg-[#fffdf9] shadow-2xl focus:outline-none sm:max-h-[88dvh] sm:rounded-3xl"
      >
        {/* Header */}
        <div className="shrink-0 border-b border-[var(--border-warm)] bg-white px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-extrabold leading-none text-emerald-900 sm:text-xs">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Zero-Data · FERPA &amp; COPPA-Friendly</span>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrintSummary}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-teal-600/30 bg-teal-50 px-3 py-2 text-xs font-extrabold text-teal-900 transition hover:bg-teal-100"
              >
                <Printer className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Print 1-Page IT Summary</span>
                <span className="sm:hidden">Print</span>
              </button>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label="Close Teachers and School IT dialog"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--border-warm)] bg-white text-[var(--ink-muted)] hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          <h2 id="approval-modal-title" className="mt-1.5 text-lg font-black leading-snug text-[var(--ink)] sm:text-xl">
            For Teachers &amp; School IT
          </h2>
        </div>

        {/* Tabs */}
        <div className="shrink-0 border-b border-[var(--border-warm)] bg-[var(--surface-strip)] px-3 py-2 sm:px-6">
          <div role="tablist" aria-label="Approval packet sections" className="grid grid-cols-3 gap-1.5 sm:inline-flex">
            {(
              [
                { id: 'privacy', label: 'Privacy & IT', full: 'Privacy & IT Security' },
                { id: 'standards', label: 'Standards', full: 'CCSS Standards Map' },
                { id: 'playbook', label: 'Playbook', full: '2-Minute Teacher Playbook' },
              ] as Array<{ id: ModalTab; label: string; full: string }>
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                onClick={() => {
                  playSound('click');
                  setTab(item.id);
                }}
                className={`min-h-[44px] rounded-xl px-3 py-2 text-xs font-extrabold transition ${
                  tab === item.id
                    ? 'bg-slate-800 text-white shadow-xs'
                    : 'bg-white text-[var(--ink-muted)] hover:bg-slate-100'
                }`}
              >
                <span className="sm:hidden">{item.label}</span>
                <span className="hidden sm:inline">{item.full}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div
          ref={contentRef}
          tabIndex={0}
          aria-label="Approval packet details"
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/50 focus-visible:ring-inset sm:p-6"
        >
          {tab === 'privacy' && (
            <div className="space-y-4">
              <p className="text-xs font-medium leading-relaxed text-[var(--ink-muted)] sm:text-sm">
                <strong>Elementary Math</strong> (<span className="font-bold text-teal-800">elementarymath.org</span>) is
                designed specifically for strict school networks and district privacy reviews. Core math studios, Speech
                Synthesis, and Web Audio run 100% client-side with zero student PII, zero logins, and zero client storage.
              </p>

              <div className="grid gap-3 sm:grid-cols-2">
                {PRIVACY_ITEMS.map((item) => (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 shadow-2xs"
                  >
                    <div className="flex items-center gap-2 text-sm font-black text-emerald-900">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{item.title}</span>
                    </div>
                    <p className="mt-1 text-xs font-medium leading-relaxed text-[var(--ink-muted)]">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5 text-xs leading-relaxed text-slate-800 sm:text-sm">
                <div className="font-black text-slate-900">Optional Stateless Story &amp; PDF Service</div>
                <p className="mt-1 font-medium text-[var(--ink-muted)]">{OPTIONAL_SERVICE_DISCLOSURE}</p>
              </div>

              <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-3.5 text-xs leading-relaxed text-slate-800 sm:text-sm">
                <div className="font-black text-slate-900">Classroom Controls</div>
                <ul className="mt-1.5 list-disc space-y-1.5 pl-4 font-medium text-[var(--ink-muted)]">
                  <li>
                    <strong className="text-slate-900">Locked Student Exit Tickets (&amp;go=1):</strong> Student links
                    generated from the Exit Ticket Builder lock into Student Check mode, hiding the Teacher Builder,
                    Print/PDF export, and Answer Keys even if a student removes{' '}
                    <code className="rounded bg-white/80 px-1 py-0.5 font-mono text-[11px]">&amp;go=1</code> or edits the
                    URL hash in-tab.
                  </li>
                  <li>
                    <strong className="text-slate-900">Classroom-Safe Scratch Pad (Focus Mode &amp; &amp;pad=off):</strong>{' '}
                    Strictly in-memory mouse and touchscreen drawing canvas (zero storage, zero image uploads). In Exit
                    Ticket <strong>Focus Mode</strong>, it uses graph paper, a 2-color fine pencil (Slate &amp; Teal),
                    docked-only positioning (no floating window), and auto-clears when closed or when advancing to the
                    next problem. Teachers can also toggle Scratch Pad <strong>Off</strong> on student Exit Ticket links
                    (sticky <code className="rounded bg-white/80 px-1 py-0.5 font-mono text-[11px]">&amp;pad=off</code>),
                    hiding the Scratch Pad everywhere in-tab even if{' '}
                    <code className="rounded bg-white/80 px-1 py-0.5 font-mono text-[11px]">&amp;pad=off</code> is
                    edited out of the hash.
                  </li>
                </ul>
              </div>

              <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-3.5 text-xs font-semibold leading-relaxed text-teal-950 sm:text-sm">
                <strong>Automated CI Verification:</strong> Every build runs a security test suite verifying zero
                mixed-content URLs, zero external runtime hosts, zero storage/cookie APIs, and strict Content Security
                Policy tags inside the compiled <code className="rounded bg-white/80 px-1 py-0.5 font-mono text-[11px]">dist/index.html</code>.
              </div>
            </div>
          )}

          {tab === 'standards' && (() => {
            const activeCurriculum = getGradeCurriculum(standardsGrade) ?? GRADE_LIST[0];
            const rows = getGradeStandardsRows(activeCurriculum);

            return (
              <div className="space-y-3">
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <div
                    role="tablist"
                    aria-label="Select grade standards"
                    className="inline-flex flex-wrap items-center gap-1 rounded-2xl border border-[var(--border-warm)] bg-[var(--surface-strip)] p-1"
                  >
                    {GRADE_LIST.map((g) => {
                      const isActive = g.grade === standardsGrade;
                      return (
                        <button
                          key={g.grade}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => {
                            playSound('click');
                            setStandardsGrade(g.grade);
                          }}
                          className={`inline-flex min-h-[44px] items-center justify-center rounded-xl border px-3 py-1.5 text-xs font-extrabold transition sm:min-h-[34px] ${
                            isActive
                              ? g.pillActiveCls
                              : 'border-transparent bg-transparent text-[var(--ink-muted)] hover:bg-white hover:text-[var(--ink)]'
                          }`}
                        >
                          {g.label}
                        </button>
                      );
                    })}
                  </div>

                  <p className="text-xs font-medium text-[var(--ink-muted)] tabular-nums">
                    <strong>All {activeCurriculum.units.length} units active</strong> · {rows.length} studios
                  </p>
                </div>

                {/* Mobile stacked cards */}
                <div className="space-y-2.5 sm:hidden">
                  {rows.map((row) => (
                    <div
                      key={row.key}
                      className="rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 shadow-2xs"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="role-slate rounded-md border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide tabular-nums">
                          {row.unitLabel}
                        </span>
                        <span className="role-indigo rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold">
                          {row.standards}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-sm font-black text-[var(--ink)]">{row.title}</h3>
                      <p className="mt-0.5 text-xs font-medium text-[var(--ink-muted)]">{row.skills}</p>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          onClose();
                          onNavigate(row.path);
                        }}
                        className="mt-2.5 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-teal-600/30 bg-teal-50 px-3 py-2 text-xs font-extrabold text-teal-900 hover:bg-teal-100"
                      >
                        Open Studio
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Desktop / tablet table */}
                <div className="hidden overflow-x-auto rounded-2xl border border-[var(--border-warm)] bg-white sm:block">
                  <table className="w-full min-w-[540px] text-left text-xs">
                    <thead className="border-b border-[var(--border-warm)] bg-[var(--surface-strip)] text-[11px] font-extrabold uppercase tracking-wide text-[var(--ink-soft)]">
                      <tr>
                        <th className="px-3 py-2.5">Unit</th>
                        <th className="px-3 py-2.5">Studio / Unit Topic</th>
                        <th className="px-3 py-2.5">CCSS Codes</th>
                        <th className="px-3 py-2.5">Skills</th>
                        <th className="px-3 py-2.5 text-right">Open</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row) => (
                        <tr
                          key={row.key}
                          className="border-t border-[var(--border-warm)]/70 hover:bg-slate-50/70"
                        >
                          <td className="whitespace-nowrap px-3 py-2 font-extrabold text-[var(--ink)] tabular-nums">
                            {row.unitLabel}
                          </td>
                          <td className="px-3 py-2 font-bold text-[var(--ink)]">{row.title}</td>
                          <td className="px-3 py-2">
                            <span className="role-indigo inline-block whitespace-nowrap rounded-md border px-1.5 py-0.5 font-mono text-[11px] font-bold">
                              {row.standards}
                            </span>
                          </td>
                          <td className="px-3 py-2 font-medium text-[var(--ink-muted)]">{row.skills}</td>
                          <td className="px-3 py-2 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                playSound('click');
                                onClose();
                                onNavigate(row.path);
                              }}
                              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-teal-600/30 bg-teal-50 px-2.5 py-1 text-[11px] font-extrabold text-teal-900 hover:bg-teal-100"
                            >
                              Go
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })()}

          {tab === 'playbook' && (
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                {
                  badge: '1 · Smartboard Mini-Lesson',
                  color: 'role-slate',
                  body: 'Open any studio in Sandbox mode and toggle Class Display in the top bar for larger projector typography. Click cells/sliders to reveal steps live with students.',
                },
                {
                  badge: '2 · Google Classroom Links',
                  color: 'role-amber',
                  body: 'Dial in the exact studio problem you want and press Copy Link to paste into Google Classroom. Or open Exit Ticket Builder to share a locked Student Exit Ticket link (&go=1) for a deterministic 3–5 problem check with zero logins (hiding Teacher Builder, Print, and Answer Keys), and choose the Focus Mode / Off Scratch Pad toggle (&pad=off) before copying.',
                },
                {
                  badge: '3 · Paper Practice & Keys',
                  color: 'role-emerald',
                  body: 'Press Print Worksheet in any studio to generate 6–8 freshly created problems on Page 1 (with blank visual models) and a matching Teacher Answer Key on Page 2.',
                },
                {
                  badge: '4 · ELL & IEP Accommodations',
                  color: 'role-indigo',
                  body: 'Use the Read Aloud button (local browser speech synthesis — zero internet required), Story Mode clue highlighting, the on-screen Keypad, and the native mouse/touch Scratch Pad for touch Chromebooks and tablets.',
                },
              ].map((card) => (
                <div key={card.badge} className="rounded-2xl border border-[var(--border-warm)] bg-white p-4">
                  <span className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-extrabold ${card.color}`}>
                    <BookOpenCheck className="h-3.5 w-3.5" />
                    {card.badge}
                  </span>
                  <p className="mt-2 text-xs font-medium leading-relaxed text-[var(--ink-muted)] sm:text-sm">
                    {card.body}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {typeof document !== 'undefined' ? createPortal(modalOverlay, document.body) : modalOverlay}

      {printingItSheet && typeof document !== 'undefined'
        ? createPortal(<ItSummaryPrintSheet />, document.body)
        : null}
    </>
  );
}
