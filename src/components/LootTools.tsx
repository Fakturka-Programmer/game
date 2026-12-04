import { useState } from "react"
import { Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { formatGold, stageTag } from "../game/content.ts"
import { canCraftRarity, craftCost, bagSalvageDust } from "../game/dust.ts"
import { RARITIES, RARITY_LABELS, rarityInkClass } from "../game/rarity.ts"
import type { GameState, Rarity } from "../game/types.ts"

export function LootTools({
  state,
  onSalvageAll,
  onToggleRarity,
  onToggleWorse,
  onCraft,
}: {
  state: GameState
  onSalvageAll: () => void
  onToggleRarity: (rarity: Rarity) => void
  onToggleWorse: () => void
  onCraft: (rarity: Rarity, tier: number) => void
}) {
  const [confirmAll, setConfirmAll] = useState(false)
  const [craftRarity, setCraftRarity] = useState<Rarity>("grey")
  const [craftTier, setCraftTier] = useState(state.floor)
  const tier = Math.max(1, Math.min(state.clearedFloor, craftTier))
  const rarity = canCraftRarity(craftRarity, tier) ? craftRarity : "grey"
  const cost = craftCost(rarity, tier)
  const unlocked = state.inventory.filter((item) => !item.locked)
  const bagDust = bagSalvageDust(unlocked)
  const canCraft = state.dust >= cost

  return (
    <div className="flex flex-col gap-2" data-testid="loot-tools">
      <section className="rounded-xl bg-black/35 p-3 ring-1 ring-white/10">
        <p className="font-display text-sm text-bone">Лут-фильтр</p>
        {confirmAll ? (
          <div className="mt-2 flex items-center justify-between gap-2">
            <p className="text-[11px] text-muted-foreground">
              {unlocked.length} шт. → {formatGold(bagDust)} пыли
            </p>
            <div className="flex shrink-0 gap-1">
              <Button type="button" size="sm" variant="ghost" onClick={() => setConfirmAll(false)}>
                Нет
              </Button>
              <Button
                type="button"
                size="sm"
                variant="destructive"
                data-testid="confirm-salvage-all"
                onClick={() => {
                  onSalvageAll()
                  setConfirmAll(false)
                }}
              >
                Да
              </Button>
            </div>
          </div>
        ) : (
          <Button
            type="button"
            size="sm"
            variant="outline"
            data-testid="salvage-all"
            disabled={unlocked.length === 0}
            onClick={() => setConfirmAll(true)}
            className="mt-2 h-8 w-full bg-black/40 font-display"
          >
            Распылить сумку
          </Button>
        )}
        <p className="mt-2 text-[11px] text-muted-foreground">
          Распыляет хлам при падении. Апгрейд к надетому (и вещь в пустой слот) не пылится, даже если цвет отмечен. «Хуже надетого» дополнительно ест слабые вещи других цветов.
        </p>
        <div className="mt-2 flex flex-wrap gap-1">
          {RARITIES.map((entry) => {
            const on = state.lootFilter.salvageRarities[entry]
            return (
              <button
                key={entry}
                type="button"
                data-testid={`filter-rarity-${entry}`}
                aria-pressed={on}
                onClick={() => onToggleRarity(entry)}
                className={`rounded-full px-2 py-0.5 text-[11px] font-display ring-1 ${
                  on
                    ? "bg-ember/20 text-ember ring-ember/50"
                    : "bg-black/30 text-bone/80 ring-white/15"
                }`}
              >
                {RARITY_LABELS[entry]}
              </button>
            )
          })}
        </div>
        <label className="mt-2 flex cursor-pointer items-center gap-2 text-sm text-bone">
          <input
            type="checkbox"
            data-testid="filter-worse"
            className="size-4 accent-[oklch(0.72_0.17_48)]"
            checked={state.lootFilter.salvageWorse}
            onChange={onToggleWorse}
          />
          Хуже надетого
        </label>
      </section>

      <section className="rounded-xl bg-black/35 p-3 ring-1 ring-white/10">
        <div className="flex items-baseline justify-between gap-2">
          <p className="font-display text-sm text-bone">Кузница</p>
          <p className="font-display text-sm tabular-nums text-gold" data-testid="dust-count">
            <Sparkles className="mr-1 inline size-3.5 text-gold" />
            {formatGold(state.dust)}
          </p>
        </div>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          6 серых 1-1 → серый 1-1. С мобов капает пыль; босс даёт пачку, не вещь.
        </p>
        <div className="mt-2 grid grid-cols-[7rem_1fr] items-end gap-2">
          <label className="block text-[10px] uppercase tracking-wide text-muted-foreground">
            Ярус
            <select
              className="mt-1 h-8 w-full rounded-lg bg-black/50 px-2 text-sm text-bone ring-1 ring-white/15"
              data-testid="craft-tier"
              value={tier}
              onChange={(event) => setCraftTier(Number(event.target.value))}
            >
              {Array.from({ length: state.clearedFloor }, (_, index) => index + 1).map((floor) => (
                <option key={floor} value={floor}>
                  {stageTag(floor)}
                </option>
              ))}
            </select>
          </label>
          <Button
            type="button"
            className="h-8 font-display"
            data-testid="craft-item"
            disabled={!canCraft}
            onClick={() => onCraft(rarity, tier)}
          >
            Выковать · {formatGold(cost)}
          </Button>
        </div>
        <div className="mt-2 flex flex-wrap gap-1">
          {RARITIES.map((entry) => {
            const open = canCraftRarity(entry, tier)
            return (
              <button
                key={entry}
                type="button"
                data-testid={`craft-rarity-${entry}`}
                disabled={!open}
                aria-pressed={rarity === entry}
                onClick={() => open && setCraftRarity(entry)}
                className={`rounded-full px-2 py-0.5 text-[11px] font-display ring-1 ${
                  rarity === entry
                    ? "ring-gold bg-gold/15 " + rarityInkClass(entry)
                    : "bg-black/30 ring-white/15 " + rarityInkClass(entry)
                } ${open ? "" : "opacity-35"}`}
              >
                {RARITY_LABELS[entry]}
              </button>
            )
          })}
        </div>
      </section>
    </div>
  )
}
