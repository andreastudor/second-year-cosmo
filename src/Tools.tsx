import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { cents, money, schedule, type Offer } from "./cost";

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
    "Annual cost before aid ($)",
    "Annual grants and scholarships ($)",
    "Family support per year ($)",
    "Take-home pay for college per year ($)",
    "Savings available once ($)",
  ];
  const input = (i: number) => (
    <label key={i}>
      {fields[i]}
      <input
        type="number"
        step="0.01"
        min="0"
        max="10000000"
        placeholder={i === 0 ? "e.g. 28000" : "0"}
        value={values[i]}
        onChange={(e) =>
          set(values.map((v, j) => (j === i ? e.target.value : v)))
        }
      />
    </label>
  );
  let valid = true;
  const [cost, aid, family, work, savings] = values.map((v, i) => {
    if (!own && i < 2) return 0;
    try {
      return cents(v || "0");
    } catch {
      valid = false;
      return 0;
    }
  });
  const list = own
    ? [{ name: "Your budget", cost, aid, years: length, checked: false }]
    : offers;
  const ready = valid && (!own || (cost > 0 && aid <= cost));
  const scale = Math.max(1, ...list.map((o) => o.cost));
  return (
    <main className="workspace">
      <h1>Funding planner</h1>
      <p className="subtitle">
        See what you still need each year and how much extra scholarship money
        would close the gap.
      </p>
      <section className="paper">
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
            <div className="grid">
              {input(0)}
              {input(1)}
            </div>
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
          </>
        ) : (
          <p>
            Uses the costs and renewal years in your{" "}
            <button className="link inline" onClick={compare}>
              comparison
            </button>
            .
          </p>
        )}
        <div className="grid">
          {input(2)}
          {input(3)}
          {input(4)}
        </div>
        <p className="fine">
          Include only income you expect to put toward school. Savings are used
          in the earliest year needed. Blank amounts count as zero. These inputs
          stay on this device.
        </p>
      </section>
      {!ready ? (
        <p className="notice" role="status">
          {!valid
            ? "Use nonnegative amounts up to $10 million with at most two decimals."
            : aid > cost
              ? "Aid cannot exceed the annual cost."
              : "Enter your annual cost or compare two universities first."}{" "}
          <button className="link inline" onClick={compare}>
            Compare universities
          </button>
        </p>
      ) : (
        <div aria-live="polite">
          {list.map((o, i) => {
            const { gap, rows, annual } = funding(
              schedule(o),
              family,
              work,
              savings,
            );
            return (
              <section className="paper budget" key={i}>
                <div className="row">
                  <h2>{o.name}</h2>
                  <strong>Four-year gap · {money(gap)}</strong>
                </div>
                <div className="legend">
                  <span>Family and work</span>
                  <span>Savings</span>
                  <span>Unfunded</span>
                </div>
                {rows.map((r, j) => (
                  <div key={j} className="barrow">
                    <span>Year {j + 1}</span>
                    <div className="track">
                      {[r.support, r.used, r.gap].map((n, k) => (
                        <i key={k} style={{ width: (100 * n) / scale + "%" }} />
                      ))}
                    </div>
                    <b>{money(r.gap)} gap</b>
                  </div>
                ))}
                <p className="notice">
                  {gap ? (
                    <>
                      An additional <strong>{money(annual)} per year</strong> in
                      renewable scholarships would cover the remaining costs,
                      assuming your other aid stays the same.
                    </>
                  ) : (
                    "Your planned funding covers all four years under these assumptions."
                  )}
                </p>
                <details>
                  <summary>Yearly breakdown</summary>
                  <table>
                    <thead>
                      <tr>
                        <th>Year</th>
                        <th>After aid</th>
                        <th>Family + work</th>
                        <th>Savings</th>
                        <th>Gap</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r, j) => (
                        <tr key={j}>
                          <th>{j + 1}</th>
                          {[r.cost, r.support, r.used, r.gap].map((v, k) => (
                            <td key={k}>{money(v)}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </details>
              </section>
            );
          })}
          <p className="fine">
            Costs stay flat. Unused annual support does not carry forward. Gaps
            are before loans or interest. Ask your school if additional
            scholarships would reduce other aid.
          </p>
        </div>
      )}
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
  return (
    <main className="workspace challenge">
      <h1>Aid challenge</h1>
      <p className="subtitle">
        Three quick decisions about scholarships, savings and borrowing. All
        figures are practice examples.
      </p>
      <section className="paper">
        {round ? (
          <>
            <div className="row">
              <strong>
                {step + 1} of {rounds.length} · {round.name}
              </strong>
              <span>{score} correct</span>
            </div>
            <h2>{round.question}</h2>
            {round.choices.map((choice, i) => (
              <button
                key={i}
                disabled={answer !== null}
                className={
                  "answer " +
                  (answer !== null && i === round.answer
                    ? "correct"
                    : answer === i
                      ? "wrong"
                      : "")
                }
                onClick={() => {
                  pick(i);
                  if (i === round.answer) points(score + 1);
                }}
              >
                {choice}
                {answer !== null && i === round.answer
                  ? " · Correct"
                  : answer === i
                    ? " · Your choice"
                    : ""}
              </button>
            ))}
            {answer !== null && (
              <>
                <p className="notice" role="status">
                  <strong>
                    {answer === round.answer
                      ? "Correct. "
                      : "Here’s the math. "}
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
                  <ArrowRight />
                </button>
              </>
            )}
          </>
        ) : (
          <>
            <h2 role="status">
              {score} out of {rounds.length} correct
            </h2>
            <p>
              Try the same exercise with your own costs and check what happens
              when aid ends.
            </p>
            <div className="row">
              <button className="primary" onClick={plan}>
                Open funding planner <ArrowRight />
              </button>
              <button
                className="link"
                onClick={() => {
                  advance(0);
                  points(0);
                }}
              >
                Play again
              </button>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
