---
name: sync-new-store-skus
description: >-
  Use when new Elementary Math Studio printable SKUs go live on Gumroad and/or
  Teachers Pay Teachers (TpT) from TpT Studio to audit cover diagrams and
  pricing parity, cross-link the entire same-store catalog, generate vertical
  1000×1500 Pinterest Pins, update the Weekly Sunday Pinterest Pins automation
  queue, and verify compliance.
---

# Sync New Store SKUs (Gumroad, TpT & Pinterest Automation)

Follow these non-negotiable guardrails throughout every sync:
- **Zero edits to `src/` or `dist/`:** Keep `https://elementarymath.org/` 100% free, ad-free, login-free, zero-data, and free of store links.
- **Strictly same-store cross-links:** NEVER include Gumroad links inside TpT listings/PDFs, and NEVER include TpT links inside Gumroad listings. NEVER click TpT Exclusive Seller upgrade prompts.
- **Compliance & Branding:** Zero `"Amplify"` trademarks, zero `"AI"` / `"Gemini"` / `"LLM"` copy in teacher/store-facing text, and preserve the official CCSS copyright notice (`© Copyright 2010. National Governors Association Center for Best Practices and Council of Chief State School Officers. All rights reserved.`).
- **Git Safety:** Always ask the user before committing or pushing changes to GitHub.

## Step 1: Read-Only Storefront & Visual Cover Audit
Inspect both live stores before making any edits:
1. **Gumroad** (`https://gumroad.com/products` and `https://elementarymathstudio.gumroad.com/`): inspect **both** `Published` and `Unpublished`/Draft listings; record exact title, price, `Length: <N> pages`, status, attached PDF filename/size, live URL (`/l/<slug>`), edit URL, companion `elementarymath.org/#/...` route, and existing cross-links.
2. **Teachers Pay Teachers** (`https://www.teacherspayteachers.com/My-Products` and `https://www.teacherspayteachers.com/store/elementary-math-studio`): inspect **both** `Active` and `Inactive`/Draft tabs; record exact title, numeric ID, price, page count, status, main/preview PDF sizes, live URL (`/Product/...`), edit URL (`/itemsDigital/editNext/<id>`), custom categories, and featured slots. *(Report any Draft/Inactive listing without publishing unprompted; allow up to 1 hour for newly published TpT listings to propagate into the public storefront index.)*
3. **Price, Metadata & Route Parity Check:** Verify each live SKU has the exact same price and page count (`Length: <N> pages` on Gumroad) on Gumroad and TpT Basic (Non-Exclusive), and confirm every `elementarymath.org/#/...` companion route exists in `src/data/curriculum.ts`. Flag any mismatch before proceeding.
4. **Cover-vs-Topic Visual Check:** Visually inspect the live cover thumbnail for every new SKU via `read_file` (confirm, e.g., a Box Division cover shows a Box Division diagram and never a reused Number Line diagram from a sibling SKU). Flag any mismatch immediately.
5. **Automations & CI Health Check:** Query read-only `GetSidecars` to confirm `weekly-sunday-pinterest-pins`, `monday-elementary-math-ops`, and `monthly-elementary-math-tax-digest` are `enabled: true` / `SIDECAR_STATUS_RUNNING` with empty `lastError`, and run `gh run list --limit 2` (sandboxed first, `BypassSandbox: true` fallback on config denial) to verify the latest Pages/API deploys succeeded.

## Step 2: Upgrade Full Same-Store Cross-Link Funnel
Update ALL live product descriptions on each store so every SKU links cleanly to its siblings (right before the Attribution / Important Notes / CCSS copyright block):
- **Gumroad:** Include all sibling Gumroad `/l/<slug>` URLs + contact line `Questions? Email hello@elementarymath.org (school/district inquiries: schools@elementarymath.org).` (zero TpT mentions).
- **TpT:** Include all sibling TpT `/Product/...` URLs (zero Gumroad mentions; preserve Basic Seller Non-Exclusive status, tags, tax codes, files, covers, previews, and CCSS attribution).
- Also assign new TpT SKUs to matching Custom Categories (`Grade 3 Math`, `Grade 4 Math`, `Grade 5 Math`, `Bilingual (EN/ES)`, `FREE Resources`) and update Featured Resources if desired.
- **Sequential File Uploads Only:** Because `browser_sandbox/uploads/` is wiped automatically on cross-domain navigation and subagent turn exit, NEVER run two file-uploading browser subagents concurrently. When swapping mismatched covers or re-uploading PDFs, upload to **Gumroad first**, re-stage the file(s) into `uploads/`, then upload to **TpT second**. *(Pure text cross-link edits that do not upload files may run in parallel.)*

## Step 3: Add Vertical `1000×1500 px` Pinterest Pins & Mirror Listings
1. In `store-kit/buildProducts.ts`:
   - Add a new `PinterestPinVariant` entry and `buildPinterestPinHtml()` branch matching the **exact live title, price, page/card count, CCSS standards, and inline vector SVG diagram** (plus a valid `elementarymath.org` studio QR code — zero external font/CDN URLs).
   - Mirror the updated same-store cross-links inside `buildStoreListingFiles()`.
   - Insert the new Pins into `buildInitialPinterestState()` after existing SKU Pins and **before** evergreen `pin_03`–`pin_06`, alternating `tpt` and `gumroad` destination URLs (and update the queue heading/evergreen week label in `buildPinterestSundayQueue()`).
   - Register the new PNG jobs inside `runBuild()` (`1000×1500`).
   - **Pin SKU 1 to Grades 3–5:** Keep live Grades 3–5 SKU 1 (`store-kit/buildProducts.ts` and `store-kit/buildProducts.test.ts`) explicitly filtered to `G3_TO_G5_GRADE_LIST` and `G3_TO_G5_GLOSSARY_ENTRIES` (`21` units, `27` studios, `70` glossary terms, `28` pages) so future K–5/curriculum expansions never silently inflate SKU 1 page counts or break tests.
   - **TpT Studio K–5 Manifest Bridge:** After K–5 curriculum, glossary, exit-ticket, warm-up, or print-workspace changes in `src/`, run `npm.cmd run export:k5-manifest` to refresh the gitignored read-only JSON bridge (`store-kit/out/k5-curriculum-manifest.json`, consumed read-only by TpT Studio under Rule #0).
2. In `store-kit/buildProducts.test.ts`:
   - Add the new variants to `pinVariants` (verifying zero external URLs, zero `"Amplify"`, zero forbidden AI words).
   - Assert the new Pin filenames in `buildPinterestSundayQueue()` and `buildInitialPinterestState()`, and assert strictly same-store URLs in `gumroad_*.md` and `tpt_*.md`.

## Step 4: Build, Test & Visually Inspect
1. Run `npx.cmd vitest run --root store-kit` and `npm.cmd run typecheck` (sandboxed). *(Root `npm.cmd test` only covers `src/**/*.test.ts`, so always invoke `--root store-kit` directly after `buildProducts.ts` or manifest changes.)*
2. Run `npm.cmd run build:store-kit` (`BypassSandbox: true` on Windows due to headless Edge IPC).
3. Open every newly rendered `store-kit/out/covers/pin_*_1000x1500.png` (and any new/replaced cover PNG) with `read_file` to verify crisp typography, zero clipping, and **zero overlapping SVG axis labels, tick numbers, arrows, or pills** (e.g., place `y` labels clear of the top tick mark and verify horizontal gaps between adjacent pills). Fix any visual issue and rebuild + re-inspect before merging into live state.
4. Update the live `store-kit/out/pinterest_automation_state.json` cleanly while **preserving all existing `status: "published"` entries** (`publishedAt` and `pinUrl`), inserting the new Pins at the front of the `queued` list so the active **`Weekly Sunday Pinterest Pins`** automation promotes them first.

## Step 5: Final Checks & Approval Before Push
1. Run `git status --short` to confirm only `store-kit/` (and `.agents/skills/` if edited) changed — zero edits to `src/` or `dist/`.
2. Report all verified live URLs, cross-link status, new queued Pins (with next Sunday run date), and any visual/pricing notes — then ask before committing and pushing to `main`.
