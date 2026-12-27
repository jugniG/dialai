import { createEnv } from '@t3-oss/env-core'
import { z } from 'zod'

export const env = createEnv({
  server: {
    DATABASE_URL: z.string().url(),
    APP_URL: z.string().url().default('http://localhost:3000'),
    SITES_ROOT: z.string().default('./data/sites'),
    LIVE_ROOT: z.string().default('./data/live'),
    TEMPLATES_ROOT: z.string().default('../../templates'),

    // The public suffix for a finished site. Empty means "serve the preview
    // URL instead", which is what local development does.
    SITES_DOMAIN: z.string().optional(),

    // Signs builder tool tokens and the voice WebSocket URL. Falls back to the
    // Twilio token, then to the database URL, so a single-secret deployment
    // still works.
    INTERNAL_SECRET: z.string().optional(),

    TWILIO_ACCOUNT_SID: z.string().optional(),
    TWILIO_AUTH_TOKEN: z.string().optional(),
    TWILIO_PHONE_NUMBER: z.string().optional(),
    TWILIO_TTS_PROVIDER: z.string().optional(),
    TWILIO_TTS_VOICE: z.string().optional(),

    DODO_PAYMENTS_API_KEY: z.string().optional(),
    DODO_PAYMENTS_WEBHOOK_KEY: z.string().optional(),
    DODO_PAYMENTS_ENVIRONMENT: z
      .enum(['test_mode', 'live_mode'])
      .default('test_mode'),
    DODO_SERVICE_FEE_PRODUCT_ID: z.string().optional(),
    DODO_ORDER_PRODUCT_ID: z.string().optional(),
    SERVICE_FEE_LANDING_CENTS: z.coerce.number().int().positive().default(10000),
    SERVICE_FEE_WEBAPP_CENTS: z.coerce.number().int().positive().default(35000),

    OPENCODE_URL: z.string().url().default('http://localhost:4096'),
    OPENCODE_SERVER_TOKEN: z.string().optional(),
    // Reachable from the OpenCode container; falls back to APP_URL.
    WEB_INTERNAL_URL: z.string().url().optional(),

    GROQ_API_KEY: z.string().optional(),
    GROQ_BASE_URL: z.string().url().default('https://api.groq.com/openai/v1'),
    GROQ_VOICE_MODEL: z.string().default('openai/gpt-oss-120b'),
    GROQ_VISION_MODEL: z
      .string()
      .default('meta-llama/llama-4-scout-17b-16e-instruct'),
    VOICE_NAME: z.string().default('Maya'),

    NODE_ENV: z.enum(['development', 'production', 'test']).optional(),
  },

  clientPrefix: 'VITE_',

  client: {
    VITE_DEMO_PHONE_NUMBER: z.string().default('+1 (415) 555-0142'),
  },

  runtimeEnv: {
    ...import.meta.env,
    ...process.env,
  },

  emptyStringAsUndefined: true,
})
