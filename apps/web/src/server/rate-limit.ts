const buckets = new Map<string, number[]>()

let lastPrune = Date.now()

/**
 * Small fixed-window limiter for public endpoints. Returns false when the
 * caller has used up its allowance.
 */
export function allowRequest(
  key: string,
  limit: number,
  windowMs: number,
): boolean {
  const now = Date.now()
  if (now - lastPrune > 60_000) {
    lastPrune = now
    for (const [bucketKey, times] of buckets) {
      const live = times.filter((time) => now - time < windowMs)
      if (live.length === 0) buckets.delete(bucketKey)
      else buckets.set(bucketKey, live)
    }
  }

  const times = (buckets.get(key) ?? []).filter((time) => now - time < windowMs)
  if (times.length >= limit) {
    buckets.set(key, times)
    return false
  }
  times.push(now)
  buckets.set(key, times)
  return true
}

export function clientKey(request: Request, scope: string): string {
  const forwarded = request.headers.get('x-forwarded-for')
  const ip = forwarded?.split(',')[0]?.trim() ?? 'local'
  return `${scope}:${ip}`
}
