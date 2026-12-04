import {
  attackDamage,
  attacksPerSecond,
  playerMaxHp,
  healthRegen,
  UPGRADE_CAPS,
} from "./balance.ts"
import { skillCost, totalSkillPurchases } from "./progress.ts"
import {
  compareToEquipped,
  compareVerdict,
  gearSlotOf,
  gearTotals,
  RING_KIND_LABELS,
  SLOT_LABELS,
  ZERO_STATS,
} from "./items.ts"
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

export function formatRegenRate(rate: number): string {
  return `${formatDecimal(rate * 100)}% HP/с`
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

function regenLabel(skillRate: number, gearRate: number): string {
  const skill = formatRegenRate(skillRate)
  if (gearRate <= 0) return skill
  return `${skill} +${formatRegenRate(gearRate)}`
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
      withGear(String(attackDamage(state.levels.attack)), gearTotals(state.equipped, state.slotEnchants).attack),
    next: (state) =>
      withGear(String(attackDamage(state.levels.attack + 1)), gearTotals(state.equipped, state.slotEnchants).attack),
  },
  {
    id: "health",
    name: "Здоровье",
    current: (state) =>
      withGear(String(playerMaxHp(state.levels.health)), gearTotals(state.equipped, state.slotEnchants).hp),
    next: (state) =>
      withGear(String(playerMaxHp(state.levels.health + 1)), gearTotals(state.equipped, state.slotEnchants).hp),
  },
  {
    id: "attackSpeed",
    name: "Скорость атаки",
    current: (state) => speedLabel(state, state.levels.attackSpeed),
    next: (state) => speedLabel(state, state.levels.attackSpeed + 1),
  },
  {
    id: "healthRegen",
    name: "Восстановление здоровья",
    current: (state) =>
      regenLabel(healthRegen(state.levels.healthRegen), gearTotals(state.equipped, state.slotEnchants).healthRegen ?? 0),
    next: (state) =>
      regenLabel(
        healthRegen(state.levels.healthRegen + 1),
        gearTotals(state.equipped, state.slotEnchants).healthRegen ?? 0,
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
  const haste = gearTotals(state.equipped, state.slotEnchants).attackSpeed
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
  if (item.healthRegen)
    lines.push({
      key: "healthRegen",
      label: "Реген",
      text: `+${formatRegenRate(item.healthRegen)}`,
    })
  if (item.goldFind)
    lines.push({
      key: "goldFind",
      label: "Золото",
      text: `+${Math.round(item.goldFind * 100)}%`,
    })
  if (item.dropFind)
    lines.push({
      key: "dropFind",
      label: "Добыча",
      text: `+${Math.round(item.dropFind * 100)}%`,
    })
  if (item.dustFind)
    lines.push({
      key: "dustFind",
      label: "Пыль",
      text: `+${Math.round(item.dustFind * 100)}%`,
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
      key: "healthRegen",
      label: "Реген",
      display: (value) => Math.round(value * 10_000) / 100,
      suffix: "% HP/с",
    },
    {
      key: "goldFind",
      label: "Золото",
      display: (value) => Math.round(value * 100),
      suffix: "%",
    },
    {
      key: "dropFind",
      label: "Добыча",
      display: (value) => Math.round(value * 100),
      suffix: "%",
    },
    {
      key: "dustFind",
      label: "Пыль",
      display: (value) => Math.round(value * 100),
      suffix: "%",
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
  const unmatched =
    (item.slot === "ring" || item.slot === "amulet") && !compare.worn
  return {
    ...compare,
    unmatched,
    vsLabel: unmatched
      ? `Нет вида «${RING_KIND_LABELS[item.ringKind ?? "ward"]}» на вас`
      : wornSlotLabel(compare.slot, compare.worn),
    verdict: unmatched ? ("even" as const) : compareVerdict(compare.score),
    lines: unmatched ? [] : itemCompareLines(item, compare.worn),
  }
}

const EMPTY_WORN: Record<GearSlot, string> = {
  sword: "Копьё не надето",
  helmet: "Шлем не надет",
  armor: "Нагрудник не надет",
  chainmail: "Кольчуга не надета",
  greaves: "Поножи не надеты",
  boots: "Ботинки не надеты",
  shoulders: "Наплечники не надеты",
  bracers: "Наручи не надеты",
  ring: "Кольцо не надето",
  amulet: "Амулет не надет",
}

export function wornSlotLabel(slot: EquipSlot, worn: Item | null): string {
  if (!worn) return EMPTY_WORN[gearSlotOf(slot)]
  return `Надето: ${worn.name}`
}

export function itemSubtitle(item: Item): string {
  const kind = item.ringKind ? ` · ${RING_KIND_LABELS[item.ringKind]}` : ""
  return `${RARITY_LABELS[item.rarity]} · ${SLOT_LABELS[item.slot]}${kind} · этап ${stageTag(item.tier)}`
}
