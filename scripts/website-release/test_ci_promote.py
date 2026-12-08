import importlib.util
import json
import pathlib
import subprocess
import tempfile
import unittest

spec = importlib.util.spec_from_file_location("promote", pathlib.Path(__file__).with_name("ci_promote.py"))
p = importlib.util.module_from_spec(spec)
spec.loader.exec_module(p)

class PromotionTests(unittest.TestCase):
    def test_cli_and_tar_match_reviewed_lock(self):
        root = pathlib.Path(__file__).parent / "netlify-cli"
        manifest = json.loads((root / "package.json").read_text())
        locked = json.loads((root / "package-lock.json").read_text())["packages"]
        self.assertEqual(manifest["dependencies"]["netlify-cli"], p.CLI_VERSION)
        self.assertEqual(locked["node_modules/netlify-cli"]["version"], p.CLI_VERSION)
        self.assertEqual(manifest["overrides"]["tar"], "8.1.5")
        versions = {row["version"] for key, row in locked.items() if key.endswith("/node_modules/tar") or key == "node_modules/tar"}
        self.assertEqual(versions, {manifest["overrides"]["tar"]})

    def test_cli_setup_rejects_deploy_credential_before_install(self):
        script = pathlib.Path(__file__).with_name("prepare-netlify-cli.sh")
        with tempfile.TemporaryDirectory() as tmp:
            dest = pathlib.Path(tmp) / "cli"
            result = subprocess.run(["/bin/bash", str(script), str(dest)],
                                    env={"NETLIFY_AUTH_TOKEN": "synthetic-test-only", "PATH": tmp},
                                    capture_output=True, text=True, timeout=5)
            self.assertEqual(result.returncode, 1)
            self.assertIn("Refusing to prepare tooling", result.stderr)
            self.assertNotIn("synthetic-test-only", result.stderr + result.stdout)
            self.assertFalse(dest.exists())

    def setUp(self):
        self.sha = "a" * 40
        self.previous = "b" * 24
        self.run = {"head_sha": self.sha, "head_repository": {"full_name": p.REPO}, "path": p.RUNS["QUALITY_RUN"], "event": "pull_request", "status": "completed", "conclusion": "success"}
        self.record = {"source_commit": self.sha, "staging_deploy_id": "c" * 24, "previous_production_deploy_id": self.previous, "reviewed_by": "owner", "hosted_browser_evidence": "https://example.test/browser", "database_evidence": "https://example.test/db", "inventory_evidence": "https://example.test/inventory"}
        self.record.update({x: True for x in ("browser_tests_passed", "synthetic_records_verified", "isolation_verified", "edge_sources_verified", "production_inventory_verified", "approved_production")})

    def test_exact_successful_workflow(self):
        p.validate_run(self.run, self.sha, p.RUNS["QUALITY_RUN"])

    def test_reject_bad_workflows(self):
        for key, val in (("head_sha", "b" * 40), ("head_repository", {"full_name": "other/repo"}), ("path", "wrong"), ("event", "push"), ("status", "in_progress"), ("conclusion", "failure")):
            with self.subTest(key=key), self.assertRaises(ValueError):
                p.validate_run({**self.run, key: val}, self.sha, p.RUNS["QUALITY_RUN"])

    def test_reject_unsafe_paths(self):
        for path in ("../file", "/absolute", "a/../b", "a\\b", "a//b", "./file", ""):
            with self.subTest(path=path), self.assertRaises(ValueError):
                p.safe_name(path)
        self.assertEqual(str(p.safe_name("site/index.html")), "site/index.html")

    def test_distinct_site_ids_and_functions(self):
        self.assertNotEqual(p.TARGETS["production"][0], p.TARGETS["staging"][0])
        self.assertEqual(len(p.target_functions("production")), 2)
        self.assertEqual(len(p.target_functions("staging")), 4)
        with self.assertRaises(ValueError):
            p.target_functions("arbitrary")

    def test_production_evidence(self):
        p.validate_acceptance(self.record, self.sha, self.previous)
        for key in ("browser_tests_passed", "synthetic_records_verified", "isolation_verified", "edge_sources_verified", "production_inventory_verified", "approved_production"):
            with self.subTest(key=key), self.assertRaises(ValueError):
                p.validate_acceptance({**self.record, key: False}, self.sha, self.previous)
        with self.assertRaises(ValueError):
            p.validate_acceptance(self.record, "d" * 40, self.previous)
        with self.assertRaises(ValueError):
            p.validate_acceptance(self.record, self.sha, "d" * 24)

    def test_reject_shell_like_identifiers(self):
        for value in ("abc", "a" * 39, "a" * 40 + "\n", "a;echo 1"):
            with self.assertRaises(ValueError):
                p.revision(value)
        with self.assertRaises(ValueError):
            p.numeric("42;echo 1")
        with self.assertRaises(ValueError):
            p.deploy_id("not-a-deploy")

if __name__ == "__main__":
    unittest.main()
