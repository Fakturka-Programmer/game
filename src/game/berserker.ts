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
