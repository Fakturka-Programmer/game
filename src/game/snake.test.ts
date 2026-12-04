import { describe, expect, it } from "vitest"
import {
  SNAKE_ATTACK_OFFSET,
  SNAKE_DEATH_FRAMES,
  SNAKE_DEATH_HOLD_MS,
  SNAKE_DEATH_OFFSET,
  SNAKE_HIT_FRAME,
  SNAKE_IDLE_FRAMES,
  SNAKE_IDLE_OFFSET,
  snakeAttackFrame,
  snakeDeathDoneAt,
  snakeDeathFrame,
  snakeDeathMs,
  snakeIdleFrame,
  snakeSheetFrame,
} from "./snake.ts"

describe("snake clips", () => {
  it("idles on a six-frame 8 fps loop", () => {
    expect(snakeIdleFrame(0)).toBe(SNAKE_IDLE_OFFSET)
    expect(snakeIdleFrame(125)).toBe(SNAKE_IDLE_OFFSET + 1)
    expect(snakeIdleFrame(750)).toBe(SNAKE_IDLE_OFFSET)
    expect(snakeIdleFrame(10_125, 10_000)).toBe(SNAKE_IDLE_OFFSET + 1)
    expect(snakeIdleFrame(125) - SNAKE_IDLE_OFFSET).toBeLessThan(SNAKE_IDLE_FRAMES)
  })

  it("strikes on the damage tick and stays on the attack clip", () => {
    const hitAt = 10_000
    const interval = 1000
    expect(snakeAttackFrame(hitAt, hitAt, hitAt + interval, interval)).toBe(
      SNAKE_ATTACK_OFFSET + SNAKE_HIT_FRAME,
    )
    expect(snakeAttackFrame(hitAt + 1, hitAt, hitAt + interval, interval)).toBeLessThan(SNAKE_IDLE_OFFSET)
    expect(
      snakeSheetFrame({
        now: hitAt + 50,
        lastEnemyHitAt: hitAt,
        nextEnemyHitAt: hitAt + interval,
        intervalMs: interval,
        enemyFatalAt: 0,
        playerFatalAt: 0,
      }),
    ).toBeLessThan(SNAKE_IDLE_OFFSET)
    expect(
      snakeSheetFrame({
        now: hitAt + 50,
        lastEnemyHitAt: hitAt,
        nextEnemyHitAt: hitAt + interval,
        intervalMs: interval,
        enemyFatalAt: 0,
        playerFatalAt: 0,
      }),
    ).toBeGreaterThanOrEqual(SNAKE_ATTACK_OFFSET)
  })

  it("plays death once and holds the last pose", () => {
    const start = 100
    expect(snakeDeathFrame(start, start)).toBe(SNAKE_DEATH_OFFSET)
    expect(snakeDeathFrame(start, start + snakeDeathMs())).toBe(SNAKE_DEATH_OFFSET + SNAKE_DEATH_FRAMES - 1)
    expect(snakeDeathFrame(start, start + 10_000)).toBe(SNAKE_DEATH_OFFSET + SNAKE_DEATH_FRAMES - 1)
    expect(snakeDeathDoneAt(start) - start).toBe(snakeDeathMs() + SNAKE_DEATH_HOLD_MS)
  })

  it("idles while the berserker is down, and dies when the snake is down", () => {
    const idle = snakeSheetFrame({
      now: 500,
      lastEnemyHitAt: 0,
      nextEnemyHitAt: 9_000,
      intervalMs: 1250,
      enemyFatalAt: 0,
      playerFatalAt: 1,
    })
    expect(idle).toBeGreaterThanOrEqual(SNAKE_IDLE_OFFSET)

    const dead = snakeSheetFrame({
      now: 500,
      lastEnemyHitAt: 0,
      nextEnemyHitAt: 9_000,
      intervalMs: 1250,
      enemyFatalAt: 400,
      playerFatalAt: 0,
    })
    expect(dead).toBeLessThan(SNAKE_ATTACK_OFFSET)
  })
})
