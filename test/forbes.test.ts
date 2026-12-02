import { beforeEach, describe, expect, it, vi } from "vitest"
import type { NewsItem } from "@shared/types"
import forbesSource from "../server/sources/forbes"

const { mockFetch } = vi.hoisted(() => ({ mockFetch: vi.fn() }))

vi.mock("../server/utils/fetch", () => ({ myFetch: mockFetch }))

const businessURL = "https://www.forbes.com/business/feed/"
const innovationURL = "https://www.forbes.com/innovation/feed2"
const getNews = forbesSource as () => Promise<NewsItem[]>

function buildFeed(...stories: [slug: string, day: string][]) {
  const items = stories.map(([slug, day]) => `
    <item>
      <title>${slug}</title>
      <link>https://www.forbes.com/sites/${slug}/</link>
      <pubDate>${day} Dec 2026 10:00:00 -0500</pubDate>
    </item>
  `)
  return `<rss><channel><title>Forbes</title>${items.join("")}</channel></rss>`
}

function serveFeeds(feeds: Record<string, string>) {
  mockFetch.mockImplementation(async (url: string) => {
    if (!(url in feeds)) throw new Error("403 Forbidden")
    return feeds[url]
  })
}

describe("forbes source", () => {
  beforeEach(() => {
    mockFetch.mockReset()
  })

  it("merges both feeds newest first without repeating a url", async () => {
    serveFeeds({
      [businessURL]: buildFeed(["oldest", "01"], ["shared", "03"]),
      [innovationURL]: buildFeed(["shared", "03"], ["newest", "04"], ["middle", "02"]),
    })

    const news = await getNews()

    expect(news.map(item => item.title)).toEqual(["newest", "shared", "middle", "oldest"])
    expect(news[0]).toEqual({
      title: "newest",
      url: "https://www.forbes.com/sites/newest/",
      id: "https://www.forbes.com/sites/newest/",
      pubDate: "04 Dec 2026 10:00:00 -0500",
    })
  })

  it.each([businessURL, innovationURL])("keeps the other feed when only %s answers", async (url) => {
    serveFeeds({ [url]: buildFeed(["survivor", "01"]) })

    expect((await getNews()).map(item => item.title)).toEqual(["survivor"])
  })

  it("throws when neither feed answers", async () => {
    serveFeeds({})

    await expect(getNews()).rejects.toThrow("Cannot fetch Forbes data")
  })
})
