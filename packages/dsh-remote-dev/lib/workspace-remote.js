export const workspaceService = 'nexusRemoteWorkspace';
export const workspaceHostsDescriptor = {
    id: 'dsh-nexus#nexusRemoteWorkspace/hosts',
    service: workspaceService,
    namespace: workspaceService,
    method: 'hosts',
    invocation: { kind: 'direct' },
    parameters: [],
    result: {
        mode: 'strict',
        typeSymbol: 'dsh-nexus#WslWorkspaceHosts',
        create: () => ({
            parse(value) {
                if (!Array.isArray(value) || !value.every(host => host && typeof host.handle === 'string'
                    && typeof host.displayName === 'string'))
                    throw new Error('Invalid WSL hosts');
                return value;
            },
        }),
    },
};
export const workspaceRemote = { package: 'dsh-nexus/remote-workspace', descriptors: [workspaceHostsDescriptor] };
