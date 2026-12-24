import { isDistroName } from './transport.js';
function absolute(value) {
    return typeof value === 'string' && value.startsWith('/') && !/[\0\r\n]/.test(value);
}
export function parseHosts(config) {
    if (typeof config !== 'object' || config === null || !('hosts' in config) || !Array.isArray(config.hosts))
        throw new Error('Expected hosts array');
    const seen = new Set();
    return config.hosts.map(host => {
        if (!isDistroName(host?.distro)) {
            throw new Error('Invalid WSL distro name');
        }
        const id = 'wsl-' + host.distro.toLowerCase();
        if (seen.has(id))
            throw new Error('Duplicate WSL distro ' + host.distro);
        seen.add(id);
        if (![host.cwd, host.runtime, host.daemon, host.ripgrep].every(absolute)
            || typeof host.path !== 'string' || !host.path.split(':').every(absolute)
            || typeof host.electron !== 'boolean') {
            throw new Error('Expected absolute Linux paths and boolean electron for ' + id);
        }
        const { distro, cwd, runtime, daemon, ripgrep, path, electron } = host;
        return { id, host: { distro, cwd, runtime, daemon, ripgrep, path, electron } };
    });
}
