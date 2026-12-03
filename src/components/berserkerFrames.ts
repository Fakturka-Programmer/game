const modules = import.meta.glob("../assets/berserker/*.png", {
  eager: true,
  import: "default",
}) as Record<string, string>

export const BERSERKER_FRAME_URLS = Object.entries(modules)
  .sort(([left], [right]) => left.localeCompare(right))
  .map(([, url]) => url)
