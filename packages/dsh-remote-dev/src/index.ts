import type {} from '@deepseek-ai/dsh-agent-preset-registry'
import type {} from '@deepseek-ai/dsh-tools'
import type { Context } from '@deepseek-ai/cordis'
import { transport, type WslHost } from './transport.js'

import { parseHosts } from './config.js'

export const name = 'remote-dev'
export const inject = ['execHosts', 'agentPresets', 'tools']

export function apply(ctx: Context, config: { hosts: WslHost[] }) {
  const hosts = parseHosts(config)
  const seen = new Set(hosts.map(({ id }) => id))
  const entries = hosts.map(({ id, host }) => ({ handle: ctx.execHosts.handle(id), host }))
  ctx.on('tools/pre-execute', async (exec, next) => {
    if (exec.agent && ctx.agentPresets.composedPreset(exec.agent.ctx) === 'nexus-wsl'
        && (!exec.host || !seen.has(exec.host.id))) {
      return { kind: 'deny', reason: 'Select a configured WSL host before using Nexus WSL tools.' }
    }
    return next()
  })
  for (const { handle, host } of entries) {
    ctx.effect(() => ctx.execHosts.register({
      handle, displayName: 'WSL: ' + host.distro,
    }, transport(host)), 'wsl.register.' + handle)
  }
}
