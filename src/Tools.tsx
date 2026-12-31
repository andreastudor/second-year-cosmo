import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChartNoAxesCombined, Check, CircleCheck, GraduationCap, RotateCcw, X } from "lucide-react";
import { cents, money, schedule, type Offer } from "./cost";
import "./tools.css";

export function funding(
  costs: number[],
  family: number,
  earnings: number,
  savings: number,
) {
  let left = savings;
  const rows = costs.map((cost) => {
    const support = Math.min(cost, family + earnings);
    const used = Math.min(cost - support, left);
    left -= used;
    return { cost, support, used, gap: cost - support - used };
  });
  const gap = rows.reduce((n, r) => n + r.gap, 0);
  // A recurring award can only cover up to that year's outstanding net cost.
  const unfilled = (award: number) =>
    costs.reduce((n, c) => n + Math.max(0, c - family - earnings - award), 0);
  let min = 0,
    max = Math.max(0, ...costs);
  while (min < max) {
    const mid = Math.floor((min + max) / 2);
    if (unfilled(mid) <= savings) max = mid;
    else min = mid + 1;
  }
  return { rows, gap, annual: min };
}

function FundingResult({
  offer,
  family,
  work,
  savings,
  scale,
}: {
  offer: Offer;
  family: number;
  work: number;
  savings: number;
  scale: number;
}) {
  const { gap, rows, annual } = funding(schedule(offer), family, work, savings);
  const columns = ["After aid", "Family + work", "Savings", "Gap"];
  return (
    <section className="budget">
      <h2>{offer.name}</h2>
      <div className="gap-total" role="status" aria-atomic="true">
        <span className="planner-sr">{offer.name} · </span>
        Four-year gap
        <strong>{money(gap)}</strong>
      </div>
      <div className="funding-legend" aria-hidden="true">
        <span>Family + work</span>
        <span>Savings</span>
        <span>Gap</span>
      </div>
      <div className="funding-bars">
        {rows.map((r, j) => (
          <div key={j} className="funding-year">
            <span>Year {j + 1}</span>
            <div className="funding-track" aria-hidden="true">
              {[r.support, r.used, r.gap].map((n, k) => (
                <i key={k} style={{ width: (100 * n) / scale + "%" }} />
              ))}
            </div>
            <b>{money(r.gap)} gap</b>
          </div>
        ))}
      </div>
      <div className="funding-tip">
        {gap ? <GraduationCap aria-hidden /> : <CircleCheck aria-hidden />}
        <p>
          {gap ? (
            <>
              An extra <strong>{money(annual)} per year</strong> in renewable
              scholarships would close the gap if your other aid stays the same.
            </>
          ) : (
            "Your planned funding covers all four years under these assumptions."
          )}
        </p>
      </div>
      <details className="fold">
        <summary>Yearly breakdown</summary>
        <table aria-label={"Yearly funding for " + offer.name}>
          <thead>
            <tr>
              <th scope="col">Year</th>
              {columns.map((label) => <th scope="col" key={label}>{label}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, j) => (
              <tr key={j}>
                <th scope="row"><span aria-hidden>Year </span>{j + 1}</th>
                {[r.cost, r.support, r.used, r.gap].map((v, k) => (
                  <td key={k}>
                    <span aria-hidden>{columns[k]}</span>
                    {money(v)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}

export function Planner({
  offers,
  compare,
}: {
  offers: Offer[];
  compare: () => void;
}) {
  const [values, set] = useState(["", "", "", "", ""]);
  const [length, years] = useState(4);
  const [manual, choose] = useState(false);
  const own = !offers.length || manual;
  const fields = [
    "Annual cost before aid",
    "Annual grants and scholarships",
    "Family support per year",
    "Take-home pay for college per year",
    "Savings available once",
  ];
  const invalid = new Set<number>();
  const [cost, aid, family, work, savings] = values.map((v, i) => {
    if (!own && i < 2) return 0;
    try {
      return cents(v || "0");
    } catch {
      invalid.add(i);
      return 0;
    }
  });
  const list = own
    ? [{ name: "Your budget", cost, aid, years: length, checked: false }]
    : offers;
  const error = invalid.size
    ? "Use amounts from $0 to $10 million with up to two decimals."
    : aid > cost
      ? "Aid cannot exceed the annual cost."
      : "";
  const ready = !error && (!own || cost > 0);
  const scale = Math.max(1, ...list.map((o) => o.cost));
  const input = (i: number) => {
    const bad = invalid.has(i) || (!invalid.size && i === 1 && aid > cost);
    return (
      <label key={i}>
        {fields[i]} <span className="planner-sr">in dollars</span>
        <span className="money-field">
          <span aria-hidden>$</span>
          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            max="10000000"
            placeholder={i === 0 ? "e.g. 28000" : "0"}
            value={values[i]}
            aria-invalid={bad || undefined}
            aria-describedby={bad ? "amount-error" : undefined}
            onChange={(e) =>
              set(values.map((v, j) => (j === i ? e.target.value : v)))
            }
          />
        </span>
      </label>
    );
  };
  return (
    <main className="workspace planner">
      <h1>Funding planner</h1>
      <p className="subtitle">
        See what you still need each year and how much extra scholarship money would close the gap.
      </p>
      <div className={own ? "paper plan-sheet manual" : "paper plan-sheet"}>
        <section className="plan-inputs">
          <div className="row">
            <h2>{own ? "Your college costs" : "Your two offers"}</h2>
            {!!offers.length && (
              <button className="link" onClick={() => choose(!manual)}>
                {manual ? "Use my comparison" : "Try a different budget"}
              </button>
            )}
          </div>
          {own ? (
            <>
              {input(0)}
              {input(1)}
              <label>
                How many years will you receive this aid?
                <select value={length} onChange={(e) => years(+e.target.value)}>
                  {[1, 2, 3, 4].map((y) => (
                    <option key={y} value={y}>
                      {y} {y === 1 ? "year" : "years"}
                    </option>
                  ))}
                </select>
              </label>
              <h3>Your contributions</h3>
            </>
          ) : (
            <p>
              Using the costs and aid renewal years from your{" "}
              <button className="link inline" onClick={compare}>comparison</button>.
            </p>
          )}
          <div className="plan-contributions">
            {input(2)}
            {input(3)}
            {input(4)}
          </div>
          {error && <p id="amount-error" role="alert">{error}</p>}
          <p className="fine">
            Include only income for school. Savings go to the earliest year needed.
            Blank amounts count as zero. Your entries stay on this device.
          </p>
        </section>
        {ready ? (
          <div className="plan-output">
            {list.map((offer, i) => (
              <FundingResult key={i} offer={offer} family={family}
                work={work} savings={savings} scale={scale} />
            ))}
            <p className="fine">
              Costs stay flat. Unused annual support does not carry forward. Gaps are
              before loans or interest. Ask your school if additional scholarships
              would reduce other aid.
            </p>
          </div>
        ) : (
          <section className="plan-empty">
            <ChartNoAxesCombined aria-hidden />
            <h2>Your four-year gap</h2>
            <p>{error ? "Check the highlighted amounts to see your plan." :
              "Enter your annual cost to see how much you’ll need each year, or start with two universities."}</p>
            <button className="link" onClick={compare}>
              Compare universities <ArrowRight aria-hidden />
            </button>
          </section>
        )}
      </div>
    </main>
  );
}

const rounds = [
  {
    name: "Scholarship renewal",
    question: "Which award covers more of a four-year degree?",
    choices: [
      "$12,000 for the first year only",
      "$3,500 every year for four years",
      "They cover the same amount",
    ],
    answer: 1,
    why: "Four payments of $3,500 add up to $14,000. That’s $2,000 more if you meet every renewal condition. Ask what grades and enrollment you need to keep the award.",
  },
  {
    name: "Your second year",
    question:
      "You owe $14,000 per year after grants. Your family can pay $8,000 each year and you have $6,000 saved once. You use the savings in year one. What’s missing in year two?",
    choices: ["Nothing", "$8,000", "$6,000"],
    answer: 2,
    why: "The $6,000 in savings covered the first year’s shortfall. In the second year you still need $14,000 minus $8,000. Check each year separately.",
  },
  {
    name: "Loan payments",
    question:
      "Two loans cover the same amount. Which costs less to repay if you make every payment shown?",
    choices: [
      "$410 a month for 8 years",
      "$310 a month for 12 years",
      "Both cost the same",
    ],
    answer: 0,
    why: "$410 × 96 months is $39,360. The smaller payment adds up to $44,640 over 144 months. The shorter plan saves $5,280 if the monthly payment fits your budget.",
  },
];
export function Challenge({ plan }: { plan: () => void }) {
  const [step, advance] = useState(0),
    [answer, pick] = useState<number | null>(null),
    [score, points] = useState(0);
  const round = rounds[step];
  const question = useRef<HTMLHeadingElement>(null);
  const feedback = useRef<HTMLParagraphElement>(null);
  const started = useRef(false);

  // The challenge stays mounted while other pages are active.
  useEffect(() => {
    if (started.current) (feedback.current ?? question.current)?.focus();
  }, [step, answer]);

  return (
    <main className="workspace challenge">
      <h1>Aid challenge</h1>
      <p className="subtitle">
        Practice three decisions about scholarships, savings and borrowing with sample numbers.
      </p>
      <section className="paper">
        {round ? (
          <>
            <div className="row challenge-round">
              <strong>{step + 1} of {rounds.length} · {round.name}</strong>
              <span>{score} correct</span>
            </div>
            <div className="challenge-progress" aria-hidden="true">
              {rounds.map((r, i) => <span key={r.name} data-filled={i <= step} />)}
            </div>
            <h2 tabIndex={-1} ref={question}>{round.question}</h2>
            {round.choices.map((choice, i) => {
              const correct = answer !== null && i === round.answer;
              const wrong = !correct && answer === i;
              return (
                <button
                  key={i}
                  disabled={answer !== null}
                  className={correct ? "answer correct" : wrong ? "answer wrong" : "answer"}
                  onClick={() => {
                    started.current = true;
                    pick(i);
                    if (i === round.answer) points(score + 1);
                  }}
                >
                  <span className="answer-icon" aria-hidden>
                    {correct ? <Check /> : wrong ? <X /> : String.fromCharCode(65 + i)}
                  </span>
                  <span>{choice}</span>
                  {(correct || wrong) && (
                    <small>{correct ? "Correct" : "Your choice"}</small>
                  )}
                </button>
              );
            })}
            {answer !== null && (
              <>
                <p className="challenge-feedback" tabIndex={-1} ref={feedback}>
                  <strong>
                    {answer === round.answer ? "Correct. " : "Here’s the math. "}
                  </strong>
                  {round.why}
                </p>
                <button
                  className="primary"
                  onClick={() => {
                    advance(step + 1);
                    pick(null);
                  }}
                >
                  {step === rounds.length - 1 ? "See score" : "Next question"}{" "}
                  <ArrowRight aria-hidden />
                </button>
              </>
            )}
          </>
        ) : (
          <div className="challenge-score">
            <CircleCheck aria-hidden />
            <h2 tabIndex={-1} ref={question}>
              {score} out of {rounds.length} correct
            </h2>
            <p>
              Try the same exercise with your own costs and check what happens when aid ends.
            </p>
            <div className="row">
              <button className="primary" onClick={plan}>
                Open funding planner <ArrowRight aria-hidden />
              </button>
              <button
                className="link"
                onClick={() => {
                  advance(0);
                  points(0);
                }}
              >
                <RotateCcw aria-hidden /> Play again
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
