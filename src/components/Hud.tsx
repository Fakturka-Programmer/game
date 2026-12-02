import { attackDamage } from "../game/balance.ts"
import { formatGold } from "../game/content.ts"
import type { GameState } from "../game/types.ts"
import { Button } from "@/components/ui/button"

export function Hud({ state, onDismiss }: { state: GameState; onDismiss: () => void }) {
  return (
    <header className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-[11px] tracking-[0.22em] text-ember">ГНЕВ КУРГАНА</p>
          <h1 className="font-display text-3xl leading-none text-foreground" data-testid="stage">
            Этап {state.stage}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Удар {attackDamage(state.levels.attack)} · сражено {formatGold(state.kills)}
          </p>
        </div>
        <div className="rounded-xl bg-card px-3 py-2 text-right ring-1 ring-foreground/10">
          <p className="text-[11px] tracking-wide text-muted-foreground uppercase">Золото</p>
          <p className="font-display text-2xl leading-none text-gold tabular-nums" data-testid="gold">
            {formatGold(state.gold)}
          </p>
        </div>
      </div>

      {state.notice && (
        <div className="flex items-start justify-between gap-3 rounded-xl bg-card px-3 py-3 ring-1 ring-ember/40">
          <p className="text-sm text-foreground">{state.notice}</p>
          <Button variant="ghost" size="sm" onClick={onDismiss}>
            Скрыть
          </Button>
        </div>
      )}
    </header>
  )
}
