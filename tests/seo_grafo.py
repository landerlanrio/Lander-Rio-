#!/usr/bin/env python3
"""Check this site's static links, fragments, indexing policy and JSON-LD offline.

Usage: python3 -B tests/seo_grafo.py [path/to/site]
Only local files are read. No HTTP calls, JS execution or search-engine requests.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from collections import Counter, defaultdict, deque
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
from xml.etree import ElementTree as ET

# Reuse the same reviewed interpretation of robots, header rules and sitemap policy.
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from audit_indexability import audit, sitemap_urls


class Page(HTMLParser):
    def __init__(self, text):
        super().__init__(convert_charrefs=True)
        self.ids = Counter()
        self.links = []
        self.meta = defaultdict(list)
        self.blocks = defaultdict(list)
        self.block = ''
        self.footer = self.main = self.svg = 0
        self.feed(text)
        self.close()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'footer':
            self.footer += 1
        if tag == 'main':
            self.main += 1
        if tag == 'svg':
            self.svg += 1
        if a.get('id'):
            self.ids[a['id']] += 1
        if tag == 'a' and a.get('name') and a['name'] != a.get('id'):
            self.ids[a['name']] += 1
        rel = (a.get('rel') or '').lower().split()
        if tag in ('a', 'area') and 'href' in a:
            self.links.append(((a['href'] or '').strip(), self.footer, self.main, 'nofollow' in rel))
        if tag == 'meta':
            key = (a.get('name') or a.get('property') or '').lower()
            self.meta[key].append((a.get('content') or '').strip())
        if tag == 'link' and 'canonical' in rel:
            self.meta['canonical'].append(a.get('href') or '')
        if (tag in ('h1', 'title') and not self.svg) or (tag == 'script' and a.get('type') == 'application/ld+json'):
            self.block = tag
            self.blocks[tag].append('')

    def handle_data(self, data):
        if self.block:
            self.blocks[self.block][-1] += data

    def handle_endtag(self, tag):
        if tag == 'footer':
            self.footer = max(0, self.footer - 1)
        if tag == 'main':
            self.main = max(0, self.main - 1)
        if tag == 'svg':
            self.svg = max(0, self.svg - 1)
        if tag == self.block:
            self.block = ''


def distances(graph, allowed):
    """Shortest paths through indexable HTML only, excluding self and nofollow edges."""
    result = {'/': 0}
    queue = deque(['/'])
    while queue:
        start = queue.popleft()
        for end in graph[start] & allowed:
            if end not in result:
                result[end] = result[start] + 1
                queue.append(end)
    return result


def structure(page, url, urls, errors, notes, types, lastmod):
    """Check links and identity of graph nodes, without inferring ranking eligibility."""
    kinds = set()
    def issue(reason):
        errors.append([url, reason])

    for block in page.blocks['script']:
        try:
            data = json.loads(block)
            nodes = data if isinstance(data, list) else data.get('@graph', [data])
            if not isinstance(nodes, list) or any(not isinstance(n, dict) for n in nodes):
                raise ValueError('invalid @graph')
        except (ValueError, AttributeError):
            issue('JSON-LD inválido')
            continue
        for node in nodes:
            name = node.get('@type')
            labels = name if isinstance(name, list) else [name]
            labels = {t for t in labels if isinstance(t, str)}
            kinds.update(labels)
            types.update(labels)
            if any(t.endswith('Page') or t in ('Article', 'WebApplication') for t in labels):
                for key in ('url', '@id', 'mainEntityOfPage'):
                    ref = node.get(key)
                    if isinstance(ref, dict):
                        ref = ref.get('@id')
                    if isinstance(ref, str) and urljoin(url, ref).split('#')[0] != url:
                        issue(f"URL divergente em {name}.{key}")
                if str(node.get('dateModified', '9999'))[:10] < str(node.get('datePublished', ''))[:10]:
                    issue('Data de alteração anterior à publicação')
                if lastmod and node.get('dateModified') and str(node['dateModified'])[:10] != lastmod[:10]:
                    notes.append([url, f'Conferir {name}.dateModified e lastmod do mapa'])
            if 'Article' in labels and not node.get('author'):
                notes.append([url, 'Artigo sem autoria estruturada'])
            if 'BreadcrumbList' in labels:
                items = node.get('itemListElement', [])
                if not isinstance(items, list) or not items or not all(isinstance(i, dict) for i in items):
                    issue('Trilha vazia ou inválida')
                    continue
                for i, item in enumerate(items, 1):
                    dest = item.get('item', url if i == len(items) else None)
                    if isinstance(dest, dict):
                        dest = dest.get('@id')
                    if item.get('position') != i or not isinstance(dest, str) or urljoin(url, dest) not in urls:
                        issue(f'Posição ou endereço inválido na trilha {i}')
                    elif i == len(items) and urljoin(url, dest) != url:
                        issue('Trilha termina em outra página')
    if not any(name.endswith('Page') for name in kinds):
        notes.append([url, 'Sem página descrita pelo JSON-LD'])
    if urlsplit(url).path != '/' and 'BreadcrumbList' not in kinds:
        notes.append([url, 'Sem trilha estruturada'])


def check(site):
    policy = json.loads((site.parent / 'content/indexability-policy.json').read_text(encoding='utf-8'))
    origin = policy['origin']
    host = urlsplit(origin).netloc
    policy_result = audit(site, policy, live=False)
    dates = {row.findtext('{*}loc'): row.findtext('{*}lastmod')
             for row in ET.parse(site / 'sitemap.xml').getroot()}
    errors = list(policy_result['errors'])
    errors.extend([r['path'], r['errors']] for r in policy_result['pages'] if r['errors'])
    notes, metadata = [], defaultdict(list)
    all_urls = {r['canonical'] for r in policy['pages']}
    if len(all_urls) != len(policy['pages']):
        errors.append('Canônicos repetidos na política')
    eligible = {urlsplit(r['canonical']).path for r in policy['pages'] if r['indexable']}
    pages, aliases, redirects = {}, {}, {}
    for r in policy['pages']:
        route = urlsplit(r['canonical']).path
        file = site / r['path']
        if file.is_file():
            pages[route] = Page(file.read_text(encoding='utf-8'))
        aliases['/' + r['path']] = route
        if route.endswith('/') and route != '/':
            aliases[route[:-1]] = route
    for rule in (site / '_redirects').read_text().splitlines():
        fields = rule.split()
        if len(fields) >= 3 and fields[0].startswith('/') and fields[2].startswith('3'):
            redirects[fields[0]] = fields[1]

    # /meu-treino/ is an app. Read the real hash router instead of ignoring all its anchors.
    router = (site / 'meu-treino/app.js').read_text()
    tabs_match = re.search(r'\bconst\s+pages\s*=\s*\[([^]]+)\]', router)
    tabs = set(re.findall(r"""['"]([\w-]+)['"]""", tabs_match[1])) if tabs_match and 'location.hash' in router else set()
    files = {'/' + x.relative_to(site).as_posix() for x in site.rglob('*') if x.is_file()}
    graphs = {k: defaultdict(set) for k in ('total', 'sem_rodape', 'conteudo_principal')}
    types, counts, canonical = Counter(), Counter(), Counter()
    for route, page in pages.items():
        url = origin + route
        canonical.update(page.meta['canonical'])
        blocked = any(re.search(r'\b(?:nofollow|none)\b', value, re.I)
                      for key in ('robots', 'googlebot') for value in page.meta[key])
        if route in eligible:
            for field, values in (('title', page.blocks['title']), ('h1', page.blocks['h1']),
                                  ('description', page.meta['description'])):
                if len(values) != 1 or not values[0].strip():
                    notes.append([route, f'Conferir {field}'])
                else:
                    metadata[field, ' '.join(values[0].casefold().split())].append(route)
            if page.meta['og:url'] != [url]:
                notes.append([route, 'Conferir og:url'])
            for img in page.meta['og:image']:
                image = urlsplit(urljoin(url, img))
                if image.netloc == host and unquote(image.path) not in files:
                    errors.append([route, 'Imagem social local ausente', image.path])
            structure(page, url, all_urls, errors, notes, types, dates.get(url))
        for raw, footer, main, nofollow in page.links:
            link = urlsplit(urljoin(url, raw))
            if link.netloc != host or link.scheme not in ('http', 'https'):
                continue
            counts['links_html_internos'] += 1
            dest, fragment = unquote(link.path or '/'), unquote(link.fragment)
            seen = set()
            while dest in redirects:
                if dest in seen:
                    errors.append([route, 'Ciclo de redirecionamento', raw])
                    break
                seen.add(dest)
                link = urlsplit(urljoin(origin + dest, redirects[dest]))
                dest, fragment = unquote(link.path), unquote(link.fragment) or fragment
            if link.netloc != host:
                continue
            if seen:
                counts['links_com_redirecionamento'] += 1
            dest = aliases.get(dest, dest)
            if dest not in pages:
                if dest in files:
                    counts['links_para_arquivos'] += 1
                else:
                    errors.append([route, 'Link sem destino local', raw])
                continue
            fragment = fragment.split(':~:text=')[0]
            if fragment and fragment.lower() != 'top':
                if dest == '/meu-treino/' and fragment in tabs:
                    counts['rotas_do_aplicativo'] += 1
                else:
                    counts['ancoras_html'] += 1
                    if pages[dest].ids[fragment] != 1:
                        errors.append([route, 'Âncora ausente ou ambígua', raw])
            if dest == route or blocked or nofollow or route not in eligible or dest not in eligible:
                continue
            graphs['total'][route].add(dest)
            if not footer:
                graphs['sem_rodape'][route].add(dest)
                if main:
                    graphs['conteudo_principal'][route].add(dest)

    for (field, _), routes in metadata.items():
        if len(routes) > 1:
            notes.append([field, 'Texto repetido', sorted(routes)])
    for url, number in canonical.items():
        if number > 1:
            errors.append([url, 'Canônico repetido', number])
    depth = {}
    incoming = defaultdict(set)
    for name, graph in graphs.items():
        reached = distances(graph, eligible)
        missed = sorted(eligible - reached.keys())
        depth[name] = {'cliques': dict(sorted(Counter(reached.values()).items())),
                       'distancia_maxima_alcancada': max(reached.values()), 'fora_do_percurso': missed}
        if name == 'total':
            for route in graph:
                for target in graph[route]:
                    incoming[target].add(route)
            if missed:
                notes.append(['Depende de passagem por páginas excluídas', missed])
    orphans = sorted(eligible - incoming.keys() - {'/'})
    if orphans:
        notes.append(['Sem origem elegível', orphans])
    return {
        'status': 'FAIL' if errors else 'PASS',
        'html': len(pages), 'elegiveis': len(eligible), 'excluidas': len(pages) - len(eligible),
        'canonicos_distintos': len(canonical), 'sitemap': len(sitemap_urls((site / 'sitemap.xml').read_text())),
        'tipos_json_ld_elegiveis': dict(sorted(types.items())), 'contagens': dict(counts),
        'orfas_entre_elegiveis': orphans, 'profundidade': depth,
        'origens_distintas': {url: len(incoming[url]) for url in sorted(eligible)},
        'origens_no_conteudo_principal': {
            url: sum(url in links for links in graphs['conteudo_principal'].values()) for url in sorted(eligible)
        },
        'erros': errors, 'avisos': notes,
        'escopo': 'HTML local, sem executar scripts. Profundidade a partir da página inicial apenas por URLs elegíveis. Não verifica indexação real.'
    }


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('site', nargs='?', type=Path, default=Path(__file__).resolve().parents[1] / 'site')
    try:
        result = check(args.parse_args().site)
    except (OSError, ValueError, ET.ParseError, KeyError) as exc:
        result = {'status': 'FAIL', 'erros': [str(exc)]}
    print(json.dumps(result, ensure_ascii=False, indent=2))
    sys.exit(int(result['status'] != 'PASS'))
