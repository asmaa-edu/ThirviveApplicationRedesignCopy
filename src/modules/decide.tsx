import { useMemo, useState } from "react"
import { LineChart, Legend } from "../components/charts"
import Icon from "../components/Icon"
import {
  Btn,
  ConfPill,
  Empty,
  H4,
  KV,
  Kpi,
  Note,
  PanelHead,
  Pill,
  RowBtn,
  Section,
  Tile,
  Workspace,
} from "../components/ui"
import { H, RC, SC, dt, fmt, type SimOpts } from "../lib/model"
import { planOpts, simOpts, useStore } from "../lib/store"

const dp = (v: number) => (v >= 0 ? dt(v) : "none")
const merge = (a: SimOpts, b: SimOpts): SimOpts => ({
  ...a,
  add: [...(a.add || []), ...(b.add || [])],
  sh: {
    ...(b.sh || {}),
    ...Object.fromEntries(
      Object.entries(a.sh || {}).map(([k, v]) => [
        k,
        v + ((b.sh || {})[k] || 0),
      ]),
    ),
  },
})

// ---------------- Scenarios ----------------
export function Scenarios() {
  const { st, m, A } = useStore()
  const [withPlan, setWithPlan] = useState(false)
  const [N, setN] = useState(H + 1)
  const [cmp, setCmp] = useState<number[]>([])
  const so = simOpts(st)
  const oo = withPlan ? merge(so, planOpts(st, m)) : so
  const b = m.statsX("safe", {}),
    r = m.statsX("safe", oo)
  const ca = useMemo(
    () => Array.from({ length: N }, (_, d) => m.cashX(d, "safe", {})),
    [m, N],
  )
  const cb = useMemo(
    () => Array.from({ length: N }, (_, d) => m.cashX(d, "safe", oo)),
    [m, N, st.sim, withPlan, st.PL],
  )
  const below = (arr: number[]) =>
    arr.slice(0, H + 1).filter((v) => v < m.BUF).length
  const s = st.sim
  const risks: string[] = []
  if (r.neg >= 0) risks.push("Cash runs out on " + dt(r.neg))
  if (r.dip >= 0 && (b.dip < 0 || r.dip < b.dip))
    risks.push(
      "Buffer breached " +
        (b.dip < 0 ? "for the first time" : b.dip - r.dip + " days earlier") +
        " on " +
        dt(r.dip),
    )
  if (below(cb) > below(ca))
    risks.push(below(cb) - below(ca) + " more days below buffer")
  const payroll = m.live().find((x) => x.id === "o1")
  if (payroll && m.cashX(payroll.d, "safe", oo) < 0)
    risks.push("Payroll on " + dt(payroll.d) + " not covered")
  const runs = st.runs.filter((x) => x.o)
  return (
    <Workspace
      panelTitle="Assumptions"
      kpis={
        <>
          <Kpi
            icon="check"
            tone="#1a4fb8"
            label="Safe to spend"
            badge={<Pill tone="violet">SCENARIO</Pill>}
            value={fmt(r.safe)}
            sub={"Baseline " + fmt(b.safe)}
          />
          <Kpi
            icon="alert"
            tone="#8a2a1f"
            label="Projected minimum cash"
            value={fmt(r.min)}
            sub={"Baseline " + fmt(b.min) + " · " + dt(r.minAt)}
          />
          <Kpi
            icon="clock"
            tone="#b8581a"
            label="First buffer breach"
            value={dp(r.dip)}
            sub={"Baseline " + dp(b.dip)}
          />
          <Kpi
            icon="health"
            tone="#4a35a8"
            label="Days below buffer · 30d"
            value={below(cb)}
            sub={"Baseline " + below(ca)}
          />
        </>
      }
      panel={
        <div>
          <PanelHead
            icon="scen"
            tone="#4a35a8"
            kicker="Working scenario"
            title={s.preset ? SC[s.preset].n : "Custom what-if"}
          />
          <Note className="mt-0!">
            Private what-ifs. Your real Cash Path never changes.
          </Note>
          <H4>Presets</H4>
          <div className="flex flex-wrap gap-1.5">
            {Object.keys(SC).map((k) => (
              <Btn
                key={k}
                small
                active={s.preset === k}
                onClick={() => A.preset(k)}
              >
                {SC[k].n}
              </Btn>
            ))}
            <Btn small onClick={A.resetSim}>
              Baseline
            </Btn>
          </div>
          {s.preset && (
            <Note>
              <b className="text-sub">Why it differs:</b> {SC[s.preset].w}
            </Note>
          )}
          <H4>Adjust assumptions</H4>
          <label className="block text-[11.5px] text-mu">
            Customers pay late{" "}
            <b className="float-right text-tx">+{s.late} days</b>
            <input
              type="range"
              min={0}
              max={30}
              value={s.late}
              onChange={(e) => A.setSim({ late: +e.target.value })}
              className="w-full"
            />
          </label>
          <label className="block text-[11.5px] text-mu">
            Costs change{" "}
            <b className="float-right text-tx">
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
          <label className="block text-[11.5px] text-mu">
            Daily sales change{" "}
            <b className="float-right text-tx">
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
          <H4>Move individual dates</H4>
          {m.live().map((x) => (
            <div
              key={x.id}
              className="flex items-center gap-2 border-b border-line2 py-1 text-[11.5px] last:border-0"
            >
              <span className="min-w-0 flex-1 truncate">
                {x.n}
                <small className="block text-mu">
                  {dt(x.d)}
                  {s.sh[x.id]
                    ? " → " +
                      (x.d + s.sh[x.id] > H ? "30+ days" : dt(x.d + s.sh[x.id]))
                    : ""}
                </small>
              </span>
              <button
                type="button"
                aria-label={"Earlier " + x.n}
                onClick={() => A.shiftItem(x.id, -3)}
                className="grid size-6 place-items-center rounded-md border border-line hover:bg-raise"
              >
                <Icon n="minus" s={12} />
              </button>
              <span className="w-8 text-center">
                {s.sh[x.id]
                  ? (s.sh[x.id] > 0 ? "+" : "") + s.sh[x.id] + "d"
                  : "0"}
              </span>
              <button
                type="button"
                aria-label={"Later " + x.n}
                onClick={() => A.shiftItem(x.id, 3)}
                className="grid size-6 place-items-center rounded-md border border-line hover:bg-raise"
              >
                <Icon n="plus" s={12} />
              </button>
            </div>
          ))}
          <label className="mt-3 flex items-center gap-2 text-[12px]">
            <input
              type="checkbox"
              checked={withPlan}
              onChange={(e) => setWithPlan(e.target.checked)}
            />
            Include my selected recovery plan (
            {Object.keys(st.PL).filter((k) => st.PL[k]).length} items)
          </label>
          <div className="mt-3 flex gap-1.5">
            <Btn
              primary
              small
              onClick={() =>
                A.saveRun(s.preset ? SC[s.preset].n : "Custom what-if", oo)
              }
            >
              Save decision run
            </Btn>
            <Btn
              small
              onClick={() => {
                A.appMode("sim")
                A.nav("world")
              }}
            >
              View in Cash World
            </Btn>
          </div>
          <Note>
            Adopting a scenario as your plan happens through Revenue Recovery
            and Actions, never automatically.
          </Note>
        </div>
      }
    >
      <div className="grid min-h-full grid-cols-1 gap-2 md:h-full md:min-h-0 md:grid-rows-[minmax(0,1fr)_auto]">
        <Section
          title="Compare futures"
          sub="Sure money only. Baseline is your real Cash Path; the scenario applies your assumptions."
          right={
            <div className="flex items-center gap-3">
              <Legend
                items={[
                  { c: "#22d3ee", l: "Baseline" },
                  { c: "#a78bfa", l: "Scenario", dash: true },
                  { c: "#f5b02e", l: "Buffer", dash: true },
                ]}
              />
              <select
                value={N}
                onChange={(e) => setN(+e.target.value)}
                aria-label="Horizon"
                className="h-7 rounded-md border border-line bg-[#07132e] px-2 text-[11.5px]"
              >
                <option value={H + 1}>30 days</option>
                <option value={91}>13 weeks</option>
              </select>
            </div>
          }
          bodyClass="p-2"
        >
          <LineChart
            n={N}
            series={[
              { pts: ca, color: "#22d3ee", width: 2.4, area: true },
              { pts: cb, color: "#a78bfa", dash: "6 3", width: 2.4 },
            ]}
            buffer={m.BUF}
            assumeFrom={N > H + 1 ? H : undefined}
            xLabel={(i) => (i % (N > 40 ? 14 : 5) === 0 ? dt(i) : null)}
            marks={
              r.dip >= 0
                ? [
                    {
                      i: r.dip,
                      label: "Scenario breach " + dt(r.dip),
                      color: "#ff8a3d",
                    },
                  ]
                : []
            }
          />
        </Section>
        <div className="grid grid-cols-1 gap-2 lg:grid-cols-[1.1fr_1fr]">
          <Section title="Financial risks" sub="What this future would mean">
            <div className="p-3">
              {risks.length ? (
                risks.map((x) => (
                  <div
                    key={x}
                    className="flex items-center gap-2 py-1 text-[12px]"
                  >
                    <Icon n="alert" s={14} className="text-or" />
                    {x}
                  </div>
                ))
              ) : (
                <div className="flex items-center gap-2 text-[12px] text-gr">
                  <Icon n="check" s={14} />
                  No additional risk versus baseline in 30 days.
                </div>
              )}
            </div>
          </Section>
          <Section
            title="Saved decision runs"
            sub="Select runs to compare"
            bodyClass="max-h-[150px] overflow-auto scroll-thin"
          >
            {runs.length ? (
              runs
                .slice()
                .reverse()
                .map((x) => (
                  <RowBtn
                    key={x.id}
                    active={cmp.includes(x.id)}
                    onClick={() =>
                      setCmp(
                        cmp.includes(x.id)
                          ? cmp.filter((q) => q !== x.id)
                          : [...cmp, x.id],
                      )
                    }
                  >
                    <b className="w-10">#{x.id}</b>
                    <span className="min-w-0 flex-1 truncate">{x.note}</span>
                    <span className="hidden text-[11px] text-sub sm:block">
                      min {fmt(x.res.min)} ·{" "}
                      {x.res.dip < 0 ? "no breach" : "breach " + dt(x.res.dip)}
                    </span>
                  </RowBtn>
                ))
            ) : (
              <div className="p-3">
                <Empty>Save a decision run to compare alternatives.</Empty>
              </div>
            )}
          </Section>
        </div>
      </div>
    </Workspace>
  )
}

// ---------------- Revenue Recovery ----------------
export function Recovery() {
  const { st, m, A } = useStore()
  const [sel, setSel] = useState<string>("r1")
  const ok = (r: typeof RC[number]) => !("rv" in r) || st.rv3
  const tot = RC.filter(ok).reduce((a, r) => a + r.a * m.K, 0),
    rvw = RC.filter((r) => !ok(r)).reduce((a, r) => a + r.a * m.K, 0)
  const n = Object.keys(st.PL).filter((k) => st.PL[k]).length
  const o = planOpts(st, m),
    b = m.statsX("safe", {}),
    a = m.statsX("safe", o)
  const R = RC.find((r) => r.id === sel) || RC[0]
  const one = m.statsX("safe", { add: [{ d: R.d, a: R.a * m.K }] })
  const feas = {
    Collect: ["High", "Invoice issued and overdue; chase with a reminder."],
    Deposit: ["Medium", "Booking signed; deposit must be requested first."],
    Bill: ["Needs review", "Delivery must be confirmed before billing."],
  } as const
  const ca = Array.from({ length: H + 1 }, (_, d) => m.cashX(d, "safe", {})),
    cb = Array.from({ length: H + 1 }, (_, d) => m.cashX(d, "safe", o))
  const overdue = m.live().filter((x) => x.t === "in" && x.c !== "committed")
  return (
    <Workspace
      panelTitle="Opportunity"
      kpis={
        <>
          <Kpi
            icon="recovery"
            tone="#0d6a50"
            label="Recoverable now"
            value={fmt(tot)}
            sub={RC.filter(ok).length + " opportunities"}
          />
          <Kpi
            icon="alert"
            tone="#7a5a10"
            label="Needs review"
            value={fmt(rvw)}
            sub="Not counted yet"
          />
          <Kpi
            icon="check"
            tone="#1a4fb8"
            label="Selected plan"
            value={n + " item" + (n === 1 ? "" : "s")}
            sub={
              "Safe to spend " + fmt(b.safe) + (n ? " → " + fmt(a.safe) : "")
            }
          />
          <Kpi
            icon="clock"
            tone="#b8581a"
            label="Dips below buffer"
            value={dp(b.dip) + (n ? " → " + dp(a.dip) : "")}
            sub="Conditional on outcomes"
          />
        </>
      }
      panel={
        <div>
          <PanelHead
            icon="recovery"
            tone="#f7b84b"
            kicker={R.k + " · " + (ok(R) ? "recoverable" : "needs review")}
            title={R.n}
          />
          <KV k="Amount" v={fmt(R.a * m.K) + " EGP"} strong />
          <KV k="Expected timing" v={"By " + dt(R.d)} />
          <KV
            k="Feasibility"
            v={
              <Pill
                tone={
                  feas[R.k][0] === "High"
                    ? "green"
                    : feas[R.k][0] === "Medium"
                      ? "yellow"
                      : "ghost"
                }
              >
                {feas[R.k][0]}
              </Pill>
            }
          />
          <Note>{feas[R.k][1]}</Note>
          <H4>Evidence</H4>
          <Note className="mt-0!">{R.ev}</Note>
          <H4>Conditional cash impact</H4>
          <div className="grid grid-cols-2 gap-1.5">
            <Tile
              label="Safe to spend"
              value={fmt(b.safe) + " → " + fmt(one.safe)}
            />
            <Tile
              label="Buffer breach"
              value={dp(b.dip) + " → " + dp(one.dip)}
            />
          </div>
          <Note>
            Only if the customer pays by {dt(R.d)}. Nothing counts until an
            outcome is verified.
          </Note>
          <div className="mt-2">
            {ok(R) ? (
              <Btn
                small
                primary={!st.PL[R.id]}
                active={!!st.PL[R.id]}
                onClick={() => A.planTog(R.id)}
              >
                {st.PL[R.id] ? "Included in plan" : "Include in my plan"}
              </Btn>
            ) : (
              <Btn small onClick={() => A.planTog("rv3")}>
                Confirm it was delivered
              </Btn>
            )}
          </div>
        </div>
      }
    >
      <div className="grid min-h-full grid-cols-1 gap-2 md:h-full md:min-h-0 md:grid-rows-[auto_minmax(0,1fr)] xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] xl:grid-rows-1">
        <div className="flex min-h-0 flex-col gap-2">
          <Section
            title="Where is my money?"
            sub="Overdue receivables, uncollected deposits and earned-but-unbilled work"
            bodyClass="overflow-auto scroll-thin"
          >
            {RC.map((r) => (
              <RowBtn
                key={r.id}
                active={sel === r.id}
                onClick={() => setSel(r.id)}
              >
                <Pill
                  tone={
                    r.k === "Collect"
                      ? "red"
                      : r.k === "Deposit"
                        ? "blue"
                        : "yellow"
                  }
                  className="w-16 justify-center"
                >
                  {r.k}
                </Pill>
                <span className="min-w-0 flex-1">
                  <b className="block truncate font-semibold">{r.n}</b>
                  <small className="text-mu">{r.s}</small>
                </span>
                <span className="hidden text-[11px] text-mu sm:block">
                  by {dt(r.d)}
                </span>
                <b className="w-16 text-right">{fmt(r.a * m.K)}</b>
                <span className="hidden sm:block">
                  {ok(r) ? (
                    st.PL[r.id] ? (
                      <Pill tone="green">Included</Pill>
                    ) : (
                      <Pill tone="grey">Not in plan</Pill>
                    )
                  ) : (
                    <Pill tone="ghost">Needs review</Pill>
                  )}
                </span>
              </RowBtn>
            ))}
          </Section>
          <Section
            title="Unconfirmed money in"
            sub="Already in your Cash Path but not counted as sure money"
            bodyClass="overflow-auto scroll-thin"
          >
            {overdue.map((x) => (
              <RowBtn
                key={x.id}
                onClick={() => {
                  A.nav("world")
                  A.select(x.id)
                }}
              >
                <span className="min-w-0 flex-1">
                  <b className="block truncate font-semibold">{x.n}</b>
                  <small className="text-mu">
                    {x.r} · {dt(x.d)}
                  </small>
                </span>
                <ConfPill c={x.c} />
                <b className="w-16 text-right">{fmt(m.A(x))}</b>
              </RowBtn>
            ))}
            {!overdue.length && (
              <div className="p-3">
                <Empty>Every expected payment is confirmed.</Empty>
              </div>
            )}
          </Section>
        </div>
        <Section
          title={"Your selected plan · " + n + " item" + (n === 1 ? "" : "s")}
          sub="Conditional preview: your Cash Path does not change"
          bodyClass="flex flex-col p-3"
        >
          <div className="min-h-[140px] flex-1">
            <LineChart
              n={H + 1}
              series={[
                { pts: ca, color: "#22d3ee", width: 2.2 },
                { pts: cb, color: "#22e0a0", dash: "5 3", width: 2.2 },
              ]}
              buffer={m.BUF}
              xLabel={(i) => (i % 10 === 0 ? dt(i) : null)}
            />
          </div>
          <Legend
            items={[
              { c: "#22d3ee", l: "Baseline (Sure money)" },
              { c: "#22e0a0", l: "If plan succeeds", dash: true },
            ]}
          />
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            <Tile
              label="Safe to spend"
              value={fmt(b.safe) + (n ? " → " + fmt(a.safe) : "")}
            />
            <Tile
              label="Dips below buffer"
              value={dp(b.dip) + (n ? " → " + dp(a.dip) : "")}
            />
          </div>
          {st.PL.p1 && (
            <Note>Includes Protection: flour payment 7 days later.</Note>
          )}
          <Note>
            Suggestions count for nothing until you include them, and included
            items count for nothing until an outcome is verified.
          </Note>
          <div className="flex items-center gap-2">
            <Btn primary disabled={!n} onClick={A.handoff}>
              Ready for action
            </Btn>
            {st.msg3 && (
              <Btn small onClick={() => A.nav("actions")}>
                Open Actions
              </Btn>
            )}
          </div>
          {st.msg3 && <Note>{st.msg3}</Note>}
        </Section>
      </div>
    </Workspace>
  )
}

// ---------------- Protection ----------------
export function Protection() {
  const { st, m, A } = useStore()
  const outs = m
    .live()
    .filter((x) => x.t === "out")
    .sort((a, b) => a.d - b.d)
  const [sel, setSel] = useState<string>("o2")
  const E: Record<string, {
    ok: boolean
    why: string
    relief?: string
    cost?: string
    ops?: string
    risk?: string
  }> = {
    o1: {
      ok: false,
      why: "Payroll is a legal and moral obligation to your team. Delaying it is not offered as an option.",
    },
    o3: {
      ok: false,
      why: "Rent is contractual. Payroll and rent have no simple relief.",
    },
    o4: {
      ok: false,
      why: "Statutory tax payment. Late payment risks penalties.",
    },
    o2: {
      ok: true,
      why: "Supplier timing option on record.",
      relief: "Payment moves 7 days later",
      cost: "No fee recorded",
      ops: "Flour deliveries continue; supplier must agree.",
      risk: "Medium relationship risk if used repeatedly.",
    },
  }
  const cur = outs.find((x) => x.id === sel) || outs[0]
  const e = cur
    ? E[cur.id] || {
        ok: false,
        why: "No timing option on record for this payment.",
      }
    : null
  const b = m.statsX("safe", {}),
    w = m.statsX("safe", { sh: { o2: 7 } })
  return (
    <Workspace
      panelTitle="Obligation"
      kpis={
        <>
          <Kpi
            icon="protect"
            tone="#1a4fb8"
            label="Safety buffer"
            value={fmt(m.BUF)}
            sub="Owner-set liquidity floor"
          />
          <Kpi
            icon="alert"
            tone="#8a2a1f"
            label="Lowest sure cash · 30d"
            value={fmt(b.min)}
            sub={dt(b.minAt) + (b.min < m.BUF ? " · below buffer" : "")}
          />
          <Kpi
            icon="clock"
            tone="#b8581a"
            label="Eligible timing relief"
            value={
              outs.filter((x) => E[x.id]?.ok).length + " of " + outs.length
            }
            sub="Obligations with a real option"
          />
          <Kpi
            icon="check"
            tone="#0d6a50"
            label="Policy"
            value="Owner approves"
            sub="Every action, every time"
          />
        </>
      }
      panel={
        cur &&
        e && (
          <div>
            <PanelHead
              icon="out"
              tone="#b8581a"
              kicker={"Money out · " + cur.r}
              title={cur.n}
              right={
                <Pill tone={e.ok ? "green" : "grey"}>
                  {e.ok ? "Eligible" : "Not eligible"}
                </Pill>
              }
            />
            <KV k="Amount" v={"−" + fmt(m.A(cur)) + " EGP"} strong />
            <KV k="Due" v={dt(cur.d)} />
            <KV k="Reliability" v={<ConfPill c={cur.c} />} />
            <H4>Eligibility</H4>
            <Note className="mt-0!">{e.why}</Note>
            {e.ok && (
              <>
                <KV k="Timing relief" v={e.relief} />
                <KV k="Cost" v={e.cost} />
                <KV k="Operations" v={e.ops} />
                <KV k="Risk" v={e.risk} />
                <H4>Effect if agreed</H4>
                <div className="grid grid-cols-2 gap-1.5">
                  <Tile
                    label="Safe to spend"
                    value={fmt(b.safe) + " → " + fmt(w.safe)}
                  />
                  <Tile
                    label="Buffer breach"
                    value={dp(b.dip) + " → " + dp(w.dip)}
                  />
                </div>
                <Note>
                  Timing relief does not reduce what you owe; it only moves when
                  it leaves.
                </Note>
                <div className="mt-2 flex gap-1.5">
                  <Btn
                    small
                    primary={!st.PL.p1}
                    active={!!st.PL.p1}
                    onClick={() => A.planTog("p1")}
                  >
                    {st.PL.p1 ? "Included in plan" : "Include in my plan"}
                  </Btn>
                  <Btn small onClick={() => A.nav("recovery")}>
                    Review plan
                  </Btn>
                </div>
              </>
            )}
          </div>
        )
      }
    >
      <div className="grid min-h-full grid-cols-1 gap-2 md:h-full md:min-h-0 md:grid-rows-[minmax(0,1fr)_auto]">
        <Section
          title="Outgoing obligations"
          sub="Not every obligation is optional. Only payments with a real, recorded option are eligible."
          bodyClass="overflow-auto scroll-thin"
        >
          {outs.map((x) => {
            const el = E[x.id]?.ok
            return (
              <RowBtn
                key={x.id}
                active={cur?.id === x.id}
                onClick={() => setSel(x.id)}
              >
                <span className="hidden w-14 text-[11px] text-mu sm:block">
                  {dt(x.d)}
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block truncate font-semibold">{x.n}</b>
                  <small className="text-mu">
                    {x.r} · {E[x.id]?.why || "No timing option on record."}
                  </small>
                </span>
                <ConfPill c={x.c} />
                <b className="w-16 text-right text-[#ff8a8f]">−{fmt(m.A(x))}</b>
                <Pill
                  tone={el ? "green" : "grey"}
                  className="w-20 justify-center"
                >
                  {el ? "Eligible" : "Protected"}
                </Pill>
              </RowBtn>
            )
          })}
        </Section>
        <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
          {[
            {
              t: "Resilience interventions",
              d: "Collect overdue money and bill delivered work before moving any payment. See Revenue Recovery.",
              a: () => A.nav("recovery"),
              l: "Open Recovery",
            },
            {
              t: "Buffer policy",
              d:
                "Your safety buffer is " +
                fmt(m.BUF) +
                ". Change it in Connections → Manual entry. Changes are audited.",
              a: () => A.nav("conn"),
              l: "Manual entry",
            },
            {
              t: "Execution guardrails",
              d: "Thirvive never sends anything. Each intervention becomes an action you approve, execute and verify.",
              a: () => A.nav("actions"),
              l: "Open Actions",
            },
          ].map((c) => (
            <div key={c.t} className="card flex flex-col px-3 py-2.5">
              <b className="text-[12.5px] font-semibold">{c.t}</b>
              <p className="m-0 mt-1 flex-1 text-[11.5px] text-mu">{c.d}</p>
              <div className="mt-2">
                <Btn small onClick={c.a}>
                  {c.l}
                </Btn>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Workspace>
  )
}
