#!/usr/bin/env python3
"""IndexNow para a produção da LANDERLAN RIO. Sem --submit, apenas simulação."""
import argparse
from hashlib import sha256
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.request import HTTPRedirectHandler, Request, build_opener
from urllib.robotparser import RobotFileParser
import xml.etree.ElementTree as ET

HOST = 'landerrio.com.br'
SITE = 'https://' + HOST
KEY = 'ee04838a99164bf181054ba5d9b8210a'  # Token público hospedado no site
MAX_BATCH = 10
RADAR = '/radar-performance/'
CALISTHENICS = '/conteudos/calistenia-rio-de-janeiro/'
# Novos temas entram após revisão editorial. Nunca incluir marcas ou áreas pessoais.
PATHS = {'/', '/dieta/', '/treino/', '/ferramentas/', '/conteudos/', RADAR, CALISTHENICS,
         '/enciclopedia/', '/enciclopedia/metodologia/', '/enciclopedia/cadernos/'}
for section, slugs in {
    'ferramentas': 'custo-da-proteina ficha-de-treino-pdf',
    'conteudos': '''como-organizar-semana-treino diario-de-treino-como-registrar
        rir-o-que-significa academia-lotada-organizar-treino planejar-compras-refeicoes-semana
        alimento-cru-cozido-registro como-ler-ficha-treino acompanhar-progresso-treino
        descanso-entre-series-hipertrofia''',
    'enciclopedia/cadernos': '''alavancas-no-agachamento carboidrato-e-sessao-de-forca
        confiabilidade-do-teste-de-forca forca-e-longevidade hipertrofia-regional
        imc-e-composicao-corporal pausas-no-tempo-sentado percepcao-de-recuperacao
        relogio-e-calorias retorno-ao-esporte sono-em-viagem unidades-motoras'''
}.items():
    PATHS.update(f'/{section}/{slug}/' for slug in slugs.split())

# Conteúdo já publicado na admissão do Radar (16af5295). Sem histórico,
# a mera ampliação da lista não deve simular uma edição deste artigo.
REVIEWED_CONTENT = {
    # Guia público de 18/12. A inclusão do conteúdo atual não é uma alteração.
    CALISTHENICS: '05ae23aae3f19343ec30c0be1a23cfc02831a6cb937a6341275f25472fe3f6e5',
    RADAR: '8bf728c7439fc5d736442d245525b197f07463742864f284519b78e3d57dd24a',
}


def check(ok, message):
    if not ok:
        raise ValueError(message)


def digest(data):
    return sha256(data).hexdigest()


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def download(path):
    url = SITE + path
    req = Request(url, headers={'User-Agent': 'LanderRio-IndexNow/1.0'})
    with build_opener(NoRedirect).open(req, timeout=15) as response:
        check(response.status == 200 and response.url == url, 'Resposta inválida ' + path)
        raw = response.read(2_000_001)
        check(len(raw) <= 2_000_000, 'Arquivo muito grande ' + path)
        if path.endswith('/'):
            check(response.headers.get_content_type() == 'text/html', 'Tipo inesperado ' + path)
        return raw, ','.join(response.headers.get_all('X-Robots-Tag', []))


class Page(HTMLParser):
    excluded = {'nav', 'footer', 'script', 'style', 'template', 'noscript', 'aside', 'menu'}

    def __init__(self, *, skip_form_text=False):
        super().__init__()
        self.skip_form_text = skip_form_text
        self.form_depth = 0
        self.title, self.description, self.text, self.canonical, self.directives = [], [], [], [], []
        self.main = self.in_title = False
        self.count = 0
        self.stack = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in self.excluded:
            self.stack.append(tag)
        if self.stack:
            return
        if tag == 'main':
            self.main = True
            self.count += 1
        elif tag == 'title':
            self.in_title = True
        elif tag == 'form' and self.skip_form_text:
            self.form_depth += 1
        elif tag == 'link' and 'canonical' in (attrs.get('rel') or '').lower().split():
            self.canonical.append(attrs.get('href'))
        elif tag == 'meta':
            name = (attrs.get('name') or '').lower()
            if name in ('robots', 'bingbot', 'msnbot'):
                self.directives.append(attrs.get('content') or '')
            if name == 'description':
                self.description.append(attrs.get('content') or '')

    def handle_endtag(self, tag):
        if self.stack:
            if self.stack[-1] == tag:
                self.stack.pop()
        elif tag == 'main':
            self.main = False
        elif tag == 'title':
            self.in_title = False
        elif tag == 'form' and self.form_depth:
            self.form_depth -= 1

    def handle_data(self, data):
        if not self.stack:
            if self.in_title:
                self.title.append(data)
            elif self.main and not self.form_depth:
                self.text.append(data)


def fingerprint(raw, headers, url):
    # No Radar, rótulos de inscrição não fazem parte do texto do artigo.
    # Continuar lendo todas as diretivas, inclusive dentro do formulário.
    page = Page(skip_form_text=(url == SITE + RADAR))
    page.feed(raw.decode('utf-8-sig'))
    page.close()
    check(page.canonical == [url], 'Canonical divergente ' + url)
    rules = ' '.join([headers] + page.directives)
    check(not re.search(r'\b(noindex|none)\b', rules, re.I), 'Indexação bloqueada ' + url)
    parts = [' '.join(' '.join(items).split()) for items in (page.title, page.description, page.text)]
    check(all(parts) and page.count == 1 and not page.main and not page.stack and not page.form_depth,
          'HTML incompleto ' + url)
    return digest('\n'.join(parts).encode())


# Netlify strips these two source-only attributes from this exact editorial form.
# Reconstruct only the manifest input; a changed body still fails the exact hash.
RADAR_FORM_SERVED = (
    b"<form action='/radar-performance/recebido/' class='radar-form' "
    b"id='radar-form' method='post' name='radar_interest_v15'>"
)
RADAR_FORM_SOURCE = RADAR_FORM_SERVED[:-1] + (
    b" data-netlify='true' netlify-honeypot='website'>"
)


def matches_manifest(path, raw, expected):
    if digest(raw) == expected:
        return True
    if path != RADAR or raw.count(RADAR_FORM_SERVED) != 1:
        return False
    return digest(raw.replace(RADAR_FORM_SERVED, RADAR_FORM_SOURCE, 1)) == expected


# Conferência editorial de 20/12. A execução 50678691541 registrou os
# 22 caminhos e as assinaturas do conteúdo depois de verificar o manifesto.
# A revisão vale somente para estes textos publicados, inclusive os 4 adiados.
REVIEW_GUIDES = frozenset({
    '/conteudos/', '/conteudos/academia-lotada-organizar-treino/',
    '/conteudos/acompanhar-progresso-treino/', '/conteudos/alimento-cru-cozido-registro/',
    '/conteudos/como-ler-ficha-treino/', '/conteudos/como-organizar-semana-treino/',
    '/conteudos/descanso-entre-series-hipertrofia/', '/conteudos/diario-de-treino-como-registrar/',
    '/conteudos/planejar-compras-refeicoes-semana/', '/conteudos/rir-o-que-significa/',
})
REVIEW_TOOLS = frozenset({
    '/enciclopedia/cadernos/alavancas-no-agachamento/',
    '/enciclopedia/cadernos/carboidrato-e-sessao-de-forca/',
    '/enciclopedia/cadernos/confiabilidade-do-teste-de-forca/',
    '/enciclopedia/cadernos/imc-e-composicao-corporal/',
    '/enciclopedia/cadernos/unidades-motoras/',
    '/ferramentas/ficha-de-treino-pdf/', RADAR, '/treino/',
})
REVIEW_OTHER = frozenset({'/', '/dieta/', '/ferramentas/', '/ferramentas/custo-da-proteina/'})
REVIEW_DIGEST = 'ea7601c2a82e41e9942ca339795b42084c2f5e4f847a0840707d88b3df834d20'

# 22/12: deploy 6b29bbe75c206ffe76b0c777. Mesmas 22 rotas, com a edição
# do LANDER NEWS em / e o arredondamento em /dieta/. A execução 50679410318
# já notificou os dez guias. A nova assinatura só permite retomar as 12 restantes.
RESUME_DIGEST = 'debf4323c1abf0874a16b28c4d03d3b91d80875229bc3177c8ccd2e25568e167'


def reviewed_stage(current, old, changed):
    """Apenas uma etapa conferida por execução. Preservar o histórico das demais."""
    paths = {url.removeprefix(SITE) for url in changed}
    reviewed = REVIEW_GUIDES | REVIEW_TOOLS | REVIEW_OTHER
    error = 'Lote amplo, revisar manualmente'
    check(set(current) == PATHS and len(current) == 33 and len(paths) < len(current), error)
    check(paths in (reviewed, REVIEW_TOOLS | REVIEW_OTHER), error)
    check(reviewed <= current.keys(), error)
    content = '\n'.join(p + ' ' + current[p]['content'] for p in sorted(reviewed))
    signature = digest(content.encode())
    resuming = paths == (REVIEW_TOOLS | REVIEW_OTHER)
    check(signature == REVIEW_DIGEST or (resuming and signature == RESUME_DIGEST), error)
    selected = REVIEW_GUIDES if paths == reviewed else REVIEW_TOOLS
    deferred = paths - selected
    # Nunca registrar como notificado o que ainda não saiu. Sem histórico,
    # o Radar usará a referência editorial da primeira admissão no próximo ciclo.
    for path in deferred:
        if path in old:
            current[path] = old[path]
        else:
            del current[path]
    print('Revisão editorial. Mudanças verificadas:', len(paths), 'Adiado para nova leitura:', len(deferred))
    return [SITE + p for p in sorted(selected)]


def snapshot(fetch, old):
    manifest = fetch('/manifest-local.json')[0]
    files = json.loads(manifest)['files']

    def verified(path, filename):
        raw, tags = fetch(path)
        check(matches_manifest(path, raw, files[filename]), 'Divergência no manifesto ' + path)
        return raw, tags

    keyfile = KEY + '.txt'
    check(verified('/' + keyfile, keyfile)[0].decode().strip() == KEY, 'Chave inválida')
    robots = RobotFileParser()
    robots.parse(verified('/robots.txt', 'robots.txt')[0].decode().splitlines())
    xml = ET.fromstring(verified('/sitemap.xml', 'sitemap.xml')[0])
    urls = [elem.text for elem in xml.findall('{*}url/{*}loc')]
    check(len(set(urls)) == len(urls) and SITE + '/' in urls, 'Mapa inválido')
    current, changed = {}, []
    for path in sorted(PATHS):
        url = SITE + path
        if url not in urls:
            continue
        check(robots.can_fetch('bingbot', url), 'Bingbot bloqueado ' + url)
        filename = path[1:] + 'index.html'
        previous = old.get(path)
        if previous and previous['file'] == files[filename]:
            current[path] = previous
            continue
        raw, tags = verified(path, filename)
        content = fingerprint(raw, tags, url)
        current[path] = {'file': files[filename], 'content': content}
        baseline = previous['content'] if previous else REVIEWED_CONTENT.get(path)
        if old and content != baseline:
            changed.append(url)
    check(fetch('/manifest-local.json')[0] == manifest, 'Publicação alterada durante a leitura')
    if len(changed) > MAX_BATCH:
        print('Conferência pública:', len(changed), 'alterações em', len(current), 'páginas.')
        for url in changed:
            path = url.removeprefix(SITE)
            print('Revisar', path, current[path]['content'])
        changed = reviewed_stage(current, old, changed)
    check(len(changed) <= MAX_BATCH and len(changed) < len(current), 'Lote amplo, revisar manualmente')
    return {'schema': 1, 'pages': current}, changed


def notify(urls):
    payload = {'host': HOST, 'key': KEY, 'keyLocation': SITE + '/' + KEY + '.txt', 'urlList': urls}
    req = Request('https://api.indexnow.org/indexnow', data=json.dumps(payload).encode(),
                  headers={'Content-Type': 'application/json; charset=utf-8'})
    with build_opener(NoRedirect).open(req, timeout=25) as response:
        return response.status


def save(path, state):
    temp = path.with_name(path.name + '.tmp')
    temp.write_text(json.dumps(state, sort_keys=True, indent=2) + '\n', encoding='utf-8')
    temp.replace(path)


def run(path, submit=False, local=None):
    check(not (submit and local), 'A referência local não pode ser enviada')
    fetch = download
    if local:
        check(not path.exists(), 'Estado de referência existente')
        site, aux = local
        def fetch(route):
            file = site / route[1:] / 'index.html' if route.endswith('/') else aux / route[1:]
            return file.read_bytes(), ''
    old = {}
    if path.exists():
        state = json.loads(path.read_bytes())
        check(state.get('schema') == 1 and '/' in state['pages'], 'Estado inválido')
        check('pending' not in state, 'Envio anterior incerto. Verificar o recibo antes de prosseguir.')
        old = state['pages']
    new, urls = snapshot(fetch, old)
    print('Páginas monitoradas', len(new['pages']), 'Alterações', len(urls), *urls, sep='\n')
    if submit and urls:
        # A tarefa deve persistir este arquivo mesmo em caso de falha de rede.
        save(path, {**new, 'pending': urls})
        status = notify(urls)
        check(status in (200, 202), f'IndexNow HTTP {status}')
        new['receipt'] = {'status': status, 'urls': urls}
        print('IndexNow HTTP', status, 'sem confirmação de indexação')
    if submit or local:
        save(path, new)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--state', required=True, type=Path)
    action = parser.add_mutually_exclusive_group()
    action.add_argument('--submit', action='store_true')
    action.add_argument('--init-local', nargs=2, type=Path, metavar=('SITE', 'AUX'))
    args = parser.parse_args()
    run(args.state, args.submit, args.init_local)

