import emptyFrame from "../assets/gear/empty-frame.png"
import helmetArt from "../assets/gear/helmet.png"
import bootsArt from "../assets/gear/boots.png"
import spearArt from "../assets/gear/spear.png"
import type { GearSlot } from "../game/types.ts"

export const EMPTY_SLOT_ART = emptyFrame

export const SLOT_ART: Partial<Record<GearSlot, string>> = {
  helmet: helmetArt,
  boots: bootsArt,
  sword: spearArt,
}
