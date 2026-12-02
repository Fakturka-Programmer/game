import { RARITY_UNLOCK_FLOOR } from "./balance.ts"
import type { Levels, Rarity } from "./types.ts"
import { chapterOf, waveOf } from "./world.ts"

export const RARITIES: Rarity[] = ["grey", "green", "blue", "purple", "yellow", "red"]

export const RARITY_LABELS: Record<Rarity, string> = {
  grey: "Серый",
  green: "Зелёный",
  blue: "Синий",
  purple: "Фиолетовый",
  yellow: "Жёлтый",
  red: "Красный",
}

type Rng = () => number

/**
 * Geometric rarity ladder.
 *
 * One upgrade chance q per drop. Each success walks grey → green → … until the
 * highest color unlocked on this floor. That gives P(k) = (1-q) q^k, with the
 * top color taking the remaining q^max mass.
 *
 * q starts ~7% on 1-1 (green is the chase) and saturates toward ~25% in late
 * chapters so blue/purple/yellow/red appear as a thin tail, not a flood.
 * Expected first chase piece at on-level farm (~2 drops/min):
 *   green  ~8 min, blue ~40 min, purple ~3 h, yellow ~8 h, red ~1 day.
 * Going back a few stages cuts TTK and multiplies drops/min — that's the
 * reason to farm 1-2 for a green set instead of slogging on 1-4.
 */
export function dropLuck(levels: Levels): number {
  const total =
    levels.attack + levels.health + levels.attackSpeed + levels.critChance + levels.critDamage
  return Math.min(1.8, 1 + Math.max(0, total) * 0.0025)
}

export function rarityUpgradeChance(floor: number, luck = 1, boss = false): number {
  const f = Math.max(1, Math.floor(floor))
  const growth = 1 - Math.exp(-0.028 * (f - 1))
  const base = 0.07 + 0.18 * growth
  const luckSafe = Math.min(1.8, Math.max(1, luck))
  let q = 1 - (1 - base) ** luckSafe
  if (boss) q = 1 - (1 - q) ** 1.65
  return Math.min(boss ? 0.36 : 0.28, q)
}

export function rarityUnlocked(rarity: Rarity, floor: number): boolean {
  return Math.max(1, Math.floor(floor)) >= RARITY_UNLOCK_FLOOR[rarity]
}

export function rarityUnlockTag(rarity: Rarity): string {
  const floor = RARITY_UNLOCK_FLOOR[rarity]
  return `${chapterOf(floor)}-${waveOf(floor)}`
}

export function highestUnlockedRank(floor: number): number {
  const safe = Math.max(1, Math.floor(floor))
  let rank = 0
  for (let i = 0; i < RARITIES.length; i++) {
    if (rarityUnlocked(RARITIES[i], safe)) rank = i
  }
  return rank
}

export function rarityChances(
  floor: number,
  boss: boolean,
  luck = 1,
): Record<Rarity, number> {
  const q = rarityUpgradeChance(floor, luck, boss)
  const maxRank = highestUnlockedRank(floor)
  const chances: Record<Rarity, number> = {
    grey: 0,
    green: 0,
    blue: 0,
    purple: 0,
    yellow: 0,
    red: 0,
  }
  for (let rank = 0; rank < maxRank; rank++) {
    chances[RARITIES[rank]] = (1 - q) * q ** rank
  }
  chances[RARITIES[maxRank]] = q ** maxRank
  return chances
}

export function pickRarity(floor: number, boss: boolean, luck: number, rng: Rng): Rarity {
  const chances = rarityChances(floor, boss, luck)
  let roll = rng()
  for (let i = RARITIES.length - 1; i >= 0; i--) {
    const rarity = RARITIES[i]
    const chance = chances[rarity]
    if (chance > 0 && roll < chance) return rarity
    roll -= chance
  }
  return "grey"
}

export function formatDropChance(chance: number): string {
  if (chance <= 0) return "—"
  const pct = chance * 100
  if (pct >= 9.95) return `${Math.round(pct)}%`
  if (pct >= 0.95) return `${comma(Math.round(pct * 10) / 10)}%`
  if (pct >= 0.095) return `${comma(Math.round(pct * 100) / 100)}%`
  return `${comma(Math.round(pct * 1000) / 1000)}%`
}

function comma(value: number): string {
  return value.toString().replace(".", ",")
}

export function raritySlotClass(rarity: Rarity): string {
  return `slot-${rarity}`
}

export function rarityInkClass(rarity: Rarity): string {
  return `ink-${rarity}`
}
