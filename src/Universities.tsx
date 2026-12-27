import { useEffect, useState } from "react";
import { Search, Check } from "lucide-react";
import { request, states } from "./Finance";
import { priced, examples, type Offer, type School } from "./cost";

function Lookup({
  school,
  index,
  schools,
  select,
}: {
  school: School;
  index: number;
  schools: School[];
  select: (school: School) => void;
}) {
  const [filter, search] = useState(school.name);
  const [visible, show] = useState(false);
  const matches = schools
    .filter((s) =>
      (s.name + " " + s.location)
        .toLowerCase()
        .includes(filter.trim().toLowerCase()),
    )
    .slice(0, 30);
  return (
    <div className="lookup">
      <label>
        University {index + 1}
        <input
          type="search"
          required
          value={filter}
          onFocus={(e) => {
            e.target.select();
            show(true);
          }}
          placeholder="Search by university or city"
          onChange={(e) => {
            search(e.target.value);
            show(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && visible) {
              e.preventDefault();
              if (matches.length === 1) {
                select(matches[0]);
                search(matches[0].name);
                show(false);
              }
            }
          }}
        />
      </label>
      {visible && (
        <div className="matches">
          {!schools.length
            ? "Loading universities…"
            : !matches.length
              ? "No matches. Try a shorter name."
              : matches.map((s) => (
                  <button
                    type="button"
                    key={s.id}
                    onClick={() => {
                      select(s);
                      search(s.name);
                      show(false);
                    }}
                  >
                    {s.name} <small>{s.location}</small>
                  </button>
                ))}
        </div>
      )}
      {filter !== school.name ? (
        <small>Choose a university from the list.</small>
      ) : (
        <small>
          <Check size={14} /> {school.location}
        </small>
      )}
      <input
        type="hidden"
        name={"selected" + index}
        value={filter === school.name ? school.id : ""}
      />
    </div>
  );
}
export function Universities({
  offers,
  save,
}: {
  offers: Offer[];
  save: (values: Offer[]) => void;
}) {
  const initial = offers[0].source ? offers : examples;
  const [pair, pick] = useState<School[]>(initial.map((o) => o.source!));
  const [schools, list] = useState<School[]>([]);
  const [error, warn] = useState("");
  const [loading, busy] = useState(false);
  const [retry, again] = useState(0);
  const source = initial[0].source!;
  useEffect(() => {
    let alive = true;
    request()
      .then((items) => {
        if (alive) list(items);
      })
      .catch(() => {
        if (alive) warn("The university list could not load.");
      });
    return () => {
      alive = false;
    };
  }, [retry]);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        if (!form.get("selected0") || !form.get("selected1"))
          return warn("Select both universities from the results.");
        if (pair[0].id === pair[1].id)
          return warn("Choose two different universities.");
        const profile = {
          state: String(form.get("state")),
          family_income: Number(form.get("income")),
          major: String(form.get("major")).trim(),
        };
        warn("");
        busy(true);
        try {
          const next = await Promise.all(
            pair.map(async (school) => {
              const price = await request("?estimate=1", {
                college: school.id,
                ...profile,
              });
              return priced({ ...school, ...profile, ...price });
            }),
          );
          save(next);
        } catch (err) {
          warn(
            err instanceof Error
              ? err.message
              : "Could not estimate costs. Try again.",
          );
        } finally {
          busy(false);
        }
      }}
    >
      <h2>Compare universities</h2>
      <p>
        Search GradBuddy’s US bachelor’s programs and estimate costs for the
        same student at both schools.
      </p>
      <fieldset disabled={loading}>
        {pair.map((school, i) => (
          <Lookup
            key={i}
            index={i}
            school={school}
            schools={schools}
            select={(s) => pick(pair.map((v, j) => (i === j ? s : v)))}
          />
        ))}
        <div className="grid">
          <label>
            Home state
            <select name="state" defaultValue={source.state}>
              {states.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Annual family income ($)
            <input
              name="income"
              type="number"
              step="0.01"
              required
              min={0}
              max={10000000}
              defaultValue={source.family_income}
            />
          </label>
        </div>
        <label>
          Major
          <input
            required
            name="major"
            maxLength={120}
            defaultValue={source.major}
          />
        </label>
        <p className="fine">
          Updating sends these details to GradBuddy. Estimates use each school's
          default housing. Your actual aid may differ. If you have an award
          letter, use “Enter my offers” instead.
        </p>
        {error && (
          <p role="alert">
            {error}{" "}
            {!schools.length && (
              <button
                type="button"
                className="link"
                onClick={() => {
                  warn("");
                  again(retry + 1);
                }}
              >
                Retry
              </button>
            )}
          </p>
        )}
        <button className="primary">
          <Search />
          {loading ? "Getting estimates…" : "Update comparison"}
        </button>
      </fieldset>
    </form>
  );
}
