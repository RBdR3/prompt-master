import { expect, test } from 'claude-code/testing'

const ANSWER = { isAnswered: true, usage: { input_tokens: 1, output_tokens: 1 } }

test('/pm rewrites the text, fills the box and shows the review bar', async ($, on) => {
  on('ui.status', () => ({ value: undefined }))
  const sent: string[] = []
  on('model.fork', () => ({ value: { isAnswered: false, reason: 'nothing-to-fork' } }))
  on('model.complete', (_, e) => {
    sent.push(String(e.prompt))
    return { value: { ...ANSWER, text: '<prompt>Escreve um e-mail curto e simpático ao meu chefe.</prompt>' } }
  })
  on('prompt.fill', (_, e) => ({ isFilled: true, text: e.text, cursor: e.text.length }))

  const out = await $.command.run({ command: 'prompt-master', args: 'faz email pro chefe' })

  expect(sent[0]).toContain('faz email pro chefe')
  expect(out.text).toContain('Escreve um e-mail curto e simpático ao meu chefe.')

  const ui = await $.ui.mount({
    plugin: 'prompt-master',
    component: 'AbovePrompt',
    surface: 'mobile',
    props: { hasSurvey: false },
  } as never)
  expect((await ui.find({ type: 'Text', text: /Improved prompt is in the box/ }))?.text).toBeTruthy()
  await ui.unmount()
})

test('conversation facts reach the rewrite, which runs with thinking', async ($, on) => {
  on('ui.status', () => ({ value: undefined }))
  const asked: { prompt: string; thinking?: boolean }[] = []
  on('model.fork', () => ({ value: { ...ANSWER, text: '- "that bug": login fails on Safari in auth.ts' } }))
  on('model.complete', (_, e) => {
    asked.push({ prompt: String(e.prompt), thinking: e.thinking })
    return { value: { ...ANSWER, text: '<prompt>Fix the Safari login bug in `auth.ts`.</prompt>' } }
  })
  on('prompt.fill', () => ({ isFilled: false, refusal: 'no_composer', text: '', cursor: 0 }))

  const out = await $.command.run({ command: 'prompt-master', args: 'fix that bug' })

  expect(asked[0]?.prompt).toContain('login fails on Safari in auth.ts')
  expect(asked[0]?.prompt).toContain('fix that bug')
  expect(asked[0]?.thinking).toBe(true)
  expect(out.text).toContain('Fix the Safari login bug in `auth.ts`.')
  expect(out.text).toContain('press Send')
})

test('a fork answering NONE adds no context', async ($, on) => {
  on('ui.status', () => ({ value: undefined }))
  let prompt = ''
  on('model.fork', () => ({ value: { ...ANSWER, text: 'NONE' } }))
  on('model.complete', (_, e) => {
    prompt = String(e.prompt)
    return { value: { ...ANSWER, text: '<prompt>Hi.</prompt>' } }
  })
  on('prompt.fill', (_, e) => ({ isFilled: true, text: e.text, cursor: e.text.length }))

  await $.command.run({ command: 'prompt-master', args: 'hi' })

  expect(prompt).not.toContain('conversation_context')
})
