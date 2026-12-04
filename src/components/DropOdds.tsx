import { useState } from "react"
import { createPortal } from "react-dom"
import { CircleHelp } from "lucide-react"
import { dropChance, expectedKillsPerFarmDrop } from "../game/balance.ts"
import { formatGold, formatDecimal, stageTag } from "../game/content.ts"
import { bossDustRange } from "../game/dust.ts"
import { gearTotals } from "../game/items.ts"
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
  const dust = bossDustRange(state.floor, luck)
  const dropFind = gearTotals(state.equipped, state.slotEnchants).dropFind ?? 0
  const farmRate = dropChance(dropFind)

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
                Вещи только с мобов. С каждого моба капает пыль. Босс — пачка пыли для кузницы, без вещи. Повтор того же босса тот же диапазон.
              </p>
              <div className="mt-2 grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 text-xs">
                <span className="text-muted-foreground">С моба</span>
                <span className="tabular-nums text-bone" data-testid="odds-farm-rate">
                  {formatDropChance(farmRate)} · ≈1 с {Math.round(expectedKillsPerFarmDrop(dropFind))} убийств
                </span>
                <span className="text-muted-foreground">С босса</span>
                <span className="tabular-nums text-gold" data-testid="odds-boss-rate">
                  {formatGold(dust.min)}–{formatGold(dust.max)} пыли
                </span>
              </div>
              <div className="mt-2 grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 text-xs">
                <span className="text-[10px] uppercase tracking-wide text-muted-foreground">Редкость с моба</span>
                <span />
                {RARITIES.map((rarity) => (
                  <OddsRow key={rarity} rarity={rarity} farm={farm[rarity]} />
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

function OddsRow({ rarity, farm }: { rarity: Rarity; farm: number }) {
  const locked = farm <= 0
  return (
    <>
      <span className={`font-display ${rarityInkClass(rarity)}`}>{RARITY_LABELS[rarity]}</span>
      <span className="tabular-nums text-bone" data-testid={`odds-farm-${rarity}`}>
        {locked ? `с ${rarityUnlockTag(rarity)}` : formatDropChance(farm)}
      </span>
    </>
  )
}
