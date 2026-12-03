import { Gauge, Heart, HeartPulse, Sparkles, Swords, Zap } from "lucide-react"
import { Button } from "@/components/ui/button"
import { formatGold, nextUpgradeCost, UPGRADES } from "../game/content.ts"
import { UPGRADE_CAPS } from "../game/balance.ts"
import type { GameState, UpgradeId } from "../game/types.ts"
import { LiveSheet } from "./LiveSheet.tsx"
import { Berserker } from "./figures.tsx"

const ICONS: Record<UpgradeId, typeof Swords> = {
  attack: Swords,
  health: Heart,
  attackSpeed: Gauge,
  critChance: Sparkles,
  critDamage: Zap,
  healthRegen: HeartPulse,
}

export function TrainingPanel({
  state,
  onBuy,
  onClose,
  onReset,
}: {
  state: GameState
  onBuy: (id: UpgradeId) => void
  onClose: () => void
  onReset: () => void
}) {
  return (
    <LiveSheet
      title="Берсерк"
      extra={
        <span className="font-display text-ember tabular-nums" data-testid="skill-points">
          {state.skillPoints} оч.
        </span>
      }
      state={state}
      onClose={onClose}
    >
      <div className="grid min-h-0 flex-1 gap-4 p-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="hidden flex-col items-center justify-center lg:flex">
          <p className="mb-2 font-display text-sm text-muted-foreground">Тренировка берсерка</p>
          <Berserker pose="idle" large />
        </div>

        <div className="flex flex-col gap-2">
          {UPGRADES.map((upgrade) => {
            const cost = nextUpgradeCost(state, upgrade.id)
            const affordable = cost !== null && state.skillPoints >= cost
            const capped = state.levels[upgrade.id] >= UPGRADE_CAPS[upgrade.id]
            const Icon = ICONS[upgrade.id]
            return (
              <div
                key={upgrade.id}
                className="flex items-center gap-3 rounded-xl bg-[#1c1612] px-3 py-3 ring-1 ring-white/10"
              >
                <Icon className="size-5 shrink-0 text-ember" />
                <div className="min-w-0 flex-1">
                  <p className="font-display text-sm text-bone">
                    {upgrade.name}{" "}
                    <span className="font-sans text-muted-foreground">ур. {state.levels[upgrade.id]}</span>
                  </p>
                  <p className="text-sm tabular-nums">
                    <span className="text-muted-foreground">{upgrade.current(state)}</span>
                    {!capped && (
                      <>
                        <span className="mx-2 text-muted-foreground">→</span>
                        <span className="text-[oklch(0.78_0.16_145)]">{upgrade.next(state)}</span>
                      </>
                    )}
                  </p>
                </div>
                <Button
                  type="button"
                  variant={affordable ? "default" : "outline"}
                  disabled={!affordable}
                  data-testid={`upgrade-${upgrade.id}`}
                  onClick={() => onBuy(upgrade.id)}
                  className="h-11 min-w-20 font-display tabular-nums"
                >
                  {cost === null ? "—" : `${formatGold(cost)} оч.`}
                </Button>
              </div>
            )
          })}
          <Button type="button" variant="ghost" className="mt-2 self-start" onClick={onReset}>
            Начать сначала
          </Button>
        </div>
      </div>
    </LiveSheet>
  )
}
