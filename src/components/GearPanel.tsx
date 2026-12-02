import { X } from "lucide-react"
import { Button } from "@/components/ui/button"

export function GearPanel({ onClose }: { onClose: () => void }) {
  return (
    <div className="absolute inset-0 z-40 flex flex-col bg-[#140e0c]">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <h2 className="font-display text-lg text-bone">Снаряжение</h2>
        <Button type="button" variant="ghost" size="icon" onClick={onClose} aria-label="Закрыть">
          <X />
        </Button>
      </div>
      <div className="flex flex-1 items-center justify-center p-6">
        <p className="text-sm text-muted-foreground">Пока пусто.</p>
      </div>
    </div>
  )
}
