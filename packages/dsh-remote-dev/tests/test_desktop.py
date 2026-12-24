import json
from pathlib import Path
import tempfile
import unittest

from desktop import bundle_files, prepare, profile_files


class DesktopTests(unittest.TestCase):
    def test_export_is_standalone(self):
        hosts = [{"distro": "Ubuntu-24.04", "cwd": "/home/dev/work"}]
        with tempfile.TemporaryDirectory() as tmp:
            bundle = Path(tmp) / "WSL bundle"
            files = bundle_files({"hosts": hosts})
            prepare(bundle, files, "--export-bundle")
            prepare(bundle, files, "--export-bundle")
            manifest = json.loads((bundle / "package.json").read_text())
            patch = bundle / manifest["dsh"]["bundle"]["patch"]
            self.assertIn("hosts: " + json.dumps(hosts), patch.read_text())
            for file in ("lib/index.js", "README.md", "icon.svg", "locale/en.json"):
                self.assertTrue((bundle / file).is_file())
            self.assertFalse((bundle / "home").exists())

    def test_isolated_profile(self):
        config = {"hosts": [{"distro": "Ubuntu-24.04", "cwd": "/home/dev/a # b"}]}
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "Nexus Desktop"
            files = profile_files(config)
            prepare(root, files)
            desktop = root / "home/profiles/desktop"
            bundles = json.loads((desktop / "package.json").read_text())["dsh"]["profile"]["bundles"]
            self.assertEqual(bundles[-2:], ["@deepseek-ai/dsh-client-ui-exec-host", "dsh-remote-dev"])
            self.assertNotIn("nexus-test", bundles)
            plugin = desktop / "node_modules/dsh-remote-dev"
            self.assertTrue((plugin / "lib/index.js").is_file())
            patch = (plugin / "cordis.patch.yml").read_text()
            self.assertIn("hosts: " + json.dumps(config["hosts"]), patch)
            session = root / "home/session"
            session.write_text("keep")
            prepare(root, files)
            with self.assertRaises(ValueError):
                prepare(root, profile_files({"hosts": []}))
            self.assertEqual(session.read_text(), "keep")
            self.assertEqual((plugin / "cordis.patch.yml").read_text(), patch)

    def test_refuse_unmanaged_directory(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            with self.assertRaises(ValueError):
                prepare(root, profile_files({"hosts": []}))
            self.assertEqual(list(root.iterdir()), [])
