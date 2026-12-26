import assert from 'node:assert/strict'
import test from 'node:test'
import { workspaceUnc } from '../lib/workspace-unc.js'

test('maps the browsed WSL directory to a native Workspace path', () => {
  assert.equal(workspaceUnc('Ubuntu-24.04', '/home/user/my project'),
    '\\\\wsl.localhost\\Ubuntu-24.04\\home\\user\\my project')
  assert.equal(workspaceUnc('Ubuntu-26.04', '/'), '\\\\wsl.localhost\\Ubuntu-26.04')
})

test('rejects paths that could escape or cannot be browsed by Windows', () => {
  for (const path of ['relative', '/home/../etc', '/path\\else', '/file:stream', '/folder.']) {
    assert.throws(() => workspaceUnc('Ubuntu', path))
  }
  assert.throws(() => workspaceUnc('..\\Other', '/home'))
})

test('both installation packages expose a loadable DSH client entry', async () => {
  const { readFile } = await import('node:fs/promises')
  const { runInNewContext } = await import('node:vm')
  const bundles = [
    ['dsh-nexus', new URL('../../../package.json', import.meta.url)],
    ['dsh-remote-dev', new URL('../package.json', import.meta.url)],
  ]
  for (const [id, manifestFile] of bundles) {
    const manifest = JSON.parse(await readFile(manifestFile, 'utf8'))
    assert.equal(manifest.dsh.client.platform, 'web')
    const script = await readFile(new URL(manifest.exports['./client'], manifestFile), 'utf8')
    let entry
    runInNewContext(script, { window: { __ModuleLoader__: { load: registration => { entry = registration } } } })
    assert.equal(entry.id, id)
    const client = entry.factory(module => {
      assert.ok(module === 'react' || module === 'react-dom' || manifest.dsh.client.inject.includes(module.replace(/\/client$/, '')))
      return {}
    })
    assert.equal(typeof client.apply, 'function')
  }
})
