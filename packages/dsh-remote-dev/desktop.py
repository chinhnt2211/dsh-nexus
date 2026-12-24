"""Prepare a DeepSeek Harness rc.5 bundle or isolated Desktop from WSL."""

import argparse
import base64
import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile

HERE = Path(__file__).resolve().parent
BUNDLES = ["@deepseek-ai/dsh-base", "@deepseek-ai/dsh-web-app",
           "@deepseek-ai/dsh-desktop-host", "@deepseek-ai/dsh-client-ui-exec-host",
           "dsh-remote-dev"]


def powershell(command):
    return subprocess.check_output([
        "powershell.exe", "-NoProfile", "-NonInteractive", "-Command",
        "$ErrorActionPreference='Stop'; [Console]::OutputEncoding=[Text.Encoding]::UTF8; " + command,
    ], encoding="utf-8", timeout=30).strip()


def bundle_files(config):
    patch = (HERE / "cordis.patch.yml").read_text()
    if patch.count("hosts: []") != 1:
        raise ValueError("Expected the original empty hosts list in cordis.patch.yml")
    patch = patch.replace("hosts: []", "hosts: " + json.dumps(config["hosts"]))
    files = {Path("cordis.patch.yml"): patch.encode("utf-8")}
    resources = [HERE / name for name in ("package.json", "README.md", "icon.svg")]
    resources += list((HERE / "locale").glob("*.json"))
    resources += list((HERE / "lib").rglob("*.js"))
    files.update((source.relative_to(HERE), source.read_bytes()) for source in resources)
    return files


def profile_files(config):
    bundle = bundle_files(config)
    profile = {"name": "dsh-profile-desktop", "private": True,
               "dependencies": {"dsh-remote-dev": json.loads(bundle[Path("package.json")])["version"]},
               "dsh": {"profile": {"bundles": BUNDLES}}}
    desktop = Path("home/profiles/desktop")
    plugin = desktop / "node_modules/dsh-remote-dev"
    files = {
        Path(".nexus-profile"): b"dsh-remote-dev-v1",
        desktop / "package.json": json.dumps(profile).encode(),
    }
    files.update((plugin / name, data) for name, data in bundle.items())
    return files


def prepare(directory, files, retry_option="--profile"):
    if directory.exists():
        for name, data in files.items():
            path = directory / name
            if not path.is_file() or path.read_bytes() != data:
                raise ValueError(f"Unmanaged or different directory. Choose a new {retry_option} directory.")
        return
    directory.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=directory.parent) as tmp:
        stage = Path(tmp) / "profile"
        for name, data in files.items():
            path = stage / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
        stage.rename(directory)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("workspace")
    parser.add_argument("--root")
    parser.add_argument("--profile", type=Path)
    parser.add_argument("--prepare-only", action="store_true")
    parser.add_argument("--export-bundle", type=Path, metavar="WINDOWS_MOUNT_DIR")
    args = parser.parse_args()
    if args.export_bundle is not None and (args.profile is not None or args.prepare_only):
        parser.error("--export-bundle cannot be combined with --profile or --prepare-only")
    subprocess.run(["node", "node_modules/typescript/bin/tsc", "-p", "tsconfig.json"], cwd=HERE, check=True, stdout=sys.stderr)
    bootstrap = [sys.executable, HERE / "bootstrap.py", args.workspace]
    if args.root:
        bootstrap.extend(["--root", args.root])
    config = json.loads(subprocess.check_output(bootstrap))
    distro = config["hosts"][0]["distro"]
    directory = args.export_bundle or args.profile
    if directory is None:
        local = powershell("$env:LOCALAPPDATA")
        mount = subprocess.check_output(["wslpath", "-u", local], text=True).strip()
        directory = Path(mount) / "DSH-Nexus" / distro
    directory = directory.resolve()
    windows = subprocess.check_output(["wslpath", "-w", directory], text=True).strip()
    if not re.fullmatch(r'[A-Za-z]:\\[^"\r\n]+', windows):
        parser.error("Expected a Windows drive path mounted in WSL")
    if args.export_bundle is not None:
        files = bundle_files(config)
        for name in ("bootstrap.py", "README.vi.md"):
            files[Path(name)] = (HERE / name).read_bytes()
        prepare(directory, files, "--export-bundle")
        print(windows)
        return
    prepare(directory, profile_files(config))
    print(f"WSL: {distro}  {directory}", flush=True)
    if not args.prepare_only:
        root = base64.b64encode(windows.encode()).decode()
        pid = powershell(f"$dir=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('{root}')); " + r"""
$env:DSH_HOME = Join-Path $dir 'home'
$env:DSH_DESKTOP_USER_DATA_DIR = Join-Path $dir 'ui'
$exe = Join-Path $env:LOCALAPPDATA 'Programs\DeepSeek Harness\DeepSeek Harness.exe'
$arg = '--user-data-dir="' + $env:DSH_DESKTOP_USER_DATA_DIR + '"'
(Start-Process -FilePath $exe -WorkingDirectory $dir -ArgumentList $arg -PassThru).Id
""")
        print(f"Desktop PID {pid}")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, subprocess.SubprocessError) as error:
        sys.exit(f"Desktop setup failed: {error}")
