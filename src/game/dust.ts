import { BOSS_HP_RATIO, FARM_DROP_CHANCE } from "./balance.ts"
import { compareToEquipped, compareVerdict } from "./items.ts"
import { RARITIES, rarityChances, rarityUnlocked } from "./rarity.ts"
import type { Equipped, Item, LootFilter, Rarity } from "./types.ts"

/**
 * Dust is one pool. Salvage pays rarity × tier; crafting a piece costs
 * ten times that amount so the sink is hardcore:
 *
 *   10 grey 1-1  → 1 grey 1-1
 *   100 grey 1-1 → 1 green 1-1  (or 10 greens)
 *   10 grey 1-2  → 1 grey 1-2
 *   5  grey 1-2  → 1 grey 1-1
 *
 * Higher floors pay more dust per piece; same-tier craft still wants ten
 * of that rarity. Filter rules eat junk only: an upgrade versus worn
 * (or an empty slot) is never auto-salvaged. A grey mark then dusts
 * other greys; "worse than worn" also dusts a weak green.
 */

export const DUST_RARITY_BASE: Record<Rarity, number> = {
  grey: 10,
  green: 100,
  blue: 1_000,
  purple: 10_000,
  yellow: 100_000,
  red: 1_000_000,
}

export const CRAFT_MULT = 10

/**
 * Boss HP is 3.5× farm HP, so one boss fight lasts about 3.5 trash kills.
 * In that window farm yields p × 3.5 items, worth E[craftCost] each.
 * Boss dust is a fraction of that EV: close enough to be an alternative
 * currency path, low enough that repeating the boss is not better than
 * farming rats for gear. Repeat kills use the same roll — no extra chance.
 *
 * 1-1: ~18% × 3.5 × ~163 craft-value × 0.85 ≈ 85 dust (range ~55–115).
 * A green 1-1 still costs 1000, so roughly a dozen bosses — a sink, not a
 * green printer. Higher floors scale with both tier and the rarer mix.
 */
export const BOSS_DUST_FRACTION = 0.85
export const BOSS_DUST_SPREAD = 0.35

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

export function bagSalvageDust(items: Pick<Item, "rarity" | "tier">[]): number {
  return items.reduce((sum, item) => sum + salvageDust(item), 0)
}

export function shouldAutoSalvage(item: Item, equipped: Equipped, filter: LootFilter): boolean {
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
