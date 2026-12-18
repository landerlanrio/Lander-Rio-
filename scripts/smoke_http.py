#!/usr/bin/env python3
"""Exercise every static HTML document and selected machine-readable assets over HTTP."""
from __future__ import annotations

import functools
import http.server
import json
import threading
import urllib.error
import urllib.request
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent / "site"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def static_routes():
    for page in sorted(SITE.rglob("*.html")):
        path = "/" + page.relative_to(SITE).as_posix()
        yield path.removesuffix("index.html") if page.name == "index.html" else path, page
    for asset in ("release.json", "sitemap.xml", "robots.txt",
                  "assets/commerce-v21.js", "assets/measurement-v23-2.js",
                  "assets/commerce-v23-1.js", "assets/commercial-request.js",
                  "assets/ga4-intent.js", "assets/canais-contato.css",
                  "assets/acesso-rio.css", "recursos/diario-de-treino-lander-rio.csv"):
        yield "/" + asset, SITE / asset


def main():
    handler = functools.partial(QuietHandler, directory=str(SITE))
    with http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        origin = f"http://127.0.0.1:{server.server_port}"
        checks = []
        try:
            for path, file in static_routes():
                with urllib.request.urlopen(origin + path, timeout=5) as response:
                    body = response.read()
                    if response.status != 200 or not body or body != file.read_bytes():
                        raise RuntimeError(f"Unexpected HTTP content for {path}")
                    if file.suffix == ".html" and response.headers.get_content_type() != "text/html":
                        raise RuntimeError(f"Unexpected media type for {path}")
                    checks.append({"path": path, "status": response.status,
                                   "bytes": len(body), "passed": True})
            try:
                with urllib.request.urlopen(origin + "/__missing_audit_route__/", timeout=5):
                    raise RuntimeError("Unknown route returned a success response")
            except urllib.error.HTTPError as error:
                if error.code != 404:
                    raise
                error.close()
            print(json.dumps({"status": "PASS", "route_count": len(checks),
                              "missing_route_status": 404, "routes": checks}, indent=2))
        finally:
            server.shutdown()
            thread.join()


if __name__ == "__main__":
    main()
