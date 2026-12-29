# Second Year

**Can you afford all four years?** Compare two college offers and find the minimum scholarship renewals that change the lower-cost choice.

[Compare universities](https://second-year-cosmo.vercel.app/?demo=offers) · [Funding planner](https://second-year-cosmo.vercel.app/?demo=budget) · [Aid challenge](https://second-year-cosmo.vercel.app/?demo=challenge) · [Check international funding](https://second-year-cosmo.vercel.app/?demo=minnesota)

Built for Cosmo Hacks, Middle & High School Division, GradBuddy track.

## Walkthrough

1. Search for two schools by name, abbreviation or city. Select a major for each by name or CIP code. Try Villanova University and Case Western Reserve University, both with Economics, Pennsylvania residency and $100,000 in family income. On December 27, 2026, GradBuddy estimated $35,269 at Villanova and $28,530 at Case Western for the first year on campus. Live estimates can change. Use **Change schools** to revisit your choices.
2. The year buttons show both schools’ annual and cumulative costs. Open **Adjust scholarship renewal**, select Case Western and switch from four years of aid to three. If Villanova aid stays the same all four years, Case Western goes from $26,956 cheaper to $43,284 more expensive. Losing all aid in a given year is a hypothetical stress test. Neither school has promised these amounts or renewal terms.
3. Use **Loan options** to see how annual family support and earnings affect financing with and without private loans. A successful loan plan shows borrowing and lifetime repayment separately, with the starting monthly payment, term and total under minimum payments when available.
4. Use **Draft an email** to ask the school about the terms behind the decision. Copying is optional and the app never sends mail.
5. Under **International check**, compare a school budget and its I-20 documentation requirement separately. Replace the [Minnesota example](https://admissions.tc.umn.edu/cost-aid/cost-aid-scholarships/costs-scholarships-and-visas-international-students) with figures from your institution.

Use **Enter my offers** for actual aid letters. Choose either school's aid to explore its duration while holding the other offer fixed. Each scenario assumes a four-year degree, flat USD costs, one combined annual aid amount per school starting in Year 1 and consecutive payments. The comparison excludes loan interest and fees. Confirm award and funding rules with your school.

## Two more ways to explore costs

The [GradBuddy workshop](https://www.youtube.com/watch?v=jUd-NmgqXrM&t=2241s) suggested making financing decisions playable and showing how college costs fit a family budget.

- **Funding planner** works with a single manual budget or both offers from your comparison. It applies annual family support and earnings first, then draws down a single savings balance. A binary search in cents finds the smallest recurring scholarship that would cover all remaining years with those savings. This assumes other aid stays fixed. The planner is local and does not change loan requests. The [Federal Student Aid guide](https://studentaid.gov/articles/evaluating-financial-aid-offers/) explains how to distinguish grants, work and loans.
- **Aid challenge** in the footer lets students practice three decisions and see the arithmetic behind each answer. It uses fictional amounts, tracks the score in memory and works without GradBuddy.

## Run locally

Use Node.js 22.12+ and npm. From the repository root run

```sh
npm ci
npm test
npm run build
npm run dev
```

Open the URL Vite prints. The same API handler runs in Vite development, Vite preview and Vercel. No key or environment file is required. Deploy the project root using Vercel's Vite preset. A static copy of dist alone lacks the financing endpoint.

## How it works

- React, TypeScript, Vite, CSS, Lucide icons, Public Sans and Source Serif 4.
- GradBuddy supplies the bachelor's directory, major list and projected first-year pay. Labels distinguish school data, modeled pay and national estimates. A national estimate can appear even when the school does not list the major. Confirm the program with admissions. Changing schools clears the previous major. Each school's selected major goes into both the cost estimate and the financing request.
- `src/cost.ts` calculates in integer cents. The first strictly cheaper scenario sets the renewal threshold. A tie is separate. Vitest checks the four payment counts and boundary cases.
- `api/gradbuddy.ts` validates inputs with Zod. It requests colleges and majors, then calls [GradBuddy](https://uat.gradbuddy.io/developers) for a US bachelor's plan. The comparison uses each college's available housing options and shows the initial plan for recurring aid. Students can compare two programs or living arrangements at one school. Loan options compares plans with and without private borrowing. Students can override starting pay, set a monthly budget, enter a private rate and term, or include Parent PLUS with separate student and parent budgets. Student earnings and family contributions are annual. Submitted award data replaces estimated grants. Review the [API schema](https://plan.gradbuddy.io/openapi.yaml) for model assumptions.
- The API spreads one-time awards across the degree. For two or three payments, the app offers distinct first-only and full-renewal alternatives. No interpolated borrowing figure is shown. A service failure is separate from a valid plan reporting a funding gap. Loan estimates are educational and do not guarantee approval.
- A supported US home state or territory is required for financing. Students outside those jurisdictions can still use the local comparison and international check. Documentation amounts and acceptable funds differ by school.
- Offers live in browser memory. Reloading resets the app. College and major lists use public lookups. Updating university estimates sends college IDs, major, housing choice, state and income to GradBuddy through the server. Requesting a loan comparison also sends costs, contribution amounts, the aid scenario and any optional loan inputs. The app does not save profiles or log submitted values. Treat returned plan links as private.

## Campus photos, logos and maps

The 2,524 bachelor's entries include 215 photos linked directly from school websites and 1,360 credited Wikimedia Commons photos. Eight online programs use a labeled photo of an associated campus. Another 909 entries use school logos or website icons. The 32 schools without a verified photo or mark have street maps.

- **Photo source** opens the official school page where the image appeared. `public/official.json` records the source page, image URL and original dimensions by IPEDS ID. These images are at least 1,200 × 600 pixels. They remain on the schools' servers or their image providers. Links can change and this project's license does not cover those images.
- **Credit** shows the author, license and link for a Commons image. `public/campuses.json` lists the matches from IPEDS identifiers, Wikidata, Wikipedia and Commons. Their original dimensions are at least 1,200 × 650 pixels.
- Online campus labels are in `src/parentCampuses.ts`. For example, [ACU](https://acu.edu/about/our-campus/) shows its Abilene campus for the online program.

Photos are cropped to fit. Logos in `public/logos.json` are displayed in full and may represent a parent university or system. Locally served marks in `public/marks` have a source link in that directory's JSON record. Marks belong to their respective owners and are excluded from the project license. The browser requests external images without a referrer from hosts including school sites, Wikimedia, Google and DuckDuckGo icon services. Requests exclude financial and major data.

The local maps in `src/maps` show approximate school locations from [IPEDS HD2024](https://nces.ed.gov/ipeds/datacenter/DataFiles.aspx?gotoReportId=7&year=2024) with [U.S. Census Bureau TIGERweb streets](https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Transportation/MapServer/). Each map is centered on the reported coordinates, which may differ from the main entrance. The location link also appears if an image fails. Only clicking the link opens Google Maps with the school's name and location.

The home page uses [University of Washington Quad, Spring 2007](https://commons.wikimedia.org/wiki/File:University_of_Washington_Quad%2C_Spring_2007.jpg) by Punctured Bicycle, public domain.

## AI disclosure

OpenAI Codex assisted with research, planning, TypeScript and CSS implementation, photo matching, the planner and quiz, testing, deployment and the captioned walkthrough. The walkthrough uses fictional examples. The app uses deterministic calculations and email templates. No personal data is sent to generative AI by the app.
