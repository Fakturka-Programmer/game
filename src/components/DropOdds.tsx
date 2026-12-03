import { useState } from "react"
import { createPortal } from "react-dom"
import { CircleHelp } from "lucide-react"
import {
  BOSS_SECOND_DROP_CHANCE,
  FARM_DROP_CHANCE,
  expectedKillsPerFarmDrop,
} from "../game/balance.ts"
import { formatDecimal, stageTag } from "../game/content.ts"
import {
  dropLuck,
  formatDropChance,
  RARITIES,
  RARITY_LABELS,
  rarityChances,
  rarityInkClass,
  rarityUnlockTag,
} from "../game/rarity.ts"
import type { GameState, Rarity } from "../game/types.ts"

export function DropOdds({ state }: { state: GameState }) {
  const [open, setOpen] = useState(false)
  const [anchor, setAnchor] = useState({ top: 0, left: 0 })
  const luck = dropLuck(state.levels)
  const farm = rarityChances(state.floor, false, luck)
  const boss = rarityChances(state.floor, true, luck)

  return (
    <span className="relative inline-flex">
      <button
        type="button"
        data-testid="drop-odds"
        className="inline-flex size-6 items-center justify-center rounded-full bg-black/40 text-bone/80 ring-1 ring-white/20 hover:bg-black/60 hover:text-bone"
        aria-label="Вероятности добычи"
        aria-expanded={open}
        onClick={(event) => {
          event.stopPropagation()
          const rect = event.currentTarget.getBoundingClientRect()
          setAnchor({ top: rect.bottom + 8, left: rect.left })
          setOpen((current) => !current)
        }}
      >
        <CircleHelp className="size-3.5" />
      </button>
      {open &&
        createPortal(
          <>
            <button
              type="button"
              className="fixed inset-0 z-50 cursor-default"
              aria-label="Закрыть вероятности"
              onClick={() => setOpen(false)}
            />
            <div
              data-testid="drop-odds-panel"
              className="fixed z-50 w-[min(18.5rem,calc(100vw-2rem))] rounded-xl bg-[#140e0c]/96 p-3 text-left shadow-[0_12px_32px_rgba(0,0,0,0.5)] ring-1 ring-white/15"
              style={{ top: anchor.top, left: Math.min(anchor.left, window.innerWidth - 308) }}
            >
              <p className="font-display text-sm text-bone">Добыча · {stageTag(state.floor)}</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Шанс за убийство один на всех этажах. Долгий бой не даёт больше вещей — только редкость растёт глубже.
              </p>
              <div className="mt-2 grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 text-xs">
                <span className="text-muted-foreground">С моба</span>
                <span className="tabular-nums text-bone" data-testid="odds-farm-rate">
                  {formatDropChance(FARM_DROP_CHANCE)} · ≈1 с {Math.round(expectedKillsPerFarmDrop())} убийств
                </span>
                <span className="text-muted-foreground">С босса</span>
                <span className="tabular-nums text-bone" data-testid="odds-boss-rate">
                  всегда + {formatDropChance(BOSS_SECOND_DROP_CHANCE)} вторая
                </span>
              </div>
              <div className="mt-2 grid grid-cols-[1fr_auto_auto] items-center gap-x-3 gap-y-1 text-xs">
                <span />
                <span className="text-[10px] uppercase tracking-wide text-muted-foreground">Фарм</span>
                <span className="text-[10px] uppercase tracking-wide text-muted-foreground">Босс</span>
                {RARITIES.map((rarity) => (
                  <OddsRow key={rarity} rarity={rarity} farm={farm[rarity]} boss={boss[rarity]} />
                ))}
              </div>
              <p className="mt-2 text-[11px] text-muted-foreground">
                Удача прокачки ×{formatDecimal(luck)}
              </p>
            </div>
          </>,
          document.body,
        )}
    </span>
  )
}

function OddsRow({
  rarity,
  farm,
  boss,
}: {
  rarity: Rarity
  farm: number
  boss: number
}) {
  const locked = farm <= 0 && boss <= 0
  return (
    <>
      <span className={`font-display ${rarityInkClass(rarity)}`}>{RARITY_LABELS[rarity]}</span>
      <span className="tabular-nums text-bone" data-testid={`odds-farm-${rarity}`}>
        {locked ? `с ${rarityUnlockTag(rarity)}` : formatDropChance(farm)}
      </span>
      <span className="tabular-nums text-bone" data-testid={`odds-boss-${rarity}`}>
        {locked ? "—" : formatDropChance(boss)}
      </span>
    </>
  )
}
