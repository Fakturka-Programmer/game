import type { BeastKind } from "../game/content.ts"

export function Berserker({
  swingKey,
  berserk,
}: {
  swingKey: number
  berserk: boolean
}) {
  return (
    <svg viewBox="0 0 200 240" className="h-40 w-32 sm:h-56 sm:w-48" aria-hidden="true">
      <ellipse cx="96" cy="226" rx="46" ry="8" fill="#000" opacity="0.35" />
      <path d="M62 118 L34 214 L108 220 L118 150 Z" fill="#6e3326" />
      <path d="M78 168 h20 v46 h-20 z" fill="#3a2a22" />
      <path d="M104 172 h18 v42 h-18 z" fill="#2a1e18" />
      <path d="M70 208 h34 v12 h-40 z" fill="#16110e" />
      <path d="M98 210 h32 v12 h-32 z" fill="#120e0b" />
      <path d="M70 104 h50 l6 70 H64 Z" fill="#8d5a34" />
      <path d="M74 148 h46" stroke="#e4c16a" strokeWidth="4" />
      <path d="M86 112 h18 l4 22 h-26 z" fill="#c44932" />
      <circle cx="96" cy="84" r="26" fill="#e2b89a" />
      <path d="M68 86 a28 26 0 0 1 56 0 v6 H68 Z" fill="#5e676e" />
      <path d="M64 74 L52 36 L82 66 Z" fill="#f3eadc" />
      <path d="M128 74 L146 34 L112 66 Z" fill="#f3eadc" />
      <path d="M82 98 h30 l-6 20 H88 Z" fill="#6d4b34" />
      <circle cx="112" cy="86" r="3.2" fill={berserk ? "#ff6a2c" : "#241910"} />
      <g
        key={swingKey}
        className={swingKey > 0 ? "axe-swing" : undefined}
        style={{ transformOrigin: "78px 112px" }}
      >
        <path d="M78 116 L154 64" stroke="#6a432c" strokeWidth="7" strokeLinecap="round" />
        <path d="M146 46 L184 74 L156 92 L128 60 Z" fill="#d7dee4" />
        <path d="M146 46 L184 74 L174 80 L140 54 Z" fill="#f4f7f8" />
      </g>
    </svg>
  )
}

export function Beast({ kind, flinchKey }: { kind: BeastKind; flinchKey: number }) {
  return (
    <div key={flinchKey} className={flinchKey > 0 ? "beast-flinch" : undefined}>
      <svg
        viewBox="0 0 220 200"
        className={kind === "boss" ? "h-40 w-40 sm:h-60 sm:w-60" : "h-36 w-36 sm:h-52 sm:w-52"}
        aria-hidden="true"
      >
        <ellipse cx="120" cy="186" rx="58" ry="8" fill="#000" opacity="0.35" />
        {kind === "wolf" && <Wolf />}
        {kind === "guard" && <Guard />}
        {kind === "brute" && <Brute />}
        {kind === "boar" && <Boar />}
        {kind === "shade" && <Shade />}
        {kind === "boss" && <Boss />}
      </svg>
    </div>
  )
}

function Wolf() {
  return (
    <>
      <path d="M150 118 C190 108 206 150 176 162 L92 168 L86 140 Z" fill="#6d6560" />
      <path d="M176 150 L210 132 L198 168 Z" fill="#4e4844" />
      <circle cx="78" cy="108" r="28" fill="#7a736c" />
      <path d="M58 86 L48 58 L74 80 Z" fill="#5c564f" />
      <path d="M86 82 L104 54 L96 88 Z" fill="#5c564f" />
      <ellipse cx="52" cy="118" rx="16" ry="10" fill="#8a837c" />
      <path d="M92 150 v28" stroke="#3c3834" strokeWidth="8" strokeLinecap="round" />
      <path d="M124 154 v26" stroke="#3c3834" strokeWidth="8" strokeLinecap="round" />
      <path d="M156 150 v24" stroke="#3c3834" strokeWidth="8" strokeLinecap="round" />
      <circle cx="66" cy="104" r="3" fill="#f0c14a" />
      <path d="M40 116 L28 122" stroke="#2a2420" strokeWidth="2" />
    </>
  )
}

function Guard() {
  return (
    <>
      <path d="M118 78 h40 v80 h-40 z" fill="#5f6a62" />
      <circle cx="138" cy="58" r="22" fill="#8d9a86" />
      <path d="M116 48 h44 v16 h-44 z" fill="#3e463f" />
      <circle cx="128" cy="56" r="2.6" fill="#d6ff6a" />
      <path d="M124 156 h16 v26 h-16 z" fill="#2e342f" />
      <path d="M150 156 h16 v26 h-16 z" fill="#2e342f" />
      <circle cx="114" cy="116" r="20" fill="#6a5c48" stroke="#cbb892" strokeWidth="4" />
      <path d="M154 102 L186 146" stroke="#8d6b45" strokeWidth="6" strokeLinecap="round" />
      <path d="M186 146 L204 138 L196 164 L174 158 Z" fill="#d5dde3" />
    </>
  )
}

function Brute() {
  return (
    <>
      <path d="M96 78 h78 l14 78 H86 Z" fill="#5a4038" />
      <circle cx="132" cy="62" r="26" fill="#6b4b40" />
      <path d="M112 46 h40 v12 h-40 z" fill="#2c211c" />
      <circle cx="120" cy="62" r="3" fill="#ffb15a" />
      <path d="M100 150 h22 v30 h-22 z" fill="#3a2c28" />
      <path d="M146 150 h22 v30 h-22 z" fill="#3a2c28" />
      <path d="M102 112 L62 156" stroke="#4a342c" strokeWidth="10" strokeLinecap="round" />
      <circle cx="54" cy="164" r="15" fill="#2a211c" />
      <path d="M118 96 l8 28" stroke="#e07a3d" strokeWidth="3" />
      <path d="M142 90 l6 20" stroke="#e07a3d" strokeWidth="3" />
    </>
  )
}

function Boar() {
  return (
    <>
      <ellipse cx="130" cy="124" rx="62" ry="32" fill="#d7d0c2" />
      <ellipse cx="70" cy="112" rx="28" ry="20" fill="#cfc6b4" />
      <path d="M48 108 L28 96" stroke="#f4efe4" strokeWidth="4" />
      <path d="M50 118 L26 122" stroke="#f4efe4" strokeWidth="4" />
      <circle cx="58" cy="106" r="3" fill="#5c2a22" />
      <path d="M108 148 v26" stroke="#8a8172" strokeWidth="8" strokeLinecap="round" />
      <path d="M140 150 v24" stroke="#8a8172" strokeWidth="8" strokeLinecap="round" />
      <path d="M168 146 v22" stroke="#8a8172" strokeWidth="8" strokeLinecap="round" />
      <path d="M186 112 L210 96 L198 124 Z" fill="#b7aa96" />
    </>
  )
}

function Shade() {
  return (
    <>
      <path
        d="M120 40 C160 40 184 78 176 120 C170 160 150 186 120 190 C90 186 70 160 64 120 C56 78 80 40 120 40 Z"
        fill="#24343c"
        opacity="0.92"
      />
      <path d="M96 150 C100 176 112 186 120 190 C128 186 140 176 144 150" fill="#1a282e" />
      <circle cx="104" cy="96" r="4" fill="#b7fff0" />
      <circle cx="132" cy="96" r="4" fill="#b7fff0" />
      <path d="M108 118 h24" stroke="#9fd7c9" strokeWidth="2" opacity="0.7" />
    </>
  )
}

function Boss() {
  return (
    <>
      <path d="M86 86 h70 l16 78 H74 Z" fill="#6e342c" />
      <path d="M96 100 h50 v40 h-50 z" fill="#8d9398" />
      <circle cx="122" cy="64" r="28" fill="#4c545a" />
      <path d="M96 58 L78 18 L112 50 Z" fill="#f3eadc" />
      <path d="M148 58 L176 16 L132 50 Z" fill="#f3eadc" />
      <path d="M100 62 h44 v10 h-44 z" fill="#1c1612" />
      <circle cx="112" cy="66" r="3" fill="#ff5a32" />
      <circle cx="136" cy="66" r="3" fill="#ff5a32" />
      <path d="M88 156 h24 v28 h-24 z" fill="#2a211c" />
      <path d="M132 156 h24 v28 h-24 z" fill="#2a211c" />
      <path d="M78 124 L40 78" stroke="#d5dde3" strokeWidth="7" strokeLinecap="round" />
      <path d="M40 78 L18 58 L14 86 L36 92 Z" fill="#e7edf0" />
      <path d="M40 78 L18 58 L24 60 L42 76 Z" fill="#f7fafb" />
    </>
  )
}

export function Campfire() {
  return (
    <svg viewBox="0 0 80 70" className="h-14 w-16" aria-hidden="true">
      <path d="M18 62 h44 l-6 8 H24 Z" fill="#3a2a22" />
      <path d="M22 62 L34 40" stroke="#6a432c" strokeWidth="4" />
      <path d="M58 62 L44 42" stroke="#6a432c" strokeWidth="4" />
      <path d="M40 58 C28 46 30 30 40 16 C44 30 52 34 54 46 C56 54 50 58 40 58 Z" fill="#e07a3d" />
      <path d="M40 58 C34 50 36 40 40 30 C43 40 46 44 47 52 C48 56 44 58 40 58 Z" fill="#f3d48a" />
    </svg>
  )
}
