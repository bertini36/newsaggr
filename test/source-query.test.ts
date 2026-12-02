import { beforeEach, describe, expect, it, vi } from "vitest"
import { QueryClient, QueryObserver } from "@tanstack/react-query"
import type { SourceResponse } from "@shared/types"
import { buildSourceQueryOptions, cacheSources, refetchSources } from "../src/utils/data"

const id = "hackernews"
const copy: SourceResponse = { status: "cache", id, updatedTime: 0, items: [] }
const answer: SourceResponse = { status: "success", id, updatedTime: 1, items: [] }

describe("source card query", () => {
  const request = vi.fn<() => Promise<SourceResponse>>()
  let queryClient: QueryClient

  function mountCard() {
    const observer = new QueryObserver(queryClient, { ...buildSourceQueryOptions(id), queryFn: request })
    const unmount = observer.subscribe(() => {})
    return { observer, unmount }
  }

  beforeEach(() => {
    queryClient = new QueryClient()
    cacheSources.clear()
    refetchSources.clear()
    request.mockReset().mockResolvedValue(answer)
  })

  it("asks the server when there is no copy", async () => {
    const { observer } = mountCard()

    expect(observer.getCurrentResult().data).toBeUndefined()
    await vi.waitFor(() => expect(observer.getCurrentResult().data).toEqual(answer))
    expect(request).toHaveBeenCalledTimes(1)
  })

  it("shows a fresh copy without asking the server", () => {
    cacheSources.set(id, copy)

    const { observer } = mountCard()

    expect(observer.getCurrentResult().data).toEqual(copy)
    expect(request).not.toHaveBeenCalled()
  })

  it("shows a stale copy while it asks the server", async () => {
    cacheSources.set(id, copy)
    refetchSources.set(id, "server")

    const { observer } = mountCard()

    expect(observer.getCurrentResult()).toMatchObject({ data: copy, isFetching: true })
    await vi.waitFor(() => expect(observer.getCurrentResult().data).toEqual(answer))
    expect(request).toHaveBeenCalledTimes(1)
  })

  it("keeps the stale copy when the request fails", async () => {
    cacheSources.set(id, copy)
    refetchSources.set(id, "server")
    request.mockRejectedValue(new Error("500"))

    const { observer } = mountCard()

    await vi.waitFor(() => expect(observer.getCurrentResult().isError).toBe(true))
    expect(observer.getCurrentResult().data).toEqual(copy)
  })

  it("asks the server when a card with a pending refetch mounts again", () => {
    cacheSources.set(id, copy)
    mountCard().unmount()
    refetchSources.set(id, "server")

    mountCard()

    expect(request).toHaveBeenCalledTimes(1)
  })
})
