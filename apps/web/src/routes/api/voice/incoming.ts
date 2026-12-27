import { createFileRoute } from '@tanstack/react-router'
import twilio from 'twilio'
import { appUrl } from '#/server/config'
import { env } from '#/env'
import { twilioSignatureIsValid } from '#/server/integrations/twilio-sms'
import { allowRequest } from '#/server/rate-limit'
import { voiceWsSignature } from '#/server/security/tokens'

function twimlResponse(xml: string): Response {
  return new Response(xml, {
    headers: {
      'Content-Type': 'text/xml; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  })
}

function rejection(message: string): Response {
  const response = new twilio.twiml.VoiceResponse()
  response.say(message)
  response.hangup()
  return twimlResponse(response.toString())
}

export const Route = createFileRoute('/api/voice/incoming')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const form = await request.formData()
        const params: Record<string, string> = {}
        form.forEach((value, key) => {
          if (typeof value === 'string') params[key] = value
        })

        if (!twilioSignatureIsValid(request, params)) {
          console.error('[voice] rejected an incoming call with a bad signature')
          return new Response('Invalid signature', { status: 403 })
        }

        const from = params.From
        const callSid = params.CallSid
        if (!from || !callSid) {
          return new Response('Missing call fields', { status: 400 })
        }

        if (!allowRequest(`voice:${from}`, 3, 60 * 60_000)) {
          console.warn(`[voice] rate limited ${from}`)
          return rejection(
            'Sorry, this number has had a lot of calls. Please try again in a little while.',
          )
        }

        const expiresAt = Date.now() + 60 * 60_000
        const signature = voiceWsSignature(callSid, from, expiresAt)
        const wsUrl = new URL(appUrl)
        wsUrl.protocol = wsUrl.protocol === 'https:' ? 'wss:' : 'ws:'
        wsUrl.pathname = '/api/voice/ws'
        wsUrl.searchParams.set('callSid', callSid)
        wsUrl.searchParams.set('phone', from)
        wsUrl.searchParams.set('exp', String(expiresAt))
        wsUrl.searchParams.set('sig', signature)

        const response = new twilio.twiml.VoiceResponse()
        const connect = response.connect()
        connect.conversationRelay({
          url: wsUrl.toString(),
          welcomeGreeting: `Hi, this is ${env.VOICE_NAME} from DialSite. What can I build for you today?`,
          welcomeGreetingInterruptible: 'speech',
          interruptible: 'speech',
          interruptSensitivity: 'medium',
          dtmfDetection: true,
          partialPrompts: true,
          applicationReconnect: true,
          language: 'en-US',
          ...(env.TWILIO_TTS_PROVIDER
            ? { ttsProvider: env.TWILIO_TTS_PROVIDER }
            : {}),
          ...(env.TWILIO_TTS_VOICE ? { voice: env.TWILIO_TTS_VOICE } : {}),
        })

        return twimlResponse(response.toString())
      },
    },
  },
})
