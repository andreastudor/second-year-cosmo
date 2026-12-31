import { test, expect } from "vitest";
import { isThemePref, resolveTheme } from "./theme";

test("theme preference validation accepts only system, light, and dark", () => {
  expect(isThemePref("system")).toBe(true);
  expect(isThemePref("light")).toBe(true);
  expect(isThemePref("dark")).toBe(true);
  expect(isThemePref("auto")).toBe(false);
  expect(isThemePref(null)).toBe(false);
});

test("explicit light and dark override system lookup", () => {
  expect(resolveTheme("light")).toBe("light");
  expect(resolveTheme("dark")).toBe("dark");
});
