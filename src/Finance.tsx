import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import { money, usd, total, type Offer } from "./cost";

export type Result = ReturnType<
  typeof import("../api/gradbuddy").summarizePlan
>;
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
  return (
    <>
      <Outcome result={r} />
      {r.link && (
        <p>
          <a href={r.link} target="_blank" rel="noreferrer">
            {r.kind === "no-plan"
              ? "Explore fixes in GradBuddy"
              : "Open in GradBuddy"}{" "}
            <ExternalLink size={14} />
          </a>
        </p>
      )}
    </>
  );
}
function Outcome({ result: r }: { result: Result }) {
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
        {r.gap?.budget != null && r.gap.need != null && (
          <p>
            Monthly budget {usd(r.gap.budget)} · Minimum needed{" "}
            {usd(r.gap.need)}
          </p>
        )}
        {r.gap?.years?.map((y) => (
          <div key={y.year}>
            Year {y.year} short by {usd(y.amount)}
          </div>
        ))}
        {r.fixes?.length ? (
          <details className="loan-details">
            <summary>Ways to close the gap</summary>
            {r.fixes.map((f) => (
              <p key={f.title}>
                <b>{f.title}</b>
                <br />
                {f.amount || f.body}
              </p>
            ))}
          </details>
        ) : null}
      </>
    );
  return (
    <>
      <strong>{usd(r.borrowed!)} borrowed</strong>
      {r.repaid != null && (
        <p>{usd(r.repaid)} total repayment over the life of the loans</p>
      )}
      {r.monthly != null && (
        <p>
          {usd(r.monthly)} starting monthly payment
          {r.months ? " · " + r.months + " months of repayment" : ""}. Payments
          may change over time.
          {r.share != null &&
            " The first payment uses " + r.share + "% of gross starting pay."}
        </p>
      )}
      {r.endYear && <p>Projected payoff in {r.endYear}</p>}
      {r.parentPayment != null && r.studentPayment != null && (
        <p>
          First payment · Student {usd(r.studentPayment)} · Parent{" "}
          {usd(r.parentPayment)}
        </p>
      )}
      <details className="loan-details">
        <summary>Borrowing and repayment</summary>
        {r.byYear?.map((v, i) => (
          <div className="loan-line" key={i}>
            Year {i + 1}
            <b>{usd(v)}</b>
          </div>
        ))}
        {r.loans?.map((v, i) => (
          <div className="loan-line" key={i}>
            {v.name}
            <b>{usd(v.borrowed)}</b>
          </div>
        ))}
        {r.schoolInterest != null && (
          <div className="loan-line">
            In-school interest and fees<b>{usd(r.schoolInterest)}</b>
          </div>
        )}
        {r.repaymentInterest != null && (
          <div className="loan-line">
            Interest after college<b>{usd(r.repaymentInterest)}</b>
          </div>
        )}
        {r.peak != null && r.peak !== (r.monthly ?? 0) && (
          <p>Highest regular monthly payment {usd(r.peak)}</p>
        )}
        {r.minimumCost != null && r.repaid != null && (
          <p>
            <b>Minimum payments</b>
            <br />
            {r.minimumMonthly != null && usd(r.minimumMonthly) + " to start · "}
            {r.minimumMonths && r.minimumMonths + " months · "}
            {usd(r.minimumCost)} total.
            {r.minimumCost > r.repaid &&
              " That adds " +
                usd(Math.round((r.minimumCost - r.repaid) * 100) / 100) +
                " to repayment."}
          </p>
        )}
        {r.fixedMonthly != null && r.fixedTotal != null && (
          <p>
            <b>Fixed payment</b>
            <br />
            {usd(r.fixedMonthly)} per month · {usd(r.fixedTotal)} total
          </p>
        )}
      </details>
    </>
  );
}
export function Finance({ o }: { o: Offer }) {
  const source = o.source;
  const [college, pick] = useState(source?.id ?? "");
  const [schools, setSchools] = useState<College[]>(source ? [source] : []);
  const [majors, setMajors] = useState<string[]>(source ? [source.major] : []);
  const [scenario, setScenario] = useState(o.years === 4 ? 4 : 1);
  const [plus, setPlus] = useState(false);
  const [privateOffer, setPrivateOffer] = useState(false);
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
        <p className="fine">
          {source.major} · {stateNames[source.state]} · {usd(o.aid / 100)}{" "}
          estimated annual aid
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
            inputs.map(([key, , initial]) => [
              key,
              Number(fd.get(key) ?? initial),
            ]),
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
                  housing: source?.housing,
                  starting_income: fd.get("salary")
                    ? Number(fd.get("salary"))
                    : undefined,
                  monthly: fd.get("monthly")
                    ? Number(fd.get("monthly"))
                    : undefined,
                  parentMonthly: plus
                    ? Number(fd.get("parentMonthly"))
                    : undefined,
                  privateRate:
                    privateOffer && enabled
                      ? Number(fd.get("privateRate")) / 100
                      : undefined,
                  privateTerm:
                    privateOffer && enabled
                      ? Number(fd.get("privateTerm"))
                      : undefined,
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
          {!source && (
            <>
              <label>
                US college · bachelor’s degree
                <select
                  required
                  value={college}
                  onChange={(e) => pick(e.target.value)}
                >
                  <option value="">
                    {schools.length
                      ? "Select your college"
                      : "Loading colleges…"}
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
                  <select name="state" required defaultValue="">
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
                    required
                    key={college + majors.length}
                    defaultValue=""
                  >
                    <option value="">Select major</option>
                    {majors.map((name, i) => (
                      <option key={i}>{name}</option>
                    ))}
                  </select>
                </label>
              </div>
              <p>Annual costs must total {money(o.cost)} before aid.</p>
            </>
          )}
          <div className="grid">
            {inputs
              .filter(([key]) => !source || key.endsWith("contribution"))
              .map(([key, label, value]) => (
                <label key={key}>
                  {label} ($)
                  <input
                    required
                    type="number"
                    step=".01"
                    min="0"
                    max="10000000"
                    name={key}
                    defaultValue={value}
                  />
                </label>
              ))}
          </div>
          <details
            className="loan-details"
            onInvalidCapture={(e) => {
              e.currentTarget.open = true;
            }}
          >
            <summary>Adjust pay, monthly budget or loan offers</summary>
            <div className="grid">
              <label>
                Starting salary ($/year)
                <input
                  name="salary"
                  type="number"
                  min="1"
                  max="10000000"
                  step=".01"
                  placeholder={
                    source?.plan?.salary?.toString() ?? "GradBuddy estimate"
                  }
                />
              </label>
              <label>
                Student budget ($/month)
                <input
                  name="monthly"
                  type="number"
                  min="1"
                  max="10000000"
                  step=".01"
                  required={plus}
                  placeholder={plus ? "Enter a budget" : "GradBuddy estimate"}
                />
              </label>
            </div>
            <label className="check">
              <input
                type="checkbox"
                checked={plus}
                onChange={(e) => setPlus(e.target.checked)}
              />
              Include Parent PLUS
            </label>
            {plus && (
              <>
                <label>
                  Parent budget ($/month)
                  <input
                    name="parentMonthly"
                    required
                    type="number"
                    min="0"
                    max="10000000"
                    step=".01"
                  />
                </label>
                <p className="fine">
                  Parent PLUS is a parent loan. GradBuddy combines both budgets.
                  Each person’s payment may differ from their budget.
                </p>
              </>
            )}
            <label className="check">
              <input
                type="checkbox"
                checked={privateOffer}
                onChange={(e) => setPrivateOffer(e.target.checked)}
              />
              Use my private loan offer
            </label>
            {privateOffer && (
              <div className="grid">
                <label>
                  Annual rate (%)
                  <input
                    name="privateRate"
                    required
                    type="number"
                    step=".01"
                    min="0"
                    max="100"
                  />
                </label>
                <label>
                  Term (years)
                  <input
                    name="privateTerm"
                    required
                    type="number"
                    min="1"
                    max="30"
                    step="1"
                  />
                </label>
              </div>
            )}
          </details>
          <p className="fine">
            GradBuddy compares estimated plans with and without private loans
            using these details. US eligibility is assumed. Keep plan links
            private.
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
