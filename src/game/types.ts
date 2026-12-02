export type UpgradeId = "attack" | "critChance" | "critDamage"

export type Levels = Record<UpgradeId, number>

export type FloatText = {
  id: number
  amount: number
  crit: boolean
}

export type GameState = {
  gold: number
  stage: number
  enemyHp: number
  levels: Levels
  lastHitAt: number
  holdStage: boolean
  kills: number
  hitSerial: number
  floats: FloatText[]
  notice: string | null
}
