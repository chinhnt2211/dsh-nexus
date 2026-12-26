import { AsyncLocalStorage } from 'node:async_hooks';
import { win32 } from 'node:path';
export function registerTerminal(ctx, distros) {
    if (process.platform !== 'win32' || !distros.size)
        return;
    ctx.inject(['terminalController', 'toolExecHosts'], scope => {
        const controller = scope.get('terminalController');
        const hosts = scope.get('toolExecHosts');
        const executable = win32.join(process.env.SystemRoot, 'System32', 'wsl.exe');
        scope.effect(() => adaptTerminal(controller, session => hosts.selectionOf(session), distros, executable));
    });
}
// rc.5 has a shell list but no per-Session profile registry. Limit the adapter
// to user terminals and keep DSH responsible for spawning and retaining PTYs.
export function adaptTerminal(controller, selectionOf, distros, executable) {
    const { shells, userLaunch, agentShell } = controller;
    if (![shells, userLaunch, agentShell].every(fn => typeof fn === 'function'))
        return;
    const native = new AsyncLocalStorage();
    function target(agent) {
        const selection = selectionOf(agent.session);
        const distro = selection && distros.get(selection.host);
        if (!distro)
            return;
        const prefix = 'nexus-wsl:' + agent.id + ':' + selection.host + ':';
        return { prefix, distro, cwd: selection.cwd, name: 'WSL: ' + distro + ' (bash)' };
    }
    const overrides = {
        async shells(agent, signal) {
            const choices = await shells.call(this, agent, signal);
            const remote = !native.getStore() && target(agent);
            if (!remote)
                return choices;
            return [
                { name: remote.name, path: remote.prefix + 'bash', args: [] },
                ...choices.map(shell => ({ ...shell, path: remote.prefix + shell.path })),
            ];
        },
        agentShell(...args) {
            return native.run(true, () => agentShell.apply(this, args));
        },
        async userLaunch(agent, request, signal) {
            const remote = target(agent);
            const path = request.shellPath;
            if (path?.startsWith('nexus-wsl:') && !path.startsWith(remote?.prefix ?? 'invalid')) {
                throw new Error('The execution host changed. Open a new terminal.');
            }
            const local = () => userLaunch.call(this, agent, request, signal);
            if (!remote || (path && !path.startsWith(remote.prefix)))
                return native.run(true, local);
            const choice = path?.slice(remote.prefix.length) ?? 'bash';
            const original = { ...request, shellPath: choice === 'bash' ? undefined : choice };
            const launch = await native.run(true, () => userLaunch.call(this, agent, original, signal));
            if (choice !== 'bash')
                return launch;
            if (!remote.cwd.startsWith('/') || /[\r\n\0]/.test(remote.cwd))
                throw new Error('Invalid WSL directory');
            const args = ['--distribution', remote.distro, '--cd', remote.cwd, '--exec', '/bin/bash', '-i'];
            const shell = { name: remote.name, path: executable, args };
            return { ...launch, argv: [executable, ...args], info: { ...launch.info, shell, title: shell.name } };
        },
    };
    Object.assign(controller, overrides);
    return () => {
        for (const [key, fn] of Object.entries(overrides)) {
            if (controller[key] === fn)
                controller[key] = { shells, userLaunch, agentShell }[key];
        }
    };
}
