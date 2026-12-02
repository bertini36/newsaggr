import type { NewsItem } from "@shared/types"

// Bing News stands in for sites whose own feeds reject our requests. Google News is
// unusable because it is blocked from Cloudflare's datacenter egress.
export async function fetchBingNews(domain: string): Promise<NewsItem[]> {
  const data = await rss2json(`https://www.bing.com/news/search?q=site%3A${domain}&format=rss&setlang=en-US&cc=US`)
  return (data?.items ?? []).map((item) => {
    const link = item.link || ""
    // Bing wraps links in a redirect; the real article URL sits in the "url" param.
    let url = link
    try {
      url = new URL(link).searchParams.get("url") || link
    } catch {
      // Keep the raw link if it is not a parseable URL.
    }
    return { title: (item.title || "").trim(), url, id: url, pubDate: item.created }
  })
}
