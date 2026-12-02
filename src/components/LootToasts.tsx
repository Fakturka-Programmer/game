import { itemStatLines, itemSubtitle } from "../game/content.ts"
import type { GameState, Rarity } from "../game/types.ts"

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
          className={`loot-toast max-w-xs rounded-xl px-3 py-2 ring-1 ${rarityFrame(toast.item.rarity)}`}
        >
          <p className="font-display text-sm text-bone">{toast.item.name}</p>
          <p className="text-[11px] text-muted-foreground">{itemSubtitle(toast.item)}</p>
          <p className="mt-1 text-[11px] tabular-nums text-[oklch(0.78_0.16_145)]">
            {itemStatLines(toast.item)
              .map((line) => `${line.label} ${line.text}`)
              .join(" · ")}
          </p>
        </div>
      ))}
    </div>
  )
}

function rarityFrame(rarity: Rarity): string {
  if (rarity === "rare") return "bg-black/80 ring-gold/70"
  if (rarity === "uncommon") return "bg-black/80 ring-[oklch(0.72_0.17_145)]"
  return "bg-black/80 ring-white/20"
}
