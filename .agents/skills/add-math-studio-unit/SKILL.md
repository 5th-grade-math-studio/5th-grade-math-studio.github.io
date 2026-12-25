---
name: add-math-studio-unit
description: >-
  Use this skill when adding or modifying an Elementary Math unit, lesson, or
  interactive visual manipulative studio across Grades K–5 (e.g., Ten Frames,
  Number Bonds, Base-Ten Blocks, Equal Groups, Fractions, Area/Volume,
  Multi-Digit Ops, Decimals, Angles, Coordinate Plane), wiring printable
  worksheets or Exit Tickets, and verifying/deploying.
---

# Add an Elementary Math Studio Unit (Grades K–5)

Follow project rules in `GEMINI.md` (100% free, zero store links, zero student
data, zero inline styles, warm notebook palette, 5 math role colors,
standardized 4-mode rhythm).

## Step 1: Pure Exact Math Engine + Unit Tests
1. Create `src/math/<topic>.ts` using **exact integer/string arithmetic**
   (never raw IEEE-754 floating-point math for decimals, fractions, or rounding).
   Include:
   - Input validation with friendly classroom error messages.
   - Structured step-by-step solver with plain-language `narration`, `promptTitle`, and `promptTip`.
   - Misconception-aware diagnostic feedback (addition trap, unscaled graph count, factor-vs-multiple trap, wrong decimal point, forgot carry, upside-down subtraction, zero placeholder, etc.).
   - Curated presets + random generator respecting difficulty filters (and exact pluralization helpers so copy never emits `"1 layers"`).
2. Create `src/math/<topic>.test.ts` covering edge cases (zeros, regrouping,
   carry-over, invalid inputs, random bounds, and diagnostic branches).
3. Run `$env:PATH = "C:\Program Files\nodejs;$env:PATH"; npm.cmd test`.

## Step 2: Reusable Visual Manipulatives (Zero Inline Styles)
For Grades K–2, reuse and compose the 7 zero-inline-style SVG manipulatives
under `src/components/manipulatives/` (exported via
`src/components/manipulatives/index.ts`):
- `TenFrameSvg` (`TenFrameSvg.tsx`) — 5-frame, 10-frame, and double 20-frame with two-color clickable counters.
- `RekenrekSvg` (`RekenrekSvg.tsx`) — 20-bead and 100-bead 5-grouped red/white slide rack.
- `NumberBondSvg` (`NumberBondSvg.tsx`) — whole/part-part diagram with interactive & dashed `?` slots.
- `BaseTenBlocksSvg` (`BaseTenBlocksSvg.tsx`) — hundreds flats, tens rods, ones cubes with bundle/unbundle cues.
- `OpenNumberLineSvg` (`OpenNumberLineSvg.tsx`) — `0-10`, `0-20`, `0-100`, `0-1000` jump-arc line (`+10`, `+1`, `-10`, `-1`).
- `CoinsAndClockSvg` (`CoinsAndClockSvg.tsx`) — `CoinsTraySvg` (US coins 1¢/5¢/10¢/25¢), `AnalogClockK2Svg` (hour/half-hour/5-min marks), and `CoinsAndClockSvg`.
- `PictureBarRulerSvg` (`PictureBarRulerSvg.tsx`) — `UnscaledGraphSvg`, `RulerMeasureSvg` (`cm`/`in`), `ShapePartitionSvg` (2D equal shares & 3D faces), and `PictureBarRulerSvg`.

For unit-specific components, create components under `src/units/<slug>/components/`:
- Self-contained inline SVG/HTML only (zero external assets).
- **Zero inline styles:** Never write `style={{...}}` or `style="..."`
  (`src/security.test.ts` enforces `style-src 'self'`). Use SVG attributes
  (`x`, `y`, `width`, `height`, `rx`, `fill`, `stroke`) or static CSS classes in `src/index.css`.
- **Accessible contrast & touch targets:** Keep all 5 math role colors consistent;
  for Grade K–3 white-text accents use `GRADE_ACCENTS` (`K`: `bg-rose-700`,
  `G1`: `bg-sky-700`, `G2`: `bg-emerald-700`, `G3`: `bg-amber-700` /
  `hover:bg-amber-800` — never `bg-amber-600`, `bg-amber-500 text-white`, or
  `orange-*`). Use `min-h-[44px]` interactive controls (`48–56px` for K–2
  manipulative touch targets).
- **Mobile scroll containment:** Any CSS Grid column wrapping an
  `overflow-x-auto` board MUST use `minmax(0, 1fr)` on the grid track and
  `min-w-0` on the board wrapper so wide boards scroll inside their rounded card
  instead of overflowing the `390px` viewport (`justify-start sm:justify-center` + `px-1`).
- **Container-query layouts (`@container` / `@min-[...]`):** Set `@container` on
  the studio root `<main>` and use `@min-[...]` container queries on inner
  workspace grids (never viewport `md:`/`lg:`) so side-docking the Scratch Pad
  never clips boards.
- **Falsy-zero Kindergarten (`grade === 0`) safety:** Always check
  `grade !== undefined` / `grade === undefined` (never `if (grade)`, `!grade`,
  or `grade ? ...`). Use `getGradeRoutePrefix(grade)`, `formatGradeLabel(grade)`,
  and `formatGradeParam(grade)` instead of `` `g${grade}-` `` so Kindergarten
  emits `gk-` / `/gk/` / `grade=k` / `"Kindergarten"`.
- **Dashed role-tinted unrevealed cells & SVG clearance:** Keep unrevealed `?`
  cells visible with dashed role borders (never invisible `border-transparent`),
  keep labels clear of marker stems/arcs, and separate headers with flex gaps.
- **Visual-narration parity:** Verify `rows × cols` layout, tick marks, clock
  hands, protractor angles, and shaded regions match the narration verbatim.

## Step 3: Standardized 4-Mode Studio (`useStudioShell`)
Create `src/units/<slug>/<Unit>Studio.tsx` using the shared `useStudioShell` hook
(`src/hooks/useStudioShell.ts`), standardized across all 48 studios:
- Call `useStudioShell({ grade, params, updateParams, buildWorksheet, defaultMode: 'explore', defaultTab, parseTab, demoStepCount, onDemoStepChange, speechText, speechLang, keypadHandler })`:
  - Syncs `mode` and `tab` with hash route `params` without feedback loops (supports optional `extraParams` on `setMode` / `setTab`).
  - Manages `demoStep`, `autoPlay` (`Slow` / `Normal` / `Fast`), `←`/`→` Demo keyboard shortcuts, `stepDemoPrev`, `stepDemoNext`, and `resetDemo`.
  - Defaults `earlyReaderMode` to `true` for K–2 (`grade <= 2`, overridable via `earlyReaderOverride`). On all K–2 studios, wire `<EarlyReaderToggle />` + `<SpeakButton prominent={earlyReaderMode} />` (manual tap-to-read only, autoplay OFF by default) with `min-h-[48px]` touch targets (`56px` for Kindergarten).
  - Wires `triggerPrint`, `triggerDownloadPdf`, `pdfLoading`, `pdfNotice`, `printOverlay`, `playSound`, `setActiveSpeechText` + `stopSpeaking()` unmount cleanup, and `registerKeypadHandler` cleanup.
- Render `<ModeSwitcher mode={mode} onChange={setMode} colorKey={...} onPrintWorksheet={triggerPrint} />`
  with concise Color Key labels so all 4 tabs stay on one row at `1280px`.
- Include `QuickTipCard` (3 concise steps + `Watch Out:` misconception tip) and render `{printOverlay}`.
- Implement all 4 modes:
  1. **Sandbox / Explore (`explore`)** — open-ended teacher modeling.
  2. **Step-Through Demo (`demo`)** — curated presets plus a validated freeform
     custom problem loader, `←`/`→` keyboard shortcuts, `Auto-Play`
     (Slow/Normal/Fast), `Reset`, and narration banner.
  3. **Guided Builder (`guided`)** — step-by-step inputs, `Show Step`,
     non-spoiling hints (never leak the exact answer before submit), diagnostic
     feedback, clickable helper rows filling the active input, and button labels
     matching instructional prompt copy verbatim.
  4. **Sprint (`sprint`)** — in-memory `SprintScoreboard`, filters, verification.

## Step 4: Wire Curriculum, `STUDIO_ROUTES`, Worksheets, Exit Ticket & Modals
1. Register the studio in `src/data/curriculum.ts` (use `GradeId` `0 | 1 | 2 | 3 | 4 | 5`
   where `0` = Kindergarten internally, `TARGET_UNITS_PER_GRADE = 7`, `GRADE_ACCENTS`,
   `primaryMode: 'explore'`, exact `standardTag`, `standardsFull`, `skillsSummary`;
   `42` Units / `48` Studios live across Grades K–5, and `LaunchPage.tsx`,
   `GradeHubPage.tsx`, `CurriculumSearchBar.tsx`, and `SchoolApprovalModal.tsx`
   read dynamically from `GRADE_LIST` and `getCurriculumTotals`).
2. Add the lazy `retryableLazy(...)` import and `StudioRouteEntry` in
   `src/data/studioRoutes.ts` (`STUDIO_ROUTE_LIST` / `STUDIO_ROUTES`) instead of
   adding switch cases in `src/App.tsx`. `App.tsx` dispatches dynamically via
   `getStudioRoute(path)` and `GRADE_LIST`.
   - Route prefixes by grade: K uses `/gk/unit-X/...` (hub `#/grade-k`), G1 uses `/g1/unit-X/...`, G2 uses `/g2/unit-X/...`, G3 uses `/g3/unit-X/...`, G4 uses `/g4/unit-X/...`, and legacy Grade 5 URLs (`/division`, `/decimals/*`, `/unit-*`) stay unchanged forever.
3. Add printable worksheet & Cloud PDF support:
   - Create `src/units/<slug>/worksheet.ts` (6–8 deduplicated, varied problems).
   - Add or reuse a `WorksheetVisual` union member in `src/components/worksheet/types.ts` (K–2 already includes `ten-frame`, `number-bond`, `base-ten-chart`, `open-number-line`, `coin-tray`, `clock-face`, `ruler-measure`).
   - Implement or update the zero-inline-style print renderer in `src/components/worksheet/renderK2Visual.tsx`, `renderG3Visual.tsx`, `renderG4Visual.tsx`, or `renderG5Visual.tsx` (dispatched by `src/components/worksheet/WorksheetPrintLayout.tsx`).
   - Wire topic-to-PDF mapping in `src/math/printWorkspace/` (`shared.ts`, `k2.ts`, `gradeK.ts`, `grade1.ts`, `grade2.ts`, `grade3.ts`, `grade4.ts`, `grade5.ts`, `index.ts`), `PdfWorkspaceSpec` in `src/services/cloudApi.ts`, Zod schemas in `server/src/schemas.ts`, and PDFKit drawing in `server/src/services/pdfWorkspaces.ts`.
   - Supply a topic-matched non-spoiling structured workspace rather than a blank box, and assert in unit tests that unrevealed answers are never leaked by group/tick counts.
   - Register the builder in `src/units/worksheetAcceptance.test.ts` (which validates every live `GRADE_LIST` studio against `STUDIO_ROUTES` and `WORKSHEET_BUILDERS`).
4. Update expected studio/unit counts or parity assertions in `src/visualParity.test.ts` and `src/data/curriculum.test.ts` (baseline: `42` Units / `48` Studios across Grades K–5).
5. Update Exit Ticket coverage in the decomposed `src/math/exitTicket/` modules (`types.ts`, `helpers.ts`, `gradeK.ts`, `grade1.ts`, `grade2.ts`, `grade3.ts`, `grade4.ts`, `grade5.ts`, `index.ts`) plus `src/math/exitTicket.test.ts` (self-contained prompts, non-spoiling hints).
6. Whenever `src/data/curriculum.ts`, `mathGlossary.ts`, `exitTicket/`, `warmUp/`, or `printWorkspace/` change, run `npm.cmd run export:k5-manifest` to refresh the gitignored TpT Studio K–5 JSON manifest (`store-kit/out/k5-curriculum-manifest.json`), and verify `npx.cmd vitest run --root store-kit`.

## Step 5: Verify, Browser Walkthrough & Stage Safely
1. Run client & server typechecks:
   `$env:PATH = "C:\Program Files\nodejs;$env:PATH"; npm.cmd run typecheck; npm.cmd --prefix server run typecheck`
2. Run client & server test suites:
   `$env:PATH = "C:\Program Files\nodejs;$env:PATH"; npm.cmd test; npm.cmd --prefix server test`
   (Covers all math suites + `security.test.ts` + `visualParity.test.ts` + `worksheetAcceptance.test.ts` + `studioParityAcceptance.test.ts` + `containerQueryRegression.test.ts` + `useStudioShell.test.ts` + `manipulatives.test.ts` + `exitTicket.test.ts` + server PDF/story tests.)
3. Verify in browser at `1280×800` and `390×844` using `npm.cmd run dev -- --host localhost --port 5173 --strictPort` (outside sandbox as a daemon) **or** a non-HTTPS `npm.cmd run build` + `vite preview`. *(Never preview a `VITE_ENFORCE_HTTPS=true` build over `http://localhost` — `upgrade-insecure-requests` breaks HTTP asset loads.)* Confirm 0 console errors, 0 CSP violations, 0 external requests, 0 horizontal overflow, Scratch Pad side-docking without clipping, Back arrow returns to the Grade Hub, and Logo returns to `#/`.
4. Run the final production HTTPS build and verify CSP + SHA-384 SRI in `dist/index.html`:
   `$env:PATH = "C:\Program Files\nodejs;$env:PATH"; $env:VITE_ENFORCE_HTTPS='true'; npm.cmd run build`
5. Stage multi-unit work on a feature branch; **always ask the user before
   merging to `main` or pushing to GitHub** (`https://elementarymath.org/`).
