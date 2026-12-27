import { Link, createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import type { OrderSummary, SiteStatus } from '@dialsite/shared'
import { env } from '#/env'

export const Route = createFileRoute('/orders/$token')({
  component: OrdersPage,
})

type OrdersResponse = {
  site: {
    id: string
    slug: string
    kind: 'landing' | 'webapp' | null
    status: SiteStatus
  }
  orders: OrderSummary[]
}

const money = (cents: number) => `$${(cents / 100).toFixed(2)}`
const phone = env.VITE_DEMO_PHONE_NUMBER

function OrdersPage() {
  const { token } = Route.useParams()
  const [data, setData] = useState<OrdersResponse | null>(null)
  const [missing, setMissing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const response = await fetch(`/api/orders/${token}`, {
          cache: 'no-store',
        })
        if (response.status === 404) {
          if (!cancelled) setMissing(true)
          return
        }
        if (!response.ok) throw new Error(`orders returned ${response.status}`)
        const payload = (await response.json()) as OrdersResponse
        if (!cancelled) setData(payload)
      } catch (caught) {
        console.error('[orders] load failed:', caught)
        if (!cancelled) setError('Could not load your orders. Try again.')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [token])

  if (missing) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f6f2ea] px-6">
        <div className="max-w-sm text-center">
          <p className="text-sm tracking-[0.2em] text-neutral-500 uppercase">
            DialSite
          </p>
          <h1 className="mt-3 text-2xl font-medium">
            This orders link is not active.
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            Call {phone} and we can send a new one.
          </p>
        </div>
      </main>
    )
  }

  const paid = data?.orders.filter((order) => order.status === 'paid') ?? []
  const revenue = paid.reduce((sum, order) => sum + order.amount, 0)

  return (
    <div className="min-h-screen bg-[#f6f2ea] px-5 py-10 text-[#191814] sm:py-14">
      <div className="mx-auto max-w-3xl">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="grid size-7 place-items-center rounded-full bg-[#191814] text-[11px] font-bold text-[#f6f2ea]">
              D
            </span>
            <span className="text-sm font-semibold tracking-tight">DialSite</span>
            <span className="text-neutral-300">/</span>
            <span className="text-sm text-neutral-500">Orders</span>
          </div>
          {data && (
            <Link
              to="/s/$siteId"
              params={{ siteId: data.site.id }}
              className="text-xs font-medium text-neutral-500 underline-offset-4 hover:underline"
            >
              View your site
            </Link>
          )}
        </header>

        <div className="mt-8 rounded-[1.75rem] border border-[#191814]/10 bg-[#fffdf8] p-6 sm:p-8">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#8a8270] uppercase">
            Your shop
          </p>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl font-medium tracking-tight">
                {data?.site.slug ?? 'Orders'}
              </h1>
              <p className="mt-1 text-sm text-[#8a8270]">
                Every paid order is texted to you as well.
              </p>
            </div>
            <div className="flex gap-6">
              <div>
                <p className="text-[11px] text-[#8a8270] uppercase">Orders</p>
                <p className="mt-1 text-2xl font-medium">{paid.length}</p>
              </div>
              <div>
                <p className="text-[11px] text-[#8a8270] uppercase">Revenue</p>
                <p className="mt-1 text-2xl font-medium">{money(revenue)}</p>
              </div>
            </div>
          </div>

          {error && (
            <p className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </p>
          )}

          {!data && !error && (
            <div className="mt-10 flex items-center gap-2 text-sm text-neutral-400">
              <span className="size-3 animate-spin rounded-full border-2 border-neutral-300 border-t-neutral-800" />
              Loading orders…
            </div>
          )}

          {data && data.orders.length === 0 && (
            <div className="mt-10 rounded-2xl border border-dashed border-[#191814]/15 px-6 py-10 text-center">
              <p className="text-sm font-medium">No orders yet.</p>
              <p className="mt-1 text-sm text-[#8a8270]">
                Share your live link and the first one will show up here.
              </p>
            </div>
          )}

          <ul className="mt-8 space-y-3">
            {data?.orders.map((order) => (
              <li
                key={order.id}
                className="rounded-2xl border border-[#191814]/10 bg-[#f6f2ea] px-4 py-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium">
                      {order.customerName
                        ? `Order from ${order.customerName}`
                        : 'New order'}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#8a8270]">
                      {new Date(order.createdAt).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium">{money(order.amount)}</p>
                    <p
                      className={
                        order.status === 'paid'
                          ? 'mt-0.5 text-[11px] font-medium text-emerald-700'
                          : 'mt-0.5 text-[11px] font-medium text-amber-700'
                      }
                    >
                      {order.status === 'paid'
                        ? 'Paid'
                        : 'Waiting for payment'}
                    </p>
                  </div>
                </div>
                <ul className="mt-3 space-y-1 text-sm text-[#5f5a4c]">
                  {order.items.map((item) => (
                    <li key={item.id} className="flex justify-between gap-3">
                      <span>
                        {item.quantity}× {item.name}
                      </span>
                      <span className="text-[#8a8270]">
                        {money(item.price * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </div>

        <p className="mt-5 text-center text-xs text-[#8a8270]">
          Keep this link private. It is the key to your orders.
        </p>
      </div>
    </div>
  )
}
