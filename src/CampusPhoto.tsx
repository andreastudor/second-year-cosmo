import { useEffect, useState, useRef, useSyncExternalStore } from "react";
import { Camera, ImagePlus } from "lucide-react";
import type { School } from "./cost";
import { parentCampuses } from "./parentCampuses";
type Commons = {
  path: string;
  author: string;
  license: string;
  terms?: string;
};
type Official = { url: string; source: string; width: number; height: number };
type Credit = Commons | Official;
function directory(path: string) {
  let pending: Promise<Record<string, Credit>> | undefined;
  return () =>
    (pending ??= fetch(path)
      .then((res) => {
        if (!res.ok) throw Error();
        return res.json();
      })
      .catch(() => {
        pending = undefined;
        return {};
      }));
}
const official = directory("/official.json");
const commons = directory("/campuses.json");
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
  const [original, useOriginal] = useState(false);
  const [credit, set] = useState<Credit | null>();
  const [failed, fail] = useState(false);
  const [loaded, setLoaded] = useState("");
  const [error, warn] = useState("");
  const [open, show] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const personal = useSyncExternalStore(subscribe, () => local.get(key));
  useEffect(() => {
    let current = true;
    Promise.all([official(), commons()]).then(
      ([schoolPhotos, commonsPhotos]) => {
        if (current)
          set(schoolPhotos[photoId] ?? commonsPhotos[photoId] ?? null);
      },
    );
    return () => {
      current = false;
    };
  }, [photoId]);
  const root = "https://upload.wikimedia.org/wikipedia/commons/";
  const wiki = credit && "path" in credit ? credit : null;
  const schoolPhoto = credit && "url" in credit ? credit : null;
  const filename = wiki?.path.split("/").pop();
  const remote = wiki
    ? root +
      (original ? wiki.path : "thumb/" + wiki.path + "/1280px-" + filename)
    : schoolPhoto?.url;
  const src = personal || (!failed && remote);
  if (credit === undefined && !personal) return null;
  return (
    <div className={src ? "landscape" : "local-photo"}>
      {src && loaded !== src && (
        <span className="loading-photo">Loading photo…</span>
      )}
      {src && (
        <img
          key={src}
          src={src}
          className="campus"
          style={{ opacity: loaded === src ? 1 : 0 }}
          onLoad={(e) => {
            const img = e.currentTarget;
            if (
              schoolPhoto &&
              !personal &&
              (img.naturalWidth < 1200 || img.naturalHeight < 600)
            )
              fail(true);
            else setLoaded(src);
          }}
          alt={
            campusLabel
              ? campusLabel + " of " + school.name.split("-")[0]
              : school.name + " campus"
          }
          referrerPolicy="no-referrer"
          onError={() => {
            if (personal) {
              changePhoto(key);
              warn("Could not read this photo.");
            } else if (wiki && !original) useOriginal(true);
            else fail(true);
          }}
        />
      )}
      {src && loaded === src && !personal && schoolPhoto && (
        <a
          className="credit-btn"
          href={schoolPhoto.source}
          target="_blank"
          rel="noreferrer"
          aria-label={"Photo source for " + school.name}
        >
          <Camera />
          {campusLabel ?? "Photo source"}
        </a>
      )}
      {src && loaded === src && !personal && wiki && (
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
      {open && wiki && !personal && src && (
        <div className="credit">
          <a
            href={"https://commons.wikimedia.org/wiki/File:" + filename}
            target="_blank"
            rel="noreferrer"
          >
            Wikimedia Commons
          </a>{" "}
          · {wiki.author} ·{" "}
          {wiki.terms ? (
            <a href={wiki.terms} target="_blank" rel="noreferrer">
              {wiki.license}
            </a>
          ) : (
            wiki.license
          )}
          . Cropped to fit.
        </div>
      )}
      {(!src || personal) && (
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
            className={personal ? "credit-btn" : "add-photo"}
            type="button"
            title="Only visible on this device until you reload"
            onClick={() =>
              personal ? changePhoto(key) : file.current?.click()
            }
          >
            <ImagePlus />
            {personal ? "Remove local photo" : "Add local photo"}
          </button>
          {error && <span role="alert">{error}</span>}
        </>
      )}
    </div>
  );
}
