import { useEffect, useReducer, useRef } from "react"
import { reduce } from "./reducer.ts"
import { clearSave, readSave, writeSave } from "./save.ts"
import type { EquipSlot, GameState, UpgradeId } from "./types.ts"
import type { Action } from "./reducer.ts"

function gameReducer(state: GameState, action: Action): GameState {
  return reduce(state, action)
}

export function useGame(paused: boolean) {
  const [state, dispatch] = useReducer(gameReducer, undefined, readSave)
  const stateRef = useRef(state)

  useEffect(() => {
    stateRef.current = state
  })

  useEffect(() => {
    if (paused) return
    let frame = 0
    const loop = () => {
      dispatch({ type: "enemy-hit", now: Date.now() })
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [paused])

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
    tap: () => dispatch({ type: "tap", now: Date.now() }),
    challengeBoss: () => dispatch({ type: "challenge-boss", now: Date.now() }),
    toggleNext: () => dispatch({ type: "toggle-next" }),
    retreatBoss: () => dispatch({ type: "retreat-boss", now: Date.now() }),
    buy: (id: UpgradeId) => dispatch({ type: "buy", id }),
    equip: (id: number) => dispatch({ type: "equip", id }),
    unequip: (slot: EquipSlot) => dispatch({ type: "unequip", slot }),
    seenLoot: () => dispatch({ type: "seen-loot" }),
    dismiss: () => dispatch({ type: "dismiss" }),
    reset: () => {
      clearSave()
      dispatch({ type: "reset" })
    },
  }
}
