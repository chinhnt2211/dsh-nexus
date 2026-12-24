import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'

export const inject = ['agents', 'tools', 'sessionController', 'toolExecHosts']

// Load only in a fresh Desktop test profile. The fixture writes one unique Linux file.
export function apply(ctx) {
  const { DSH_HOME, NEXUS_TEST_HOST, NEXUS_TEST_CWD } = process.env
  if (!DSH_HOME || !NEXUS_TEST_HOST || !NEXUS_TEST_CWD?.startsWith('/tmp/')) return
  const result = join(DSH_HOME, 'wsl-test.json')
  const timer = setTimeout(async () => {
    try {
      await verify(ctx, NEXUS_TEST_HOST, NEXUS_TEST_CWD)
      writeFileSync(result, JSON.stringify({ passed: true }))
    } catch (error) {
      writeFileSync(result, JSON.stringify({ passed: false, reason: error.message }))
    }
  }, 5500)
  ctx.effect(() => () => clearTimeout(timer))
}

async function verify(ctx, host, cwd) {
  const { sessionId } = await ctx.sessionController.create({ agentPreset: 'nexus-remote-dev' })
  const agent = ctx.agents.get(sessionId)
  assert.ok(agent)
  async function call(name, args, denied = false) {
    const batch = await ctx.tools.execute({
      agent, signal: AbortSignal.timeout(15000),
      calls: [{ type: 'tool-call', id: randomUUID(), name, arguments: JSON.stringify(args) }],
    })
    const { result } = batch.results[0]
    const text = result.content[0].text
    assert.equal(result.isError, denied, name + ': ' + text)
    if (denied) assert.match(text, /Select a configured WSL host/)
    return text
  }
  await call('bash', { command: 'pwd' }, true)
  const selection = await ctx.toolExecHosts.set(agent.session, { host, cwd })
  assert.equal(selection.host, host)
  assert.equal(selection.cwd, cwd)
  const platform = await call('bash', { command: 'pwd && uname -s && git --version' })
  assert.ok(platform.startsWith(cwd + '\nLinux\ngit version '), platform)
  const file_path = 'nexus-' + randomUUID() + '.txt'
  await call('write', { file_path, content: 'first\n' })
  assert.match(await call('read', { file_path }), /first/)
  await call('edit', { file_path, old_string: 'first', new_string: 'verified' })
  assert.match(await call('grep', { pattern: 'verified', path: file_path }), /verified/)
  assert.ok((await call('glob', { pattern: 'nexus-*.txt' })).includes(file_path))
  assert.equal((await call('bash', { command: 'cat ' + file_path })).trim(), 'verified')
  await ctx.toolExecHosts.set(agent.session, undefined)
  await call('bash', { command: 'pwd' }, true)
}
