import { useEffect, useState, type ReactNode } from "react"
import Icon from "./Icon"
import type { Conf } from "../lib/model"
import { useStore } from "../lib/store"

export function useMedia(q: string) {
  const [v, setV] = useState(
    () => typeof window !== "undefined" && window.matchMedia(q).matches,
  )
  useEffect(() => {
    const m = window.matchMedia(q)
    const f = () => setV(m.matches)
    m.addEventListener("change", f)
    f()
    return () => m.removeEventListener("change", f)
  }, [q])
  return v
}

const TONE: Record<string, string> = {
  green: "bg-[#0b4b37] text-gr",
  yellow: "bg-[#4d3f0c] text-yl",
  orange: "bg-[#5a2a0e] text-[#ff9a52]",
  red: "bg-[#4a1418] text-[#ff8a8f]",
  blue: "bg-[#13306e] text-[#8fb6ff]",
  cyan: "bg-[#0b3442] text-cy",
  violet: "bg-[#2a1f4f] text-[#c4b0ff]",
  grey: "bg-[#1a2a4d] text-mu",
  ghost: "border border-dashed border-mu/60 text-mu",
}
export function Pill({
  tone = "grey",
  children,
  className = "",
}: {
  tone?: keyof typeof TONE | string
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={
        "inline-flex items-center gap-1 whitespace-nowrap rounded-[5px] px-1.5 py-px text-[10.5px] font-bold " +
        (TONE[tone] || TONE.grey) +
        " " +
        className
      }
    >
      {children}
    </span>
  )
}
export const confTone = (c: Conf) =>
  c === "committed" ? "green" : c === "likely" ? "yellow" : "ghost"
export function ConfPill({ c }: { c: Conf }) {
  return (
    <Pill tone={confTone(c)}>
      {c === "committed"
        ? "Committed"
        : c === "likely"
          ? "Likely"
          : "Uncertain"}
    </Pill>
  )
}
export const statusTone = (s: string) =>
  s === "SAFE" || s === "safe"
    ? "green"
    : s === "WATCH" || s === "watch"
      ? "yellow"
      : s === "pressure"
        ? "orange"
        : "red"

export function Btn({
  children,
  onClick,
  primary,
  small,
  disabled,
  className = "",
  title,
  active,
}: {
  children: ReactNode
  onClick?: () => void
  primary?: boolean
  small?: boolean
  disabled?: boolean
  className?: string
  title?: string
  active?: boolean
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={
        "inline-flex items-center justify-center gap-1.5 rounded-lg border font-semibold transition hover:brightness-125 " +
        (small ? "h-7 px-2.5 text-[11.5px] " : "h-8 px-3 text-[12.5px] ") +
        (primary
          ? "border-[#4a8bff] bg-gradient-to-b from-[#2a74ff] to-[#1c55d6] text-white shadow-[0_0_12px_#2f7bff55] "
          : active
            ? "border-cy/60 bg-[#0b3442] text-cy "
            : "border-[#2a56b8] bg-[#0a1836] text-tx ") +
        className
      }
    >
      {children}
    </button>
  )
}

export function Seg<T extends string>({
  value,
  options,
  onChange,
  size = "md",
}: {
  value: T
  options: { v: T l: ReactNode title?: string }[]
  onChange: (v: T) => void
  size?: "sm" | "md"
}) {
  return (
    <div
      className="flex rounded-[9px] border border-line bg-[#07132e] p-0.5"
      role="group"
    >
      {options.map((o) => (
        <button
          key={o.v}
          type="button"
          title={o.title}
          aria-pressed={value === o.v}
          onClick={() => onChange(o.v)}
          className={
            (size === "sm"
              ? "h-6 px-2 text-[11px] "
              : "h-7 px-3 text-[12.5px] ") +
            "whitespace-nowrap rounded-[7px] font-semibold transition " +
            (value === o.v
              ? "bg-gradient-to-b from-[#2358d8] to-[#1a43ab] text-white shadow-[0_0_12px_#2f7bff77]"
              : "text-[#cfdcff] hover:text-white")
          }
        >
          {o.l}
        </button>
      ))}
    </div>
  )
}

export function Kpi({
  label,
  value,
  sub,
  icon,
  tone = "#1a4fb8",
  badge,
  onClick,
  active,
}: {
  label: string
  value: ReactNode
  sub?: ReactNode
  icon: string
  tone?: string
  badge?: ReactNode
  onClick?: () => void
  active?: boolean
}) {
  const C = onClick ? "button" : "div"
  return (
    <C
      onClick={onClick}
      className={
        "card flex min-w-[176px] flex-1 snap-start items-center gap-2.5 px-3 py-2 text-left md:min-w-0 " +
        (onClick ? "transition hover:border-[#3d86ff] " : "") +
        (active ? "border-[#3d86ff]! " : "")
      }
    >
      <span
        className="grid size-8 shrink-0 place-items-center rounded-[9px] text-white"
        style={{ background: tone }}
      >
        <Icon n={icon} s={16} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 truncate text-[11px] text-mu">
          {label}
          {badge}
        </span>
        <span className="block truncate text-[17px] font-semibold leading-tight tracking-tight">
          {value}
        </span>
        {sub && (
          <span className="block truncate text-[11px] text-sub">{sub}</span>
        )}
      </span>
    </C>
  )
}

export function KV({
  k,
  v,
  strong,
  tone,
}: {
  k: ReactNode
  v: ReactNode
  strong?: boolean
  tone?: string
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-line2 py-1.5 text-[12px] last:border-0">
      <span className="text-mu">{k}</span>
      <span
        className={(strong ? "font-semibold " : "font-medium ") + "text-right"}
        style={tone ? { color: tone } : undefined}
      >
        {v}
      </span>
    </div>
  )
}

export function Tile({
  label,
  value,
  sub,
  tone,
}: {
  label: string
  value: ReactNode
  sub?: ReactNode
  tone?: string
}) {
  return (
    <div className="rounded-[10px] border border-line2 bg-[#081430] px-2.5 py-2">
      <div className="text-[10.5px] text-mu">{label}</div>
      <div
        className="text-[15px] font-semibold"
        style={tone ? { color: tone } : undefined}
      >
        {value}
      </div>
      {sub && <div className="text-[10.5px] text-sub">{sub}</div>}
    </div>
  )
}

export function H4({
  children,
  right,
}: {
  children: ReactNode
  right?: ReactNode
}) {
  return (
    <div className="mt-3.5 mb-1.5 flex items-center justify-between text-[10.5px] font-semibold tracking-[.08em] text-mu uppercase">
      <span>{children}</span>
      {right}
    </div>
  )
}

export function Note({
  children,
  className = "",
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <p className={"my-1.5 text-[11.5px] leading-snug text-mu " + className}>
      {children}
    </p>
  )
}

export function Bar({
  pct,
  tone = "linear-gradient(90deg,#22e0a0,#22d3ee)",
}: {
  pct: number
  tone?: string
}) {
  return (
    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#14254a]">
      <i
        className="block h-full rounded-full transition-[width] duration-500"
        style={{
          width: Math.max(0, Math.min(100, pct)) + "%",
          background: tone,
        }}
      />
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-[10px] border border-dashed border-line px-3 py-6 text-center text-[12px] text-mu">
      {children}
    </div>
  )
}

/** Card section used in module main areas. */
export function Section({
  title,
  sub,
  right,
  children,
  className = "",
  bodyClass = "",
}: {
  title: ReactNode
  sub?: ReactNode
  right?: ReactNode
  children: ReactNode
  className?: string
  bodyClass?: string
}) {
  return (
    <section className={"card flex min-h-0 min-w-0 flex-col " + className}>
      <header className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-line2 px-3.5 py-2.5">
        <div className="min-w-[180px] flex-1">
          <h3 className="m-0 truncate text-[13.5px] font-semibold">{title}</h3>
          {sub && <div className="truncate text-[11px] text-mu">{sub}</div>}
        </div>
        {right}
      </header>
      <div className={"min-h-0 flex-1 " + bodyClass}>{children}</div>
    </section>
  )
}

/** Header block at the top of the right contextual panel. */
export function PanelHead({
  icon,
  kicker,
  title,
  tone = "#1a4fb8",
  right,
}: {
  icon: string
  kicker: string
  title: ReactNode
  tone?: string
  right?: ReactNode
}) {
  return (
    <div className="mb-2.5 flex items-center gap-2.5">
      <span
        className="grid size-9 shrink-0 place-items-center rounded-full text-white"
        style={{ background: tone }}
      >
        <Icon n={icon} s={17} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[10px] font-bold tracking-[.08em] text-cy uppercase">
          {kicker}
        </div>
        <div className="truncate text-[15px] font-semibold">{title}</div>
      </div>
      {right}
    </div>
  )
}

/** Row in a selectable list/table. */
export function RowBtn({
  active,
  onClick,
  children,
  className = "",
}: {
  active?: boolean
  onClick?: () => void
  children: ReactNode
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        "flex w-full items-center gap-3 border-b border-line2 px-3.5 py-2 text-left text-[12px] transition last:border-0 " +
        (active
          ? "bg-[#11275a] shadow-[inset_3px_0_0_#22d3ee] "
          : "hover:bg-[#0b1a3d] ") +
        className
      }
    >
      {children}
    </button>
  )
}

/**
 * Shared module workspace: compact KPI strip, main working area, optional bottom dock,
 * and a collapsible contextual right panel (drawer on small screens).
 */
export function Workspace({
  kpis,
  children,
  bottom,
  panel,
  panelTitle = "Details",
  mainClass = "",
}: {
  kpis?: ReactNode
  children: ReactNode
  bottom?: ReactNode
  panel?: ReactNode
  panelTitle?: string
  mainClass?: string
}) {
  const { st, A } = useStore()
  const wide = useMedia("(min-width: 1100px)")
  const open = st.panelOpen && !!panel
  return (
    <div className="relative flex min-h-0 min-w-0 flex-1">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-1.5 md:gap-2 md:p-2">
        {kpis && (
          <div className="scroll-thin -mx-1.5 flex shrink-0 snap-x gap-2 overflow-x-auto px-1.5 md:mx-0 md:px-0">
            {kpis}
          </div>
        )}
        <div
          className={
            "scroll-thin relative min-h-0 flex-1 max-md:overflow-y-auto " +
            mainClass
          }
        >
          {children}
        </div>
        {bottom && <div className="shrink-0">{bottom}</div>}
      </div>
      {panel && (
        <>
          {!wide && open && (
            <button
              aria-label="Close panel"
              className="absolute inset-0 z-30 bg-black/40"
              onClick={() => A.panel(false)}
            />
          )}
          <aside
            className={
              "flex shrink-0 flex-col border-l border-line2 bg-[#060f26] transition-[width] duration-300 " +
              (wide
                ? open
                  ? "w-[300px] xl:w-[320px] 2xl:w-[360px]"
                  : "w-11"
                : open
                  ? "absolute inset-y-0 right-0 z-40 w-[min(360px,92vw)] shadow-2xl"
                  : "absolute top-1/2 right-0 z-20 w-auto -translate-y-1/2 border-0 bg-transparent")
            }
            aria-label={panelTitle}
          >
            {open ? (
              <>
                <div className="flex h-9 shrink-0 items-center justify-between border-b border-line2 px-3">
                  <span className="text-[10.5px] font-semibold tracking-[.1em] text-mu uppercase">
                    {panelTitle}
                  </span>
                  <button
                    className="grid size-7 place-items-center rounded-md text-mu hover:bg-raise hover:text-tx"
                    onClick={() => A.panel(false)}
                    aria-label="Collapse panel"
                    title="Collapse panel"
                  >
                    <Icon n="chevR" s={16} />
                  </button>
                </div>
                <div className="scroll-thin min-h-0 flex-1 overflow-y-auto p-3.5">
                  {panel}
                </div>
              </>
            ) : (
              <button
                className={
                  "flex flex-col items-center gap-2 pt-2.5 text-mu hover:text-tx " +
                  (wide ? "h-full" : "glass rounded-lg p-2")
                }
                onClick={() => A.panel(true)}
                aria-label="Open details panel"
                title="Open details panel"
              >
                <Icon n="chevL" s={16} />
                {wide && (
                  <span className="text-[10.5px] font-semibold tracking-[.12em] uppercase [writing-mode:vertical-rl]">
                    {panelTitle}
                  </span>
                )}
              </button>
            )}
          </aside>
        </>
      )}
    </div>
  )
}
