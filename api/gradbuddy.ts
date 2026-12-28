import type { IncomingMessage, ServerResponse } from "node:http";
import { z } from "zod";

const amount = z.number().min(0).max(10_000_000);
const estimate = z
  .object({
    college: z.string().regex(/^\d{1,10}$/),
    state: z.string().regex(/^[A-Z]{2}$/),
    family_income: amount,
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
    tuition: amount,
    room_and_board: amount,
    other_expenses: amount,
    parent_contribution: amount,
    student_employment_contribution: amount,
    award: amount,
    recurring: z.boolean(),
    show_private_loans: z.boolean(),
  })
  .strict();
export function makePlan(data: unknown) {
  const { award, recurring, ...profile } = input.parse(data);
  return {
    person: {
      ...profile,
      degree_type: "bachelors",
      graduation_time: 4,
      tuition_increase_rate: 0,
      show_parent_plus: false,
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
  const path = post
    ? "plan"
    : id
      ? "colleges/" + id + "/majors?degree_type=bachelors"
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
      return send(
        200,
        id
          ? query.has("programs")
            ? data.majors.map(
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
              )
            : data.majors.map((m: { name: string }) => m.name)
          : data
              .filter((c: { degrees: string[] }) =>
                c.degrees.includes("bachelors"),
              )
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
      });
    const kind = data.explanation?.kind;
    if (
      !["plan", "no-plan", "no-loans"].includes(kind) ||
      (kind === "plan" && !Number.isFinite(data.result?.total_borrowed))
    )
      throw Error();
    send(200, {
      kind,
      borrowed: data.result?.total_borrowed,
      repaid: data.result?.total_cost,
      monthly: data.headline?.monthly_payment,
      months: data.headline?.repayment_months,
      minimumCost: data.minimum?.success ? data.minimum.total_cost : undefined,
      gap: data.explanation.gap,
      reason: data.explanation.reason,
      filled: data.defaults?.filled,
      link:
        kind !== "no-plan" &&
        /^https:\/\/([\w-]+\.)*gradbuddy\.io\//.test(data.link?.url)
          ? data.link.url
          : undefined,
    });
  } catch {
    send(502, {
      error:
        "GradBuddy could not be reached. Your comparison is still available. Please retry.",
    });
  }
}
