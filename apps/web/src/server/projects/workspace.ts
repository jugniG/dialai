import fs from 'node:fs/promises'
import path from 'node:path'
import { createId } from '@paralleldrive/cuid2'
import type { ProjectKind } from '@dialsite/shared'
import { appUrl, templatesRoot, webInternalUrl } from '#/server/config'
import { publishSiteEvent } from '#/server/events/bus'
import { builderToken } from '#/server/security/tokens'
import { getSiteById, setProject, type Site } from '#/server/sites/service'
import { siteContentDir, siteDir } from '#/server/projects/paths'
import { commitAll, ensureRepo } from '#/server/projects/git'

const TEXT_FILES = new Set(['.html', '.css', '.js', '.mjs', '.json', '.md'])
const TEMPLATE_PLUGIN = path.resolve(
  process.cwd(),
  '../../packages/opencode-plugin/src/index.ts',
)

const siteIgnore = `*
!.gitignore
!AGENTS.md
!NOTES.md
!site
!site/**
!assets
!assets/**
!opencode.json
!.opencode
!.opencode/**
`

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

async function writeIfMissing(file: string, contents: string): Promise<void> {
  try {
    await fs.access(file)
  } catch {
    await fs.writeFile(file, contents, 'utf8')
  }
}

async function personalise(
  directory: string,
  replacements: Record<string, string>,
): Promise<void> {
  const entries = await fs.readdir(directory, { withFileTypes: true })
  await Promise.all(
    entries.map(async (entry) => {
      const full = path.join(directory, entry.name)
      if (entry.isDirectory()) {
        await personalise(full, replacements)
        return
      }
      if (!TEXT_FILES.has(path.extname(entry.name))) return
      const original = await fs.readFile(full, 'utf8')
      let next = original
      for (const [token, value] of Object.entries(replacements)) {
        next = next.replaceAll(token, value)
      }
      if (next !== original) await fs.writeFile(full, next, 'utf8')
    }),
  )
}

function permissionConfig() {
  return {
    $schema: 'https://opencode.ai/config.json',
    share: 'disabled',
    autoupdate: false,
    permission: {
      edit: 'allow',
      webfetch: 'deny',
      websearch: 'deny',
      // The builder may inspect the folder it owns, nothing else. The
      // templates are plain HTML/CSS/JS, so it never needs a shell.
      read: 'allow',
      external_directory: 'deny',
      bash: 'deny',
    },
  }
}

/**
 * Creates the site workspace once per site: git repo, builder rules, plugin and
 * the per-site token the plugin uses to call back into the web app.
 */
export async function ensureWorkspace(site: Site): Promise<void> {
  const root = siteDir(site.id)
  await fs.mkdir(root, { recursive: true })
  await fs.mkdir(path.join(root, 'assets', 'uploads'), { recursive: true })
  await fs.mkdir(path.join(root, '.opencode', 'plugin'), { recursive: true })

  await writeIfMissing(path.join(root, '.gitignore'), siteIgnore)

  const rules = await fs.readFile(
    path.resolve(templatesRoot, 'AGENTS.md'),
    'utf8',
  )
  await writeIfMissing(path.join(root, 'AGENTS.md'), rules)

  await writeIfMissing(
    path.join(root, 'opencode.json'),
    `${JSON.stringify(permissionConfig(), null, 2)}\n`,
  )

  const pluginSource = await fs.readFile(TEMPLATE_PLUGIN, 'utf8')
  await fs.writeFile(
    path.join(root, '.opencode', 'plugin', 'dialsite.ts'),
    pluginSource,
    'utf8',
  )

  await fs.writeFile(
    path.join(root, '.dialsite.json'),
    `${JSON.stringify(
      {
        siteId: site.id,
        token: builderToken(site.id),
        webUrl: webInternalUrl(),
      },
      null,
      2,
    )}\n`,
    'utf8',
  )

  await ensureRepo(root)
  await commitAll(root, 'Set up the workspace')
}

export async function createProject(options: {
  siteId: string
  kind: ProjectKind
  businessName: string
}): Promise<{ businessName: string; kind: ProjectKind }> {
  const site = await getSiteById(options.siteId)
  if (!site) throw new Error('Site not found')

  await ensureWorkspace(site)

  const template = path.resolve(templatesRoot, options.kind)
  const destination = siteContentDir(site.id)
  await fs.rm(destination, { recursive: true, force: true })
  await fs.mkdir(destination, { recursive: true })
  await fs.cp(template, destination, { recursive: true })

  await personalise(destination, {
    '{{BUSINESS_NAME}}': escapeHtml(options.businessName),
    '{{BUSINESS_NAME_ATTR}}': escapeHtml(options.businessName),
    '{{SITE_ID}}': site.id,
    '{{API_BASE}}': escapeHtml(appUrl),
    '{{YEAR}}': String(new Date().getFullYear()),
  })

  const notesPath = path.join(siteDir(site.id), 'NOTES.md')
  await writeIfMissing(
    notesPath,
    `# ${options.businessName}\n\n- Kind: ${options.kind}\n- Built: ${new Date().toISOString()}\n- Missing: photos, real contact details, opening hours (only if the caller gave none)\n- Preferences: none yet\n- Sample content: the template's copy and products.json prices are placeholders. Replace them with the caller's real details before deploying.\n- Photos: uploaded files live in ../assets/uploads and are referenced from site/ as assets/uploads/<file>.jpg.\n- Payment: checkout is handled by the web app through the dialsite meta tags. Do not remove them.\n`,
  )

  await writeIfMissing(
    path.join(siteDir(site.id), 'AGENTS.md'),
    await fs.readFile(path.resolve(templatesRoot, 'AGENTS.md'), 'utf8'),
  )

  await setProject(site.id, options.kind, options.businessName)
  await commitAll(siteDir(site.id), `Create ${options.kind}: ${options.businessName}`)

  publishSiteEvent({
    siteId: site.id,
    kind: 'status',
    message: `Maya started building your ${options.kind === 'webapp' ? 'web app' : 'page'}.`,
  })

  return { businessName: options.businessName, kind: options.kind }
}

export async function newSiteFolder(siteId: string): Promise<string> {
  const root = siteDir(siteId)
  await fs.mkdir(path.join(root, 'assets', 'uploads'), { recursive: true })
  return root
}

export function newNoteId(): string {
  return createId()
}
