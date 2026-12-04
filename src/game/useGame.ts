import { useEffect, useReducer, useRef } from "react"
import { reduce } from "./reducer.ts"
import { clearSave, readSave, writeSave } from "./save.ts"
import type { EquipSlot, GameState, Rarity, UpgradeId } from "./types.ts"
import type { Action } from "./reducer.ts"

function gameReducer(state: GameState, action: Action): GameState {
  return reduce(state, action)
}

export function useGame() {
  const [state, dispatch] = useReducer(gameReducer, undefined, readSave)
  const stateRef = useRef(state)

  useEffect(() => {
    stateRef.current = state
  })

  useEffect(() => {
    let frame = 0
    const loop = () => {
      dispatch({ type: "tick", now: Date.now() })
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [])

  useEffect(() => {
    const save = () => writeSave(stateRef.current)
    window.addEventListener("pagehide", save)
    const timer = window.setInterval(save, 2000)
    return () => {
      window.removeEventListener("pagehide", save)
      window.clearInterval(timer)
      save()
    }
  }, [])

  return {
    state,
    challengeBoss: () => dispatch({ type: "challenge-boss", now: Date.now() }),
    toggleNext: () => dispatch({ type: "toggle-next" }),
    retreatBoss: () => dispatch({ type: "retreat-boss", now: Date.now() }),
    travel: (floor: number) => dispatch({ type: "travel", floor, now: Date.now() }),
    buy: (id: UpgradeId) => dispatch({ type: "buy", id }),
    equip: (id: number, slot?: EquipSlot) => dispatch({ type: "equip", id, slot }),
    equipBest: () => dispatch({ type: "equip-best" }),
    unequip: (slot: EquipSlot) => dispatch({ type: "unequip", slot }),
    salvage: (id: number) => dispatch({ type: "salvage", id }),
    salvageAll: () => dispatch({ type: "salvage-all" }),
    toggleLock: (id: number) => dispatch({ type: "toggle-lock", id }),
    toggleFilterRarity: (rarity: Rarity) => dispatch({ type: "toggle-filter-rarity", rarity }),
    toggleFilterWorse: () => dispatch({ type: "toggle-filter-worse" }),
    craft: (rarity: Rarity, tier: number) => dispatch({ type: "craft", rarity, tier, now: Date.now() }),
    enchantSlot: (slot: EquipSlot) => dispatch({ type: "enchant-slot", slot }),
    seenLoot: () => dispatch({ type: "seen-loot" }),
    dismiss: () => dispatch({ type: "dismiss" }),
    reset: () => {
      clearSave()
      dispatch({ type: "reset" })
    },
  }
}
