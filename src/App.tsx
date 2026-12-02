import { BattleStage } from "./components/BattleStage.tsx"
import { Hud } from "./components/Hud.tsx"
import { UpgradePanel } from "./components/UpgradePanel.tsx"
import { useGame } from "./game/useGame.ts"

export default function App() {
  const game = useGame()

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col gap-4 px-4 py-4 sm:px-6 sm:py-6">
      <Hud state={game.state} onDismiss={game.dismiss} />
      <div className="grid flex-1 items-stretch gap-4 md:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.8fr)] md:grid-rows-[minmax(420px,1fr)]">
        <BattleStage state={game.state} onTap={game.tap} />
        <UpgradePanel
          state={game.state}
          onBuy={game.buy}
          onRetreat={game.retreat}
          onToggleHold={game.toggleHold}
          onReset={game.reset}
        />
      </div>
    </main>
  )
}
