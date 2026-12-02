import { isBoss } from "./world.ts"
import type { Levels, UpgradeId } from "./types.ts"

export const TAP_COOLDOWN = 140

export const UPGRADE_CAPS: Record<UpgradeId, number> = {
  attack: 200,
  health: 200,
  critChance: 45,
  critDamage: 20,
}

export function attackDamage(level: number): number {
  return 6 + level * 3
}

export function playerMaxHp(level: number): number {
  return 80 + level * 20
}

export function critChance(level: number): number {
  return Math.min(0.5, 0.05 + level * 0.01)
}

export function critMultiplier(level: number): number {
  return 1.5 + level * 0.15
}

export function enemyMaxHp(floor: number): number {
  const safe = Math.max(1, floor)
  const base = Math.round(40 * 1.18 ** (safe - 1))
  return isBoss(safe) ? Math.round(base * 3.4) : base
}

export function goldReward(floor: number): number {
  const safe = Math.max(1, floor)
  const base = 8 + (safe - 1) * 3
  return isBoss(safe) ? base * 5 : base
}

export function enemyDamage(floor: number): number {
  const safe = Math.max(1, floor)
  const raw = 4 * 1.105 ** (safe - 1)
  return Math.max(1, Math.round(raw * (isBoss(safe) ? 1.7 : 1)))
}

export function enemyInterval(floor: number): number {
  const safe = Math.max(1, floor)
  const ms = Math.max(480, 1000 * 0.97 ** (safe - 1))
  return Math.round(isBoss(safe) ? ms * 0.72 : ms)
}

export function upgradeCost(id: UpgradeId, level: number): number {
  if (id === "attack") return Math.round(8 * 1.22 ** level)
  if (id === "health") return Math.round(9 * 1.2 ** level)
  if (id === "critChance") return Math.round(14 * 1.18 ** level)
  return Math.round(16 * 1.18 ** level)
}

export function averageDamage(levels: Levels): number {
  const damage = attackDamage(levels.attack)
  const chance = critChance(levels.critChance)
  const multiplier = critMultiplier(levels.critDamage)
  return damage * (1 - chance) + damage * multiplier * chance
}
