export type UpgradeId =
  | "attack"
  | "health"
  | "attackSpeed"
  | "critChance"
  | "critDamage"
  | "healthRegen"

export type Levels = Record<UpgradeId, number>

export type Biome = "forest" | "desert"

export type BeastKind =
  | "rat"
  | "wolf"
  | "snake"
  | "forestBoss"
  | "scorpion"
  | "worm"
  | "lizard"
  | "desertBoss"

export type FloatText = {
  id: number
  amount: number
  crit: boolean
  onto: "enemy" | "player"
}

export type GearSlot =
  | "sword"
  | "helmet"
  | "armor"
  | "chainmail"
  | "greaves"
  | "boots"
  | "shoulders"
  | "bracers"
  | "ring"
  | "amulet"

export type EquipSlot =
  | "sword"
  | "helmet"
  | "armor"
  | "chainmail"
  | "greaves"
  | "boots"
  | "shoulders"
  | "bracers"
  | "ring1"
  | "ring2"
  | "ring3"
  | "ring4"
  | "amulet1"
  | "amulet2"

export type Rarity = "grey" | "green" | "blue" | "purple" | "yellow" | "red"

/** fortune = gold/drops/dust, fury = attack/speed, ward = hp/regen. Rings and amulets. */
export type RingKind = "fortune" | "fury" | "ward"

export type ItemStats = {
  attack: number
  hp: number
  armor: number
  attackSpeed: number
  critChance: number
  critDamage: number
  healthRegen?: number
  goldFind?: number
  dropFind?: number
  dustFind?: number
}

export type Item = ItemStats & {
  id: number
  slot: GearSlot
  tier: number
  rarity: Rarity
  name: string
  ringKind?: RingKind
  locked?: boolean
}

export type Equipped = Record<EquipSlot, Item | null>

/** Per-equip-slot ranks. Each rank adds 5% of the worn item's stats. */
export type SlotEnchants = Record<EquipSlot, number>

export type LootFilter = {
  salvageRarities: Record<Rarity, boolean>
  salvageWorse: boolean
}

export type LootToast = {
  id: number
  item: Item | null
  droppedAt: number
  salvagedDust?: number
  bossDust?: number
}

export type GameState = {
  gold: number
  heroLevel: number
  xp: number
  skillPoints: number
  floor: number
  clearedFloor: number
  fightingBoss: boolean
  nextBoss: boolean
  enemyKind: BeastKind
  enemyHp: number
  playerHp: number
  levels: Levels
  lastHitAt: number
  /** Killing blow time; 0 while the berserker is up. */
  fatalAt: number
  lastEnemyHitAt: number
  /** Rat death clip start; 0 while the enemy is up. */
  enemyFatalAt: number
  nextPlayerHitAt: number
  nextEnemyHitAt: number
  kills: number
  hitSerial: number
  hurtSerial: number
  floats: FloatText[]
  notice: string | null
  equipped: Equipped
  slotEnchants: SlotEnchants
  inventory: Item[]
  itemSerial: number
  lootToasts: LootToast[]
  unseenLoot: number
  dust: number
  lootFilter: LootFilter
  bossStartedAt: number
  noticeUntil: number
  lastTickAt: number
}
