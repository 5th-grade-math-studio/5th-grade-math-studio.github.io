# Elementary Math — School District IT & Privacy Approval Packet

**Public URL:** `https://elementarymath.org/`  
**Cost:** $0/month (free for classrooms, schools, and families)  
**Grade Levels & Scope:** Grades 3–5 Common Core State Standards (CCSS) · **21 Active Units · 27 Interactive Visual Studios**, plus **Exit Ticket Builder** and **Word Problem & PDF Studio**  
**Hosting & Transport:** Static HTTPS delivery (TLS 1.3, HSTS Preload) with automated CI security verification  
**Architecture Classification:** Zero-Data, Stateless Client-Side Instructional Manipulative  
**Security Contact / Disclosures:** `https://elementarymath.org/.well-known/security.txt` (GitHub Security Advisories)

---

## 1. Executive Summary

**Elementary Math** (`https://elementarymath.org/`) is a browser-based interactive visual mathematics studio built specifically to pass strict school district privacy reviews and restrictive K–12 web filters.

- **Zero student accounts, zero logins, and zero personally identifiable information (PII).**
- **Zero client-side persistence:** no cookies, `localStorage`, `sessionStorage`, `IndexedDB`, or Cache API storage of student state.
- **Zero third-party trackers, ads, analytics, or external CDNs:** every script, icon, inline SVG manipulative, Web Audio tone, and font stack runs locally inside the browser.
- **Strict default offline Content Security Policy (`connect-src 'none'`, `style-src 'self'`, `script-src 'self'`, zero `unsafe-inline`)** verified automatically on every build alongside **SHA-384 Subresource Integrity (SRI)**.
- **In-app 1-Page IT Summary:** Teachers and IT staff can also open **For Teachers & School IT** on the launch page (`https://elementarymath.org/`) and click **Print 1-Page IT Summary** for a single-sheet PDF/print copy.

---

## 2. FERPA, COPPA & SDPA / NDPA Data Inventory

Because Elementary Math collects, stores, transmits, and retains **zero student personal data**, it operates as a stateless instructional manipulative rather than a student-record system.

| Data Category | Collected? | Stored? | Transmitted? | Notes / Technical Control |
| :--- | :---: | :---: | :---: | :--- |
| Student names, emails, or IDs | **No** | **No** | **No** | No sign-up, account, profile, or roster feature exists. |
| SSO / OAuth / Passwords | **No** | **No** | **No** | No authentication flow or credential handling. |
| Cookies (`document.cookie`) | **No** | **No** | **No** | Blocked/unused; enforced by `src/security.test.ts`. |
| `localStorage` / `sessionStorage` | **No** | **No** | **No** | Unused; enforced by `src/security.test.ts`. |
| `IndexedDB` / Cache API user state | **No** | **No** | **No** | Unused; enforced by `src/security.test.ts`. |
| Sprint scores, streaks, & answers | **No** | **RAM only** | **No** | Held strictly in ephemeral React tab memory; cleared on refresh or tab close. |
| Shared lesson links (**Copy Link**) | **No PII** | **URL hash** | **No** | Encodes only route and math parameters (e.g., `#/division?mode=guided&a=768&b=24`). Hardened against prototype pollution, oversized hashes, and malformed encodings. |
| Analytics, telemetry, or beacons | **No** | **No** | **No** | Zero analytics SDKs, pixels, or `navigator.sendBeacon` calls. |
| Advertising or behavioral profiling | **No** | **No** | **No** | Zero ads, ad scripts, or cross-site tracking. |
| Third-party CDNs, fonts, or media | **No** | **No** | **No** | System rounded sans-serif fonts, local Lucide/SVG icons, synthesized Web Audio, local browser Speech Synthesis. |
| Camera, microphone, or geolocation | **No** | **No** | **No** | Disabled via `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()`. |

### FERPA & COPPA Alignment Note
- **FERPA:** Zero "education records" are created, accessed, maintained, or disclosed.
- **COPPA (Under 13):** Zero "personal information" (as defined by 16 CFR § 312.2) is collected from students of any age, and no persistent identifiers are set.
- **State Student Data Privacy Laws (e.g., NDPA / SDPA):** No student data is transferred to third parties, sold, rented, or used for targeted advertising or model training.

---

## 3. Optional Stateless Story & PDF Service Disclosure

By default, Elementary Math builds with **`connect-src 'none'`**, preventing all outbound network requests. All built-in math studios, Story Mode clue-highlighting cards, Exit Tickets, and browser **Print Worksheet** sheets run 100% offline.

When a deployment explicitly configures a single validated first-party HTTPS origin at build time (`VITE_API_BASE_URL`), the **optional** `"Remix this story"`, `"Word Problem & PDF Studio"`, and `"Download PDF"` features become active via a stateless HTTPS Cloud Run endpoint:

- **Single isolated client module:** `src/services/cloudApi.ts` is the **only** file in `src/` permitted to call `fetch()`, strictly enforced by `src/security.test.ts`.
- **Credential-free requests:** Calls strictly use `credentials: 'omit'` and `AbortController` timeouts.
- **Data payload:** Sends **only** structured math parameters (grade level, CCSS standard, numbers, operation summary) and theme / reading-level chips. **Zero student PII, zero logins, zero cookies, zero client storage, and zero database or request-body persistence.**
- **Origin validation (`src/services/cspPolicy.ts`):** Rejects wildcards (`*` / `%2a`), embedded credentials (`user:pass@`), non-HTTPS protocols (when `VITE_ENFORCE_HTTPS=true`), invalid hostnames, and CSP-injection characters (`'`, `"`, `;`).
- **CSP adjustment when enabled:** Automatically narrows `connect-src` from `'none'` to `'self' https://<single-validated-origin>` in both `dist/index.html` and `dist/_headers`—never permitting wildcards.

---

## 4. Verifiable Security & Transport Controls

Every control below is committed in the repository and verified automatically on every build via `src/security.test.ts` and `.github/workflows/deploy-pages.yml`:

| Security Control | Exact Configuration | Source / Enforcement |
| :--- | :--- | :--- |
| **Default CSP (`meta` & HTTP header)** | `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests` | `vite.config.ts`, `public/_headers`, `deploy-pages.yml` |
| **Inline Script/Style Ban** | Zero `unsafe-inline`, zero `style=` JSX/HTML attributes, zero `eval` / `new Function` / `dangerouslySetInnerHTML` / `.innerHTML` / `document.write` | `src/security.test.ts` |
| **Subresource Integrity (SRI)** | `integrity="sha384-..."` + `crossorigin="anonymous"` generated on bundled `<script>` and `<link>` tags in `dist/index.html` | `vite.config.ts`, `deploy-pages.yml` |
| **Clickjacking Protection** | `X-Frame-Options: DENY` and `frame-ancestors 'none'` | `public/_headers` |
| **MIME & Referrer Hardening** | `X-Content-Type-Options: nosniff` and `Referrer-Policy: no-referrer` | `index.html`, `public/_headers` |
| **Cross-Origin Isolation** | `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Resource-Policy: same-origin` | `public/_headers` |
| **HTTPS / HSTS** | `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload` | `public/_headers` |
| **Device Permissions Lockout** | `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()` | `public/_headers` |
| **URL Hash Hardening** | Null-prototype param object, strips `__proto__`/`constructor`/`prototype`, rejects oversized hashes, caps param count (`24`) and value length | `src/hooks/useHashRoute.ts`, `src/security.test.ts` |
| **Dependency Supply Chain** | `npm audit --audit-level=high` runs on every deploy workflow, alongside Dependabot monitoring | `.github/workflows/deploy-pages.yml`, `.github/dependabot.yml` |
| **Security Disclosure Policy** | RFC 9116 `/.well-known/security.txt` (Expires `2027-12-31`, GitHub Security Advisories URL) | `public/.well-known/security.txt` |

---

## 5. Accessibility & Classroom Accommodations

Elementary Math is designed to support inclusive classrooms, multilingual learners (ELL), and IEP/504 accommodations without requiring browser extensions or student accounts:

- **Class Display Mode (`20px` scaled root):** Top-bar toggle enlarges typography and strengthens ink/border contrast for classroom projectors and smartboards.
- **Built-In On-Screen Numeric Keypad:** Touch- and smartboard-friendly floating keypad with digits `0–9`, `.`, Backspace, Clear, Enter, and `Escape` dismissal.
- **Local Read Aloud (Speech Synthesis):** Built-in `Read Aloud` toggle and inline **Listen** buttons speak math expressions naturally (fractions, mixed numbers, powers of 10, angles `∠`, degrees `°`, ordered pairs `(x, y)`, remainders `R`, and units) using local browser voices—zero audio files downloaded and zero internet required.
- **Keyboard Navigation & Focus Management:** `←`/`→` stepping in Step-Through Demo (safely ignored while typing in inputs), `Enter` to submit answers, `Escape` to close drawers/modals, focus trapping & restoration in the School IT modal, visible focus rings, `aria-pressed` toggles, and `aria-live="polite"` feedback announcements.
- **Minimum Touch Targets & Responsive Layouts:** `44×44px` minimum interactive controls on mobile/touchscreens; tested across `390×844` (phone), `768×1024` (split-screen Chromebook/tablet), `1280×800` (laptop/Chromebook), and `1280×800` + Class Display ON.
- **Story Mode Clue Highlighting:** Available in **all 27 studios** across Grades 3–5 to scaffold reading comprehension alongside visual math models.
- **1-Click Printable Worksheets & Answer Keys:** Every studio prints clean Page-1 student practice sheets (6–8 freshly generated problems with blank visual models) plus a matching Page-2 Teacher Answer Key.

---

## 6. Ready-to-Paste District Software Vetting Q&A

Use these answers directly in standard district software approval portals or IT ticket forms:

1. **What is the application URL and cost?**  
   `https://elementarymath.org/` — $0/month (completely free; no paid tiers, trials, or upsells).

2. **Does the application require student or teacher accounts, Google SSO, or rostering (Clever/ClassLink)?**  
   No. There are zero accounts, zero logins, zero passwords, and zero rostering integrations.

3. **What student personally identifiable information (PII) is collected?**  
   None. The app never asks for, collects, stores, or transmits names, emails, student IDs, grades, or demographic information.

4. **Does the site use cookies, `localStorage`, `sessionStorage`, or `IndexedDB`?**  
   No. All session state (such as Sprint practice scores) lives strictly in React tab memory and resets when the page refreshes or closes. Automated CI tests enforce this policy on every build.

5. **Does the site include analytics, tracking pixels, error reporting, or advertisements?**  
   No. There are zero ads, zero analytics scripts, and zero telemetry SDKs.

6. **Does the site call external CDNs, font services, or third-party media servers?**  
   No. All assets, icons, SVGs, and synthesized sounds are bundled locally. Note: if a school network proxy injects an external script, the site's strict `script-src 'self'` CSP actively blocks it.

7. **Are there any optional backend network endpoints?**  
   By default, the site enforces `connect-src 'none'` (zero outbound requests). If a deployment explicitly enables the optional stateless Cloud Run story/PDF endpoint (`VITE_API_BASE_URL`), only structured math parameters (grade, CCSS code, numbers, operation) and theme/reading-level chips are sent over HTTPS with `credentials: 'omit'`—never student PII, cookies, or stored records.

8. **What security headers and integrity protections are enforced?**  
   TLS 1.3 HTTPS, 1-year HSTS preload, strict Content Security Policy (zero `unsafe-inline`), SHA-384 Subresource Integrity, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy` hardware lockout, COOP/CORP `same-origin`, and RFC 9116 `/.well-known/security.txt`.

9. **What grade levels and curriculum standards are supported?**  
   Grades 3, 4, and 5 Common Core State Standards (CCSS) — 21 active units and 27 interactive visual studios aligned to major elementary progressions (7 units / 8 studios in Grade 3, 7 units / 7 studios in Grade 4, and 7 units / 12 studios in Grade 5), plus Exit Ticket Builder and Word Problem & PDF Studio.

10. **Does the app work on student Chromebooks, tablets, and interactive whiteboards?**  
    Yes. It runs in any modern browser on Chromebooks, iPads, Windows/Mac laptops, smartboards, and phones with zero installation, plus Class Display projector mode (`20px` scale), an on-screen numeric keypad, local Read Aloud, and printable worksheets.

---

## 7. Quick Verification Checklist for District IT

- [ ] Visit `https://elementarymath.org/` in DevTools → **Application**: confirm **0 Cookies**, **0 Local Storage keys**, **0 Session Storage keys**, and **0 IndexedDB databases**.
- [ ] Visit `https://elementarymath.org/` → **For Teachers & School IT** → **Print 1-Page IT Summary** to save/attach the single-page PDF summary to the approval ticket.
- [ ] Inspect `https://elementarymath.org/.well-known/security.txt` for security advisory contact details.
- [ ] Confirm allow-listing for `elementarymath.org` (HTTPS port 443) only—no wildcard third-party domains required.
