"""Check interactive exercise previews on loopback, including a cold offline reopen.

python scripts/performance_motion.py --chromium /path/to/chrome --all-engines
"""
import argparse
from contextlib import ExitStack
import json

from playwright.sync_api import expect, sync_playwright

from live_session import KEY, SITE, loopback


def check(browser, origin, width, stop_server):
    reduced = width == 360
    ctx = browser.new_context(
        viewport={"width": width, "height": 640 if reduced else 844},
        locale="pt-BR", has_touch=True,
        reduced_motion="reduce" if reduced else "no-preference",
    )
    ctx.set_default_timeout(10000)
    errors = []
    # Routing every request interferes with the worker in Firefox.
    ctx.on("request", lambda r: errors.append(r.url)
           if r.method != "GET" or not r.url.startswith(origin + "/") else None)
    url = origin + "/meu-treino/"

    def open_page():
        page = ctx.new_page()
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        response = page.goto(url)
        assert response.ok
        return page, response.from_service_worker

    def session():
        return page.evaluate("k => JSON.parse(localStorage.getItem(k)).active", KEY)

    def show(name):
        page.locator(".ts-card [data-motion-open]").tap()
        dialog = page.locator("dialog#motion-guide[open]")
        expect(dialog.get_by_role("heading", name=name, exact=True)).to_be_visible()
        expect(dialog.locator("canvas")).to_be_visible()
        assert dialog.evaluate("""d => d.scrollWidth <= d.clientWidth + 1 &&
            d.getBoundingClientRect().width <= innerWidth &&
            document.documentElement.scrollWidth <= innerWidth + 1""")
        return dialog

    try:
        page, cached = open_page()
        assert not cached
        page.wait_for_function("navigator.serviceWorker?.controller?.state === 'activated'")
        get = page.locator
        get("#start").tap()
        get('[data-field="kg"]').first.fill("12,5")
        get('[data-field="reps"]').first.fill("8")
        get('[data-log="0"]').tap()
        draft = get('[data-field="kg"][data-index="1"]')
        draft.fill("15,5")
        before = session()
        assert not before["timer"]["paused"]
        clock = get("[data-rest]").inner_text()
        dialog = show(before["exercises"][0]["name"])
        rest = dialog.locator("[data-motion-rest]")
        expect(rest).to_contain_text("Descanso")
        initial = rest.inner_text()
        play = dialog.locator("[data-motion-play]")
        expect(play).to_have_attribute("aria-pressed", "false" if reduced else "true")
        if not reduced:
            play.tap()
        rate = dialog.locator("[data-motion-rate]")
        rate.select_option("0.5")
        expect(rate).to_have_value("0.5")
        scrub = dialog.locator("[data-motion-scrub]")
        expect(scrub).to_have_attribute("max", "1000")
        scrub.fill("0")
        canvas = dialog.locator("canvas")
        start = canvas.screenshot()
        scrub.fill("500")
        middle = canvas.screenshot()
        assert start != middle, "Scrubbing left the illustration unchanged"
        dialog.locator("[data-motion-angle]").tap()
        assert middle != canvas.screenshot(), "Viewing angle did not change"
        play.tap()
        expect(play).to_have_attribute("aria-pressed", "true")
        expect(scrub).not_to_have_value("500")
        rate.select_option("1")
        expect(rate).to_have_value("1")
        expect(get("[data-rest]")).not_to_have_text(clock)
        expect(rest).not_to_have_text(initial)
        dialog.locator("[data-motion-close]").tap()
        expect(dialog).to_have_count(0)
        expect(draft).to_have_value("15,5")
        assert before == session(), "The preview changed the session or the rest deadline"

        # WebKit blocks even cached navigation in Playwright's offline mode.
        page.close()
        if stop_server:
            stop_server()
        else:
            ctx.set_offline(True)
        page, cached = open_page()
        assert cached
        if not page.locator("#ts-session").is_visible():
            page.locator("#start").tap()
        assert before == session()
        page.locator('.ts-actions [data-pick="1"]').tap()
        second = session()
        assert second["focus"] == 1
        dialog = show(second["exercises"][1]["name"])
        page.keyboard.press("Escape")
        expect(dialog).to_have_count(0)
        assert second == session()
        page.locator('[data-ts="home"]').tap()
        page.locator('[data-page="movimentos"]').tap()
        matches = page.locator("#mg-results [data-motion-open]")
        expect(matches).to_have_count(87)
        page.locator("#mg-query").fill("triceps corda")
        expect(matches).to_have_count(1)
        matches.tap()
        expect(page.locator("#mg-heading")).to_have_text("Tríceps na corda")
        expect(page.locator("#motion-guide canvas")).to_be_visible()
        page.locator("[data-motion-close]").tap()
        assert second == session()
        assert not errors, errors
        print(json.dumps({"engine": browser.browser_type.name, "width": width,
                          "reduced_motion": reduced, "offline": True, "status": "ok"}), flush=True)
    finally:
        ctx.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chromium")
    parser.add_argument("--all-engines", action="store_true", help="Also run Firefox and WebKit")
    args = parser.parse_args()
    with sync_playwright() as pw:
        for engine in (["chromium", "firefox", "webkit"] if args.all_engines else ["chromium"]):
            options = {"executable_path": args.chromium} if engine == "chromium" else {}
            browser = getattr(pw, engine).launch(**options)
            try:
                for size in (360, 390, 430):
                    with ExitStack() as stack:
                        host = stack.enter_context(loopback(SITE))
                        check(browser, host, size, stack.close if engine == "webkit" else None)
            finally:
                browser.close()
