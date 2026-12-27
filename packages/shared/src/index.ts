import { z } from 'zod'

export const projectKinds = ['landing', 'webapp'] as const
export const siteStatuses = ['new', 'prototype', 'paid', 'live'] as const

export type ProjectKind = (typeof projectKinds)[number]
export type SiteStatus = (typeof siteStatuses)[number]

export const createProjectInput = z.object({
  kind: z.enum(projectKinds),
  businessName: z.string().min(1).max(120),
})

export const tellVoiceInput = z.object({
  message: z.string().min(1).max(200),
})

export const tellBuilderInput = z.object({
  message: z.string().min(1).max(1000),
  interrupt: z.boolean().optional(),
})

export const textCallerLink = z.enum(['preview', 'upload', 'payment', 'live'])

export const textCallerInput = z.object({
  message: z.string().min(1).max(320),
  link: textCallerLink.optional(),
})

export const cartItemInput = z.object({
  productId: z.string().min(1).max(80),
  quantity: z.number().int().min(1).max(20),
})

export const checkoutInput = z.object({
  items: z.array(cartItemInput).min(1).max(20),
  customerName: z.string().max(80).optional(),
})

export const CALLER_TEXT_LIMIT_PER_CALL = 6
export const TELL_VOICE_MESSAGE_LIMIT = 200
export const CREATE_PROJECT_LIMIT_PER_CALL = 2
export const UPLOAD_LIMIT_PER_DAY = 10
export const UPLOAD_MAX_BYTES = 10 * 1024 * 1024

/** One line in a caller-visible activity feed. Never contains internals. */
export type SiteEventKind =
  | 'status'
  | 'builder'
  | 'tool'
  | 'upload'
  | 'payment'
  | 'order'
  | 'deploy'
  | 'voice'
  | 'error'

export type SiteEvent = {
  id: number
  siteId: string
  kind: SiteEventKind
  message: string
  at: string
}

/** A product the generated web app can sell. Prices are in cents. */
export type Product = {
  id: string
  name: string
  price: number
  description?: string
}

export type OrderItem = {
  id: string
  name: string
  price: number
  quantity: number
}

export type OrderSummary = {
  id: string
  items: OrderItem[]
  amount: number
  customerName: string | null
  status: string
  createdAt: string
}

export type PublicSite = {
  id: string
  slug: string
  kind: ProjectKind | null
  status: SiteStatus
  previewUrl: string
  uploadUrl: string | null
  createdAt: string
}

export const LIVE_PHONE_MASK = (phone: string) => {
  const digits = phone.replace(/\D/g, '')
  return digits.length > 4 ? `•••• ${digits.slice(-4)}` : '••••'
}
