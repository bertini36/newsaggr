import { beforeEach, describe, expect, it, vi } from "vitest"
import type { NewsItem } from "@shared/types"
import theinformationSource from "../server/sources/theinformation"

const { mockFetch } = vi.hoisted(() => ({ mockFetch: vi.fn() }))

vi.mock("../server/utils/fetch", () => ({ myFetch: mockFetch }))

const nativeURL = "https://www.theinformation.com/feed"
const bingURL = "https://www.bing.com/news/search?q=site%3Atheinformation.com&format=rss&setlang=en-US&cc=US"
const getNews = theinformationSource as () => Promise<NewsItem[]>

const nativeFeed = `
  <feed>
    <entry><title>Older</title><link href="https://example.com/older"/><updated>2026-11-30T10:00:00Z</updated></entry>
    <entry><title>Newer</title><link href="https://example.com/newer"/><updated>2026-12-01T10:00:00Z</updated></entry>
  </feed>
`

const bingFeed = `
  <rss><channel>
    <item>
      <title>Wrapped</title>
      <link>http://www.bing.com/news/apiclick.aspx?ref=FexRss&amp;url=https%3a%2f%2fexample.com%2fwrapped&amp;c=1</link>
      <pubDate>Mon, 30 Nov 2026 10:00:00 GMT</pubDate>
    </item>
    <item>
      <title>Direct</title>
      <link>https://example.com/direct</link>
      <pubDate>Tue, 01 Dec 2026 10:00:00 GMT</pubDate>
    </item>
    <item><title>Unparseable</title><link>not a url</link></item>
  </channel></rss>
`

const fromBing = [
  { title: "Direct", url: "https://example.com/direct", id: "https://example.com/direct", pubDate: "Tue, 01 Dec 2026 10:00:00 GMT" },
  { title: "Wrapped", url: "https://example.com/wrapped", id: "https://example.com/wrapped", pubDate: "Mon, 30 Nov 2026 10:00:00 GMT" },
  { title: "Unparseable", url: "not a url", id: "not a url", pubDate: undefined },
]

describe("the Information source", () => {
  beforeEach(() => {
    mockFetch.mockReset()
  })

  it("reads the native feed newest first without asking Bing", async () => {
    mockFetch.mockResolvedValue(nativeFeed)

    expect((await getNews()).map(item => item.url)).toEqual(["https://example.com/newer", "https://example.com/older"])
    expect(mockFetch.mock.calls.map(([url]) => url)).toEqual([nativeURL])
  })

  it("falls back to Bing News when the native feed fails, unwrapping its redirects", async () => {
    mockFetch.mockImplementation(async (url: string) => {
      if (url === bingURL) return bingFeed
      throw new Error("403 Forbidden")
    })

    expect(await getNews()).toEqual(fromBing)
  })

  it("falls back to Bing News when the native feed is empty", async () => {
    mockFetch.mockImplementation(async (url: string) => url === bingURL ? bingFeed : "<feed></feed>")

    expect(await getNews()).toEqual(fromBing)
  })

  it("throws when both feeds are empty", async () => {
    mockFetch.mockResolvedValue("<rss><channel><title>No results</title></channel></rss>")

    await expect(getNews()).rejects.toThrow("Cannot fetch The Information data")
  })
})
