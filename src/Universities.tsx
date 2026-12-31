import { useEffect, useRef, useState } from "react";
import {
  Search,
  X,
  ArrowRight,
  GraduationCap,
  Check,
  LoaderCircle,
  LockKeyhole,
  MapPin,
  DollarSign,
} from "lucide-react";
import { stateNames, states, locationName } from "./states";
import { request } from "./Finance";
import { priced, usd, type Major, type Offer, type School } from "./cost";
import { CampusPhoto } from "./CampusPhoto";

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export function searchMatches<T extends { name: string }>(
  items: T[],
  filter: string,
  keywords: (item: T) => string,
  selected: T | null = null,
) {
  const term = selected ? "" : normalize(filter);
  const groups: T[][] = [[], [], [], []];
  for (const item of items) {
    if (!term) {
      groups[item === selected ? 0 : 1].push(item);
      continue;
    }
    const name = normalize(item.name);
    const extra = normalize(keywords(item));
    if (name === term) groups[0].push(item);
    else if (extra === term || extra.startsWith(term + " "))
      groups[1].push(item);
    else if (name.startsWith(term)) groups[2].push(item);
    else if ((name + " " + extra).includes(term)) groups[3].push(item);
  }
  return groups.flat().slice(0, 40);
}

export function salary(m: Major) {
  const label: Record<string, string> = {
    school_major: "School data",
    school_major_modeled: "School model",
    school_equivalent_major: "Related major",
    national_major: "US average",
    school_all_majors: "All majors at school",
  };
  return (
    (m.pay == null
      ? "Pay unavailable"
      : "Est. first-year pay " +
        usd(m.pay) +
        (m.year ? " (" + m.year + ")" : "") +
        " · " +
        (label[m.source ?? ""] ?? "Estimate")) +
    (m.offering === "not_offered"
      ? " · Not listed at this school"
      : m.offering === "no_data"
        ? " · Verify availability"
        : "")
  );
}

function Lookup<T extends { name: string }>({
  items,
  label,
  hint,
  disabled,
  select,
  keywords,
  detail,
  index,
  major = false,
}: {
  items: T[];
  label: string;
  hint: string;
  disabled?: boolean;
  select: (v: T | null) => void;
  keywords: (v: T) => string;
  detail: (v: T) => string;
  index: number;
  major?: boolean;
}) {
  const [filter, search] = useState("");
  const [selected, mark] = useState<T | null>(null);
  const [visible, show] = useState(false);
  const [cursor, move] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const id = (major ? "major-" : "school-") + index;
  const matches = visible
    ? searchMatches(items, filter, keywords, selected)
    : [];
  const name = major ? label + " for university " + (index + 1) : label;
  function choose(s: T, keyboard = false) {
    search(s.name);
    mark(s);
    if (s !== selected) select(s);
    show(false);
    move(0);
    if (!keyboard) input.current?.blur();
    else input.current?.select();
  }
  function edit(value: string) {
    search(value);
    mark(null);
    select(null);
    move(0);
    show(true);
  }
  useEffect(() => {
    if (visible)
      document
        .getElementById(id + "-" + cursor)
        ?.scrollIntoView({ block: "nearest" });
  }, [cursor, visible, id]);
  return (
    <div className="lookup">
      <label htmlFor={id}>
        {!major && (
          <span className="school-index" aria-hidden="true">
            {index + 1}
          </span>
        )}
        {major ? (
          label
        ) : (
          <>
            University<span className="sr-only"> {index + 1}</span>
          </>
        )}
        {major && <span className="sr-only"> for university {index + 1}</span>}
        {selected && <Check className="confirmed" aria-hidden="true" />}
      </label>
      <div className="searchbox">
        {major ? <GraduationCap /> : <Search />}
        <input
          id={id}
          ref={input}
          type="text"
          role="combobox"
          aria-expanded={visible}
          aria-required="true"
          aria-describedby={
            selected || (filter && !visible) ? id + "-detail" : undefined
          }
          aria-controls={visible ? id + "-options" : undefined}
          aria-autocomplete="list"
          aria-activedescendant={
            visible && matches[cursor] ? id + "-" + cursor : undefined
          }
          autoComplete="off"
          disabled={disabled}
          value={filter}
          placeholder={hint}
          onChange={(e) => edit(e.target.value)}
          onFocus={(e) => {
            e.target.select();
            show(true);
            move(0);
          }}
          onClick={() => {
            if (!visible) {
              show(true);
              move(0);
            }
          }}
          onBlur={() => show(false)}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              show(false);
              return;
            }
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              show(true);
              if (!visible) {
                move(0);
                return;
              }
              move(
                Math.max(
                  0,
                  Math.min(
                    matches.length - 1,
                    cursor + (e.key === "ArrowDown" ? 1 : -1),
                  ),
                ),
              );
              return;
            }
            if (e.key === "Enter" && visible) {
              e.preventDefault();
              if (matches[cursor]) choose(matches[cursor], true);
            }
          }}
        />
        {filter && (
          <button
            type="button"
            aria-label={"Clear " + label + (major ? " " + (index + 1) : "")}
            onClick={() => {
              edit("");
              input.current?.focus();
            }}
          >
            <X />
          </button>
        )}
        {visible && (
          <div
            className="matches"
            id={id + "-options"}
            role="listbox"
            aria-label={name + " matches"}
          >
            {!matches.length ? (
              <div
                role="option"
                aria-disabled="true"
                aria-selected="false"
                className="empty-search"
              >
                No matches. Try a shorter search.
              </div>
            ) : (
              matches.map((s, j) => (
                <button
                  key={j}
                  type="button"
                  id={id + "-" + j}
                  role="option"
                  aria-selected={cursor === j}
                  tabIndex={-1}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(s)}
                >
                  {s.name}
                  <small>{detail(s)}</small>
                </button>
              ))
            )}
          </div>
        )}
      </div>
      {selected ? (
        <small id={id + "-detail"} className="location">
          {detail(selected)}
        </small>
      ) : filter && !visible ? (
        <small className="location" id={id + "-detail"}>
          Choose a result from the list.
        </small>
      ) : null}
    </div>
  );
}

type Choice = { school: School | null; program: Major | null };
function Programs({
  school,
  index,
  select,
}: {
  school: School | null;
  index: number;
  select: (v: Major | null) => void;
}) {
  const [items, set] = useState<Major[]>([]);
  const [housing, setHousing] = useState<string[]>([]);
  const [error, warn] = useState(false);
  const [retry, again] = useState(0);
  useEffect(() => {
    if (!school) return;
    let alive = true;
    request("?details=1&college=" + school.id)
      .then(
        ({ majors: list, housing }: { majors: Major[]; housing: string[] }) => {
          if (!alive) return;
          if (!list.length) throw Error();
          setHousing(housing);
          const rank = (m: Major) =>
            m.offering === "reported" ? 0 : m.offering === "modeled" ? 1 : 2;
          set(
            list.sort(
              (a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name),
            ),
          );
        },
      )
      .catch(() => {
        if (alive) warn(true);
      });
    return () => {
      alive = false;
    };
  }, [school, retry]);
  return (
    <>
      <Lookup
        label="Major"
        major
        hint={
          !school
            ? "Choose a university first"
            : items.length
              ? "Search by major or CIP code"
              : error
                ? "Unavailable"
                : "Loading majors…"
        }
        index={index}
        items={items}
        keywords={(s) => s.code}
        detail={salary}
        select={select}
        disabled={!items.length}
      />
      {school && !items.length && !error && (
        <span className="sr-only" role="status">
          Loading majors for {school.name}
        </span>
      )}
      {housing.length > 0 && (
        <details className="housing">
          <summary>Living arrangements</summary>
          <label>
            Housing at {school?.name}
            <select name={"housing" + index} defaultValue="">
              <option value="">School default</option>
              {housing.map((value) => (
                <option key={value} value={value}>
                  {value === "on_campus"
                    ? "On campus"
                    : value === "off_campus_with_family"
                      ? "With family"
                      : "Off campus, away from family"}
                </option>
              ))}
            </select>
          </label>
        </details>
      )}
      {error && (
        <button
          className="link"
          type="button"
          onClick={() => {
            warn(false);
            again(retry + 1);
          }}
        >
          Retry loading majors
        </button>
      )}
    </>
  );
}

export function Universities({
  save,
  active,
}: {
  save: (values: Offer[]) => void;
  active: boolean;
}) {
  const operation = useRef(0);
  useEffect(() => {
    if (!active) {
      operation.current++;
      busy(false);
    }
  }, [active]);
  const [pair, pick] = useState<Choice[]>([
    { school: null, program: null },
    { school: null, program: null },
  ]);
  const [schools, list] = useState<School[]>([]);
  const [error, warn] = useState("");
  const [failed, fail] = useState(false);
  const [loading, busy] = useState(false);
  const [retry, again] = useState(0);
  const sameSchool = pair[0].school && pair[0].school.id === pair[1].school?.id;
  function update(i: number, v: Choice) {
    pick((old) => old.map((prev, j) => (i === j ? v : prev)));
    warn("");
  }
  useEffect(() => {
    let alive = true;
    request()
      .then((items) => {
        if (alive) {
          list(items);
          fail(!items.length);
        }
      })
      .catch(() => {
        if (alive) fail(true);
      });
    return () => {
      alive = false;
    };
  }, [retry]);
  return (
    <form
      className="finder"
      onSubmit={async (e) => {
        e.preventDefault();

        if (loading) return;
        const fd = new FormData(e.currentTarget);
        const profile = {
          state: String(fd.get("state")),
          family_income: Number(fd.get("income")),
        };
        if (
          sameSchool &&
          pair[0].program?.name === pair[1].program?.name &&
          fd.get("housing0") === fd.get("housing1")
        )
          return warn(
            "Choose a different major or living arrangement to compare.",
          );
        warn("");
        const task = ++operation.current;
        busy(true);
        try {
          const next = await Promise.all(
            pair.map(async ({ school, program }, index) => {
              if (!school || !program)
                throw Error("Select a university and major on each side.");
              const price = await request("?estimate=1", {
                college: school.id,
                housing: fd.get("housing" + index) || undefined,
                major: program.name,
                ...profile,
              });
              return priced({
                ...school,
                ...profile,
                major: program.name,
                program,
                ...price,
              });
            }),
          );
          if (task !== operation.current) return;
          if (sameSchool) {
            const [a, b] = next.map((v) => v.source!);
            if (a.housing === b.housing && a.major === b.major)
              return warn(
                "These choices use the same housing estimate. Try another option.",
              );
            for (const offer of next) {
              const source = offer.source!;
              const label =
                a.housing === b.housing
                  ? source.major
                  : source.housing === "on_campus"
                    ? "On campus"
                    : source.housing === "off_campus_with_family"
                      ? "With family"
                      : "Off campus";
              offer.name = source.name + " · " + label;
            }
          }
          save(next);
        } catch (err) {
          if (task !== operation.current) return;
          warn(
            err instanceof Error
              ? err.message
              : "Could not estimate costs. Please retry.",
          );
        } finally {
          if (task === operation.current) busy(false);
        }
      }}
    >
      <fieldset disabled={loading} aria-busy={loading}>
        <div className="cards">
          <span className="versus" aria-hidden="true">
            vs
          </span>
          {pair.map(({ school }, i) => (
            <div
              key={i}
              role="group"
              aria-label={"School " + (i + 1)}
              className={"picker tone" + i}
            >
              <div className="fields">
                <Lookup
                  index={i}
                  label={"University " + (i + 1)}
                  items={schools}
                  disabled={!schools.length}
                  hint={
                    failed
                      ? "Search unavailable"
                      : !schools.length
                        ? "Loading universities…"
                        : "Search by university or city"
                  }
                  detail={(s) => locationName(s.location)}
                  keywords={(s) =>
                    (s.alias ?? "") +
                    " " +
                    s.location +
                    " " +
                    locationName(s.location)
                  }
                  select={(s) => update(i, { school: s, program: null })}
                />
                <Programs
                  key={school?.id ?? "empty"}
                  index={i}
                  school={school}
                  select={(program) => update(i, { school, program })}
                />
              </div>
              <CampusPhoto school={school} />
            </div>
          ))}
        </div>
        {failed && (
          <p role="alert">
            University search is unavailable.{" "}
            <button
              className="link"
              type="button"
              onClick={() => {
                fail(false);
                again(retry + 1);
              }}
            >
              Retry
            </button>
          </p>
        )}
        {sameSchool && (
          <p className="fine">
            Compare majors or living arrangements at this university.
          </p>
        )}
        <div className="student">
          <label>
            Home state
            <span className="control-icon">
              <MapPin aria-hidden="true" />
              <select name="state" required defaultValue="">
                <option value="" disabled>
                  Select state
                </option>
                {states.map((s) => (
                  <option key={s} value={s}>
                    {stateNames[s]}
                  </option>
                ))}
              </select>
            </span>
          </label>
          <label>
            Annual family income ($)
            <span className="control-icon">
              <DollarSign aria-hidden="true" />
              <input
                name="income"
                required
                type="number"
                step=".01"
                min={0}
                max={10000000}
                placeholder="e.g. 75000"
                inputMode="decimal"
              />
            </span>
          </label>
          <button
            className="primary"
            aria-busy={loading}
            aria-describedby="finder-status"
            disabled={pair.some((v) => !v.program)}
          >
            {loading ? "Getting estimates…" : "Compare universities"}{" "}
            {loading ? (
              <LoaderCircle aria-hidden="true" />
            ) : (
              <ArrowRight aria-hidden="true" />
            )}
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        <div className="finder-info">
          <p className="fine" id="finder-status" role="status">
            {loading
              ? "Getting estimates from GradBuddy…"
              : failed
                ? "You can also enter offers manually."
                : !schools.length
                  ? "Loading universities…"
                  : pair.every((v) => v.program)
                    ? "Enter your state and income to compare."
                    : "Select a university and major on each side."}
          </p>
          <details className="privacy">
            <summary>
              <LockKeyhole aria-hidden="true" /> How estimates work
            </summary>
            <p className="fine">
              Search loads majors from GradBuddy. Comparing sends both schools,
              majors, housing choices, home state and family income to
              GradBuddy. Aid is estimated, not guaranteed. Second Year doesn’t
              save these entries.
            </p>
          </details>
        </div>
      </fieldset>
    </form>
  );
}
