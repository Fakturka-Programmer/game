import { describe, expect, it } from "vitest"
import { BOSS_HP_RATIO, FARM_DROP_CHANCE } from "./balance.ts"
import {
  bagSalvageDust,
  BOSS_DUST_FRACTION,
  bossDustMean,
  bossDustRange,
  craftCost,
  emptyLootFilter,
  expectedFarmDropCraftValue,
  farmItemEvDuringBoss,
  rollBossDust,
  salvageDust,
  shouldAutoSalvage,
} from "./dust.ts"
import { emptyEquipped, meanItem } from "./items.ts"

describe("dust economy", () => {
  it("pays ten greys of a tier to craft one grey of that tier", () => {
    expect(salvageDust({ rarity: "grey", tier: 1 })).toBe(10)
    expect(craftCost("grey", 1)).toBe(100)
    expect(10 * salvageDust({ rarity: "grey", tier: 1 })).toBe(craftCost("grey", 1))
    expect(10 * salvageDust({ rarity: "grey", tier: 2 })).toBe(craftCost("grey", 2))
  })

  it("lets 100 greys or 10 greens buy one green of the same tier", () => {
    expect(100 * salvageDust({ rarity: "grey", tier: 1 })).toBe(craftCost("green", 1))
    expect(10 * salvageDust({ rarity: "green", tier: 1 })).toBe(craftCost("green", 1))
  })

  it("gives 1-2 greys twice the dust of 1-1, so five 1-2 greys craft one 1-1 grey", () => {
    expect(salvageDust({ rarity: "grey", tier: 2 })).toBe(20)
    expect(5 * salvageDust({ rarity: "grey", tier: 2 })).toBe(craftCost("grey", 1))
    expect(10 * salvageDust({ rarity: "grey", tier: 2 })).toBe(craftCost("grey", 2))
  })
})

describe("loot filter", () => {
  it("salvages marked rarities that are not upgrades, and keeps the rest", () => {
    const filter = emptyLootFilter()
    filter.salvageRarities.grey = true
    const worn = meanItem(3, "boots", 1, "grey")
    worn.hp = 10
    const junkGrey = meanItem(1, "boots", 1, "grey")
    junkGrey.hp = 4
    const betterGrey = meanItem(4, "boots", 1, "grey")
    betterGrey.hp = 16
    const green = meanItem(2, "boots", 1, "green")
    const equipped = { ...emptyEquipped(), boots: worn }
    expect(shouldAutoSalvage(junkGrey, equipped, filter)).toBe(true)
    expect(shouldAutoSalvage(betterGrey, equipped, filter)).toBe(false)
    expect(shouldAutoSalvage(green, equipped, filter)).toBe(false)
  })

  it("keeps a grey fill for an empty slot even when greys are marked", () => {
    const filter = emptyLootFilter()
    filter.salvageRarities.grey = true
    const grey = meanItem(1, "boots", 1, "grey")
    expect(shouldAutoSalvage(grey, emptyEquipped(), filter)).toBe(false)
  })

  it("salvages a worse green boot when the worse-than-worn rule is on", () => {
    const worn = meanItem(1, "boots", 1, "green")
    worn.attack = 4
    const worse = meanItem(2, "boots", 1, "green")
    worse.attack = 3
    const equipped = { ...emptyEquipped(), boots: worn }
    const filter = emptyLootFilter()
    filter.salvageWorse = true
    expect(shouldAutoSalvage(worse, equipped, filter)).toBe(true)
    expect(shouldAutoSalvage(worn, emptyEquipped(), filter)).toBe(false)
  })

  it("keeps a better grey even when greys and worse-than-worn are both on", () => {
    const worn = meanItem(1, "boots", 1, "grey")
    worn.hp = 8
    const upgrade = meanItem(2, "boots", 1, "grey")
    upgrade.hp = 20
    const equipped = { ...emptyEquipped(), boots: worn }
    const filter = emptyLootFilter()
    filter.salvageRarities.grey = true
    filter.salvageWorse = true
    expect(shouldAutoSalvage(upgrade, equipped, filter)).toBe(false)
  })

  it("does not treat an empty slot as worse", () => {
    const filter = emptyLootFilter()
    filter.salvageWorse = true
    const boots = meanItem(1, "boots", 1, "grey")
    expect(shouldAutoSalvage(boots, emptyEquipped(), filter)).toBe(false)
  })

  it("sums a bag of mixed tiers", () => {
    const bag = [
      meanItem(1, "sword", 1, "grey"),
      meanItem(2, "armor", 2, "grey"),
    ]
    expect(bagSalvageDust(bag)).toBe(10 + 20)
  })
})

describe("boss dust", () => {
  it("pays a fraction of the farm item EV that fits in a 3.5× HP boss fight", () => {
    const floor = 1
    const farmEv = farmItemEvDuringBoss(floor)
    expect(farmEv).toBeCloseTo(
      FARM_DROP_CHANCE * BOSS_HP_RATIO * expectedFarmDropCraftValue(floor),
      8,
    )
    expect(bossDustMean(floor)).toBe(Math.round(farmEv * BOSS_DUST_FRACTION))
    expect(bossDustMean(floor)).toBeLessThan(farmEv)
  })

  it("keeps a 1-1 green craft as a multi-boss sink, not a two-kill printer", () => {
    const { min, max, mean } = bossDustRange(1)
    expect(mean).toBeGreaterThanOrEqual(50)
    expect(mean).toBeLessThan(150)
    expect(min).toBeGreaterThanOrEqual(30)
    expect(max).toBeLessThan(220)
    expect(min).toBeLessThan(mean)
    expect(max).toBeGreaterThan(mean)
    expect(craftCost("green", 1) / mean).toBeGreaterThan(8)
    expect(craftCost("green", 1) / mean).toBeLessThan(20)
  })

  it("scales dust with floor so a later boss is not a 1-1 printer", () => {
    expect(bossDustMean(2)).toBeGreaterThan(bossDustMean(1))
    expect(bossDustMean(11)).toBeGreaterThan(bossDustMean(2))
    expect(bossDustMean(11)).toBeLessThan(craftCost("green", 11))
  })

  it("rolls the same inclusive range on every kill, with no extra chance", () => {
    const { min, max } = bossDustRange(1)
    expect(rollBossDust(1, 1, () => 0)).toBe(min)
    expect(rollBossDust(1, 1, () => 0.999999)).toBe(max)
    expect(rollBossDust(1, 1, () => 0.5)).toBeGreaterThanOrEqual(min)
    expect(rollBossDust(1, 1, () => 0.5)).toBeLessThanOrEqual(max)
  })
})
