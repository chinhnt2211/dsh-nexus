# WSL remote development

`dsh-remote-dev` is a host-only DeepSeek Harness bundle. It registers configured WSL distributions as Execution Hosts and adds the `nexus-wsl` preset for Bash, file editing and search.

## Compatibility

Tested with DeepSeek Harness Desktop **0.3.0-rc.5** on Windows and Ubuntu **24.04 x86-64** in WSL. The bootstrap uses Linux Electron **44.11.5** to match the Desktop runtime and DSH's V8-based protocol.

## Open a Nexus profile

Clone the project and run the following from this package directory inside Ubuntu WSL. Use an existing absolute project path.

```sh
pnpm install --frozen-lockfile --ignore-scripts
/usr/bin/python3 desktop.py "$HOME/dev/dsh-plugin"
```

The launcher builds the bundle, prepares the Linux runtime and opens Desktop with a separate profile under `%LOCALAPPDATA%\DSH-Nexus\<distro>`. The first run needs GitHub and the Ubuntu package repositories. It does not use sudo. Use `--prepare-only` to prepare the profile without launching Desktop. Use `--profile` with a fresh Windows-mounted directory to try a different configuration or build.

In **New Session**, choose `nexus-wsl`, open **Local machine**, then choose **WSL: Ubuntu-24.04** and the Linux directory. Desktop associates the chosen host and path with the Session.

## Bundle configuration

The manifest declares `dsh.bundle.patch`. The patch installs a Host plugin and the `nexus-wsl` preset. The host list starts empty. The separate profile enables DSH's bundled `@deepseek-ai/dsh-client-ui-exec-host` for the picker.

For manual configuration, run `/usr/bin/python3 bootstrap.py /absolute/workspace` in WSL. Copy its JSON into the `config` field of the `nexus-wsl` plugin row in the test profile's patch. Each entry specifies a distro, initial directory, runtime, daemon, ripgrep, PATH and whether the runtime is Electron. Keep the runtime and its files outside Agent-writable directories.

From PowerShell with Windows Node.js 24.2 or later, run these commands from the built package directory.

```powershell
node lib/discover.js
node lib/check.js config.json
```

The first command lists supported installed distro names. The second uses trusted bootstrap JSON to check launch prerequisites and print runtime versions. Supply a distro as the final argument when the JSON describes multiple hosts. Desktop verifies the daemon handshake during connection.

## Scope and verification

The bundle routes Session tools. Desktop terminal, file tree and diff remain local. Use trusted workspaces. The preset's routing guard rejects tool calls without a configured host. DSH rc.5 does not forward sandbox policy to remote search. Plugin Manager installation and live model requests have not been verified.

```sh
pnpm test
/usr/bin/python3 -m unittest discover -s tests
```

Set `NEXUS_TEST_ELECTRON_ZIP` to a local Electron 44.11.5 Linux x64 archive to include the full bootstrap integration test in WSL. That test downloads Ubuntu packages into a temporary directory.
