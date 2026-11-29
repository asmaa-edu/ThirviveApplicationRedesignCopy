// Thirvive financial model.
// Core 30-day logic (cash, stats, cashX, statsX, recovery, scenarios) is ported 1:1 from Prototype 7.
// Extended horizons (13 weeks, 12 months, 36 months) only ADD clearly-labelled recurring assumptions
// after day 30, so every figure inside the 30-day Cash Path stays identical to Prototype 7.

export type Conf = "committed" | "likely" | "uncertain"
export type Flow = "in" | "out"
export type Zone = "cust" | "supp" | "pay" | "tax" | "fin"

export interface Item {
  id: string
  t: Flow
  n: string
  r: string
  a: number
  d: number
  c: Conf
  hid?: 1
  /** Recurrence period in days, only projected beyond the 30-day Cash Path (assumption). */
  rec?: number
  /** Days since the source record was last seen (freshness, sample data). */
  seen?: number
}

export interface PastItem {
  id: string
  t: Flow
  n: string
  r: string
  a: number
  d: number
}

export const H = 30
export const BIZ = [
  { n: "Nile Bakehouse", c: "NB", k: 1 },
  { n: "Cairo Coffee Roasters", c: "CR", k: 1.7 },
  { n: "Delta Fresh Foods", c: "DF", k: 0.6 },
]

export const BASE: Item[] = [
  {
    id: "i1",
    t: "in",
    n: "Grand Hotel catering invoice",
    r: "INV-2051",
    a: 25000,
    d: 5,
    c: "committed",
    seen: 1,
  },
  {
    id: "i2",
    t: "in",
    n: "Cafe chain weekly order",
    r: "INV-2064",
    a: 18000,
    d: 12,
    c: "likely",
    seen: 6,
  },
  {
    id: "i3",
    t: "in",
    n: "Corporate event deposit",
    r: "INV-2079",
    a: 30000,
    d: 21,
    c: "uncertain",
    seen: 42,
  },
  {
    id: "o1",
    t: "out",
    n: "Payroll",
    r: "PAY-0108",
    a: 30000,
    d: 8,
    c: "committed",
    rec: 30,
    seen: 2,
  },
  {
    id: "o2",
    t: "out",
    n: "Flour and supplies",
    r: "PAY-0110",
    a: 12000,
    d: 10,
    c: "likely",
    rec: 30,
    seen: 9,
  },
  {
    id: "o3",
    t: "out",
    n: "Bakery rent",
    r: "PAY-0114",
    a: 15000,
    d: 14,
    c: "committed",
    rec: 30,
    seen: 3,
  },
  {
    id: "o4",
    t: "out",
    n: "Tax payment",
    r: "PAY-0124",
    a: 9000,
    d: 24,
    c: "committed",
    hid: 1,
    rec: 90,
    seen: 0,
  },
]

/** Settled history used by Replay. These are already reflected in opening cash (they never change d >= 0). */
export const PAST: PastItem[] = [
  {
    id: "p0",
    t: "out",
    n: "Packaging and supplies paid",
    r: "BNK-7702",
    a: 18000,
    d: -12,
  },
  {
    id: "p1",
    t: "in",
    n: "Cafe chain order paid",
    r: "BNK-7711",
    a: 8000,
    d: -11,
  },
  {
    id: "p2",
    t: "in",
    n: "Grand Hotel deposit received",
    r: "BNK-7720",
    a: 12000,
    d: -9,
  },
  {
    id: "p3",
    t: "out",
    n: "Flour and supplies paid",
    r: "BNK-7734",
    a: 11000,
    d: -6,
  },
  { id: "p4", t: "out", n: "Utilities paid", r: "BNK-7741", a: 4000, d: -3 },
]

export const RC = [
  {
    id: "r1",
    k: "Collect",
    n: "Bayt Restaurant · INV-1988",
    s: "9 days overdue, no payment recorded",
    a: 20000,
    d: 7,
    ev: "Invoice INV-1988 issued 9 days past its due date; no matching bank receipt.",
  },
  {
    id: "r2",
    k: "Deposit",
    n: "Nile Corporate · event deposit",
    s: "Deposit due, not yet requested",
    a: 16000,
    d: 11,
    ev: "Signed event booking; deposit clause not yet invoiced.",
  },
  {
    id: "r3",
    k: "Bill",
    n: "Sunrise Cafe · delivery",
    s: "Delivered, but no invoice found",
    a: 12000,
    d: 9,
    rv: 1,
    ev: "Delivery note exists; no invoice found. Needs delivery confirmation.",
  },
] as const
export type RcItem = typeof RC[number]

export type TaskStatus = "Prepared" | "Awaiting approval" | "Approved" | "Executing" | "Executed" | "Verified" | "Failed" | "Cancelled"
export interface Task {
  id: string
  n: string
  e: string
  item?: string
  shift?: number
  add?: Item
  s: TaskStatus
  src: "suggested" | "plan"
  startedAt?: number
  note?: string
}

export const TASKS: Task[] = [
  {
    id: "t1",
    n: "Send reminder to Cafe chain",
    item: "i2",
    shift: -3,
    e: "Order arrives 3 days sooner",
    s: "Prepared",
    src: "suggested",
  },
  {
    id: "t2",
    n: "Ask supplier for 3 more days",
    item: "o2",
    shift: 3,
    e: "Flour payment moves 3 days later",
    s: "Prepared",
    src: "suggested",
  },
  {
    id: "t3",
    n: "Ask Grand Hotel to pay early",
    item: "i1",
    shift: -2,
    e: "Invoice arrives 2 days sooner",
    s: "Prepared",
    src: "suggested",
  },
]

export interface SimOpts {
  late?: number
  cost?: number
  sales?: number
  sh?: Record<string, number>
  add?: { d: number a: number }[]
  /** Monthly sales multipliers applied only beyond day 30 (assumption). */
  season?: number[]
}

export const SC: Record<string, { n: string o: SimOpts w: string }> = {
  late: {
    n: "Customers pay 14 days late",
    o: { late: 14 },
    w: "Money you expect in arrives 14 days later, so less of it lands inside the next 30 days.",
  },
  cost: {
    n: "Costs rise 10%",
    o: { cost: 1.1 },
    w: "Every payment going out is 10% larger.",
  },
  sales: {
    n: "Daily sales fall 15%",
    o: { sales: 0.85 },
    w: "Daily sales add 15% less to the vault each day.",
  },
}

export const SEASON_SAMPLE = [
  1, 0.95, 1.2, 1.25, 0.9, 0.85, 0.85, 0.9, 1, 1.05, 1.1, 1.3,
]

export const fmt = (n: number) => Math.round(n).toLocaleString("en-US")
export const sh = (v: number) => {
  const s = v < 0 ? "−" : ""
  v = Math.abs(v)
  return (
    s +
    (v >= 1e6
      ? (v / 1e6).toFixed(1) + "M"
      : v >= 1e3
        ? Math.round(v / 1e3) + "k"
        : String(Math.round(v)))
  )
}
export const dt = (d: number) =>
  new Date(2026, 9, 5 + Math.round(d)).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  })
export const mon = (m: number) =>
  new Date(2026, 9 + m, 1).toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
  })
export const lab = (c: Conf) =>
  ({ committed: "Committed", likely: "Likely", uncertain: "Uncertain" })[c]

export const zoneOf = (x: { id: string t: Flow }): Zone => {
  if (x.id === "o1") return "pay"
  if (x.id === "o4") return "tax"
  return x.t === "in" ? "cust" : "supp"
}

export interface Core {
  O0: number
  B0: number
  S0: number
  bi: number
  items: Item[]
  fog: boolean
  mode: "safe" | "exp"
}

export type Stats = {
  safe: number
  dip: number
  neg: number
  min: number
  minAt: number
}

export function makeModel(st: Core) {
  const K = BIZ[st.bi].k
  const OPEN = st.O0 * K
  const BUF = st.B0 * K
  const SALES = st.S0 * K
  const A = (x: { a: number }) => x.a * K
  const live = () => st.items.filter((x) => !(x.hid && st.fog))
  const counts = (x: Item, m = st.mode) =>
    x.t === "out" || x.c === "committed" || (m === "exp" && x.c === "likely")

  /** Sales accumulated from day 0 to day d (season applies beyond the 30-day Cash Path only). */
  const salesTo = (d: number, o: SimOpts) => {
    const k = o.sales ?? 1
    if (d <= H || !o.season) return SALES * k * d
    let s = SALES * k * H
    for (let t = H + 1; t <= d; t++)
      s += SALES * k * o.season[Math.floor(t / 30) % 12]
    return s
  }

  /** Prototype 7 cashX, extended: recurring instances are added only for days beyond H. */
  function cashX(d: number, m: "safe" | "exp" = st.mode, o: SimOpts = {}) {
    if (d < 0) return cashPast(d)
    let c = OPEN + salesTo(d, o)
    live().forEach((x) => {
      const dd =
        x.d +
        (o.late && x.t === "in" ? o.late : 0) +
        ((o.sh && o.sh[x.id]) || 0)
      const a = A(x) * (o.cost && x.t === "out" ? o.cost : 1)
      if (!counts(x, m)) return
      if (dd <= d) c += x.t === "in" ? a : -a
      if (x.rec && d > H) {
        for (let q = dd + x.rec; q <= d; q += x.rec)
          if (q > H) c += x.t === "in" ? a : -a
      }
    })
    ;(o.add || []).forEach((q) => {
      if (q.d <= d) c += q.a
    })
    return c
  }
  const cash = (d: number, m: "safe" | "exp" = st.mode) => cashX(d, m, {})

  function cashPast(d: number) {
    let c = OPEN - SALES * -d
    PAST.forEach((p) => {
      if (p.d > d) c += p.t === "in" ? -A(p) : A(p)
    })
    return c
  }

  function statsX(m: "safe" | "exp" = st.mode, o: SimOpts = {}, n = H): Stats {
    let mn = 1e12,
      minAt = 0,
      dip = -1,
      neg = -1
    for (let d = 0; d <= n; d++) {
      const c = cashX(d, m, o)
      if (c < mn) {
        mn = c
        minAt = d
      }
      if (dip < 0 && c < BUF) dip = d
      if (neg < 0 && c < 0) neg = d
    }
    return { safe: Math.max(0, mn - BUF), dip, neg, min: mn, minAt }
  }
  const stats = (m: "safe" | "exp" = st.mode) => statsX(m, {})

  const wk = (t: Flow, day: number) =>
    live()
      .filter((x) => x.t === t && x.d <= day + 7 && x.d >= day)
      .reduce((s, x) => s + A(x), 0)

  function status(o: SimOpts = {}) {
    const s = statsX("safe", o)
    return s.neg >= 0 ? "ACTION NEEDED" : s.dip >= 0 ? "WATCH" : "SAFE"
  }

  /** Map pressure level at a given day (Prototype 8 levels, driven by the Prototype 7 Cash Path). */
  function level(
    day: number,
    o: SimOpts = {},
  ): "safe" | "watch" | "pressure" | "critical" {
    if (cashX(day, st.mode, o) < 0) return "critical"
    let b = -1
    for (let d = Math.max(0, Math.ceil(day)); d <= H; d++)
      if (cashX(d, st.mode, o) < BUF) {
        b = d
        break
      }
    return b < 0 || b - day > 14 ? "safe" : b - day > 5 ? "watch" : "pressure"
  }

  /** Every cash event instance between days [a, b] including recurring projections. */
  function events(a: number, b: number, o: SimOpts = {}) {
    const out: {
      x: Item
      d: number
      amt: number
      rec: boolean
      counted: boolean
    }[] = []
    live().forEach((x) => {
      const dd =
        x.d +
        (o.late && x.t === "in" ? o.late : 0) +
        ((o.sh && o.sh[x.id]) || 0)
      const amt = A(x) * (o.cost && x.t === "out" ? o.cost : 1)
      if (dd >= a && dd <= b)
        out.push({ x, d: dd, amt, rec: false, counted: counts(x) })
      if (x.rec)
        for (let q = dd + x.rec; q <= b; q += x.rec)
          if (q > H && q >= a)
            out.push({ x, d: q, amt, rec: true, counted: counts(x) })
    })
    return out.sort((p, q) => p.d - q.d)
  }

  return {
    K,
    OPEN,
    BUF,
    SALES,
    A,
    live,
    counts,
    cash,
    cashX,
    stats,
    statsX,
    wk,
    status,
    level,
    events,
    cashPast,
  }
}
export type Model = ReturnType<typeof makeModel>

/** FNV-1a hash used by Prototype 8 decision runs. */
export const hs = (s: string) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0).toString(16).padStart(8, "0")
}
