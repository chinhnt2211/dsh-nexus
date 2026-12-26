# DSH Nexus

[English](README.md) · [Tiếng Việt](README.vi.md)

DSH Nexus is an installable bundle for DeepSeek Harness Desktop. It gives you one Plugin Manager entry for the Nexus plugins. The current preview includes **Remote Development**, which runs Session tools in Ubuntu WSL from Windows Desktop.

## Included plugins

| Plugin | What it does |
| --- | --- |
| Remote Development (`dsh-remote-dev`) | Runs Bash, file reading, writing, editing, and search in the WSL workspace selected for a Session. Also available as a standalone plugin. [English guide](packages/dsh-remote-dev/README.md) · [Vietnamese guide](packages/dsh-remote-dev/README.vi.md) |

## Requirements

- DeepSeek Harness Desktop **0.3.0-rc.5** on Windows.
- **Ubuntu 24.04 or newer on x86-64** in WSL, with Python 3. Automatic discovery recognizes names starting with `Ubuntu`. Ubuntu 24.04 is the tested baseline.
- Access to GitHub for plugin installation. The first WSL connection also needs access to GitHub, npm, and Ubuntu package repositories to prepare the Linux runtime.

The default Desktop profile can set up WSL through the UI. You do not need to clone the repository in WSL, install pnpm in WSL, or edit the profile for this flow.

## Install

1. If **Remote Development** is already installed as a standalone bundle, uninstall it first to avoid duplicate presets and host registrations.
2. In Desktop, open **Plugins → Add plugin** and paste the Git URL below.
3. Click **Install**, then **Enable now** if the button appears.

```text
git+https://github.com/chinhnt2211/dsh-nexus.git#main
```

**DSH Nexus** appears in the installed plugins list. This URL installs the whole bundle. Use the standalone plugin guide if you only want Remote Development.

## Start a WSL session

1. Open **New Session** and select **Remote development** (`nexus-remote-dev`).
2. Open **Local machine**, select **WSL: Ubuntu-24.04**, and choose a Linux workspace directory.
3. Click **Open**, then select your model and start the Session.

The first host selection prepares the runtime under `~/.local/share/dsh-nexus` in the distro. If the directory picker times out while setup is running, wait for the download and select the host again.

## Update or uninstall

- **Update.** The URL above follows `main`. To fetch a newer revision, uninstall **DSH Nexus** in **Plugins** and reinstall from the same URL. One reinstall updates all plugins included in the bundle.
- **Uninstall.** Remove **DSH Nexus** in **Plugins**. Your Linux workspace and downloaded runtime remain on disk.
- **Custom profiles.** Back up any overrides you added. The preset ID is `nexus-remote-dev`. The `nexus-wsl` entry in `cordis.patch.yml` configures the WSL host provider and still takes precedence over automatic discovery.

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

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Plugin Manager cannot fetch the repository | Confirm that Desktop can reach GitHub. For a private repository, Windows Git must have access using its own credentials. |
| No WSL host appears | Check that the bundle is enabled and that `wsl --list --quiet` in PowerShell lists a distro whose name starts with `Ubuntu`. For a custom name, use the [manual configuration guide](packages/dsh-remote-dev/README.md#manual-configuration). |
| The directory picker cannot connect | Check the distro version, Python 3, and network access from WSL. If the first setup is still downloading, retry the host after it finishes. |
| The Session runs tools on Windows | Check the execution host shown in the Session and select **Remote development** (`nexus-remote-dev`) with a WSL host. |

## Scope

Remote Development routes supported Session tools. Selecting a WSL execution host changes where Session tools run. Files and diffs follow the Desktop workspace. Use trusted workspaces. DSH rc.5 does not forward sandbox policy to remote search. The Git installation flow and WSL directory selection were verified in a separate Windows Desktop test profile.

## Develop and contribute

The root `package.json` defines the installable bundle. Each component lives under `packages/`. The root Cordis patch is generated from the component patch so both installation paths use the same configuration.

For changes to Remote Development, run these commands from the repository root.

```sh
pnpm --dir packages/dsh-remote-dev install --frozen-lockfile --ignore-scripts
pnpm --dir packages/dsh-remote-dev run build
npm run sync:bundle
npm run check:bundle
npm pack --dry-run
```

See the [plugin guide](packages/dsh-remote-dev/README.md#scope-and-verification) for the test commands. To include another plugin, add its runtime exports and package files to the root manifest, then add its patch to the bundle generator. Rebuild the component, commit the generated files, and bump the Nexus version before release.

When reporting a problem or proposing a change, include the Desktop version, the plugin version or Git revision, the WSL distro if relevant, and steps to reproduce. [Open a GitHub issue](https://github.com/chinhnt2211/dsh-nexus/issues).
