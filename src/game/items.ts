import { RARITY_MULT, TIER_GROWTH } from "./balance.ts"
import type {
  EquipSlot,
  Equipped,
  GearSlot,
  Item,
  ItemStats,
  Rarity,
} from "./types.ts"
import { biomeOf } from "./world.ts"

export const GEAR_SLOTS: GearSlot[] = [
  "sword",
  "armor",
  "chainmail",
  "greaves",
  "boots",
  "shoulders",
  "bracers",
  "ring",
  "amulet",
]

export const EQUIP_SLOTS: EquipSlot[] = [
  "sword",
  "armor",
  "chainmail",
  "greaves",
  "boots",
  "shoulders",
  "bracers",
  "ring1",
  "ring2",
  "amulet",
]

export const SLOT_LABELS: Record<GearSlot, string> = {
  sword: "Меч",
  armor: "Броня",
  chainmail: "Кольчуга",
  greaves: "Поножи",
  boots: "Ботинки",
  shoulders: "Наплечники",
  bracers: "Наручи",
  ring: "Кольцо",
  amulet: "Амулет",
}

export const EQUIP_LABELS: Record<EquipSlot, string> = {
  sword: SLOT_LABELS.sword,
  armor: SLOT_LABELS.armor,
  chainmail: SLOT_LABELS.chainmail,
  greaves: SLOT_LABELS.greaves,
  boots: SLOT_LABELS.boots,
  shoulders: SLOT_LABELS.shoulders,
  bracers: SLOT_LABELS.bracers,
  ring1: "Кольцо",
  ring2: "Кольцо",
  amulet: SLOT_LABELS.amulet,
}

export { RARITY_LABELS } from "./rarity.ts"

/** Mean stats of a common tier-1 piece. Core 6 ≈ +2 atk, +30 HP, +2 armor. */
export const SLOT_BASE: Record<GearSlot, ItemStats> = {
  sword: { attack: 2, hp: 0, armor: 0, attackSpeed: 0.03, critChance: 0.01, critDamage: 0.05, healthRegen: 0 },
  armor: { attack: 0, hp: 10, armor: 1, attackSpeed: 0, critChance: 0, critDamage: 0, healthRegen: 0.12 },
  chainmail: { attack: 0, hp: 7, armor: 1, attackSpeed: 0, critChance: 0, critDamage: 0, healthRegen: 0.08 },
  greaves: { attack: 0, hp: 6, armor: 0, attackSpeed: 0, critChance: 0, critDamage: 0, healthRegen: 0.06 },
  boots: { attack: 0, hp: 4, armor: 0, attackSpeed: 0.04, critChance: 0, critDamage: 0, healthRegen: 0 },
  shoulders: { attack: 0, hp: 4, armor: 1, attackSpeed: 0, critChance: 0, critDamage: 0, healthRegen: 0 },
  bracers: { attack: 1, hp: 0, armor: 0, attackSpeed: 0.02, critChance: 0.01, critDamage: 0, healthRegen: 0 },
  ring: { attack: 0, hp: 2, armor: 0, attackSpeed: 0, critChance: 0.01, critDamage: 0.04, healthRegen: 0.15 },
  amulet: { attack: 0, hp: 3, armor: 0, attackSpeed: 0, critChance: 0.015, critDamage: 0.06, healthRegen: 0.2 },
}

const NAMES: Record<GearSlot, { forest: string[]; desert: string[] }> = {
  sword: {
    forest: ["Костяной тесак", "Клык вожака", "Ржавый клинок", "Нож охотника"],
    desert: ["Песчаный ятаган", "Жало скорпиона", "Клинок бархана", "Зуб ящера"],
  },
  armor: {
    forest: ["Кираса из шкур", "Панцирь кабана", "Дубовый нагрудник", "Жилет следопыта"],
    desert: ["Песчаная кираса", "Панцирь жука", "Нагрудник каравана", "Чешуя ящера"],
  },
  chainmail: {
    forest: ["Кольчуга сечи", "Плетёная броня", "Койф охотника", "Сетчатый покров"],
    desert: ["Кольчуга дюны", "Песчаная сеть", "Койф караванщика", "Плетёнка бархана"],
  },
  greaves: {
    forest: ["Поножи следопыта", "Ноговицы из коры", "Обмотки воина", "Щитки берсерка"],
    desert: ["Поножи дюны", "Ноговицы из шкуры", "Обмотки песка", "Щитки скорпиона"],
  },
  boots: {
    forest: ["Сапоги тропы", "Бродни охотника", "Обувь из шкуры", "Башмаки сечи"],
    desert: ["Сандалии бархана", "Сапоги каравана", "Бродни песка", "Обувь ящера"],
  },
  shoulders: {
    forest: ["Наплечье клыка", "Накладки вожака", "Медвежий ворот", "Нарамник сечи"],
    desert: ["Наплечье скорпиона", "Накладки дюны", "Ворот каравана", "Нарамник ящера"],
  },
  bracers: {
    forest: ["Наручи охотника", "Обмотки кисти", "Щитки сечи", "Браслеты клыка"],
    desert: ["Наручи дюны", "Щитки жала", "Обмотки каравана", "Браслеты песка"],
  },
  ring: {
    forest: ["Кольцо кости", "Перстень вожака", "Обойма клыка", "Кольцо мха"],
    desert: ["Кольцо дюны", "Перстень скорпиона", "Обойма ящера", "Кольцо миража"],
  },
  amulet: {
    forest: ["Клык на шнуре", "Амулет кургана", "Тотем сечи", "Сердце мха"],
    desert: ["Жало на шнуре", "Амулет бархана", "Тотем каравана", "Око ящера"],
  },
}

export const ZERO_STATS: ItemStats = {
  attack: 0,
  hp: 0,
  armor: 0,
  attackSpeed: 0,
  critChance: 0,
  critDamage: 0,
  healthRegen: 0,
}

export function emptyEquipped(): Equipped {
  return {
    sword: null,
    armor: null,
    chainmail: null,
    greaves: null,
    boots: null,
    shoulders: null,
    bracers: null,
    ring1: null,
    ring2: null,
    amulet: null,
  }
}

export function gearSlotOf(equip: EquipSlot): GearSlot {
  if (equip === "ring1" || equip === "ring2") return "ring"
  return equip
}

export function addStats(a: ItemStats, b: ItemStats): ItemStats {
  return {
    attack: a.attack + b.attack,
    hp: a.hp + b.hp,
    armor: a.armor + b.armor,
    attackSpeed: a.attackSpeed + b.attackSpeed,
    critChance: a.critChance + b.critChance,
    critDamage: a.critDamage + b.critDamage,
    healthRegen: (a.healthRegen ?? 0) + (b.healthRegen ?? 0),
  }
}

export function subtractStats(a: ItemStats, b: ItemStats): ItemStats {
  return {
    attack: a.attack - b.attack,
    hp: a.hp - b.hp,
    armor: a.armor - b.armor,
    attackSpeed: a.attackSpeed - b.attackSpeed,
    critChance: a.critChance - b.critChance,
    critDamage: a.critDamage - b.critDamage,
    healthRegen: (a.healthRegen ?? 0) - (b.healthRegen ?? 0),
  }
}

export type ItemCompare = {
  slot: EquipSlot
  worn: Item | null
  delta: ItemStats
  score: number
}

export function compareToEquipped(item: Item, equipped: Equipped): ItemCompare {
  const slot = targetSlot(item, equipped)
  const worn = equipped[slot]
  const baseline = worn ?? ZERO_STATS
  return {
    slot,
    worn,
    delta: subtractStats(item, baseline),
    score: itemScore(item) - itemScore(baseline),
  }
}

export function compareVerdict(score: number): "up" | "down" | "even" {
  if (score > 0.4) return "up"
  if (score < -0.4) return "down"
  return "even"
}

export function gearTotals(equipped: Equipped): ItemStats {
  return EQUIP_SLOTS.reduce(
    (sum, slot) => (equipped[slot] ? addStats(sum, equipped[slot]!) : sum),
    ZERO_STATS,
  )
}

export function itemScore(item: ItemStats): number {
  return (
    item.attack * 4 +
    item.hp * 0.45 +
    item.armor * 3.2 +
    item.attackSpeed * 80 +
    item.critChance * 90 +
    item.critDamage * 22 +
    (item.healthRegen ?? 0) * 14
  )
}

type Rng = () => number

export function pickGearSlot(rng: Rng): GearSlot {
  const index = Math.min(GEAR_SLOTS.length - 1, Math.floor(rng() * GEAR_SLOTS.length))
  return GEAR_SLOTS[index]
}

export { pickRarity } from "./rarity.ts"

function rollStat(base: number, factor: number, rng: Rng, fractional: boolean): number {
  if (base <= 0) return 0
  const scaled = base * factor
  const spread = Math.max(fractional ? 0.004 : 1, scaled * 0.18)
  const value = scaled + (rng() - 0.5) * 2 * spread
  if (fractional) return Math.max(0.01, Math.round(value * 100) / 100)
  return Math.max(1, Math.round(value))
}

export function createItem(
  id: number,
  slot: GearSlot,
  tier: number,
  rarity: Rarity,
  rng: Rng,
): Item {
  const safeTier = Math.max(1, Math.floor(tier))
  const factor = TIER_GROWTH ** (safeTier - 1) * RARITY_MULT[rarity]
  const base = SLOT_BASE[slot]
  const biome = biomeOf(safeTier)
  const pool = NAMES[slot][biome]
  const name = pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))]
  return {
    id,
    slot,
    tier: safeTier,
    rarity,
    name,
    attack: rollStat(base.attack, factor, rng, false),
    hp: rollStat(base.hp, factor, rng, false),
    armor: rollStat(base.armor, factor, rng, false),
    attackSpeed: rollStat(base.attackSpeed, factor, rng, true),
    critChance: rollStat(base.critChance, factor, rng, true),
    critDamage: rollStat(base.critDamage, factor, rng, true),
    healthRegen: rollStat(base.healthRegen ?? 0, factor, rng, true),
  }
}

/** Deterministic midpoint item — used by balance tests and UI previews. */
export function meanItem(id: number, slot: GearSlot, tier: number, rarity: Rarity = "grey"): Item {
  return createItem(id, slot, tier, rarity, () => 0.5)
}

export function coreSet(tier: number, rarity: Rarity = "grey"): Equipped {
  const equipped = emptyEquipped()
  const core: EquipSlot[] = ["sword", "armor", "chainmail", "greaves", "boots", "amulet"]
  core.forEach((slot, index) => {
    equipped[slot] = meanItem(index + 1, gearSlotOf(slot), tier, rarity)
  })
  return equipped
}

export function fullSet(tier: number, rarity: Rarity = "grey"): Equipped {
  const equipped = emptyEquipped()
  EQUIP_SLOTS.forEach((slot, index) => {
    equipped[slot] = meanItem(index + 1, gearSlotOf(slot), tier, rarity)
  })
  return equipped
}

export function weakerRing(equipped: Equipped): "ring1" | "ring2" {
  const a = equipped.ring1
  const b = equipped.ring2
  if (!a) return "ring1"
  if (!b) return "ring2"
  return itemScore(a) <= itemScore(b) ? "ring1" : "ring2"
}

export function targetSlot(item: Item, equipped: Equipped): EquipSlot {
  if (item.slot !== "ring") return item.slot
  if (!equipped.ring1) return "ring1"
  if (!equipped.ring2) return "ring2"
  return weakerRing(equipped)
}
