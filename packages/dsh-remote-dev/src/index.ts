import type {} from '@deepseek-ai/dsh-agent-preset-registry'
import type {} from '@deepseek-ai/dsh-tools'
import type { Context } from '@deepseek-ai/cordis'
import { transport, type WslHost } from './transport.js'

import { automaticTransport, installedUbuntu } from './auto-wsl.js'
import { parseHosts } from './config.js'
import { registerWorkspaceHost } from './workspace-host.js'
import { registerTerminal } from './terminal.js'

type Target = { host: string; cwd: string }

function workspaceTarget(path: string | undefined, hosts: ReadonlySet<string>): Target | undefined {
  const match = path?.replaceAll('/', '\\').match(
    /^\\\\(?:wsl[.]localhost|wsl[$])\\([^\\]+)(?:\\(.*))?$/i,
  )
  if (!match) return undefined
  const host = 'wsl-' + match[1]!.toLowerCase()
  if (!hosts.has(host)) return undefined
  return { host, cwd: '/' + (match[2] ?? '').replaceAll('\\', '/') }
}

export const name = 'remote-dev'
export const inject = ['execHosts', 'agentPresets', 'tools']

export function apply(ctx: Context, config: { hosts: WslHost[], autoWsl?: boolean }) {
  const hosts = parseHosts(config)
  const seen = new Set(hosts.map(({ id }) => id))
  const entries = hosts.map(({ id, host }) => ({ handle: ctx.execHosts.handle(id), host }))
  const automatic = config.autoWsl === true ? installedUbuntu().flatMap(distro => {
    const id = 'wsl-' + distro.toLowerCase()
    if (seen.has(id)) return []
    seen.add(id)
    return [{ handle: ctx.execHosts.handle(id), distro }]
  }) : []
  registerWorkspaceHost(ctx, seen)
  registerTerminal(ctx, new Map([
    ...hosts.map(({ id, host }) => [id, host.distro] as const),
    ...automatic.map(({ handle, distro }) => [handle, distro] as const),
  ]))
  ctx.on('agent/created', async ({ agent, source }) => {
    if (source !== 'startup' || ctx.agentPresets.composedPreset(agent.ctx) !== 'nexus-remote-dev') return
    const target = workspaceTarget(agent.session.header.cwd, seen)
    if (!target) return
    const service = ctx.get('toolExecHosts') as {
      selectionOf(session: typeof agent.session): Target | undefined
      set(session: typeof agent.session, target: Target): Promise<Target | undefined>
    } | undefined
    if (!service || service.selectionOf(agent.session)) return
    try {
      await service.set(agent.session, target)
    } catch {
      // An unavailable workspace host must not prevent opening the picker to select another one.
    }
  })
  ctx.on('tools/pre-execute', async (exec, next) => {
    if (exec.agent && ctx.agentPresets.composedPreset(exec.agent.ctx) === 'nexus-remote-dev'
        && (!exec.host || !seen.has(exec.host.id))) {
      return { kind: 'deny', reason: 'Select a configured WSL host before using Nexus WSL tools.' }
    }
    return next()
  })
  for (const { handle, distro } of automatic) {
    ctx.effect(() => {
      const lifetime = new AbortController()
      const unregister = ctx.execHosts.register({
        handle, displayName: 'WSL: ' + distro,
      }, automaticTransport(distro, lifetime.signal))
      return () => {
        lifetime.abort()
        unregister()
      }
    }, 'wsl.register.' + handle)
  }
  for (const { handle, host } of entries) {
    ctx.effect(() => ctx.execHosts.register({
      handle, displayName: 'WSL: ' + host.distro,
    }, transport(host)), 'wsl.register.' + handle)
  }
}
