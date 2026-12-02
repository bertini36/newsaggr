// El País rejects our requests to its España page but not to the section's feed.
const fetchFeed = defineRSSSource("https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/espana/portada")

export default defineSource(async () => {
  const news = await fetchFeed()
  return news.sort((a, b) => new Date(b.pubDate ?? 0).getTime() - new Date(a.pubDate ?? 0).getTime())
})
