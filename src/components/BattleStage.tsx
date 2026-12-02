import { averageDamage, enemyMaxHp, isBoss } from "../game/balance.ts"
import { enemyOf } from "../game/content.ts"
import type { GameState } from "../game/types.ts"
import { Beast, Berserker, Campfire } from "./figures.tsx"

export function BattleStage({ state, onTap }: { state: GameState; onTap: () => void }) {
  const enemy = enemyOf(state.stage)
  const boss = isBoss(state.stage)
  const maxHp = enemyMaxHp(state.stage)
  const hpPct = Math.max(0, Math.min(100, (state.enemyHp / maxHp) * 100))
  const hits = Math.max(1, Math.ceil(state.enemyHp / Math.max(1, averageDamage(state.levels))))
  const berserk = state.berserkUntil > 0

  return (
    <button
      type="button"
      onClick={onTap}
      data-testid="arena"
      className={`arena relative flex h-full min-h-[300px] w-full cursor-pointer flex-col overflow-hidden rounded-2xl bg-[oklch(0.15_0.02_50)] p-4 text-left ring-1 ring-foreground/10 sm:min-h-[340px] ${berserk ? "berserk-glow" : ""} ${boss ? "ring-ember/70" : ""}`}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,oklch(0.34_0.07_45)_0%,transparent_58%)]" />
      <div className="relative flex items-center justify-between gap-2">
        <span className="rounded-full bg-black/30 px-2 py-1 text-xs text-bone">
          {boss ? "Босс этапа" : "Нажмите, чтобы ударить"}
        </span>
        <span className="text-xs text-muted-foreground">≈ {hits} уд.</span>
      </div>

      <div className="relative mt-2 flex flex-1 items-end justify-between">
        <Berserker swingKey={state.hitSerial} berserk={berserk} />
        <div className="mb-2 hidden sm:block">
          <Campfire />
        </div>
        <div className="relative flex flex-col items-center">
          {state.floats.map((hit, index) => (
            <span
              key={hit.id}
              className={`dmg-float pointer-events-none absolute font-display tabular-nums ${hit.crit ? "text-xl text-ember" : "text-base text-gold"}`}
              style={{ right: `${6 + (hit.id % 3) * 14}%`, top: `${-12 - (index % 3) * 8}%` }}
            >
              {hit.amount}
            </span>
          ))}
          <Beast kind={enemy.kind} flinchKey={state.hitSerial} />
        </div>
      </div>

      <div className="relative mt-2">
        <div className="mb-1 flex items-baseline justify-between gap-2">
          <p className="font-display text-sm text-foreground">{enemy.name}</p>
          <p className="text-xs text-muted-foreground tabular-nums" data-testid="enemy-hp">
            {Math.max(0, Math.ceil(state.enemyHp))} / {maxHp}
          </p>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-black/50" aria-hidden="true">
          <div
            className={boss ? "h-full bg-ember" : "h-full bg-[oklch(0.62_0.18_28)]"}
            style={{ width: `${hpPct}%` }}
          />
        </div>
      </div>
    </button>
  )
}
