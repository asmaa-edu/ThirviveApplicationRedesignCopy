import { useState } from "react"
import Icon from "../../components/Icon"
import {
  Bar,
  Btn,
  ConfPill,
  H4,
  KV,
  Note,
  PanelHead,
  Pill,
  Tile,
  statusTone,
  useMedia,
} from "../../components/ui"
import {
  H,
  RC,
  dt,
  fmt,
  lab,
  sh,
  zoneOf,
  type Item,
  type Zone,
} from "../../lib/model"
import { bizNames, useStore } from "../../lib/store"
import { effD, ZC, ZCOL, type ZoneInfo } from "./MapView"

/** Prototype 7 "Why this number" breakdown. */
export function WhyBlock() {
  const { st, m, A } = useStore()
  const day = Math.max(0, st.day)
  const inc = (md: "safe" | "exp") =>
    m.live()
      .filter((x) => x.t === "in" && x.d <= day && m.counts(x, md))
      .reduce((a, x) => a + m.A(x), 0)
  const out = m
    .live()
    .filter((x) => x.t === "out" && x.d <= day)
    .reduce((a, x) => a + m.A(x), 0)
  const cs = m.cash(day, "safe"),
    ce = m.cash(day, "exp")
  return (
    <>
      <H4>Why this number</H4>
      <KV k="Opening cash" v={fmt(m.OPEN)} />
      <KV k="+ Sales (approx.)" v={fmt(m.SALES * day)} />
      <KV k="+ Money in counted" v={fmt(inc(st.mode))} />
      <KV k="− Money out" v={fmt(out)} />
      <KV
        k={"= Cash " + (day ? "on " + dt(day) : "today")}
        v={fmt(m.cash(day))}
        strong
      />
      <div className="mt-2 grid grid-cols-2 gap-1.5">
        <Tile label="Sure money only" value={fmt(cs)} />
        <Tile label="Sure + likely" value={fmt(ce)} />
      </div>
      <Note>
        {ce > cs
          ? fmt(ce - cs) + " of likely money is not counted in Sure money only."
          : "No likely money falls before this date."}{" "}
        Uncertain money is never counted.
      </Note>
      <Btn primary small onClick={() => A.nav("recovery")}>
        Fix this week
      </Btn>
    </>
  )
}

export function ItemDetail({ x }: { x: Item }) {
  const { st, m, o, A } = useStore()
  const day = Math.max(0, st.day),
    left = Math.max(0, x.d - day),
    pc = Math.max(4, 100 - (left / H) * 100)
  const why = {
    committed:
      "You marked this as agreed. It counts in Safe and Expected view.",
    likely: "Probably will happen. It counts in Expected view only.",
    uncertain: "Still a hope. It is never counted until you commit it.",
  }
  const tasks = st.tasks.filter((t) => t.item === x.id || t.add?.id === x.id)
  const ev = effD(x, o)
  const src = x.r.startsWith("CSV")
    ? "CSV import · sample-invoices.csv"
    : x.r.startsWith("USER")
      ? "Entered by owner"
      : x.r.startsWith("REC")
        ? "Recovery action outcome"
        : x.r.startsWith("INV")
          ? "Invoice record (sample)"
          : "Payment schedule (sample)"
  const before = m.stats("safe").safe
  return (
    <div>
      <PanelHead
        icon={x.t === "in" ? "in" : "out"}
        tone={x.t === "in" ? "#0f8a6a" : "#b8581a"}
        kicker={(x.t === "in" ? "Money in" : "Money out") + " · " + x.r}
        title={x.n}
      />
      <div className="flex items-center gap-2">
        <ConfPill c={x.c} />
        <span className="text-[11.5px] text-mu">
          {left ? "In " + left + " days · " + dt(x.d) : "Due now"}
        </span>
      </div>
      <div className="my-2 flex">
        <Bar pct={pc} />
      </div>
      <KV
        k="Amount"
        v={(x.t === "in" ? "+" : "−") + fmt(m.A(x)) + " EGP"}
        strong
      />
      <KV k="Due" v={dt(x.d)} />
      <KV k="Zone" v={ZC.find((z) => z.k === zoneOf(x))?.n} />
      <KV
        k="Counts in"
        v={
          x.t === "out"
            ? "Safe and Expected"
            : x.c === "committed"
              ? "Safe and Expected"
              : x.c === "likely"
                ? "Expected only"
                : "Neither"
        }
      />
      {x.rec && (
        <KV
          k="Recurs"
          v={"Every " + x.rec + " days (projected after day 30)"}
        />
      )}
      <Note>
        {x.t === "out" ? "Payments going out are always counted." : why[x.c]}
      </Note>
      <H4>Evidence</H4>
      <KV k="Source" v={src} />
      <KV
        k="Verification"
        v={
          x.c === "committed"
            ? "Agreed / scheduled"
            : x.c === "likely"
              ? "Partially verified"
              : "Unverified"
        }
      />
      <KV
        k="Freshness"
        v={
          x.seen === undefined
            ? "This session"
            : x.seen === 0
              ? "Updated today"
              : x.seen + " days old"
        }
        tone={x.seen && x.seen > 30 ? "#f5b02e" : undefined}
      />
      <H4>What-if timing</H4>
      <div className="flex gap-1.5">
        <Btn small onClick={() => A.shiftItem(x.id, -3)}>
          3 days sooner
        </Btn>
        <Btn small onClick={() => A.shiftItem(x.id, 3)}>
          3 days later
        </Btn>
      </div>
      {st.appMode === "sim" && ev !== x.d && (
        <Note className="text-[#9cc0ff]!">
          Simulated date: {ev > H ? "beyond 30 days" : dt(ev)} (
          {ev > x.d ? "+" : ""}
          {ev - x.d} days).
        </Note>
      )}
      <Note>What-if only. Your real data does not change.</Note>
      <H4>Actions</H4>
      {tasks.length ? (
        tasks.map((t) => (
          <div
            key={t.id}
            className="mb-1.5 flex items-center gap-2 rounded-lg border border-line2 px-2.5 py-1.5 text-[12px]"
          >
            <span className="flex-1">{t.n}</span>
            <Pill
              tone={
                t.s === "Verified" ? "green" : t.s === "Failed" ? "red" : "blue"
              }
            >
              {t.s}
            </Pill>
          </div>
        ))
      ) : (
        <Note>No prepared action for this record.</Note>
      )}
      <div className="mt-2 flex gap-1.5">
        <Btn
          small
          onClick={() => {
            A.nav("world")
            A.select(x.id)
          }}
        >
          <Icon n="route" s={14} />
          Follow route
        </Btn>
        <Btn small onClick={() => A.nav("actions")}>
          Open Actions
        </Btn>
      </div>
      <Note>Safe to spend today: {fmt(before)} (Sure money only).</Note>
    </div>
  )
}

function VaultDetail() {
  const { st, m, o, A } = useStore()
  const day = Math.max(0, st.day),
    c = st.appMode === "replay" ? m.cashPast(st.day) : m.cashX(day, st.mode, o),
    s = m.statsX(st.mode, o)
  const cov = Math.min(100, (c / (2 * m.BUF)) * 100)
  return (
    <div>
      <PanelHead
        icon="vault"
        kicker={"Cash Core · " + bizNames(st)[st.bi]}
        title="Treasury vault"
        right={
          <Pill tone={c < m.BUF ? "orange" : "green"}>
            {c < m.BUF ? "Below buffer" : "Healthy"}
          </Pill>
        }
      />
      {st.appMode === "sim" && (
        <div className="mb-2 rounded-lg border border-dashed border-vi/70 bg-[#1a1440] px-2.5 py-1.5 text-[11px] text-[#c4b0ff]">
          Simulated values. Your real Cash Path is unchanged.
        </div>
      )}
      {st.appMode === "replay" && (
        <div className="mb-2 rounded-lg border border-dashed border-bl/70 bg-[#0d1d48] px-2.5 py-1.5 text-[11px] text-[#9cc0ff]">
          Replay: reconstructed from settled bank records.
        </div>
      )}
      <div className="grid grid-cols-2 gap-1.5">
        <div className="rounded-[10px] border border-line2 bg-[#081430] px-2.5 py-2">
          <div className="text-[10.5px] text-mu">
            Cash {st.day ? "on " + dt(st.day) : "today"}
          </div>
          <div className="text-[15px] font-semibold">{fmt(c)}</div>
          <div className="mt-1 flex">
            <Bar pct={cov} tone={c < m.BUF ? "#f5b02e" : undefined} />
          </div>
        </div>
        <Tile label="Safe to spend" value={fmt(s.safe)} />
        <Tile label="Coming in · 7 days" value={fmt(m.wk("in", day))} />
        <Tile label="Going out · 7 days" value={fmt(m.wk("out", day))} />
      </div>
      <H4>In the vault</H4>
      <KV k="Safety buffer" v={<Pill tone="yellow">{fmt(m.BUF)}</Pill>} />
      <KV
        k="Spendable above buffer"
        v={<Pill tone="green">{fmt(Math.max(0, c - m.BUF))}</Pill>}
      />
      <KV
        k="Next dip below buffer"
        v={s.dip < 0 ? "None in 30 days" : dt(s.dip)}
        tone={s.dip < 0 ? undefined : "#ff8a8f"}
      />
      <KV k="Lowest cash (30 days)" v={fmt(s.min) + " · " + dt(s.minAt)} />
      <WhyBlock />
      <div className="mt-2 flex gap-1.5">
        <Btn small onClick={() => A.nav("now")}>
          Open Cash Now
        </Btn>
        <Btn small onClick={() => A.appMode("sim")}>
          Run a what-if
        </Btn>
      </div>
    </div>
  )
}

function ZoneDetail({ z }: { z: Zone }) {
  const { st, m, o, A } = useStore()
  const meta = ZC.find((q) => q.k === z)!
  const list = m
    .live()
    .filter((x) => zoneOf(x) === z)
    .sort((a, b) => a.d - b.d)
  if ((z === "tax" && st.fog) || z === "fin") {
    return (
      <div>
        <PanelHead
          icon="lock"
          tone="#2a3a62"
          kicker="Data Health · unexplored"
          title={meta.n}
        />
        <Note>
          {z === "tax"
            ? "Thirvive can't see taxes yet, so your runway may look better than it is."
            : st.fog
              ? "Thirvive can't see loan repayments or financing yet. Add them so they count."
              : "No loans or financing facilities are recorded. Nothing in this district affects your Cash Path."}
        </Note>
        {st.fog && (
          <Btn
            primary
            small
            onClick={() => {
              A.fix("tax")
              A.select("o4")
            }}
          >
            Add a tax payment
          </Btn>
        )}
        <div className="mt-2">
          <Btn small onClick={() => A.nav("health")}>
            Open Data Health
          </Btn>
        </div>
      </div>
    )
  }
  const total = list.reduce(
    (a, x) => a + (x.d >= st.day && m.counts(x) ? m.A(x) : 0),
    0,
  )
  return (
    <div>
      <PanelHead
        icon={meta.i}
        tone={meta.c}
        kicker={"District · " + list.length + " records"}
        title={meta.n}
      />
      <div className="grid grid-cols-2 gap-1.5">
        <Tile
          label={z === "cust" ? "Counted money in" : "Money out ahead"}
          value={fmt(total)}
          tone={ZCOL[z]}
        />
        <Tile
          label="Within 7 days"
          value={fmt(
            list
              .filter((x) => x.d >= st.day && x.d <= st.day + 7)
              .reduce((a, x) => a + m.A(x), 0),
          )}
        />
      </div>
      <H4>Records</H4>
      {list.map((x) => {
        const e = effD(x, o)
        return (
          <button
            key={x.id}
            type="button"
            onClick={() => A.select(x.id)}
            className="flex w-full items-center gap-2 border-b border-line2 py-2 text-left text-[12px] last:border-0 hover:text-cy"
          >
            <span className="min-w-0 flex-1">
              <b className="block truncate font-semibold">{x.n}</b>
              <small className="text-mu">
                {x.r} · {dt(x.d)}
                {st.appMode === "sim" && e !== x.d
                  ? " → " + (e > H ? "30+ d" : dt(e))
                  : ""}
              </small>
            </span>
            <ConfPill c={x.c} />
            <b className="w-14 text-right">
              {(x.t === "in" ? "+" : "−") + sh(m.A(x))}
            </b>
          </button>
        )
      })}
      {z === "cust" && (
        <>
          <H4>Recovery opportunities</H4>
          {RC.map((r) => (
            <KV
              key={r.id}
              k={r.k + " · " + r.n.split(" · ")[0]}
              v={fmt(r.a * m.K)}
            />
          ))}
          <div className="mt-2">
            <Btn small onClick={() => A.nav("recovery")}>
              Open Revenue Recovery
            </Btn>
          </div>
        </>
      )}
      {(z === "supp" || z === "pay") && (
        <>
          <H4>Protection</H4>
          <Note>
            {z === "supp"
              ? "Flour supplier offers a timing option (7 days later). Rent has no simple relief."
              : "Payroll is not optional and has no simple relief."}
          </Note>
          <Btn small onClick={() => A.nav("protect")}>
            Open Protection
          </Btn>
        </>
      )}
    </div>
  )
}

function Briefing() {
  const { st, m, A } = useStore()
  const sS = m.stats("safe"),
    stt = m.status()
  const ins: [string, string, string][] = []
  if (sS.dip >= 0)
    ins.push([
      "Cash dips below buffer on " + dt(sS.dip),
      "Lowest sure cash " + fmt(sS.min) + " on " + dt(sS.minAt),
      "core",
    ])
  if (st.fog)
    ins.push([
      "Taxes and loans not added",
      "Runway may look better than it is",
      "tax",
    ])
  const i2 = st.items.find((x) => x.id === "i2"),
    i3 = st.items.find((x) => x.id === "i3")
  if (i2?.c === "likely")
    ins.push([
      "Cafe chain order not confirmed",
      "+" + fmt(m.A(i2)) + " counts only in Sure + likely",
      "i2",
    ])
  if (i3?.c === "uncertain")
    ins.push([
      "Corporate event deposit is still a hope",
      "+" + fmt(m.A(i3)) + " never counted · 42-day-old estimate",
      "i3",
    ])
  const rec = RC.filter((r) => !("rv" in r) || st.rv3).reduce(
    (a, r) => a + r.a * m.K,
    0,
  )
  const lb =
    stt !== "SAFE"
      ? "Protect my cash"
      : st.fog
        ? "Improve my Cash Path"
        : "Try a what-if"
  const cta = () =>
    stt !== "SAFE"
      ? A.nav("recovery")
      : st.fog
        ? A.nav("health")
        : A.appMode("sim")
  const p = m.live().find((x) => x.id === "o1"),
    r = m.live().find((x) => x.id === "o3")
  const checks: [string, boolean][] = [
    ["Payroll covered", !p || m.cash(p.d, "safe") >= 0],
    ["Rent covered", !r || m.cash(r.d, "safe") >= 0],
    ["Stay above buffer for 30 days", sS.dip < 0],
    ["All money out is mapped", !st.fog],
    ["At least one action verified", st.outcomes.some((o) => o.ok)],
  ]
  const pc = Math.round(
    (checks.filter((c) => c[1]).length / checks.length) * 100,
  )
  const [q, setQ] = useState("")
  const last = st.asks[st.asks.length - 1]
  return (
    <div>
      <div className="mb-2 flex items-center gap-2.5">
        <span className="size-8 rounded-full bg-[radial-gradient(circle_at_35%_30%,#8fd6ff,#2f7bff_55%,#1a2f8a)]" />
        <div className="flex-1">
          <div className="text-[14px] font-semibold">Thirvive Analyst</div>
          <div className="text-[10.5px] text-mu">
            Answers from your Cash Path only
          </div>
        </div>
        <Pill tone={statusTone(stt)}>{stt}</Pill>
      </div>
      <Note>
        I found {ins.length} pressure driver{ins.length === 1 ? "" : "s"} and{" "}
        {fmt(rec)} in recovery opportunities. Select anything on the map to
        inspect it.
      </Note>
      <H4>Top insights</H4>
      {ins.map((s, i) => (
        <button
          key={i}
          type="button"
          onClick={() => A.select(s[2])}
          className="flex w-full gap-2.5 border-b border-line2 py-2 text-left last:border-0 hover:text-cy"
        >
          <b
            className={
              "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border text-[10px] " +
              (i === 0
                ? "border-[#a8641d] bg-[#4a2c0d] text-[#ffa94a]"
                : "border-[#1d8a68] bg-[#0d4a38] text-gr")
            }
          >
            {i + 1}
          </b>
          <span className="text-[12px]">
            {s[0]}
            <small className="mt-0.5 block text-[10.5px] text-mu">{s[1]}</small>
          </span>
        </button>
      ))}
      {!ins.length && <Note>No pressure drivers detected.</Note>}
      <H4>Recommended next step</H4>
      <div className="rounded-[10px] border border-[#1d7a5c] bg-gradient-to-b from-[#0b2d2f] to-[#091f2f] p-2.5">
        <b className="block text-[12.5px]">{lb}</b>
        <small className="text-[11px] text-sub">
          {stt !== "SAFE"
            ? "Build a plan from overdue, unbilled and timing options."
            : st.fog
              ? "Close data gaps so your runway is honest."
              : "Compare futures without touching real data."}
        </small>
        <div className="mt-2 flex gap-1.5">
          <Btn primary small onClick={cta}>
            {lb}
          </Btn>
          <Btn small onClick={() => A.nav("scen")}>
            Simulate
          </Btn>
        </div>
      </div>
      <H4 right={<span className="text-tx normal-case">{pc}%</span>}>
        Current objective
      </H4>
      <Note className="mt-0!">
        Keep cash above your safety buffer for the next 30 days.
      </Note>
      <div className="my-1.5 flex">
        <Bar pct={pc} />
      </div>
      {checks.map((c) => (
        <div key={c[0]} className="flex items-center gap-2 py-0.5 text-[12px]">
          <i
            className={
              "grid size-4 place-items-center rounded-full text-[9px] font-extrabold not-italic " +
              (c[1] ? "bg-gr text-[#04140f]" : "border border-mu")
            }
          >
            {c[1] ? "✓" : ""}
          </i>
          <span className={c[1] ? "" : "text-sub"}>{c[0]}</span>
        </div>
      ))}
      <H4>Ask Thirvive</H4>
      {last && (
        <div className="mb-2 rounded-lg border border-line2 bg-[#081430] p-2 text-[11.5px]">
          <b className="block">{last.q}</b>
          <span className="text-sub">{last.a}</span>
          {last.tools.length > 0 && (
            <div className="mt-1 font-mono text-[10px] text-[#7fe3c4]">
              {last.tools.map((t) => "✓ " + t + "()").join("  ")}
            </div>
          )}
        </div>
      )}
      <form
        className="flex gap-1.5"
        onSubmit={(e) => {
          e.preventDefault()
          A.ask(q)
          setQ("")
        }}
      >
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Why is cash tight?"
          aria-label="Ask Thirvive"
          className="h-8 min-w-0 flex-1 rounded-lg border border-line bg-[#08142d] px-2.5 text-[12px] outline-none focus:border-cy"
        />
        <Btn small primary>
          <Icon n="send" s={14} />
        </Btn>
      </form>
    </div>
  )
}

export function WorldPanel() {
  const { st, m } = useStore()
  const sel = st.sel
  if (!sel) return <Briefing />
  if (sel === "core") return <VaultDetail />
  if (sel === "sales") {
    return (
      <div>
        <PanelHead
          icon="in"
          tone="#0f6a5a"
          kicker="Sales stream"
          title="Daily sales"
        />
        <KV k="Typical per day" v={fmt(m.SALES) + " EGP"} strong />
        <KV k="Next 30 days" v={fmt(m.SALES * H) + " EGP"} />
        <Note>
          An estimate you entered, so it stays marked approximate. Update it in
          Connections → Manual entry.
        </Note>
      </div>
    )
  }
  if (["cust", "supp", "pay", "tax", "fin"].includes(sel))
    return <ZoneDetail z={sel as Zone} />
  const x = m.live().find((i) => i.id === sel)
  return x ? <ItemDetail x={x} /> : <Briefing />
}

/** Bottom tracking dock: transaction tracking steps, time control with event markers, activity list. */
export function TrackingDock() {
  const { st, m, A } = useStore()
  const replay = st.appMode === "replay"
  const lo = replay ? -14 : 0,
    hi = replay ? 0 : H
  const day = st.day
  const sel = m.live().find((i) => i.id === st.sel)
  const f =
    sel ||
    m
      .live()
      .filter((x) => x.d >= Math.max(0, day))
      .sort((a, b) => a.d - b.d)[0]
  const [tab, setTab] = useState<"in" | "out" | "act">("in")
  const pct = (d: number) => ((d - lo) / (hi - lo)) * 100
  const marks = replay ? [] : m.live().filter((x) => x.d >= 0 && x.d <= H)
  const narrow = useMedia("(max-width: 767px)")
  const ticks = replay
    ? narrow
      ? [-14, -7, 0]
      : [-14, -10, -7, -3, 0]
    : narrow
      ? [0, 10, 20, 30]
      : [0, 5, 10, 15, 20, 25, 30]
  const list =
    tab === "act"
      ? []
      : m
          .live()
          .filter((x) => x.t === tab)
          .sort((a, b) => a.d - b.d)
  return (
    <div className="grid h-[84px] grid-cols-1 gap-2 md:h-[132px] md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] xl:grid-cols-[minmax(250px,.9fr)_minmax(0,1.6fr)_minmax(250px,.9fr)]">
      {/* Tracking */}
      <div className="card hidden min-w-0 flex-col px-3 py-2 md:flex">
        {f ? (
          (() => {
            const inn = f.t === "in",
              S = inn
                ? [
                    "Invoice sent",
                    "Agreed",
                    "Due soon",
                    "Arriving",
                    "In the vault",
                  ]
                : ["Planned", "Scheduled", "Due soon", "Paying", "Paid"]
            const l = f.d - Math.max(0, day),
              cur = l > 14 ? 0 : l > 7 ? 1 : l > 2 ? 2 : l > 0 ? 3 : 4
            return (
              <>
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <b className="font-semibold whitespace-nowrap">
                    Cash tracking
                  </b>
                  <button
                    type="button"
                    onClick={() => A.select(f.id)}
                    className="truncate text-[11px] text-mu hover:text-cy"
                  >
                    {f.r} · {f.n}
                  </button>
                </div>
                <div className="mt-2 flex flex-1 items-start">
                  {S.map((s, i) => (
                    <div
                      key={s}
                      className={
                        "relative flex-1 text-center text-[9.5px] " +
                        (i === cur ? "font-semibold text-tx" : "text-mu")
                      }
                    >
                      {i < S.length - 1 && (
                        <span
                          className={
                            "absolute top-[9px] left-1/2 h-0.5 w-full " +
                            (i < cur ? "bg-bl" : "bg-line")
                          }
                        />
                      )}
                      <i
                        className={
                          "relative z-[1] mx-auto mb-1 grid size-5 place-items-center rounded-full text-[9px] not-italic " +
                          (i < cur
                            ? "bg-bl text-white"
                            : i === cur
                              ? "bg-bl text-white shadow-[0_0_0_4px_#13306e]"
                              : "bg-line")
                        }
                      >
                        {i < cur ? "✓" : i + 1}
                      </i>
                      {s}
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-2 overflow-hidden text-[11px] whitespace-nowrap text-sub">
                  <ConfPill c={f.c} />{" "}
                  <b className="text-tx">{fmt(m.A(f))} EGP</b>{" "}
                  <span className="truncate">
                    {inn ? "to" : "from"} Cash Core ·{" "}
                    {l > 0 ? "in " + l + " days" : "now"}
                  </span>
                </div>
              </>
            )
          })()
        ) : (
          <div className="text-[12px] text-mu">No upcoming transactions.</div>
        )}
      </div>

      {/* Time control */}
      <div className="card flex min-w-0 items-center gap-2.5 px-2.5 md:gap-3 md:px-3">
        <button
          type="button"
          onClick={A.play}
          aria-label={st.playing ? "Pause" : "Play"}
          className="grid size-9 shrink-0 place-items-center rounded-full bg-[radial-gradient(#3b86ff,#1546c4)] md:size-10 shadow-[0_0_16px_#2f7bffaa]"
        >
          <Icon n={st.playing ? "pause" : "play"} s={15} w={2.2} />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2 text-[12px] max-sm:justify-center">
            <b className="hidden font-semibold whitespace-nowrap sm:inline">
              {replay
                ? "Replay · last 14 days"
                : st.appMode === "sim"
                  ? "Simulated timeline"
                  : "Time control"}
            </b>
            <span className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Step back"
                onClick={() => A.setDay(Math.max(lo, day - 1))}
                className="grid size-6 place-items-center rounded-md border border-[#1d3a82] bg-[#0a1836]"
              >
                <Icon n="chevL" s={13} />
              </button>
              <span className="w-24 text-center text-[11.5px] font-semibold whitespace-nowrap">
                {day === 0
                  ? "Today · " + dt(0)
                  : (day > 0 ? "Day +" : "Day ") + day + " · " + dt(day)}
              </span>
              <button
                type="button"
                aria-label="Step forward"
                onClick={() => A.setDay(Math.min(hi, day + 1))}
                className="grid size-6 place-items-center rounded-md border border-[#1d3a82] bg-[#0a1836]"
              >
                <Icon n="chevR" s={13} />
              </button>
            </span>
          </div>
          <div className="relative mt-1 h-11 md:mt-2">
            <div className="absolute top-[18px] right-0 left-0 h-0.5 bg-gradient-to-r from-[#1b6b9d] via-bl to-[#2a4a8a]" />
            <div
              className="absolute top-[18px] left-0 h-0.5 bg-cy"
              style={{ width: pct(day) + "%" }}
            />
            {marks.map((x) => (
              <button
                key={x.id}
                type="button"
                title={x.n + " · " + dt(x.d)}
                onClick={() => A.select(x.id)}
                className={
                  "absolute top-[12px] z-[2] size-3.5 -translate-x-1/2 rounded-full border-2 transition hover:scale-125 " +
                  (st.sel === x.id
                    ? "scale-125 border-white"
                    : "border-[#04101f]")
                }
                style={{
                  left: pct(x.d) + "%",
                  background:
                    x.t === "in"
                      ? x.c === "uncertain"
                        ? "transparent"
                        : "#22e0a0"
                      : "#ff8a45",
                  borderStyle: x.c === "uncertain" ? "dashed" : undefined,
                  opacity: x.c === "likely" ? 0.7 : 1,
                }}
                aria-label={"Focus " + x.n}
              />
            ))}
            <span
              className="pointer-events-none absolute top-[11px] z-[3] size-4 -translate-x-1/2 rounded-full bg-cy shadow-[0_0_12px_#22d3ee]"
              style={{ left: pct(day) + "%" }}
            />
            <input
              type="range"
              min={lo}
              max={hi}
              step={1}
              value={day}
              onChange={(e) => A.setDay(+e.target.value)}
              aria-label="Timeline day"
              className="absolute top-[6px] right-0 left-0 z-[1] h-6 w-full cursor-ew-resize opacity-0"
            />
            {ticks.map((d, i) => (
              <span
                key={d}
                className={
                  "absolute top-[30px] text-[10px] whitespace-nowrap " +
                  (i === 0
                    ? ""
                    : i === ticks.length - 1
                      ? "-translate-x-full"
                      : "-translate-x-1/2 ") +
                  (d === 0 ? " font-bold text-tx" : " text-mu")
                }
                style={{ left: pct(d) + "%" }}
              >
                {dt(d)}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Activity */}
      <div className="card hidden min-w-0 flex-col px-3 py-2 xl:flex">
        <div className="flex items-center gap-1">
          {([
            ["in", "Coming in"],
            ["out", "Going out"],
            ["act", "Actions"],
          ] as const).map(([k, l]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={
                "rounded-md px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap " +
                (tab === k
                  ? "bg-[#13306e] text-white"
                  : "text-mu hover:text-tx")
              }
            >
              {l}{" "}
              {k === "act"
                ? st.tasks.filter(
                    (t) => !["Verified", "Failed", "Cancelled"].includes(t.s),
                  ).length
                : m.live().filter((x) => x.t === k).length}
            </button>
          ))}
        </div>
        <div className="scroll-thin mt-1 min-h-0 flex-1 overflow-y-auto">
          {tab === "act"
            ? st.tasks.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => A.nav("actions")}
                  className="flex w-full items-center gap-2 border-b border-line2 py-1 text-left text-[11px] last:border-0"
                >
                  <span className="min-w-0 flex-1 truncate">{t.n}</span>
                  <Pill
                    tone={
                      t.s === "Verified"
                        ? "green"
                        : t.s === "Failed"
                          ? "red"
                          : t.s === "Executing"
                            ? "yellow"
                            : "blue"
                    }
                  >
                    {t.s}
                  </Pill>
                </button>
              ))
            : list.map((x) => (
                <button
                  key={x.id}
                  type="button"
                  onClick={() => A.select(x.id)}
                  className={
                    "flex w-full items-center gap-2 border-b border-line2 py-1 text-left text-[11px] last:border-0 " +
                    (st.sel === x.id ? "text-cy" : "hover:text-cy")
                  }
                >
                  <i
                    className="size-1.5 shrink-0 rounded-full"
                    style={{ background: x.t === "in" ? "#22e0a0" : "#ff8a45" }}
                  />
                  <span className="min-w-0 flex-1 truncate">{x.n}</span>
                  <span className="text-mu">{dt(x.d)}</span>
                  <b className="w-11 text-right">{sh(m.A(x))}</b>
                </button>
              ))}
        </div>
      </div>
    </div>
  )
}

/** Floating Simulate console over the map (Prototype 8 sim panel driven by Prototype 7 cashX options). */
export function SimConsole() {
  const { st, m, o, A } = useStore()
  if (st.appMode !== "sim") return null
  const b = m.statsX("safe", {}),
    r = m.statsX("safe", o),
    s = st.sim
  return (
    <div
      data-ui
      className="absolute top-3 left-1/2 z-10 w-[min(560px,calc(100%-24px))] -translate-x-1/2 rounded-xl border border-dashed border-[#3a67d6] bg-[rgba(8,20,52,.96)] px-3 py-2.5 shadow-2xl"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="mb-1.5 flex items-center gap-2 text-[12px]">
        <Pill tone="violet">SIMULATE</Pill>
        <b className="font-semibold">Private what-if</b>
        <span className="flex-1 truncate text-[11px] text-mu">
          Your real Cash Path never changes.
        </span>
        <button
          type="button"
          onClick={A.resetSim}
          className="text-[11px] text-mu hover:text-tx"
        >
          Reset
        </button>
      </div>
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <label className="text-[11px] text-mu">
          Late <b className="text-tx">+{s.late}d</b>
          <input
            type="range"
            min={0}
            max={30}
            value={s.late}
            onChange={(e) => A.setSim({ late: +e.target.value })}
            className="w-full"
          />
        </label>
        <label className="text-[11px] text-mu">
          Costs{" "}
          <b className="text-tx">
            {s.cost >= 1 ? "+" : ""}
            {Math.round((s.cost - 1) * 100)}%
          </b>
          <input
            type="range"
            min={0.8}
            max={1.4}
            step={0.01}
            value={s.cost}
            onChange={(e) => A.setSim({ cost: +e.target.value })}
            className="w-full"
          />
        </label>
        <label className="text-[11px] text-mu">
          Daily sales{" "}
          <b className="text-tx">
            {s.sales >= 1 ? "+" : ""}
            {Math.round((s.sales - 1) * 100)}%
          </b>
          <input
            type="range"
            min={0.5}
            max={1.3}
            step={0.01}
            value={s.sales}
            onChange={(e) => A.setSim({ sales: +e.target.value })}
            className="w-full"
          />
        </label>
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px]">
        <span>
          Lowest <b>{fmt(b.min)}</b> →{" "}
          <b style={{ color: r.min < m.BUF ? "#ff8a8f" : "#22e0a0" }}>
            {fmt(r.min)}
          </b>
        </span>
        <span>
          Dip <b>{b.dip < 0 ? "none" : dt(b.dip)}</b> →{" "}
          <b>{r.dip < 0 ? "none" : dt(r.dip)}</b>
        </span>
        <span className="flex-1" />
        <Btn small primary onClick={() => A.saveRun("Cash World what-if")}>
          Save run
        </Btn>
      </div>
    </div>
  )
}

/** Zone card data shown on the map. */
export function useZones() {
  const { st, m, o } = useStore()
  const day = Math.max(0, st.day)
  const L = m.level(day, o)
  const live = m.live()
  const ahead = (z: Zone) =>
    live.filter((x) => zoneOf(x) === z && effD(x, o) >= day && effD(x, o) <= H)
  const c =
    st.appMode === "replay" ? m.cashPast(st.day) : m.cashX(day, st.mode, o)
  const cust = ahead("cust"),
    supp = ahead("supp"),
    pay = ahead("pay")[0],
    tax = ahead("tax")[0]
  const custC = cust.filter((x) => m.counts(x)).reduce((a, x) => a + m.A(x), 0)
  const suppT = supp.reduce((a, x) => a + m.A(x), 0)
  const soon = supp.filter((x) => effD(x, o) - day <= 7)
  const sim = st.appMode === "sim"
  return {
    core: {
      value: (
        <span style={{ color: c < m.BUF ? "#ff9d8f" : "#34e0a0" }}>
          {fmt(c)} <small className="text-[11px] font-semibold">EGP</small>
        </span>
      ),
      sub: (
        <span className="flex items-center gap-1">
          <Pill tone={statusTone(L)}>{L.toUpperCase()}</Pill>
          {sim && <Pill tone="violet">SIM</Pill>}
          {st.appMode === "replay" && <Pill tone="blue">REPLAY</Pill>}
        </span>
      ),
      alert: L !== "safe" ? "amber" : undefined,
    },
    cust: {
      value: <span className="text-[#34e0a0]">+{sh(custC)}</span>,
      sub:
        cust.length +
        " active · " +
        cust.filter((x) => x.c !== "committed").length +
        " unconfirmed",
      alert: cust.some((x) => x.c === "committed") ? "green" : undefined,
    },
    supp: {
      value: <span className="text-[#ff7a85]">−{sh(suppT)}</span>,
      sub: supp.length + " due · " + soon.length + " within 7 days",
      alert: soon.length ? "red" : undefined,
    },
    pay: {
      value: (
        <span className="text-[#7fe6ff]">
          {pay ? "−" + sh(m.A(pay)) : "Paid"}
        </span>
      ),
      sub: pay
        ? "Next: " + Math.max(0, effD(pay, o) - day) + " days · " + lab(pay.c)
        : "No payroll in 30 days",
    },
    tax: st.fog
      ? {
          value: <span className="text-mu">Not mapped</span>,
          sub: "Add taxes to see them",
          fog: true,
        }
      : {
          value: (
            <span className="text-am">
              {tax ? "−" + sh(m.A(tax)) : "Clear"}
            </span>
          ),
          sub: tax
            ? "Next: " + Math.max(0, effD(tax, o) - day) + " days"
            : "No tax due in 30 days",
        },
    fin: st.fog
      ? {
          value: <span className="text-mu">Not mapped</span>,
          sub: "Loans unknown",
          fog: true,
        }
      : {
          value: <span className="text-[#b9a4ff]">None</span>,
          sub: "No loans recorded",
        },
    sales: { value: "≈ " + fmt(m.SALES) + "/day", sub: "" },
  } as Record<string, ZoneInfo>
}
