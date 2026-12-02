import type { BeastKind, Biome } from "./types.ts"

export function chapterOf(floor: number): number {
  return Math.ceil(Math.max(1, floor) / 10)
}

export function waveOf(floor: number): number {
  return ((Math.max(1, floor) - 1) % 10) + 1
}

export function biomeOf(floor: number): Biome {
  return chapterOf(floor) % 2 === 1 ? "forest" : "desert"
}

export function isBoss(floor: number): boolean {
  return waveOf(floor) === 10
}

export function biomeName(biome: Biome): string {
  return biome === "forest" ? "Первобытные леса" : "Выжженные пески"
}

export function floorLabel(floor: number): string {
  return `${biomeName(biomeOf(floor))} ${chapterOf(floor)}-${waveOf(floor)}`
}

const FOREST: { name: string; kind: BeastKind }[] = [
  { name: "Лесная крыса", kind: "rat" },
  { name: "Серый волк", kind: "wolf" },
  { name: "Бурый медведь", kind: "bear" },
]

const DESERT: { name: string; kind: BeastKind }[] = [
  { name: "Песчаный скорпион", kind: "scorpion" },
  { name: "Дюнный червь", kind: "worm" },
  { name: "Ящер барханов", kind: "lizard" },
]

export function enemyOf(floor: number): { name: string; kind: BeastKind; boss: boolean } {
  const wave = waveOf(floor)
  const biome = biomeOf(floor)
  if (wave === 10) {
    return biome === "forest"
      ? { name: "Хозяин чащи", kind: "forestBoss", boss: true }
      : { name: "Царь дюн", kind: "desertBoss", boss: true }
  }
  const pack = biome === "forest" ? FOREST : DESERT
  const entry = pack[(wave - 1) % pack.length]
  return { ...entry, boss: false }
}
