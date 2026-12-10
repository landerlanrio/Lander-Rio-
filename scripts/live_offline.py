#!/usr/bin/env python3
"""Exercise a real service worker on localhost and reload with networking disabled.
Run alongside live_session.py: python scripts/live_offline.py --chromium /path/to/chrome
"""
import argparse
import json
from contextlib import ExitStack
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect
from live_session import loopback, SITE, KEY


def test(browser, origin, width, stop_server=None):
    ctx = browser.new_context(
        viewport={"width": width, "height": 844}, has_touch=True, locale="pt-BR",
        timezone_id="America/Sao_Paulo", reduced_motion="reduce", service_workers="allow"
    )
    ctx.set_default_timeout(10000)
    errors = []
    path = origin + "/meu-treino/"

    def local(req):
        if req.url.startswith(origin + "/") and req.method == "GET" and "/api/" not in req.url:
            return
        errors.append("Unexpected request: " + urlsplit(req.url).path)

    def open_page():
        p = ctx.new_page()
        p.on("pageerror", lambda exc: errors.append(str(exc)))
        result = p.goto(path)
        assert result.ok
        return p, result

    # Routing all requests can bypass the service worker in Firefox.
    ctx.on("request", local)
    try:
        p, result = open_page()
        assert not result.from_service_worker
        p.wait_for_function("navigator.serviceWorker?.controller?.state === 'activated'")
        urls = p.evaluate("""async () => {
            const cache = await caches.open((await caches.keys()).find(k => k.startsWith('lr-meutreino-static-')));
            return (await cache.keys()).map(r => r.url);
        }""")
        assert path in urls and path + "session.js" in urls
        assert all(u.startswith(path) or u.startswith(origin + "/assets/") for u in urls)
        assert all("?" not in u for u in urls)
        p.locator("#start").tap()
        p.locator('[data-field="kg"][data-index="0"]').fill("30")
        p.locator('[data-field="reps"][data-index="0"]').fill("10")
        p.locator('[data-log="0"]').tap()
        opened = p.evaluate("key => JSON.parse(localStorage.getItem(key)).active.id", KEY)
        if stop_server:
            # WebKit blocks even cached navigations in Playwright's offline emulation.
            # Shut the server down, keeping the browser and the service worker alive.
            stop_server()
        else:
            ctx.set_offline(True)
            assert not p.evaluate("navigator.onLine")
        p.close()
        p, result = open_page()
        assert result.from_service_worker
        if not stop_server:
            assert not p.evaluate("navigator.onLine")
        get = p.locator
        if not get("#ts-session").is_visible():
            get("#start").tap()
        expect(get('[data-log="0"]')).to_have_attribute("aria-pressed", "true")
        expect(get('[data-field="kg"][data-index="0"]')).to_have_value("30")
        get('[data-field="kg"][data-index="1"]').fill("30")
        get('[data-field="reps"][data-index="1"]').fill("9")
        get('[data-log="1"]').tap()
        get('[data-ts="end"]').tap()
        get('[data-ts="confirm"]').tap()
        expect(get(".lr-recap-intro dl")).to_contain_text("570 kg")
        assert p.reload().from_service_worker
        expect(get(".lr-recap-intro dl")).to_contain_text("570 kg")
        state = p.evaluate("key => JSON.parse(localStorage.getItem(key))", KEY)
        assert state["history"][0]["id"] == opened and state["active"] is None
        get('#nav [data-page="history"]').tap()
        expect(get("[data-rp-session]")).to_have_count(1)
        get('#nav [data-page="stats"]').tap()
        expect(get(".lr-report")).to_be_visible()
        if not stop_server:
            ctx.set_offline(False)
            p.wait_for_function("navigator.onLine")
        assert not errors, errors
        return {"width": width, "engine": browser.browser_type.name, "version": browser.version,
                "mode": "server stopped" if stop_server else "offline simulation",
                "resources": len(urls), "offline_reopen": True, "offline_reload": True,
                "completed_sets": 2, "volume_kg": 570, "status": "ok"}
    finally:
        ctx.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--site", type=Path, default=SITE)
    parser.add_argument("--chromium", type=Path)
    parser.add_argument("--all-engines", action="store_true", help="Include WebKit and Firefox")
    args = parser.parse_args()
    with sync_playwright() as pw:
        engines = ["chromium", "firefox", "webkit"] if args.all_engines else ["chromium"]
        for name in engines:
            options = {}
            if name == "chromium" and args.chromium:
                options["executable_path"] = str(args.chromium.resolve())
            browser = getattr(pw, name).launch(**options)
            try:
                for width in (360, 390, 430):
                    with ExitStack() as stack:
                        origin = stack.enter_context(loopback(args.site))
                        shutdown = stack.close if name == "webkit" else None
                        print(json.dumps(test(browser, origin, width, shutdown)), flush=True)
            finally:
                browser.close()


if __name__ == "__main__":
    main()
