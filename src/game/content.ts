import {
  attackDamage,
  critChance,
  critMultiplier,
  playerMaxHp,
  UPGRADE_CAPS,
  upgradeCost,
} from "./balance.ts"
import type { GameState, UpgradeId } from "./types.ts"

const goldFormat = new Intl.NumberFormat("ru-RU")

export function formatGold(value: number): string {
  return goldFormat.format(Math.floor(value))
}

export function formatDecimal(value: number): string {
  return (Math.round(value * 100) / 100).toString().replace(".", ",")
}

export function ru(count: number, one: string, few: string, many: string): string {
  const abs = Math.abs(Math.floor(count))
  const n10 = abs % 10
  const n100 = abs % 100
  if (n10 === 1 && n100 !== 11) return one
  if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return few
  return many
}

export type UpgradeView = {
  id: UpgradeId
  name: string
  current: (state: GameState) => string
  next: (state: GameState) => string
}

export const UPGRADES: UpgradeView[] = [
  {
    id: "attack",
    name: "Атака",
    current: (state) => String(attackDamage(state.levels.attack)),
    next: (state) => String(attackDamage(state.levels.attack + 1)),
  },
  {
    id: "health",
    name: "Здоровье",
    current: (state) => String(playerMaxHp(state.levels.health)),
    next: (state) => String(playerMaxHp(state.levels.health + 1)),
  },
  {
    id: "critChance",
    name: "Вероятность критического удара",
    current: (state) => `${Math.round(critChance(state.levels.critChance) * 100)}%`,
    next: (state) => `${Math.round(critChance(state.levels.critChance + 1) * 100)}%`,
  },
  {
    id: "critDamage",
    name: "Критический урон",
    current: (state) => `×${formatDecimal(critMultiplier(state.levels.critDamage))}`,
    next: (state) => `×${formatDecimal(critMultiplier(state.levels.critDamage + 1))}`,
  },
]

export function nextUpgradeCost(state: GameState, id: UpgradeId): number | null {
  const level = state.levels[id]
  if (level >= UPGRADE_CAPS[id]) return null
  return upgradeCost(id, level)
}
