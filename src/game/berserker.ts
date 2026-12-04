import { BASE_SWING_MS } from "./balance.ts"

/** Nine painted frames. Playback is 8 fps at the 1.0s naked swing, then faster. */
export const BERSERKER_FRAME_COUNT = 9
export const BERSERKER_IDLE_FRAME_COUNT = 8
export const BERSERKER_BASE_FPS = 8

export function berserkerIdleLoopMs(): number {
  return (BERSERKER_IDLE_FRAME_COUNT / BERSERKER_BASE_FPS) * 1000
}
/** Thrust that must land on the combat hit. */
export const BERSERKER_HIT_FRAME = 5

/** Spawn can start a fight sooner than a full interval; compress to that gap. */
export function berserkerPeriod(lastHitAt: number, nextHitAt: number, intervalMs: number): number {
  const interval = Math.max(1, intervalMs)
  if (lastHitAt > 0 && nextHitAt > lastHitAt) {
    const gap = nextHitAt - lastHitAt
    if (gap < interval) return Math.max(1, gap)
  }
  return interval
}

export function berserkerFps(intervalMs: number): number {
  return BERSERKER_BASE_FPS * (BASE_SWING_MS / Math.max(1, intervalMs))
}

export function berserkerFrameMs(intervalMs: number): number {
  return 1000 / berserkerFps(intervalMs)
}

/**
 * Full swing cycle: recovery to frame 0, then wind-up at the current
 * attack speed. After a kill — and when a new fight starts mid-swing —
 * wait this long so the clip is not compressed.
 */
export function berserkerPostKillDelayMs(intervalMs: number): number {
  return Math.round(BERSERKER_FRAME_COUNT * berserkerFrameMs(intervalMs))
}

/** Wind-up from idle to the thrust. Used as a round pause when recovery already played. */
export function berserkerWindupMs(intervalMs: number): number {
  return Math.round(BERSERKER_HIT_FRAME * berserkerFrameMs(intervalMs))
}

/**
 * Next damage tick after a kill. If the death clip is still shorter than a
 * full recovery, wait out that recovery. If the corpse already ate it, wait
 * a wind-up from idle so the first swing on the new beast lands with HP.
 */
export function berserkerNextHitAfterKill(lastHitAt: number, now: number, intervalMs: number): number {
  const recovered = (lastHitAt > 0 ? lastHitAt : now) + berserkerPostKillDelayMs(intervalMs)
  if (recovered > now) return recovered
  return now + berserkerWindupMs(intervalMs)
}

/**
 * Wind-up toward nextPlayerHitAt, impact on the swing that just landed
 * (lastHitAt), recovery after. Attack speed changes fps. The hit frame
 * stays locked to the damage tick.
 */
export function berserkerFrame(
  now: number,
  lastHitAt: number,
  nextHitAt: number,
  intervalMs: number,
): number {
  const period = berserkerPeriod(lastHitAt, nextHitAt, intervalMs)
  const frameMs = 1000 / berserkerFps(period)

  if (lastHitAt > 0) {
    const recovery = BERSERKER_HIT_FRAME + Math.floor((now - lastHitAt) / frameMs)
    if (recovery < BERSERKER_FRAME_COUNT) return recovery
  }

  if (nextHitAt > 0) {
    const started = now - (nextHitAt - BERSERKER_HIT_FRAME * frameMs)
    const frame = Math.floor(started / frameMs)
    if (frame >= 0) return Math.min(BERSERKER_HIT_FRAME, frame)
  }

  return 0
}

/** Beat after the killing blow before the collapse starts. */
export const DEATH_WINDUP_MS = 280
/** "You died" hold before the reverse stand-up. */
export const YOU_DIED_MS = 5000
/** Eight painted collapse frames, same 8 fps as the naked swing. */
export const BERSERKER_DEATH_FRAME_COUNT = 8
/** Reverse of the collapse, stored after death on the same battle strip. */
export const BERSERKER_REVIVE_FRAME_COUNT = BERSERKER_DEATH_FRAME_COUNT
export const BERSERKER_DEATH_START = BERSERKER_FRAME_COUNT
export const BERSERKER_REVIVE_START = BERSERKER_DEATH_START + BERSERKER_DEATH_FRAME_COUNT
export const BERSERKER_BATTLE_FRAME_COUNT =
  BERSERKER_FRAME_COUNT + BERSERKER_DEATH_FRAME_COUNT + BERSERKER_REVIVE_FRAME_COUNT

export function berserkerDeathAnimMs(): number {
  return (BERSERKER_DEATH_FRAME_COUNT / BERSERKER_BASE_FPS) * 1000
}

export function deathDownStart(fatalAt: number): number {
  return fatalAt + DEATH_WINDUP_MS + berserkerDeathAnimMs()
}

export function hpWhileDown(fatalAt: number, now: number, maxHp: number): number {
  if (fatalAt <= 0) return maxHp
  const start = deathDownStart(fatalAt)
  if (now <= start) return 0
  const end = start + YOU_DIED_MS
  if (now >= end) return maxHp
  return maxHp * ((now - start) / YOU_DIED_MS)
}

export type DeathPhase = "alive" | "windup" | "dying" | "down" | "reviving"

export function deathPhase(fatalAt: number, now: number): DeathPhase {
  if (fatalAt <= 0) return "alive"
  const elapsed = now - fatalAt
  if (elapsed < DEATH_WINDUP_MS) return "windup"
  const collapseEnd = DEATH_WINDUP_MS + berserkerDeathAnimMs()
  if (elapsed < collapseEnd) return "dying"
  const downEnd = collapseEnd + YOU_DIED_MS
  if (elapsed < downEnd) return "down"
  const reviveEnd = downEnd + berserkerDeathAnimMs()
  if (elapsed < reviveEnd) return "reviving"
  return "alive"
}

/** Index into the shared battle strip (combat + death + revive). */
export function deathFrame(fatalAt: number, now: number): number {
  const phase = deathPhase(fatalAt, now)
  const last = BERSERKER_DEATH_FRAME_COUNT - 1
  const frameMs = 1000 / BERSERKER_BASE_FPS
  if (phase === "dying") {
    const elapsed = now - fatalAt - DEATH_WINDUP_MS
    const local = Math.min(last, Math.max(0, Math.floor(elapsed / frameMs)))
    return BERSERKER_DEATH_START + local
  }
  if (phase === "down") return BERSERKER_DEATH_START + last
  if (phase === "reviving") {
    const started = deathDownStart(fatalAt) + YOU_DIED_MS
    const elapsed = now - started
    const local = Math.min(last, Math.max(0, Math.floor(elapsed / frameMs)))
    return BERSERKER_REVIVE_START + local
  }
  return 0
}

export function reviveReadyAt(fatalAt: number): number {
  return fatalAt + DEATH_WINDUP_MS + berserkerDeathAnimMs() * 2 + YOU_DIED_MS
}

export function youDiedSecondsLeft(fatalAt: number, now: number): number {
  const overlayStart = fatalAt + DEATH_WINDUP_MS + berserkerDeathAnimMs()
  const overlayEnd = overlayStart + YOU_DIED_MS
  if (now < overlayStart) return Math.ceil(YOU_DIED_MS / 1000)
  return Math.max(0, Math.ceil((overlayEnd - now) / 1000))
}
