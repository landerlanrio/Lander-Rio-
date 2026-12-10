#!/usr/bin/env python3
"""Session lifecycle against site/ with real browser storage and a local server only.

Run after installing Playwright and its Firefox/WebKit engines:
    python scripts/live_session.py
To include a local Chromium executable:
    python scripts/live_session.py --chromium /path/to/chrome
"""
import argparse
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import threading
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "site"
KEY = "lr.performance.v1"


class Static(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@contextmanager
def loopback(directory):
    assert (directory / "meu-treino/index.html").is_file(), "Missing /meu-treino/"
    handler = partial(Static, directory=str(directory.resolve()))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        worker = threading.Thread(target=server.serve_forever, daemon=True)
        worker.start()
        try:
            yield f"http://127.0.0.1:{server.server_port}"
        finally:
            server.shutdown()
            worker.join()


def check(browser, origin, engine, width, images):
    ctx = browser.new_context(
        viewport={"width": width, "height": 844}, has_touch=True, locale="pt-BR",
        timezone_id="America/Sao_Paulo", reduced_motion="reduce", service_workers="allow"
    )
    ctx.set_default_timeout(7000)
    errors = []

    def local_only(route):
        request = route.request
        url = urlsplit(request.url)
        if (request.url.startswith(origin + "/") and request.method == "GET"
                and not url.path.startswith("/api/") and not url.query):
            return route.continue_()
        errors.append(f"Unexpected request: {request.method} {url.netloc}{url.path}")
        return route.abort()

    ctx.route("**/*", local_only)
    page = ctx.new_page()
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    get = page.locator

    def stored():
        return page.evaluate("key => JSON.parse(localStorage.getItem(key))", KEY)

    def check_view(name):
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), name
        assert not errors, errors
        if images:
            page.screenshot(path=images / f"{engine}-{width}-{name}.png")

    def finish_partial():
        get('[data-ts="end"]').tap()
        expect(get("#ts-confirm")).to_be_visible()
        get('[data-ts="confirm"]').tap()
        expect(get(".lr-recap")).to_be_visible()
        assert stored()["active"] is None

    try:
        page.goto(origin + "/meu-treino/")
        expect(get("#start")).to_be_visible()
        assert not (stored() or {}).get("history")
        check_view("home")
        get("#start").tap()
        expect(get("#ts-session")).to_be_visible()
        entered = stored()["active"]
        first_exercise = entered["exercises"][0]["name"]
        kg = get('[data-field="kg"][data-index="0"]')
        reps = get('[data-field="reps"][data-index="0"]')
        mark = get('[data-log="0"]')

        kg.fill("12,5")
        reps.fill("0")
        mark.tap()
        expect(get(".ts-error")).to_be_visible()
        assert not stored()["active"]["exercises"][0]["logs"][0]["done"]
        reps.fill("8")
        mark.tap()
        expect(mark).to_have_attribute("aria-pressed", "true")
        expect(get("progress")).to_have_attribute("value", "1")
        assert stored()["active"]["timer"]["deadline"] > entered["started"]
        get('[data-ts="toggle"]').tap()
        expect(get("[data-rest-label]")).to_have_text("Pausado")
        paused = stored()["active"]["timer"]["remainingMs"]
        get('[data-ts="plus"]').tap()
        assert stored()["active"]["timer"]["remainingMs"] == paused + 15000
        check_view("session")

        page.reload()
        if not get("#ts-session").is_visible():
            expect(get("#start")).to_contain_text("Continuar")
            get("#start").tap()
        expect(kg).to_have_value("12,5")
        expect(reps).to_have_value("8")
        expect(mark).to_have_attribute("aria-pressed", "true")
        assert stored()["active"]["id"] == entered["id"]
        assert stored()["active"]["timer"]["remainingMs"] == paused + 15000
        get('[data-ts="toggle"]').tap()
        assert not stored()["active"]["timer"]["paused"]
        get('[data-ts="skip"]').tap()
        assert stored()["active"]["timer"] is None
        get('.ts-head [data-ts="list"]').tap()
        get('#ts-picker [data-pick="1"]').tap()
        assert stored()["active"]["focus"] == 1
        get('.ts-actions [data-pick="0"]').tap()
        expect(get(".ts-card h2")).to_have_text(first_exercise)
        finish_partial()
        expect(get(".lr-recap-sets")).to_contain_text("12,5 kg × 8")
        expect(get(".lr-recap-intro dl")).to_contain_text("100 kg")
        assert len(stored()["history"]) == 1
        check_view("first-summary")

        get("button.brand").tap()
        get("#switch").tap()
        get('[data-day="0"]').tap()
        get("#start").tap()
        expect(get(".ts-card h2")).to_have_text(first_exercise)
        copy = get('[data-copy="0"]')
        expect(copy).to_contain_text("12,5 × 8")
        copy.tap()
        expect(kg).to_have_value("12,5")
        expect(reps).to_have_value("8")
        reps.fill("10")
        mark.tap()
        finish_partial()
        expect(get(".lr-recap-detail")).to_contain_text("+2 rep.")
        expect(get(".lr-recap-badge")).to_contain_text("Recorde")
        expect(get(".lr-recap-intro dl")).to_contain_text("125 kg")
        assert len(stored()["history"]) == 2
        check_view("second-summary")

        get('#nav [data-page="stats"]').tap()
        expect(get(".lr-report")).to_be_visible()
        check_view("stats")
        get('#nav [data-page="history"]').tap()
        expect(get("[data-rp-session]")).to_have_count(2)
        check_view("history")
        get("[data-rp-session]").first.tap()
        get("[data-recap-remove]").tap()
        get("[data-recap-confirm]").tap()
        assert len(stored()["history"]) == 1
        assert stored()["history"][0]["id"] == entered["id"]
        assert not errors, errors
        return {"engine": engine, "version": browser.version, "width": width,
                "sessions": 2, "comparison": "+2 rep.", "deleted": 1, "status": "ok"}
    finally:
        ctx.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--site", type=Path, default=SITE)
    parser.add_argument("--chromium", type=Path)
    parser.add_argument("--images", type=Path)
    args = parser.parse_args()
    if args.images:
        args.images.mkdir(parents=True, exist_ok=True)
    engines = {"webkit": {}, "firefox": {}}
    if args.chromium:
        engines["chromium"] = {"executable_path": str(args.chromium.resolve())}
    with loopback(args.site) as origin, sync_playwright() as pw:
        for name, options in engines.items():
            browser = getattr(pw, name).launch(**options)
            try:
                for width in (360, 390, 430):
                    result = check(browser, origin, name, width, args.images)
                    print(json.dumps(result), flush=True)
            finally:
                browser.close()


if __name__ == "__main__":
    main()
