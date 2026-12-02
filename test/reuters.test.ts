import { beforeEach, describe, expect, it, vi } from "vitest"
import type { NewsItem } from "@shared/types"
import reutersSource from "../server/sources/reuters"

const { mockFetch } = vi.hoisted(() => ({ mockFetch: vi.fn() }))

vi.mock("../server/utils/fetch", () => ({ myFetch: mockFetch }))

const getNews = reutersSource as () => Promise<NewsItem[]>

const bingFeed = `
  <rss><channel>
    <item>
      <title>Older</title>
      <link>http://www.bing.com/news/apiclick.aspx?url=https%3a%2f%2fwww.reuters.com%2fworld%2folder</link>
      <pubDate>Mon, 30 Nov 2026 10:00:00 GMT</pubDate>
    </item>
    <item>
      <title>Newer</title>
      <link>http://www.bing.com/news/apiclick.aspx?url=https%3a%2f%2fwww.reuters.com%2fworld%2fnewer</link>
      <pubDate>Tue, 01 Dec 2026 10:00:00 GMT</pubDate>
    </item>
    <item>
      <title>Localised edition</title>
      <link>http://www.bing.com/news/apiclick.aspx?url=https%3a%2f%2fwww.reuters.com%2fes%2fnoticia</link>
      <pubDate>Tue, 01 Dec 2026 11:00:00 GMT</pubDate>
    </item>
  </channel></rss>
`

describe("reuters source", () => {
  beforeEach(() => {
    mockFetch.mockReset()
  })

  it("reads English Reuters articles from Bing News, newest first", async () => {
    mockFetch.mockResolvedValue(bingFeed)

    expect((await getNews()).map(item => item.url)).toEqual([
      "https://www.reuters.com/world/newer",
      "https://www.reuters.com/world/older",
    ])
    expect(mockFetch).toHaveBeenCalledWith(
      "https://www.bing.com/news/search?q=site%3Areuters.com&format=rss&setlang=en-US&cc=US",
      { responseType: "text" },
    )
  })

  it("throws when Bing News has nothing", async () => {
    mockFetch.mockResolvedValue("<rss><channel><title>No results</title></channel></rss>")

    await expect(getNews()).rejects.toThrow("Cannot fetch Reuters data")
  })
})
