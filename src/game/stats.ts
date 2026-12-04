import {
  ARMOR_K,
  BOSS_TIMER_MS,
  HASTE_CAP,
  attackDamage,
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
  regenRate: number
  regen: number
  gear: ItemStats
}

export function playerCombat(
  state: Pick<GameState, "levels" | "equipped"> & Partial<Pick<GameState, "slotEnchants">>,
): PlayerCombat {
  const gear = gearTotals(state.equipped, state.slotEnchants)
  const attack = attackDamage(state.levels.attack) + gear.attack
  const maxHp = playerMaxHp(state.levels.health) + gear.hp
  const haste = Math.min(HASTE_CAP, gear.attackSpeed)
  const interval = swingInterval(state.levels.attackSpeed, haste)
  const chance = 0
  const multiplier = 1
  const avgDamage = attack
  const dps = avgDamage / (interval / 1000)
  const regenRate = healthRegen(state.levels.healthRegen) + (gear.healthRegen ?? 0)
  const regen = maxHp * regenRate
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
    regenRate,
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
  timedOut: boolean
  won: boolean
}

/**
 * Expected-value auto-battle: every player swing deals avgDamage, every enemy
 * tick deals mitigated damage, regen ticks over the fight. A boss also has to
 * die inside BOSS_TIMER_MS.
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
  const swingsToKill = Math.ceil(enemyHp / hit)
  const ttk = swingsToKill * combat.interval
  const timedOut = boss && ttk > BOSS_TIMER_MS
  const window = timedOut ? BOSS_TIMER_MS : ttk
  const swings = timedOut ? Math.floor(window / combat.interval) : swingsToKill
  const hitsTaken = Math.floor(Math.max(0, window - 1) / interval)
  const regenHeal = combat.regen * (window / 1000)
  const leftover = combat.maxHp + regenHeal - hitsTaken * incoming
  const ttd = incoming <= 0 ? Number.POSITIVE_INFINITY : (combat.maxHp / incoming) * interval
  return {
    ttk,
    ttd,
    leftoverRatio: leftover / combat.maxHp,
    swings,
    hitsTaken,
    timedOut,
    won: leftover > 0 && !timedOut,
  }
}

export function armorMitigation(armor: number): number {
  return 1 - ARMOR_K / (ARMOR_K + Math.max(0, armor))
}
