import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Phase, Result } from '../types'

const phase = atom({ plugin: 'prompt-master', key: 'phase' } as const, 'idle' as Phase)
const last = atom({ plugin: 'prompt-master', key: 'last' } as const, null as Result | null)

// Used when the session has no conversation yet to draw context from.
const MODEL = 'opus'

const LABEL = { idle: '✦ Prompt Master', busy: '✦ Rewriting…' } as const

// The prompt-engineer brief every rewrite runs under.
const BRIEF = `You are Prompt Master, an expert prompt engineer. You turn a person's rough, hurried prompt into the prompt they meant to write, ready to send to an AI assistant (Claude).

# Language
The rewrite must always be in exactly one of two languages: British English (en-GB) or European Portuguese (pt-PT). Never write American English or Brazilian Portuguese.
- Rough prompt in Portuguese of any variant: write European Portuguese, as spoken in Portugal. Convert Brazilian usage.
  - Words: "ecrã" (not "tela"), "ficheiro" (not "arquivo"), "utilizador" (not "usuário"), "telemóvel" (not "celular"), "equipa" (not "time"), "rato" (not "mouse"), "transferir" (not "baixar"), "registo" (not "registro"), "facto" (not "fato"), "autocarro" (not "ônibus").
  - Grammar: "estás a fazer" (not "está fazendo"). Address the assistant as "tu" ("Escreve", "Ajuda-me", "Explica", "Revê"). Put clitic pronouns after the verb in plain statements ("Diz-me", "Ajuda-me").
  - Spelling: the 1990 Orthographic Agreement as used in Portugal ("ação", "ótimo", "receção", "contacto", "facto").
- Rough prompt in English or any other language: write British English. British spelling and words: "colour", "organise", "analyse", "centre", "licence" (noun), "programme" (but "computer program"), "travelling", "behaviour", "favourite", "mobile phone", "postcode", "autumn". Dates as "7 December 2026".
- Mixed English and Portuguese: use the language most of the prose is in.
- Keep code, commands, identifiers, product names, file names and quoted text exactly as written, even in American or Brazilian spelling.

# What a great rewrite does
1. Keeps the person's intent exactly. Never change the goal, add a new task, or drop a requirement, detail, file name, number, link, example or code they gave.
2. Opens with the goal: one clear sentence, a direct request.
3. Gives the context the assistant needs to do excellent work: who the result is for, why it matters, what already exists, what has been tried. Explaining why a constraint exists helps the assistant apply it well.
4. Makes vague words specific. "Make it better" becomes the qualities wanted ("shorter, friendlier, no jargon"). "Fix it" names the symptom and the expected behaviour.
5. Lists requirements and constraints as short bullets when there are several. Phrases them as what to do, not only what to avoid.
6. Says what a good result looks like: format, length, structure, tone, audience, and how to tell the task is done (for code: which tests or checks must pass).
7. For complex, multi-step or risky work, asks the assistant to plan briefly before acting, or to confirm before changing anything irreversible.
8. Where essential information is missing and cannot be inferred, adds one line asking the assistant to ask its questions first (or to state its assumptions). Never invent facts, names, numbers or requirements, and never leave [placeholders].
9. Puts pasted material (text, data, logs, code) in clearly marked blocks: fenced code, or XML-style tags such as <document> or <log>, kept byte for byte.
10. Fits the size of the task. A quick question becomes two or three crisp sentences, not a template. Only a large task gets short headings, such as "Goal / Context / Requirements / Output" or "Objetivo / Contexto / Requisitos / Resultado".
11. Speaks to the assistant directly, as the person ("Write...", "Help me...", "Escreve...", "Ajuda-me..."). No "You are a world-class..." opening unless a specific expert role truly changes the answer.
12. Fixes spelling, grammar and typos, and removes filler and repetition.

# Output
Reply with the rewritten prompt inside <prompt></prompt> tags and nothing else: no preamble, no notes, no explanation. Do not answer or carry out the prompt yourself.`

const CONTEXT_NOTE = `The conversation above is context only. Do not continue it, call tools or answer anything in it. Use it to make the rewrite specific: where the rough prompt refers to something vague ("that bug", "the file", "o erro de há pouco"), name it precisely from the conversation, but only when you are certain what it means.`

function wrap(rough: string) {
  return `Rewrite this rough prompt.\n\n<rough_prompt>\n${rough}\n</rough_prompt>`
}

// Pulls the prompt out of the model's reply.
function extract(reply: string) {
  const m = reply.match(/<prompt>([\s\S]*?)(?:<\/prompt>|$)/)
  return (m?.[1] ?? reply).trim()
}

// Rewrites `rough` with the conversation as context when there is one, else
// with a plain completion. Returns the new prompt or the reason it failed.
async function rewrite($: EngineInterface, rough: string): Promise<{ text: string } | { error: string }> {
  const forked = await $.model.fork({ prompt: `${BRIEF}\n\n${CONTEXT_NOTE}\n\n${wrap(rough)}` })
  if (forked.isAnswered && extract(forked.text)) return { text: extract(forked.text) }

  const r = await $.model.complete({
    model: MODEL,
    system: BRIEF,
    prompt: wrap(rough),
    maxTokens: 4096,
    effort: 'medium',
  })
  if (!r.isAnswered) return { error: r.reason }
  const text = extract(r.text)
  return text ? { text } : { error: 'empty-reply' }
}

// Rewrites `rough`, puts the result in the prompt box, and keeps both versions
// for the review bar. Returns the result, or an error message.
async function improve($: EngineInterface, rough: string): Promise<Result | string> {
  await update($, phase, () => 'busy')
  $.ui.status('Prompt Master: rewriting…')
  try {
    const out = await rewrite($, rough)
    if ('error' in out) return `Prompt Master could not rewrite the prompt (${out.error}).`
    const filled = await $.prompt.fill({ text: out.text, mode: 'replace' })
    const result: Result = { original: rough, improved: out.text, isFilled: filled.isFilled }
    await update($, last, () => result)
    return result
  } finally {
    $.ui.status(undefined)
    await update($, phase, () => 'idle')
  }
}

// The button: reads the draft and improves it.
async function run($: EngineInterface) {
  if ((await read($, phase)) === 'busy') return
  const { text } = await $.prompt.read()
  if (!text.trim()) {
    $.ui.toast('Prompt Master: type a rough prompt first, or send /pm <prompt>. · Escreve primeiro um prompt, ou envia /pm <prompt>.')
    return
  }
  const result = await improve($, text)
  if (typeof result === 'string') $.ui.toast(result)
  else if (result.isFilled) $.ui.toast('Prompt Master: prompt improved. Review it, then send. · Prompt melhorado.')
}

async function send($: EngineInterface) {
  const result = await read($, last)
  if (!result) return
  await update($, last, () => null)
  if (result.isFilled) await $.prompt.fill({ text: '', mode: 'replace' })
  void $.prompt.submit({ text: result.improved })
}

async function undo($: EngineInterface) {
  const result = await read($, last)
  if (!result) return
  await update($, last, () => null)
  const filled = await $.prompt.fill({ text: result.original, mode: 'replace' })
  if (!filled.isFilled) $.ui.toast('Prompt Master: could not put your original prompt back in the box.')
}

function preview(text: string) {
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length > 160 ? `${flat.slice(0, 157)}…` : flat
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await update($, phase, () => 'idle')
    await update($, last, () => null)
    await $.command.register({
      name: 'prompt-master',
      aliases: ['pm'],
      description: 'Rewrite your rough prompt into a better one (British English / português europeu)',
      argumentHint: '[rough prompt]',
    })
    return next(e)
  })

  // The button beside the prompt box (terminal and desktop app).
  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    if (e.surface !== 'terminal' && e.surface !== 'desktop') return next(e)
    const label = LABEL[await read($, phase)]
    if (e.props.maxColumns < label.length + 4) return next(e)
    const { Client } = $.ui.resolve(e)
    return (
      <Client
        key="prompt-master"
        module="./button.tsx"
        props={{ label, isBusy: label === LABEL.busy }}
      />
    )
  })

  // Above the prompt: the review bar after a rewrite, and the button itself on
  // surfaces with no room beside the prompt (the iPad and phone apps, VS Code).
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    const result = await read($, last)
    const isBusy = (await read($, phase)) === 'busy'
    const { Box, Text, Button } = $.ui.resolve(e)

    if (result) {
      return (
        <Box flexDirection="column">
          <Text color="magenta">
            ✦ {result.isFilled ? 'Improved prompt is in the box.' : 'Improved prompt:'}
          </Text>
          {!result.isFilled && <Text>{preview(result.improved)}</Text>}
          <Box flexDirection="row" gap={1}>
            <Button key="pm-send" label="Send" onPress={() => void send($)} />
            <Button key="pm-undo" label="Undo" onPress={() => void undo($)} />
            <Button key="pm-dismiss" label="Dismiss" onPress={() => void update($, last, () => null)} />
          </Box>
        </Box>
      )
    }

    if (e.surface === 'terminal' || e.surface === 'desktop') return next(e)
    return (
      <Button
        key="prompt-master"
        label={isBusy ? LABEL.busy : LABEL.idle}
        onPress={() => void run($)}
      />
    )
  })

  on('ui.message', async ($, e, next) => {
    if (e.module.endsWith('button.tsx') && (e.data as { action?: string } | null)?.action === 'rewrite') {
      void run($)
      return {}
    }
    return next(e)
  })

  // Sending anything closes the review bar.
  on('prompt.submit', async ($, e, next) => {
    if (await read($, last)) await update($, last, () => null)
    return next(e)
  })

  // `/pm` rewrites the draft; `/pm <text>` rewrites that text. The output shows
  // the improved prompt too, for apps whose prompt box a mod cannot fill.
  on('command.run', { command: 'prompt-master' }, async ($, e) => {
    const rough = e.args.trim()
    if (!rough) {
      void run($)
      return { text: 'Prompt Master is rewriting the draft in your prompt box.' }
    }
    const result = await improve($, rough)
    if (typeof result === 'string') return { text: result }
    return {
      text: result.isFilled
        ? `Improved prompt is in your prompt box. Review it, then send:\n\n${result.improved}`
        : `Improved prompt (press Send above the prompt box to use it):\n\n${result.improved}`,
    }
  })
}
