import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, ToolCallResult } from 'claude-code'

import type { UnsloppedAgents } from '../types'

// Two rules held at the tool call in every project, instead of left to the
// model's memory of them: no em dash in anything written, and the unslop
// skill loaded before any Markdown write. Beside the second, a standing
// section of the system prompt, or a note at the end of a subagent's task,
// sends prose a person reads to the writing skills. A rule that belongs to one
// project is a hook in that project's own settings, which `/tutan-v2:correct`
// adds.

const EM_DASH = String.fromCharCode(0x2014)

const emDashes = (text: string) => text.split(EM_DASH).length - 1

const MARKDOWN = /\.(?:md|mdx|markdown)$/i

// A file the guard cannot read is judged empty.
const readOrEmpty = ($: EngineInterface, path: string) => $.fs.read(path).catch(() => '')

const refuse = (reasons: string[]) => (reasons.length > 0 ? { deny: reasons.join('\n') } : undefined)

const EM_DASH_IN_COMMAND =
  'tutan-v2: the command holds an em dash (U+2014). The user never uses it: write a plain dash "-" instead. ' +
  "To search for or replace em dashes, spell the character by its UTF-8 bytes ($'\\xe2\\x80\\x94' in bash) or its code ([char]0x2014 in PowerShell)."

const emDashAddedTo = (path: string) =>
  `tutan-v2: the change adds an em dash (U+2014) to ${path}. The user never uses it: write a plain dash "-" instead.`

// The writing skills. An agent loads unslop with the Skill tool or as a typed
// command; one with no Skill tool, such as a plan writer, reads its file. A
// fork carries what its parent loaded, and a /clear unloads it.

// The agents that loaded unslop in this conversation: `main`, or a subagent's id.
const unslopped = atom({ plugin: 'tutan-v2', key: 'unslopped' } as const, [] as UnsloppedAgents)

const MAIN = 'main'
const UNSLOP = 'tutan-v2:unslop'

const agentOf = (e: { agentId?: string }) => e.agentId ?? MAIN

const succeeded = (answer: ToolCallResult) => answer.deny === undefined && answer.isError !== true

// The skill's file in the plugin's folder, in the folder's own separators.
const unslopFile = ($: EngineInterface) => {
  const root = $.plugin.root.replace(/[\\/]+$/, '')
  return [root, 'skills', 'unslop', 'SKILL.md'].join(root.includes('\\') ? '\\' : '/')
}

const samePath = (a: string, b: string) => a.replace(/\\/g, '/').toLowerCase() === b.replace(/\\/g, '/').toLowerCase()

const hasUnslop = async ($: EngineInterface, e: { agentId?: string }) => (await read($, unslopped)).includes(agentOf(e))

const markUnslopped = ($: EngineInterface, agent: string) =>
  update($, unslopped, agents => (agents.includes(agent) ? agents : [...agents, agent]))

const WRITING = [
  '# Writing',
  '',
  'Prose a person reads follows the tutan-v2 writing skills.',
  'Load `tutan-v2:unslop` with the Skill tool once per conversation, before the first such prose: a Markdown file, a commit message, a pull request body, a report, or a reply of more than a few sentences.',
  "For documentation (a README, a guide, a reference, an explanation, an RFC, a skill or an agent's prompt), a pull request description or a commit message, also load `tutan-v2:technical-writing`.",
  'A Markdown write is refused until the agent making it has loaded `tutan-v2:unslop`.',
].join('\n')

const writingFrom = (file: string) =>
  [
    '# Writing',
    '',
    `Before you write prose a person reads, such as a Markdown file or a report, read ${file} and follow it.`,
    'A Markdown write is refused until you have read it.',
  ].join('\n')

// A subagent runs on its own definition's system prompt, which no
// prompt.compose hook reaches, so its task carries the note. Nothing at the
// spawn says whether it has the Skill tool, so the note names both ways.
const writingForTask = (file: string) =>
  [
    '# Writing',
    '',
    `Before you write prose a person reads, such as a Markdown file or a report, load \`${UNSLOP}\` with the Skill tool, or read ${file} if you have no Skill tool, and follow it.`,
    'A Markdown write is refused until you have.',
  ].join('\n')

const notUnslopped = (path: string, file: string) =>
  `tutan-v2: this call writes Markdown to ${path}, and this agent has not loaded the unslop skill yet. ` +
  `Load \`${UNSLOP}\` with the Skill tool, or read ${file} if you have no Skill tool. ` +
  'Check the text against it, then make the change again.'

const failed = { deny: 'tutan-v2: its guard failed, so the call was refused.' }

export const register: Register = on => {
  // An agent that can load skills is sent to them; one that writes files and
  // cannot load them is sent to the file.
  on('prompt.compose', async ($, e, next) => {
    const composed = await next(e)
    const text = e.tools.includes('Skill')
      ? WRITING
      : e.tools.includes('Write') || e.tools.includes('Edit')
        ? writingFrom(unslopFile($))
        : undefined
    if (text === undefined) return composed
    return { sections: [...composed.sections, { id: 'tutan-v2:writing', text, scope: 'session' as const }] }
  })

  on('prompt.submit', async ($, e, next) => {
    const submitted = await next(e)
    if ('drop' in submitted) return submitted
    if (e.command?.name === UNSLOP) await markUnslopped($, MAIN)
    return submitted
  }).catch(($, e, next) => next(e))

  on('tool.call', { tool: 'Skill' }, async ($, e, next) => {
    const ran = await next(e)
    if (succeeded(ran) && e.skill === UNSLOP) await markUnslopped($, agentOf(e))
    return ran
  }).catch(($, e, next) => next(e))

  on('tool.call', { tool: 'Read' }, async ($, e, next) => {
    const ran = await next(e)
    if (succeeded(ran) && samePath(e.file_path, unslopFile($))) await markUnslopped($, agentOf(e))
    return ran
  }).catch(($, e, next) => next(e))

  // A new subagent's task carries the writing note. A fork carries its
  // parent's context instead, and what its parent loaded. A resumed agent has
  // its task already, and the engine would ignore a rewrite of it.
  on('agent.spawn', async ($, e, next) => {
    const noted = e.fork || e.resume !== undefined ? e : { ...e, prompt: `${e.prompt}\n\n${writingForTask(unslopFile($))}` }
    const spawned = await next(noted)
    if (spawned.deny !== undefined || !e.fork || spawned.agentId === undefined) return spawned
    if ((await read($, unslopped)).includes(e.parentAgentId ?? MAIN)) await markUnslopped($, spawned.agentId)
    return spawned
  }).catch(($, e, next) => next(e))

  on('session.end', async ($, e, next) => {
    if (e.reason === 'clear') await update($, unslopped, () => [])
    return next(e)
  })

  on('tool.call', { tool: ['Bash', 'PowerShell'] }, ($, e, next) =>
    emDashes(e.command) > 0 ? { deny: EM_DASH_IN_COMMAND } : next(e),
  ).catch(($, e, next) => (next.called ? next(e) : failed))

  on('tool.call', { tool: 'Edit' }, async ($, e, next) => {
    const reasons = [
      ...(MARKDOWN.test(e.file_path) && !(await hasUnslop($, e)) ? [notUnslopped(e.file_path, unslopFile($))] : []),
      ...(emDashes(e.new_string) > emDashes(e.old_string) ? [emDashAddedTo(e.file_path)] : []),
    ]
    return refuse(reasons) ?? next(e)
  }).catch(($, e, next) => (next.called ? next(e) : failed))

  on('tool.call', { tool: 'Write' }, async ($, e, next) => {
    const before = await readOrEmpty($, e.file_path)
    const reasons = [
      ...(MARKDOWN.test(e.file_path) && !(await hasUnslop($, e)) ? [notUnslopped(e.file_path, unslopFile($))] : []),
      ...(emDashes(e.content) > emDashes(before) ? [emDashAddedTo(e.file_path)] : []),
    ]
    return refuse(reasons) ?? next(e)
  }).catch(($, e, next) => (next.called ? next(e) : failed))

  on('tool.call', { tool: 'NotebookEdit' }, ($, e, next) =>
    emDashes(e.new_source) > 0 ? { deny: emDashAddedTo(e.notebook_path) } : next(e),
  ).catch(($, e, next) => (next.called ? next(e) : failed))
}
