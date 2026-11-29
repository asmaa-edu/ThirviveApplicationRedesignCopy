import { useMemo, useState } from "react"
import Icon from "../components/Icon"
import {
  Bar,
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
import {
  PAST,
  RC,
  dt,
  fmt,
  lab,
  makeModel,
  zoneOf,
  type Conf,
  type Item,
} from "../lib/model"
import { useStore } from "../lib/store"

const ZN = {
  cust: "Customers",
  supp: "Suppliers & rent",
  pay: "Payroll",
  tax: "Taxes",
  fin: "Financing",
}

// ---------------- Evidence ----------------
type Rec = {
  id: string
  n: string
  r: string
  src: string
  kind: string
  amt: number
  t: "in" | "out"
  d: number
  ver: "Verified" | "Partial" | "Unverified" | "Settled"
  fresh: number | null
  c?: Conf
  link: string
  item?: Item
  note: string
}

export function Evidence() {
  const { st, m, A } = useStore()
  const [q, setQ] = useState("")
  const [kind, setKind] = useState("All")
  const [sel, setSel] = useState<string | null>(null)
  const recs: Rec[] = useMemo(() => {
    const src = (x: Item) =>
      x.r.startsWith("CSV")
        ? ["CSV import", "sample-invoices.csv"]
        : x.r.startsWith("USER")
          ? ["Owner entry", "Manual entry in this browser"]
          : x.r.startsWith("REC")
            ? ["Recovery", "Verified action outcome"]
            : x.r.startsWith("INV")
              ? ["Invoice", "Sample invoice record"]
              : ["Payment", "Sample payment schedule"]
    const a: Rec[] = m.live().map((x) => {
      const [kind, s] = src(x)
      return {
        id: x.id,
        n: x.n,
        r: x.r,
        src: s,
        kind,
        amt: m.A(x),
        t: x.t,
        d: x.d,
        ver:
          x.c === "committed"
            ? "Verified"
            : x.c === "likely"
              ? "Partial"
              : "Unverified",
        fresh: x.seen ?? null,
        c: x.c,
        link: "Cash Path · " + ZN[zoneOf(x)] + " · " + dt(x.d),
        item: x,
        note:
          x.c === "committed"
            ? "Agreed or scheduled. Counted in Safe and Expected views."
            : x.c === "likely"
              ? "Probable but unconfirmed. Counted in Expected view only."
              : "Owner estimate without an invoice. Never counted.",
      }
    })
    const b: Rec[] = PAST.map((p) => ({
      id: p.id,
      n: p.n,
      r: p.r,
      src: "Settled bank record (sample)",
      kind: "Bank",
      amt: m.A(p),
      t: p.t,
      d: p.d,
      ver: "Settled",
      fresh: -p.d,
      link: "Actual fact · reflected in opening cash",
      note: "Settled cash movement. Used by Replay; it never changes future figures.",
    }))
    const c: Rec[] = RC.map((r) => ({
      id: r.id,
      n: r.n,
      r: r.id.toUpperCase(),
      src: r.ev,
      kind: "Recovery",
      amt: r.a * m.K,
      t: "in",
      d: r.d,
      ver: "rv" in r && !st.rv3 ? "Unverified" : "Partial",
      fresh: null,
      link: "Recovery opportunity · not counted until planned and verified",
      note: r.s,
    }))
    return [...a, ...b, ...c]
  }, [m, st.rv3])
  const kinds = ["All", ...Array.from(new Set(recs.map((r) => r.kind)))]
  const list = recs
    .filter(
      (r) =>
        (kind === "All" || r.kind === kind) &&
        (r.n + r.r + r.src).toLowerCase().includes(q.toLowerCase()),
    )
    .sort((a, b) => a.d - b.d)
  const R = recs.find((r) => r.id === sel) || list[0]
  const vt = (v: Rec["ver"]) =>
    v === "Verified" || v === "Settled"
      ? "green"
      : v === "Partial"
        ? "yellow"
        : "ghost"
  return (
    <Workspace
      panelTitle="Evidence details"
      kpis={
        <>
          <Kpi
            icon="evidence"
            tone="#1a4fb8"
            label="Records"
            value={recs.length}
            sub={
              m.live().length + " in Cash Path · " + PAST.length + " settled"
            }
          />
          <Kpi
            icon="check"
            tone="#0d6a50"
            label="Verified / settled"
            value={
              recs.filter((r) => r.ver === "Verified" || r.ver === "Settled")
                .length
            }
            sub="Committed or bank-settled"
          />
          <Kpi
            icon="alert"
            tone="#b8581a"
            label="Unverified"
            value={recs.filter((r) => r.ver === "Unverified").length}
            sub="Never counted as cash"
          />
          <Kpi
            icon="clock"
            tone="#8a2a1f"
            label="Stale (> 30 days)"
            value={recs.filter((r) => (r.fresh ?? 0) > 30).length}
            sub="Needs a fresh source"
          />
        </>
      }
      panel={
        R && (
          <div>
            <PanelHead
              icon={R.t === "in" ? "in" : "out"}
              tone={R.t === "in" ? "#0f8a6a" : "#b8581a"}
              kicker={R.kind + " · " + R.r}
              title={R.n}
            />
            <div className="flex gap-1.5">
              <Pill tone={vt(R.ver)}>{R.ver}</Pill>
              {R.c && <ConfPill c={R.c} />}
            </div>
            <H4>Record</H4>
            <KV
              k="Amount"
              v={(R.t === "in" ? "+" : "−") + fmt(R.amt) + " EGP"}
              strong
            />
            <KV k={R.d < 0 ? "Settled" : "Due"} v={dt(R.d)} />
            <KV k="Source" v={R.src} />
            <KV
              k="Freshness"
              v={
                R.fresh === null
                  ? "This session"
                  : R.fresh === 0
                    ? "Updated today"
                    : R.fresh + " days old"
              }
              tone={(R.fresh ?? 0) > 30 ? "#f5b02e" : undefined}
            />
            <H4>Linked financial events</H4>
            <Note className="mt-0!">{R.link}</Note>
            <Note>{R.note}</Note>
            {st.tasks
              .filter((t) => t.item === R.id || t.add?.id === "x" + R.id)
              .map((t) => (
                <KV key={t.id} k={t.n} v={<Pill tone="blue">{t.s}</Pill>} />
              ))}
            <div className="mt-2 flex flex-wrap gap-1.5">
              {R.item && (
                <Btn
                  small
                  primary
                  onClick={() => {
                    A.nav("world")
                    A.select(R.id)
                  }}
                >
                  <Icon n="target" s={14} />
                  Show on map
                </Btn>
              )}
              {R.kind === "Recovery" && (
                <Btn small onClick={() => A.nav("recovery")}>
                  Open Recovery
                </Btn>
              )}
              {R.ver === "Unverified" && R.item && (
                <Btn small onClick={() => A.nav("health")}>
                  Resolve in Data Health
                </Btn>
              )}
            </div>
          </div>
        )
      }
    >
      <Section
        className="h-full"
        title="Evidence explorer"
        sub="Invoices, payment schedules, bank records, imports and owner entries behind every number."
        right={
          <div className="flex items-center gap-2">
            <label className="flex h-8 items-center gap-2 rounded-lg border border-line bg-[#07132e] px-2.5 text-mu">
              <Icon n="search" s={14} />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search evidence"
                aria-label="Search evidence"
                className="w-40 bg-transparent text-[12px] text-tx outline-none"
              />
            </label>
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value)}
              aria-label="Record type"
              className="h-8 rounded-lg border border-line bg-[#07132e] px-2 text-[12px]"
            >
              {kinds.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </div>
        }
        bodyClass="scroll-thin overflow-auto"
      >
        <div className="md:min-w-[760px]">
          <div className="sticky top-0 z-[1] hidden md:grid grid-cols-[1.6fr_.8fr_1.2fr_.8fr_.7fr_.8fr_.8fr] gap-3 border-b border-line2 bg-[#0b1838] px-3.5 py-1.5 text-[10.5px] font-semibold tracking-wider text-mu uppercase">
            <span>Record</span>
            <span>Type</span>
            <span>Source</span>
            <span className="text-right">Amount</span>
            <span>Date</span>
            <span>Status</span>
            <span>Freshness</span>
          </div>
          {list.map((r) => (
            <RowBtn
              key={r.id}
              active={R?.id === r.id}
              onClick={() => setSel(r.id)}
              className="grid! grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[1.6fr_.8fr_1.2fr_.8fr_.7fr_.8fr_.8fr]"
            >
              <span className="min-w-0">
                <b className="block truncate font-semibold">{r.n}</b>
                <small className="text-mu">
                  {r.r}
                  <span className="md:hidden">
                    {" "}
                    · {r.kind} · {dt(r.d)}
                  </span>
                </small>
              </span>
              <span className="hidden text-sub md:block">{r.kind}</span>
              <span className="hidden truncate text-mu md:block">{r.src}</span>
              <span className="text-right">
                <b className={r.t === "in" ? "text-gr" : "text-[#ff8a8f]"}>
                  {(r.t === "in" ? "+" : "−") + fmt(r.amt)}
                </b>
                <span className="mt-0.5 block md:hidden">
                  <Pill tone={vt(r.ver)}>{r.ver}</Pill>
                </span>
              </span>
              <span className="hidden md:block">{dt(r.d)}</span>
              <span className="hidden md:block">
                <Pill tone={vt(r.ver)}>{r.ver}</Pill>
              </span>
              <span
                className={
                  "hidden md:block " +
                  ((r.fresh ?? 0) > 30 ? "text-am" : "text-mu")
                }
              >
                {r.fresh === null
                  ? "Session"
                  : r.fresh === 0
                    ? "Today"
                    : r.fresh + "d"}
              </span>
            </RowBtn>
          ))}
          {!list.length && (
            <div className="p-4">
              <Empty>No evidence matches your search.</Empty>
            </div>
          )}
        </div>
      </Section>
    </Workspace>
  )
}

// ---------------- Data Health ----------------
export function DataHealth() {
  const { st, m, A } = useStore()
  const [sel, setSel] = useState<string | null>(null)
  const i2 = st.items.find((x) => x.id === "i2"),
    i3 = st.items.find((x) => x.id === "i3")
  const imp = st.items.some((x) => x.r.startsWith("CSV"))
  const preview = (f: (s: typeof st) => void) => {
    const c = structuredClone(st)
    f(c)
    return makeModel(c).stats("safe").safe
  }
  const base = m.stats("safe").safe
  type F = {
    id: string
    t: string
    type: string
    impact: number
    impactL: string
    affects: string[]
    how: string
    fix?: { l: string go: () => void }
    after?: number
    why: string
  }
  const F: F[] = []
  if (st.fog)
    F.push({
      id: "tax",
      t: "Taxes and loans not added",
      type: "Missing",
      impact: Infinity,
      impactL: "Unknown until added",
      affects: ["Runway", "Safe to spend", "Cash Ahead", "Strategic Outlook"],
      why: "Impact cannot be estimated until you add an amount and date. Until then your runway may look better than it is.",
      how: "Add the tax payment you know about. Loans can be added in Manual entry.",
      fix: { l: "Add a tax payment", go: () => A.fix("tax") },
      after: preview((c) => {
        c.fog = false
      }),
    })
  if (i3?.c === "uncertain")
    F.push({
      id: "i3",
      t: "Corporate event deposit is still a hope",
      type: "Uncertain · stale",
      impact: m.A(i3),
      impactL: fmt(m.A(i3)) + " not counted",
      affects: ["Expected Path", "Recovery decisions"],
      why:
        "Owner estimate, " +
        (i3.seen ?? 42) +
        " days old, with no invoice. Not counted in either view.",
      how: "Confirm only if the customer has agreed in writing.",
      fix: { l: "Confirm it", go: () => A.fix("i3") },
      after: preview((c) => {
        const x = c.items.find((q) => q.id === "i3")
        if (x) x.c = "committed"
      }),
    })
  if (i2?.c === "likely")
    F.push({
      id: "i2",
      t: "Cafe chain order not confirmed",
      type: "Unconfirmed",
      impact: m.A(i2),
      impactL: fmt(m.A(i2)) + " gap between paths",
      affects: ["Safety Path", "Safe to spend", "Cash Now"],
      why: "Counts only in Sure + likely. Confirming moves it into Sure money only.",
      how: "Confirm the order with the cafe chain.",
      fix: { l: "Confirm it", go: () => A.fix("i2") },
      after: preview((c) => {
        const x = c.items.find((q) => q.id === "i2")
        if (x) x.c = "committed"
      }),
    })
  F.push({
    id: "sales",
    t: "Daily sales is an estimate",
    type: "Estimate",
    impact: m.SALES * 30 * 0.15,
    impactL: "±" + fmt(m.SALES * 30 * 0.15) + " / 30 days at ±15%",
    affects: ["Every projection", "Runway"],
    why:
      "Typical daily sales (" +
      fmt(m.SALES) +
      ") was entered as an estimate, so it stays marked approximate.",
    how: "Update the estimate in Connections → Manual entry when you have actual sales.",
    fix: { l: "Open Manual entry", go: () => A.nav("conn") },
  })
  if (!st.rv3)
    F.push({
      id: "rv3",
      t: "Sunrise Cafe delivery has no invoice",
      type: "Needs review",
      impact: 12000 * m.K,
      impactL: fmt(12000 * m.K) + " recovery on hold",
      affects: ["Revenue Recovery"],
      why: "Delivered, but no invoice found. Held out of recovery until delivery is confirmed.",
      how: "Confirm the delivery happened, then bill it from Revenue Recovery.",
      fix: { l: "Confirm it was delivered", go: () => A.planTog("rv3") },
    })
  if (!imp)
    F.push({
      id: "csv",
      t: "No spreadsheet imported yet",
      type: "Optional",
      impact: 0,
      impactL: "Optional",
      affects: ["Completeness"],
      why: "Optional. Import invoices from a CSV to fill the world faster.",
      how: "Preview the sample CSV. Nothing changes until you approve.",
      fix: {
        l: "Import sample CSV",
        go: () => {
          A.fix("csv")
          setSel("csv")
        },
      },
    })
  else
    F.push({
      id: "held",
      t: "Corporate catering 9,500 held: no date",
      type: "Missing date",
      impact: 9500 * m.K,
      impactL: fmt(9500 * m.K) + " outside Cash Path",
      affects: ["Cash Ahead"],
      why: "The imported row had no due date, so it stays outside your Cash Path.",
      how: "Add it with a due date in Manual entry if it is real.",
      fix: { l: "Open Manual entry", go: () => A.nav("conn") },
    })
  F.sort((a, b) => b.impact - a.impact)
  const cur = F.find((f) => f.id === sel) || F[0]
  const tot = m.live().reduce((s, x) => s + m.A(x), 0) || 1
  const share = (c: Conf) =>
    Math.round(
      (m
        .live()
        .filter((x) => x.c === c)
        .reduce((s, x) => s + m.A(x), 0) /
        tot) *
        100,
    )
  return (
    <Workspace
      panelTitle="Finding"
      kpis={
        <>
          <Kpi
            icon="health"
            tone="#8a2a1f"
            label="Open findings"
            value={F.filter((f) => f.type !== "Optional").length}
            sub="Ranked by decision impact"
          />
          <Kpi
            icon="check"
            tone="#0d6a50"
            label="Committed share"
            value={share("committed") + "%"}
            sub="of scheduled money"
          />
          <Kpi
            icon="alert"
            tone="#7a5a10"
            label="Likely share"
            value={share("likely") + "%"}
            sub="Expected view only"
          />
          <Kpi
            icon="lock"
            tone="#2a3a62"
            label="Unmapped districts"
            value={st.fog ? "Taxes, loans" : "None"}
            sub={st.fog ? "Runway may look better" : "All money out mapped"}
          />
        </>
      }
      panel={
        st.csvPreview ? (
          <div>
            <PanelHead
              icon="upload"
              kicker="Import preview"
              title="sample-invoices.csv"
            />
            <table className="w-full text-[11.5px]">
              <thead>
                <tr className="text-left text-mu">
                  <th className="py-1">Row</th>
                  <th>Amount</th>
                  <th>Due</th>
                  <th>Becomes</th>
                </tr>
              </thead>
              <tbody className="[&_td]:border-t [&_td]:border-line2 [&_td]:py-1.5">
                <tr>
                  <td>Bakery wholesale</td>
                  <td>14,000</td>
                  <td>21 Oct</td>
                  <td>Money in · likely</td>
                </tr>
                <tr>
                  <td>Packaging supplier</td>
                  <td>6,000</td>
                  <td>23 Oct</td>
                  <td>Money out</td>
                </tr>
                <tr>
                  <td>Corporate catering</td>
                  <td>9,500</td>
                  <td>none</td>
                  <td className="text-am">Held: no date</td>
                </tr>
              </tbody>
            </table>
            <Note>
              Upload alone changes nothing. Ready rows become records only when
              you approve. Held rows stay outside your Cash Path.
            </Note>
            <div className="flex gap-1.5">
              <Btn small primary onClick={() => A.fix("csvgo")}>
                Import 2 ready records
              </Btn>
              <Btn small onClick={() => A.fix("csvx")}>
                Cancel
              </Btn>
            </div>
          </div>
        ) : cur ? (
          <div>
            <PanelHead
              icon="health"
              tone="#8a2a1f"
              kicker={cur.type}
              title={cur.t}
            />
            <KV k="Potential impact" v={cur.impactL} strong />
            <H4>Why it matters</H4>
            <Note className="mt-0!">{cur.why}</Note>
            <H4>Affected forecasts and decisions</H4>
            <div className="flex flex-wrap gap-1">
              {cur.affects.map((a) => (
                <Pill key={a} tone="blue">
                  {a}
                </Pill>
              ))}
            </div>
            {cur.after !== undefined && (
              <>
                <H4>If resolved</H4>
                <div className="grid grid-cols-2 gap-1.5">
                  <Tile label="Safe to spend now" value={fmt(base)} />
                  <Tile
                    label="After resolving"
                    value={fmt(cur.after)}
                    tone={cur.after < base ? "#ff8a8f" : "#22e0a0"}
                  />
                </div>
                <Note>
                  {cur.after < base
                    ? "More complete data makes the outlook tighter. That is the honest number."
                    : cur.after > base
                      ? "Confirmed money moves into Sure money only."
                      : "No change to safe-to-spend."}
                </Note>
              </>
            )}
            <H4>How to resolve</H4>
            <Note className="mt-0!">{cur.how}</Note>
            {cur.fix && (
              <Btn small primary onClick={cur.fix.go}>
                {cur.fix.l}
              </Btn>
            )}
            {st.chg && (
              <>
                <H4>Last change</H4>
                <Note className="mt-0!">{st.chg}</Note>
              </>
            )}
          </div>
        ) : null
      }
    >
      <div className="grid min-h-full grid-cols-1 gap-2 md:h-full md:min-h-0 md:grid-rows-[auto_minmax(0,1fr)]">
        <div className="card flex flex-wrap items-center gap-4 px-3.5 py-2.5">
          <div className="text-[12.5px] font-semibold">Data confidence</div>
          {(["committed", "likely", "uncertain"] as Conf[]).map((c) => (
            <div
              key={c}
              className="flex min-w-[160px] flex-1 items-center gap-2 text-[11.5px]"
            >
              <span className="w-20 text-mu">{lab(c)}</span>
              <Bar
                pct={share(c)}
                tone={
                  c === "committed"
                    ? "#22e0a0"
                    : c === "likely"
                      ? "#f5d34a"
                      : "#8ea3cb"
                }
              />
              <b className="w-9 text-right">{share(c)}%</b>
            </div>
          ))}
          <Note className="m-0!">
            Optional connections are recommendations, never a requirement.
          </Note>
        </div>
        <Section
          title="Ranked findings"
          sub="Missing, stale, conflicting or uncertain information, ordered by potential impact on your decisions."
          bodyClass="scroll-thin overflow-auto"
        >
          {F.map((f, i) => (
            <RowBtn
              key={f.id}
              active={cur?.id === f.id}
              onClick={() => setSel(f.id)}
            >
              <b
                className={
                  "grid size-6 shrink-0 place-items-center rounded-full text-[11px] " +
                  (i === 0
                    ? "bg-[#4a1418] text-[#ff8a8f]"
                    : "bg-raise text-sub")
                }
              >
                {i + 1}
              </b>
              <span className="min-w-0 flex-1">
                <b className="block font-semibold">{f.t}</b>
                <small className="text-mu">
                  Affects {f.affects.join(", ")}
                </small>
              </span>
              <Pill
                tone={
                  f.type.startsWith("Missing")
                    ? "red"
                    : f.type === "Optional"
                      ? "grey"
                      : "yellow"
                }
              >
                {f.type}
              </Pill>
              <span className="hidden w-48 text-right text-[11.5px] text-sub md:block">
                {f.impactL}
              </span>
            </RowBtn>
          ))}
        </Section>
      </div>
    </Workspace>
  )
}

// ---------------- Audit ----------------
export function Audit() {
  const { st, A } = useStore()
  const [kind, setKind] = useState("All")
  const [sel, setSel] = useState<number | null>(null)
  const kinds = ["All", ...Array.from(new Set(st.audit.map((a) => a.kind)))]
  const list = st.audit.filter((a) => kind === "All" || a.kind === kind)
  const cur = st.audit.find((a) => a.id === sel) || list[0]
  const run = cur?.run ? st.runs.find((r) => r.id === cur.run) : undefined
  const tone = (k: string) =>
    k === "Outcome"
      ? "green"
      : k === "Action"
        ? "blue"
        : k.startsWith("Scenario") || k === "Replay"
          ? "violet"
          : k === "Import"
            ? "cyan"
            : k === "Assumption"
              ? "yellow"
              : "grey"
  const time = (ts: number) =>
    new Date(ts).toLocaleString("en-GB", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
  return (
    <Workspace
      panelTitle="Change details"
      kpis={
        <>
          <Kpi
            icon="audit"
            tone="#1a4fb8"
            label="Recorded changes"
            value={st.audit.length}
            sub="This browser"
          />
          <Kpi
            icon="scen"
            tone="#4a35a8"
            label="Decision runs"
            value={st.runs.length}
            sub="Replayable snapshots"
          />
          <Kpi
            icon="actions"
            tone="#0d6a50"
            label="Action events"
            value={
              st.audit.filter(
                (a) => a.kind === "Action" || a.kind === "Outcome",
              ).length
            }
            sub="Approvals, executions, outcomes"
          />
          <Kpi
            icon="layers"
            tone="#7a5a10"
            label="Data & assumptions"
            value={
              st.audit.filter((a) =>
                ["Data change", "Assumption", "Import", "Evidence"].includes(
                  a.kind,
                ),
              ).length
            }
            sub="Imports, edits, confirmations"
          />
        </>
      }
      panel={
        cur && (
          <div>
            <PanelHead
              icon="audit"
              kicker={cur.kind + " · #" + cur.id}
              title={cur.text}
            />
            <KV k="When" v={time(cur.ts)} />
            <KV
              k="Actor"
              v={
                cur.kind === "Import" && cur.id === 1
                  ? "System"
                  : "Asmaa Dawood (Owner)"
              }
            />
            {cur.before !== undefined && (
              <>
                <H4>Effect on safe to spend</H4>
                <div className="grid grid-cols-2 gap-1.5">
                  <Tile label="Before" value={fmt(cur.before)} />
                  <Tile
                    label="After"
                    value={fmt(cur.after ?? cur.before)}
                    tone={(cur.after ?? 0) < cur.before ? "#ff8a8f" : "#22e0a0"}
                  />
                </div>
              </>
            )}
            <H4>Affected entities</H4>
            <div className="flex flex-wrap gap-1">
              {cur.ents.map((e) => (
                <Pill key={e} tone="blue">
                  {e}
                </Pill>
              ))}
            </div>
            {run && (
              <>
                <H4>Decision run #{run.id}</H4>
                <KV k="Note" v={run.note} />
                <KV k="Lowest cash" v={fmt(run.res.min)} />
                <KV
                  k="Buffer breach"
                  v={run.res.dip < 0 ? "none" : dt(run.res.dip)}
                />
                <KV
                  k="Hash"
                  v={<span className="font-mono">{run.hash}</span>}
                />
                <KV
                  k="Assumptions"
                  v={
                    [
                      run.o.late ? "late +" + run.o.late + "d" : "",
                      run.o.cost ? "cost ×" + run.o.cost : "",
                      run.o.sales ? "sales ×" + run.o.sales : "",
                      Object.keys(run.o.sh || {}).length
                        ? Object.keys(run.o.sh || {}).length + " date shifts"
                        : "",
                    ]
                      .filter(Boolean)
                      .join(" · ") || "baseline"
                  }
                />
                <Note>
                  Same inputs give the same result. Replay recomputes this run
                  from its stored snapshot.
                </Note>
                <Btn small primary onClick={() => A.replayRun(run.id)}>
                  Replay run
                </Btn>
              </>
            )}
          </div>
        )
      }
    >
      <Section
        className="h-full"
        title="Audit trail"
        sub="Material changes, assumptions, imports, scenario runs, approvals and outcomes, newest first."
        right={
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value)}
            aria-label="Filter"
            className="h-8 rounded-lg border border-line bg-[#07132e] px-2 text-[12px]"
          >
            {kinds.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        }
        bodyClass="scroll-thin overflow-auto"
      >
        <ol className="m-0 list-none p-0">
          {list.map((a) => (
            <li key={a.id}>
              <RowBtn active={cur?.id === a.id} onClick={() => setSel(a.id)}>
                <span className="hidden w-32 shrink-0 text-[11px] text-mu md:block">
                  {time(a.ts)}
                </span>
                <Pill tone={tone(a.kind)} className="justify-center md:w-24">
                  {a.kind}
                </Pill>
                <span className="min-w-0 flex-1 truncate">{a.text}</span>
                {a.before !== undefined && (
                  <span className="hidden text-[11px] text-sub sm:block">
                    {fmt(a.before)} → {fmt(a.after ?? a.before)}
                  </span>
                )}
              </RowBtn>
            </li>
          ))}
        </ol>
        {!list.length && (
          <div className="p-4">
            <Empty>No changes recorded yet.</Empty>
          </div>
        )}
      </Section>
    </Workspace>
  )
}
