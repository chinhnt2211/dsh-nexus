import test from 'node:test'
import assert from 'node:assert/strict'
import { adaptTerminal } from '../lib/terminal.js'

const agent = { id: 'one', session: { host: 'wsl-ubuntu', cwd: '/home/user/a b; echo hello' } }
const local = { id: 'local' }
const cmd = { name: 'cmd', path: 'C:\\Windows\\System32\\cmd.exe', args: [] }
const exe = 'C:\\Windows\\System32\\wsl.exe'

function fixture() {
  const controller = {
    async shells() { return [cmd] },
    async agentShell(agent) { return (await this.shells(agent))[0] },
    async userLaunch(agent, { shellPath }) {
      const shell = shellPath ? (await this.shells(agent)).find(item => item.path === shellPath) : cmd
      if (!shell) throw new Error('Unavailable')
      return { argv: [shell.path], info: { shell, title: shell.name, cwd: 'C:\\project' } }
    },
  }
  const dispose = adaptTerminal(controller, session => session, new Map([['wsl-ubuntu', 'Ubuntu']]), exe)
  return { controller, dispose }
}

test('native user terminal starts Linux Bash with separate literal arguments and WSL tab name', async () => {
  const { controller } = fixture()
  const [bash, windows] = await controller.shells(agent)
  assert.equal(bash.name, 'WSL: Ubuntu (bash)')
  assert.equal(windows.name, cmd.name)
  assert.notEqual(windows.path, cmd.path)
  for (const request of [{}, { shellPath: bash.path }]) {
    const result = await controller.userLaunch(agent, request)
    assert.deepEqual(result.argv, [exe, '--distribution', 'Ubuntu', '--cd', agent.session.cwd, '--exec', '/bin/bash', '-i'])
    assert.equal(result.info.title, bash.name)
    assert.equal(result.info.cwd, 'C:\\project')
  }
  assert.deepEqual((await controller.userLaunch(agent, { shellPath: windows.path })).argv, [cmd.path])
})

test('local and agent launches retain native behavior, stale choices fail, unloading restores discovery', async () => {
  const { controller, dispose } = fixture()
  const [bash] = await controller.shells(agent)
  assert.deepEqual(await controller.shells(local), [cmd])
  assert.deepEqual(await controller.agentShell(agent), cmd)
  await assert.rejects(controller.userLaunch(local, { shellPath: bash.path }), /host changed/)
  await assert.rejects(controller.userLaunch(agent, { shellPath: 'unverified.exe' }), /Unavailable/)
  dispose()
  assert.deepEqual(await controller.shells(agent), [cmd])
})
