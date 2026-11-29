import { useEffect, useMemo, useRef, useState } from "react"
import Icon from "./Icon"
import { Seg } from "./ui"
import { BIZ, dt, fmt, H, RC } from "../lib/model"
import { bizNames, useStore, type ModuleId } from "../lib/store"

export const NAV: { g: string items: { k: ModuleId l: string i: string }[] }[] =
  [
    {
      g: "Operate",
      items: [
        { k: "world", l: "Cash World", i: "world" },
        { k: "now", l: "Cash Now", i: "now" },
        { k: "ahead", l: "Cash Ahead", i: "ahead" },
        { k: "outlook", l: "Strategic Outlook", i: "outlook" },
      ],
    },
    {
      g: "Investigate",
      items: [
        { k: "evidence", l: "Evidence", i: "evidence" },
        { k: "health", l: "Data Health", i: "health" },
        { k: "audit", l: "Audit", i: "audit" },
      ],
    },
    {
      g: "Decide",
      items: [
        { k: "scen", l: "Scenarios", i: "scen" },
        { k: "recovery", l: "Revenue Recovery", i: "recovery" },
        { k: "protect", l: "Protection", i: "protect" },
      ],
    },
    {
      g: "Act and learn",
      items: [
        { k: "actions", l: "Actions", i: "actions" },
        { k: "outcomes", l: "Outcomes", i: "outcomes" },
        { k: "conn", l: "Connections", i: "conn" },
        { k: "ai", l: "AI / MCP", i: "ai" },
      ],
    },
  ]
export const TITLE = Object.fromEntries(
  NAV.flatMap((g) => g.items.map((i) => [i.k, i.l])),
) as Record<ModuleId, string>
/** Modules where Live / Simulate / Replay changes the workspace. */
const MODE_MODULES: ModuleId[] = ["world", "now", "ahead", "scen"]

export function Logo({ s = 26 }: { s?: number }) {
  return (
    <svg width={s} height={s * 1.1} viewBox="0 0 38 42" aria-hidden="true">
      <path d="M3 8l10-6 10 6v10L13 24 3 18z" fill="#2f7bff" />
      <path d="M13 24l10-6 10 6v10l-10 6-10-6z" fill="#22d3ee" />
      <path d="M13 2v22" stroke="#0b1d3f" strokeWidth="2" />
    </svg>
  )
}

export function Sidebar() {
  const { st, A } = useStore()
  const badge: Partial<Record<ModuleId, number>> = {
    health:
      (st.fog ? 1 : 0) +
      (st.items.find((x) => x.id === "i2")?.c === "likely" ? 1 : 0) +
      (st.items.find((x) => x.id === "i3")?.c === "uncertain" ? 1 : 0),
    actions: st.tasks.filter((t) =>
      ["Awaiting approval", "Executed"].includes(t.s),
    ).length,
  }
  const w = st.navOpen
  return (
    <nav
      className={
        "flex shrink-0 flex-col border-r border-line2 bg-gradient-to-b from-[#071027] to-[#050b1c] transition-[width] duration-300 " +
        (w ? "w-[200px]" : "w-[60px]")
      }
      aria-label="Modules"
    >
      <div
        className={
          "flex h-12 shrink-0 items-center gap-2 border-b border-line2 " +
          (w ? "px-4" : "justify-center")
        }
      >
        <Logo s={22} />
        {w && (
          <div className="leading-none">
            <div className="text-[17px] font-semibold tracking-tight">
              Thirvive
            </div>
            <div className="mt-0.5 text-[9.5px] text-mu">
              Cash Clarity. Real Decisions.
            </div>
          </div>
        )}
      </div>
      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto overflow-x-hidden py-2">
        {NAV.map((g) => (
          <div key={g.g} className="mb-2">
            {w ? (
              <div className="px-4 pt-1.5 pb-1 text-[9.5px] font-semibold tracking-[.12em] text-[#6f84b3] uppercase">
                {g.g}
              </div>
            ) : (
              <div className="mx-auto my-1.5 h-px w-6 bg-line2" />
            )}
            {g.items.map((n) => {
              const on = st.module === n.k
              return (
                <button
                  key={n.k}
                  type="button"
                  title={n.l}
                  aria-current={on ? "page" : undefined}
                  onClick={() => A.nav(n.k)}
                  className={
                    "relative mx-2 flex h-8 items-center gap-2.5 rounded-lg text-[12.5px] transition " +
                    (w ? "w-[184px] px-2.5 " : "w-11 justify-center ") +
                    (on
                      ? "bg-gradient-to-r from-[#1f63f2] to-[#1b4cc2] text-white shadow-[0_0_16px_#2f7bff55]"
                      : "text-[#c9d6f5] hover:bg-[#0e1c40]")
                  }
                >
                  <Icon n={n.i} s={17} />
                  {w && (
                    <span className="flex-1 truncate text-left">{n.l}</span>
                  )}
                  {!!badge[n.k] && (
                    <span
                      className={
                        w
                          ? "rounded-full bg-rd/90 px-1.5 text-[10px] font-bold text-white"
                          : "absolute top-1 right-1.5 size-2 rounded-full bg-rd"
                      }
                    >
                      {w ? badge[n.k] : ""}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        ))}
      </div>
      <div
        className={
          "shrink-0 border-t border-line2 p-2 " +
          (w ? "" : "flex flex-col items-center")
        }
      >
        {w && (
          <div className="mb-2 flex items-center gap-2 rounded-lg border border-[#1a3270] px-2.5 py-2 text-[10px] text-sub">
            <Icon n="lock" s={16} />
            <div className="min-w-0 flex-1 leading-tight">
              <b className="block text-[10.5px] font-semibold text-white">
                Private to this browser
              </b>
              Sample data · auditable
            </div>
            <i className="size-1.5 rounded-full bg-gr" />
          </div>
        )}
        <button
          type="button"
          onClick={A.navToggle}
          className="grid h-7 w-full place-items-center rounded-md text-mu hover:bg-raise hover:text-tx"
          aria-label={w ? "Collapse navigation" : "Expand navigation"}
          title={w ? "Collapse navigation" : "Expand navigation"}
        >
          <Icon n={w ? "chevL" : "chevR"} s={16} />
        </button>
      </div>
    </nav>
  )
}

function useOutside(open: boolean, close: () => void) {
  const r = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const f = (e: MouseEvent) => {
      if (r.current && !r.current.contains(e.target as Node)) close()
    }
    document.addEventListener("mousedown", f)
    return () => document.removeEventListener("mousedown", f)
  }, [open, close])
  return r
}

function BizSelect() {
  const { st, m, A } = useStore()
  const [open, setOpen] = useState(false)
  const r = useOutside(open, () => setOpen(false))
  const names = bizNames(st)
  const cov = Math.round((m.cash(Math.max(0, st.day)) / m.BUF) * 100)
  return (
    <div ref={r} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex h-9 items-center gap-2 rounded-[9px] border border-line bg-[#07132e] pr-2 pl-1.5 text-left"
      >
        <span className="grid size-6 place-items-center rounded-md bg-bl text-[10px] font-extrabold">
          {BIZ[st.bi].c}
        </span>
        <span className="hidden leading-tight whitespace-nowrap xl:block">
          <b className="block max-w-[150px] truncate text-[12px] font-semibold">
            {names[st.bi]}
          </b>
          <small className="block text-[10px] text-mu">
            {cov}% of buffer ·{" "}
            {m.live().filter((x) => x.d <= 7 && x.d >= 0).length} due this week
          </small>
        </span>
        <Icon n="chev" s={14} className="text-mu" />
      </button>
      {open && (
        <div className="glass absolute top-11 left-0 z-50 w-[280px] rounded-xl p-1.5 shadow-2xl">
          <div className="px-2 py-1 text-[10.5px] text-mu">
            Business overview · sample portfolio
          </div>
          {BIZ.map((b, i) => {
            const pct = Math.round(
              ((st.O0 * b.k + st.S0 * b.k * Math.max(0, st.day)) /
                (st.B0 * b.k)) *
                100,
            )
            return (
              <button
                key={b.c}
                type="button"
                onClick={() => {
                  A.biz(i)
                  setOpen(false)
                }}
                className={
                  "flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left hover:bg-raise " +
                  (i === st.bi ? "bg-raise" : "")
                }
              >
                <span className="grid size-7 place-items-center rounded-md bg-bl text-[10px] font-extrabold">
                  {b.c}
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-[12.5px] font-semibold">
                    {names[i]}
                  </b>
                  <span className="mt-1 block h-1 overflow-hidden rounded bg-[#14254a]">
                    <i
                      className="block h-full bg-gr"
                      style={{ width: Math.min(100, pct / 1.6) + "%" }}
                    />
                  </span>
                  <small className="text-[10.5px] text-mu">
                    {pct}% of buffer
                  </small>
                </span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

function Search() {
  const { st, m, A } = useStore()
  const [q, setQ] = useState("")
  const [open, setOpen] = useState(false)
  const r = useOutside(open, () => setOpen(false))
  const res = useMemo(() => {
    const t = q.trim().toLowerCase()
    if (!t) return []
    const mods = NAV.flatMap((g) => g.items)
      .filter((i) => i.l.toLowerCase().includes(t))
      .map((i) => ({
        k: "m:" + i.k,
        l: i.l,
        s: "Module",
        go: () => A.nav(i.k),
      }))
    const its = m
      .live()
      .filter((x) => (x.n + " " + x.r).toLowerCase().includes(t))
      .map((x) => ({
        k: x.id,
        l: x.n,
        s:
          x.r +
          " · " +
          (x.t === "in" ? "+" : "−") +
          fmt(m.A(x)) +
          " · " +
          dt(x.d),
        go: () => {
          A.nav("world")
          A.select(x.id)
        },
      }))
    const rc = RC.filter((x) => x.n.toLowerCase().includes(t)).map((x) => ({
      k: x.id,
      l: x.n,
      s: "Recovery opportunity",
      go: () => A.nav("recovery"),
    }))
    return [...mods, ...its, ...rc].slice(0, 8)
  }, [q, m, A, st.items])
  return (
    <div ref={r} className="relative hidden lg:block">
      <label className="flex h-9 w-[220px] items-center gap-2 rounded-[9px] border border-line bg-[#07132e] px-2.5 text-mu xl:w-[260px]">
        <Icon n="search" s={16} />
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search records, modules…"
          className="min-w-0 flex-1 bg-transparent text-[12px] text-tx outline-none placeholder:text-mu"
          aria-label="Search"
        />
      </label>
      {open && res.length > 0 && (
        <div className="glass absolute top-11 right-0 z-50 w-[320px] rounded-xl p-1.5 shadow-2xl">
          {res.map((x) => (
            <button
              key={x.k}
              type="button"
              onClick={() => {
                x.go()
                setOpen(false)
                setQ("")
              }}
              className="block w-full rounded-lg px-2.5 py-1.5 text-left hover:bg-raise"
            >
              <b className="block text-[12px] font-semibold">{x.l}</b>
              <small className="text-[10.5px] text-mu">{x.s}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function Notifications() {
  const { st, m, A } = useStore()
  const [open, setOpen] = useState(false)
  const r = useOutside(open, () => setOpen(false))
  const s = m.stats("safe")
  const list: { t: string s: string go: () => void tone: string }[] = []
  if (s.dip >= 0)
    list.push({
      t: "Cash dips below buffer on " + dt(s.dip),
      s: "Sure money only · lowest " + fmt(s.min),
      go: () => A.nav("now"),
      tone: "#ff5a5f",
    })
  if (st.fog)
    list.push({
      t: "Taxes and loans not added",
      s: "Runway may look better than it is",
      go: () => A.nav("health"),
      tone: "#f5b02e",
    })
  st.tasks
    .filter((t) => t.s === "Awaiting approval")
    .forEach((t) =>
      list.push({
        t: "Awaiting your approval",
        s: t.n,
        go: () => A.nav("actions"),
        tone: "#22d3ee",
      }),
    )
  st.tasks
    .filter((t) => t.s === "Executed")
    .forEach((t) =>
      list.push({
        t: "Outcome not yet confirmed",
        s: t.n,
        go: () => A.nav("actions"),
        tone: "#8b5cf6",
      }),
    )
  return (
    <div ref={r} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="relative grid size-9 place-items-center rounded-[9px] text-[#cfdcff] hover:bg-raise"
        aria-label={"Notifications (" + list.length + ")"}
      >
        <Icon n="bell" s={18} />
        {list.length > 0 && (
          <i className="absolute top-1.5 right-1.5 size-2 rounded-full bg-rd" />
        )}
      </button>
      {open && (
        <div className="glass absolute top-11 right-0 z-50 w-[300px] rounded-xl p-1.5 shadow-2xl">
          <div className="px-2 py-1 text-[10.5px] font-semibold tracking-wider text-mu uppercase">
            Notifications
          </div>
          {list.length ? (
            list.map((x, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  x.go()
                  setOpen(false)
                }}
                className="flex w-full gap-2.5 rounded-lg px-2 py-2 text-left hover:bg-raise"
              >
                <i
                  className="mt-1 size-2 shrink-0 rounded-full"
                  style={{ background: x.tone }}
                />
                <span>
                  <b className="block text-[12px] font-semibold">{x.t}</b>
                  <small className="text-[11px] text-mu">{x.s}</small>
                </span>
              </button>
            ))
          ) : (
            <div className="px-2 py-3 text-[12px] text-mu">
              You're all caught up.
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export function TopBar({
  mobile,
  onMenu,
}: {
  mobile?: boolean
  onMenu?: () => void
}) {
  const { st, A } = useStore()
  const showMode = MODE_MODULES.includes(st.module)
  return (
    <header
      className={
        "flex h-12 shrink-0 items-center border-b border-line2 bg-shell " +
        (mobile ? "gap-2 px-2" : "gap-2.5 px-3")
      }
    >
      {mobile && (
        <button
          type="button"
          onClick={onMenu}
          aria-label="Open menu"
          className="grid size-9 shrink-0 place-items-center rounded-[9px] hover:bg-raise"
        >
          <Logo s={18} />
        </button>
      )}
      <div className="flex min-w-0 shrink items-center gap-2">
        <span
          className={
            "grid size-5 shrink-0 place-items-center rounded-full " +
            (st.appMode === "sim" && showMode
              ? "bg-[#2a1f4f]"
              : st.appMode === "replay" && showMode
                ? "bg-[#13306e]"
                : "bg-[#1d6b4f]")
          }
        >
          <i
            className={
              "size-2 rounded-full " +
              (st.appMode === "sim" && showMode
                ? "bg-vi"
                : st.appMode === "replay" && showMode
                  ? "bg-bl"
                  : "bg-[#34e0a0]")
            }
          />
        </span>
        <h1
          className={
            "m-0 font-semibold whitespace-nowrap " +
            (mobile ? "truncate text-[14.5px]" : "text-[15.5px]")
          }
        >
          {TITLE[st.module]}
        </h1>
      </div>
      {showMode && (
        <div className={mobile ? "ml-auto shrink-0" : ""}>
          <Seg
            size={mobile ? "sm" : "md"}
            value={st.appMode}
            onChange={A.appMode}
            options={[
              { v: "live", l: "Live", title: "Real Cash Path" },
              {
                v: "sim",
                l: mobile ? "Sim" : "Simulate",
                title: "Private what-if, never changes real data",
              },
              {
                v: "replay",
                l: "Replay",
                title: "Replay the last 14 days of settled cash",
              },
            ]}
          />
        </div>
      )}
      {["world", "now", "ahead"].includes(st.module) && (
        <div className="hidden xl:block">
          <Seg
            size="sm"
            value={st.mode}
            onChange={A.basis}
            options={[
              {
                v: "safe",
                l: "Sure money only",
                title: "Committed money in, all money out",
              },
              { v: "exp", l: "Sure + likely", title: "Adds likely money in" },
            ]}
          />
        </div>
      )}
      {!(mobile && showMode) && <div className="flex-1" />}
      {mobile ? (
        <Notifications />
      ) : (
        <>
          <span className="hidden items-center gap-1.5 rounded-full bg-[#0b3a2b] px-2.5 py-1 text-[11px] font-semibold text-gr 2xl:flex">
            <i className="size-1.5 rounded-full bg-gr" />
            {st.appMode === "replay" && showMode ? "Replay" : "Live"} ·{" "}
            {dt(Math.min(H, st.day))}
          </span>
          <Search />
          <BizSelect />
          <Notifications />
          <div className="h-7 w-px bg-line" />
          <div className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-full border border-[#2a56b8] bg-[#16306d] text-[12px] font-semibold">
              AD
            </span>
            <span className="hidden leading-tight whitespace-nowrap 2xl:block">
              <b className="block text-[12px] font-semibold">Asmaa Dawood</b>
              <small className="text-[10.5px] text-mu">Owner</small>
            </span>
          </div>
        </>
      )}
    </header>
  )
}

const TABS: { k: ModuleId l: string i: string }[] = [
  { k: "world", l: "World", i: "world" },
  { k: "now", l: "Cash Now", i: "now" },
  { k: "scen", l: "Scenarios", i: "scen" },
  { k: "actions", l: "Actions", i: "actions" },
]

/** Phone navigation: four primary workspaces plus a "More" menu with every module. */
export function MobileTabBar({ onMore }: { onMore: () => void }) {
  const { st, A } = useStore()
  const inTabs = TABS.some((t) => t.k === st.module)
  const pending = st.tasks.filter((t) =>
    ["Awaiting approval", "Executed"].includes(t.s),
  ).length
  return (
    <nav
      className="flex h-[58px] shrink-0 items-stretch border-t border-line2 bg-[#050b1c] pb-[env(safe-area-inset-bottom)]"
      aria-label="Primary"
    >
      {TABS.map((t) => {
        const on = st.module === t.k
        return (
          <button
            key={t.k}
            type="button"
            onClick={() => A.nav(t.k)}
            aria-current={on ? "page" : undefined}
            className={
              "relative flex flex-1 flex-col items-center justify-center gap-1 text-[10.5px] font-semibold " +
              (on ? "text-white" : "text-mu")
            }
          >
            {on && (
              <i className="absolute top-0 h-0.5 w-8 rounded-full bg-cy shadow-[0_0_10px_#22d3ee]" />
            )}
            <span
              className={
                "grid h-7 w-11 place-items-center rounded-full " +
                (on ? "bg-gradient-to-r from-[#1f63f2] to-[#1b4cc2]" : "")
              }
            >
              <Icon n={t.i} s={18} />
            </span>
            {t.l}
            {t.k === "actions" && pending > 0 && (
              <span className="absolute top-1.5 right-[calc(50%-20px)] size-2 rounded-full bg-rd" />
            )}
          </button>
        )
      })}
      <button
        type="button"
        onClick={onMore}
        className={
          "relative flex flex-1 flex-col items-center justify-center gap-1 text-[10.5px] font-semibold " +
          (!inTabs ? "text-white" : "text-mu")
        }
      >
        {!inTabs && (
          <i className="absolute top-0 h-0.5 w-8 rounded-full bg-cy shadow-[0_0_10px_#22d3ee]" />
        )}
        <span
          className={
            "grid h-7 w-11 place-items-center rounded-full " +
            (!inTabs ? "bg-gradient-to-r from-[#1f63f2] to-[#1b4cc2]" : "")
          }
        >
          <Icon n="menu" s={18} />
        </span>
        {inTabs ? "More" : TITLE[st.module].split(" ")[0]}
      </button>
    </nav>
  )
}

/** Phone menu drawer: every module grouped as on desktop, plus business selector and profile. */
export function MobileMenu({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const { st, m, A } = useStore()
  const names = bizNames(st)
  if (!open) return null
  const go = (k: ModuleId) => {
    A.nav(k)
    onClose()
  }
  return (
    <div className="fixed inset-0 z-[70]">
      <button
        type="button"
        aria-label="Close menu"
        className="absolute inset-0 bg-black/60"
        onClick={onClose}
      />
      <aside
        className="toast-in absolute inset-y-0 left-0 flex w-[min(320px,86vw)] flex-col border-r border-line2 bg-gradient-to-b from-[#071027] to-[#050b1c] shadow-2xl"
        aria-label="All modules"
      >
        <div className="flex h-14 shrink-0 items-center gap-2.5 border-b border-line2 px-4">
          <Logo s={22} />
          <div className="flex-1 leading-none">
            <div className="text-[17px] font-semibold tracking-tight">
              Thirvive
            </div>
            <div className="mt-0.5 text-[9.5px] text-mu">
              Cash Clarity. Real Decisions.
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="grid size-8 place-items-center rounded-lg text-mu hover:bg-raise"
          >
            <Icon n="close" s={16} />
          </button>
        </div>
        <div className="scroll-thin min-h-0 flex-1 overflow-y-auto p-3">
          <div className="mb-1.5 text-[9.5px] font-semibold tracking-[.12em] text-[#6f84b3] uppercase">
            Business
          </div>
          <div className="mb-3 grid gap-1">
            {BIZ.map((b, i) => (
              <button
                key={b.c}
                type="button"
                onClick={() => A.biz(i)}
                className={
                  "flex items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left " +
                  (i === st.bi ? "border-[#3d86ff] bg-raise" : "border-line2")
                }
              >
                <span className="grid size-7 place-items-center rounded-md bg-bl text-[10px] font-extrabold">
                  {b.c}
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-[12.5px] font-semibold">
                    {names[i]}
                  </b>
                  <small className="text-[10.5px] text-mu">
                    {i === st.bi
                      ? Math.round((m.cash(0) / m.BUF) * 100) + "% of buffer"
                      : "Sample business"}
                  </small>
                </span>
                {i === st.bi && <Icon n="check" s={15} className="text-cy" />}
              </button>
            ))}
          </div>
          {NAV.map((g) => (
            <div key={g.g} className="mb-3">
              <div className="mb-1 text-[9.5px] font-semibold tracking-[.12em] text-[#6f84b3] uppercase">
                {g.g}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {g.items.map((n) => {
                  const on = st.module === n.k
                  return (
                    <button
                      key={n.k}
                      type="button"
                      onClick={() => go(n.k)}
                      aria-current={on ? "page" : undefined}
                      className={
                        "flex h-11 items-center gap-2 rounded-[10px] border px-2.5 text-left text-[12px] font-medium " +
                        (on
                          ? "border-transparent bg-gradient-to-r from-[#1f63f2] to-[#1b4cc2] text-white"
                          : "border-line2 bg-[#081430] text-[#c9d6f5]")
                      }
                    >
                      <Icon n={n.i} s={16} />
                      <span className="leading-tight">{n.l}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="flex shrink-0 items-center gap-2.5 border-t border-line2 px-4 py-3 pb-[max(12px,env(safe-area-inset-bottom))]">
          <span className="grid size-9 place-items-center rounded-full border border-[#2a56b8] bg-[#16306d] text-[12px] font-semibold">
            AD
          </span>
          <span className="flex-1 leading-tight">
            <b className="block text-[12.5px] font-semibold">Asmaa Dawood</b>
            <small className="text-[10.5px] text-mu">
              Owner · private to this browser
            </small>
          </span>
          <i className="size-1.5 rounded-full bg-gr" />
        </div>
      </aside>
    </div>
  )
}

export function Toast() {
  const { st } = useStore()
  const [vis, setVis] = useState(false)
  useEffect(() => {
    if (!st.toast.n) return
    setVis(true)
    const t = setTimeout(() => setVis(false), 3400)
    return () => clearTimeout(t)
  }, [st.toast.n])
  if (!vis) return null
  return (
    <div
      key={st.toast.n}
      role="status"
      className="toast-in pointer-events-none fixed top-14 left-1/2 z-[60] max-w-[640px] -translate-x-1/2 rounded-[10px] border border-bl bg-[#14306e] px-4 py-2 text-[12.5px] shadow-2xl"
    >
      {st.toast.m}
    </div>
  )
}
