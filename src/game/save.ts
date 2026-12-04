import { enemyMaxHp, SLOT_ENCHANT_CAP } from "./balance.ts"
import { emptyLootFilter } from "./dust.ts"
import { emptyEquipped, emptySlotEnchants, EQUIP_SLOTS, GEAR_SLOTS, RING_KINDS } from "./items.ts"
import { pickEnemyKind } from "./world.ts"
import { freshState } from "./reducer.ts"
import { playerCombat } from "./stats.ts"
import { RARITIES } from "./rarity.ts"
import type {
  BeastKind,
  EquipSlot,
  Equipped,
  GearSlot,
  GameState,
  Item,
  Levels,
  LootFilter,
  Rarity,
  RingKind,
  SlotEnchants,
} from "./types.ts"

const KEY = "gnev-kurgana-v6"
const LEGACY = [
  "gnev-kurgana-v5",
  "gnev-kurgana-v4",
  "gnev-kurgana-v3",
  "gnev-kurgana-v2",
  "gnev-kurgana-v1",
]

type Persisted = {
  gold: number
  heroLevel?: number
  xp?: number
  skillPoints?: number
  floor: number
  clearedFloor?: number
  fightingBoss: boolean
  nextBoss: boolean
  enemyKind: BeastKind
  enemyHp: number
  playerHp: number
  levels: Levels
  lastHitAt: number
  lastEnemyHitAt?: number
  nextPlayerHitAt: number
  nextEnemyHitAt: number
  kills: number
  equipped: Equipped
  slotEnchants?: SlotEnchants
  inventory: Item[]
  itemSerial: number
  unseenLoot: number
  dust?: number
  lootFilter?: LootFilter
  bossStartedAt?: number
  savedAt: number
}

export function readSave(): GameState {
  if (typeof localStorage === "undefined") return freshState()
  try {
    const current = localStorage.getItem(KEY)
    const raw = current ?? LEGACY.map((key) => localStorage.getItem(key)).find(Boolean)
    if (!raw) return freshState()
    const persisted = asPersisted(JSON.parse(raw), current == null)
    if (!persisted) return brokenSave()
    return stateFromPersisted(persisted)
  } catch {
    return brokenSave()
  }
}

export function writeSave(state: GameState): void {
  if (typeof localStorage === "undefined") return
  const dying = state.fatalAt > 0 || state.playerHp <= 0
  const combat = playerCombat(state)
  const fightingBoss = dying ? false : state.fightingBoss
  const maxEnemy = enemyMaxHp(state.floor, fightingBoss)
  const enemyHp =
    dying && state.fightingBoss
      ? enemyMaxHp(state.floor, false)
      : state.enemyHp <= 0 || state.enemyFatalAt > 0
        ? maxEnemy
        : state.enemyHp
  const playerHp = dying ? combat.maxHp : state.playerHp
  const payload: Persisted = {
    gold: state.gold,
    heroLevel: state.heroLevel,
    xp: state.xp,
    skillPoints: state.skillPoints,
    floor: state.floor,
    clearedFloor: state.clearedFloor,
    fightingBoss,
    nextBoss: dying ? false : state.nextBoss,
    enemyKind: state.enemyKind,
    enemyHp,
    playerHp,
    levels: state.levels,
    lastHitAt: state.lastHitAt,
    lastEnemyHitAt: state.lastEnemyHitAt,
    nextPlayerHitAt: state.nextPlayerHitAt,
    nextEnemyHitAt: state.nextEnemyHitAt,
    kills: state.kills,
    equipped: state.equipped,
    slotEnchants: state.slotEnchants,
    inventory: state.inventory,
    itemSerial: state.itemSerial,
    unseenLoot: state.unseenLoot,
    dust: state.dust,
    lootFilter: state.lootFilter,
    bossStartedAt: fightingBoss ? state.bossStartedAt : 0,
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
    for (const key of LEGACY) localStorage.removeItem(key)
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
  const combat = playerCombat({
    levels: data.levels,
    equipped: data.equipped,
    slotEnchants: data.slotEnchants ?? emptySlotEnchants(),
  })
  const maxPlayer = combat.maxHp
  return {
    gold: Math.max(0, data.gold),
    heroLevel: Math.max(1, Math.floor(data.heroLevel ?? 1)),
    xp: Math.max(0, Math.floor(data.xp ?? 0)),
    skillPoints: Math.max(0, Math.floor(data.skillPoints ?? 0)),
    floor,
    clearedFloor: Math.max(floor, Math.floor(data.clearedFloor ?? floor)),
    fightingBoss: boss,
    nextBoss: data.nextBoss,
    enemyKind: data.enemyKind,
    enemyHp: Math.min(maxEnemy, Math.max(1, data.enemyHp)),
    playerHp: Math.min(maxPlayer, Math.max(1, data.playerHp)),
    levels: data.levels,
    lastHitAt: data.lastHitAt,
    fatalAt: 0,
    lastEnemyHitAt: data.lastEnemyHitAt ?? 0,
    enemyFatalAt: 0,
    nextPlayerHitAt: data.nextPlayerHitAt,
    nextEnemyHitAt: data.nextEnemyHitAt,
    kills: Math.max(0, Math.floor(data.kills)),
    hitSerial: 0,
    hurtSerial: 0,
    floats: [],
    notice: null,
    equipped: data.equipped,
    slotEnchants: data.slotEnchants ?? emptySlotEnchants(),
    inventory: data.inventory,
    itemSerial: Math.max(1, Math.floor(data.itemSerial)),
    lootToasts: [],
    unseenLoot: Math.max(0, Math.floor(data.unseenLoot)),
    dust: Math.max(0, Math.floor(data.dust ?? 0)),
    lootFilter: data.lootFilter ?? emptyLootFilter(),
    bossStartedAt: boss ? Math.max(0, data.bossStartedAt ?? 0) : 0,
    noticeUntil: 0,
    lastTickAt: 0,
  }
}

function asPersisted(value: unknown, convertFlatRegen = false): Persisted | null {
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
    heroLevel: asFinite(data.heroLevel) ?? undefined,
    xp: asFinite(data.xp) ?? undefined,
    skillPoints: asFinite(data.skillPoints) ?? undefined,
    floor,
    clearedFloor: asFinite(data.clearedFloor) ?? undefined,
    fightingBoss: data.fightingBoss === true,
    nextBoss: data.nextBoss === true,
    enemyKind: asBeastKind(data.enemyKind) ?? pickEnemyKind(floor, Math.random),
    enemyHp,
    playerHp,
    levels,
    lastHitAt: asFinite(data.lastHitAt) ?? 0,
    lastEnemyHitAt: asFinite(data.lastEnemyHitAt) ?? 0,
    nextPlayerHitAt: asFinite(data.nextPlayerHitAt) ?? 0,
    nextEnemyHitAt: asFinite(data.nextEnemyHitAt) ?? 0,
    kills: asFinite(data.kills) ?? 0,
    equipped: asEquipped(data.equipped, convertFlatRegen),
    slotEnchants: asSlotEnchants(data.slotEnchants),
    inventory: asItemList(data.inventory, convertFlatRegen),
    itemSerial: Math.max(1, asFinite(data.itemSerial) ?? 1),
    unseenLoot: Math.max(0, asFinite(data.unseenLoot) ?? 0),
    dust: Math.max(0, asFinite(data.dust) ?? 0),
    lootFilter: asLootFilter(data.lootFilter),
    bossStartedAt: asFinite(data.bossStartedAt) ?? undefined,
    savedAt,
  }
}

function asLootFilter(value: unknown): LootFilter {
  const empty = emptyLootFilter()
  if (!value || typeof value !== "object") return empty
  const data = value as Record<string, unknown>
  const rarities = data.salvageRarities
  const salvageRarities = { ...empty.salvageRarities }
  if (rarities && typeof rarities === "object") {
    const record = rarities as Record<string, unknown>
    for (const rarity of RARITIES) {
      salvageRarities[rarity] = record[rarity] === true
    }
  }
  return {
    salvageRarities,
    salvageWorse: data.salvageWorse === true,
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
    attackSpeed: Math.max(0, Math.floor(asFinite(levels.attackSpeed) ?? 0)),
    critChance: Math.max(0, Math.floor(critChance)),
    critDamage: Math.max(0, Math.floor(critDamage)),
    healthRegen: Math.max(0, Math.floor(asFinite(levels.healthRegen) ?? 0)),
  }
}

function asSlotEnchants(value: unknown): SlotEnchants {
  const next = emptySlotEnchants()
  if (!value || typeof value !== "object") return next
  const data = value as Record<string, unknown>
  for (const slot of EQUIP_SLOTS) {
    const rank = asFinite(data[slot])
    next[slot] = rank === null ? 0 : Math.max(0, Math.min(SLOT_ENCHANT_CAP, Math.floor(rank)))
  }
  return next
}

function asEquipped(value: unknown, convertFlatRegen = false): Equipped {
  const empty = emptyEquipped()
  if (!value || typeof value !== "object") return empty
  const data = value as Record<string, unknown>
  const next = emptyEquipped()
  for (const slot of Object.keys(empty) as EquipSlot[]) {
    next[slot] = asItem(data[slot], convertFlatRegen)
  }
  if (!next.amulet1) next.amulet1 = asItem(data.amulet, convertFlatRegen)
  return next
}

function asItemList(value: unknown, convertFlatRegen = false): Item[] {
  if (!Array.isArray(value)) return []
  return value.map((item) => asItem(item, convertFlatRegen)).filter((item): item is Item => item !== null)
}

function asItem(value: unknown, convertFlatRegen = false): Item | null {
  if (!value || typeof value !== "object") return null
  const data = value as Record<string, unknown>
  const id = asFinite(data.id)
  const tier = asFinite(data.tier)
  const slot = asGearSlot(data.slot)
  const rarity = asRarity(data.rarity)
  const name = typeof data.name === "string" ? data.name : null
  const attack = asFinite(data.attack)
  const hp = asFinite(data.hp)
  const armor = asFinite(data.armor)
  const critChance = asFinite(data.critChance)
  const critDamage = asFinite(data.critDamage)
  const attackSpeed = asFinite(data.attackSpeed) ?? 0
  if (
    id === null ||
    tier === null ||
    !slot ||
    !rarity ||
    !name ||
    attack === null ||
    hp === null ||
    armor === null ||
    critChance === null ||
    critDamage === null
  ) {
    return null
  }
  return {
    id,
    slot,
    tier: Math.max(1, Math.floor(tier)),
    rarity,
    name,
    attack: Math.max(0, Math.floor(attack)),
    hp: Math.max(0, Math.floor(hp)),
    armor: Math.max(0, Math.floor(armor)),
    attackSpeed: Math.max(0, attackSpeed),
    critChance: Math.max(0, critChance),
    critDamage: Math.max(0, critDamage),
    healthRegen: migrateItemRegen(asFinite(data.healthRegen) ?? 0, convertFlatRegen),
    goldFind: Math.max(0, asFinite(data.goldFind) ?? 0),
    dropFind: Math.max(0, asFinite(data.dropFind) ?? 0),
    dustFind: Math.max(0, asFinite(data.dustFind) ?? 0),
    ringKind: slot === "ring" || slot === "amulet" ? asRingKind(data.ringKind, data) : undefined,
    locked: data.locked === true,
  }
}

function asRingKind(value: unknown, data: Record<string, unknown>): RingKind {
  if (typeof value === "string" && (RING_KINDS as string[]).includes(value)) return value as RingKind
  if ((asFinite(data.goldFind) ?? 0) > 0 || (asFinite(data.dropFind) ?? 0) > 0) return "fortune"
  if ((asFinite(data.attack) ?? 0) > 0 || (asFinite(data.attackSpeed) ?? 0) > 0) return "fury"
  return "ward"
}

function migrateItemRegen(value: number, convertFlat: boolean): number {
  const raw = Math.max(0, value)
  if (!convertFlat) return raw
  return raw / 130
}

function asGearSlot(value: unknown): GearSlot | null {
  return typeof value === "string" && (GEAR_SLOTS as string[]).includes(value)
    ? (value as GearSlot)
    : null
}

const RARITY_FROM_SAVE: Record<string, Rarity> = {
  grey: "grey",
  green: "green",
  blue: "blue",
  purple: "purple",
  yellow: "yellow",
  red: "red",
  common: "grey",
  uncommon: "green",
  rare: "blue",
}

function asRarity(value: unknown): Rarity | null {
  return typeof value === "string" ? (RARITY_FROM_SAVE[value] ?? null) : null
}

function asFinite(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null
}

const KINDS: BeastKind[] = ["rat", "wolf", "snake", "scorpion", "worm", "lizard"]

function asBeastKind(value: unknown): BeastKind | null {
  if (value === "bear") return "snake"
  return typeof value === "string" && (KINDS as string[]).includes(value)
    ? (value as BeastKind)
    : null
}
