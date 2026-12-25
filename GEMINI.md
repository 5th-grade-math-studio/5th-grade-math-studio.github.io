# Elementary Math (Grades K–5) — Project Rules

## 1. Non-Negotiable Privacy-First & Zero-Data Rules
This app (`https://elementarymath.org/`) is a 100% free, ad-free, login-free, store-link-free, zero-data classroom tool for Grades K–5 students (all 42 Units / 48 Studios across Grades K–5 live). Every feature, refactor, and dependency MUST obey these rules:

- **100% free & zero commercial links:** Keep `https://elementarymath.org/` completely free, ad-free, and free of store or purchase links.
- **No accounts or logins:** Never add authentication, user profiles, names, emails, or student identifiers.
- **No persistent client storage:** Never use `localStorage`, `sessionStorage`, `IndexedDB`, Cache API for user state, or `document.cookie`.
- **No analytics or telemetry:** Never include tracking scripts, beacons, error-reporting SDKs, or third-party analytics.
- **Zero third-party assets or trackers at runtime:** Do not load Google Fonts, external CDNs, external images, audio files, or remote scripts at runtime. Bundle all code, icons, inline SVG manipulatives, and Web Audio synthesized sounds locally so strict school web filters never break the app.
- **Strict CSP & SHA-384 SRI:** Builds enforce `default-src 'none'`, `script-src 'self'`, `style-src 'self'` (zero `'unsafe-inline'`), dynamic single-origin `connect-src` via `src/services/cspPolicy.ts` (default `connect-src 'none'`), and SHA-384 Subresource Integrity hashes computed in `vite.config.ts` `closeBundle()`. Never call `XMLHttpRequest`, `WebSocket`, `sendBeacon`, or `EventSource` in `src/`.
- **Optional Stateless Story & PDF Service (`VITE_API_BASE_URL`):** By default, builds enforce `connect-src 'none'` (`src/services/cspPolicy.ts`). When explicitly configured with a single validated HTTPS first-party Cloud Run origin (`VITE_API_BASE_URL`), `src/services/cloudApi.ts` is the **only** file in `src/` allowed to call `fetch()`, strictly using `credentials: 'omit'` and `AbortController` timeouts to send only structured math parameters and theme/reading-level chips (zero student PII, zero logins, zero cookies, zero storage). Never display `"AI"`, `"Gemini"`, `"LLM"`, or `"Powered by AI"` in user-facing UI copy.
- **Zero inline styles:** Never write `style={{...}}` or `style="..."` in `.ts`/`.tsx` files (`src/security.test.ts` fails the build). Use inline `<svg>` geometry attributes or static CSS classes in `src/index.css`.
- **In-memory session stats only:** Sprint scores, streaks, accuracy, and solved counts live strictly in React component state and reset cleanly when the page refreshes or closes.
- **Stateless URL sharing only:** Shareable links (Copy Link) encode only route and math parameters in the URL hash (e.g., `#/division?mode=guided&a=768&b=24` or `#/decimals/place-value?mode=demo&tab=round&n=4.672`). Never encode student names, scores, or tracking IDs.

## 2. Visual Design System — Warm Classroom Notebook
Maintain visual consistency across every unit and lesson:

- **Canvas & Surfaces:**
  - Page background: warm cream `#FAF7F2` with a subtle 22×22px `#E5DED2` dot-grid pattern (`.notebook-bg`).
  - Primary card surface: crisp white `#FFFFFF` with rounded corners and soft tactile borders (`#DFD7CB`).
  - Secondary strip / tray: warm sand `#F5F1EA`.
  - Primary ink: deep slate `#1E293B`; muted ink: `#475569` / `#64748B`.
  - Brand accent: teal `#0F766E` / `#14B8A6`.
- **Typography:** Rounded system UI sans-serif (`ui-rounded, "SF Pro Rounded", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`) with `tabular-nums` on every number, grid cell, equation, and score tile.
- **Five Color-Coded Math Roles (consistent across all Grades K–5; universal `LaunchPage.tsx` labels in bold):**
  1. **Slate** (`#EEF2F6` bg / `#CBD5E1` border / `#1E293B` text): **Whole / Total** (Dividend / Base Value).
  2. **Amber** (`#FEF3C7` bg / `#F59E0B` border / `#92400E` text): **Part / Divisor** (Tenths / Key Parameter).
  3. **Emerald** (`#D1FAE5` bg / `#10B981` border / `#065F46` text): **Answer / Match** (Quotient / Hundredths / Verified Answer).
  4. **Rose** (`#FFE4E6` bg / `#FB7185` border / `#9F1239` text): **Take Away / Product** (Thousandths / Subtracted Amount).
  5. **Indigo** (`#E0E7FF` bg / `#6366F1` border / `#3730A3` text): **Regroup / Pattern** (Remainder / Carry / Midpoint / Annexed Zeros).
- **Multi-Grade K–5 Foundation, Registry & Grade Accents (`src/data/curriculum.ts`, `src/data/studioRoutes.ts`):**
  - Unified `GradeId = 0 | 1 | 2 | 3 | 4 | 5` (`0` = Kindergarten internally; user-facing labels/CCSS/URLs use `Kindergarten` / `K` / `#/grade-k` / `/gk/unit-X/...`; URL parsers `parseGradeId(...)` accept both `grade=k` and `grade=0`, paired with `formatGradeShort`, `formatGradeLabel`, `formatGradeParam`, `getGradeCcssPrefix`, `getGradeHubPath`, `getGradeRoutePrefix`, `getGradeAccent`, `getCurriculumTotals`, `getGradeCurriculum`, `CURRICULUM_BY_GRADE`, and `TARGET_UNITS_PER_GRADE = 7`).
  - `GRADE_LIST` is `[0, 1, 2, 3, 4, 5]` (42 Units / 48 Studios live across Kindergarten–Grade 5) and scales dynamically across `LaunchPage.tsx` and `getCurriculumTotals`. Every legacy Grade 5 URL (`#/division`, `#/decimals/*`, `#/unit-*`) works permanently.
  - Declarative `STUDIO_ROUTES` registry (`STUDIO_ROUTE_LIST`, `STUDIO_ROUTES`, `getStudioRoute` in `src/data/studioRoutes.ts`) powers dynamic dispatch in `src/App.tsx` alongside `GRADE_LIST` Grade Hubs (`#/grade-k`, `#/grade-1` .. `#/grade-5`).
  - WCAG AA grade accents in `GRADE_ACCENTS` (keep all 5 math role colors identical across every grade): **Kindergarten Rose** (`bg-rose-700` / `hover:bg-rose-800`), **Grade 1 Sky** (`bg-sky-700` / `hover:bg-sky-800`), **Grade 2 Emerald** (`bg-emerald-700` / `hover:bg-emerald-800`), **Grade 3 Amber** (`bg-amber-700` / `hover:bg-amber-800` — never `bg-amber-600`, `bg-amber-500 text-white`, or `orange-*`), **Grade 4 Indigo** (`bg-indigo-600` / `hover:bg-indigo-700`), **Grade 5 Teal** (`bg-teal-700` / `hover:bg-teal-800`).
  - **Falsy-Zero Kindergarten (`grade === 0`) Safety:** Never write `if (grade)`, `!grade`, or `grade ? ...` for `GradeId` (`0` is falsy in JS) — always check `grade !== undefined` / `grade === undefined`. Never construct prefixes with `` `g${grade}-` `` directly; use `getGradeRoutePrefix(grade)`, `formatGradeLabel(grade)`, and `formatGradeParam(grade)` so Kindergarten emits `gk-` / `/gk/` / `grade=k` / `"Kindergarten"` (never `"g0-"` or `"Grade 0"`).
- **Class Display Mode:** Toggling `html.class-display` scales root font size from `16px` to `20px` and strengthens border/ink contrast for classroom projectors and smartboards.
- **Responsive Classroom Fit & Modals:** Design for projector/smartboard, student Chromebooks (`640–1024px`), and mobile (`390px`) with zero horizontal overflow, `44px` minimum mobile touch targets (`48–56px` for K–2 manipulatives), and wrapping toolbars. Render modals/overlays through `createPortal(..., document.body)` with `html.modal-open` scroll-lock, `100dvh` height caps, and `env(safe-area-inset-*)` padding.

## 3. Standardized 4-Mode Studio Architecture & Shared Shell
Every math studio/lesson must expose the exact same 4-mode rhythm via `ModeSwitcher`:

1. **Sandbox / Explore (`explore`):** Open-ended interactive manipulative canvas for live teacher modeling (no right/wrong grading prompts).
2. **Step-Through Demo (`demo`):** Worked examples with curated presets, custom loader, `←`/`→` keyboard shortcuts, `Auto-Play` with Slow/Normal/Fast speed, `Reset`, and plain-language narration banner.
3. **Guided Builder (`guided`):** Scaffolded multi-step practice with contextual tips, `Show Step`, misconception-aware diagnostic wrong-answer feedback, and clear completion verification.
4. **Sprint (`sprint`):** Self-paced fluency practice using the shared in-memory `SprintScoreboard` (`Score`, `Streak`, `Accuracy`, `Solved`, `Reset Stats`).

**All 48 studios** use the shared `useStudioShell` hook (`src/hooks/useStudioShell.ts`, including optional `extraParams` on `setMode`/`setTab`) to consolidate `mode` & `tab` hash-param sync, Demo `←`/`→` keyboard shortcuts, `Auto-Play` (`DEMO_SPEED_MS`), `earlyReaderMode` (default `true` for `grade <= 2`), `useWorksheetPrint` (`triggerPrint`, `triggerDownloadPdf`, `printOverlay`), `playSound`, `setActiveSpeechText` + `stopSpeaking()` unmount cleanup, and `registerKeypadHandler` cleanup.

- **Scratch-Pad-Safe Container Queries & Demo Loaders:** Every studio root `<main>` sets `@container` and inner workspace grids use `@min-[...]` container queries (never viewport `md:`/`lg:` on inner grids) so side-docking the Scratch Pad never clips boards. Every Step-Through Demo mode includes a validated freeform custom problem loader alongside curated presets.
- **K–2 Early Reader Parity:** All 21 K–2 studios wire `<EarlyReaderToggle />` + `<SpeakButton prominent={earlyReaderMode} />` (manual tap-to-read only, autoplay OFF by default, `48–56px` touch targets).

For K–2 visual models, compose the 7 reusable zero-inline-style SVG manipulatives under `src/components/manipulatives/` (barrel `src/components/manipulatives/index.ts`): `TenFrameSvg.tsx`, `RekenrekSvg.tsx`, `NumberBondSvg.tsx`, `BaseTenBlocksSvg.tsx`, `OpenNumberLineSvg.tsx`, `CoinsAndClockSvg.tsx`, and `PictureBarRulerSvg.tsx`.

All studios live inside the shared `AppHeader` toolbar providing:
- Grade-aware `←` Back button (returns to that studio's Grade Hub) and clickable **Elementary Math** logo (returns to `#/` Launch Page)
- `Class Display` toggle
- `Sound On / Muted` toggle (synthesized Web Audio only)
- `Read Aloud` toggle (local browser Speech Synthesis only; clear via `setActiveSpeechText(null)` on unmount)
- `Keypad` toggle (optional compact on-screen number/decimal keypad for touch/smartboards)
- `Copy Link` button (stateless hash URL)
(On mobile `< md`, controls tuck cleanly into an expandable 2×2 `Tools` tray.)

## 4. Engineering & Quality Rules
- **Exact Math Engines & Barrel-Decomposed Modules:** Place all math logic, step generation, problem generators, and diagnostic feedback in pure TypeScript modules under `src/math/`. Never use raw floating-point arithmetic for decimal comparisons, rounding, or place-value shifting — use exact string/integer representation. Multi-grade generators and print mappers are decomposed by grade behind backward-compatible barrel exports (`src/math/exitTicket/{types,helpers,gradeK,grade1,grade2,grade3,grade4,grade5,index}.ts`, `src/math/warmUp/{types,gradeK,grade1,grade2,grade3,grade4,grade5,index}.ts`, `src/math/warmUpGenerator/{helpers,gradeK,grade1,grade2,grade3,grade4,grade5,index}.ts`, `src/math/printWorkspace/{shared,k2,gradeK,grade1,grade2,grade3,grade4,grade5,index}.ts`).
- **Anti-Spoiler & Visual-Narration Parity:** Guided hints and unrevealed SVG/grid states must scaffold thinking without leaking the exact answer (use dashed role-tinted placeholders). Every Demo step, diagram, axis, pluralization (`1 layer` vs `2 layers`), and `rows × cols` layout must match its narration verbatim.
- **Topic-Matched Non-Spoiling Printable Workspaces:** Every printable worksheet, review packet, Cloud PDF (`server/`), and `store-kit/` PDF must supply the structured medium matching its math topic via `WorksheetPrintLayout.tsx` (`renderK2Visual.tsx`, `renderG3Visual.tsx`, `renderG4Visual.tsx`, `renderG5Visual.tsx`), `src/math/printWorkspace/`, and `server/src/services/pdfWorkspaces.ts` — including the 7 non-spoiling K–2 workspaces (`ten-frame`, `number-bond`, `base-ten-chart`, `open-number-line`, `coin-tray`, `clock-face`, `ruler-measure`) and 3–5 workspaces (Quadrant I coordinate grids, number lines, box-division frames, area-model grids, factor-pair tables, angle/strip diagrams) instead of generic blank `work-box` squares — while never leaking the answer through pre-counted boxes, ticks, or shaded regions (e.g., `? × 5 = 20` must show `? groups`, not 4 boxes).
- **Box Division Fractional Remainders:** Keep all `Exact / Remainders` filter toggles, and express remainders as mixed numbers `quotient r/d` (with simplified form in parentheses when reducible) using dedicated Step 6 (`fractionRemainder`).
- **Automated Guardrails (Self-Expanding Audit Architecture):** Every module in `src/math/` must have a matching `*.test.ts` suite (`src/units/contentCompletenessAudit.test.ts` enforces pairing). All audit registries auto-expand with new units, studios, and grades without manual registration lists:
  - **Auto-discovered worksheets:** `WORKSHEET_BUILDERS` in `src/math/diagramAudit/auditor.ts` (dual Vitest `import.meta.glob` + plain-Node `fs`/`pathToFileURL` discovery) and `src/units/worksheetAcceptance.test.ts` automatically discover every `src/units/*/worksheet.ts` (`build*Worksheet`).
  - **Auto-discovered studio behavioral & parity specs:** `src/units/studioBehavioralHarness.ts` and `src/units/studioParityAcceptance.test.ts` dynamically discover `src/units/*/*Studio.tsx` via `STUDIO_ROUTE_LIST` and `src/data/studioRoutes.ts`, automatically extracting `defaultMode` and `parseTab` tabs so new studios and grades immediately receive 4-mode behavioral, `@container`, and K–2 Early Reader coverage.
  - **Registry-driven set equality:** `mathOracleAudit.test.ts`, `ccssBoundsAudit.test.ts`, `choiceEquivalenceDiagnosticAudit.test.ts`, and `arithmeticChainAudit.test.ts` assert exact sorted set equality against `STUDIO_ROUTE_LIST` and `CURRICULUM_BY_GRADE` (reporting exact missing/extra routes instead of magic length counts).
  - **Single content-completeness gate:** `src/units/contentCompletenessAudit.test.ts` verifies bidirectional `src/units/*/*Studio.tsx` ↔ `STUDIO_ROUTE_LIST` ↔ `CURRICULUM_BY_GRADE` ↔ `src/units/*/worksheet.ts` pairing, full curriculum unit coverage (`exitTicket`, `warmUp`, `warmUpGenerator`, `printWorkspace`, and `reviewPacket` with non-fallback unit matching), and `src/math/*.ts` → `*.test.ts` pairing.
  - Keep `npm.cmd run typecheck`, `npm.cmd test`, `npx.cmd vitest run --root store-kit` (root `vite.config.ts` scopes `npm.cmd test` to `src/**/*.test.ts`), and `VITE_ENFORCE_HTTPS=true npm.cmd run build` green.
- **On-Demand Full-Site Audit:** Run `npm.cmd run audit:site` (Pillars 1–7, sandbox-safe; Pillar 3 auto-discovers and requires all `*Audit*.test.ts`, `*Acceptance*.test.ts`, `*Regression*.test.ts`, and `*Behavioral*.test.ts` suites across `src/`, `server/src/`, and `store-kit/` plus the core baseline; Pillar 6 validates `k5-curriculum-manifest.json` counts dynamically against `getCurriculumTotals(GRADE_LIST)` while keeping Store-Kit SKU 1 strictly scoped to Grades 3–5), `npm.cmd run audit:site:full` (adds Pillar 8 headless Edge CDP sweep across all routes/viewports, interactive probes, and `@media print` DOM/SVG checks), or `npm.cmd run audit:site:live` (adds Pillar 9 CI/deploy check) — guided by `.agents/skills/audit-full-site/SKILL.md`.
- **Git Branch & Push Safety:** Stage multi-unit expansions on a dedicated branch (e.g., `grades-3-4-expansion`) and **always ask before pushing to GitHub or merging to `main`**.
- **Static Hosting Compatibility:** Keep `base: './'` in `vite.config.ts` and use hash-based routing (`window.location.hash`) so `dist/` deploys identically to GitHub Pages, Firebase Hosting, or any static host without server rewrite rules.
- **UI Copy & Accessibility:** Ensure button labels match instructional prompt copy verbatim, keep place-value headers properly spaced (never concatenate text labels), provide keyboard support and visible focus rings, and support `aria-pressed` / `aria-label` on icon/toggle controls.
