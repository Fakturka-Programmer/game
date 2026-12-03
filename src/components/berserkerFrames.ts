import combatSheet from "../assets/berserker/sheet.png"
import idleSheet from "../assets/berserker/idle-sheet.png"
import deathSheet from "../assets/berserker/death-sheet.png"

export const BERSERKER_SHEET_URL = combatSheet
export const BERSERKER_IDLE_SHEET_URL = idleSheet
export const BERSERKER_DEATH_SHEET_URL = deathSheet
export const BERSERKER_SHEET_FRAME_WIDTH = 552
export const BERSERKER_SHEET_FRAME_HEIGHT = 512
export const BERSERKER_DEATH_FRAME_WIDTH = 720
export const BERSERKER_DEATH_FRAME_HEIGHT = 860

if (typeof Image !== "undefined") {
  for (const url of [BERSERKER_SHEET_URL, BERSERKER_IDLE_SHEET_URL, BERSERKER_DEATH_SHEET_URL]) {
    const image = new Image()
    image.src = url
  }
}
