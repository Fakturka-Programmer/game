import type { Biome } from "../game/types.ts"

export function BiomeBackdrop({ biome }: { biome: Biome }) {
  if (biome === "desert") return <Desert />
  return <Forest />
}

function Forest() {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#0d1c18_0%,#163028_38%,#1a2418_70%,#0c0a08_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,oklch(0.42_0.06_160/_0.35),transparent_58%)]" />
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMax slice">
        <g fill="#07120f" opacity="0.9">
          <path d="M-40 800 L80 140 L200 800 Z" />
          <path d="M120 800 L260 80 L420 800 Z" />
          <path d="M340 800 L500 40 L680 800 Z" />
          <path d="M620 800 L780 90 L960 800 Z" />
          <path d="M880 800 L1040 50 L1220 800 Z" />
          <path d="M980 800 L1140 160 L1280 800 Z" />
        </g>
        <g fill="#0b1a16" opacity="0.85">
          <path d="M40 800 L160 260 L280 800 Z" />
          <path d="M240 800 L390 180 L540 800 Z" />
          <path d="M500 800 L640 120 L790 800 Z" />
          <path d="M760 800 L910 200 L1060 800 Z" />
        </g>
        <path d="M0 620 C180 580 320 640 500 600 C700 560 880 630 1200 590 L1200 800 L0 800 Z" fill="#14110e" />
        <path d="M0 668 C220 648 420 700 640 670 C860 640 1040 690 1200 666 L1200 800 L0 800 Z" fill="#0c0a08" />
      </svg>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,#050403_100%)] opacity-70" />
    </div>
  )
}

function Desert() {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#2a1810_0%,#5a3a22_36%,#c48a48_68%,#6a4220_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_18%,oklch(0.78_0.12_75/_0.45),transparent_42%)]" />
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMax slice">
        <path d="M0 430 C200 390 360 470 560 420 C760 370 960 450 1200 400 L1200 800 L0 800 Z" fill="#8a5a30" />
        <path d="M0 520 C240 480 420 560 680 510 C900 470 1080 540 1200 520 L1200 800 L0 800 Z" fill="#6e4524" />
        <path d="M0 640 C260 610 480 680 760 640 C960 616 1100 660 1200 648 L1200 800 L0 800 Z" fill="#3a2414" />
        <g fill="#2a1810" opacity="0.55">
          <path d="M160 640 L190 470 L220 640 Z" />
          <path d="M980 650 L1018 500 L1050 650 Z" />
        </g>
      </svg>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_46%,#2a160c_100%)] opacity-55" />
    </div>
  )
}
