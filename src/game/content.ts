import {
  attackDamage,
  attacksPerSecond,
  critChance,
  critMultiplier,
  playerMaxHp,
  UPGRADE_CAPS,
  upgradeCost,
} from "./balance.ts"
import { gearTotals, SLOT_LABELS } from "./items.ts"
import type { GameState, Item, ItemStats, UpgradeId } from "./types.ts"
import { chapterOf, waveOf } from "./world.ts"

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

export function stageTag(floor: number): string {
  return `${chapterOf(floor)}-${waveOf(floor)}`
}

function withGear(base: string, bonus: number, suffix = ""): string {
  if (bonus <= 0) return `${base}${suffix}`
  return `${base}${suffix} +${bonus}${suffix}`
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
    current: (state) =>
      withGear(String(attackDamage(state.levels.attack)), gearTotals(state.equipped).attack),
    next: (state) =>
      withGear(String(attackDamage(state.levels.attack + 1)), gearTotals(state.equipped).attack),
  },
  {
    id: "health",
    name: "Здоровье",
    current: (state) =>
      withGear(String(playerMaxHp(state.levels.health)), gearTotals(state.equipped).hp),
    next: (state) =>
      withGear(String(playerMaxHp(state.levels.health + 1)), gearTotals(state.equipped).hp),
  },
  {
    id: "attackSpeed",
    name: "Скорость атаки",
    current: (state) => speedLabel(state, state.levels.attackSpeed),
    next: (state) => speedLabel(state, state.levels.attackSpeed + 1),
  },
  {
    id: "critChance",
    name: "Вероятность критического удара",
    current: (state) => {
      const base = Math.round(critChance(state.levels.critChance) * 100)
      const gear = Math.round(gearTotals(state.equipped).critChance * 100)
      return withGear(String(base), gear, "%")
    },
    next: (state) => {
      const base = Math.round(critChance(state.levels.critChance + 1) * 100)
      const gear = Math.round(gearTotals(state.equipped).critChance * 100)
      return withGear(String(base), gear, "%")
    },
  },
  {
    id: "critDamage",
    name: "Критический урон",
    current: (state) => {
      const base = formatDecimal(critMultiplier(state.levels.critDamage))
      const gear = gearTotals(state.equipped).critDamage
      if (gear <= 0) return `×${base}`
      return `×${base} +${formatDecimal(gear)}`
    },
    next: (state) => {
      const base = formatDecimal(critMultiplier(state.levels.critDamage + 1))
      const gear = gearTotals(state.equipped).critDamage
      if (gear <= 0) return `×${base}`
      return `×${base} +${formatDecimal(gear)}`
    },
  },
]

export function nextUpgradeCost(state: GameState, id: UpgradeId): number | null {
  const level = state.levels[id]
  if (level >= UPGRADE_CAPS[id]) return null
  return upgradeCost(id, level)
}

export type StatLine = { key: string; label: string; text: string }

function speedLabel(state: GameState, level: number): string {
  const haste = gearTotals(state.equipped).attackSpeed
  return `${formatDecimal(attacksPerSecond(level, haste))} уд/с`
}

export function itemStatLines(item: ItemStats): StatLine[] {
  const lines: StatLine[] = []
  if (item.attack) lines.push({ key: "attack", label: "Атака", text: `+${item.attack}` })
  if (item.hp) lines.push({ key: "hp", label: "Здоровье", text: `+${item.hp}` })
  if (item.armor) lines.push({ key: "armor", label: "Броня", text: `+${item.armor}` })
  if (item.attackSpeed)
    lines.push({
      key: "attackSpeed",
      label: "Скорость",
      text: `+${Math.round(item.attackSpeed * 100)}%`,
    })
  if (item.critChance)
    lines.push({
      key: "critChance",
      label: "Крит",
      text: `+${Math.round(item.critChance * 100)}%`,
    })
  if (item.critDamage)
    lines.push({
      key: "critDamage",
      label: "Урон крита",
      text: `+${formatDecimal(item.critDamage)}`,
    })
  return lines
}

export function itemSubtitle(item: Item): string {
  return `${SLOT_LABELS[item.slot]} · этап ${stageTag(item.tier)}`
}
