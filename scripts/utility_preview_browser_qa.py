#!/usr/bin/env python3
"""Validate existing utility previews locally, blocking every remote request and POST.
Uses synthetic profiles; never submits lead forms or sends analytics to real systems.
"""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from shutil import which
from urllib.parse import urlsplit
import functools
import re
from playwright.sync_api import sync_playwright
from prumo_browser_qa import CSP, SITE

class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass
    def end_headers(self):
        self.send_header("Content-Security-Policy", CSP)
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()
    def do_POST(self):
        self.send_error(405)

server = ThreadingHTTPServer(("127.0.0.1",0), functools.partial(Handler,directory=str(SITE)))
Thread(target=server.serve_forever,daemon=True).start()
origin = "http://127.0.0.1:" + str(server.server_port)
writes = []
errors = []
checks = 0

def check(name, condition):
    global checks
    if not condition:
        raise AssertionError(name)
    checks += 1
    print("PASS " + name, flush=True)

def context_for(browser):
    ctx = browser.new_context(viewport={"width":390,"height":844})
    def guard(route):
        req = route.request
        if req.method != "GET":
            writes.append((req.method,urlsplit(req.url).path))
            route.abort()
        elif not req.url.startswith(origin + "/") or urlsplit(req.url).path.startswith("/api/"):
            route.abort()
        else:
            route.continue_()
    ctx.route("**/*",guard)
    ctx.on("page",lambda page:page.on("pageerror",lambda exc:errors.append(str(exc))))
    return ctx

try:
    with sync_playwright() as p:
        chrome = which("google-chrome") or which("chromium")
        if not chrome:
            raise RuntimeError("Chrome executable unavailable")
        browser=p.chromium.launch(executable_path=chrome,headless=True,args=["--no-sandbox","--disable-dev-shm-usage"])
        ctx=context_for(browser)
        page=ctx.new_page()
        page.goto(origin+"/dieta/")
        check("Diet route served",page.locator("h1").count()==1)
        check("Diet links to PRUMO",page.locator('a[href="/ferramentas/custo-da-proteina/"]').count()>=1)
        # click via DOM to isolate preview logic from the unrelated shared consent overlay.
        page.locator("#demoBtn").evaluate("(e)=>e.click()")
        for _ in range(8):
            page.locator("#nextBtn").evaluate("(e)=>e.click()")
        page.locator('[data-view="gate"]').wait_for(state="visible",timeout=10000)
        check("Diet preview before registration",page.locator("#leadForm").is_visible())
        check("Daily macro preview has numeric grams",bool(re.search(r"proteína \d+ g · carboidratos \d+ g · gorduras \d+ g",page.locator("#previewMacros").inner_text())))
        items=page.locator("#nutrition-preview-foods li").all_text_contents()
        check("Meal preview includes quantities",bool(items) and all(re.search(r"\d+ g",x) for x in items))
        check("Diet result gate intact",not page.locator('[data-view="results"]').is_visible())
        ctx.close()
        ctx=context_for(browser)
        page=ctx.new_page()
        page.goto(origin+"/treino/")
        page.locator("#training-form").wait_for(state="visible",timeout=10000)
        for _ in range(3):
            page.locator("#next-btn").evaluate("(e)=>e.click()")
        page.locator("#submit-btn").evaluate("(e)=>e.click()")
        page.locator("#lead-gate").wait_for(state="visible",timeout=10000)
        items=page.locator("#training-preview-exercises li").all_text_contents()
        check("Training full first session contains more than three exercises",len(items)>3)
        check("Training preview exposes intervals",all("descanso" in x for x in items))
        check("Training registration and full-plan gate intact",page.locator("#training-lead-form").is_visible() and not page.locator("#result").is_visible())
        check("No attempted POST before registration",not writes)
        check("No uncaught JS errors on both preview paths",not errors)
        print("PREVIEW_BROWSER_QA="+str(checks)+" passed",flush=True)
        browser.close()
finally:
    server.shutdown()
