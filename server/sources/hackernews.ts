import type { NewsItem } from "@shared/types"

interface HackerNewsItem {
  id: number
  title: string
  type: string
  score?: number
  deleted?: boolean
  dead?: boolean
}

export default defineSource(async () => {
  // The website answers Cloudflare's egress with a 419, the official API does not.
  const apiURL = "https://hacker-news.firebaseio.com/v0"
  const ids: number[] = await myFetch(`${apiURL}/topstories.json`)
  // 30 items without retries keep the run under Cloudflare's limit of 50 subrequests.
  const answers = await Promise.allSettled(
    ids.slice(0, 30).map(id => myFetch<HackerNewsItem | null>(`${apiURL}/item/${id}.json`, { retry: 0 })),
  )
  const news = answers
    .map(answer => answer.status === "fulfilled" ? answer.value : null)
    .filter((item): item is HackerNewsItem => !!item && !item.deleted && !item.dead)
    .map(({ id, title, type, score }): NewsItem => ({
      id: String(id),
      title,
      url: `https://news.ycombinator.com/item?id=${id}`,
      extra: {
        info: type === "job" ? undefined : `${score} ${score === 1 ? "point" : "points"}`,
      },
    }))
  // An empty list would be served as a successful refresh
  if (news.length === 0) {
    throw new Error("Cannot fetch Hacker News data from its API")
  }

  return news
})
