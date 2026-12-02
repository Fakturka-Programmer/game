import {
  attackDamage,
  critChance,
  critMultiplier,
  damagePerSecond,
  isBoss,
  UPGRADE_CAPS,
  upgradeCost,
} from "./balance.ts"
import type { GameState, UpgradeId } from "./types.ts"

export type BeastKind = "wolf" | "guard" | "brute" | "boar" | "shade" | "boss"

const BEASTS: { name: string; kind: BeastKind }[] = [
  { name: "Пепельный волк", kind: "wolf" },
  { name: "Гнилой страж", kind: "guard" },
  { name: "Угольщик", kind: "brute" },
  { name: "Костяной кабан", kind: "boar" },
  { name: "Тень кургана", kind: "shade" },
]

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

export function enemyOf(stage: number): { name: string; kind: BeastKind } {
  if (isBoss(stage)) return { name: "Страж кургана", kind: "boss" }
  return BEASTS[(Math.max(1, stage) - 1) % BEASTS.length]
}

export function offlineNotice(
  kills: number,
  gold: number,
  stageFrom: number,
  stageTo: number,
): string | null {
  if (kills <= 0 || gold <= 0) return null
  const foes = `${formatGold(kills)} ${ru(kills, "врага", "врага", "врагов")}`
  const stageBit = stageTo === stageFrom ? "" : ` Этап ${stageFrom} → ${stageTo}.`
  return `Пока вас не было, берсерк сразил ${foes} и принёс ${formatGold(gold)} золота.${stageBit}`
}

export const UPGRADES: { id: UpgradeId; name: string; stat: (state: GameState) => string }[] = [
  {
    id: "attack",
    name: "Сила удара",
    stat: (state) => `Удар ${attackDamage(state.levels.attack)}`,
  },
  {
    id: "critChance",
    name: "Точный замах",
    stat: (state) => `Шанс ${Math.round(critChance(state.levels.critChance) * 100)}%`,
  },
  {
    id: "critDamage",
    name: "Рваная рана",
    stat: (state) => `Крит ×${formatDecimal(critMultiplier(state.levels.critDamage))}`,
  },
]

export function upgradeStep(id: UpgradeId): string {
  if (id === "attack") return "+3 к удару"
  if (id === "critChance") return "+1% к шансу"
  return "+15% к урону крита"
}

export function formatDps(state: GameState): string {
  return formatDecimal(damagePerSecond(state.levels))
}

export function nextUpgradeCost(state: GameState, id: UpgradeId): number | null {
  const level = state.levels[id]
  if (level >= UPGRADE_CAPS[id]) return null
  return upgradeCost(id, level)
}
