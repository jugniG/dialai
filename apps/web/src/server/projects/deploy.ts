import fs from 'node:fs/promises'
import path from 'node:path'
import { db } from '#/db'
import { deployments } from '#/db/schema'
import { isPaidSite, liveRoot, sitePublicUrl } from '#/server/config'
import { publishSiteEvent } from '#/server/events/bus'
import { sendSms } from '#/server/integrations/twilio-sms'
import { siteAssetsDir, siteContentDir } from '#/server/projects/paths'
import { validateSite } from '#/server/projects/validate'
import { getSiteById, markSiteLive } from '#/server/sites/service'

export async function deploySite(
  siteId: string,
): Promise<{ url: string; texted: boolean }> {
  const site = await getSiteById(siteId)
  if (!site) throw new Error('Site not found')
  if (!site.kind) throw new Error('There is no site to deploy yet.')
  if (!isPaidSite(site.status)) {
    throw new Error(
      'The site has to be paid for before it can go live. Ask the caller to use the payment link first.',
    )
  }

  const validation = await validateSite(siteId)
  if (!validation.ok) {
    throw new Error(
      `The site failed its final checks. Fix these, then deploy again:\n${validation.errors
        .slice(0, 6)
        .join('\n')}`,
    )
  }

  await fs.mkdir(liveRoot, { recursive: true })
  const destination = path.join(liveRoot, site.slug)
  await fs.rm(destination, { recursive: true, force: true })
  await fs.mkdir(destination, { recursive: true })
  await fs.cp(siteContentDir(siteId), destination, { recursive: true })

  // Uploaded photos live outside the builder's editable folder; publish them
  // alongside the site so preview and live references resolve the same way.
  const assets = siteAssetsDir(siteId)
  try {
    await fs.access(assets)
    await fs.cp(assets, path.join(destination, 'assets'), { recursive: true })
  } catch {
    // A site without uploads is fine.
  }

  const url = sitePublicUrl(site.id, site.slug)
  await db.insert(deployments).values({ siteId: site.id, url })
  await markSiteLive(site.id)

  publishSiteEvent({
    siteId: site.id,
    kind: 'deploy',
    message: 'Your site is live.',
  })
  publishSiteEvent({
    siteId: site.id,
    kind: 'voice',
    message:
      'The site is now live and the link has been texted to the caller. Tell them it is live in one short sentence.',
  })

  const texted = await sendSms(site.ownerPhone, `Your site is live: ${url}`)
  return { url, texted }
}
