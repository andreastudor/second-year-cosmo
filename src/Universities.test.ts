import { expect, test } from "vitest";
import { salary, searchMatches } from "./Universities";
import { readdirSync, readFileSync } from "node:fs";
import { parentCampuses } from "./parentCampuses";

test("exact abbreviations beat name prefixes and city search ignores accents", () => {
  const schools = [
    { name: "Mitchell College", extra: "New London, CT" },
    {
      name: "Massachusetts Institute of Technology",
      extra: "MIT Cambridge, MA",
    },
    { name: "University of Puerto Rico-Mayagüez", extra: "Mayagüez, PR" },
  ];
  const find = (term: string) => searchMatches(schools, term, (s) => s.extra);
  expect(find("mit")[0]).toBe(schools[1]);
  expect(find("mayaguez")).toEqual([schools[2]]);
  expect(find("Cambridge")).toEqual([schools[1]]);
});

test("a major can be found by exact name or CIP and keeps its salary basis", () => {
  const econ = {
    name: "Economics",
    code: "45.06",
    offering: "reported",
    pay: 74244,
    year: 2031,
    source: "school_major",
  };
  const related = {
    name: "Economics and Computer Science",
    code: "30.39",
    offering: "not_offered",
    pay: 59132,
    source: "national_major",
  };
  for (const term of ["Economics", "45.06"])
    expect(searchMatches([related, econ], term, (m) => m.code)[0]).toBe(econ);
  expect(salary(econ)).toContain("$74,244 (2031) · School data");
  expect(salary(related)).toContain("US average · Not listed at this school");
  expect(salary({ ...econ, pay: undefined })).toBe("Pay unavailable");
});

const official: Record<
  string,
  { url: string; source: string; width: number; height: number }
> = JSON.parse(readFileSync("public/official.json", "utf8"));
const overhead =
  /aerial|from.the.air|from.above|overhead|drone|bird.s.eye|nationalmap\.gov|from.the.ESB|from.Vulcan|from.Box.Spring/i;

test("school photos have high resolution and a link back to the source page", () => {
  const urls = new Set<string>();
  for (const [id, photo] of Object.entries(official)) {
    expect(id).toMatch(/^\d+$/);
    for (const address of [photo.url, photo.source]) {
      expect(new URL(address).protocol).toBe("https:");
      expect(decodeURIComponent(address)).not.toMatch(overhead);
    }
    expect(photo.width).toBeGreaterThanOrEqual(1200);
    expect(photo.height).toBeGreaterThanOrEqual(600);
    urls.add(photo.url);
  }
  expect(urls.size).toEqual(Object.keys(official).length);
  expect(new URL(official["174066"].source).hostname).toBe(
    "www.northrop.umn.edu",
  );
  expect(new URL(official["168847"].source).hostname).toMatch(/\bbaker\.edu$/);
});

test("photos have unique paths, credits and license links for attribution", () => {
  const photos: Record<
    string,
    { path: string; author: string; license: string; terms?: string }
  > = JSON.parse(readFileSync("public/campuses.json", "utf8"));
  const paths = new Set<string>();
  for (const [id, photo] of Object.entries(photos)) {
    expect(id).toMatch(/^\d+$/);
    expect(photo.path).toMatch(/^[a-f0-9]\/[a-f0-9]{2}\/[^/]+\.jpe?g$/i);
    expect(official[id]).toBeUndefined();
    expect(decodeURIComponent(photo.path)).not.toMatch(overhead);
    paths.add(photo.path);
    expect(photo.author).toBeTruthy();
    expect(photo.license).toBeTruthy();
    if (photo.license.startsWith("CC BY"))
      expect(photo.terms).toMatch(/^https:\/\/creativecommons.org\//);
  }
  expect(paths.size).toEqual(Object.keys(photos).length);
  for (const [id, [parent, label]] of Object.entries(parentCampuses)) {
    expect(photos[id]).toBeUndefined();
    expect(official[id]).toBeUndefined();
    expect(photos[parent]?.path ?? official[parent]?.url).toBeTruthy();
    expect(label).toContain("campus");
  }
  expect(photos[parentCampuses["497037"][0]].path).toContain(
    "Hardin_Administration_Building",
  );
});
test("the school logo directory is independent of campus photos", () => {
  const logos: Record<string, { url: string; source?: string }> = JSON.parse(
    readFileSync("public/logos.json", "utf8"),
  );
  const commons = JSON.parse(readFileSync("public/campuses.json", "utf8"));
  expect(logos["180203"].url).toContain("static.wixstatic.com");
  expect(Object.keys(logos).length).toBeGreaterThan(850);
  for (const [id, logo] of Object.entries(logos)) {
    expect(id).toMatch(/^\d+$/);
    expect(official[id] ?? commons[id] ?? parentCampuses[id]).toBeUndefined();
    if (logo.url.startsWith("/marks/")) {
      expect(logo.url).toMatch(/^\/marks\/\d+\.(png|svg|jpg|gif|webp)$/);
      expect(readFileSync("public" + logo.url).length).toBeGreaterThan(0);
      expect(logo.source).toMatch(/^https:\/\//);
    } else {
      expect(new URL(logo.url).protocol).toBe("https:");
    }
    expect(logo.url).not.toMatch(overhead);
  }
  const ids = new Set([
    ...Object.keys(official),
    ...Object.keys(commons),
    ...Object.keys(parentCampuses),
    ...Object.keys(logos),
  ]);
  for (const file of readdirSync("src/maps").filter((f) =>
    f.endsWith(".svg"),
  )) {
    const id = file.slice(0, -4);
    expect(id).toMatch(/^\d+$/);
    expect(ids.has(id)).toBe(false);
    const map = readFileSync("src/maps/" + file, "utf8");
    expect(map).toContain("<path");
    expect(map).not.toMatch(/<script|href=|<image|NaN/);
    ids.add(id);
  }
  expect(ids.size).toBeGreaterThanOrEqual(2524);
});
