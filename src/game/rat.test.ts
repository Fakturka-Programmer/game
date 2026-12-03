import { describe, expect, it } from "vitest"
import {
  RAT_ATTACK_OFFSET,
  RAT_CLIP_FRAMES,
  RAT_DEATH_OFFSET,
  RAT_HIT_FRAME,
  RAT_IDLE_OFFSET,
  ratAttackFrame,
  ratDeathDoneAt,
  ratDeathFrame,
  ratDeathMs,
  RAT_DEATH_HOLD_MS,
  ratIdleFrame,
  ratSheetFrame,
} from "./rat.ts"

describe("rat clips", () => {
  it("idles on a six-frame 8 fps loop", () => {
    expect(ratIdleFrame(0)).toBe(RAT_IDLE_OFFSET)
    expect(ratIdleFrame(125)).toBe(RAT_IDLE_OFFSET + 1)
    expect(ratIdleFrame(750)).toBe(RAT_IDLE_OFFSET)
    expect(ratIdleFrame(10_125, 10_000)).toBe(RAT_IDLE_OFFSET + 1)
  })

  it("bites on the damage tick and stays on the attack clip", () => {
    const hitAt = 10_000
    const interval = 1000
    expect(ratAttackFrame(hitAt, hitAt, hitAt + interval, interval)).toBe(RAT_ATTACK_OFFSET + RAT_HIT_FRAME)
    expect(ratAttackFrame(hitAt + 1, hitAt, hitAt + interval, interval)).toBeLessThan(RAT_IDLE_OFFSET)
    expect(
      ratSheetFrame({
        now: hitAt + 50,
        lastEnemyHitAt: hitAt,
        nextEnemyHitAt: hitAt + interval,
        intervalMs: interval,
        enemyFatalAt: 0,
        playerFatalAt: 0,
      }),
    ).toBeLessThan(RAT_IDLE_OFFSET)
  })

  it("plays death once and holds the last pose", () => {
    const start = 100
    expect(ratDeathFrame(start, start)).toBe(RAT_DEATH_OFFSET)
    expect(ratDeathFrame(start, start + ratDeathMs())).toBe(RAT_DEATH_OFFSET + RAT_CLIP_FRAMES - 1)
    expect(ratDeathFrame(start, start + 10_000)).toBe(RAT_DEATH_OFFSET + RAT_CLIP_FRAMES - 1)
    expect(ratDeathDoneAt(start) - start).toBe(ratDeathMs() + RAT_DEATH_HOLD_MS)
    expect(ratDeathFrame(start, start + ratDeathMs() + 100)).toBe(RAT_DEATH_OFFSET + RAT_CLIP_FRAMES - 1)
  })

  it("idles while the berserker is down, and dies when the rat is down", () => {
    const idle = ratSheetFrame({
      now: 500,
      lastEnemyHitAt: 0,
      nextEnemyHitAt: 9_000,
      intervalMs: 1250,
      enemyFatalAt: 0,
      playerFatalAt: 1,
    })
    expect(idle).toBeGreaterThanOrEqual(RAT_IDLE_OFFSET)
    expect(idle).toBeLessThan(RAT_DEATH_OFFSET)

    const dead = ratSheetFrame({
      now: 500,
      lastEnemyHitAt: 0,
      nextEnemyHitAt: 9_000,
      intervalMs: 1250,
      enemyFatalAt: 400,
      playerFatalAt: 0,
    })
    expect(dead).toBeGreaterThanOrEqual(RAT_DEATH_OFFSET)
  })
})
