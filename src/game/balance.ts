import type { Levels, Rarity, UpgradeId } from "./types.ts"

/**
 * Floor-tier treadmill
 *
 * Each stage is a closed power check. Trash and the boss of floor N drop only
 * tier-N gear. A full (or even half) set of the previous floor should let you
 * *barely* take the new boss if you tap well; farming the new tier plus a few
 * berserk buys is what makes the same boss comfortable.
 *
 * Combat identity (perfect tapping, expected damage — no RNG):
 *   playerDps = avgDamage / (TAP_COOLDOWN / 1000)
 *   ttk       = enemyHp / playerDps
 *   incoming  = rawEnemyDamage * ARMOR_K / (ARMOR_K + armor)
 *   ttd       = maxHp / (incoming / enemyInterval)
 *   win if ttd > ttk, leftover HP ≈ 1 - ttk/ttd
 *
 * Targets, encoded in balance.test.ts:
 *   Floor 1.1, naked:        farm TTK 2.5–4.5s, boss leftover 5–25% HP
 *   Floor 1.1, farmed:       boss leftover ≥ 55% HP
 *   Floor 1.2, 1.1 loadout:  boss leftover clearly below farmed 1.1 (gate again)
 *   Floor 1.2, farmed:       comfort restored vs arriving at 1.2
 *
 * Gear and enemy HP share TIER_GROWTH so replacing a set restores the
 * comfort buffer. Berserk upgrades are a slow gold sink (~3 buys / farm)
 * and must not skip a tier on their own.
 */

export const TAP_COOLDOWN = 140

export const UPGRADE_CAPS: Record<UpgradeId, number> = {
  attack: 200,
  health: 200,
  critChance: 45,
  critDamage: 20,
}

export const TIER_GROWTH = 1.32
export const ARMOR_K = 16
export const CRIT_CHANCE_CAP = 0.6
export const INVENTORY_CAP = 24

export const FARM_DROP_CHANCE = 0.22
export const BOSS_SECOND_DROP_CHANCE = 0.35

export const RARITY_MULT: Record<Rarity, number> = {
  common: 1,
  uncommon: 1.2,
  rare: 1.4,
}

export function attackDamage(level: number): number {
  return 6 + level
}

export function playerMaxHp(level: number): number {
  return 120 + level * 10
}

export function critChance(level: number): number {
  return Math.min(CRIT_CHANCE_CAP, 0.05 + level * 0.01)
}

export function critMultiplier(level: number): number {
  return 1.5 + level * 0.12
}

export function enemyMaxHp(floor: number, boss: boolean): number {
  const safe = Math.max(1, floor)
  const farm = Math.round(150 * TIER_GROWTH ** (safe - 1))
  return boss ? Math.round(farm * 4.15) : farm
}

export function goldReward(floor: number, boss: boolean): number {
  const safe = Math.max(1, floor)
  const base = Math.round((7 + (safe - 1) * 2) * 1.16 ** (safe - 1))
  return boss ? base * 5 : base
}

export function enemyDamage(floor: number, boss: boolean): number {
  const safe = Math.max(1, floor)
  const farm = 6 * 1.14 ** (safe - 1)
  const raw = boss ? 6 * 1.22 ** (safe - 1) : farm
  return Math.max(1, Math.round(raw))
}

export function enemyInterval(floor: number, boss: boolean): number {
  const safe = Math.max(1, floor)
  const ms = Math.max(560, 1100 * 0.985 ** (safe - 1))
  return Math.round(boss ? ms * 0.72 : ms)
}

export function upgradeCost(id: UpgradeId, level: number): number {
  if (id === "attack") return Math.round(55 * 1.48 ** level)
  if (id === "health") return Math.round(60 * 1.46 ** level)
  if (id === "critChance") return Math.round(80 * 1.44 ** level)
  return Math.round(90 * 1.44 ** level)
}

export function incomingDamage(raw: number, armor: number): number {
  const mitigated = raw * (ARMOR_K / (ARMOR_K + Math.max(0, armor)))
  return Math.max(1, Math.round(mitigated))
}

export function averageDamage(levels: Levels): number {
  const damage = attackDamage(levels.attack)
  const chance = critChance(levels.critChance)
  const multiplier = critMultiplier(levels.critDamage)
  return damage * (1 - chance) + damage * multiplier * chance
}

export function dropChance(boss: boolean): number {
  return boss ? 1 : FARM_DROP_CHANCE
}

export function tapsToKill(enemyHp: number, avgHit: number): number {
  return Math.ceil(enemyHp / Math.max(1, avgHit))
}
