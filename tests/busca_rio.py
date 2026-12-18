"""Regressão das 80 consultas e de seus destinos. Playwright, somente arquivos locais."""
import json
import mimetypes
import os
from collections import defaultdict
from pathlib import Path
from urllib.parse import urlsplit, unquote
from playwright.sync_api import sync_playwright

SITE = (Path(__file__).resolve().parents[1] / 'site').resolve()
ORIGIN = 'https://landerrio.com.br'
HUBS = ['/', '/conteudos/', '/enciclopedia/', '/enciclopedia/cadernos/']
SEARCH = json.loads(Path(__file__).with_name('busca-80.json').read_text())
SAMPLE = {'calistenia barra da tijuca', 'calculadora 1rm', 'calculadora de proteínas por peso'}
assert len(SEARCH) == 80 and SAMPLE <= set(SEARCH)


def run(browser, width, height):
    errors = []
    device = width < 600
    context = browser.new_context(viewport=dict(width=width, height=height), is_mobile=device,
                                  has_touch=device, locale='pt-BR', service_workers='block',
                                  reduced_motion='reduce', timezone_id='America/Sao_Paulo')

    def intercept(route):
        request = route.request
        url = urlsplit(request.url)
        f = (SITE / unquote(url.path).lstrip('/')).resolve()
        if f.is_dir():
            f = f / 'index.html'
        if (request.method != 'GET' or url.scheme != 'https' or url.netloc != 'landerrio.com.br'
                or SITE not in f.parents or not f.is_file()):
            errors.append((url.netloc, url.path, request.method))
            return route.abort()
        return route.fulfill(path=str(f), content_type=mimetypes.guess_type(f)[0] or 'application/octet-stream')

    context.route('**/*', intercept)
    page = context.new_page()
    page.set_default_timeout(6000)
    page.on('pageerror', lambda e: errors.append(str(e)))
    grouped = defaultdict(set)
    for href in SEARCH.values():
        path, anchor = href.split('#')
        grouped[path].add(anchor)
    hits = 0
    for hub in HUBS:
        page.goto(ORIGIN + hub)
        deny = page.locator('[data-choice=denied]')
        if deny.is_visible():
            deny.click()
        home = hub == '/'
        if home:
            page.locator('.search-toggle').click()
        query = page.locator('#site-query' if home else '#ed-query')
        assert query.is_visible()
        before = len(errors)
        if home:
            for phrase, href in [('treino', '/treino/'),('frete', '/entregas/'),('calistenia', '/conteudos/calistenia-rio-de-janeiro/'),('dieta','/dieta/')]:
                query.fill(phrase)
                assert page.locator(f'#search-dialog .search-links a[href="{href}"]:not([hidden])').count() == 1, phrase
            query.fill('calistenia barra da tijuca')
            page.locator('[data-scope="marcas"]').click()
            assert not page.locator('#search-dialog .search-links a:not([hidden])').count()
            page.locator('[data-scope="leituras"]').click()
            assert page.locator('#search-dialog .search-links a:not([hidden])').first.get_attribute('href') == SEARCH['calistenia barra da tijuca']
            page.locator('[data-scope="todos"]').click()
        # Run real input events and inspect the rendered link after each event.
        results = query.evaluate("""(input,terms) => terms.map(term=>{
          input.value=term;
          input.dispatchEvent(new Event('input',{bubbles:true}));
          const first=document.querySelector(input.id==='site-query'?'#search-dialog .search-links a:not([hidden])':'#ed-results a');
          return [first?.getAttribute('href'), Boolean(first?.getClientRects().length),
            document.documentElement.scrollWidth<=innerWidth+1];
        })""", list(SEARCH))
        if home:
            print(f'HOME {width} · {sum(result==[href,True,True] for href,result in zip(SEARCH.values(),results))}/80 destinos exatos',flush=True)
        for (term, href), result in zip(SEARCH.items(), results, strict=True):
            assert result == [href, True, True], (width, hub, term, href, result)
            hits += 1
        assert len(errors) == before
        query.press('Escape')
        if home:
            page.wait_for_function("!document.querySelector('#search-dialog').open && document.querySelector('#site-query').value===''")
        assert query.input_value() == ''
        if home or hub == '/conteudos/':
            for term in sorted(SAMPLE):
                if home:
                    page.locator('.search-toggle').click()
                query.fill(term)
                first = page.locator('#search-dialog .search-links a:not([hidden])' if home else '#ed-results a').first
                assert first.get_attribute('href') == SEARCH[term]
                query.press('ArrowDown')
                assert first.evaluate('a=>a===document.activeElement')
                first.press('Enter')
                page.wait_for_url(ORIGIN + SEARCH[term])
                assert page.locator('#' + SEARCH[term].split('#')[1]).is_visible()
                page.goto(ORIGIN + hub)
    for path, anchors in grouped.items():
        page.goto(ORIGIN + path)
        assert page.locator('link[rel="canonical"]').get_attribute('href') == ORIGIN + path
        for anchor in anchors:
            target = page.locator('#' + anchor)
            assert target.count() == 1 and target.is_visible(), (width, path, anchor)
    assert not errors, errors
    context.close()
    print(f'PASS {width}×{height} · {hits} buscas em {len(HUBS)} acervos · {len(grouped)} rotas · '
          f'{sum(map(len,grouped.values()))} seções · {2*len(SAMPLE)} navegações por teclado · sem saída externa', flush=True)


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), headless=True)
        for dims in [(320, 568), (390, 844), (1440, 900)]:
            run(browser, *dims)
        browser.close()
