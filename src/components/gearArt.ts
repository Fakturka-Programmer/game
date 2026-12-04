import emptyFrame from "../assets/gear/empty-frame.png"
import helmetArt from "../assets/gear/helmet.png"
import bootsArt from "../assets/gear/boots.png"
import spearArt from "../assets/gear/spear.png"
import type { GearSlot, Item } from "../game/types.ts"

export const EMPTY_SLOT_ART = emptyFrame

/** Grey concept art only — other rarities get their own drawings later. */
export const GREY_SLOT_ART: Partial<Record<GearSlot, string>> = {
  helmet: helmetArt,
  boots: bootsArt,
  sword: spearArt,
}

export function greySlotArt(item: Item): string | undefined {
  if (item.rarity !== "grey") return undefined
  return GREY_SLOT_ART[item.slot]
}
