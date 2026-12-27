import twilio from 'twilio'
import { env } from '#/env'
import { appUrl } from '#/server/config'

let cached: ReturnType<typeof twilio> | null = null

function twilioClient(): ReturnType<typeof twilio> | null {
  if (!env.TWILIO_ACCOUNT_SID || !env.TWILIO_AUTH_TOKEN) return null
  if (!cached) {
    cached = twilio(env.TWILIO_ACCOUNT_SID, env.TWILIO_AUTH_TOKEN)
  }
  return cached
}

export function twilioConfigured(): boolean {
  return Boolean(
    env.TWILIO_ACCOUNT_SID &&
      env.TWILIO_AUTH_TOKEN &&
      env.TWILIO_PHONE_NUMBER,
  )
}

export async function sendSms(to: string, body: string): Promise<boolean> {
  const client = twilioClient()
  if (!client || !env.TWILIO_PHONE_NUMBER) {
    console.warn(`[sms] Twilio is not configured; skipped a text to ${to}`)
    return false
  }

  try {
    await client.messages.create({
      to,
      from: env.TWILIO_PHONE_NUMBER,
      body: body.slice(0, 1200),
    })
    return true
  } catch (error) {
    console.error('[sms] Twilio rejected a text:', error)
    return false
  }
}

/**
 * Twilio signs the exact public URL it called. Nitro may reconstruct a
 * different host behind a proxy, so accept either the request URL or the
 * configured public URL.
 */
export function twilioSignatureIsValid(
  request: Request,
  params: Record<string, string>,
): boolean {
  if (!env.TWILIO_AUTH_TOKEN) {
    if (env.NODE_ENV === 'production') {
      console.error('[sms] TWILIO_AUTH_TOKEN is missing in production')
      return false
    }
    console.warn('[sms] no Twilio token configured; skipping signature check')
    return true
  }

  const signature = request.headers.get('x-twilio-signature')
  if (!signature) return false

  const url = new URL(request.url)
  const candidates = new Set([
    request.url,
    `${appUrl}${url.pathname}${url.search}`,
  ])

  for (const candidate of candidates) {
    try {
      if (
        twilio.validateRequest(
          env.TWILIO_AUTH_TOKEN,
          signature,
          candidate,
          params,
        )
      ) {
        return true
      }
    } catch (error) {
      console.error('[sms] signature check failed:', error)
    }
  }
  return false
}

export async function downloadTwilioMedia(
  mediaUrl: string,
  maxBytes: number,
): Promise<{ buffer: Buffer; contentType: string } | null> {
  const headers: Record<string, string> = {}
  if (env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN) {
    headers.Authorization = `Basic ${Buffer.from(
      `${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`,
    ).toString('base64')}`
  }

  try {
    const response = await fetch(mediaUrl, { headers })
    if (!response.ok) {
      console.error(`[sms] media download returned ${response.status}`)
      return null
    }
    const contentType = response.headers.get('content-type') ?? ''
    if (!contentType.startsWith('image/')) return null
    const length = Number(response.headers.get('content-length') ?? 0)
    if (length > maxBytes) return null
    const buffer = Buffer.from(await response.arrayBuffer())
    if (buffer.byteLength > maxBytes) return null
    return { buffer, contentType }
  } catch (error) {
    console.error('[sms] media download failed:', error)
    return null
  }
}
