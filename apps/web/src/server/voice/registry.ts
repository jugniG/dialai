import { LIVE_PHONE_MASK } from '@dialsite/shared'
import type { LiveCall } from '#/server/voice/types'

export interface LiveSession {
  readonly callSid: string
  readonly phone: string
  snapshot(): LiveCall
  attach(send: (payload: string) => void): void
  detach(send?: (payload: string) => void): void
  onPrompt(text: string, last: boolean): void
  onInterrupt(utterance: string): void
  onSms(text: string): void
  finalize(): void
}

const byCallSid = new Map<string, LiveSession>()
const byPhone = new Map<string, LiveSession>()
const listeners = new Set<(calls: LiveCall[]) => void>()

export function registerLiveSession(session: LiveSession): void {
  byCallSid.set(session.callSid, session)
  byPhone.set(session.phone, session)
  broadcastLive()
}

export function unregisterLiveSession(session: LiveSession): void {
  byCallSid.delete(session.callSid)
  if (byPhone.get(session.phone) === session) byPhone.delete(session.phone)
  broadcastLive()
}

export function liveSessionForPhone(phone: string): LiveSession | null {
  return byPhone.get(phone) ?? null
}

export function liveSessionForCallSid(callSid: string): LiveSession | null {
  return byCallSid.get(callSid) ?? null
}

export function activeLiveCalls(): LiveCall[] {
  return [...byCallSid.values()]
    .map((session) => session.snapshot())
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
}

export function subscribeLive(
  listener: (calls: LiveCall[]) => void,
): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function broadcastLive(): void {
  const calls = activeLiveCalls()
  for (const listener of listeners) {
    try {
      listener(calls)
    } catch (error) {
      console.error('[live] listener failed:', error)
    }
  }
}

export function maskedPhone(phone: string): string {
  return `+${phone.replace(/\D/g, '').slice(0, 1)} ${LIVE_PHONE_MASK(phone)}`
}
