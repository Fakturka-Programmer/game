import { describe, expect, it } from "vitest"
import { dropLuck, pickRarity, rarityChances } from "./rarity.ts"
import type { Levels } from "./types.ts"

const naked: Levels = {
  attack: 0,
  health: 0,
  attackSpeed: 0,
  critChance: 0,
  critDamage: 0,
  healthRegen: 0,
}

function sum(chances: Record<string, number>): number {
  return Object.values(chances).reduce((total, value) => total + value, 0)
}

describe("rarity ladder", () => {
  it("keeps 1-1 as a grey farm with uncommon greens and nothing rarer", () => {
    const farm = rarityChances(1, false)
    expect(farm.grey).toBeGreaterThan(0.85)
    expect(farm.green).toBeGreaterThan(0.04)
    expect(farm.green).toBeLessThan(0.12)
    expect(farm.blue).toBe(0)
    expect(farm.purple).toBe(0)
    expect(farm.yellow).toBe(0)
    expect(farm.red).toBe(0)
    expect(sum(farm)).toBeCloseTo(1, 8)
    expect(farm.grey + farm.green).toBeCloseTo(1, 8)
  })

  it("grows the green chase slowly across chapter 1, still without blue", () => {
    const early = rarityChances(1, false)
    const late = rarityChances(10, false)
    expect(late.green).toBeGreaterThan(early.green)
    expect(late.blue).toBe(0)
    expect(sum(late)).toBeCloseTo(1, 8)
  })

  it("unlocks a thin blue tail on 2-1, not a common color", () => {
    const farm = rarityChances(11, false)
    expect(farm.blue).toBeGreaterThan(0.004)
    expect(farm.blue).toBeLessThan(0.025)
    expect(farm.green).toBeGreaterThan(farm.blue * 4)
    expect(farm.purple).toBe(0)
    expect(farm.yellow).toBe(0)
    expect(farm.red).toBe(0)
    expect(sum(farm)).toBeCloseTo(1, 8)
  })

  it("never rolls blue or higher on 1-1", () => {
    expect(pickRarity(1, false, 1, () => 0)).toBe("green")
    expect(pickRarity(1, false, 1, () => 0.5)).toBe("grey")
    expect(pickRarity(1, true, 1, () => 0)).toBe("green")
  })

  it("rolls blue on 2-1 when the dice are that low", () => {
    expect(pickRarity(11, false, 1, () => 0)).toBe("blue")
    const mid = pickRarity(11, false, 1, () => 0.05)
    expect(mid === "green" || mid === "grey").toBe(true)
  })

  it("unlocks purple on 3-1 and yellow only from 5-1", () => {
    expect(rarityChances(21, false).purple).toBeGreaterThan(0)
    expect(rarityChances(40, false).yellow).toBe(0)
    expect(rarityChances(41, false).yellow).toBeGreaterThan(0)
    expect(rarityChances(41, false).red).toBe(0)
    expect(rarityChances(71, false).red).toBeGreaterThan(0)
  })

  it("lets berserk training raise yellow and red odds", () => {
    const trained: Levels = { ...naked, attack: 80, health: 80, attackSpeed: 40 }
    const luck = dropLuck(trained)
    expect(luck).toBeGreaterThan(1.4)
    expect(rarityChances(41, false, luck).yellow).toBeGreaterThan(rarityChances(41, false, 1).yellow)
    expect(rarityChances(71, false, luck).red).toBeGreaterThan(rarityChances(71, false, 1).red)
    expect(rarityChances(11, false, luck).grey).toBeLessThan(rarityChances(11, false, 1).grey)
  })

  it("gives bosses a better shot at the unlocked colors", () => {
    const farm = rarityChances(11, false)
    const boss = rarityChances(11, true)
    expect(boss.blue).toBeGreaterThan(farm.blue)
    expect(boss.green).toBeGreaterThan(farm.green)
    expect(sum(boss)).toBeCloseTo(1, 8)
  })
})
