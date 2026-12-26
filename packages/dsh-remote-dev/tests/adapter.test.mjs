import assert from 'node:assert/strict'
import test from 'node:test'
import {apply} from '../lib/index.js'
import {transport} from '../lib/transport.js'

const host = {
  distro: 'Ubuntu-24.04', cwd: '/home/test', runtime: '/opt/electron',
  daemon: '/opt/daemon.mjs', path: '/usr/bin:/bin', ripgrep: '/usr/bin/rg', electron: true,
}
function fixture() {
  const registrations = new Map()
  const cleanup = []
  const ctx = {
    execHosts: {
      handle: id => id,
      register({handle, displayName}, value) {
        registrations.set(handle, {displayName, transport: value})
        return () => registrations.delete(handle)
      },
    },
    effect: start => cleanup.push(start()),
    agentPresets: {composedPreset: ctx => ctx.preset},
    on: (event, fn) => {
      if (event === 'tools/pre-execute') ctx.policy = fn
      if (event === 'agent/created') ctx.created = fn
    },
    get: key => key === 'toolExecHosts' ? ctx.toolExecHosts : undefined,
  }
  return {ctx, registrations, cleanup}
}

test('registration and disposal follow the plugin scope', () => {
  const {ctx, registrations, cleanup} = fixture()
  apply(ctx, {hosts: [host]})
  const entry = registrations.get('wsl-ubuntu-24.04')
  assert.equal(entry.displayName, 'WSL: Ubuntu-24.04')
  assert.equal(typeof entry.transport.open, 'function')
  cleanup.forEach(dispose => dispose())
  assert.equal(registrations.size, 0)
})

test('rejects duplicate distros and invalid config before registering any host', () => {
  for (const change of [{distro: 'ubuntu-24.04'}, {distro: '--help'}, {distro:'Test', cwd: 'C:/tmp'},
    {distro:'Test', path:'/bin::/opt'}, {distro:'Test', runtime:'node'}, {distro:'Test', electron:'1'}]) {
    const {ctx, registrations} = fixture()
    assert.throws(() => apply(ctx, {hosts:[host, {...host,...change}]}))
    assert.equal(registrations.size, 0)
  }
})

test('Nexus requires a configured WSL target and preserves other policy decisions', async () => {
  const {ctx} = fixture()
  apply(ctx, {hosts:[host]})
  const check = async (preset,id) => (await ctx.policy({
    agent: {ctx:{preset}}, host: id && {id},
  }, async () => ({kind:'ask'}))).kind
  assert.equal(await check('nexus-remote-dev'), 'deny')
  assert.equal(await check('nexus-remote-dev','other'), 'deny')
  assert.equal(await check('nexus-remote-dev','wsl-ubuntu-24.04'), 'ask')
  assert.equal(await check('standard'), 'ask')
})

test('aborted open does not start WSL', async () => {
  await assert.rejects(transport(host).open({signal:AbortSignal.abort(), killGraceMs:2000}), {name:'AbortError'})
})

test('new Remote development Sessions inherit their registered UNC workspace', async () => {
  const {ctx} = fixture()
  const sessions = new Map()
  ctx.toolExecHosts = {
    selectionOf: session => sessions.get(session),
    async set(session, target) { sessions.set(session, target) },
  }
  apply(ctx, {hosts: [host]})
  const create = async (cwd, preset = 'nexus-remote-dev', source = 'startup', selected) => {
    const session = {header: {cwd}}
    if (selected) sessions.set(session, selected)
    await ctx.created({agent: {ctx: {preset}, session}, source})
    return sessions.get(session)
  }
  const root = String.raw`\\wsl.localhost\Ubuntu-24.04\home\test\My Project`
  const legacyRoot = String.raw`\\wsl$\UBUNTU-24.04\home\test`
  const manual = {host: 'wsl-ubuntu-24.04', cwd: '/home/test/other'}
  assert.deepEqual(await create(root), {host: 'wsl-ubuntu-24.04', cwd: '/home/test/My Project'})
  assert.deepEqual(await create(legacyRoot), {host: 'wsl-ubuntu-24.04', cwd: '/home/test'})
  assert.equal(await create(root, 'standard'), undefined)
  assert.equal(await create(root, 'nexus-remote-dev', 'resume'), undefined)
  assert.equal(await create(root, 'nexus-remote-dev', 'startup', manual), manual)
  assert.equal(await create(root.replace('24.04', '26.04')), undefined)
  assert.equal(await create(String.raw`C:\Users\test`), undefined)
  ctx.toolExecHosts.set = async () => { throw new Error('host unavailable') }
  assert.equal(await create(root), undefined)
})
