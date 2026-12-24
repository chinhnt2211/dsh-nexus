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

## Clean up old Sessions

For a shorter sidebar list, right-click a Session and select **Archive session**. To restore it, use **View options → Archived only**, then select **Unarchive session**. Archiving retains the log. DSH Desktop rc.5 has no built-in permanent deletion or automatic retention policy.

For the default JSONL backend, you can move selected logs out of active storage as offline maintenance:

1. Use **Copy Session ID** on each Session you want to remove from active storage. Fully quit Desktop and any other DSH instance using the same data directory.
2. Back up the DSH data directory. The default log root is `%USERPROFILE%\.dsh\sessions`; with a custom `DSH_HOME`, check its `sessions` directory or your persistence configuration.
3. Under the project folder in that root, locate the session-owned directory that matches the copied ID. Move that whole directory, including all log generations, to a backup outside the active log root. Leave it in place if you cannot confirm the match.
4. Reopen Desktop and verify that the remaining history opens correctly. To undo the move, quit Desktop and restore the directory to its original path.

Moving logs to another folder on the same drive does not free disk space. This procedure targets JSONL logs only. Workspace references and separately stored media can remain. For SQLite or another custom backend, use its own maintenance procedure. See the [DSH JSONL storage layout](https://github.com/deepseek-ai/deepseek-harness/blob/42235f1263a2e7bd2e07617d27f498dcbb77a261/packages/session/session-persistence-jsonl/README.md#on-disk-layout).

## Browse WSL files in the right sidebar

Add a Desktop Workspace using its Windows WSL share, for example `\\wsl.localhost\Ubuntu-24.04\home\<LinuxUser>\dev\my-project`. Create a Session in that Workspace. Choose **Remote development** and select the same directory on the WSL host if you want Session tools to run in Linux. Open **Workspace files** in the right sidebar and click a file to preview it.

Opening a text file in this setup was verified on Desktop rc.5. Selecting a WSL execution host alone leaves the Desktop Workspace file pane attached to the Windows workspace.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Plugin Manager cannot fetch the repository | Confirm that Desktop can reach GitHub. For a private repository, Windows Git must have access using its own credentials. |
| No WSL host appears | Check that the bundle is enabled and that `wsl --list --quiet` in PowerShell lists a distro whose name starts with `Ubuntu`. For a custom name, use the [manual configuration guide](packages/dsh-remote-dev/README.md#manual-configuration). |
| The directory picker cannot connect | Check the distro version, Python 3, and network access from WSL. If the first setup is still downloading, retry the host after it finishes. |
| The Session runs tools on Windows | Check the execution host shown in the Session and select **Remote development** (`nexus-remote-dev`) with a WSL host. |

## Scope

Remote Development routes supported Session tools. Selecting a WSL execution host changes where Session tools run. The right-hand file pane, terminal, and diff still use the Desktop workspace. Use trusted workspaces. DSH rc.5 does not forward sandbox policy to remote search. The Git installation flow and WSL directory selection were verified in a separate Windows Desktop test profile.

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
