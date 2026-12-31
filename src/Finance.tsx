import { useEffect, useRef, useState } from "react";
import {
  CircleAlert,
  CircleCheck,
  ExternalLink,
  LoaderCircle,
  PenLine,
} from "lucide-react";
import { money, usd, total, type Offer } from "./cost";
import { states, stateNames } from "./states";
import "./finance.css";

export type Result = ReturnType<
  typeof import("../api/gradbuddy").summarizePlan
>;
type College = { id: string; name: string };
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
function Summary({
  result: r,
  privateLoans,
}: {
  result: Result;
  privateLoans: boolean;
}) {
  const title = privateLoans ? "With private loans" : "Without private loans";
  return (
    <section
      className={"loan-column notice" + (r.kind === "no-plan" ? " short" : "")}
      aria-label={title}
    >
      <h4>{title}</h4>
      <Outcome result={r} />
      {r.link && (
        <a className="link" href={r.link} target="_blank" rel="noreferrer">
          {r.kind === "no-plan"
            ? "Explore fixes in GradBuddy"
            : "Open in GradBuddy"}
          <span className="sr-only"> · {title} (opens in a new tab)</span>
          <ExternalLink aria-hidden="true" />
        </a>
      )}
    </section>
  );
}

function Outcome({ result: r }: { result: Result }) {
  if (r.kind === "no-loans")
    return (
      <p className="loan-headline">
        <CircleCheck aria-hidden="true" />
        No loans needed.
      </p>
    );
  if (r.kind === "no-plan")
    return (
      <>
        <p className="loan-headline">
          <CircleAlert aria-hidden="true" />
          {r.gap?.total != null
            ? usd(r.gap.total) + " funding gap"
            : r.gap?.gap != null
              ? usd(r.gap.gap) + " monthly gap"
              : "No viable plan found"}
        </p>
        {r.gap?.budget != null && r.gap.need != null && (
          <dl>
            <div>
              <dt>Monthly budget</dt>
              <dd>{usd(r.gap.budget)}</dd>
            </div>
            <div>
              <dt>Minimum needed</dt>
              <dd>{usd(r.gap.need)}</dd>
            </div>
          </dl>
        )}
        {r.gap?.years?.map((y) => (
          <p key={y.year}>
            Year {y.year} short by {usd(y.amount)}
          </p>
        ))}
        {r.fixes?.length ? (
          <details className="fold">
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
      {r.monthly != null && (
        <p className="loan-headline">
          <strong>{usd(r.monthly)}</strong> / month to start
        </p>
      )}
      <dl>
        <div>
          <dt>Borrowed</dt>
          <dd>{usd(r.borrowed!)}</dd>
        </div>
        {r.repaid != null && (
          <div>
            <dt>Total repayment</dt>
            <dd>{usd(r.repaid)}</dd>
          </div>
        )}
        {r.months != null && (
          <div>
            <dt>Repayment term</dt>
            <dd>{r.months} months</dd>
          </div>
        )}
        {r.endYear != null && (
          <div>
            <dt>Projected payoff</dt>
            <dd>{r.endYear}</dd>
          </div>
        )}
      </dl>
      {r.monthly != null && (
        <p className="fine">
          Payments may change over time.
          {r.share != null &&
            " The first payment uses " + r.share + "% of gross starting pay."}
        </p>
      )}
      {r.parentPayment != null && r.studentPayment != null && (
        <p>
          First payment · Student {usd(r.studentPayment)} · Parent{" "}
          {usd(r.parentPayment)}
        </p>
      )}
      {r.byYear?.length ||
      r.loans?.length ||
      r.schoolInterest != null ||
      r.repaymentInterest != null ||
      (r.peak != null && r.peak !== (r.monthly ?? 0)) ||
      (r.minimumCost != null && r.repaid != null) ||
      (r.fixedMonthly != null && r.fixedTotal != null) ? (
        <details className="fold">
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
              {r.minimumMonthly != null &&
                usd(r.minimumMonthly) + " to start · "}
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
      ) : null}
    </>
  );
}

function LoanResults({
  results,
  scenario,
  offer,
  alternatives,
}: {
  results: Result[];
  scenario: number;
  offer: Offer;
  alternatives: boolean;
}) {
  const title = useRef<HTMLHeadingElement>(null);
  const assumptions = [...new Set(results.flatMap((r) => r.filled ?? []))];
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    title.current?.scrollIntoView({ block: "start" });
  }, []);
  return (
    <section className="finance-results" aria-labelledby="loan-heading">
      <h3 ref={title} tabIndex={-1} id="loan-heading">
        Loan comparison
      </h3>
      <p>
        {alternatives ? "Alternative · " : ""}
        {!offer.aid
          ? "No award"
          : scenario === 1
            ? "First payment only"
            : "All four payments"}
        {alternatives &&
          ". Your comparison still uses " +
            offer.years +
            " payments and a four-year cost of " +
            money(total(offer)) +
            "."}
      </p>
      <div className="grid">
        {results.map((r, i) => (
          <Summary key={i} result={r} privateLoans={!i} />
        ))}
      </div>
      {assumptions.length > 0 && (
        <details className="fold">
          <summary>GradBuddy assumptions</summary>
          <p>{assumptions.map((s) => s.replaceAll("_", " ")).join(", ")}</p>
        </details>
      )}
    </section>
  );
}
export function Finance({ o, close }: { o: Offer; close?: () => void }) {
  const source = o.source;
  const form = useRef<HTMLFormElement>(null);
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
  const [catalogError, setCatalogError] = useState("");
  const [mismatch, setMismatch] = useState(false);
  const tuitionInput = useRef<HTMLInputElement>(null);
  const alternatives = o.aid > 0 && [2, 3].includes(o.years);
  useEffect(() => {
    if (source || schools.length) return;
    let active = true;
    request()
      .then((v) => {
        if (!v.length) throw Error();
        if (active) setSchools(v);
      })
      .catch(() => {
        if (active) setCatalogError("Unable to load colleges. Please retry.");
      });
    return () => {
      active = false;
    };
  }, [attempt, source, schools.length]);
  useEffect(() => {
    if (source) return;
    let active = true;
    setMajors([]);
    if (college)
      request("?college=" + college)
        .then((v) => {
          if (!v.length) throw Error();
          if (active) setMajors(v);
        })
        .catch(() => {
          if (active) setCatalogError("Unable to load majors. Please retry.");
        });
    return () => {
      active = false;
    };
  }, [college, attempt, source]);
  const income = [
    "family_income",
    "Annual family income",
    source?.family_income,
  ] as const;
  const costs = [
    ["tuition", "Tuition and fees", source?.tuition],
    ["room_and_board", "Room and board", source?.room],
    ["other_expenses", "Other expenses", source?.other],
  ] as const;
  const contributions = [
    ["parent_contribution", "Annual family support", 0],
    ["student_employment_contribution", "Annual student earnings applied", 0],
  ] as const;
  const inputs = [income, ...costs, ...contributions];
  function amountField([key, label, initial]: (typeof inputs)[number]) {
    const isCost = costs.some(([id]) => id === key);
    return (
      <label key={key}>
        {label} ($)
        <input
          ref={key === "tuition" ? tuitionInput : undefined}
          name={key}
          type="number"
          inputMode="decimal"
          min={0}
          step=".01"
          max={10000000}
          required
          defaultValue={initial}
          aria-invalid={(isCost && mismatch) || undefined}
          aria-describedby={
            isCost ? (mismatch ? "cost-mismatch" : "cost-target") : undefined
          }
        />
      </label>
    );
  }
  return (
    <div className="finance">
      <h2>Can I afford this?</h2>
      <div className="finance-choice">
        <div>
          <strong>{o.name}</strong>
          {source && (
            <p className="fine">
              {source.major} · {stateNames[source.state]}
            </p>
          )}
          <p className="fine">
            {o.aid
              ? money(o.aid) +
                (source ? " estimated aid" : " scholarship") +
                (o.years === 1
                  ? " in Year 1"
                  : " per year for " + o.years + " years")
              : "No aid included"}
          </p>
        </div>
        <div>
          <span>Four-year net cost</span>
          <strong>{money(total(o))}</strong>
        </div>
      </div>
      <form
        ref={form}
        onChange={() => {
          setResults([]);
          setMismatch(false);
          warn("");
        }}
        onSubmit={async (e) => {
          e.preventDefault();
          if (loading || !majors.length) return;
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
          ) {
            setMismatch(true);
            tuitionInput.current?.focus();
            return;
          }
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
              for this loan estimate only.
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
            <p className="fine">
              GradBuddy spreads this one-time award over four years. Your
              comparison applies{" "}
              {alternatives
                ? "the original scholarship schedule"
                : "it in Year 1"}
              .
            </p>
          )}
          {!source && (
            <>
              <h3>Your college</h3>
              <label>
                US college · bachelor’s degree
                <select
                  required
                  value={college}
                  disabled={!schools.length}
                  onChange={(e) => {
                    setCatalogError("");
                    pick(e.target.value);
                  }}
                >
                  <option value="">
                    {schools.length
                      ? "Select your college"
                      : catalogError
                        ? "Colleges unavailable"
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
                    key={college + ":" + majors.length}
                    disabled={!majors.length}
                    defaultValue=""
                  >
                    <option value="">
                      {!college
                        ? "Select a college first"
                        : majors.length
                          ? "Select major"
                          : catalogError
                            ? "Majors unavailable"
                            : "Loading majors…"}
                    </option>
                    {majors.map((name, i) => (
                      <option key={i}>{name}</option>
                    ))}
                  </select>
                </label>
              </div>
              {catalogError ? (
                <div role="alert">
                  {catalogError}{" "}
                  <button
                    type="button"
                    className="link"
                    onClick={() => {
                      setCatalogError("");
                      retry(attempt + 1);
                    }}
                  >
                    Reload options
                  </button>
                </div>
              ) : (
                (!schools.length || (college && !majors.length)) && (
                  <p className="fine" role="status">
                    {college ? "Loading majors…" : "Loading colleges…"}
                  </p>
                )
              )}
              {amountField(income)}
              <h3>Annual costs before aid</h3>
              <p id="cost-target" className="fine">
                Enter the breakdown of your {money(o.cost)} annual cost.
              </p>
              <div className="grid cost-fields">{costs.map(amountField)}</div>
              {mismatch && (
                <p role="alert" id="cost-mismatch">
                  Tuition, room and board, and other expenses must add up to{" "}
                  {money(o.cost)}.
                </p>
              )}
            </>
          )}
          <h3>Annual contributions</h3>
          <div className="grid">{contributions.map(amountField)}</div>
          <details
            className="fold loan-details"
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
          {error && <p role="alert">{error}</p>}
          <button
            className="primary"
            disabled={!majors.length || loading}
            aria-busy={loading}
          >
            {loading && <LoaderCircle aria-hidden="true" />}
            {loading
              ? "Calculating…"
              : error
                ? "Retry loan comparison"
                : "Compare loan options"}
          </button>
        </fieldset>
      </form>
      <span className="sr-only" role="status">
        {loading
          ? "Comparing loan options with and without private loans…"
          : ""}
      </span>
      {!!results.length && (
        <>
          <LoanResults
            results={results}
            scenario={scenario}
            offer={o}
            alternatives={alternatives}
          />
          <div className="row loan-actions">
            <button
              className="link"
              onClick={() => {
                form.current
                  ?.querySelector<HTMLElement>("select:enabled, input:enabled")
                  ?.focus({ preventScroll: true });
                form.current?.scrollIntoView({ block: "start" });
              }}
            >
              <PenLine aria-hidden="true" />
              Edit inputs
            </button>
            {close && (
              <button className="dark" onClick={close}>
                Back to comparison
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
