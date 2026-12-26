import type { G4MultAlgoPhase, G4MultAlgoPlan } from '../../../math/g4MultiDigitOps.ts';

export interface G4StandardAlgoCardProps {
  plan: G4MultAlgoPlan;
  revealedOnesCols?: Set<number>;
  revealedOnesCarries?: Set<number>;
  revealedTensCols?: Set<number>;
  revealedTensCarries?: Set<number>;
  revealedSumCols?: Set<number>;
  revealedAddCarries?: Set<number>;
  activePhase?: G4MultAlgoPhase | null;
  activeCols?: number[];
  activeCarryCol?: number | null;
  activeFactorACol?: number | null;
  activeFactorBCol?: number | null;
  crossOutOnesCarries?: boolean;
  // Coarse fallback / Explore convenience:
  revealOnesRow?: boolean;
  revealTensRow?: boolean;
  revealSum?: boolean;
}

export function G4StandardAlgoCard({
  plan,
  revealedOnesCols,
  revealedOnesCarries,
  revealedTensCols,
  revealedTensCarries,
  revealedSumCols,
  revealedAddCarries,
  activePhase = null,
  activeCols,
  activeCarryCol = null,
  activeFactorACol = null,
  activeFactorBCol = null,
  crossOutOnesCarries,
  revealOnesRow = true,
  revealTensRow = true,
  revealSum = true,
}: G4StandardAlgoCardProps) {
  const totalCols = plan.totalCols;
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
  const isStepMode = revealedOnesCols !== undefined;

  const hasVisibleTensCarry =
    plan.tensDigit > 0 &&
    plan.tensCarriesAligned.some((c, col) => c > 0 && isTensCarryRevealed(col));
  const hasVisibleOnesCarry =
    plan.onesCarriesAligned.some((c, col) => c > 0 && isOnesCarryRevealed(col));

  const showTensCarryLane =
    plan.tensDigit > 0 &&
    plan.tensCarriesAligned.some((c) => c > 0) &&
    (isStepMode || activePhase !== null || Boolean(revealTensRow) || hasVisibleTensCarry);

  const showOnesCarryLane =
    plan.onesCarriesAligned.some((c) => c > 0) &&
    (isStepMode ||
      activePhase !== null ||
      Boolean(revealOnesRow) ||
      Boolean(revealTensRow) ||
      hasVisibleOnesCarry);

  const showAddCarrySlot =
    plan.hasTensPhase &&
    plan.additionCarries.some((c) => c > 0) &&
    (isStepMode ||
      activePhase === 'sum' ||
      Boolean(revealSum) ||
      ((revealedAddCarries?.size ?? 0) > 0 &&
        plan.additionCarries.some((c, col) => c > 0 && isAddCarryRevealed(col))));

  return (
    <div className="mx-auto flex w-full max-w-[24rem] flex-col rounded-2xl border-2 border-[var(--border-warm)] bg-white p-3.5 shadow-xs">
      <div className="mb-2 text-center text-xs font-extrabold uppercase tracking-wider text-[var(--ink-soft)]">
        Standard Algorithm
      </div>

      <div className="w-full overflow-x-auto px-1">
        <div className="flex w-full justify-start sm:justify-center">
          <div
            className={`grid w-fit items-center gap-1 tabular-nums mult-algo-grid-${clampedCols}`}
            role="group"
            aria-label={`Standard algorithm for ${plan.a} times ${plan.b}`}
          >
            {/* 1. Place-Value Header Row */}
            <div className="h-6" aria-hidden="true" />
            {cols.map((col) => {
              const isActiveWrite = activeCols?.includes(col) ?? false;
              return (
                <div
                  key={`hdr-${col}`}
                  className={`flex h-6 items-center justify-center text-xs font-extrabold ${
                    isActiveWrite
                      ? 'rounded-md bg-indigo-600 text-white'
                      : 'text-[var(--ink-soft)]'
                  }`}
                >
                  {plan.placeLabels[col] ?? ''}
                </div>
              );
            })}

            {/* 2. Carry Lane 1 (Top — Tens-Row Carries) */}
            {showTensCarryLane && (
              <>
                <div
                  className="flex h-6 items-center justify-center text-xs font-extrabold text-amber-800"
                  aria-hidden={!hasVisibleTensCarry}
                >
                  {hasVisibleTensCarry ? 'T+' : ''}
                </div>
                {cols.map((col) => {
                  const carry = plan.tensCarriesAligned[col] ?? 0;
                  const show = carry > 0 && isTensCarryRevealed(col);
                  const isActiveCarry = activePhase === 'tens' && activeCarryCol === col;
                  return (
                    <div key={`tc-${col}`} className="flex h-6 items-center justify-center">
                      {show ? (
                        <span
                          aria-label={`Tens row carry plus ${carry}`}
                          className={`role-amber animate-carry-in inline-flex items-center justify-center rounded-md border px-1.5 py-0.5 text-xs font-black leading-none tracking-tight tabular-nums ${
                            isActiveCarry ? 'border-indigo-700 ring-2 ring-indigo-600/60' : ''
                          }`}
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
            {showOnesCarryLane && (
              <>
                <div
                  className={`flex h-6 items-center justify-center text-xs font-extrabold ${
                    shouldCrossOutOnes
                      ? 'text-slate-700 line-through decoration-2 decoration-slate-700'
                      : 'text-emerald-900'
                  }`}
                  aria-hidden={!hasVisibleOnesCarry}
                >
                  {hasVisibleOnesCarry ? 'O+' : ''}
                </div>
                {cols.map((col) => {
                  const carry = plan.onesCarriesAligned[col] ?? 0;
                  const show = carry > 0 && isOnesCarryRevealed(col);
                  const isActiveCarry =
                    !shouldCrossOutOnes && activePhase === 'ones' && activeCarryCol === col;
                  return (
                    <div key={`oc-${col}`} className="flex h-6 items-center justify-center">
                      {show ? (
                        <span
                          aria-label={`Ones row carry plus ${carry}${shouldCrossOutOnes ? ', crossed out' : ''}`}
                          className={`animate-carry-in inline-flex items-center justify-center rounded-md border px-1.5 py-0.5 text-xs font-black leading-none tracking-tight tabular-nums ${
                            shouldCrossOutOnes
                              ? 'border-slate-300 bg-slate-100 text-slate-700 line-through decoration-2 decoration-slate-700'
                              : 'role-emerald'
                          } ${isActiveCarry ? 'border-indigo-700 ring-2 ring-indigo-600/60' : ''}`}
                        >
                          +{carry}
                        </span>
                      ) : null}
                    </div>
                  );
                })}
              </>
            )}

            {/* 4. Top Factor a Row */}
            <div className="h-10" aria-hidden="true" />
            {cols.map((col) => {
              const digit = plan.aAligned[col];
              const isTargetA = activeFactorACol === col;
              if (digit === null) {
                return <div key={`a-${col}`} className="h-10" aria-hidden="true" />;
              }
              return (
                <div
                  key={`a-${col}`}
                  className={`flex h-10 items-center justify-center text-2xl font-black leading-none tabular-nums sm:text-3xl ${
                    isTargetA
                      ? 'role-slate rounded-lg border-2 border-indigo-600 ring-2 ring-indigo-500/40'
                      : 'text-slate-900'
                  }`}
                >
                  {digit}
                </div>
              );
            })}

            {/* 5. Bottom Factor × b Row */}
            <div className="flex h-10 items-center justify-center text-xl font-black text-amber-800">
              ×
            </div>
            {cols.map((col) => {
              const digit = plan.bAligned[col];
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
                      : 'text-amber-800'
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
                <div className="h-6" aria-hidden="true" />
                {cols.map((col) => {
                  const carry = plan.additionCarries[col] ?? 0;
                  const show = carry > 0 && isAddCarryRevealed(col);
                  const isActiveCarry = activePhase === 'sum' && activeCarryCol === col;
                  return (
                    <div key={`ac-${col}`} className="flex h-6 items-center justify-center">
                      {show ? (
                        <span
                          aria-label={`Addition carry plus ${carry}`}
                          className={`role-indigo animate-carry-in inline-flex items-center justify-center rounded-md border px-1.5 py-0.5 text-xs font-black leading-none tracking-tight tabular-nums ${
                            isActiveCarry ? 'border-indigo-700 ring-2 ring-indigo-600/60' : ''
                          }`}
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
            <div className="flex h-9 items-center justify-center text-xs font-extrabold text-emerald-900">
              {plan.hasTensPhase ? '1s' : '='}
            </div>
            {cols.map((col) => {
              const digit = plan.onesRowAligned[col];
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
                      ? `role-emerald animate-step-pop ${plan.hasTensPhase ? 'border' : 'border-2 border-emerald-600 text-emerald-950'} text-xl font-black`
                      : 'border border-dashed border-emerald-300 bg-emerald-50/50 text-lg font-black text-emerald-800'
                  } ${isTarget ? 'border-indigo-600 ring-2 ring-indigo-500' : ''}`}
                >
                  {revealed ? digit : '?'}
                </div>
              );
            })}

            {/* 8. Partial Product Row 2 (Tens Row) & Addition Bar */}
            {plan.hasTensPhase && (
              <>
                <div className="flex h-9 items-center justify-center text-lg font-black text-amber-800">
                  +
                </div>
                {cols.map((col) => {
                  const digit = plan.tensRowAligned[col];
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
                          : 'border border-dashed border-amber-300 bg-amber-50/50 text-lg font-black text-amber-800'
                      } ${isTarget ? 'border-indigo-600 ring-2 ring-indigo-500' : ''}`}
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
                  const digit = plan.sumAligned[col];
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
                          : 'border border-dashed border-emerald-300 bg-emerald-50/50 text-lg font-black text-emerald-800'
                      } ${isTarget ? 'border-indigo-600 ring-2 ring-indigo-500' : ''}`}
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
    </div>
  );
}
