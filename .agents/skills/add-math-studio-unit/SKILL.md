---
name: add-math-studio-unit
description: >-
  Use this skill when adding or modifying an Elementary Math unit, lesson, or
  interactive visual manipulative studio across Grades 3, 4, or 5 (e.g., Equal
  Groups, Fractions, Area/Volume, Multi-Digit Ops, Decimals, Angles, Coordinate
  Plane), wiring printable worksheets or Exit Tickets, and verifying/deploying.
---

# Add an Elementary Math Studio Unit (Grades 3–5)

Follow project rules in `GEMINI.md` (zero student data, zero inline styles,
warm notebook palette, 5 math role colors, standardized 4-mode rhythm).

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
Create components under `src/units/<slug>/components/`:
- Self-contained inline SVG/HTML only (zero external assets).
- **Zero inline styles:** Never write `style={{...}}` or `style="..."`
  (`src/security.test.ts` enforces `style-src 'self'`). Use SVG attributes
  (`x`, `y`, `width`, `height`, `rx`, `fill`, `stroke`) or static CSS classes in `src/index.css`.
- **Accessible contrast:** For Grade 3 amber fills with white text, use
  `bg-amber-700` / `hover:bg-amber-800` — never `bg-amber-600` or `orange-*`.
- **Mobile scroll containment:** Any CSS Grid column wrapping an
  `overflow-x-auto` board MUST use `minmax(0, 1fr)` on the grid track and
  `min-w-0` on the board wrapper so wide boards scroll inside their rounded card
  instead of overflowing the `390px` viewport (`justify-start sm:justify-center` + `px-1`).
- **Dashed role-tinted unrevealed cells & SVG clearance:** Keep unrevealed `?`
  cells visible with dashed role borders (never invisible `border-transparent`),
  keep labels clear of marker stems/arcs, and separate headers with flex gaps.
- **Visual-narration parity:** Verify `rows × cols` layout, tick marks, clock
  hands, protractor angles, and shaded regions match the narration verbatim.

## Step 3: Standardized 4-Mode Studio
Create `src/units/<slug>/<Unit>Studio.tsx`:
- Render `<ModeSwitcher mode={mode} onChange={...} colorKey={...} onPrintWorksheet={triggerPrint} />`
  with concise Color Key labels so all 4 tabs stay on one row at `1280px`.
- Include `QuickTipCard` (3 concise steps + `Watch Out:` misconception tip).
- Implement all 4 modes:
  1. **Sandbox / Explore (`explore`)** — open-ended teacher modeling.
  2. **Step-Through Demo (`demo`)** — presets, custom loader, `←`/`→` keyboard
     shortcuts, `Auto-Play` (Slow/Normal/Fast), `Reset`, narration banner.
  3. **Guided Builder (`guided`)** — step-by-step inputs, `Show Step`,
     non-spoiling hints (never leak the exact answer before submit), diagnostic
     feedback, clickable helper rows filling the active input, and button labels
     matching instructional prompt copy verbatim.
  4. **Sprint (`sprint`)** — in-memory `SprintScoreboard`, filters, verification.
- Wire `SpeakButton` / `setActiveSpeechText` (clear with `setActiveSpeechText(null)`
  and `stopSpeaking()` on unmount) and `useClassroom().registerKeypadHandler`.
- Sync route parameters (`mode`, `tab`, problem values) via `updateParams`.

## Step 4: Wire Curriculum, Routes, Worksheets, Exit Ticket & Modals
1. Register the studio in `src/data/curriculum.ts` (use `primaryMode: 'explore'`,
   exact `standardTag`, `standardsFull`, `skillsSummary`; `GradeHubPage.tsx`,
   `LaunchPage.tsx`, and `SchoolApprovalModal.tsx` read from it automatically).
2. Add the lazy route in `src/App.tsx` (legacy Grade 5 URLs stay unchanged;
   new Grade 3/4 studios use `/g3/unit-X/...` and `/g4/unit-X/...`).
3. Add printable worksheet support:
   - Create `src/units/<slug>/worksheet.ts` (6–8 deduplicated, varied problems).
   - Add the `WorksheetVisual` union member in `src/components/worksheet/types.ts`.
   - Add the zero-inline-style renderer in `src/components/worksheet/WorksheetPrintLayout.tsx`.
   - Supply a topic-matched structured workspace (coordinate grid, number line, box-division frame, area model, strip model, etc.) rather than a blank box, and assert in unit tests that unrevealed answers are never leaked by group/tick counts.
   - Register the builder in `src/units/worksheetAcceptance.test.ts`.
4. Update expected studio count in `src/visualParity.test.ts`.
5. If adding/updating Exit Ticket coverage, update `src/math/exitTicket.ts`
   and `src/math/exitTicket.test.ts` (self-contained prompts, non-spoiling hints).

## Step 5: Verify, Browser Walkthrough & Stage Safely
1. Run `npm.cmd run typecheck` (0 errors).
2. Run `npm.cmd test` (all math suites + `security.test.ts` + `visualParity.test.ts` + `worksheetAcceptance.test.ts` + `exitTicket.test.ts`).
3. Run production HTTPS build and verify CSP + SHA-384 SRI in `dist/index.html`:
   `$env:VITE_ENFORCE_HTTPS='true'; npm.cmd run build`
4. Verify in browser at `1280×800` and `390×844` on `http://localhost:4173/`:
   0 console errors, 0 CSP/SRI violations, 0 external requests, 0 horizontal
   overflow, Back arrow returns to the Grade Hub, Logo returns to `#/`.
5. Stage multi-unit work on a feature branch; **always ask the user before
   merging to `main` or pushing to GitHub** (`https://elementarymath.org/`).
