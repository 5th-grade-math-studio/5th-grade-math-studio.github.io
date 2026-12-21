---
name: add-math-studio-unit
description: >-
  Use this skill when adding a new 5th-grade math unit, lesson, or interactive
  visual manipulative studio to the 5th-Grade Math Studio React + Vite app
  (e.g., Fractions, Volume, Coordinate Plane, Order of Operations) and
  verifying/deploying it to GitHub Pages.
---

# Add a 5th-Grade Math Studio Unit

Follow project rules in `GEMINI.md` (zero student data, warm notebook palette,
5 color-coded math roles, standardized 4-mode rhythm).

## Step 1: Pure Exact Math Engine + Unit Tests
1. Create `src/math/<topic>.ts` using **exact integer/string arithmetic**
   (never raw IEEE-754 floating-point math for decimals, fractions, or rounding).
   Include:
   - Input validation with friendly classroom error messages.
   - Structured step-by-step solver with plain-language `narration`, `promptTitle`, and `promptTip`.
   - Misconception-aware diagnostic feedback (e.g., wrong decimal point, forgot carry, upside-down subtraction, zero placeholder).
   - Curated presets + random problem generator respecting difficulty filters.
2. Create `src/math/<topic>.test.ts` covering edge cases (zeros, regrouping,
   carry-over, non-terminating/invalid inputs, random generators).
3. Run `$env:PATH = "C:\Program Files\nodejs;$env:PATH"; npm.cmd test` and fix
   any failures before building UI.

## Step 2: Reusable Visual Manipulatives
Create components under `src/units/<slug>/components/`:
- Keep every visual self-contained as inline SVG/HTML (zero external assets).
- **Mobile scroll containment (critical):** Any CSS Grid column wrapping an
  `overflow-x-auto` board MUST use `minmax(0, 1fr)` on the grid track and
  `min-w-0` on the board wrapper so wide boards scroll inside their rounded card
  instead of overflowing the `390px` viewport.
- **No left-edge clipping on mobile:** Use `justify-start sm:justify-center`
  plus `px-1` on scrollable board wrappers.
- **SVG label clearance:** Place zone/axis labels away from marker stems,
  curved arcs, and benchmark pills; give SVGs explicit padding below bottom text.
- **Spaced headers:** Separate place-value labels and active phase pills with
  flex gaps (`gap-x-2 gap-y-1`) so labels never concatenate.

## Step 3: Standardized 4-Mode Studio
Create `src/units/<slug>/<Unit>Studio.tsx`:
- Render `<ModeSwitcher mode={mode} onChange={...} colorKey={...} />` with
  concise Color Key labels so all 4 tabs stay on one row at `1280px`.
- Implement all 4 modes:
  1. **Sandbox / Explore (`explore`)** — open-ended teacher modeling.
  2. **Step-Through Demo (`demo`)** — presets, custom loader, `←`/`→` keyboard
     shortcuts, `Auto-Play` (Slow/Normal/Fast), `Reset`, narration banner.
  3. **Guided Builder (`guided`)** — step-by-step inputs, `Show Step`, diagnostic
     hints, clickable helper rows filling the active input when promised, and
     button labels matching instructional prompt copy verbatim.
  4. **Sprint (`sprint`)** — in-memory `SprintScoreboard`, filters, instant
     visual verification.
- Register active Guided/Sprint inputs with `useClassroom().registerKeypadHandler`
  so the floating Touch Keypad works cleanly without stealing focus.
- Sync route parameters (`mode`, `tab`, problem values) via `updateParams` for
  stateless **Copy Link** sharing.

## Step 4: Wire Hub & Hash Router
1. Add the route and `AppHeader` title/subtitle in `src/App.tsx`.
2. Add the active studio card in `src/pages/HubPage.tsx` with `Sandbox`,
   `Demo`, `Guided`, and `Sprint` buttons (`shrink-0 flex-wrap lg:flex-nowrap`
   on desktop action rows so buttons stay on one line).

## Step 5: Automated Verify, Privacy Audit & Deploy
1. Run inside the sandbox:
   - `npm.cmd test`
   - `npm.cmd run build` (`tsc --noEmit && vite build`)
   - Privacy grep over `src/` and `index.html`: confirm zero matches for
     `localStorage`, `sessionStorage`, `document.cookie`, `indexedDB`,
     `fonts.googleapis`, or external `https://` URLs (other than footer prose).
2. Visually verify on desktop (`1280×800`) and mobile (`390×844`) via browser
   subagent: zero console errors, zero external network requests, zero
   page-level horizontal overflow (`scrollWidth <= innerWidth`), and clickable
   `Easy Multiples` / helper flows work end-to-end.
3. Commit and push to `main` (GitHub Actions auto-tests, builds, and publishes
   to `https://5th-grade-math-studio.github.io/`).
