import { useState } from "react"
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
import { formatDecimal, itemStatLines, itemSubtitle, stageTag } from "../game/content.ts"
import { EQUIP_LABELS, itemScore, targetSlot, ZERO_STATS } from "../game/items.ts"
import { playerCombat } from "../game/stats.ts"
import type { EquipSlot, GameState, GearSlot, Item, Rarity } from "../game/types.ts"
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
  const combat = playerCombat(state)
  const highlight = picked ? targetSlot(picked, state.equipped) : null

  return (
    <div className="absolute inset-0 z-40 flex flex-col bg-[#140e0c]">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div>
          <h2 className="font-display text-lg text-bone">Снаряжение</h2>
          <p className="text-xs text-muted-foreground">
            На этапе {stageTag(state.floor)} падает только ярус {stageTag(state.floor)}
          </p>
        </div>
        <Button type="button" variant="ghost" size="icon" onClick={onClose} aria-label="Закрыть">
          <X />
        </Button>
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-3 sm:p-5">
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
              <Berserker swingKey={0} large />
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

          {picked && (
            <ItemCard
              item={picked}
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
              <div className="grid grid-cols-5 gap-2 sm:grid-cols-8">
                {state.inventory.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`bag-${item.id}`}
                    onClick={() => setPicked((current) => (current?.id === item.id ? null : item))}
                    className={`slot-cell ${rarityClass(item.rarity)} ${picked?.id === item.id ? "ring-2 ring-gold" : ""}`}
                    aria-label={item.name}
                  >
                    <ItemGlyph item={item} />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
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
  actionLabel,
  onAction,
  onClear,
}: {
  item: Item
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
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {itemStatLines(item).map((line) => (
          <li key={line.key} className="tabular-nums text-[oklch(0.78_0.16_145)]">
            {line.label} {line.text}
          </li>
        ))}
      </ul>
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
