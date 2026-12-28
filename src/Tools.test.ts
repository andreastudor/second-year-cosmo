import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { states, stateNames, locationName } from "./states";
import { funding } from "./Tools";
import { aerialUrl } from "./CampusPhoto";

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
test("all locations in the campus snapshot produce valid high resolution photo URLs", () => {
  const points: Record<string, [number, number]> = JSON.parse(
    readFileSync("public/locations.json", "utf8"),
  );
  expect(Object.keys(points)).toHaveLength(2524);
  for (const point of Object.values(points)) {
    expect(Math.abs(point[0])).toBeLessThan(180);
    expect(Math.abs(point[1])).toBeLessThan(90);
    const params = new URL(aerialUrl(point)).searchParams;
    expect(params.get("size")).toBe("1440,768");
    const [west, south, east, north] = params
      .get("bbox")!
      .split(",")
      .map(Number);
    expect(
      west < point[0] &&
        east > point[0] &&
        south < point[1] &&
        north > point[1],
    ).toBe(true);
  }
});
