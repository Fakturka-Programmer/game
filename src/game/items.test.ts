import { describe, expect, it } from "vitest"
import { itemCompareLines, itemCompareView, wornSlotLabel } from "./content.ts"
import {
  compareToEquipped,
  compareVerdict,
  emptyEquipped,
  ZERO_STATS,
} from "./items.ts"
import type { Item } from "./types.ts"

function boots(id: number, attack: number, hp: number): Item {
  return {
    id,
    slot: "boots",
    tier: 1,
    rarity: "common",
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
    expect(wornSlotLabel("sword", null)).toBe("Меч не надет")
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
      rarity: "common",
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
    const view = itemCompareView(drop, { ...emptyEquipped(), ring1: weak, ring2: strong })
    expect(view.slot).toBe("ring1")
    expect(view.lines.find((line) => line.key === "hp")).toEqual({
      key: "hp",
      label: "Здоровье",
      delta: 3,
      text: "+3",
    })
  })
})
