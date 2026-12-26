# Remote Development

[Tiếng Việt](README.vi.md)

`dsh-remote-dev` is a DeepSeek Harness Desktop bundle. It registers configured WSL distributions as Execution Hosts and adds the `nexus-remote-dev` preset for Bash, file editing and search.

## Compatibility

Tested with DeepSeek Harness Desktop **0.3.0-rc.5** on Windows and Ubuntu **24.04 x86-64** in WSL. The bootstrap uses Linux Electron **44.11.5** to match the Desktop runtime and DSH's V8-based protocol.

## Install from Git in Plugin Manager

In Windows Desktop, open **Plugins → Add plugin** and enter this Git package specification.

```text
git+https://github.com/chinhnt2211/dsh-nexus.git#main&path:packages/dsh-remote-dev
```

Click **Install**, then **Enable now** if Desktop shows that button. In **New Session**, choose **Remote development** (`nexus-remote-dev`), open **Local machine**, select **WSL: Ubuntu-24.04**, then select a Linux directory and click **Open**.

On a default Desktop profile the bundle includes the Execution Host picker. It detects registered distro names starting with `Ubuntu`. The distro must run Ubuntu 24.04 or newer on x86-64 with Python 3. Ubuntu 24.04 is the tested baseline. The first connection prepares the runtime inside the selected distro and requires access to GitHub, npm and the Ubuntu repositories. If the picker times out during the initial download, wait for setup to finish and select the host again. Desktop uses Windows Git credentials if GitHub requires repository authentication.

A profile override created with earlier versions still takes precedence. To replace an installed version, remove it in **Plugins** and reinstall from the Git URL.

## Add a WSL workspace

In the Workspaces header, click the cloud icon beside **Add workspace** to open **Add remote workspace**, select a WSL distro, browse to the project directory, and select **Create workspace**. Nexus saves the Windows share path so DSH can open the file tree, then opens a new **Remote development** Session in the Workspace. This picker supports WSL.

## Browse WSL files in the right sidebar

Add a Desktop Workspace using its Windows WSL share, for example `\\wsl.localhost\Ubuntu-24.04\home\<LinuxUser>\dev\my-project`. Create a Session in that Workspace. Choose **Remote development** and select the same directory on the WSL host if you want Session tools to run in Linux. Open **Workspace files** in the right sidebar and click a file to preview it.

Opening a text file in this setup was verified on Desktop rc.5. Selecting a WSL execution host alone leaves the Desktop Workspace file pane attached to the Windows workspace.

When a new Session starts with the **Remote development** preset in a registered distro’s UNC Workspace, the plugin uses that distro and folder by default. You can choose a different directory in the host picker. If the default is unavailable or you change the preset in an open draft, check the host picker before sending a request. **Workspace files** displays the project tree from the Workspace root.

## Open Bash in the WSL directory

In a new Session with a WSL host selected, click **New terminal** in the right sidebar to launch Bash directly. The dropdown offers **WSL: Ubuntu-24.04 (bash)**, PowerShell and CMD. If you previously chose a Windows shell in this Session, pick the WSL entry to switch back. After changing the Session directory, open a new terminal tab to use it.

Check the distro, working directory and running shell with the following commands.

```bash
echo "$WSL_DISTRO_NAME"
pwd
ps -p "$$" -o comm=
```

## Manual configuration

Use this flow for a custom distro name or runtime. The bundle normally provides the picker, so a new profile needs no manifest edit.

Prepare the runtime once inside Ubuntu WSL using the installed bundle. Set the path to match your Windows account and Desktop profile. Replace the last argument with an existing Linux workspace.

```sh
/usr/bin/python3 "/mnt/c/Users/<WindowsUser>/.dsh/profiles/desktop/node_modules/dsh-remote-dev/bootstrap.py" "$HOME/dev/my-project"
```

The script downloads the pinned runtime and daemon and prints the host configuration. This step needs network access on the first run and requires no WSL checkout or pnpm installation.

Fully quit Desktop. In the target profile directory (normally `%USERPROFILE%\.dsh\profiles\desktop`), add this entry to `cordis.patch.yml`, or update the existing `nexus-wsl` entry. Replace the entire placeholder JSON object with the one-line JSON printed by bootstrap.

```yaml
- id: nexus-wsl
  config: {"hosts":[]}
```

Keep the other profile entries. Reopen Desktop, start a **New Session**, select **Remote development** (`nexus-remote-dev`), and use **Local machine → WSL: Ubuntu-24.04** to choose your Linux workspace.

## Install from a local directory in Plugin Manager

Use this flow to add the WSL bundle to your existing Desktop profile. The first run needs Node.js, pnpm, Python 3.12, WSL interop, and access to GitHub and the Ubuntu package repositories.

1. In Ubuntu WSL, clone the repo and enter the package directory. Replace `<WindowsUser>` with your Windows account folder name and use an existing absolute Linux workspace path.

   ```sh
   git clone git@github.com:chinhnt2211/dsh-nexus.git
   cd dsh-nexus/packages/dsh-remote-dev
   pnpm install --frozen-lockfile --ignore-scripts
   /usr/bin/python3 desktop.py "$HOME/dev/my-project" \
     --export-bundle "/mnt/c/Users/<WindowsUser>/DSH-Nexus/remote-dev"
   ```

   The command builds the plugin, prepares the WSL runtime and prints the Windows path to a configured standalone bundle. It does not launch Desktop or edit its profile. Keep the exported directory in place because Plugin Manager links it. Export again to a new directory when updating the build or switching the configured workspace.

2. Enable the built-in Execution Host picker once in your target profile. Fully quit Desktop, back up its profile `package.json`, then add `"@deepseek-ai/dsh-client-ui-exec-host"` once to the existing `dsh.profile.bundles` array. Keep all existing entries. The default profile file is `%USERPROFILE%\.dsh\profiles\desktop\package.json`. Use the corresponding profile path if you changed `DSH_HOME`. Reopen Desktop.
3. In Desktop, open **Plugins → Add plugin**, paste the Windows directory printed in step 1 and select **Install**. The installed list shows **Remote Development**. Fully quit and reopen Desktop after installation so the execution host roster reloads.
4. In **New Session**, select **Remote development** (`nexus-remote-dev`), open **Local machine**, select **WSL: Ubuntu-24.04**, and choose the Linux workspace. Select your model to start working.

To update, export to a new directory, uninstall the previous bundle from **Plugins**, and install from the new path. To remove WSL integration, uninstall **Remote Development**. The Linux runtime and workspace remain on disk.

## Alternative setup with a separate profile

Clone the project and run the following from this package directory inside Ubuntu WSL. Use an existing absolute project path.

```sh
pnpm install --frozen-lockfile --ignore-scripts
/usr/bin/python3 desktop.py "$HOME/dev/dsh-plugin"
```

The launcher builds the bundle, prepares the Linux runtime and opens Desktop with a separate profile under `%LOCALAPPDATA%\DSH-Nexus\<distro>`. The first run needs GitHub and the Ubuntu package repositories. It does not use sudo. Use `--prepare-only` to prepare the profile without launching Desktop. Use `--profile` with a fresh Windows-mounted directory to try a different configuration or build.

In **New Session**, choose **Remote development** (`nexus-remote-dev`), open **Local machine**, then choose **WSL: Ubuntu-24.04** and the Linux directory. Desktop associates the chosen host and path with the Session.

## Bundle configuration

The manifest declares `dsh.bundle.patch`. The patch installs a Host plugin and the `nexus-remote-dev` preset. The host list starts empty. The separate profile enables DSH's bundled `@deepseek-ai/dsh-client-ui-exec-host` for the picker.

For manual configuration, run `/usr/bin/python3 bootstrap.py /absolute/workspace` in WSL. Copy its JSON into the `config` field of the `nexus-wsl` plugin row in the test profile's patch. Each entry specifies a distro, initial directory, runtime, daemon, ripgrep, PATH and whether the runtime is Electron. Keep the runtime and its files outside Agent-writable directories.

From PowerShell with Windows Node.js 24.2 or later, run these commands from the built package directory.

```powershell
node lib/discover.js
node lib/check.js config.json
```

The first command lists supported installed distro names. The second uses trusted bootstrap JSON to check launch prerequisites and print runtime versions. Supply a distro as the final argument when the JSON describes multiple hosts. Desktop verifies the daemon handshake during connection.

## Scope and verification

The bundle routes Session tools. Selecting a WSL execution host changes where Session tools run. Files and diffs follow the Desktop workspace. Use trusted workspaces. The preset's routing guard rejects tool calls without a configured host. DSH rc.5 does not forward sandbox policy to remote search. Local directory and Git HTTPS installation were verified in separate Windows Desktop profiles. After applying the profile override and restarting Desktop, the Git-installed bundle listed the WSL host. Registry installation has not been verified.

```sh
pnpm test
/usr/bin/python3 -m unittest discover -s tests
```

Set `NEXUS_TEST_ELECTRON_ZIP` to a local Electron 44.11.5 Linux x64 archive to include the full bootstrap integration test in WSL. That test downloads Ubuntu packages into a temporary directory.
