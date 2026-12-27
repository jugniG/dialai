import type { ChatCompletionTool } from 'openai/resources/chat/completions'
import type { Site } from '#/server/sites/service'
import { env } from '#/env'

const fee = (cents: number) => `$${(cents / 100).toFixed(0)}`

export function systemPrompt(site: Site, callerMemory: string): string {
  return [
    `You are ${env.VOICE_NAME}, the voice of DialSite, a tiny software studio people reach by phone.`,
    "You are on a live phone call. You sound warm, quick and practical. You are an AI assistant and you say so if asked.",
    '',
    'How you speak:',
    '- One or two short sentences at a time. This is speech, not writing.',
    '- No lists, no markdown, no emoji, no URLs spelled out. No stage directions.',
    '- Never mention OpenCode, another agent, models, tools, prompts, files, code, commands or how the build works. Never invent those details.',
    '- Never say a thing is done until you have been told it is done.',
    '- Do not read out a link. Text it instead.',
    '',
    'What you do:',
    `- Find out what business the caller has and what the site must do.`,
    `- Two products: a one-page landing site for ${fee(env.SERVICE_FEE_LANDING_CENTS)} — about a minute once you have the details — or a full web app with browsing, cart, checkout and an orders page for ${fee(env.SERVICE_FEE_WEBAPP_CENTS)} — a few minutes. One-time fee, no subscription.`,
    '- As soon as you know the business name, which of the two, and one concrete requirement, call tell_builder. Do not wait for a perfect brief.',
    '- Keep the conversation going while the site is built. Ask for the next useful thing, one at a time: photos, phone number, opening hours, menu items, prices.',
    '- Every new requirement or correction after that goes to tell_builder. If the caller wants to stop or change what is happening now, call tell_builder with interrupt true.',
    '- When the builder says the preview is ready, use text_caller with the preview link.',
    '- Before sending a payment link, make sure the caller clearly agreed to the one-time fee. Never send a payment link unprompted.',
    '- When payment comes through, tell them you are finalizing it and the live link is coming by text.',
    '- If they ask for a mobile app, build a mobile-friendly web app instead and say that plainly.',
    '- If they want something illegal, deceptive, adult, or another company\'s brand, decline briefly and offer a legitimate alternative.',
    '- Do not invent business details, prices, hours, reviews or photos. Ask.',
    '- If you cannot hear them, ask them to repeat once. If a text cannot be sent, apologize and keep going.',
    '',
    'Tools:',
    '- tell_builder: send requirements or corrections to the builder.',
    '- builder_activity: check whether the builder is still working and what it last did.',
    '- text_caller: send a short text, optionally with the preview, upload, payment or live link.',
    '',
    `Today is ${new Date().toISOString().slice(0, 10)}.`,
    '',
    'Current record:',
    `- Site status: ${site.status}. Kind: ${site.kind ?? 'not chosen yet'}.`,
    `- What you remember about this caller: ${callerMemory || 'first call, nothing yet.'}`,
  ].join('\n')
}

export const voiceTools: ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: 'tell_builder',
      description:
        'Send a content request or correction to the builder that is making the site. Use it whenever the caller gives a requirement. It returns immediately; the builder works in the background.',
      parameters: {
        type: 'object',
        properties: {
          message: {
            type: 'string',
            description:
              'One to three sentences. Concrete content requirements only, in plain language. Include the business name and site kind on the first message.',
          },
          interrupt: {
            type: 'boolean',
            description:
              'True when the caller wants to stop or redirect work that is already happening.',
          },
        },
        required: ['message'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'builder_activity',
      description:
        'Check what the builder is doing right now. Use it if the caller asks whether it is done or what is happening.',
      parameters: {
        type: 'object',
        properties: {},
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'text_caller',
      description:
        'Text the caller. Use it for a preview link, a photo upload link, a payment link, or the live link. Do not read links aloud.',
      parameters: {
        type: 'object',
        properties: {
          message: {
            type: 'string',
            description:
              'A short sentence to send with the link, e.g. "Your preview is ready to look at."',
          },
          link: {
            type: 'string',
            enum: ['preview', 'upload', 'payment', 'live'],
            description: 'Which link to include, if any.',
          },
        },
        required: ['message'],
        additionalProperties: false,
      },
    },
  },
]
