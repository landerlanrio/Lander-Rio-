"""Testa as três contas locais, inclusive as alternativas de leitura sem JavaScript."""
import mimetypes
import os
import re
from pathlib import Path
from urllib.parse import unquote, urlsplit

from playwright.sync_api import sync_playwright

SITE = (Path(__file__).resolve().parents[1] / 'site').resolve()
ORIGIN = 'https://landerrio.com.br'
WIDTHS = [(320, 568), (390, 844), (1440, 900)]
TEMPO = '/conteudos/calistenia-rio-de-janeiro/#tempo'
PROTEINA = '/dieta/#proteina-por-peso'
FORCA = '/enciclopedia/cadernos/confiabilidade-do-teste-de-forca/#calculadora-1rm'


def capture(panel, width, name):
    directory = os.getenv('GUIAS_CAPTURAS')
    if directory:
        panel.screenshot(path=Path(directory) / f'{width}-{name}.png', animations='disabled')


def layout(page, panel):
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), page.url
    assert panel.evaluate('e => e.scrollWidth <= e.clientWidth + 1'), page.url


def time_budget(page, panel, width):
    fields = [panel.locator(key) for key in ('#janela', '#trajeto', '#margem')]
    output = panel.locator('output')
    assert output.inner_text().endswith('· 20 min')
    for total, travel, buffer, expected in [
        ('75', '20', '10', '· 45 min'),
        ('60', '0', '10', '· 50 min'),
        ('30', '25', '5', 'Sem tempo livre'),
        ('30', '25', '10', 'Sem tempo livre'),
        ('1440', '0', '0', '· 1440 min'),
    ]:
        for field, value in zip(fields, [total, travel, buffer]):
            field.fill(value)
        assert expected in output.inner_text(), output.inner_text()
        assert panel.locator('[aria-invalid=true]').count() == 0
        layout(page, panel)
    for field, value in [(0, ''), (0, '0'), (1, '-1'), (1, '2.5'), (2, '1441')]:
        fields[field].fill(value)
        assert fields[field].get_attribute('aria-invalid') == 'true'
        assert 'minutos inteiros' in output.inner_text()
        layout(page, panel)
        fields[field].fill('10')
    fields[0].fill('')
    panel.locator('button').click()
    assert [field.input_value() for field in fields] == ['60', '30', '10']
    assert fields[0].evaluate('e => e === document.activeElement')
    assert panel.locator('[aria-invalid=true]').count() == 0
    assert output.inner_text().endswith('· 20 min')
    capture(panel, width, 'tempo-rio')


def two_inputs(page, panel, width, name, cases):
    first, second = panel.locator('input').all()
    calculate, clear = panel.locator('button').all()
    output = panel.locator('output')
    for index, (a, b, expected) in enumerate(cases):
        first.fill(a)
        second.fill(b)
        assert output.inner_text() == '', 'Resultado anterior permaneceu após editar um campo'
        assert panel.locator('[aria-invalid=true]').count() == 0
        if index % 2:
            second.press('Enter')
        else:
            calculate.click()
        text = output.inner_text()
        # Nos casos inválidos, o inteiro indica qual campo deve receber o foco.
        if isinstance(expected, int):
            assert text.startswith('Informe'), (a, b, text)
            assert panel.locator('input[aria-invalid=true]').count() == 1
            invalid = (first, second)[expected]
            assert invalid.evaluate('e => e.matches("[aria-invalid=true]:focus")')
        else:
            assert re.search(r'(?<![\d,])' + re.escape(expected), text), (a, b, text)
            assert panel.locator('[aria-invalid=true]').count() == 0
        layout(page, panel)
        if index == 0:
            capture(panel, width, name)
    clear.click()
    assert first.input_value() == second.input_value() == output.inner_text() == ''
    assert first.evaluate('e => e === document.activeElement')
    assert panel.locator('[aria-invalid=true], [aria-errormessage]').count() == 0


def protein(page, panel, width):
    two_inputs(page, panel, width, 'proteina-por-peso', [
        ('112,5', '75.0', '1,5 g/kg'), ('112.5', '75,0', '1,5 g/kg'),
        ('0', '80', '0 g/kg'), ('1', '3', '0,33 g/kg'), ('0.01', '70', 'menos de 0,01 g/kg'),
        ('', '75', 0), ('12', '0', 1), ('12', '-8', 1), ('1e2', '75', 0),
        ('1,000', '80', 0), ('1000', '50', 0), ('20', '1000', 1), ('20', '80', '0,25 g/kg'),
    ])


def strength(page, panel, width):
    two_inputs(page, panel, width, 'calculadora-1rm', [
        ('80', '5', '90 kg'), ('82,5', '5', '92,8 kg'), ('82.5', '5', '92,8 kg'),
        ('70', '2', '72 kg'), ('90', '10', '120 kg'), ('80', '1', 1), ('80', '11', 1),
        ('80', '3,5', 1), ('80', '', 1), ('', '4', 0), ('1e2', '4', 0), ('0', '4', 0),
        ('-55', '4', 0), ('3.5.3', '4', 0), ('1000', '4', 0),
    ])


def stored(page):
    # O consentimento da página pode existir antes de usar a ferramenta.
    return page.context.cookies(), page.evaluate(
        'JSON.stringify([localStorage, sessionStorage, window.dataLayer])'
    )


def visit(browser, width, height, js):
    errors, requests = [], []
    context = browser.new_context(
        viewport={'width': width, 'height': height}, locale='pt-BR', offline=True,
        java_script_enabled=js, service_workers='block', is_mobile=width < 600,
        has_touch=width < 600, reduced_motion='reduce',
    )

    def intercept(route):
        request = route.request
        url = urlsplit(request.url)
        requests.append((request.method, url.path))
        if (url.scheme, url.netloc, request.method) != ('https', 'landerrio.com.br', 'GET'):
            errors.append(('saída inesperada', url.hostname, request.method))
            return route.abort()
        file = SITE / unquote(url.path).lstrip('/')
        file = (file / 'index.html' if file.is_dir() else file).resolve()
        if SITE not in file.parents or not file.is_file():
            errors.append(('arquivo ausente ou fora do site', url.path))
            return route.abort()
        return route.fulfill(path=file, content_type=mimetypes.guess_type(file)[0] or 'application/octet-stream')

    context.route('**/*', intercept)
    page = context.new_page()
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('websocket', lambda socket: errors.append('WebSocket inesperado'))
    page.set_default_timeout(5000)
    for path, selector, fallback, text, test in [
        (TEMPO, '#tempo-rio', '#tempo-rio + noscript p', '60 − 30 − 10 = 20', time_budget),
        (PROTEINA, '#conta-proteina', '#proteina-por-peso + p', 'divida os gramas', protein),
        (FORCA, '#rm-dados', '#calculadora-1rm .rm-exemplo', '90 kg', strength),
    ]:
        page.goto(ORIGIN + path)
        if js and page.locator('[data-choice=denied]').first.is_visible():
            page.locator('[data-choice=denied]').first.click()
        page.evaluate('document.fonts.ready')
        panel = page.locator(selector)
        assert panel.count() == 1 and panel.is_visible() == js, path
        if js:
            panel.scroll_into_view_if_needed()
            layout(page, panel)
            assert panel.locator('output[aria-live=polite]').count() == 1
            assert panel.locator('button:not([type=button])').count() == 0
            before, start = stored(page), len(requests)
            test(page, panel, width)
            assert page.url == ORIGIN + path
            assert stored(page) == before, f'{selector} alterou armazenamento ou eventos'
            assert not requests[start:], (selector, requests[start:])
        else:
            manual = page.locator(fallback)
            assert manual.is_visible() and text in manual.inner_text(), path
            layout(page, manual)
        assert not errors, errors
    context.close()
    assert not errors, errors
    print(f'PASS {width}×{height} JS={js} · tempo, proteína e 1RM · sem saída externa', flush=True)


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            headless=True, executable_path=os.getenv('CHROMIUM') or pw.chromium.executable_path,
            args=['--disable-background-networking', '--host-resolver-rules=MAP * ~NOTFOUND'],
        )
        for size in WIDTHS:
            for enabled in (True, False):
                visit(browser, *size, enabled)
        browser.close()
