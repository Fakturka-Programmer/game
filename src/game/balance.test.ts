import { describe, expect, it } from "vitest"
import {
  BASE_SWING_MS,
  BOSS_SECOND_DROP_CHANCE,
  FARM_DROP_CHANCE_CAP,
  FARM_DROP_RATE_PER_MIN,
  dropChance,
  enemyMaxHp,
  expectedFarmDropsPerMinute,
  farmDropChance,
  goldReward,
  upgradeCost,
} from "./balance.ts"
import { coreSet, emptyEquipped, meanItem } from "./items.ts"
import { forecastFight, playerCombat } from "./stats.ts"
import type { Equipped, Levels } from "./types.ts"

const nakedLevels: Levels = {
  attack: 0,
  health: 0,
  attackSpeed: 0,
  critChance: 0,
  critDamage: 0,
}

function loadout(levels: Partial<Levels>, equipped: Equipped) {
  return {
    levels: { ...nakedLevels, ...levels },
    equipped,
  }
}

describe("floor-tier treadmill", () => {
  it("lets a naked berserker farm 1-1 in a few seconds and barely survive the boss", () => {
    const combat = playerCombat(loadout({}, emptyEquipped()))
    const farm = forecastFight(combat, 1, false)
    const boss = forecastFight(combat, 1, true)
    expect(farm.won).toBe(true)
    expect(farm.ttk).toBeGreaterThanOrEqual(4000)
    expect(farm.ttk).toBeLessThanOrEqual(7000)
    expect(boss.won).toBe(true)
    expect(boss.leftoverRatio).toBeGreaterThanOrEqual(0.05)
    expect(boss.leftoverRatio).toBeLessThanOrEqual(0.25)
    expect(boss.ttk).toBeGreaterThan(12_000)
  })

  it("makes the 1-1 boss comfortable after a short farm of upgrades and tier-1 gear", () => {
    const combat = playerCombat(loadout({ attack: 1, health: 1, attackSpeed: 1 }, coreSet(1)))
    const boss = forecastFight(combat, 1, true)
    expect(boss.won).toBe(true)
    expect(boss.leftoverRatio).toBeGreaterThanOrEqual(0.5)
  })

  it("puts 1-2 behind 1-1 gear so you need another farm", () => {
    const withTier1 = playerCombat(loadout({ attack: 1, health: 1, attackSpeed: 1 }, coreSet(1)))
    const withTier2 = playerCombat(loadout({ attack: 2, health: 2, attackSpeed: 2 }, coreSet(2)))
    const beat11 = forecastFight(withTier1, 1, true)
    const arrive12 = forecastFight(withTier1, 2, true)
    const farmed12 = forecastFight(withTier2, 2, true)
    expect(arrive12.won).toBe(true)
    expect(arrive12.leftoverRatio).toBeLessThan(beat11.leftoverRatio - 0.08)
    expect(farmed12.leftoverRatio).toBeGreaterThan(arrive12.leftoverRatio + 0.08)
    expect(farmed12.leftoverRatio).toBeGreaterThanOrEqual(0.48)
  })

  it("keeps 1-3 tighter than a farmed 1-2 loadout", () => {
    const withTier2 = playerCombat(loadout({ attack: 2, health: 2, attackSpeed: 2 }, coreSet(2)))
    const withTier3 = playerCombat(loadout({ attack: 3, health: 3, attackSpeed: 3 }, coreSet(3)))
    const arrive = forecastFight(withTier2, 3, true)
    const farmed = forecastFight(withTier3, 3, true)
    expect(arrive.won).toBe(true)
    expect(farmed.leftoverRatio).toBeGreaterThan(arrive.leftoverRatio)
  })

  it("does not let gold upgrades alone skip the first boss the way a full farm does", () => {
    const upgrades = playerCombat(loadout({ attack: 2, attackSpeed: 2 }, emptyEquipped()))
    const farmed = playerCombat(loadout({ attack: 1, health: 1, attackSpeed: 1 }, coreSet(1)))
    expect(forecastFight(upgrades, 1, true).leftoverRatio).toBeLessThan(
      forecastFight(farmed, 1, true).leftoverRatio,
    )
  })

  it("pays for about three attack buys from a 1-1 farm session", () => {
    const gold = 48 * goldReward(1, false) + goldReward(1, true)
    const three =
      upgradeCost("attack", 0) + upgradeCost("attack", 1) + upgradeCost("attack", 2)
    const four = three + upgradeCost("attack", 3)
    expect(gold).toBeGreaterThan(three)
    expect(gold).toBeLessThan(four)
  })

  it("swings on a one-second clock until speed is trained", () => {
    expect(BASE_SWING_MS).toBe(1000)
    expect(playerCombat(loadout({}, emptyEquipped())).interval).toBe(1000)
    expect(enemyMaxHp(1, true)).toBeGreaterThan(enemyMaxHp(1, false) * 3)
  })
})

describe("floor-invariant loot", () => {
  it("does not take floor as an input — only fight length", () => {
    expect(farmDropChance(6_000)).toBe(farmDropChance(6_000))
    expect(dropChance(false, 6_000)).toBe(farmDropChance(6_000))
    expect(dropChance(true, 6_000)).toBe(1)
    expect(dropChance(true, 40_000)).toBe(1)
  })

  it("keeps expected farm drops per minute close when TTK stretches from 1-1 to 1-6", () => {
    const fast = expectedFarmDropsPerMinute(5_500)
    const mid = expectedFarmDropsPerMinute(14_000)
    const slow = expectedFarmDropsPerMinute(24_000)
    expect(fast).toBeGreaterThan(FARM_DROP_RATE_PER_MIN * 0.7)
    expect(fast).toBeLessThan(FARM_DROP_RATE_PER_MIN * 1.05)
    expect(Math.abs(mid - fast) / fast).toBeLessThan(0.25)
    expect(Math.abs(slow - fast) / fast).toBeLessThan(0.4)
    expect(slow).toBeGreaterThan(1)
  })

  it("gives a long kill a higher per-kill chance so the minute-rate can stay flat", () => {
    expect(farmDropChance(24_000)).toBeGreaterThan(farmDropChance(6_000))
    expect(farmDropChance(120_000)).toBe(FARM_DROP_CHANCE_CAP)
  })

  it("keeps the boss extra roll a static hardcore chance, independent of floor", () => {
    expect(BOSS_SECOND_DROP_CHANCE).toBeGreaterThanOrEqual(0.18)
    expect(BOSS_SECOND_DROP_CHANCE).toBeLessThanOrEqual(0.32)
  })
})

describe("item power", () => {
  it("grows a tier-2 sword past a tier-1 sword of the same rarity", () => {
    const t1 = meanItem(1, "sword", 1, "grey")
    const t2 = meanItem(2, "sword", 2, "grey")
    expect(t2.attack).toBeGreaterThanOrEqual(t1.attack)
    expect(t2.tier).toBe(2)
  })

  it("keeps a previous-floor blue close to, not far above, a new grey", () => {
    const blue = meanItem(1, "sword", 1, "blue")
    const next = meanItem(2, "sword", 2, "grey")
    expect(blue.attack).toBeGreaterThanOrEqual(next.attack - 1)
    expect(blue.attack).toBeLessThanOrEqual(next.attack + 2)
  })
})
