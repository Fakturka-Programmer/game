import { useState } from "react"
import { createPortal } from "react-dom"
import { ChevronDown } from "lucide-react"
import { stageTag } from "../game/content.ts"
import { biomeName, biomeOf, chapterOf } from "../game/world.ts"
import type { GameState } from "../game/types.ts"

export function StagePicker({
  state,
  onTravel,
}: {
  state: GameState
  onTravel: (floor: number) => void
}) {
  const [open, setOpen] = useState(false)
  const [anchor, setAnchor] = useState({ top: 0, left: 0 })
  const maxChapter = chapterOf(state.clearedFloor)

  return (
    <span className="relative inline-flex">
      <button
        type="button"
        data-testid="stage-picker"
        className="inline-flex size-6 items-center justify-center rounded-full bg-black/40 text-bone/80 ring-1 ring-white/20 hover:bg-black/60 hover:text-bone"
        aria-label="Выбрать этап"
        aria-expanded={open}
        onClick={(event) => {
          event.stopPropagation()
          const rect = event.currentTarget.getBoundingClientRect()
          setAnchor({ top: rect.bottom + 8, left: rect.left })
          setOpen((current) => !current)
        }}
      >
        <ChevronDown className="size-3.5" />
      </button>
      {open &&
        createPortal(
          <>
            <button
              type="button"
              className="fixed inset-0 z-50 cursor-default"
              aria-label="Закрыть этапы"
              onClick={() => setOpen(false)}
            />
            <div
              data-testid="stage-picker-panel"
              className="fixed z-50 max-h-[min(24rem,70vh)] w-[min(20rem,calc(100vw-2rem))] overflow-auto rounded-xl bg-[#140e0c]/96 p-3 text-left shadow-[0_12px_32px_rgba(0,0,0,0.5)] ring-1 ring-white/15"
              style={{ top: anchor.top, left: Math.min(anchor.left, window.innerWidth - 328) }}
            >
              <p className="font-display text-sm text-bone">Этапы</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                На старом этапе мобы падают быстрее — удобнее добить сет, потом вернуться вперёд.
              </p>
              {Array.from({ length: maxChapter }, (_, index) => index + 1).map((chapter) => {
                const sample = (chapter - 1) * 10 + 1
                return (
                  <div key={chapter} className="mt-3">
                    <p className="mb-1.5 text-[10px] uppercase tracking-wide text-muted-foreground">
                      {biomeName(biomeOf(sample))}
                    </p>
                    <div className="grid grid-cols-5 gap-1.5">
                      {Array.from({ length: 10 }, (_, wave) => {
                        const floor = (chapter - 1) * 10 + wave + 1
                        const unlocked = floor <= state.clearedFloor
                        const current = floor === state.floor
                        return (
                          <button
                            key={floor}
                            type="button"
                            disabled={!unlocked}
                            data-testid={`travel-${floor}`}
                            onClick={() => {
                              if (!unlocked) return
                              onTravel(floor)
                              setOpen(false)
                            }}
                            className={`h-9 rounded-lg font-display text-xs tabular-nums ring-1 ${
                              current
                                ? "bg-ember text-black ring-ember"
                                : unlocked
                                  ? "bg-black/40 text-bone ring-white/15 hover:bg-black/70"
                                  : "cursor-not-allowed bg-black/20 text-bone/30 ring-white/5"
                            }`}
                          >
                            {stageTag(floor)}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          </>,
          document.body,
        )}
    </span>
  )
}
