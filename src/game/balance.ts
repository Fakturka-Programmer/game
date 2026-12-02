import type { Levels, UpgradeId } from "./types.ts"

export const BASE_INTERVAL = 780
export const BERSERK_INTERVAL = 280
export const BERSERK_MS = 4500
export const BERSERK_DAMAGE = 2
export const RAGE_MAX = 8
export const TAP_COOLDOWN = 140
export const OFFLINE_CAP_MS = 8 * 60 * 60 * 1000
export const OFFLINE_MIN_MS = 5000

export const UPGRADE_CAPS: Record<UpgradeId, number> = {
  attack: 200,
  critChance: 45,
  critDamage: 20,
}

export function attackDamage(level: number): number {
  return 6 + level * 3
}

export function critChance(level: number): number {
  return Math.min(0.5, 0.05 + level * 0.01)
}

export function critMultiplier(level: number): number {
  return 1.5 + level * 0.15
}

export function isBoss(stage: number): boolean {
  return stage > 0 && stage % 10 === 0
}

export function enemyMaxHp(stage: number): number {
  const safe = Math.max(1, stage)
  const base = Math.round(40 * 1.28 ** (safe - 1))
  return isBoss(safe) ? base * 4 : base
}

export function goldReward(stage: number): number {
  const safe = Math.max(1, stage)
  const base = 8 + (safe - 1) * 2
  return isBoss(safe) ? base * 5 : base
}

export function upgradeCost(id: UpgradeId, level: number): number {
  if (id === "attack") return Math.round(8 * 1.22 ** level)
  if (id === "critChance") return Math.round(14 * 1.18 ** level)
  return Math.round(16 * 1.18 ** level)
}

export function averageDamage(levels: Levels): number {
  const damage = attackDamage(levels.attack)
  const chance = critChance(levels.critChance)
  const multiplier = critMultiplier(levels.critDamage)
  return damage * (1 - chance) + damage * multiplier * chance
}

export function damagePerSecond(levels: Levels): number {
  return averageDamage(levels) / (BASE_INTERVAL / 1000)
}
