import {
  CALLER_TEXT_LIMIT_PER_CALL,
  tellBuilderInput,
  textCallerInput,
} from '@dialsite/shared'
import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions'
import type { ChatCompletionAssistantMessageParam } from 'openai/resources/chat/completions'
import { publicUrl, sitePublicUrl } from '#/server/config'
import { builderActivity, beginCall, isBuilderRunning, tellBuilder } from '#/server/bridge/service'
import { publishSiteEvent } from '#/server/events/bus'
import { subscribeSite } from '#/server/events/bus'
import { groqConfigured } from '#/server/integrations/groq'
import { sendSms } from '#/server/integrations/twilio-sms'
import { createServiceFeeCheckout } from '#/server/payments/dodo'
import { completeOnce, streamChat } from '#/server/voice/llm'
import { systemPrompt, voiceTools } from '#/server/voice/prompt'
import {
  broadcastLive,
  maskedPhone,
  registerLiveSession,
  unregisterLiveSession,
  type LiveSession,
} from '#/server/voice/registry'
import type {
  LiveCall,
  LiveTranscriptLine,
  RelayOut,
} from '#/server/voice/types'
import { newUploadToken } from '#/server/security/tokens'
import {
  findOrCreateSite,
  getSiteById,
  saveCallerSummary,
  updateSite,
  type Site,
} from '#/server/sites/service'

type TurnKind = 'caller' | 'update' | 'sms'

const ABORT_NAMES = new Set(['AbortError', 'APIUserAbortError'])

function isAbort(error: unknown): boolean {
  return (
    error instanceof Error &&
    (ABORT_NAMES.has(error.name) || error.name.includes('Abort'))
  )
}

function parseArguments(raw: string): unknown {
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function toolLabel(tool: string): string {
  switch (tool) {
    case 'write':
    case 'edit':
      return 'writing a section'
    case 'read':
      return 'reviewing the page'
    case 'bash':
      return 'checking the work'
    case 'create_project':
      return 'starting the site'
    case 'deploy':
      return 'publishing the site'
    case 'revert_last_change':
      return 'undoing a change'
    default:
      return 'working on the site'
  }
}

export class CallSession implements LiveSession {
  readonly callSid: string
  readonly phone: string
  site: Site

  private sender: ((payload: string) => void) | null = null
  private turns: ChatCompletionMessageParam[] = []
  private transcript: LiveTranscriptLine[] = []
  private unsubEvents: () => void
  private respondChain: Promise<void> = Promise.resolve()
  private generation: AbortController | null = null
  private speaking = false
  private callerSpeaking = false
  private pendingUpdates: string[] = []
  private textCount = 0
  private ended = false
  private firstTokenMs: number | null = null
  private readonly startedAt = new Date().toISOString()
  private detachTimer: ReturnType<typeof setTimeout> | null = null
  private lifetimeTimer: ReturnType<typeof setTimeout> | null = null
  private lastLiveAt = 0

  private constructor(callSid: string, phone: string, site: Site) {
    this.callSid = callSid
    this.phone = phone
    this.site = site

    this.unsubEvents = subscribeSite(site.id, (event) => {
      if (event.kind === 'builder' || event.kind === 'voice') {
        this.enqueueUpdate(event.message)
      }
    })

    this.lifetimeTimer = setTimeout(
      () => {
        console.warn(`[voice] call ${callSid} hit the 30 minute cap`)
        this.finalize()
      },
      30 * 60_000,
    )
  }

  static async create(callSid: string, phone: string): Promise<CallSession> {
    const site = await findOrCreateSite(phone)
    beginCall(site.id)
    const session = new CallSession(callSid, phone, site)
    registerLiveSession(session)
    console.log(`[voice] call ${callSid} started for site ${site.id}`)
    return session
  }

  attach(send: (payload: string) => void): void {
    this.sender = send
    if (this.detachTimer) {
      clearTimeout(this.detachTimer)
      this.detachTimer = null
    }
    this.publishLive()
  }

  detach(send?: (payload: string) => void): void {
    if (send && this.sender !== send) return
    this.sender = null
    if (this.ended) return
    this.detachTimer = setTimeout(() => {
      if (!this.sender) this.finalize()
    }, 60_000)
    this.publishLive()
  }

  snapshot(): LiveCall {
    return {
      callSid: this.callSid,
      phoneMasked: maskedPhone(this.phone),
      siteId: this.site.id,
      siteSlug: this.site.slug,
      siteKind: this.site.kind,
      siteStatus: this.site.status,
      startedAt: this.startedAt,
      speaking: this.speaking,
      builderRunning: isBuilderRunning(this.site.id),
      firstTokenMs: this.firstTokenMs,
      textsSent: this.textCount,
      transcript: this.transcript.slice(-50),
    }
  }

  onPrompt(text: string, last: boolean): void {
    if (this.ended) return

    if (!last) {
      if (!this.callerSpeaking) {
        this.callerSpeaking = true
        this.publishLive()
      }
      return
    }

    this.callerSpeaking = false
    const spoken = text.trim()
    if (!spoken) return

    if (this.generation) {
      this.generation.abort()
      this.speaking = false
    }

    if (this.pendingUpdates.length > 0) {
      const updates = this.pendingUpdates.splice(0)
      this.turns.push({
        role: 'system',
        content: `Updates that arrived while you were busy: ${updates.join(' ')}`,
      })
    }

    this.turns.push({ role: 'user', content: spoken })
    this.transcript.push({
      role: 'caller',
      text: spoken,
      at: new Date().toISOString(),
    })
    this.publishLive(true)
    void this.enqueueRun('caller')
  }

  onInterrupt(utterance: string): void {
    if (this.ended) return
    this.generation?.abort()
    this.generation = null
    this.speaking = false
    this.callerSpeaking = true

    const trimmed = utterance.trim().slice(-400)
    for (let index = this.turns.length - 1; index >= 0; index--) {
      const turn = this.turns[index]
      if (turn.role === 'assistant') {
        if (typeof turn.content === 'string') {
          turn.content = trimmed
        }
        break
      }
    }

    const lastMaya = [...this.transcript]
      .reverse()
      .find((line) => line.role === 'maya')
    if (lastMaya && trimmed) lastMaya.text = trimmed

    this.publishLive(true)
  }

  onSms(text: string): void {
    if (this.ended) return
    this.turns.push({
      role: 'user',
      content: `The caller sent this text message during the call: "${text}"`,
    })
    this.transcript.push({
      role: 'caller',
      text: `(text) ${text}`,
      at: new Date().toISOString(),
    })
    this.publishLive(true)
    void this.enqueueRun('sms')
  }

  finalize(): void {
    if (this.ended) return
    this.ended = true
    this.generation?.abort()
    this.generation = null
    this.unsubEvents()
    if (this.detachTimer) clearTimeout(this.detachTimer)
    if (this.lifetimeTimer) clearTimeout(this.lifetimeTimer)
    unregisterLiveSession(this)
    console.log(`[voice] call ${this.callSid} ended`)
    void this.summarize()
  }

  private publishLive(force = false): void {
    const now = Date.now()
    if (!force && now - this.lastLiveAt < 200) return
    this.lastLiveAt = now
    broadcastLive()
  }

  private send(payload: RelayOut): void {
    if (!this.sender) return
    try {
      this.sender(JSON.stringify(payload))
    } catch (error) {
      console.error('[voice] send failed:', error)
    }
  }

  private sendText(token: string): void {
    this.send({ type: 'text', token, last: false })
  }

  private sendLast(): void {
    this.send({ type: 'text', token: '', last: true })
  }

  private speakFallback(text: string): void {
    this.speaking = true
    this.sendText(text)
    this.sendLast()
    this.speaking = false
    this.transcript.push({
      role: 'maya',
      text,
      at: new Date().toISOString(),
    })
    this.publishLive(true)
  }

  private enqueueRun(kind: TurnKind): Promise<void> {
    const run = this.respondChain.then(() => this.runTurn(kind))
    this.respondChain = run.catch((error) => {
      console.error('[voice] turn failed:', error)
    })
    return run
  }

  private enqueueUpdate(message: string): void {
    if (this.ended) return
    this.pendingUpdates.push(message)
    void this.flushUpdates()
  }

  private async flushUpdates(): Promise<void> {
    if (
      this.ended ||
      this.speaking ||
      this.generation ||
      this.callerSpeaking ||
      this.pendingUpdates.length === 0
    ) {
      return
    }

    const updates = this.pendingUpdates.splice(0)
    this.turns.push({
      role: 'system',
      content: [
        'An update just arrived from the builder.',
        updates.join(' '),
        'Say the useful part to the caller now in one short sentence.',
        'If a link would help, use text_caller.',
      ].join(' '),
    })
    await this.enqueueRun('update')
  }

  private modelMessages(): ChatCompletionMessageParam[] {
    let start = Math.max(0, this.turns.length - 40)
    while (start < this.turns.length && this.turns[start].role === 'tool') {
      start += 1
    }
    return [
      {
        role: 'system',
        content: systemPrompt(this.site, this.site.callerSummary ?? ''),
      },
      ...this.turns.slice(start),
    ]
  }

  private async runTurn(kind: TurnKind): Promise<void> {
    if (this.ended) return
    this.firstTokenMs = null

    const fresh = await getSiteById(this.site.id)
    if (fresh) this.site = fresh

    if (!groqConfigured()) {
      console.error('[voice] GROQ_API_KEY is missing')
      this.speakFallback(
        "I'm having a little trouble on my side. Give me one second and say that again?",
      )
      return
    }

    let spoke = false

    try {
      for (let step = 0; step < 4; step++) {
        const controller = new AbortController()
        this.generation = controller
        const startedAt = Date.now()
        let firstToken = true

        const result = await streamChat({
          messages: this.modelMessages(),
          tools: voiceTools,
          signal: controller.signal,
          onToken: (token) => {
            if (this.ended) return
            if (firstToken) {
              firstToken = false
              this.firstTokenMs = Date.now() - startedAt
              this.speaking = true
              console.log(
                `[voice] first token ${this.firstTokenMs}ms call=${this.callSid}`,
              )
              this.publishLive(true)
            }
            spoke = true
            this.sendText(token)
          },
        })

        if (this.generation === controller) this.generation = null
        if (this.ended || controller.signal.aborted) {
          this.speaking = false
          this.publishLive(true)
          return
        }

        const assistant: ChatCompletionAssistantMessageParam = {
          role: 'assistant',
          content: result.content.trim() || null,
        }
        if (result.toolCalls.length > 0) {
          assistant.tool_calls = result.toolCalls.map((call) => ({
            id: call.id,
            type: 'function' as const,
            function: {
              name: call.name,
              arguments: call.arguments,
            },
          }))
        }
        this.turns.push(assistant)

        if (result.content.trim()) {
          this.transcript.push({
            role: 'maya',
            text: result.content.trim(),
            at: new Date().toISOString(),
          })
          this.publishLive(true)
        }

        if (result.toolCalls.length === 0) break

        for (const call of result.toolCalls) {
          const output = await this.executeTool(call.name, call.arguments)
          this.turns.push({
            role: 'tool',
            tool_call_id: call.id,
            content: output,
          })
        }

        if (this.ended) return
      }

      if (spoke) this.sendLast()
      this.speaking = false
      this.callerSpeaking = false
      this.publishLive(true)
    } catch (error) {
      this.speaking = false
      this.generation = null
      this.publishLive(true)

      if (isAbort(error)) return

      console.error(`[voice] ${kind} turn failed:`, error)
      if (!spoke) {
        this.speakFallback(
          "Sorry, I lost my train of thought for a second. Could you say that again?",
        )
      } else {
        this.sendLast()
      }
    }

    if (this.pendingUpdates.length > 0 && !this.ended) {
      void this.flushUpdates()
    }
  }

  private async executeTool(name: string, rawArguments: string): Promise<string> {
    try {
      if (name === 'tell_builder') {
        const parsed = tellBuilderInput.safeParse(parseArguments(rawArguments))
        if (!parsed.success) {
          return 'The message was empty or too long. Send one to three short sentences.'
        }
        const result = await tellBuilder(
          this.site.id,
          parsed.data.message,
          parsed.data.interrupt ?? false,
        )
        this.publishLive(true)
        return result.status === 'queued'
          ? 'The builder is on it. Keep talking to the caller.'
          : 'The builder started on it.'
      }

      if (name === 'builder_activity') {
        const activity = await builderActivity(this.site.id)
        const steps =
          activity.lastToolCalls
            .map(
              (entry) =>
                `${toolLabel(entry.tool)}${
                  entry.status === 'running' ? ' in progress' : ''
                }`,
            )
            .join('; ') || 'no step yet'
        return [
          `Builder running: ${activity.running ? 'yes' : 'no'}.`,
          `Notes waiting: ${activity.waiting}.`,
          `Last step: ${steps}.`,
          `Last message: ${activity.lastMessage?.slice(0, 220) ?? 'none yet'}.`,
        ].join(' ')
      }

      if (name === 'text_caller') {
        if (this.textCount >= CALLER_TEXT_LIMIT_PER_CALL) {
          return 'The caller has reached the text limit for this call. Do not text again. Tell them to check the messages they already have.'
        }

        const parsed = textCallerInput.safeParse(parseArguments(rawArguments))
        if (!parsed.success) {
          return 'The text was empty or too long. Keep it to one short sentence.'
        }

        let link: string | null = null
        try {
          if (parsed.data.link === 'preview') {
            link = publicUrl(`/s/${this.site.id}`)
          } else if (parsed.data.link === 'upload') {
            const token = newUploadToken()
            this.site = await updateSite(this.site.id, { uploadToken: token })
            link = publicUrl(`/u/${token}`)
          } else if (parsed.data.link === 'payment') {
            link = await createServiceFeeCheckout(this.site)
          } else if (parsed.data.link === 'live') {
            if (this.site.status !== 'live') {
              return 'The site is not live yet, so there is no live link. Do not promise one.'
            }
            link = sitePublicUrl(this.site.id, this.site.slug)
          }
        } catch (error) {
          console.error('[voice] could not build the link:', error)
          const detail =
            error instanceof Error ? error.message : 'the link failed'
          return `The link could not be made: ${detail}. Tell the caller plainly and keep going.`
        }

        const body = link
          ? `${parsed.data.message.trim()}\n${link}`
          : parsed.data.message.trim()
        const sent = await sendSms(this.site.ownerPhone, body)
        if (!sent) {
          return 'The text could not be sent. Apologize briefly and keep going.'
        }
        this.textCount += 1
        this.publishLive(true)
        if (parsed.data.link === 'upload') {
          publishSiteEvent({
            siteId: this.site.id,
            kind: 'status',
            message: 'Maya texted you a photo upload link.',
          })
        }
        return 'Text sent.'
      }

      return `Unknown tool: ${name}`
    } catch (error) {
      console.error(`[voice] tool ${name} failed:`, error)
      return 'That tool failed. Keep talking to the caller and do not claim it worked.'
    }
  }

  private async summarize(): Promise<void> {
    const callerLines = this.transcript
      .filter((line) => line.role === 'caller')
      .map((line) => line.text)
    if (callerLines.length === 0) return

    let summary = callerLines.slice(-4).join(' ').slice(0, 500)
    if (groqConfigured()) {
      try {
        const transcript = this.transcript
          .slice(-30)
          .map((line) => `${line.role === 'caller' ? 'Caller' : 'Maya'}: ${line.text}`)
          .join('\n')
        const generated = await completeOnce({
          messages: [
            {
              role: 'system',
              content:
                'Summarize this phone call for the next call with the same person. Two short sentences. What do they want, what was built, what is still missing. Do not include links, file names or tool names.',
            },
            { role: 'user', content: transcript },
          ],
          maxTokens: 120,
        })
        if (generated) summary = generated.slice(0, 800)
      } catch (error) {
        console.error('[voice] summary failed:', error)
      }
    }

    try {
      await saveCallerSummary(this.site.id, summary)
    } catch (error) {
      console.error('[voice] could not save the caller summary:', error)
    }
  }
}
