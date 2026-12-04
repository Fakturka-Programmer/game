import { describe, expect, it } from "vitest"
import { itemCompareLines, itemCompareView, wornSlotLabel } from "./content.ts"
import {
  applySlotEnchant,
  bagGroupOf,
  bagHasUpgrade,
  bestLoadout,
  compareToEquipped,
  compareVerdict,
  emptyEquipped,
  emptySlotEnchants,
  gearTotals,
  meanItem,
  RING_BASE,
  targetSlot,
  ZERO_STATS,
} from "./items.ts"
import type { Item } from "./types.ts"

function boots(id: number, attack: number, hp: number): Item {
  return {
    id,
    slot: "boots",
    tier: 1,
    rarity: "grey",
    name: id === 1 ? "Сапоги тропы" : "Сапоги каравана",
    attack,
    hp,
    armor: 0,
    attackSpeed: 0,
    critChance: 0,
    critDamage: 0,
  }
}

describe("item compare", () => {
  it("shows green attack and red health versus the worn boots", () => {
    const worn = boots(1, 1, 1)
    const drop = boots(2, 3, 0)
    const lines = itemCompareLines(drop, worn)
    expect(lines).toEqual([
      { key: "attack", label: "Атака", delta: 2, text: "+2" },
      { key: "hp", label: "Здоровье", delta: -1, text: "-1" },
    ])
    expect(compareVerdict(compareToEquipped(drop, { ...emptyEquipped(), boots: worn }).score)).toBe(
      "up",
    )
  })

  it("treats an empty slot as all gains", () => {
    const drop = boots(2, 3, 0)
    const view = itemCompareView(drop, emptyEquipped())
    expect(view.worn).toBeNull()
    expect(view.lines).toEqual([{ key: "attack", label: "Атака", delta: 3, text: "+3" }])
    expect(view.verdict).toBe("up")
  })

  it("names an empty sword slot in the singular", () => {
    const sword: Item = {
      ...boots(9, 4, 0),
      slot: "sword",
      name: "Клык вожака",
    }
    expect(itemCompareView(sword, emptyEquipped()).worn).toBeNull()
    expect(wornSlotLabel("sword", null)).toBe("Копьё не надето")
  })

  it("skips stats that match the worn piece", () => {
    const worn = boots(1, 3, 1)
    const drop = boots(2, 3, 1)
    expect(itemCompareLines(drop, worn)).toEqual([])
    expect(itemCompareLines(drop, ZERO_STATS).some((line) => line.key === "attack")).toBe(true)
  })

  it("compares a ring against the weaker worn ring", () => {
    const weak: Item = {
      id: 1,
      slot: "ring",
      tier: 1,
      rarity: "grey",
      name: "Кольцо кости",
      attack: 0,
      hp: 2,
      armor: 0,
      attackSpeed: 0,
      critChance: 0.01,
      critDamage: 0,
    }
    const strong: Item = {
      ...weak,
      id: 2,
      name: "Перстень вожака",
      hp: 8,
      critChance: 0.03,
    }
    const drop: Item = {
      ...weak,
      id: 3,
      name: "Обойма клыка",
      hp: 5,
      critChance: 0.02,
    }
    const extra = { ...strong, id: 4, hp: 7, name: "Кольцо мха" }
    const extra2 = { ...strong, id: 5, hp: 6, name: "Обойма клыка" }
    const view = itemCompareView(drop, {
      ...emptyEquipped(),
      ring1: weak,
      ring2: strong,
      ring3: extra,
      ring4: extra2,
    })
    expect(view.slot).toBe("ring1")
    expect(view.lines.find((line) => line.key === "hp")).toEqual({
      key: "hp",
      label: "Здоровье",
      delta: 3,
      text: "+3",
    })
  })
})

describe("best loadout", () => {
  it("fills empty slots from the bag and keeps weaker leftovers", () => {
    const sword = { ...boots(1, 4, 0), slot: "sword" as const, name: "Клык вожака" }
    const weakBoots = boots(2, 0, 2)
    const strongBoots = boots(3, 2, 8)
    const next = bestLoadout(emptyEquipped(), [sword, weakBoots, strongBoots])
    expect(next.equipped.sword?.id).toBe(1)
    expect(next.equipped.boots?.id).toBe(3)
    expect(next.inventory.map((item) => item.id)).toEqual([2])
  })

  it("swaps a worn piece only when the bag item is clearly better", () => {
    const worn = boots(1, 2, 4)
    const worse = boots(2, 1, 1)
    const better = boots(3, 6, 10)
    const even = boots(4, 2, 4)
    const equipped = { ...emptyEquipped(), boots: worn }
    expect(bestLoadout(equipped, [worse, even]).equipped.boots?.id).toBe(1)
    expect(bestLoadout(equipped, [worse, even, better]).equipped.boots?.id).toBe(3)
    expect(bestLoadout(equipped, [worse, even, better]).inventory.map((item) => item.id)).toEqual([
      2, 4, 1,
    ])
  })

  it("replaces a worn ring with the strongest analog of that kind", () => {
    const weak: Item = {
      id: 1,
      slot: "ring",
      tier: 1,
      rarity: "grey",
      name: "Кольцо кости",
      attack: 0,
      hp: 2,
      armor: 0,
      attackSpeed: 0,
      critChance: 0,
      critDamage: 0,
    }
    const rings = [2, 4, 6, 8, 12].map((hp, index) => ({
      ...weak,
      id: index + 2,
      hp,
      name: `Кольцо ${hp}`,
    }))
    const equipped = { ...emptyEquipped(), ring1: weak }
    const next = bestLoadout(equipped, rings)
    expect(next.equipped.ring1?.id).toBe(6)
    expect([next.equipped.ring2, next.equipped.ring3, next.equipped.ring4]).toEqual([null, null, null])
    expect(bagHasUpgrade(equipped, rings)).toBe(true)
    expect(bagHasUpgrade(next.equipped, next.inventory)).toBe(false)
  })

  it("fills both amulet slots from the bag", () => {
    const weak: Item = {
      id: 1,
      slot: "amulet",
      tier: 1,
      rarity: "grey",
      name: "Клык на шнуре",
      attack: 0,
      hp: 2,
      armor: 0,
      attackSpeed: 0,
      critChance: 0,
      critDamage: 0,
    }
    const strong = { ...weak, id: 2, hp: 9, name: "Амулет кургана" }
    const next = bestLoadout(emptyEquipped(), [weak, strong])
    expect(next.equipped.amulet1).toBeNull()
    expect(next.equipped.amulet2).toBeNull()
    expect(bagHasUpgrade(emptyEquipped(), [weak, strong])).toBe(false)
  })
})

describe("ring kinds", () => {
  it("rolls fortune rings for gold, drops and dust, not combat", () => {
    const ring = meanItem(1, "ring", 1, "grey", "fortune")
    expect(ring.ringKind).toBe("fortune")
    expect(ring.goldFind).toBeCloseTo(RING_BASE.fortune.goldFind ?? 0, 2)
    expect(ring.dropFind).toBeCloseTo(RING_BASE.fortune.dropFind ?? 0, 2)
    expect(ring.dustFind).toBeCloseTo(RING_BASE.fortune.dustFind ?? 0, 2)
    expect(ring.attack).toBe(0)
    expect(ring.hp).toBe(0)
  })

  it("rolls fury rings for attack and swing speed", () => {
    const ring = meanItem(1, "ring", 1, "grey", "fury")
    expect(ring.ringKind).toBe("fury")
    expect(ring.attack).toBeGreaterThan(0)
    expect(ring.attackSpeed).toBeGreaterThan(0)
    expect(ring.hp).toBe(0)
  })

  it("does not swap other ring kinds in on equip-best", () => {
    const wards = [1, 2, 3, 4].map((id) => meanItem(id, "ring", 1, "grey", "ward"))
    const fury = meanItem(5, "ring", 4, "grey", "fury")
    const fortune = meanItem(6, "ring", 4, "grey", "fortune")
    const equipped = {
      ...emptyEquipped(),
      ring1: wards[0],
      ring2: wards[1],
      ring3: wards[2],
      ring4: wards[3],
    }
    const next = bestLoadout(equipped, [fury, fortune])
    const kinds = [next.equipped.ring1, next.equipped.ring2, next.equipped.ring3, next.equipped.ring4].map(
      (item) => item?.ringKind,
    )
    expect(kinds.filter((kind) => kind === "ward")).toHaveLength(4)
    expect(bagHasUpgrade(equipped, [fury, fortune])).toBe(false)
    expect(compareVerdict(compareToEquipped(fury, equipped).score)).toBe("even")
  })

  it("puts a bag ring into the clicked slot, not the weakest one", () => {
    const wards = [1, 2, 3, 4].map((id) => ({
      ...meanItem(id, "ring", 1, "grey", "ward"),
      hp: id,
    }))
    const fury = meanItem(5, "ring", 1, "grey", "fury")
    const equipped = {
      ...emptyEquipped(),
      ring1: wards[0],
      ring2: wards[1],
      ring3: wards[2],
      ring4: wards[3],
    }
    expect(targetSlot(fury, equipped)).toBe("ring1")
    expect(targetSlot(fury, equipped, "ring3")).toBe("ring3")
  })

  it("groups bag slots into armor, jewelry, and weapon", () => {
    expect(bagGroupOf("armor")).toBe("armor")
    expect(bagGroupOf("ring")).toBe("jewelry")
    expect(bagGroupOf("amulet")).toBe("jewelry")
    expect(bagGroupOf("sword")).toBe("weapon")
  })

  it("compares amulets only to the same kind", () => {
    const fortune = meanItem(1, "amulet", 1, "grey", "fortune")
    const ward = meanItem(2, "amulet", 1, "grey", "ward")
    const fury = meanItem(3, "amulet", 3, "grey", "fury")
    const betterWard = { ...meanItem(4, "amulet", 3, "grey", "ward"), hp: 8 }
    const equipped = { ...emptyEquipped(), amulet1: fortune, amulet2: ward }
    expect(compareVerdict(compareToEquipped(fury, equipped).score)).toBe("even")
    expect(bagHasUpgrade(equipped, [fury])).toBe(false)
    expect(compareVerdict(compareToEquipped(betterWard, equipped).score)).toBe("up")
    expect(bagHasUpgrade(equipped, [betterWard])).toBe(true)
    const next = bestLoadout(equipped, [fury, betterWard])
    expect([next.equipped.amulet1?.ringKind, next.equipped.amulet2?.ringKind].sort()).toEqual([
      "fortune",
      "ward",
    ])
    expect(next.equipped.amulet1?.id === 4 || next.equipped.amulet2?.id === 4).toBe(true)
    expect(next.inventory.some((item) => item.id === 3)).toBe(true)
  })

  it("puts a bag amulet into the clicked slot", () => {
    const wards = [1, 2].map((id) => ({
      ...meanItem(id, "amulet", 1, "grey", "ward"),
      hp: id,
    }))
    const fury = meanItem(3, "amulet", 1, "grey", "fury")
    const equipped = { ...emptyEquipped(), amulet1: wards[0], amulet2: wards[1] }
    expect(targetSlot(fury, equipped)).toBe("amulet1")
    expect(targetSlot(fury, equipped, "amulet2")).toBe("amulet2")
  })

  it("rolls fortune amulets like fortune rings", () => {
    const amulet = meanItem(1, "amulet", 1, "grey", "fortune")
    expect(amulet.ringKind).toBe("fortune")
    expect(amulet.goldFind).toBeCloseTo(RING_BASE.fortune.goldFind ?? 0, 2)
    expect(amulet.attack).toBe(0)
  })

  it("rolls ward rings for health and regen", () => {
    const ring = meanItem(1, "ring", 1, "grey", "ward")
    expect(ring.ringKind).toBe("ward")
    expect(ring.hp).toBeGreaterThanOrEqual(1)
    expect(ring.healthRegen).toBeGreaterThan(0)
    expect(ring.attack).toBe(0)
  })
})

describe("slot enchants", () => {
  it("adds 5% of the worn item per rank", () => {
    const boots = meanItem(1, "boots", 1)
    const plusOne = applySlotEnchant(boots, 1)
    expect(plusOne.hp).toBe(Math.round(boots.hp * 1.05))
    expect(plusOne.attackSpeed).toBeCloseTo(boots.attackSpeed * 1.05, 8)
    const plusTwo = applySlotEnchant(boots, 2)
    expect(plusTwo.attackSpeed).toBeCloseTo(boots.attackSpeed * 1.1, 8)
  })

  it("only boosts the enchanted slot in gear totals", () => {
    const boots = meanItem(1, "boots", 1)
    const helmet = meanItem(2, "helmet", 1)
    const equipped = { ...emptyEquipped(), boots, helmet }
    const plain = gearTotals(equipped)
    const boosted = gearTotals(equipped, { ...emptySlotEnchants(), boots: 1 })
    expect(boosted.attackSpeed).toBeGreaterThan(plain.attackSpeed)
  })
})
