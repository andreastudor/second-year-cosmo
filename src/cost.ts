export type School = { id: string; name: string; location: string };
export type Price = {
  tuition: number;
  room: number;
  other: number;
  grant: number;
  housing: string;
};
export type Profile = { state: string; family_income: number; major: string };
export type Offer = {
  source?: School & Price & Profile;
  name: string;
  cost: number;
  aid: number;
  years: number;
  checked: boolean;
};
export function priced(source: School & Price & Profile): Offer {
  const cost = [source.tuition, source.room, source.other].reduce(
    (sum, n) => sum + Math.round(n * 100),
    0,
  );
  const aid = Math.min(cost, Math.round(source.grant * 100));
  if (
    !Number.isSafeInteger(cost) ||
    !Number.isSafeInteger(aid) ||
    cost <= 0 ||
    aid < 0
  )
    throw Error("Missing annual cost data. Choose a different school.");
  return {
    source,
    name: source.name,
    cost,
    aid,
    years: aid ? 4 : 1,
    checked: false,
  };
}
// GradBuddy /v1/plan estimates captured 2026-12-27. No API call or personal details required on load.
const profile = {
  state: "PA",
  family_income: 100000,
  major: "Economics",
  housing: "on_campus",
};
export const examples = [
  priced({
    ...profile,
    id: "216597",
    name: "Villanova University",
    location: "Villanova, PA",
    tuition: 75581,
    room: 19731,
    other: 3357,
    grant: 63400,
  }),
  priced({
    ...profile,
    id: "201645",
    name: "Case Western Reserve University",
    location: "Cleveland, OH",
    tuition: 74279,
    room: 20922,
    other: 3569,
    grant: 70240,
  }),
];
export const usd = (v: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: Number.isInteger(v) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(v);
export const money = (cents: number) => usd(cents / 100);
export function cents(value: string) {
  if (!/^\d+(\.\d{1,2})?$/.test(value) || Number(value) > 10000000)
    throw Error(
      "Use an amount from $0 to $10,000,000 with up to two decimals.",
    );
  return Math.round(Number(value) * 100);
}
export const years = [1, 2, 3, 4];
export function schedule(o: Offer) {
  if (o.aid > o.cost || o.aid < 0 || o.cost < 0 || !years.includes(o.years))
    throw Error("Check the award and annual cost.");
  return years.map((y) => o.cost - (y <= o.years ? o.aid : 0));
}
export const total = (o: Offer) => schedule(o).reduce((a, b) => a + b, 0);
export function compare(offers: Offer[], active: number) {
  const other = 1 - active;
  const base = total(offers[other]);
  const deltas = years.map(
    (y) => base - total({ ...offers[active], years: y }),
  );
  const required = years.find((y) => deltas[y - 1] > 0);
  return { deltas, required, delta: deltas[offers[active].years - 1] };
}
export function question(o: Offer, required?: number) {
  if (o.source)
    return (
      "Subject — Estimated aid at " +
      o.name +
      "\n\nDear Financial Aid Office,\n\nI am comparing colleges and saw an estimate of " +
      money(o.aid) +
      " in first-year aid. Could you help me verify what I may qualify for? " +
      (required && required > 1
        ? "My comparison depends on receiving this amount for at least " +
          required +
          " years. "
        : "") +
      "Which grants are renewable, and what income, GPA, enrollment and application deadlines apply each year?\n\nThank you!"
    );
  const note =
    required && required > 1
      ? "My comparison shows that I need this scholarship for at least " +
        required +
        " years for your offer to cost less. "
      : "";
  return (
    "Subject — " +
    o.name +
    " funding before enrollment\n\nDear Financial Aid Office,\n\n" +
    note +
    (o.aid
      ? "Could you confirm the GPA, enrollment level, deadlines and paperwork needed to renew the " +
        money(o.aid) +
        " award? Is renewal subject to funding availability?"
      : "Are there additional grants or scholarships I could apply for?") +
    "\n\nAre any other grants one-time awards?\n\nThank you!"
  );
}
