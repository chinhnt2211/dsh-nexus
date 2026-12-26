import { Service } from '@deepseek-ai/cordis';
import { workspaceHostsDescriptor, workspaceRemote, workspaceService } from './workspace-remote.js';
export function registerWorkspaceHost(ctx, handles) {
    ctx.inject?.(['typert', 'execHosts'], scope => {
        new WorkspaceHost(scope, handles);
        scope.get('typert').register({
            package: workspaceRemote.package, face: 'host', schemas: [],
            model: { services: [], events: [], objects: [] },
            invocations: [workspaceHostsDescriptor],
        });
    });
}
class WorkspaceHost extends Service {
    constructor(ctx, handles) {
        super(ctx, workspaceService);
        this.handles = handles;
        this.typertRemote = Object.freeze({ service: this, serviceKey: workspaceService, namespace: workspaceService });
    }
    hosts() {
        return this.ctx.get('execHosts').list().filter(host => this.handles.has(host.handle))
            .map(({ handle, displayName }) => ({ handle, displayName }));
    }
}
