# 5th-Grade Math Studio — Project Rules

## 1. Non-Negotiable Privacy-First & Zero-Data Rules
This app is a safe, zero-data classroom tool for 5th-grade students. Every feature, refactor, and dependency MUST obey these rules:

- **No accounts or logins:** Never add authentication, user profiles, names, emails, or student identifiers.
- **No persistent client storage:** Never use `localStorage`, `sessionStorage`, `IndexedDB`, Cache API for user state, or `document.cookie`.
- **No analytics or telemetry:** Never include tracking scripts, beacons, error-reporting SDKs, or third-party analytics.
- **Zero third-party assets or trackers at runtime:** Do not load Google Fonts, external CDNs, external images, audio files, or remote scripts at runtime. Bundle all code, icons, inline SVG manipulatives, and Web Audio synthesized sounds locally so strict school web filters never break the app.
- **Optional Stateless Story & PDF Service (`VITE_API_BASE_URL`):** By default, builds enforce `connect-src 'none'` (`src/services/cspPolicy.ts`). When explicitly configured with a single validated HTTPS first-party Cloud Run origin (`VITE_API_BASE_URL`), `src/services/cloudApi.ts` is the **only** file in `src/` allowed to call `fetch()`, strictly using `credentials: 'omit'` and `AbortController` timeouts to send only structured math parameters and theme/reading-level chips (zero student PII, zero logins, zero cookies, zero storage). Never display `"AI"`, `"Gemini"`, `"LLM"`, or `"Powered by AI"` in user-facing UI copy.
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
- **Five Color-Coded Math Roles (consistent across all units):**
  1. **Slate** (`#EEF2F6` bg / `#CBD5E1` border / `#1E293B` text): Dividend / Whole / Base Value.
  2. **Amber** (`#FEF3C7` bg / `#F59E0B` border / `#92400E` text): Divisor / Tenths / Key Parameter.
  3. **Emerald** (`#D1FAE5` bg / `#10B981` border / `#065F46` text): Quotient / Hundredths / Verified Answer.
  4. **Rose** (`#FFE4E6` bg / `#FB7185` border / `#9F1239` text): Product / Thousandths / Subtracted Amount.
  5. **Indigo** (`#E0E7FF` bg / `#6366F1` border / `#3730A3` text): Remainder / Carry / Midpoint / Annexed Zeros.
- **Class Display Mode:** Toggling `html.class-display` scales root font size from `16px` to `20px` and strengthens border/ink contrast for classroom projectors and smartboards.
- **Responsive Classroom Fit:** Design for projector/smartboard, student Chromebooks (including split-screen ~640–1024px), and narrow mobile widths (`390px`) with zero horizontal right-edge clipping and clean wrapping toolbars.

## 3. Standardized 4-Mode Studio Architecture
Every math studio/lesson must expose the exact same 4-mode rhythm via `ModeSwitcher`:

1. **Sandbox / Explore (`explore`):** Open-ended interactive manipulative canvas for live teacher modeling (no right/wrong grading prompts).
2. **Step-Through Demo (`demo`):** Worked examples with curated presets, custom loader, `←`/`→` keyboard shortcuts, `Auto-Play` with Slow/Normal/Fast speed, `Reset`, and plain-language narration banner.
3. **Guided Builder (`guided`):** Scaffolded multi-step practice with contextual tips, `Show Step`, misconception-aware diagnostic wrong-answer feedback, and clear completion verification.
4. **Sprint (`sprint`):** Self-paced fluency practice using the shared in-memory `SprintScoreboard` (`Score`, `Streak`, `Accuracy`, `Solved`, `Reset Stats`).

All studios live inside the shared `AppHeader` toolbar providing:
- `Class Display` toggle
- `Sound On / Muted` toggle (synthesized Web Audio only)
- `Keypad` toggle (optional compact on-screen number/decimal keypad for touch/smartboards)
- `Copy Link` button (stateless hash URL)

## 4. Engineering & Quality Rules
- **Exact Math Engines:** Place all math logic, step generation, problem generators, and diagnostic feedback in pure TypeScript modules under `src/math/`. Never use raw floating-point arithmetic for decimal comparisons, rounding, or place-value shifting — use exact string/integer representation.
- **Unit Tests:** Every module in `src/math/` must have a Vitest unit test suite (`*.test.ts`). Keep `npm test` and `npm run typecheck` passing.
- **Static Hosting Compatibility:** Keep `base: './'` in `vite.config.ts` and use hash-based routing (`window.location.hash`) so `dist/` deploys identically to GitHub Pages, Firebase Hosting, or any static host without server rewrite rules.
- **UI Copy & Accessibility:** Ensure button labels match instructional prompt copy verbatim, keep place-value headers properly spaced (never concatenate text labels), provide keyboard support and visible focus rings, and support `aria-pressed` / `aria-label` on icon/toggle controls.
