import { describe, expect, it } from "vitest"
import {
  BASE_SWING_MS,
  BOSS_HP_RATIO,
  FARM_DROP_CHANCE,
  SLOT_ENCHANT_CAP,
  dropChance,
  enemyMaxHp,
  expectedKillsPerFarmDrop,
  farmDropChance,
  goldReward,
  slotEnchantCost,
} from "./balance.ts"
import { applyXp, xpFromKill } from "./progress.ts"
import { emptyEquipped, fullSet, meanItem } from "./items.ts"
import { forecastFight, playerCombat } from "./stats.ts"
import type { Equipped, Levels } from "./types.ts"

const nakedLevels: Levels = {
  attack: 0,
  health: 0,
  attackSpeed: 0,
  critChance: 0,
  critDamage: 0,
  healthRegen: 0,
}

function loadout(levels: Partial<Levels>, equipped: Equipped) {
  return {
    levels: { ...nakedLevels, ...levels },
    equipped,
  }
}

const starterSkills: Partial<Levels> = { attack: 2, health: 1 }
const farmed12: Partial<Levels> = { attack: 3, health: 2, attackSpeed: 1 }

describe("floor-tier treadmill", () => {
  it("lets a naked berserker farm 1-1 but not clear the boss", () => {
    const combat = playerCombat(loadout({}, emptyEquipped()))
    const farm = forecastFight(combat, 1, false)
    const boss = forecastFight(combat, 1, true)
    expect(farm.won).toBe(true)
    expect(farm.ttk).toBeGreaterThanOrEqual(6_000)
    expect(farm.ttk).toBeLessThanOrEqual(14_000)
    expect(boss.won).toBe(false)
  })

  it("needs a full 1-1 grey set and a few skills to beat the 1-1 boss", () => {
    const partial = playerCombat(
      loadout(starterSkills, { ...emptyEquipped(), sword: meanItem(1, "sword", 1), armor: meanItem(2, "armor", 1) }),
    )
    const dressed = playerCombat(loadout(starterSkills, fullSet(1)))
    expect(forecastFight(partial, 1, true).won).toBe(false)
    const boss = forecastFight(dressed, 1, true)
    expect(boss.won).toBe(true)
    expect(boss.leftoverRatio).toBeGreaterThanOrEqual(0.04)
    expect(boss.leftoverRatio).toBeLessThanOrEqual(0.4)
    expect(boss.ttk).toBeLessThanOrEqual(30_000)
  })

  it("blocks 1-2 until you farm a 1-2 set", () => {
    const withTier1 = playerCombat(loadout(starterSkills, fullSet(1)))
    const withTier2 = playerCombat(loadout(farmed12, fullSet(2)))
    const beat11 = forecastFight(withTier1, 1, true)
    const arrive12 = forecastFight(withTier1, 2, true)
    const farmed = forecastFight(withTier2, 2, true)
    expect(beat11.won).toBe(true)
    expect(arrive12.won).toBe(false)
    expect(farmed.won).toBe(true)
    expect(farmed.leftoverRatio).toBeGreaterThan(0.04)
  })

  it("does not let 1-2 gear skip to 1-7 even with extra skills", () => {
    const skipped = playerCombat(
      loadout({ attack: 8, health: 5, attackSpeed: 3, healthRegen: 2 }, fullSet(2)),
    )
    expect(forecastFight(skipped, 7, true).won).toBe(false)
    expect(forecastFight(playerCombat(loadout(farmed12, fullSet(7))), 7, true).won).toBe(true)
  })

  it("does not let skills alone beat the first boss the way a full set does", () => {
    const skills = playerCombat(loadout({ attack: 4, health: 3, attackSpeed: 2 }, emptyEquipped()))
    const dressed = playerCombat(loadout(starterSkills, fullSet(1)))
    expect(forecastFight(skills, 1, true).won).toBe(false)
    expect(forecastFight(dressed, 1, true).won).toBe(true)
  })

  it("takes hundreds of 1-1 kills to bank a handful of skill points", () => {
    let progress = { heroLevel: 1, xp: 0, skillPoints: 0 }
    for (let i = 0; i < 250; i++) progress = applyXp(progress, xpFromKill(1, false))
    expect(progress.heroLevel).toBeGreaterThanOrEqual(4)
    expect(progress.heroLevel).toBeLessThanOrEqual(8)
    expect(progress.skillPoints).toBeGreaterThanOrEqual(3)
    expect(progress.skillPoints).toBeLessThanOrEqual(8)
  })

  it("swings on a one-second clock until speed is trained", () => {
    expect(BASE_SWING_MS).toBe(1000)
    expect(playerCombat(loadout({}, emptyEquipped())).interval).toBe(1000)
    expect(enemyMaxHp(1, true)).toBeGreaterThan(enemyMaxHp(1, false) * 4)
  })
})

describe("per-kill loot", () => {
  it("rolls a static farm chance that ignores floor and fight length", () => {
    expect(farmDropChance()).toBe(FARM_DROP_CHANCE)
    expect(dropChance()).toBe(FARM_DROP_CHANCE)
    expect(dropChance(0.04)).toBeCloseTo(FARM_DROP_CHANCE * 1.04, 8)
    expect(FARM_DROP_CHANCE).toBeGreaterThanOrEqual(0.1)
    expect(FARM_DROP_CHANCE).toBeLessThanOrEqual(0.14)
  })

  it("waits a geometric number of kills, not minutes, for a farm piece", () => {
    expect(expectedKillsPerFarmDrop()).toBeCloseTo(1 / FARM_DROP_CHANCE, 8)
    expect(expectedKillsPerFarmDrop()).toBeGreaterThan(7)
    expect(expectedKillsPerFarmDrop()).toBeLessThan(10)
  })

  it("keeps boss HP at the ratio the dust model uses", () => {
    expect(enemyMaxHp(1, true) / enemyMaxHp(1, false)).toBeCloseTo(BOSS_HP_RATIO, 1)
  })
})

describe("slot enchant gold sink", () => {
  it("prices the first rank near a thousand gold, about twenty minutes of 1-1 farm", () => {
    expect(slotEnchantCost(0)).toBe(1000)
    expect(slotEnchantCost(1)).toBe(1500)
    expect(slotEnchantCost(SLOT_ENCHANT_CAP)).toBeNull()
    const kills = 1000 / goldReward(1, false)
    expect(kills).toBeGreaterThan(100)
    expect(kills).toBeLessThan(180)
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
