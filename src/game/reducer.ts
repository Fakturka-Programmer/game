import {
  attackDamage,
  critChance,
  critMultiplier,
  enemyMaxHp,
  goldReward,
  TAP_COOLDOWN,
  UPGRADE_CAPS,
  upgradeCost,
} from "./balance.ts"
import type { GameState, UpgradeId } from "./types.ts"

export type Action =
  | { type: "tap"; now: number }
  | { type: "buy"; id: UpgradeId }
  | { type: "retreat" }
  | { type: "toggle-hold" }
  | { type: "dismiss" }
  | { type: "reset" }

type Rng = () => number

export function freshState(): GameState {
  return {
    gold: 0,
    stage: 1,
    enemyHp: enemyMaxHp(1),
    levels: { attack: 0, critChance: 0, critDamage: 0 },
    lastHitAt: 0,
    holdStage: false,
    kills: 0,
    hitSerial: 0,
    floats: [],
    notice: null,
  }
}

export function reduce(state: GameState, action: Action, rng: Rng = Math.random): GameState {
  switch (action.type) {
    case "tap":
      if (action.now - state.lastHitAt < TAP_COOLDOWN) return state
      return strike(state, action.now, rng)
    case "buy":
      return buy(state, action.id)
    case "retreat":
      return retreat(state)
    case "toggle-hold":
      return { ...state, holdStage: !state.holdStage }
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
  return {
    ...state,
    gold: state.gold - cost,
    levels: { ...state.levels, [id]: level + 1 },
  }
}

function retreat(state: GameState): GameState {
  if (state.stage <= 1) return state
  const stage = state.stage - 1
  return {
    ...state,
    stage,
    enemyHp: enemyMaxHp(stage),
    floats: [],
  }
}

function strike(state: GameState, now: number, rng: Rng): GameState {
  const crit = rng() < critChance(state.levels.critChance)
  const raw =
    attackDamage(state.levels.attack) *
    (crit ? critMultiplier(state.levels.critDamage) : 1)
  const amount = Math.max(1, Math.round(raw))

  const struck: GameState = {
    ...state,
    enemyHp: state.enemyHp - amount,
    lastHitAt: now,
    hitSerial: state.hitSerial + 1,
    floats: [...state.floats, { id: state.hitSerial + 1, amount, crit }].slice(-5),
  }

  if (struck.enemyHp > 0) return struck

  const stage = state.holdStage ? state.stage : state.stage + 1
  return {
    ...struck,
    gold: state.gold + goldReward(state.stage),
    stage,
    enemyHp: enemyMaxHp(stage),
    kills: state.kills + 1,
  }
}
