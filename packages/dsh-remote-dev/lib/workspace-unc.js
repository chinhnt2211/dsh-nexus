export function workspaceUnc(distro, path) {
    if (!/^[a-z0-9][a-z0-9._-]*$/i.test(distro) || !path.startsWith('/'))
        throw new Error('Invalid WSL directory');
    const parts = path.split('/').filter(Boolean);
    if (parts.some(part => /[\\:*?"<>|\u0000-\u001f]|[. ]$/.test(part)))
        throw new Error('This directory cannot be opened by Windows');
    return ['\\\\wsl.localhost', distro, ...parts].join('\\');
}
