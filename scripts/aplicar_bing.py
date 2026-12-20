#!/usr/bin/env python3
"""Ajuste local sem rede. Simule com python3 aplicar_bing.py site e use --apply em uma cópia."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

PH = "assets/measurement-v23-2.js"
GA = "assets/ga4-intent.js"
MF = "manifest-local.json"
BASE = {
    "lander-rio-20261218-seo-home-v1": "c0781aa273783bfb3927c8a2ece4a430b0ce5493eeec1a971c26e14cde4b0bea",
    "lander-rio-20261218-busca-atendimento-v3": "66130b98be609b1414a5f69caaf866816274ea1d744f921e5f3ba681697039b2",
    "lander-rio-20261220-canais-medicao-v1": "34b2da32d43410e0ccf3bc55e8c5590f7518055fb801c77071ce9d798197c8c8",
    "lander-rio-20261215-atendimento": "6cc0caba5270a9827c876958c1e537cfb4a961f6a7b55544b13569593d1d8bf0",
    "lander-rio-20261214-canais-v2": "dabf4edfe8f77f4356d36051d26bf27fce491ef64a82dea5cdd5f6aacc7e4cd6",
    "lander-rio-20261215-marcas": "b458667473fa979555466bcda297ddcc9d72e8aa9d3656401fc6f4f51d3b08b5",
}
GA_BASE = "a0b1d8d3a6dac715b5a0d00d4577a551aaff544841ab10797f3909fb1f1c8fa7"
GA_BASE_BY_VERSION = {
    "lander-rio-20261218-seo-home-v1": "86889b94ccc0afa04e72a087b3ad1a467ffab1ffe792db18e75bad45fddecdfc",
    "lander-rio-20261218-busca-atendimento-v3": "4409ca43d3884e5e88e5c1f74f239d6494f254208cd17f2da32f48e4e373b4ae",
    "lander-rio-20261220-canais-medicao-v1": "4409ca43d3884e5e88e5c1f74f239d6494f254208cd17f2da32f48e4e373b4ae",
}
ORIGINS = b"'https://www.bing.com','https://bing.com'"
MARK = b"  if(ref.username||ref.password)return;"
RULES = {
    PH: [(MARK, MARK + b"\n  if(ref.protocol==='https:'&&[" + ORIGINS + b"].includes(ref.origin))return 'bing';")],
    GA: [(b"const searchOrigins=new Set(['https://google.com'", b"const searchOrigins=new Set([" + ORIGINS + b",'https://google.com'"),
         (b"if(!referrer.username&&", b"if(referrer.protocol==='https:'&&!referrer.username&&")],
}

def check(ok, msg):
    if not ok:
        raise ValueError(msg)

def sha(data):
    return hashlib.sha256(data).hexdigest()

def plan(site):
    manifest = site / MF
    check(not manifest.is_symlink(), "Manifesto simbólico")
    raw = manifest.read_bytes()
    meta = json.loads(raw)
    def encode():
        return (json.dumps(meta, ensure_ascii=False, indent=2) + "\n").encode()
    check(encode() == raw, "Formato do manifesto incompatível")
    check(meta["version"] in BASE, "Versão desconhecida")
    files = meta["files"]
    html = {k for k in files if k.endswith(".html")}
    check("index.html" in html and html == {p.relative_to(site).as_posix() for p in site.rglob("*.html")},
          "Inventário HTML diferente do manifesto")
    check("privacidade.html" in html, "Aviso de privacidade ausente")
    original, updates, versions = {MF: raw}, {}, {}
    def read(name):
        path = site / name
        check(path.resolve() == path and path.is_file(), f"Caminho incompatível em {name}")
        original[name] = path.read_bytes()
        check(sha(original[name]) == files[name], f"SHA-256 divergente em {name}")
        return original[name]
    def update(name, data):
        if data != original[name]:
            updates[name] = data
            files[name] = sha(data)
    for name, base in [(PH, BASE[meta["version"]]), (GA, GA_BASE_BY_VERSION.get(meta["version"], GA_BASE))]:
        source = read(name)
        for before, after in reversed(RULES[name]):
            source = source.replace(after, before)
        check(sha(source) == base, f"Fonte desconhecida em {name}")
        for before, after in RULES[name]:
            check(source.count(before) == 1, f"Marcador incompatível em {name}")
            source = source.replace(before, after)
        check(original[name] == source or sha(original[name]) == base, f"Correção parcial em {name}")
        versions[name] = (files[name][:12].encode(), sha(source)[:12].encode())
        update(name, source)
    for name in sorted(html):
        page = read(name)
        if name == "privacidade.html":
            for before, after in [
                ("uma entrada do Google ou do Instagram", "uma entrada do Google, do Bing ou do Instagram"),
                ("o domínio de busca do Google, sem a pesquisa.", "o domínio de busca do Google ou do Bing, sem a pesquisa.")
            ]:
                check(page.count(before.encode()) + page.count(after.encode()) == 1,
                      "Texto de privacidade incompatível")
                page = page.replace(before.encode(), after.encode())
        for asset, (old, new) in versions.items():
            path = b"/" + asset.encode()
            if path not in page:
                check(name != "index.html", f"Script ausente em {name}")
                continue
            src = path + b"?v=" + old
            pattern = rb"""<script\b[^>]*?\ssrc=(["'])""" + re.escape(src) + rb"""\1[^>]*>"""
            matches = list(re.finditer(pattern, page, re.I))
            check(len(matches) == page.count(path) == 1 and b"integrity=" not in matches[0][0].lower(),
                  f"Referência inesperada a {asset} em {name}")
            page = page.replace(src, path + b"?v=" + new)
        update(name, page)
    if updates:
        updates[MF] = encode()
    return original, updates

def run(site, apply):
    check(site.is_dir() and not site.is_symlink(), "Use a pasta site de uma cópia local")
    site = site.resolve()
    original, updates = plan(site)
    with tempfile.TemporaryDirectory(dir=site.parent) as temp:
        staging = Path(temp)
        for name in set(updates) | {PH, GA}:
            target = staging / name
            target.parent.mkdir(exist_ok=True, parents=True)
            target.write_bytes(updates.get(name, original[name]))
            shutil.copymode(site / name, target)
        subprocess.run(["node", str(Path(__file__).with_name("test_bing.cjs")), str(staging)], check=True)
        check(all((site / n).read_bytes() == b for n,b in original.items()), "Edição concorrente")
        if apply and updates:
            written = []
            try:
                for name in updates:
                    os.replace(staging / name, site / name)
                    written.append(name)
                check(not plan(site)[1], "O resultado não é idempotente")
            except BaseException:
                for name in reversed(written):
                    (site / name).write_bytes(original[name])
                raise
    print("Aplicação" if apply else "Simulação", len(updates), "arquivos alterados ou previstos,",
          sum(n.endswith(".html") for n in updates), "páginas. Nenhum envio externo.")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site", type=Path)
    parser.add_argument("--apply", action="store_true", help="Gravar apenas na cópia local")
    args = parser.parse_args()
    try:
        run(args.site, args.apply)
    except (OSError, KeyError, ValueError, TypeError, subprocess.CalledProcessError) as exc:
        parser.exit(1, f"Interrompido. {exc}\n")
