import { Axe, Shield } from "lucide-react"
import { Button } from "@/components/ui/button"

export function BottomDock({
  onBerserk,
  onGear,
}: {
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
          className="h-12 bg-black/70 px-4 font-display ring-1 ring-white/15"
          onClick={onGear}
        >
          <Shield />
          Снаряжение
        </Button>
      </div>
    </div>
  )
}
