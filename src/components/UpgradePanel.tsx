import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { formatGold, nextUpgradeCost, UPGRADES, upgradeStep } from "../game/content.ts"
import type { GameState, UpgradeId } from "../game/types.ts"

export function UpgradePanel({
  state,
  onBuy,
  onRetreat,
  onToggleHold,
  onReset,
}: {
  state: GameState
  onBuy: (id: UpgradeId) => void
  onRetreat: () => void
  onToggleHold: () => void
  onReset: () => void
}) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-card p-3 ring-1 ring-foreground/10 sm:p-4 md:self-start">
      <div>
        <h2 className="font-display text-lg leading-none">Прокачка</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Сначала сила удара. Крит берите, когда он стоит примерно столько же.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        {UPGRADES.map((upgrade) => {
          const cost = nextUpgradeCost(state, upgrade.id)
          const affordable = cost !== null && state.gold >= cost
          return (
            <Button
              key={upgrade.id}
              type="button"
              variant={affordable ? "secondary" : "outline"}
              disabled={!affordable}
              data-testid={`upgrade-${upgrade.id}`}
              onClick={() => onBuy(upgrade.id)}
              className="h-auto w-full justify-between gap-3 px-3 py-3 text-left whitespace-normal"
            >
              <span className="flex min-w-0 flex-col items-start gap-0.5">
                <span className="font-display text-sm">
                  {upgrade.name}
                  <span className="ml-2 text-muted-foreground">ур. {state.levels[upgrade.id]}</span>
                </span>
                <span className="text-xs text-muted-foreground">
                  {upgrade.stat(state)}
                  {cost !== null ? ` · ${upgradeStep(upgrade.id)}` : " · потолок"}
                </span>
              </span>
              <span className={`font-display shrink-0 tabular-nums ${affordable ? "text-gold" : ""}`}>
                {cost === null ? "—" : formatGold(cost)}
              </span>
            </Button>
          )
        })}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button
          type="button"
          variant={state.holdStage ? "default" : "outline"}
          className="h-11"
          onClick={onToggleHold}
        >
          {state.holdStage ? "Идём дальше" : "Держать этап"}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-11"
          onClick={onRetreat}
          disabled={state.stage <= 1}
        >
          Этап назад
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        {state.holdStage
          ? "Вы остаётесь на этом этапе и фармите золото кликами."
          : "Если босс слишком долгий, держите прошлый этап."}
      </p>

      <Dialog>
        <DialogTrigger asChild>
          <Button type="button" variant="ghost" className="h-11 self-start px-3">
            Начать сначала
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Начать сначала?</DialogTitle>
            <DialogDescription>
              Золото, этап и прокачка сотрутся в этом браузере. На другом телефоне сохранение своё.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Отмена
              </Button>
            </DialogClose>
            <DialogClose asChild>
              <Button type="button" variant="destructive" onClick={onReset}>
                Стереть
              </Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}
