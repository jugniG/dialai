import type {
  ChatCompletionMessageParam,
  ChatCompletionTool,
} from 'openai/resources/chat/completions'
import { env } from '#/env'
import { groq } from '#/server/integrations/groq'

export type StreamedToolCall = {
  id: string
  name: string
  arguments: string
}

export type StreamResult = {
  content: string
  toolCalls: StreamedToolCall[]
}

export async function streamChat(options: {
  messages: ChatCompletionMessageParam[]
  tools: ChatCompletionTool[]
  signal: AbortSignal
  onToken: (token: string) => void
  temperature?: number
  maxTokens?: number
}): Promise<StreamResult> {
  const stream = await groq().chat.completions.create(
    {
      model: env.GROQ_VOICE_MODEL,
      messages: options.messages,
      tools: options.tools,
      tool_choice: 'auto',
      temperature: options.temperature ?? 0.6,
      max_completion_tokens: options.maxTokens ?? 320,
      stream: true,
    },
    { signal: options.signal },
  )

  let content = ''
  const calls = new Map<number, StreamedToolCall>()

  for await (const chunk of stream) {
    const delta = chunk.choices[0]?.delta
    if (!delta) continue

    if (delta.content) {
      content += delta.content
      options.onToken(delta.content)
    }

    for (const toolCall of delta.tool_calls ?? []) {
      const index = toolCall.index ?? 0
      const current = calls.get(index) ?? {
        id: '',
        name: '',
        arguments: '',
      }
      if (toolCall.id) current.id = toolCall.id
      if (toolCall.function?.name) current.name += toolCall.function.name
      if (toolCall.function?.arguments) {
        current.arguments += toolCall.function.arguments
      }
      calls.set(index, current)
    }
  }

  return {
    content,
    toolCalls: [...calls.values()].filter((call) => call.name),
  }
}

export async function completeOnce(options: {
  messages: ChatCompletionMessageParam[]
  maxTokens?: number
  temperature?: number
}): Promise<string> {
  const completion = await groq().chat.completions.create({
    model: env.GROQ_VOICE_MODEL,
    messages: options.messages,
    temperature: options.temperature ?? 0.3,
    max_completion_tokens: options.maxTokens ?? 140,
    stream: false,
  })
  return completion.choices[0]?.message?.content?.trim() ?? ''
}
