import { useState } from "react"
import {
  MobileMenu,
  MobileTabBar,
  Sidebar,
  Toast,
  TopBar,
} from "./components/Shell"
import { useMedia } from "./components/ui"
import { StoreProvider, useStore, type ModuleId } from "./lib/store"
import { AiMcp, Actions, Connections, Outcomes } from "./modules/act"
import { Protection, Recovery, Scenarios } from "./modules/decide"
import { Audit, DataHealth, Evidence } from "./modules/investigate"
import { CashAhead, CashNow, StrategicOutlook } from "./modules/plan"
import CashWorld from "./modules/world/CashWorld"

const MODULES: Record<ModuleId, () => React.JSX.Element> = {
  world: CashWorld,
  now: CashNow,
  ahead: CashAhead,
  outlook: StrategicOutlook,
  evidence: Evidence,
  health: DataHealth,
  audit: Audit,
  scen: Scenarios,
  recovery: Recovery,
  protect: Protection,
  actions: Actions,
  outcomes: Outcomes,
  conn: Connections,
  ai: AiMcp,
}

function Shell() {
  const { st } = useStore()
  const M = MODULES[st.module]
  const mobile = useMedia("(max-width: 767px)")
  const [menu, setMenu] = useState(false)
  return (
    <div className="flex h-dvh min-h-[480px] w-full overflow-hidden bg-[radial-gradient(1200px_600px_at_60%_-10%,#0a1b40,#030917_70%)]">
      {!mobile && <Sidebar />}
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar mobile={mobile} onMenu={() => setMenu(true)} />
        <main className="flex min-h-0 min-w-0 flex-1" key={st.module}>
          <M />
        </main>
        {mobile && <MobileTabBar onMore={() => setMenu(true)} />}
      </div>
      {mobile && <MobileMenu open={menu} onClose={() => setMenu(false)} />}
      <Toast />
    </div>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}
