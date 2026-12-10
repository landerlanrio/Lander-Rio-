"""Build a separate static review tree. No CLI, deploy, or writes to the source tree."""
from pathlib import Path
from shutil import copytree
from hashlib import sha256
import argparse, re
ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "site"
SNIPPET = Path(__file__).with_name("netlify-snippet.html")
def prepare(dest):
    if dest.exists() or dest.is_relative_to(ROOT):
        raise ValueError("Choose a fresh directory outside the repository")
    snippet = SNIPPET.read_text().strip()
    if snippet.count('id="lr-snake-rush-entry"') != 1 or snippet.count('<noscript>') != 1:
        raise ValueError("Changed source snippet")
    # The anchor works without JS. No duplicate fallback, tracking script or remote asset.
    snippet = re.sub(r"<noscript>.*?</noscript>", "", snippet, flags=re.S).strip()
    for old,new in [("#b7e32b","#d6a84a"),("#d8d8d4","#f5f1e8"),("#14170f","#191817")]:
        snippet = snippet.replace(old,new)
    pages = list(SOURCE.rglob("*.html"))
    if any("lr-snake-rush-entry" in p.read_text() for p in pages):
        raise ValueError("An entry already exists in the source site")
    copytree(SOURCE,dest)
    home = dest / "index.html"
    s = home.read_text()
    assert s.count("</body>") == 1
    home.write_text(s.replace("</body>",snippet+"\n</body>"))
    hits = [p.relative_to(dest).as_posix() for p in dest.rglob("*.html") if 'id="lr-snake-rush-entry"' in p.read_text()]
    assert hits == ["index.html"]
    print("Home only. HTML checked:",len(pages),"Source snippet without terminal LF:",sha256(SNIPPET.read_bytes().strip()).hexdigest())
if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("destination",type=Path)
    prepare(parser.parse_args().destination.resolve())
