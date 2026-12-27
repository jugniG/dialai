export type RelayOutText = {
  type: 'text'
  token: string
  last: boolean
}

export type RelayOutEnd = {
  type: 'end'
}

export type RelayOut = RelayOutText | RelayOutEnd

export type RelayPrompt = {
  type: 'prompt'
  voicePrompt?: string
  token?: string
  last?: boolean
}

export type RelayInterrupt = {
  type: 'interrupt'
  utteranceUntilInterrupt?: string
}

export type RelaySetup = {
  type: 'setup'
  callSid?: string
  from?: string
  to?: string
  sessionId?: string
  customParameters?: Record<string, string>
}

export type RelayIn =
  | RelayPrompt
  | RelayInterrupt
  | RelaySetup
  | { type: 'dtmf'; digit?: string }
  | { type: 'error'; description?: string }
  | { type: 'end' }

export type LiveTranscriptLine = {
  role: 'caller' | 'maya'
  text: string
  at: string
}

export type LiveCall = {
  callSid: string
  phoneMasked: string
  siteId: string
  siteSlug: string
  siteKind: string | null
  siteStatus: string
  startedAt: string
  speaking: boolean
  builderRunning: boolean
  firstTokenMs: number | null
  textsSent: number
  transcript: LiveTranscriptLine[]
}
