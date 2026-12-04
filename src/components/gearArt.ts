import emptyFrame from "../assets/gear/empty-frame.png"
import helmetGrey from "../assets/gear/helmet-grey.png"
import helmetGreen from "../assets/gear/helmet-green.png"
import armorGrey from "../assets/gear/armor-grey.png"
import armorGreen from "../assets/gear/armor-green.png"
import bootsGrey from "../assets/gear/boots-grey.png"
import bootsGreen from "../assets/gear/boots-green.png"
import spearGrey from "../assets/gear/spear-grey.png"
import spearGreen from "../assets/gear/spear-green.png"
import type { GearSlot, Item, Rarity } from "../game/types.ts"

export const EMPTY_SLOT_ART = emptyFrame
export const SPEAR_GREY_ART = spearGrey

const SLOT_ART: Partial<Record<GearSlot, Partial<Record<Rarity, string>>>> = {
  helmet: { grey: helmetGrey, green: helmetGreen },
  armor: { grey: armorGrey, green: armorGreen },
  boots: { grey: bootsGrey, green: bootsGreen },
  sword: { grey: spearGrey, green: spearGreen },
}

export function slotArt(item: Item): string | undefined {
  return SLOT_ART[item.slot]?.[item.rarity]
}
