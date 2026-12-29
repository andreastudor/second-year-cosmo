import { useEffect, useState } from "react";
import { Camera, MapPin } from "lucide-react";
import type { School } from "./cost";
import { locationName } from "./states";
import { parentCampuses } from "./parentCampuses";
type Commons = {
  path: string;
  author: string;
  license: string;
  terms?: string;
};
type Official = { url: string; source: string; width: number; height: number };
type Credit = Commons | Official;
type Logo = { url: string; dark?: boolean; small?: boolean };
function directory<T>(path: string) {
  let pending: Promise<Record<string, T>> | undefined;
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
const official = directory<Official>("/official.json");
const commons = directory<Commons>("/campuses.json");
const logos = directory<Logo>("/logos.json");
// TIGERweb streets centered on each school's IPEDS coordinates.
const maps = import.meta.glob<string>("./maps/*.svg", {
  eager: true,
  query: "?url&no-inline",
  import: "default",
});

function CampusLocation({ school }: { school: School }) {
  const map = maps[`./maps/${school.id}.svg`];
  return (
    <a
      className="landscape campus-location"
      style={map ? { backgroundImage: `url("${map}")` } : undefined}
      href={
        "https://www.google.com/maps/search/?api=1&query=" +
        encodeURIComponent(school.name + ", " + school.location)
      }
      target="_blank"
      rel="noreferrer"
      aria-label={"Find " + school.name + " on Google Maps"}
    >
      <MapPin aria-hidden="true" />
      <span>{locationName(school.location)} · View map</span>
    </a>
  );
}

function SchoolMark({ school }: { school: School }) {
  const [logo, setLogo] = useState<Logo | null>();
  useEffect(() => {
    let active = true;
    logos().then((list) => {
      if (active) setLogo(list[school.id] ?? null);
    });
    return () => {
      active = false;
    };
  }, [school.id]);
  if (logo === null) return <CampusLocation school={school} />;
  return (
    <div className={"landscape school-mark" + (logo?.dark ? " reverse" : "")}>
      {logo && (
        <img
          className={logo.small ? "small-mark" : ""}
          src={logo.url}
          alt={school.name + " logo"}
          referrerPolicy="no-referrer"
          onError={() => setLogo(null)}
        />
      )}
    </div>
  );
}
export function CampusPhoto({ school }: { school: School | null }) {
  return school ? <Photo key={school.id} school={school} /> : null;
}
function Photo({ school }: { school: School }) {
  const key = school.id;
  const [photoId, campusLabel] = parentCampuses[key] ?? [key];
  const [original, setOriginal] = useState(false);
  const [credit, set] = useState<Credit | null>();
  const [failed, fail] = useState(false);
  const [loaded, setLoaded] = useState("");
  const [open, show] = useState(false);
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
  if (credit === undefined) return null;
  if (failed || !remote) return <SchoolMark school={school} />;
  const src = remote;
  return (
    <div className="landscape">
      {loaded !== src && <span className="loading-photo">Loading photo…</span>}
      <img
        key={src}
        src={src}
        className="campus"
        style={{ opacity: loaded === src ? 1 : 0 }}
        onLoad={(e) => {
          const img = e.currentTarget;
          if (
            schoolPhoto &&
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
          if (wiki && !original) setOriginal(true);
          else fail(true);
        }}
      />
      {loaded === src && schoolPhoto && (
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
      {loaded === src && wiki && (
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
      {open && wiki && src && (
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
    </div>
  );
}
