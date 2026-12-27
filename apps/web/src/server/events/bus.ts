import type { SiteEvent, SiteEventKind } from '@dialsite/shared'

type Listener = (event: SiteEvent) => void

const listeners = new Map<string, Set<Listener>>()
const recent = new Map<string, SiteEvent[]>()
const RECENT_LIMIT = 80

let nextId = 1

export function publishSiteEvent(input: {
  siteId: string
  kind: SiteEventKind
  message: string
}): SiteEvent {
  const event: SiteEvent = {
    id: nextId++,
    siteId: input.siteId,
    kind: input.kind,
    message: input.message,
    at: new Date().toISOString(),
  }

  const history = recent.get(event.siteId) ?? []
  history.push(event)
  if (history.length > RECENT_LIMIT) history.shift()
  recent.set(event.siteId, history)

  for (const listener of listeners.get(event.siteId) ?? []) {
    try {
      listener(event)
    } catch (error) {
      console.error('[events] listener failed:', error)
    }
  }

  return event
}

export function subscribeSite(
  siteId: string,
  listener: Listener,
): () => void {
  const siteListeners = listeners.get(siteId) ?? new Set<Listener>()
  siteListeners.add(listener)
  listeners.set(siteId, siteListeners)
  return () => {
    siteListeners.delete(listener)
    if (siteListeners.size === 0) listeners.delete(siteId)
  }
}

export function recentSiteEvents(siteId: string): SiteEvent[] {
  return [...(recent.get(siteId) ?? [])]
}
