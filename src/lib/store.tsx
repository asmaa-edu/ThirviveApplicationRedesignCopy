import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"
import {
  BASE,
  BIZ,
  H,
  RC,
  SC,
  TASKS,
  dt,
  fmt,
  hs,
  makeModel,
  type Core,
  type Item,
  type Model,
  type SimOpts,
  type Task,
} from "./model"

export type ModuleId = "world" | "now" | "ahead" | "outlook" | "evidence" | "health" | "audit" | "scen" | "recovery" | "protect" | "actions" | "outcomes" | "conn" | "ai"

export interface AuditEntry {
  id: number
  ts: number
  kind: string
  text: string
  ents: string[]
  before?: number
  after?: number
  run?: number
}
export interface Run {
  id: number
  type: string
  note: string
  snap: Core
  o: SimOpts
  res: { safe: number min: number dip: number neg: number }
  hash: string
  ts: number
}
export interface Outcome {
  task: string
  n: string
  planned: string
  ok: boolean
  b: number
  a: number
  d: number
  amt?: number
}
export interface Sim {
  late: number
  cost: number
  sales: number
  sh: Record<string, number>
  preset: string
}

export interface State extends Core {
  bizName: string
  day: number
  appMode: "live" | "sim" | "replay"
  module: ModuleId
  sel: string | null
  panelOpen: boolean
  navOpen: boolean
  tasks: Task[]
  outcomes: Outcome[]
  audit: AuditEntry[]
  runs: Run[]
  PL: Record<string, boolean>
  rv3: boolean
  msg3: string
  chg: string
  csvPreview: boolean
  asks: { q: string a: string tools: string[] ts: number }[]
  sim: Sim
  focus: { k: string n: number }
  playing: boolean
  msgSetup: string
  toast: { m: string n: number }
}

export const ROUTES: Record<ModuleId, string> = {
  world: "cash-world",
  now: "cash-now",
  ahead: "cash-ahead",
  outlook: "strategic-outlook",
  evidence: "evidence",
  health: "data-health",
  audit: "audit",
  scen: "scenarios",
  recovery: "revenue-recovery",
  protect: "protection",
  actions: "actions",
  outcomes: "outcomes",
  conn: "connections",
  ai: "ai-mcp",
}
const fromHash = (): ModuleId | null => {
  if (typeof window === "undefined") return null
  const slug = window.location.hash.replace(/^#\/?/, "")
  return (
    (Object.keys(ROUTES) as ModuleId[]).find((k) => ROUTES[k] === slug) || null
  )
}

const SK = "thirvive_proto_v1"
const SK2 = "thirvive_shell_v1"
const SIM0: Sim = { late: 0, cost: 1, sales: 1, sh: {}, preset: "" }

function fresh(): State {
  return {
    O0: 40000,
    B0: 30000,
    S0: 1500,
    bi: 0,
    items: BASE.map((x) => ({ ...x })),
    fog: true,
    mode: "safe",
    bizName: "Nile Bakehouse",
    day: 0,
    appMode: "live",
    module: fromHash() || "world",
    sel: null,
    panelOpen: typeof window !== "undefined" ? window.innerWidth >= 1100 : true,
    navOpen: typeof window !== "undefined" ? window.innerWidth >= 1536 : true,
    tasks: TASKS.map((t) => ({ ...t })),
    outcomes: [],
    audit: [
      {
        id: 1,
        ts: Date.now(),
        kind: "Import",
        text: "Sample Cash Path loaded for Nile Bakehouse",
        ents: ["Cash Core"],
      },
    ],
    runs: [],
    PL: {},
    rv3: false,
    msg3: "",
    chg: "",
    csvPreview: false,
    asks: [],
    sim: { ...SIM0 },
    focus: { k: "home", n: 0 },
    playing: false,
    msgSetup: "",
    toast: { m: "", n: 0 },
  }
}

function load(): State {
  const s = fresh()
  try {
    const d = JSON.parse(localStorage.getItem(SK) || "null")
    if (d && Array.isArray(d.items)) {
      s.O0 = +d.O0 || s.O0
      s.B0 = +d.B0 || s.B0
      s.S0 = +d.S0 || s.S0
      s.bizName = d.nm || s.bizName
      // Merge recurrence/freshness metadata for sample records saved by Prototype 7.
      s.items = d.items.map((x: Item) => ({
        ...BASE.find((b) => b.id === x.id),
        ...x,
      }))
      s.fog = !!d.fog
    }
    const e = JSON.parse(localStorage.getItem(SK2) || "null")
    if (e) {
      if (Array.isArray(e.tasks))
        s.tasks = e.tasks.map((t: Task) =>
          t.s === "Executing" ? { ...t, s: "Executed" } : t,
        )
      if (Array.isArray(e.outcomes)) s.outcomes = e.outcomes
      if (Array.isArray(e.audit) && e.audit.length) s.audit = e.audit
      if (Array.isArray(e.runs)) s.runs = e.runs
      if (e.PL) s.PL = e.PL
      s.rv3 = !!e.rv3
      if (Array.isArray(e.asks)) s.asks = e.asks
    }
  } catch {
    /* ignore corrupt storage */
  }
  return s
}

export const bizNames = (st: State) =>
  BIZ.map((b, i) => (i === 0 ? st.bizName : b.n))
export const simOpts = (st: State): SimOpts => ({
  late: st.sim.late || 0,
  cost: st.sim.cost !== 1 ? st.sim.cost : undefined,
  sales: st.sim.sales !== 1 ? st.sim.sales : undefined,
  sh: st.sim.sh,
})
export const planOpts = (st: State, m: Model): SimOpts => ({
  add: RC.filter((r) => st.PL[r.id]).map((r) => ({ d: r.d, a: r.a * m.K })),
  sh: st.PL.p1 ? { o2: 7 } : {},
})
export const isSimDirty = (s: Sim) =>
  !!(s.late || s.cost !== 1 || s.sales !== 1 || Object.keys(s.sh).length)

type Ctx = ReturnType<typeof useBuild>
const C = createContext<Ctx | null>(null)

function useBuild() {
  const [st, setSt] = useState<State>(load)
  const ref = useRef(st)
  ref.current = st
  const m = useMemo(
    () => makeModel(st),
    [st.O0, st.B0, st.S0, st.bi, st.items, st.fog, st.mode],
  )
  /** Scenario options when Simulate mode is active; Live and Replay always use real data. */
  const o = useMemo<SimOpts>(
    () => (st.appMode === "sim" ? simOpts(st) : {}),
    [st.appMode, st.sim],
  )

  const up = useCallback((f: (d: State) => void) => {
    setSt((p) => {
      const d: State = structuredClone(p)
      f(d)
      return d
    })
  }, [])

  const audit = (
    d: State,
    kind: string,
    text: string,
    ents: string[],
    before?: number,
    after?: number,
    run?: number,
  ) => {
    d.audit.unshift({
      id: (d.audit[0]?.id || 0) + 1,
      ts: Date.now(),
      kind,
      text,
      ents,
      before,
      after,
      run,
    })
  }
  const safeOf = (d: State, o2: SimOpts = {}) =>
    makeModel(d).statsX("safe", o2).safe
  const toast = (d: State, msg: string) => {
    d.toast = { m: msg, n: d.toast.n + 1 }
  }

  // Persist (Prototype 7 storage key retained).
  useEffect(() => {
    try {
      localStorage.setItem(
        SK,
        JSON.stringify({
          O0: st.O0,
          B0: st.B0,
          S0: st.S0,
          nm: st.bizName,
          items: st.items,
          fog: st.fog,
        }),
      )
      localStorage.setItem(
        SK2,
        JSON.stringify({
          tasks: st.tasks,
          outcomes: st.outcomes,
          audit: st.audit.slice(0, 80),
          runs: st.runs.slice(-30),
          PL: st.PL,
          rv3: st.rv3,
          asks: st.asks.slice(-20),
        }),
      )
    } catch {
      /* storage unavailable */
    }
  }, [st])

  // Hash routes (#/cash-now …) so every workspace has its own URL and browser back/forward works.
  useEffect(() => {
    const slug = "#/" + ROUTES[st.module]
    if (window.location.hash !== slug) window.location.hash = slug
  }, [st.module])
  useEffect(() => {
    const f = () => {
      const k = fromHash()
      if (k && k !== ref.current.module)
        up((d) => {
          d.module = k
          if (k !== "world") d.sel = null
        })
    }
    window.addEventListener("hashchange", f)
    return () => window.removeEventListener("hashchange", f)
  }, [up])

  // Timeline playback (Live / Simulate: today → day 30; Replay: day −14 → today).
  useEffect(() => {
    if (!st.playing) return
    const iv = setInterval(() => {
      up((d) => {
        const end = d.appMode === "replay" ? 0 : H
        if (d.day >= end) {
          d.playing = false
          if (d.appMode === "replay") toast(d, "Replay finished at today")
          return
        }
        d.day += 1
        const s = makeModel(d).statsX(
          d.mode,
          d.appMode === "sim" ? simOpts(d) : {},
        )
        if (d.appMode !== "replay" && s.dip === d.day) {
          d.playing = false
          d.sel = "core"
          d.panelOpen = true
          d.focus = { k: "core", n: d.focus.n + 1 }
          toast(
            d,
            "Pressure zone: cash falls below your buffer on " + dt(s.dip),
          )
        }
      })
    }, 450)
    return () => clearInterval(iv)
  }, [st.playing, up])

  const A = {
    nav: (k: ModuleId) =>
      up((d) => {
        d.module = k
        if (k !== "world") d.sel = null
      }),
    select: (id: string | null, focus = true) =>
      up((d) => {
        d.sel = id
        if (id) d.panelOpen = true
        if (focus) d.focus = { k: id || "home", n: d.focus.n + 1 }
      }),
    focus: (k: string) =>
      up((d) => {
        d.focus = { k, n: d.focus.n + 1 }
      }),
    panel: (v?: boolean) =>
      up((d) => {
        d.panelOpen = v ?? !d.panelOpen
      }),
    navToggle: () =>
      up((d) => {
        d.navOpen = !d.navOpen
      }),
    setDay: (v: number) =>
      up((d) => {
        d.day = v
        d.playing = false
      }),
    play: () =>
      up((d) => {
        if (d.playing) {
          d.playing = false
          return
        }
        if (d.appMode === "replay") {
          if (d.day >= 0) d.day = -14
        } else if (d.day >= H) d.day = 0
        d.playing = true
      }),
    basis: (v: "safe" | "exp") =>
      up((d) => {
        d.mode = v
      }),
    appMode: (v: State["appMode"]) =>
      up((d) => {
        d.appMode = v
        d.playing = false
        if (v === "live") d.day = 0
        if (v === "replay") {
          d.day = -14
          d.playing = true
        }
        if (v === "sim") {
          d.day = 0
          if (!isSimDirty(d.sim)) {
            d.sim = ({ ...SIM0, ...SC.late.o, sh: {}, preset: "late" } as Sim)
          }
        }
      }),
    biz: (i: number) =>
      up((d) => {
        d.bi = i
        d.day = 0
        audit(d, "Context", "Switched business to " + bizNames(d)[i], [
          bizNames(d)[i],
        ])
      }),
    toast: (msg: string) => up((d) => toast(d, msg)),

    // Data Health (Prototype 7 fix()).
    fix: (k: string) =>
      up((d) => {
        if (k === "csv") {
          d.csvPreview = true
          return
        }
        if (k === "csvx") {
          d.csvPreview = false
          return
        }
        const md = makeModel(d)
        const open_ = (s: State) =>
          (s.fog ? 1 : 0) +
          (s.items.find((x) => x.id === "i2")?.c === "likely" ? 1 : 0) +
          (s.items.find((x) => x.id === "i3")?.c === "uncertain" ? 1 : 0)
        const b = md.stats("safe").safe,
          o0 = open_(d)
        let text = ""
        if (k === "tax") {
          d.fog = false
          text = "Tax payment added to the Cash Path (PAY-0124)"
        } else if (k === "i2" || k === "i3") {
          const x = d.items.find((q) => q.id === k)
          if (x) {
            x.c = "committed"
            x.seen = 0
            text = x.n + " confirmed as committed"
          }
        } else if (k === "csvgo") {
          d.items.push(
            {
              id: "i4",
              t: "in",
              n: "Bakery wholesale invoice",
              r: "CSV-12",
              a: 14000,
              d: 16,
              c: "likely",
              seen: 0,
            },
            {
              id: "o5",
              t: "out",
              n: "Packaging supplier",
              r: "CSV-14",
              a: 6000,
              d: 18,
              c: "committed",
              seen: 0,
            },
          )
          d.csvPreview = false
          text =
            "Imported 2 ready records from sample-invoices.csv (1 held: no date)"
        }
        const a = safeOf(d)
        d.chg = `Safe to spend ${fmt(b)} to ${fmt(a)} · open findings ${o0} to ${open_(d)}${
          a < b ? " · more complete data made the outlook tighter" : ""
        }`
        audit(
          d,
          k === "csvgo" ? "Import" : "Data change",
          text,
          [k === "csvgo" ? "CSV-12, CSV-14" : k],
          b,
          a,
        )
      }),

    // Revenue Recovery + Protection plan (Prototype 7 planTog / handoff).
    planTog: (k: string) =>
      up((d) => {
        if (k === "rv3") {
          d.rv3 = true
          audit(d, "Evidence", "Sunrise Cafe delivery confirmed by owner", [
            "r3",
          ])
        } else d.PL[k] = !d.PL[k]
        d.msg3 = ""
      }),
    handoff: () =>
      up((d) => {
        const K = BIZ[d.bi].k
        RC.forEach((r) => {
          if (d.PL[r.id] && !d.tasks.some((t) => t.id === "h" + r.id))
            d.tasks.push({
              id: "h" + r.id,
              n:
                (r.k === "Collect"
                  ? "Chase "
                  : r.k === "Bill"
                    ? "Send invoice to "
                    : "Request deposit from ") + r.n.split(" · ")[0],
              e:
                "Customer commits " +
                fmt(r.a * K) +
                " by " +
                dt(r.d) +
                " (likely)",
              add: {
                id: "x" + r.id,
                t: "in",
                n: r.n,
                r: "REC-" + r.id.toUpperCase(),
                a: r.a,
                d: r.d,
                c: "likely",
                seen: 0,
              },
              s: "Prepared",
              src: "plan",
            })
        })
        if (d.PL.p1 && !d.tasks.some((t) => t.id === "hp1"))
          d.tasks.push({
            id: "hp1",
            n: "Ask supplier to move the flour payment",
            e: "Payment moves 7 days later",
            item: "o2",
            shift: 7,
            s: "Prepared",
            src: "plan",
          })
        d.msg3 =
          "Handed off to Actions. Nothing is sent from Thirvive: you carry out each action."
        audit(
          d,
          "Plan",
          "Selected plan handed off to Actions (" +
            Object.keys(d.PL).filter((q) => d.PL[q]).length +
            " items)",
          Object.keys(d.PL).filter((q) => d.PL[q]),
        )
      }),

    // Action lifecycle: Prepared → Awaiting approval → Approved → Executing → Executed → Verified | Failed.
    advance: (id: string) => {
      const t0 = ref.current.tasks.find((q) => q.id === id)
      if (!t0) return
      up((d) => {
        const t = d.tasks.find((q) => q.id === id)!
        const nx: Partial<Record<Task["s"], Task["s"]>> = {
          Prepared: "Awaiting approval",
          "Awaiting approval": "Approved",
          Approved: "Executing",
        }
        const n = nx[t.s]
        if (!n) return
        t.s = n
        if (n === "Executing") {
          t.startedAt = Date.now()
          const it = d.items.find((x) => x.id === t.item)
          d.focus = { k: it ? it.id : "cust", n: d.focus.n + 1 }
          toast(d, "Forklift dispatched: " + t.n)
        }
        audit(d, "Action", t.n + " → " + n, [t.item || t.add?.r || t.id])
      })
      if (t0.s === "Approved")
        setTimeout(
          () =>
            up((d) => {
              const t = d.tasks.find((q) => q.id === id)
              if (t && t.s === "Executing") {
                t.s = "Executed"
                toast(
                  d,
                  "Executed: " +
                    t.n +
                    ". Awaiting a confirmed outcome before the Cash Path changes.",
                )
              }
            }),
          3800,
        )
    },
    cancel: (id: string) =>
      up((d) => {
        const t = d.tasks.find((q) => q.id === id)
        if (t) {
          t.s = "Cancelled"
          audit(d, "Action", t.n + " cancelled", [t.id])
        }
      }),
    outcome: (id: string, ok: boolean) =>
      up((d) => {
        const t = d.tasks.find((q) => q.id === id)
        if (!t || t.s !== "Executed") return
        const b = safeOf(d)
        if (ok) {
          if (t.add) d.items.push({ ...t.add })
          else {
            const it = d.items.find((i) => i.id === t.item)
            if (it) it.d = Math.max(0, Math.min(H, it.d + (t.shift || 0)))
          }
        }
        const a = safeOf(d)
        t.s = ok ? "Verified" : "Failed"
        d.outcomes.push({
          task: t.id,
          n: t.n,
          planned: t.e,
          ok,
          b,
          a,
          d: d.day,
          amt: t.add ? t.add.a * BIZ[d.bi].k : undefined,
        })
        audit(
          d,
          "Outcome",
          t.n +
            (ok
              ? " verified: counterparty confirmed"
              : " failed: no confirmation, Cash Path unchanged"),
          [t.item || t.add?.r || t.id],
          b,
          a,
        )
        toast(
          d,
          ok
            ? "Outcome verified: " + t.e
            : "Outcome recorded as failed. Nothing changed in your Cash Path.",
        )
      }),

    // Setup / manual data (Prototype 7).
    saveSetup: (v: {
      name: string
      o: number | null
      b: number | null
      s: number | null
    }) =>
      up((d) => {
        const b = safeOf(d)
        d.bizName = v.name.trim() || d.bizName
        if (v.o !== null) d.O0 = v.o
        if (v.b !== null && v.b >= 0) d.B0 = v.b
        if (v.s !== null && v.s >= 0) d.S0 = v.s
        d.bi = 0
        d.msgSetup = "Updated. The world now uses your numbers."
        audit(
          d,
          "Assumption",
          "Cash Path essentials updated (opening cash, buffer, daily sales)",
          ["Cash Core", "Sales"],
          b,
          safeOf(d),
        )
      }),
    addItem: (v: {
      n: string
      a: number
      d: number
      t: "in" | "out"
      c: Item["c"]
    }) =>
      up((d) => {
        if (!v.n || !(v.a > 0) || !(v.d >= 0 && v.d <= H)) {
          d.msgSetup =
            "Enter a name, an amount above 0, and 0 to 30 days from today."
          return
        }
        const b = safeOf(d)
        const id = "u" + Date.now()
        d.items.push({
          id,
          t: v.t,
          n: v.n,
          r: "USER-" + (d.items.length + 1),
          a: v.a,
          d: v.d,
          c: v.t === "out" ? "committed" : v.c,
          seen: 0,
        })
        d.bi = 0
        d.msgSetup = "Added."
        audit(
          d,
          "Data change",
          "Owner added " +
            (v.t === "in" ? "money in" : "money out") +
            ": " +
            v.n +
            " " +
            fmt(v.a),
          [id],
          b,
          safeOf(d),
        )
      }),
    removeItem: (id: string) =>
      up((d) => {
        const x = d.items.find((q) => q.id === id)
        const b = safeOf(d)
        d.items = d.items.filter((q) => q.id !== id)
        audit(d, "Data change", "Removed " + (x?.n || id), [id], b, safeOf(d))
      }),
    resetAll: () =>
      up((d) => {
        const f = fresh()
        Object.assign(d, f, { module: d.module, navOpen: d.navOpen })
      }),

    // Simulation.
    setSim: (p: Partial<Sim>) =>
      up((d) => {
        d.sim = { ...d.sim, ...p, preset: p.preset ?? "" }
      }),
    preset: (k: string) =>
      up((d) => {
        d.sim = ({ ...SIM0, sh: {}, ...(SC[k]?.o || {}), preset: k } as Sim)
        if (d.appMode !== "sim") {
          d.appMode = "sim"
          d.day = 0
        }
      }),
    shiftItem: (id: string, by: number) =>
      up((d) => {
        d.sim.sh = { ...d.sim.sh, [id]: (d.sim.sh[id] || 0) + by }
        d.sim.preset = ""
        if (d.appMode !== "sim") {
          d.appMode = "sim"
          d.day = 0
          toast(
            d,
            "Switched to Simulate. What-if only: your real data does not change.",
          )
        }
      }),
    resetSim: () =>
      up((d) => {
        d.sim = { ...SIM0, sh: {} }
      }),
    saveRun: (note: string, o2?: SimOpts) =>
      up((d) => {
        const md = makeModel(d)
        const oo = o2 || simOpts(d)
        const r = md.statsX("safe", oo)
        const snap: Core = {
          O0: d.O0,
          B0: d.B0,
          S0: d.S0,
          bi: d.bi,
          items: structuredClone(d.items),
          fog: d.fog,
          mode: "safe",
        }
        const id = 104 + d.runs.length
        d.runs.push({
          id,
          type: "Scenario",
          note,
          snap,
          o: structuredClone(oo),
          res: { safe: r.safe, min: r.min, dip: r.dip, neg: r.neg },
          hash: hs(JSON.stringify([snap, oo])),
          ts: Date.now(),
        })
        audit(
          d,
          "Scenario run",
          "Decision run #" + id + " saved: " + note,
          ["Cash Path"],
          md.statsX("safe", {}).safe,
          r.safe,
          id,
        )
        toast(d, "Decision run #" + id + " saved as a private scenario")
      }),
    replayRun: (id: number) =>
      up((d) => {
        const r = d.runs.find((x) => x.id === id)
        if (!r) return
        const n = makeModel(r.snap).statsX("safe", r.o)
        const same = n.min === r.res.min && n.dip === r.res.dip
        audit(
          d,
          "Replay",
          "Run #" +
            id +
            " replayed from snapshot: " +
            (same ? "identical result" : "result differs"),
          ["Run #" + id],
          undefined,
          undefined,
          id,
        )
        toast(
          d,
          same
            ? "Run #" + id + " replayed: identical result, hash " + r.hash
            : "Run #" + id + " differs from its stored result",
        )
      }),

    ask: (q: string) =>
      up((d) => {
        q = q.trim()
        if (!q) return
        const r = answer(d, q)
        d.asks.push({ q, a: r.a, tools: r.tools, ts: Date.now() })
      }),
  }

  return { st, m, o, A }
}

/** Prototype 7 answer(): answers only from the Cash Path, Sure money only, with sources. */
function answer(st: State, q: string) {
  const m = makeModel(st),
    t = q.toLowerCase(),
    sS = m.stats("safe"),
    src = " (Sure money only)"
  if (/why|tight|short|low|dip|buffer/.test(t)) {
    if (sS.dip < 0)
      return {
        a: `Nothing is tight in the next 30 days if only sure money arrives. Your lowest cash is ${fmt(sS.min)}, above your buffer of ${fmt(m.BUF)}.`,
        tools: ["get_cash_now", "explain_cash_pressure"],
      }
    const d = sS.dip,
      o = m.live().filter((x) => x.t === "out" && x.d <= d),
      i = m
        .live()
        .filter((x) => x.t === "in" && x.d <= d && x.c === "committed")
    const l = (a: Item[]) =>
      a.map((x) => x.n + " " + fmt(m.A(x)) + " [" + x.r + "]").join(", ") ||
      "none"
    return {
      a: `On ${dt(d)} cash drops to ${fmt(m.cash(d, "safe"))}, below your buffer of ${fmt(m.BUF)}${src}. Payments out by then: ${l(o)}. Sure money in: ${l(i)}.`,
      tools: ["get_cash_ahead", "explain_cash_pressure"],
    }
  }
  if (/payroll|salar|wage/.test(t)) {
    const p = m.live().find((x) => /payroll/i.test(x.n) && x.t === "out")
    if (!p)
      return {
        a: "I cannot find a payroll payment in your Cash Path. Add one in Connections → Manual entry and ask again.",
        tools: ["get_cash_now"],
      }
    const c = m.cash(p.d, "safe")
    return {
      a: `Payroll of ${fmt(m.A(p))} is due ${dt(p.d)} [${p.r}]. After it you would have ${fmt(c)}${src}, which is ${
        c >= m.BUF ? "above" : "below"
      } your buffer of ${fmt(m.BUF)}.`,
      tools: ["get_cash_now", "get_cash_ahead"],
    }
  }
  if (/spend|afford|safe/.test(t))
    return {
      a: `You can safely spend ${fmt(sS.safe)} today and stay above your buffer for 30 days${src}.`,
      tools: ["get_cash_now"],
    }
  if (/owed|recover|collect|overdue/.test(t)) {
    const ok = RC.filter((r) => !("rv" in r)),
      w = RC.filter((r) => "rv" in r && !st.rv3)
    return {
      a: `Recoverable now: ${fmt(ok.reduce((a, r) => a + r.a * m.K, 0))} across ${ok.length} items, plus ${fmt(w.reduce((a, r) => a + r.a * m.K, 0))} that needs review. Open Revenue Recovery to add them to a plan.`,
      tools: ["get_recovery_opportunities"],
    }
  }
  if (/change|different|happen/.test(t)) {
    const L = st.outcomes
    return {
      a:
        st.chg ||
        (L.length
          ? `${L.length} outcome(s) recorded. Latest: ${L[L.length - 1].n}, safe to spend ${fmt(L[L.length - 1].b)} to ${fmt(L[L.length - 1].a)}.`
          : "Nothing has changed yet in this session."),
      tools: ["get_action_status", "get_audit_log"],
    }
  }
  return {
    a: "I cannot conclude that from your Cash Path data. Try: why is cash tight, can I afford payroll, how much can I safely spend, what is owed to me, or what changed.",
    tools: [],
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const v = useBuild()
  return <C.Provider value={v}>{children}</C.Provider>
}
export function useStore() {
  const v = useContext(C)
  if (!v) throw new Error("StoreProvider missing")
  return v
}
