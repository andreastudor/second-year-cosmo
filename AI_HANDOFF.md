# AI Handoff — Second Year

## Project Overview
**Second Year** (`package.json` name: `second-year`) is a college affordability and scholarship comparison web app built for **Cosmo Hacks (Middle & High School Division, GradBuddy track)**. It helps students compare two four-year college offers, identify the minimum scholarship renewals required to flip the cheaper option, test financing feasibility with and without private loans via the GradBuddy API, plan annual budgets, practice aid decisions, and check international I-20 documentation requirements.

## Original Objective
Transform Second Year into a polished, modern, intuitive, and engaging student application while preserving all existing functionality, APIs, business logic, and OpenAI Codex's uncommitted visual/CSS refactor.

## Technology Stack
- **Frontend:** React 19, TypeScript 5.9, Vite 7.3, plain modular CSS, `lucide-react` icons
- **Typography:** `@fontsource-variable/public-sans` (UI & body) + `@fontsource-variable/source-serif-4` (display headings & brand mark)
- **Validation & API:** `zod` v4 in `api/gradbuddy.ts` (middleware mounted in Vite dev/preview and Vercel serverless)
- **Testing:** Vitest 4 (`src/cost.test.ts`, `src/Tools.test.ts`, `src/Universities.test.ts`)
- **Hosting:** Vercel (`second-year-cosmo.vercel.app`)

## Current Implementation Status
**All core views and the visual/CSS refactor are complete, verified, and passing tests and production build.**
- Uncommitted Codex refactor preserved cleanly (modular CSS split across `style.css`, `worksheet.css`, `motion.css`, `tools.css`, `finance.css`, plus updated `main.tsx`, `Finance.tsx`, `Tools.tsx`, `Universities.tsx`).
- Visual QA defects found during browser inspection have been fixed and re-verified on desktop (`1280×800`) and mobile (`390×844`).
- No commit or deployment has been made.

## Completed Work
1. **Recovered repository state & initial visual QA:** Preserved Codex's modular CSS refactor, fixed single-line `<select>` alignment, modal fit, and Funding Planner `$ 0` overlap.
2. **Fixed live GradBuddy API TLS error (`69809f1`):** Updated `dev` and `preview` scripts to run Vite with `node --use-system-ca`; verified `GET /api/gradbuddy` (`2,524` colleges) and live Villanova vs. Case Western Reserve estimates end-to-end.
3. **Mobile-first audit & refactor (360px–430px, landscape, desktop):**
   - Created `src/sampleOffers.ts` (`createSampleOffers()`, `SCHOOL_NAME_MAX_LENGTH = 120`) and added a test in `src/cost.test.ts` verifying the `$2k → $4k` flip and immutability.
   - Restored the clean original hero banner (*"What will college cost?"*, original subtext and padding, no sample buttons inside the hero) per user preference; `Load sample offers` remains available inside the offer editor and `Reset sample` in the comparison header.
4. **Automatic Dark Mode & Theme Switcher (`System` / `Light` / `Dark`):**
   - Added zero-FOUC boot script and `<meta name="color-scheme" content="light dark">` in `index.html`.
   - Added `src/theme.ts` (`useTheme()` hook with `localStorage` persistence, live `prefers-color-scheme` listener in `System` mode, and cross-tab `storage` sync) + `src/theme.test.ts`.
   - Added layered pine-tinted dark mode tokens across `src/style.css`, `src/worksheet.css`, and `src/tools.css` (deep `#0e1513` base, `#161f1c` elevated cards, `#1e2925` inputs, soft `#edf3f0` text, desaturated `#5cc8a0` pine accent, `#f19b6e` warning accent, dark-mode SVG select chevron, dimmed campus photos).
   - Added an accessible `Color theme` segmented control (`System` / `Light` / `Dark`, `44px` tall on mobile) in the footer.
5. **Uncropped University Preview Images & Lightbox (`src/CampusPhoto.tsx`, `src/worksheet.css`):**
   - Replaced `object-fit: cover` and rigid `aspect-ratio: 2.8` (and mobile `1.9` / `1.5`) on `.campus` and `.landscape` with `object-fit: contain`, `height: auto`, and `max-height: clamp(220px, 34vw, 340px)` so both wide campus photos and logos display in full without edge cropping.
   - Styled `.landscape`, `.school-mark`, and `.campus-location` with theme-aware subtle backgrounds (`--surface-2`, `--surface-mark`, `--surface-map`) and clean borders so letterboxing looks intentional in both light and dark mode.
   - Added a `PhotoLightbox` modal (`<dialog>`) for tap-to-expand previews on both campus photos and school logos, keeping the `Credit` / `Photo source` button positioned cleanly inside the bottom-right corner and a compact expand hint top-right.
   - Removed the obsolete `. Cropped to fit.` text from Wikimedia Commons credit popovers.
   - Added top-level **break-even callout bar**, card **difference pills** (`Saves $X` / `+$X more` / `Same cost`), and **`? Unconfirmed` / `✓ Confirmed`** renewal status tags.
   - Defaulted mobile `.campus-pair` (`≤700px`) to **stacked full-width cards** with a **`Stacked cards` / `Side by side`** toggle (`44px` touch height).
   - Converted `Full cost breakdown` table (`≤560px`) into clean stacked year cards (`cell-label` + `cell-value`).
   - Added mobile **`Offer 1` / `Offer 2` segmented tabs** and an opaque **sticky footer** (`Load sample offers` + `Compare four years →`, `44px+` touch targets) inside `Editor`, plus **`Reset sample`** and **`Undo`** status banner feedback.
   - Aligned all 4 mobile nav tab icons on one consistent top baseline, added compact landscape rules (`max-height: 500px`), added system font fallbacks, and aligned desktop subgrid cards.

## Files Changed and Their Purpose
| File | Status | Purpose |
|---|---|---|
| `src/main.tsx` | Modified | App shell, routing (`?demo=`), modals, Comparison & International views. Updated CSS import order, passed `close` prop to `Finance`, switched back icon to `ArrowLeft`, cleaned minor whitespace/validation. |
| `src/style.css` | Modified | Shared design tokens, typography, layout, forms, tables, modals. Added custom single-line `<select>` styling and tightened modal spacing. |
| `src/worksheet.css` | Untracked | Hero, university finder, comparison cards, year picker, international check layout. Updated `.control-icon select` padding, single-line `.student .primary`, and mobile `.quad span` hide. |
| `src/tools.css` | Untracked | Funding planner & Aid challenge styles. Scoped `.plan-inputs .money-field input` padding-left for cascade safety. |
| `src/motion.css` | Untracked | Purposeful, compositor-only pointer transitions and `prefers-reduced-motion` handling. |
| `src/finance.css` | Untracked | Loan comparison modal styles. |
| `src/Finance.tsx` | Modified | GradBuddy loan comparison modal & state handling (from Codex). |
| `src/Tools.tsx` | Modified | Funding planner & Aid challenge components (from Codex). |
| `src/Universities.tsx` | Modified | School/major lookup and GradBuddy cost estimator form (from Codex). |
| `package.json` | Modified | Added `--use-system-ca` to `dev` and `preview` scripts so Node trusts the OS certificate store when calling `plan.gradbuddy.io`. |
| `AI_HANDOFF.md` | New | This continuity document. |

## Design System and Visual Decisions
- **Palette:** Pine (`#105642`), Forest (`#0b3e31`), Light tint (`#e5f3ec`), Secondary blue (`#235978`), Warm ground (`#f6f8f5`), Paper (`#fff`), Ink (`#142f28`), Muted text (`#50635c`), Warning (`#a3471c`).
- **Typography:** Display headings and brand in `Source Serif 4 Variable`; UI, controls, and tabular numbers in `Public Sans Variable`.
- **Spacing & Controls:** Unified `48px` height for inputs, selects, and primary CTAs; `10px` control radius; `16px` card radius; subtle elevation shadows; `overflow-wrap: anywhere` for long school names.
- **Motion:** Only pointer-triggered, reduced-motion-safe transitions on `transform` and `opacity`; keyboard actions remain immediate.

## Remaining Tasks in Priority Order
1. **Verify live GradBuddy API flow** in an environment with outbound access to `https://plan.gradbuddy.io/v1/*` (colleges lookup, major lookup, cost estimate, and `POST /v1/plan` loan comparison with `show_private_loans: true/false`, including **Back to comparison** button after results).
2. **Optional next polish:** Review accessibility of hidden `<main>` elements (all 4 routes are mounted with `hidden` on inactive ones; confirm screen-reader landmark behavior) and consider adding a subtle non-error banner if offline/API-unreachable during a demo.
3. **Optional hackathon polish (if requested):** Consider the enhancements already discussed (e.g., "Guess First" lock/reveal mode for Years 2–4, interactive break-even flip strip, "Unconfirmed" renewal badges, deterministic trap detector pills, office toggle + reply flags on the email card, shareable URL query params).
4. **Commit/deploy only when explicitly requested by the user.**

## Known Issues and Blockers
- **Fixed — Local GradBuddy API TLS error (`UNABLE_TO_VERIFY_LEAF_SIGNATURE`):** Node.js failed TLS verification against `https://plan.gradbuddy.io/v1/*` with its bundled root store while Windows/curl trusted the cert (`200 OK`). Updated `package.json` `dev` and `preview` scripts to run Vite with `node --use-system-ca` (keeping full TLS verification enabled). `GET /api/gradbuddy` now returns `200` with all `2,524` colleges.
- **Note:** `package.json` uses Node's `--use-system-ca` flag, which requires Node.js 22.15+/24+/26+ (this machine uses `v26.13.1`).

## Commands for Running and Testing
```powershell
npm test        # Vitest unit tests (23 tests)
npm run build   # TypeScript check (tsc --noEmit) + Vite production build
npm run dev     # Vite dev server with /api/gradbuddy middleware
npm run preview # Preview production build with /api/gradbuddy middleware
```

## Latest Verification Results
- **Vitest (`npm test`):** PASS — 3 test files, 24 passed (24).
- **Type check & build (`npm run build`):** PASS — `tsc --noEmit` clean, `vite build` succeeded (`dist/assets/index-C_A5HCvP.css` 38.68 kB, `dist/assets/index-CWZBHVfR.js` 287.71 kB).
- **Mobile & Responsive QA (`http://localhost:5173/`):**
  - `360×740` & `430×932`: **PASS** — zero overflow, even nav icon baseline, 1-tap sample flip flow, stacked mobile cards with diff badges & `? Unconfirmed` tag, `Side by side` toggle, stacked `Full cost breakdown` year cards, tabbed `Edit my offers` modal with sticky footer, 81-char name wrapping without truncation, `Reset sample` + `Undo`.
  - `740×360` landscape: **PASS** — zero overflow, compact `99px` header.
  - `1280×800` desktop: **PASS** — side-by-side comparison cards, break-even bar, full table view.

## Exact Next Step for the Following Agent
Test the live `/api/gradbuddy` flow against `https://plan.gradbuddy.io/v1/` (college search → major selection → cost estimate → `Loan options` modal submission → verify **Back to comparison** button appears on results). If the user asks to commit, ship, or add new features from the roadmap above, proceed directly from the clean working tree without discarding Codex's uncommitted CSS refactor.
