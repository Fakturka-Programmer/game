import { useEffect, useReducer, useRef } from "react"
import { OFFLINE_MIN_MS } from "./balance.ts"
import { reduce } from "./reducer.ts"
import { clearSave, readSave, writeSave } from "./save.ts"
import type { GameState, UpgradeId } from "./types.ts"
import type { Action } from "./reducer.ts"

function gameReducer(state: GameState, action: Action): GameState {
  return reduce(state, action)
}

function initialState(): GameState {
  return readSave(Date.now())
}

export function useGame() {
  const [state, dispatch] = useReducer(gameReducer, undefined, initialState)
  const stateRef = useRef(state)
  const hiddenAt = useRef<number | null>(null)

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
    const onHide = () => {
      if (document.visibilityState !== "hidden") return
      hiddenAt.current = Date.now()
      save()
    }
    const onShow = () => {
      if (document.visibilityState !== "visible" || hiddenAt.current === null) return
      const elapsed = Date.now() - hiddenAt.current
      hiddenAt.current = null
      if (elapsed > OFFLINE_MIN_MS) {
        dispatch({ type: "offline", elapsedMs: elapsed, now: Date.now() })
      }
    }
    const onVisibility = () => {
      if (document.visibilityState === "hidden") onHide()
      else onShow()
    }
    document.addEventListener("visibilitychange", onVisibility)
    window.addEventListener("pagehide", save)
    const timer = window.setInterval(save, 2000)
    return () => {
      document.removeEventListener("visibilitychange", onVisibility)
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
      dispatch({ type: "reset", now: Date.now() })
    },
  }
}
