import { Axe, Shield } from "lucide-react"
import { Button } from "@/components/ui/button"

export function BottomDock({
  unseenLoot,
  onBerserk,
  onGear,
}: {
  unseenLoot: number
  onBerserk: () => void
  onGear: () => void
}) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 p-3 sm:p-4">
      <div className="pointer-events-auto flex gap-2">
        <Button
          type="button"
          variant="secondary"
          className="h-12 bg-black/70 px-4 font-display ring-1 ring-white/15"
          onClick={onBerserk}
        >
          <Axe />
          Берсерк
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="relative h-12 bg-black/70 px-4 font-display ring-1 ring-white/15"
          onClick={onGear}
          data-testid="open-gear"
        >
          <Shield />
          Снаряжение
          {unseenLoot > 0 && (
            <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-ember px-1.5 text-[11px] leading-5 text-black tabular-nums">
              {unseenLoot > 9 ? "9+" : unseenLoot}
            </span>
          )}
        </Button>
      </div>
    </div>
  )
}
