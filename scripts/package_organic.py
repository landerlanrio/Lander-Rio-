"""Assemble and verify a manual Netlify project. No network and no deployment."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parent.parent
NAME = "LANDERLAN-RIO-Mensuracao-20261222.zip"


def build(out):
    out = out.resolve()
    if out.is_relative_to(ROOT / 'site'):
        raise ValueError('Destination must be outside site/')
    out.mkdir(exist_ok=True, parents=True)
    manifest = json.loads((ROOT / 'site/manifest-local.json').read_text())
    files = ['site/' + name for name in manifest['files']]
    files.extend(['site/manifest-local.json', 'netlify.toml', 'scripts/verify_site.py',
                  'scripts/smoke_http.py', 'scripts/preparar_conector.py', 'scripts/publicar.py', 'scripts/test_publicar.py',
                  'scripts/release_gate.py','scripts/monitor_mensuracao.py',
                  'scripts/reconciliar_atendimento.py','scripts/test_monitor_mensuracao.py',
                  'scripts/test_reconciliar_atendimento.py','tests/measurement.test.cjs',
                  'scripts/consent-flow.test.cjs','scripts/commercial-homologation-tools/package.json',
                  'scripts/commercial-homologation-tools/package-lock.json',
                  'docs/MONITOR-MENSURACAO.md','docs/RECONCILIACAO-ATENDIMENTO.md',
                  'PUBLICACAO.md'])
    files.extend(['scripts/browser_qa_server.py', 'scripts/package_organic.py',
                  'tests/basico.cjs','tests/news.test.mjs','tests/automacao.test.mjs',
                  'tests/calculos-independentes.cjs','tests/limite-decimal.cjs'])
    files.extend('scripts/browser-qa/' + n for n in (
        'AXE-LICENSE','axe.min.js','diamond-runner.js','diamond-visual.html',
        'diamond.html','index.html','probe.js','routes.json','runner.js','visual.html'))
    files.extend(['package.json', 'package-lock.json', '.nvmrc', 'news/edition.mjs', 'news/covers.mjs', 'news/rss.mjs'])
    files.extend(f'netlify/functions/{name}.mjs' for name in
                 ('commercial-health', 'commercial-lead', 'lander-news', 'lander-news-refresh'))
    files.extend(f'commercial-capture/{name}.mjs' for name in
                 ('core', 'edge-bridge', 'production-edge', 'staging-edge', 'supabase-store'))
    for check in ('verify_site.py','publicar.py'):
        subprocess.run([sys.executable, 'scripts/'+check, *(['--local'] if check == 'publicar.py' else [])],
                       cwd=ROOT, check=True)
    with TemporaryDirectory(dir=out) as tmp:
        archive = Path(tmp) / NAME
        with ZipFile(archive, 'x', compression=ZIP_DEFLATED, compresslevel=9) as z:
            for name in sorted(files):
                src = ROOT / name
                if not src.resolve().is_relative_to(ROOT) or '..' in src.parts or src.is_symlink():
                    raise ValueError(name)
                item = ZipInfo(name, date_time=(2026, 12, 22, 0, 0, 0))
                item.create_system = 3
                item.external_attr = 0o100644 << 16
                z.writestr(item, src.read_bytes(), compress_type=ZIP_DEFLATED, compresslevel=9)
        with ZipFile(archive) as z:
            if z.testzip() or len(z.namelist()) != len(set(files)):
                raise ValueError('Invalid archive')
            z.extractall(tmp)
        for script, *options in [('verify_site.py',), ('smoke_http.py',),
                                 ('publicar.py', '--local'), ('test_publicar.py',)]:
            subprocess.run([sys.executable, 'scripts/' + script, *options], cwd=tmp, check=True)
        digest = hashlib.sha256(archive.read_bytes()).hexdigest()
        print(NAME, len(files), digest)
        target = out / NAME
        if target.exists() and target.read_bytes() != archive.read_bytes():
            raise FileExistsError(target)
        if not target.exists():
            archive.rename(target)
        (out / (NAME + '.sha256')).write_text(f'{digest}  {NAME}\n')


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('out', type=Path)
    build(args.parse_args().out)
