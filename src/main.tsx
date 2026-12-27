import { useEffect, useRef, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  Globe2,
  Columns2,
  Plus,
  RotateCcw,
  PenLine,
  X,
  Copy,
  Mail,
  GraduationCap,
  LockKeyhole,
  ChevronRight,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import "./style.css";
import { Campus } from "./Campus";
import { Finance } from "./Finance";
import {
  sample,
  years,
  schedule,
  total,
  compare,
  money,
  cents,
  question,
  type Offer,
} from "./cost";

function Modal({
  children,
  close,
}: {
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label="Offer details"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="inside">
        <button className="close" aria-label="Close" onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  );
}

function Email({ text }: { text: string }) {
  const [value, set] = useState(text);
  const [status, show] = useState("Copy email");
  return (
    <>
      <textarea
        aria-label="Email draft"
        rows={10}
        value={value}
        onChange={(e) => {
          set(e.target.value);
          show("Copy email");
        }}
      />
      <button
        className="primary"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            show("Copied");
          } catch {
            show("Select and copy the text above");
          }
        }}
      >
        <Copy />
        {status}
      </button>
    </>
  );
}

function Editor({
  initial,
  save,
}: {
  initial?: Offer[];
  save: (o: Offer[]) => void;
}) {
  const [error, warn] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const val = (field: string) => String(fd.get(field)).trim();
        try {
          const next = sample.map((_, i) => {
            const name = val("school" + i),
              cost = cents(val("cost" + i)),
              aid = cents(val("aid" + i));
            if (!name || !cost || aid > cost)
              throw Error(
                "Enter a school name and a positive cost. The award cannot exceed that cost.",
              );
            return {
              name,
              cost,
              aid,
              years: aid ? +val("years" + i) : 1,
              checked: false,
            };
          });
          if (next[0].name === next[1].name)
            throw Error("Use different names for the two offers.");
          save(next);
        } catch (err) {
          warn((err as Error).message);
        }
      }}
    >
      <h2>{initial ? "Edit" : "Compare"} my offers</h2>
      <p>
        Use annual costs in USD, including living expenses. We assume flat costs
        and one fixed award per school, starting in Year 1.
      </p>
      {sample.map((o, i) => (
        <fieldset key={i}>
          <h3>{o.name}</h3>
          <div className="grid">
            <label>
              School name
              <input
                name={"school" + i}
                required
                maxLength={70}
                defaultValue={initial?.[i].name}
              />
            </label>
            <label>
              Annual cost before aid ($)
              <input
                type="number"
                step=".01"
                min=".01"
                required
                name={"cost" + i}
                defaultValue={initial && initial[i].cost / 100}
              />
            </label>
            <label>
              Scholarship per payment ($)
              <input
                name={"aid" + i}
                type="number"
                step=".01"
                min="0"
                required
                defaultValue={initial ? initial[i].aid / 100 : 0}
              />
            </label>
            <label>
              Years paid
              <select
                name={"years" + i}
                defaultValue={initial?.[i].years ?? o.years}
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y === 1
                      ? "1 · One time"
                      : y + " · " + (y - 1) + " renewal" + (y === 2 ? "" : "s")}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </fieldset>
      ))}
      {error && <p role="alert">{error}</p>}
      <button className="primary">
        Compare four years <ArrowRight />
      </button>
    </form>
  );
}

function International({
  values,
  set,
}: {
  values: string[];
  set: (v: string[]) => void;
}) {
  const nums = values.map((v) => {
    try {
      return cents(v);
    } catch {
      return NaN;
    }
  });
  const [budget, target, funds] = nums;
  const valid =
    nums.every(Number.isFinite) &&
    target > 0 &&
    budget > 0 &&
    +values[3] >= 1 &&
    +values[3] <= 24 &&
    Number.isInteger(+values[3]);
  const [email, open] = useState(false);
  return (
    <main className="workspace">
      <h1>International funding check</h1>
      <p className="subtitle">
        Compare your academic budget with the funds your school asks you to
        document.
      </p>
      <section className="paper">
        <h2>Can I document enough for my I-20?</h2>
        <p>
          Replace this{" "}
          <a
            href="https://admissions.tc.umn.edu/cost-aid/cost-aid-scholarships/costs-scholarships-and-visas-international-students"
            target="_blank"
            rel="noreferrer"
          >
            Minnesota 2026–27 example
          </a>{" "}
          with figures from your school. Confirm which funds count with
          international admissions.
        </p>
        <div className="grid">
          {[
            "Academic budget ($)",
            "School documentation target ($)",
            "Accepted funds ($)",
            "Documentation period (months)",
          ].map((s, i) => (
            <label key={s}>
              {s}
              <input
                type="number"
                min="0"
                step={i === 3 ? 1 : 0.01}
                value={values[i]}
                onChange={(e) =>
                  set(values.map((v, j) => (i === j ? e.target.value : v)))
                }
              />
            </label>
          ))}
        </div>
        {valid ? (
          <>
            <div className="grid" aria-live="polite">
              {[budget, target].map((n, i) => (
                <div key={i} className={"notice " + (funds < n ? "short" : "")}>
                  <div>
                    {i ? values[3] + "-month documentation" : "Academic budget"}
                  </div>
                  <h2>
                    {money(Math.abs(funds - n))}{" "}
                    {funds < n ? "short" : funds === n ? "difference" : "above"}
                  </h2>
                </div>
              ))}
            </div>
            <p>
              These are separate checks. The documentation target is not an
              extra charge.
            </p>
            <button className="primary" onClick={() => open(true)}>
              <Mail />
              Ask international admissions
            </button>
            {email && (
              <Modal close={() => open(false)}>
                <h2>Ask international admissions</h2>
                <Email
                  text={
                    "Subject — Funding documents and scholarship renewal\n\nDear International Admissions,\n\nCould you confirm the " +
                    money(target) +
                    " I-20 funding requirement for " +
                    values[3] +
                    " months? Which sources and documents do you accept, and how recent must the records be?\n\nHow do scholarships count toward this target? What GPA, enrollment level and paperwork are required to renew them?\n\nThank you!"
                  }
                />
              </Modal>
            )}
          </>
        ) : (
          <p role="alert">
            Enter valid amounts, a positive budget and target, and 1–24 whole
            months.
          </p>
        )}
      </section>
    </main>
  );
}

function App() {
  const [intl, setIntl] = useState(
    new URLSearchParams(location.search).get("demo") === "minnesota",
  );
  function navigate(toInternational: boolean) {
    history.replaceState(
      null,
      "",
      toInternational ? "?demo=minnesota" : "?demo=offers",
    );
    setIntl(toInternational);
    window.scrollTo(0, 0);
  }
  const [offers, set] = useState(sample);
  const [funds, setFunds] = useState(["67085", "73002", "68000", "12"]);
  const [custom, personal] = useState(false);
  const [choice, choose] = useState<number | null>(null);
  const [active, focus] = useState(1);
  const [modal, open] = useState("");
  const other = 1 - active,
    o = offers[active];
  const { required, delta, deltas } = compare(offers, active);
  function update(change: Partial<Offer>) {
    set(offers.map((v, i) => (i === active ? { ...v, ...change } : v)));
  }
  function reveal(i: number) {
    choose(i);
    window.scrollTo(0, 0);
  }
  const win = (diff: number) =>
    diff === 0
      ? "Tie"
      : offers[diff > 0 ? active : other].name +
        " saves " +
        money(Math.abs(diff));
  const start = choice === null && !intl;
  const threshold =
    required === 1
      ? o.name + " costs less even without renewal."
      : !required
        ? o.name + " never costs less under these terms."
        : o.name +
          " first costs less after " +
          (required - 1) +
          " renewal" +
          (required === 2 ? "" : "s") +
          " (" +
          required +
          " payments).";
  return (
    <>
      <header>
        <div className="bar">
          <a className="brand" href="?demo=offers">
            <img src="/book.svg" width="38" alt="" />
            Second Year
          </a>
          <nav>
            <a
              className={!intl ? "selected" : ""}
              href="?demo=offers"
              onClick={(e) => {
                e.preventDefault();
                navigate(false);
              }}
            >
              <Columns2 />
              Compare offers
            </a>
            <a
              className={intl ? "selected" : ""}
              href="?demo=minnesota"
              onClick={(e) => {
                e.preventDefault();
                navigate(true);
              }}
            >
              <Globe2 />
              International check
            </a>
          </nav>
          <button className="dark" onClick={() => open("edit")}>
            {custom ? <PenLine /> : <Plus />}
            {custom ? "Edit my offers" : "Enter my offers"}
          </button>
        </div>
      </header>
      {intl ? (
        <International values={funds} set={setFunds} />
      ) : start ? (
        <main className="intro">
          <h1>
            Which offer would you{" "}
            <span>
              choose?
              <svg viewBox="0 0 200 16" aria-hidden="true">
                <path d="M3 12Q95 -2 197 8Q79 5 4 16Z" fill="#9277ef" />
              </svg>
            </span>
          </h1>
          <p className="subtitle">
            Pick based on the first-year cost. Then see what happens over four
            years.
          </p>
          <div className="cards">
            {sample.map((s, i) => (
              <button
                key={i}
                className={"offer tone" + i}
                onClick={() => reveal(i)}
              >
                <div className="landscape">
                  <Campus side={i} />
                  <b className="badge">{s.name}</b>
                </div>
                <div className="price">
                  <span>First-year cost</span>
                  <strong>{money(schedule(s)[0])}</strong>
                  <div className="pick">
                    Choose {s.name} <ArrowRight />
                  </div>
                </div>
              </button>
            ))}
            <span className="vs">vs</span>
          </div>
          <button className="skip" onClick={() => reveal(-1)}>
            Skip to full comparison <ArrowRight />
          </button>
        </main>
      ) : (
        <main className="workspace">
          <div className="row">
            <h1>Four-year comparison</h1>
            {!custom && (
              <button
                className="link"
                onClick={() => {
                  set(sample);
                  choose(null);
                  focus(1);
                }}
              >
                <RotateCcw />
                Replay
              </button>
            )}
          </div>
          {choice !== null && choice >= 0 && !custom && (
            <p className="verdict">
              You chose Offer {choice ? "B" : "A"}. A costs $2,000 less in Year
              1. <b>{win(delta)} over four years</b> with these awards.
            </p>
          )}
          <section className="paper">
            <div className="row">
              <h2>What if my award renews?</h2>
              <select
                aria-label="Explore scholarship for"
                className="switch"
                value={active}
                onChange={(e) => focus(+e.target.value)}
              >
                {offers.map((v, i) => (
                  <option key={i} value={i}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>
            <p>
              {o.name} · {money(o.aid)} per payment. {offers[other].name} stays
              at {offers[other].years} payment
              {offers[other].years > 1 ? "s" : ""}.
            </p>
            <div className="segments">
              {years.map((y, i) => (
                <button
                  key={y}
                  className={"tone" + (deltas[i] > 0 ? active : other)}
                  aria-pressed={o.years === y}
                  onClick={() => update({ years: y })}
                >
                  <b>
                    {y} payment{y === 1 ? "" : "s"}
                  </b>
                  <small>{win(deltas[i])}</small>
                </button>
              ))}
            </div>
            <p className="threshold" aria-live="polite">
              {o.aid ? threshold : "No award entered. Renewal has no effect."}
            </p>
            <table>
              <thead>
                <tr>
                  <th>Net cost</th>
                  {offers.map((v, i) => (
                    <th key={i} className={"tone" + i}>
                      {v.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {years.map((y, j) => (
                  <tr key={y}>
                    <th>Year {y}</th>
                    {offers.map((v, i) => (
                      <td key={i}>
                        {money(schedule(v)[j])}
                        {j > 0 && v.aid > 0 && j < v.years ? (
                          <small>Conditional</small>
                        ) : null}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr className="totals">
                  <th>Total</th>
                  {offers.map((v, i) => (
                    <td key={i}>{money(total(v))}</td>
                  ))}
                </tr>
              </tbody>
            </table>
            <div className="row result">
              <strong aria-live="polite">{win(delta)}</strong>
              <button className="primary" onClick={() => open("finance")}>
                Can I afford {o.name}? <ChevronRight />
              </button>
            </div>
            <p className="fine">
              Annual cost before aid ·{" "}
              {offers.map((v) => v.name + " " + money(v.cost)).join(" / ")}.
              Flat costs in USD. Financing charges excluded.
            </p>
          </section>
          <section className="paper row">
            <div>
              <h3>Verify {o.name}’s terms</h3>
              <label className="check">
                <input
                  type="checkbox"
                  checked={o.checked}
                  onChange={(e) => update({ checked: e.target.checked })}
                />
                {o.checked
                  ? "Terms checked · renewal still conditional"
                  : "I checked renewal terms in writing"}
              </label>
            </div>
            <button className="link" onClick={() => open("email")}>
              <Mail />
              Draft an email
            </button>
          </section>
        </main>
      )}
      <footer>
        <span>
          <GraduationCap /> Financing estimates by{" "}
          <a
            href="https://uat.gradbuddy.io/developers"
            target="_blank"
            rel="noreferrer"
          >
            GradBuddy
          </a>
        </span>
        <span>
          <LockKeyhole /> No account required
        </span>
      </footer>
      {modal && (
        <Modal close={() => open("")}>
          {modal === "edit" ? (
            <Editor
              initial={custom ? offers : undefined}
              save={(values) => {
                navigate(false);
                set(values);
                personal(true);
                focus(values[1].aid ? 1 : 0);
                reveal(-1);
                open("");
              }}
            />
          ) : modal === "finance" ? (
            <Finance o={o} demo={!custom} />
          ) : (
            <>
              <h2>Ask about {o.name}</h2>
              <Email text={question(o, required)} />
            </>
          )}
        </Modal>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
