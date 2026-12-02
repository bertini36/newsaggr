import { Interval, TTL } from "./consts"

/** Whether a source requested at `requestedAt` is due for another request. A source never requested is not stale: its card is still loading it. */
export function isStale(requestedAt: number | undefined, now: number, maxAge = Interval) {
  return requestedAt !== undefined && now - requestedAt >= maxAge
}

/**
 * What to do with a copy from the server cache: "ignore" it when it is no newer
 * than the one held, "refetch" the source when the server would fetch it again,
 * or "keep" it as if the source had just been requested.
 */
export function chooseCopyAction(updatedTime: number, heldTime: number | undefined, now: number) {
  if (heldTime !== undefined && heldTime >= updatedTime) return "ignore"
  // Until a copy is older than the TTL the server answers a new request with the same one
  return isStale(updatedTime, now, TTL) ? "refetch" : "keep"
}
