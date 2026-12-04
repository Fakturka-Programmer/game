import type { ReactNode } from "react"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { enemyMaxHp } from "../game/balance.ts"
import { playerCombat } from "../game/stats.ts"
import { describeEnemy } from "../game/world.ts"
import type { GameState } from "../game/types.ts"
import { DropOdds } from "./DropOdds.tsx"

export function LiveSheet({
  title,
  subtitle,
  extra,
  state,
  onClose,
  onScroll,
  veil,
  onVeilClick,
  children,
}: {
  title: string
  subtitle?: string
  extra?: ReactNode
  state: GameState
  onClose: () => void
  onScroll?: () => void
  veil?: boolean
  onVeilClick?: () => void
  children: ReactNode
}) {
  const enemy = describeEnemy(state.enemyKind, state.fightingBoss)
  const maxEnemy = enemyMaxHp(state.floor, state.fightingBoss)
  const maxPlayer = playerCombat(state).maxHp

  return (
    <div className="absolute inset-0 z-40 flex flex-col" data-testid="live-sheet">
      <button
        type="button"
        className="h-[28vh] shrink-0 bg-black/10"
        onClick={onClose}
        aria-label="Смотреть бой"
      />
      <section className="flex min-h-0 flex-1 flex-col rounded-t-2xl bg-[#140e0c]/95 ring-1 ring-white/15">
        <div
          className={`flex items-start justify-between gap-3 border-b border-white/10 px-4 py-3 ${veil ? "opacity-40" : ""}`}
        >
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 font-display text-lg text-bone">
              {title}
              <DropOdds state={state} />
            </h2>
            {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
            <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] tabular-nums text-bone/80">
              <span>
                Ты {Math.max(0, Math.ceil(state.playerHp))}/{maxPlayer}
              </span>
              <span data-testid="sheet-enemy-hp">
                {enemy.name} {Math.max(0, Math.ceil(state.enemyHp))}/{maxEnemy}
              </span>
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {extra}
            <Button type="button" variant="ghost" size="icon" onClick={onClose} aria-label="Закрыть">
              <X />
            </Button>
          </div>
        </div>
        <div className="relative min-h-0 flex-1 overflow-auto" onScroll={onScroll}>
          {veil && (
            <div
              data-testid="equip-veil"
              className="equip-veil"
              onClick={(event) => {
                event.stopPropagation()
                onVeilClick?.()
              }}
            />
          )}
          {children}
        </div>
      </section>
    </div>
  )
}
