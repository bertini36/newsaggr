import { beforeEach, describe, expect, it, vi } from "vitest"
import type { NewsItem } from "@shared/types"
import elpaisSource from "../server/sources/elpais"

const { mockFetch } = vi.hoisted(() => ({ mockFetch: vi.fn() }))

vi.mock("../server/utils/fetch", () => ({ myFetch: mockFetch }))

const getNews = elpaisSource as () => Promise<NewsItem[]>

const feed = `
  <rss><channel>
    <title>España en EL PAÍS</title>
    <item>
      <title><![CDATA[Antigua “noticia” de España]]></title>
      <link>https://elpais.com/espana/antigua.html</link>
      <pubDate>Mon, 30 Nov 2026 10:00:00 GMT</pubDate>
    </item>
    <item>
      <title>Nueva noticia</title>
      <link>https://elpais.com/espana/nueva.html</link>
      <pubDate>Tue, 01 Dec 2026 10:00:00 GMT</pubDate>
    </item>
  </channel></rss>
`

describe("el País source", () => {
  beforeEach(() => {
    mockFetch.mockReset()
  })

  it("reads the España feed newest first", async () => {
    mockFetch.mockResolvedValue(feed)

    expect(await getNews()).toEqual([
      {
        title: "Nueva noticia",
        url: "https://elpais.com/espana/nueva.html",
        id: "https://elpais.com/espana/nueva.html",
        pubDate: "Tue, 01 Dec 2026 10:00:00 GMT",
      },
      {
        title: "Antigua “noticia” de España",
        url: "https://elpais.com/espana/antigua.html",
        id: "https://elpais.com/espana/antigua.html",
        pubDate: "Mon, 30 Nov 2026 10:00:00 GMT",
      },
    ])
    expect(mockFetch).toHaveBeenCalledWith(
      "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/espana/portada",
      { responseType: "text" },
    )
  })

  it("throws when the feed has no entries", async () => {
    mockFetch.mockResolvedValue("<rss><channel><title>España en EL PAÍS</title></channel></rss>")

    await expect(getNews()).rejects.toThrow(/cannot fetch/i)
  })
})
