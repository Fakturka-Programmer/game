import { RAGE_MAX } from "../game/balance.ts"
import { formatDps, formatGold } from "../game/content.ts"
import type { GameState } from "../game/types.ts"
import { Button } from "@/components/ui/button"

export function Hud({ state, onDismiss }: { state: GameState; onDismiss: () => void }) {
  const berserk = state.berserkUntil > 0
  const ragePct = berserk ? 100 : Math.min(100, (state.rage / RAGE_MAX) * 100)

  return (
    <header className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-[11px] tracking-[0.22em] text-ember">ГНЕВ КУРГАНА</p>
          <h1 className="font-display text-3xl leading-none text-foreground" data-testid="stage">
            Этап {state.stage}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Удар {formatDps(state)}/с · сражено {formatGold(state.kills)}
          </p>
        </div>
        <div className="rounded-xl bg-card px-3 py-2 text-right ring-1 ring-foreground/10">
          <p className="text-[11px] tracking-wide text-muted-foreground uppercase">Золото</p>
          <p className="font-display text-2xl leading-none text-gold tabular-nums" data-testid="gold">
            {formatGold(state.gold)}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <span className="w-16 text-xs text-muted-foreground">{berserk ? "Берсерк" : "Ярость"}</span>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/40" aria-hidden="true">
          <div
            className={berserk ? "h-full bg-ember" : "h-full bg-gold"}
            style={{ width: `${ragePct}%` }}
          />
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
