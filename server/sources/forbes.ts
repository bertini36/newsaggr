import type { NewsItem } from "@shared/types"
import { rss2json } from "../utils/rss2json"

// Forbes rejects our requests to its homepage but not to its feeds.
const feedURLs = ["https://www.forbes.com/business/feed/", "https://www.forbes.com/innovation/feed2"]

export default defineSource(async () => {
  const feeds = await Promise.allSettled(feedURLs.map(url => rss2json(url)))
  const entries = feeds.flatMap((feed, index) => {
    if (feed.status === "fulfilled") return feed.value?.items ?? []
    logger.warn(`failed to fetch ${feedURLs[index]}`, feed.reason)
    return []
  })
  const newsByUrl = new Map<string, NewsItem>(entries.map(({ title, link, created }) =>
    [link, { title, url: link, id: link, pubDate: created }],
  ))
  const news = [...newsByUrl.values()].filter(item => item.title && item.url)
  if (news.length === 0) {
    throw new Error("Cannot fetch Forbes data from its RSS feeds")
  }

  return news.sort((a, b) => new Date(b.pubDate ?? 0).getTime() - new Date(a.pubDate ?? 0).getTime())
})
