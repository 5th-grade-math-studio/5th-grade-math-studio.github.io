---
name: audit-full-site
description: >-
  Use this skill when the user asks for a full site audit, regression check,
  pre-deploy health check, or holistic functionality and parity check across
  Grades K–5, printable PDFs, Cloud PDF server, and Store-Kit.
---

# Full-Site Functionality & Parity Audit (Grades K–5)

Run a read-only, 9-pillar holistic check across the Elementary Math codebase,
all 48 interactive studios, 25 pinned parity/math-accuracy/bilingual/SVG-PDF audit
suites (across client, standalone `server/`, and `store-kit/`), 9 printable/PDF
surfaces, Store-Kit manifest bridge, production HTTPS `dist/` artifacts, and live
headless Edge browser rendering (including 52/52 `@media print` surfaces).

## Guardrails
- **Read-only by default:** Never modify source files during an audit run. Present a severity-ranked **`P0 / P1 / P2`** report and wait for explicit approval (or a `/teamwork` handoff) before implementing fixes.
- **No HTTPS build preview over HTTP:** `scripts/auditRuntimeBrowser.ts` always boots a non-HTTPS local Vite server so `upgrade-insecure-requests` never breaks localhost assets.
- **Ephemeral outputs are gitignored:** `reports/site-audit-report.{json,md}` and `reports/audit-screenshots/` stay untracked.

## Steps

1. **Choose the Audit Profile** (prepend Node/Git/GH to `PATH` on Windows PowerShell 5.1):
   - **Fast static + test + build + diagram audit (Pillars 1–7, sandbox-safe):**
     `npm.cmd run audit:site`
   - **Full live browser audit (Pillars 1–8, adds 59-route × multi-viewport headless Edge CDP sweep + 24 interactive probes + 52/52 `@media print` DOM/SVG checks + PNG screenshots):**
     `npm.cmd run audit:site:full` *(try sandboxed first; retry with `BypassSandbox: true` if Edge CDP IPC or local Vite binding is blocked)*
   - **Full + live CI/deployment status (Pillars 1–9):**
     `npm.cmd run audit:site:live` *(try sandboxed first; retry with `BypassSandbox: true` if `gh` config/network is blocked)*

2. **Inspect the Generated Report:**
   - Read [site-audit-report.md](../../../reports/site-audit-report.md) for per-pillar `PASS` / `FAIL` / `SKIP` status, timings, and failure details.
   - Confirm Pillar 3 (`48-Studio Parity, Math Accuracy, Bilingual & SVG/PDF Suites`) verifies all **25/25** pinned suites (`21` client · `2` server · `2` store-kit) — including security, 48-studio behavioral contracts, independent math oracle, CCSS bounds, 100-seed choice/diagnostic, arithmetic-chain invariance, word-problem plausibility, Cloud Story Remix stray-number/Spanish guard, 133-term EN↔ES bilingual accuracy, and SVG/PDF layout & stress checks.
   - Confirm Pillar 4 (`Narration, Grammar & Copy Hygiene`) reports `0` findings and Pillar 5 (`9-Surface PDF, Printable Diagram & Layout Audit`) reports `0` findings across all 9 surfaces.

3. **Visually Inspect Browser Screenshots (when `--full` or `--live` ran):**
   - Open captured PNGs in `reports/audit-screenshots/` using `read_file` — prioritize any `fail_*.png` screenshots first, then spot-check `spot_launch_1440x900.png`, `spot_grade_k_1440x900.png`, `spot_g1_unit4_chart120_1280x800.png`, `spot_division_scratchpad_1280x800.png`, `spot_word_problems_1280x800.png`, and `spot_launch_390x844.png`.
   - Look for clipped headers, overlapping SVG labels, broken responsive grids, cramped Scratch Pad docking, or visual-narration mismatches.

4. **Report & Wait for Approval:**
   - Summarize findings grouped by severity:
     - **P0 (Blocker):** Typecheck/test/build failures, CSP/SRI breaks, console/page errors, external network requests, falsy-zero bugs, or answer spoilers.
     - **P1 (Functional / Visual Defect):** Diagram mismatches, horizontal overflow, broken interactive probes, or stale K–5 manifest.
     - **P2 (Cosmetic / Hygiene):** Minor header clipping, singular/plural phrasing, or hedged narration.
   - Map each finding to its exact file and line root cause, and ask whether to fix directly or hand off to `/teamwork`.
