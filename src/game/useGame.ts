import { useEffect, useReducer, useRef } from "react"
import { reduce } from "./reducer.ts"
import { clearSave, readSave, writeSave } from "./save.ts"
import type { GameState, UpgradeId } from "./types.ts"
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
    buy: (id: UpgradeId) => dispatch({ type: "buy", id }),
    retreat: () => dispatch({ type: "retreat" }),
    toggleHold: () => dispatch({ type: "toggle-hold" }),
    dismiss: () => dispatch({ type: "dismiss" }),
    reset: () => {
      clearSave()
      dispatch({ type: "reset" })
    },
  }
}
