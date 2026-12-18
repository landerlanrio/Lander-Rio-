"""Regressão dos guias. O Chromium recebe arquivos locais e bloqueia qualquer saída."""
from pathlib import Path
from urllib.parse import urlsplit, unquote
import json
import mimetypes
import os
from playwright.sync_api import sync_playwright

SITE = (Path(__file__).resolve().parents[1] / 'site').resolve()
ORIGIN = 'https://landerrio.com.br'
HUB = '/conteudos/'
RIR = HUB + 'rir-o-que-significa/'
FICHA = HUB + 'como-ler-ficha-treino/'
DIARIO = HUB + 'diario-de-treino-como-registrar/'
PDF = '/ferramentas/ficha-de-treino-pdf/'
URLS = [HUB, RIR, FICHA, DIARIO, PDF]
WIDTHS = [(320, 568), (390, 844), (1440, 900)]


def source(path):
    item = (SITE / unquote(path).lstrip('/')).resolve()
    assert SITE in item.parents
    return (item / 'index.html' if item.is_dir() else item)


def inspect_metadata(current, url):
    assert current.locator('h1').count() == 1
    assert current.locator('link[rel=canonical]').get_attribute('href') == ORIGIN + url
    title = current.title()
    description = current.locator('meta[name=description]').get_attribute('content')
    graph = json.loads(current.locator('script[type="application/ld+json"]').text_content())['@graph']
    types = {item['@type']: item for item in graph}
    web = types['CollectionPage' if url == HUB else 'WebPage']
    assert types['BreadcrumbList']['itemListElement'][-1]['item'] == web['url'] == ORIGIN + url
    assert web['name'] == title and web['description'] == description
    assert web['dateModified'] == '2026-12-17'
    assert current.locator('meta[property="og:description"]').get_attribute('content') == description
    assert current.locator('meta[name="twitter:description"]').get_attribute('content') == description
    if url in [RIR, FICHA, DIARIO]:
        article = types['Article']
        assert article['headline'] == current.locator('h1').inner_text().strip()
        assert article['dateModified'] == current.locator('time').get_attribute('datetime')
        assert article['isPartOf']['@id'] == ORIGIN + HUB + '#page'
        assert article['author']['name'] == current.locator('main [rel=author]').text_content().strip()
        assert article['author']['url'] == ORIGIN + current.locator('main [rel=author]').get_attribute('href')
        assert current.locator('main [aria-label="Navegação estrutural"] a[href="/conteudos/"]').is_visible()
        assert current.locator('main a[href="/politica-editorial/#contato-editorial"]').count() == 1
        assert current.locator('[data-cta=tool-training][href="/treino/"]').count() == 1
    elif url == HUB:
        items = web['mainEntity']['itemListElement']
        assert web['mainEntity']['numberOfItems'] == len(items)
        for path in [FICHA, DIARIO, RIR]:
            item = next(i for i in items if i['url'] == ORIGIN + path)
            assert current.locator(f'.ba-related-grid a[href="{path}"] strong').text_content() == item['name']
    else:
        assert web['mainEntity']['url'] == ORIGIN + current.locator('[data-cta=download-training-sheet]').get_attribute('href')
        assert source(PDF + 'ficha-de-treino.pdf').read_bytes().startswith(b'%PDF-')


def visit(browser, width, height, js):
    errors = []
    context = browser.new_context(viewport={'width': width, 'height': height}, locale='pt-BR',
        java_script_enabled=js, service_workers='block', is_mobile=width < 600, has_touch=width < 600,
        reduced_motion='reduce')

    def intercept(route):
        request = route.request
        parsed = urlsplit(request.url)
        if parsed.scheme != 'https' or parsed.netloc != 'landerrio.com.br' or request.method != 'GET':
            errors.append(('saída inesperada', parsed.hostname, request.method))
            return route.abort()
        path = source(parsed.path)
        if not path.is_file():
            errors.append(('ausente', parsed.path))
            return route.abort()
        return route.fulfill(path=str(path), content_type=mimetypes.guess_type(path)[0] or 'application/octet-stream')

    context.route('**/*', intercept)
    page = context.new_page()
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.set_default_timeout(5000)
    seen = set()

    def verify(path):
        page.wait_for_url(ORIGIN + path)
        page.wait_for_load_state('load')
        if js:
            page.evaluate('document.fonts.ready')
        parts = urlsplit(path)
        if parts.fragment:
            assert page.locator('#' + parts.fragment).is_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        if parts.path not in seen:
            inspect_metadata(page, parts.path)
            seen.add(parts.path)
        for href in page.locator('main a[href*="#"]').evaluate_all('(a)=>a.map(x=>x.href)'):
            target = urlsplit(href)
            if target.hostname == 'landerrio.com.br' and target.fragment:
                if (target.path, target.fragment) == ('/meu-treino/', 'movimentos'):
                    # A aba 3D usa o roteador do aplicativo, em vez de um id de elemento.
                    assert 'data-menu-page="movimentos"' in source(target.path).read_text()
                    assert 'LR.movimentosView' in source('/meu-treino/motion.js').read_text()
                else:
                    assert 'id="' + target.fragment + '"' in source(target.path).read_text(), href
        assert not errors, errors

    def follow(selector, path):
        link = page.locator(selector)
        assert link.get_attribute('href') == path
        link.click()
        verify(path)

    page.goto(ORIGIN + HUB)
    if js:
        page.locator('[data-choice=denied]').click()
    verify(HUB)
    if js:
        page.locator('#ed-query').fill('RIR 2')
        assert page.locator(f'#ed-results a[href="{RIR}"]').is_visible()
        page.locator('#ed-query').press('Escape')
        assert page.locator('#ed-query').input_value() == ''
    follow('#treinamento p a[href$="#exemplo"]', FICHA + '#exemplo')
    for path, answer in [(FICHA, '23'), (RIR, '19')]:
        if path == RIR:
            follow('#exemplo a[href$="#parte-2"]', RIR + '#parte-2')
            assert all('RIR ' + n in page.locator('article').text_content() for n in '0123')
        panel = page.locator('.lr-pratica')
        button = panel.locator('summary')
        assert button.bounding_box()['height'] >= 44
        button.focus()
        page.keyboard.press('Enter')
        assert answer in panel.locator('details[open] strong').inner_text()
        assert panel.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        capture = os.environ.get('GUIAS_CAPTURAS')
        if capture and js:
            panel.screenshot(path=str(Path(capture) / f'{width}-{path.strip("/").split("/")[-1]}.png'))
        follow('.lr-pratica a[data-cta=open-training-sheet]', PDF)
        assert page.locator('a[download][href$=".pdf"]').is_visible()
        assert page.locator('.sheet-example dd').all_text_contents()[2] == '10 / 9 / 8'
        page.emulate_media(media='print')
        assert page.locator('.sheet-page').is_visible() and not page.locator('#exemplo').is_visible()
        page.emulate_media(media='screen')
    follow('#exemplo a[href$="#papel-planilha"]', DIARIO + '#papel-planilha')
    assert '27' in page.locator('#papel-planilha + p + p').inner_text()
    assert page.locator('a[download][href$=".xlsx"]').is_visible()
    assert page.locator('a.lr-download[download][href$=".csv"]').is_visible()
    assert page.locator('.lr-resource-table tbody tr').count() == 2
    follow('main .lr-breadcrumbs a[href="/conteudos/"]', HUB)
    follow('#modelos p a[href$="#planilha"]', DIARIO + '#planilha')
    assert seen == set(URLS)
    assert not errors, errors
    context.close()
    print(f'PASS {width}×{height} JS={js} · {len(seen)} páginas · percurso, leitura e marcação · sem saída externa', flush=True)


if __name__ == '__main__':
    with sync_playwright() as pw:
        executable = os.environ.get('CHROMIUM') or pw.chromium.executable_path
        browser = pw.chromium.launch(headless=True, executable_path=executable, args=['--disable-background-networking'])
        for size in WIDTHS:
            for active in (True, False):
                visit(browser, *size, active)
        browser.close()
