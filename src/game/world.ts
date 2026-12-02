import type { BeastKind, Biome } from "./types.ts"

export type EnemyEntry = { name: string; kind: BeastKind }

export function chapterOf(floor: number): number {
  return Math.ceil(Math.max(1, floor) / 10)
}

export function waveOf(floor: number): number {
  return ((Math.max(1, floor) - 1) % 10) + 1
}

export function biomeOf(floor: number): Biome {
  return chapterOf(floor) % 2 === 1 ? "forest" : "desert"
}

export function biomeName(biome: Biome): string {
  return biome === "forest" ? "Первобытные леса" : "Выжженные пески"
}

export function floorLabel(floor: number): string {
  return `${biomeName(biomeOf(floor))} ${chapterOf(floor)}-${waveOf(floor)}`
}

export const FOREST: EnemyEntry[] = [
  { name: "Лесная крыса", kind: "rat" },
  { name: "Серый волк", kind: "wolf" },
  { name: "Бурый медведь", kind: "bear" },
]

export const DESERT: EnemyEntry[] = [
  { name: "Песчаный скорпион", kind: "scorpion" },
  { name: "Дюнный червь", kind: "worm" },
  { name: "Ящер барханов", kind: "lizard" },
]

export function poolOf(floor: number): EnemyEntry[] {
  return biomeOf(floor) === "forest" ? FOREST : DESERT
}

export function pickEnemyKind(
  floor: number,
  rng: () => number,
  exclude?: BeastKind,
): BeastKind {
  const pack = poolOf(floor)
  const options = exclude ? pack.filter((entry) => entry.kind !== exclude) : pack
  const list = options.length > 0 ? options : pack
  const index = Math.min(list.length - 1, Math.floor(rng() * list.length))
  return list[index].kind
}

export function describeEnemy(
  kind: BeastKind,
  boss: boolean,
): { name: string; kind: BeastKind; boss: boolean } {
  const entry =
    FOREST.find((item) => item.kind === kind) ??
    DESERT.find((item) => item.kind === kind)
  const name = entry?.name ?? "Зверь"
  if (!boss) return { name, kind, boss: false }
  return { name: `Босс · ${name}`, kind, boss: true }
}
