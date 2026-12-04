import { berserkerPeriod } from "./berserker.ts"

/** Death 7, attack 6, idle 6 — in that order on the sheet. */
export const SNAKE_DEATH_FRAMES = 7
export const SNAKE_ATTACK_FRAMES = 6
export const SNAKE_IDLE_FRAMES = 6
export const SNAKE_SHEET_FRAMES = 19
export const SNAKE_DEATH_OFFSET = 0
export const SNAKE_ATTACK_OFFSET = 7
export const SNAKE_IDLE_OFFSET = 13
export const SNAKE_BASE_FPS = 8
/** Open strike lands with the damage tick. */
export const SNAKE_HIT_FRAME = 3

export function snakeFrameMs(intervalMs: number): number {
  return Math.max(1, intervalMs) / SNAKE_ATTACK_FRAMES
}

export function snakeDeathMs(): number {
  return (SNAKE_DEATH_FRAMES / SNAKE_BASE_FPS) * 1000
}

/** Hold the last death pose so the collapse can be seen. */
export const SNAKE_DEATH_HOLD_MS = 650

export function snakeDeathDoneAt(fatalAt: number): number {
  return fatalAt + snakeDeathMs() + SNAKE_DEATH_HOLD_MS
}

export function snakeDeathFrame(fatalAt: number, now: number): number {
  if (fatalAt <= 0) return SNAKE_DEATH_OFFSET
  const index = Math.min(SNAKE_DEATH_FRAMES - 1, Math.floor((now - fatalAt) / (1000 / SNAKE_BASE_FPS)))
  return SNAKE_DEATH_OFFSET + Math.max(0, index)
}

export function snakeAttackFrame(
  now: number,
  lastHitAt: number,
  nextHitAt: number,
  intervalMs: number,
): number {
  const period = berserkerPeriod(lastHitAt, nextHitAt, intervalMs)
  const frameMs = snakeFrameMs(period)
  if (lastHitAt > 0) {
    const recovery = SNAKE_HIT_FRAME + Math.floor((now - lastHitAt) / frameMs)
    if (recovery < SNAKE_ATTACK_FRAMES) return SNAKE_ATTACK_OFFSET + recovery
  }
  if (nextHitAt > 0) {
    const started = now - (nextHitAt - SNAKE_HIT_FRAME * frameMs)
    const frame = Math.floor(started / frameMs)
    if (frame >= 0) return SNAKE_ATTACK_OFFSET + Math.min(SNAKE_HIT_FRAME, frame)
  }
  return SNAKE_ATTACK_OFFSET
}

export function snakeIdleFrame(now: number, epoch = 0): number {
  const ms = 1000 / SNAKE_BASE_FPS
  const t = Math.max(0, now - epoch)
  return SNAKE_IDLE_OFFSET + (Math.floor(t / ms) % SNAKE_IDLE_FRAMES)
}

export function snakeSheetFrame(opts: {
  now: number
  lastEnemyHitAt: number
  nextEnemyHitAt: number
  intervalMs: number
  enemyFatalAt: number
  playerFatalAt: number
}): number {
  if (opts.enemyFatalAt > 0) return snakeDeathFrame(opts.enemyFatalAt, opts.now)
  if (opts.playerFatalAt > 0) return snakeIdleFrame(opts.now, opts.lastEnemyHitAt)
  return snakeAttackFrame(opts.now, opts.lastEnemyHitAt, opts.nextEnemyHitAt, opts.intervalMs)
}
