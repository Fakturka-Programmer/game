import sheet from "../assets/rat/sheet.png"

export const RAT_SHEET_URL = sheet
export const RAT_SHEET_FRAME_WIDTH = 640
export const RAT_SHEET_FRAME_HEIGHT = 245
export const RAT_SHEET_COLS = 6
export const RAT_SHEET_ROWS = 3
/** Standing/attack feet in the frame; death draws below this line. */
export const RAT_STANDING_FEET_Y = 189
export const RAT_SHEET_FRAME_COUNT = 18

if (typeof Image !== "undefined") {
  const image = new Image()
  image.src = RAT_SHEET_URL
}
