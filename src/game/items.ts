import { RARITY_MULT, SLOT_ENCHANT_PER_LEVEL, TIER_GROWTH } from "./balance.ts"
import type {
  EquipSlot,
  Equipped,
  GearSlot,
  Item,
  ItemStats,
  Rarity,
  RingKind,
  SlotEnchants,
} from "./types.ts"
import { biomeOf } from "./world.ts"

export const GEAR_SLOTS: GearSlot[] = [
  "sword",
  "helmet",
  "armor",
  "chainmail",
  "greaves",
  "boots",
  "shoulders",
  "bracers",
  "ring",
  "amulet",
]

export const RING_EQUIP: EquipSlot[] = ["ring1", "ring2", "ring3", "ring4"]
export const AMULET_EQUIP: EquipSlot[] = ["amulet1", "amulet2"]

export const EQUIP_SLOTS: EquipSlot[] = [
  "sword",
  "helmet",
  "armor",
  "chainmail",
  "greaves",
  "boots",
  "shoulders",
  "bracers",
  ...RING_EQUIP,
  ...AMULET_EQUIP,
]

export type BagGroup = "armor" | "jewelry" | "weapon"

export const BAG_GROUPS: { id: BagGroup; label: string }[] = [
  { id: "armor", label: "Доспехи" },
  { id: "jewelry", label: "Бижутерия" },
  { id: "weapon", label: "Оружие" },
]

export function bagGroupOf(slot: GearSlot): BagGroup {
  if (slot === "sword") return "weapon"
  if (slot === "ring" || slot === "amulet") return "jewelry"
  return "armor"
}

export const SLOT_LABELS: Record<GearSlot, string> = {
  sword: "Копьё",
  helmet: "Шлем",
  armor: "Нагрудник",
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
  helmet: SLOT_LABELS.helmet,
  armor: SLOT_LABELS.armor,
  chainmail: SLOT_LABELS.chainmail,
  greaves: SLOT_LABELS.greaves,
  boots: SLOT_LABELS.boots,
  shoulders: SLOT_LABELS.shoulders,
  bracers: SLOT_LABELS.bracers,
  ring1: "Кольцо",
  ring2: "Кольцо",
  ring3: "Кольцо",
  ring4: "Кольцо",
  amulet1: SLOT_LABELS.amulet,
  amulet2: SLOT_LABELS.amulet,
}

export { RARITY_LABELS } from "./rarity.ts"

/** Mean stats of a common tier-1 piece. Full grey 1-1 is the 1-1 boss gate. */
export const SLOT_BASE: Record<GearSlot, ItemStats> = {
  sword: { attack: 3, hp: 0, armor: 0, attackSpeed: 0.03, critChance: 0, critDamage: 0, healthRegen: 0 },
  helmet: { attack: 0, hp: 4, armor: 1, attackSpeed: 0, critChance: 0, critDamage: 0, healthRegen: 0 },
  armor: { attack: 0, hp: 8, armor: 1, attackSpeed: 0, critChance: 0, critDamage: 0, healthRegen: 0.0008 },
  chainmail: { attack: 0, hp: 6, armor: 1, attackSpeed: 0, critChance: 0, critDamage: 0, healthRegen: 0.0005 },
  greaves: { attack: 0, hp: 5, armor: 0, attackSpeed: 0, critChance: 0, critDamage: 0, healthRegen: 0.0004 },
  boots: { attack: 0, hp: 3, armor: 0, attackSpeed: 0.04, critChance: 0, critDamage: 0, healthRegen: 0 },
  shoulders: { attack: 0, hp: 3, armor: 1, attackSpeed: 0, critChance: 0, critDamage: 0, healthRegen: 0 },
  bracers: { attack: 1, hp: 0, armor: 0, attackSpeed: 0.02, critChance: 0, critDamage: 0, healthRegen: 0 },
  ring: { attack: 0, hp: 1, armor: 0, attackSpeed: 0, critChance: 0, critDamage: 0, healthRegen: 0.0006 },
  amulet: { attack: 0, hp: 2, armor: 0, attackSpeed: 0, critChance: 0, critDamage: 0, healthRegen: 0.0008 },
}

export const RING_KINDS: RingKind[] = ["fortune", "fury", "ward"]

export const RING_KIND_LABELS: Record<RingKind, string> = {
  fortune: "Добыча",
  fury: "Сеча",
  ward: "Жила",
}

/** T1 grey. Four rings is a full jewelry set — each kind is a choice, not a skip. */
export const RING_BASE: Record<RingKind, ItemStats> = {
  fortune: {
    attack: 0,
    hp: 0,
    armor: 0,
    attackSpeed: 0,
    critChance: 0,
    critDamage: 0,
    healthRegen: 0,
    goldFind: 0.08,
    dropFind: 0.04,
    dustFind: 0.08,
  },
  fury: {
    attack: 1,
    hp: 0,
    armor: 0,
    attackSpeed: 0.03,
    critChance: 0,
    critDamage: 0,
    healthRegen: 0,
  },
  ward: {
    attack: 0,
    hp: 1,
    armor: 0,
    attackSpeed: 0,
    critChance: 0,
    critDamage: 0,
    healthRegen: 0.0008,
  },
}

const NAMES: Record<GearSlot, { forest: string[]; desert: string[] }> = {
  sword: {
    forest: ["Костяное копьё", "Рогатина вожака", "Ржавый наконечник", "Пика охотника"],
    desert: ["Песчаное копьё", "Жало скорпиона", "Пика бархана", "Зуб ящера"],
  },
  helmet: {
    forest: ["Шлем сечи", "Койф охотника", "Наголовье клыка", "Шишак вожака"],
    desert: ["Шлем дюны", "Койф караванщика", "Наголовье ящера", "Шишак бархана"],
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

const AMULET_NAMES: Record<RingKind, { forest: string[]; desert: string[] }> = {
  fortune: {
    forest: ["Амулет добычи", "Тотем трофея", "Клык удачи", "Сердце каравана"],
    desert: ["Амулет бархана", "Тотем миража", "Жало удачи", "Око каравана"],
  },
  fury: {
    forest: ["Амулет сечи", "Тотем клыка", "Клык ярости", "Сердце удара"],
    desert: ["Амулет жала", "Тотем скорпиона", "Жало бури", "Око ящера"],
  },
  ward: {
    forest: ["Амулет жилы", "Тотем мха", "Клык корня", "Сердце кости"],
    desert: ["Амулет панциря", "Тотем дюны", "Жало тени", "Око шкуры"],
  },
}

const RING_NAMES: Record<RingKind, { forest: string[]; desert: string[] }> = {
  fortune: {
    forest: ["Кольцо добычи", "Перстень каравана", "Обойма трофея", "Кольцо удачи"],
    desert: ["Кольцо бархана", "Перстень миража", "Обойма каравана", "Кольцо песка"],
  },
  fury: {
    forest: ["Кольцо сечи", "Перстень клыка", "Обойма удара", "Кольцо ярости"],
    desert: ["Кольцо жала", "Перстень скорпиона", "Обойма ящера", "Кольцо бури"],
  },
  ward: {
    forest: ["Кольцо жилы", "Перстень мха", "Обойма кости", "Кольцо корня"],
    desert: ["Кольцо панциря", "Перстень дюны", "Обойма шкуры", "Кольцо тени"],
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
  goldFind: 0,
  dropFind: 0,
  dustFind: 0,
}

export function emptyEquipped(): Equipped {
  return {
    sword: null,
    helmet: null,
    armor: null,
    chainmail: null,
    greaves: null,
    boots: null,
    shoulders: null,
    bracers: null,
    ring1: null,
    ring2: null,
    ring3: null,
    ring4: null,
    amulet1: null,
    amulet2: null,
  }
}

export function emptySlotEnchants(): SlotEnchants {
  return {
    sword: 0,
    helmet: 0,
    armor: 0,
    chainmail: 0,
    greaves: 0,
    boots: 0,
    shoulders: 0,
    bracers: 0,
    ring1: 0,
    ring2: 0,
    ring3: 0,
    ring4: 0,
    amulet1: 0,
    amulet2: 0,
  }
}

export function slotEnchantFactor(level: number): number {
  return 1 + SLOT_ENCHANT_PER_LEVEL * Math.max(0, Math.floor(level))
}

export function applySlotEnchant(stats: ItemStats, level: number): ItemStats {
  const factor = slotEnchantFactor(level)
  if (factor === 1) return stats
  return {
    attack: Math.round(stats.attack * factor),
    hp: Math.round(stats.hp * factor),
    armor: Math.round(stats.armor * factor),
    attackSpeed: stats.attackSpeed * factor,
    critChance: stats.critChance * factor,
    critDamage: stats.critDamage * factor,
    healthRegen: (stats.healthRegen ?? 0) * factor,
    goldFind: (stats.goldFind ?? 0) * factor,
    dropFind: (stats.dropFind ?? 0) * factor,
    dustFind: (stats.dustFind ?? 0) * factor,
  }
}

export function gearSlotOf(equip: EquipSlot): GearSlot {
  if (equip === "ring1" || equip === "ring2" || equip === "ring3" || equip === "ring4") return "ring"
  if (equip === "amulet1" || equip === "amulet2") return "amulet"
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
    goldFind: (a.goldFind ?? 0) + (b.goldFind ?? 0),
    dropFind: (a.dropFind ?? 0) + (b.dropFind ?? 0),
    dustFind: (a.dustFind ?? 0) + (b.dustFind ?? 0),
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
    goldFind: (a.goldFind ?? 0) - (b.goldFind ?? 0),
    dropFind: (a.dropFind ?? 0) - (b.dropFind ?? 0),
    dustFind: (a.dustFind ?? 0) - (b.dustFind ?? 0),
  }
}

export type ItemCompare = {
  slot: EquipSlot
  worn: Item | null
  delta: ItemStats
  score: number
}

export function jewelryKindOf(item: Item): RingKind {
  return item.ringKind ?? "ward"
}

export function analogSlot(item: Item, equipped: Equipped): EquipSlot | null {
  if (item.slot !== "ring" && item.slot !== "amulet") return null
  const slots = item.slot === "ring" ? RING_EQUIP : AMULET_EQUIP
  const kind = jewelryKindOf(item)
  const same = slots.filter((slot) => equipped[slot] && jewelryKindOf(equipped[slot]!) === kind)
  if (same.length === 0) return null
  return weakerOf(equipped, same)
}

export function compareToEquipped(item: Item, equipped: Equipped): ItemCompare {
  if (item.slot === "ring" || item.slot === "amulet") {
    const slot = analogSlot(item, equipped)
    if (!slot) {
      return {
        slot: targetSlot(item, equipped),
        worn: null,
        delta: ZERO_STATS,
        score: 0,
      }
    }
    const worn = equipped[slot]!
    return {
      slot,
      worn,
      delta: subtractStats(item, worn),
      score: itemScore(item) - itemScore(worn),
    }
  }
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

export function gearTotals(equipped: Equipped, enchants?: SlotEnchants): ItemStats {
  return EQUIP_SLOTS.reduce((sum, slot) => {
    const item = equipped[slot]
    if (!item) return sum
    const level = enchants?.[slot] ?? 0
    return addStats(sum, applySlotEnchant(item, level))
  }, ZERO_STATS)
}

export function itemScore(item: ItemStats): number {
  return (
    item.attack * 4 +
    item.hp * 0.45 +
    item.armor * 3.2 +
    item.attackSpeed * 80 +
    (item.healthRegen ?? 0) * 1800 +
    (item.goldFind ?? 0) * 30 +
    (item.dropFind ?? 0) * 50 +
    (item.dustFind ?? 0) * 30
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

export function pickRingKind(rng: Rng): RingKind {
  const index = Math.min(RING_KINDS.length - 1, Math.floor(rng() * RING_KINDS.length))
  return RING_KINDS[index]
}

function isJewelry(slot: GearSlot): boolean {
  return slot === "ring" || slot === "amulet"
}

function jewelryNames(slot: GearSlot, kind: RingKind) {
  return slot === "amulet" ? AMULET_NAMES[kind] : RING_NAMES[kind]
}

export function createItem(
  id: number,
  slot: GearSlot,
  tier: number,
  rarity: Rarity,
  rng: Rng,
  ringKind?: RingKind,
): Item {
  const safeTier = Math.max(1, Math.floor(tier))
  const factor = TIER_GROWTH ** (safeTier - 1) * RARITY_MULT[rarity]
  const kind = isJewelry(slot) ? (ringKind ?? pickRingKind(rng)) : undefined
  const base = kind ? RING_BASE[kind] : SLOT_BASE[slot]
  const biome = biomeOf(safeTier)
  const pool = kind ? jewelryNames(slot, kind)[biome] : NAMES[slot][biome]
  const name = pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))]
  return {
    id,
    slot,
    tier: safeTier,
    rarity,
    name,
    ringKind: kind,
    attack: rollStat(base.attack, factor, rng, false),
    hp: rollStat(base.hp, factor, rng, false),
    armor: rollStat(base.armor, factor, rng, false),
    attackSpeed: rollStat(base.attackSpeed, factor, rng, true),
    critChance: rollStat(base.critChance, factor, rng, true),
    critDamage: rollStat(base.critDamage, factor, rng, true),
    healthRegen: rollStat(base.healthRegen ?? 0, factor, rng, true, 4),
    goldFind: rollStat(base.goldFind ?? 0, factor, rng, true, 3),
    dropFind: rollStat(base.dropFind ?? 0, factor, rng, true, 3),
    dustFind: rollStat(base.dustFind ?? 0, factor, rng, true, 3),
  }
}

/** Deterministic midpoint item — used by balance tests and UI previews. */
export function meanItem(
  id: number,
  slot: GearSlot,
  tier: number,
  rarity: Rarity = "grey",
  ringKind: RingKind = "ward",
): Item {
  return createItem(id, slot, tier, rarity, () => 0.5, isJewelry(slot) ? ringKind : undefined)
}

export function coreSet(tier: number, rarity: Rarity = "grey"): Equipped {
  const equipped = emptyEquipped()
  const core: EquipSlot[] = [
    "sword",
    "helmet",
    "armor",
    "chainmail",
    "greaves",
    "boots",
    "shoulders",
    "bracers",
    "amulet1",
  ]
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

export function weakerOf(equipped: Equipped, slots: EquipSlot[]): EquipSlot {
  let worst = slots[0]
  for (const slot of slots) {
    const item = equipped[slot]
    if (!item) return slot
    const current = equipped[worst]
    if (!current || itemScore(item) <= itemScore(current)) worst = slot
  }
  return worst
}

export function weakerRing(equipped: Equipped): EquipSlot {
  return weakerOf(equipped, RING_EQUIP)
}

export function canWearIn(item: Item, slot: EquipSlot): boolean {
  return gearSlotOf(slot) === item.slot
}

export function targetSlot(item: Item, equipped: Equipped, preferred?: EquipSlot): EquipSlot {
  if (preferred && canWearIn(item, preferred)) return preferred
  if (item.slot === "ring") return pickJewelrySlot(item, equipped, RING_EQUIP)
  if (item.slot === "amulet") return pickJewelrySlot(item, equipped, AMULET_EQUIP)
  return item.slot as EquipSlot
}

function pickJewelrySlot(item: Item, equipped: Equipped, slots: EquipSlot[]): EquipSlot {
  const kind = item.ringKind ?? "ward"
  const same = slots.filter((slot) => equipped[slot]?.ringKind === kind)
  if (same.length > 0) return weakerOf(equipped, same)
  return slots.find((slot) => !equipped[slot]) ?? weakerOf(equipped, slots)
}

function fillJewelrySlots(
  next: Equipped,
  equipped: Equipped,
  inventory: Item[],
  gear: GearSlot,
  slots: EquipSlot[],
  wornIds: Set<number>,
  used: Set<number>,
) {
  const pool = [
    ...slots.map((slot) => equipped[slot]),
    ...inventory.filter((item) => item.slot === gear),
  ].filter((item): item is Item => item !== null)
  const unique = pool.filter((item, index, list) => list.findIndex((entry) => entry.id === item.id) === index)
  const want: Record<RingKind, number> = { fortune: 0, fury: 0, ward: 0 }
  for (const slot of slots) {
    const worn = equipped[slot]
    if (worn) want[jewelryKindOf(worn)] += 1
  }
  const chosen: Item[] = []
  for (const kind of RING_KINDS) {
    const take = want[kind]
    if (take <= 0) continue
    const ranked = unique
      .filter((item) => jewelryKindOf(item) === kind && !chosen.some((entry) => entry.id === item.id))
      .sort((a, b) => {
        const winner = betterItem(a, b, wornIds)
        if (winner === a) return -1
        if (winner === b) return 1
        return 0
      })
    chosen.push(...ranked.slice(0, take))
  }
  assignShared(next, equipped, slots, chosen, used)
}

function assignShared(
  next: Equipped,
  equipped: Equipped,
  slots: EquipSlot[],
  chosen: Item[],
  used: Set<number>,
) {
  for (const item of chosen) {
    const home = slots.find((slot) => equipped[slot]?.id === item.id)
    if (home) next[home] = item
  }
  for (const item of chosen) {
    if (slots.some((slot) => next[slot]?.id === item.id)) continue
    const empty = slots.find((slot) => !next[slot])
    if (empty) next[empty] = item
  }
  for (const slot of slots) {
    if (next[slot]) used.add(next[slot]!.id)
  }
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

  const shared = new Set<EquipSlot>([...RING_EQUIP, ...AMULET_EQUIP])
  for (const slot of EQUIP_SLOTS) {
    if (shared.has(slot)) continue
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

  fillJewelrySlots(next, equipped, inventory, "ring", RING_EQUIP, wornIds, used)
  fillJewelrySlots(next, equipped, inventory, "amulet", AMULET_EQUIP, wornIds, used)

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
