"""Prepare a private Ubuntu WSL execution host for DSH Desktop 0.3.0-rc.5."""

import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import platform
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
import urllib.request
import zipfile

VERSION = "44.11.5"
URL = f"https://github.com/electron/electron/releases/download/v{VERSION}/electron-v{VERSION}-linux-x64.zip"
ZIP_SHA = "765b846228245704d7796aaa8621b753cc5bbb9aec8d7ccd32c5fc268aa0348a"
DAEMON_SHA = "45702c15bfe16aff167f27abe5f6d41384142cf867b0f11899008c8f2ec2ebb0"
DAEMON = (
    None if globals().get("__file__") in (None, "<stdin>")
    else Path(__file__).resolve().parent / "node_modules/@deepseek-ai/dsh-exec-host/lib/daemon.js"
)
DAEMON_ARCHIVE = "https://registry.npmjs.org/@deepseek-ai/dsh-exec-host/-/dsh-exec-host-0.3.0-rc.5.tgz"
PACKAGES = ["ripgrep", "bubblewrap", "libnspr4", "libnss3"]


def alsa_package():
    for package in ("libasound2t64", "libasound2"):
        policy = subprocess.check_output(["apt-cache", "policy", package], text=True,
                                         env={**os.environ, "LC_ALL": "C"}, timeout=15)
        if any(line.strip().startswith("Candidate: ") and not line.endswith("(none)")
               for line in policy.splitlines()):
            return package
    raise ValueError("No installable ALSA library found in the Ubuntu APT package lists")


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def manifest(base):
    files = {}
    for path in base.rglob("*"):
        if path == base / "manifest.json":
            continue
        if path.is_symlink():
            value = "link:" + os.readlink(path)
        elif path.is_file():
            value = digest(path)
        else:
            continue
        files[str(path.relative_to(base))] = value
    return files


def smoke(base):
    for tool in ("bwrap", "rg"):
        subprocess.run([base / "deps/usr/bin" / tool, "--version"], check=True,
                       stdout=subprocess.DEVNULL, timeout=10)
    version = subprocess.check_output(
        [base / "launch", "-p", "process.versions.electron"], text=True,
        env={"PATH": "/usr/bin:/bin", "ELECTRON_RUN_AS_NODE": "1"}, timeout=15)
    if version.strip() != VERSION:
        raise ValueError("Unexpected Electron version")


def prepare_daemon(destination):
    if DAEMON is not None and DAEMON.is_file():
        shutil.copyfile(DAEMON, destination)
    else:
        limit = 8 * 1024 * 1024
        with urllib.request.urlopen(DAEMON_ARCHIVE, timeout=30) as response:
            archive = response.read(limit + 1)
        if len(archive) > limit:
            raise ValueError("DSH daemon archive exceeds the download size limit")
        with tarfile.open(fileobj=io.BytesIO(archive), mode="r|gz") as package:
            for member in package:
                if member.name != "package/lib/daemon.js":
                    continue
                if not member.isfile() or member.size > limit:
                    raise ValueError("Invalid daemon entry in the DSH rc.5 archive")
                with package.extractfile(member) as source:
                    destination.write_bytes(source.read())
                break
            else:
                raise ValueError("Missing daemon entry in the DSH rc.5 archive")
    if digest(destination) != DAEMON_SHA:
        raise ValueError("DSH rc.5 daemon SHA256 mismatch")


def prepare(base, downloads, archive):
    prepare_daemon(base / "desktop-daemon.mjs")
    if archive is None:
        archive = downloads / "electron.zip"
        with urllib.request.urlopen(URL, timeout=120) as response, archive.open("wb") as out:
            shutil.copyfileobj(response, out)
    with archive.open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != ZIP_SHA:
            raise ValueError("Electron ZIP SHA256 mismatch")
        with zipfile.ZipFile(stream) as package:
            package.extractall(base / "electron")
    (base / "electron/electron").chmod(0o700)
    subprocess.run(["apt-get", "download", *PACKAGES, alsa_package()], cwd=downloads,
                   stdout=sys.stderr, check=True, timeout=300)
    for deb in downloads.glob("*.deb"):
        subprocess.run(["dpkg-deb", "-x", deb, base / "deps"], check=True, stdout=sys.stderr)
    launcher = base / "launch"
    launcher.write_text("""#!/bin/sh
dir=${0%/*}
export LD_LIBRARY_PATH="$dir/deps/usr/lib/x86_64-linux-gnu"
exec "$dir/electron/electron" "$@"
""")
    launcher.chmod(0o700)
    smoke(base)
    (base / "manifest.json").write_text(json.dumps(manifest(base), sort_keys=True))


def install(root, archive):
    root.mkdir(mode=0o700, parents=True, exist_ok=True)
    if root.stat().st_uid != os.getuid() or root.stat().st_mode & 0o022:
        raise ValueError("Use a private runtime root owned by the current user")
    target = root / f"rc5-{VERSION}"
    if not target.exists():
        with tempfile.TemporaryDirectory(dir=root) as temp:
            work = Path(temp)
            base = work / "runtime"
            base.mkdir(mode=0o700)
            prepare(base, work, archive)
            try:
                base.rename(target)
                return target
            except OSError:
                if not target.exists():
                    raise
    if target.is_symlink() or target.stat().st_uid != os.getuid() or target.stat().st_mode & 0o077:
        raise ValueError("Unsafe runtime directory")
    files = manifest(target)
    if files.get("desktop-daemon.mjs") != DAEMON_SHA or files != json.loads((target / "manifest.json").read_text()):
        raise ValueError("Runtime manifest mismatch. Choose a new private --root.")
    smoke(target)
    return target


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("workspace", type=Path)
    parser.add_argument("--root", type=Path, default=Path.home() / ".local/share/dsh-nexus")
    parser.add_argument("--electron-zip", type=Path)
    args = parser.parse_args()
    distro = os.environ.get("WSL_DISTRO_NAME", "")
    release = platform.freedesktop_os_release()
    if not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9._-]*", distro):
        parser.error("Run in WSL with a supported distro name")
    version = re.fullmatch(r"(\d+)\.(\d+)", release.get("VERSION_ID", ""))
    if (platform.machine() != "x86_64" or release.get("ID") != "ubuntu"
            or not version or tuple(map(int, version.groups())) < (24, 4)):
        parser.error("Requires Ubuntu 24.04 or newer on x86-64")
    if not args.workspace.is_absolute() or not args.workspace.is_dir():
        parser.error("Expected an existing absolute workspace directory")
    cwd, root = args.workspace.resolve(), args.root.resolve()
    if root.is_relative_to(cwd) or cwd.is_relative_to(root):
        parser.error("Keep the runtime and workspace in separate directories")
    if ":" in str(root) or re.search(r"[\r\n]", str(root) + str(cwd)):
        parser.error("Unsupported path")
    base = install(root, args.electron_zip)
    tools = base / "deps/usr/bin"
    print(json.dumps({"hosts": [{
        "distro": distro, "cwd": str(cwd), "electron": True,
        "runtime": str(base / "launch"), "daemon": str(base / "desktop-daemon.mjs"),
        "ripgrep": str(tools / "rg"), "path": f"{tools}:/usr/bin:/bin",
    }]}))


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, subprocess.SubprocessError, tarfile.TarError, zipfile.BadZipFile) as error:
        sys.exit(f"Bootstrap failed: {error}")
