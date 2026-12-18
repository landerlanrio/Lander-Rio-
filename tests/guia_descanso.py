"""Teste local. Execute python tests/guia_descanso.py [pasta-site] com Playwright e Chromium."""
import json
import os
import sys
import threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlsplit
from http.client import HTTPConnection
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SITE = (Path(sys.argv[1]) if len(sys.argv) > 1 else
        ROOT / "site").resolve()
BASE = "http://127.0.0.1"
DESTINATION = "/conteudos/descanso-entre-series-hipertrofia/"
RULES = [line.split() for line in (SITE / "_redirects").read_text().splitlines()]
ALIASES = ("/90", "/90/")
for alias in ALIASES:
    assert [rule for rule in RULES if rule and rule[0] == alias] == [[alias, DESTINATION, "302"]]
assert not any(rule and rule[0] in (DESTINATION, DESTINATION.rstrip("/")) for rule in RULES)

class StaticSite(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(SITE), **kwargs)

    def log_message(self, *args):
        pass

    def do_GET(self):
        current = urlsplit(self.path)
        if current.path in ALIASES:
            rule = next(row for row in RULES if row and row[0] == current.path)
            self.send_response(int(rule[2]))
            self.send_header("Location", rule[1] + ("?" + current.query if current.query else ""))
            self.end_headers()
            return
        if urlsplit(self.path).path == "/privacidade":
            self.path = "/privacidade.html"
        super().do_GET()

def intercept(route):
    """Só são permitidas leituras da cópia local, inclusive ao simular aceite."""
    request = route.request
    if request.url.startswith(BASE + "/") and request.method == "GET":
        return route.continue_()
    return route.abort()

def layout(page, selector, expected):
    page.evaluate("document.fonts.ready")
    page.wait_for_timeout(200)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    results = page.locator(selector).evaluate_all("""nodes => nodes
        .filter(el => el.getClientRects().length).map(el => {
            const {top, bottom, left, right, height} = el.getBoundingClientRect();
            const x=(left+right)/2;
            const exposed = [top+3, (top+bottom)/2, bottom-3].every(
                y => el.contains(document.elementFromPoint(x, y)));
            const ok = left>=0 && right<=innerWidth && height>=44 && exposed;
            return {label:el.textContent.trim().slice(0,30),top,bottom,ok};
        })""")
    assert len(results) == expected and all(r["ok"] for r in results), results
    return round(max(r["bottom"] for r in results))

def check(browser, width, height):
    context = browser.new_context(viewport=dict(width=width, height=height),
        is_mobile=width < 500, has_touch=width < 500,
        locale="pt-BR", timezone_id="America/Sao_Paulo", service_workers="block")
    context.route("**/*", intercept)
    page = context.new_page()
    page.set_default_timeout(4500)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    loaded = []
    page.on("request", lambda req: loaded.append(req.url))
    def enter(alias="/90/", suffix=""):
        response = page.goto(BASE + alias + suffix)
        assert response.status == 200, response.status
        redirected = response.request.redirected_from
        assert redirected is not None and redirected.redirected_from is None
        assert redirected.response().status == 302
        assert redirected.response().headers["location"] == DESTINATION + suffix
        assert page.url == BASE + DESTINATION + suffix, page.url
        assert page.locator("[data-game],[data-clock],#desafio-90").count() == 0
        assert page.locator("article.ba-prose").is_visible()
        assert page.locator('link[rel="canonical"]').get_attribute("href") == "https://landerrio.com.br" + DESTINATION
    def return_home(selector):
        page.locator(selector).click()
        page.wait_for_url(BASE + "/")
        layout(page, '[data-placement=hero]:is([data-profile=atacado],[data-profile=varejo])', 2)
    def expose():
        page.locator(".guia-acoes").evaluate(
            """el => window.scrollBy({top:el.getBoundingClientRect().top -
               Math.max(90,Math.min(250,innerHeight/5)),behavior:'instant'})""")
        return layout(page, ".guia-acoes a", 3)
    enter("/90", "?utm_source=instagram")
    assert page.evaluate("LanderMeasurement.getConsent()") is None
    bottom = expose()
    banner = page.locator('#lr-privacy').bounding_box()
    assert bottom < banner["y"]
    assert not page.evaluate("LanderMeasurement.getSnapshot()")
    return_home('.guia-acoes a[href="/"]')
    enter()
    page.locator('[data-choice=denied]').click()
    page.locator('.ba-article-nav a[href="#como-interpretar-o-registro"]').click()
    page.wait_for_url(BASE + DESTINATION + '#como-interpretar-o-registro')
    assert page.locator('#como-interpretar-o-registro').is_visible()
    assert not page.evaluate("LanderMeasurement.getSnapshot()")
    prefs = page.locator('footer [data-privacy-open]')
    assert prefs.get_attribute('href') == '/privacidade#preferencias'
    assert page.locator('footer nav a[href="/#marcas"]').count() == 1
    prefs.click()
    assert page.evaluate('document.activeElement.dataset.choice') == "denied"
    page.locator('[data-choice=granted]').click()
    assert page.evaluate("LanderMeasurement.isEnabled()")
    # Trigger both CTAs with navigation cancelled in the isolated tab only.
    for action in ("open-training-sheet", "open-diary"):
        link = page.locator(f'.guia-acoes a[data-cta="{action}"]')
        link.evaluate("el => el.addEventListener('click', e=>e.preventDefault(),{once:true})")
        link.click()
    actions = page.evaluate("""LanderMeasurement.getSnapshot()
        .filter(e=>e.event==='cta_interaction').map(e=>e.action)""")
    assert actions == ["open-training-sheet", "open-diary"], actions
    prefs.click()
    page.locator('[data-choice=denied]').click()
    assert page.evaluate("LanderMeasurement.getConsent()") == "denied"
    assert not page.evaluate("LanderMeasurement.isEnabled()")
    return_home('footer nav a[href="/"]')
    page.locator('.search-toggle').click()
    query = page.locator('#site-query')
    for phrase in ("descanso entre séries", "descanso entre series"):
        query.fill(phrase)
        result = page.locator('#search-dialog .search-links a:not([hidden])')
        assert result.count() == 1
        assert result.get_attribute("href") == DESTINATION
    query.press("Enter")
    page.wait_for_url(BASE + DESTINATION)
    assert page.locator("article.ba-prose").is_visible()
    page.goto(BASE + DESTINATION + '#desafio-90')
    assert page.locator("#desafio-90,[data-clock]").count() == 0
    assert page.locator(".ba-article-head h1").is_visible()
    enter()
    page.locator('.guia-acoes a[data-cta="open-training-sheet"]').click()
    page.wait_for_url(BASE + '/ferramentas/ficha-de-treino-pdf/')
    pdf = page.locator('a[download][href$=".pdf"]').first.get_attribute("href")
    assert (SITE / pdf.lstrip("/")).read_bytes().startswith(b"%PDF")
    enter()
    page.locator('.guia-acoes a[data-cta="open-diary"]').click()
    page.wait_for_url(BASE + '/meu-treino/')
    assert not errors, errors
    assert not any('desafio-90' in u for u in loaded), loaded
    for asset in ('desafio-90.js', 'desafio-90.css'):
        conn = HTTPConnection("127.0.0.1", urlsplit(BASE).port, timeout=5)
        conn.request("GET", "/assets/" + asset)
        assert conn.getresponse().status == 404
        conn.close()
    context.close()
    nojs = browser.new_context(java_script_enabled=False, service_workers="block",
        viewport=dict(width=width, height=height))
    nojs.route("**/*", intercept)
    page = nojs.new_page()
    page.set_default_timeout(4500)
    enter()
    assert page.locator('article.ba-prose .guia-acoes').is_visible()
    assert page.locator('.ba-article-nav a[href="#sources-title"]').is_visible()
    assert page.locator('article a[href="/treino/"]').is_visible()
    expose()
    page.locator('footer [data-privacy-open]').click()
    page.wait_for_url(BASE + '/privacidade#preferencias')
    assert page.locator("#preferencias").is_visible()
    nojs.close()
    return dict(viewport=[width,height], legacy_redirects=["/90", "/90/"], search_matches=1, actions_bottom_px=bottom,
                consent_top_px=round(banner["y"]), passed=True)

if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", 0), StaticSite)
    BASE += ":" + str(server.server_port)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    with server, sync_playwright() as p:
        chromium = os.getenv('CHROMIUM') or os.getenv('CHROMIUM_BIN')
        browser = p.chromium.launch(executable_path=chromium, args=[
            '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking',
            '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
        for size in [(320, 568), (390, 844), (1440, 900)]:
            print(json.dumps(check(browser, *size)), flush=True)
        browser.close()
        server.shutdown()
