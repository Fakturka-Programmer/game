import { describe, expect, it } from "vitest"
import { BASE_SWING_MS, MIN_SWING_MS } from "./balance.ts"
import {
  BERSERKER_BASE_FPS,
  BERSERKER_FRAME_COUNT,
  BERSERKER_HIT_FRAME,
  BERSERKER_IDLE_FRAME_COUNT,
  berserkerFps,
  berserkerFrame,
  berserkerFrameMs,
  berserkerIdleLoopMs,
  berserkerPostKillDelayMs,
} from "./berserker.ts"

describe("berserker swing animation", () => {
  it("plays 8 fps at the naked 1s swing and speeds up with attack speed", () => {
    expect(berserkerFps(BASE_SWING_MS)).toBe(BERSERKER_BASE_FPS)
    expect(berserkerFps(BASE_SWING_MS / 2)).toBe(BERSERKER_BASE_FPS * 2)
    expect(berserkerFps(MIN_SWING_MS)).toBeCloseTo(BERSERKER_BASE_FPS * (BASE_SWING_MS / MIN_SWING_MS), 8)
  })

  it("loops the panel idle at the same 8 fps, eight frames in one second", () => {
    expect(BERSERKER_IDLE_FRAME_COUNT).toBe(8)
    expect(berserkerIdleLoopMs()).toBe(1000)
  })

  it("lands the thrust frame on the combat hit", () => {
    const hitAt = 10_000
    expect(berserkerFrame(hitAt, hitAt, hitAt + BASE_SWING_MS, BASE_SWING_MS)).toBe(BERSERKER_HIT_FRAME)
  })

  it("winds up so the last pre-hit frame is the thrust", () => {
    const hitAt = 10_000
    const frameMs = 1000 / BERSERKER_BASE_FPS
    const start = hitAt - BERSERKER_HIT_FRAME * frameMs
    expect(berserkerFrame(start, 0, hitAt, BASE_SWING_MS)).toBe(0)
    expect(berserkerFrame(hitAt - 1, 0, hitAt, BASE_SWING_MS)).toBe(BERSERKER_HIT_FRAME - 1)
    expect(berserkerFrame(hitAt, 0, hitAt, BASE_SWING_MS)).toBe(BERSERKER_HIT_FRAME)
  })

  it("recovers after the hit, then the next wind-up is already underway", () => {
    const hitAt = 10_000
    const nextHit = hitAt + BASE_SWING_MS
    const frameMs = 1000 / BERSERKER_BASE_FPS
    expect(berserkerFrame(hitAt + frameMs, hitAt, nextHit, BASE_SWING_MS)).toBe(BERSERKER_HIT_FRAME + 1)
    expect(
      berserkerFrame(
        hitAt + (BERSERKER_FRAME_COUNT - BERSERKER_HIT_FRAME - 1) * frameMs,
        hitAt,
        nextHit,
        BASE_SWING_MS,
      ),
    ).toBe(BERSERKER_FRAME_COUNT - 1)
    const afterRecover = hitAt + (BERSERKER_FRAME_COUNT - BERSERKER_HIT_FRAME) * frameMs
    expect(berserkerFrame(afterRecover, hitAt, nextHit, BASE_SWING_MS)).toBeGreaterThan(0)
    expect(berserkerFrame(afterRecover, hitAt, nextHit, BASE_SWING_MS)).toBeLessThan(BERSERKER_HIT_FRAME)
  })

  it("still hits on the damage tick when the swing is twice as fast", () => {
    const interval = BASE_SWING_MS / 2
    const hitAt = 4_000
    expect(berserkerFrame(hitAt, hitAt, hitAt + interval, interval)).toBe(BERSERKER_HIT_FRAME)
    const frameMs = 1000 / berserkerFps(interval)
    expect(berserkerFrame(hitAt - frameMs, 0, hitAt, interval)).toBe(BERSERKER_HIT_FRAME - 1)
  })

  it("compresses the cycle only when a fight starts sooner than a full swing", () => {
    const hitAt = 8_000
    const nextHit = hitAt + 280
    expect(berserkerFrame(hitAt, hitAt, nextHit, BASE_SWING_MS)).toBe(BERSERKER_HIT_FRAME)
    expect(berserkerFrame(nextHit, nextHit, nextHit + BASE_SWING_MS, BASE_SWING_MS)).toBe(
      BERSERKER_HIT_FRAME,
    )
    const mid = hitAt + 140
    const midFrame = berserkerFrame(mid, hitAt, nextHit, BASE_SWING_MS)
    expect(midFrame).not.toBe(BERSERKER_HIT_FRAME)
    expect(midFrame).toBeGreaterThanOrEqual(0)
    expect(midFrame).toBeLessThan(BERSERKER_FRAME_COUNT)
  })

  it("holds a post-kill pause so recovery reaches frame 0 at the current fps", () => {
    const hitAt = 8_000
    const interval = BASE_SWING_MS
    const delay = berserkerPostKillDelayMs(interval)
    expect(delay).toBe(Math.round(BERSERKER_FRAME_COUNT * berserkerFrameMs(interval)))
    expect(delay).toBeGreaterThan(interval)

    const nextHit = hitAt + delay
    const frameMs = berserkerFrameMs(interval)
    expect(berserkerFrame(hitAt + frameMs, hitAt, nextHit, interval)).toBe(BERSERKER_HIT_FRAME + 1)
    expect(
      berserkerFrame(
        hitAt + (BERSERKER_FRAME_COUNT - BERSERKER_HIT_FRAME - 1) * frameMs,
        hitAt,
        nextHit,
        interval,
      ),
    ).toBe(BERSERKER_FRAME_COUNT - 1)
    expect(
      berserkerFrame(
        hitAt + (BERSERKER_FRAME_COUNT - BERSERKER_HIT_FRAME) * frameMs,
        hitAt,
        nextHit,
        interval,
      ),
    ).toBe(0)
    expect(berserkerFrame(nextHit, nextHit, nextHit + interval, interval)).toBe(BERSERKER_HIT_FRAME)
  })
})
