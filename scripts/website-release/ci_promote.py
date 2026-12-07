#!/usr/bin/env python3
"""Fail-closed promotion of an already reviewed LANDER RIO release. No secret output."""
import hashlib
import json
import os
import re
import stat
import subprocess
import sys
import tomllib
from pathlib import Path, PurePosixPath
from urllib.request import Request, build_opener, HTTPRedirectHandler
from zipfile import ZipFile

REPO = "landerlanrio/Lander-Rio-"
TARGETS = {
    "staging": ("3075d60e-df1e-4664-b5c5-9fbd3a189dc3", "lander-rio-commercial-hml-20261122", "https://lander-rio-commercial-hml-20261122.netlify.app", "isolated-staging", "riplqdzgwlggvhbznovm"),
    "production": ("1632727b-a57d-4edb-85f7-9fc99bc98842", "lander-rio-oficial", "https://landerrio.com.br", "production", "artcokrtuqppgtawuczq"),
}
FUNCTIONS = {"commercial-health", "commercial-lead"}
EXTRA_QA = {"qa-disabled-forms", "qa-disabled-services"}
RUNS = {
    "QUALITY_RUN": ".github/workflows/ci.yml",
    "ISOLATION_RUN": ".github/workflows/commercial-homologation.yml",
    "PACKAGE_RUN": ".github/workflows/prumo-promotion-package.yml",
}
CLI_VERSION = "27.22.0"

def require(condition, reason):
    if not condition:
        raise ValueError(reason)

def sha256(data):
    return hashlib.sha256(data).hexdigest()

def revision(value):
    require(isinstance(value, str) and re.fullmatch(r"[0-9a-f]{40}", value), "Expected a full lowercase Git SHA")
    return value

def numeric(value):
    require(isinstance(value, str) and re.fullmatch(r"[0-9]{1,20}", value), "Invalid workflow run ID")
    return value

def deploy_id(value):
    require(isinstance(value, str) and re.fullmatch(r"[0-9a-f]{24}", value), "Invalid Netlify deploy ID")
    return value

def target_functions(target):
    require(target in TARGETS, "Unknown deploy destination")
    return FUNCTIONS | (EXTRA_QA if target == "staging" else set())

def validate_run(run, commit, workflow):
    require(run.get("head_sha") == commit, "Workflow SHA mismatch")
    require((run.get("head_repository") or {}).get("full_name") == REPO, "Workflow repository mismatch")
    require(run.get("path") == workflow, "Workflow path mismatch")
    require(run.get("event") == "pull_request", "Expected reviewed PR workflow")
    require(run.get("status") == "completed" and run.get("conclusion") == "success", "Workflow not approved")

def gh_json(path):
    require(os.environ.get("GITHUB_REPOSITORY") == REPO, "Unexpected repository")
    return json.loads(subprocess.check_output(["gh", "api", path], text=True))

def check_runs():
    commit = revision(os.environ["SOURCE_SHA"])
    for env, workflow in RUNS.items():
        run_id = numeric(os.environ[env])
        validate_run(gh_json(f"repos/{REPO}/actions/runs/{run_id}"), commit, workflow)
    data = gh_json(f"repos/{REPO}/actions/runs/{numeric(os.environ['PACKAGE_RUN'])}/artifacts")
    name = f"PRUMO-promotion-{commit}"
    matches = [a for a in data["artifacts"] if a["name"] == name and not a["expired"]]
    require(len(matches) == 1, "Exactly one nonexpired release artifact required")
    require(re.fullmatch(r"sha256:[0-9a-f]{64}", matches[0].get("digest") or ""), "Artifact digest missing")
    print("Three exact-SHA workflows passed; official artifact exists.")

def safe_name(name):
    p = PurePosixPath(name)
    require(bool(name) and not p.is_absolute() and "\\" not in name and not any(part in ("", ".", "..") for part in name.split("/")), "Unsafe archive path")
    return p

def archive_files(path):
    with ZipFile(path) as archive:
        files = {}
        total = 0
        for item in archive.infolist():
            require(not item.is_dir(), "Unexpected directory entry")
            safe_name(item.filename)
            require(item.filename not in files, "Duplicate archive path")
            require(not stat.S_ISLNK(item.external_attr >> 16), "Symlinks forbidden")
            total += item.file_size
            require(total <= 256 * 1024 * 1024, "Archive size exceeds limit")
            files[item.filename] = archive.read(item)
        return files

def validate_package(root, commit, target):
    root = Path(root)
    revision(commit)
    require(target in TARGETS, "Unknown deploy target")
    sums = {}
    for line in (root / "SHA256SUMS").read_text().splitlines():
        m = re.fullmatch(r"([0-9a-f]{64})  ([A-Za-z0-9_.-]+)", line)
        require(m is not None and m[2] not in sums and m[2] not in (".", "..", "SHA256SUMS"), "Invalid checksum manifest")
        sums[m[2]] = m[1]
    require(set(sums) == {p.name for p in root.iterdir() if p.name != "SHA256SUMS"}, "Unexpected artifact contents")
    for name, digest in sums.items():
        p = root / name
        require(p.is_file() and not p.is_symlink() and p.stat().st_size <= 256 * 1024 * 1024, "Invalid artifact member")
        require(sha256(p.read_bytes()) == digest, "Artifact member hash mismatch")
    proof = json.loads((root / "project-proof.json").read_text())
    require(proof.get("source_commit") == commit and proof.get("deployed") is False, "Package provenance mismatch")
    for kind, count in (("candidate", 2), ("staging", 4)):
        row = proof["results"][kind]
        require(row["http_smoke"] == "PASS" and row["rebuilt_function_archives_byte_identical"] == count and row["supabase_entry_imported"] is True and row["unconfigured_edge_status"] == 503, "Missing project proof")
    require(proof["results"]["staging"]["extracted_qa_proof_matches"] is True, "Staging proof missing")
    require(proof["results"]["candidate"]["extracted_integrity_matches"] is True, "Production integrity proof missing")
    kind = "staging" if target == "staging" else "candidate"
    project = archive_files(root / f"{kind}-project-{commit[:12]}.zip")
    review = archive_files(root / f"{kind}-review-{commit[:12]}.zip")
    inventory = json.loads(review["review/inventory.json"])
    require(inventory["source_commit"] == commit and inventory["target"] == kind, "Review provenance mismatch")
    require(set(inventory["functions"]) == target_functions(target), "Reviewed function inventory mismatch")
    require(set(inventory["files"]) == set(review) - {"review/inventory.json", "review/root-netlify.toml"}, "Review inventory incomplete")
    require(all(sha256(review[name]) == digest for name, digest in inventory["files"].items()), "Review member hash mismatch")
    static = {name[5:]: data for name, data in project.items() if name.startswith("site/")}
    require(static == {name[8:]: data for name, data in review.items() if name.startswith("publish/")}, "Project differs from reviewed public files")
    require({"index.html", "_headers", "_redirects", "dieta/index.html", "treino/index.html", "ferramentas/custo-da-proteina/index.html"} <= set(static), "Missing mandatory public routes")
    require(all(name == name.strip() for name in static), "Ambiguous file name")
    require({PurePosixPath(name).stem for name in project if name.startswith("netlify/functions/")} == target_functions(target), "Project function set mismatch")
    config = tomllib.loads(project["netlify.toml"].decode())
    require(config["build"]["publish"] == "site" and config["functions"]["directory"] == "netlify/functions", "Unexpected publish/function directory")
    require(config["functions"]["node_bundler"] == "esbuild", "Unexpected function bundler")
    edge = tomllib.loads(project["supabase/config.toml"].decode())
    require(edge["project_id"] == TARGETS[target][4], "Wrong Supabase project")
    if target == "staging":
        require(json.loads(static["qa-build.json"]) == {"source_commit": commit}, "Staging marker mismatch")
        require(b"x-robots-tag: noindex" in static["_headers"].lower(), "Missing staging noindex")
    return project

def validate_acceptance(record, commit, expected_previous):
    require(record.get("source_commit") == commit, "Hosted QA evidence belongs to another revision")
    deploy_id(record.get("staging_deploy_id"))
    require(record.get("previous_production_deploy_id") == expected_previous, "Production inventory evidence is stale")
    for key in ("browser_tests_passed", "synthetic_records_verified", "isolation_verified", "edge_sources_verified", "production_inventory_verified", "approved_production"):
        require(record.get(key) is True, f"Missing acceptance: {key}")
    require(isinstance(record.get("reviewed_by"), str) and bool(record["reviewed_by"].strip()), "Missing reviewer")
    for key in ("hosted_browser_evidence", "database_evidence", "inventory_evidence"):
        require(isinstance(record.get(key), str) and record[key].startswith("https://"), f"Missing evidence link: {key}")
    return record

def production_acceptance(commit, previous):
    require(os.environ.get("GITHUB_REF") == "refs/heads/main", "Only main can promote")
    subprocess.run(["git", "merge-base", "--is-ancestor", commit, "HEAD"], check=True)
    subprocess.run(["git", "diff", "--exit-code", commit, "HEAD", "--", "site", "netlify", "commercial-capture", "supabase", "netlify.toml"], check=True, stdout=subprocess.DEVNULL)
    path = Path("docs/audit/hosted-acceptance") / (commit + ".json")
    require(path.is_file(), "No reviewed hosted acceptance on main")
    return validate_acceptance(json.loads(path.read_text()), commit, previous)

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

def read_json(url, token=None):
    require(url.startswith("https://api.netlify.com/api/v1/") if token else any(url.startswith(t[2] + "/") for t in TARGETS.values()), "Unexpected request destination")
    headers = {"Accept": "application/json", "User-Agent": "lander-controlled-release"}
    if token:
        headers["Authorization"] = "Bearer " + token
    with build_opener(NoRedirect()).open(Request(url, headers=headers), timeout=25) as response:
        return json.load(response), response.headers

def api(path, token):
    return read_json("https://api.netlify.com/api/v1/" + path, token)[0]

def active(target, token, expected=None):
    site_id, name, _, _, _ = TARGETS[target]
    site = api("sites/" + site_id, token)
    require(site.get("id") == site_id and site.get("name") == name, "Netlify site identity mismatch")
    published = (site.get("published_deploy") or {}).get("id")
    deploy_id(published)
    if expected is not None:
        require(published == expected, "Active deploy changed; abort")
    d = api("deploys/" + published, token)
    require(d.get("site_id") == site_id and d.get("state") == "ready", "Deploy is not ready")
    names = {x.get("n") or x.get("name") for x in d.get("available_functions", [])}
    require(names == target_functions(target), "Existing functions differ from reviewed inventory")
    return published

def health(target, commit=None):
    _, _, origin, environment, project = TARGETS[target]
    value, headers = read_json(origin + "/api/commercial/health")
    require(value.get("environment") == environment and value.get("supabase_project_id") == project and value.get("storage_ready") is True and value.get("crm_sync_enabled") is False and value.get("outbound_enabled") is False, "Unverified capture configuration")
    require("no-store" in headers.get("Cache-Control", "").lower(), "Unexpected API caching")
    if target == "staging" and commit:
        marker, marker_headers = read_json(origin + "/qa-build.json")
        require(marker == {"source_commit": commit} and headers.get("X-Lander-QA-Source") == commit, "Hosted staging SHA mismatch")
        require("noindex" in marker_headers.get("X-Robots-Tag", "").lower(), "Hosted staging noindex missing")

def deploy(root, cli):
    commit = revision(os.environ["SOURCE_SHA"])
    target = os.environ["TARGET"]
    previous = deploy_id(os.environ["EXPECTED_DEPLOY"])
    require(os.environ.get("GITHUB_REF") == "refs/heads/main", "Only default branch may deploy")
    require(os.environ.get("DEPLOY_ENABLED") == "true", "Environment must be enabled explicitly")
    token = os.environ.get("NETLIFY_AUTH_TOKEN")
    require(bool(token), "Protected Netlify credential is missing")
    project = validate_package(root, commit, target)
    if target == "production":
        evidence = production_acceptance(commit, previous)
        active("staging", token, evidence["staging_deploy_id"])
        health("staging", commit)
    active(target, token, previous)
    health(target)
    dest = Path(os.environ["RUNNER_TEMP"]) / "lander-reviewed-project"
    require(not dest.exists(), "Deploy destination already exists")
    for name, data in project.items():
        p = dest.joinpath(*safe_name(name).parts)
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_bytes(data)
    # Execute only the approved CLI, never a repository build with credentials.
    env = {k: os.environ[k] for k in ("PATH", "HOME", "CI", "RUNNER_TEMP") if k in os.environ}
    env.update({"NETLIFY_AUTH_TOKEN": token, "NETLIFY_SITE_ID": TARGETS[target][0], "CI": "true"})
    help_text = subprocess.check_output([cli, "deploy", "--help"], env={k:v for k,v in env.items() if k != "NETLIFY_AUTH_TOKEN"}, text=True)
    require("--no-build" in help_text and "--functions" in help_text and "--json" in help_text, "CLI flags unsupported")
    # Check again immediately before writing.
    active(target, token, previous)
    result = subprocess.run([cli, "deploy", "--site", TARGETS[target][0], "--dir", "./site", "--functions", "./netlify/functions", "--no-build", "--prod", "--message", "LANDER verified " + commit, "--json"], cwd=dest, env=env, capture_output=True, text=True)
    require(result.returncode == 0, "Netlify CLI failed; inspect provider without retrying blindly")
    output = json.loads(result.stdout)
    new = deploy_id(output.get("deploy_id"))
    require(new != previous, "No new deploy identity returned")
    active(target, token, new)
    health(target, commit if target == "staging" else None)
    print(json.dumps({"target": target, "source_commit": commit, "previous_deploy": previous, "new_deploy": new, "health": "PASS"}))

def main():
    cmd = sys.argv[1]
    if cmd == "runs":
        check_runs()
    elif cmd == "verify":
        project = validate_package(sys.argv[2], revision(os.environ["SOURCE_SHA"]), os.environ["TARGET"])
        if os.environ["TARGET"] == "production":
            production_acceptance(os.environ["SOURCE_SHA"], deploy_id(os.environ["EXPECTED_DEPLOY"]))
        print(f"Reviewed project verified: {len(project)} files")
    elif cmd == "deploy":
        deploy(sys.argv[2], sys.argv[3])
    else:
        raise ValueError("Unknown command")

if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        # Do not include arbitrary HTTP/CLI output or environment values.
        print("Controlled release stopped: " + (str(exc) if isinstance(exc, ValueError) and not isinstance(exc, json.JSONDecodeError) else type(exc).__name__), file=sys.stderr)
        sys.exit(1)
