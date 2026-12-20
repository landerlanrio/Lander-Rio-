"""Gera uma cópia local para conferência. Não publica nem sobrescreve a fonte."""
from hashlib import sha256
import json
from pathlib import Path
import shutil
import sys

SCRIPT = "assets/equipe.js"
BASE = "f54c3984fa78e5da8a7d743358d6b5a926cb0f6d7ba2a53d2287397dfbec0ad9"
TARGETS = {"index.html", "atacado/index.html", "business-desk/index.html", "contato/index.html",
           "entregas/index.html", "perguntas-frequentes/index.html", "sobre/index.html", "varejo/index.html"}


def verify(root, files):
    for name, expected in files.items():
        path = (root / name).resolve()
        if not path.is_relative_to(root) or sha256(path.read_bytes()).hexdigest() != expected:
            raise ValueError(f"Integridade divergente em {name}")


def build(source, destination):
    src, dst = source.resolve(), destination.resolve()
    if dst.exists() or dst.is_relative_to(src) or any(p.is_symlink() for p in src.rglob("*")):
        raise ValueError("Use uma pasta de destino nova, separada da origem e uma fonte sem links simbólicos")
    manifest = json.loads((src / "manifest-local.json").read_bytes())
    files = manifest["files"]
    verify(src, files)
    if files.get(SCRIPT) != BASE:
        raise ValueError("Versão diferente do atalho, confira a base antes da integração")
    before = f"/{SCRIPT}?v={BASE[:12]}".encode()
    script = Path(__file__).with_name("equipe.js").read_bytes()
    after = f"/{SCRIPT}?v={sha256(script).hexdigest()[:12]}".encode()
    pages = {p: (src / p).read_bytes() for p in files if p.endswith(".html")}
    affected = {p for p, raw in pages.items() if b"/assets/equipe.js" in raw}
    if affected != TARGETS or any(pages[p].count(before) != 1 for p in affected):
        raise ValueError("Revise os pontos de entrada do atalho")
    changes = {p: pages[p].replace(before, after) for p in affected}
    changes[SCRIPT] = script
    shutil.copytree(src, dst)
    for name, data in changes.items():
        (dst / name).write_bytes(data)
        files[name] = sha256(data).hexdigest()
    manifest["preview_only"] = "whatsapp-dock"
    (dst / "manifest-local.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    verify(dst, files)
    print(f"Prévia local. {len(affected)} páginas e {len(files)} arquivos verificados. Não publicar esta cópia.")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("Uso: python3 preview.py pasta_site pasta_nova")
    build(Path(sys.argv[1]), Path(sys.argv[2]))
