import { execFile, execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { parseHosts } from './config.js';
import { discover } from './discover.js';
import { transport, wslExecutable } from './transport.js';
export function installedUbuntu() {
    if (process.platform !== 'win32')
        return [];
    try {
        const output = execFileSync(wslExecutable(), ['--list', '--quiet'], {
            windowsHide: true, timeout: 5000, maxBuffer: 64 * 1024, stdio: ['ignore', 'pipe', 'ignore'],
        });
        return discover(output).filter(name => /^ubuntu(?:-24\.04)?$/i.test(name));
    }
    catch {
        return [];
    }
}
function provision(distro, signal) {
    const script = readFileSync(new URL('../bootstrap.py', import.meta.url));
    return new Promise((resolve, reject) => {
        const child = execFile(wslExecutable(), [
            '--distribution', distro, '--cd', '~', '--exec',
            '/usr/bin/env', `WSL_DISTRO_NAME=${distro}`, '/usr/bin/python3', '-', '/tmp',
        ], {
            windowsHide: true, signal, timeout: 300_000, maxBuffer: 64 * 1024,
        }, (error, output) => {
            if (error) {
                reject(new Error(`WSL ${distro}: setup failed. Check Ubuntu 24.04 x86-64 and network access.`));
                return;
            }
            try {
                const [entry] = parseHosts(JSON.parse(output));
                if (entry?.host.distro.toLowerCase() !== distro.toLowerCase())
                    throw new Error();
                resolve(entry.host);
            }
            catch {
                reject(new Error(`WSL ${distro}: setup returned an invalid host configuration.`));
            }
        });
        child.stdin?.on('error', () => { });
        child.stdin?.end(script);
    });
}
export function automaticTransport(distro, lifetime) {
    let ready;
    return {
        async open(options) {
            options.signal.throwIfAborted();
            lifetime.throwIfAborted();
            const signal = AbortSignal.any([options.signal, lifetime]);
            const provisioning = ready ??= provision(distro, lifetime).catch(error => {
                ready = undefined;
                throw error;
            });
            const host = await new Promise((resolve, reject) => {
                const abort = () => reject(signal.reason);
                signal.addEventListener('abort', abort, { once: true });
                if (signal.aborted)
                    abort();
                provisioning.then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
            });
            return transport(host).open(options);
        },
    };
}
