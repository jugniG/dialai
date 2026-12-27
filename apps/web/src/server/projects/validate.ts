import fs from 'node:fs/promises'
import path from 'node:path'
import { siteContentDir } from '#/server/projects/paths'

const ALLOWED_EXTENSIONS = new Set([
  '.html',
  '.css',
  '.js',
  '.mjs',
  '.json',
  '.svg',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.avif',
  '.ico',
  '.txt',
  '.md',
  '.woff2',
])

const CDN_HOSTS = new Set([
  'cdn.tailwindcss.com',
  'unpkg.com',
  'cdn.jsdelivr.net',
  'esm.sh',
  'fonts.googleapis.com',
  'fonts.gstatic.com',
])

const FORBIDDEN_NAMES = new Set([
  'package.json',
  'package-lock.json',
  'pnpm-lock.yaml',
  'yarn.lock',
  '.env',
  '.env.local',
])

const MAX_FILE_BYTES = 5 * 1024 * 1024
const MAX_FILES = 250

export type ValidationResult =
  | { ok: true; files: number }
  | { ok: false; errors: string[] }

function hostOf(url: string): string | null {
  try {
    return new URL(url).hostname
  } catch {
    return null
  }
}

async function listFiles(
  directory: string,
  root: string,
): Promise<Array<{ absolute: string; relative: string }>> {
  const entries = await fs.readdir(directory, { withFileTypes: true })
  const files: Array<{ absolute: string; relative: string }> = []
  for (const entry of entries) {
    const absolute = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      if (['node_modules', '.git', 'assets'].includes(entry.name)) continue
      files.push(...(await listFiles(absolute, root)))
      continue
    }
    files.push({ absolute, relative: path.relative(root, absolute) })
  }
  return files
}

function inspectText(file: string, contents: string, errors: string[]): void {
  const lower = contents.toLowerCase()

  if (/<iframe\b/i.test(contents)) {
    errors.push(`${file}: iframes are not allowed`)
  }
  if (/<input[^>]+type\s*=\s*["']password["']/i.test(contents)) {
    errors.push(`${file}: login and password forms are not allowed`)
  }
  if (/<meta[^>]+http-equiv\s*=\s*["']refresh["']/i.test(contents)) {
    errors.push(`${file}: meta refresh is not allowed`)
  }
  if (/javascript\s*:/i.test(contents)) {
    errors.push(`${file}: javascript: URLs are not allowed`)
  }
  if (/\beval\s*\(/i.test(contents) || /new\s+Function\s*\(/i.test(contents)) {
    errors.push(`${file}: eval and new Function are not allowed`)
  }
  if (/dodopayments|dodo_payments|whsec_|sk_test_|sk_live_/i.test(contents)) {
    errors.push(`${file}: payment keys and Dodo code belong only on the server`)
  }

  for (const match of contents.matchAll(
    /<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi,
  )) {
    const src = match[1]
    if (src.startsWith('/') || src.startsWith('./') || src.startsWith('../')) {
      continue
    }
    const host = hostOf(src)
    if (!host || !CDN_HOSTS.has(host)) {
      errors.push(`${file}: script from ${src} is not allowed`)
    }
  }

  for (const match of contents.matchAll(
    /<form\b[^>]*\baction\s*=\s*["']([^"']+)["']/gi,
  )) {
    if (/^https?:\/\//i.test(match[1])) {
      errors.push(`${file}: forms may not submit to another website`)
    }
  }

  for (const match of contents.matchAll(
    /\b(?:fetch|import)\s*\(\s*["'`](https?:\/\/[^"'`]+)["'`]/gi,
  )) {
    errors.push(`${file}: external request to ${match[1]} is not allowed`)
  }

  for (const match of contents.matchAll(
    /(?:from|import)\s*["']([^"']+)["']/gi,
  )) {
    const specifier = match[1]
    if (specifier.startsWith('.') || specifier.startsWith('/')) continue
    if (specifier.startsWith('data:') || specifier.startsWith('node:')) {
      errors.push(`${file}: import from ${specifier} is not allowed`)
      continue
    }
    const url = specifier.startsWith('http') ? specifier : `https://${specifier}`
    const host = hostOf(url)
    if (!host || !CDN_HOSTS.has(host)) {
      errors.push(`${file}: package import ${specifier} is not allowed`)
    }
  }

  if (!lower.includes('prototype')) {
    // The banner is injected by the server, so this is only informational and
    // deliberately not an error.
  }
}

async function validateProducts(contentRoot: string, errors: string[]) {
  const productsPath = path.join(contentRoot, 'products.json')
  try {
    const raw = await fs.readFile(productsPath, 'utf8')
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed) || parsed.length === 0) {
      errors.push('products.json: expected a non-empty array of products')
      return
    }
    if (parsed.length > 60) {
      errors.push('products.json: too many products')
      return
    }
    for (const item of parsed) {
      if (
        typeof item !== 'object' ||
        item === null ||
        typeof (item as { id?: unknown }).id !== 'string' ||
        typeof (item as { name?: unknown }).name !== 'string' ||
        typeof (item as { price?: unknown }).price !== 'number' ||
        !Number.isInteger((item as { price: number }).price) ||
        (item as { price: number }).price < 0 ||
        (item as { price: number }).price > 500_000
      ) {
        errors.push(
          'products.json: each product needs a string id, string name and integer price in cents',
        )
        return
      }
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return
    errors.push('products.json: could not be read as JSON')
  }
}

export async function validateSite(siteId: string): Promise<ValidationResult> {
  const root = siteContentDir(siteId)
  const errors: string[] = []

  let files: Array<{ absolute: string; relative: string }>
  try {
    files = await listFiles(root, root)
  } catch (error) {
    console.error('[validation] could not read the site folder:', error)
    return { ok: false, errors: ['The site folder could not be read.'] }
  }

  if (files.length > MAX_FILES) {
    return { ok: false, errors: ['Too many files for one site.'] }
  }

  for (const file of files) {
    const name = path.basename(file.relative)
    const extension = path.extname(name).toLowerCase()

    if (name.startsWith('.')) {
      errors.push(`${file.relative}: hidden files are not allowed`)
      continue
    }
    if (FORBIDDEN_NAMES.has(name)) {
      errors.push(`${file.relative}: this file is managed by the platform`)
      continue
    }
    if (!ALLOWED_EXTENSIONS.has(extension)) {
      errors.push(`${file.relative}: file type ${extension || '(none)'} is not allowed`)
      continue
    }

    const stat = await fs.stat(file.absolute)
    if (stat.size > MAX_FILE_BYTES) {
      errors.push(`${file.relative}: file is too large`)
      continue
    }

    if (
      ['.html', '.css', '.js', '.mjs', '.json', '.svg'].includes(extension)
    ) {
      const contents = await fs.readFile(file.absolute, 'utf8')
      inspectText(file.relative, contents, errors)
    }
  }

  await validateProducts(root, errors)

  return errors.length > 0 ? { ok: false, errors } : { ok: true, files: files.length }
}
