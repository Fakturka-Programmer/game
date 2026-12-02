import { playerMaxHp } from "../game/balance.ts"
import { formatGold } from "../game/content.ts"
import { floorLabel, isBoss } from "../game/world.ts"
import type { GameState } from "../game/types.ts"
import { Button } from "@/components/ui/button"

export function Hud({ state, onDismiss }: { state: GameState; onDismiss: () => void }) {
  const boss = isBoss(state.floor)
  const maxHp = playerMaxHp(state.levels.health)

  return (
    <header className="pointer-events-none relative z-20 flex flex-col gap-3 p-3 sm:p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="pointer-events-auto rounded-xl bg-black/45 px-3 py-2 ring-1 ring-white/10">
          <p className="font-display text-[11px] tracking-[0.2em] text-ember">ГНЕВ КУРГАНА</p>
          <p className="mt-1 flex items-center gap-2 font-display text-lg leading-none text-bone" data-testid="stage">
            {floorLabel(state.floor)}
            {boss && (
              <span className="rounded-full bg-ember px-2 py-0.5 text-[10px] tracking-widest text-black">
                БОСС
              </span>
            )}
          </p>
          <p className="mt-1 text-xs text-muted-foreground tabular-nums">
            HP {Math.max(0, Math.ceil(state.playerHp))} / {maxHp}
          </p>
        </div>
        <div className="pointer-events-auto rounded-xl bg-black/45 px-3 py-2 text-right ring-1 ring-white/10">
          <p className="text-[11px] tracking-wide text-muted-foreground uppercase">Золото</p>
          <p className="font-display text-2xl leading-none text-gold tabular-nums" data-testid="gold">
            {formatGold(state.gold)}
          </p>
        </div>
      </div>

      {state.notice && (
        <div className="pointer-events-auto flex items-start justify-between gap-3 rounded-xl bg-black/70 px-3 py-3 ring-1 ring-ember/50">
          <p className="text-sm text-foreground">{state.notice}</p>
          <Button variant="ghost" size="sm" onClick={onDismiss}>
            Скрыть
          </Button>
        </div>
      )}
    </header>
  )
}
