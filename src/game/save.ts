import { enemyMaxHp, OFFLINE_MIN_MS } from "./balance.ts"
import { applyOffline, freshState } from "./reducer.ts"
import type { GameState, Levels } from "./types.ts"

const KEY = "gnev-kurgana-v1"

type Persisted = {
  gold: number
  stage: number
  enemyHp: number
  levels: Levels
  rage: number
  berserkUntil: number
  nextAttackAt: number
  lastHitAt: number
  holdStage: boolean
  kills: number
  savedAt: number
}

export function readSave(now: number): GameState {
  if (typeof localStorage === "undefined") return freshState(now)
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return freshState(now)
    const persisted = asPersisted(JSON.parse(raw))
    if (!persisted) return brokenSave(now)
    const state = stateFromPersisted(persisted)
    if (now - persisted.savedAt > OFFLINE_MIN_MS) {
      return applyOffline(state, now - persisted.savedAt, now)
    }
    return state
  } catch {
    return brokenSave(now)
  }
}

export function writeSave(state: GameState): void {
  if (typeof localStorage === "undefined") return
  const payload: Persisted = {
    gold: state.gold,
    stage: state.stage,
    enemyHp: state.enemyHp,
    levels: state.levels,
    rage: state.rage,
    berserkUntil: state.berserkUntil,
    nextAttackAt: state.nextAttackAt,
    lastHitAt: state.lastHitAt,
    holdStage: state.holdStage,
    kills: state.kills,
    savedAt: Date.now(),
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(payload))
  } catch {
    // A full or blocked storage must not stop the fight.
  }
}

export function clearSave(): void {
  if (typeof localStorage === "undefined") return
  try {
    localStorage.removeItem(KEY)
  } catch {
    // Ignore: the next fresh state overwrites whatever is left.
  }
}

function brokenSave(now: number): GameState {
  return {
    ...freshState(now),
    notice: "Старое сохранение не открылось. Начали с первого этапа.",
  }
}

function stateFromPersisted(data: Persisted): GameState {
  const stage = Math.max(1, Math.floor(data.stage))
  const maxHp = enemyMaxHp(stage)
  return {
    gold: Math.max(0, data.gold),
    stage,
    enemyHp: Math.min(maxHp, Math.max(1, data.enemyHp)),
    levels: data.levels,
    rage: Math.max(0, data.rage),
    berserkUntil: data.berserkUntil,
    nextAttackAt: data.nextAttackAt,
    lastHitAt: data.lastHitAt,
    holdStage: data.holdStage,
    kills: Math.max(0, Math.floor(data.kills)),
    hitSerial: 0,
    floats: [],
    notice: null,
  }
}

function asPersisted(value: unknown): Persisted | null {
  if (!value || typeof value !== "object") return null
  const data = value as Record<string, unknown>
  const levels = asLevels(data.levels)
  if (!levels) return null
  const stage = asFinite(data.stage)
  const gold = asFinite(data.gold)
  const enemyHp = asFinite(data.enemyHp)
  const savedAt = asFinite(data.savedAt)
  if (stage === null || gold === null || enemyHp === null || savedAt === null) return null
  return {
    gold,
    stage,
    enemyHp,
    levels,
    rage: asFinite(data.rage) ?? 0,
    berserkUntil: asFinite(data.berserkUntil) ?? 0,
    nextAttackAt: asFinite(data.nextAttackAt) ?? 0,
    lastHitAt: asFinite(data.lastHitAt) ?? 0,
    holdStage: data.holdStage === true,
    kills: asFinite(data.kills) ?? 0,
    savedAt,
  }
}

function asLevels(value: unknown): Levels | null {
  if (!value || typeof value !== "object") return null
  const levels = value as Record<string, unknown>
  const attack = asFinite(levels.attack)
  const critChance = asFinite(levels.critChance)
  const critDamage = asFinite(levels.critDamage)
  if (attack === null || critChance === null || critDamage === null) return null
  return {
    attack: Math.max(0, Math.floor(attack)),
    critChance: Math.max(0, Math.floor(critChance)),
    critDamage: Math.max(0, Math.floor(critDamage)),
  }
}

function asFinite(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null
}
