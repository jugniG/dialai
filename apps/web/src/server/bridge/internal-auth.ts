import { jsonError, readJson } from '#/server/http'
import { verifyBuilderToken } from '#/server/security/tokens'

export type BuilderRequest<T> = {
  siteId: string
  body: T
}

/**
 * The builder runs in its own container and only holds a per-site token. Every
 * internal endpoint re-checks that token instead of trusting the URL.
 */
export async function authenticateBuilder<T extends Record<string, unknown>>(
  request: Request,
): Promise<BuilderRequest<T> | Response> {
  const authorization = request.headers.get('authorization') ?? ''
  const token = authorization.startsWith('Bearer ')
    ? authorization.slice('Bearer '.length).trim()
    : ''
  if (!token) return jsonError('Missing builder token', 401)

  const body = await readJson<T>(request)
  if (!body) return jsonError('Expected a JSON body', 400)

  const siteId = typeof body.siteId === 'string' ? body.siteId : ''
  if (!siteId) return jsonError('Missing siteId', 400)
  if (!verifyBuilderToken(siteId, token)) {
    return jsonError('Invalid builder token', 401)
  }

  return { siteId, body }
}
