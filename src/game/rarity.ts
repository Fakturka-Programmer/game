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

export function dropLuck(levels: Levels): number {
  const total =
    levels.attack + levels.health + levels.attackSpeed + levels.critChance + levels.critDamage
  return 1 + Math.max(0, total) * 0.003
}

export function rarityUnlocked(rarity: Rarity, floor: number): boolean {
  return Math.max(1, Math.floor(floor)) >= RARITY_UNLOCK_FLOOR[rarity]
}

export function rarityUnlockTag(rarity: Rarity): string {
  const floor = RARITY_UNLOCK_FLOOR[rarity]
  return `${chapterOf(floor)}-${waveOf(floor)}`
}

export function rarityChances(
  floor: number,
  boss: boolean,
  luck = 1,
): Record<Rarity, number> {
  const safe = Math.max(1, Math.floor(floor))
  const luckSafe = Math.max(1, luck)
  const zero: Record<Rarity, number> = {
    grey: 0,
    green: 0,
    blue: 0,
    purple: 0,
    yellow: 0,
    red: 0,
  }

  let green = rarityUnlocked("green", safe) ? Math.min(0.42, 0.1 + 0.02 * (safe - 1)) : 0
  let blue = rarityUnlocked("blue", safe) ? Math.min(0.18, 0.005 + 0.0035 * (safe - 11)) : 0
  let purple = rarityUnlocked("purple", safe) ? Math.min(0.09, 0.0015 + 0.0022 * (safe - 21)) : 0
  let yellow = rarityUnlocked("yellow", safe)
    ? Math.min(0.025, (0.0012 + 0.00035 * (safe - 41)) * luckSafe)
    : 0
  let red = rarityUnlocked("red", safe)
    ? Math.min(0.008, (0.00025 + 0.00008 * (safe - 71)) * luckSafe)
    : 0

  if (boss) {
    green *= 1.7
    blue *= 2.2
    purple *= 2.5
    yellow *= 3.2
    red *= 4
  }

  let special = green + blue + purple + yellow + red
  if (special > 0.92) {
    const scale = 0.92 / special
    green *= scale
    blue *= scale
    purple *= scale
    yellow *= scale
    red *= scale
    special = 0.92
  }

  return { ...zero, grey: 1 - special, green, blue, purple, yellow, red }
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
