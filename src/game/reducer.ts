import {
  UPGRADE_CAPS,
  INVENTORY_CAP,
  slotEnchantCost,
  LOOT_TOAST_MS,
  dropChance,
  enemyDamage,
  enemyInterval,
  enemyMaxHp,
  goldReward,
  incomingDamage,
  playerMaxHp,
  BOSS_FAIL_NOTICE_MS,
  BOSS_TIMER_MS,
  LEVEL_NOTICE_MS,
} from "./balance.ts"
import { ru } from "./content.ts"
import {
  bagSalvageDust,
  canCraftRarity,
  craftCost,
  emptyLootFilter,
  farmKillDust,
  rollBossDust,
  salvageDust,
  shouldAutoSalvage,
} from "./dust.ts"
import {
  bestLoadout,
  createItem,
  emptyEquipped,
  emptySlotEnchants,
  gearTotals,
  loadoutChanged,
  pickGearSlot,
  targetSlot,
} from "./items.ts"
import { dropLuck, pickRarity } from "./rarity.ts"
import {
  berserkerNextHitAfterKill,
  berserkerPostKillDelayMs,
  deathPhase,
  hpWhileDown,
  reviveReadyAt,
} from "./berserker.ts"
import { applyXp, skillCost, totalSkillPurchases, xpFromKill } from "./progress.ts"
import { ratDeathDoneAt } from "./rat.ts"
import { snakeDeathDoneAt } from "./snake.ts"
import { playerCombat } from "./stats.ts"
import { pickEnemyKind } from "./world.ts"
import type { EquipSlot, GameState, Item, Rarity, UpgradeId } from "./types.ts"

export type Action =
  | { type: "tick"; now: number }
  | { type: "challenge-boss"; now: number }
  | { type: "toggle-next" }
  | { type: "retreat-boss"; now: number }
  | { type: "travel"; floor: number; now: number }
  | { type: "buy"; id: UpgradeId }
  | { type: "equip"; id: number; slot?: EquipSlot }
  | { type: "equip-best" }
  | { type: "unequip"; slot: EquipSlot }
  | { type: "salvage"; id: number }
  | { type: "salvage-all" }
  | { type: "toggle-lock"; id: number }
  | { type: "toggle-filter-rarity"; rarity: Rarity }
  | { type: "toggle-filter-worse" }
  | { type: "craft"; rarity: Rarity; tier: number; now: number }
  | { type: "enchant-slot"; slot: EquipSlot }
  | { type: "seen-loot" }
  | { type: "dismiss" }
  | { type: "reset" }

type Rng = () => number

function usesDeathClip(kind: GameState["enemyKind"]): boolean {
  return kind === "rat" || kind === "snake"
}

function enemyDeathDoneAt(kind: GameState["enemyKind"], fatalAt: number): number {
  return kind === "snake" ? snakeDeathDoneAt(fatalAt) : ratDeathDoneAt(fatalAt)
}

export function freshState(rng: Rng = Math.random): GameState {
  return {
    gold: 0,
    heroLevel: 1,
    xp: 0,
    skillPoints: 0,
    floor: 1,
    clearedFloor: 1,
    fightingBoss: false,
    nextBoss: false,
    enemyKind: pickEnemyKind(1, rng),
    enemyHp: enemyMaxHp(1, false),
    playerHp: playerMaxHp(0),
    levels: { attack: 0, health: 0, attackSpeed: 0, critChance: 0, critDamage: 0, healthRegen: 0 },
    lastHitAt: 0,
    fatalAt: 0,
    lastEnemyHitAt: 0,
    enemyFatalAt: 0,
    nextPlayerHitAt: 0,
    nextEnemyHitAt: 0,
    kills: 0,
    hitSerial: 0,
    hurtSerial: 0,
    floats: [],
    notice: null,
    equipped: emptyEquipped(),
    slotEnchants: emptySlotEnchants(),
    inventory: [],
    itemSerial: 1,
    lootToasts: [],
    unseenLoot: 0,
    dust: 0,
    lootFilter: emptyLootFilter(),
    bossStartedAt: 0,
    noticeUntil: 0,
    lastTickAt: 0,
  }
}

export function reduce(state: GameState, action: Action, rng: Rng = Math.random): GameState {
  switch (action.type) {
    case "tick":
      return tick(state, action.now, rng)
    case "challenge-boss":
      return challengeBoss(state, action.now, rng)
    case "toggle-next":
      if (!state.fightingBoss) return state
      return { ...state, nextBoss: !state.nextBoss }
    case "retreat-boss":
      return retreatBoss(state, action.now, rng)
    case "travel":
      return travel(state, action.floor, action.now, rng)
    case "buy":
      return buy(state, action.id)
    case "equip":
      return equipItem(state, action.id, action.slot)
    case "equip-best":
      return equipBest(state)
    case "unequip":
      return unequipSlot(state, action.slot)
    case "salvage":
      return salvageOne(state, action.id)
    case "salvage-all":
      return salvageAll(state)
    case "toggle-lock":
      return toggleLock(state, action.id)
    case "toggle-filter-rarity":
      return {
        ...state,
        lootFilter: {
          ...state.lootFilter,
          salvageRarities: {
            ...state.lootFilter.salvageRarities,
            [action.rarity]: !state.lootFilter.salvageRarities[action.rarity],
          },
        },
      }
    case "toggle-filter-worse":
      return { ...state, lootFilter: { ...state.lootFilter, salvageWorse: !state.lootFilter.salvageWorse } }
    case "enchant-slot":
      return enchantSlot(state, action.slot)
    case "craft":
      return craftItem(state, action.rarity, action.tier, action.now, rng)
    case "seen-loot":
      if (state.unseenLoot === 0) return state
      return { ...state, unseenLoot: 0 }
    case "dismiss":
      if (state.notice === null) return state
      return { ...state, notice: null, noticeUntil: 0 }
    case "reset":
      return freshState(rng)
    default:
      return state
  }
}

function buy(state: GameState, id: UpgradeId): GameState {
  if (id === "critChance" || id === "critDamage") return state
  const level = state.levels[id]
  if (level >= UPGRADE_CAPS[id]) return state
  const cost = skillCost(totalSkillPurchases(state.levels))
  if (state.skillPoints < cost) return state
  const levels = { ...state.levels, [id]: level + 1 }
  let playerHp = state.playerHp
  if (id === "health") {
    if (state.fatalAt > 0 || playerHp <= 0) {
      playerHp = 0
    } else {
      const gained = playerMaxHp(level + 1) - playerMaxHp(level)
      const maxHp = playerCombat({ ...state, levels }).maxHp
      playerHp = Math.min(maxHp, playerHp + gained)
    }
  }
  return { ...state, skillPoints: state.skillPoints - cost, levels, playerHp }
}

function spawnEngageDelayMs(interval: number): number {
  return Math.min(280, Math.round(interval * 0.35))
}

function nextPlayerHitAfterSpawn(
  interval: number,
  lastHitAt: number,
  now: number,
  existingNext: number,
  extra: Partial<GameState>,
): number {
  const cycle = berserkerPostKillDelayMs(interval)
  if (typeof extra.kills === "number") return berserkerNextHitAfterKill(lastHitAt, now, interval)
  if (existingNext > now && (lastHitAt <= 0 || existingNext - lastHitAt >= interval)) {
    return existingNext
  }
  if (lastHitAt > 0) {
    const ready = lastHitAt + cycle
    if (ready > now) return ready
  }
  return now + spawnEngageDelayMs(interval)
}

function spawn(
  state: GameState,
  floor: number,
  fightingBoss: boolean,
  now: number,
  rng: Rng,
  extra: Partial<GameState> = {},
): GameState {
  const combat = playerCombat({ ...state, ...extra })
  const exclude = extra.enemyKind ? undefined : state.enemyKind
  const enemyKind = extra.enemyKind ?? pickEnemyKind(floor, rng, exclude)
  const enteringBoss = fightingBoss && !state.fightingBoss
  const stageChange = floor !== state.floor
  const playerHp =
    extra.playerHp ??
    (enteringBoss || stageChange ? combat.maxHp : Math.min(combat.maxHp, state.playerHp))
  return {
    ...state,
    ...extra,
    floor,
    fightingBoss,
    enemyKind,
    enemyHp: enemyMaxHp(floor, fightingBoss),
    nextPlayerHitAt: nextPlayerHitAfterSpawn(
      combat.interval,
      extra.lastHitAt ?? state.lastHitAt,
      now,
      extra.nextPlayerHitAt ?? state.nextPlayerHitAt,
      extra,
    ),
    nextEnemyHitAt: now + enemyInterval(floor, fightingBoss),
    lastEnemyHitAt: extra.lastEnemyHitAt ?? 0,
    enemyFatalAt: extra.enemyFatalAt ?? 0,
    floats: [],
    playerHp,
    fatalAt: extra.fatalAt ?? 0,
    bossStartedAt: fightingBoss ? extra.bossStartedAt ?? now : 0,
  }
}

function challengeBoss(state: GameState, now: number, rng: Rng): GameState {
  if (state.fightingBoss || state.fatalAt > 0 || state.enemyFatalAt > 0) return state
  return spawn(state, state.floor, true, now, rng)
}

function retreatBoss(state: GameState, now: number, rng: Rng): GameState {
  if (!state.fightingBoss || state.fatalAt > 0 || state.enemyFatalAt > 0) return state
  return spawn(state, state.floor, false, now, rng, { notice: null })
}

function travel(state: GameState, floor: number, now: number, rng: Rng): GameState {
  if (state.fatalAt > 0 || state.enemyFatalAt > 0) return state
  const dest = Math.max(1, Math.min(state.clearedFloor, Math.floor(floor)))
  if (dest === state.floor && !state.fightingBoss) return state
  return spawn(state, dest, false, now, rng, { notice: null, nextBoss: false })
}

function tick(state: GameState, now: number, rng: Rng): GameState {
  let next = expireLootToasts(state, now)
  next = expireNotice(next, now)
  if (next.fatalAt > 0) {
    next = recoverWhileDown(next, now, rng)
    if (now >= reviveReadyAt(next.fatalAt)) return finishRevive(next, now, rng)
    return { ...next, lastTickAt: now }
  }
  if (next.enemyFatalAt > 0) {
    if (now >= enemyDeathDoneAt(next.enemyKind, next.enemyFatalAt)) return finishEnemyKill(next, now, rng)
    return { ...next, lastTickAt: now }
  }
  if (
    next.fightingBoss &&
    next.bossStartedAt > 0 &&
    now >= next.bossStartedAt + BOSS_TIMER_MS
  ) {
    return failBossTimer(next, now, rng)
  }
  next = applyRegen(next, now)
  const combat = playerCombat(next)
  if (next.nextPlayerHitAt === 0) {
    next = { ...next, nextPlayerHitAt: now + combat.interval }
  }
  if (next.nextEnemyHitAt === 0) {
    next = { ...next, nextEnemyHitAt: now + enemyInterval(next.floor, next.fightingBoss) }
  }
  if (now >= next.nextPlayerHitAt && next.playerHp > 0) next = strike(next, now, rng)
  if (now >= next.nextEnemyHitAt && next.playerHp > 0 && next.enemyHp > 0) next = enemyStrike(next, now)
  return { ...next, lastTickAt: now }
}

function expireNotice(state: GameState, now: number): GameState {
  if (state.notice === null || state.noticeUntil <= 0 || now < state.noticeUntil) return state
  return { ...state, notice: null, noticeUntil: 0 }
}

function applyRegen(state: GameState, now: number): GameState {
  const combat = playerCombat(state)
  if (combat.regen <= 0 || state.playerHp <= 0 || state.fatalAt > 0) {
    return { ...state, lastTickAt: now }
  }
  const last = state.lastTickAt > 0 ? state.lastTickAt : now
  const dt = Math.min(1_000, Math.max(0, now - last))
  if (dt <= 0) return { ...state, lastTickAt: now }
  const playerHp = Math.min(combat.maxHp, state.playerHp + combat.regen * (dt / 1000))
  return { ...state, playerHp, lastTickAt: now }
}

function failBossTimer(state: GameState, now: number, rng: Rng): GameState {
  return spawn(state, state.floor, false, now, rng, {
    notice: "Не успел убить босса. Возврат на фарм.",
    noticeUntil: now + BOSS_FAIL_NOTICE_MS,
    nextBoss: false,
  })
}

function strike(state: GameState, now: number, rng: Rng): GameState {
  const combat = playerCombat(state)
  const crit = rng() < combat.critChance
  const raw = combat.attack * (crit ? combat.critMultiplier : 1)
  const amount = Math.max(1, Math.round(raw))
  const nextSerial = state.hitSerial + 1
  const struck: GameState = {
    ...state,
    enemyHp: state.enemyHp - amount,
    lastHitAt: now,
    nextPlayerHitAt: now + combat.interval,
    hitSerial: nextSerial,
    floats: [...state.floats, { id: nextSerial, amount, crit, onto: "enemy" as const }].slice(-6),
  }
  if (struck.enemyHp > 0) return struck
  if (usesDeathClip(state.enemyKind)) {
    return { ...struck, enemyHp: 0, enemyFatalAt: now, nextPlayerHitAt: now + 60_000 }
  }
  return finishEnemyKill(struck, now, rng)
}

function finishEnemyKill(state: GameState, now: number, rng: Rng): GameState {
  const drops = collectDrops(state, now, rng)
  const find = gearTotals(state.equipped, state.slotEnchants)
  const gold = state.gold + goldReward(state.floor, state.fightingBoss, find.goldFind ?? 0)
  const kills = state.kills + 1
  const progress = applyXp(state, xpFromKill(state.floor, state.fightingBoss))
  const leveled = progress.heroLevel > state.heroLevel
  const levelNotice = leveled
    ? `Уровень ${progress.heroLevel}. Очков навыка: ${progress.skillPoints}`
    : null
  const extra: Partial<GameState> = {
    gold,
    kills,
    ...progress,
    lastHitAt: state.lastHitAt,
    notice: levelNotice ?? drops.notice,
    noticeUntil: leveled ? now + LEVEL_NOTICE_MS : 0,
    inventory: drops.inventory,
    itemSerial: drops.itemSerial,
    lootToasts: drops.lootToasts,
    unseenLoot: drops.unseenLoot,
    dust: drops.dust,
  }
  if (!state.fightingBoss) {
    return spawn(state, state.floor, false, now, rng, extra)
  }

  const frontier = state.floor >= state.clearedFloor
  const clearedFloor = frontier ? state.floor + 1 : state.clearedFloor
  const withClear = { ...extra, clearedFloor }
  if (!frontier) {
    if (state.nextBoss && state.floor + 1 <= clearedFloor) {
      return spawn(state, state.floor + 1, true, now, rng, withClear)
    }
    return spawn(state, state.floor, false, now, rng, withClear)
  }
  const floor = state.floor + 1
  if (state.nextBoss) {
    return spawn(state, floor, true, now, rng, withClear)
  }
  return spawn(state, floor, false, now, rng, withClear)
}

function expireLootToasts(state: GameState, now: number): GameState {
  const live = state.lootToasts.filter((toast) => now - toast.droppedAt < LOOT_TOAST_MS)
  if (live.length === state.lootToasts.length) return state
  return { ...state, lootToasts: live }
}

function collectDrops(state: GameState, now: number, rng: Rng): Pick<
  GameState,
  "inventory" | "itemSerial" | "lootToasts" | "unseenLoot" | "notice" | "dust"
> {
  const rolled: Item[] = []
  let serial = state.itemSerial

  const rollOne = () => {
    const item = createItem(
      serial,
      pickGearSlot(rng),
      state.floor,
      pickRarity(state.floor, false, dropLuck(state.levels), rng),
      rng,
    )
    serial += 1
    rolled.push(item)
  }

  let inventory = state.inventory
  let dust = state.dust
  const kept: Item[] = []
  const toasts: GameState["lootToasts"] = []
  let discarded = false

  const find = gearTotals(state.equipped, state.slotEnchants)
  if (state.fightingBoss) {
    const gained = Math.max(
      1,
      Math.round(rollBossDust(state.floor, dropLuck(state.levels), rng) * (1 + (find.dustFind ?? 0))),
    )
    dust += gained
    toasts.push({ id: serial, item: null, droppedAt: now, bossDust: gained })
    serial += 1
  } else {
    dust += farmKillDust(state.floor, find.dustFind ?? 0)
    if (rng() < dropChance(find.dropFind ?? 0)) rollOne()
  }

  for (const item of rolled) {
    if (shouldAutoSalvage(item, state.equipped, state.lootFilter)) {
      const gained = salvageDust(item)
      dust += gained
      toasts.push({ id: item.id, item, droppedAt: now, salvagedDust: gained })
      continue
    }
    if (inventory.length >= INVENTORY_CAP) {
      discarded = true
      continue
    }
    inventory = [...inventory, item]
    kept.push(item)
    toasts.push({ id: item.id, item, droppedAt: now })
  }
  return {
    inventory,
    itemSerial: serial,
    lootToasts: [...state.lootToasts, ...toasts].slice(-4),
    unseenLoot: state.unseenLoot + kept.length,
    notice: discarded ? "Сумка полна. Добыча пропала." : null,
    dust,
  }
}

function salvageOne(state: GameState, id: number): GameState {
  const item = state.inventory.find((entry) => entry.id === id)
  if (!item || item.locked) return state
  return {
    ...state,
    inventory: state.inventory.filter((entry) => entry.id !== id),
    dust: state.dust + salvageDust(item),
    notice: `Распылено · +${salvageDust(item)} пыли`,
  }
}

function salvageAll(state: GameState): GameState {
  const dump = state.inventory.filter((item) => !item.locked)
  if (dump.length === 0) return state
  const kept = state.inventory.filter((item) => item.locked)
  const gained = bagSalvageDust(dump)
  return {
    ...state,
    inventory: kept,
    dust: state.dust + gained,
    notice: `Распылено ${dump.length} ${ru(dump.length, "вещь", "вещи", "вещей")} · +${gained} пыли`,
  }
}

function toggleLock(state: GameState, id: number): GameState {
  const index = state.inventory.findIndex((item) => item.id === id)
  if (index < 0) return state
  const inventory = state.inventory.map((item) =>
    item.id === id ? { ...item, locked: !item.locked } : item,
  )
  return { ...state, inventory }
}

function craftItem(state: GameState, rarity: Rarity, tier: number, now: number, rng: Rng): GameState {
  const safeTier = Math.max(1, Math.min(state.clearedFloor, Math.floor(tier)))
  if (!canCraftRarity(rarity, safeTier)) {
    return { ...state, notice: "Эта редкость ещё закрыта на выбранном ярусе." }
  }
  const cost = craftCost(rarity, safeTier)
  if (state.dust < cost) return { ...state, notice: "Мало пыли для выковки." }
  if (state.inventory.length >= INVENTORY_CAP) {
    return { ...state, notice: "Сумка полна. Распылите вещи, чтобы выковать." }
  }
  const item = createItem(state.itemSerial, pickGearSlot(rng), safeTier, rarity, rng)
  const toast = { id: item.id, item, droppedAt: now }
  return {
    ...state,
    dust: state.dust - cost,
    itemSerial: state.itemSerial + 1,
    inventory: [...state.inventory, item],
    lootToasts: [...state.lootToasts, toast].slice(-4),
    unseenLoot: state.unseenLoot + 1,
    notice: null,
  }
}

function enemyStrike(state: GameState, now: number): GameState {
  const combat = playerCombat(state)
  const amount = incomingDamage(enemyDamage(state.floor, state.fightingBoss), combat.armor)
  const playerHp = state.playerHp - amount
  const nextSerial = state.hurtSerial + 1
  const hit: GameState = {
    ...state,
    playerHp,
    hurtSerial: nextSerial,
    lastEnemyHitAt: now,
    nextEnemyHitAt: now + enemyInterval(state.floor, state.fightingBoss),
    floats: [...state.floats, { id: nextSerial + 10_000, amount, crit: false, onto: "player" as const }].slice(
      -6,
    ),
  }
  if (playerHp > 0) return hit
  return { ...hit, playerHp: 0, fatalAt: now }
}

function recoverWhileDown(state: GameState, now: number, rng: Rng): GameState {
  const combat = playerCombat(state)
  const playerHp = hpWhileDown(state.fatalAt, now, combat.maxHp)
  let next = playerHp === state.playerHp ? state : { ...state, playerHp }
  const phase = deathPhase(next.fatalAt, now)
  if (next.fightingBoss && (phase === "down" || phase === "reviving")) {
    next = {
      ...next,
      fightingBoss: false,
      enemyKind: pickEnemyKind(next.floor, rng, next.enemyKind),
      enemyHp: enemyMaxHp(next.floor, false),
    }
  }
  return next
}

function finishRevive(state: GameState, now: number, rng: Rng): GameState {
  const combat = playerCombat(state)
  const delay = berserkerPostKillDelayMs(combat.interval)
  if (state.fightingBoss) {
    return spawn(state, state.floor, false, now, rng, {
      playerHp: combat.maxHp,
      fatalAt: 0,
      lastHitAt: 0,
      nextPlayerHitAt: now + delay,
      notice: null,
    })
  }
  return {
    ...state,
    playerHp: combat.maxHp,
    fatalAt: 0,
    lastHitAt: 0,
    nextPlayerHitAt: now + delay,
    nextEnemyHitAt: now + enemyInterval(state.floor, false),
    floats: [],
  }
}

function equipItem(state: GameState, id: number, slot?: EquipSlot): GameState {
  const index = state.inventory.findIndex((item) => item.id === id)
  if (index < 0) return state
  const item = state.inventory[index]
  const target = targetSlot(item, state.equipped, slot)
  const swapped = state.equipped[target]
  const inventory = state.inventory.filter((entry) => entry.id !== id)
  if (swapped) inventory.push(swapped)
  const equipped = { ...state.equipped, [target]: item }
  return applyHpDelta(state, { equipped, inventory })
}

function equipBest(state: GameState): GameState {
  const next = bestLoadout(state.equipped, state.inventory)
  if (!loadoutChanged(state.equipped, next.equipped)) return state
  return applyHpDelta(state, next)
}

function unequipSlot(state: GameState, slot: EquipSlot): GameState {
  const item = state.equipped[slot]
  if (!item) return state
  if (state.inventory.length >= INVENTORY_CAP) {
    return { ...state, notice: "Сумка полна. Выбросьте вещь, чтобы снять эту." }
  }
  const equipped = { ...state.equipped, [slot]: null }
  return applyHpDelta(state, { equipped, inventory: [...state.inventory, item] })
}

function enchantSlot(state: GameState, slot: EquipSlot): GameState {
  if (!state.equipped[slot]) return state
  const level = state.slotEnchants[slot] ?? 0
  const cost = slotEnchantCost(level)
  if (cost === null || state.gold < cost) return state
  const slotEnchants = { ...state.slotEnchants, [slot]: level + 1 }
  return applyHpDelta(state, { slotEnchants, gold: state.gold - cost })
}

function applyHpDelta(
  state: GameState,
  patch: Partial<Pick<GameState, "equipped" | "inventory" | "slotEnchants" | "gold">>,
): GameState {
  const equipped = patch.equipped ?? state.equipped
  const enchants = patch.slotEnchants ?? state.slotEnchants
  const before = gearTotals(state.equipped, state.slotEnchants).hp
  const after = gearTotals(equipped, enchants).hp
  const maxHp = playerCombat({ ...state, ...patch }).maxHp
  if (state.fatalAt > 0 || state.playerHp <= 0) {
    return { ...state, ...patch, playerHp: 0 }
  }
  const playerHp = Math.max(1, Math.min(maxHp, state.playerHp + (after - before)))
  return { ...state, ...patch, playerHp }
}
