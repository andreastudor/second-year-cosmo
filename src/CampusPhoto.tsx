import { useEffect, useState, useRef, useSyncExternalStore } from "react";
import { Camera, ImagePlus } from "lucide-react";
import type { School } from "./cost";
import { parentCampuses } from "./parentCampuses";
type Location = [number, number];
let positions: Promise<Record<string, Location>> | undefined;
function locations() {
  return (positions ??= fetch("/locations.json")
    .then((res) => res.json())
    .catch(() => {
      positions = undefined;
      return {};
    }));
}
export function aerialUrl([x, y]: Location) {
  const dx = 0.0058 / Math.cos((y * Math.PI) / 180);
  const box = [x - dx, y - 0.0031, x + dx, y + 0.0031]
    .map((n) => n.toFixed(6))
    .join(",");
  return (
    "https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/export?bbox=" +
    box +
    "&bboxSR=4326&imageSR=3857&size=1440,768&format=jpg&f=image"
  );
}

type Credit = { path: string; author: string; license: string; terms?: string };
let directory: Promise<Record<string, Credit>> | undefined;
function photos() {
  return (directory ??= fetch("/campuses.json")
    .then((res) => res.json())
    .catch(() => {
      directory = undefined;
      return {};
    }));
}
// Local photos are shared between the search and results views, never sent to either API.
const local = new Map<string, string>();
const listeners = new Set<() => void>();
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
function changePhoto(key: string, url?: string) {
  const prev = local.get(key);
  if (prev) URL.revokeObjectURL(prev);
  if (url) local.set(key, url);
  else local.delete(key);
  listeners.forEach((fn) => fn());
}
export function CampusPhoto({ school }: { school: School | null }) {
  return school ? <Photo key={school.id} school={school} /> : null;
}
function Photo({ school }: { school: School }) {
  const key = school.id;
  const [photoId, campusLabel] = parentCampuses[key] ?? [key];
  const [aerial, setAerial] = useState<string | null>();
  const [offline, setOffline] = useState(false);
  const [credit, set] = useState<Credit | null>();
  const [failed, fail] = useState(false);
  const [loaded, setLoaded] = useState("");
  const [error, warn] = useState("");
  const [open, show] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const personal = useSyncExternalStore(subscribe, () => local.get(key));
  useEffect(() => {
    let current = true;
    locations().then((d) => {
      if (current) setAerial(d[key] ? aerialUrl(d[key]) : null);
    });
    photos().then((d) => {
      if (current) set(d[photoId] ?? null);
    });
    return () => {
      current = false;
    };
  }, [key, photoId]);
  const root = "https://upload.wikimedia.org/wikipedia/commons/";
  const filename = credit?.path.split("/").pop();
  const fromAir = !personal && (failed || credit === null);
  const src =
    personal ||
    (credit && !failed
      ? root + "thumb/" + credit.path + "/1280px-" + filename
      : fromAir && !offline
        ? aerial
        : undefined);
  return (
    <div className="landscape">
      {loaded !== src && !offline && aerial !== null && (
        <span className="loading-photo">Loading photo…</span>
      )}
      {src && (
        <img
          src={src}
          className="campus"
          style={{ opacity: loaded === src ? 1 : 0 }}
          onLoad={() => setLoaded(src)}
          alt={
            fromAir
              ? "Aerial view near the listed address of " + school.name
              : campusLabel
                ? campusLabel + " of " + school.name.split("-")[0]
                : school.name + " campus"
          }
          referrerPolicy="no-referrer"
          onError={(e) => {
            if (personal) {
              changePhoto(key);
              warn("Could not read this photo.");
            } else if (fromAir) setOffline(true);
            else if (credit && e.currentTarget.src.includes("/thumb/"))
              e.currentTarget.src = root + credit.path;
            else fail(true);
          }}
        />
      )}
      {school && (
        <>
          {fromAir && src && loaded === src && (
            <a
              className="credit-btn"
              href="https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer"
              target="_blank"
              rel="noreferrer"
              title="Area around the school's reported address"
            >
              Aerial view · USGS
            </a>
          )}
          {src && loaded === src && !personal && !fromAir && credit && (
            <button
              type="button"
              className="credit-btn"
              aria-expanded={open}
              onClick={() => show(!open)}
            >
              <Camera />
              {campusLabel ?? "Credit"}
            </button>
          )}
          {open && credit && !personal && !fromAir && (
            <div className="credit">
              <a
                href={"https://commons.wikimedia.org/wiki/File:" + filename}
                target="_blank"
                rel="noreferrer"
              >
                Wikimedia Commons
              </a>{" "}
              · {credit.author} ·{" "}
              {credit.terms ? (
                <a href={credit.terms} target="_blank" rel="noreferrer">
                  {credit.license}
                </a>
              ) : (
                credit.license
              )}
              . Cropped to fit.
            </div>
          )}
          {((!src && (offline || aerial === null)) || personal) && (
            <>
              <input
                ref={file}
                type="file"
                hidden
                accept="image/jpeg,image/webp,image/png"
                onChange={async (e) => {
                  const image = e.target.files?.[0];
                  e.target.value = "";
                  if (!image) return;
                  const url = URL.createObjectURL(image);
                  const test = new Image();
                  test.src = url;
                  try {
                    await test.decode();
                    if (test.naturalWidth < 1200 || test.naturalHeight < 650)
                      throw Error();
                    changePhoto(key, url);
                    warn("");
                  } catch {
                    URL.revokeObjectURL(url);
                    warn("Use a photo at least 1200 × 650 px.");
                  }
                }}
              />
              <button
                className="credit-btn"
                type="button"
                title="Only visible on this device until you reload"
                onClick={() =>
                  personal ? changePhoto(key) : file.current?.click()
                }
              >
                <ImagePlus />
                {personal ? "Remove local photo" : "Add local photo"}
              </button>
              {error && (
                <span className="credit" role="alert">
                  {error}
                </span>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
