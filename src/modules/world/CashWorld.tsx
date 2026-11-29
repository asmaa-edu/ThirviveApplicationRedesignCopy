import Icon from "../../components/Icon"
import { Kpi, Pill, Workspace, statusTone } from "../../components/ui"
import { dt, fmt, H } from "../../lib/model"
import { useStore } from "../../lib/store"
import MapView from "./MapView"
import { SimConsole, TrackingDock, WorldPanel, useZones } from "./parts"

export default function CashWorld() {
  const { st, m, o, A } = useStore()
  const zones = useZones()
  const day = Math.max(0, st.day)
  const sim = st.appMode === "sim",
    replay = st.appMode === "replay"
  const s = m.statsX(st.mode, o),
    b = m.stats()
  const c = replay ? m.cashPast(st.day) : m.cashX(day, st.mode, o)
  const stt = m.status(sim ? o : {})
  const run =
    s.neg >= 0
      ? "Out " + dt(s.neg)
      : s.dip >= 0
        ? "Dips " + dt(s.dip)
        : "30+ days"
  const tag = sim ? (
    <Pill tone="violet">SIM</Pill>
  ) : replay ? (
    <Pill tone="blue">REPLAY</Pill>
  ) : null
  const delta = (a: number, bb: number) =>
    sim && a !== bb ? (
      <span className={a < bb ? "text-[#ff8a8f]" : "text-gr"}>
        {" "}
        {a > bb ? "+" : "−"}
        {fmt(Math.abs(a - bb))} vs live
      </span>
    ) : null
  const sS = m.statsX("safe", sim ? o : {})
  const hd =
    stt === "SAFE"
      ? "Above buffer for 30 days on sure money"
      : stt === "WATCH"
        ? "Dips below buffer " + dt(sS.dip) + " on sure money"
        : "Cash runs out " + dt(sS.neg) + " on sure money"

  return (
    <Workspace
      panelTitle={st.sel ? "Selected entity" : "Briefing"}
      kpis={
        <>
          <Kpi
            icon="vault"
            tone="#0d6a50"
            label={"Cash available · " + (st.day ? dt(st.day) : "today")}
            badge={tag}
            value={
              <>
                {fmt(c)}{" "}
                <small className="text-[11px] font-medium text-sub">EGP</small>
              </>
            }
            sub={
              <>
                +{fmt(m.SALES * (sim ? st.sim.sales : 1))}/day sales (approx.)
                {delta(c, replay ? c : m.cash(day))}
              </>
            }
            onClick={() => A.select("core")}
            active={st.sel === "core"}
          />
          <Kpi
            icon="check"
            tone="#1a4fb8"
            label="Safe to spend"
            badge={tag}
            value={fmt(s.safe)}
            sub={
              <>
                {st.mode === "safe" ? "Sure money only" : "Sure + likely"}
                {delta(s.safe, b.safe)}
              </>
            }
            onClick={() => A.nav("now")}
          />
          <Kpi
            icon="clock"
            tone="#b8581a"
            label="Runway"
            badge={tag}
            value={run}
            sub={
              s.dip >= 0
                ? "Below buffer " + dt(s.dip)
                : "Above buffer for " + H + " days"
            }
            onClick={() => A.nav("now")}
          />
          <Kpi
            icon="alert"
            tone={stt === "SAFE" ? "#0d6a50" : "#8a2a1f"}
            label="Cash health"
            value={
              <span className="flex items-center gap-1.5">
                <Pill tone={statusTone(stt)}>{stt}</Pill>
                {st.fog && <Pill tone="grey">LIMITED DATA</Pill>}
              </span>
            }
            sub={hd}
            onClick={() =>
              stt !== "SAFE" ? A.nav("recovery") : A.nav("health")
            }
          />
        </>
      }
      bottom={<TrackingDock />}
      panel={<WorldPanel />}
      mainClass="min-h-[320px]"
    >
      <MapView
        zones={zones}
        overlay={
          <>
            <SimConsole />
            {st.sel && (
              <div
                data-ui
                className="glass absolute top-3 left-3 flex items-center gap-2 rounded-[10px] py-1.5 pr-1.5 pl-3 text-[11.5px]"
              >
                <Icon n="target" s={14} className="text-cy" />
                <span className="max-w-[260px] truncate">
                  Focused:{" "}
                  <b>
                    {st.sel === "core"
                      ? "Cash Core"
                      : st.sel === "sales"
                        ? "Daily sales"
                        : m.live().find((x) => x.id === st.sel)?.n ||
                          zonesName(st.sel)}
                  </b>
                </span>
                <button
                  type="button"
                  onClick={() => A.select(null, false)}
                  className="grid size-6 place-items-center rounded-md text-mu hover:bg-raise hover:text-tx"
                  aria-label="Clear selection"
                >
                  <Icon n="close" s={13} />
                </button>
              </div>
            )}
          </>
        }
      />
    </Workspace>
  )
}

const zonesName = (k: string) =>
  ({
    cust: "Customers",
    supp: "Suppliers & rent",
    pay: "Payroll",
    tax: "Taxes",
    fin: "Financing",
  })[k] || k
