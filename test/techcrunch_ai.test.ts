import { describe, expect, it, vi } from "vitest"
import techcrunchAiSource from "../server/sources/techcrunch_ai"

const { mockFetch } = vi.hoisted(() => ({ mockFetch: vi.fn() }))

vi.mock("../server/utils/fetch", () => ({ myFetch: mockFetch }))

const html = `
  <div class="loop-card">
    <h3 class="loop-card__title">
      <a href="https://techcrunch.com/2026/11/30/older/" class="loop-card__title-link">Older story</a>
    </h3>
    <time datetime="2026-11-30T13:17:40-08:00" class="loop-card__time"></time>
  </div>
  <div class="loop-card">
    <h3 class="loop-card__title">
      <a href="https://techcrunch.com/2026/12/01/newer/" class="loop-card__title-link">Newer story</a>
    </h3>
    <time datetime="2026-12-01T00:30:00-08:00" class="loop-card__time"></time>
  </div>
`

describe("techCrunch AI source", () => {
  it("fetches through myFetch so the browser User-Agent is sent", async () => {
    mockFetch.mockResolvedValue(html)

    await (techcrunchAiSource as () => Promise<unknown>)()

    expect(mockFetch).toHaveBeenCalledWith(
      "https://techcrunch.com/category/artificial-intelligence/",
      { responseType: "text" },
    )
  })

  it("returns the cards newest first", async () => {
    mockFetch.mockResolvedValue(html)

    const items = await (techcrunchAiSource as () => Promise<{ title: string }[]>)()

    expect(items.map(item => item.title)).toEqual(["Newer story", "Older story"])
  })

  it("propagates upstream errors instead of returning an empty list", async () => {
    mockFetch.mockRejectedValue(new Error("403 Forbidden"))

    await expect((techcrunchAiSource as () => Promise<unknown>)()).rejects.toThrow("403 Forbidden")
  })
})
