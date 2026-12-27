import fs from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import { Readable } from 'node:stream'
import path from 'node:path'
import { siteContentDir, siteAssetsDir, isInside } from '#/server/projects/paths'
import type { Site } from '#/server/sites/service'

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
}

const BANNER = `<style data-dialsite-banner>
[data-dialsite-banner]{position:fixed;z-index:2147483647;left:50%;bottom:18px;transform:translateX(-50%);
display:flex;gap:8px;align-items:center;background:#111;color:#f5f5f0;border-radius:999px;
padding:9px 16px;font:500 12px/1.2 ui-sans-serif,system-ui,-apple-system,sans-serif;
box-shadow:0 12px 32px rgba(0,0,0,.22);letter-spacing:.02em;white-space:nowrap}
[data-dialsite-banner] i{width:6px;height:6px;border-radius:50%;background:#f0b429;display:block}
@media(max-width:520px){[data-dialsite-banner]{bottom:12px;font-size:11px;padding:8px 13px}}
</style><div data-dialsite-banner role="status"><i></i> Prototype · not live yet</div>`

const CSP = [
  "default-src 'self'",
  "img-src 'self' data: blob: https:",
  "style-src 'self' 'unsafe-inline' https:",
  "script-src 'self' 'unsafe-inline' https://cdn.tailwindcss.com https://unpkg.com https://cdn.jsdelivr.net https://esm.sh",
  "font-src 'self' data: https:",
  "connect-src 'self'",
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ')

export type PreviewFile = {
  body: ReadableStream<Uint8Array> | Buffer
  contentType: string
  isHtml: boolean
}

function withBanner(html: string): string {
  if (html.includes('data-dialsite-banner')) return html
  if (/<\/body>/i.test(html)) {
    return html.replace(/<\/body>/i, `${BANNER}</body>`)
  }
  return `${html}${BANNER}`
}

export async function readPreviewFile(
  site: Site,
  requestedPath: string,
): Promise<PreviewFile | null> {
  let decoded: string
  try {
    decoded = decodeURIComponent(requestedPath)
  } catch {
    return null
  }

  const relative = decoded.replace(/^\/+/, '')
  const assetsRoot = siteAssetsDir(site.id)
  const contentRoot = siteContentDir(site.id)
  const servesUploads = relative === 'assets' || relative.startsWith('assets/')

  const baseRoot = servesUploads ? assetsRoot : contentRoot
  const relativeInsideRoot = servesUploads
    ? relative.replace(/^assets\/?/, '')
    : relative
  const resolvedPath = path.resolve(baseRoot, relativeInsideRoot)

  if (resolvedPath !== path.resolve(baseRoot) && !isInside(baseRoot, resolvedPath)) {
    return null
  }

  let filePath = resolvedPath
  try {
    const stat = await fs.stat(filePath)
    if (stat.isDirectory()) filePath = path.join(filePath, 'index.html')
  } catch {
    if (!path.extname(filePath)) filePath = `${filePath}.html`
  }

  try {
    const stat = await fs.stat(filePath)
    if (!stat.isFile()) return null
    const contentType =
      CONTENT_TYPES[path.extname(filePath).toLowerCase()] ??
      'application/octet-stream'
    const isHtml = path.extname(filePath).toLowerCase() === '.html'

    if (isHtml && site.status !== 'live') {
      const html = await fs.readFile(filePath, 'utf8')
      return {
        body: Buffer.from(withBanner(html), 'utf8'),
        contentType,
        isHtml,
      }
    }

    const nodeStream = createReadStream(filePath)
    return {
      body: Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>,
      contentType,
      isHtml,
    }
  } catch {
    return null
  }
}

export const previewHeaders = {
  'Content-Security-Policy': CSP,
  'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'no-referrer',
  'Cache-Control': 'no-store',
}
