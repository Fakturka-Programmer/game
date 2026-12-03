import {
  ARMOR_K,
  CRIT_CHANCE_CAP,
  HASTE_CAP,
  attackDamage,
  critChance,
  critMultiplier,
  healthRegen,
  enemyDamage,
  enemyInterval,
  enemyMaxHp,
  incomingDamage,
  playerMaxHp,
  swingInterval,
} from "./balance.ts"
import { gearTotals } from "./items.ts"
import type { GameState, ItemStats } from "./types.ts"

export type PlayerCombat = {
  attack: number
  maxHp: number
  armor: number
  haste: number
  interval: number
  attacksPerSecond: number
  critChance: number
  critMultiplier: number
  avgDamage: number
  dps: number
  regen: number
  gear: ItemStats
}

export function playerCombat(state: Pick<GameState, "levels" | "equipped">): PlayerCombat {
  const gear = gearTotals(state.equipped)
  const attack = attackDamage(state.levels.attack) + gear.attack
  const maxHp = playerMaxHp(state.levels.health) + gear.hp
  const haste = Math.min(HASTE_CAP, gear.attackSpeed)
  const interval = swingInterval(state.levels.attackSpeed, haste)
  const chance = Math.min(CRIT_CHANCE_CAP, critChance(state.levels.critChance) + gear.critChance)
  const multiplier = critMultiplier(state.levels.critDamage) + gear.critDamage
  const avgDamage = attack * (1 - chance) + attack * multiplier * chance
  const dps = avgDamage / (interval / 1000)
  const regen = healthRegen(state.levels.healthRegen) + (gear.healthRegen ?? 0)
  return {
    attack,
    maxHp,
    armor: gear.armor,
    haste,
    interval,
    attacksPerSecond: 1000 / interval,
    critChance: chance,
    critMultiplier: multiplier,
    avgDamage,
    dps,
    regen,
    gear,
  }
}

export type FightForecast = {
  ttk: number
  ttd: number
  leftoverRatio: number
  swings: number
  hitsTaken: number
  won: boolean
}

/**
 * Expected-value auto-battle: every player swing deals avgDamage, every enemy
 * tick deals mitigated damage. Used to lock the floor-tier treadmill in tests.
 */
export function forecastFight(
  combat: PlayerCombat,
  floor: number,
  boss: boolean,
): FightForecast {
  const enemyHp = enemyMaxHp(floor, boss)
  const raw = enemyDamage(floor, boss)
  const incoming = incomingDamage(raw, combat.armor)
  const interval = enemyInterval(floor, boss)
  const hit = Math.max(1, Math.round(combat.avgDamage))
  const swings = Math.ceil(enemyHp / hit)
  const ttk = swings * combat.interval
  const hitsTaken = Math.floor(Math.max(0, ttk - 1) / interval)
  const damageTaken = hitsTaken * incoming
  const leftover = combat.maxHp - damageTaken
  const ttd = incoming <= 0 ? Number.POSITIVE_INFINITY : (combat.maxHp / incoming) * interval
  return {
    ttk,
    ttd,
    leftoverRatio: leftover / combat.maxHp,
    swings,
    hitsTaken,
    won: leftover > 0,
  }
}

export function armorMitigation(armor: number): number {
  return 1 - ARMOR_K / (ARMOR_K + Math.max(0, armor))
}
