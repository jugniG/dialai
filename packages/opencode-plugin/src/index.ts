import { readFileSync } from 'node:fs'
import path from 'node:path'
import { tool, type Plugin } from '@opencode-ai/plugin'

type SiteConfig = {
  siteId: string
  token: string
  webUrl: string
}

function readSiteConfig(directory: string): SiteConfig {
  const file = path.join(directory, '.dialsite.json')
  let raw: string
  try {
    raw = readFileSync(file, 'utf8')
  } catch {
    throw new Error(
      `This folder is not connected to a DialSite site (missing ${file}).`,
    )
  }

  let parsed: Partial<SiteConfig>
  try {
    parsed = JSON.parse(raw) as Partial<SiteConfig>
  } catch {
    throw new Error(`${file} is not valid JSON.`)
  }

  if (!parsed.siteId || !parsed.token || !parsed.webUrl) {
    throw new Error(`${file} is missing siteId, token or webUrl.`)
  }
  return parsed as SiteConfig
}

async function callBuilder(
  directory: string,
  endpoint: string,
  body: Record<string, unknown>,
): Promise<unknown> {
  const config = readSiteConfig(directory)
  const response = await fetch(`${config.webUrl}${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.token}`,
    },
    body: JSON.stringify({ siteId: config.siteId, ...body }),
  })

  const text = await response.text()
  if (!response.ok) {
    throw new Error(
      `DialSite rejected ${endpoint} (${response.status}): ${text.slice(0, 500)}`,
    )
  }
  try {
    return JSON.parse(text) as unknown
  } catch {
    return text
  }
}

export const DialSitePlugin: Plugin = async () => {
  return {
    tool: {
      create_project: tool({
        description:
          'Create the customer site from a template. Call this once, before writing any site files. kind is "landing" for a one-page site or "webapp" for a shop or booking app.',
        args: {
          kind: tool.schema.enum(['landing', 'webapp']),
          businessName: tool.schema
            .string()
            .min(1)
            .max(120)
            .describe('The business name exactly as the caller said it.'),
        },
        async execute(args, context) {
          const result = await callBuilder(
            context.directory,
            '/api/internal/builder/create-project',
            {
              kind: args.kind,
              businessName: args.businessName,
            },
          )
          return {
            output: `Created the ${args.kind} project for ${args.businessName}. The starter files are in site/.\n${JSON.stringify(
              result,
            )}`,
            title: `Created ${args.kind}`,
          }
        },
      }),

      tell_voice: tool({
        description:
          'Say one short sentence to the caller through the voice assistant. Use it when the preview has real content, when you need something only the caller can provide, or when you finished or failed a request.',
        args: {
          message: tool.schema
            .string()
            .min(1)
            .max(200)
            .describe(
              'One sentence in plain language. No file names, tools, models, agents or commands.',
            ),
        },
        async execute(args, context) {
          await callBuilder(
            context.directory,
            '/api/internal/builder/tell-voice',
            { message: args.message },
          )
          return { output: 'The caller was told.', title: 'Told the caller' }
        },
      }),

      revert_last_change: tool({
        description:
          'Undo the most recent committed change to the site. Use when the caller says the last change was wrong.',
        args: {},
        async execute(_args, context) {
          const result = await callBuilder(
            context.directory,
            '/api/internal/builder/revert',
            {},
          )
          return {
            output: `The previous version is back.\n${JSON.stringify(result)}`,
            title: 'Undid the last change',
          }
        },
      }),

      deploy: tool({
        description:
          'Publish the paid site and text the caller the live link. Only use after payment has been received.',
        args: {},
        async execute(_args, context) {
          const result = await callBuilder(
            context.directory,
            '/api/internal/builder/deploy',
            {},
          )
          return {
            output: `The site is live.\n${JSON.stringify(result)}`,
            title: 'Deployed',
          }
        },
      }),
    },
  }
}

export default DialSitePlugin
