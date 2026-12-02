import { beforeEach, describe, expect, it, vi } from "vitest"
import type { NewsItem } from "@shared/types"
import hackernewsSource from "../server/sources/hackernews"

const { mockFetch } = vi.hoisted(() => ({ mockFetch: vi.fn() }))

vi.mock("../server/utils/fetch", () => ({ myFetch: mockFetch }))

const apiURL = "https://hacker-news.firebaseio.com/v0"
const getNews = hackernewsSource as () => Promise<NewsItem[]>

function serveStories(ids: number[], items: Record<number, object | null>) {
  mockFetch.mockImplementation(async (url: string) => {
    if (url === `${apiURL}/topstories.json`) return ids
    const id = Number(url.slice(`${apiURL}/item/`.length, -".json".length))
    return items[id]
  })
}

describe("hacker News source", () => {
  beforeEach(() => {
    mockFetch.mockReset()
  })

  it("returns the top stories in front page order with their points", async () => {
    serveStories([2, 1], {
      1: { id: 1, type: "story", title: "Second", score: 1 },
      2: { id: 2, type: "story", title: "First", score: 120 },
    })

    expect(await getNews()).toEqual([
      { id: "2", title: "First", url: "https://news.ycombinator.com/item?id=2", extra: { info: "120 points" } },
      { id: "1", title: "Second", url: "https://news.ycombinator.com/item?id=1", extra: { info: "1 point" } },
    ])
  })

  it("shows no points for job posts", async () => {
    serveStories([3], { 3: { id: 3, type: "job", title: "Hiring", score: 1 } })

    const [job] = await getNews()

    expect(job.extra?.info).toBeUndefined()
  })

  it("skips missing, deleted and dead items", async () => {
    serveStories([1, 2, 3, 4], {
      1: null,
      2: { id: 2, type: "story", deleted: true },
      3: { id: 3, type: "story", title: "Flagged", score: 3, dead: true },
      4: { id: 4, type: "story", title: "Alive", score: 5 },
    })

    expect((await getNews()).map(item => item.id)).toEqual(["4"])
  })

  it("keeps the other stories when one request fails", async () => {
    mockFetch.mockImplementation(async (url: string) => {
      if (url === `${apiURL}/topstories.json`) return [1, 2]
      if (url === `${apiURL}/item/1.json`) throw new Error("503")
      return { id: 2, type: "story", title: "Alive", score: 5 }
    })

    expect((await getNews()).map(item => item.id)).toEqual(["2"])
  })

  it("throws when no story can be read", async () => {
    mockFetch.mockImplementation(async (url: string) => {
      if (url === `${apiURL}/topstories.json`) return [1, 2]
      throw new Error("503")
    })

    await expect(getNews()).rejects.toThrow("Cannot fetch Hacker News data")
  })

  it("requests only the first 30 stories", async () => {
    const ids = Array.from({ length: 40 }, (_, i) => i + 1)
    serveStories(ids, Object.fromEntries(ids.map(id => [id, { id, type: "story", title: `Story ${id}`, score: 2 }])))

    expect(await getNews()).toHaveLength(30)
    expect(mockFetch).toHaveBeenCalledTimes(31)
  })
})
