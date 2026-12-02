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
import { biomeOf, describeEnemy, FOREST, poolOf, waveOf } from "./world.ts"

const calm = () => 0.99
const alwaysCrit = () => 0

function killCurrent(state: ReturnType<typeof freshState>, now = 0) {
  let next = state
  let t = now
  for (let i = 0; i < 80 && next.kills === state.kills; i++) {
    t += 200
    next = reduce(next, { type: "tap", now: t }, calm)
  }
  return { state: next, now: t }
}

describe("farm", () => {
  it("stays on 1-1 after a trash kill", () => {
    const { state } = killCurrent(freshState())
    expect(state.kills).toBe(1)
    expect(state.floor).toBe(1)
    expect(state.fightingBoss).toBe(false)
    expect(state.gold).toBe(goldReward(1, false))
  })

  it("pays for the first strength upgrade with farmed gold", () => {
    const { state } = killCurrent(freshState())
    expect(state.gold).toBeGreaterThanOrEqual(upgradeCost("attack", 0))
    const bought = reduce(state, { type: "buy", id: "attack" }, calm)
    expect(bought.levels.attack).toBe(1)
  })

  it("swaps the forest mob after a kill", () => {
    const start = { ...freshState(), enemyKind: "rat" as const }
    const { state } = killCurrent(start)
    expect(state.enemyKind).not.toBe("rat")
    expect(FOREST.some((entry) => entry.kind === state.enemyKind)).toBe(true)
  })
})

describe("boss", () => {
  it("opens the stage boss from the farm", () => {
    const boss = reduce(freshState(), { type: "challenge-boss", now: 1_000 }, calm)
    expect(boss.fightingBoss).toBe(true)
    expect(boss.floor).toBe(1)
    expect(boss.enemyHp).toBe(enemyMaxHp(1, true))
    expect(describeEnemy(boss.enemyKind, true).boss).toBe(true)
  })

  it("picks a different forest beast for the boss", () => {
    const farm = { ...freshState(), enemyKind: "wolf" as const }
    const boss = reduce(farm, { type: "challenge-boss", now: 1_000 }, () => 0)
    expect(boss.enemyKind).not.toBe("wolf")
    expect(FOREST.some((entry) => entry.kind === boss.enemyKind)).toBe(true)
  })

  it("returns to 1-1 farm after a boss win without next", () => {
    const start = reduce(freshState(), { type: "challenge-boss", now: 10 }, calm)
    const { state } = killCurrent(start, 10)
    expect(state.fightingBoss).toBe(false)
    expect(state.floor).toBe(2)
    expect(state.enemyHp).toBe(enemyMaxHp(2, false))
  })

  it("chains into the next boss when next is on", () => {
    let state = reduce(freshState(), { type: "challenge-boss", now: 10 }, calm)
    state = reduce(state, { type: "toggle-next" }, calm)
    expect(state.nextBoss).toBe(true)
    const killed = killCurrent(state, 10)
    expect(killed.state.fightingBoss).toBe(true)
    expect(killed.state.floor).toBe(2)
    expect(killed.state.enemyHp).toBe(enemyMaxHp(2, true))
  })

  it("keeps chaining a second boss", () => {
    let state = reduce(freshState(), { type: "challenge-boss", now: 10 }, calm)
    state = reduce(state, { type: "toggle-next" }, calm)
    const first = killCurrent(state, 10)
    const second = killCurrent(first.state, first.now)
    expect(second.state.floor).toBe(3)
    expect(second.state.fightingBoss).toBe(true)
  })

  it("sends a lost boss fight back to farming the same stage", () => {
    const start = {
      ...reduce(freshState(), { type: "challenge-boss", now: 10 }, calm),
      playerHp: 1,
      nextEnemyHitAt: 50,
    }
    const dead = reduce(start, { type: "enemy-hit", now: 50 }, calm)
    expect(dead.fightingBoss).toBe(false)
    expect(dead.floor).toBe(1)
    expect(dead.playerHp).toBe(playerMaxHp(0))
    expect(dead.notice).toContain("фарм")
  })

  it("lets you leave a boss without dying", () => {
    const boss = reduce(freshState(), { type: "challenge-boss", now: 10 }, calm)
    const back = reduce(boss, { type: "retreat-boss", now: 20 }, calm)
    expect(back.fightingBoss).toBe(false)
    expect(back.floor).toBe(1)
    expect(back.enemyHp).toBe(enemyMaxHp(1, false))
  })

  it("does not toggle next while farming", () => {
    const state = freshState()
    expect(reduce(state, { type: "toggle-next" }, calm)).toBe(state)
  })
})

describe("fight", () => {
  it("rolls a crit when the swing connects", () => {
    const hit = reduce(freshState(), { type: "tap", now: 1_000 }, alwaysCrit)
    expect(hit.floats[0]?.crit).toBe(true)
    expect(hit.floats[0]?.amount).toBe(9)
  })

  it("hurts the player on the timer even without a tap", () => {
    const armed = { ...freshState(), nextEnemyHitAt: 1_000 }
    const hit = reduce(armed, { type: "enemy-hit", now: 1_000 }, calm)
    expect(hit.playerHp).toBe(playerMaxHp(0) - enemyDamage(1, false))
    expect(hit.nextEnemyHitAt).toBe(1_000 + enemyInterval(1, false))
  })

  it("restarts the same farm stage if trash kills you", () => {
    const start = { ...freshState(), playerHp: 1, nextEnemyHitAt: 50 }
    const dead = reduce(start, { type: "enemy-hit", now: 50 }, calm)
    expect(dead.floor).toBe(1)
    expect(dead.fightingBoss).toBe(false)
  })
})

describe("floors", () => {
  it("keeps forest then desert every ten stages", () => {
    expect(waveOf(11)).toBe(1)
    expect(biomeOf(1)).toBe("forest")
    expect(biomeOf(10)).toBe("forest")
    expect(biomeOf(11)).toBe("desert")
    expect(poolOf(1).map((entry) => entry.kind)).toEqual(["rat", "wolf", "bear"])
    expect(poolOf(11).map((entry) => entry.kind)).toEqual(["scorpion", "worm", "lizard"])
    expect(enemyMaxHp(1, true)).toBeGreaterThan(enemyMaxHp(1, false) * 2)
    expect(goldReward(1, true)).toBeGreaterThan(goldReward(1, false) * 4)
    expect(enemyInterval(30, true)).toBeGreaterThanOrEqual(340)
  })
})

describe("russian plurals", () => {
  it("picks the right form", () => {
    expect(ru(1, "врага", "врага", "врагов")).toBe("врага")
    expect(ru(5, "врага", "врага", "врагов")).toBe("врагов")
    expect(ru(21, "врага", "врага", "врагов")).toBe("врага")
  })
})
