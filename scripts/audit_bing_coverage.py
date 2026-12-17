#!/usr/bin/env python3
"""Auditoria local do IndexNow. Não faz HTTP, não grava estado nem inclui URLs."""
import argparse
import json
from pathlib import Path

import bing_indexnow as ix
from audit_indexability import audit, netlify_headers, sitemap_urls

ROOT = Path(__file__).resolve().parents[1]
# Somente classificação do relatório. Uma rota desconhecida exige revisão.
OUTSIDE = {
    '/atacado/', '/autenticidade/', '/business-desk/', '/contato/', '/entregas/',
    '/equipe/', '/perguntas-frequentes/', '/politica-editorial/', '/privacidade',
    '/sobre/', '/termos', '/varejo/',
    '/conteudos/atacado-rio-como-avaliar-fornecedor/',
    '/conteudos/como-consultar-disponibilidade-marcas/',
    '/conteudos/como-verificar-procedencia-canais-oficiais/',
    '/conteudos/peptideos-o-que-sao/',
}


def classify(mapped, monitored):
    outside = mapped - monitored
    reviewed = {p for p in outside if p in OUTSIDE or p.startswith('/marcas/')}
    return {
        'sitemap': len(mapped),
        'monitoradas': sorted(monitored),
        'ausentes_do_sitemap': sorted(ix.PATHS - mapped),
        'fora_do_escopo': sorted(reviewed),
        'revisar_sem_incluir': sorted(outside - reviewed),
    }


def coverage(site, policy):
    ix.check(policy['origin'] == ix.SITE, 'Origem incorreta')
    inventory = audit(site, policy, live=False)
    ix.check(inventory['status'] == 'PASS', 'Revisar scripts/audit_indexability.py localmente')
    manifest = (site / 'manifest-local.json').read_bytes()
    hashes = json.loads(manifest)['files']
    headers = (site / '_headers').read_bytes()
    ix.check(ix.digest(headers) == hashes['_headers'], 'Divergência no manifesto de cabeçalhos')
    rules = headers.decode()
    sitemap = (site / 'sitemap.xml').read_bytes()
    ix.check(ix.digest(sitemap) == hashes['sitemap.xml'], 'Divergência no sitemap')
    mapped = {url.removeprefix(ix.SITE) for url in sitemap_urls(sitemap.decode())}

    def read_local(path):
        # Somente os caminhos fixos solicitados por snapshot, nunca um loc arbitrário.
        name = path[1:] + ('index.html' if path.endswith('/') else '')
        data = (site / name).read_bytes()
        ix.check(len(data) <= 2_000_000, 'Arquivo muito grande ' + path)
        return data, ','.join(netlify_headers(rules, path))

    state, changes = ix.snapshot(read_local, {})
    ix.check(not changes and (site / 'manifest-local.json').read_bytes() == manifest,
             'A referência local mudou')
    return classify(mapped, set(state['pages']))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--site', type=Path, default=ROOT / 'site')
    parser.add_argument('--policy', type=Path, default=ROOT / 'content/indexability-policy.json')
    args = parser.parse_args()
    result = coverage(args.site, json.loads(args.policy.read_bytes()))
    print(json.dumps(result, ensure_ascii=False, indent=2))
    if result['ausentes_do_sitemap'] or result['revisar_sem_incluir']:
        raise SystemExit(1)
