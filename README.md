# Second Year

**Can you afford all four years?** Compare two college offers and find the minimum scholarship renewals that change the lower-cost choice.

[Compare universities](https://second-year-cosmo.vercel.app/?demo=offers) · [Check international funding](https://second-year-cosmo.vercel.app/?demo=minnesota)

Built for Cosmo Hacks, Middle & High School Division, GradBuddy track.

## Walkthrough

1. Search for two schools by name, abbreviation or city. Select a major for each by name or CIP code. Try Villanova University and Case Western Reserve University, both with Economics, Pennsylvania residency and $100,000 in family income. On December 27, 2026, GradBuddy estimated $35,269 at Villanova and $28,530 at Case Western for the first year on campus. Live estimates can change. Use **Change schools or majors** to revisit your choices.
2. Select Case Western and switch from four years of aid to three. If Villanova aid stays the same all four years, Case Western goes from $26,956 cheaper to $43,284 more expensive. Losing all aid in a given year is a hypothetical stress test. Neither school has promised these amounts or renewal terms.
3. Use **Can I afford…?** to see how annual family support and earnings affect financing with and without private loans. A successful loan plan shows borrowing and estimated lifetime repayment separately.
4. Use **Draft an email** to ask the school about the terms behind the decision. Copying is optional and the app never sends mail.
5. Under **International check**, compare a school budget and its I-20 documentation requirement separately. Replace the [Minnesota example](https://admissions.tc.umn.edu/cost-aid/cost-aid-scholarships/costs-scholarships-and-visas-international-students) with figures from your institution.

Use **Enter my offers** for actual aid letters. Choose either school's aid to explore its duration while holding the other offer fixed. Each scenario assumes a four-year degree, flat USD costs, one combined annual aid amount per school starting in Year 1 and consecutive payments. The comparison excludes loan interest and fees. Confirm award and funding rules with your school.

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

- React, TypeScript, Vite, CSS, original campus SVGs, Lucide icons and DM Sans.
- GradBuddy supplies the bachelor's directory, major list and projected first-year pay. Labels distinguish school data, modeled pay and national estimates. A national estimate can appear even when the school does not list the major. Confirm the program with admissions. Changing schools clears the previous major. Each school's selected major goes into both the cost estimate and the financing request.
- `src/cost.ts` calculates in integer cents. The first strictly cheaper scenario sets the renewal threshold. A tie is separate. Vitest checks the four payment counts and boundary cases.
- `api/gradbuddy.ts` validates inputs with Zod. It requests colleges and majors, then calls [GradBuddy](https://uat.gradbuddy.io/developers) for a US bachelor's plan. The two requests vary only private loan availability. Parent PLUS is off. Student earnings and family contributions are annual. Submitted award data replaces estimated grants. Review the [API schema](https://plan.gradbuddy.io/openapi.yaml) for model assumptions.
- The API spreads one-time awards across the degree. For two or three payments, the app offers distinct first-only and full-renewal alternatives. No interpolated borrowing figure is shown. A service failure is separate from a valid plan reporting a funding gap. Loan estimates are educational and do not guarantee approval.
- A supported US home state or territory is required for financing. Students outside those jurisdictions can still use the local comparison and international check. Documentation amounts and acceptable funds differ by school.
- Offers live in browser memory. Reloading resets the app. College and major lists use public lookups. Updating university estimates sends college IDs, major, state and income to GradBuddy through the server. Requesting a loan comparison also sends costs, contribution amounts and the aid scenario. The app does not save profiles or log submitted values. Treat returned plan links as private.

## Campus photography

The app loads images directly from Wikimedia Commons for selected campuses. Open **Credit** on a photo for its source, author and license. Images are cropped to fit. The directory in `public/campuses.json` links 1,427 of 2,524 bachelor's entries to distinct photos with source dimensions of at least 1,200 × 650 pixels. Matches use [IPEDS identifiers](https://www.wikidata.org/wiki/Property:P1771), Wikidata images, related Wikipedia articles and Commons metadata. Matching is partly automated and individual photos may show only one building or campus.

Schools without a matching photo or with a failed image request display an illustration. **Add photo** lets you use your own JPEG, PNG or WebP of at least 1,200 × 650 pixels. Local photos stay in browser memory until removed or the page is reloaded.

## AI disclosure

OpenAI Codex assisted with research, planning, TypeScript and CSS implementation, SVG illustrations, testing, deployment and the captioned walkthrough. The walkthrough uses fictional examples. The app uses deterministic calculations and email templates. No personal data is sent to generative AI by the app.
