import type { GameState, Levels } from "./types.ts"

export function totalSkillPurchases(levels: Levels): number {
  return (
    levels.attack +
    levels.health +
    levels.attackSpeed +
    levels.critChance +
    levels.critDamage +
    levels.healthRegen
  )
}

/** Cost in skill points, based on how many skills have already been bought. */
export function skillCost(purchases: number): number {
  return 1 + Math.floor(Math.max(0, purchases) / 2)
}

export function xpToNextLevel(level: number): number {
  const safe = Math.max(1, Math.floor(level))
  return Math.round(26 * 1.32 ** (safe - 1))
}

export function xpFromKill(floor: number, boss: boolean): number {
  const farm = 5 + Math.max(1, floor)
  return boss ? farm * 5 : farm
}

/** Reaching this level grants that many skill points (ур. 3 → 3 очка). */
export function skillPointsForLevel(level: number): number {
  return Math.max(1, Math.floor(level))
}

export function applyXp(
  state: Pick<GameState, "heroLevel" | "xp" | "skillPoints">,
  amount: number,
): Pick<GameState, "heroLevel" | "xp" | "skillPoints"> {
  let heroLevel = state.heroLevel
  let xp = state.xp + Math.max(0, Math.floor(amount))
  let skillPoints = state.skillPoints
  let guard = 0
  while (guard < 200) {
    const need = xpToNextLevel(heroLevel)
    if (xp < need) break
    xp -= need
    heroLevel += 1
    skillPoints += skillPointsForLevel(heroLevel)
    guard += 1
  }
  return { heroLevel, xp, skillPoints }
}
