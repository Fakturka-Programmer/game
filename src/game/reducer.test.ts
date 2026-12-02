import { describe, expect, it } from "vitest"
import {
  enemyDamage,
  enemyInterval,
  enemyMaxHp,
  goldReward,
  playerMaxHp,
  upgradeCost,
} from "./balance.ts"
import { ru } from "./content.ts"
import { freshState, reduce } from "./reducer.ts"
import { biomeOf, enemyOf, isBoss, waveOf } from "./world.ts"

const calm = () => 0.99
const alwaysCrit = () => 0

describe("fight", () => {
  it("does not swing on its own", () => {
    const state = freshState()
    expect(state.kills).toBe(0)
    expect(state.enemyHp).toBe(enemyMaxHp(1))
    expect(state.playerHp).toBe(playerMaxHp(0))
  })

  it("pays for the first strength upgrade with the first kill", () => {
    let state = freshState()
    let now = 0
    for (let i = 0; i < 20 && state.kills === 0; i++) {
      now += 200
      state = reduce(state, { type: "tap", now }, calm)
    }
    expect(state.kills).toBe(1)
    expect(state.floor).toBe(2)
    expect(state.gold).toBeGreaterThanOrEqual(upgradeCost("attack", 0))
    const bought = reduce(state, { type: "buy", id: "attack" }, calm)
    expect(bought.levels.attack).toBe(1)
    expect(bought.gold).toBe(state.gold - upgradeCost("attack", 0))
  })

  it("raises max health when health is bought", () => {
    const rich = { ...freshState(), gold: 1000 }
    const bought = reduce(rich, { type: "buy", id: "health" }, calm)
    expect(bought.levels.health).toBe(1)
    expect(bought.playerHp).toBe(playerMaxHp(1))
  })

  it("refuses an upgrade the berserker cannot afford", () => {
    const state = freshState()
    expect(reduce(state, { type: "buy", id: "attack" }, calm)).toBe(state)
  })

  it("rolls a crit when the swing connects", () => {
    const hit = reduce(freshState(), { type: "tap", now: 1_000 }, alwaysCrit)
    expect(hit.floats[0]?.crit).toBe(true)
    expect(hit.floats[0]?.onto).toBe("enemy")
    expect(hit.floats[0]?.amount).toBe(9)
  })

  it("ignores a second tap inside the cooldown", () => {
    const once = reduce(freshState(), { type: "tap", now: 1_000 }, calm)
    expect(reduce(once, { type: "tap", now: 1_100 }, calm)).toBe(once)
  })
})

describe("monster hits", () => {
  it("does not strike before the interval", () => {
    const armed = { ...freshState(), nextEnemyHitAt: 1_000 }
    expect(reduce(armed, { type: "enemy-hit", now: 999 }, calm)).toBe(armed)
  })

  it("hurts the player on the timer even without a tap", () => {
    const armed = { ...freshState(), nextEnemyHitAt: 1_000 }
    const hit = reduce(armed, { type: "enemy-hit", now: 1_000 }, calm)
    expect(hit.playerHp).toBe(playerMaxHp(0) - enemyDamage(1))
    expect(hit.floats.some((item) => item.onto === "player")).toBe(true)
    expect(hit.nextEnemyHitAt).toBe(1_000 + enemyInterval(1))
  })

  it("sends a dead player back one floor with full health", () => {
    const start = {
      ...freshState(),
      floor: 4,
      enemyHp: enemyMaxHp(4),
      playerHp: 3,
      nextEnemyHitAt: 1_000,
    }
    const dead = reduce(start, { type: "enemy-hit", now: 1_000 }, calm)
    expect(dead.floor).toBe(3)
    expect(dead.playerHp).toBe(playerMaxHp(0))
    expect(dead.enemyHp).toBe(enemyMaxHp(3))
    expect(dead.notice).toContain("этаж")
  })

  it("restarts floor 1 instead of going below it", () => {
    const start = { ...freshState(), playerHp: 1, nextEnemyHitAt: 50 }
    const dead = reduce(start, { type: "enemy-hit", now: 50 }, calm)
    expect(dead.floor).toBe(1)
    expect(dead.playerHp).toBe(playerMaxHp(0))
  })
})

describe("floors", () => {
  it("makes the tenth floor a forest boss and the twentieth a desert boss", () => {
    expect(isBoss(10)).toBe(true)
    expect(isBoss(9)).toBe(false)
    expect(waveOf(11)).toBe(1)
    expect(biomeOf(1)).toBe("forest")
    expect(biomeOf(10)).toBe("forest")
    expect(biomeOf(11)).toBe("desert")
    expect(enemyOf(1).kind).toBe("rat")
    expect(enemyOf(10).kind).toBe("forestBoss")
    expect(enemyOf(11).kind).toBe("scorpion")
    expect(enemyOf(20).kind).toBe("desertBoss")
    expect(enemyMaxHp(10)).toBeGreaterThan(enemyMaxHp(9) * 2)
    expect(goldReward(10)).toBeGreaterThan(goldReward(9) * 4)
    expect(enemyDamage(10)).toBeGreaterThan(enemyDamage(9))
    expect(enemyInterval(10)).toBeLessThan(enemyInterval(9))
    expect(enemyInterval(30)).toBeGreaterThanOrEqual(340)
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
