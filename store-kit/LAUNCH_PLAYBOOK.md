# Elementary Math Studio — Ad-Free Sustainability & ASAP Launch Playbook

> **Non-Negotiable Mission Rule:** https://elementarymath.org/ stays **100% free, ad-free, login-free, cookie-free, and zero-data for students forever.** Never place ads, popups, affiliate banners, or donation nags inside student studios, Exit Tickets, or Warm-Up projector views. That zero-data simplicity is the exact reason teachers adopt the site the same day without district IT roadblocks.

This playbook gets your **Grades 3–5 Bilingual Companion Bundle** (built automatically into `store-kit/out/` via `npm.cmd run build:store-kit`) published and earning passive income **as fast as possible**, with zero risk to your January school gift.

---

## 1. 2025/2026 Platform Economics & Decision Matrix

Teachers Pay Teachers (TpT) **retired its legacy "Premium Seller" tier** and replaced it with **Exclusive Seller**, which **legally forbids** selling your digital educational PDFs anywhere else (including Gumroad or direct district invoices).

| Storefront Tier | Upfront / Annual Fee | Your Payout (All-In) | Exclusivity Rule | Best Role |
| :--- | :--- | :--- | :--- | :--- |
| **Gumroad Direct** *(traffic you bring)* | **\$0** | **~83–84%** on \$19–\$25 (`10% + \$0.50` platform + `~2.9% + \$0.30` Stripe card) | **None** — sell anywhere | **Launch Day 1** (instant publish + Merchant of Record handles all US sales tax & global VAT/GST!) |
| **Gumroad Discover** *(marketplace traffic)* | **\$0** | **70%** flat (includes processing) | **None** | Bonus passive discovery once live |
| **TpT Basic Seller** | **\$29 one-time** | **55%** minus `\$0.30`/resource | **None** — keeps Gumroad & district rights! | **Launch Week 1** for organic teacher search traffic (`"Amplify Math"`, `"Bilingual Glossary"`) |
| ~~TpT Exclusive Seller~~ | \$59.95/yr | 77.5% (from Jan 1, 2027) | **EXCLUSIVE** — bans Gumroad & direct sales | **DO NOT CHOOSE** if keeping multi-channel ownership |

### Exact Net Payout Per Sale (After All Fees)

| Bundle Price | Gumroad Direct Net | Gumroad Discover Net | TpT Basic Net |
| :--- | :--- | :--- | :--- |
| \$5.00 *(avoid — fixed fees hurt)* | \$3.56 *(71%)* | \$3.50 *(70%)* | \$2.45 *(49%)* |
| \$7.00 | \$5.30 *(76%)* | \$4.90 *(70%)* | \$3.55 *(51%)* |
| \$12.00 | \$9.65 *(80%)* | \$8.40 *(70%)* | \$6.30 *(53%)* |
| **\$19.00 *(Launch Price)*** | **\$15.75 *(83%)*** | **\$13.30 *(70%)*** | **\$10.15 *(53%)*** |
| **\$25.00 *(Regular Price)*** | **\$20.98 *(84%)*** | **\$17.50 *(70%)*** | **\$13.45 *(54%)*** |
| \$69.00 *(Future Full Year Bundle)* | \$59.30 *(86%)* | \$48.30 *(70%)* | \$37.65 *(55%)* |
| \$99.00 *(School Site License)* | \$85.43 *(86%)* | \$69.30 *(70%)* | \$54.15 *(55%)* |

> **Key Takeaway:** One single **\$19 launch sale** on Gumroad pays for an entire year of domain renewal (~\$12–\$15/yr).

---

## 2. Product Ladder & Passive Expansion Roadmap

| SKU | Product | Price | Status |
| :--- | :--- | :--- | :--- |
| **SKU 0** | **Grades 3–5 Bilingual Math Free Sampler (4 Pages)** — *5-Color Roles Poster, Box Division Anchor Chart + QR, 4-Problem Spiral Review + Key* | **\$0 (Free)** | **Ready in `store-kit/out/`** *(Required first upload on TpT!)* |
| **SKU 1** | **Grades 3–5 Bilingual Math Family Guide, 5-Color Anchor Charts & QR Companion (28 Pages)** — *Complete 70-term EN/ES Glossary, 5 Strategy Anchor Charts, 21-Unit / 27-Studio QR Roadmaps, 3 Spiral Review Packets + Keys, Bilingual Family Letter* | **\$19 Launch** → **\$25 Regular** | **Ready in `store-kit/out/`** |
| **SKU 2–4** | Single-Grade Focused Packs (Grade 3, Grade 4, Grade 5) | \$9–\$12 each | Fast follow-up (filter `buildProducts.ts` by grade) |
| **SKU 5** | 36-Week Bell-to-Bell Warm-Up & Talk-Routine Binder | \$19–\$24 | Fast follow-up (powered by `src/math/warmUp.ts` + `warmUpGenerator.ts`) |
| **SKU 6** | **School-Wide Site License** (unlimited teachers in 1 building) | \$79–\$99 | Add as a Gumroad tier once first school asks |

---

## 3. ASAP 48-Hour Launch Checklist

### Phase A: Gumroad (Today · ~30 Minutes · \$0 Upfront)
1. Create a free account at https://gumroad.com/ using your brand name **Elementary Math Studio** and connect ACH direct deposit / Stripe payout.
2. **Upload SKU 0 (Free Sampler — \$0):**
   - File: `store-kit/out/01_ElementaryMath_Free_Sampler_Grades_3-5.pdf`
   - Cover: `store-kit/out/covers/cover_free_sampler_1000x1000.png`
   - Listing copy: `store-kit/out/listings/gumroad_free_sampler.md`
   - Set price to **\$0** (allow pay-what-you-want if you like, suggested \$0).
3. **Upload SKU 1 (Flagship Paid Bundle — \$19 Launch Price):**
   - File: `store-kit/out/02_ElementaryMath_Grades_3-5_Bilingual_Companion_Bundle.pdf`
   - Preview / Additional Images:
     - `store-kit/out/covers/cover_bundle_1000x1000.png`
     - `store-kit/out/covers/thumb_01_anchor_charts_1000x1000.png`
     - `store-kit/out/covers/thumb_02_glossary_qr_1000x1000.png`
     - `store-kit/out/03_ElementaryMath_Bundle_Preview_Watermarked.pdf`
   - Listing copy: `store-kit/out/listings/gumroad_paid_bundle.md`
   - Set price to **\$19** (note in description: *Introductory launch price — rises to \$25 after first 10 teacher reviews*).
4. Test a \$0 download of SKU 0 yourself, open the PDF, and scan one QR code with your phone camera to verify it opens directly on https://elementarymath.org/.

### Phase B: TpT Basic Seller (This Week · ~30 Minutes · \$29 One-Time)
1. Sign up for **TpT Basic Seller** (\$29 one-time, **non-exclusive** — do **not** pick Exclusive Seller).
2. **First required upload (MUST be Free):** Upload SKU 0 using `store-kit/out/01_ElementaryMath_Free_Sampler_Grades_3-5.pdf`, `cover_free_sampler_1000x1000.png`, and `store-kit/out/listings/tpt_free_sampler.md`.
3. **Second upload (Paid Flagship Bundle):** Upload SKU 1 using `store-kit/out/02_ElementaryMath_Grades_3-5_Bilingual_Companion_Bundle.pdf`, `03_ElementaryMath_Bundle_Preview_Watermarked.pdf` in the **Preview** slot, all 3 square PNGs (`cover_bundle`, `thumb_01_anchor_charts`, `thumb_02_glossary_qr`), and `store-kit/out/listings/tpt_paid_bundle.md`.
4. Tag all Grades 3, 4, and 5 math standards (CCSS) and select *"Bilingual / ELL"*, *"Anchor Charts"*, *"Study Guides"*, and *"Homework / Parent Handouts"*.

---

## 4. Annual Hosting Cost & Break-Even Budget

| Service | Cost | Notes |
| :--- | :--- | :--- |
| **Cloudflare Pages** (primary host) | **\$0 / yr** | Unlimited bandwidth on static builds |
| **GitHub Pages** (backup host) | **\$0 / yr** | Automated via GitHub Actions |
| **Domain (`elementarymath.org`)** | **~\$12–\$15 / yr** | Annual registrar renewal |
| **Cloud Run API (`api.elementarymath.org`)** | **~\$0–\$2 / mo** | Scales to zero when idle; generous free tier |
| **Story Remix model usage** | **~\$0–\$3 / mo** | Pay-per-use low-cost tier |
| **Total Estimated Baseline** | **~\$15–\$60 / yr** | **1–4 bundle sales cover an entire year!** |

---

## 5. School Gift & District Conflict-of-Interest Checklist

- [ ] Keep **zero** store links, Gumroad/TpT links, donation buttons, or upsells on https://elementarymath.org/ during your January school gift rollout.
- [ ] Keep all `store-kit/` PDF generation, uploads, and customer messages strictly on **personal time, personal email, and personal computer** (never school devices or district email).
- [ ] Check your district handbook's outside-employment / supplemental-materials policy before ever mentioning a paid storefront to colleagues at your own school. (Sharing the **free** website and the **free** 4-page sampler is safe and builds goodwill!)
- [ ] Optional *after* school approval & feedback (Spring): add at most one quiet, teacher-only text link in the Launch Page footer (e.g., *"Printable Teacher Companions"*) — **never** inside student studios, Exit Tickets, or Warm-Up projector views.

---

## 6. Zero-Ad Organic Growth Channels (No Paid Ads Needed)

1. **The Free-Sampler QR Flywheel:** Every page of your free 4-page sampler links to https://elementarymath.org/ — and every paid bundle includes a **Bilingual Family Take-Home Letter** that introduces parents to the free site with zero logins.
2. **Pinterest Vertical & Square Pins:** Post the generated PNGs (`thumb_01_anchor_charts_1000x1000.png`, `thumb_02_glossary_qr_1000x1000.png`) with clear titles like *"Free Bilingual Math Anchor Charts for Grades 3–5 (Box Division, Area Model, Fractions)"*. Teachers actively search Pinterest for color-coded math anchor charts every Sunday night.
3. **Curriculum Teacher Groups (Value-First):** In Grade 3–5 / Amplify / Illustrative Math Facebook & Reddit communities, share short 15-second screen recordings of the **Box Division** or **Standard Algorithm Carry** Step-Through Demo and offer the **free 4-page sampler** — never spam paid links.
4. **Spring Higher-Ticket Opportunities:**
   - **School PLC / PD Workshops:** 30–60 minute hands-on session modeling zero-data math visuals (`\$250–\$750`).
   - **Local PTA / STEM / NCTM Micro-Grants:** Use your school's real usage feedback to apply for `\$500–\$5,000` classroom innovation grants that keep the site free and fund bilingual print sets.

---

## 7. Rebuilding the Entire Kit Anytime

Whenever you add new glossary terms, units, or review generators to the app, regenerate every PDF, preview, cover PNG, and listing file in ~10 seconds:

```powershell
npm.cmd run build:store-kit
```

All generated files appear in `store-kit/out/` (gitignored so your web app repository stays fast and lean).
