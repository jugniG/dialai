import { createFileRoute } from '@tanstack/react-router'
import { createProjectInput } from '@dialsite/shared'
import { authenticateBuilder } from '#/server/bridge/internal-auth'
import { noteCreateProject } from '#/server/bridge/service'
import { json, jsonError } from '#/server/http'
import { createProject } from '#/server/projects/workspace'
import { CREATE_PROJECT_LIMIT_PER_CALL } from '@dialsite/shared'

export const Route = createFileRoute('/api/internal/builder/create-project')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = await authenticateBuilder(request)
        if (auth instanceof Response) return auth

        const parsed = createProjectInput.safeParse(auth.body)
        if (!parsed.success) {
          return jsonError(
            'Expected kind ("landing" or "webapp") and a business name.',
            422,
          )
        }

        const used = noteCreateProject(auth.siteId)
        if (used > CREATE_PROJECT_LIMIT_PER_CALL) {
          return jsonError(
            `This call already created ${CREATE_PROJECT_LIMIT_PER_CALL} sites. Keep editing the current one.`,
            409,
          )
        }

        try {
          const project = await createProject({
            siteId: auth.siteId,
            kind: parsed.data.kind,
            businessName: parsed.data.businessName,
          })
          return json({ ok: true, ...project })
        } catch (error) {
          console.error('[builder] create-project failed:', error)
          return jsonError(
            error instanceof Error ? error.message : 'Could not create the site',
            500,
          )
        }
      },
    },
  },
})
