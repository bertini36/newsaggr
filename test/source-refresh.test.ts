import { beforeEach, describe, expect, it, vi } from "vitest"
import sourceHandler from "#/api/s"

const { mockGetter, mockGetCache, mockLogError } = vi.hoisted(() => {
  (globalThis as any).defineEventHandler = (handler: any) => handler;
  (globalThis as any).getQuery = () => ({ id: "hackernews" })

  return {
    mockGetter: vi.fn(),
    mockGetCache: vi.fn(),
    mockLogError: vi.fn(),
  }
})

// The real module uses a `glob:` import that only the Nitro build resolves.
vi.mock("#/getters", () => ({ getters: { hackernews: mockGetter } }))

vi.mock("#/database/cache", () => ({
  getCacheTable: async () => ({ get: mockGetCache, set: vi.fn() }),
}))

vi.mock("../server/utils/logger", () => ({
  logger: { error: mockLogError, success: vi.fn() },
}))

const event = { context: {} } as any

describe("source refresh API", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("logs why the refresh failed and still serves the stale copy", async () => {
    const error = new Error("419")
    const items = [{ id: "1", title: "Old story", url: "https://example.com" }]
    mockGetter.mockRejectedValue(error)
    mockGetCache.mockResolvedValue({ id: "hackernews", items, updated: 0 })

    await expect(sourceHandler(event)).resolves.toEqual({
      status: "cache",
      id: "hackernews",
      updatedTime: 0,
      items,
    })
    expect(mockLogError).toHaveBeenCalledWith("failed to refresh hackernews", error)
  })
})
