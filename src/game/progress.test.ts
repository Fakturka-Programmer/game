import { describe, expect, it } from "vitest"
import {
  applyXp,
  skillCost,
  skillPointsForLevel,
  totalSkillPurchases,
  xpFromKill,
  xpToNextLevel,
} from "./progress.ts"

describe("hero progress", () => {
  it("makes later skill buys cost more", () => {
    expect(skillCost(0)).toBe(1)
    expect(skillCost(2)).toBe(2)
    expect(skillCost(4)).toBe(3)
    expect(skillCost(4)).toBeGreaterThan(skillCost(0))
  })

  it("grants skill points equal to the reached level", () => {
    expect(skillPointsForLevel(2)).toBe(2)
    expect(skillPointsForLevel(5)).toBe(5)
    expect(skillPointsForLevel(10)).toBe(10)
  })

  it("levels up from farm xp and banks leftover", () => {
    const need = xpToNextLevel(1)
    const gained = applyXp({ heroLevel: 1, xp: 0, skillPoints: 0 }, need + 3)
    expect(gained.heroLevel).toBe(2)
    expect(gained.xp).toBe(3)
    expect(gained.skillPoints).toBe(skillPointsForLevel(2))
  })

  it("gives more xp for a boss than a farm kill", () => {
    expect(xpFromKill(1, true)).toBeGreaterThan(xpFromKill(1, false))
  })

  it("counts every purchased skill toward cost", () => {
    expect(
      totalSkillPurchases({
        attack: 2,
        health: 1,
        attackSpeed: 0,
        critChance: 1,
        critDamage: 0,
        healthRegen: 0,
      }),
    ).toBe(4)
  })
})
