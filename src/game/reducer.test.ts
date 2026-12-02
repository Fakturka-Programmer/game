import { describe, expect, it } from "vitest"
import { enemyMaxHp, goldReward, isBoss, OFFLINE_CAP_MS, upgradeCost } from "./balance.ts"
import { ru } from "./content.ts"
import { applyOffline, freshState, reduce } from "./reducer.ts"

const calm = () => 0.99
const alwaysCrit = () => 0

describe("fight", () => {
  it("does nothing until the next swing is due", () => {
    const state = freshState(1_000)
    expect(reduce(state, { type: "tick", now: 1_200 }, calm)).toBe(state)
  })

  it("pays for the first strength upgrade with the first kill", () => {
    let state = freshState(0)
    let now = 0
    for (let i = 0; i < 10 && state.kills === 0; i++) {
      now += 1_000
      state = reduce(state, { type: "tick", now }, calm)
    }
    expect(state.kills).toBe(1)
    expect(state.stage).toBe(2)
    expect(state.gold).toBeGreaterThanOrEqual(upgradeCost("attack", 0))
    const bought = reduce(state, { type: "buy", id: "attack" }, calm)
    expect(bought.levels.attack).toBe(1)
    expect(bought.gold).toBe(state.gold - upgradeCost("attack", 0))
  })

  it("refuses an upgrade the berserker cannot afford", () => {
    const state = freshState(0)
    expect(reduce(state, { type: "buy", id: "attack" }, calm)).toBe(state)
  })

  it("rolls a crit when the swing connects", () => {
    const hit = reduce(freshState(0), { type: "tap", now: 1_000 }, alwaysCrit)
    expect(hit.floats[0]?.crit).toBe(true)
    expect(hit.floats[0]?.amount).toBe(9)
  })

  it("ignores a second tap inside the cooldown", () => {
    const once = reduce(freshState(1_000), { type: "tap", now: 1_000 }, calm)
    expect(reduce(once, { type: "tap", now: 1_100 }, calm)).toBe(once)
  })

  it("enters berserk on the eighth hit", () => {
    let state = freshState(0)
    let now = 1_000
    for (let i = 0; i < 8; i++) {
      state = reduce(state, { type: "tap", now }, calm)
      now += 200
    }
    expect(state.rage).toBe(0)
    expect(state.berserkUntil).toBeGreaterThan(now)
  })

  it("holds the stage instead of walking forward", () => {
    let state = reduce(freshState(0), { type: "toggle-hold" }, calm)
    let now = 0
    for (let i = 0; i < 10 && state.kills === 0; i++) {
      now += 1_000
      state = reduce(state, { type: "tick", now }, calm)
    }
    expect(state.holdStage).toBe(true)
    expect(state.stage).toBe(1)
    expect(state.kills).toBe(1)
    expect(state.gold).toBe(goldReward(1))
  })

  it("steps back one stage and stops at the first", () => {
    const start = { ...freshState(0), stage: 2, enemyHp: 3 }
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

describe("offline", () => {
  it("keeps fighting and reports the haul", () => {
    const next = applyOffline(freshState(0), 60 * 60 * 1000, 60 * 60 * 1000)
    expect(next.gold).toBeGreaterThan(0)
    expect(next.stage).toBeGreaterThan(1)
    expect(next.notice).toContain("золота")
  })

  it("farms the same stage while hold is on", () => {
    const next = applyOffline({ ...freshState(0), holdStage: true }, 60_000, 60_000)
    expect(next.stage).toBe(1)
    expect(next.kills).toBeGreaterThan(1)
  })

  it("caps a long absence at eight hours", () => {
    const start = freshState(0)
    const capped = applyOffline(start, OFFLINE_CAP_MS, 1)
    const longer = applyOffline(start, OFFLINE_CAP_MS * 10, 1)
    expect(longer.gold).toBe(capped.gold)
    expect(longer.stage).toBe(capped.stage)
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
