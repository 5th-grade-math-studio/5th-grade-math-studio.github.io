import { renderG3Visual } from './renderG3Visual.tsx';
import { renderG4Visual } from './renderG4Visual.tsx';
import { renderG5Visual } from './renderG5Visual.tsx';
import { renderK2Visual } from './renderK2Visual.tsx';
import type { WorksheetSpec, WorksheetVisual } from './types.ts';

export function ProblemVisual({ visual }: { visual: WorksheetVisual }) {
  switch (visual.kind) {
    case 'ten-frame':
    case 'number-bond':
    case 'base-ten-chart':
    case 'open-number-line':
    case 'coin-tray':
    case 'clock-face':
    case 'ruler-measure':
    case 'k2-compare':
    case 'k2-shape-diagram':
      return renderK2Visual(visual);

    case 'g3-equal-groups':
    case 'g3-scaled-graphs':
    case 'g3-area-multiplication':
    case 'g3-add-sub-1000':
    case 'g3-multiplication-division':
    case 'g3-fractions-number-line':
    case 'g3-measurement-time':
    case 'g3-shapes-perimeter':
      return renderG3Visual(visual);

    case 'g4-factors-multiples':
    case 'g4-fraction-equivalence':
    case 'g4-fraction-operations':
    case 'g4-place-value-decimals':
    case 'g4-comparison-measurement':
    case 'g4-multi-digit-ops':
    case 'g4-angles-shapes':
      return renderG4Visual(visual);

    case 'box-division':
    case 'whole-multiply':
    case 'powers-of-ten':
    case 'decimals-place-value':
    case 'decimals-add-sub':
    case 'decimals-multiply':
    case 'decimals-divide':
    case 'fractions-division':
    case 'fractions-ops':
    case 'fractions-unlike':
    case 'volume':
    case 'coordinate-plane':
      return renderG5Visual(visual);
  }
}

export function WorksheetPrintLayout({ spec }: { spec: WorksheetSpec }) {
  return (
    <div id="print-worksheet-root" className="print-only bg-white text-slate-900">
      {/* PAGE 1: STUDENT PRACTICE SHEET */}
      <section aria-label="Student Practice Sheet">
        <header className="mb-3 border-b-2 border-slate-800 pb-2">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-lg font-black tracking-tight text-slate-950">{spec.title}</h1>
              <p className="text-xs font-semibold text-slate-600">{spec.subtitle}</p>
            </div>
            <div className="flex gap-4 text-xs font-bold text-slate-800">
              <span>
                Name: <span className="inline-block w-32 border-b border-slate-700" />
              </span>
              <span>
                Date: <span className="inline-block w-20 border-b border-slate-700" />
              </span>
            </div>
          </div>
          <p className="mt-1.5 text-xs font-medium text-slate-700">
            <strong>Directions:</strong> {spec.directions}
          </p>
        </header>

        <div className="grid grid-cols-2 gap-3">
          {spec.problems.map((prob, index) => (
            <article
              key={prob.id}
              className="print-card rounded-xl border border-slate-400 bg-white p-2.5"
            >
              <div className="flex items-baseline gap-1.5 text-xs font-extrabold text-slate-900">
                <span className="tabular-nums inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-slate-700 text-[11px]">
                  {index + 1}
                </span>
                <span className="tabular-nums leading-snug">{prob.prompt}</span>
              </div>
              <ProblemVisual visual={prob.visual} />
            </article>
          ))}
        </div>
      </section>

      {/* PAGE 2: TEACHER ANSWER KEY */}
      <section aria-label="Teacher Answer Key" className="print-page-break">
        <header className="mb-3 border-b-2 border-slate-800 pb-2">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <h2 className="text-lg font-black tracking-tight text-slate-950">
                Teacher Answer Key — {spec.title}
              </h2>
              <p className="text-xs font-semibold text-slate-600">{spec.subtitle}</p>
            </div>
            <span className="rounded-md border border-slate-400 bg-slate-100 px-2 py-0.5 text-[11px] font-extrabold text-slate-800 print-swatch">
              Page 2 · Key
            </span>
          </div>
        </header>

        <div className="grid grid-cols-1 gap-2.5">
          {spec.problems.map((prob, index) => (
            <article
              key={prob.id}
              className="print-card rounded-xl border border-slate-300 bg-white px-3 py-2"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="text-xs font-bold text-slate-800">
                  <span className="tabular-nums mr-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full border border-slate-700 text-[11px] font-extrabold">
                    {index + 1}
                  </span>
                  <span className="tabular-nums">{prob.prompt}</span>
                </div>
                <div className="tabular-nums rounded border border-slate-400 bg-slate-100 px-2 py-0.5 text-xs font-black text-slate-950 print-swatch">
                  Answer: {prob.answer}
                </div>
              </div>
              <p className="tabular-nums mt-1 pl-6 text-[11px] font-medium text-slate-700">
                <strong>Steps:</strong> {prob.stepsSummary}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
