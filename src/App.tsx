import { useState } from "react"
import { BattleStage } from "./components/BattleStage.tsx"
import { BiomeBackdrop } from "./components/BiomeBackdrop.tsx"
import { BottomDock } from "./components/BottomDock.tsx"
import { GearPanel } from "./components/GearPanel.tsx"
import { Hud } from "./components/Hud.tsx"
import { LootToasts } from "./components/LootToasts.tsx"
import { TrainingPanel } from "./components/TrainingPanel.tsx"
import { biomeOf } from "./game/world.ts"
import { useGame } from "./game/useGame.ts"

export default function App() {
  const [panel, setPanel] = useState<"berserk" | "gear" | null>(null)
  const { state, tap, challengeBoss, toggleNext, retreatBoss, buy, equip, unequip, seenLoot, dismiss, reset } =
    useGame(panel !== null)

  return (
    <main className="relative h-dvh w-full overflow-hidden text-foreground">
      <BiomeBackdrop biome={biomeOf(state.floor)} />
      <button
        type="button"
        data-testid="arena"
        aria-label="Ударить"
        onClick={tap}
        className="arena absolute inset-0 cursor-pointer"
      />
      <div className="pointer-events-none absolute inset-0 flex flex-col">
        <Hud
          state={state}
          onDismiss={dismiss}
          onChallenge={challengeBoss}
          onToggleNext={toggleNext}
          onRetreat={retreatBoss}
        />
        <BattleStage state={state} />
        <LootToasts state={state} />
        <BottomDock
          unseenLoot={state.unseenLoot}
          onBerserk={() => setPanel("berserk")}
          onGear={() => {
            seenLoot()
            setPanel("gear")
          }}
        />
      </div>
      {panel === "berserk" && (
        <TrainingPanel
          state={state}
          onBuy={buy}
          onClose={() => setPanel(null)}
          onReset={() => {
            reset()
            setPanel(null)
          }}
        />
      )}
      {panel === "gear" && (
        <GearPanel
          state={state}
          onClose={() => setPanel(null)}
          onEquip={equip}
          onUnequip={unequip}
        />
      )}
    </main>
  )
}
