import type { Levels, Rarity, UpgradeId } from "./types.ts"

/**
 * Floor-tier treadmill — auto-battle
 *
 * The berserker swings on a timer. Attack-speed upgrades and gear haste
 * shorten the interval; they never replace a new floor's item tier.
 *
 *   interval  = max(MIN_SWING_MS, BASE_SWING_MS * 0.95^speedLevel / (1 + haste))
 *   playerDps = avgDamage / (interval / 1000)
 *   ttk       = enemyHp / playerDps
 *   incoming  = rawEnemyDamage * ARMOR_K / (ARMOR_K + armor)
 *   ttd       = maxHp / (incoming / enemyInterval)
 *   win if ttd > ttk
 *
 * Targets, encoded in balance.test.ts:
 *   Floor 1.1, naked:        farm TTK 4–7s, boss leftover 5–25% HP
 *   Floor 1.1, farmed:       boss leftover ≥ 50% HP
 *   Floor 1.2, 1.1 loadout:  leftover clearly below farmed 1.1
 *   Floor 1.2, farmed:       comfort restored
 */

export const BASE_SWING_MS = 1000
export const MIN_SWING_MS = 420
export const SPEED_PER_LEVEL = 0.05
export const HASTE_CAP = 0.55

export const UPGRADE_CAPS: Record<UpgradeId, number> = {
  attack: 200,
  health: 200,
  attackSpeed: 40,
  critChance: 45,
  critDamage: 20,
}

export const TIER_GROWTH = 1.32
export const ARMOR_K = 16
export const CRIT_CHANCE_CAP = 0.6
export const INVENTORY_CAP = 24
export const LOOT_TOAST_MS = 3200

/**
 * Floor-invariant loot intensity.
 *
 * Drops are a Poisson clock with rate λ that does not depend on floor. A kill
 * that lasted t seconds is one Bernoulli trial:
 *   P(drop) = min(cap, 1 − exp(−λ t))
 *
 * Expected items per minute of successful farm stay near λ on 1-1 and 1-6:
 * a 6s rat and a 24s slog pay the same cadence, not the same per-kill %.
 * Floor only changes which piece (tier / rarity), never how often pieces appear.
 *
 * λ ≈ 1.8 / min → about 15–18 items per 10 minutes of farm. Hardcore: one
 * farm kill never rolls two items, and a two-minute slog still is not free.
 * Bosses always drop one piece; a second roll is a separate static chance.
 */
export const FARM_DROP_RATE_PER_MIN = 1.8
export const FARM_DROP_CHANCE_CAP = 0.5
export const REF_FARM_TTK_MS = 5500
export const BOSS_SECOND_DROP_CHANCE = 0.25

export const RARITY_MULT: Record<Rarity, number> = {
  grey: 1,
  green: 1.18,
  blue: 1.4,
  purple: 1.72,
  yellow: 2.2,
  red: 2.9,
}

/** First floor where this rarity can drop. Geometric tail, not a copied table. */
export const RARITY_UNLOCK_FLOOR: Record<Rarity, number> = {
  grey: 1,
  green: 1,
  blue: 11,
  purple: 21,
  yellow: 41,
  red: 71,
}

export function attackDamage(level: number): number {
  return 8 + level
}

export function playerMaxHp(level: number): number {
  return 130 + level * 12
}

export function critChance(level: number): number {
  return Math.min(CRIT_CHANCE_CAP, 0.05 + level * 0.01)
}

export function critMultiplier(level: number): number {
  return 1.5 + level * 0.12
}

export function swingInterval(level: number, haste = 0): number {
  const fromLevels = BASE_SWING_MS * (1 - SPEED_PER_LEVEL) ** Math.max(0, level)
  const cappedHaste = Math.min(HASTE_CAP, Math.max(0, haste))
  const withGear = fromLevels / (1 + cappedHaste)
  return Math.max(MIN_SWING_MS, Math.round(withGear))
}

export function attacksPerSecond(level: number, haste = 0): number {
  return 1000 / swingInterval(level, haste)
}

export function enemyMaxHp(floor: number, boss: boolean): number {
  const safe = Math.max(1, floor)
  const farm = Math.round(48 * TIER_GROWTH ** (safe - 1))
  return boss ? Math.round(farm * 3.5) : farm
}

export function goldReward(floor: number, boss: boolean): number {
  const safe = Math.max(1, floor)
  const base = Math.round((7 + (safe - 1) * 2) * 1.16 ** (safe - 1))
  return boss ? base * 5 : base
}

export function enemyDamage(floor: number, boss: boolean): number {
  const safe = Math.max(1, floor)
  const farm = 4 * 1.14 ** (safe - 1)
  const raw = boss ? 5 * 1.2 ** (safe - 1) : farm
  return Math.max(1, Math.round(raw))
}

export function enemyInterval(floor: number, boss: boolean): number {
  const safe = Math.max(1, floor)
  const ms = Math.max(620, 1250 * 0.985 ** (safe - 1))
  return Math.round(boss ? ms * 0.72 : ms)
}

export function upgradeCost(id: UpgradeId, level: number): number {
  if (id === "attack") return Math.round(55 * 1.48 ** level)
  if (id === "health") return Math.round(60 * 1.46 ** level)
  if (id === "attackSpeed") return Math.round(70 * 1.47 ** level)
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

export function farmDropChance(ttkMs = REF_FARM_TTK_MS): number {
  const minutes = Math.max(MIN_SWING_MS, ttkMs) / 60_000
  return Math.min(FARM_DROP_CHANCE_CAP, 1 - Math.exp(-FARM_DROP_RATE_PER_MIN * minutes))
}

export function expectedFarmDropsPerMinute(ttkMs: number): number {
  if (ttkMs <= 0) return 0
  return (60_000 / ttkMs) * farmDropChance(ttkMs)
}

export function dropChance(boss: boolean, ttkMs = REF_FARM_TTK_MS): number {
  return boss ? 1 : farmDropChance(ttkMs)
}
