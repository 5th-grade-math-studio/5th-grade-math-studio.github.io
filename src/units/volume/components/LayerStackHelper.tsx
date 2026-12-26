import { getLayerStackTable, type CompositeVolumeSolution, type PrismDims } from '../../../math/volume.ts';

interface LayerStackHelperProps {
  tab: 'prism' | 'composite';
  dims: PrismDims;
  compSol: CompositeVolumeSolution;
  mode: 'demo' | 'guided' | 'peek';
  activeStep?: number;
  solved?: boolean;
  spotlightKey?: string | number | null;
  revealedLayers?: number;
  hiddenGroups?: Set<'A' | 'B'>;
  onSelectLayer?: (layers: number, cubes: number) => void;
  onSelectGroup?: (group: 'A' | 'B' | 'total', value: number) => void;
  onHide?: () => void;
}

export function LayerStackHelper({
  tab,
  dims,
  compSol,
  mode,
  activeStep = 0,
  solved = false,
  spotlightKey = null,
  revealedLayers,
  hiddenGroups,
  onSelectLayer,
  onSelectGroup,
  onHide,
}: LayerStackHelperProps) {
  const rows = getLayerStackTable(dims);
  const title = tab === 'prism' ? 'Layer Stack' : 'Prism Parts';

  return (
    <aside
      aria-label={title}
      className="flex flex-col rounded-2xl border-2 border-amber-300 bg-[#fffdf8] p-2.5 shadow-xs sm:p-3"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-sm font-extrabold text-amber-950">{title}</h2>
        {onHide && (
          <button
            type="button"
            onClick={onHide}
            className="min-h-[44px] rounded-lg border border-amber-400 bg-white px-2.5 py-1 text-[11px] font-extrabold text-amber-950 hover:bg-amber-50 focus-visible:ring-3 focus-visible:ring-teal-700/45"
          >
            Hide
          </button>
        )}
      </div>

      {mode === 'peek' ? (
        <div className="grid grid-cols-1 gap-1.5">
          {(tab === 'prism'
            ? [
                '1. Base Layer (B) = l × w',
                '2. Total Volume = B × h',
                '3. Each stacked layer adds B unit cubes',
              ]
            : [
                '1. Split shape into Prism A and Prism B',
                '2. Volume of each = l × w × h',
                '3. Total Volume = Volume A + Volume B',
              ]
          ).map((guide) => (
            <div
              key={guide}
              className="rounded-xl border border-[var(--border-warm)] bg-white px-2.5 py-2 text-xs font-bold text-[var(--ink)] @min-[1024px]:px-3"
            >
              {guide}
            </div>
          ))}
        </div>
      ) : tab === 'prism' ? (
        <div className="grid grid-cols-2 gap-1.5 @min-[1024px]:grid-cols-1">
          {rows.map(({ layers, cubes }) => {
            const isGuidedLocked = mode === 'guided' && !solved && activeStep === 0 && layers > 1;
            const isExploreHidden =
              mode === 'demo' && revealedLayers !== undefined && layers > revealedLayers;
            const showValue = !isGuidedLocked && !isExploreHidden;

            const isTargetRow =
              mode === 'guided' &&
              !solved &&
              ((activeStep === 0 && layers === 1) || (activeStep === 1 && layers === dims.h));
            const isSpotlit = spotlightKey === layers - 1;
            const clickable = Boolean(onSelectLayer) && !isGuidedLocked;

            return (
              <button
                key={layers}
                type="button"
                disabled={!clickable}
                onClick={() => onSelectLayer?.(layers, cubes)}
                className={`tabular-nums flex min-h-[44px] w-full items-center justify-between gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition focus-visible:ring-3 focus-visible:ring-teal-700/45 @min-[1024px]:px-3 @min-[1024px]:text-sm ${
                  isSpotlit
                    ? 'border-indigo-500 bg-indigo-100 text-indigo-950 ring-2 ring-indigo-300'
                    : isTargetRow
                      ? 'border-emerald-500 bg-emerald-100 text-emerald-950 shadow-xs'
                      : isGuidedLocked
                        ? 'border-dashed border-slate-300 bg-slate-50/80 text-slate-500'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink)]'
                } ${clickable ? 'cursor-pointer hover:border-teal-500 hover:bg-teal-50/60' : 'cursor-default'}`}
              >
                <span>
                  {layers} {layers === 1 ? 'layer' : 'layers'}
                </span>
                <span className="font-black">
                  {showValue ? `= ${cubes}` : '= ?'}
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-1.5">
          {(
            [
              {
                key: 'A' as const,
                label: `Prism A (${compSol.prismA.l}×${compSol.prismA.w}×${compSol.prismA.h})`,
                value: compSol.volA,
                stepIdx: 0,
              },
              {
                key: 'B' as const,
                label: `Prism B (${compSol.prismB.l}×${compSol.prismB.w}×${compSol.prismB.h})`,
                value: compSol.volB,
                stepIdx: 1,
              },
              {
                key: 'total' as const,
                label:
                  mode === 'guided' && !solved && activeStep < 2
                    ? 'A + B'
                    : `${compSol.volA} + ${compSol.volB}`,
                value: compSol.totalVolume,
                stepIdx: 2,
              },
            ] as const
          ).map((item) => {
            const isGuidedLocked =
              mode === 'guided' && !solved && item.stepIdx > activeStep;
            const isExploreHidden =
              mode === 'demo' &&
              hiddenGroups !== undefined &&
              (item.key === 'total'
                ? hiddenGroups.has('A') || hiddenGroups.has('B')
                : hiddenGroups.has(item.key));
            const showValue = !isGuidedLocked && !isExploreHidden;

            const isTargetRow =
              mode === 'guided' && !solved && item.stepIdx === activeStep;
            const isSpotlit = spotlightKey === item.key;
            const clickable = Boolean(onSelectGroup) && !isGuidedLocked;

            return (
              <button
                key={item.key}
                type="button"
                disabled={!clickable}
                onClick={() => onSelectGroup?.(item.key, item.value)}
                className={`tabular-nums flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition focus-visible:ring-3 focus-visible:ring-teal-700/45 @min-[1024px]:px-3 @min-[1024px]:text-sm ${
                  isSpotlit
                    ? item.key === 'B'
                      ? 'border-amber-500 bg-amber-100 text-amber-950 ring-2 ring-amber-300'
                      : 'border-emerald-600 bg-emerald-100 text-emerald-950 ring-2 ring-emerald-300'
                    : isTargetRow
                      ? 'border-emerald-500 bg-emerald-100 text-emerald-950 shadow-xs'
                      : isGuidedLocked
                        ? 'border-dashed border-slate-300 bg-slate-50/80 text-slate-500'
                        : 'border-[var(--border-warm)] bg-white text-[var(--ink)]'
                } ${clickable ? 'cursor-pointer hover:border-teal-500 hover:bg-teal-50/60' : 'cursor-default'}`}
              >
                <span className="truncate">{item.label}</span>
                <span className="shrink-0 font-black">
                  {showValue ? `= ${item.value}` : '= ?'}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <p className="mt-2 text-[11px] font-medium leading-snug text-amber-950/90">
        {mode === 'guided'
          ? 'Green = active step. Tap to fill your answer, then press Check!'
          : mode === 'demo'
            ? tab === 'prism'
              ? 'Tap any layer to spotlight or reveal it on the prism.'
              : 'Tap Prism A or B to spotlight or reveal it on the figure.'
            : 'Quick formula guide while you sprint.'}
      </p>
    </aside>
  );
}
