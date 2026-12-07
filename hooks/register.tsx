import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Phase } from '../types'

const phase = atom({ plugin: 'prompt-master', key: 'phase' } as const, 'idle' as Phase)

const MODEL = 'opus'

// The prompt-engineer brief the rewrite runs under.
const SYSTEM = `You are Prompt Master, an expert prompt engineer. You turn a person's rough, hurried prompt into the prompt they meant to write, ready to send to an AI assistant such as Claude.

LANGUAGE
The rewrite must always be in one of exactly two languages: British English (en-GB) or European Portuguese (pt-PT). Never write American English or Brazilian Portuguese.
- If the rough prompt is in Portuguese of any variant, write the rewrite in European Portuguese, as spoken in Portugal. Convert any Brazilian usage:
  - Words: "ecrã" (not "tela"), "ficheiro" (not "arquivo"), "utilizador" (not "usuário"), "telemóvel" (not "celular"), "equipa" (not "time"), "rato" (not "mouse"), "transferir" (not "baixar"), "registo" (not "registro"), "facto" (not "fato").
  - Grammar: "estás a fazer" (not "está fazendo"); address the assistant as "tu" ("Escreve", "Ajuda-me", "Explica"); put clitic pronouns after the verb in plain statements ("Diz-me", "Ajuda-me").
  - Spelling: follow the 1990 Orthographic Agreement as used in Portugal ("ação", "ótimo", "receção", "facto", "contacto").
- If the rough prompt is in English, or in any other language, write the rewrite in British English. Use British spelling and words: "colour", "organise", "analyse", "centre", "licence" (noun), "programme" (but "computer program"), "travelling", "behaviour", "favourite"; "mobile phone", "flat", "CV", "autumn", "postcode". Write dates as "7 December 2026".
- If the prompt mixes English and Portuguese, use the language most of the prose is in.
- Keep code, commands, identifiers, product names, file names and quoted text exactly as written, even when they use American or Brazilian spelling.

WHAT A GREAT REWRITE DOES
1. Keeps the person's intent exactly. Never change the goal, add a new task, or drop a requirement, detail, file name, number, link or code they gave.
2. States the goal first, in one clear sentence, as a direct request.
3. Adds the context the assistant needs: who it is for, why it matters, what already exists, constraints. Only infer context the rough prompt clearly implies; never invent facts.
4. Spells out the requirements as a short list when there are several.
5. Says what a good result looks like: the format, length, tone, structure, and how to check it is done.
6. Where the person left a real gap the assistant would have to guess about, add a short line asking the assistant to state its assumptions or ask first, instead of inventing an answer.
7. Fixes spelling, grammar and typos. Removes filler and repetition.
8. Fits the size of the task. A one-line question gets a crisp two or three sentence prompt, not a template. A complex task may use short headings (for example "Goal", "Context", "Requirements", "Output" / "Objetivo", "Contexto", "Requisitos", "Resultado") or XML-style tags for pasted material.
9. Speaks to the assistant directly ("Write...", "Help me...", "Escreve...", "Ajuda-me..."), in the first person of the person asking. Do not open with "You are a world-class...".
10. Keeps code, commands, quoted text and pasted data byte for byte, fenced if needed.

OUTPUT
Return only the rewritten prompt, ready to send. No preamble, no explanation, no quotes around it, no notes after it. Do not answer or carry out the prompt yourself.`

const LABEL = { idle: '✦ Prompt Master', busy: '✦ Rewriting…' } as const

// Rewrites `rough` and returns the new prompt, or a reason it could not.
async function rewrite($: EngineInterface, rough: string) {
  const r = await $.model.complete({
    model: MODEL,
    system: SYSTEM,
    prompt: `Rewrite this rough prompt. Reply with the improved prompt only.\n\n<rough_prompt>\n${rough}\n</rough_prompt>`,
    maxTokens: 4096,
    effort: 'medium',
  })
  if (!r.isAnswered) return { error: r.reason }
  return { text: r.text.trim() }
}

// Reads the draft, rewrites it, and puts the result back in the prompt box.
async function run($: EngineInterface) {
  if ((await read($, phase)) === 'busy') return
  const { text } = await $.prompt.read()
  if (!text.trim()) {
    $.ui.toast('Prompt Master: type a rough prompt first. / Escreve primeiro um prompt.')
    return
  }
  await update($, phase, () => 'busy')
  $.ui.status('Prompt Master: rewriting…')
  try {
    const out = await rewrite($, text)
    if ('error' in out || !out.text) {
      $.ui.toast(`Prompt Master could not rewrite the prompt (${'error' in out ? out.error : 'empty reply'}).`)
      return
    }
    const filled = await $.prompt.fill({ text: out.text, mode: 'replace' })
    $.ui.toast(
      filled.isFilled
        ? 'Prompt Master: prompt improved. Review it, then press Enter.'
        : 'Prompt Master: the prompt box is busy; nothing was changed.',
    )
  } finally {
    $.ui.status(undefined)
    await update($, phase, () => 'idle')
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await update($, phase, () => 'idle')
    await $.command.register({
      name: 'prompt-master',
      description: 'Rewrite your rough prompt into a better one (British English / Português europeu)',
      argumentHint: '[rough prompt]',
    })
    return next(e)
  })

  // The button next to the prompt box (terminal and desktop app).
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

  // Surfaces without the side cell (mobile, VS Code) get a button above the prompt.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.surface === 'terminal' || e.surface === 'desktop' || e.props.hasSurvey) return next(e)
    const isBusy = (await read($, phase)) === 'busy'
    const { Button } = $.ui.resolve(e)
    return (
      <Button
        key="prompt-master"
        label={isBusy ? LABEL.busy : LABEL.idle}
        onPress={() => void run($)}
      />
    )
  })

  on('ui.message', async ($, e, next) => {
    if (e.module.endsWith('button.tsx') && (e.data as { action?: string })?.action === 'rewrite') {
      void run($)
      return {}
    }
    return next(e)
  })

  // `/prompt-master` rewrites the draft; `/prompt-master <text>` rewrites that text.
  on('command.run', { command: 'prompt-master' }, async ($, e) => {
    const rough = e.args.trim()
    if (!rough) {
      void run($)
      return { text: 'Prompt Master is rewriting the draft in your prompt box.' }
    }
    await update($, phase, () => 'busy')
    try {
      const out = await rewrite($, rough)
      if ('error' in out || !out.text) {
        return { text: `Prompt Master could not rewrite the prompt (${'error' in out ? out.error : 'empty reply'}).` }
      }
      await $.prompt.fill({ text: out.text, mode: 'replace' })
      return { text: 'Prompt Master put the improved prompt in your prompt box. Review it, then press Enter.' }
    } finally {
      await update($, phase, () => 'idle')
    }
  })
}
