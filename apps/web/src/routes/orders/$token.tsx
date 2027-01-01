import { Link, createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import type { OrderSummary, SiteStatus } from '@dialsite/shared'
import { BrandMark, Wordmark, telHref } from '#/components/brand'
import { env } from '#/env'
import { cn } from '#/lib/utils'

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

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})
const money = (cents: number) => currency.format(cents / 100)
const orderTime = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})
const phone = env.VITE_DEMO_PHONE_NUMBER

function OrdersPage() {
  const { token } = Route.useParams()
  const [orders, setOrders] = useState<OrdersResponse | null>(null)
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
        if (!cancelled) setOrders(payload)
      } catch (caught) {
        console.error('[orders] load failed:', caught)
        if (!cancelled)
          setError('Could not load your orders. Check your signal and reload.')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [token])

  if (missing) {
    return (
      <main className="grid min-h-dvh place-items-center bg-paper px-6 text-ink">
        <div className="max-w-sm">
          <BrandMark className="size-8" />
          <h1 className="mt-6 text-2xl font-semibold tracking-tight">
            This orders link isn’t active.
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-graphite">
            Call{' '}
            <a
              href={telHref(phone)}
              className="text-ink underline underline-offset-2"
            >
              {phone}
            </a>{' '}
            and we can text you a new one.
          </p>
        </div>
      </main>
    )
  }

  const paid = orders?.orders.filter((order) => order.status === 'paid') ?? []
  const revenue = paid.reduce((sum, order) => sum + order.amount, 0)

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <div className="mx-auto max-w-3xl px-5 py-6 sm:py-10">
        <header className="flex items-center justify-between gap-4">
          <Wordmark name="DialSite" />
          {orders && (
            <Link
              to="/s/$siteId"
              params={{ siteId: orders.site.id }}
              className="inline-flex items-center gap-1 text-sm text-graphite transition-colors hover:text-ink"
            >
              Your site
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          )}
        </header>

        <main className="mt-14">
          <p className="font-mono text-[11px] text-graphite">Orders</p>
          <h1 className="mt-1 text-[2rem] leading-[1.05] font-semibold tracking-[-0.03em] break-words">
            {orders?.site.slug ?? 'Your shop'}
          </h1>

          <dl className="mt-10 grid grid-cols-2 border-y border-rule">
            <div className="border-r border-rule py-5 pr-5">
              <dt className="text-sm text-graphite">Paid orders</dt>
              <dd className="mt-1 text-[2.75rem] leading-none font-semibold tabular-nums stretch-condensed">
                {orders ? paid.length : '–'}
              </dd>
            </div>
            <div className="py-5 pl-5">
              <dt className="text-sm text-graphite">Revenue</dt>
              <dd className="mt-1 text-[2.75rem] leading-none font-semibold tabular-nums stretch-condensed">
                {orders ? money(revenue) : '–'}
              </dd>
            </div>
          </dl>

          {error && (
            <p
              role="alert"
              className="mt-8 border-l-2 border-signal pl-3 text-sm"
            >
              {error}
            </p>
          )}

          {!orders && !error && (
            <ul
              aria-label="Loading orders"
              className="mt-4 divide-y divide-rule"
            >
              {[0, 1, 2].map((row) => (
                <li key={row} className="flex justify-between gap-6 py-5">
                  <div className="h-3 w-40 animate-pulse rounded-sm bg-rule" />
                  <div className="h-3 w-16 animate-pulse rounded-sm bg-rule" />
                </li>
              ))}
            </ul>
          )}

          {orders && orders.orders.length === 0 && (
            <div className="mt-10">
              <p className="text-lg font-semibold">No orders yet.</p>
              <p className="mt-1 max-w-sm text-[15px] leading-relaxed text-graphite">
                Share your site’s link with customers. Each order shows up here
                and is texted to you.
              </p>
            </div>
          )}

          {orders && orders.orders.length > 0 && (
            <ol className="divide-y divide-rule border-b border-rule">
              {orders.orders.map((order) => (
                <li
                  key={order.id}
                  className="grid animate-rise gap-x-6 gap-y-3 py-5 sm:grid-cols-[7.5rem_minmax(0,1fr)_auto]"
                >
                  <time
                    dateTime={order.createdAt}
                    className="font-mono text-[11px] text-graphite sm:pt-1"
                  >
                    {orderTime.format(new Date(order.createdAt))}
                  </time>
                  <div className="min-w-0">
                    <p className="font-semibold">
                      {order.customerName || 'Customer'}
                    </p>
                    <ul className="mt-1.5 space-y-0.5 text-sm text-graphite">
                      {order.items.map((item) => (
                        <li key={item.id} className="flex gap-3">
                          <span className="tabular-nums">{item.quantity}×</span>
                          <span className="min-w-0 flex-1 truncate">
                            {item.name}
                          </span>
                          <span className="tabular-nums">
                            {money(item.price * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="flex items-baseline justify-between gap-4 sm:block sm:text-right">
                    <p className="text-lg font-semibold tabular-nums">
                      {money(order.amount)}
                    </p>
                    <p
                      className={cn(
                        'mt-0.5 inline-flex items-center gap-1.5 font-mono text-[11px]',
                        order.status === 'paid' ? 'text-go' : 'text-graphite',
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          'size-1.5 rounded-full',
                          order.status === 'paid' ? 'bg-go' : 'bg-graphite',
                        )}
                      />
                      {order.status === 'paid' ? 'Paid' : 'Awaiting payment'}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </main>

        <p className="mt-10 text-xs text-graphite">
          Keep this link private. Anyone with it can see your orders.
        </p>
      </div>
    </div>
  )
}
