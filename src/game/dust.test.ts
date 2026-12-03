import { describe, expect, it } from "vitest"
import {
  bagSalvageDust,
  craftCost,
  emptyLootFilter,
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
  it("salvages marked rarities and keeps the rest", () => {
    const filter = emptyLootFilter()
    filter.salvageRarities.grey = true
    const grey = meanItem(1, "boots", 1, "grey")
    const green = meanItem(2, "boots", 1, "green")
    expect(shouldAutoSalvage(grey, emptyEquipped(), filter)).toBe(true)
    expect(shouldAutoSalvage(green, emptyEquipped(), filter)).toBe(false)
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
