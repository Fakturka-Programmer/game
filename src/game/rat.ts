import { berserkerPeriod } from "./berserker.ts"

/** Attack, idle, death — six frames each, left-to-right on the sheet. */
export const RAT_CLIP_FRAMES = 6
export const RAT_SHEET_FRAMES = 18
export const RAT_ATTACK_OFFSET = 0
export const RAT_IDLE_OFFSET = 6
export const RAT_DEATH_OFFSET = 12
export const RAT_BASE_FPS = 8
/** Open bite lands with the damage tick. */
export const RAT_HIT_FRAME = 2

export function ratFrameMs(intervalMs: number): number {
  return Math.max(1, intervalMs) / RAT_CLIP_FRAMES
}

export function ratIdleLoopMs(): number {
  return (RAT_CLIP_FRAMES / RAT_BASE_FPS) * 1000
}

export function ratDeathMs(): number {
  return (RAT_CLIP_FRAMES / RAT_BASE_FPS) * 1000
}

/** Hold the last death pose so the collapse can be seen. */
export const RAT_DEATH_HOLD_MS = 650

export function ratDeathDoneAt(fatalAt: number): number {
  return fatalAt + ratDeathMs() + RAT_DEATH_HOLD_MS
}

export function ratDeathFrame(fatalAt: number, now: number): number {
  if (fatalAt <= 0) return RAT_DEATH_OFFSET
  const index = Math.min(RAT_CLIP_FRAMES - 1, Math.floor((now - fatalAt) / (1000 / RAT_BASE_FPS)))
  return RAT_DEATH_OFFSET + Math.max(0, index)
}

export function ratAttackFrame(
  now: number,
  lastHitAt: number,
  nextHitAt: number,
  intervalMs: number,
): number {
  const period = berserkerPeriod(lastHitAt, nextHitAt, intervalMs)
  const frameMs = ratFrameMs(period)
  if (lastHitAt > 0) {
    const recovery = RAT_HIT_FRAME + Math.floor((now - lastHitAt) / frameMs)
    if (recovery < RAT_CLIP_FRAMES) return RAT_ATTACK_OFFSET + recovery
  }
  if (nextHitAt > 0) {
    const started = now - (nextHitAt - RAT_HIT_FRAME * frameMs)
    const frame = Math.floor(started / frameMs)
    if (frame >= 0) return RAT_ATTACK_OFFSET + Math.min(RAT_HIT_FRAME, frame)
  }
  return RAT_ATTACK_OFFSET
}

export function ratIdleFrame(now: number, epoch = 0): number {
  const ms = 1000 / RAT_BASE_FPS
  const t = Math.max(0, now - epoch)
  return RAT_IDLE_OFFSET + (Math.floor(t / ms) % RAT_CLIP_FRAMES)
}

export function ratSheetFrame(opts: {
  now: number
  lastEnemyHitAt: number
  nextEnemyHitAt: number
  intervalMs: number
  enemyFatalAt: number
  playerFatalAt: number
}): number {
  if (opts.enemyFatalAt > 0) return ratDeathFrame(opts.enemyFatalAt, opts.now)
  if (opts.playerFatalAt > 0) return ratIdleFrame(opts.now, opts.lastEnemyHitAt)
  return ratAttackFrame(opts.now, opts.lastEnemyHitAt, opts.nextEnemyHitAt, opts.intervalMs)
}
