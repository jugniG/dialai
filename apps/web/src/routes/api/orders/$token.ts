import { createFileRoute } from '@tanstack/react-router'
import { json, jsonError } from '#/server/http'
import { listOrders } from '#/server/payments/dodo'
import { getSiteByOwnerToken } from '#/server/sites/service'

export const Route = createFileRoute('/api/orders/$token')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const site = await getSiteByOwnerToken(params.token)
        if (!site) return jsonError('Orders not found', 404)

        const orders = await listOrders(site.id)
        return json({
          site: {
            id: site.id,
            slug: site.slug,
            kind: site.kind,
            status: site.status,
          },
          orders,
        })
      },
    },
  },
})
