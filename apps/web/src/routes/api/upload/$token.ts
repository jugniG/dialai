import { createFileRoute } from '@tanstack/react-router'
import { json, jsonError } from '#/server/http'
import { allowRequest, clientKey } from '#/server/rate-limit'
import { uploadTokenIsFresh } from '#/server/security/tokens'
import { getSiteByUploadToken } from '#/server/sites/service'
import { saveUploads } from '#/server/uploads/service'

export const Route = createFileRoute('/api/upload/$token')({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        if (!allowRequest(clientKey(request, 'upload'), 12, 60 * 60_000)) {
          return jsonError('Too many uploads. Try again later.', 429)
        }

        if (!uploadTokenIsFresh(params.token)) {
          return jsonError('This upload link has expired. Call us for a new one.', 410)
        }

        const site = await getSiteByUploadToken(params.token)
        if (!site || site.uploadToken !== params.token) {
          return jsonError('This upload link is not valid.', 404)
        }

        let form: FormData
        try {
          form = await request.formData()
        } catch (error) {
          console.error('[uploads] unreadable form:', error)
          return jsonError('Could not read the upload.', 400)
        }

        const files = form
          .getAll('photos')
          .filter((value): value is File => value instanceof File)
        if (files.length === 0) {
          return jsonError('Choose at least one photo.', 422)
        }

        try {
          const result = await saveUploads(site, files)
          return json(result)
        } catch (error) {
          console.error('[uploads] failed:', error)
          return jsonError(
            error instanceof Error ? error.message : 'Could not save the photos',
            400,
          )
        }
      },
    },
  },
})
