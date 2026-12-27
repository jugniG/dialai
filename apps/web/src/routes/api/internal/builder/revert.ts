import { createFileRoute } from '@tanstack/react-router'
import { authenticateBuilder } from '#/server/bridge/internal-auth'
import { publishSiteEvent } from '#/server/events/bus'
import { json, jsonError } from '#/server/http'
import { revertLastCommit } from '#/server/projects/git'
import { siteDir } from '#/server/projects/paths'

export const Route = createFileRoute('/api/internal/builder/revert')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = await authenticateBuilder(request)
        if (auth instanceof Response) return auth

        try {
          await revertLastCommit(siteDir(auth.siteId))
          publishSiteEvent({
            siteId: auth.siteId,
            kind: 'status',
            message: 'The last change was undone.',
          })
          publishSiteEvent({
            siteId: auth.siteId,
            kind: 'voice',
            message:
              'The last change has been undone. Tell the caller it is back to the previous version.',
          })
          return json({ ok: true })
        } catch (error) {
          console.error('[builder] revert failed:', error)
          return jsonError(
            error instanceof Error ? error.message : 'Nothing to undo',
            409,
          )
        }
      },
    },
  },
})
