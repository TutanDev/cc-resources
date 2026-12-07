import type { On, ToolCallResult } from 'claude-code'
import { describe, expect, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

const EM_DASH = '\u2014'

// Stands for the engine beneath the plugin: the files on disk, by name (the
// engine resolves a read's path before it reaches here), every tool call that
// gets through, recorded as run (a skill load or a read is not recorded), every
// spawn starting an agent by the next id, its task recorded in `tasks`, and the
// prompt, the composed system prompt and the session's end answering as an
// unhooked session does.
const engine = (on: On, files: Record<string, string> = {}, tasks: string[] = []) => {
  const ran: string[] = []
  let spawned = 0
  on('fs.read', ($, e) => {
    const text = files[e.path.split(/[\\/]/).pop() ?? '']
    if (text === undefined) throw new Error(`ENOENT: ${e.path}`)
    return { value: text }
  })
  on('tool.call', ($, e) => {
    if (e.tool !== 'Skill' && e.tool !== 'Read') ran.push(e.tool)
    return { result: undefined as never }
  })
  on('agent.spawn', ($, e) => {
    tasks.push(e.prompt)
    return { model: 'claude-opus-5-5', agentId: `agent-${(spawned += 1)}` }
  })
  on('prompt.submit', ($, e) => ({ text: e.text }))
  on('prompt.compose', () => ({ sections: [{ id: 'core', text: 'core', scope: 'shared' as const }] }))
  on('session.end', ($, e) => ({ sessionId: e.sessionId }))
  return ran
}

const refusal = (answer: ToolCallResult) => answer.deny ?? (answer.isError ? answer.text : undefined)

// Loads the unslop skill, which a Markdown write needs first.
const unslop = ($: Engine, agentId?: string) =>
  $.tool.call({ tool: 'Skill', skill: 'tutan-v2:unslop', ...(agentId === undefined ? {} : { agentId }) })

const edit = (file_path: string, old_string: string, new_string: string) => ({ tool: 'Edit', file_path, old_string, new_string }) as const
const write = (file_path: string, content = 'One line.\n') => ({ tool: 'Write', file_path, content }) as const

describe('em dash', () => {
  test('an edit that adds an em dash is refused, one that keeps an existing one runs', async ($, on) => {
    const ran = engine(on)
    await unslop($)
    const added = edit('a.md', 'a - b', `a ${EM_DASH} b`)
    const kept = edit('a.md', `a ${EM_DASH} b`, `c ${EM_DASH} d`)
    expect(refusal(await $.tool.call(added))).toMatch(/em dash/)
    expect(refusal(await $.tool.call(kept))).toBeUndefined()
    expect(ran).toEqual(['Edit'])
  })

  test('a write is judged against the file it replaces', async ($, on) => {
    const ran = engine(on, { 'old.md': `x ${EM_DASH} y` })
    await unslop($)
    expect(refusal(await $.tool.call(write('new.md', `x ${EM_DASH} y`)))).toMatch(/em dash/)
    expect(refusal(await $.tool.call(write('old.md', `x ${EM_DASH} y, z`)))).toBeUndefined()
    expect(refusal(await $.tool.call(write('Notes.cs', `// a ${EM_DASH} b`)))).toMatch(/em dash \(U\+2014\) to Notes\.cs/)
    expect(ran).toEqual(['Write'])
  })

  test('a shell command holding an em dash is refused, an escaped one runs', async ($, on) => {
    const ran = engine(on)
    const literal = { tool: 'Bash', command: `echo "a ${EM_DASH} b" > notes.txt` } as const
    const escaped = { tool: 'Bash', command: "grep -rn $'\\xe2\\x80\\x94' docs" } as const
    const powershell = { tool: 'PowerShell', command: `git commit -m "Fix ${EM_DASH} thing"` } as const
    expect(refusal(await $.tool.call(literal))).toMatch(/plain dash/)
    expect(refusal(await $.tool.call(escaped))).toBeUndefined()
    expect(refusal(await $.tool.call(powershell))).toMatch(/plain dash/)
    expect(ran).toEqual(['Bash'])
  })

  test('a notebook cell holding an em dash is refused', async ($, on) => {
    const ran = engine(on)
    const cell = { tool: 'NotebookEdit', notebook_path: 'lab.ipynb', new_source: `# a ${EM_DASH} b` } as const
    expect(refusal(await $.tool.call(cell))).toMatch(/em dash \(U\+2014\) to lab\.ipynb/)
    expect(refusal(await $.tool.call({ ...cell, new_source: '# a - b' }))).toBeUndefined()
    expect(ran).toEqual(['NotebookEdit'])
  })
})

describe('writing skills', () => {
  const write = (file_path: string, agentId?: string) =>
    ({ tool: 'Write', file_path, content: 'One line.\n', ...(agentId === undefined ? {} : { agentId }) }) as const
  const edit = (file_path: string) => ({ tool: 'Edit', file_path, old_string: 'a', new_string: 'b' }) as const
  // The skill's file, as the refusal of an agent that has not loaded it names it.
  const skillFile = async ($: Engine) => {
    const named = /read (\S+) if you have no Skill tool/.exec(refusal(await $.tool.call(write('probe.md', 'agent-probe'))) ?? '')?.[1]
    expect(named).toMatch(/[\\/]tutan-v2[\\/]skills[\\/]unslop[\\/]SKILL\.md$/)
    return named ?? ''
  }
  const spawn = (subagentType: string, fork: boolean) => ({
    tool_use_id: 'toolu_1',
    prompt: 'Write the notes.',
    description: 'Write notes',
    subagentType,
    provider: { plugin: 'tutan-v2', tier: 'user' as const },
    parentModel: 'claude-opus-5-5',
    background: false,
    fork,
  })
  const compose = (tools: string[]) => ({
    model: 'claude-opus-5-5',
    promptModel: 'claude-opus-5-5',
    surfaces: ['terminal' as const],
    tools,
    outputStyle: null,
    traits: [],
  })

  test('a Markdown write is refused until unslop is loaded, and the refusal names the skill and its file', async ($, on) => {
    const ran = engine(on, { 'notes.md': 'a\n' })
    const reason = refusal(await $.tool.call(write('notes.md')))
    expect(reason).toMatch(/writes Markdown to notes\.md, and this agent has not loaded the unslop skill yet/)
    expect(reason).toMatch(/tutan-v2:unslop/)
    expect(reason).toContain(await skillFile($))
    expect(refusal(await $.tool.call(edit('notes.md')))).toMatch(/not loaded the unslop skill/)
    await $.tool.call({ tool: 'Skill', skill: 'tutan-v2:technical-writing' })
    expect(refusal(await $.tool.call(write('notes.md')))).toMatch(/not loaded the unslop skill/)
    await unslop($)
    expect(refusal(await $.tool.call(write('notes.md')))).toBeUndefined()
    expect(refusal(await $.tool.call(edit('notes.md')))).toBeUndefined()
    expect(refusal(await $.tool.call(write('Notes.cs')))).toBeUndefined()
    expect(ran).toEqual(['Write', 'Edit', 'Write'])
  })

  test('a skill load that fails loads nothing', async ($, on) => {
    on('tool.call', { tool: 'Skill' }, () => ({ deny: 'Permission to use Skill was denied.' }))
    engine(on)
    expect(refusal(await unslop($))).toMatch(/denied/)
    expect(refusal(await $.tool.call(write('notes.md')))).toMatch(/not loaded the unslop skill/)
  })

  test('the refusal comes first, and the em dash rule still gives its reason', async ($, on) => {
    engine(on)
    const reason = refusal(await $.tool.call({ tool: 'Write', file_path: 'post.md', content: `One ${EM_DASH} two.\n` }))
    expect(reason).toMatch(/^tutan-v2: this call writes Markdown/)
    expect(reason).toMatch(/em dash/)
  })

  test("each agent loads it for itself, and a fork carries its parent's", async ($, on) => {
    engine(on)
    await unslop($)
    expect(refusal(await $.tool.call(write('notes.md', 'agent-7')))).toMatch(/not loaded the unslop skill/)
    const fork = await $.agent.spawn(spawn('fork', true))
    const fresh = await $.agent.spawn(spawn('general-purpose', false))
    expect(refusal(await $.tool.call(write('notes.md', fork.agentId)))).toBeUndefined()
    expect(refusal(await $.tool.call(write('notes.md', fresh.agentId)))).toMatch(/not loaded the unslop skill/)
    await unslop($, fresh.agentId)
    expect(refusal(await $.tool.call(write('notes.md', fresh.agentId)))).toBeUndefined()
  })

  test("a new subagent's task ends with the writing note, and a fork's is left alone", async ($, on) => {
    const tasks: string[] = []
    engine(on, {}, tasks)
    await $.agent.spawn(spawn('general-purpose', false))
    await $.agent.spawn(spawn('fork', true))
    expect(tasks[0]).toMatch(/^Write the notes\.\n\n# Writing\n\n/)
    expect(tasks[0]).toContain('`tutan-v2:unslop` with the Skill tool')
    expect(tasks[0]).toContain(`read ${await skillFile($)} if you have no Skill tool`)
    expect(tasks[1]).toBe('Write the notes.')
  })

  test('an agent with no Skill tool loads it by reading its file', async ($, on) => {
    engine(on)
    const writer = 'agent-3'
    await $.tool.call({ tool: 'Read', file_path: 'D:/Repo/README.md', agentId: writer })
    expect(refusal(await $.tool.call(write('plan.md', writer)))).toMatch(/not loaded the unslop skill/)
    await $.tool.call({ tool: 'Read', file_path: (await skillFile($)).replace(/\\/g, '/').toUpperCase(), agentId: writer })
    expect(refusal(await $.tool.call(write('plan.md', writer)))).toBeUndefined()
  })

  test('a typed /tutan-v2:unslop loads it for the main conversation, and a /clear unloads it', async ($, on) => {
    engine(on)
    await $.prompt.submit({ text: '/tutan-v2:unslop', wait: false, origin: { kind: 'composer' }, command: { name: 'tutan-v2:unslop', args: '' } })
    expect(refusal(await $.tool.call(write('notes.md')))).toBeUndefined()
    await $.session.end({ reason: 'clear', sessionId: 'session-1', resume: { id: 'session-1' } })
    expect(refusal(await $.tool.call(write('notes.md')))).toMatch(/not loaded the unslop skill/)
  })

  test('the system prompt sends prose to the skills, or to the file for an agent that cannot load them', async ($, on) => {
    engine(on)
    const main = await $.prompt.compose(compose(['Skill', 'Edit', 'Agent']))
    const writing = main.sections.find(section => section.id === 'tutan-v2:writing')
    expect(writing?.scope).toBe('session')
    expect(writing?.text).toMatch(/tutan-v2:unslop/)
    expect(writing?.text).toMatch(/tutan-v2:technical-writing/)
    expect(main.sections[0]?.id).toBe('core')

    const writer = await $.prompt.compose(compose(['Read', 'Write', 'Edit']))
    const byFile = writer.sections.find(section => section.id === 'tutan-v2:writing')
    expect(byFile?.text).toContain(await skillFile($))
    expect(byFile?.text).not.toMatch(/Skill tool/)

    const reviewer = await $.prompt.compose(compose(['Read', 'Grep', 'Glob']))
    expect(reviewer.sections.map(section => section.id)).toEqual(['core'])
  })
})
