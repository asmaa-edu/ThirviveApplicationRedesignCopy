// Line icons (paths from Prototype 8's sidebar plus a few additions), stroke-based, 24px grid.
const P: Record<string, string> = {
  world: "M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9zM12 9v6M9 12h6",
  now: "M3 6h18v12H3zM12 9.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5",
  ahead: "M3 5h18v14H3zM3 9h18M8 3v4M16 3v4",
  outlook: "M5 20V10M10 20V4M15 20v-8M20 20V8",
  evidence: "M6 3h12v18H6zM9 8h6M9 12h6M9 16h3",
  health: "M3 12h4l2-5 4 10 2-5h6",
  audit: "M6 4h12v17H6zM9 4h6v3H9zM9 14l2 2 4-4",
  scen: "M6 3v6a6 6 0 006 6h6M18 15l-3-3M18 15l-3 3M6 21v-6",
  recovery: "M12 3a9 9 0 100 18 9 9 0 000-18M8 12l3 3 5-6",
  protect: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  actions: "M4 6h11M4 12h8M4 18h11M17 15l2 2 3-4M17 4l2 2 3-4",
  outcomes: "M12 3a9 9 0 100 18 9 9 0 000-18M12 3v9l6 3",
  conn: "M6 9.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5M18 3.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5M18 15.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5M8 11l8-5M8 13l8 5",
  ai: "M7 7h10v10H7zM10 4v3M14 4v3M10 17v3M14 17v3M4 10h3M4 14h3M17 10h3M17 14h3",
  search: "M11 4a7 7 0 100 14 7 7 0 000-14M20 20l-4-4",
  bell: "M6 9a6 6 0 1112 0c0 6 2 7 2 7H4s2-1 2-7M10 20a2 2 0 004 0",
  chev: "M6 9l6 6 6-6",
  chevR: "M9 6l6 6-6 6",
  chevL: "M15 6l-6 6 6 6",
  close: "M6 6l12 12M18 6L6 18",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  home: "M12 3a9 9 0 100 18 9 9 0 000-18M12 8v8M8 12h8",
  rotL: "M4 12a8 8 0 1 0 3-6.2M4 4v4h4",
  rotR: "M20 12a8 8 0 1 1-3-6.2M20 4v4h-4",
  tilt: "M3 17l9 4 9-4M3 12l9 4 9-4M12 3l9 4-9 4-9-4z",
  play: "M8 5l11 7-11 7z",
  pause: "M8 5v14M16 5v14",
  route:
    "M5 19a2 2 0 100-4 2 2 0 000 4M19 9a2 2 0 100-4 2 2 0 000 4M7 17h6a3 3 0 000-6h-2a3 3 0 010-6h6",
  target: "M12 4a8 8 0 100 16 8 8 0 000-16M12 9a3 3 0 100 6 3 3 0 000-6",
  vault: "M4 6h16v13H4zM4 10h16M9 14h6",
  in: "M12 4v14M6 12l6 6 6-6",
  out: "M12 20V6M6 12l6-6 6 6",
  users:
    "M8 11a3 3 0 100-6 3 3 0 000 6zM2 20c0-3.5 2.7-6 6-6s6 2.5 6 6M16 11a2.5 2.5 0 100-5M17 14c2.5.3 4.5 2.4 4.5 6",
  bank: "M3 9l9-5 9 5M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18",
  truck:
    "M3 6h11v10H3zM14 9h4l3 3v4h-7M7 19a2 2 0 100-4 2 2 0 000 4M17 19a2 2 0 100-4 2 2 0 000 4",
  alert: "M12 4l9 16H3zM12 10v4M12 17v.5",
  check: "M5 12l5 5 9-10",
  lock: "M5 11h14v10H5zM8 11V7a4 4 0 018 0v4",
  menu: "M4 6h16M4 12h16M4 18h16",
  panel: "M3 4h18v16H3zM15 4v16",
  spark:
    "M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6",
  upload: "M12 16V4M7 9l5-5 5 5M4 20h16",
  doc: "M7 3h7l5 5v13H7zM14 3v5h5",
  clock: "M12 3a9 9 0 100 18 9 9 0 000-18M12 7v5l3 2",
  send: "M4 12l16-8-6 16-3-7z",
  layers: "M12 3l9 5-9 5-9-5zM3 13l9 5 9-5",
  filter: "M4 5h16l-6 8v6l-4-2v-4z",
}

export type IconName = keyof typeof P

export default function Icon({
  n,
  s = 18,
  className = "",
  w = 1.7,
}: {
  n: IconName | string
  s?: number
  className?: string
  w?: number
}) {
  return (
    <svg
      width={s}
      height={s}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={w}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={"shrink-0 " + className}
      aria-hidden="true"
    >
      <path d={P[n] || P.spark} />
    </svg>
  )
}
