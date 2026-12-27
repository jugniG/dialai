import { createFileRoute } from '@tanstack/react-router'
import { env } from '#/env'
import { json, jsonError } from '#/server/http'
import { handleDodoWebhook } from '#/server/payments/dodo'

export const Route = createFileRoute('/api/dodo/webhook')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!env.DODO_PAYMENTS_API_KEY || !env.DODO_PAYMENTS_WEBHOOK_KEY) {
          console.error('[dodo] webhook received before Dodo was configured')
          return jsonError('Not configured', 503)
        }

        // Verification must see the exact bytes Dodo signed, so do not parse
        // this request as JSON first.
        const rawBody = await request.text()
        if (!rawBody) return jsonError('Empty webhook', 400)

        try {
          await handleDodoWebhook(rawBody, request.headers)
          return json({ received: true })
        } catch (error) {
          console.error('[dodo] webhook rejected:', error)
          return jsonError('Invalid webhook', 400)
        }
      },
    },
  },
})
