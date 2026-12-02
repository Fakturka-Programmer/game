import { describe, expect, it } from "vitest"
import { enemyMaxHp, goldReward, isBoss, upgradeCost } from "./balance.ts"
import { ru } from "./content.ts"
import { freshState, reduce } from "./reducer.ts"

const calm = () => 0.99
const alwaysCrit = () => 0

describe("fight", () => {
  it("does not swing on its own", () => {
    const state = freshState()
    expect(state.kills).toBe(0)
    expect(state.enemyHp).toBe(enemyMaxHp(1))
  })

  it("pays for the first strength upgrade with the first kill", () => {
    let state = freshState()
    let now = 0
    for (let i = 0; i < 20 && state.kills === 0; i++) {
      now += 200
      state = reduce(state, { type: "tap", now }, calm)
    }
    expect(state.kills).toBe(1)
    expect(state.stage).toBe(2)
    expect(state.gold).toBeGreaterThanOrEqual(upgradeCost("attack", 0))
    const bought = reduce(state, { type: "buy", id: "attack" }, calm)
    expect(bought.levels.attack).toBe(1)
    expect(bought.gold).toBe(state.gold - upgradeCost("attack", 0))
  })

  it("refuses an upgrade the berserker cannot afford", () => {
    const state = freshState()
    expect(reduce(state, { type: "buy", id: "attack" }, calm)).toBe(state)
  })

  it("rolls a crit when the swing connects", () => {
    const hit = reduce(freshState(), { type: "tap", now: 1_000 }, alwaysCrit)
    expect(hit.floats[0]?.crit).toBe(true)
    expect(hit.floats[0]?.amount).toBe(9)
  })

  it("ignores a second tap inside the cooldown", () => {
    const once = reduce(freshState(), { type: "tap", now: 1_000 }, calm)
    expect(reduce(once, { type: "tap", now: 1_100 }, calm)).toBe(once)
  })

  it("holds the stage instead of walking forward", () => {
    let state = reduce(freshState(), { type: "toggle-hold" }, calm)
    let now = 0
    for (let i = 0; i < 20 && state.kills === 0; i++) {
      now += 200
      state = reduce(state, { type: "tap", now }, calm)
    }
    expect(state.holdStage).toBe(true)
    expect(state.stage).toBe(1)
    expect(state.kills).toBe(1)
    expect(state.gold).toBe(goldReward(1))
  })

  it("steps back one stage and stops at the first", () => {
    const start = { ...freshState(), stage: 2, enemyHp: 3 }
    const back = reduce(start, { type: "retreat" }, calm)
    expect(back.stage).toBe(1)
    expect(back.enemyHp).toBe(enemyMaxHp(1))
    expect(reduce(back, { type: "retreat" }, calm)).toBe(back)
  })
})

describe("stages", () => {
  it("makes every tenth stage a heavier, richer boss", () => {
    expect(isBoss(10)).toBe(true)
    expect(isBoss(9)).toBe(false)
    expect(enemyMaxHp(10)).toBeGreaterThan(enemyMaxHp(9) * 3)
    expect(goldReward(10)).toBeGreaterThan(goldReward(9) * 4)
  })
})

describe("russian plurals", () => {
  it("picks the right form", () => {
    expect(ru(1, "врага", "врага", "врагов")).toBe("врага")
    expect(ru(2, "врага", "врага", "врагов")).toBe("врага")
    expect(ru(5, "врага", "врага", "врагов")).toBe("врагов")
    expect(ru(11, "врага", "врага", "врагов")).toBe("врагов")
    expect(ru(21, "врага", "врага", "врагов")).toBe("врага")
  })
})
