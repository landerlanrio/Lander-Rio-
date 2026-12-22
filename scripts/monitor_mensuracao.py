"""Verificação local de mensuração, comparação opcional do deploy e análise de totais."""
import argparse
import csv
from datetime import date, datetime, timedelta
from http.client import HTTPException
import json
import re
import subprocess
import sys
from urllib.request import build_opener, HTTPRedirectHandler
from zoneinfo import ZoneInfo

if __package__:
    from . import publicar, reconciliar_atendimento as rec
else:
    import publicar
    import reconciliar_atendimento as rec

ZONE = ZoneInfo("America/Rio_Branco")  # fuso da propriedade GA4 548953010

# O leitor traduz generate_lead do GA4 para a mesma etapa do PostHog.
VIEWS = ("ga4", "page_view", "total")
NATIVE = ("posthog", "$pageview", "total")
VISITS = ("posthog", "site_visit", "total")
PAIRS = [(VIEWS, NATIVE), (NATIVE, VISITS)]
PAIRS += [(("ga4", event, "total"), ("posthog", event, "total"))
          for event in ("cta_interaction", *rec.CONTACTS, *rec.TOOLS)]
SERIES = list(dict.fromkeys(key for pair in PAIRS for key in pair))


def series_label(key):
    src, metric, _ = key
    if src == "ga4" and metric == rec.TOOLS[-1]:
        metric = "generate_lead"
    return f"{src}.{metric}"


def compare(records, days):
    def value(day, key):
        status, n = records.get((day, key), ("indisponivel", None))
        return n if status == "completa" else None

    report, alerts = [], []
    for left, right in PAIRS:
        if left not in (VIEWS, NATIVE) and not any(
                (day, key) in records for day in days for key in (left, right)):
            continue
        label = f"{series_label(left)} / {series_label(right)}"
        latest = [(value(day, left), value(day, right)) for day in days[-7:]]
        valid = [pair for pair in latest if None not in pair]
        totals = [sum(column) for column in zip(*valid)] if len(valid) == 7 else None
        report.append(dict(par=label, dias_completos=len(valid), totais_7d=totals,
                           ultimo_dia=latest[-1]))

        def alert(kind):
            alerts.append(dict(tipo=kind, par=label))

        if not totals:
            alert("cobertura_incompleta")
        # Apenas a última janela fechada. Um dia sem dados nunca vale zero.
        if None not in latest[-1] and min(latest[-1]) == 0 and max(latest[-1]) >= 3:
            alert("possivel_interrupcao_1d")
        elif all(None not in row for row in latest[-2:]):
            a, b = zip(*latest[-2:])
            if (not any(a) and all(b)) or (all(a) and not any(b)):
                alert("possivel_interrupcao_2d")
            elif left == VIEWS and not any(a + b) and len(valid) == 7 and sum(
                    n for n, _ in valid) >= 5:
                alert("sem_sinal_nas_duas_fontes_2d")
        if totals:
            gap = abs(totals[0] - totals[1])
            if gap >= 5 and gap >= 0.30 * max(totals):
                alert("divergencia_7d")
            if left == VIEWS and not any(totals):
                alert("sem_sinal_nas_duas_fontes_7d")
    return dict(dominio=rec.HOST, fuso=ZONE.key, periodo=[days[-7], days[-1]],
                comparacoes=report, alertas=alerts)


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def production():
    # Somente GETs predefinidos no domínio canônico. Nenhum script remoto executado.
    opener = build_opener(NoRedirect)
    headers = (publicar.SITE / "_headers").read_text(encoding="utf-8")
    csp = next(line.split(":", 1)[1].strip() for line in headers.splitlines()
               if line.strip().lower().startswith("content-security-policy:"))
    visited = []

    def read(url):
        if not url.startswith("https://" + rec.HOST + "/"):
            raise publicar.Stop("Origem inesperada.")
        resource = url.split("?", 1)[0].removeprefix(publicar.HOST)
        visited.append(resource)
        with opener.open(url, timeout=10) as resp:
            if resp.status != 200 or resp.url != url:
                raise publicar.Stop("Status ou destino inesperado.")
            if resource.endswith("/") and resp.headers.get_all("Content-Security-Policy") != [csp]:
                raise publicar.Stop("CSP ausente ou diferente.")
            if resource.endswith(".js") and resp.headers.get_content_type() not in (
                    "text/javascript", "application/javascript"):
                raise publicar.Stop("Tipo de JavaScript inesperado.")
            return resp.read(4 * 1024 * 1024)

    try:
        html = (publicar.SITE / "index.html").read_text(encoding="utf-8")
        for asset in ("measurement-v23-2", "ga4-config", "ga4-intent", "commerce-v21"):
            path = f"/assets/{asset}.js"
            refs = re.findall(r'''src=["'](''' + re.escape(path) + r'''(?:\?v=[a-f0-9]+)?)["']''', html)
            if len(refs) != 1:
                raise publicar.Stop("Referência de script ausente ou duplicada na home local.")
            if read(publicar.HOST + refs[0]) != (publicar.SITE / path[1:]).read_bytes():
                raise publicar.Stop("Script em uso diferente da versão local.")
        publicar.pages(publicar.HOST, fetch=read)
    except (OSError, HTTPException, publicar.Stop) as exc:
        return {"ok": False, "rota": visited[-1] if visited else None,
                "motivo": str(exc) if isinstance(exc, publicar.Stop) else type(exc).__name__}
    return {"ok": True, "leituras": len(visited)}


def check(command):
    try:
        result = subprocess.run(command, cwd=publicar.ROOT, timeout=300,
                                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        return result.returncode == 0
    except (OSError, subprocess.TimeoutExpired):
        return False


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--navegadores", action="store_true", help="Playwright isolado")
    parser.add_argument("--producao", action="store_true", help="Compara a publicação por GET")
    parser.add_argument("--fim", type=date.fromisoformat, help="Último dia fechado, padrão D-3 em Rio Branco")
    source = parser.add_mutually_exclusive_group()
    source.add_argument("--modelo", action="store_true", help="Gera modelo CSV agregado")
    source.add_argument("--dados", help="Caminho para CSV agregado")
    args = parser.parse_args()
    if args.modelo and (args.producao or args.navegadores):
        parser.error("--modelo apenas gera o CSV, sem executar verificações.")
    try:
        today = datetime.now(ZONE).date()
        days = rec.window(args.fim or today - timedelta(days=3), today)[-7:]
        if args.modelo:
            rec.template(days, sys.stdout, SERIES, ZONE)
            return 0
        data = None
        if args.dados:
            with open(args.dados, encoding="utf-8-sig", newline="") as stream:
                rows = rec.read_rows(stream, days, SERIES, ZONE)
            data = compare(rows, days)
        live = production() if args.producao else None
    except (csv.Error, OSError, UnicodeError, ValueError, OverflowError, StopIteration):
        parser.error("Revise data, formato, cobertura, escopo do CSV e arquivos da publicação.")
    checks = {name: check([sys.executable, "-B", "scripts/release_gate.py", name])
              for name in ("manifest", "html", "css", "metadata")}
    if args.navegadores:
        checks["playwright"] = check(["node", "--test", "tests/measurement.test.cjs"])
    ok = all(checks.values()) and (live is None or live["ok"]) and (data is None or not data["alertas"])
    print(json.dumps(dict(verificacoes_ok=ok, local=checks, producao=live, coleta=data),
                     ensure_ascii=False, indent=2))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
