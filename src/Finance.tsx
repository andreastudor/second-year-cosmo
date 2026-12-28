import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import { money, usd, total, type Offer } from "./cost";

type Result = {
  kind: string;
  borrowed: number;
  repaid?: number;
  monthly?: number;
  months?: number;
  minimumCost?: number;
  gap?: {
    total?: number;
    gap?: number;
    years?: { year: number; amount: number }[];
  };
  filled?: string[];
  link?: string;
};
type College = { id: string; name: string };
import { states, stateNames } from "./states";
export async function request(path = "", body?: object) {
  const response = await fetch(
    "/api/gradbuddy" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  const data = await response.json();
  if (!response.ok) throw Error(data.error || "Try again later.");
  return data;
}
function Summary({ result: r }: { result: Result }) {
  if (r.kind === "no-loans") return <p>No loans needed.</p>;
  if (r.kind === "no-plan")
    return (
      <>
        <strong>
          {r.gap?.total != null
            ? usd(r.gap.total) + " funding gap"
            : r.gap?.gap != null
              ? usd(r.gap.gap) + " monthly gap"
              : "No viable plan found"}
        </strong>
        {r.gap?.years?.map((y) => (
          <div key={y.year}>
            Year {y.year} short by {usd(y.amount)}
          </div>
        ))}
      </>
    );
  return (
    <>
      <strong>{usd(r.borrowed)} borrowed</strong>
      {r.repaid != null && (
        <p>{usd(r.repaid)} total repayment over the life of the loans</p>
      )}
      {r.monthly != null && (
        <p>
          {usd(r.monthly)} starting monthly payment
          {r.months ? " · " + r.months + " months of repayment" : ""}. Payments
          may change over time.
        </p>
      )}
      {r.minimumCost != null && r.repaid != null && (
        <p>
          Paying only the minimum would total {usd(r.minimumCost)}
          {r.minimumCost > r.repaid
            ? ", or " +
              usd(Math.round((r.minimumCost - r.repaid) * 100) / 100) +
              " more"
            : ""}
          .
        </p>
      )}
      {r.link && (
        <p>
          <a href={r.link} target="_blank" rel="noreferrer">
            Open in GradBuddy <ExternalLink size={14} />
          </a>
        </p>
      )}
    </>
  );
}
export function Finance({ o }: { o: Offer }) {
  const source = o.source;
  const [college, pick] = useState(source?.id ?? "");
  const [schools, setSchools] = useState<College[]>(source ? [source] : []);
  const [majors, setMajors] = useState<string[]>(source ? [source.major] : []);
  const [scenario, setScenario] = useState(o.years === 4 ? 4 : 1);
  const [results, setResults] = useState<Result[]>([]);
  const [error, warn] = useState("");
  const [loading, busy] = useState(false);
  const [attempt, retry] = useState(0);
  const alternatives = o.aid > 0 && [2, 3].includes(o.years);
  useEffect(() => {
    if (source) return;
    let active = true;
    request()
      .then((v) => {
        if (active) setSchools(v);
      })
      .catch(() => {
        if (active) warn("Unable to load colleges. Please retry.");
      });
    return () => {
      active = false;
    };
  }, [attempt, source]);
  useEffect(() => {
    if (source) return;
    let active = true;
    setMajors([]);
    if (college)
      request("?college=" + college)
        .then((v) => {
          if (active) setMajors(v);
        })
        .catch(() => {
          if (active) warn("Unable to load majors. Please retry.");
        });
    return () => {
      active = false;
    };
  }, [college, attempt, source]);
  const inputs = [
    ["family_income", "Annual family income", source?.family_income],
    ["tuition", "Tuition and fees", source?.tuition],
    ["room_and_board", "Room and board", source?.room],
    ["other_expenses", "Other expenses", source?.other],
    ["parent_contribution", "Annual family support", 0],
    ["student_employment_contribution", "Annual student earnings applied", 0],
  ] as const;
  return (
    <>
      <h2>Can I afford this?</h2>
      <p>
        {o.name} · Your selection <b>{money(total(o))}</b> over four years
      </p>
      {source && (
        <p className="notice">
          GradBuddy estimates for {source.name}. Enter annual family support and
          earnings below to see how they change the amount you need to borrow.
          Change universities or income in the comparison to update aid.
        </p>
      )}
      <form
        onChange={() => {
          setResults([]);
          warn("");
        }}
        onSubmit={async (e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const values = Object.fromEntries(
            inputs.map(([key]) => [key, Number(fd.get(key))]),
          );
          if (
            Math.round(
              (values.tuition + values.room_and_board + values.other_expenses) *
                100,
            ) !== o.cost
          )
            return warn(
              "Tuition, room and board, and other expenses must add up to " +
                money(o.cost) +
                ".",
            );
          busy(true);
          warn("");
          setResults([]);
          try {
            const list: Result[] = [];
            for (const enabled of [true, false]) {
              list.push(
                await request("", {
                  ...values,
                  college,
                  major: source?.major ?? fd.get("major"),
                  state: source?.state ?? fd.get("state"),
                  award: o.aid / 100,
                  recurring: scenario === 4,
                  show_private_loans: enabled,
                }),
              );
            }
            setResults(list);
          } catch (err) {
            warn(
              err instanceof Error
                ? err.message
                : "Could not get plans. Please try again.",
            );
          } finally {
            busy(false);
          }
        }}
      >
        <fieldset disabled={loading}>
          {alternatives && (
            <div className="notice">
              GradBuddy cannot model {o.years} payments. Choose an alternative
              for this estimate only.
              <select
                aria-label="Alternative award"
                value={scenario}
                onChange={(e) => setScenario(+e.target.value)}
              >
                {[1, 4].map((y) => (
                  <option key={y} value={y}>
                    {y === 1 ? "First payment only" : "All four payments"} ·{" "}
                    {money(total({ ...o, years: y }))}
                  </option>
                ))}
              </select>
            </div>
          )}
          {scenario === 1 && o.aid > 0 && (
            <p>
              GradBuddy spreads this one-time award over four years. Your table
              applies it in Year 1.
            </p>
          )}
          <label>
            US college · bachelor’s degree
            <select
              required
              value={college}
              disabled={!!source}
              onChange={(e) => pick(e.target.value)}
            >
              <option value="">
                {schools.length ? "Select your college" : "Loading colleges…"}
              </option>
              {schools.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <div className="grid">
            <label>
              Home state
              <select
                name="state"
                required
                defaultValue={source?.state ?? ""}
                disabled={!!source}
              >
                <option value="">Select</option>
                {states.map((s) => (
                  <option key={s} value={s}>
                    {stateNames[s]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Major
              <select
                name="major"
                disabled={!!source}
                required
                key={college + majors.length}
                defaultValue={source?.major ?? ""}
              >
                <option value="">Select major</option>
                {majors.map((name, i) => (
                  <option key={i}>{name}</option>
                ))}
              </select>
            </label>
          </div>
          <p>Annual costs must total {money(o.cost)} before aid.</p>
          <div className="grid">
            {inputs.map(([key, label, value]) => (
              <label key={key}>
                {label} ($)
                <input
                  required
                  type="number"
                  step=".01"
                  min="0"
                  max="10000000"
                  name={key}
                  readOnly={!!source && !key.endsWith("contribution")}
                  defaultValue={value}
                />
              </label>
            ))}
          </div>
          <p className="fine">
            This sends these details to GradBuddy. We use the comparison's aid
            amount and compare private loans on and off with Parent PLUS off.
            Estimates assume US loan eligibility and do not guarantee approval.
            Keep plan links private.
          </p>
          <button className="primary" disabled={!majors.length}>
            {loading ? "Calculating…" : "Compare loan options"}
          </button>
        </fieldset>
      </form>
      {error && (
        <p role="alert">
          {error}{" "}
          <button
            className="link"
            onClick={() => {
              warn("");
              retry(attempt + 1);
            }}
          >
            Reload options
          </button>
        </p>
      )}
      {!!results.length && (
        <div
          aria-live="polite"
          ref={(el) => el?.scrollIntoView({ block: "nearest" })}
        >
          <h3>
            {alternatives ? "Alternative · " : ""}
            {!o.aid
              ? "No award"
              : scenario === 1
                ? "First payment only"
                : "All four payments"}
          </h3>
          {alternatives && (
            <p>
              Your selection remains {money(total(o))} for {o.years} payments.
              These estimates apply only to the alternative above.
            </p>
          )}
          <div className="grid">
            {results.map((r, i) => (
              <div className="notice" key={i}>
                <p>{i ? "Without" : "With"} private loans</p>
                <Summary result={r} />
              </div>
            ))}
          </div>
          <details>
            <summary>GradBuddy assumptions</summary>
            {[...new Set(results.flatMap((r) => r.filled ?? []))]
              .map((s) => s.replaceAll("_", " "))
              .join(", ")}
          </details>
        </div>
      )}
    </>
  );
}
