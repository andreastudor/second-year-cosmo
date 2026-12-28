import { test, expect } from "vitest";
import { states, stateNames, locationName } from "./states";
import { funding } from "./Tools";

test("saved funds are used once, unused annual support does not roll forward", () => {
  const example = funding([100, 300, 300, 300], 120, 30, 200);
  expect(example.rows.map((r) => r.gap)).toEqual([0, 0, 100, 150]);
  expect(example.gap).toBe(250);
  expect(example.annual).toBe(84);
  expect(funding([100, 300, 300, 300], 120, 30, 500).annual).toBe(0);
});
test("the scholarship target covers the worst year when no savings are available", () => {
  const plan = funding([100, 300, 300, 300], 50, 20, 0);
  expect(plan.annual).toBe(230);
  expect(plan.gap).toBe(720);
  expect(funding([200, 200, 200, 200], 0, 0, 799).annual).toBe(1);
});
test("state labels cover every supported code and retain recognizable location text", () => {
  expect(states).toHaveLength(56);
  expect(states.every((s) => stateNames[s].length > 2)).toBe(true);
  expect(locationName("Minneapolis, MN")).toBe("Minneapolis, Minnesota");
  expect(locationName("Washington, DC")).toBe(
    "Washington, District of Columbia",
  );
});
