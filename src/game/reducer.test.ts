import { describe, expect, it } from "vitest"
import {
  enemyDamage,
  enemyInterval,
  enemyMaxHp,
  goldReward,
  playerMaxHp,
  FARM_DROP_CHANCE,
  BOSS_FAIL_NOTICE_MS,
  BOSS_TIMER_MS,
} from "./balance.ts"
import { skillCost, totalSkillPurchases, xpToNextLevel } from "./progress.ts"
import { ru } from "./content.ts"
import { bossDustRange, emptyLootFilter } from "./dust.ts"
import { emptyEquipped, fullSet, meanItem } from "./items.ts"
import {
  BERSERKER_HIT_FRAME,
  berserkerFrame,
  berserkerNextHitAfterKill,
  berserkerPostKillDelayMs,
  deathDownStart,
  reviveReadyAt,
  YOU_DIED_MS,
} from "./berserker.ts"
import { ratDeathDoneAt, ratDeathMs } from "./rat.ts"
import { snakeDeathDoneAt } from "./snake.ts"
import { playerCombat } from "./stats.ts"
import { freshState, reduce } from "./reducer.ts"
import { biomeOf, describeEnemy, FOREST, poolOf, waveOf } from "./world.ts"

const calm = () => 0.99
const greedy = () => 0.01
const alwaysCrit = () => 0

function killCurrent(state: ReturnType<typeof freshState>, now = 0, rng = calm) {
  let next = state
  let t = now
  for (let i = 0; i < 800 && next.kills === state.kills; i++) {
    t += 50
    next = reduce(next, { type: "tick", now: t }, rng)
  }
  return { state: next, now: t }
}

/** One-shot the current pack so reducer tests can check flow, not DPS. */
function executeKill(state: ReturnType<typeof freshState>, now = 0, rng = calm) {
  return killCurrent(
    {
      ...state,
      enemyHp: 1,
      playerHp: Math.max(state.playerHp, 400),
      nextEnemyHitAt: now + 99_000,
      nextPlayerHitAt: Math.max(state.nextPlayerHitAt, now + 50),
    },
    now,
    rng,
  )
}

/** P(rng() < FARM_DROP_CHANCE) ≈ share; other rolls stay valid uniforms-ish. */
function rngForDropShare(share: number) {
  return () => (Math.random() < share ? 0.01 : 0.99)
}

function countFarmDrops(kills: number, rng: () => number) {
  let state = freshState(rng)
  let now = 0
  let drops = 0
  for (let i = 0; i < kills; i++) {
    const serial = state.itemSerial
    const killed = killCurrent(state, now, rng)
    expect(killed.state.kills).toBe(state.kills + 1)
    expect(killed.state.fightingBoss).toBe(false)
    if (killed.state.itemSerial > serial) drops += 1
    state = { ...killed.state, inventory: [], lootToasts: [] }
    now = killed.now
  }
  return drops
}

function farmUntilAfford(state: ReturnType<typeof freshState>, _id: "attack" | "health") {
  let next = state
  let now = 0
  for (let i = 0; i < 200 && next.skillPoints < skillCost(totalSkillPurchases(next.levels)); i++) {
    const killed = killCurrent(next, now)
    next = killed.state
    now = killed.now
  }
  return { state: next, now }
}

describe("farm", () => {
  it("stays on 1-1 after a trash kill", () => {
    const { state } = killCurrent(freshState())
    expect(state.kills).toBe(1)
    expect(state.floor).toBe(1)
    expect(state.fightingBoss).toBe(false)
    expect(state.gold).toBe(goldReward(1, false))
    expect(state.inventory).toEqual([])
    expect(state.dust).toBe(1)
  })

  it("pays for the first strength upgrade with skill points from levels", () => {
    const { state } = farmUntilAfford(freshState(), "attack")
    expect(state.heroLevel).toBeGreaterThan(1)
    expect(state.skillPoints).toBeGreaterThanOrEqual(1)
    const spent = state.skillPoints
    const bought = reduce(state, { type: "buy", id: "attack" }, calm)
    expect(bought.levels.attack).toBe(1)
    expect(bought.gold).toBe(state.gold)
    expect(bought.skillPoints).toBe(spent - skillCost(0))
    expect(playerCombat(bought).attack).toBeGreaterThan(playerCombat(state).attack)
  })

  it("keeps gold from the kill while spending skill points", () => {
    const start = { ...freshState(), skillPoints: 3, gold: 40 }
    const bought = reduce(start, { type: "buy", id: "health" }, calm)
    expect(bought.gold).toBe(40)
    expect(bought.skillPoints).toBe(2)
  })

  it("holds the rat corpse until the death clip ends", () => {
    const start = {
      ...freshState(),
      enemyKind: "rat" as const,
      enemyHp: 1,
      nextPlayerHitAt: 50,
      nextEnemyHitAt: 9_000,
    }
    const dying = reduce(start, { type: "tick", now: 50 }, calm)
    expect(dying.enemyKind).toBe("rat")
    expect(dying.enemyHp).toBe(0)
    expect(dying.enemyFatalAt).toBe(50)
    expect(dying.kills).toBe(0)
    const mid = reduce(dying, { type: "tick", now: ratDeathDoneAt(50) - 1 }, calm)
    expect(mid.kills).toBe(0)
    expect(mid.enemyKind).toBe("rat")
    expect(mid.enemyFatalAt).toBe(50)
    const afterClip = reduce(dying, { type: "tick", now: 50 + ratDeathMs() }, calm)
    expect(afterClip.kills).toBe(0)
    const spawned = reduce(dying, { type: "tick", now: ratDeathDoneAt(50) }, calm)
    expect(spawned.kills).toBe(1)
    expect(spawned.enemyFatalAt).toBe(0)
    expect(spawned.enemyKind).not.toBe("rat")
    expect(spawned.lastHitAt).toBe(50)
    const interval = playerCombat(spawned).interval
    const appear = ratDeathDoneAt(50)
    expect(spawned.nextPlayerHitAt).toBe(berserkerNextHitAfterKill(50, appear, interval))
    expect(spawned.nextPlayerHitAt).toBeGreaterThan(appear)
    expect(berserkerFrame(appear, spawned.lastHitAt, spawned.nextPlayerHitAt, interval)).toBe(0)
    expect(berserkerFrame(spawned.nextPlayerHitAt, spawned.lastHitAt, spawned.nextPlayerHitAt, interval)).toBe(
      BERSERKER_HIT_FRAME,
    )
    expect(spawned.enemyHp).toBe(enemyMaxHp(spawned.floor, false))
    const poked = reduce(spawned, { type: "tick", now: spawned.nextPlayerHitAt }, calm)
    expect(poked.enemyHp).toBeLessThan(spawned.enemyHp)
  })

  it("holds the snake corpse until the death clip ends", () => {
    const start = {
      ...freshState(),
      enemyKind: "snake" as const,
      enemyHp: 1,
      nextPlayerHitAt: 50,
      nextEnemyHitAt: 9_000,
    }
    const dying = reduce(start, { type: "tick", now: 50 }, calm)
    expect(dying.enemyFatalAt).toBe(50)
    expect(dying.kills).toBe(0)
    const mid = reduce(dying, { type: "tick", now: snakeDeathDoneAt(50) - 1 }, calm)
    expect(mid.kills).toBe(0)
    expect(mid.enemyKind).toBe("snake")
    const spawned = reduce(dying, { type: "tick", now: snakeDeathDoneAt(50) }, calm)
    expect(spawned.kills).toBe(1)
    expect(spawned.enemyFatalAt).toBe(0)
  })

  it("does not refill health after a farm kill", () => {
    const start = {
      ...freshState(),
      enemyKind: "wolf" as const,
      enemyHp: 1,
      playerHp: 80,
      nextPlayerHitAt: 50,
      nextEnemyHitAt: 9_000,
    }
    const spawned = reduce(start, { type: "tick", now: 50 }, calm)
    expect(spawned.kills).toBe(1)
    expect(spawned.playerHp).toBe(80)
  })

  it("still swaps a wolf on the killing blow", () => {
    const start = {
      ...freshState(),
      enemyKind: "wolf" as const,
      enemyHp: 1,
      nextPlayerHitAt: 50,
      nextEnemyHitAt: 9_000,
    }
    const spawned = reduce(start, { type: "tick", now: 50 }, calm)
    expect(spawned.kills).toBe(1)
    expect(spawned.enemyFatalAt).toBe(0)
    expect(spawned.enemyKind).not.toBe("wolf")
  })

  it("swaps the forest mob after a kill", () => {
    const start = { ...freshState(), enemyKind: "rat" as const }
    const { state } = killCurrent(start)
    expect(state.enemyKind).not.toBe("rat")
    expect(FOREST.some((entry) => entry.kind === state.enemyKind)).toBe(true)
  })

  it("waits for the swing to recover before the next farm poke", () => {
    const { state, now } = killCurrent(freshState())
    expect(state.nextPlayerHitAt).toBe(
      berserkerNextHitAfterKill(state.lastHitAt, now, playerCombat(state).interval),
    )
  })
})

describe("boss", () => {
  it("opens the stage boss from the farm", () => {
    const boss = reduce(freshState(), { type: "challenge-boss", now: 1_000 }, calm)
    expect(boss.fightingBoss).toBe(true)
    expect(boss.floor).toBe(1)
    expect(boss.enemyHp).toBe(enemyMaxHp(1, true))
    expect(describeEnemy(boss.enemyKind, true).boss).toBe(true)
    expect(boss.bossStartedAt).toBe(1_000)
    expect(boss.playerHp).toBe(playerCombat(boss).maxHp)
  })

  it("refills health when you walk onto the boss", () => {
    const farm = { ...freshState(), playerHp: 40 }
    const boss = reduce(farm, { type: "challenge-boss", now: 500 }, calm)
    expect(boss.playerHp).toBe(playerCombat(boss).maxHp)
  })

  it("kicks you back to the same farm if the boss timer burns out", () => {
    const start = reduce(freshState(), { type: "challenge-boss", now: 1_000 }, calm)
    const fail = reduce(start, { type: "tick", now: 1_000 + BOSS_TIMER_MS }, calm)
    expect(fail.fightingBoss).toBe(false)
    expect(fail.floor).toBe(1)
    expect(fail.notice).toMatch(/Не успел/)
    expect(fail.noticeUntil).toBe(1_000 + BOSS_TIMER_MS + BOSS_FAIL_NOTICE_MS)
    const gone = reduce(fail, { type: "tick", now: fail.noticeUntil }, calm)
    expect(gone.notice).toBeNull()
  })

  it("keeps the in-flight swing when you challenge the boss mid-cycle", () => {
    const farm = { ...freshState(), lastHitAt: 1_000, nextPlayerHitAt: 2_000 }
    const boss = reduce(farm, { type: "challenge-boss", now: 1_200 }, calm)
    expect(boss.nextPlayerHitAt).toBe(2_000)
  })

  it("picks a different forest beast for the boss", () => {
    const farm = { ...freshState(), enemyKind: "wolf" as const }
    const boss = reduce(farm, { type: "challenge-boss", now: 1_000 }, () => 0)
    expect(boss.enemyKind).not.toBe("wolf")
    expect(FOREST.some((entry) => entry.kind === boss.enemyKind)).toBe(true)
  })

  it("returns to 1-1 farm after a boss win without next", () => {
    const start = reduce(freshState(), { type: "challenge-boss", now: 10 }, calm)
    const { state } = executeKill(start, 10)
    expect(state.fightingBoss).toBe(false)
    expect(state.floor).toBe(2)
    expect(state.enemyHp).toBe(enemyMaxHp(2, false))
  })

  it("waits for the swing to recover after a boss kill too", () => {
    const start = reduce(freshState(), { type: "challenge-boss", now: 10 }, calm)
    const { state, now } = executeKill(start, 10)
    expect(state.nextPlayerHitAt).toBe(
      berserkerNextHitAfterKill(state.lastHitAt, now, playerCombat(state).interval),
    )
  })

  it("chains into the next boss when next is on", () => {
    let state = reduce(freshState(), { type: "challenge-boss", now: 10 }, calm)
    state = reduce(state, { type: "toggle-next" }, calm)
    expect(state.nextBoss).toBe(true)
    const killed = executeKill(state, 10)
    expect(killed.state.fightingBoss).toBe(true)
    expect(killed.state.floor).toBe(2)
    expect(killed.state.enemyHp).toBe(enemyMaxHp(2, true))
  })

  it("keeps chaining a second boss", () => {
    const strong = {
      ...freshState(),
      levels: { attack: 5, health: 4, attackSpeed: 4, critChance: 0, critDamage: 0, healthRegen: 0 },
      playerHp: playerMaxHp(4),
    }
    let state = reduce(strong, { type: "challenge-boss", now: 10 }, calm)
    state = reduce(state, { type: "toggle-next" }, calm)
    const first = executeKill(state, 10)
    const second = executeKill(first.state, first.now)
    expect(second.state.floor).toBe(3)
    expect(second.state.fightingBoss).toBe(true)
  })

  it("sends a lost boss fight back to farming the same stage after revive", () => {
    const start = {
      ...reduce(freshState(), { type: "challenge-boss", now: 10 }, calm),
      playerHp: 1,
      nextPlayerHitAt: 9_000,
      nextEnemyHitAt: 50,
    }
    const dead = reduce(start, { type: "tick", now: 50 }, calm)
    expect(dead.fightingBoss).toBe(true)
    expect(dead.playerHp).toBe(0)
    expect(dead.fatalAt).toBe(50)
    const revived = reduce(dead, { type: "tick", now: reviveReadyAt(50) }, calm)
    expect(revived.fightingBoss).toBe(false)
    expect(revived.floor).toBe(1)
    expect(revived.playerHp).toBe(playerMaxHp(0))
    expect(revived.fatalAt).toBe(0)
    expect(revived.lastHitAt).toBe(0)
    expect(revived.nextPlayerHitAt - reviveReadyAt(50)).toBe(
      berserkerPostKillDelayMs(playerCombat(revived).interval),
    )
    expect(revived.enemyHp).toBe(enemyMaxHp(1, false))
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
  it("deals flat attack damage on the swing", () => {
    const ready = { ...freshState(), nextPlayerHitAt: 1_000, nextEnemyHitAt: 9_000 }
    const hit = reduce(ready, { type: "tick", now: 1_000 }, alwaysCrit)
    expect(hit.floats[0]?.crit).toBe(false)
    expect(hit.floats[0]?.amount).toBe(playerCombat(hit).attack)
  })

  it("regens a share of max HP between hits from the berserker skill", () => {
    const start = {
      ...freshState(),
      levels: { ...freshState().levels, healthRegen: 10 },
      playerHp: 50,
      lastTickAt: 1_000,
      nextPlayerHitAt: 9_000,
      nextEnemyHitAt: 9_000,
    }
    const later = reduce(start, { type: "tick", now: 2_000 }, calm)
    expect(later.playerHp).toBeCloseTo(50 + playerCombat(start).regen, 5)
  })

  it("heals more per second when max HP is higher", () => {
    const low = {
      ...freshState(),
      levels: { ...freshState().levels, healthRegen: 10 },
      playerHp: 50,
      lastTickAt: 1_000,
      nextPlayerHitAt: 9_000,
      nextEnemyHitAt: 9_000,
    }
    const high = {
      ...low,
      levels: { ...low.levels, health: 10, healthRegen: 10 },
    }
    const lowLater = reduce(low, { type: "tick", now: 2_000 }, calm)
    const highLater = reduce(high, { type: "tick", now: 2_000 }, calm)
    expect(highLater.playerHp - 50).toBeGreaterThan(lowLater.playerHp - 50)
  })

  it("announces the new level and remaining skill points", () => {
    const need = xpToNextLevel(1)
    const start = {
      ...freshState(),
      enemyKind: "wolf" as const,
      xp: need - 1,
      enemyHp: 1,
      nextPlayerHitAt: 1_000,
      nextEnemyHitAt: 9_000,
    }
    const hit = reduce(start, { type: "tick", now: 1_000 }, calm)
    expect(hit.heroLevel).toBe(2)
    expect(hit.notice).toMatch(/Уровень 2/)
    expect(hit.notice).toMatch(new RegExp(`Очков навыка: ${hit.skillPoints}`))
  })

  it("hurts the player on the timer without a player swing", () => {
    const armed = { ...freshState(), nextPlayerHitAt: 9_000, nextEnemyHitAt: 1_000 }
    const hit = reduce(armed, { type: "tick", now: 1_000 }, calm)
    expect(hit.playerHp).toBe(playerMaxHp(0) - enemyDamage(1, false))
    expect(hit.nextEnemyHitAt).toBe(1_000 + enemyInterval(1, false))
  })

  it("keeps the farm pack wounded if trash knocks you down", () => {
    const start = {
      ...freshState(),
      playerHp: 1,
      enemyHp: 20,
      nextPlayerHitAt: 9_000,
      nextEnemyHitAt: 50,
    }
    const dead = reduce(start, { type: "tick", now: 50 }, calm)
    expect(dead.floor).toBe(1)
    expect(dead.fightingBoss).toBe(false)
    expect(dead.enemyHp).toBe(20)
    expect(dead.enemyKind).toBe(start.enemyKind)
    expect(dead.playerHp).toBe(0)
    expect(dead.fatalAt).toBe(50)
    const stillDown = reduce(dead, { type: "tick", now: 80 }, calm)
    expect(stillDown.playerHp).toBe(0)
    expect(stillDown.enemyHp).toBe(20)
    expect(stillDown.nextEnemyHitAt).toBe(dead.nextEnemyHitAt)
    const revived = reduce(dead, { type: "tick", now: reviveReadyAt(50) }, calm)
    expect(revived.playerHp).toBe(playerMaxHp(0))
    expect(revived.enemyHp).toBe(20)
    expect(revived.enemyKind).toBe(start.enemyKind)
    expect(revived.fatalAt).toBe(0)
    expect(revived.lastHitAt).toBe(0)
    expect(revived.nextPlayerHitAt - reviveReadyAt(50)).toBe(
      berserkerPostKillDelayMs(playerCombat(revived).interval),
    )
  })

  it("refills health during the you-died countdown", () => {
    const start = {
      ...freshState(),
      playerHp: 1,
      enemyHp: 20,
      nextPlayerHitAt: 9_000,
      nextEnemyHitAt: 50,
    }
    const dead = reduce(start, { type: "tick", now: 50 }, calm)
    const mid = reduce(dead, { type: "tick", now: deathDownStart(50) + YOU_DIED_MS / 2 }, calm)
    expect(mid.playerHp).toBeCloseTo(playerMaxHp(0) / 2, 5)
    const filled = reduce(dead, { type: "tick", now: deathDownStart(50) + YOU_DIED_MS }, calm)
    expect(filled.playerHp).toBe(playerMaxHp(0))
  })

  it("does not let the pack swing while you are down", () => {
    const start = {
      ...freshState(),
      playerHp: 1,
      enemyHp: 20,
      nextPlayerHitAt: 9_000,
      nextEnemyHitAt: 50,
    }
    const dead = reduce(start, { type: "tick", now: 50 }, calm)
    const later = reduce(dead, { type: "tick", now: 50 + 1_000 }, calm)
    expect(later.playerHp).toBe(0)
    expect(later.enemyHp).toBe(20)
    expect(later.kills).toBe(0)
  })
})

describe("floors", () => {
  it("keeps forest then desert every ten stages", () => {
    expect(waveOf(11)).toBe(1)
    expect(biomeOf(1)).toBe("forest")
    expect(biomeOf(10)).toBe("forest")
    expect(biomeOf(11)).toBe("desert")
    expect(poolOf(1).map((entry) => entry.kind)).toEqual(["rat", "wolf", "snake"])
    expect(poolOf(11).map((entry) => entry.kind)).toEqual(["scorpion", "worm", "lizard"])
    expect(enemyMaxHp(1, true)).toBeGreaterThan(enemyMaxHp(1, false) * 2)
    expect(goldReward(1, true)).toBeGreaterThan(goldReward(1, false) * 4)
    expect(enemyInterval(30, true)).toBe(1000)
    expect(enemyInterval(1, false)).toBe(1000)
  })
})

describe("farm drop chance", () => {
  it("at 90% drop share, 20 farm kills yield about 18 pieces", () => {
    const drops = countFarmDrops(20, rngForDropShare(0.9))
    expect(drops).toBeGreaterThanOrEqual(12)
    expect(drops).toBeLessThanOrEqual(20)
  })

  it("matches the farm roll over a few thousand kills", () => {
    const kills = 3000
    const drops = countFarmDrops(kills, Math.random)
    const expected = kills * FARM_DROP_CHANCE
    expect(drops).toBeGreaterThan(expected - 80)
    expect(drops).toBeLessThan(expected + 80)
  })
})

describe("russian plurals", () => {
  it("picks the right form", () => {
    expect(ru(1, "врага", "врага", "врагов")).toBe("врага")
    expect(ru(5, "врага", "врага", "врагов")).toBe("врагов")
    expect(ru(21, "врага", "врага", "врагов")).toBe("врага")
  })
})

describe("gear", () => {
  it("drops only the current floor's tier from farm kills", () => {
    const { state } = killCurrent(freshState(), 0, greedy)
    expect(state.inventory.length).toBeGreaterThan(0)
    expect(state.inventory.every((item) => item.tier === 1)).toBe(true)
    expect(state.unseenLoot).toBe(state.inventory.length)
  })

  it("clears loot toasts after they have played", () => {
    const { state, now } = killCurrent(freshState(), 0, greedy)
    expect(state.lootToasts.length).toBeGreaterThan(0)
    const later = reduce(
      { ...state, nextPlayerHitAt: now + 99_000, nextEnemyHitAt: now + 99_000 },
      { type: "tick", now: now + 4_000 },
      calm,
    )
    expect(later.lootToasts).toEqual([])
  })

  it("pays boss dust instead of gear, same range every kill", () => {
    const { min, max } = bossDustRange(1)
    const first = executeKill(reduce(freshState(), { type: "challenge-boss", now: 10 }, calm), 10, calm)
    const second = executeKill(reduce(freshState(), { type: "challenge-boss", now: 10 }, greedy), 10, greedy)
    expect(first.state.inventory).toEqual([])
    expect(second.state.inventory).toEqual([])
    expect(first.state.dust).toBeGreaterThanOrEqual(min)
    expect(first.state.dust).toBeLessThanOrEqual(max)
    expect(second.state.dust).toBeGreaterThanOrEqual(min)
    expect(second.state.dust).toBeLessThanOrEqual(max)
    expect(first.state.lootToasts[0]?.bossDust).toBe(first.state.dust)
    expect(first.state.lootToasts[0]?.item).toBeNull()
  })

  it("keeps 1-2 drops on the 1-2 tier", () => {
    const start = {
      ...freshState(),
      floor: 2,
      enemyHp: enemyMaxHp(2, false),
      equipped: emptyEquipped(),
    }
    const { state } = killCurrent(start, 0, greedy)
    expect(state.inventory[0]?.tier).toBe(2)
  })

  it("still drops loot from a slow 1-6 farm kill", () => {
    const start = {
      ...freshState(),
      floor: 6,
      enemyHp: enemyMaxHp(6, false),
      levels: { attack: 6, health: 6, attackSpeed: 6, critChance: 0, critDamage: 0, healthRegen: 0 },
      playerHp: playerMaxHp(6),
    }
    const { state } = killCurrent(start, 0, greedy)
    expect(state.kills).toBe(1)
    expect(state.inventory.length).toBeGreaterThan(0)
    expect(state.inventory[0]?.tier).toBe(6)
  })

  it("equips a bag sword into the sword slot and raises attack", () => {
    const dropped = killCurrent(freshState(), 0, greedy).state
    const sword = dropped.inventory.find((item) => item.slot === "sword")
    expect(sword).toBeTruthy()
    const worn = reduce(dropped, { type: "equip", id: sword!.id }, calm)
    expect(worn.equipped.sword?.id).toBe(sword!.id)
    expect(worn.inventory.some((item) => item.id === sword!.id)).toBe(false)
    expect(playerCombat(worn).attack).toBeGreaterThan(playerCombat(dropped).attack)
  })

  it("fills ring slots in order then swaps the weaker one", () => {
    let state = freshState()
    const rings = [1, 2, 3, 4, 5].map((id) => ({
      id,
      slot: "ring" as const,
      tier: 1,
      rarity: "grey" as const,
      name: `Кольцо ${id}`,
      attack: 0,
      hp: id * 2,
      armor: 0,
      attackSpeed: 0,
      critChance: 0,
      critDamage: 0,
    }))
    state = { ...state, itemSerial: 6, inventory: rings }
    for (const id of [1, 2, 3, 4]) state = reduce(state, { type: "equip", id }, calm)
    expect(state.equipped.ring1?.id).toBe(1)
    expect(state.equipped.ring2?.id).toBe(2)
    expect(state.equipped.ring3?.id).toBe(3)
    expect(state.equipped.ring4?.id).toBe(4)
    state = reduce(state, { type: "equip", id: 5 }, calm)
    expect(state.equipped.ring1?.id).toBe(5)
    expect(state.equipped.ring2?.id).toBe(2)
    expect(state.inventory.some((item) => item.id === 1)).toBe(true)
  })

  it("equips a bag ring into a chosen slot", () => {
    const ward = meanItem(1, "ring", 1, "grey", "ward")
    const fury = meanItem(2, "ring", 1, "grey", "fury")
    let state = freshState()
    state = {
      ...state,
      equipped: { ...emptyEquipped(), ring1: ward },
      inventory: [fury],
      itemSerial: 3,
    }
    state = reduce(state, { type: "equip", id: 2, slot: "ring1" }, calm)
    expect(state.equipped.ring1?.id).toBe(2)
    expect(state.equipped.ring1?.ringKind).toBe("fury")
    expect(state.inventory.map((item) => item.id)).toEqual([1])
  })

  it("returns an unequipped piece to the bag", () => {
    const dropped = killCurrent(freshState(), 0, greedy).state
    const item = dropped.inventory[0]
    const worn = reduce(dropped, { type: "equip", id: item.id }, calm)
    const off = reduce(
      worn,
      {
        type: "unequip",
        slot: worn.equipped.sword
          ? "sword"
          : item.slot === "ring"
            ? "ring1"
            : item.slot === "amulet"
              ? "amulet1"
              : item.slot,
      },
      calm,
    )
    expect(off.inventory.some((entry) => entry.id === item.id)).toBe(true)
  })

  it("equips every best bag piece in one action", () => {
    const sword = meanItem(1, "sword", 2, "blue")
    const armor = meanItem(2, "armor", 2, "green")
    const weakSword = meanItem(3, "sword", 1, "grey")
    let state = freshState()
    state = {
      ...state,
      equipped: { ...emptyEquipped(), sword: weakSword },
      inventory: [sword, armor],
      itemSerial: 4,
    }
    const worn = reduce(state, { type: "equip-best" }, calm)
    expect(worn.equipped.sword?.id).toBe(1)
    expect(worn.equipped.armor?.id).toBe(2)
    expect(worn.inventory.map((item) => item.id)).toEqual([3])
    expect(playerCombat(worn).attack).toBeGreaterThan(playerCombat(state).attack)
    expect(reduce(worn, { type: "equip-best" }, calm)).toBe(worn)
  })
})

describe("stage travel", () => {
  it("unlocks the next floor after the frontier boss and lets you walk back", () => {
    const start = reduce(freshState(), { type: "challenge-boss", now: 10 }, calm)
    const { state, now } = executeKill(start, 10)
    expect(state.floor).toBe(2)
    expect(state.clearedFloor).toBe(2)
    const back = reduce(state, { type: "travel", floor: 1, now: now + 1 }, calm)
    expect(back.floor).toBe(1)
    expect(back.clearedFloor).toBe(2)
    expect(back.fightingBoss).toBe(false)
    expect(back.enemyHp).toBe(enemyMaxHp(1, false))
  })

  it("refuses a floor you have not cleared", () => {
    const state = freshState()
    expect(reduce(state, { type: "travel", floor: 3, now: 20 }, calm).floor).toBe(1)
  })

  it("does not push the frontier when you beat an old-stage boss", () => {
    const farm = { ...freshState(), floor: 1, clearedFloor: 4 }
    const boss = reduce(farm, { type: "challenge-boss", now: 10 }, calm)
    const { state } = executeKill(boss, 10)
    expect(state.clearedFloor).toBe(4)
    expect(state.floor).toBe(1)
    expect(state.fightingBoss).toBe(false)
  })
})

describe("loot filter and dust", () => {
  it("auto-salvages a drop when that rarity is marked", () => {
    const filter = emptyLootFilter()
    filter.salvageRarities.grey = true
    filter.salvageRarities.green = true
    const equipped = fullSet(1, "red")
    for (const slot of Object.keys(equipped) as (keyof typeof equipped)[]) {
      const piece = equipped[slot]
      if (!piece) continue
      piece.attack = 999
      piece.hp = 999
      piece.armor = 99
      piece.attackSpeed = 1
      piece.critChance = 1
      piece.critDamage = 5
    }
    const start = { ...freshState(), lootFilter: filter, equipped }
    const { state } = killCurrent(start, 0, greedy)
    expect(state.kills).toBe(1)
    expect(state.inventory).toEqual([])
    expect(state.dust).toBeGreaterThan(0)
    expect(state.unseenLoot).toBe(0)
  })

  it("salvages the whole bag into dust", () => {
    const start = {
      ...freshState(),
      inventory: [meanItem(1, "sword", 1, "grey"), meanItem(2, "armor", 2, "grey")],
    }
    const next = reduce(start, { type: "salvage-all" }, calm)
    expect(next.inventory).toEqual([])
    expect(next.dust).toBe(15)
  })

  it("keeps locked bag items when salvaging the bag", () => {
    const sword = meanItem(1, "sword", 1, "grey")
    const armor = meanItem(2, "armor", 2, "grey")
    const start = { ...freshState(), inventory: [sword, armor] }
    const locked = reduce(start, { type: "toggle-lock", id: 1 }, calm)
    expect(locked.inventory[0]?.locked).toBe(true)
    const next = reduce(locked, { type: "salvage-all" }, calm)
    expect(next.inventory.map((item) => item.id)).toEqual([1])
    expect(next.dust).toBe(10)
    const skipOne = reduce(locked, { type: "salvage", id: 1 }, calm)
    expect(skipOne.inventory.map((item) => item.id)).toEqual([1, 2])
  })

  it("crafts a random grey 1-1 from 30 dust", () => {
    const start = { ...freshState(), dust: 30 }
    const next = reduce(start, { type: "craft", rarity: "grey", tier: 1, now: 50 }, greedy)
    expect(next.dust).toBe(0)
    expect(next.inventory).toHaveLength(1)
    expect(next.inventory[0]?.rarity).toBe("grey")
    expect(next.inventory[0]?.tier).toBe(1)
  })

  it("refuses a blue craft on 1-1", () => {
    const start = { ...freshState(), dust: 100_000 }
    const next = reduce(start, { type: "craft", rarity: "blue", tier: 1, now: 50 }, greedy)
    expect(next.inventory).toEqual([])
    expect(next.dust).toBe(100_000)
    expect(next.notice).toContain("редкость")
  })
})

describe("slot enchants", () => {
  it("spends 1000 gold for +1 on a worn slot and keeps the rank after unequip", () => {
    const boots = meanItem(1, "boots", 1)
    let state = {
      ...freshState(),
      gold: 2500,
      equipped: { ...emptyEquipped(), boots },
    }
    const plus = reduce(state, { type: "enchant-slot", slot: "boots" }, calm)
    expect(plus.slotEnchants.boots).toBe(1)
    expect(plus.gold).toBe(1500)
    expect(playerCombat(plus).haste).toBeGreaterThan(playerCombat(state).haste)
    const off = reduce(plus, { type: "unequip", slot: "boots" }, calm)
    expect(off.slotEnchants.boots).toBe(1)
    expect(off.equipped.boots).toBeNull()
    const again = reduce(plus, { type: "enchant-slot", slot: "boots" }, calm)
    expect(again.slotEnchants.boots).toBe(2)
    expect(again.gold).toBe(0)
  })

  it("does not enchant an empty slot or a slot you cannot afford", () => {
    const boots = meanItem(1, "boots", 1)
    const empty = reduce({ ...freshState(), gold: 5000 }, { type: "enchant-slot", slot: "boots" }, calm)
    expect(empty.slotEnchants.boots).toBe(0)
    expect(empty.gold).toBe(5000)
    const poor = reduce(
      { ...freshState(), gold: 999, equipped: { ...emptyEquipped(), boots } },
      { type: "enchant-slot", slot: "boots" },
      calm,
    )
    expect(poor.slotEnchants.boots).toBe(0)
    expect(poor.gold).toBe(999)
  })
})


