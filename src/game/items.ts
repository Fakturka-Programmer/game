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

/** Mean stats of a common tier-1 piece. Full grey 1-1 is the 1-1 boss gate. */
export const SLOT_BASE: Record<GearSlot, ItemStats> = {
  sword: { attack: 3, hp: 0, armor: 0, attackSpeed: 0.03, critChance: 0, critDamage: 0, healthRegen: 0 },
  armor: { attack: 0, hp: 10, armor: 1, attackSpeed: 0, critChance: 0, critDamage: 0, healthRegen: 0.001 },
  chainmail: { attack: 0, hp: 7, armor: 1, attackSpeed: 0, critChance: 0, critDamage: 0, healthRegen: 0.0006 },
  greaves: { attack: 0, hp: 6, armor: 0, attackSpeed: 0, critChance: 0, critDamage: 0, healthRegen: 0.0005 },
  boots: { attack: 0, hp: 4, armor: 0, attackSpeed: 0.04, critChance: 0, critDamage: 0, healthRegen: 0 },
  shoulders: { attack: 0, hp: 4, armor: 1, attackSpeed: 0, critChance: 0, critDamage: 0, healthRegen: 0 },
  bracers: { attack: 1, hp: 0, armor: 0, attackSpeed: 0.02, critChance: 0, critDamage: 0, healthRegen: 0 },
  ring: { attack: 0, hp: 2, armor: 0, attackSpeed: 0, critChance: 0, critDamage: 0, healthRegen: 0.0012 },
  amulet: { attack: 0, hp: 3, armor: 0, attackSpeed: 0, critChance: 0, critDamage: 0, healthRegen: 0.0015 },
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
    (item.healthRegen ?? 0) * 1800
  )
}

type Rng = () => number

export function pickGearSlot(rng: Rng): GearSlot {
  const index = Math.min(GEAR_SLOTS.length - 1, Math.floor(rng() * GEAR_SLOTS.length))
  return GEAR_SLOTS[index]
}

export { pickRarity } from "./rarity.ts"

function rollStat(base: number, factor: number, rng: Rng, fractional: boolean, digits = 2): number {
  if (base <= 0) return 0
  const scaled = base * factor
  const places = 10 ** digits
  const spread = Math.max(fractional ? 1 / places : 1, scaled * 0.18)
  const value = scaled + (rng() - 0.5) * 2 * spread
  if (fractional) return Math.max(1 / places, Math.round(value * places) / places)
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
    healthRegen: rollStat(base.healthRegen ?? 0, factor, rng, true, 4),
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

function betterItem(a: Item | null, b: Item | null, wornIds: Set<number>): Item | null {
  if (!a) return b
  if (!b) return a
  const delta = itemScore(b) - itemScore(a)
  if (delta > 0.4) return b
  if (delta < -0.4) return a
  const aWorn = wornIds.has(a.id)
  const bWorn = wornIds.has(b.id)
  if (aWorn !== bWorn) return aWorn ? a : b
  return a.id <= b.id ? a : b
}

/** Best piece per slot from bag + what is already worn. Ties keep the worn item. */
export function bestLoadout(
  equipped: Equipped,
  inventory: Item[],
): { equipped: Equipped; inventory: Item[] } {
  const wornIds = new Set(
    EQUIP_SLOTS.flatMap((slot) => (equipped[slot] ? [equipped[slot]!.id] : [])),
  )
  const next = emptyEquipped()
  const used = new Set<number>()

  for (const slot of EQUIP_SLOTS) {
    if (slot === "ring1" || slot === "ring2") continue
    const fromBag = inventory.filter((item) => item.slot === slot)
    const pick = fromBag.reduce<Item | null>(
      (best, item) => betterItem(best, item, wornIds),
      equipped[slot],
    )
    if (pick) {
      next[slot] = pick
      used.add(pick.id)
    }
  }

  const ringPool = [
    equipped.ring1,
    equipped.ring2,
    ...inventory.filter((item) => item.slot === "ring"),
  ].filter((item): item is Item => item !== null)
  ringPool.sort((a, b) => {
    const winner = betterItem(a, b, wornIds)
    if (winner === a) return -1
    if (winner === b) return 1
    return 0
  })
  const topRings = ringPool
    .filter((item, index, list) => list.findIndex((entry) => entry.id === item.id) === index)
    .slice(0, 2)
  for (const item of topRings) {
    if (equipped.ring1?.id === item.id) next.ring1 = item
    else if (equipped.ring2?.id === item.id) next.ring2 = item
  }
  for (const item of topRings) {
    if (next.ring1?.id === item.id || next.ring2?.id === item.id) continue
    if (!next.ring1) next.ring1 = item
    else if (!next.ring2) next.ring2 = item
  }
  if (next.ring1) used.add(next.ring1.id)
  if (next.ring2) used.add(next.ring2.id)

  const leftover = [
    ...inventory.filter((item) => !used.has(item.id)),
    ...EQUIP_SLOTS.flatMap((slot) => {
      const worn = equipped[slot]
      return worn && !used.has(worn.id) ? [worn] : []
    }),
  ]
  return { equipped: next, inventory: leftover }
}

export function loadoutChanged(before: Equipped, after: Equipped): boolean {
  return EQUIP_SLOTS.some((slot) => before[slot]?.id !== after[slot]?.id)
}

export function bagHasUpgrade(equipped: Equipped, inventory: Item[]): boolean {
  return inventory.some((item) => compareVerdict(compareToEquipped(item, equipped).score) === "up")
}
