import type { UnitCubeCoord } from '../../../math/volume.ts';

interface IsometricPrismSvgProps {
  cubes: UnitCubeCoord[];
  /** For single-prism mode: highlight layers 0..visibleLayers-1 (undefined = show all) */
  visibleLayers?: number;
  highlightLayer?: number | null;
  /** For composite mode: offset Prism B visually apart */
  splitApart?: boolean;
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
  dimensionBadge,
}: IsometricPrismSvgProps) {
  const rendered = cubes
    .filter((c) => (visibleLayers === undefined ? true : c.z < visibleLayers))
    .map((c) => {
      // Shift group B slightly apart when splitApart is toggled
      const ox = splitApart && c.group === 'B' ? c.x + 1.15 : c.x;
      const oz = splitApart && c.group === 'B' ? c.z + 0.35 : c.z;
      const { px, py } = isoProject(ox, c.y, oz);
      return { ...c, px, py };
    });

  if (rendered.length === 0) {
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
