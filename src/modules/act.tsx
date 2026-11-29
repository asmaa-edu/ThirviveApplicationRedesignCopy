import { useState } from "react"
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
import { H, dt, fmt, makeModel, type Task, type TaskStatus } from "../lib/model"
import { useStore } from "../lib/store"

const STAGES: TaskStatus[] = [
  "Prepared",
  "Awaiting approval",
  "Approved",
  "Executing",
  "Executed",
  "Verified",
]
const NEXT: Partial<Record<TaskStatus, string>> = {
  Prepared: "Send for approval",
  "Awaiting approval": "Approve",
  Approved: "Execute",
}
export const taskTone = (s: TaskStatus) =>
  s === "Verified"
    ? "green"
    : s === "Failed"
      ? "red"
      : s === "Cancelled"
        ? "grey"
        : s === "Executing"
          ? "yellow"
          : s === "Executed"
            ? "violet"
            : s === "Approved"
              ? "cyan"
              : "blue"

// ---------------- Actions ----------------
export function Actions() {
  const { st, m, A } = useStore()
  const [sel, setSel] = useState<string | null>(null)
  const cols: { k: string l: string s: TaskStatus[] }[] = [
    { k: "prep", l: "Prepared", s: ["Prepared"] },
    { k: "appr", l: "Awaiting approval", s: ["Awaiting approval"] },
    { k: "ok", l: "Approved", s: ["Approved"] },
    {
      k: "exe",
      l: "Executed · awaiting outcome",
      s: ["Executing", "Executed"],
    },
    { k: "done", l: "Closed", s: ["Verified", "Failed", "Cancelled"] },
  ]
  const T =
    st.tasks.find((t) => t.id === sel) ||
    st.tasks.find((t) => !["Verified", "Failed", "Cancelled"].includes(t.s)) ||
    st.tasks[0]
  const preview = (t: Task) => {
    const c = structuredClone(st)
    if (t.add) c.items.push({ ...t.add })
    else {
      const it = c.items.find((i) => i.id === t.item)
      if (it) it.d = Math.max(0, Math.min(H, it.d + (t.shift || 0)))
    }
    return makeModel(c).stats("safe").safe
  }
  const base = m.stats("safe").safe
  const approved = st.tasks.filter((t) => t.s === "Approved")
  return (
    <Workspace
      panelTitle="Action details"
      kpis={
        <>
          <Kpi
            icon="actions"
            tone="#1a4fb8"
            label="Open actions"
            value={
              st.tasks.filter(
                (t) => !["Verified", "Failed", "Cancelled"].includes(t.s),
              ).length
            }
            sub={st.tasks.length + " total"}
          />
          <Kpi
            icon="alert"
            tone="#7a5a10"
            label="Awaiting approval"
            value={st.tasks.filter((t) => t.s === "Awaiting approval").length}
            sub="Owner decision needed"
          />
          <Kpi
            icon="clock"
            tone="#4a35a8"
            label="Awaiting outcome"
            value={
              st.tasks.filter((t) => t.s === "Executed" || t.s === "Executing")
                .length
            }
            sub="Executed, not yet verified"
          />
          <Kpi
            icon="check"
            tone="#0d6a50"
            label="Verified · failed"
            value={
              st.tasks.filter((t) => t.s === "Verified").length +
              " · " +
              st.tasks.filter((t) => t.s === "Failed").length
            }
            sub="Only verified outcomes change cash"
          />
        </>
      }
      panel={
        T && (
          <div>
            <PanelHead
              icon="actions"
              kicker={
                T.src === "plan"
                  ? "From your selected plan"
                  : "Suggested action"
              }
              title={T.n}
              right={<Pill tone={taskTone(T.s)}>{T.s}</Pill>}
            />
            <H4>Intended operation</H4>
            <Note className="mt-0!">
              {T.e}. Thirvive never sends anything: you carry out each action
              yourself.
            </Note>
            {(() => {
              const it = st.items.find((i) => i.id === T.item)
              return it ? (
                <>
                  <H4>Evidence</H4>
                  <KV k="Record" v={it.r + " · " + it.n} />
                  <KV k="Amount" v={fmt(m.A(it))} />
                  <KV k="Current date" v={dt(it.d)} />
                  <KV k="Reliability" v={<ConfPill c={it.c} />} />
                </>
              ) : T.add ? (
                <>
                  <H4>Evidence</H4>
                  <KV k="Opportunity" v={T.add.n} />
                  <KV k="Amount" v={fmt(m.A(T.add))} />
                  <KV k="Becomes" v={"Likely money in by " + dt(T.add.d)} />
                </>
              ) : null
            })()}
            <H4>Expected effect (if verified)</H4>
            <div className="grid grid-cols-2 gap-1.5">
              <Tile label="Safe to spend now" value={fmt(base)} />
              <Tile
                label="If verified"
                value={T.s === "Verified" ? "Applied" : fmt(preview(T))}
                tone="#22e0a0"
              />
            </div>
            <H4>Execution state</H4>
            <ol className="m-0 list-none p-0">
              {STAGES.map((s, i) => {
                const idx =
                  T.s === "Failed"
                    ? 5
                    : T.s === "Cancelled"
                      ? -1
                      : STAGES.indexOf(T.s)
                const done = i < idx || (i === idx && T.s === "Verified")
                const curS = i === idx
                return (
                  <li
                    key={s}
                    className="flex items-center gap-2 py-1 text-[12px]"
                  >
                    <i
                      className={
                        "grid size-4 place-items-center rounded-full text-[9px] not-italic " +
                        (done
                          ? "bg-gr text-[#04140f]"
                          : curS
                            ? T.s === "Failed"
                              ? "bg-rd text-white"
                              : "bg-cy text-[#04140f]"
                            : "border border-line")
                      }
                    >
                      {done ? "✓" : curS && T.s === "Failed" ? "!" : ""}
                    </i>
                    <span
                      className={curS ? "font-semibold" : done ? "" : "text-mu"}
                    >
                      {i === 5 && T.s === "Failed"
                        ? "Outcome: failed"
                        : s === "Verified"
                          ? "Outcome verified"
                          : s}
                    </span>
                  </li>
                )
              })}
            </ol>
            {T.s === "Executing" && (
              <Note className="text-yl!">
                Forklift dispatched on the map. Executing…
              </Note>
            )}
            <div className="mt-2 flex flex-wrap gap-1.5">
              {NEXT[T.s] && (
                <Btn small primary onClick={() => A.advance(T.id)}>
                  {NEXT[T.s]}
                </Btn>
              )}
              {T.s === "Executed" && (
                <>
                  <Btn small primary onClick={() => A.outcome(T.id, true)}>
                    Record outcome: confirmed
                  </Btn>
                  <Btn small onClick={() => A.outcome(T.id, false)}>
                    Record: failed
                  </Btn>
                </>
              )}
              {["Prepared", "Awaiting approval", "Approved"].includes(T.s) && (
                <Btn small onClick={() => A.cancel(T.id)}>
                  Cancel
                </Btn>
              )}
              {T.item && (
                <Btn
                  small
                  onClick={() => {
                    A.nav("world")
                    A.select(T.item!)
                  }}
                >
                  <Icon n="target" s={14} />
                  Map
                </Btn>
              )}
            </div>
            <Note>
              Executing an action is not the same as being paid. Your Cash Path
              changes only when you record a confirmed outcome.
            </Note>
          </div>
        )
      }
    >
      <div className="flex min-h-full flex-col gap-2 md:h-full md:min-h-0">
        <div className="card flex flex-wrap items-center gap-3 px-3.5 py-2">
          <Icon n="actions" s={16} className="text-cy" />
          <span className="hidden flex-1 text-[12px] text-sub md:block">
            Prepared → Awaiting approval → Approved → Executed → Outcome
            verified or failed. The owner approves every action.
          </span>
          <span className="flex-1 text-[12px] text-sub md:hidden">
            Owner approves every action.
          </span>
          <Btn
            small
            primary
            disabled={!approved.length}
            onClick={() => approved.forEach((t) => A.advance(t.id))}
          >
            Execute all approved ({approved.length})
          </Btn>
        </div>
        <div className="scroll-thin grid min-h-[420px] flex-1 snap-x snap-mandatory grid-flow-col auto-cols-[84%] gap-2 overflow-x-auto sm:auto-cols-[minmax(186px,1fr)] md:min-h-0">
          {cols.map((c) => {
            const L = st.tasks.filter((t) => c.s.includes(t.s))
            return (
              <section
                key={c.k}
                className="card flex min-h-0 snap-start flex-col"
              >
                <header className="flex items-center justify-between border-b border-line2 px-3 py-2 text-[12px] font-semibold">
                  {c.l}
                  <span className="rounded-full bg-raise px-2 text-[10.5px] text-sub">
                    {L.length}
                  </span>
                </header>
                <div className="scroll-thin min-h-0 flex-1 space-y-1.5 overflow-y-auto p-2">
                  {L.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSel(t.id)}
                      className={
                        "block w-full rounded-[10px] border p-2.5 text-left transition " +
                        (T?.id === t.id
                          ? "border-cy bg-[#0e2350]"
                          : "border-line2 bg-[#081430] hover:border-[#3d86ff]")
                      }
                    >
                      <div className="flex items-start gap-2">
                        <b className="flex-1 text-[12px] font-semibold">
                          {t.n}
                        </b>
                        <Pill tone={taskTone(t.s)}>{t.s}</Pill>
                      </div>
                      <div className="mt-1 text-[11px] text-mu">{t.e}</div>
                      <div className="mt-1.5 flex gap-0.5">
                        {STAGES.map((s, i) => (
                          <i
                            key={s}
                            className={
                              "h-1 flex-1 rounded " +
                              (i <= STAGES.indexOf(t.s)
                                ? "bg-cy"
                                : t.s === "Failed"
                                  ? "bg-rd/60"
                                  : "bg-[#17294f]")
                            }
                          />
                        ))}
                      </div>
                    </button>
                  ))}
                  {!L.length && (
                    <div className="py-6 text-center text-[11px] text-mu">
                      Empty
                    </div>
                  )}
                </div>
              </section>
            )
          })}
        </div>
      </div>
    </Workspace>
  )
}

// ---------------- Outcomes ----------------
export function Outcomes() {
  const { st, m, A } = useStore()
  const tot = st.outcomes.reduce((s, l) => s + (l.a - l.b), 0)
  const rec = st.tasks.filter((t) => t.add)
  const committed = st.outcomes
    .filter((o) => o.ok && o.amt)
    .reduce((s, o) => s + (o.amt || 0), 0)
  const remaining = rec
    .filter(
      (t) => t.s !== "Verified" && t.s !== "Failed" && t.s !== "Cancelled",
    )
    .reduce((s, t) => s + m.A(t.add!), 0)
  const [sel, setSel] = useState<number>(0)
  const L = st.outcomes.slice().reverse()
  const O = L[sel]
  return (
    <Workspace
      panelTitle="Outcome"
      kpis={
        <>
          <Kpi
            icon="check"
            tone="#0d6a50"
            label="Verified outcomes"
            value={st.outcomes.filter((o) => o.ok).length}
            sub={st.outcomes.filter((o) => !o.ok).length + " failed"}
          />
          <Kpi
            icon="outcomes"
            tone="#1a4fb8"
            label="Safe to spend, all outcomes"
            value={(tot >= 0 ? "+" : "−") + fmt(Math.abs(tot))}
            sub="Sure money only"
          />
          <Kpi
            icon="recovery"
            tone="#7a5a10"
            label="Collections committed"
            value={fmt(committed)}
            sub="Customer agreed · likely, not yet cash"
          />
          <Kpi
            icon="clock"
            tone="#4a35a8"
            label="Remaining in plan"
            value={fmt(remaining)}
            sub="Handed off, not yet verified"
          />
        </>
      }
      panel={
        O ? (
          <div>
            <PanelHead
              icon={O.ok ? "check" : "alert"}
              tone={O.ok ? "#0d6a50" : "#8a2a1f"}
              kicker={O.ok ? "Verified outcome" : "Failed outcome"}
              title={O.n}
            />
            <H4>Planned vs actual</H4>
            <KV k="Planned effect" v={O.planned} />
            <KV
              k="Actual"
              v={
                O.ok
                  ? "Counterparty confirmed"
                  : "No confirmation · nothing changed"
              }
              tone={O.ok ? "#22e0a0" : "#ff8a8f"}
            />
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              <Tile label="Safe to spend before" value={fmt(O.b)} />
              <Tile
                label="After"
                value={fmt(O.a)}
                tone={O.a >= O.b ? "#22e0a0" : "#ff8a8f"}
              />
            </div>
            <KV k="Recorded on" v={"Timeline " + dt(O.d)} />
            <H4>What we learn</H4>
            <Note className="mt-0!">
              {O.ok
                ? O.amt
                  ? "The customer committed to pay. It counts as likely money until the bank shows the payment."
                  : "Timing change confirmed and applied to your Cash Path."
                : "Keep this in mind when ranking similar actions. Consider an alternative in Revenue Recovery or Protection."}
            </Note>
          </div>
        ) : (
          <Note>Outcomes appear here once you record them in Actions.</Note>
        )
      }
    >
      <div className="grid min-h-full grid-cols-1 gap-2 md:h-full md:min-h-0 md:grid-rows-[minmax(0,1fr)_auto]">
        <Section
          title="Planned vs actual"
          sub="An outcome counts only after you record it. Carrying out an action is not the same as being paid."
          bodyClass="overflow-auto scroll-thin"
        >
          {L.length ? (
            L.map((o, i) => (
              <RowBtn key={i} active={sel === i} onClick={() => setSel(i)}>
                <Pill
                  tone={o.ok ? "green" : "red"}
                  className="w-16 justify-center"
                >
                  {o.ok ? "Verified" : "Failed"}
                </Pill>
                <span className="min-w-0 flex-1">
                  <b className="block truncate font-semibold">{o.n}</b>
                  <small className="text-mu">Planned: {o.planned}</small>
                </span>
                <span className="hidden text-[11.5px] text-sub sm:block">
                  {fmt(o.b)} → {fmt(o.a)}
                </span>
                <b
                  className={
                    "w-16 text-right " +
                    (o.a - o.b >= 0 ? "text-gr" : "text-[#ff8a8f]")
                  }
                >
                  {o.a - o.b >= 0 ? "+" : "−"}
                  {fmt(Math.abs(o.a - o.b))}
                </b>
              </RowBtn>
            ))
          ) : (
            <div className="p-4">
              <Empty>
                Nothing yet. Execute an action and record its outcome; its
                effect on your safe-to-spend money appears here.
                <div className="mt-2">
                  <Btn small onClick={() => A.nav("actions")}>
                    Open Actions
                  </Btn>
                </div>
              </Empty>
            </div>
          )}
        </Section>
        <Section
          title="Recovery plan progress"
          sub="Handed-off recovery opportunities"
        >
          <div className="grid grid-cols-1 gap-2 p-2.5 md:grid-cols-3">
            {rec.length ? (
              rec.map((t) => (
                <div
                  key={t.id}
                  className="rounded-[10px] border border-line2 bg-[#081430] p-2.5"
                >
                  <div className="flex items-center gap-2">
                    <b className="flex-1 truncate text-[12px]">{t.n}</b>
                    <Pill tone={taskTone(t.s)}>{t.s}</Pill>
                  </div>
                  <div className="mt-1 text-[11px] text-mu">
                    Planned {fmt(m.A(t.add!))} by {dt(t.add!.d)}
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-3">
                <Empty>No recovery items handed off yet.</Empty>
              </div>
            )}
          </div>
        </Section>
      </div>
    </Workspace>
  )
}

// ---------------- Connections ----------------
export function Connections() {
  const { st, m, A } = useStore()
  const [sel, setSel] = useState("manual")
  const imp = st.items.some((x) => x.r.startsWith("CSV"))
  const mine = st.items.filter((x) => x.id[0] === "u")
  const C = [
    {
      k: "manual",
      n: "Manual entry",
      d: "Opening cash, buffer, sales estimate and your own items",
      s: "Active",
      tone: "green",
      perm: "Read & write (owner)",
      data: m.live().length + " records · 3 essentials",
    },
    {
      k: "csv",
      n: "CSV import",
      d: "sample-invoices.csv preview with approval",
      s: imp ? "Imported" : "Available",
      tone: imp ? "green" : "blue",
      perm: "Write on approval only",
      data: imp ? "2 records · 1 held" : "Nothing imported",
    },
    {
      k: "store",
      n: "Browser storage",
      d: "Your Cash Path is saved only in this browser",
      s: "Active",
      tone: "green",
      perm: "Local only",
      data: "Cash Path, actions, audit trail",
    },
    {
      k: "bank",
      n: "Bank feed",
      d: "Automatic settled transactions",
      s: "Not available",
      tone: "grey",
      perm: "—",
      data: "Settled history shown is sample data",
    },
    {
      k: "acct",
      n: "Accounting software",
      d: "Invoices and bills sync",
      s: "Not available",
      tone: "grey",
      perm: "—",
      data: "—",
    },
    {
      k: "mail",
      n: "Customer email",
      d: "Send reminders from Thirvive",
      s: "Not available",
      tone: "grey",
      perm: "—",
      data: "You carry out each action yourself",
    },
  ]
  const cur = C.find((c) => c.k === sel)!
  const [f, setF] = useState({
    name: st.bizName,
    o: String(st.O0),
    b: String(st.B0),
    s: String(st.S0),
    t: "in" as "in" | "out",
    c: "committed" as "committed" | "likely" | "uncertain",
    n: "",
    a: "",
    d: "",
  })
  const num = (v: string) => {
    const x = parseFloat(v)
    return isFinite(x) ? x : null
  }
  const inp =
    "h-8 w-full rounded-lg border border-line bg-[#08142d] px-2.5 text-[12px] outline-none focus:border-cy"
  return (
    <Workspace
      panelTitle={cur.n}
      kpis={
        <>
          <Kpi
            icon="conn"
            tone="#0d6a50"
            label="Active sources"
            value={
              C.filter((c) => c.s === "Active" || c.s === "Imported").length
            }
            sub={"of " + C.length + " supported"}
          />
          <Kpi
            icon="evidence"
            tone="#1a4fb8"
            label="Records available"
            value={m.live().length}
            sub="In your Cash Path"
          />
          <Kpi
            icon="lock"
            tone="#2a3a62"
            label="Privacy"
            value="This browser"
            sub="Nothing leaves your device"
          />
          <Kpi
            icon="clock"
            tone="#4a35a8"
            label="Last change"
            value={
              st.audit[0]
                ? new Date(st.audit[0].ts).toLocaleTimeString("en-GB", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "—"
            }
            sub={st.audit[0]?.kind}
          />
        </>
      }
      panel={
        <div>
          <PanelHead
            icon={sel === "manual" ? "doc" : sel === "csv" ? "upload" : "conn"}
            kicker={cur.s}
            title={cur.n}
          />
          <KV k="Permissions" v={cur.perm} />
          <KV k="Data made available" v={cur.data} />
          {sel === "manual" && (
            <>
              <H4>Cash Path essentials</H4>
              <Note className="mt-0!">
                Add what you know now. The world updates as you go. Saved only
                in this browser.
              </Note>
              <label className="mb-1.5 block text-[11px] text-mu">
                Business name
                <input
                  className={inp}
                  value={f.name}
                  onChange={(e) => setF({ ...f, name: e.target.value })}
                />
              </label>
              <label className="mb-1.5 block text-[11px] text-mu">
                Cash available today
                <input
                  className={inp}
                  type="number"
                  value={f.o}
                  onChange={(e) => setF({ ...f, o: e.target.value })}
                />
              </label>
              <label className="mb-1.5 block text-[11px] text-mu">
                Safety buffer
                <input
                  className={inp}
                  type="number"
                  value={f.b}
                  onChange={(e) => setF({ ...f, b: e.target.value })}
                />
              </label>
              <label className="mb-1.5 block text-[11px] text-mu">
                Typical daily sales (estimate)
                <input
                  className={inp}
                  type="number"
                  value={f.s}
                  onChange={(e) => setF({ ...f, s: e.target.value })}
                />
              </label>
              <Btn
                small
                primary
                onClick={() =>
                  A.saveSetup({
                    name: f.name,
                    o: num(f.o),
                    b: num(f.b),
                    s: num(f.s),
                  })
                }
              >
                Update my Cash Path
              </Btn>
              <H4>Add money coming in or going out</H4>
              <div className="mb-1.5 flex gap-1.5">
                <select
                  className={inp}
                  value={f.t}
                  onChange={(e) =>
                    setF({ ...f, t: e.target.value as "in" | "out" })
                  }
                  aria-label="Direction"
                >
                  <option value="in">Money in</option>
                  <option value="out">Money out</option>
                </select>
                <select
                  className={inp}
                  value={f.c}
                  onChange={(e) =>
                    setF({ ...f, c: e.target.value as typeof f.c })
                  }
                  aria-label="Reliability"
                  disabled={f.t === "out"}
                >
                  <option value="committed">Committed</option>
                  <option value="likely">Likely</option>
                  <option value="uncertain">Uncertain</option>
                </select>
              </div>
              <input
                className={inp + " mb-1.5"}
                placeholder="What is it? e.g. Rent"
                value={f.n}
                onChange={(e) => setF({ ...f, n: e.target.value })}
                aria-label="Item name"
              />
              <div className="mb-1.5 flex gap-1.5">
                <input
                  className={inp}
                  type="number"
                  placeholder="Amount"
                  value={f.a}
                  onChange={(e) => setF({ ...f, a: e.target.value })}
                  aria-label="Amount"
                />
                <input
                  className={inp}
                  type="number"
                  placeholder="Days from today (0-30)"
                  value={f.d}
                  onChange={(e) => setF({ ...f, d: e.target.value })}
                  aria-label="Days from today"
                />
              </div>
              <Btn
                small
                onClick={() => {
                  A.addItem({
                    n: f.n.trim(),
                    a: parseFloat(f.a),
                    d: parseInt(f.d, 10),
                    t: f.t,
                    c: f.c,
                  })
                  setF({ ...f, n: "", a: "", d: "" })
                }}
              >
                Add
              </Btn>
              {st.msgSetup && <Note>{st.msgSetup}</Note>}
              {mine.map((x) => (
                <div
                  key={x.id}
                  className="flex items-center gap-2 border-b border-line2 py-1.5 text-[11.5px]"
                >
                  <span className="flex-1">
                    {x.t === "in" ? "+" : "−"}
                    {fmt(x.a)} · {x.n} · {dt(x.d)}
                  </span>
                  <Btn small onClick={() => A.removeItem(x.id)}>
                    Remove
                  </Btn>
                </div>
              ))}
              <div className="mt-3">
                <Btn small onClick={A.resetAll}>
                  Reset to sample data
                </Btn>
              </div>
            </>
          )}
          {sel === "csv" &&
            (imp ? (
              <Note>Imported 2 ready records. 1 row held without a date.</Note>
            ) : (
              <>
                <Note>
                  Preview first. Nothing changes until you approve the ready
                  rows.
                </Note>
                <Btn
                  small
                  primary
                  onClick={() => {
                    A.fix("csv")
                    A.nav("health")
                  }}
                >
                  Preview sample CSV
                </Btn>
              </>
            ))}
          {["bank", "acct", "mail"].includes(sel) && (
            <Note>
              Not implemented in this prototype. Thirvive will not pretend data
              is synced; add records manually or by CSV.
            </Note>
          )}
          {sel === "store" && (
            <Note>
              Stored under this browser's local storage. Clearing site data
              removes it.
            </Note>
          )}
        </div>
      }
    >
      <Section
        className="h-full"
        title="Data sources"
        sub="Supported connections, permissions and what each makes available to Thirvive"
        bodyClass="overflow-auto scroll-thin"
      >
        {C.map((c) => (
          <RowBtn key={c.k} active={sel === c.k} onClick={() => setSel(c.k)}>
            <span
              className={
                "grid size-9 place-items-center rounded-[10px] " +
                (c.tone === "grey"
                  ? "bg-raise text-mu"
                  : "bg-[#0b3442] text-cy")
              }
            >
              <Icon
                n={
                  c.k === "manual"
                    ? "doc"
                    : c.k === "csv"
                      ? "upload"
                      : c.k === "store"
                        ? "lock"
                        : c.k === "bank"
                          ? "bank"
                          : c.k === "mail"
                            ? "send"
                            : "layers"
                }
                s={17}
              />
            </span>
            <span className="min-w-0 flex-1">
              <b className="block font-semibold">{c.n}</b>
              <small className="text-mu">{c.d}</small>
            </span>
            <span className="hidden w-44 text-[11px] text-sub md:block">
              {c.perm}
            </span>
            <span className="hidden w-56 truncate text-[11px] text-mu lg:block">
              {c.data}
            </span>
            <Pill tone={c.tone} className="w-24 justify-center">
              {c.s}
            </Pill>
          </RowBtn>
        ))}
      </Section>
    </Workspace>
  )
}

// ---------------- AI / MCP ----------------
const TOOLS: { n: string p: "read" | "prepare" d: string }[] = [
  { n: "get_cash_now", p: "read", d: "Cash today, safe to spend, runway" },
  { n: "get_cash_ahead", p: "read", d: "30-day Cash Path and pressure dates" },
  {
    n: "explain_cash_pressure",
    p: "read",
    d: "Why cash dips, with record references",
  },
  { n: "get_data_health", p: "read", d: "Open findings ranked by impact" },
  {
    n: "get_recovery_opportunities",
    p: "read",
    d: "Overdue, deposits, unbilled work",
  },
  {
    n: "run_scenario",
    p: "prepare",
    d: "Private what-if; never changes real data",
  },
  { n: "compare_scenarios", p: "read", d: "Compare saved decision runs" },
  {
    n: "prepare_action",
    p: "prepare",
    d: "Drafts an action for owner approval",
  },
  { n: "get_action_status", p: "read", d: "Lifecycle and outcomes of actions" },
  { n: "get_audit_log", p: "read", d: "Material changes and decision runs" },
]
export function AiMcp() {
  const { st, A } = useStore()
  const [q, setQ] = useState("")
  const [tool, setTool] = useState<string | null>(null)
  const used = (n: string) =>
    st.asks.filter((a) => a.tools.includes(n)).length +
    (n === "run_scenario" ? st.runs.length : 0)
  const T = TOOLS.find((t) => t.n === tool)
  return (
    <Workspace
      panelTitle={T ? "Tool" : "Governance"}
      kpis={
        <>
          <Kpi
            icon="ai"
            tone="#1a4fb8"
            label="Governed tools"
            value={TOOLS.length}
            sub={
              TOOLS.filter((t) => t.p === "read").length +
              " read · " +
              TOOLS.filter((t) => t.p === "prepare").length +
              " prepare"
            }
          />
          <Kpi
            icon="spark"
            tone="#4a35a8"
            label="Questions answered"
            value={st.asks.length}
            sub="Local rule-based assistant"
          />
          <Kpi
            icon="lock"
            tone="#2a3a62"
            label="External agents"
            value="None connected"
            sub="MCP endpoint not exposed in prototype"
          />
          <Kpi
            icon="check"
            tone="#0d6a50"
            label="Write access"
            value="Never"
            sub="Owner approves every action"
          />
        </>
      }
      panel={
        T ? (
          <div>
            <PanelHead
              icon="ai"
              kicker={T.p === "read" ? "Read only" : "Prepare only"}
              title={<span className="font-mono text-[13px]">{T.n}()</span>}
            />
            <Note className="mt-0!">{T.d}</Note>
            <KV
              k="Permission"
              v={
                T.p === "read"
                  ? "Reads typed Cash Path data"
                  : "Creates drafts; cannot execute"
              }
            />
            <KV k="Invocations (this browser)" v={used(T.n)} />
            <KV k="Data scope" v="Typed capabilities, never raw tables" />
            <div className="mt-2">
              <Btn small onClick={() => setTool(null)}>
                Back
              </Btn>
            </div>
          </div>
        ) : (
          <div>
            <PanelHead icon="protect" kicker="Policy" title="AI governance" />
            <Note className="mt-0!">
              Answers come only from your Cash Path, count Sure money only, and
              cite their sources. They never change your numbers.
            </Note>
            <KV k="Basis" v="Sure money only" />
            <KV k="Can change data" v="No" />
            <KV k="Can send messages" v="No" />
            <KV k="Scenarios" v="Private until you adopt them" />
            <H4>Tools</H4>
            {TOOLS.map((t) => (
              <button
                key={t.n}
                type="button"
                onClick={() => setTool(t.n)}
                className="flex w-full items-center gap-2 border-b border-line2 py-1.5 text-left text-[11.5px] hover:text-cy"
              >
                <span className="flex-1 font-mono">{t.n}()</span>
                <Pill tone={t.p === "read" ? "cyan" : "violet"}>{t.p}</Pill>
              </button>
            ))}
          </div>
        )
      }
    >
      <Section
        className="h-full"
        title="Ask Thirvive"
        sub="Rule-based answers from your Cash Path, with the governed tools each answer used"
        bodyClass="flex flex-col min-h-0"
      >
        <div className="flex flex-wrap gap-1.5 border-b border-line2 px-3.5 py-2.5">
          {[
            "Why is cash tight?",
            "Can I afford payroll?",
            "How much can I safely spend?",
            "What is owed to me?",
            "What changed?",
          ].map((x) => (
            <Btn key={x} small onClick={() => A.ask(x)}>
              {x}
            </Btn>
          ))}
        </div>
        <div className="scroll-thin min-h-0 flex-1 space-y-3 overflow-y-auto p-3.5">
          {st.asks.length ? (
            st.asks.map((a, i) => (
              <div key={i}>
                <div className="ml-auto w-fit max-w-[70%] rounded-[12px] rounded-br-sm bg-[#1c55d6] px-3 py-2 text-[12.5px]">
                  {a.q}
                </div>
                <div className="mt-1.5 max-w-[80%] rounded-[12px] rounded-bl-sm border border-line2 bg-[#081430] px-3 py-2 text-[12.5px] leading-relaxed">
                  {a.a}
                  {a.tools.length > 0 && (
                    <div className="mt-1.5 font-mono text-[10.5px] text-[#7fe3c4]">
                      {a.tools.map((t) => "✓ " + t + "()").join("   ")}
                    </div>
                  )}
                </div>
              </div>
            ))
          ) : (
            <Empty>
              Ask a question about your cash. Answers never change your numbers.
            </Empty>
          )}
        </div>
        <form
          className="flex gap-2 border-t border-line2 p-3"
          onSubmit={(e) => {
            e.preventDefault()
            A.ask(q)
            setQ("")
          }}
        >
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Ask a question"
            aria-label="Ask a question"
            className="h-9 min-w-0 flex-1 rounded-lg border border-line bg-[#08142d] px-3 text-[12.5px] outline-none focus:border-cy"
          />
          <Btn primary>Ask</Btn>
        </form>
      </Section>
    </Workspace>
  )
}
