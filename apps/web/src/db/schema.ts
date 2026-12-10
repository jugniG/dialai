import { createId } from '@paralleldrive/cuid2'
import { relations } from 'drizzle-orm'
import { integer, pgSchema, text, timestamp } from 'drizzle-orm/pg-core'

// drizzle-kit reads this file outside the app, so the schema has to come from
// the same `?schema=` the app uses. No env.ts here on purpose.
function getSchemaName(url = process.env.DATABASE_URL ?? ''): string {
  try {
    return new URL(url).searchParams.get('schema') ?? 'public'
  } catch {
    return 'public'
  }
}

export const appSchema = pgSchema(getSchemaName())

export const PROJECT_KINDS = ['landing', 'webapp'] as const
export type ProjectKind = (typeof PROJECT_KINDS)[number]

export const SITE_STATUSES = ['new', 'prototype', 'paid', 'live'] as const
export type SiteStatus = (typeof SITE_STATUSES)[number]

const id = () =>
  text('id')
    .primaryKey()
    .$defaultFn(() => createId())
const createdAt = () =>
  timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
const updatedAt = () =>
  timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date())

export const sites = appSchema.table('sites', {
  id: id(),
  slug: text('slug').notNull().unique(),
  // One site per phone number: the caller's number is the account.
  ownerPhone: text('owner_phone').notNull().unique(),
  kind: text('kind', { enum: PROJECT_KINDS }),
  status: text('status', { enum: SITE_STATUSES }).notNull().default('new'),
  uploadToken: text('upload_token').notNull().unique(),
  ownerToken: text('owner_token').notNull().unique(),
  callerSummary: text('caller_summary'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})

export const payments = appSchema.table('payments', {
  id: id(),
  siteId: text('site_id')
    .notNull()
    .references(() => sites.id, { onDelete: 'cascade' }),
  dodoSessionId: text('dodo_session_id').notNull().unique(),
  amount: integer('amount').notNull(),
  status: text('status').notNull().default('pending'),
  createdAt: createdAt(),
})

export const orders = appSchema.table('orders', {
  id: id(),
  siteId: text('site_id')
    .notNull()
    .references(() => sites.id, { onDelete: 'cascade' }),
  itemsJson: text('items_json').notNull(),
  amount: integer('amount').notNull(),
  customerName: text('customer_name'),
  dodoSessionId: text('dodo_session_id').unique(),
  status: text('status').notNull().default('pending'),
  createdAt: createdAt(),
})

// The live deployment is whatever the last row points at.
export const deployments = appSchema.table('deployments', {
  id: id(),
  siteId: text('site_id')
    .notNull()
    .references(() => sites.id, { onDelete: 'cascade' }),
  url: text('url').notNull(),
  createdAt: createdAt(),
})

export const sitesRelations = relations(sites, ({ many }) => ({
  payments: many(payments),
  orders: many(orders),
  deployments: many(deployments),
}))

export const paymentsRelations = relations(payments, ({ one }) => ({
  site: one(sites, { fields: [payments.siteId], references: [sites.id] }),
}))

export const ordersRelations = relations(orders, ({ one }) => ({
  site: one(sites, { fields: [orders.siteId], references: [sites.id] }),
}))

export const deploymentsRelations = relations(deployments, ({ one }) => ({
  site: one(sites, { fields: [deployments.siteId], references: [sites.id] }),
}))
