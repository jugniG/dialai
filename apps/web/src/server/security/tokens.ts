import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { internalSecret } from '#/server/config'

const UPLOAD_TOKEN_TTL_MS = 24 * 60 * 60 * 1000

export function builderToken(siteId: string): string {
  return createHmac('sha256', internalSecret())
    .update(`builder:${siteId}`)
    .digest('base64url')
}

export function verifyBuilderToken(siteId: string, token: string): boolean {
  const expected = builderToken(siteId)
  const a = Buffer.from(expected)
  const b = Buffer.from(token)
  return a.length === b.length && timingSafeEqual(a, b)
}

export function newUploadToken(): string {
  return `${Date.now() + UPLOAD_TOKEN_TTL_MS}.${randomBytes(18).toString('base64url')}`
}

export function uploadTokenIsFresh(token: string): boolean {
  const expiresAt = Number(token.split('.')[0])
  return Number.isFinite(expiresAt) && expiresAt > Date.now()
}

export function newOwnerToken(): string {
  return randomBytes(24).toString('base64url')
}

export function voiceWsSignature(
  callSid: string,
  phone: string,
  expiresAt: number,
): string {
  return createHmac('sha256', internalSecret())
    .update(`voice:${callSid}:${phone}:${expiresAt}`)
    .digest('base64url')
}

export function verifyVoiceWsSignature(
  callSid: string,
  phone: string,
  expiresAt: number,
  signature: string,
): boolean {
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) return false
  const expected = voiceWsSignature(callSid, phone, expiresAt)
  const a = Buffer.from(expected)
  const b = Buffer.from(signature)
  return a.length === b.length && timingSafeEqual(a, b)
}
