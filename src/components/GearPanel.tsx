import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import {
  CircleDot,
  Footprints,
  Gem,
  Hand,
  HardHat,
  Layers,
  Lock,
  Mountain,
  Shield,
  Shirt,
  Sparkles,
  Sword,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { formatDecimal, formatGold, itemSubtitle, stageTag } from "../game/content.ts"
import { SLOT_ENCHANT_CAP, slotEnchantCost } from "../game/balance.ts"
import {
  BAG_GROUPS,
  bagGroupOf,
  bagHasUpgrade,
  canWearIn,
  compareToEquipped,
  compareVerdict,
  EQUIP_LABELS,
  itemScore,
  ZERO_STATS,
} from "../game/items.ts"
import { EMPTY_SLOT_ART, SPEAR_GREY_ART, slotArt } from "./gearArt.ts"
import { rarityInkClass, raritySlotClass } from "../game/rarity.ts"
import { playerCombat } from "../game/stats.ts"
import type { EquipSlot, Equipped, GameState, GearSlot, Item, Rarity } from "../game/types.ts"
import { CompareBadge, CompareTooltip, ItemCompare } from "./ItemCompare.tsx"
import { LiveSheet } from "./LiveSheet.tsx"
import { LootTools } from "./LootTools.tsx"
import { Berserker } from "./figures.tsx"

const SLOT_ICONS: Record<GearSlot, typeof Sword> = {
  sword: Sword,
  helmet: HardHat,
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
  { slot: "helmet", area: "helm" },
  { slot: "shoulders", area: "shoulders" },
  { slot: "bracers", area: "bracers" },
  { slot: "amulet1", area: "amulet1" },
  { slot: "amulet2", area: "amulet2" },
  { slot: "sword", area: "sword" },
  { slot: "armor", area: "armor" },
  { slot: "greaves", area: "greaves" },
  { slot: "chainmail", area: "chainmail" },
  { slot: "boots", area: "boots" },
]

const RING_DOLL: EquipSlot[] = ["ring1", "ring2", "ring3", "ring4"]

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
  onEquipBest,
  onUnequip,
  onSalvage,
  onSalvageAll,
  onToggleLock,
  onToggleFilterRarity,
  onToggleFilterWorse,
  onCraft,
  onEnchantSlot,
}: {
  state: GameState
  onClose: () => void
  onEquip: (id: number, slot?: EquipSlot) => void
  onEquipBest: () => void
  onUnequip: (slot: EquipSlot) => void
  onSalvage: (id: number) => void
  onSalvageAll: () => void
  onToggleLock: (id: number) => void
  onToggleFilterRarity: (rarity: Rarity) => void
  onToggleFilterWorse: () => void
  onCraft: (rarity: Rarity, tier: number) => void
  onEnchantSlot: (slot: EquipSlot) => void
}) {
  const [picked, setPicked] = useState<{ item: Item; from: "bag" | EquipSlot } | null>(null)
  const [placing, setPlacing] = useState(false)
  const [tip, setTip] = useState<HoverTip | null>(null)
  const combat = playerCombat(state)
  const livePicked =
    picked?.from === "bag"
      ? (state.inventory.find((item) => item.id === picked.item.id) ?? null)
      : picked?.from
        ? state.equipped[picked.from]
        : null
  const placingItem =
    placing && picked?.from === "bag" && livePicked && (livePicked.slot === "ring" || livePicked.slot === "amulet")
      ? livePicked
      : null

  const slotTargeted = (slot: EquipSlot) => {
    if (placingItem) return canWearIn(placingItem, slot)
    if (placing) return false
    if (picked?.from === "bag") {
      if (picked.item.slot === "ring" || picked.item.slot === "amulet") return false
      return canWearIn(picked.item, slot)
    }
    return picked?.from === slot
  }

  const pickSlot = (slot: EquipSlot) => {
    const worn = state.equipped[slot]
    if (picked?.from === "bag") {
      if (!canWearIn(picked.item, slot)) return
      onEquip(picked.item.id, slot)
      setPicked(null)
      setPlacing(false)
      return
    }
    if (placing) return
    if (!worn) return
    setPicked((current) => (current?.from === slot ? null : { item: worn, from: slot }))
  }

  const stopPlacing = () => setPlacing(false)

  const clearPicked = (event: { target: EventTarget; currentTarget: EventTarget }) => {
    const node = event.target as HTMLElement
    if (node.closest("button, [data-testid='item-card'], [data-testid='equip-veil']")) return
    setPicked(null)
    setPlacing(false)
  }

  useEffect(() => {
    if (!placing) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      setPlacing(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [placing])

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
      extra={
        <span className="font-display text-sm tabular-nums text-gold" data-testid="gear-dust">
          Пыль {state.dust.toLocaleString("ru-RU")}
        </span>
      }
      state={state}
      onClose={onClose}
      onScroll={() => setTip(null)}
      veil={Boolean(placingItem)}
      onVeilClick={stopPlacing}
    >
      <div
        className="relative mx-auto grid w-full max-w-6xl gap-4 p-3 sm:p-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_20rem]"
        onClick={clearPicked}
      >
        <div className="relative order-1 flex flex-col gap-3">
          {placingItem && (
            <p
              className="pointer-events-none absolute left-1/2 top-2 z-30 -translate-x-1/2 whitespace-nowrap rounded-md bg-black/75 px-3 py-1 font-display text-sm text-gold shadow-lg"
              data-testid="equip-place-hint"
            >
              Куда надеть? Нажми слот {placingItem.slot === "ring" ? "кольца" : "амулета"}
            </p>
          )}
          <div className="doll-grid mx-auto">
            {DOLL.map((entry) => (
              <div
                key={entry.slot}
                className={jewelSlot(entry.slot) ? "doll-jewel-cell" : undefined}
                style={{ gridArea: entry.area }}
              >
                <SlotButton
                  slot={entry.slot}
                  item={state.equipped[entry.slot]}
                  enchant={state.slotEnchants[entry.slot] ?? 0}
                  highlighted={slotTargeted(entry.slot)}
                  placing={Boolean(placingItem && canWearIn(placingItem, entry.slot))}
                  upgrade={
                    placingItem
                      ? 0
                      : picked?.from === "bag" && canWearIn(picked.item, entry.slot)
                        ? itemScore(picked.item) - itemScore(state.equipped[entry.slot] ?? ZERO_STATS)
                        : 0
                  }
                  selected={picked?.from === entry.slot}
                  onPick={() => pickSlot(entry.slot)}
                />
              </div>
            ))}
            <div className="pointer-events-none flex items-center justify-center" style={{ gridArea: "ghost" }}>
              <GhostSpear item={state.equipped.sword} />
            </div>
            <div className="doll-hero" style={{ gridArea: "hero" }}>
              <Berserker pose="idle" />
            </div>
            <div className="doll-rings" style={{ gridArea: "rings" }}>
              {RING_DOLL.map((slot) => (
                <SlotButton
                  key={slot}
                  slot={slot}
                  item={state.equipped[slot]}
                  enchant={state.slotEnchants[slot] ?? 0}
                  highlighted={slotTargeted(slot)}
                  placing={Boolean(placingItem && canWearIn(placingItem, slot))}
                  upgrade={
                    placingItem
                      ? 0
                      : picked?.from === "bag" && canWearIn(picked.item, slot)
                        ? itemScore(picked.item) - itemScore(state.equipped[slot] ?? ZERO_STATS)
                        : 0
                  }
                  selected={picked?.from === slot}
                  onPick={() => pickSlot(slot)}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
            <StatChip label="Атака" value={String(combat.attack)} />
            <StatChip label="Здоровье" value={String(combat.maxHp)} />
            <StatChip label="Броня" value={String(combat.armor)} />
            <StatChip label="Скорость" value={`${formatDecimal(combat.attacksPerSecond)} уд/с`} />
            <StatChip
              label="Реген"
              value={`${formatDecimal(combat.regenRate * 100)}% · ${formatDecimal(combat.regen)} HP/с`}
            />
          </div>
        </div>

        <div className="order-2 flex flex-col gap-3">
          {livePicked && picked && (
            <ItemCard
              item={livePicked}
              equipped={state.equipped}
              worn={picked.from !== "bag"}
              enchant={picked.from === "bag" ? 0 : (state.slotEnchants[picked.from] ?? 0)}
              gold={state.gold}
              raised={Boolean(placingItem)}
              onEnchant={
                !placingItem && picked.from !== "bag"
                  ? () => onEnchantSlot(picked.from as EquipSlot)
                  : undefined
              }
              actionLabel={
                placingItem ? "Отмена" : picked.from === "bag" ? "Надеть" : "Снять"
              }
              onAction={() => {
                if (placingItem) {
                  stopPlacing()
                  return
                }
                if (picked.from === "bag") {
                  if (livePicked.slot === "ring" || livePicked.slot === "amulet") {
                    setPlacing(true)
                    return
                  }
                  onEquip(livePicked.id)
                  setPicked(null)
                  return
                }
                onUnequip(picked.from)
                setPicked(null)
              }}
              onLock={picked.from === "bag" ? () => onToggleLock(livePicked.id) : undefined}
              onSalvage={
                !placingItem && picked.from === "bag" && !livePicked.locked
                  ? () => {
                      onSalvage(livePicked.id)
                      setPicked(null)
                      setPlacing(false)
                    }
                  : undefined
              }
              onClear={() => {
                setPicked(null)
                setPlacing(false)
              }}
            />
          )}

          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="font-display text-sm text-bone">Сумка</p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                data-testid="equip-best"
                disabled={!bagHasUpgrade(state.equipped, state.inventory)}
                onClick={() => {
                  onEquipBest()
                  setPicked(null)
                  setPlacing(false)
                }}
                className="h-8 bg-black/40 font-display"
              >
                <Sparkles className="size-3.5" />
                Надеть лучшее
              </Button>
            </div>
            {state.inventory.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Пока пусто. Бей зверей на этапе — с них падает снаряжение этого яруса.
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {BAG_GROUPS.map((group) => {
                  const items = state.inventory.filter((item) => bagGroupOf(item.slot) === group.id)
                  if (items.length === 0) return null
                  return (
                    <div key={group.id}>
                      <p className="mb-1 text-[10px] uppercase tracking-wide text-muted-foreground">
                        {group.label}
                      </p>
                      <div className="grid grid-cols-5 gap-2 sm:grid-cols-6">
                        {items.map((item) => (
                          <div key={item.id} className="relative">
                            <button
                              type="button"
                              data-testid={`bag-${item.id}`}
                              onClick={() =>
                                setPicked((current) =>
                                  current?.from === "bag" && current.item.id === item.id
                                    ? null
                                    : { item, from: "bag" },
                                )
                              }
                              onMouseEnter={(event) => showTip(item, event.currentTarget)}
                              onMouseLeave={() => setTip(null)}
                              className={`slot-cell relative ${raritySlotClass(item.rarity)} ${picked?.from === "bag" && picked.item.id === item.id ? "ring-2 ring-gold" : ""}`}
                              aria-label={bagLabel(item, state.equipped)}
                            >
                              <ItemGlyph item={item} />
                              <CompareBadge item={item} equipped={state.equipped} />
                            </button>
                            <button
                              type="button"
                              data-testid={`lock-${item.id}`}
                              aria-pressed={Boolean(item.locked)}
                              aria-label={item.locked ? "Снять замок" : "Закрыть замок"}
                              onClick={() => onToggleLock(item.id)}
                              className={`absolute left-0.5 top-0.5 z-10 rounded p-0.5 ${item.locked ? "bg-gold/90 text-black" : "bg-black/55 text-bone/70"}`}
                            >
                              <Lock className="size-2.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        <div className="order-3">
          <LootTools
            state={state}
            onSalvageAll={() => {
              setPicked(null)
              onSalvageAll()
            }}
            onToggleRarity={onToggleFilterRarity}
            onToggleWorse={onToggleFilterWorse}
            onCraft={onCraft}
          />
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

function jewelSlot(slot: EquipSlot): boolean {
  return slot.startsWith("ring") || slot.startsWith("amulet")
}

function SlotButton({
  slot,
  item,
  enchant = 0,
  highlighted,
  selected,
  placing,
  upgrade,
  onPick,
}: {
  slot: EquipSlot
  item: Item | null
  enchant?: number
  highlighted: boolean
  selected: boolean
  placing?: boolean
  upgrade: number
  onPick: () => void
}) {
  return (
    <button
      type="button"
      data-testid={`slot-${slot}`}
      onClick={onPick}
      aria-label={item ? `${EQUIP_LABELS[slot]}: ${item.name}` : EQUIP_LABELS[slot]}
      className={`slot-cell relative ${jewelSlot(slot) ? "slot-jewel" : ""} ${item ? raritySlotClass(item.rarity) : "slot-empty"} ${highlighted ? "slot-target" : ""} ${placing ? "slot-place" : ""} ${selected ? "ring-2 ring-gold" : ""}`}
    >
      {item ? <ItemGlyph item={item} /> : <EmptyGlyph />}
      {enchant > 0 && (
        <span className="slot-enchant" data-testid={`slot-enchant-${slot}`}>
          +{enchant}
        </span>
      )}
      {!placing && highlighted && upgrade > 0.4 && (
        <span className="absolute -right-1 -top-1 rounded bg-[oklch(0.72_0.17_145)] px-1 text-[9px] font-bold text-black">
          ↑
        </span>
      )}
    </button>
  )
}

function GhostSpear({ item }: { item: Item | null }) {
  const art = item ? slotArt(item) ?? SPEAR_GREY_ART : SPEAR_GREY_ART
  return (
    <div className="slot-cell slot-ghost slot-empty" aria-hidden data-testid="slot-spear-ghost">
      <img src={art} alt="" className="slot-art slot-art-ghost" />
    </div>
  )
}

function EmptyGlyph() {
  return <img src={EMPTY_SLOT_ART} alt="" className="slot-art" />
}

function ItemGlyph({ item }: { item: Item }) {
  const art = slotArt(item)
  if (art) {
    return (
      <span className="relative block h-full w-full">
        <img src={art} alt="" className="slot-art" />
        <span className="absolute bottom-0.5 left-0 right-0 text-center text-[9px] leading-none text-bone/90">
          {stageTag(item.tier)}
        </span>
      </span>
    )
  }
  const Icon = SLOT_ICONS[item.slot]
  return (
    <span className="relative flex h-full w-full flex-col items-center justify-center">
      <img src={EMPTY_SLOT_ART} alt="" className="slot-art absolute inset-0 opacity-80" />
      <Icon className={`relative z-10 size-5 sm:size-6 ${rarityInkClass(item.rarity)}`} />
      <span className="relative z-10 text-[9px] leading-none text-bone/80">{stageTag(item.tier)}</span>
    </span>
  )
}

function ItemCard({
  item,
  equipped,
  worn,
  enchant = 0,
  gold = 0,
  raised,
  actionLabel,
  onAction,
  onEnchant,
  onLock,
  onSalvage,
  onClear,
}: {
  item: Item
  equipped: Equipped
  worn?: boolean
  enchant?: number
  gold?: number
  raised?: boolean
  actionLabel: string
  onAction: () => void
  onEnchant?: () => void
  onLock?: () => void
  onSalvage?: () => void
  onClear: () => void
}) {
  const nextCost = worn ? slotEnchantCost(enchant) : null
  const canEnchant = Boolean(onEnchant && nextCost !== null && gold >= nextCost)
  return (
    <div
      className={`rounded-xl p-3 ring-1 ${raritySlotClass(item.rarity)} ${raised ? "relative z-30" : ""}`}
      data-testid="item-card"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className={`font-display text-sm ${rarityInkClass(item.rarity)}`}>
            {item.name}
            {worn && enchant > 0 && (
              <span className="ml-1 text-gold" data-testid="item-enchant-label">
                +{enchant}
              </span>
            )}
          </p>
          <p className="text-xs text-muted-foreground">{itemSubtitle(item)}</p>
        </div>
        <div className="flex shrink-0">
          {onLock && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              data-testid="lock-picked"
              aria-pressed={Boolean(item.locked)}
              aria-label={item.locked ? "Снять замок" : "Закрыть замок"}
              onClick={onLock}
            >
              <Lock className={`size-4 ${item.locked ? "text-gold" : ""}`} />
            </Button>
          )}
          <Button type="button" variant="ghost" size="icon" onClick={onClear} aria-label="Сбросить выбор">
            <X className="size-4" />
          </Button>
        </div>
      </div>
      <div className="mt-2">
        <ItemCompare item={item} equipped={equipped} worn={worn} enchantLevel={enchant} />
      </div>
      <div className="mt-3 flex gap-2">
        <Button
          type="button"
          className="h-10 flex-1 font-display"
          data-testid={worn ? "unequip-picked" : "equip-picked"}
          onClick={onAction}
        >
          {actionLabel}
        </Button>
        {onSalvage && (
          <Button type="button" variant="outline" className="h-10 font-display" onClick={onSalvage}>
            Распылить
          </Button>
        )}
      </div>
      {onEnchant && (
        <Button
          type="button"
          variant="outline"
          className="mt-2 h-10 w-full font-display"
          data-testid="enchant-slot"
          disabled={!canEnchant}
          onClick={onEnchant}
        >
          {nextCost === null
            ? `Слот +${SLOT_ENCHANT_CAP}`
            : `Улучшить слот · ${formatGold(nextCost)} золота`}
        </Button>
      )}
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

