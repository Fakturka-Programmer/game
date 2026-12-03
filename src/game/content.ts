import {
  attackDamage,
  attacksPerSecond,
  critChance,
  critMultiplier,
  playerMaxHp,
  healthRegen,
  UPGRADE_CAPS,
} from "./balance.ts"
import { skillCost, totalSkillPurchases } from "./progress.ts"
import { compareToEquipped, compareVerdict, gearTotals, SLOT_LABELS, ZERO_STATS } from "./items.ts"
import { RARITY_LABELS } from "./rarity.ts"
import type { EquipSlot, Equipped, GameState, GearSlot, Item, ItemStats, UpgradeId } from "./types.ts"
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
  {
    id: "healthRegen",
    name: "Восстановление здоровья",
    current: (state) =>
      withGear(
        `${formatDecimal(healthRegen(state.levels.healthRegen))}`,
        gearTotals(state.equipped).healthRegen ?? 0,
        " HP/с",
      ),
    next: (state) =>
      withGear(
        `${formatDecimal(healthRegen(state.levels.healthRegen + 1))}`,
        gearTotals(state.equipped).healthRegen ?? 0,
        " HP/с",
      ),
  },
]

export function nextUpgradeCost(state: GameState, id: UpgradeId): number | null {
  const level = state.levels[id]
  if (level >= UPGRADE_CAPS[id]) return null
  return skillCost(totalSkillPurchases(state.levels))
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
  if (item.healthRegen)
    lines.push({
      key: "healthRegen",
      label: "Реген",
      text: `+${formatDecimal(item.healthRegen)} HP/с`,
    })
  return lines
}

export type CompareLine = {
  key: keyof ItemStats
  label: string
  delta: number
  text: string
}

const COMPARE_STATS: { key: keyof ItemStats; label: string; display: (value: number) => number; suffix: string }[] =
  [
    { key: "attack", label: "Атака", display: (value) => Math.round(value), suffix: "" },
    { key: "hp", label: "Здоровье", display: (value) => Math.round(value), suffix: "" },
    { key: "armor", label: "Броня", display: (value) => Math.round(value), suffix: "" },
    {
      key: "attackSpeed",
      label: "Скорость",
      display: (value) => Math.round(value * 100),
      suffix: "%",
    },
    {
      key: "critChance",
      label: "Крит",
      display: (value) => Math.round(value * 100),
      suffix: "%",
    },
    {
      key: "critDamage",
      label: "Урон крита",
      display: (value) => Math.round(value * 100) / 100,
      suffix: "",
    },
    {
      key: "healthRegen",
      label: "Реген",
      display: (value) => Math.round(value * 100) / 100,
      suffix: " HP/с",
    },
  ]

function signedStat(value: number, suffix: string): string {
  const abs = Math.abs(value)
  const body = Number.isInteger(abs) ? String(abs) : formatDecimal(abs)
  if (value > 0) return `+${body}${suffix}`
  if (value < 0) return `-${body}${suffix}`
  return `0${suffix}`
}

export function itemCompareLines(item: ItemStats, worn: ItemStats | null): CompareLine[] {
  const base = worn ?? ZERO_STATS
  const lines: CompareLine[] = []
  for (const stat of COMPARE_STATS) {
    if (!(item[stat.key] ?? 0) && !(base[stat.key] ?? 0)) continue
    const delta = stat.display(item[stat.key] ?? 0) - stat.display(base[stat.key] ?? 0)
    if (delta === 0) continue
    lines.push({
      key: stat.key,
      label: stat.label,
      delta,
      text: signedStat(delta, stat.suffix),
    })
  }
  return lines
}

export function itemCompareView(item: Item, equipped: Equipped) {
  const compare = compareToEquipped(item, equipped)
  return {
    ...compare,
    verdict: compareVerdict(compare.score),
    lines: itemCompareLines(item, compare.worn),
  }
}

const EMPTY_WORN: Record<GearSlot, string> = {
  sword: "Меч не надет",
  armor: "Броня не надета",
  chainmail: "Кольчуга не надета",
  greaves: "Поножи не надеты",
  boots: "Ботинки не надеты",
  shoulders: "Наплечники не надеты",
  bracers: "Наручи не надеты",
  ring: "Кольцо не надето",
  amulet: "Амулет не надет",
}

export function wornSlotLabel(slot: EquipSlot, worn: Item | null): string {
  if (!worn) {
    const gear = slot === "ring1" || slot === "ring2" ? "ring" : slot
    return EMPTY_WORN[gear]
  }
  return `Надето: ${worn.name}`
}

export function itemSubtitle(item: Item): string {
  return `${RARITY_LABELS[item.rarity]} · ${SLOT_LABELS[item.slot]} · этап ${stageTag(item.tier)}`
}
