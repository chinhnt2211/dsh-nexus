import { execFileSync } from 'node:child_process';
import { isDistroName, wslExecutable } from './transport.js';
export function discover(output, requested) {
    const encoding = output.includes(0) ? 'utf16le' : 'utf8';
    const installed = output.toString(encoding).replace(/^\uFEFF/, '').split(/[\r\n]+/).filter(isDistroName);
    if (requested === undefined)
        return installed;
    const distro = installed.find(name => name.toLowerCase() === requested.toLowerCase());
    if (!distro)
        throw new Error('WSL distro not installed or unsupported');
    return {
        hosts: [{
                distro,
                cwd: '/tmp/nexus-work',
                runtime: '/opt/nexus/electron/electron',
                electron: true,
                daemon: '/opt/nexus/desktop-daemon.mjs',
                ripgrep: '/usr/bin/rg',
                path: '/usr/local/bin:/usr/bin:/bin',
            }],
    };
}
if (import.meta.main) {
    try {
        if (process.argv.length > 3)
            throw new Error('Usage: node lib/discover.js [distro]');
        const output = execFileSync(wslExecutable(), ['--list', '--quiet'], {
            windowsHide: true, timeout: 10000, stdio: ['ignore', 'pipe', 'pipe'],
        });
        console.log(JSON.stringify(discover(output, process.argv[2]), null, 2));
    }
    catch (error) {
        console.error(error instanceof Error ? error.message : String(error));
        process.exitCode = 1;
    }
}
