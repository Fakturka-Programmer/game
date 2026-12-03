import sheet from "../assets/rat/sheet.png"

export const RAT_SHEET_URL = sheet
export const RAT_SHEET_FRAME_WIDTH = 745
export const RAT_SHEET_FRAME_HEIGHT = 285
/** Standing/attack feet in the frame; death draws below this line. */
export const RAT_STANDING_FEET_Y = 220
export const RAT_SHEET_FRAME_COUNT = 18

if (typeof Image !== "undefined") {
  const image = new Image()
  image.src = RAT_SHEET_URL
}
