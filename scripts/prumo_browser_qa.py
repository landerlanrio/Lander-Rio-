#!/usr/bin/env python3
"""Real Chromium QA of PRUMO, against local files and production CSP only.
Never visits the public site, sends analytics, or uses customer data.
"""
from pathlib import Path
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from threading import Thread
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit
from shutil import which
import json
import math
import re
import gzip
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "site"
ROUTE = "/ferramentas/custo-da-proteina/"
ASSETS = {
    ROUTE: ("ferramentas/custo-da-proteina/index.html", "text/html; charset=utf-8"),
    "/assets/prumo-v1.js": ("assets/prumo-v1.js", "text/javascript; charset=utf-8"),
    "/assets/prumo-v1.css": ("assets/prumo-v1.css", "text/css; charset=utf-8"),
}
CSP = next(line.split(":", 1)[1].strip() for line in (SITE / "_headers").read_text().splitlines()
           if line.strip().startswith("Content-Security-Policy:"))
checks = []
errors = []
requests = []

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass
    def do_GET(self):
        route = urlsplit(self.path)
        if route.path == "/favicon.ico" and not route.query:
            self.send_response(204)
            self.end_headers()
            return
        if route.path not in ASSETS or route.query:
            self.send_error(404)
            return
        filename, content_type = ASSETS[route.path]
        data = (SITE / filename).read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Security-Policy", CSP)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

def check(name, condition):
    checks.append({"test": name, "pass": bool(condition)})
    print(("PASS " if condition else "FAIL ") + name, flush=True)
    if not condition:
        raise AssertionError(name)

def main():
    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    Thread(target=server.serve_forever, daemon=True).start()
    origin = f"http://127.0.0.1:{server.server_port}"
    executable = which("google-chrome") or which("chromium") or which("chromium-browser")
    if not executable:
        raise RuntimeError("Chrome/Chromium executable missing; cannot certify browser QA")

    def watch(context):
        def intercept(route):
            url = route.request.url
            if not url.startswith(origin + "/"):
                errors.append("External request blocked: " + url)
                route.abort()
            else:
                route.continue_()
        context.route("**/*", intercept)
        context.on("request", lambda req: requests.append((req.method, req.url)))
        def attach(page):
            page.on("pageerror", lambda exc: errors.append(str(exc)))
            page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
        context.on("page", attach)

    try:
        with sync_playwright() as p, TemporaryDirectory() as temp:
            browser = p.chromium.launch(executable_path=executable, headless=True,
                                       args=["--no-sandbox", "--disable-dev-shm-usage"])
            ctx = browser.new_context(viewport={"width": 1280, "height": 900}, accept_downloads=True)
            watch(ctx)
            page = ctx.new_page()
            resp = page.goto(origin + ROUTE, timeout=15000)
            page.wait_for_selector("#results:visible", timeout=10000)
            check("HTTP 200, CSP production header", resp.status == 200 and resp.headers["content-security-policy"] == CSP)
            check("External JS loaded, no inline script", page.locator('script[src="/assets/prumo-v1.js"]').count() == 1)
            check("Initial inputs enabled", page.locator("#a-price").is_enabled())
            check("Cost A exact", math.isclose(float(page.locator("#result-0").get_attribute("data-cost25")), 120*25/720))
            check("Cost B exact", math.isclose(float(page.locator("#result-1").get_attribute("data-cost25")), 5.25))
            check("Portions A and B", "31,25 g" in page.locator("#result-0").inner_text() and "37,5 g" in page.locator("#result-1").inner_text())
            check("Example marked fictional", "fictício" in page.locator("#result-origin").inner_text())
            check("No automatic storage", page.evaluate("localStorage.getItem('landerlan.prumo.v1')") is None)
            check("No serializable fields", page.locator("#compare-form [name]").count() == 0)
            check("No email/phone fields or commercial CTA", page.locator('input[type="email"],input[type="tel"],a[href*="wa.me"]').count() == 0)
            page.locator("#a-price").fill("-5")
            check("Editing hides stale result", not page.locator("#results").is_visible())
            page.locator("#compare").click()
            check("Negative input rejected", page.locator("#a-price").get_attribute("aria-invalid") == "true")
            check("Invalid field focused", page.evaluate("document.activeElement.id") == "a-price")
            page.locator("#a-price").fill("120,00")
            page.locator("#a-protein").fill("31")
            page.locator("#compare").click()
            check("Protein greater than serving rejected", page.locator("#a-protein").get_attribute("aria-invalid") == "true")
            page.locator("#a-protein").fill("24")
            page.locator("#a-serving").fill("901")
            page.locator("#compare").click()
            check("Serving above package weight rejected", page.locator("#a-serving").get_attribute("aria-invalid") == "true")
            page.locator("#a-serving").fill("30")
            page.locator("#b-net").fill("1.000")
            page.locator("#compare").click()
            check("Brazilian grouping accepted", math.isclose(float(page.locator("#result-1").get_attribute("data-cost25")), 5.25))
            check("Valid submit focuses result", page.evaluate("document.activeElement.id") == "results-title")
            page.locator("#a-name").fill("<svg/onload=alert(1)>")
            page.locator("#compare").click()
            check("User value rendered as text, not markup", page.locator("#result-0 .result-name").inner_text() == "<svg/onload=alert(1)>" and page.locator("#result-0 svg").count() == 0)
            page.locator("#examples").click()
            page.locator("#a-price").fill("90")
            page.locator("#compare").click()
            page.locator("#save").click()
            check("Opt-in storage", bool(page.evaluate("localStorage.getItem('landerlan.prumo.v1')")))
            page.evaluate("localStorage.setItem('prumo-qa-other','preserve')")
            page.reload()
            page.locator("#restore").click()
            check("Restore saved price after reload", page.locator("#a-price").input_value() == "90")
            page.locator("#erase").click()
            check("Erase own key only", page.evaluate("localStorage.getItem('landerlan.prumo.v1')") is None and page.evaluate("localStorage.getItem('prumo-qa-other')") == "preserve")
            check("Erase clears input and result", page.locator("#a-price").input_value() == "" and not page.locator("#results").is_visible())
            page.locator("#examples").click()
            check("Summary includes educational limit", "não recomendação" in page.locator("#summary-preview").input_value())
            page.locator("#copy").click()
            page.wait_for_function("document.getElementById('action-status').textContent.length > 0")
            check("Copy or manual fallback", bool(re.search("copiado|Selecione e copie", page.locator("#action-status").inner_text())))
            with page.expect_download(timeout=10000) as event:
                page.locator("#download").click()
            file = Path(temp) / "test-card.svg"
            event.value.save_as(str(file))
            svg = file.read_text()
            check("SVG exports valid dimensions, fictional label and no script", 'width="1080" height="1350"' in svg and "EXEMPLOS E PREÇOS FICTÍCIOS" in svg and "<script" not in svg)
            with page.expect_download(timeout=10000) as png_event:
                page.locator("#download-png").click()
            png_file = Path(temp) / "test-card.png"
            png_event.value.save_as(str(png_file))
            png = png_file.read_bytes()
            check("PNG share card signature and 1080 x 1350 dimensions",
                  png[:8] == b"\x89PNG\r\n\x1a\n" and int.from_bytes(png[16:20],"big") == 1080 and int.from_bytes(png[20:24],"big") == 1350 and len(png) > 10000)
            for prefix, price in (("a", "4,004"), ("b", "4,006")):
                for field in ("net", "serving", "protein"):
                    page.locator(f"#{prefix}-{field}").fill("25")
                page.locator(f"#{prefix}-price").fill(price)
            page.locator("#compare").click()
            check("Different displayed cents, difference below a cent", "menos de R$ 0,01" in page.locator("#insight").inner_text())
            page.locator("#b-price").fill("4,003")
            page.locator("#compare").click()
            check("Tie at displayed precision", "equivalentes" in page.locator("#insight").inner_text())
            page.locator("#examples").click()
            for width in (320, 390, 768, 1280):
                page.set_viewport_size({"width": width, "height": 900})
                check(f"No horizontal overflow at {width}px", page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
            check("One H1", page.locator("h1").count() == 1)
            check("Inputs and selects have associated labels", page.evaluate("Array.from(document.querySelectorAll('#compare-form input,#compare-form select')).every(x=>x.labels.length>0)"))
            blocked = ctx.new_page()
            blocked.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Storage blocked','SecurityError');}})")
            blocked.goto(origin + ROUTE)
            blocked.locator("#save").click()
            check("Storage blocked: result stays available", "bloqueou o armazenamento" in blocked.locator("#action-status").inner_text() and blocked.locator("#results").is_visible())
            blocked.locator("#erase").click()
            check("Storage blocked: erase reports uncertainty", "não foi possível confirmar a exclusão" in blocked.locator("#erase-status").inner_text())
            nojs = browser.new_context(java_script_enabled=False)
            watch(nojs)
            static = nojs.new_page()
            static.goto(origin + ROUTE)
            check("No JS: inputs disabled", static.locator("#a-price").is_disabled())
            check("No JS: method and worked example visible", static.locator("#example-title").is_visible() and static.locator("#method-title").is_visible())
            check("No JS: canonical exact", static.locator('link[rel="canonical"]').get_attribute("href") == "https://landerrio.com.br" + ROUTE)
            check("Only expected local GET requests", all(m == "GET" and u.startswith(origin + "/") and not urlsplit(u).query and urlsplit(u).path in set(ASSETS) | {"/favicon.ico"} for m, u in requests))
            check("No JavaScript exceptions, CSP or external network errors", not errors)
            check("JS gzip <= 30 kB", len(gzip.compress((SITE / "assets/prumo-v1.js").read_bytes())) <= 30000)
            browser.close()
    finally:
        server.shutdown()
        print(json.dumps({"checks": checks, "passed": sum(x["pass"] for x in checks),
                          "failed": sum(not x["pass"] for x in checks),
                          "errors": errors, "request_paths": sorted(set(urlsplit(u).path for _, u in requests))},
                         ensure_ascii=False, indent=2), flush=True)

if __name__ == "__main__":
    main()
