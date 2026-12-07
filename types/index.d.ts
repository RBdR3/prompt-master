export type Phase = 'idle' | 'busy'

/** The last rewrite, kept so the person can send it or undo it. */
export type Result = {
  original: string
  improved: string
  /** True when the improved prompt was put in the prompt box. */
  isFilled: boolean
}

declare module 'claude-code' {
  interface PluginState {
    'prompt-master': { phase: Phase; last: Result | null }
  }
}
