import { BOSS_HP_RATIO, FARM_DROP_CHANCE } from "./balance.ts"
import {
  AMULET_EQUIP,
  analogSlot,
  compareToEquipped,
  compareVerdict,
  RING_EQUIP,
} from "./items.ts"
import { RARITIES, rarityChances, rarityUnlocked } from "./rarity.ts"
import type { Equipped, Item, LootFilter, Rarity } from "./types.ts"

/**
 * Dust is one pool. Trash kills drip a little; salvage pays rarity × tier;
 * crafting costs six salvages of that rarity:
 *
 *   6 grey 1-1   → 1 grey 1-1
 *   24 grey 1-1  → 1 green 1-1  (or 6 greens)
 *   6 grey 1-2   → 1 grey 1-2
 *
 * Farm drip keeps the forge moving between drops. Boss dust is a burst
 * on the same pool, not a second loot table. Filter rules eat junk only:
 * an upgrade versus worn (or an empty slot) is never auto-salvaged.
 */

export const DUST_RARITY_BASE: Record<Rarity, number> = {
  grey: 5,
  green: 20,
  blue: 80,
  purple: 320,
  yellow: 1_280,
  red: 5_120,
}

export const CRAFT_MULT = 6

/**
 * Boss HP is BOSS_HP_RATIO × farm HP, so one boss is that many trash kills
 * of fight time. Dust is a fraction of the craft-value that farm would
 * print in that window — an alternative path, not better than rats.
 *
 * 1-1 green craft is a handful of bosses or a farm-salvage session, not ten
 * boss clears and not a two-kill printer.
 */
export const BOSS_DUST_FRACTION = 0.85
export const BOSS_DUST_SPREAD = 0.35

export function farmKillDust(floor: number, dustFind = 0): number {
  return Math.max(1, Math.round(Math.floor(floor) * (1 + Math.max(0, dustFind))))
}

export function emptyLootFilter(): LootFilter {
  return {
    salvageRarities: {
      grey: false,
      green: false,
      blue: false,
      purple: false,
      yellow: false,
      red: false,
    },
    salvageWorse: false,
  }
}

export function salvageDust(item: Pick<Item, "rarity" | "tier">): number {
  const tier = Math.max(1, Math.floor(item.tier))
  return DUST_RARITY_BASE[item.rarity] * tier
}

export function craftCost(rarity: Rarity, tier: number): number {
  return CRAFT_MULT * salvageDust({ rarity, tier })
}

export function bagSalvageDust(items: Pick<Item, "rarity" | "tier" | "locked">[]): number {
  return items.reduce((sum, item) => (item.locked ? sum : sum + salvageDust(item)), 0)
}

export function shouldAutoSalvage(item: Item, equipped: Equipped, filter: LootFilter): boolean {
  if (item.locked) return false
  if (
    (item.slot === "ring" || item.slot === "amulet") &&
    !analogSlot(item, equipped)
  ) {
    const slots = item.slot === "ring" ? RING_EQUIP : AMULET_EQUIP
    if (slots.some((slot) => !equipped[slot])) return false
  }
  const verdict = compareVerdict(compareToEquipped(item, equipped).score)
  if (verdict === "up") return false
  if (filter.salvageRarities[item.rarity]) return true
  if (!filter.salvageWorse) return false
  return verdict === "down"
}

export function canCraftRarity(rarity: Rarity, tier: number): boolean {
  return rarityUnlocked(rarity, tier)
}

export function craftableRarities(tier: number): Rarity[] {
  return RARITIES.filter((rarity) => canCraftRarity(rarity, tier))
}

export function expectedFarmDropCraftValue(floor: number, luck = 1): number {
  const chances = rarityChances(floor, false, luck)
  let total = 0
  for (const rarity of RARITIES) {
    total += chances[rarity] * craftCost(rarity, floor)
  }
  return total
}

export function farmItemEvDuringBoss(floor: number, luck = 1): number {
  return FARM_DROP_CHANCE * BOSS_HP_RATIO * expectedFarmDropCraftValue(floor, luck)
}

export function bossDustMean(floor: number, luck = 1): number {
  return Math.max(1, Math.round(farmItemEvDuringBoss(floor, luck) * BOSS_DUST_FRACTION))
}

export function bossDustRange(floor: number, luck = 1): { min: number; max: number; mean: number } {
  const mean = bossDustMean(floor, luck)
  const min = Math.max(1, Math.round(mean * (1 - BOSS_DUST_SPREAD)))
  const max = Math.max(min, Math.round(mean * (1 + BOSS_DUST_SPREAD)))
  return { min, max, mean }
}

export function rollBossDust(floor: number, luck: number, rng: () => number): number {
  const { min, max } = bossDustRange(floor, luck)
  return min + Math.floor(rng() * (max - min + 1))
}
