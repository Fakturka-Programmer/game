import {
  ARMOR_K,
  TAP_COOLDOWN,
  attackDamage,
  critChance,
  critMultiplier,
  enemyDamage,
  enemyInterval,
  enemyMaxHp,
  incomingDamage,
  playerMaxHp,
  CRIT_CHANCE_CAP,
} from "./balance.ts"
import { gearTotals } from "./items.ts"
import type { GameState, ItemStats } from "./types.ts"

export type PlayerCombat = {
  attack: number
  maxHp: number
  armor: number
  critChance: number
  critMultiplier: number
  avgDamage: number
  dps: number
  gear: ItemStats
}

export function playerCombat(state: Pick<GameState, "levels" | "equipped">): PlayerCombat {
  const gear = gearTotals(state.equipped)
  const attack = attackDamage(state.levels.attack) + gear.attack
  const maxHp = playerMaxHp(state.levels.health) + gear.hp
  const chance = Math.min(CRIT_CHANCE_CAP, critChance(state.levels.critChance) + gear.critChance)
  const multiplier = critMultiplier(state.levels.critDamage) + gear.critDamage
  const avgDamage = attack * (1 - chance) + attack * multiplier * chance
  const dps = avgDamage / (TAP_COOLDOWN / 1000)
  return {
    attack,
    maxHp,
    armor: gear.armor,
    critChance: chance,
    critMultiplier: multiplier,
    avgDamage,
    dps,
    gear,
  }
}

export type FightForecast = {
  ttk: number
  ttd: number
  leftoverRatio: number
  taps: number
  hitsTaken: number
  won: boolean
}

/**
 * Expected-value clicker fight: every tap deals avgDamage, every enemy tick
 * deals mitigated damage. Used to lock the floor-tier treadmill in tests.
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
  const taps = Math.ceil(enemyHp / hit)
  const ttk = taps * TAP_COOLDOWN
  const hitsTaken = Math.floor(Math.max(0, ttk - 1) / interval)
  const damageTaken = hitsTaken * incoming
  const leftover = combat.maxHp - damageTaken
  const ttd = incoming <= 0 ? Number.POSITIVE_INFINITY : (combat.maxHp / incoming) * interval
  return {
    ttk,
    ttd,
    leftoverRatio: leftover / combat.maxHp,
    taps,
    hitsTaken,
    won: leftover > 0,
  }
}

export function armorMitigation(armor: number): number {
  return 1 - ARMOR_K / (ARMOR_K + Math.max(0, armor))
}
