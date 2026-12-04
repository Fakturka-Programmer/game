import { useEffect, useState } from "react"
import {
  BERSERKER_BATTLE_FRAME_COUNT,
  BERSERKER_IDLE_FRAME_COUNT,
  berserkerFrame,
  berserkerIdleLoopMs,
  deathFrame,
  deathPhase,
} from "../game/berserker.ts"
import { ratSheetFrame, RAT_IDLE_OFFSET } from "../game/rat.ts"
import { snakeSheetFrame, SNAKE_IDLE_OFFSET } from "../game/snake.ts"
import type { BeastKind } from "../game/types.ts"
import {
  BERSERKER_IDLE_SHEET_URL,
  BERSERKER_SHEET_FRAME_HEIGHT,
  BERSERKER_SHEET_FRAME_WIDTH,
  BERSERKER_SHEET_URL,
} from "./berserkerFrames.ts"
import {
  RAT_SHEET_COLS,
  RAT_SHEET_FRAME_HEIGHT,
  RAT_SHEET_FRAME_WIDTH,
  RAT_SHEET_ROWS,
  RAT_STANDING_FEET_Y,
  RAT_SHEET_URL,
} from "./ratFrames.ts"
import {
  SNAKE_SHEET_COLS,
  SNAKE_SHEET_FRAME_HEIGHT,
  SNAKE_SHEET_FRAME_WIDTH,
  SNAKE_SHEET_ROWS,
  SNAKE_STANDING_FEET_Y,
  SNAKE_SHEET_URL,
} from "./snakeFrames.ts"

export function Berserker({
  pose = "combat",
  lastHitAt = 0,
  nextHitAt = 0,
  intervalMs = 1000,
  fatalAt = 0,
  hurtKey,
  large = false,
  compact = false,
}: {
  pose?: "combat" | "idle"
  lastHitAt?: number
  nextHitAt?: number
  intervalMs?: number
  fatalAt?: number
  hurtKey?: number
  large?: boolean
  compact?: boolean
}) {
  const idle = pose === "idle"
  const [frame, setFrame] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const phase = idle ? "alive" : deathPhase(fatalAt, now)
  const collapsing = phase === "dying" || phase === "down" || phase === "reviving"

  useEffect(() => {
    if (idle) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let raf = 0
    const loop = () => {
      const t = Date.now()
      setNow((current) => (current === t ? current : t))
      const life = deathPhase(fatalAt, t)
      if (life !== "windup") {
        const next =
          life === "dying" || life === "down" || life === "reviving"
            ? deathFrame(fatalAt, t)
            : berserkerFrame(t, lastHitAt, nextHitAt, intervalMs)
        setFrame((current) => (current === next ? current : next))
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [idle, lastHitAt, nextHitAt, intervalMs, fatalAt])

  const box = large ? "h-56 sm:h-72" : compact ? "h-32 sm:h-36" : "h-52 sm:h-64"
  const frames = idle ? BERSERKER_IDLE_FRAME_COUNT : BERSERKER_BATTLE_FRAME_COUNT
  const shown = collapsing ? deathFrame(fatalAt, now) : frame
  const sheet = idle ? BERSERKER_IDLE_SHEET_URL : BERSERKER_SHEET_URL
  const flinch = Boolean(hurtKey && hurtKey > 0 && phase !== "dying" && phase !== "down" && phase !== "reviving")

  return (
    <div key={hurtKey} className={flinch ? "player-flinch" : undefined}>
      <div
        className={`relative overflow-hidden ${box}`}
        style={{ aspectRatio: `${BERSERKER_SHEET_FRAME_WIDTH} / ${BERSERKER_SHEET_FRAME_HEIGHT}` }}
        data-testid={idle ? "berserker-idle" : "berserker"}
        data-frame={idle ? undefined : shown}
        data-death-phase={idle ? undefined : phase}
      >
        <img
          src={sheet}
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="sync"
          fetchPriority={idle ? "auto" : "high"}
          className={`absolute top-0 left-0 h-full max-w-none ${idle ? "berserker-idle-strip" : ""}`}
          style={
            idle
              ? {
                  width: `${frames * 100}%`,
                  ["--strip-frames" as string]: frames,
                  animationDuration: `${berserkerIdleLoopMs()}ms`,
                  animationTimingFunction: `steps(${frames}, jump-none)`,
                }
              : {
                  width: `${frames * 100}%`,
                  transform: `translate3d(-${(shown / frames) * 100}%, 0, 0)`,
                }
          }
        />
      </div>
    </div>
  )
}

export function Beast({
  kind,
  flinchKey,
  boss = false,
  compact = false,
  lastEnemyHitAt = 0,
  nextEnemyHitAt = 0,
  enemyIntervalMs = 1000,
  enemyFatalAt = 0,
  playerFatalAt = 0,
}: {
  kind: BeastKind
  flinchKey: number
  boss?: boolean
  compact?: boolean
  lastEnemyHitAt?: number
  nextEnemyHitAt?: number
  enemyIntervalMs?: number
  enemyFatalAt?: number
  playerFatalAt?: number
}) {
  const huge = boss || kind === "forestBoss" || kind === "desertBoss"
  if (kind === "rat") {
    return (
      <RatSprite
        flinchKey={flinchKey}
        huge={huge}
        compact={compact}
        lastEnemyHitAt={lastEnemyHitAt}
        nextEnemyHitAt={nextEnemyHitAt}
        enemyIntervalMs={enemyIntervalMs}
        enemyFatalAt={enemyFatalAt}
        playerFatalAt={playerFatalAt}
      />
    )
  }
  if (kind === "snake") {
    return (
      <SnakeSprite
        flinchKey={flinchKey}
        huge={huge}
        compact={compact}
        lastEnemyHitAt={lastEnemyHitAt}
        nextEnemyHitAt={nextEnemyHitAt}
        enemyIntervalMs={enemyIntervalMs}
        enemyFatalAt={enemyFatalAt}
        playerFatalAt={playerFatalAt}
      />
    )
  }
  return (
    <div key={flinchKey} className={flinchKey > 0 ? "beast-flinch" : undefined}>
      <svg
        viewBox="0 0 240 220"
        className={
          huge
            ? compact
              ? "h-32 w-36"
              : "h-56 w-60 sm:h-80 sm:w-80"
            : compact
              ? "h-24 w-28 sm:h-28 sm:w-32"
              : "h-40 w-44 sm:h-52 sm:w-56"
        }
        aria-hidden="true"
      >
        <ellipse cx="130" cy="204" rx={boss ? 78 : 52} ry="9" fill="#000" opacity="0.4" />
        {kind === "wolf" && <Wolf />}
        {kind === "forestBoss" && <ForestBoss />}
        {kind === "scorpion" && <Scorpion />}
        {kind === "worm" && <Worm />}
        {kind === "lizard" && <Lizard />}
        {kind === "desertBoss" && <DesertBoss />}
      </svg>
    </div>
  )
}

function RatSprite({
  flinchKey,
  huge,
  compact,
  lastEnemyHitAt,
  nextEnemyHitAt,
  enemyIntervalMs,
  enemyFatalAt,
  playerFatalAt,
}: {
  flinchKey: number
  huge: boolean
  compact: boolean
  lastEnemyHitAt: number
  nextEnemyHitAt: number
  enemyIntervalMs: number
  enemyFatalAt: number
  playerFatalAt: number
}) {
  const [frame, setFrame] = useState(RAT_IDLE_OFFSET)

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let raf = 0
    const loop = () => {
      const t = Date.now()
      const next = ratSheetFrame({
        now: t,
        lastEnemyHitAt,
        nextEnemyHitAt,
        intervalMs: enemyIntervalMs,
        enemyFatalAt,
        playerFatalAt,
      })
      setFrame((current) => (current === next ? current : next))
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [lastEnemyHitAt, nextEnemyHitAt, enemyIntervalMs, enemyFatalAt, playerFatalAt])

  const height = sheetBeastHeight(huge, compact)
  void flinchKey

  const frameScale = RAT_SHEET_FRAME_HEIGHT / RAT_STANDING_FEET_Y

  return (
    <div className="flex justify-center overflow-visible">
      <div
        className={`relative ${height}`}
        style={{
          aspectRatio: `${RAT_SHEET_FRAME_WIDTH} / ${RAT_STANDING_FEET_Y}`,
          width: "auto",
        }}
        data-testid="rat"
        data-frame={frame}
      >
        <div
          className="absolute top-0 left-0 overflow-hidden"
          style={{
            width: "100%",
            height: `${frameScale * 100}%`,
          }}
        >
          <img
            src={RAT_SHEET_URL}
            alt=""
            aria-hidden="true"
            draggable={false}
            decoding="sync"
            fetchPriority="high"
            className="absolute top-0 left-0 max-w-none"
            style={{
              width: `${RAT_SHEET_COLS * 100}%`,
              height: `${RAT_SHEET_ROWS * 100}%`,
              transform: `translate3d(-${(frame % RAT_SHEET_COLS) * (100 / RAT_SHEET_COLS)}%, -${Math.floor(frame / RAT_SHEET_COLS) * (100 / RAT_SHEET_ROWS)}%, 0)`,
            }}
          />
        </div>
      </div>
    </div>
  )
}

function SnakeSprite({
  flinchKey,
  huge,
  compact,
  lastEnemyHitAt,
  nextEnemyHitAt,
  enemyIntervalMs,
  enemyFatalAt,
  playerFatalAt,
}: {
  flinchKey: number
  huge: boolean
  compact: boolean
  lastEnemyHitAt: number
  nextEnemyHitAt: number
  enemyIntervalMs: number
  enemyFatalAt: number
  playerFatalAt: number
}) {
  const [frame, setFrame] = useState(SNAKE_IDLE_OFFSET)

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let raf = 0
    const loop = () => {
      const t = Date.now()
      const next = snakeSheetFrame({
        now: t,
        lastEnemyHitAt,
        nextEnemyHitAt,
        intervalMs: enemyIntervalMs,
        enemyFatalAt,
        playerFatalAt,
      })
      setFrame((current) => (current === next ? current : next))
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [lastEnemyHitAt, nextEnemyHitAt, enemyIntervalMs, enemyFatalAt, playerFatalAt])

  const height = snakeBeastHeight(huge, compact)
  void flinchKey
  const frameScale = SNAKE_SHEET_FRAME_HEIGHT / SNAKE_STANDING_FEET_Y

  return (
    <div className="flex justify-center overflow-visible">
      <div
        className={`relative ${height}`}
        style={{
          aspectRatio: `${SNAKE_SHEET_FRAME_WIDTH} / ${SNAKE_STANDING_FEET_Y}`,
          width: "auto",
        }}
        data-testid="snake"
        data-frame={frame}
      >
        <div
          className="absolute top-0 left-0 overflow-hidden"
          style={{
            width: "100%",
            height: `${frameScale * 100}%`,
          }}
        >
          <img
            src={SNAKE_SHEET_URL}
            alt=""
            aria-hidden="true"
            draggable={false}
            decoding="sync"
            fetchPriority="high"
            className="absolute top-0 left-0 max-w-none"
            style={{
              width: `${SNAKE_SHEET_COLS * 100}%`,
              height: `${SNAKE_SHEET_ROWS * 100}%`,
              transform: `translate3d(-${(frame % SNAKE_SHEET_COLS) * (100 / SNAKE_SHEET_COLS)}%, -${Math.floor(frame / SNAKE_SHEET_COLS) * (100 / SNAKE_SHEET_ROWS)}%, 0)`,
            }}
          />
        </div>
      </div>
    </div>
  )
}

function sheetBeastHeight(huge: boolean, compact: boolean): string {
  if (huge) return compact ? "h-28" : "h-36 sm:h-40"
  return compact ? "h-20 sm:h-24" : "h-28 sm:h-32"
}

/** Farm ≈ 1.25× the previous snake-boss box; boss ≈ 1.6× farm. */
function snakeBeastHeight(huge: boolean, compact: boolean): string {
  if (huge) return compact ? "h-52 sm:h-56" : "h-72 sm:h-80"
  return compact ? "h-32 sm:h-36" : "h-44 sm:h-52"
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
    </>
  )
}

function ForestBoss() {
  return (
    <>
      <ellipse cx="128" cy="128" rx="78" ry="52" fill="#4a2e22" />
      <circle cx="70" cy="96" r="38" fill="#5a3a2c" />
      <path d="M42 70 L18 28 L62 64 Z" fill="#cbb892" />
      <path d="M96 66 L128 18 L108 70 Z" fill="#cbb892" />
      <circle cx="38" cy="68" r="12" fill="#3a241c" />
      <circle cx="92" cy="64" r="12" fill="#3a241c" />
      <circle cx="54" cy="90" r="4" fill="#ff5a32" />
      <circle cx="78" cy="88" r="4" fill="#ff5a32" />
      <path d="M48 164 v36" stroke="#2a1812" strokeWidth="16" strokeLinecap="round" />
      <path d="M92 170 v32" stroke="#2a1812" strokeWidth="16" strokeLinecap="round" />
      <path d="M140 170 v34" stroke="#2a1812" strokeWidth="16" strokeLinecap="round" />
      <path d="M178 164 v32" stroke="#2a1812" strokeWidth="16" strokeLinecap="round" />
    </>
  )
}

function Scorpion() {
  return (
    <>
      <ellipse cx="120" cy="150" rx="44" ry="20" fill="#c45a2a" />
      <path d="M78 148 L48 168" stroke="#a44822" strokeWidth="5" />
      <path d="M86 158 L54 180" stroke="#a44822" strokeWidth="5" />
      <path d="M160 148 L190 168" stroke="#a44822" strokeWidth="5" />
      <path d="M152 158 L186 180" stroke="#a44822" strokeWidth="5" />
      <path d="M164 140 C200 90 210 40 188 28" fill="none" stroke="#d46a32" strokeWidth="8" />
      <path d="M188 28 L210 18 L196 40 Z" fill="#e8c15a" />
      <circle cx="86" cy="140" r="10" fill="#b05028" />
      <circle cx="82" cy="136" r="2" fill="#1a120e" />
    </>
  )
}

function Worm() {
  return (
    <>
      <path
        d="M70 180 C80 120 110 90 150 100 C190 110 200 150 170 170 C150 184 90 190 70 180 Z"
        fill="#c4a06a"
      />
      <path d="M150 100 C170 70 190 88 176 112" fill="#b89058" />
      <circle cx="168" cy="96" r="4" fill="#5c2a22" />
      <circle cx="182" cy="102" r="3" fill="#5c2a22" />
      <path d="M176 112 h18" stroke="#3a241c" strokeWidth="3" />
    </>
  )
}

function Lizard() {
  return (
    <>
      <ellipse cx="130" cy="148" rx="58" ry="18" fill="#7a8a3a" />
      <ellipse cx="78" cy="140" rx="22" ry="14" fill="#8a9a42" />
      <path d="M186 148 L224 128 L214 156 Z" fill="#6a7a32" />
      <path d="M100 160 L86 184" stroke="#5a6a28" strokeWidth="5" />
      <path d="M140 162 L150 184" stroke="#5a6a28" strokeWidth="5" />
      <circle cx="68" cy="136" r="2.6" fill="#1a120e" />
    </>
  )
}

function DesertBoss() {
  return (
    <>
      <ellipse cx="124" cy="148" rx="70" ry="28" fill="#b44a22" />
      <path d="M70 150 L28 178" stroke="#8a3418" strokeWidth="8" />
      <path d="M82 164 L36 198" stroke="#8a3418" strokeWidth="8" />
      <path d="M178 150 L220 178" stroke="#8a3418" strokeWidth="8" />
      <path d="M166 164 L214 198" stroke="#8a3418" strokeWidth="8" />
      <path d="M178 128 C230 70 236 18 204 8" fill="none" stroke="#d45a28" strokeWidth="12" />
      <path d="M204 8 L236 -6 L214 28 Z" fill="#f0c14a" />
      <circle cx="72" cy="132" r="16" fill="#9a3e1c" />
      <circle cx="66" cy="126" r="4" fill="#ff5a32" />
    </>
  )
}
