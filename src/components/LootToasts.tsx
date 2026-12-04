import { itemStatLines, itemSubtitle } from "../game/content.ts"
import { rarityInkClass, raritySlotClass } from "../game/rarity.ts"
import type { GameState } from "../game/types.ts"
import { EMPTY_SLOT_ART, slotArt } from "./gearArt.ts"

export function LootToasts({ state, hidden = false }: { state: GameState; hidden?: boolean }) {
  if (state.lootToasts.length === 0) return null

  return (
    <div
      className={`pointer-events-none absolute inset-x-0 top-[28%] z-30 flex flex-col items-center gap-2 px-4 ${hidden ? "invisible" : ""}`}
    >
      {state.lootToasts.map((toast) => {
        if (toast.bossDust != null) {
          return (
            <div
              key={toast.id}
              data-testid={`loot-dust-${toast.id}`}
              className="loot-toast max-w-xs rounded-xl px-3 py-2 ring-1 ring-gold/40 bg-black/70"
            >
              <p className="font-display text-sm text-gold">Пыль босса</p>
              <p className="mt-1 text-[11px] tabular-nums text-ember">+{toast.bossDust} пыли</p>
            </div>
          )
        }
        const item = toast.item
        if (!item) return null
        return (
          <div
            key={toast.id}
            data-testid={`loot-${item.id}`}
            className={`loot-toast flex max-w-xs items-center gap-2.5 rounded-xl px-2.5 py-2 ring-1 ${raritySlotClass(item.rarity)}`}
          >
            <img
              src={slotArt(item) ?? EMPTY_SLOT_ART}
              alt=""
              className="size-12 shrink-0 rounded-md object-contain"
            />
            <div className="min-w-0">
              <p className={`font-display text-sm ${rarityInkClass(item.rarity)}`}>{item.name}</p>
              <p className="text-[11px] text-muted-foreground">{itemSubtitle(item)}</p>
              {toast.salvagedDust != null ? (
                <p className="mt-1 text-[11px] tabular-nums text-ember">Распылено · +{toast.salvagedDust} пыли</p>
              ) : (
                <p className="mt-1 text-[11px] tabular-nums text-[oklch(0.78_0.16_145)]">
                  {itemStatLines(item)
                    .map((line) => `${line.label} ${line.text}`)
                    .join(" · ")}
                </p>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
