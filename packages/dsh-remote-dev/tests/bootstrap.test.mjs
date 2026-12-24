import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync, mkdirSync, realpathSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { apply } from '../lib/index.js'

function setup(t) {
  const dir = mkdtempSync(join(tmpdir(), 'nexus-bootstrap-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const cwd = join(dir, 'work space')
  mkdirSync(cwd)
  const root = join(dir, 'runtime')
  const run = (...args) => {
    const result = spawnSync('/usr/bin/python3', ['bootstrap.py', cwd, '--root', root, ...args],
      { encoding: 'utf8', timeout: 240000 })
    assert.ifError(result.error)
    assert.equal(result.signal, null)
    return result
  }
  return { dir, cwd, run }
}

test('bootstrap rejects an invalid Electron archive without emitting a host',
  { skip: !process.env.WSL_DISTRO_NAME }, t => {
    const { dir, run } = setup(t)
    const archive = join(dir, 'invalid.zip')
    writeFileSync(archive, 'broken')
    const result = run('--electron-zip', archive)
    assert.notEqual(result.status, 0)
    assert.equal(result.stdout, '')
  })

test('bootstrap registers one usable host, reuses files and rejects a changed daemon',
  { skip: !process.env.NEXUS_TEST_ELECTRON_ZIP }, t => {
    const { dir, cwd, run } = setup(t)
    const first = run('--electron-zip', process.env.NEXUS_TEST_ELECTRON_ZIP)
    assert.equal(first.status, 0, first.stderr)
    const config = JSON.parse(first.stdout)
    assert.equal(config.hosts.length, 1)
    const [host] = config.hosts
    assert.equal(host.cwd, cwd)
    assert.equal(host.distro, process.env.WSL_DISTRO_NAME)
    const registered = []
    apply({
      execHosts: { handle: id => id, register: entry => registered.push(entry.handle) },
      on() {}, effect: start => start(),
    }, config)
    assert.deepEqual(registered, ['wsl-' + host.distro.toLowerCase()])
    assert.ok(realpathSync(host.daemon).startsWith(dir + '/runtime/'))
    const before = statSync(host.daemon)
    const second = run()
    assert.equal(second.status, 0, second.stderr)
    assert.deepEqual(JSON.parse(second.stdout), config)
    assert.equal(statSync(host.daemon).mtimeMs, before.mtimeMs)
    writeFileSync(host.daemon, 'changed')
    const damaged = run()
    assert.notEqual(damaged.status, 0)
    assert.equal(damaged.stdout, '')
  })
