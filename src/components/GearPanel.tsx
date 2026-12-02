import { useState } from "react"
import { createPortal } from "react-dom"
import {
  CircleDot,
  Footprints,
  Gem,
  Hand,
  Layers,
  Mountain,
  Shield,
  Shirt,
  Sword,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { formatDecimal, itemSubtitle, stageTag } from "../game/content.ts"
import { compareToEquipped, compareVerdict, EQUIP_LABELS, itemScore, ZERO_STATS } from "../game/items.ts"
import { playerCombat } from "../game/stats.ts"
import type { EquipSlot, Equipped, GameState, GearSlot, Item, Rarity } from "../game/types.ts"
import { CompareBadge, CompareTooltip, ItemCompare } from "./ItemCompare.tsx"
import { LiveSheet } from "./LiveSheet.tsx"
import { Berserker } from "./figures.tsx"

const SLOT_ICONS: Record<GearSlot, typeof Sword> = {
  sword: Sword,
  armor: Shield,
  chainmail: Shirt,
  greaves: Layers,
  boots: Footprints,
  shoulders: Mountain,
  bracers: Hand,
  ring: CircleDot,
  amulet: Gem,
}

const DOLL: { slot: EquipSlot; area: string }[] = [
  { slot: "amulet", area: "amulet" },
  { slot: "shoulders", area: "shoulders" },
  { slot: "chainmail", area: "chainmail" },
  { slot: "bracers", area: "bracers" },
  { slot: "sword", area: "sword" },
  { slot: "armor", area: "armor" },
  { slot: "greaves", area: "greaves" },
  { slot: "boots", area: "boots" },
  { slot: "ring1", area: "ring1" },
  { slot: "ring2", area: "ring2" },
]

type HoverTip = {
  item: Item
  x: number
  y: number
  placeAbove: boolean
}

export function GearPanel({
  state,
  onClose,
  onEquip,
  onUnequip,
}: {
  state: GameState
  onClose: () => void
  onEquip: (id: number) => void
  onUnequip: (slot: EquipSlot) => void
}) {
  const [picked, setPicked] = useState<Item | null>(null)
  const [tip, setTip] = useState<HoverTip | null>(null)
  const combat = playerCombat(state)
  const highlight = picked ? compareToEquipped(picked, state.equipped).slot : null

  const showTip = (item: Item, el: HTMLElement) => {
    const rect = el.getBoundingClientRect()
    const x = Math.min(window.innerWidth - 132, Math.max(132, rect.left + rect.width / 2))
    const placeAbove = rect.top > 168
    setTip({
      item,
      x,
      y: placeAbove ? rect.top - 10 : rect.bottom + 10,
      placeAbove,
    })
  }

  return (
    <LiveSheet
      title="Снаряжение"
      subtitle={`На этапе ${stageTag(state.floor)} падает только ярус ${stageTag(state.floor)}`}
      state={state}
      onClose={onClose}
      onScroll={() => setTip(null)}
    >
      <div className="mx-auto grid w-full max-w-5xl gap-4 p-3 sm:p-5 lg:grid-cols-2">
        <div className="order-2 flex flex-col gap-3 lg:order-1">
          <div className="doll-grid mx-auto">
            {DOLL.map((entry) => (
              <div key={entry.slot} style={{ gridArea: entry.area }}>
                <SlotButton
                  slot={entry.slot}
                  item={state.equipped[entry.slot]}
                  highlighted={highlight === entry.slot}
                  upgrade={
                    picked && highlight === entry.slot
                      ? itemScore(picked) - itemScore(state.equipped[entry.slot] ?? ZERO_STATS)
                      : 0
                  }
                  onClick={() => {
                    const worn = state.equipped[entry.slot]
                    if (picked) {
                      onEquip(picked.id)
                      setPicked(null)
                      return
                    }
                    if (worn) onUnequip(entry.slot)
                  }}
                />
              </div>
            ))}
            <div className="flex items-center justify-center" style={{ gridArea: "hero" }}>
              <Berserker swingKey={state.hitSerial} hurtKey={state.hurtSerial} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
            <StatChip label="Атака" value={String(combat.attack)} />
            <StatChip label="Здоровье" value={String(combat.maxHp)} />
            <StatChip label="Броня" value={String(combat.armor)} />
            <StatChip label="Скорость" value={`${formatDecimal(combat.attacksPerSecond)} уд/с`} />
            <StatChip
              label="Крит"
              value={`${Math.round(combat.critChance * 100)}% ×${formatDecimal(combat.critMultiplier)}`}
            />
          </div>
        </div>

        <div className="order-1 flex flex-col gap-3 lg:order-2">
          {picked && (
            <ItemCard
              item={picked}
              equipped={state.equipped}
              actionLabel="Надеть"
              onAction={() => {
                onEquip(picked.id)
                setPicked(null)
              }}
              onClear={() => setPicked(null)}
            />
          )}

          <div>
            <p className="mb-2 font-display text-sm text-bone">Сумка</p>
            {state.inventory.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Пока пусто. Бей зверей на этапе — с них падает снаряжение этого яруса.
              </p>
            ) : (
              <div className="grid grid-cols-5 gap-2 sm:grid-cols-6">
                {state.inventory.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`bag-${item.id}`}
                    onClick={() => setPicked((current) => (current?.id === item.id ? null : item))}
                    onMouseEnter={(event) => showTip(item, event.currentTarget)}
                    onMouseLeave={() => setTip(null)}
                    className={`slot-cell relative ${rarityClass(item.rarity)} ${picked?.id === item.id ? "ring-2 ring-gold" : ""}`}
                    aria-label={bagLabel(item, state.equipped)}
                  >
                    <ItemGlyph item={item} />
                    <CompareBadge item={item} equipped={state.equipped} />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      {tip &&
        createPortal(
          <CompareTooltip
            item={tip.item}
            equipped={state.equipped}
            x={tip.x}
            y={tip.y}
            placeAbove={tip.placeAbove}
          />,
          document.body,
        )}
    </LiveSheet>
  )
}

function bagLabel(item: Item, equipped: Equipped): string {
  const verdict = compareVerdict(compareToEquipped(item, equipped).score)
  if (verdict === "up") return `${item.name}, лучше надетого`
  if (verdict === "down") return `${item.name}, хуже надетого`
  return item.name
}

function SlotButton({
  slot,
  item,
  highlighted,
  upgrade,
  onClick,
}: {
  slot: EquipSlot
  item: Item | null
  highlighted: boolean
  upgrade: number
  onClick: () => void
}) {
  const gearSlot = slot === "ring1" || slot === "ring2" ? "ring" : slot
  const Icon = SLOT_ICONS[gearSlot]
  return (
    <button
      type="button"
      data-testid={`slot-${slot}`}
      onClick={onClick}
      aria-label={item ? `${EQUIP_LABELS[slot]}: ${item.name}` : EQUIP_LABELS[slot]}
      className={`slot-cell relative ${item ? rarityClass(item.rarity) : "slot-empty"} ${highlighted ? "slot-target" : ""}`}
    >
      {item ? <ItemGlyph item={item} /> : <Icon className="size-5 text-bone/35 sm:size-6" />}
      {highlighted && upgrade > 0.4 && (
        <span className="absolute -right-1 -top-1 rounded bg-[oklch(0.72_0.17_145)] px-1 text-[9px] font-bold text-black">
          ↑
        </span>
      )}
    </button>
  )
}

function ItemGlyph({ item }: { item: Item }) {
  const Icon = SLOT_ICONS[item.slot]
  return (
    <span className="flex flex-col items-center gap-0.5">
      <Icon className={`size-5 sm:size-6 ${rarityInk(item.rarity)}`} />
      <span className="text-[9px] leading-none text-bone/80">{stageTag(item.tier)}</span>
    </span>
  )
}

function ItemCard({
  item,
  equipped,
  actionLabel,
  onAction,
  onClear,
}: {
  item: Item
  equipped: Equipped
  actionLabel: string
  onAction: () => void
  onClear: () => void
}) {
  return (
    <div className={`rounded-xl p-3 ring-1 ${rarityClass(item.rarity)}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className={`font-display text-sm ${rarityInk(item.rarity)}`}>{item.name}</p>
          <p className="text-xs text-muted-foreground">{itemSubtitle(item)}</p>
        </div>
        <Button type="button" variant="ghost" size="icon" onClick={onClear} aria-label="Сбросить выбор">
          <X className="size-4" />
        </Button>
      </div>
      <div className="mt-2">
        <ItemCompare item={item} equipped={equipped} />
      </div>
      <Button type="button" className="mt-3 h-10 font-display" onClick={onAction}>
        {actionLabel}
      </Button>
    </div>
  )
}

function StatChip({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-black/35 px-3 py-2 ring-1 ring-white/10">
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="font-display text-sm text-bone tabular-nums">{value}</p>
    </div>
  )
}

function rarityClass(rarity: Rarity): string {
  if (rarity === "rare") return "slot-rare"
  if (rarity === "uncommon") return "slot-uncommon"
  return "slot-common"
}

function rarityInk(rarity: Rarity): string {
  if (rarity === "rare") return "text-gold"
  if (rarity === "uncommon") return "text-[oklch(0.78_0.16_145)]"
  return "text-bone"
}
