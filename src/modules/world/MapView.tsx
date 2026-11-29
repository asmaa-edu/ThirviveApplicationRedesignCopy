import { useEffect, useRef, useState, type ReactNode } from "react"
import plate from "../../assets/cash-world-plate.jpg"
import Icon from "../../components/Icon"
import {
  H,
  PAST,
  sh,
  zoneOf,
  type Item,
  type SimOpts,
  type Zone,
} from "../../lib/model"
import { useStore } from "../../lib/store"

// ---- Prototype 8 map geometry (plate space 1010 × 529) ----
export const PW = 1010,
  PH = 529
const PL: Record<Zone, number[][]> = {
  cust: [
    [150, 205],
    [205, 222],
    [285, 215],
    [350, 203],
    [372, 203],
  ],
  pay: [
    [240, 310],
    [270, 292],
    [310, 274],
    [345, 255],
    [375, 238],
  ],
  tax: [
    [470, 352],
    [448, 326],
    [451, 290],
    [448, 255],
  ],
  supp: [
    [760, 255],
    [705, 251],
    [660, 232],
    [610, 214],
    [545, 212],
  ],
  fin: [
    [690, 348],
    [662, 300],
    [618, 268],
    [570, 245],
    [535, 225],
  ],
}
type Seg = [number[], number[], number, number]
const SEG: Record<string, { seg: Seg[] L: number }> = {}
for (const k in PL) {
  const p = PL[(k as Zone)]
  let L = 0
  const seg: Seg[] = []
  for (let i = 1; i < p.length; i++) {
    const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])
    seg.push([p[i - 1], p[i], L, l])
    L += l
  }
  SEG[k] = { seg, L }
}
/** t = 0 at the zone end of the route, t = 1 at the Cash Core. */
export const pathAt = (k: Zone, t: number) => {
  const p = SEG[k],
    s = Math.max(0, Math.min(1, t)) * p.L
  for (const q of p.seg)
    if (s <= q[2] + q[3] + 1e-6) {
      const u = (s - q[2]) / q[3]
      return {
        x: q[0][0] + (q[1][0] - q[0][0]) * u,
        y: q[0][1] + (q[1][1] - q[0][1]) * u,
      }
    }
  const q = p.seg[p.seg.length - 1]
  return { x: q[1][0], y: q[1][1] }
}
export const ZC: {
  k: "core" | Zone
  n: string
  x: number
  y: number
  w: number
  h: number
  c: string
  i: string
}[] = [
  {
    k: "cust",
    n: "Customers",
    x: 72,
    y: 30,
    w: 192,
    h: 80,
    c: "#0d8c63",
    i: "users",
  },
  {
    k: "core",
    n: "Cash Core",
    x: 386,
    y: 38,
    w: 174,
    h: 86,
    c: "#0d8c63",
    i: "protect",
  },
  {
    k: "supp",
    n: "Suppliers & rent",
    x: 775,
    y: 54,
    w: 163,
    h: 71,
    c: "#7a3418",
    i: "truck",
  },
  {
    k: "pay",
    n: "Payroll",
    x: 68,
    y: 304,
    w: 158,
    h: 78,
    c: "#0d6a7a",
    i: "users",
  },
  {
    k: "tax",
    n: "Taxes",
    x: 361,
    y: 343,
    w: 138,
    h: 73,
    c: "#7a5a10",
    i: "bank",
  },
  {
    k: "fin",
    n: "Financing",
    x: 777,
    y: 318,
    w: 171,
    h: 75,
    c: "#4a35a8",
    i: "bank",
  },
]
export const ZCEN: Record<string, [number, number]> = {
  cust: [125, 165],
  core: [447, 150],
  supp: [800, 195],
  pay: [225, 350],
  tax: [480, 395],
  fin: [722, 345],
  sales: [610, 140],
}
export const ZCOL: Record<Zone, string> = {
  cust: "#22e0a0",
  supp: "#ff5a5f",
  pay: "#22d3ee",
  tax: "#f5b02e",
  fin: "#8b5cf6",
}
export const LC = {
  safe: "#22e0a0",
  watch: "#f5d34a",
  pressure: "#ff8a3d",
  critical: "#ff4d5a",
}

export const effD = (x: Item, o: SimOpts) =>
  x.d + (o.late && x.t === "in" ? o.late : 0) + ((o.sh && o.sh[x.id]) || 0)

interface Cam {
  z: number
  fx: number
  fy: number
  yaw: number
  tilt: number
}
const HOME: Cam = { z: 1, fx: PW / 2, fy: PH / 2, yaw: 0, tilt: 0 }

function homography(M: DOMMatrix) {
  const a = M.m11,
    b = M.m21,
    c = M.m41,
    d = M.m12,
    e = M.m22,
    f = M.m42,
    g = M.m14,
    h = M.m24,
    i = M.m44
  const proj = (x: number, y: number) => {
    const w = g * x + h * y + i
    return { x: (a * x + b * y + c) / w, y: (d * x + e * y + f) / w }
  }
  const A = e * i - f * h,
    B = -(d * i - f * g),
    C = d * h - e * g
  const det = a * A + b * B + c * C
  const inv = [
    A,
    -(b * i - c * h),
    b * f - c * e,
    B,
    a * i - c * g,
    -(a * f - c * d),
    C,
    -(a * h - b * g),
    a * e - b * d,
  ].map((v) => v / det)
  const unproj = (x: number, y: number) => {
    const w = inv[6] * x + inv[7] * y + inv[8]
    return {
      x: (inv[0] * x + inv[1] * y + inv[2]) / w,
      y: (inv[3] * x + inv[4] * y + inv[5]) / w,
    }
  }
  return { proj, unproj }
}

export interface ZoneInfo {
  value: ReactNode
  sub: ReactNode
  fog?: boolean
  alert?: "red" | "green" | "amber"
}

/** Interactive Cash World map built on the Prototype 8 isometric plate. */
export default function MapView({
  zones,
  overlay,
}: {
  zones: Record<string, ZoneInfo>
  overlay?: ReactNode
}) {
  const { st, m, o, A } = useStore()
  const box = useRef<HTMLDivElement>(null)
  const world = useRef<HTMLDivElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)
  const cards = useRef<Record<string, HTMLDivElement | null>>({})
  const cam = useRef<Cam>({ ...HOME })
  const tgt = useRef<Cam>({ ...HOME })
  const size = useRef({ W: 1, H: 1, base: 1, zMin: 1 })
  const [compact, setCompact] = useState(false)
  const compactRef = useRef(false)
  const hits = useRef<{ id: string x: number y: number w: number h: number }[]>(
    [],
  )
  const data = useRef({ st, m, o })
  data.current = { st, m, o }
  const [d3, setD3] = useState(false)
  const [zoomPct, setZoomPct] = useState(100)

  const S = (c: Cam) =>
    size.current.base * c.z * (1 + Math.abs(c.tilt) / 70 + Math.abs(c.yaw) / 90)
  const clamp = (c: Cam) => {
    c.z = Math.max(size.current.zMin, Math.min(3, c.z))
    const s = S(c),
      hw = size.current.W / (2 * s),
      hh = size.current.H / (2 * s)
    c.fx = hw >= PW / 2 ? PW / 2 : Math.max(hw, Math.min(PW - hw, c.fx))
    c.fy = hh >= PH / 2 ? PH / 2 : Math.max(hh, Math.min(PH - hh, c.fy))
  }
  const matrix = (c: Cam) => {
    const { W, H: Hh } = size.current
    const P = new DOMMatrix()
    P.m34 = -1 / 1500
    return new DOMMatrix()
      .translateSelf(W / 2, Hh / 2)
      .multiplySelf(P)
      .rotateAxisAngleSelf(1, 0, 0, c.tilt)
      .rotateAxisAngleSelf(0, 1, 0, c.yaw)
      .scaleSelf(S(c), S(c), 1)
      .translateSelf(-c.fx, -c.fy)
  }
  const homeCam = (narrow = compactRef.current) =>
    narrow ? { z: 1.15, fx: 452, fy: 200 } : { z: 1, fx: PW / 2, fy: PH / 2 }
  const fly = (k: string) => {
    const t = tgt.current
    let key = k
    const it = data.current.st.items.find((x) => x.id === k)
    if (it) key = zoneOf(it)
    if (key === "home" || !ZCEN[key]) {
      Object.assign(t, homeCam())
      clamp(t)
      return
    }
    const c = ZCEN[key]
    Object.assign(t, { z: compactRef.current ? 1.2 : 1.7, fx: c[0], fy: c[1] })
    if (it) {
      // Centre on the transaction's position on its route.
      const p = pathAt(
        key as Zone,
        1 - (effD(it, data.current.o) - data.current.st.day) / H,
      )
      t.fx = (p.x + c[0]) / 2
      t.fy = (p.y + c[1]) / 2
    }
    clamp(t)
  }

  useEffect(() => {
    fly(st.focus.k)
  }, [st.focus.n])

  // Resize: cover-fit the plate so the map always fills the workspace (no letterboxing).
  useEffect(() => {
    const el = box.current!
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect()
      const base = Math.max(r.width / PW, r.height / PH),
        narrow = r.width < 560
      // Phones: allow zooming out until the whole world width is visible.
      size.current = {
        W: Math.max(1, r.width),
        H: Math.max(1, r.height),
        base,
        zMin: narrow ? Math.min(1, Math.max(0.5, r.width / PW / base)) : 1,
      }
      if (narrow !== compactRef.current && data.current.st.focus.k === "home") {
        Object.assign(cam.current, homeCam(narrow))
        Object.assign(tgt.current, homeCam(narrow))
      }
      compactRef.current = narrow
      setCompact(narrow)
      const c = cv.current!,
        dpr = Math.min(2, devicePixelRatio || 1)
      c.width = Math.round(r.width * dpr)
      c.height = Math.round(r.height * dpr)
      clamp(cam.current)
      clamp(tgt.current)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Render loop.
  useEffect(() => {
    let raf = 0,
      T0 = 0,
      last = performance.now()
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      T0 += dt
      const c = cam.current,
        t = tgt.current
      for (const k of ["z", "fx", "fy", "yaw", "tilt"] as const)
        c[k] += (t[k] - c[k]) * 0.14
      clamp(c)
      const M = matrix(c)
      if (world.current) world.current.style.transform = M.toString()
      const { proj } = homography(M)
      const { st: s, m: md, o: oo } = data.current
      const { W, H: Hh } = size.current
      const scl = S(c),
        cs = compactRef.current
          ? Math.max(0.62, Math.min(0.85, scl * 0.8))
          : Math.max(0.8, Math.min(1.12, scl * 0.88))

      // Billboard zone cards.
      for (const z of ZC) {
        const el = cards.current[z.k]
        if (!el) continue
        const p = proj(z.x, z.y)
        const vis =
          p.x > -z.w * cs && p.x < W + 20 && p.y > -z.h * cs && p.y < Hh + 20
        el.style.display = vis ? "" : "none"
        el.style.transform = `translate(${p.x}px,${p.y}px) scale(${cs})`
      }
      for (const pid of ["pin-supp", "pin-cust", "pin-core", "pin-sales"]) {
        const el = cards.current[pid]
        if (!el) continue
        const at =
          pid === "pin-supp"
            ? [760, 70]
            : pid === "pin-cust"
              ? [146, 118]
              : pid === "pin-core"
                ? [413, 18]
                : ZCEN.sales
        const p = proj(at[0], at[1])
        el.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-50%) scale(${cs})`
      }

      const ctx = cv.current?.getContext("2d")
      if (!ctx) return
      const dpr = cv.current!.width / W
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, W, Hh)
      const day = s.day
      const L = md.level(Math.max(0, day), oo)
      const col = LC[L]
      const poly = (pts: number[][]) => {
        ctx.beginPath()
        pts.forEach((q, i) => {
          const p = proj(q[0], q[1])
          if (i) ctx.lineTo(p.x, p.y)
          else ctx.moveTo(p.x, p.y)
        })
      }
      const ell = (cx: number, cy: number, rx: number, ry: number) => {
        ctx.beginPath()
        for (let i = 0; i <= 48; i++) {
          const a = (i / 48) * Math.PI * 2,
            p = proj(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry)
          if (i) ctx.lineTo(p.x, p.y)
          else ctx.moveTo(p.x, p.y)
        }
      }
      const live = md.live()
      const selItem = s.items.find((x) => x.id === s.sel)
      const selZone = selItem ? zoneOf(selItem) : s.sel

      // Fog of unexplored data (Prototype 7 fog: taxes and loans not yet added).
      if (s.fog)
        for (const k of ["tax", "fin"] as const) {
          const c0 = ZCEN[k],
            p = proj(c0[0], c0[1] - 10),
            r = 95 * scl
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r)
          g.addColorStop(0, "rgba(190,205,240,.34)")
          g.addColorStop(1, "rgba(190,205,240,0)")
          ctx.fillStyle = g
          ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2)
        }

      // Ambient cash-flow along every route (in → toward core, out → away).
      for (const k in PL) {
        const z = k as Zone
        if (s.fog && (z === "tax" || z === "fin")) continue
        if (z === "fin") continue
        const inflow = z === "cust"
        ctx.save()
        ctx.fillStyle = ZCOL[z]
        ctx.shadowColor = ZCOL[z]
        ctx.shadowBlur = 8
        for (let i = 0; i < 4; i++) {
          let u = (T0 * 0.11 + i / 4) % 1
          if (!inflow) u = 1 - u
          const q = pathAt(z, u),
            p = proj(q.x, q.y)
          ctx.globalAlpha = 0.25 + 0.5 * Math.sin(u * Math.PI)
          ctx.beginPath()
          ctx.arc(p.x, p.y, 2.2 * cs, 0, 7)
          ctx.fill()
        }
        ctx.restore()
      }

      // Hot routes under pressure (Prototype 8).
      if (L !== "safe" && L !== "watch" && s.appMode !== "replay")
        for (const k in PL) {
          const z = k as Zone
          const hot = live.some(
            (x) =>
              zoneOf(x) === z &&
              x.t === "out" &&
              effD(x, oo) >= day &&
              effD(x, oo) <= day + 10,
          )
          if (!hot) continue
          ctx.save()
          ctx.strokeStyle = "#ff4d5a"
          ctx.lineWidth = 5 * cs
          ctx.shadowColor = "#ff4d5a"
          ctx.shadowBlur = 14
          ctx.globalAlpha = 0.45 + 0.3 * Math.sin(T0 * 5)
          ctx.lineCap = "round"
          poly(PL[z])
          ctx.stroke()
          ctx.restore()
        }
      // Core pressure halo.
      if (L !== "safe") {
        ctx.save()
        ctx.strokeStyle = col
        ctx.shadowColor = col
        ctx.shadowBlur = 18
        ctx.lineWidth = 3.5
        ctx.globalAlpha = 0.4 + 0.45 * Math.abs(Math.sin(T0 * 2.5))
        ell(442, 205, 91, 41)
        ctx.stroke()
        ctx.restore()
      }

      // Selected zone ring.
      if (selZone && ZCEN[selZone]) {
        const c0 = ZCEN[selZone],
          core = selZone === "core"
        ctx.save()
        ctx.strokeStyle = "#22d3ee"
        ctx.shadowColor = "#22d3ee"
        ctx.shadowBlur = 16
        ctx.lineWidth = 2.5
        ctx.setLineDash([8, 6])
        ctx.lineDashOffset = -T0 * 20
        ell(
          c0[0],
          c0[1] + (core ? 40 : 10),
          core ? 95 : selZone === "sales" ? 34 : 78,
          core ? 48 : selZone === "sales" ? 18 : 40,
        )
        ctx.stroke()
        ctx.restore()
      }
      // Followed route of the selected transaction.
      if (selItem) {
        const z = zoneOf(selItem)
        ctx.save()
        ctx.lineCap = "round"
        ctx.strokeStyle = "#22d3ee"
        ctx.shadowColor = "#22d3ee"
        ctx.shadowBlur = 18
        ctx.lineWidth = 3.5 * cs
        ctx.globalAlpha = 0.9
        ctx.setLineDash([10, 9])
        ctx.lineDashOffset = (selItem.t === "in" ? -1 : 1) * T0 * 40
        poly(PL[z])
        ctx.stroke()
        ctx.restore()
      }

      // Transaction pills (Prototype 8): position along the route encodes time until due.
      const H2: typeof hits.current = []
      const pill = (
        x: number,
        y: number,
        txt: string,
        c2: string,
        a = 1,
        dash = false,
        id?: string,
        big = false,
      ) => {
        const p = proj(x, y),
          f = cs * (big ? 1.15 : 1)
        ctx.save()
        ctx.globalAlpha = a
        ctx.font = `800 ${10.5 * f}px Inter,Arial,sans-serif`
        const w = Math.max(40 * f, ctx.measureText(txt).width + 14 * f),
          h = 18 * f
        ctx.shadowColor = c2
        ctx.shadowBlur = big ? 18 : 10
        ctx.fillStyle = dash ? "rgba(10,24,54,.88)" : c2
        ctx.strokeStyle = big ? "#fff" : c2
        ctx.lineWidth = big ? 2 : 1.5
        if (dash) ctx.setLineDash([3, 2])
        ctx.beginPath()
        ctx.roundRect(p.x - w / 2, p.y - h / 2, w, h, 8 * f)
        ctx.fill()
        if (dash || big) ctx.stroke()
        ctx.shadowBlur = 0
        ctx.fillStyle = dash ? c2 : "#04101f"
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        ctx.fillText(txt, p.x, p.y + 0.5)
        ctx.restore()
        if (id) H2.push({ id, x: p.x - w / 2, y: p.y - h / 2, w, h })
      }
      if (s.appMode === "replay") {
        PAST.forEach((x) => {
          if (x.d < day - 0.02) return
          const q = pathAt(x.t === "in" ? "cust" : "supp", 1 - (x.d - day) / 14)
          pill(
            q.x,
            q.y,
            (x.t === "in" ? "+" : "−") + sh(md.A(x)),
            x.t === "in" ? "#22e0a0" : "#ff8a45",
            1,
          )
        })
      } else {
        live.forEach((x) => {
          const z = zoneOf(x),
            base = x.d,
            eff = effD(x, oo)
          const c2 = x.t === "in" ? "#22e0a0" : "#ff8a45",
            txt = (x.t === "in" ? "+" : "−") + sh(md.A(x)),
            sel = s.sel === x.id
          if (base >= day - 0.02 && base <= day + H) {
            const q = pathAt(z, 1 - (base - day) / H)
            pill(
              q.x,
              q.y,
              txt,
              c2,
              x.c === "committed" ? 1 : x.c === "likely" ? 0.62 : 0.42,
              x.c === "uncertain",
              x.id,
              sel,
            )
          }
          if (s.appMode === "sim" && eff !== base && eff >= day - 0.02) {
            const q = pathAt(z, 1 - (eff - day) / H)
            pill(
              q.x + 6,
              q.y - 16,
              txt + (eff > H ? " →" : ""),
              "#7fb2ff",
              1,
              true,
              x.id,
            )
          }
        })
      }
      // Executing actions: forklift travels out along the route and back (Prototype 8 dispatch).
      s.tasks.forEach((tk) => {
        if (tk.s !== "Executing" || !tk.startedAt) return
        const it = s.items.find((x) => x.id === tk.item),
          z: Zone = it ? zoneOf(it) : "cust"
        const p = Math.min(1, (Date.now() - tk.startedAt) / 3800)
        const q = pathAt(z, p < 0.5 ? 1 - p * 2 : p * 2 - 1)
        pill(
          q.x,
          q.y - 4,
          "▸ " + tk.n.split(" ").slice(0, 2).join(" "),
          "#ffc400",
        )
      })
      hits.current = H2
      const zp = Math.round(c.z * 100)
      if (zp !== zoomRef.current) {
        zoomRef.current = zp
        setZoomPct(zp)
      }
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])
  const zoomRef = useRef(100)

  // ---- Interaction ----
  const drag = useRef<{ x: number y: number m: number orbit: boolean } | null>(
    null,
  )
  const touches = useRef(new Map<number, { x: number y: number }>())
  const pinch = useRef<number | null>(null)
  const onDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("[data-ui]")) return
    touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (touches.current.size === 2) {
      const [a, b] = [...touches.current.values()]
      pinch.current = Math.hypot(a.x - b.x, a.y - b.y)
      if (drag.current) drag.current.m = 99
    }
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      m: 0,
      orbit: e.button === 2 || e.shiftKey || d3,
    }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  const onMove = (e: React.PointerEvent) => {
    if (touches.current.has(e.pointerId))
      touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (touches.current.size === 2 && pinch.current) {
      const [a, b] = [...touches.current.values()],
        dist = Math.hypot(a.x - b.x, a.y - b.y)
      const r = box.current!.getBoundingClientRect()
      zoomAt(
        dist / pinch.current,
        (a.x + b.x) / 2 - r.left,
        (a.y + b.y) / 2 - r.top,
      )
      Object.assign(cam.current, {
        z: tgt.current.z,
        fx: tgt.current.fx,
        fy: tgt.current.fy,
      })
      pinch.current = dist
      return
    }
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.x,
      dy = e.clientY - d.y
    d.x = e.clientX
    d.y = e.clientY
    d.m += Math.abs(dx) + Math.abs(dy)
    const t = tgt.current,
      c = cam.current
    if (d.orbit) {
      t.yaw = Math.max(-22, Math.min(22, t.yaw + dx * 0.12))
      t.tilt = Math.max(0, Math.min(30, t.tilt - dy * 0.12))
    } else {
      const s = S(c)
      t.fx -= dx / s
      t.fy -= dy / s
      c.fx -= dx / s
      c.fy -= dy / s
      clamp(t)
    }
  }
  const onUp = (e: React.PointerEvent) => {
    touches.current.delete(e.pointerId)
    if (touches.current.size < 2) pinch.current = null
    if (touches.current.size > 0) return
    const d = drag.current
    drag.current = null
    if (!d || d.m > 5) return
    const r = box.current!.getBoundingClientRect(),
      sx = e.clientX - r.left,
      sy = e.clientY - r.top
    const h = hits.current
      .slice()
      .reverse()
      .find((q) => sx >= q.x && sx <= q.x + q.w && sy >= q.y && sy <= q.y + q.h)
    if (h) {
      A.select(h.id)
      return
    }
    const { unproj } = homography(matrix(cam.current))
    const p = unproj(sx, sy)
    let best = "",
      bd = 1e9
    for (const k in ZCEN) {
      const dd = Math.hypot(p.x - ZCEN[k][0], (p.y - ZCEN[k][1]) * 1.6)
      if (dd < bd) {
        bd = dd
        best = k
      }
    }
    A.select(bd < (best === "sales" ? 40 : 95) ? best : null, bd < 95)
  }
  const zoomAt = (f: number, sx?: number, sy?: number) => {
    const t = tgt.current,
      { W, H: Hh } = size.current
    sx ??= W / 2
    sy ??= Hh / 2
    const { unproj } = homography(matrix(t))
    const p = unproj(sx, sy)
    t.z = Math.max(size.current.zMin, Math.min(3, t.z * f))
    const s = S(t)
    t.fx = p.x - (sx - W / 2) / s
    t.fy = p.y - (sy - Hh / 2) / s
    clamp(t)
  }
  useEffect(() => {
    const el = box.current!
    const w = (e: WheelEvent) => {
      e.preventDefault()
      const r = el.getBoundingClientRect()
      zoomAt(e.deltaY < 0 ? 1.12 : 0.89, e.clientX - r.left, e.clientY - r.top)
    }
    el.addEventListener("wheel", w, { passive: false })
    return () => el.removeEventListener("wheel", w)
  }, [])
  const onKey = (e: React.KeyboardEvent) => {
    const t = tgt.current,
      s = S(t),
      step = 60 / s
    const k: Record<string, () => void> = {
      ArrowLeft: () => (t.fx -= step),
      ArrowRight: () => (t.fx += step),
      ArrowUp: () => (t.fy -= step),
      ArrowDown: () => (t.fy += step),
      "+": () => zoomAt(1.25),
      "=": () => zoomAt(1.25),
      "-": () => zoomAt(0.8),
      "0": () => reset(),
    }
    if (k[e.key]) {
      e.preventDefault()
      k[e.key]()
      clamp(t)
    }
  }
  const reset = () => {
    Object.assign(tgt.current, HOME, homeCam())
    setD3(false)
    clamp(tgt.current)
  }
  const rot = (v: number) => {
    const t = tgt.current
    t.yaw = Math.max(-22, Math.min(22, t.yaw + v))
    if (!t.tilt) t.tilt = 12
  }
  const toggle3d = () => {
    const n = !d3
    setD3(n)
    tgt.current.tilt = n ? 20 : 0
    if (!n) tgt.current.yaw = 0
  }

  const cardBtn = (k: string) => () => A.select(k)
  const sel = st.sel,
    selItem = st.items.find((x) => x.id === sel),
    selZone = selItem ? zoneOf(selItem) : sel

  return (
    <div
      ref={box}
      tabIndex={0}
      aria-label="Cash World map. Drag to pan, scroll to zoom, shift-drag to orbit, click an entity to inspect it."
      className="absolute inset-0 cursor-grab touch-none overflow-hidden rounded-xl border border-line bg-deep outline-none select-none active:cursor-grabbing"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={(e) => {
        touches.current.delete(e.pointerId)
        pinch.current = null
        drag.current = null
      }}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={onKey}
    >
      <div
        ref={world}
        className="absolute top-0 left-0 origin-top-left will-change-transform"
        style={{ width: PW, height: PH }}
      >
        <img
          src={plate}
          alt="Isometric Cash World: Cash Core treasury surrounded by Customers, Suppliers, Payroll, Taxes and Financing districts"
          draggable={false}
          className="pointer-events-none block h-full w-full"
        />
      </div>
      <canvas
        ref={cv}
        className="pointer-events-none absolute inset-0 h-full w-full"
      />
      <div className="pointer-events-none absolute inset-0">
        {ZC.map((z) => {
          const info = zones[z.k]
          const on = selZone === z.k
          return (
            <div
              key={z.k}
              ref={(el) => {
                cards.current[z.k] = el
              }}
              className="absolute top-0 left-0 origin-top-left"
              style={compact ? undefined : { minWidth: z.w, minHeight: z.h }}
            >
              <button
                data-ui
                type="button"
                onClick={cardBtn(z.k)}
                className={
                  "pointer-events-auto flex h-full w-max min-w-full rounded-[11px] border text-left shadow-[0_4px_18px_#000a] transition " +
                  (compact
                    ? "items-center gap-2 px-2 py-1.5 "
                    : "gap-2.5 px-3 py-2.5 ") +
                  (info?.fog
                    ? "border-dashed border-[#5a6f9c] bg-[rgba(16,26,52,.86)] "
                    : "bg-[rgba(6,15,36,.9)] ") +
                  (on
                    ? "border-cy! shadow-[0_0_22px_#22d3ee66]"
                    : info?.fog
                      ? ""
                      : "border-[#1c3a78] hover:border-[#3d86ff]")
                }
                aria-label={"Inspect " + z.n}
              >
                <span
                  className={
                    "grid shrink-0 place-items-center rounded-full text-white " +
                    (compact ? "size-6" : "mt-0.5 size-8")
                  }
                  style={{ background: info?.fog ? "#2a3a62" : z.c }}
                >
                  <Icon n={info?.fog ? "lock" : z.i} s={compact ? 13 : 16} />
                </span>
                <span className="flex-1 leading-tight">
                  <b className="block text-[13px] font-semibold whitespace-nowrap">
                    {z.n}
                  </b>
                  <span className="block text-[15px] font-bold whitespace-nowrap">
                    {info?.value}
                  </span>
                  {!compact && (
                    <small className="mt-0.5 block text-[11px] whitespace-nowrap text-sub">
                      {info?.sub}
                    </small>
                  )}
                </span>
              </button>
            </div>
          )
        })}
        <div
          ref={(el) => {
            cards.current["pin-supp"] = el
          }}
          className="absolute top-0 left-0"
          style={{ display: zones.supp?.alert === "red" ? "" : "none" }}
        >
          <button
            data-ui
            type="button"
            onClick={cardBtn("supp")}
            className="pointer-events-auto grid size-7 place-items-center rounded-full border-2 border-current bg-[rgba(6,15,36,.85)] font-extrabold text-rd shadow-[0_0_14px_currentColor]"
            aria-label="Supplier payment due soon"
          >
            !
          </button>
        </div>
        <div
          ref={(el) => {
            cards.current["pin-cust"] = el
          }}
          className="absolute top-0 left-0"
          style={{ display: zones.cust?.alert === "green" ? "" : "none" }}
        >
          <button
            data-ui
            type="button"
            onClick={cardBtn("cust")}
            className="pointer-events-auto grid size-7 place-items-center rounded-full border-2 border-current bg-[rgba(6,15,36,.85)] text-gr shadow-[0_0_14px_currentColor]"
            aria-label="Committed customer money"
          >
            <Icon n="check" s={14} w={2.4} />
          </button>
        </div>
        <div
          ref={(el) => {
            cards.current["pin-core"] = el
          }}
          className="absolute top-0 left-0"
          style={{ display: zones.core?.alert ? "" : "none" }}
        >
          <button
            data-ui
            type="button"
            onClick={cardBtn("core")}
            className="pointer-events-auto grid size-7 place-items-center rounded-[7px] border-2 border-current bg-[rgba(6,15,36,.85)] text-am shadow-[0_0_14px_currentColor]"
            aria-label="Cash Core pressure"
          >
            <Icon n="alert" s={14} w={2.2} />
          </button>
        </div>
        <div
          ref={(el) => {
            cards.current["pin-sales"] = el
          }}
          className="absolute top-0 left-0"
        >
          <button
            data-ui
            type="button"
            onClick={cardBtn("sales")}
            className={
              "pointer-events-auto flex items-center gap-1.5 rounded-full border bg-[rgba(6,15,36,.9)] py-1 pr-2.5 pl-1.5 text-[11px] font-semibold whitespace-nowrap " +
              (sel === "sales"
                ? "border-cy text-cy"
                : "border-[#1c3a78] text-sub hover:border-[#3d86ff]")
            }
            aria-label="Daily sales stream"
          >
            <span className="grid size-4 place-items-center rounded-full bg-[#0f6a5a] text-[9px] text-white">
              ≈
            </span>
            {zones.sales?.value}
          </button>
        </div>
      </div>

      {/* Floating camera controls */}
      <div
        data-ui
        className="glass absolute right-3 bottom-3 flex items-stretch overflow-hidden rounded-[10px]"
      >
        {[
          { i: "plus", l: "Zoom in", f: () => zoomAt(1.3) },
          { i: "minus", l: "Zoom out", f: () => zoomAt(1 / 1.3) },
          ...(compact
            ? []
            : [
                { i: "rotL", l: "Rotate left", f: () => rot(-8) },
                { i: "rotR", l: "Rotate right", f: () => rot(8) },
              ]),
          { i: "tilt", l: d3 ? "Flat view" : "3D tilt", f: toggle3d, on: d3 },
          { i: "home", l: "Reset camera", f: reset },
        ].map((b) => (
          <button
            key={b.l}
            type="button"
            onClick={b.f}
            title={b.l}
            aria-label={b.l}
            className={
              "grid size-9 place-items-center border-r border-[#1a3270] hover:bg-[#12306e] " +
              (b.on ? "bg-[#12306e] text-cy" : "text-[#cfdcff]")
            }
          >
            <Icon n={b.i} s={16} />
          </button>
        ))}
        <div className="grid w-11 place-items-center text-[10px] text-mu">
          {zoomPct}%
        </div>
      </div>

      {/* Legend */}
      <div
        data-ui
        className="glass absolute bottom-3 left-3 hidden h-9 items-center gap-3.5 rounded-[10px] px-3 text-[11px] xl:flex"
      >
        {(Object.keys(LC) as keyof typeof LC[]).map((k) => (
          <span key={k} className="flex items-center gap-1.5 capitalize">
            <i
              className="size-2.5 rounded-full"
              style={{ background: LC[k] }}
            />
            {k}
          </span>
        ))}
        <span className="h-3 w-px bg-line" />
        <span className="flex items-center gap-1.5">
          <i className="h-2.5 w-4 rounded-full bg-gr" />
          Committed
        </span>
        <span className="flex items-center gap-1.5">
          <i className="h-2.5 w-4 rounded-full bg-gr/60" />
          Likely
        </span>
        <span className="flex items-center gap-1.5">
          <i className="h-2.5 w-4 rounded-full border border-dashed border-gr" />
          Uncertain
        </span>
        {st.appMode === "sim" && (
          <span className="flex items-center gap-1.5 text-[#9cc0ff]">
            <i className="h-2.5 w-4 rounded-full border border-dashed border-[#7fb2ff]" />
            Simulated
          </span>
        )}
      </div>
      {overlay}
    </div>
  )
}
