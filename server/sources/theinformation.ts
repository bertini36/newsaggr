import type { NewsItem } from "@shared/types"
import { fetchBingNews } from "../utils/bing"
import { rss2json } from "../utils/rss2json"

// The Information's own Atom feed is the cleanest source but its bot protection
// rejects some server clients; Bing News is the fallback.
async function fromNativeFeed(): Promise<NewsItem[]> {
  const data = await rss2json("https://www.theinformation.com/feed")
  return (data?.items ?? []).map(item => ({
    title: (item.title || "").trim(),
    url: item.link || "",
    id: item.link || "",
    pubDate: item.created,
  }))
}

export default defineSource(async () => {
  let news: NewsItem[] = []
  try {
    news = await fromNativeFeed()
  } catch {
    // The native feed blocked us; fall through to Bing.
  }
  if (!news.length) news = await fetchBingNews("theinformation.com")

  news = news.filter(item => item.title && item.url)
  if (news.length === 0) {
    throw new Error("Cannot fetch The Information data")
  }

  news.sort((a, b) => {
    if (!a.pubDate && !b.pubDate) return 0
    if (!a.pubDate) return 1
    if (!b.pubDate) return -1
    return new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime()
  })

  return news
})
