import { z } from 'zod'

export const projectKinds = ['landing', 'webapp'] as const

export const createProjectInput = z.object({
  kind: z.enum(projectKinds),
  businessName: z.string().min(1).max(120),
})

export const tellVoiceInput = z.object({
  message: z.string().min(1).max(200),
})

export const CALLER_TEXT_LIMIT_PER_CALL = 6
export const TELL_VOICE_MESSAGE_LIMIT = 200
export const CREATE_PROJECT_LIMIT_PER_CALL = 2

// The caller's phone is the account; these are the only statuses a site has.
export const siteStatuses = ['new', 'prototype', 'paid', 'live'] as const

export type ProjectKind = z.infer<typeof createProjectInput>['kind']
export type SiteStatus = (typeof siteStatuses)[number]
