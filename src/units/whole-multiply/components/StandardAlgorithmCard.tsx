import type { WholeMultiplySolution } from '../../../math/wholeMultiply.ts';

export interface StandardAlgorithmCardProps {
  solution: WholeMultiplySolution;
  revealedOnesCols?: Set<number>;
  revealedOnesCarries?: Set<number>;
  revealedTensCols?: Set<number>;
  revealedTensCarries?: Set<number>;
  revealedSumCols?: Set<number>;
  revealedAddCarries?: Set<number>;
  activePhase?: 'ones' | 'tens' | 'sum' | null;
  activeCols?: number[];
  activeFactorACol?: number | null;
  activeFactorBCol?: number | null;
  crossOutOnesCarries?: boolean;
  // Coarse fallback / Explore & Sprint convenience:
  revealOnesRow?: boolean;
  revealTensRow?: boolean;
  revealSum?: boolean;
}

export function StandardAlgorithmCard({
  solution,
  revealedOnesCols,
  revealedOnesCarries,
  revealedTensCols,
  revealedTensCarries,
  revealedSumCols,
  revealedAddCarries,
  activePhase = null,
  activeCols,
  activeFactorACol = null,
  activeFactorBCol = null,
  crossOutOnesCarries,
  revealOnesRow = true,
  revealTensRow = true,
  revealSum = true,
}: StandardAlgorithmCardProps) {
  const totalCols = solution.totalCols;
  const clampedCols = Math.max(2, Math.min(6, totalCols));
  const cols = Array.from({ length: totalCols }, (_, i) => i);

  const isOnesColRevealed = (col: number): boolean =>
    revealedOnesCols !== undefined ? revealedOnesCols.has(col) : Boolean(revealOnesRow);
  const isOnesCarryRevealed = (col: number): boolean =>
    revealedOnesCarries !== undefined ? revealedOnesCarries.has(col) : Boolean(revealOnesRow);
  const isTensColRevealed = (col: number): boolean =>
    revealedTensCols !== undefined ? revealedTensCols.has(col) : Boolean(revealTensRow);
  const isTensCarryRevealed = (col: number): boolean =>
    revealedTensCarries !== undefined ? revealedTensCarries.has(col) : Boolean(revealTensRow);
  const isSumColRevealed = (col: number): boolean =>
    revealedSumCols !== undefined ? revealedSumCols.has(col) : Boolean(revealSum);
  const isAddCarryRevealed = (col: number): boolean =>
    revealedAddCarries !== undefined ? revealedAddCarries.has(col) : Boolean(revealSum);

  const shouldCrossOutOnes = crossOutOnesCarries ?? Boolean(revealTensRow);

  const hasVisibleTensCarry =
    solution.tensDigit > 0 &&
    solution.tensCarriesAligned.some((c, col) => c > 0 && isTensCarryRevealed(col));
  const hasVisibleOnesCarry =
    solution.onesCarriesAligned.some((c, col) => c > 0 && isOnesCarryRevealed(col));

  const showAddCarrySlot =
    (activePhase === 'sum' ||
      Boolean(revealSum) ||
      (revealedAddCarries !== undefined && revealedAddCarries.size > 0)) &&
    solution.additionCarries.some((c, col) => c > 0 && isAddCarryRevealed(col));

  return (
    <div className="mx-auto flex w-full max-w-[340px] flex-col rounded-2xl border-2 border-[var(--border-warm)] bg-white p-3.5 shadow-xs">
      <div className="mb-2 text-center text-[10px] font-extrabold uppercase tracking-wider text-[var(--ink-soft)]">
        Standard Algorithm
      </div>

      <div className="w-full overflow-x-auto px-1">
        <div
          className={`mx-auto grid w-fit items-center gap-1 tabular-nums mult-algo-grid-${clampedCols}`}
          role="grid"
          aria-label={`Standard algorithm for ${solution.a} times ${solution.b}`}
        >
          {/* 1. Place-Value Header Row */}
          <div className="h-5" aria-hidden="true" />
          {cols.map((col) => {
            const isActiveWrite = activeCols?.includes(col) ?? false;
            return (
              <div
                key={`hdr-${col}`}
                className={`flex h-5 items-center justify-center text-[10px] font-extrabold ${
                  isActiveWrite
                    ? 'rounded-md bg-teal-700 text-white'
                    : 'text-[var(--ink-soft)]'
                }`}
              >
                {solution.placeLabels[col] ?? ''}
              </div>
            );
          })}

          {/* 2. Carry Lane 1 (Top — Tens-Row Carries) */}
          {solution.tensDigit > 0 && (
            <>
              <div
                className="flex h-5 items-center justify-center text-[9px] font-extrabold text-amber-800"
                aria-hidden={!hasVisibleTensCarry}
              >
                {hasVisibleTensCarry ? 'T+' : ''}
              </div>
              {cols.map((col) => {
                const carry = solution.tensCarriesAligned[col] ?? 0;
                const show = carry > 0 && isTensCarryRevealed(col);
                return (
                  <div key={`tc-${col}`} className="flex h-5 items-center justify-center">
                    {show ? (
                      <span
                        aria-label={`Tens row carry plus ${carry}`}
                        className="role-amber animate-carry-in rounded-full border px-1.5 py-0.5 text-[10px] font-black leading-none"
                      >
                        +{carry}
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </>
          )}

          {/* 3. Carry Lane 2 (Bottom — Ones-Row Carries) */}
          <div
            className={`flex h-5 items-center justify-center text-[9px] font-extrabold text-emerald-800 ${
              shouldCrossOutOnes ? 'opacity-45' : ''
            }`}
            aria-hidden={!hasVisibleOnesCarry}
          >
            {hasVisibleOnesCarry ? 'O+' : ''}
          </div>
          {cols.map((col) => {
            const carry = solution.onesCarriesAligned[col] ?? 0;
            const show = carry > 0 && isOnesCarryRevealed(col);
            return (
              <div key={`oc-${col}`} className="flex h-5 items-center justify-center">
                {show ? (
                  <span
                    aria-label={`Ones row carry plus ${carry}${shouldCrossOutOnes ? ', crossed out' : ''}`}
                    className={`role-emerald animate-carry-in rounded-full border px-1.5 py-0.5 text-[10px] font-black leading-none ${
                      shouldCrossOutOnes ? 'line-through opacity-45' : ''
                    }`}
                  >
                    +{carry}
                  </span>
                ) : null}
              </div>
            );
          })}

          {/* 4. Top Factor a Row */}
          <div className="h-10" aria-hidden="true" />
          {cols.map((col) => {
            const digit = solution.aAligned[col];
            const isTargetA = activeFactorACol === col;
            if (digit === null) {
              return <div key={`a-${col}`} className="h-10" aria-hidden="true" />;
            }
            return (
              <div
                key={`a-${col}`}
                className={`flex h-10 items-center justify-center text-2xl font-black leading-none tabular-nums sm:text-3xl ${
                  isTargetA
                    ? 'role-slate rounded-lg border-2 border-teal-600 ring-2 ring-teal-500/40'
                    : 'text-slate-900'
                }`}
              >
                {digit}
              </div>
            );
          })}

          {/* 5. Bottom Factor × b Row */}
          <div className="flex h-10 items-center justify-center text-xl font-black text-amber-700">
            ×
          </div>
          {cols.map((col) => {
            const digit = solution.bAligned[col];
            const isTargetB = activeFactorBCol === col;
            if (digit === null) {
              return <div key={`b-${col}`} className="h-10" aria-hidden="true" />;
            }
            return (
              <div
                key={`b-${col}`}
                className={`flex h-10 items-center justify-center text-2xl font-black leading-none tabular-nums sm:text-3xl ${
                  isTargetB
                    ? 'role-amber rounded-lg border-2 border-amber-600 ring-2 ring-amber-400/50'
                    : 'text-amber-700'
                }`}
              >
                {digit}
              </div>
            );
          })}

          {/* Multiplier Bar */}
          <div className="col-span-full my-0.5 h-[3px] rounded-full bg-slate-800" />

          {/* 6. Compact Addition Carry Slot (above Row 1, below multiplier bar) */}
          {showAddCarrySlot && (
            <>
              <div className="h-5" aria-hidden="true" />
              {cols.map((col) => {
                const carry = solution.additionCarries[col] ?? 0;
                const show = carry > 0 && isAddCarryRevealed(col);
                return (
                  <div key={`ac-${col}`} className="flex h-5 items-center justify-center">
                    {show ? (
                      <span
                        aria-label={`Addition carry plus ${carry}`}
                        className="role-indigo animate-carry-in rounded-full border px-1.5 py-0.5 text-[10px] font-black leading-none"
                      >
                        +{carry}
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </>
          )}

          {/* 7. Partial Product Row 1 (Ones Row) */}
          <div className="flex h-9 items-center justify-center text-[10px] font-bold text-emerald-800">
            O
          </div>
          {cols.map((col) => {
            const digit = solution.onesRowAligned[col];
            if (digit === null) {
              return <div key={`r1-${col}`} className="h-9" aria-hidden="true" />;
            }
            const revealed = isOnesColRevealed(col);
            const isTarget = activePhase === 'ones' && (activeCols?.includes(col) ?? false);
            return (
              <div
                key={`r1-${col}`}
                className={`flex h-9 items-center justify-center rounded-lg tabular-nums ${
                  revealed
                    ? 'role-emerald animate-step-pop border text-xl font-black'
                    : 'border border-dashed border-emerald-300 bg-emerald-50/40 text-lg font-black text-emerald-700/70'
                } ${isTarget ? 'ring-2 ring-teal-500 border-teal-600' : ''}`}
              >
                {revealed ? digit : '?'}
              </div>
            );
          })}

          {/* 8. Partial Product Row 2 (Tens Row) & Addition Bar */}
          {solution.tensDigit > 0 && (
            <>
              <div className="flex h-9 items-center justify-center text-lg font-black text-amber-800">
                +
              </div>
              {cols.map((col) => {
                const digit = solution.tensRowAligned[col];
                if (digit === null) {
                  return <div key={`r2-${col}`} className="h-9" aria-hidden="true" />;
                }
                const revealed = isTensColRevealed(col);
                const isTarget = activePhase === 'tens' && (activeCols?.includes(col) ?? false);
                const isPlaceholder = col === totalCols - 1;
                return (
                  <div
                    key={`r2-${col}`}
                    className={`flex h-9 items-center justify-center rounded-lg tabular-nums ${
                      revealed
                        ? `${
                            isPlaceholder ? 'role-indigo' : 'role-amber'
                          } animate-step-pop border text-xl font-black`
                        : 'border border-dashed border-amber-300 bg-amber-50/40 text-lg font-black text-amber-700/70'
                    } ${isTarget ? 'ring-2 ring-teal-500 border-teal-600' : ''}`}
                  >
                    {revealed ? digit : '?'}
                  </div>
                );
              })}

              {/* Addition Bar */}
              <div className="col-span-full my-0.5 h-[3px] rounded-full bg-slate-800" />

              {/* 9. Grand Total / Sum Row */}
              <div className="flex h-9 items-center justify-center text-lg font-black text-emerald-800">
                =
              </div>
              {cols.map((col) => {
                const digit = solution.sumAligned[col];
                if (digit === null) {
                  return <div key={`sum-${col}`} className="h-9" aria-hidden="true" />;
                }
                const revealed = isSumColRevealed(col);
                const isTarget = activePhase === 'sum' && (activeCols?.includes(col) ?? false);
                return (
                  <div
                    key={`sum-${col}`}
                    className={`flex h-9 items-center justify-center rounded-lg tabular-nums ${
                      revealed
                        ? 'role-emerald animate-step-pop border-2 border-emerald-600 text-xl font-black text-emerald-950'
                        : 'border border-dashed border-emerald-300 bg-emerald-50/40 text-lg font-black text-emerald-700/70'
                    } ${isTarget ? 'ring-2 ring-teal-500 border-teal-600' : ''}`}
                  >
                    {revealed ? digit : '?'}
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
