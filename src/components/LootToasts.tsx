import { itemStatLines, itemSubtitle } from "../game/content.ts"
import { rarityInkClass, raritySlotClass } from "../game/rarity.ts"
import type { GameState } from "../game/types.ts"

export function LootToasts({ state, hidden = false }: { state: GameState; hidden?: boolean }) {
  if (state.lootToasts.length === 0) return null

  return (
    <div
      className={`pointer-events-none absolute inset-x-0 top-[28%] z-30 flex flex-col items-center gap-2 px-4 ${hidden ? "invisible" : ""}`}
    >
      {state.lootToasts.map((toast) => (
        <div
          key={toast.id}
          data-testid={`loot-${toast.item.id}`}
          className={`loot-toast max-w-xs rounded-xl px-3 py-2 ring-1 ${raritySlotClass(toast.item.rarity)}`}
        >
          <p className={`font-display text-sm ${rarityInkClass(toast.item.rarity)}`}>{toast.item.name}</p>
          <p className="text-[11px] text-muted-foreground">{itemSubtitle(toast.item)}</p>
          {toast.salvagedDust != null ? (
            <p className="mt-1 text-[11px] tabular-nums text-ember">Распылено · +{toast.salvagedDust} пыли</p>
          ) : (
            <p className="mt-1 text-[11px] tabular-nums text-[oklch(0.78_0.16_145)]">
              {itemStatLines(toast.item)
                .map((line) => `${line.label} ${line.text}`)
                .join(" · ")}
            </p>
          )}
        </div>
      ))}
    </div>
  )
}

