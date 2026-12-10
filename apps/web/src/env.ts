import { createEnv } from '@t3-oss/env-core'
import { z } from 'zod'

export const env = createEnv({
  server: {
    DATABASE_URL: z.string().url(),
    APP_URL: z.string().url().default('http://localhost:3000'),
    SITES_ROOT: z.string().default('./data/sites'),

    TWILIO_ACCOUNT_SID: z.string().optional(),
    TWILIO_AUTH_TOKEN: z.string().optional(),
    TWILIO_PHONE_NUMBER: z.string().optional(),

    DODO_PAYMENTS_API_KEY: z.string().optional(),
    DODO_PAYMENTS_WEBHOOK_KEY: z.string().optional(),
    DODO_PAYMENTS_ENVIRONMENT: z
      .enum(['test_mode', 'live_mode'])
      .default('test_mode'),
    DODO_SERVICE_FEE_PRODUCT_ID: z.string().optional(),
    DODO_ORDER_PRODUCT_ID: z.string().optional(),

    OPENCODE_URL: z.string().url().default('http://localhost:4096'),
    OPENCODE_SERVER_TOKEN: z.string().optional(),

    GROQ_API_KEY: z.string().optional(),

    NODE_ENV: z.enum(['development', 'production', 'test']).optional(),
  },

  clientPrefix: 'VITE_',

  client: {},

  runtimeEnv: {
    ...import.meta.env,
    ...process.env,
  },

  emptyStringAsUndefined: true,
})
