import { createFileRoute } from '@tanstack/react-router'
import { previewHeaders, readPreviewFile } from '#/server/projects/preview'
import { getSiteById } from '#/server/sites/service'

export const Route = createFileRoute('/api/preview/$')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const splat = params._splat ?? ''
        const [siteId, ...rest] = splat.split('/')
        if (!siteId) return new Response('Not found', { status: 404 })

        const site = await getSiteById(siteId)
        if (!site) return new Response('Not found', { status: 404 })

        const file = await readPreviewFile(site, rest.join('/'))
        if (!file) {
          return new Response('Not found', {
            status: 404,
            headers: {
              'Content-Type': 'text/plain; charset=utf-8',
              'Cache-Control': 'no-store',
            },
          })
        }

        return new Response(file.body as unknown as BodyInit, {
          headers: {
            ...previewHeaders,
            'Content-Type': file.contentType,
          },
        })
      },
    },
  },
})
