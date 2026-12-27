# Second Year

**Can you afford all four years?** Compare two college offers and find the minimum scholarship renewals that change the lower-cost choice.

[Compare universities](https://second-year-cosmo.vercel.app/?demo=offers) · [Check international funding](https://second-year-cosmo.vercel.app/?demo=minnesota)

Built for Cosmo Hacks, Middle & High School Division, GradBuddy track.

## Walkthrough

1. Start with two schools from [GradBuddy's comparison](https://gradbuddy.io/colleges). For an example Pennsylvania resident studying Economics with $100,000 in family income, GradBuddy estimated $35,269 at Villanova University and $28,530 at Case Western Reserve University for Year 1. These on-campus estimates were retrieved on December 27, 2026. **Change universities** searches the live directory and refreshes the estimates for both schools using your inputs.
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
- `src/cost.ts` calculates in integer cents. The first strictly cheaper scenario sets the renewal threshold. A tie is separate. Vitest checks the four payment counts and boundary cases.
- `api/gradbuddy.ts` validates inputs with Zod. It requests colleges and majors, then calls [GradBuddy](https://uat.gradbuddy.io/developers) for a US bachelor's plan. The two requests vary only private loan availability. Parent PLUS is off. Student earnings and family contributions are annual. Submitted award data replaces estimated grants. Review the [API schema](https://plan.gradbuddy.io/openapi.yaml) for model assumptions.
- The API spreads one-time awards across the degree. For two or three payments, the app offers distinct first-only and full-renewal alternatives. No interpolated borrowing figure is shown. A service failure is separate from a valid plan reporting a funding gap. Loan estimates are educational and do not guarantee approval.
- A supported US home state or territory is required for financing. Students outside those jurisdictions can still use the local comparison and international check. Documentation amounts and acceptable funds differ by school.
- Offers live in browser memory. Reloading resets the app. College and major lists use public lookups. Updating university estimates sends college IDs, major, state and income to GradBuddy through the server. Requesting a loan comparison also sends costs, contribution amounts and the aid scenario. The app does not save profiles or log submitted values. Treat returned plan links as private.

## AI disclosure

OpenAI Codex assisted with research, planning, TypeScript and CSS implementation, SVG illustrations, testing, deployment and the captioned walkthrough. The walkthrough uses fictional examples. The app uses deterministic calculations and email templates. No personal data is sent to generative AI by the app.
