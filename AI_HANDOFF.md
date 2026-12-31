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
1. **Recovered repository state:** Inspected git history (latest commit `91b1e72`), uncommitted diff across 5 modified and 4 untracked files, API handler (`api/gradbuddy.ts`), cost logic (`src/cost.ts`), and `README.md`.
2. **Ran baseline checks:** 23/23 Vitest tests passing, `tsc --noEmit && vite build` clean.
3. **Browser visual QA (desktop `1280×800` & mobile `390×844`):** Inspected all 4 routes (`Compare`, `Funding planner`, `International check`, `Aid challenge`), the `Enter my offers` modal, the comparison view (Offer A `$16,000 / $4,000 once` vs Offer B `$17,000 / $3,000 × 4`), `Adjust scholarship renewal`, `Full cost breakdown`, and `Loan options` modal.
4. **Targeted fixes applied & re-verified:**
   - **CSS import order (`src/main.tsx` + `src/tools.css`):** Moved `style.css`, `worksheet.css`, and `motion.css` ahead of `Tools` and `Finance` imports and increased selector specificity on `.plan-inputs .money-field input { padding-left: 32px; }`. Eliminated the `$` / `0` placeholder overlap on `Funding planner`.
   - **Consistent single-line `<select>` controls (`src/style.css` + `src/worksheet.css`):** Added `-webkit-appearance: none; appearance: none; display: block; height: 48px;` with a custom inline SVG chevron (`background-position: right 14px center`), `padding-right: 40px`, `select::picker-icon { display: none; }`, and disabled colors. Verified `Home state` now aligns cleanly at `48px` tall on one line matching `Annual family income ($)` and `Compare universities →`.
   - **`Compare my offers` modal fit (`src/style.css`):** Tightened `.inside`, `.offer-set`, and `.offer-set .grid` spacing so the entire modal including `Compare four years →` fits inside `1280×800` without scrolling.
   - **Finder CTA polish (`src/worksheet.css`):** Slightly widened CTA grid track (`1fr 1fr 1.15fr`) and added `white-space: nowrap` to `.student .primary` so `Compare universities →` stays on a single line.
   - **Mobile hero badge (`src/worksheet.css`):** Hidden the orphaned map-pin icon (`display: none`) on mobile `max-width: 700px` where the label text was collapsed.
   - **Functional & icon polish (`src/main.tsx`):** Passed `close={() => open("")}` to `<Finance />` so the **Back to comparison** button renders after loan results; swapped **Find universities** / **Change schools** icon from `PenLine` to `ArrowLeft`; removed stray whitespace in `.breakdowns` and redundant `Number.isInteger(nums[3])` check in `International`.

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
- **Vitest (`npm test`):** PASS — 3 test files, 23 passed (23).
- **Type check & build (`npm run build`):** PASS — `tsc --noEmit` clean, `vite build` succeeded (`dist/assets/index-BB1SRHxp.css` 33.51 kB, `dist/assets/index-D39Fx5iu.js` 283.48 kB).
- **Live GradBuddy API (`GET /api/gradbuddy` + `POST /api/gradbuddy?estimate=1`):** PASS — `200 OK` (`2,524` colleges); end-to-end Villanova vs. Case Western Reserve (Economics, PA, `$100,000` income) rendered live estimates (`$141,076` vs. `$114,120`, `$26,956` difference) with campus photos and zero console/network errors.
- **Browser QA (`http://localhost:5173/`):**
  - Desktop (`1280×800`) `Home state` `<select>`, `Annual family income ($)`, and `Compare universities →`: **PASS** — all `48px` tall, aligned on one row, single chevron.
  - `Compare my offers` modal (`1280×800`): **PASS** — full `Compare four years →` button visible without clipping/scrolling.
  - `Comparison` view (`← Find universities`, `Adjust scholarship renewal`, `Full cost breakdown`): **PASS**.
  - `Funding planner` (`?demo=budget`): **PASS** — `$ 0` spacing clean with zero overlap.
  - `International check` (`?demo=minnesota`) & `Aid challenge` (`?demo=challenge`): **PASS**.
  - Mobile (`390×844`): **PASS** — zero horizontal overflow, orphaned hero pin badge removed.

## Exact Next Step for the Following Agent
Test the live `/api/gradbuddy` flow against `https://plan.gradbuddy.io/v1/` (college search → major selection → cost estimate → `Loan options` modal submission → verify **Back to comparison** button appears on results). If the user asks to commit, ship, or add new features from the roadmap above, proceed directly from the clean working tree without discarding Codex's uncommitted CSS refactor.
