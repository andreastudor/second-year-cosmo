import { useEffect, useRef, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowLeft,
  ArrowRight,
  Columns2,
  Calculator,
  Globe2,
  Trophy,
  Check,
  CircleCheck,
  CircleAlert,
  MapPin,
  TrendingDown,
  Plus,
  PenLine,
  X,
  Copy,
  Mail,
  GraduationCap,
  LockKeyhole,
  ChevronRight,
  RotateCcw,
  Monitor,
  Sun,
  Moon,
} from "lucide-react";
import "@fontsource-variable/public-sans";
import "@fontsource-variable/source-serif-4";
import "./style.css";
import "./worksheet.css";
import "./motion.css";
import { Planner, Challenge } from "./Tools";
import { Finance } from "./Finance";
import { Universities, salary } from "./Universities";
import { CampusPhoto } from "./CampusPhoto";
import {
  years,
  yearCosts,
  total,
  compare,
  money,
  usd,
  cents,
  question,
  type Offer,
} from "./cost";
import { createSampleOffers, SCHOOL_NAME_MAX_LENGTH } from "./sampleOffers";
import { useTheme, type ThemePref } from "./theme";

function Modal({
  children,
  close,
  title,
}: {
  children: ReactNode;
  title: string;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    const opener = document.activeElement;
    d.showModal();
    return () => {
      d.close();
      if (opener instanceof HTMLElement && opener.isConnected)
        opener.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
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
        {status === "Copied" ? <Check /> : <Copy />}
        <span role="status">{status}</span>
      </button>
    </>
  );
}

function Editor({
  initial,
  save,
  loadSample,
}: {
  initial?: Offer[];
  save: (o: Offer[]) => void;
  loadSample: () => void;
}) {
  const [error, warn] = useState("");
  const [tab, setTab] = useState(0);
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
            if (!name || !cost || aid > cost) {
              setTab(i);
              throw Error(
                "University " +
                  (i + 1) +
                  ": enter a school name and a positive cost. The award cannot exceed that cost.",
              );
            }
            return {
              name,
              cost,
              aid,
              years: aid ? +val("years" + i) : 1,
              checked: false,
            };
          });
          if (next[0].name === next[1].name) {
            setTab(1);
            throw Error("Use different names for the two offers.");
          }
          save(next);
        } catch (err) {
          warn((err as Error).message);
        }
      }}
    >
      <h2>{initial ? "Edit" : "Compare"} my offers</h2>
      <p>
        Use annual costs in USD, including living expenses. Flat costs and one
        fixed award per school starting in Year 1.
      </p>
      <div className="editor-tabs" role="group" aria-label="Switch offer">
        {[0, 1].map((i) => (
          <button
            key={i}
            type="button"
            aria-pressed={tab === i}
            onClick={() => setTab(i)}
          >
            <span className="school-index" aria-hidden="true">
              {i + 1}
            </span>
            Offer {i + 1}
          </button>
        ))}
      </div>
      {[0, 1].map((_, i) => (
        <fieldset
          className={
            "offer-set tone" + i + (tab !== i ? " mobile-hidden" : "")
          }
          key={i}
        >
          <legend>
            <span className="school-index">{i + 1}</span> University {i + 1}
          </legend>
          <div className="grid">
            <label>
              School name
              <input
                name={"school" + i}
                required
                maxLength={SCHOOL_NAME_MAX_LENGTH}
                defaultValue={initial?.[i].name}
                placeholder={i === 0 ? "e.g. Offer A" : "e.g. Offer B"}
              />
            </label>
            <label>
              Annual cost before aid ($)
              <input
                type="number"
                inputMode="decimal"
                step=".01"
                min=".01"
                required
                name={"cost" + i}
                defaultValue={initial && initial[i].cost / 100}
                placeholder={i === 0 ? "16000" : "17000"}
              />
            </label>
            <label>
              Annual scholarship ($)
              <input
                name={"aid" + i}
                type="number"
                inputMode="decimal"
                step=".01"
                min="0"
                required
                defaultValue={initial ? initial[i].aid / 100 : 0}
              />
            </label>
            <label>
              Years of aid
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
      <div className="editor-footer">
        <button type="button" className="link" onClick={loadSample}>
          <RotateCcw aria-hidden="true" />
          Load sample offers
        </button>
        <button className="primary">
          Compare four years <ArrowRight />
        </button>
      </div>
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
    <main className="workspace international">
      <h1>International funding check</h1>
      <p className="subtitle">
        Compare your academic budget with the funds your school asks you to
        document.
      </p>
      <div className="international-grid">
        <section className="paper">
          <h2>Your funding details</h2>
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
              "Period (1–24 months)",
            ].map((s, i) => (
              <label key={s}>
                {s}
                <input
                  type="number"
                  inputMode={i === 3 ? "numeric" : "decimal"}
                  min={i === 3 ? 1 : i === 2 ? 0 : 0.01}
                  max={i === 3 ? 24 : 10000000}
                  aria-invalid={
                    i === 3
                      ? !(
                          +values[3] >= 1 &&
                          +values[3] <= 24 &&
                          Number.isInteger(+values[3])
                        )
                      : !Number.isFinite(nums[i]) || (i < 2 && nums[i] <= 0)
                  }
                  step={i === 3 ? 1 : 0.01}
                  value={values[i]}
                  onChange={(e) =>
                    set(values.map((v, j) => (i === j ? e.target.value : v)))
                  }
                />
              </label>
            ))}
          </div>
        </section>
        <section className="paper international-result">
          <h2>Can I document enough for my I-20?</h2>
          {valid ? (
            <>
              <div className="grid" aria-live="polite">
                {[budget, target].map((n, i) => (
                  <div
                    key={i}
                    className={"notice " + (funds < n ? "short" : "")}
                  >
                    <div>
                      {funds < n ? (
                        <CircleAlert aria-hidden="true" />
                      ) : (
                        <CircleCheck aria-hidden="true" />
                      )}
                      {i
                        ? values[3] + "-month documentation"
                        : "Academic budget"}
                    </div>
                    <strong>
                      {funds === n
                        ? "Fully covered"
                        : money(Math.abs(funds - n)) +
                          (funds < n ? " short" : " above")}
                    </strong>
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
                <Modal
                  title="Ask international admissions"
                  close={() => open(false)}
                >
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
      </div>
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
  loadSample,
  notice,
  undo,
}: {
  offers: Offer[];
  set: (v: Offer[]) => void;
  active: number;
  focus: (v: number) => void;
  custom: boolean;
  open: (s: string) => void;
  back: () => void;
  plan: () => void;
  loadSample: () => void;
  notice: string;
  undo?: () => void;
}) {
  const [year, selectYear] = useState(4);
  const [sideBySide, setSideBySide] = useState(false);
  const costs = offers.map(yearCosts);
  const gap = costs[1][year - 1].running - costs[0][year - 1].running;
  const period = year === 1 ? "in year 1" : "through year " + year;
  const o = offers[active];
  const { required } = compare(offers, active);
  function update(change: Partial<Offer>) {
    set(offers.map((v, i) => (i === active ? { ...v, ...change } : v)));
  }
  return (
    <main className="workspace comparison">
      {notice && (
        <div className="status-banner" role="status" aria-live="polite">
          <span>{notice}</span>
          {undo && (
            <button type="button" className="link" onClick={undo}>
              Undo
            </button>
          )}
        </div>
      )}
      <div className="comparison-head">
        <h1>College costs</h1>
        <div className="comparison-actions">
          <button type="button" className="link" onClick={loadSample}>
            <RotateCcw aria-hidden="true" />
            Reset sample
          </button>
          <button className="link" onClick={back}>
            <ArrowLeft aria-hidden="true" />
            {custom ? "Find universities" : "Change schools"}
          </button>
        </div>
      </div>
      <div
        className="segments year-picker"
        role="group"
        aria-label="Cost by year"
      >
        {years.map((y) => (
          <button
            type="button"
            className="tone0"
            key={y}
            aria-pressed={year === y}
            onClick={() => selectYear(y)}
          >
            Year {y}
          </button>
        ))}
      </div>
      <p role="status" className="verdict">
        {gap !== 0 && <TrendingDown aria-hidden="true" />}
        <b>
          {gap === 0
            ? "Both schools cost the same"
            : offers[gap > 0 ? 0 : 1].name +
              " costs " +
              money(Math.abs(gap)) +
              " less"}{" "}
          {period}.
        </b>
      </p>
      {o.aid > 0 && (
        <p className="breakeven-bar" aria-live="polite">
          {required && required > 1 ? (
            <CircleAlert aria-hidden="true" />
          ) : (
            <CircleCheck aria-hidden="true" />
          )}
          <span>
            {required === 1 ? (
              <>
                <strong>{o.name}</strong> costs less over four years even
                without renewal.
              </>
            ) : !required ? (
              <>
                <strong>{o.name}</strong> stays more expensive even with all 4
                payments of {money(o.aid)}.
              </>
            ) : (
              <>
                <strong>{o.name}</strong> needs at least{" "}
                <strong>
                  {required} total payments (Year 1 + {required - 1} renewal
                  {required === 2 ? "" : "s"})
                </strong>{" "}
                to cost less over four years.
              </>
            )}
          </span>
        </p>
      )}
      <div
        className="mobile-layout-toggle"
        role="group"
        aria-label="Card layout"
      >
        <button
          type="button"
          aria-pressed={!sideBySide}
          onClick={() => setSideBySide(false)}
        >
          Stacked cards
        </button>
        <button
          type="button"
          aria-pressed={sideBySide}
          onClick={() => setSideBySide(true)}
        >
          Side by side
        </button>
      </div>
      <div className={"campus-pair" + (sideBySide ? " side-by-side" : "")}>
        {offers.map((offer, i) => {
          const isCheaper = (i === 0 && gap > 0) || (i === 1 && gap < 0);
          const diffLabel =
            gap === 0
              ? "Same cost"
              : isCheaper
                ? "Saves " + money(Math.abs(gap))
                : "+" + money(Math.abs(gap)) + " more";
          return (
            <section key={i} className={"summary-school tone" + i}>
              {offer.source && <CampusPhoto school={offer.source} />}
              <div className="caption">
                <div className="card-top">
                  <h2>
                    <span className="school-index" aria-hidden="true">
                      {i + 1}
                    </span>
                    {offer.name}
                  </h2>
                  <span
                    className={
                      "diff-badge " +
                      (gap === 0 ? "tie" : isCheaper ? "wins" : "loses")
                    }
                  >
                    {diffLabel}
                  </span>
                </div>
                <small>
                  {offer.source &&
                  !offer.name.endsWith(" · " + offer.source.major)
                    ? offer.source.major
                    : ""}
                </small>
                <div className="price">
                  <small>
                    {year === 1
                      ? "Year 1 after aid"
                      : "Total through year " + year}
                  </small>
                  <strong>{money(costs[i][year - 1].running)}</strong>
                  <div className="cost-track" aria-hidden="true">
                    <span
                      style={{
                        transform:
                          "scaleX(" +
                          costs[i][year - 1].running /
                            Math.max(
                              1,
                              ...costs.map((c) => c[year - 1].running),
                            ) +
                          ")",
                      }}
                    />
                  </div>
                </div>
                <div className="annual">
                  {year > 1 && (
                    <div>
                      Year {year} after aid{" "}
                      <b>{money(costs[i][year - 1].annual)}</b>
                    </div>
                  )}
                  <div>
                    {offer.aid ? "Aid duration" : "No aid included"}{" "}
                    {offer.aid > 0 && (
                      <b>
                        {offer.years === 1
                          ? "First year only"
                          : offer.years + " years"}
                      </b>
                    )}
                  </div>
                  {offer.aid > 0 && offer.years > 1 && (
                    <div>
                      Renewal terms{" "}
                      <span
                        className={
                          "renewal-tag" + (offer.checked ? " confirmed" : "")
                        }
                      >
                        {offer.checked ? "✓ Confirmed" : "? Unconfirmed"}
                      </span>
                    </div>
                  )}
                </div>
                <button
                  className="link"
                  aria-label={"Loan options for " + offer.name}
                  onClick={() => {
                    focus(i);
                    open("finance");
                  }}
                >
                  Loan options <ChevronRight />
                </button>
              </div>
            </section>
          );
        })}
      </div>
      <p className="fine">
        {!custom && "Estimated costs. "}
        {offers.some((v) => v.aid > 0) ? "Aid renewal is not guaranteed. " : ""}
        Loan interest excluded.
      </p>
      <div className="breakdowns">
        {offers.some((v) => v.aid > 0) && (
          <details className="fold">
            <summary>Adjust scholarship renewal</summary>
            <div className="grid">
              <label>
                School
                <select
                  aria-label="Explore scholarship for"
                  value={active}
                  onChange={(e) => focus(+e.target.value)}
                >
                  {offers.map((v, i) => (
                    <option key={i} value={i}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </label>
              {o.aid > 0 && (
                <label>
                  How long will you receive {money(o.aid)} a year?
                  <select
                    aria-label="Years of aid"
                    value={o.years}
                    onChange={(e) => update({ years: +e.target.value })}
                  >
                    {years.map((y) => (
                      <option key={y} value={y}>
                        {y === 1 ? "First year only" : y + " years"}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
            <p className="threshold" aria-live="polite">
              {!o.aid
                ? "No aid included for this school."
                : required === 1
                  ? o.name + " costs less over four years even without renewal."
                  : !required
                    ? o.name +
                      " would not cost less even with four years of aid."
                    : o.name +
                      " needs at least " +
                      required +
                      " years of aid to cost less over four years."}
            </p>
            <div className="row">
              {!!o.aid && (
                <label className="check">
                  <input
                    type="checkbox"
                    checked={o.checked}
                    onChange={(e) => update({ checked: e.target.checked })}
                  />
                  I checked the renewal terms
                </label>
              )}
              <button className="link" onClick={() => open("email")}>
                <Mail />
                Draft an email
              </button>
            </div>
          </details>
        )}
        {!custom &&
          offers.every((v) => v.source?.plan && (!v.aid || v.years === 4)) && (
            <details className="fold">
              <summary>Estimated payments after graduation</summary>
              <div className="grid">
                {offers.map((v) => {
                  const p = v.source!.plan!;
                  return (
                    <div key={v.name}>
                      <h3>{v.name}</h3>
                      <strong>
                        {p.kind === "no-loans"
                          ? "No loans needed"
                          : p.kind === "no-plan"
                            ? "Funding shortfall"
                            : p.monthly != null
                              ? usd(p.monthly) + " / month to start"
                              : "Payment unavailable"}
                      </strong>
                      {p.kind === "plan" && (
                        <p>
                          {p.months ? p.months + " months · " : ""}
                          {p.repaid != null &&
                            usd(p.repaid) + " total repayment"}
                        </p>
                      )}
                      {p.kind === "no-plan" && (
                        <p>
                          {p.gap?.total != null
                            ? usd(p.gap.total) + " uncovered"
                            : p.gap?.gap != null
                              ? usd(p.gap.gap) + " more needed each month"
                              : "See loan options"}
                        </p>
                      )}
                      {v.source?.program && (
                        <small>{salary(v.source.program)}</small>
                      )}
                    </div>
                  );
                })}
              </div>
              <p className="fine">
                GradBuddy assumes aid renews and no contributions from family or
                work. Similar monthly payments can last different lengths of
                time.
              </p>
            </details>
          )}
        <details className="fold">
          <summary>Full cost breakdown</summary>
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
                <tr key={y} className={year === y ? "current-year" : undefined}>
                  <th>Year {y}</th>
                  {offers.map((v, i) => (
                    <td key={i}>
                      <span className="cell-label" aria-hidden="true">
                        {v.name}
                      </span>
                      <span className="cell-value">
                        {money(costs[i][j].annual)}
                        {j > 0 && v.aid > 0 && j < v.years && (
                          <small>
                            {v.checked ? "Confirmed" : "Conditional"}
                          </small>
                        )}
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="totals">
                <th>4-year total</th>
                {offers.map((v, i) => (
                  <td key={i}>
                    <span className="cell-label" aria-hidden="true">
                      {v.name}
                    </span>
                    <span className="cell-value">{money(total(v))}</span>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
          {offers.map((v, i) => (
            <p key={i} className="fine">
              <b>{v.name}</b> · {money(v.cost)} per year before aid
              {v.source
                ? " (" + v.source.housing.replaceAll("_", " ") + ")"
                : ""}
              .{" "}
              {v.aid
                ? money(v.aid) +
                  " in aid each year for " +
                  v.years +
                  (v.years === 1 ? " year." : " years.")
                : "No aid included."}{" "}
              {v.source?.program && salary(v.source.program)}
            </p>
          ))}
          <p className="fine">Annual costs stay flat in USD.</p>
        </details>
      </div>
      <button className="primary plan-link" onClick={plan}>
        Open funding planner <ArrowRight />
      </button>
    </main>
  );
}

function ThemeSwitcher({
  pref,
  setTheme,
}: {
  pref: ThemePref;
  setTheme: (next: ThemePref) => void;
}) {
  const options: Array<{ id: ThemePref; label: string; Icon: typeof Sun }> = [
    { id: "system", label: "System", Icon: Monitor },
    { id: "light", label: "Light", Icon: Sun },
    { id: "dark", label: "Dark", Icon: Moon },
  ];
  return (
    <div className="theme-switcher" role="group" aria-label="Color theme">
      {options.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={pref === id}
          onClick={() => setTheme(id)}
        >
          <Icon aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  );
}

function App() {
  const { pref: themePref, setTheme } = useTheme();
  const pages = [
    ["offers", "Compare"],
    ["budget", "Funding planner"],
    ["minnesota", "International check"],
    ["challenge", "Aid challenge"],
  ];
  const [page, setPage] = useState(() => {
    const q = new URLSearchParams(location.search).get("demo");
    return pages.find((v) => v[0] === q)?.[0] ?? "offers";
  });
  function navigate(to: string) {
    if (to !== page) history.pushState({ page: to }, "", "?demo=" + to);
    setPage(to);
  }
  const [offers, set] = useState<Offer[]>([]);
  const [previous, setPrevious] = useState<{
    offers: Offer[];
    custom: boolean;
    active: number;
  } | null>(null);
  const [notice, setNotice] = useState("");
  const [funds, setFunds] = useState(["67085", "73002", "68000", "12"]);
  const [custom, personal] = useState(false);
  const [searching, search] = useState(true);
  const [active, focus] = useState(1);
  const [modal, open] = useState("");
  function loadSampleOffers() {
    if (offers.length) {
      setPrevious({ offers, custom, active });
    } else {
      setPrevious(null);
    }
    const sample = createSampleOffers();
    navigate("offers");
    set(sample);
    personal(true);
    focus(1);
    search(false);
    open("");
    setNotice(
      "Loaded sample Offer A ($4k once) vs. Offer B ($3k renewed) — watch Year 1 flip by Year 4.",
    );
    window.scrollTo(0, 0);
  }
  function undoLastChange() {
    if (!previous) return;
    set(previous.offers);
    personal(previous.custom);
    focus(previous.active);
    setPrevious(null);
    setNotice("Restored your previous offers.");
  }
  useEffect(() => {
    function restore() {
      const target = new URLSearchParams(location.search).get("demo");
      open("");
      setPage(pages.find(([id]) => id === target)?.[0] ?? "offers");
    }
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  const initialPage = useRef(true);
  useEffect(() => {
    const heading = document.querySelector<HTMLElement>(
      "main:not([hidden]):not([hidden] *) h1",
    );
    if (heading) {
      heading.tabIndex = -1;
      document.title = heading.innerText + " — Second Year";
      if (!initialPage.current) {
        window.scrollTo(0, 0);
        heading.focus({ preventScroll: true });
      }
    }
    initialPage.current = false;
  }, [page, searching]);
  const icons = [Columns2, Calculator, Globe2, Trophy];
  return (
    <>
      <a
        className="skip"
        href="#content"
        onClick={(e) => {
          e.preventDefault();
          document
            .querySelector<HTMLElement>("main:not([hidden]):not([hidden] *) h1")
            ?.focus();
        }}
      >
        Skip to content
      </a>
      <header>
        <div className="bar">
          <a
            className="brand"
            href="?demo=offers"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              navigate("offers");
              search(true);
              window.scrollTo(0, 0);
            }}
          >
            <img src="/book.svg" width="38" alt="" />
            Second Year
          </a>
          <nav aria-label="Main">
            {pages.map(([id, label], i) => {
              const Icon = icons[i];
              return (
                <a
                  key={id}
                  href={"?demo=" + id}
                  className={page === id ? "selected" : ""}
                  aria-current={page === id ? "page" : undefined}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
                      return;
                    e.preventDefault();
                    navigate(id);
                  }}
                >
                  <Icon aria-hidden="true" />
                  {label}
                </a>
              );
            })}
          </nav>
          <button className="dark" onClick={() => open("edit")}>
            {custom ? <PenLine /> : <Plus />}
            {custom ? "Edit my offers" : "Enter my offers"}
          </button>
        </div>
      </header>
      <div id="content">
        <main className="intro" hidden={page !== "offers" || !searching}>
          <div className="mast">
            <div className="mast-copy">
              <h1>What will college cost?</h1>
              <p className="subtitle">
                Compare four years of costs and starting pay. See what changes
                if your scholarship ends early.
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
              <span>
                <MapPin aria-hidden="true" />
                University of Washington
              </span>
            </a>
          </div>
          <Universities
            active={page === "offers" && searching && !modal}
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
              loadSample={loadSampleOffers}
              notice={notice}
              undo={previous ? undoLastChange : undefined}
              plan={() => navigate("budget")}
              back={() => {
                search(true);
                setNotice("");
                window.scrollTo(0, 0);
              }}
            />
          )
        )}
      </div>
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
        <span>All amounts in USD</span>
        <ThemeSwitcher pref={themePref} setTheme={setTheme} />
      </footer>
      {modal && (
        <Modal
          title={
            modal === "edit"
              ? custom
                ? "Edit my offers"
                : "Compare my offers"
              : modal === "finance"
                ? "Can I afford this?"
                : "Ask about " + offers[active].name
          }
          close={() => open("")}
        >
          {modal === "edit" ? (
            <Editor
              initial={custom ? offers : undefined}
              loadSample={loadSampleOffers}
              save={(values) => {
                if (offers.length) setPrevious({ offers, custom, active });
                else setPrevious(null);
                navigate("offers");
                set(values);
                personal(true);
                focus(values[1].aid ? 1 : 0);
                search(false);
                open("");
                setNotice("Comparison updated.");
              }}
            />
          ) : modal === "finance" ? (
            <Finance o={offers[active]} close={() => open("")} />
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
