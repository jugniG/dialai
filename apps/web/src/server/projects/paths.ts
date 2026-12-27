import path from 'node:path'
import { sitesRoot } from '#/server/config'

export function siteDir(siteId: string): string {
  return path.join(sitesRoot, siteId)
}

export function siteContentDir(siteId: string): string {
  return path.join(siteDir(siteId), 'site')
}

export function siteUploadsDir(siteId: string): string {
  return path.join(siteDir(siteId), 'assets', 'uploads')
}

export function siteAssetsDir(siteId: string): string {
  return path.join(siteDir(siteId), 'assets')
}

export function isInside(root: string, candidate: string): boolean {
  const relative = path.relative(root, candidate)
  return (
    relative !== '' && !relative.startsWith('..') && !path.isAbsolute(relative)
  )
}
