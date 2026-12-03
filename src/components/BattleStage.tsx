import { useEffect, useState } from "react"
import { enemyInterval, enemyMaxHp } from "../game/balance.ts"
import { deathPhase, youDiedSecondsLeft } from "../game/berserker.ts"
import { playerCombat } from "../game/stats.ts"
import { describeEnemy } from "../game/world.ts"
import type { GameState } from "../game/types.ts"
import { Beast, Berserker } from "./figures.tsx"

export function BattleStage({ state, compact = false }: { state: GameState; compact?: boolean }) {
  const enemy = describeEnemy(state.enemyKind, state.fightingBoss)
  const maxEnemy = enemyMaxHp(state.floor, state.fightingBoss)
  const maxPlayer = playerCombat(state).maxHp
  const enemyPct = Math.max(0, Math.min(100, (state.enemyHp / maxEnemy) * 100))
  const playerPct = Math.max(0, Math.min(100, (state.playerHp / maxPlayer) * 100))
  const enemyHits = state.floats.filter((hit) => hit.onto === "enemy")
  const playerHits = state.floats.filter((hit) => hit.onto === "player")

  return (
    <div
      className={`relative flex min-h-0 flex-1 flex-col justify-end ${compact ? "pb-1" : "pb-[18vh] sm:pb-[16vh]"}`}
    >
      <YouDiedBanner fatalAt={state.fatalAt} compact={compact} />
      <div className="relative mx-auto grid w-full max-w-3xl grid-cols-2 items-end px-2">
        <div className="relative flex flex-col items-center justify-end">
          {playerHits.map((hit, index) => (
            <span
              key={hit.id}
              className="dmg-float pointer-events-none absolute font-display text-lg text-ember tabular-nums"
              style={{ left: `${20 + (index % 3) * 16}%`, top: `${-8 - (index % 3) * 10}%` }}
            >
              {hit.amount}
            </span>
          ))}
          <div className="mb-2 w-28 sm:w-36">
            <div className="h-1.5 overflow-hidden rounded-full bg-black/50">
              <div className="h-full bg-[oklch(0.72_0.17_145)]" style={{ width: `${playerPct}%` }} />
            </div>
          </div>
          <Berserker
            lastHitAt={state.lastHitAt}
            nextHitAt={state.nextPlayerHitAt}
            intervalMs={playerCombat(state).interval}
            fatalAt={state.fatalAt}
            hurtKey={state.hurtSerial}
            compact={compact}
          />
        </div>

        <div className="relative flex flex-col items-center justify-end">
          {enemyHits.map((hit, index) => (
            <span
              key={hit.id}
              className={`dmg-float pointer-events-none absolute font-display tabular-nums ${hit.crit ? "text-xl text-ember" : "text-base text-gold"}`}
              style={{ right: `${6 + (hit.id % 3) * 14}%`, top: `${-12 - (index % 3) * 8}%` }}
            >
              {hit.amount}
            </span>
          ))}
          <p className="mb-1 font-display text-xs text-bone sm:text-sm">{enemy.name}</p>
          <div className="mb-2 w-32 sm:w-44">
            <div className="mb-1 flex justify-end text-[10px] text-bone/80 tabular-nums" data-testid="enemy-hp">
              {Math.max(0, Math.ceil(state.enemyHp))} / {maxEnemy}
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-black/50">
              <div
                className={enemy.boss ? "h-full bg-ember" : "h-full bg-[oklch(0.62_0.18_28)]"}
                style={{ width: `${enemyPct}%` }}
              />
            </div>
          </div>
          <Beast
            kind={enemy.kind}
            flinchKey={state.hitSerial}
            boss={enemy.boss}
            compact={compact}
            lastEnemyHitAt={state.lastEnemyHitAt}
            nextEnemyHitAt={state.nextEnemyHitAt}
            enemyIntervalMs={enemyInterval(state.floor, state.fightingBoss)}
            enemyFatalAt={state.enemyFatalAt}
            playerFatalAt={state.fatalAt}
          />
        </div>
      </div>
    </div>
  )
}

function YouDiedBanner({ fatalAt, compact }: { fatalAt: number; compact: boolean }) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (fatalAt <= 0) return
    let raf = 0
    const loop = () => {
      setNow(Date.now())
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [fatalAt])

  if (compact || deathPhase(fatalAt, now) !== "down") return null
  const seconds = youDiedSecondsLeft(fatalAt, now)

  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-[8%] z-30 flex justify-center px-4"
      data-testid="you-died"
    >
      <div className="rounded-2xl bg-black/80 px-6 py-4 text-center ring-1 ring-ember/60">
        <p className="font-display text-2xl tracking-wide text-ember sm:text-3xl">Вы умерли</p>
        <p className="mt-2 text-sm text-bone/80 tabular-nums">Возрождение через {seconds} с</p>
      </div>
    </div>
  )
}
