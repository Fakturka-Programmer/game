export type UpgradeId = "attack" | "health" | "critChance" | "critDamage"

export type Levels = Record<UpgradeId, number>

export type Biome = "forest" | "desert"

export type BeastKind =
  | "rat"
  | "wolf"
  | "bear"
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

export type GameState = {
  gold: number
  floor: number
  fightingBoss: boolean
  nextBoss: boolean
  enemyKind: BeastKind
  enemyHp: number
  playerHp: number
  levels: Levels
  lastHitAt: number
  nextEnemyHitAt: number
  kills: number
  hitSerial: number
  hurtSerial: number
  floats: FloatText[]
  notice: string | null
}
