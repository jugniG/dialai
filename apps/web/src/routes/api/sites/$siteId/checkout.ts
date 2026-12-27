import { createFileRoute } from '@tanstack/react-router'
import { checkoutInput } from '@dialsite/shared'
import { json, jsonError, readJson } from '#/server/http'
import { createOrderCheckout } from '#/server/payments/dodo'
import { allowRequest, clientKey } from '#/server/rate-limit'
import { getSiteById } from '#/server/sites/service'

// A live customer site is on its own domain, so checkout is called cross-origin.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
}

function withCors(response: Response): Response {
  const headers = new Headers(response.headers)
  for (const [name, value] of Object.entries(CORS)) headers.set(name, value)
  return new Response(response.body, {
    status: response.status,
    headers,
  })
}

export const Route = createFileRoute('/api/sites/$siteId/checkout')({
  server: {
    handlers: {
      OPTIONS: async () =>
        new Response(null, { status: 204, headers: CORS }),

      POST: async ({ request, params }) => {
        if (!allowRequest(clientKey(request, 'checkout'), 20, 60 * 60_000)) {
          return withCors(
            jsonError('Too many checkout attempts. Try again later.', 429),
          )
        }

        const site = await getSiteById(params.siteId)
        if (!site) return withCors(jsonError('Shop not found', 404))

        const body = await readJson(request)
        const parsed = checkoutInput.safeParse(body)
        if (!parsed.success) {
          return withCors(jsonError('The cart is not valid.', 422))
        }

        try {
          const url = await createOrderCheckout(site, parsed.data)
          return withCors(json({ url }))
        } catch (error) {
          console.error('[checkout] failed:', error)
          return withCors(
            jsonError(
              error instanceof Error
                ? error.message
                : 'Could not start checkout',
              400,
            ),
          )
        }
      },
    },
  },
})
