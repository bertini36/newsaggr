import { useQuery, useQueryClient } from "@tanstack/react-query"
import type { SourceID, SourceResponse } from "@shared/types"
import { chooseCopyAction } from "@shared/freshness"

export function useUpdateQuery() {
  const queryClient = useQueryClient()

  /**
   * update query
   */
  return useCallback(async (...sources: SourceID[]) => {
    await queryClient.refetchQueries({
      predicate: (query) => {
        const [type, id] = query.queryKey as ["source" | "entire", SourceID]
        return type === "source" && sources.includes(id)
      },
    })
  }, [queryClient])
}

export function useEntireQuery(items: SourceID[]) {
  const update = useUpdateQuery()
  const queryClient = useQueryClient()
  useQuery({
    // sort in place
    queryKey: ["entire", [...items].sort()],
    queryFn: async ({ queryKey }) => {
      const sources = queryKey[1]
      if (sources.length === 0) return null
      const res: SourceResponse[] | undefined = await myFetch("/s/entire", {
        method: "POST",
        body: {
          sources,
        },
      })
      if (res?.length) {
        const s = [] as SourceID[]
        res.forEach((v) => {
          const id = v.id
          const held = cacheSources.get(id)
          const action = chooseCopyAction(Number(v.updatedTime), held && Number(held.updatedTime), Date.now())
          if (action === "ignore") return
          cacheSources.set(id, v)
          if (action === "refetch") {
            if (seedSourceQuery(queryClient, id, v)) return
            // A stale copy must not count as a request, or its card would never ask the server
            refetchSources.set(id, "server")
          } else {
            lastRequestedAt.set(id, Date.now())
          }
          s.push(id)
        })
        // update now
        update(...s)

        return res
      }
      return null
    },
    staleTime: 1000 * 60 * 3,
    retry: false,
  })
}
