import { compareToEquipped, compareVerdict } from "./items.ts"
import { RARITIES, rarityUnlocked } from "./rarity.ts"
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
 * of that rarity. Filter rules are OR: a grey mark salvages every grey,
 * "worse than worn" salvages a green +3 boot when you already wear +4.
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
  if (filter.salvageRarities[item.rarity]) return true
  if (!filter.salvageWorse) return false
  return compareVerdict(compareToEquipped(item, equipped).score) === "down"
}

export function canCraftRarity(rarity: Rarity, tier: number): boolean {
  return rarityUnlocked(rarity, tier)
}

export function craftableRarities(tier: number): Rarity[] {
  return RARITIES.filter((rarity) => canCraftRarity(rarity, tier))
}
