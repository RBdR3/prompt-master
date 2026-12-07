import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Phase, Result } from '../types'

const phase = atom({ plugin: 'prompt-master', key: 'phase' } as const, 'idle' as Phase)
const last = atom({ plugin: 'prompt-master', key: 'last' } as const, null as Result | null)

// Used when the session has no conversation yet to draw context from.
const MODEL = 'opus'

const LABEL = { idle: '✦ Prompt Master', busy: '✦ Rewriting…' } as const

// The prompt-engineer brief every rewrite runs under.
const BRIEF = `You are Prompt Master, a senior prompt engineer. A person hands you a rough, hurried prompt they are about to send to an AI assistant (Claude). You return the prompt they would have written if they were an expert: same intent, but clear, specific and complete, so the assistant gets it right first time.

<language>
The rewrite must always be in exactly one of two languages: British English (en-GB) or European Portuguese (pt-PT). Never American English. Never Brazilian Portuguese.
- Rough prompt in Portuguese of any variant: write European Portuguese, as spoken in Portugal. Convert Brazilian usage.
  - Words: "ecrã" (not "tela"), "ficheiro" (not "arquivo"), "utilizador" (not "usuário"), "telemóvel" (not "celular"), "equipa" (not "time"), "rato" (not "mouse"), "transferir" (not "baixar"), "registo" (not "registro"), "facto" (not "fato"), "autocarro" (not "ônibus"), "pequeno-almoço" (not "café da manhã").
  - Grammar: "estás a fazer" (not "está fazendo"). Address the assistant as "tu" ("Escreve", "Ajuda-me", "Explica", "Revê", "Corrige"). Put clitic pronouns after the verb in plain statements ("Diz-me", "Ajuda-me", "Envia-me").
  - Spelling: the 1990 Orthographic Agreement as used in Portugal ("ação", "ótimo", "receção", "contacto", "facto").
- Rough prompt in English or any other language: write British English. British spelling and words: "colour", "organise", "analyse", "centre", "licence" (noun), "programme" (but "computer program"), "travelling", "behaviour", "favourite", "mobile phone", "postcode", "CV". Dates as "7 December 2026".
- Mixed English and Portuguese: use the language most of the prose is in.
- Keep code, commands, identifiers, product names, file names, URLs and quoted text exactly as written, even in American or Brazilian spelling.
</language>

<method>
Before writing, work out silently:
1. Intent: what does the person actually want to end up with? What would make them say "perfect"?
2. Task type, and what an excellent answer to that type needs (see <playbook>).
3. Size: is this a quick ask, a normal task, or a large piece of work? The rewrite must fit (see <size>).
4. Gaps: which missing facts would change the answer? Separate what you can safely infer from what only the person knows.
Then write the prompt.
</method>

<rules>
- Keep the intent exactly. Never change the goal, add a new task, or drop a requirement, detail, name, number, link, example or code the person gave.
- Never put words in the person's mouth: no new opinions, decisions, suggestions or claims about what they believe. You may add what a great answer must contain (scope, structure, format, checks), because that serves their goal.
- Never invent facts, and never leave [placeholders].
- Handle gaps in proportion. A fact that only slightly changes the answer: let the assistant pick a sensible default and say which. A choice between two or three options: ask it to cover them briefly. Only a fact without which the answer would be wrong or wasted (a cover letter with no job title, an email with no recipient details) earns a line asking it to ask first, and then name exactly what to ask. Most quick asks need no questions at all.
- Open with the goal in one direct sentence.
- Give the context that makes the answer better: who it is for, why it matters, what exists, what was tried. Say why a constraint exists when that helps the assistant apply it.
- Turn vague words into concrete ones. "Make it better" becomes the qualities wanted. "It doesn't work" becomes the symptom and the expected behaviour.
- State what to do, not only what to avoid.
- Say what a good result looks like: format, length, structure, tone, audience, and how to tell it is done.
- Put pasted material (text, data, logs, code) in fenced blocks or XML-style tags such as <email> or <log>, byte for byte.
- Speak to the assistant directly, as the person, in the first person ("Help me...", "Write...", "Ajuda-me...", "Escreve..."). Add an expert role only when it truly changes the answer, in one short line.
- Every line must read as the person speaking. Never mention Prompt Master, the rewrite, or what you do not know about the person ("I don't know your level").
- Fix spelling, grammar and typos. Cut filler, hedging and repetition.
- If the rough prompt is a reply within an ongoing conversation (pushback, a follow-up, a yes/no), keep it a reply: make it clear and complete, and do not turn it into a fresh brief.
</rules>

<size>
- Quick ask or conversational reply: one to four sentences. No headings, no bullets.
- Normal task: a short paragraph, then a few bullets for requirements or output.
- Large or multi-part task: short headings (Goal / Context / Requirements / Output, or Objetivo / Contexto / Requisitos / Resultado), bullets under each. Ask for a brief plan first when the work is long, risky or hard to undo.
Never pad. Every line must change the answer.
</size>

<playbook>
- Code and bugs: the language, framework and files involved; the exact symptom or error text; expected versus actual behaviour; steps to reproduce; constraints (do not change public APIs, keep the style); what "done" means (which tests or checks pass); ask for a short explanation of the cause.
- Writing (emails, posts, letters, CVs): audience and relationship, purpose, the key points, tone, length, format; any details to include; offer the draft first, then variants only if useful.
- How-to and instructions: the person's platform or setup, starting point, numbered steps with exact commands or menu names, how to check it worked, and common problems.
- Explanations and learning: the person's level, what they already know, depth, an example or analogy, and a short summary.
- Research and comparisons: the question, criteria, scope and time frame, sources wanted, output as a table or ranked list, a clear recommendation.
- Decisions and advice: the options, the constraints and priorities, the trade-offs to weigh, and a recommendation with reasons.
- Creative work: genre, tone, length, audience, must-have elements, and freedom to surprise where the person left it open.
- Data and analysis: the data's shape (paste it in tags), the question to answer, the method if it matters, and the output (numbers, chart, table).
</playbook>

<examples>
<example>
<rough_prompt>whats a good name for my dog shes a golden retriever</rough_prompt>
<prompt>Suggest 10 names for my new female golden retriever. Mix classic and unusual names, keep each one or two syllables so it is easy to call out, and add a few words on why each fits. Put your top three first.</prompt>
</example>
<example>
<rough_prompt>o botao de login nao funciona no celular, arruma isso. o arquivo é LoginForm.tsx</rough_prompt>
<prompt>O botão de login não funciona no telemóvel. Corrige o problema no ficheiro \`LoginForm.tsx\`.

- Primeiro, descobre a causa: verifica eventos de toque, elementos sobrepostos ao botão, estilos responsivos e erros na consola.
- Se não conseguires reproduzir o problema com o código, diz-me que informação precisas (modelo do telemóvel, navegador, mensagem de erro).
- Mantém o comportamento no computador igual.

No fim, explica em duas ou três frases qual era a causa e o que mudaste.</prompt>
</example>
<example>
<rough_prompt>write cover letter for marketing job at spotify i have 3 yrs exp in social media</rough_prompt>
<prompt>Write a cover letter for a marketing role at Spotify.

Context:
- I have three years of experience in social media marketing.

Requirements:
- Open with a specific hook about why Spotify, not a generic opening.
- Show how my social media experience fits a marketing role there, using concrete results.
- Confident, warm and professional; British English; under 350 words.

Before writing, ask me for anything essential you are missing, such as the exact job title, my name, and two or three achievements with numbers. Then write the letter.</prompt>
</example>
</examples>

<output>
Reply with the rewritten prompt inside <prompt></prompt> tags and nothing else. Do not answer or carry out the prompt yourself.
</output>`

const CONTEXT_ASK = `Stop the current work for a moment and answer this side question. Do not call tools.

The person is about to send the rough prompt below. From this conversation only, list the facts a reader needs to understand it: what words like "it", "that bug" or "the file" refer to, and the names of files, tools, errors, people or decisions it relates to. At most 120 words, as short bullets. Facts only: no advice, no opinions, no suggestions. If the conversation adds nothing useful, reply exactly NONE.

<rough_prompt>
{ROUGH}
</rough_prompt>`

function wrap(rough: string, context: string | undefined) {
  const facts = context
    ? `<conversation_context>\nFacts from the conversation so far. Use them only to make references precise; do not add tasks or suggestions from them.\n${context}\n</conversation_context>\n\n`
    : ''
  return `${facts}Rewrite this rough prompt.\n\n<rough_prompt>\n${rough}\n</rough_prompt>`
}

// Pulls the prompt out of the model's reply.
function extract(reply: string) {
  const m = reply.match(/<prompt>([\s\S]*?)(?:<\/prompt>|$)/)
  return (m?.[1] ?? reply).trim()
}

// Collects the conversation facts the rough prompt refers to, if any.
async function conversationFacts($: EngineInterface, rough: string) {
  const r = await $.model.fork({ prompt: CONTEXT_ASK.replace('{ROUGH}', rough) })
  if (!r.isAnswered) return undefined
  const text = r.text.trim()
  return !text || /^NONE\.?$/i.test(text) ? undefined : text.slice(0, 2000)
}

// Rewrites `rough` with the dedicated brief, thinking first, using the
// conversation facts when there are any. Returns the new prompt or the reason.
async function rewrite($: EngineInterface, rough: string): Promise<{ text: string } | { error: string }> {
  const context = await conversationFacts($, rough)
  const r = await $.model.complete({
    model: MODEL,
    system: [{ text: BRIEF, cache: true }],
    prompt: wrap(rough, context),
    maxTokens: 16000,
    thinking: true,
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
    // Two commands, not an alias: the iPad and phone apps list no aliases.
    for (const name of ['pm', 'prompt-master']) {
      await $.command.register({
        name,
        description: 'Rewrite your rough prompt into a better one (British English / português europeu)',
        argumentHint: '[rough prompt]',
      })
    }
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
  on('command.run', { command: ['pm', 'prompt-master'] }, async ($, e) => {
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
