import type { Levels, Rarity, UpgradeId } from "./types.ts"

/**
 * Hardcore floor treadmill — auto-battle
 *
 * Gear of this floor is the gate. Skills drip slowly and never replace a
 * new tier. Dust from trash + salvage feeds the forge; bosses are a dust
 * burst, not a green printer.
 *
 *   interval  = max(MIN_SWING_MS, BASE_SWING_MS * 0.95^speedLevel / (1 + haste))
 *   playerDps = avgDamage / (interval / 1000)
 *   ttk       = enemyHp / playerDps
 *   incoming  = rawEnemyDamage * ARMOR_K / (ARMOR_K + armor)
 *   win farm  if leftover HP > 0
 *   win boss  if leftover HP > 0 and ttk ≤ BOSS_TIMER_MS
 *
 * Locked in balance.test.ts:
 *   1.1 naked:           farm is safe; boss is a loss
 *   1.1 full grey + a few skills: boss is a close win
 *   1.2 with a 1.1 set:  boss is a loss
 *   1.7 with a 1.2 set:  still a loss even with extra skills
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
  healthRegen: 80,
}

export const BOSS_TIMER_MS = 30_000
export const BOSS_FAIL_NOTICE_MS = 3_000
export const LEVEL_NOTICE_MS = 4_500

/** Adjacent floors: next-tier greys beat previous blues, not previous greys. */
export const TIER_GROWTH = 1.38
export const ARMOR_K = 16
export const CRIT_CHANCE_CAP = 0.6
export const INVENTORY_CAP = 24
export const LOOT_TOAST_MS = 3200

/**
 * Trash is the item printer. ~1 piece every 8–9 kills, so a 14-slot grey
 * set is a long farm, not a five-minute dress-up.
 */
export const FARM_DROP_CHANCE = 0.12
/** Boss HP is this many farm HP; dust EV uses the same ratio. */
export const BOSS_HP_RATIO = 4.8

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
  return 6 + level
}

export function playerMaxHp(level: number): number {
  return 110 + level * 8
}

/** Fraction of max HP per second from the berserker regen skill. */
export function healthRegen(level: number): number {
  return Math.max(0, level) * 0.003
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
  const farm = Math.round(52 * TIER_GROWTH ** (safe - 1))
  return boss ? Math.round(farm * BOSS_HP_RATIO) : farm
}

export function goldReward(floor: number, boss: boolean, goldFind = 0): number {
  const safe = Math.max(1, floor)
  const base = Math.round((7 + (safe - 1) * 2) * 1.16 ** (safe - 1))
  const raw = boss ? base * 5 : base
  return Math.max(1, Math.round(raw * (1 + Math.max(0, goldFind))))
}

/**
 * Slot enchants spend gold — currently the only gold sink.
 * Floor 1 farm is 7 gold per ~8–10s kill (~45 gold/min). First +1 at 1000 gold
 * is ~20 minutes of 1-1 farm. Each extra rank is 1.5× so +5 on one slot is ~13k.
 */
export const SLOT_ENCHANT_PER_LEVEL = 0.05
export const SLOT_ENCHANT_CAP = 10
export const SLOT_ENCHANT_BASE_COST = 1000
export const SLOT_ENCHANT_COST_GROWTH = 1.5

export function slotEnchantCost(level: number): number | null {
  const safe = Math.max(0, Math.floor(level))
  if (safe >= SLOT_ENCHANT_CAP) return null
  return Math.round(SLOT_ENCHANT_BASE_COST * SLOT_ENCHANT_COST_GROWTH ** safe)
}

export function enemyDamage(floor: number, boss: boolean): number {
  const safe = Math.max(1, floor)
  const farm = 5 * TIER_GROWTH ** (safe - 1)
  const raw = boss ? 8 * TIER_GROWTH ** (safe - 1) : farm
  return Math.max(1, Math.round(raw))
}

export function enemyInterval(_floor: number, _boss: boolean): number {
  return 1000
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

export function farmDropChance(): number {
  return FARM_DROP_CHANCE
}

export function expectedKillsPerFarmDrop(dropFind = 0): number {
  return 1 / dropChance(dropFind)
}

export function dropChance(dropFind = 0): number {
  return Math.min(0.4, FARM_DROP_CHANCE * (1 + Math.max(0, dropFind)))
}
