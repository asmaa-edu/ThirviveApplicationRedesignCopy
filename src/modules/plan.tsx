import { useMemo, useState } from "react"
import { LineChart, Legend } from "../components/charts"
import {
  Btn,
  ConfPill,
  H4,
  KV,
  Kpi,
  Note,
  PanelHead,
  Pill,
  Section,
  Tile,
  Workspace,
} from "../components/ui"
import {
  H,
  RC,
  SEASON_SAMPLE,
  dt,
  fmt,
  mon,
  sh,
  type SimOpts,
} from "../lib/model"
import { useStore } from "../lib/store"

const series = (n: number, f: (d: number) => number) =>
  Array.from({ length: n }, (_, d) => f(d))

// ---------------- Cash Now · 13-week command center ----------------
export function CashNow() {
  const { st, m, o, A } = useStore()
  const N = 91
  const sim = st.appMode === "sim"
  const safe = useMemo(() => series(N, (d) => m.cashX(d, "safe", {})), [m])
  const exp = useMemo(() => series(N, (d) => m.cashX(d, "exp", {})), [m])
  const simP = useMemo(
    () => (sim ? series(N, (d) => m.cashX(d, st.mode, o)) : null),
    [m, o, sim, st.mode],
  )
  const [wk, setWk] = useState<number>(0)
  const s13 = m.statsX("safe", {}, N - 1),
    e13 = m.statsX("exp", {}, N - 1)
  const dips: { i: number label: string color: string }[] = []
  safe.forEach((v, d) => {
    if (d && v < m.BUF && safe[d - 1] >= m.BUF)
      dips.push({ i: d, label: "Below buffer " + dt(d), color: "#ff8a3d" })
    if (d && v < 0 && safe[d - 1] >= 0)
      dips.push({ i: d, label: "Cash out " + dt(d), color: "#ff5a5f" })
  })
  const weeks = Array.from({ length: 13 }, (_, w) => {
    const a = w * 7,
      b = Math.min(N - 1, a + 6)
    const ev = m.events(a, b, sim ? o : {})
    const sd = a === 0 ? b - a : b - a + 1 // no sales accrue on day 0 (Prototype 7 cash())
    const inn =
      ev
        .filter((e) => e.x.t === "in" && e.counted)
        .reduce((s, e) => s + e.amt, 0) +
      m.SALES * (sim ? (o.sales ?? 1) : 1) * sd
    const out = ev.filter((e) => e.x.t === "out").reduce((s, e) => s + e.amt, 0)
    const mn = Math.min(...safe.slice(a, b + 1))
    return {
      w,
      a,
      b,
      sd,
      ev,
      inn,
      out,
      mn,
      close: safe[b],
      closeE: exp[b],
      open: a ? safe[a - 1] : m.OPEN,
    }
  })
  const W = weeks[wk]
  const kpiSafe = m.statsX(st.mode, sim ? o : {})
  return (
    <Workspace
      panelTitle={"Week " + (wk + 1) + " drivers"}
      kpis={
        <>
          <Kpi
            icon="vault"
            tone="#0d6a50"
            label="Cash today"
            value={fmt(m.cash(0)) + " EGP"}
            sub={"Buffer " + fmt(m.BUF)}
          />
          <Kpi
            icon="check"
            tone="#1a4fb8"
            label="Safe to spend"
            value={fmt(kpiSafe.safe)}
            badge={sim ? <Pill tone="violet">SIM</Pill> : null}
            sub={
              st.mode === "safe"
                ? "Sure money only · 30 days"
                : "Sure + likely · 30 days"
            }
          />
          <Kpi
            icon="alert"
            tone="#8a2a1f"
            label="Projected minimum · 13 wk"
            value={fmt(s13.min)}
            sub={"Safety Path · " + dt(s13.minAt)}
          />
          <Kpi
            icon="clock"
            tone="#b8581a"
            label="First pressure date"
            value={s13.dip < 0 ? "None" : dt(s13.dip)}
            sub={
              s13.neg >= 0
                ? "Cash out " + dt(s13.neg)
                : "Safety Path below buffer"
            }
          />
          <Kpi
            icon="outlook"
            tone="#4a35a8"
            label="Expected Path · wk 13"
            value={fmt(exp[N - 1])}
            sub={"Lowest " + fmt(e13.min)}
          />
        </>
      }
      panel={<WeekPanel W={W} />}
    >
      <div className="grid min-h-full grid-cols-1 gap-2 md:h-full md:min-h-0 md:grid-rows-[minmax(0,1fr)_auto]">
        <Section
          title="13-week cash forecast"
          sub="Safety Path counts sure money only. Expected Path adds likely money in. Click a week to investigate."
          right={
            <Legend
              items={[
                { c: "#22d3ee", l: "Safety Path" },
                { c: "#22e0a0", l: "Expected Path", dash: true },
                ...(simP ? [{ c: "#a78bfa", l: "Simulated", dash: true }] : []),
                { c: "#f5b02e", l: "Buffer", dash: true },
              ]}
            />
          }
          bodyClass="p-2"
        >
          <LineChart
            n={N}
            series={[
              { pts: safe, color: "#22d3ee", width: 2.4, area: true },
              { pts: exp, color: "#22e0a0", dash: "4 4" },
              ...(simP
                ? [{ pts: simP, color: "#a78bfa", dash: "6 3", width: 2.2 }]
                : []),
            ]}
            buffer={m.BUF}
            assumeFrom={H}
            buckets={weeks.map((w) => ({ from: w.a, to: w.b }))}
            selected={wk}
            onSelect={setWk}
            bars={weeks.map((w) => ({
              i: Math.min(N - 1, w.a + 3),
              inn: w.inn,
              out: w.out,
            }))}
            marks={dips.slice(0, 4)}
            xLabel={(i) => (i % 7 === 3 ? "W" + (Math.floor(i / 7) + 1) : null)}
          />
        </Section>
        <div className="card scroll-thin overflow-x-auto">
          <div className="grid min-w-[880px] grid-cols-13">
            {weeks.map((w) => (
              <button
                key={w.w}
                type="button"
                onClick={() => setWk(w.w)}
                className={
                  "border-r border-line2 px-2 py-2 text-left last:border-0 " +
                  (wk === w.w
                    ? "bg-[#11275a] shadow-[inset_0_2px_0_#22d3ee]"
                    : "hover:bg-[#0b1a3d]")
                }
              >
                <div className="flex items-center justify-between text-[10.5px] text-mu">
                  <span>W{w.w + 1}</span>
                  {w.a > H && <span className="text-[#c4b0ff]">proj.</span>}
                </div>
                <div className="text-[10px] text-mu">{dt(w.a)}</div>
                <div
                  className={
                    "mt-0.5 text-[13px] font-semibold " +
                    (w.mn < 0 ? "text-rd" : w.mn < m.BUF ? "text-or" : "")
                  }
                >
                  {sh(w.close)}
                </div>
                <div className="text-[10px]">
                  <span className="text-gr">+{sh(w.inn)}</span>{" "}
                  <span className="text-[#ff8a8f]">−{sh(w.out)}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </Workspace>
  )
}

function WeekPanel({
  W,
}: {
  W: {
    w: number
    a: number
    b: number
    sd: number
    ev: ReturnType<ReturnType<typeof useStore>["m"]["events"]>
    inn: number
    out: number
    mn: number
    close: number
    closeE: number
    open: number
  }
}) {
  const { st, m, A } = useStore()
  const proj = W.b > H
  const rcs = RC.filter((r) => r.d >= W.a && r.d <= W.b)
  const p1 = W.ev.some((e) => e.x.id === "o2" && !e.rec)
  return (
    <div>
      <PanelHead
        icon="now"
        kicker={"Week " + (W.w + 1) + " · " + dt(W.a) + " – " + dt(W.b)}
        title={fmt(W.open) + " → " + fmt(W.close)}
        right={
          <Pill tone={W.mn < 0 ? "red" : W.mn < m.BUF ? "orange" : "green"}>
            {W.mn < 0 ? "Cash out" : W.mn < m.BUF ? "Below buffer" : "Healthy"}
          </Pill>
        }
      />
      {proj && (
        <div className="mb-2 rounded-lg border border-dashed border-vi/70 bg-[#1a1440] px-2.5 py-1.5 text-[11px] text-[#c4b0ff]">
          This week is beyond the 30-day Cash Path. Figures project recurring
          items and daily sales forward (assumption).
        </div>
      )}
      <div className="grid grid-cols-2 gap-1.5">
        <Tile
          label="Lowest (Safety Path)"
          value={fmt(W.mn)}
          tone={W.mn < m.BUF ? "#ff8a3d" : undefined}
        />
        <Tile label="Close (Expected)" value={fmt(W.closeE)} />
      </div>
      <H4>Why cash changes</H4>
      <KV k="Opening (Safety Path)" v={fmt(W.open)} />
      <KV
        k={"+ Daily sales ≈ " + fmt(m.SALES) + " × " + W.sd + " days"}
        v={fmt(m.SALES * W.sd)}
      />
      {W.ev.map((e, i) => (
        <button
          key={i}
          type="button"
          onClick={() => {
            A.nav("world")
            A.select(e.x.id)
          }}
          className="flex w-full items-center gap-2 border-b border-line2 py-1.5 text-left text-[12px] hover:text-cy"
        >
          <span className="min-w-0 flex-1 truncate">
            {e.x.n}
            <small className="block text-[10.5px] text-mu">
              {e.x.r} · {dt(e.d)}
              {e.rec ? " · recurring (assumed)" : ""}
            </small>
          </span>
          <ConfPill c={e.x.c} />
          <b
            className={
              "w-16 text-right " + (e.counted ? "" : "text-mu line-through")
            }
          >
            {(e.x.t === "in" ? "+" : "−") + fmt(e.amt)}
          </b>
        </button>
      ))}
      {!W.ev.length && <Note>No scheduled money in or out this week.</Note>}
      <KV k="= Close (Safety Path)" v={fmt(W.close)} strong />
      <Note>
        Struck-through amounts are likely or uncertain money not counted in the
        Safety Path.
      </Note>
      <H4>Assumptions</H4>
      <Note className="mt-0!">
        Daily sales is an owner estimate ({fmt(m.SALES)}/day).{" "}
        {proj
          ? "Payroll, rent and flour repeat every 30 days; tax every 90 days."
          : "All dated items come from your Cash Path records."}{" "}
        {st.fog ? "Taxes and loans are not mapped yet." : ""}
      </Note>
      <H4>Interventions</H4>
      {rcs.map((r) => (
        <KV
          key={r.id}
          k={r.k + " · " + r.n.split(" · ")[0]}
          v={"+" + fmt(r.a * m.K)}
        />
      ))}
      {p1 && <KV k="Flour payment 7 days later" v="Timing relief" />}
      {!rcs.length && !p1 && (
        <Note className="mt-0!">
          No recovery or timing options land in this week.
        </Note>
      )}
      <div className="mt-2 flex flex-wrap gap-1.5">
        <Btn small primary onClick={() => A.nav("recovery")}>
          Revenue Recovery
        </Btn>
        <Btn small onClick={() => A.nav("protect")}>
          Protection
        </Btn>
        <Btn small onClick={() => A.nav("scen")}>
          Simulate
        </Btn>
      </div>
    </div>
  )
}

// ---------------- Cash Ahead · 12-month planning ----------------
export function CashAhead() {
  const { st, m, o, A } = useStore()
  const [season, setSeason] = useState(false)
  const [sel, setSel] = useState(0)
  const oo: SimOpts = {
    ...(st.appMode === "sim" ? o : {}),
    season: season ? SEASON_SAMPLE : undefined,
  }
  const months = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const a = i * 30,
          b = a + 29
        const ev = m.events(a, b, oo)
        const sales =
          i === 0
            ? m.SALES * (oo.sales ?? 1) * 29
            : m.SALES *
              (oo.sales ?? 1) *
              (season ? SEASON_SAMPLE[i % 12] : 1) *
              30
        const inn = ev
          .filter((e) => e.x.t === "in" && e.counted)
          .reduce((s, e) => s + e.amt, 0)
        const out = ev
          .filter((e) => e.x.t === "out")
          .reduce((s, e) => s + e.amt, 0)
        return {
          i,
          a,
          b,
          ev,
          sales,
          inn,
          out,
          open: a ? m.cashX(a - 1, st.mode, oo) : m.OPEN,
          close: m.cashX(b, st.mode, oo),
          min: Math.min(
            ...Array.from({ length: 30 }, (_, k) =>
              m.cashX(a + k, st.mode, oo),
            ),
          ),
        }
      }),
    [m, season, st.mode, st.appMode, st.sim],
  )
  const line = months.map((x) => x.close)
  const M = months[sel]
  const neg = months.find((x) => x.close < 0)
  const recurring = m.live().filter((x) => x.rec)
  return (
    <Workspace
      panelTitle={mon(sel) + " drivers"}
      kpis={
        <>
          <Kpi
            icon="vault"
            tone="#0d6a50"
            label="Cash today"
            value={fmt(m.cash(0))}
            sub={st.mode === "safe" ? "Sure money only" : "Sure + likely"}
          />
          <Kpi
            icon="ahead"
            tone="#1a4fb8"
            label="Month 12 close"
            value={fmt(line[11])}
            sub={
              season
                ? "With seasonal pattern (assumption)"
                : "Flat sales (assumption)"
            }
          />
          <Kpi
            icon="alert"
            tone="#8a2a1f"
            label="Lowest month-end"
            value={fmt(Math.min(...line))}
            sub={mon(line.indexOf(Math.min(...line)))}
          />
          <Kpi
            icon="clock"
            tone="#b8581a"
            label="Months above buffer"
            value={months.filter((x) => x.min >= m.BUF).length + " / 12"}
            sub={neg ? "Cash out in " + mon(neg.i) : "No month-end below zero"}
          />
          <Kpi
            icon="layers"
            tone="#4a35a8"
            label="Recurring outflow / month"
            value={fmt(
              recurring
                .filter((x) => x.t === "out")
                .reduce((s, x) => s + (m.A(x) * 30) / (x.rec || 30), 0),
            )}
            sub={recurring.length + " recurring items"}
          />
        </>
      }
      panel={
        <div>
          <PanelHead
            icon="ahead"
            kicker={"Month " + (sel + 1) + " · " + dt(M.a) + " – " + dt(M.b)}
            title={fmt(M.open) + " → " + fmt(M.close)}
            right={
              <Pill
                tone={M.min < 0 ? "red" : M.min < m.BUF ? "orange" : "green"}
              >
                {M.min < 0
                  ? "Cash out"
                  : M.min < m.BUF
                    ? "Below buffer"
                    : "Healthy"}
              </Pill>
            }
          />
          {sel > 0 && (
            <div className="mb-2 rounded-lg border border-dashed border-vi/70 bg-[#1a1440] px-2.5 py-1.5 text-[11px] text-[#c4b0ff]">
              Projection. Uses recurring items and estimated sales
              {season ? " with the sample seasonal pattern" : ""}. Not a
              commitment.
            </div>
          )}
          <div className="grid grid-cols-2 gap-1.5">
            <Tile
              label="Money in"
              value={"+" + fmt(M.sales + M.inn)}
              tone="#22e0a0"
              sub={"Sales " + fmt(M.sales)}
            />
            <Tile label="Money out" value={"−" + fmt(M.out)} tone="#ff8a8f" />
            <Tile label="Lowest in month" value={fmt(M.min)} />
            <Tile
              label="Net change"
              value={(M.close - M.open >= 0 ? "+" : "") + fmt(M.close - M.open)}
            />
          </div>
          <H4>Commitments this month</H4>
          {M.ev.map((e, i) => (
            <div
              key={i}
              className="flex items-center gap-2 border-b border-line2 py-1.5 text-[12px] last:border-0"
            >
              <span className="min-w-0 flex-1 truncate">
                {e.x.n}
                <small className="block text-[10.5px] text-mu">
                  {dt(e.d)} · {e.rec ? "recurring (assumed)" : e.x.r}
                </small>
              </span>
              <ConfPill c={e.x.c} />
              <b
                className={
                  "w-16 text-right " + (e.counted ? "" : "text-mu line-through")
                }
              >
                {(e.x.t === "in" ? "+" : "−") + fmt(e.amt)}
              </b>
            </div>
          ))}
          {!M.ev.length && <Note>No dated commitments.</Note>}
          <H4>What drives this month</H4>
          <Note className="mt-0!">
            {M.close < M.open
              ? "Recurring payroll, rent and supplies exceed estimated sales, so cash drifts down."
              : "Estimated sales and scheduled money in exceed money out."}{" "}
            {season
              ? "Seasonal multiplier " + SEASON_SAMPLE[sel] + "× on sales."
              : ""}
          </Note>
          <div className="mt-2 flex gap-1.5">
            <Btn small onClick={() => A.nav("outlook")}>
              Strategic Outlook
            </Btn>
            <Btn small onClick={() => A.nav("scen")}>
              Simulate
            </Btn>
          </div>
        </div>
      }
    >
      <div className="grid min-h-full grid-cols-1 gap-2 md:h-full md:min-h-0 md:grid-rows-[minmax(0,1fr)_auto]">
        <Section
          title="12-month cash-flow projection"
          sub="Month 1 is your dated Cash Path. Months 2–12 are projected from recurring items and estimated sales."
          right={
            <div className="flex items-center gap-3">
              <Legend
                items={[
                  {
                    c: "#22d3ee",
                    l:
                      st.mode === "safe"
                        ? "Month-end · Sure money"
                        : "Month-end · Sure + likely",
                  },
                  { c: "#f5b02e", l: "Buffer", dash: true },
                ]}
              />
              <label className="flex items-center gap-1.5 text-[11.5px] text-sub">
                <input
                  type="checkbox"
                  checked={season}
                  onChange={(e) => setSeason(e.target.checked)}
                />{" "}
                Seasonal pattern (sample assumption)
              </label>
            </div>
          }
          bodyClass="p-2"
        >
          <LineChart
            n={12}
            series={[{ pts: line, color: "#22d3ee", width: 2.6, area: true }]}
            buffer={m.BUF}
            assumeFrom={1}
            buckets={months.map((x) => ({
              from: Math.max(0, x.i - 0.5),
              to: Math.min(11, x.i + 0.5),
            }))}
            selected={sel}
            onSelect={setSel}
            bars={months.map((x) => ({
              i: x.i,
              inn: x.sales + x.inn,
              out: x.out,
            }))}
            xLabel={(i) => mon(i)}
          />
        </Section>
        <div className="card scroll-thin overflow-x-auto">
          <table className="w-full min-w-[860px] text-[11.5px]">
            <thead>
              <tr className="text-left text-mu">
                {[
                  "Month",
                  "Opening",
                  "Sales (est.)",
                  "Money in",
                  "Money out",
                  "Close",
                  "Lowest",
                  "Basis",
                ].map((h) => (
                  <th key={h} className="px-3 py-1.5 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {months.map((x) => (
                <tr
                  key={x.i}
                  onClick={() => setSel(x.i)}
                  className={
                    "cursor-pointer border-t border-line2 " +
                    (sel === x.i ? "bg-[#11275a]" : "hover:bg-[#0b1a3d]")
                  }
                >
                  <td className="px-3 py-1 font-semibold">{mon(x.i)}</td>
                  <td className="px-3">{fmt(x.open)}</td>
                  <td className="px-3 text-gr">+{fmt(x.sales)}</td>
                  <td className="px-3 text-gr">+{fmt(x.inn)}</td>
                  <td className="px-3 text-[#ff8a8f]">−{fmt(x.out)}</td>
                  <td
                    className={
                      "px-3 font-semibold " + (x.close < 0 ? "text-rd" : "")
                    }
                  >
                    {fmt(x.close)}
                  </td>
                  <td className={"px-3 " + (x.min < m.BUF ? "text-or" : "")}>
                    {fmt(x.min)}
                  </td>
                  <td className="px-3">
                    {x.i === 0 ? (
                      <Pill tone="green">Dated records</Pill>
                    ) : (
                      <Pill tone="violet">Projection</Pill>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Workspace>
  )
}

// ---------------- Strategic Outlook · 36 months ----------------
export function StrategicOutlook() {
  const { m } = useStore()
  const [N, setN] = useState(36)
  const [p, setP] = useState({
    growth: 8,
    hires: 1,
    hireCost: 9000,
    hireAt: 6,
    capex: 120000,
    capexAt: 12,
    fund: 150000,
    fundAt: 11,
    term: 24,
  })
  const [sel, setSel] = useState(11)
  const [on, setOn] = useState({
    growth: true,
    hire: true,
    capex: false,
    fund: false,
  })
  const base = useMemo(
    () =>
      Array.from({ length: N }, (_, i) =>
        m.cashX((i + 1) * 30 - 1, "safe", {}),
      ),
    [m, N],
  )
  const delta = (i: number) => {
    let d = 0
    for (let k = 0; k <= i; k++) {
      if (on.growth)
        d += m.SALES * 30 * (Math.pow(1 + p.growth / 100, (k + 1) / 12) - 1)
      if (on.hire && k >= p.hireAt) d -= p.hires * p.hireCost * m.K
      if (on.capex && k === p.capexAt) d -= p.capex * m.K
      if (on.fund && k === p.fundAt) d += p.fund * m.K
      if (on.fund && k > p.fundAt && k <= p.fundAt + p.term)
        d -= ((p.fund * m.K) / p.term) * 1.08
    }
    return d
  }
  const plan = base.map((v, i) => v + delta(i))
  const bNeg = base.findIndex((v) => v < 0),
    pNeg = plan.findIndex((v) => v < 0)
  const sl = (
    k: keyof typeof p,
    l: string,
    min: number,
    max: number,
    step: number,
    f: (v: number) => string,
  ) => (
    <label className="block text-[11.5px] text-mu">
      <span className="flex justify-between">
        <span>{l}</span>
        <b className="text-tx">{f(p[k])}</b>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={p[k]}
        onChange={(e) => setP({ ...p, [k]: +e.target.value })}
        className="w-full"
      />
    </label>
  )
  const tog = (k: keyof typeof on, l: string) => (
    <label className="mt-3 mb-1 flex items-center gap-2 text-[12px] font-semibold">
      <input
        type="checkbox"
        checked={on[k]}
        onChange={(e) => setOn({ ...on, [k]: e.target.checked })}
      />
      {l}
    </label>
  )
  return (
    <Workspace
      panelTitle="Planning assumptions"
      kpis={
        <>
          <Kpi
            icon="outlook"
            tone="#1a4fb8"
            label={"Baseline · month " + N}
            value={fmt(base[N - 1])}
            sub="Projection at current run-rate"
          />
          <Kpi
            icon="spark"
            tone="#4a35a8"
            label={"Plan · month " + N}
            value={fmt(plan[N - 1])}
            badge={<Pill tone="violet">HYPOTHETICAL</Pill>}
            sub={
              (plan[N - 1] - base[N - 1] >= 0 ? "+" : "") +
              fmt(plan[N - 1] - base[N - 1]) +
              " vs baseline"
            }
          />
          <Kpi
            icon="alert"
            tone="#8a2a1f"
            label="Baseline cash-out"
            value={bNeg < 0 ? "Not in horizon" : mon(bNeg)}
            sub="Safety Path, recurring items"
          />
          <Kpi
            icon="clock"
            tone="#b8581a"
            label="Plan cash-out"
            value={pNeg < 0 ? "Not in horizon" : mon(pNeg)}
            sub="If plan assumptions hold"
          />
        </>
      }
      panel={
        <div>
          <PanelHead
            icon="spark"
            tone="#4a35a8"
            kicker="Hypothetical plan"
            title="Planning levers"
          />
          <Note className="mt-0!">
            These levers never change your Cash Path. They create a hypothetical
            plan line for comparison only.
          </Note>
          {tog("growth", "Sales growth")}
          {on.growth &&
            sl("growth", "Annual growth", -20, 40, 1, (v) => v + "%")}
          {tog("hire", "Hiring")}
          {on.hire && (
            <>
              {sl("hires", "New hires", 0, 6, 1, (v) => String(v))}
              {sl("hireCost", "Monthly cost each", 4000, 20000, 500, (v) =>
                fmt(v),
              )}
              {sl("hireAt", "Start month", 0, 35, 1, (v) => mon(v))}
            </>
          )}
          {tog("capex", "Expansion / capital expenditure")}
          {on.capex && (
            <>
              {sl("capex", "Amount", 20000, 400000, 10000, (v) => fmt(v))}
              {sl("capexAt", "Month", 0, 35, 1, (v) => mon(v))}
            </>
          )}
          {tog("fund", "Funding")}
          {on.fund && (
            <>
              {sl("fund", "Facility amount", 20000, 400000, 10000, (v) =>
                fmt(v),
              )}
              {sl("fundAt", "Drawn in", 0, 35, 1, (v) => mon(v))}
              {sl("term", "Repayment months", 6, 36, 1, (v) => v + " mo")}
              <Note>
                Repayment assumes 8% total financing cost. No lender is
                connected.
              </Note>
            </>
          )}
          <H4>{mon(sel)}</H4>
          <KV k="Baseline projection" v={fmt(base[sel])} />
          <KV
            k="Plan (hypothetical)"
            v={fmt(plan[sel])}
            tone="#c4b0ff"
            strong
          />
          <KV
            k="Difference"
            v={
              (plan[sel] - base[sel] >= 0 ? "+" : "") +
              fmt(plan[sel] - base[sel])
            }
          />
        </div>
      }
    >
      <div className="grid min-h-full grid-cols-1 gap-2 md:h-full md:min-h-0 md:grid-rows-[minmax(0,1fr)_auto]">
        <Section
          title="Strategic cash outlook"
          sub="Baseline = projection from your current Cash Path and recurring items. Plan = hypothetical scenario from the levers."
          right={
            <div className="flex items-center gap-3">
              <Legend
                items={[
                  { c: "#22d3ee", l: "Baseline projection" },
                  { c: "#a78bfa", l: "Hypothetical plan", dash: true },
                  { c: "#f5b02e", l: "Buffer", dash: true },
                ]}
              />
              <select
                value={N}
                onChange={(e) => {
                  setN(+e.target.value)
                  setSel(Math.min(sel, +e.target.value - 1))
                }}
                className="h-7 rounded-md border border-line bg-[#07132e] px-2 text-[11.5px]"
                aria-label="Horizon"
              >
                <option value={24}>24 months</option>
                <option value={36}>36 months</option>
              </select>
            </div>
          }
          bodyClass="p-2"
        >
          <LineChart
            n={N}
            series={[
              { pts: base, color: "#22d3ee", width: 2.4, area: true },
              { pts: plan, color: "#a78bfa", dash: "6 4", width: 2.4 },
            ]}
            buffer={m.BUF}
            assumeFrom={1}
            buckets={base.map((_, i) => ({
              from: Math.max(0, i - 0.5),
              to: Math.min(N - 1, i + 0.5),
            }))}
            selected={sel}
            onSelect={setSel}
            xLabel={(i) => (i % 3 === 0 ? mon(i) : null)}
          />
        </Section>
        <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
          {[
            {
              t: "Projection",
              d: "Built from dated records (month 1) and recurring payroll, rent, supplies and tax. Uncertain money is never counted.",
              c: "#22d3ee",
            },
            {
              t: "Hypothetical plan",
              d: "Growth, hiring, capex and funding are your assumptions. They are not facts, forecasts or commitments.",
              c: "#a78bfa",
            },
            {
              t: "What to watch",
              d:
                bNeg >= 0
                  ? "At current run-rate, recurring costs exceed estimated sales; cash runs out in " +
                    mon(bNeg) +
                    "."
                  : "Baseline stays above zero through the horizon.",
              c: "#f5b02e",
            },
          ].map((x) => (
            <div key={x.t} className="card px-3 py-2.5">
              <div className="flex items-center gap-2 text-[12.5px] font-semibold">
                <i
                  className="size-2 rounded-full"
                  style={{ background: x.c }}
                />
                {x.t}
              </div>
              <p className="m-0 mt-1 text-[11.5px] text-mu">{x.d}</p>
            </div>
          ))}
        </div>
      </div>
    </Workspace>
  )
}
