import { useEffect, useRef, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  Plus,
  PenLine,
  X,
  Copy,
  Mail,
  GraduationCap,
  LockKeyhole,
  ChevronRight,
} from "lucide-react";
import "@fontsource-variable/public-sans";
import "@fontsource-variable/source-serif-4";
import { Planner, Challenge } from "./Tools";
import "./style.css";
import { Finance } from "./Finance";
import { Universities, salary } from "./Universities";
import { CampusPhoto } from "./CampusPhoto";
import {
  years,
  schedule,
  yearCosts,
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
          const next = [0, 1].map((_, i) => {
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
      {[0, 1].map((_, i) => (
        <fieldset key={i}>
          <h3>University {i + 1}</h3>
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
              <select name={"years" + i} defaultValue={initial?.[i].years ?? 1}>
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

function Comparison({
  offers,
  set,
  active,
  focus,
  custom,
  open,
  back,
  plan,
}: {
  offers: Offer[];
  set: (v: Offer[]) => void;
  active: number;
  focus: (v: number) => void;
  custom: boolean;
  open: (s: string) => void;
  back: () => void;
  plan: () => void;
}) {
  const other = 1 - active,
    o = offers[active];
  const { required, delta, deltas } = compare(offers, active);
  const [year, selectYear] = useState(1);
  const costs = offers.map(yearCosts);
  const throughYear =
    costs[other][year - 1].running - costs[active][year - 1].running;
  function update(change: Partial<Offer>) {
    set(offers.map((v, i) => (i === active ? { ...v, ...change } : v)));
  }
  const win = (diff: number) =>
    diff === 0
      ? "Tie"
      : offers[diff > 0 ? active : other].name +
        " saves " +
        money(Math.abs(diff));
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
          " years of aid).";

  return (
    <main className="workspace">
      <div className="row">
        <h1>Four-year comparison</h1>
        <button className="link" onClick={back}>
          <PenLine />{" "}
          {custom ? "Find universities" : "Change schools or majors"}
        </button>
      </div>
      <div className="campus-pair">
        {offers.map((offer, i) => (
          <div className={"summary-school tone" + i} key={i}>
            <CampusPhoto
              school={
                offer.source ?? {
                  id: "manual-" + i + offer.name,
                  name: offer.name,
                  location: "",
                }
              }
            />
            <div className="caption">
              <b>{offer.name}</b>
              {offer.source?.program && (
                <small>
                  {offer.source.major} · {salary(offer.source.program)}
                </small>
              )}
              <span>First year after aid · {money(schedule(offer)[0])}</span>
            </div>
          </div>
        ))}
      </div>
      {!custom && (
        <p className="verdict">
          <b>
            {delta === 0
              ? "Both universities have the same four-year cost."
              : win(delta) + " over four years."}
          </b>{" "}
          {offers.some((v) => v.aid > 0) &&
            "GradBuddy estimates first-year aid. Change how long it lasts to test different outcomes."}
        </p>
      )}
      <section className="paper">
        <div className="row">
          <h2>Cost by year</h2>
          <select
            aria-label="Select university to explore"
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
          Choose a year to see the total cost through that year for {o.name}.
        </p>
        <div
          className="segments year-picker"
          role="group"
          aria-label="Cost by year"
        >
          {years.map((y, i) => (
            <button
              key={y}
              type="button"
              className={"tone" + active}
              aria-pressed={year === y}
              onClick={() => selectYear(y)}
            >
              <b>Year {y}</b>
              <small>{money(costs[active][i].running)} total</small>
            </button>
          ))}
        </div>
        <div className="year-summary" aria-live="polite">
          {offers.map((offer, i) => (
            <div key={i}>
              <strong>{offer.name}</strong>
              <div>
                Year {year} cost <b>{money(costs[i][year - 1].annual)}</b>
              </div>
              <div>
                Total through year {year}{" "}
                <b>{money(costs[i][year - 1].running)}</b>
              </div>
            </div>
          ))}
        </div>
        <p className="threshold" aria-live="polite">
          {throughYear === 0 ? "Both schools cost the same" : win(throughYear)}{" "}
          through year {year}.
        </p>
        {o.aid > 0 ? (
          <>
            <h3>What if my aid renews?</h3>
            <p>
              Choose how many years you get {money(o.aid)} in annual aid at{" "}
              {o.name}. Each option compares four-year costs with{" "}
              {offers[other].name}.
            </p>
            <div className="segments" role="group" aria-label="Years of aid">
              {years.map((y, i) => (
                <button
                  key={y}
                  className={"tone" + (deltas[i] > 0 ? active : other)}
                  aria-pressed={o.years === y}
                  onClick={() => update({ years: y })}
                >
                  <b>
                    {y} year{y === 1 ? "" : "s"}
                  </b>
                  <small>
                    {deltas[i] === 0
                      ? "Tie"
                      : money(Math.abs(deltas[i])) +
                        (deltas[i] > 0 ? " less" : " more")}
                  </small>
                </button>
              ))}
            </div>
            <p className="threshold" aria-live="polite">
              {threshold}
            </p>
          </>
        ) : (
          <p className="fine">
            {o.name} has no aid included, so the annual cost stays the same.
          </p>
        )}
        <table aria-label="Four-year cost breakdown">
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
              <tr key={y} className={y === year ? "current-year" : undefined}>
                <th>Year {y}</th>
                {offers.map((v, i) => (
                  <td key={i}>
                    {money(costs[i][j].annual)}
                    {j > 0 && v.aid > 0 && j < v.years ? (
                      <small>Conditional</small>
                    ) : null}
                  </td>
                ))}
              </tr>
            ))}
            <tr className="totals">
              <th>4-year total</th>
              {offers.map((v, i) => (
                <td key={i}>{money(total(v))}</td>
              ))}
            </tr>
          </tbody>
        </table>
        <div className="row result">
          <strong aria-live="polite">{win(delta)} over four years</strong>
          <button className="primary" onClick={() => open("finance")}>
            Can I afford {o.name}? <ChevronRight />
          </button>
        </div>
        <p className="fine">
          Annual cost before aid ·{" "}
          {offers
            .map(
              (v) =>
                v.name +
                " " +
                money(v.cost) +
                (v.source
                  ? " (" + v.source.housing.replaceAll("_", " ") + ")"
                  : ""),
            )
            .join(" / ")}
          . Flat costs in USD. Financing charges excluded.
        </p>
      </section>
      <section className="paper row">
        <div>
          <h3>How much is still unfunded?</h3>
          <p className="fine">
            Include savings, family support and earnings for both schools.
          </p>
        </div>
        <button className="link" onClick={plan}>
          Open funding planner <ArrowRight />
        </button>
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
  );
}

function App() {
  const pages = [
    ["offers", "Compare"],
    ["budget", "Funding planner"],
    ["challenge", "Aid challenge"],
    ["minnesota", "International check"],
  ];
  const [page, setPage] = useState(() => {
    const q = new URLSearchParams(location.search).get("demo");
    return pages.find((v) => v[0] === q)?.[0] ?? "offers";
  });
  function navigate(to: string) {
    history.replaceState(null, "", "?demo=" + to);
    setPage(to);
    window.scrollTo(0, 0);
  }
  const [offers, set] = useState<Offer[]>([]);
  const [funds, setFunds] = useState(["67085", "73002", "68000", "12"]);
  const [custom, personal] = useState(false);
  const [searching, search] = useState(true);
  const [active, focus] = useState(1);
  const [modal, open] = useState("");
  return (
    <>
      <header>
        <div className="bar">
          <a className="brand" href="?demo=offers">
            <img src="/book.svg" width="38" alt="" />
            Second Year
          </a>
          <nav>
            {pages.map(([id, label]) => (
              <a
                key={id}
                href={"?demo=" + id}
                className={page === id ? "selected" : ""}
                aria-current={page === id ? "page" : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(id);
                }}
              >
                {label}
              </a>
            ))}
          </nav>
          <button className="dark" onClick={() => open("edit")}>
            {custom ? <PenLine /> : <Plus />}
            {custom ? "Edit my offers" : "Enter my offers"}
          </button>
        </div>
      </header>
      <main className="intro" hidden={page !== "offers" || !searching}>
        <div className="mast">
          <div>
            <h1>What will college cost?</h1>
            <p className="subtitle">
              Compare four years of costs and starting pay. See what changes if
              your scholarship ends early.
            </p>
          </div>
          <a
            className="quad"
            href="https://commons.wikimedia.org/wiki/File:University_of_Washington_Quad%2C_Spring_2007.jpg"
            target="_blank"
            rel="noreferrer"
            title="Punctured Bicycle, public domain"
          >
            <img
              src="/quad.jpg"
              alt="Students walking through the cherry trees at the University of Washington"
            />
            <span>University of Washington</span>
          </a>
        </div>
        <Universities
          save={(values) => {
            set(values);
            personal(false);
            focus(values[1].aid ? 1 : 0);
            search(false);
            window.scrollTo(0, 0);
          }}
        />
      </main>
      <div hidden={page !== "budget"}>
        <Planner offers={offers} compare={() => navigate("offers")} />
      </div>
      <div hidden={page !== "challenge"}>
        <Challenge plan={() => navigate("budget")} />
      </div>
      {page === "minnesota" ? (
        <International values={funds} set={setFunds} />
      ) : (
        page === "offers" &&
        !searching && (
          <Comparison
            offers={offers}
            set={set}
            active={active}
            focus={focus}
            custom={custom}
            open={open}
            plan={() => navigate("budget")}
            back={() => {
              search(true);
              window.scrollTo(0, 0);
            }}
          />
        )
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
                navigate("offers");
                set(values);
                personal(true);
                focus(values[1].aid ? 1 : 0);
                search(false);
                open("");
              }}
            />
          ) : modal === "finance" ? (
            <Finance o={offers[active]} />
          ) : (
            <>
              <h2>Ask about {offers[active].name}</h2>
              <Email
                text={question(
                  offers[active],
                  compare(offers, active).required,
                )}
              />
            </>
          )}
        </Modal>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
