import { fetchBingNews } from "../utils/bing"

// Reuters localised editions live under a two-letter path prefix (/es/, /fr/, ...).
// English articles sit under named sections (/world/, /business/, ...).
const localePath = /^https:\/\/www\.reuters\.com\/[a-z]{2}\//

export default defineSource(async () => {
  // Reuters rejects our requests to its own feeds and sitemaps.
  const news = (await fetchBingNews("reuters.com")).filter(item => item.title && item.url && !localePath.test(item.url))
  if (news.length === 0) {
    throw new Error("Cannot fetch Reuters data from Bing News")
  }

  return news.sort((a, b) => new Date(b.pubDate ?? 0).getTime() - new Date(a.pubDate ?? 0).getTime())
})
