import { useEffect, useState } from "react"
import { DoorOpen, Skull } from "lucide-react"
import { BOSS_TIMER_MS } from "../game/balance.ts"
import { formatGold } from "../game/content.ts"
import { xpToNextLevel } from "../game/progress.ts"
import { playerCombat } from "../game/stats.ts"
import { biomeName, biomeOf, chapterOf, waveOf } from "../game/world.ts"
import type { GameState } from "../game/types.ts"
import { Button } from "@/components/ui/button"
import { DropOdds } from "./DropOdds.tsx"
import { StagePicker } from "./StagePicker.tsx"

export function Hud({
  state,
  onDismiss,
  onChallenge,
  onToggleNext,
  onRetreat,
  onTravel,
}: {
  state: GameState
  onDismiss: () => void
  onChallenge: () => void
  onToggleNext: () => void
  onRetreat: () => void
  onTravel: (floor: number) => void
}) {
  const maxHp = playerCombat(state).maxHp
  const xpNeed = xpToNextLevel(state.heroLevel)
  const xpPct = Math.max(0, Math.min(100, (state.xp / xpNeed) * 100))

  return (
    <header className="pointer-events-none relative z-20 flex flex-col gap-3 p-3 sm:p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="pointer-events-auto rounded-xl bg-black/45 px-3 py-2 ring-1 ring-white/10">
          <p className="font-display text-[11px] tracking-[0.2em] text-ember">ГНЕВ КУРГАНА</p>
          <p className="mt-1 flex items-center gap-2 font-display text-lg leading-none text-bone" data-testid="stage">
            <span>
              {biomeName(biomeOf(state.floor))} {chapterOf(state.floor)}-{waveOf(state.floor)}
            </span>
            <StagePicker state={state} onTravel={onTravel} />
            <DropOdds state={state} />
            {state.fightingBoss && (
              <span className="rounded-full bg-ember px-2 py-0.5 text-[10px] tracking-widest text-black">
                БОСС
              </span>
            )}
          </p>
          <p className="mt-1 text-xs text-muted-foreground tabular-nums">
            HP {Math.max(0, Math.ceil(state.playerHp))} / {maxHp}
          </p>
          <p className="mt-2 text-[11px] tracking-wide text-muted-foreground uppercase">
            Ур.{" "}
            <span className="font-display text-bone tabular-nums" data-testid="hero-level">
              {state.heroLevel}
            </span>
            <span className="mx-1.5 text-white/20">·</span>
            <span className="font-display text-ember tabular-nums" data-testid="hud-skill-points">
              {state.skillPoints}
            </span>{" "}
            оч.
          </p>
          <div className="mt-1 h-1.5 w-40 max-w-full overflow-hidden rounded-full bg-black/50" data-testid="xp-bar">
            <div className="h-full bg-ember" style={{ width: `${xpPct}%` }} />
          </div>
          <p className="mt-0.5 text-[10px] text-muted-foreground tabular-nums">
            {state.xp} / {xpNeed} опыта
          </p>
        </div>
        <div className="pointer-events-auto rounded-xl bg-black/45 px-3 py-2 text-right ring-1 ring-white/10">
          <p className="text-[11px] tracking-wide text-muted-foreground uppercase">Золото</p>
          <p className="font-display text-2xl leading-none text-gold tabular-nums" data-testid="gold">
            {formatGold(state.gold)}
          </p>
          <p className="mt-1 text-[11px] tracking-wide text-muted-foreground uppercase">Пыль</p>
          <p className="font-display text-sm leading-none text-gold/90 tabular-nums" data-testid="hud-dust">
            {formatGold(state.dust)}
          </p>
        </div>
      </div>

      {state.fightingBoss && state.bossStartedAt > 0 && state.fatalAt <= 0 ? (
        <BossFuse startedAt={state.bossStartedAt} />
      ) : null}

      <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
        {state.fatalAt > 0 ? null : state.fightingBoss ? (
          <>
            <Button
              type="button"
              variant={state.nextBoss ? "default" : "secondary"}
              className="h-11 bg-black/70 font-display ring-1 ring-white/15"
              data-testid="next-boss"
              aria-pressed={state.nextBoss}
              onClick={(event) => {
                event.stopPropagation()
                onToggleNext()
              }}
            >
              <span
                className={`mr-1 inline-flex size-4 items-center justify-center rounded-sm border ${state.nextBoss ? "border-background bg-background text-primary" : "border-bone/50"}`}
                aria-hidden="true"
              >
                {state.nextBoss ? "✓" : ""}
              </span>
              Следующий
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-11 bg-black/70 font-display"
              data-testid="retreat-boss"
              onClick={(event) => {
                event.stopPropagation()
                onRetreat()
              }}
            >
              <DoorOpen />
              Выход
            </Button>
          </>
        ) : (
          <Button
            type="button"
            variant="default"
            className="h-11 font-display"
            data-testid="challenge-boss"
            onClick={(event) => {
              event.stopPropagation()
              onChallenge()
            }}
          >
            <Skull />
            БОСС
          </Button>
        )}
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

function BossFuse({ startedAt }: { startedAt: number }) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    let raf = 0
    const loop = () => {
      setNow(Date.now())
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [startedAt])

  const leftMs = Math.max(0, startedAt + BOSS_TIMER_MS - now)
  const left = leftMs / BOSS_TIMER_MS
  const seconds = Math.ceil(leftMs / 1000)

  return (
    <div className="pointer-events-none mx-auto w-full max-w-md px-2" data-testid="boss-fuse">
      <p className="mb-1 text-center font-display text-xs tabular-nums text-ember">{seconds} с</p>
      <div className="boss-fuse">
        <div className="boss-fuse-rope" style={{ width: `${left * 100}%` }}>
          <span className="boss-fuse-spark" aria-hidden="true" />
        </div>
      </div>
    </div>
  )
}
