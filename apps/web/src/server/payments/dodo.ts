import fs from 'node:fs/promises'
import path from 'node:path'
import DodoPayments from 'dodopayments'
import { z } from 'zod'
import {
  checkoutInput,
  type OrderItem,
  type OrderSummary,
  type Product,
} from '@dialsite/shared'
import { eq } from 'drizzle-orm'
import { env } from '#/env'
import { db } from '#/db'
import { orders, payments } from '#/db/schema'
import { publicUrl, serviceFeeCents, isPaidSite, sitePublicUrl } from '#/server/config'
import { tellBuilder } from '#/server/bridge/service'
import { publishSiteEvent } from '#/server/events/bus'
import { sendSms } from '#/server/integrations/twilio-sms'
import { siteContentDir } from '#/server/projects/paths'
import {
  getSiteById,
  markSitePaid,
  siteOrdersUrl,
  type Site,
} from '#/server/sites/service'

let cached: DodoPayments | null = null

function assertTestMode(): void {
  if (env.DODO_PAYMENTS_ENVIRONMENT !== 'test_mode') {
    throw new Error(
      'Live payments are disabled in this build. Set DODO_PAYMENTS_ENVIRONMENT=test_mode.',
    )
  }
}

export function dodoConfigured(): boolean {
  return Boolean(
    env.DODO_PAYMENTS_API_KEY &&
      env.DODO_SERVICE_FEE_PRODUCT_ID &&
      env.DODO_ORDER_PRODUCT_ID,
  )
}

function dodo(): DodoPayments {
  assertTestMode()
  if (!env.DODO_PAYMENTS_API_KEY) {
    throw new Error('Card payments are not set up yet.')
  }
  if (!cached) {
    cached = new DodoPayments({
      bearerToken: env.DODO_PAYMENTS_API_KEY,
      environment: env.DODO_PAYMENTS_ENVIRONMENT,
      ...(env.DODO_PAYMENTS_WEBHOOK_KEY
        ? { webhookKey: env.DODO_PAYMENTS_WEBHOOK_KEY }
        : {}),
    })
  }
  return cached
}

async function createCheckoutSession(options: {
  productId: string
  amount: number
  returnUrl: string
  metadata: Record<string, string>
}): Promise<{ url: string; sessionId: string }> {
  const client = dodo()
  const cart = [
    {
      product_id: options.productId,
      quantity: 1,
      amount: options.amount,
    },
  ]

  // The checkout page computes the final charge, so compare its own preview
  // against the amount the caller agreed to before creating a session.
  const preview = await client.checkoutSessions.preview({ product_cart: cart })
  if (preview.total_price !== options.amount) {
    throw new Error(
      `The payment link would charge ${preview.total_price}, not ${options.amount}. Check that the Dodo product is pay-what-you-want.`,
    )
  }

  const session = await client.checkoutSessions.create({
    product_cart: cart,
    return_url: options.returnUrl,
    metadata: options.metadata,
  })

  if (!session.checkout_url) {
    throw new Error('Dodo did not return a checkout link.')
  }
  return { url: session.checkout_url, sessionId: session.session_id }
}

export async function createServiceFeeCheckout(site: Site): Promise<string> {
  if (!site.kind) throw new Error('We have not started your site yet.')
  if (isPaidSite(site.status)) {
    throw new Error('This site has already been paid for.')
  }
  if (!env.DODO_SERVICE_FEE_PRODUCT_ID) {
    throw new Error('Card payments are not set up yet.')
  }

  const amount = serviceFeeCents(site.kind)
  const checkout = await createCheckoutSession({
    productId: env.DODO_SERVICE_FEE_PRODUCT_ID,
    amount,
    returnUrl: publicUrl(`/s/${site.id}?paid=1`),
    metadata: { site_id: site.id, purpose: 'service_fee' },
  })

  // The Dodo checkout URL is opaque; the session id is the only handle the
  // webhook can use, so remember it before the caller opens the page.
  await db
    .insert(payments)
    .values({
      siteId: site.id,
      dodoSessionId: checkout.sessionId,
      amount,
      status: 'pending',
    })
    .onConflictDoNothing()

  publishSiteEvent({
    siteId: site.id,
    kind: 'payment',
    message: 'Maya texted you a secure payment link.',
  })

  return checkout.url
}

async function readProducts(siteId: string): Promise<Product[]> {
  const raw = await fs.readFile(
    path.join(siteContentDir(siteId), 'products.json'),
    'utf8',
  )
  const parsed: unknown = JSON.parse(raw)
  return z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      price: z.number().int().nonnegative(),
      description: z.string().optional(),
    }),
  ).parse(parsed)
}

export async function createOrderCheckout(
  site: Site,
  input: z.infer<typeof checkoutInput>,
): Promise<string> {
  if (site.kind !== 'webapp') throw new Error('This page cannot take orders.')
  if (!isPaidSite(site.status)) {
    throw new Error('This shop is not live yet.')
  }
  if (!env.DODO_ORDER_PRODUCT_ID) {
    throw new Error('Card payments are not set up yet.')
  }

  const products = await readProducts(site.id)
  const items: OrderItem[] = []
  let amount = 0

  for (const requested of input.items) {
    const product = products.find((entry) => entry.id === requested.productId)
    if (!product) throw new Error('That item is no longer available.')
    const quantity = Math.max(1, Math.min(20, requested.quantity))
    amount += product.price * quantity
    items.push({
      id: product.id,
      name: product.name,
      price: product.price,
      quantity,
    })
  }

  if (amount <= 0) throw new Error('The cart total is empty.')
  if (amount > 2_000_000) throw new Error('That order is too large for online checkout.')

  const checkout = await createCheckoutSession({
    productId: env.DODO_ORDER_PRODUCT_ID,
    amount,
    returnUrl: `${sitePublicUrl(site.id, site.slug)}?order=paid`,
    metadata: { site_id: site.id, purpose: 'order' },
  })

  await db.insert(orders).values({
    siteId: site.id,
    itemsJson: JSON.stringify(items),
    amount,
    customerName: input.customerName ?? null,
    dodoSessionId: checkout.sessionId,
    status: 'pending',
  })

  return checkout.url
}

type PaymentLike = {
  checkout_session_id?: string | null
  payment_id?: string | null
  total_amount?: number | null
  customer?: { name?: string | null; email?: string | null } | null
}

type WebhookLike = {
  type?: string
  data?: PaymentLike
}

export async function handleDodoWebhook(rawBody: string, headers: Headers): Promise<void> {
  const client = dodo()
  if (!env.DODO_PAYMENTS_WEBHOOK_KEY) {
    throw new Error('DODO_PAYMENTS_WEBHOOK_KEY is missing')
  }

  const headerRecord: Record<string, string> = {}
  headers.forEach((value, key) => {
    headerRecord[key] = value
  })

  const event = client.webhooks.unwrap(rawBody, {
    headers: headerRecord,
    key: env.DODO_PAYMENTS_WEBHOOK_KEY,
  }) as WebhookLike

  if (event.type !== 'payment.succeeded' || !event.data) {
    return
  }

  const payment = event.data
  const checkoutId = payment.checkout_session_id ?? payment.payment_id
  if (!checkoutId) {
    console.error('[dodo] payment.succeeded had no checkout session id')
    return
  }

  const [feeRow] = await db
    .select()
    .from(payments)
    .where(eq(payments.dodoSessionId, checkoutId))
    .limit(1)

  if (feeRow) {
    if (feeRow.status === 'paid') return
    await db
      .update(payments)
      .set({ status: 'paid' })
      .where(eq(payments.id, feeRow.id))

    const site = await markSitePaid(feeRow.siteId)
    publishSiteEvent({
      siteId: site.id,
      kind: 'payment',
      message: 'Payment received. Thank you!',
    })
    publishSiteEvent({
      siteId: site.id,
      kind: 'voice',
      message:
        'The payment just came through. Tell the caller thank you, and that the site is being finalized now. They will get the live link by text in a moment.',
    })

    try {
      await tellBuilder(
        site.id,
        'Payment received. Remove the prototype banner reference, check every page, then call deploy so the caller gets the live link.',
      )
    } catch (error) {
      console.error('[dodo] could not tell the builder about payment:', error)
    }
    return
  }

  const [orderRow] = await db
    .select()
    .from(orders)
    .where(eq(orders.dodoSessionId, checkoutId))
    .limit(1)

  if (!orderRow) {
    console.error(`[dodo] no local row matches checkout ${checkoutId}`)
    return
  }
  if (orderRow.status === 'paid') return

  const site = await getSiteById(orderRow.siteId)
  if (!site) return

  await db
    .update(orders)
    .set({ status: 'paid' })
    .where(eq(orders.id, orderRow.id))

  const items = JSON.parse(orderRow.itemsJson) as OrderItem[]
  const customerName = payment.customer?.name ?? orderRow.customerName
  const itemList = items
    .map((item) => `${item.quantity}× ${item.name}`)
    .join(', ')
  const total = `$${(orderRow.amount / 100).toFixed(2)}`

  publishSiteEvent({
    siteId: site.id,
    kind: 'order',
    message: `New order: ${itemList} (${total}).`,
  })
  publishSiteEvent({
    siteId: site.id,
    kind: 'voice',
    message: `A new order just came in for ${total}. Tell the caller what was ordered and that the details are on their orders page.`,
  })

  const ordersLink = publicUrl(siteOrdersUrl(site.ownerToken))
  const ownerText = `New order: ${itemList} — ${total}.${
    customerName ? ` From ${customerName}.` : ''
  } See it: ${ordersLink}`
  await sendSms(site.ownerPhone, ownerText)
}

export async function listOrders(siteId: string): Promise<OrderSummary[]> {
  const rows = await db.select().from(orders).where(eq(orders.siteId, siteId))
  return rows
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .map((row) => ({
      id: row.id,
      items: JSON.parse(row.itemsJson) as OrderItem[],
      amount: row.amount,
      customerName: row.customerName,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
    }))
}
