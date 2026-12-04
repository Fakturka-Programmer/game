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
  const {
    state,
    challengeBoss,
    toggleNext,
    retreatBoss,
    travel,
    buy,
    equip,
    equipBest,
    unequip,
    salvage,
    salvageAll,
    toggleLock,
    toggleFilterRarity,
    toggleFilterWorse,
    craft,
    enchantSlot,
    seenLoot,
    dismiss,
    reset,
  } = useGame()

  return (
    <main className="relative h-dvh w-full overflow-hidden text-foreground">
      <BiomeBackdrop biome={biomeOf(state.floor)} />
      <div data-testid="arena" className="arena pointer-events-none absolute inset-0" />
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 flex flex-col ${panel ? "h-[28vh]" : "inset-0"}`}
      >
        {!panel && (
          <Hud
            state={state}
            onDismiss={dismiss}
            onChallenge={challengeBoss}
            onToggleNext={toggleNext}
            onRetreat={retreatBoss}
            onTravel={travel}
          />
        )}
        <BattleStage state={state} compact={panel !== null} />
        {!panel && (
          <BottomDock
            unseenLoot={state.unseenLoot}
            onBerserk={() => setPanel("berserk")}
            onGear={() => {
              seenLoot()
              setPanel("gear")
            }}
          />
        )}
      </div>
      <LootToasts state={state} hidden={panel !== null} />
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
          onEquipBest={equipBest}
          onUnequip={unequip}
          onSalvage={salvage}
          onSalvageAll={salvageAll}
          onToggleLock={toggleLock}
          onToggleFilterRarity={toggleFilterRarity}
          onToggleFilterWorse={toggleFilterWorse}
          onCraft={craft}
          onEnchantSlot={enchantSlot}
        />
      )}
    </main>
  )
}
