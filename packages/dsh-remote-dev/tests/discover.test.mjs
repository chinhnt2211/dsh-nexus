import assert from 'node:assert/strict'
import test from 'node:test'
import { discover } from '../lib/discover.js'

for (const encoding of ['utf16le', 'utf8']) {
  test('list supported WSL names in ' + encoding, () => {
    const output = Buffer.from('\uFEFFUbuntu-24.04\r\n\r\n--help\nBad Name\nDev_2\n', encoding)
    assert.deepEqual(discover(output), ['Ubuntu-24.04', 'Dev_2'])
  })
}

test('generate one template preserving installed spelling', () => {
  assert.deepEqual(discover(Buffer.from('Debian\nUbuntu-24.04\n'), 'ubuntu-24.04'), {
    hosts: [{
      distro: 'Ubuntu-24.04', cwd: '/tmp/nexus-work',
      runtime: '/opt/nexus/electron/electron', electron: true,
      daemon: '/opt/nexus/desktop-daemon.mjs', ripgrep: '/usr/bin/rg',
      path: '/usr/local/bin:/usr/bin:/bin',
    }],
  })
})

test('never select a default or unsupported distro on mismatch', () => {
  assert.deepEqual(discover(Buffer.alloc(0)), [])
  for (const name of ['', 'Ubuntu', '--help']) {
    assert.throws(() => discover(Buffer.from('Debian\n--help\n'), name), /not installed or unsupported/)
  }
})
