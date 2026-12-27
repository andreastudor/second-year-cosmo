export type Offer = {
  name: string;
  cost: number;
  aid: number;
  years: number;
  checked: boolean;
};
export const sample: Offer[] = [
  { name: "Offer A", cost: 1600000, aid: 400000, years: 1, checked: false },
  { name: "Offer B", cost: 1700000, aid: 300000, years: 4, checked: false },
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
