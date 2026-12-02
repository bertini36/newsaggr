import { describe, expect, it } from "vitest"
import { TTL } from "../shared/consts"
import { chooseCopyAction, isStale } from "../shared/freshness"

const MINUTE = 60 * 1000

describe("chooseCopyAction", () => {
  const now = 100 * MINUTE

  it("asks the server again for a copy as old as the server TTL", () => {
    expect(chooseCopyAction(now - TTL, undefined, now)).toBe("refetch")
    expect(chooseCopyAction(0, undefined, now)).toBe("refetch")
  })

  it("keeps a copy the server would send again", () => {
    expect(chooseCopyAction(now, undefined, now)).toBe("keep")
    expect(chooseCopyAction(now - 15 * MINUTE, undefined, now)).toBe("keep")
    expect(chooseCopyAction(now - TTL + 1, undefined, now)).toBe("keep")
  })

  it("ignores a copy no newer than the cached one", () => {
    expect(chooseCopyAction(now, now, now)).toBe("ignore")
    expect(chooseCopyAction(now - 1, now, now)).toBe("ignore")
  })

  it("judges a copy newer than the cached one by its age", () => {
    expect(chooseCopyAction(now, now - 1, now)).toBe("keep")
    expect(chooseCopyAction(1, 0, now)).toBe("refetch")
  })
})

describe("isStale", () => {
  it("is fresh right after a request", () => {
    expect(isStale(1000, 1000, 10 * MINUTE)).toBe(false)
  })

  it("is fresh just under the max age", () => {
    expect(isStale(0, 10 * MINUTE - 1, 10 * MINUTE)).toBe(false)
  })

  it("is stale from the max age on", () => {
    expect(isStale(0, 10 * MINUTE, 10 * MINUTE)).toBe(true)
    expect(isStale(0, 60 * MINUTE, 10 * MINUTE)).toBe(true)
  })

  it("is never stale before the first request", () => {
    expect(isStale(undefined, 60 * MINUTE, 10 * MINUTE)).toBe(false)
  })

  it("defaults to the 10 minute source interval", () => {
    expect(isStale(0, 9 * MINUTE)).toBe(false)
    expect(isStale(0, 10 * MINUTE)).toBe(true)
  })
})
