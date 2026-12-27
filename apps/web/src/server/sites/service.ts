import { randomBytes } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { db } from '#/db'
import { sites } from '#/db/schema'
import { newOwnerToken, newUploadToken } from '#/server/security/tokens'
import type { ProjectKind } from '@dialsite/shared'
import type { InferSelectModel } from 'drizzle-orm'

export type Site = InferSelectModel<typeof sites>

function randomSlug(): string {
  return `site-${randomBytes(5).toString('hex')}`
}

export function slugify(value: string): string {
  const slug = value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  return slug || 'my-site'
}

async function slugIsTaken(slug: string): Promise<boolean> {
  const [row] = await db
    .select({ id: sites.id })
    .from(sites)
    .where(eq(sites.slug, slug))
    .limit(1)
  return Boolean(row)
}

export async function uniqueSlug(base: string): Promise<string> {
  const root = slugify(base)
  if (!(await slugIsTaken(root))) return root
  for (let attempt = 2; attempt < 100; attempt++) {
    const candidate = `${root}-${attempt}`
    if (!(await slugIsTaken(candidate))) return candidate
  }
  return `${root}-${randomBytes(3).toString('hex')}`
}

export async function findSiteByPhone(phone: string): Promise<Site | null> {
  const [row] = await db
    .select()
    .from(sites)
    .where(eq(sites.ownerPhone, phone))
    .limit(1)
  return row ?? null
}

export async function getSiteById(siteId: string): Promise<Site | null> {
  const [row] = await db
    .select()
    .from(sites)
    .where(eq(sites.id, siteId))
    .limit(1)
  return row ?? null
}

export async function getSiteByUploadToken(token: string): Promise<Site | null> {
  const [row] = await db
    .select()
    .from(sites)
    .where(eq(sites.uploadToken, token))
    .limit(1)
  return row ?? null
}

export async function getSiteByOwnerToken(token: string): Promise<Site | null> {
  const [row] = await db
    .select()
    .from(sites)
    .where(eq(sites.ownerToken, token))
    .limit(1)
  return row ?? null
}

export async function findOrCreateSite(phone: string): Promise<Site> {
  const existing = await findSiteByPhone(phone)
  if (existing) return existing

  const [created] = await db
    .insert(sites)
    .values({
      ownerPhone: phone,
      slug: randomSlug(),
      uploadToken: newUploadToken(),
      ownerToken: newOwnerToken(),
    })
    .returning()

  if (!created) throw new Error('Could not create the site row')
  return created
}

export async function updateSite(
  siteId: string,
  values: Partial<typeof sites.$inferInsert>,
): Promise<Site> {
  const [updated] = await db
    .update(sites)
    .set(values)
    .where(eq(sites.id, siteId))
    .returning()
  if (!updated) throw new Error(`Site ${siteId} disappeared during an update`)
  return updated
}

export async function setProject(
  siteId: string,
  kind: ProjectKind,
  businessName: string,
): Promise<Site> {
  const site = await getSiteById(siteId)
  if (!site) throw new Error(`Site ${siteId} not found`)

  const slug =
    site.slug.startsWith('site-') && site.status !== 'live'
      ? await uniqueSlug(businessName)
      : site.slug

  return updateSite(siteId, { kind, slug, status: 'prototype' })
}

export async function markSitePaid(siteId: string): Promise<Site> {
  const site = await getSiteById(siteId)
  if (!site) throw new Error(`Site ${siteId} not found`)
  if (site.status === 'live' || site.status === 'paid') return site
  return updateSite(siteId, { status: 'paid' })
}

export async function markSiteLive(siteId: string): Promise<Site> {
  const site = await getSiteById(siteId)
  if (!site) throw new Error(`Site ${siteId} not found`)
  if (site.status === 'live') return site
  return updateSite(siteId, { status: 'live' })
}

export async function saveCallerSummary(
  siteId: string,
  summary: string,
): Promise<void> {
  await updateSite(siteId, { callerSummary: summary.slice(0, 1200) })
}

export function sitePreviewUrl(siteId: string): string {
  return `/api/preview/${siteId}/`
}

export function siteUploadUrl(token: string): string {
  return `/u/${token}`
}

export function siteOrdersUrl(ownerToken: string): string {
  return `/orders/${ownerToken}`
}
