import sheet from "../assets/rat/sheet.png"

export const RAT_SHEET_URL = sheet
export const RAT_SHEET_FRAME_WIDTH = 777
export const RAT_SHEET_FRAME_HEIGHT = 318
export const RAT_SHEET_FRAME_COUNT = 18

if (typeof Image !== "undefined") {
  const image = new Image()
  image.src = RAT_SHEET_URL
}
