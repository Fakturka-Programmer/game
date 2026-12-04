import { SLOT_ENCHANT_PER_LEVEL } from "../game/balance.ts"
import { itemCompareView, itemStatLines, itemSubtitle } from "../game/content.ts"
import { applySlotEnchant } from "../game/items.ts"
import type { Equipped, Item } from "../game/types.ts"

export function ItemCompare({
  item,
  equipped,
  compact = false,
  worn = false,
  enchantLevel = 0,
}: {
  item: Item
  equipped: Equipped
  compact?: boolean
  worn?: boolean
  enchantLevel?: number
}) {
  if (worn) {
    const lines = itemStatLines(applySlotEnchant(item, enchantLevel))
    return (
      <div className={compact ? "space-y-1.5" : "space-y-2"}>
        <p className="text-[11px] text-muted-foreground">
          На вас
          {enchantLevel > 0
            ? ` · слот +${enchantLevel} (+${Math.round(SLOT_ENCHANT_PER_LEVEL * enchantLevel * 100)}%)`
            : ""}
        </p>
        {lines.length === 0 ? (
          <p className="text-sm text-muted-foreground">Без бонусов.</p>
        ) : (
          <ul className="grid gap-1">
            {lines.map((line) => (
              <li
                key={line.key}
                data-testid={`worn-${line.key}`}
                className={`flex items-baseline justify-between gap-3 font-display text-bone tabular-nums ${
                  compact ? "text-sm" : "text-base"
                }`}
              >
                <span className="font-sans text-[11px] uppercase tracking-wide text-muted-foreground">
                  {line.label}
                </span>
                <span className="font-bold">{line.text}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    )
  }

  const view = itemCompareView(item, equipped)
  const vs = view.vsLabel

  return (
    <div className={compact ? "space-y-1.5" : "space-y-2"}>
      <p className={`text-[11px] ${verdictInk(view.verdict)}`}>{vs}</p>
      {view.lines.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {view.unmatched ? "Сравнить не с чем — такого вида нет на вас." : "Те же параметры, что на вас."}
        </p>
      ) : (
        <ul className="grid gap-1">
          {view.lines.map((line) => (
            <li
              key={line.key}
              data-testid={`compare-${line.key}`}
              className={`flex items-baseline justify-between gap-3 font-display tabular-nums ${
                compact ? "text-sm" : "text-base"
              } ${line.delta > 0 ? "stat-up" : "stat-down"}`}
            >
              <span className="font-sans text-[11px] uppercase tracking-wide opacity-80">{line.label}</span>
              <span className="font-bold">{line.text}</span>
            </li>
          ))}
        </ul>
      )}
      {!compact && (
        <p className="text-[11px] text-muted-foreground">
          На вещи:{" "}
          {itemStatLines(item)
            .map((line) => `${line.label} ${line.text}`)
            .join(" · ") || "без бонусов"}
        </p>
      )}
    </div>
  )
}

export function CompareBadge({ item, equipped }: { item: Item; equipped: Equipped }) {
  const view = itemCompareView(item, equipped)
  if (view.verdict === "even") return null
  const up = view.verdict === "up"
  return (
    <span
      data-testid={`verdict-${item.id}`}
      className={`compare-badge ${up ? "compare-badge-up" : "compare-badge-down"}`}
      aria-hidden="true"
    >
      {up ? "↑" : "↓"}
    </span>
  )
}

export function CompareTooltip({
  item,
  equipped,
  x,
  y,
  placeAbove,
}: {
  item: Item
  equipped: Equipped
  x: number
  y: number
  placeAbove: boolean
}) {
  return (
    <div
      data-testid="item-compare-tip"
      className="item-tip pointer-events-none"
      style={{
        left: x,
        top: y,
        transform: placeAbove ? "translate(-50%, -100%)" : "translate(-50%, 0)",
      }}
    >
      <p className="font-display text-sm text-bone">{item.name}</p>
      <p className="mb-2 text-[11px] text-muted-foreground">{itemSubtitle(item)}</p>
      <ItemCompare item={item} equipped={equipped} compact />
    </div>
  )
}

function verdictInk(verdict: "up" | "down" | "even"): string {
  if (verdict === "up") return "stat-up"
  if (verdict === "down") return "stat-down"
  return "text-muted-foreground"
}
