import { useEffect, useRef, useState, type ReactNode } from "react"
import { sh } from "../lib/model"

export interface Series {
  pts: number[]
  color: string
  dash?: string
  width?: number
  area?: boolean
  label?: string
}

function useSize<T extends HTMLElement>() {
  const r = useRef<T>(null)
  const [s, setS] = useState({ w: 600, h: 260 })
  useEffect(() => {
    const el = r.current
    if (!el) return
    const ro = new ResizeObserver(() => {
      const b = el.getBoundingClientRect()
      setS({ w: Math.max(200, b.width), h: Math.max(120, b.height) })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [r, s] as const
}

/** Drop x-axis labels that would collide with the previous kept label (narrow screens). */
function thinLabels(labels: (string | null)[], X: (i: number) => number) {
  let last = -Infinity
  return labels.map((l, i) => {
    if (!l) return null
    const need = l.length * 6 + 8
    if (X(i) - last < need) return null
    last = X(i)
    return l
  })
}

/**
 * Pixel-accurate responsive line chart with optional buffer line, selectable buckets,
 * assumption (hatched) region and in/out bars.
 */
export function LineChart({
  series,
  n,
  buffer,
  xLabel,
  buckets,
  selected,
  onSelect,
  assumeFrom,
  bars,
  marks,
  cursor,
  height = "100%",
  band,
}: {
  series: Series[]
  n: number
  buffer?: number
  xLabel: (i: number) => string | null
  buckets?: { from: number to: number }[]
  selected?: number | null
  onSelect?: (b: number) => void
  assumeFrom?: number
  bars?: { i: number inn: number out: number }[]
  marks?: { i: number label: string color: string }[]
  cursor?: number
  height?: string
  band?: [number[], number[]]
}) {
  const [ref, { w, h }] = useSize<HTMLDivElement>()
  const pl = 54,
    pr = 14,
    pt = 14,
    pb = 26
  const bh = bars ? 46 : 0
  const all = series
    .flatMap((s) => s.pts)
    .concat(buffer !== undefined ? [buffer] : [])
    .concat(band ? [...band[0], ...band[1]] : [])
  let lo = Math.min(...all),
    hi = Math.max(...all)
  const pad = (hi - lo) * 0.08 || 1000
  lo -= pad
  hi += pad
  const X = (i: number) => pl + (i / Math.max(1, n - 1)) * (w - pl - pr)
  const Y = (v: number) => pt + (1 - (v - lo) / (hi - lo)) * (h - pt - pb - bh)
  const path = (p: number[]) =>
    p.map(
      (v, i) => (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1),
    ).join("")
  const ticks = 4
  const grid: number[] = []
  for (let i = 0; i <= ticks; i++) grid.push(lo + ((hi - lo) * i) / ticks)
  const maxBar = bars
    ? Math.max(1, ...bars.map((b) => Math.max(b.inn, b.out)))
    : 1
  const baseY = h - pb - bh / 2
  return (
    <div
      ref={ref}
      className="relative min-h-[230px] w-full min-w-0 overflow-hidden"
      style={{ height }}
    >
      <svg
        width={w}
        height={h}
        className="block"
        role="img"
        aria-label="Cash projection chart"
      >
        <defs>
          <pattern
            id="hatch"
            width="8"
            height="8"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="8" height="8" fill="transparent" />
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="8"
              stroke="#8b5cf6"
              strokeOpacity=".22"
              strokeWidth="3"
            />
          </pattern>
          {series.map((s, i) => (
            <linearGradient key={i} id={"ga" + i} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor={s.color} stopOpacity=".28" />
              <stop offset="1" stopColor={s.color} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>
        {grid.map((g, i) => (
          <g key={i}>
            <line
              x1={pl}
              x2={w - pr}
              y1={Y(g)}
              y2={Y(g)}
              stroke="#17306b"
              strokeWidth=".6"
            />
            <text
              x={pl - 8}
              y={Y(g) + 3.5}
              textAnchor="end"
              fontSize="10"
              fill="#8ea3cb"
            >
              {sh(g)}
            </text>
          </g>
        ))}
        {assumeFrom !== undefined && assumeFrom < n - 1 && (
          <g>
            <rect
              x={X(assumeFrom)}
              y={pt}
              width={w - pr - X(assumeFrom)}
              height={h - pt - pb - bh}
              fill="url(#hatch)"
            />
            <text
              x={X(assumeFrom) + 6}
              y={pt + 11}
              fontSize="10"
              fill="#c4b0ff"
            >
              Projected from recurring patterns (assumption)
            </text>
          </g>
        )}
        {buckets?.map((b, i) => (
          <rect
            key={i}
            x={X(b.from)}
            width={Math.max(2, X(b.to) - X(b.from))}
            y={pt}
            height={h - pt - pb}
            fill={selected === i ? "#22d3ee" : "transparent"}
            fillOpacity={selected === i ? 0.09 : 0}
            className={
              onSelect
                ? "cursor-pointer hover:fill-[#22d3ee] hover:[fill-opacity:.05]"
                : ""
            }
            onClick={() => onSelect?.(i)}
          />
        ))}
        {buffer !== undefined && (
          <g>
            <line
              x1={pl}
              x2={w - pr}
              y1={Y(buffer)}
              y2={Y(buffer)}
              stroke="#f5b02e"
              strokeDasharray="5 4"
            />
            <text
              x={w - pr - 4}
              y={Y(buffer) - 5}
              textAnchor="end"
              fontSize="10"
              fill="#f5b02e"
            >
              Safety buffer {sh(buffer)}
            </text>
          </g>
        )}
        {lo < 0 && hi > 0 && (
          <line
            x1={pl}
            x2={w - pr}
            y1={Y(0)}
            y2={Y(0)}
            stroke="#ff5a5f"
            strokeOpacity=".5"
          />
        )}
        {band && (
          <path
            d={
              path(band[1]) +
              band[0]
                .map((v, i) => ({ v, i }))
                .reverse()
                .map(
                  ({ v, i }) => "L" + X(i).toFixed(1) + " " + Y(v).toFixed(1),
                )
                .join("") +
              "Z"
            }
            fill="#22d3ee"
            fillOpacity=".1"
          />
        )}
        {series.map((s, i) => (
          <g key={i} className="pointer-events-none">
            {s.area && (
              <path
                d={
                  path(s.pts) +
                  `L${X(s.pts.length - 1)} ${h - pb - bh}L${X(0)} ${h - pb - bh}Z`
                }
                fill={`url(#ga${i})`}
              />
            )}
            <path
              d={path(s.pts)}
              fill="none"
              stroke={s.color}
              strokeWidth={s.width || 2}
              strokeDasharray={s.dash}
              strokeLinejoin="round"
            />
          </g>
        ))}
        {bars?.map((b) => (
          <g key={b.i} className="pointer-events-none">
            <rect
              x={X(b.i) - 3}
              width="6"
              y={baseY - (b.inn / maxBar) * (bh / 2 - 2)}
              height={(b.inn / maxBar) * (bh / 2 - 2)}
              fill="#22e0a0"
              rx="1"
            />
            <rect
              x={X(b.i) - 3}
              width="6"
              y={baseY}
              height={(b.out / maxBar) * (bh / 2 - 2)}
              fill="#ff5a5f"
              rx="1"
            />
          </g>
        ))}
        {bars && (
          <line x1={pl} x2={w - pr} y1={baseY} y2={baseY} stroke="#17306b" />
        )}
        {marks?.map((mk, i) => (
          <g key={i} className="pointer-events-none">
            <line
              x1={X(mk.i)}
              x2={X(mk.i)}
              y1={pt}
              y2={h - pb - bh}
              stroke={mk.color}
              strokeDasharray="2 3"
            />
            <text
              x={X(mk.i) + 4}
              y={pt + 24 + (i % 3) * 12}
              fontSize="10"
              fill={mk.color}
            >
              {mk.label}
            </text>
          </g>
        ))}
        {cursor !== undefined && (
          <line
            x1={X(cursor)}
            x2={X(cursor)}
            y1={pt}
            y2={h - pb}
            stroke="#fff"
            strokeOpacity=".5"
          />
        )}
        {thinLabels(
          Array.from({ length: n }, (_, i) => xLabel(i)),
          X,
        ).map((l, i) =>
          l ? (
            <text
              key={i}
              x={X(i)}
              y={h - 8}
              textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"}
              fontSize="10"
              fill={
                selected !== undefined &&
                buckets &&
                buckets[selected ?? -1] &&
                i >= buckets[selected!].from &&
                i <= buckets[selected!].to
                  ? "#e8f0ff"
                  : "#8ea3cb"
              }
            >
              {l}
            </text>
          ) : null,
        )}
      </svg>
    </div>
  )
}

export function Legend({
  items,
}: {
  items: { c: string l: ReactNode dash?: boolean }[]
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px] text-sub">
      {items.map((x, i) => (
        <span key={i} className="flex items-center gap-1.5">
          <i
            className="inline-block h-0 w-4 border-t-2"
            style={{
              borderColor: x.c,
              borderStyle: x.dash ? "dashed" : "solid",
            }}
          />
          {x.l}
        </span>
      ))}
    </div>
  )
}
