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
import { pickEnemyKind } from "./world.ts"
import type { GameState, UpgradeId } from "./types.ts"

export type Action =
  | { type: "tap"; now: number }
  | { type: "enemy-hit"; now: number }
  | { type: "challenge-boss"; now: number }
  | { type: "toggle-next" }
  | { type: "retreat-boss"; now: number }
  | { type: "buy"; id: UpgradeId }
  | { type: "dismiss" }
  | { type: "reset" }

type Rng = () => number

export function freshState(rng: Rng = Math.random): GameState {
  return {
    gold: 0,
    floor: 1,
    fightingBoss: false,
    nextBoss: false,
    enemyKind: pickEnemyKind(1, rng),
    enemyHp: enemyMaxHp(1, false),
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
      return enemyStrike(state, action.now, rng)
    case "challenge-boss":
      return challengeBoss(state, action.now, rng)
    case "toggle-next":
      if (!state.fightingBoss) return state
      return { ...state, nextBoss: !state.nextBoss }
    case "retreat-boss":
      return retreatBoss(state, action.now, rng)
    case "buy":
      return buy(state, action.id)
    case "dismiss":
      if (state.notice === null) return state
      return { ...state, notice: null }
    case "reset":
      return freshState(rng)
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

function spawn(
  state: GameState,
  floor: number,
  fightingBoss: boolean,
  now: number,
  rng: Rng,
  extra: Partial<GameState> = {},
): GameState {
  const maxHp = playerMaxHp(state.levels.health)
  const exclude = extra.enemyKind ? undefined : state.enemyKind
  const enemyKind = extra.enemyKind ?? pickEnemyKind(floor, rng, exclude)
  return {
    ...state,
    ...extra,
    floor,
    fightingBoss,
    enemyKind,
    enemyHp: enemyMaxHp(floor, fightingBoss),
    nextEnemyHitAt: now + enemyInterval(floor, fightingBoss),
    floats: [],
    playerHp: extra.playerHp ?? maxHp,
  }
}

function challengeBoss(state: GameState, now: number, rng: Rng): GameState {
  if (state.fightingBoss) return state
  return spawn(state, state.floor, true, now, rng)
}

function retreatBoss(state: GameState, now: number, rng: Rng): GameState {
  if (!state.fightingBoss) return state
  return spawn(state, state.floor, false, now, rng, { notice: null })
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

  const gold = state.gold + goldReward(state.floor, state.fightingBoss)
  const kills = state.kills + 1
  if (!state.fightingBoss) {
    return spawn(struck, state.floor, false, now, rng, { gold, kills, notice: null })
  }

  const floor = state.floor + 1
  if (state.nextBoss) {
    return spawn(struck, floor, true, now, rng, { gold, kills, notice: null })
  }
  return spawn(struck, floor, false, now, rng, { gold, kills, notice: null })
}

function enemyStrike(state: GameState, now: number, rng: Rng): GameState {
  if (state.nextEnemyHitAt === 0) {
    return {
      ...state,
      nextEnemyHitAt: now + enemyInterval(state.floor, state.fightingBoss),
    }
  }
  if (now < state.nextEnemyHitAt) return state
  const amount = enemyDamage(state.floor, state.fightingBoss)
  const playerHp = state.playerHp - amount
  const nextSerial = state.hurtSerial + 1
  const hit: GameState = {
    ...state,
    playerHp,
    hurtSerial: nextSerial,
    nextEnemyHitAt: now + enemyInterval(state.floor, state.fightingBoss),
    floats: [...state.floats, { id: nextSerial + 10_000, amount, crit: false, onto: "player" as const }].slice(-6),
  }
  if (playerHp > 0) return hit
  return spawn(hit, state.floor, false, now, rng, {
    playerHp: playerMaxHp(state.levels.health),
    notice: state.fightingBoss
      ? "Босс вас сбил. Снова фарм этого этапа."
      : "Вас сбили. Этап начинается заново.",
  })
}
