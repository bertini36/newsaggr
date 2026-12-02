import type { QueryClient } from "@tanstack/react-query"
import type { SourceID, SourceResponse } from "@shared/types"

export const cacheSources = new Map<SourceID, SourceResponse>()
/**
 * Sources whose next fetch skips the in-memory cache:
 * "latest" asks the server to bypass its own cache (logged in only), "server" takes whatever the server has.
 */
export const refetchSources = new Map<SourceID, "latest" | "server">()
/**
 * When each source was last requested from the server
 */
export const lastRequestedAt = new Map<SourceID, number>()

/**
 * Gives a card that mounted without a copy the one that arrived since, so it has
 * something to show if its request fails. Returns true when a request is already
 * on the way.
 */
export function seedSourceQuery(queryClient: QueryClient, id: SourceID, copy: SourceResponse) {
  const state = queryClient.getQueryState(["source", id])
  if (!state || state.data) return false
  queryClient.setQueryData(["source", id], copy)
  return state.fetchStatus === "fetching"
}

/**
 * Builds the options of a card's query, except the fetch itself. The card shows
 * the copy in `cacheSources` at once and keeps it if the request fails.
 */
export function buildSourceQueryOptions(id: SourceID) {
  return {
    queryKey: ["source", id],
    initialData: () => cacheSources.get(id),
    staleTime: Infinity,
    // Only "always" refetches data that never turns stale
    refetchOnMount: () => refetchSources.has(id) ? "always" as const : false,
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
    retry: false,
  }
}
