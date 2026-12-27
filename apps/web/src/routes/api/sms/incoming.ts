import { createFileRoute } from '@tanstack/react-router'
import { env } from '#/env'
import { jsonError } from '#/server/http'
import { sendSms, twilioSignatureIsValid } from '#/server/integrations/twilio-sms'
import { allowRequest } from '#/server/rate-limit'
import { findSiteByPhone } from '#/server/sites/service'
import { saveRemoteImages } from '#/server/uploads/service'
import { liveSessionForPhone } from '#/server/voice/registry'

const EMPTY_TWIML =
  '<?xml version="1.0" encoding="UTF-8"?><Response></Response>'

function twimlEmpty(): Response {
  return new Response(EMPTY_TWIML, {
    headers: { 'Content-Type': 'text/xml; charset=utf-8' },
  })
}

export const Route = createFileRoute('/api/sms/incoming')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const form = await request.formData()
        const params: Record<string, string> = {}
        form.forEach((value, key) => {
          if (typeof value === 'string') params[key] = value
        })

        if (!twilioSignatureIsValid(request, params)) {
          console.error('[sms] rejected an inbound text with a bad signature')
          return new Response('Invalid signature', { status: 403 })
        }

        const from = params.From
        if (!from) return jsonError('Missing From', 400)

        const body = (params.Body ?? '').trim()
        const mediaUrls = Object.entries(params)
          .filter(([key]) => /^MediaUrl\d+$/.test(key))
          .map(([, value]) => value)
          .filter(Boolean)

        const site = await findSiteByPhone(from)

        if (site && mediaUrls.length > 0) {
          if (!allowRequest(`mms:${from}`, 5, 60 * 60_000)) {
            await sendSms(from, 'Too many photos in one day. Try again tomorrow.')
            return twimlEmpty()
          }
          try {
            const saved = await saveRemoteImages(site, mediaUrls)
            await sendSms(
              from,
              `Got your photo${saved.saved.length === 1 ? '' : 's'}. Call ${
                env.TWILIO_PHONE_NUMBER ?? 'us'
              } if you want it added to your site now.`,
            )
          } catch (error) {
            console.error('[sms] MMS save failed:', error)
            await sendSms(
              from,
              'Those photos did not come through. Try sending them again.',
            )
          }
        }

        const live = liveSessionForPhone(from)
        if (live) {
          if (body) live.onSms(body)
          return twimlEmpty()
        }

        if (body && allowRequest(`sms-reply:${from}`, 3, 60 * 60_000)) {
          await sendSms(
            from,
            `This is DialSite. Call ${
              env.TWILIO_PHONE_NUMBER ?? 'our number'
            } and I can build or change your site on the phone.`,
          )
        }

        return twimlEmpty()
      },
    },
  },
})
