import { useEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { ArrowRight, BookOpenCheck, CheckCircle2, Printer, ShieldCheck, X } from 'lucide-react';
import { useClassroom } from '../context/ClassroomContext.tsx';

type ModalTab = 'privacy' | 'standards' | 'playbook';

interface SchoolApprovalModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (path: string, params?: Record<string, string>) => void;
}

const STANDARDS_ROWS: Array<{
  unit: string;
  studio: string;
  path: string;
  standards: string;
  skills: string;
}> = [
  { unit: 'Unit 1', studio: 'Volume & Composite Prisms', path: '/unit-1/volume', standards: '5.MD.C.3, 5.MD.C.4, 5.MD.C.5', skills: 'Unit cubes, B × h layers, composite rectangular prisms' },
  { unit: 'Unit 2', studio: 'Fractions as Division & Whole × Fraction', path: '/unit-2/fractions-division', standards: '5.NF.B.3, 5.NF.B.4a', skills: 'Equal-share quotients (a ÷ b = a/b), repeated groups' },
  { unit: 'Unit 3', studio: 'Multiply & Divide Fractions', path: '/unit-3/fraction-ops', standards: '5.NF.B.4b, 5.NF.B.5, 5.NF.B.7', skills: 'Area overlap models, scaling (< = >), unit-fraction division' },
  { unit: 'Unit 4', studio: 'Multi-Digit Multiplication', path: '/unit-4/multiply', standards: '5.NBT.B.5', skills: 'Area model partial products & standard algorithm' },
  { unit: 'Unit 4', studio: 'Box Division Studio', path: '/division', standards: '5.NBT.B.6', skills: '3- and 4-digit ÷ 2-digit with difference < divisor check' },
  { unit: 'Unit 5', studio: 'Place Value, Compare & Round', path: '/decimals/place-value', standards: '5.NBT.A.1, 5.NBT.A.3, 5.NBT.A.4', skills: 'Decimal place shifts, length-trap compare, rounding' },
  { unit: 'Unit 5', studio: 'Add & Subtract Decimals', path: '/decimals/add-subtract', standards: '5.NBT.B.7', skills: 'Decimal-aligned columns, regrouping, 10×10 grids' },
  { unit: 'Unit 6', studio: 'Add & Subtract Unlike Fractions', path: '/unit-6/unlike-fractions', standards: '5.NF.A.1, 5.NF.A.2', skills: 'Equivalent bars, common denominators, mixed regrouping' },
  { unit: 'Unit 6', studio: 'Powers of 10 & Exponents', path: '/unit-6/powers-of-10', standards: '5.NBT.A.2, 5.MD.A.1', skills: 'Exponent notation (10¹–10⁴), exact shifts, metric ladder' },
  { unit: 'Unit 6', studio: 'Multiply Decimals', path: '/decimals/multiply', standards: '5.NBT.B.7', skills: '10×10 overlap area grids & multi-digit decimal box models' },
  { unit: 'Unit 6', studio: 'Divide Decimals', path: '/decimals/divide', standards: '5.NBT.B.7', skills: 'Decimal box division, ×10/×100 shift, equal sharing' },
  { unit: 'Unit 7', studio: 'Coordinate Plane & 2D Patterns', path: '/unit-7/coordinate-plane', standards: '5.G.A.1, 5.G.A.2, 5.OA.B.3', skills: 'First-quadrant (x, y) plots, polygons, rule tables' },
];

const PRIVACY_ITEMS = [
  { title: 'Zero Accounts or PII', detail: 'No logins, student names, emails, profiles, rosters, or persistent identifiers.' },
  { title: 'Zero Client Storage', detail: 'Never writes to localStorage, sessionStorage, IndexedDB, Cache API, or cookies.' },
  { title: 'Zero Analytics or Trackers', detail: 'No third-party beacons, ad scripts, telemetry, or error-reporting SDKs.' },
  { title: 'Zero External Network Calls', detail: 'All fonts, icons, SVGs, Web Audio chimes, and Speech Synthesis run locally in-browser.' },
  { title: 'Strict Content Security Policy', detail: "Production builds enforce connect-src 'none', script-src 'self', style-src 'self', frame-ancestors 'none', object-src 'none', form-action 'none', and SHA-384 Subresource Integrity." },
  { title: 'HTTPS & Transport Security', detail: 'Served over TLS 1.3 with forced HTTPS redirect, 1-year HSTS (preload), no-referrer, X-Frame-Options: DENY, X-Content-Type-Options: nosniff, and locked-down Permissions-Policy.' },
];

function ItSummaryPrintSheet() {
  return (
    <div id="print-worksheet-root" className="print-only mx-auto bg-white p-6 text-slate-900">
      <div className="border-b-2 border-slate-900 pb-3">
        <h1 className="text-xl font-black">Elementary Math — School IT &amp; Privacy Approval Summary</h1>
        <p className="mt-1 text-xs font-semibold text-slate-700">
          Public URL: elementarymath.org (HTTPS / TLS 1.3) · Cost: $0/month · Grade 5 CCSS Math
        </p>
      </div>

      <section className="mt-4">
        <h2 className="text-sm font-black uppercase tracking-wide text-slate-900">Privacy &amp; Security Architecture</h2>
        <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
          {PRIVACY_ITEMS.map((item) => (
            <div key={item.title} className="rounded-lg border border-slate-300 p-2">
              <div className="font-extrabold text-slate-900">✓ {item.title}</div>
              <div className="mt-0.5 text-[11px] text-slate-700">{item.detail}</div>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11px] font-semibold text-slate-700">
          FERPA &amp; COPPA Alignment: Because zero student records or personal data are collected, transmitted, or stored,
          the site operates strictly as a stateless, zero-data instructional manipulative. Automated CI security tests verify
          this policy on every build.
        </p>
      </section>

      <section className="mt-4">
        <h2 className="text-sm font-black uppercase tracking-wide text-slate-900">CCSS 5th-Grade Curriculum Alignment (12 Studios)</h2>
        <table className="mt-1.5 w-full border-collapse text-[10px]">
          <thead>
            <tr className="border-b border-slate-400 text-left">
              <th className="py-1 pr-2 font-black">Unit</th>
              <th className="py-1 pr-2 font-black">Studio</th>
              <th className="py-1 pr-2 font-black">CCSS Standards</th>
              <th className="py-1 font-black">Key Skills</th>
            </tr>
          </thead>
          <tbody>
            {STANDARDS_ROWS.map((row) => (
              <tr key={row.path} className="border-b border-slate-200">
                <td className="py-1 pr-2 font-bold">{row.unit}</td>
                <td className="py-1 pr-2 font-bold">{row.studio}</td>
                <td className="py-1 pr-2 font-mono">{row.standards}</td>
                <td className="py-1 text-slate-700">{row.skills}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="mt-4 border-t border-slate-300 pt-2 text-[10px] text-slate-600">
        <strong>Accessibility &amp; Accommodations:</strong> Keyboard navigation, Class Display projector mode (20px scaled
        contrast), built-in on-screen numeric keypad, local browser Read Aloud (Speech Synthesis), and 1-click printable
        practice worksheets with Page-2 Answer Keys.
      </section>
    </div>
  );
}

export function SchoolApprovalModal({ open, onClose, onNavigate }: SchoolApprovalModalProps) {
  const { playSound } = useClassroom();
  const [tab, setTab] = useState<ModalTab>('privacy');
  const [printingItSheet, setPrintingItSheet] = useState(false);
  const contentRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    document.documentElement.classList.add('modal-open');
    contentRef.current?.scrollTo({ top: 0 });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.documentElement.classList.remove('modal-open');
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    contentRef.current?.scrollTo({ top: 0 });
  }, [open, tab]);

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
        role="dialog"
        aria-modal="true"
        aria-labelledby="approval-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[calc(100dvh-1rem)] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border-2 border-[var(--border-warm)] bg-[#fffdf9] shadow-2xl sm:max-h-[88dvh] sm:rounded-3xl"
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
        <div ref={contentRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
          {tab === 'privacy' && (
            <div className="space-y-4">
              <p className="text-xs font-medium leading-relaxed text-[var(--ink-muted)] sm:text-sm">
                <strong>Elementary Math</strong> (<span className="font-bold text-teal-800">elementarymath.org</span>) is
                designed specifically for strict school networks and district privacy reviews. Everything runs 100%
                client-side with no backend database, no accounts, and no outbound network calls.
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

              <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-3.5 text-xs font-semibold leading-relaxed text-teal-950 sm:text-sm">
                <strong>Automated CI Verification:</strong> Every build runs a security test suite verifying zero
                mixed-content URLs, zero external runtime hosts, zero storage/cookie APIs, and strict Content Security
                Policy tags inside the compiled <code className="rounded bg-white/80 px-1 py-0.5 font-mono text-[11px]">dist/index.html</code>.
              </div>
            </div>
          )}

          {tab === 'standards' && (
            <div className="space-y-3">
              <p className="text-xs font-medium text-[var(--ink-muted)] sm:text-sm">
                All <strong>12 interactive studios</strong> map directly to 5th-Grade Common Core State Standards
                (CCSS). Tap any studio to open it right away.
              </p>

              {/* Mobile stacked cards */}
              <div className="space-y-2.5 sm:hidden">
                {STANDARDS_ROWS.map((row) => (
                  <div
                    key={row.path}
                    className="rounded-2xl border border-[var(--border-warm)] bg-white p-3.5 shadow-2xs"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="role-slate rounded-md border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide">
                        {row.unit}
                      </span>
                      <span className="role-indigo rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold">
                        {row.standards}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-black text-[var(--ink)]">{row.studio}</h3>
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
                      <th className="px-3 py-2.5">Studio</th>
                      <th className="px-3 py-2.5">CCSS Codes</th>
                      <th className="px-3 py-2.5">Skills</th>
                      <th className="px-3 py-2.5 text-right">Open</th>
                    </tr>
                  </thead>
                  <tbody>
                    {STANDARDS_ROWS.map((row) => (
                      <tr key={row.path} className="border-t border-[var(--border-warm)]/70 hover:bg-slate-50/70">
                        <td className="whitespace-nowrap px-3 py-2 font-extrabold text-[var(--ink)]">{row.unit}</td>
                        <td className="px-3 py-2 font-bold text-[var(--ink)]">{row.studio}</td>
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
          )}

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
                  body: 'Dial in the exact problem you want, press Copy Link, and paste it into Google Classroom. Or open Exit Ticket Builder to share a deterministic 3–5 problem check with zero logins.',
                },
                {
                  badge: '3 · Paper Practice & Keys',
                  color: 'role-emerald',
                  body: 'Press Print Worksheet in any studio to generate 6–8 freshly created problems on Page 1 (with blank visual models) and a matching Teacher Answer Key on Page 2.',
                },
                {
                  badge: '4 · ELL & IEP Accommodations',
                  color: 'role-indigo',
                  body: 'Use the Read Aloud button (local browser speech synthesis — zero internet required), Story Mode clue highlighting, and the on-screen Keypad for touch Chromebooks.',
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
