import emptyFrame from "../assets/gear/empty-frame.png"
import helmetGrey from "../assets/gear/helmet-grey.png"
import helmetGreen from "../assets/gear/helmet-green.png"
import armorGrey from "../assets/gear/armor-grey.png"
import armorGreen from "../assets/gear/armor-green.png"
import bootsGrey from "../assets/gear/boots-grey.png"
import bootsGreen from "../assets/gear/boots-green.png"
import spearGrey from "../assets/gear/spear-grey.png"
import spearGreen from "../assets/gear/spear-green.png"
import ringFortuneGrey from "../assets/gear/ring-fortune-grey.png"
import ringFortuneGreen from "../assets/gear/ring-fortune-green.png"
import ringFuryGrey from "../assets/gear/ring-fury-grey.png"
import ringFuryGreen from "../assets/gear/ring-fury-green.png"
import ringWardGrey from "../assets/gear/ring-ward-grey.png"
import ringWardGreen from "../assets/gear/ring-ward-green.png"
import amuletFortuneGrey from "../assets/gear/amulet-fortune-grey.png"
import amuletFortuneGreen from "../assets/gear/amulet-fortune-green.png"
import amuletFuryGrey from "../assets/gear/amulet-fury-grey.png"
import amuletFuryGreen from "../assets/gear/amulet-fury-green.png"
import amuletWardGrey from "../assets/gear/amulet-ward-grey.png"
import amuletWardGreen from "../assets/gear/amulet-ward-green.png"
import type { Item, Rarity, RingKind } from "../game/types.ts"

export const EMPTY_SLOT_ART = emptyFrame
export const SPEAR_GREY_ART = spearGrey

const SLOT_ART: Partial<Record<Item["slot"], Partial<Record<Rarity, string>>>> = {
  helmet: { grey: helmetGrey, green: helmetGreen },
  armor: { grey: armorGrey, green: armorGreen },
  boots: { grey: bootsGrey, green: bootsGreen },
  sword: { grey: spearGrey, green: spearGreen },
}

const RING_ART: Record<RingKind, Partial<Record<Rarity, string>>> = {
  fortune: { grey: ringFortuneGrey, green: ringFortuneGreen },
  fury: { grey: ringFuryGrey, green: ringFuryGreen },
  ward: { grey: ringWardGrey, green: ringWardGreen },
}

const AMULET_ART: Record<RingKind, Partial<Record<Rarity, string>>> = {
  fortune: { grey: amuletFortuneGrey, green: amuletFortuneGreen },
  fury: { grey: amuletFuryGrey, green: amuletFuryGreen },
  ward: { grey: amuletWardGrey, green: amuletWardGreen },
}

export function slotArt(item: Item): string | undefined {
  if (item.slot === "ring") {
    const kind = item.ringKind ?? "ward"
    return RING_ART[kind][item.rarity]
  }
  if (item.slot === "amulet") {
    const kind = item.ringKind ?? "ward"
    return AMULET_ART[kind][item.rarity]
  }
  return SLOT_ART[item.slot]?.[item.rarity]
}
