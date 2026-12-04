import sheet from "../assets/snake/sheet.png"

export const SNAKE_SHEET_URL = sheet
export const SNAKE_SHEET_FRAME_WIDTH = 512
export const SNAKE_SHEET_FRAME_HEIGHT = 367
export const SNAKE_SHEET_COLS = 5
export const SNAKE_SHEET_ROWS = 4
/** Standing/attack coil in the frame; death draws below this line. */
export const SNAKE_STANDING_FEET_Y = 355
export const SNAKE_SHEET_FRAME_COUNT = 19

if (typeof Image !== "undefined") {
  const image = new Image()
  image.src = SNAKE_SHEET_URL
}
