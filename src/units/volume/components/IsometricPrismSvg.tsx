import type { UnitCubeCoord } from '../../../math/volume.ts';

interface IsometricPrismSvgProps {
  cubes: UnitCubeCoord[];
  /** For single-prism mode: highlight layers 0..visibleLayers-1 (undefined = show all) */
  visibleLayers?: number;
  highlightLayer?: number | null;
  /** For composite mode: offset Prism B visually apart */
  splitApart?: boolean;
  /** Optional footprint dimensions to draw an empty dashed base grid when 0 layers are visible */
  footprintDims?: { l: number; w: number };
  /** Optional dimension callout label */
  dimensionBadge?: string;
}

const TILE_W = 26;
const TILE_H = 14;
const CUBE_H = 22;

function isoProject(x: number, y: number, z: number): { px: number; py: number } {
  return {
    px: (x - y) * TILE_W,
    py: (x + y) * TILE_H - z * CUBE_H,
  };
}

export function IsometricPrismSvg({
  cubes,
  visibleLayers,
  highlightLayer = null,
  splitApart = false,
  footprintDims,
  dimensionBadge,
}: IsometricPrismSvgProps) {
  const bCubes = cubes.filter((c) => c.group === 'B');
  const isStacked = bCubes.length > 0 && Math.min(...bCubes.map((c) => c.z)) > 0;

  const rendered = cubes
    .filter((c) => (visibleLayers === undefined ? true : c.z < visibleLayers))
    .map((c) => {
      // Shift group B vertically when stacked or horizontally when side-by-side
      const ox = splitApart && c.group === 'B' ? (isStacked ? c.x : c.x + 1.15) : c.x;
      const oz = splitApart && c.group === 'B' ? (isStacked ? c.z + 1.1 : c.z + 0.35) : c.z;
      const { px, py } = isoProject(ox, c.y, oz);
      return { ...c, ox, oz, px, py };
    })
    .sort((a, b) => {
      const depthA = a.ox + a.y;
      const depthB = b.ox + b.y;
      if (depthA !== depthB) return depthA - depthB;
      if (a.oz !== b.oz) return a.oz - b.oz;
      return a.ox - b.ox;
    });

  if (rendered.length === 0) {
    if (footprintDims && footprintDims.l > 0 && footprintDims.w > 0) {
      const cells: Array<{ x: number; y: number; px: number; py: number }> = [];
      let fMinX = Infinity;
      let fMaxX = -Infinity;
      let fMinY = Infinity;
      let fMaxY = -Infinity;
      for (let x = 0; x < footprintDims.l; x++) {
        for (let y = 0; y < footprintDims.w; y++) {
          const { px, py } = isoProject(x, y, 0);
          const by = py + CUBE_H;
          cells.push({ x, y, px, py: by });
          fMinX = Math.min(fMinX, px - TILE_W);
          fMaxX = Math.max(fMaxX, px + TILE_W);
          fMinY = Math.min(fMinY, by - TILE_H);
          fMaxY = Math.max(fMaxY, by + TILE_H);
        }
      }
      const pad = 22;
      const vbX = fMinX - pad;
      const vbY = fMinY - pad;
      const vbW = fMaxX - fMinX + pad * 2;
      const vbH = fMaxY - fMinY + pad * 2;

      return (
        <div className="flex flex-col items-center">
          <svg
            viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
            className="mx-auto max-h-[300px] w-full max-w-[460px] select-none"
            role="img"
            aria-label={`Empty ${footprintDims.l} by ${footprintDims.w} base footprint grid`}
          >
            {cells.map((cell) => {
              const pts = `${cell.px},${cell.py - TILE_H} ${cell.px + TILE_W},${cell.py} ${cell.px},${cell.py + TILE_H} ${cell.px - TILE_W},${cell.py}`;
              return (
                <polygon
                  key={`${cell.x}-${cell.y}`}
                  points={pts}
                  fill="#eef2ff"
                  fillOpacity="0.65"
                  stroke="#6366f1"
                  strokeWidth="1.4"
                  strokeDasharray="4 3"
                  strokeLinejoin="round"
                />
              );
            })}
          </svg>
          {dimensionBadge && (
            <span className="role-slate tabular-nums mt-1 rounded-full border px-3 py-0.5 text-xs font-extrabold">
              {dimensionBadge}
            </span>
          )}
        </div>
      );
    }

    return (
      <div className="flex h-48 items-center justify-center rounded-2xl border border-dashed border-[var(--border-warm)] bg-[var(--surface-strip)] text-xs font-bold text-[var(--ink-soft)]">
        No cubes shown — increase layers!
      </div>
    );
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const c of rendered) {
    minX = Math.min(minX, c.px - TILE_W);
    maxX = Math.max(maxX, c.px + TILE_W);
    minY = Math.min(minY, c.py - TILE_H);
    maxY = Math.max(maxY, c.py + TILE_H + CUBE_H);
  }
  const pad = 22;
  const vbX = minX - pad;
  const vbY = minY - pad;
  const vbW = maxX - minX + pad * 2;
  const vbH = maxY - minY + pad * 2;

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
        className="mx-auto max-h-[300px] w-full max-w-[460px] select-none"
        role="img"
        aria-label={dimensionBadge ? `3D prism ${dimensionBadge}` : '3D unit cube prism'}
      >
        {rendered.map((c, idx) => {
          const isB = c.group === 'B';
          const isHi = highlightLayer !== null && c.z === highlightLayer;

          // Role colors: Prism A = emerald/teal, Prism B = amber, Highlighted layer = indigo
          const topFill = isHi ? '#c7d2fe' : isB ? '#fde68a' : '#6ee7b7';
          const leftFill = isHi ? '#818cf8' : isB ? '#f59e0b' : '#10b981';
          const rightFill = isHi ? '#6366f1' : isB ? '#d97706' : '#059669';
          const stroke = isHi ? '#312e81' : isB ? '#78350f' : '#064e3b';

          const { px, py } = c;
          const topPts = `${px},${py - TILE_H} ${px + TILE_W},${py} ${px},${py + TILE_H} ${px - TILE_W},${py}`;
          const leftPts = `${px - TILE_W},${py} ${px},${py + TILE_H} ${px},${py + TILE_H + CUBE_H} ${px - TILE_W},${py + CUBE_H}`;
          const rightPts = `${px},${py + TILE_H} ${px + TILE_W},${py} ${px + TILE_W},${py + CUBE_H} ${px},${py + TILE_H + CUBE_H}`;

          return (
            <g key={`${c.x}-${c.y}-${c.z}-${idx}`}>
              <polygon points={topPts} fill={topFill} stroke={stroke} strokeWidth="1.2" strokeLinejoin="round" />
              <polygon points={leftPts} fill={leftFill} stroke={stroke} strokeWidth="1.2" strokeLinejoin="round" />
              <polygon points={rightPts} fill={rightFill} stroke={stroke} strokeWidth="1.2" strokeLinejoin="round" />
            </g>
          );
        })}
      </svg>

      {dimensionBadge && (
        <span className="role-slate tabular-nums mt-1 rounded-full border px-3 py-0.5 text-xs font-extrabold">
          {dimensionBadge}
        </span>
      )}
    </div>
  );
}
