import { readFileSync } from 'node:fs';
import { parseHosts } from './config.js';
import { checkRuntime } from './transport.js';
if (import.meta.main) {
    try {
        const [, , file, distro, extra] = process.argv;
        if (!file || extra !== undefined)
            throw new Error('Usage: node lib/check.js <trusted-bootstrap.json> [distro]');
        const config = JSON.parse(readFileSync(file, 'utf8'));
        const hosts = parseHosts(config);
        const selected = distro === undefined
            ? hosts.length === 1 ? hosts[0] : undefined
            : hosts.find(({ host }) => host.distro.toLowerCase() === distro.toLowerCase());
        if (!selected)
            throw new Error('Specify one configured WSL distro.');
        const { host } = selected;
        console.log(JSON.stringify({ distro: host.distro, workspace: host.cwd, versions: checkRuntime(host) }, null, 2));
    }
    catch (error) {
        console.error(error instanceof Error ? error.message : String(error));
        process.exitCode = 1;
    }
}
