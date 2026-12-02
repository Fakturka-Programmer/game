import { describe, expect, it } from "vitest"
import { dropLuck, formatDropChance, pickRarity, rarityChances } from "./rarity.ts"
import type { Levels } from "./types.ts"

const naked: Levels = {
  attack: 0,
  health: 0,
  attackSpeed: 0,
  critChance: 0,
  critDamage: 0,
}

function sum(chances: Record<string, number>): number {
  return Object.values(chances).reduce((total, value) => total + value, 0)
}

describe("rarity ladder", () => {
  it("starts 1-1 at 90% grey and 10% green", () => {
    const farm = rarityChances(1, false)
    expect(farm.grey).toBeCloseTo(0.9, 8)
    expect(farm.green).toBeCloseTo(0.1, 8)
    expect(farm.blue).toBe(0)
    expect(farm.purple).toBe(0)
    expect(farm.yellow).toBe(0)
    expect(farm.red).toBe(0)
    expect(sum(farm)).toBeCloseTo(1, 8)
    expect(formatDropChance(farm.grey)).toBe("90%")
    expect(formatDropChance(farm.green)).toBe("10%")
  })

  it("opens 1-2 at 88% grey and 12% green", () => {
    const farm = rarityChances(2, false)
    expect(farm.grey).toBeCloseTo(0.88, 8)
    expect(farm.green).toBeCloseTo(0.12, 8)
    expect(farm.blue).toBe(0)
  })

  it("unlocks a tiny blue chance on 2-1 and keeps yellow and red locked", () => {
    const farm = rarityChances(11, false)
    expect(farm.blue).toBeCloseTo(0.005, 8)
    expect(formatDropChance(farm.blue)).toBe("0,5%")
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
    expect(pickRarity(11, false, 1, () => 0.01)).toBe("green")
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
    expect(luck).toBeGreaterThan(1.5)
    expect(rarityChances(41, false, luck).yellow).toBeGreaterThan(rarityChances(41, false, 1).yellow)
    expect(rarityChances(71, false, luck).red).toBeGreaterThan(rarityChances(71, false, 1).red)
    expect(rarityChances(11, false, luck).blue).toBe(rarityChances(11, false, 1).blue)
  })

  it("gives bosses a better shot at the unlocked colors", () => {
    const farm = rarityChances(11, false)
    const boss = rarityChances(11, true)
    expect(boss.blue).toBeGreaterThan(farm.blue)
    expect(boss.green).toBeGreaterThan(farm.green)
    expect(sum(boss)).toBeCloseTo(1, 8)
  })
})
