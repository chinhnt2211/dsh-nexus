import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { win32 } from 'node:path'
import type { ExecHostTransport } from '@deepseek-ai/dsh-exec-host'

export type WslHost = {
  distro: string
  cwd: string
  runtime: string
  daemon: string
  ripgrep: string
  path: string
  electron: boolean
}

export function isDistroName(name: unknown): name is string {
  return typeof name === 'string' && /^[a-z0-9][a-z0-9._-]*$/i.test(name)
}

export function wslExecutable() {
  const root = process.env['SystemRoot']
  if (process.platform !== 'win32' || !root || !/^[a-z]:\\/i.test(root)) {
    throw new Error('WSL requires a Windows host with an absolute SystemRoot')
  }
  return win32.join(root, 'System32', 'wsl.exe')
}

const launch = `
mode=$1
shift
cd -- "$1" || exit 70
shift
[ -x "$1" ] || exit 71
[ -f "$2" ] && [ -r "$2" ] || exit 72
"$3" --version >/dev/null || exit 73
bwrap --version >/dev/null || exit 74
runtime=$1 daemon=$2 rg=$3
if [ "$mode" = check ]; then
  "$runtime" -p 'JSON.stringify(process.versions)' || exit 75
  exit 0
fi
exec "$runtime" "$daemon" serve --stdio --ripgrep "$rg"
`

const launchHints = new Map([
  [70, 'Cannot enter the configured workspace. Check that it exists and is accessible.'],
  [71, 'Runtime is missing or not executable. Check the path or rerun bootstrap.'],
  [72, 'Daemon is missing or unreadable. Check the path or rerun bootstrap.'],
  [73, 'ripgrep could not run. Check the configured binary.'],
  [74, 'bubblewrap could not run. Check the configured PATH.'],
  [75, 'Runtime could not start. Check its shared libraries and rerun bootstrap.'],
])

function launchFailure(host: WslHost, code: number | null, fallback: string) {
  return new Error(`WSL ${host.distro}: ${launchHints.get(code ?? -1) ?? fallback}`)
}

function launchArgs(host: WslHost, mode: 'serve' | 'check') {
  return [
    '--distribution', host.distro, '--cd', '/', '--exec',
    '/usr/bin/env', '-u', 'ELECTRON_RUN_AS_NODE', `PATH=${host.path}`,
    ...(host.electron ? ['ELECTRON_RUN_AS_NODE=1'] : []),
    '/bin/sh', '-c', launch, 'nexus-wsl', mode, host.cwd, host.runtime, host.daemon, host.ripgrep,
  ]
}

export function checkRuntime(host: WslHost) {
  const executable = wslExecutable()
  let output: string
  try {
    output = execFileSync(executable, launchArgs(host, 'check'), {
      encoding: 'utf8', windowsHide: true, timeout: 20000,
      maxBuffer: 65536, stdio: ['ignore', 'pipe', 'pipe'],
    })
  } catch (error) {
    const result = error as { status?: number | null, code?: string }
    throw launchFailure(host, result.status ?? null,
      result.code === 'ETIMEDOUT' ? 'Runtime check timed out.' : 'Runtime check failed. Verify the distro starts in WSL.')
  }
  return JSON.parse(output) as Record<string, string>
}

export function transport(host: WslHost): ExecHostTransport {
  return {
    async open({ signal, killGraceMs }) {
      signal.throwIfAborted()
      const child = spawn(wslExecutable(), launchArgs(host, 'serve'),
        { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] })

      let timer: NodeJS.Timeout | undefined
      let failure: Error | undefined
      function close() {
        if (timer || child.exitCode !== null || child.signalCode !== null) return
        child.stdin.end()
        timer = setTimeout(() => child.kill(), Math.min(killGraceMs + 2000, 2_147_483_647))
        timer.unref()
      }
      function fail(error: Error) {
        failure ??= error
        close()
      }
      child.on('error', fail)
      child.stdin.on('error', fail)
      child.stdout.on('error', fail)
      const ended = new Promise<Error>(resolve => {
        child.once('close', (code, reason) => {
          clearTimeout(timer)
          resolve(failure ?? launchFailure(host, code, `daemon exited (${reason ?? code})`))
        })
      })
      try {
        await once(child, 'spawn', { signal })
        signal.throwIfAborted()
      } catch (error) {
        close()
        throw error
      }
      return {
        input: child.stdout,
        output: child.stdin,
        security: { kind: 'authenticated-transport' },
        ended,
        close,
      }
    },
  }
}
