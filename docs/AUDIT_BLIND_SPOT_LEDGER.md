# Audit Blind-Spot Ledger — Elementary Math (Grades K–5)

This ledger tracks every defect class discovered outside automation ("unknown-unknowns"), why existing automated checks missed it, and the permanent automated check in this repository that now blocks regression.

---

## Historical & Pre-Phase-A Blind Spots

| # | Bug Class / Incident | Root Cause Why Existing Checks Missed It | Permanent Guardrail Now Blocking It |
|---|---|---|---|
| **BS-01** | **Warm-Up 0-Count Silent Pass** | Earlier sanity/generator checks iterated `topics` or `grades` and asserted `items.every(...)` without enforcing non-zero per-surface item floors; an empty generator array (`[].every(...) === true`) passed silently. | `scripts/auditOrganicSanity.ts` (`coverage-floor` enforcement: `warmUpItems >= GRADE_LIST.length * 28`, `worksheetItems >= WORKSHEET_BUILDERS.length * 5`, `exitTicketItems >= singleTopics.length * 20`, `reviewPacketItems >= GRADE_LIST.length * 12`, `wordProblemItems >= WORD_PROBLEM_MATRIX.length`) + `src/units/contentCompletenessAudit.test.ts`. |
| **BS-02** | **G3 `MeasurementTimeStudio` Ruler/Dial SVG Text-Over-Stroke & Label Overlaps** | Static SVG JSX checks and basic `svgLayoutAudit` checked only printable/server diagrams or simple non-overlap heuristics, not live browser-computed `getBoundingClientRect()` inside rendered `dist/` studios under extreme query parameters (`q=3`, `mv=400`, `deg=175`). | `scripts/auditStudioVisuals.ts` (`npm.cmd run audit:studio-visuals`) launching headless Edge CDP against `dist/` across all 48 studios + 11 extreme edge-case routes (desktop `1280×800` & mobile `390×844`) with cold `about:blank` mounts and DOM `getBoundingClientRect()` checks for `<text>` clipping, `<text>`-vs-`<text>` overlap (`>15%`), and unbacked `<text>`-over-stroke. |
| **BS-03** | **17.4% Unit Worksheet Math Oracle Coverage Gap & 7 Parser Quirks** | `verifyTextPromptWithOracle` previously ran on Exit Tickets and Review Packets, not on all 48 `WORKSHEET_BUILDERS`, leaving 82.6% of printable worksheet prompts unverified by the independent rational oracle (plus 7 answer-format parser quirks: additive shape sides vs multiplication, trailing unit prose on equations, missing-numerator fraction annotations, Box Division `R` / mixed-number fractional remainders, area-model multiplication equations, `< = >` comparison statements, and degree+class / volume+Base answers, plus `= ___` prompt stripping). | `src/math/mathOracle.ts` + `src/math/mathOracle.test.ts` + `scripts/auditOrganicSanity.ts` enforcing `verifyTextPromptWithOracle` across all 48 Unit Worksheet generators with a hard `>= 75%` coverage floor (`82.3%` achieved, `0` FAILs) and ranked unmatched generator reporting in `reports/organic-sanity-report.md`. |

---

## Phase A & B Audit-Engine Findings

| # | Bug Class / Incident | Root Cause Why Existing Checks Missed It | Permanent Guardrail Now Blocking It |
|---|---|---|---|
| **BS-04** | **Auditor Decay ("Who Audits the Auditors?")** | Individual detectors (`mathOracle`, `narrationAudit`, `universalAudits`, `diagramAudit`, `questionCraft`, `verifyDistArtifacts`) had unit tests for happy paths, but no unified mutation self-test proving every detector fails loudly on realistic negative defects. | `src/audit/auditTheAuditor.test.ts` (auto-discovered by `npm.cmd test` and Pillar 3 `*Audit*.test.ts`), planting synthetic negative fixtures & positive controls across all 8 detector families (including `768 ÷ 24 = 33`, `"a 8"`, `"an 180°"`, `"1 apples"`, `` `a ${word}` ``, inline style / `localStorage` / `"Powered by AI"` / `if (grade)`, `ten-frame` `hideCount: false` leak, QuestionCraft hint leaks & ratchet failure, and temp `dist/` CSP/SRI/>300 KB mutations). |
| **BS-05** | **`questionCraft` Missing Direct `answer-leaking-hint` Detection** | `evaluateQuestionCraftItem` checked `empty-student-hint` and `verbatim-echo-hint`, but did not flag a `student-hint` that directly printed `expectedDisplay` (e.g., `"the answer is 32"`). Also, punctuation stripping risked false-flagging clock colon hints (`"12 (:00) or 6 (:30)"`) unless matched with literal colon tokens. | `src/audit/questionCraft.ts` (`isAnswerLeakingHint` with explicit answer-phrase + standalone normalized token + colon-aware `hasLiteralToken` matching) verified in `src/audit/auditTheAuditor.test.ts` and `src/audit/questionCraftAudit.test.ts` (`0` hard defects across 5,036 items). |
| **BS-06** | **`ExitTicketPage` `?topic=` Alias Drop & Missing Explicit `aria-live="polite"`** | Shareable links documented/tested `?u=unit-2&go=1`, so `?topic=unit-2&go=1` fell back to default unit on load or in-tab hash navigation; `<div role="status">` lacked explicit `aria-live="polite"`. | `src/pages/ExitTicketPage.tsx` (`params.u ?? params.topic` across `parseExitTicketRouteState`, `useEffect` + deps, and `syncUrl`, plus explicit `aria-live="polite"`) + `src/pages/ExitTicketPage.test.ts` + `scripts/auditRuntimeBrowser.ts` R3 Probes 6 & 8. |
| **BS-07** | **Unverified Student-Locked DOM Anti-Cheat, Live SVG Manipulative Interactions & Pure Keyboard Flows** | Earlier runtime browser probes checked navigation, overflow, and Copy Link round-trips, but did not scan student-locked `&go=1`/`&student=1` DOMs for leaked answers, did not drive real SVG manipulatives across K–5, and did not complete multi-step guided flows using only `Tab`/`Enter`/`Space`/digit keyboard events. | `scripts/auditRuntimeBrowser.ts` R3 Probe 6 (Student-Locked DOM & URL Anti-Cheat Guard), Probe 7 (K–5 interactive TenFrame, NumberBond, Clock, Coins, Fraction Number Line, Protractor, Symmetry, Coordinate Plane), and Probe 8 (Keyboard-Only Box Division + Exit Ticket + `aria-live="polite"` verification). |
| **BS-08** | **Live Multi-Grade Story Remix Production Blind Spot** | Default `audit:canary` checked only Grade 5 EN & ES `stories/remix`/`worksheet`; Kindergarten ELL EN, Grade 2 Standard ES, and Grade 4 Challenge EN live Cloud Run schema/diacritic paths were untested post-deploy. | `scripts/auditProductionCanary.ts --deep` (`npm.cmd run audit:canary -- --deep`) probing live `POST /api/v1/stories/remix` across K `ell` EN, G2 `standard` ES, and G4 `challenge` EN while keeping default `audit:canary` fast and unchanged. |

---

## Phase C Visual Inspection & 5-Persona Red-Team Findings

### 1. Live Studio SVG Contact Sheet (`npm.cmd run audit:studio-visuals`, 70 Views)
- **BS-09 — `TapeDiagramSvg.tsx` Left-Edge `<text>` Clipping (`/g4/unit-5/comparison-measurement`):**
  - *Finding:* `"Compare (4×)"` (and `"Compare (12×)"` / `"Trap (...)"`) at `x="86" textAnchor="end"` clipped past `x = 0` inside `viewBox="0 0 640 ..."`.
  - *Fix:* Shifted `startX` from `96` to `118`, label `x` from `86` to `108`, and `maxTrackW` to `410` in `src/units/g4-comparison-measurement/components/TapeDiagramSvg.tsx`.
- **BS-10 — `ProtractorSvg.tsx` Base Scale Label Overlap (`/g4/unit-7/angles-shapes`, `deg=60` & `deg=175`):**
  - *Finding:* `"0° Inner"` overlapped `"0"` by 19% and `"0° Outer"` overlapped `"180"` by 16% at `y = cy + 13`.
  - *Fix:* Extended `viewBox` to `0 0 368 232`, expanded protractor base skirt to `cy + 25`, moved `"0° Inner"` / `"0° Outer"` down to `y = cy + 20`, and shifted the angle badge pill to `cy + 29` in `src/units/g4-angles-shapes/components/ProtractorSvg.tsx`.
- **BS-11 — `QuarterInchRulerAndPlotSvg.tsx` Unit Label Overlap (`/g3/unit-6/measurement-time?tab=ruler-plot&q=3`, Desktop & Mobile):**
  - *Finding:* `"inches"` (`x = startX + 20 * qStep + 10`, `textAnchor="end"`) collided with `"5"` (`x = startX + 20 * qStep`) by 35%.
  - *Fix:* Centered `"inches"` at `x = startX + 18 * qStep` between the `4` and `5` markings in `src/units/g3-measurement-time/components/QuarterInchRulerAndPlotSvg.tsx`.
- **BS-12 — `auditStudioVisuals.ts` Dial Scale Edge Route Mode:**
  - *Finding:* Visual inspection of `tile-5.png` showed `?mode=demo&tab=volume-mass&mu=g&mv=400` rendered the Beaker preset rather than `DialScaleSvg` because Demo mode selects preset #0 while Explore mode reads `mu` & `mv`.
  - *Fix:* Switched the two dial-scale edge routes in `scripts/auditStudioVisuals.ts` to `?mode=explore&tab=volume-mass&mu=g&mv=400` and `mv=1000`, confirming `DialScaleSvg` renders cleanly across Desktop and Mobile (`70/70` views PASS).

### 2. Cloud Server PDFKit WinRT Rasterization (`npm.cmd run audit:pdf-visuals`, 12 PDFs / 24 PNGs)
- **BS-13 — `server/src/services/pdfGenerator.ts` Header Badge Line Wrap (`g1-es-p1.png`):**
  - *Finding:* Multimodal PNG inspection of `g1-es-p1.png` caught `"Tema: Taller"` wrapping onto two lines inside its single-line `13pt` pill because `width: bw - badgePadX * 2` had zero rounding slack.
  - *Fix:* Added `+ 2pt` width slack (`Math.ceil(doc.widthOfString(badge)) + badgePadX * 2 + 2`) and omitted `{ width }` when `lineBreak: false`.
- **BS-14 — `server/src/services/pdfWorkspaces.ts` Ruler Outer-Border Label Collision (`g1-en`, `g2-en`, `g3-es`):**
  - *Finding:* Visual PNG inspection showed `0` and `max` whole-number labels (`0`, `4`, `10`, `12`) sitting directly atop the left/right vertical border strokes of `drawRuler` and `drawRulerMeasure`.
  - *Fix:* Added a `10pt` horizontal inset (`tickStartX = x + padX + 10`, `tickSpanW = rulerW - 20`) inside the ruler body and scaled tick heights to `rulerH`.
- **BS-15 — `server/src/services/pdfWorkspaces.ts` Dial Scale & Clock Hands Crossing Numerals (`g1-en`, `g2-es`, `g3-es`):**
  - *Finding:* Visual PNG inspection showed `drawScale` pointer needle (`r - 10`) crossing `"400"` (at `r - 12.5`), and `drawClock`/`drawClockFace` minute hand (`r * 0.75`) crossing `"6"`, `"7"`, and `"9"` (at `r - 12.5`).
  - *Fix:* Shortened `drawScale` pointer needle to `r - 22` (with an amber rim marker dot at `r - 4.5`), placed clock numerals at `r - 11`, and shortened clock hands to `hour = r * 0.40`, `minute = r * 0.56`.
- **Permanent Guardrail:** `scripts/auditServerPdfVisuals.ts` (`npm.cmd run audit:pdf-visuals`) generates 12 EN+ES K–5 PDFKit worksheets, decodes Flate/WinAnsi streams for mojibake & Spanish diacritics (`á, é, í, ó, ú, ñ, ¿, ¡`), verifies exact 2-page count, rasterizes all 24 pages via Windows WinRT `Windows.Data.Pdf.PdfDocument`, and checks `0.5%–65%` non-blank ink density (`12/12` PASS).

### 3. Structured 5-Persona Walkthrough Summary
1. **Kindergarten Early Reader on iPad (`390×844` / touch):** Verified `#/gk/unit-1/counting-10` & `#/gk/unit-5/make-10` (`tile-6.png`, `auditRuntimeBrowser` Probe 7, and mobile viewport checks) — `EarlyReaderToggle` defaults ON, `SpeakButton` prominent without autoplay, `48–56px` touch targets, live TenFrame & NumberBond interaction, zero horizontal overflow.
2. **3rd-Grade ELL Student in Spanish:** Verified EN/ES bilingual parity via `auditCrossBrowser.ts` (Bilingual Glossary modal across Firefox/WebKit), `auditServerPdfVisuals.ts` (`g3-es-p1.png` / `p2.png` with intact `á, é, í, ó, ú, ñ, ¿, ¡`), and `auditProductionCanary.ts --deep` (`POST /api/v1/stories/remix` ES validation).
3. **5th-Grader Poking `&go=1`, `&student=1` & Edge Inputs:** Verified via R3 Probes 6 & 8 (`#/exit-ticket?topic=unit-2&s=202605&go=1`, `#/word-problems?grade=5&s=202605&student=1`, `#/division?mode=guided` with 0-placeholder Hundreds step + Tens step, and `4082 ÷ 6` edge case) — zero teacher controls, zero DOM answer leaks, full keyboard + `aria-live="polite"` flow.
4. **Teacher Printing B&W Copies on Chromebook (`1366×768`):** Verified via `auditSite` P10/P11/P12, `auditCrossBrowser` (`@media print`, `Class Display` toggle), Copy Link round-trip probes, and `audit:pdf-visuals` high-contrast B&W/hatched Page 1 & Page 2 PDFs.
5. **District IT Privacy / Security Reviewer:** Verified via `src/security.test.ts`, `scanSourceFilesForUniversalHygiene`, `verifyDistArtifacts`, `auditProductionCanary.ts` (live CSP, SHA-384 SRI, security headers, `security.txt`, 0 third-party network requests), zero persistent storage, zero analytics/trackers, and zero AI/LLM branding.
