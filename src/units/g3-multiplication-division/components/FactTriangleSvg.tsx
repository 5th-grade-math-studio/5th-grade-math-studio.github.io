import { buildFactFamily, type FactEquation, type UnknownRole } from '../../../math/g3MultiplicationDivision.ts';

interface FactTriangleSvgProps {
  factorA: number;
  factorB: number;
  unknownCorner?: UnknownRole | null;
  revealed?: boolean;
  showEquations?: boolean;
  highlightEquationIndices?: number[];
  showDivisionEquations?: boolean;
  activeEquationIndex?: number | null;
  onEquationSelect?: (idx: number, eq: FactEquation) => void;
  onCornerClick?: (corner: UnknownRole) => void;
}

export function FactTriangleSvg({
  factorA,
  factorB,
  unknownCorner = null,
  revealed = true,
  showEquations = true,
  highlightEquationIndices,
  showDivisionEquations = true,
  activeEquationIndex = null,
  onEquationSelect,
  onCornerClick,
}: FactTriangleSvgProps) {
  const family = buildFactFamily(factorA, factorB);
  const { product, isSquare } = family;

  const isMaskProduct = unknownCorner === 'product' && !revealed;
  const isMaskA = unknownCorner === 'factorA' && !revealed;
  const isMaskB = unknownCorner === 'factorB' && !revealed;

  const apexText = isMaskProduct ? '?' : String(product);
  const leftText = isMaskA ? '?' : String(family.factorA);
  const rightText = isMaskB ? '?' : String(family.factorB);

  const visibleEquations = showDivisionEquations
    ? family.uniqueEquations
    : family.uniqueEquations.filter((eq) => eq.kind === 'mul');

  const formatMaskedEquation = (eq: FactEquation): string => {
    if (!unknownCorner || revealed) return eq.text;
    const maskVal = (val: number, role: 'left' | 'right' | 'result'): string => {
      if (eq.kind === 'mul') {
        if (role === 'result' && unknownCorner === 'product') return '?';
        if (eq.id === 'mul-1') {
          if (role === 'left' && unknownCorner === 'factorA') return '?';
          if (role === 'right' && unknownCorner === 'factorB') return '?';
        } else {
          if (role === 'left' && unknownCorner === 'factorB') return '?';
          if (role === 'right' && unknownCorner === 'factorA') return '?';
        }
      } else {
        if (role === 'left' && unknownCorner === 'product') return '?';
        if (eq.id === 'div-1') {
          if (role === 'right' && unknownCorner === 'factorA') return '?';
          if (role === 'result' && unknownCorner === 'factorB') return '?';
        } else {
          if (role === 'right' && unknownCorner === 'factorB') return '?';
          if (role === 'result' && unknownCorner === 'factorA') return '?';
        }
      }
      return String(val);
    };

    return `${maskVal(eq.left, 'left')} ${eq.op} ${maskVal(eq.right, 'right')} = ${maskVal(eq.result, 'result')}`;
  };

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex justify-start overflow-x-auto px-1 @min-[640px]:justify-center">
        <svg
          viewBox="0 0 280 218"
          className="h-auto w-full min-w-[230px] max-w-[300px] shrink-0 select-none"
          role={onCornerClick ? 'group' : 'img'}
          aria-label={`Fact triangle with product ${apexText} at the top and factors ${leftText} and ${rightText} at the bottom corners`}
        >
          {/* Triangle edges */}
          <polygon
            points="140,42 48,176 232,176"
            fill="#faf7f2"
            stroke="#64748b"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {/* Subtle operation directional lines */}
          <line x1="140" y1="74" x2="140" y2="104" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3 3" />
          <line x1="78" y1="164" x2="112" y2="132" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3 3" />
          <line x1="202" y1="164" x2="168" y2="132" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3 3" />

          {/* Center × / ÷ badge */}
          <rect
            x="108"
            y="104"
            width="64"
            height="32"
            rx="10"
            fill="#ffffff"
            stroke="#94a3b8"
            strokeWidth="1.6"
          />
          <text
            x="140"
            y="125"
            textAnchor="middle"
            fontSize="15"
            fontWeight="900"
            fill="#1e293b"
          >
            × / ÷
          </text>

          {/* Apex: Product (role-emerald) */}
          <g
            role={onCornerClick ? 'button' : undefined}
            tabIndex={onCornerClick ? 0 : undefined}
            aria-label={onCornerClick ? `Select product corner (${apexText})` : undefined}
            aria-pressed={onCornerClick ? unknownCorner === 'product' : undefined}
            onClick={onCornerClick ? () => onCornerClick('product') : undefined}
            onKeyDown={
              onCornerClick
                ? (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onCornerClick('product');
                    }
                  }
                : undefined
            }
            className={onCornerClick ? 'cursor-pointer' : undefined}
          >
            <text
              x="140"
              y="14"
              textAnchor="middle"
              fontSize="10"
              fontWeight="800"
              fill="#065f46"
            >
              PRODUCT (TOTAL)
            </text>
            <circle
              cx="140"
              cy="44"
              r="24"
              fill={isMaskProduct ? '#e0e7ff' : '#d1fae5'}
              stroke={isMaskProduct ? '#6366f1' : '#10b981'}
              strokeWidth={isMaskProduct ? '2.5' : '2.2'}
              strokeDasharray={isMaskProduct ? '5 3' : undefined}
            />
            <text
              x="140"
              y="50"
              textAnchor="middle"
              fontSize="20"
              fontWeight="900"
              fill={isMaskProduct ? '#3730a3' : '#065f46'}
            >
              {apexText}
            </text>
          </g>

          {/* Bottom-Left: Factor A (role-amber) */}
          <g
            role={onCornerClick ? 'button' : undefined}
            tabIndex={onCornerClick ? 0 : undefined}
            aria-label={onCornerClick ? `Select factor A corner (${leftText})` : undefined}
            aria-pressed={onCornerClick ? unknownCorner === 'factorA' : undefined}
            onClick={onCornerClick ? () => onCornerClick('factorA') : undefined}
            onKeyDown={
              onCornerClick
                ? (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onCornerClick('factorA');
                    }
                  }
                : undefined
            }
            className={onCornerClick ? 'cursor-pointer' : undefined}
          >
            <circle
              cx="48"
              cy="176"
              r="22"
              fill={isMaskA ? '#e0e7ff' : '#fef3c7'}
              stroke={isMaskA ? '#6366f1' : '#f59e0b'}
              strokeWidth={isMaskA ? '2.5' : '2.2'}
              strokeDasharray={isMaskA ? '5 3' : undefined}
            />
            <text
              x="48"
              y="182"
              textAnchor="middle"
              fontSize="19"
              fontWeight="900"
              fill={isMaskA ? '#3730a3' : '#92400e'}
            >
              {leftText}
            </text>
            <text
              x="48"
              y="212"
              textAnchor="middle"
              fontSize="10"
              fontWeight="800"
              fill="#92400e"
            >
              FACTOR A
            </text>
          </g>

          {/* Bottom-Right: Factor B (role-slate) */}
          <g
            role={onCornerClick ? 'button' : undefined}
            tabIndex={onCornerClick ? 0 : undefined}
            aria-label={onCornerClick ? `Select factor B corner (${rightText})` : undefined}
            aria-pressed={onCornerClick ? unknownCorner === 'factorB' : undefined}
            onClick={onCornerClick ? () => onCornerClick('factorB') : undefined}
            onKeyDown={
              onCornerClick
                ? (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onCornerClick('factorB');
                    }
                  }
                : undefined
            }
            className={onCornerClick ? 'cursor-pointer' : undefined}
          >
            <circle
              cx="232"
              cy="176"
              r="22"
              fill={isMaskB ? '#e0e7ff' : '#eef2f6'}
              stroke={isMaskB ? '#6366f1' : '#64748b'}
              strokeWidth={isMaskB ? '2.5' : '2.2'}
              strokeDasharray={isMaskB ? '5 3' : undefined}
            />
            <text
              x="232"
              y="182"
              textAnchor="middle"
              fontSize="19"
              fontWeight="900"
              fill={isMaskB ? '#3730a3' : '#1e293b'}
            >
              {rightText}
            </text>
            <text
              x="232"
              y="212"
              textAnchor="middle"
              fontSize="10"
              fontWeight="800"
              fill="#334155"
            >
              FACTOR B
            </text>
          </g>
        </svg>
      </div>

      {showEquations && (
        <div className="space-y-2">
          <div className="grid grid-cols-1 gap-2 @min-[640px]:grid-cols-2">
            {visibleEquations.map((eq) => {
              const fullIdx = family.equations.findIndex((item) => item.id === eq.id);
              const isHighlighted =
                (highlightEquationIndices && highlightEquationIndices.includes(fullIdx)) ||
                activeEquationIndex === fullIdx;
              const isMul = eq.kind === 'mul';
              const display = formatMaskedEquation(eq);

              return (
                <button
                  key={eq.id}
                  type="button"
                  disabled={!onEquationSelect}
                  onClick={() => onEquationSelect?.(fullIdx, eq)}
                  className={`flex min-h-[44px] items-center justify-between gap-2 rounded-xl border-2 px-3 py-2 text-left transition ${
                    onEquationSelect ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-xs' : 'cursor-default'
                  } ${
                    isHighlighted
                      ? isMul
                        ? 'border-amber-500 bg-amber-50 text-amber-950 shadow-xs'
                        : 'border-indigo-500 bg-indigo-50 text-indigo-950 shadow-xs'
                      : 'border-[var(--border-warm)] bg-white text-[var(--ink)]'
                  }`}
                >
                  <span
                    className={`rounded-md border px-1.5 py-0.5 text-[10px] font-black uppercase ${
                      isMul ? 'role-amber' : 'role-indigo'
                    }`}
                  >
                    {isMul ? 'Multiply' : 'Divide'}
                  </span>
                  <span className="tabular-nums text-sm font-black tracking-tight @min-[640px]:text-base">
                    {display}
                  </span>
                </button>
              );
            })}
          </div>

          {isSquare && family.squareNote && (
            <div className="rounded-xl border border-amber-300 bg-amber-50/80 px-3 py-1.5 text-xs font-bold text-amber-950">
              Square Fact: {family.squareNote}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
