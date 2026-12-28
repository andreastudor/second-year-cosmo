import { test, expect } from "vitest";
import {
  priced,
  compare,
  schedule,
  total,
  cents,
  question,
  years,
  yearCosts,
} from "./cost";
import { makePlan, extractPrice } from "../api/gradbuddy";
// GradBuddy /v1/plan estimates captured 2026-12-27. No API call or personal details required on load.
const exampleProfile = {
  state: "PA",
  family_income: 100000,
  major: "Economics",
  housing: "on_campus",
};
const examples = [
  priced({
    ...exampleProfile,
    id: "216597",
    name: "Villanova University",
    location: "Villanova, PA",
    tuition: 75581,
    room: 19731,
    other: 3357,
    grant: 63400,
  }),
  priced({
    ...exampleProfile,
    id: "201645",
    name: "Case Western Reserve University",
    location: "Cleveland, OH",
    tuition: 74279,
    room: 20922,
    other: 3569,
    grant: 70240,
  }),
];
const sample = [
  { name: "First", cost: 1600000, aid: 400000, years: 1, checked: false },
  { name: "Second", cost: 1700000, aid: 300000, years: 4, checked: false },
];
test("GradBuddy examples use campus costs minus aid for one profile", () => {
  expect(examples.map((o) => schedule(o)[0])).toEqual([3526900, 2853000]);
  expect(examples.map(total)).toEqual([14107600, 11412000]);
  expect(compare(examples, 1).required).toBe(4);
  expect(question(examples[1], 4)).toContain("estimate");
});
test("estimates retain all recurring aid and reject incomplete data", () => {
  const annual = {
    tuition: 1,
    room_and_board: 2,
    other_expenses: 3,
    scholarships: [
      { amount: 2, is_recurring: true },
      { amount: 1, is_recurring: true },
    ],
  };
  expect(extractPrice(annual).grant).toBe(3);
  expect(() => extractPrice({})).toThrow();
  expect(() =>
    extractPrice({
      ...annual,
      scholarships: [{ amount: 2, is_recurring: false }],
    }),
  ).toThrow();
});

test("one-time award applies only in Year 1", () => {
  expect(schedule(sample[0])).toEqual([1200000, 1600000, 1600000, 1600000]);
  expect(total(sample[0])).toBe(6000000);
});
test("each year has a running cost even without aid", () => {
  const costs = yearCosts({ ...sample[0], cost: 5035600, aid: 0 });
  expect(costs.map((y) => y.running)).toEqual([
    5035600, 10071200, 15106800, 20142400,
  ]);
  expect(costs.every((y) => y.annual === 5035600)).toBe(true);
});
test("running cost follows actual award years, including expiration", () => {
  const offer = { ...sample[0], years: 2 };
  const costs = yearCosts(offer);
  expect(costs[1]).toEqual({ annual: 1200000, running: 2400000 });
  expect(costs[2]).toEqual({ annual: 1600000, running: 4000000 });
  expect(costs[3].running).toBe(total(offer));
});
test("offer B wins at three payments", () => {
  expect(compare(sample, 1).required).toBe(3);
  expect(years.map((years) => total({ ...sample[1], years }))).toEqual([
    6500000, 6200000, 5900000, 5600000,
  ]);
  expect(compare(sample, 1).deltas).toEqual([-500000, -200000, 100000, 400000]);
  expect(question(sample[1], 3)).toContain("at least 3 years");
});
test("a tie is not a win", () => {
  const b = { ...sample[1], aid: 400000 };
  expect(compare([sample[0], b], 1).deltas[1]).toBe(0);
  expect(compare([sample[0], b], 1).required).toBe(3);
});
test("always and never cheaper", () => {
  expect(
    compare([sample[0], { ...sample[1], aid: 0 }], 1).required,
  ).toBeUndefined();
  expect(compare([sample[0], { ...sample[1], aid: 900000 }], 1).required).toBe(
    1,
  );
  expect(question(sample[0])).not.toContain("at least");
});
test("checking terms changes no costs", () => {
  expect(total({ ...sample[1], checked: true })).toBe(total(sample[1]));
});
test("cents, blank and invalid input", () => {
  expect(cents("16.05")).toBe(1605);
  for (const x of ["", "-1", "NaN", "0.001", "1e9"])
    expect(() => cents(x)).toThrow();
  expect(() => total({ ...sample[0], cost: 500 })).toThrow();
});
const profile = {
  college: "174066",
  major: "Economics",
  state: "MN",
  family_income: 48000,
  tuition: 9000,
  room_and_board: 7000,
  other_expenses: 1000,
  parent_contribution: 0,
  student_employment_contribution: 0,
  award: 3000,
  recurring: true,
  show_private_loans: true,
};
test("loan test controls all other inputs", () => {
  const a = makePlan(profile).person;
  const b = makePlan({ ...profile, show_private_loans: false }).person;
  expect(b).toEqual({ ...a, show_private_loans: false });
  expect(a.show_parent_plus).toBe(false);
  expect(a.scholarships).toEqual([
    { name: "Award", amount: 3000, is_recurring: true },
  ]);
  expect(
    makePlan({ ...profile, recurring: false }).person.scholarships[0]
      .is_recurring,
  ).toBe(false);
});
test("rejects unknown fields and incomplete profiles", () => {
  expect(() => makePlan({ ...profile, url: "invalid" })).toThrow();
  expect(() => makePlan({ ...profile, state: "" })).toThrow();
  expect(() => makePlan({ ...profile, award: -1 })).toThrow();
});
