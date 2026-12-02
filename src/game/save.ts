import { enemyMaxHp, playerMaxHp } from "./balance.ts"
import { pickEnemyKind } from "./world.ts"
import { freshState } from "./reducer.ts"
import type { BeastKind, GameState, Levels } from "./types.ts"

const KEY = "gnev-kurgana-v3"

type Persisted = {
  gold: number
  floor: number
  fightingBoss: boolean
  nextBoss: boolean
  enemyKind: BeastKind
  enemyHp: number
  playerHp: number
  levels: Levels
  lastHitAt: number
  nextEnemyHitAt: number
  kills: number
  savedAt: number
}

export function readSave(): GameState {
  if (typeof localStorage === "undefined") return freshState()
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return freshState()
    const persisted = asPersisted(JSON.parse(raw))
    if (!persisted) return brokenSave()
    return stateFromPersisted(persisted)
  } catch {
    return brokenSave()
  }
}

export function writeSave(state: GameState): void {
  if (typeof localStorage === "undefined") return
  const payload: Persisted = {
    gold: state.gold,
    floor: state.floor,
    fightingBoss: state.fightingBoss,
    nextBoss: state.nextBoss,
    enemyKind: state.enemyKind,
    enemyHp: state.enemyHp,
    playerHp: state.playerHp,
    levels: state.levels,
    lastHitAt: state.lastHitAt,
    nextEnemyHitAt: state.nextEnemyHitAt,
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
    localStorage.removeItem("gnev-kurgana-v2")
    localStorage.removeItem("gnev-kurgana-v1")
  } catch {
    // Ignore: the next fresh state overwrites whatever is left.
  }
}

function brokenSave(): GameState {
  return {
    ...freshState(),
    notice: "Старое сохранение не открылось. Начали с первого этапа.",
  }
}

function stateFromPersisted(data: Persisted): GameState {
  const floor = Math.max(1, Math.floor(data.floor))
  const boss = data.fightingBoss
  const maxEnemy = enemyMaxHp(floor, boss)
  const maxPlayer = playerMaxHp(data.levels.health)
  return {
    gold: Math.max(0, data.gold),
    floor,
    fightingBoss: boss,
    nextBoss: data.nextBoss,
    enemyKind: data.enemyKind,
    enemyHp: Math.min(maxEnemy, Math.max(1, data.enemyHp)),
    playerHp: Math.min(maxPlayer, Math.max(1, data.playerHp)),
    levels: data.levels,
    lastHitAt: data.lastHitAt,
    nextEnemyHitAt: data.nextEnemyHitAt,
    kills: Math.max(0, Math.floor(data.kills)),
    hitSerial: 0,
    hurtSerial: 0,
    floats: [],
    notice: null,
  }
}

function asPersisted(value: unknown): Persisted | null {
  if (!value || typeof value !== "object") return null
  const data = value as Record<string, unknown>
  const levels = asLevels(data.levels)
  if (!levels) return null
  const floor = asFinite(data.floor)
  const gold = asFinite(data.gold)
  const enemyHp = asFinite(data.enemyHp)
  const playerHp = asFinite(data.playerHp)
  const savedAt = asFinite(data.savedAt)
  if (
    floor === null ||
    gold === null ||
    enemyHp === null ||
    playerHp === null ||
    savedAt === null
  ) {
    return null
  }
  return {
    gold,
    floor,
    fightingBoss: data.fightingBoss === true,
    nextBoss: data.nextBoss === true,
    enemyKind: asBeastKind(data.enemyKind) ?? pickEnemyKind(floor, Math.random),
    enemyHp,
    playerHp,
    levels,
    lastHitAt: asFinite(data.lastHitAt) ?? 0,
    nextEnemyHitAt: asFinite(data.nextEnemyHitAt) ?? 0,
    kills: asFinite(data.kills) ?? 0,
    savedAt,
  }
}

function asLevels(value: unknown): Levels | null {
  if (!value || typeof value !== "object") return null
  const levels = value as Record<string, unknown>
  const attack = asFinite(levels.attack)
  const health = asFinite(levels.health)
  const critChance = asFinite(levels.critChance)
  const critDamage = asFinite(levels.critDamage)
  if (attack === null || critChance === null || critDamage === null) return null
  return {
    attack: Math.max(0, Math.floor(attack)),
    health: Math.max(0, Math.floor(health ?? 0)),
    critChance: Math.max(0, Math.floor(critChance)),
    critDamage: Math.max(0, Math.floor(critDamage)),
  }
}

function asFinite(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null
}

const KINDS: BeastKind[] = ["rat", "wolf", "bear", "scorpion", "worm", "lizard"]

function asBeastKind(value: unknown): BeastKind | null {
  return typeof value === "string" && (KINDS as string[]).includes(value)
    ? (value as BeastKind)
    : null
}
