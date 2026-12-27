import { defineWebSocketHandler } from 'nitro'
import { env } from '#/env'
import { verifyVoiceWsSignature } from '#/server/security/tokens'
import {
  liveSessionForCallSid,
  type LiveSession,
} from '#/server/voice/registry'
import { CallSession } from '#/server/voice/session'
import type { RelayIn } from '#/server/voice/types'

type VoicePeerContext = {
  callSid: string
  phone: string
  ready: Promise<CallSession>
  session: CallSession | null
  send: ((payload: string) => void) | null
}

function contextOf(peer: { context: unknown }): VoicePeerContext {
  return peer.context as VoicePeerContext
}

export default defineWebSocketHandler({
  upgrade(request) {
    const url = new URL(request.url)
    const callSid = url.searchParams.get('callSid') ?? ''
    const phone = url.searchParams.get('phone') ?? ''
    const expiresAt = Number(url.searchParams.get('exp') ?? 0)
    const signature = url.searchParams.get('sig') ?? ''

    const signatureOk = verifyVoiceWsSignature(
      callSid,
      phone,
      expiresAt,
      signature,
    )
    if (!callSid || !phone || !signatureOk) {
      if (env.NODE_ENV === 'production') {
        throw new Response('Unauthorized', { status: 401 })
      }
      console.warn(
        '[voice] accepted a WebSocket without a valid signature in development',
      )
      if (!callSid || !phone) {
        throw new Response('Missing call fields', { status: 400 })
      }
    }

    return { context: { callSid, phone } }
  },

  open(peer) {
    const context = contextOf(peer)
    const send = (payload: string) => {
      try {
        peer.send(payload)
      } catch (error) {
        console.error('[voice] websocket send failed:', error)
      }
    }

    context.send = send
    context.session = null
    context.ready = (async () => {
      const existing = liveSessionForCallSid(context.callSid)
      if (existing) {
        existing.attach(send)
        console.log(`[voice] reattached call ${context.callSid}`)
        return existing as CallSession
      }

      const session = await CallSession.create(context.callSid, context.phone)
      session.attach(send)
      return session
    })()

    void context.ready
      .then((session) => {
        context.session = session
      })
      .catch((error) => {
        console.error('[voice] session setup failed:', error)
        try {
          peer.close(1011, 'setup failed')
        } catch {
          // Peer may already be gone.
        }
      })
  },

  async message(peer, message) {
    const context = contextOf(peer)
    let session: LiveSession
    try {
      session = await context.ready
    } catch {
      return
    }

    let data: RelayIn
    try {
      data = message.json<RelayIn>()
    } catch (error) {
      console.error('[voice] unreadable relay message:', error)
      return
    }

    switch (data.type) {
      case 'setup':
        console.log(
          `[voice] relay setup call=${context.callSid} sid=${data.sessionId ?? 'none'}`,
        )
        break
      case 'prompt':
        session.onPrompt(
          data.voicePrompt ?? data.token ?? '',
          data.last ?? true,
        )
        break
      case 'interrupt':
        session.onInterrupt(data.utteranceUntilInterrupt ?? '')
        break
      case 'dtmf':
        break
      case 'error':
        console.error('[voice] relay error:', data.description)
        break
      case 'end':
        session.finalize()
        break
      default:
        break
    }
  },

  close(peer) {
    const context = contextOf(peer)
    if (!context.session) return
    context.session.detach(context.send ?? undefined)
  },

  error(peer, error) {
    const context = contextOf(peer)
    console.error('[voice] websocket error:', error)
    if (!context.session) return
    context.session.detach(context.send ?? undefined)
  },
})
