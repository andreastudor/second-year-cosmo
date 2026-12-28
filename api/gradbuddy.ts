import type { IncomingMessage, ServerResponse } from "node:http";
import { z } from "zod";

const amount = z.number().min(0).max(10_000_000);
const housing = z.enum([
  "on_campus",
  "off_campus_with_family",
  "off_campus_not_with_family",
]);
const partner = "second-year";
const estimate = z
  .object({
    college: z.string().regex(/^\d{1,10}$/),
    state: z.string().regex(/^[A-Z]{2}$/),
    family_income: amount,
    housing: housing.optional(),
    major: z.string().trim().min(1).max(120),
  })
  .strict();
const pricing = z.object({
  tuition: amount,
  room_and_board: amount,
  other_expenses: amount,
  scholarships: z.array(z.object({ amount, is_recurring: z.boolean() })),
});
export function extractPrice(data: unknown) {
  const { tuition, room_and_board, other_expenses, scholarships } =
    pricing.parse(data);
  if (scholarships.some((s) => !s.is_recurring))
    throw Error("Unsupported award schedule");
  return {
    tuition,
    room: room_and_board,
    other: other_expenses,
    grant: scholarships.reduce((sum, s) => sum + s.amount, 0),
  };
}
const input = z
  .object({
    college: z.string().regex(/^\d{1,10}$/),
    major: z.string().trim().min(1).max(120),
    state: z.string().regex(/^[A-Z]{2}$/),
    family_income: amount,
    housing: housing.optional(),
    tuition: amount,
    room_and_board: amount,
    other_expenses: amount,
    parent_contribution: amount,
    student_employment_contribution: amount,
    award: amount,
    recurring: z.boolean(),
    show_private_loans: z.boolean(),
    starting_income: amount.positive().optional(),
    monthly: amount.positive().optional(),
    parentMonthly: amount.optional(),
    privateRate: z.number().min(0).max(1).optional(),
    privateTerm: z.number().int().min(1).max(30).optional(),
  })
  .strict();
export function makePlan(data: unknown) {
  const {
    award,
    recurring,
    monthly,
    parentMonthly,
    privateRate,
    privateTerm,
    ...profile
  } = input.parse(data);
  if ((privateRate === undefined) !== (privateTerm === undefined))
    throw Error("Incomplete loan offer");
  if (parentMonthly !== undefined && monthly === undefined)
    throw Error("Student budget required");
  return {
    partner,
    person: {
      ...profile,
      degree_type: "bachelors",
      graduation_time: 4,
      tuition_increase_rate: 0,
      ...(profile.show_private_loans &&
        privateRate !== undefined && {
          loan_offers: [
            {
              provider_name: "Your private offer",
              rate: privateRate,
              term_years: privateTerm,
            },
          ],
        }),
      ...(parentMonthly !== undefined
        ? {
            show_parent_plus: true,
            parent_monthly_budget: parentMonthly,
            student_monthly_budget: monthly,
          }
        : {
            show_parent_plus: false,
            ...(monthly !== undefined && { max_monthly_outlay: monthly }),
          }),
      scholarships: award
        ? [{ name: "Award", amount: award, is_recurring: recurring }]
        : [],
    },
  };
}

export default async function handler(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse,
) {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  function send(status: number, data: unknown) {
    res.statusCode = status;
    res.end(JSON.stringify(data));
  }
  const query = new URL(req.url!, "http://local").searchParams;
  const id = query.get("college");
  const pricingOnly = query.get("estimate") === "1";
  const post = req.method === "POST";
  if (!post && req.method !== "GET")
    return send(405, { error: "Use GET or POST." });
  if (id !== null && !/^\d{1,10}$/.test(id))
    return send(400, { error: "Select a college." });
  let body;
  if (post) {
    if (!req.headers["content-type"]?.startsWith("application/json"))
      return send(415, { error: "Expected JSON." });
    try {
      let raw = req.body;
      if (raw === undefined) {
        let buf = "";
        for await (const part of req) {
          buf += part;
          if (buf.length > 4096) throw Error();
        }
        raw = buf;
      }
      const payload = typeof raw === "string" ? JSON.parse(raw) : raw;
      body = JSON.stringify(
        pricingOnly
          ? {
              partner,
              person: {
                ...estimate.parse(payload),
                degree_type: "bachelors",
                graduation_time: 4,
                tuition_increase_rate: 0,
                show_parent_plus: false,
              },
            }
          : makePlan(payload),
      );
    } catch {
      return send(400, { error: "Check the college, major and amounts." });
    }
  }
  const detail = id && query.has("details");
  const path = post
    ? "plan"
    : id
      ? "colleges/" + id + (detail ? "" : "/majors?degree_type=bachelors")
      : "colleges";
  try {
    const response = await fetch("https://plan.gradbuddy.io/v1/" + path, {
      method: req.method,
      headers: { "Content-Type": "application/json" },
      body,
      signal: AbortSignal.timeout(20000),
      redirect: "error",
    });
    if (!response.ok) {
      const retry = response.headers.get("retry-after");
      if (retry) res.setHeader("Retry-After", retry);
      const detail = await response.json().catch(() => ({}));
      return send(response.status, {
        error:
          response.status === 400
            ? detail.error || "Check your entries."
            : "GradBuddy is unavailable. Try again " +
              (retry ? "after " + retry + " seconds." : "later."),
      });
    }
    const data = await response.json();
    if (!post) {
      res.setHeader("Cache-Control", "public, max-age=3600");
      if (id) {
        const programs = detail ? data.majors.bachelors : data.majors;
        const majors = programs.map(
          (m: {
            name: string;
            cip_code: string;
            pay?: {
              amount: number;
              basis?: { source: string; projected_to_year: number };
            };
            offering: string;
          }) => ({
            name: m.name,
            code: m.cip_code,
            pay: m.pay?.amount,
            source: m.pay?.basis?.source,
            year: m.pay?.basis?.projected_to_year,
            offering: m.offering,
          }),
        );
        if (detail)
          return send(200, {
            majors,
            housing: data.housings
              .filter((h: { offered: boolean }) => h.offered)
              .map((h: { value: string }) => housing.parse(h.value)),
          });
        return send(
          200,
          query.has("programs")
            ? majors
            : majors.map((m: { name: string }) => m.name),
        );
      }
      return send(
        200,
        data
          .filter((c: { degrees: string[] }) => c.degrees.includes("bachelors"))
          .map(
            (c: {
              unit_id: string;
              alias: string;
              short_name: string;
              name: string;
              city: string;
              state: string;
            }) => ({
              id: String(c.unit_id),
              name: c.name,
              alias: [c.short_name, c.alias].filter(Boolean).join(" "),
              location: [c.city, c.state].filter(Boolean).join(", "),
            }),
          ),
      );
    }
    if (pricingOnly)
      return send(200, {
        ...extractPrice(data.person),
        housing: data.context.housing,
        plan: summarizePlan(data),
      });
    send(200, summarizePlan(data));
  } catch {
    send(502, {
      error:
        "GradBuddy could not be reached. Your comparison is still available. Please retry.",
    });
  }
}

// Keep the signed plan link intact, but omit the full request and amortization arrays.
const optionalNumber = z.number().nullish();
const paymentOption = z
  .object({
    repaid_exact: optionalNumber,
    view: z
      .object({
        months: optionalNumber,
        first_payment: optionalNumber,
        peak_payment: optionalNumber,
      })
      .nullish(),
  })
  .nullish();
const responseFields = z.object({
  explanation: z.object({
    kind: z.enum(["plan", "no-plan", "no-loans"]),
    gap: z
      .object({
        gap: optionalNumber,
        total: optionalNumber,
        budget: optionalNumber,
        need: optionalNumber,
        years: z
          .array(z.object({ year: z.number(), amount: z.number() }))
          .nullish(),
      })
      .nullish(),
    fixes: z
      .array(
        z.object({
          title: z.string(),
          body: z.string(),
          amount: z.string().nullish(),
        }),
      )
      .nullish(),
  }),
  person: z.object({ starting_income: optionalNumber }).optional(),
  defaults: z.object({ filled: z.array(z.string()) }).nullish(),
  headline: z
    .object({
      monthly_payment: optionalNumber,
      repayment_months: optionalNumber,
      income_share_pct: optionalNumber,
      payers: z
        .object({
          parent_first_payment: optionalNumber,
          student_first_payment: optionalNumber,
        })
        .nullish(),
      breakdown: z
        .object({
          interest_before_grad: optionalNumber,
          interest_after_grad: optionalNumber,
          borrowed_by_year: z.array(z.number()).nullish(),
          loans: z
            .array(z.object({ name: z.string(), borrowed: z.number() }))
            .nullish(),
        })
        .nullish(),
    })
    .nullish(),
  minimum: z
    .object({ success: z.boolean(), total_cost: optionalNumber })
    .nullish(),
  lowest_fixed_payment: z.object({ monthly_payment: optionalNumber }).nullish(),
  result: z
    .object({ total_borrowed: optionalNumber, total_cost: optionalNumber })
    .nullish(),
  model: z
    .object({
      end_year: optionalNumber,
      rec: paymentOption,
      low: paymentOption,
      fixed: paymentOption,
    })
    .nullish(),
  link: z.object({ url: z.string() }).nullish(),
});
export function summarizePlan(raw: unknown) {
  const data = responseFields.parse(raw);
  const kind = data.explanation?.kind;
  if (kind === "plan" && !Number.isFinite(data.result?.total_borrowed))
    throw Error("Invalid plan");
  const model = data.model;
  const breakdown = data.headline?.breakdown;
  const link = data.link?.url;
  return {
    kind,
    borrowed: data.result?.total_borrowed,
    repaid: model?.rec?.repaid_exact ?? data.result?.total_cost,
    monthly: data.headline?.monthly_payment,
    months: model?.rec?.view?.months ?? data.headline?.repayment_months,
    peak: model?.rec?.view?.peak_payment,
    endYear: model?.end_year,
    salary: data.person?.starting_income,
    share: data.headline?.income_share_pct,
    byYear: breakdown?.borrowed_by_year,
    loans: breakdown?.loans,
    schoolInterest: breakdown?.interest_before_grad,
    repaymentInterest: breakdown?.interest_after_grad,
    minimumCost: data.minimum?.success ? data.minimum.total_cost : undefined,
    minimumMonthly: model?.low?.view?.first_payment,
    minimumMonths: model?.low?.view?.months,
    fixedMonthly: model?.fixed
      ? data.lowest_fixed_payment?.monthly_payment
      : undefined,
    fixedTotal: model?.fixed?.repaid_exact,
    studentPayment: data.headline?.payers?.student_first_payment,
    parentPayment: data.headline?.payers?.parent_first_payment,
    gap: data.explanation.gap,
    fixes: data.explanation.fixes?.slice(0, 3),
    filled: data.defaults?.filled,
    link:
      typeof link === "string" &&
      /^https:\/\/([\w-]+\.)*gradbuddy\.io\//.test(link)
        ? link
        : undefined,
  };
}
