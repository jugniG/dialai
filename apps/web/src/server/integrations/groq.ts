import OpenAI from 'openai'
import { env } from '#/env'

let cached: OpenAI | null = null

export function groqConfigured(): boolean {
  return Boolean(env.GROQ_API_KEY)
}

export function groq(): OpenAI {
  if (!env.GROQ_API_KEY) {
    throw new Error(
      'GROQ_API_KEY is missing. Add it to .env before making a call.',
    )
  }
  if (!cached) {
    cached = new OpenAI({
      apiKey: env.GROQ_API_KEY,
      baseURL: env.GROQ_BASE_URL,
    })
  }
  return cached
}
