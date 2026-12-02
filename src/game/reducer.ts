import {
  averageDamage,
  BASE_INTERVAL,
  BERSERK_DAMAGE,
  BERSERK_INTERVAL,
  BERSERK_MS,
  attackDamage,
  critChance,
  critMultiplier,
  enemyMaxHp,
  goldReward,
  OFFLINE_CAP_MS,
  RAGE_MAX,
  TAP_COOLDOWN,
  UPGRADE_CAPS,
  upgradeCost,
} from "./balance.ts"
import { offlineNotice } from "./content.ts"
import type { GameState, UpgradeId } from "./types.ts"

export type Action =
  | { type: "tick"; now: number }
  | { type: "tap"; now: number }
  | { type: "buy"; id: UpgradeId }
  | { type: "retreat" }
  | { type: "toggle-hold" }
  | { type: "dismiss" }
  | { type: "reset"; now: number }
  | { type: "offline"; elapsedMs: number; now: number }

type Rng = () => number

export function freshState(now: number): GameState {
  return {
    gold: 0,
    stage: 1,
    enemyHp: enemyMaxHp(1),
    levels: { attack: 0, critChance: 0, critDamage: 0 },
    rage: 0,
    berserkUntil: 0,
    nextAttackAt: now + 400,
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
    case "tick": {
      const cooled =
        state.berserkUntil > 0 && action.now >= state.berserkUntil
          ? { ...state, berserkUntil: 0 }
          : state
      if (action.now < cooled.nextAttackAt) return cooled
      return strike(cooled, action.now, rng)
    }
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
      return freshState(action.now)
    case "offline":
      return applyOffline(state, action.elapsedMs, action.now)
    default:
      return state
  }
}

export function applyOffline(state: GameState, elapsedMs: number, now: number): GameState {
  const ms = Math.min(Math.max(0, elapsedMs), OFFLINE_CAP_MS)
  const attacks = Math.floor(ms / BASE_INTERVAL)
  if (attacks <= 0) return state

  let pool = attacks * averageDamage(state.levels)
  let gold = state.gold
  let stage = state.stage
  let hp = state.enemyHp
  let kills = 0

  for (let i = 0; i < 100_000 && pool > 0; i++) {
    if (hp <= 0) hp = enemyMaxHp(stage)
    if (pool < hp) {
      hp -= pool
      pool = 0
      break
    }
    pool -= hp
    gold += goldReward(stage)
    kills += 1
    if (!state.holdStage) stage += 1
    hp = enemyMaxHp(stage)
  }

  const gained = gold - state.gold
  return {
    ...state,
    gold,
    stage,
    enemyHp: Math.max(1, Math.round(hp)),
    kills: state.kills + kills,
    rage: 0,
    berserkUntil: 0,
    nextAttackAt: now + BASE_INTERVAL,
    lastHitAt: now,
    floats: [],
    notice: offlineNotice(kills, gained, state.stage, stage),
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
    rage: 0,
    floats: [],
  }
}

function strike(state: GameState, now: number, rng: Rng): GameState {
  const berserk = now < state.berserkUntil
  const crit = rng() < critChance(state.levels.critChance)
  const raw =
    attackDamage(state.levels.attack) *
    (berserk ? BERSERK_DAMAGE : 1) *
    (crit ? critMultiplier(state.levels.critDamage) : 1)
  const amount = Math.max(1, Math.round(raw))
  const interval = berserk ? BERSERK_INTERVAL : BASE_INTERVAL

  let rage = state.rage + 1
  let berserkUntil = state.berserkUntil
  if (!berserk && rage >= RAGE_MAX) {
    rage = 0
    berserkUntil = now + BERSERK_MS
  }

  const struck: GameState = {
    ...state,
    enemyHp: state.enemyHp - amount,
    rage,
    berserkUntil,
    nextAttackAt: now + interval,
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
