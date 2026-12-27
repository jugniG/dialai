import path from 'node:path'
import { env } from '#/env'
import type { ProjectKind } from '@dialsite/shared'

const stripTrailingSlash = (value: string) => value.replace(/\/+$/, '')

export const appUrl = stripTrailingSlash(env.APP_URL)
export const sitesRoot = path.resolve(process.cwd(), env.SITES_ROOT)
export const liveRoot = path.resolve(process.cwd(), env.LIVE_ROOT)
export const templatesRoot = path.resolve(process.cwd(), env.TEMPLATES_ROOT)

export const publicUrl = (pathname: string) =>
  pathname.startsWith('http') ? pathname : `${appUrl}${pathname}`

export function internalSecret(): string {
  return (
    env.INTERNAL_SECRET ??
    env.TWILIO_AUTH_TOKEN ??
    env.DATABASE_URL ??
    'dialsite-local'
  )
}

export function webInternalUrl(): string {
  return stripTrailingSlash(env.WEB_INTERNAL_URL ?? appUrl)
}

export function serviceFeeCents(kind: ProjectKind | null): number {
  return kind === 'webapp'
    ? env.SERVICE_FEE_WEBAPP_CENTS
    : env.SERVICE_FEE_LANDING_CENTS
}

export function sitePublicUrl(siteId: string, slug: string): string {
  if (!env.SITES_DOMAIN) return publicUrl(`/api/preview/${siteId}/`)
  return `https://${slug}.${env.SITES_DOMAIN}`
}

export function previewPath(siteId: string): string {
  return `/api/preview/${siteId}/`
}

export function isPaidSite(status: string): boolean {
  return status === 'paid' || status === 'live'
}

export function isProduction(): boolean {
  return env.NODE_ENV === 'production'
}
