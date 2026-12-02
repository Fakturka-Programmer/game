import {
  attackDamage,
  critChance,
  critMultiplier,
  enemyDamage,
  enemyInterval,
  enemyMaxHp,
  goldReward,
  playerMaxHp,
  TAP_COOLDOWN,
  UPGRADE_CAPS,
  upgradeCost,
} from "./balance.ts"
import { isBoss } from "./world.ts"
import type { GameState, UpgradeId } from "./types.ts"

export type Action =
  | { type: "tap"; now: number }
  | { type: "enemy-hit"; now: number }
  | { type: "buy"; id: UpgradeId }
  | { type: "dismiss" }
  | { type: "reset" }

type Rng = () => number

export function freshState(): GameState {
  return {
    gold: 0,
    floor: 1,
    enemyHp: enemyMaxHp(1),
    playerHp: playerMaxHp(0),
    levels: { attack: 0, health: 0, critChance: 0, critDamage: 0 },
    lastHitAt: 0,
    nextEnemyHitAt: 0,
    kills: 0,
    hitSerial: 0,
    hurtSerial: 0,
    floats: [],
    notice: null,
  }
}

export function reduce(state: GameState, action: Action, rng: Rng = Math.random): GameState {
  switch (action.type) {
    case "tap":
      if (action.now - state.lastHitAt < TAP_COOLDOWN) return state
      return strike(state, action.now, rng)
    case "enemy-hit":
      return enemyStrike(state, action.now)
    case "buy":
      return buy(state, action.id)
    case "dismiss":
      if (state.notice === null) return state
      return { ...state, notice: null }
    case "reset":
      return freshState()
    default:
      return state
  }
}

function buy(state: GameState, id: UpgradeId): GameState {
  const level = state.levels[id]
  if (level >= UPGRADE_CAPS[id]) return state
  const cost = upgradeCost(id, level)
  if (state.gold < cost) return state
  const levels = { ...state.levels, [id]: level + 1 }
  let playerHp = state.playerHp
  if (id === "health") {
    const gained = playerMaxHp(level + 1) - playerMaxHp(level)
    playerHp = Math.min(playerMaxHp(level + 1), playerHp + gained)
  }
  return { ...state, gold: state.gold - cost, levels, playerHp }
}

function spawnFloor(state: GameState, floor: number, now: number, extra: Partial<GameState> = {}): GameState {
  const maxHp = playerMaxHp(state.levels.health)
  return {
    ...state,
    ...extra,
    floor,
    enemyHp: enemyMaxHp(floor),
    nextEnemyHitAt: now + enemyInterval(floor),
    floats: [],
    playerHp: extra.playerHp ?? Math.min(state.playerHp, maxHp),
  }
}

function knockBack(state: GameState, now: number): GameState {
  const floor = Math.max(1, state.floor - 1)
  const maxHp = playerMaxHp(state.levels.health)
  const same = floor === state.floor
  return spawnFloor(state, floor, now, {
    playerHp: maxHp,
    notice: same
      ? "Вас сбили. Этаж начинается заново."
      : `Вас сбили. Возврат на ${floor}-й этаж.`,
  })
}

function strike(state: GameState, now: number, rng: Rng): GameState {
  const crit = rng() < critChance(state.levels.critChance)
  const raw =
    attackDamage(state.levels.attack) *
    (crit ? critMultiplier(state.levels.critDamage) : 1)
  const amount = Math.max(1, Math.round(raw))
  const nextSerial = state.hitSerial + 1
  const struck: GameState = {
    ...state,
    enemyHp: state.enemyHp - amount,
    lastHitAt: now,
    hitSerial: nextSerial,
    floats: [...state.floats, { id: nextSerial, amount, crit, onto: "enemy" as const }].slice(-6),
  }
  if (struck.enemyHp > 0) return struck

  const killedBoss = isBoss(state.floor)
  const floor = state.floor + 1
  const healed = killedBoss ? playerMaxHp(state.levels.health) : struck.playerHp
  return spawnFloor(struck, floor, now, {
    gold: state.gold + goldReward(state.floor),
    kills: state.kills + 1,
    playerHp: healed,
    notice: killedBoss ? "Босс пал. Дальше — новая земля." : null,
  })
}

function enemyStrike(state: GameState, now: number): GameState {
  if (state.nextEnemyHitAt === 0) {
    return { ...state, nextEnemyHitAt: now + enemyInterval(state.floor) }
  }
  if (now < state.nextEnemyHitAt) return state
  const amount = enemyDamage(state.floor)
  const playerHp = state.playerHp - amount
  const nextSerial = state.hurtSerial + 1
  const hit: GameState = {
    ...state,
    playerHp,
    hurtSerial: nextSerial,
    nextEnemyHitAt: now + enemyInterval(state.floor),
    floats: [...state.floats, { id: nextSerial + 10_000, amount, crit: false, onto: "player" as const }].slice(-6),
  }
  if (playerHp > 0) return hit
  return knockBack(hit, now)
}
