"""Reconciliação local de 14 dias completos. Somente contagens diárias aditivas."""
import argparse
import csv
import json
import re
import sys
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

RIO = ZoneInfo("America/Sao_Paulo")
HOST = "landerrio.com.br"
HEADER = ("data", "dominio", "fuso", "fonte", "metrica", "contact_path", "cobertura", "quantidade")
ANALYTICS = ("ga4", "posthog")
CONTACTS = ("whatsapp_open_click", "commercial_request_saved")
PATHS = ("direct", "after_utility", "unknown")
TOOLS = ("utility_started", "utility_result_displayed", "utility_registration_confirmed")
SERIES = [(src, metric, path) for src in ANALYTICS for metric in CONTACTS + TOOLS
          for path in (("total",) + PATHS if metric in CONTACTS else ("total",))]
SERIES += [("banco", "protocolos_unicos", "total"), ("whatsapp", "conversas_recebidas", "total")]


def window(end, today=None):
    if end >= (today or datetime.now(RIO).date()):
        raise ValueError("O dia final precisa estar encerrado no fuso selecionado.")
    return [(end - timedelta(days=n)).isoformat() for n in range(13, -1, -1)]


def template(days, out, series=SERIES, zone=RIO):
    writer = csv.writer(out, lineterminator="\n")
    writer.writerow(HEADER)
    for day in days:
        for src, metric, path in series:
            if src == "ga4" and metric == TOOLS[-1]:
                metric = "generate_lead"
            writer.writerow((day, HOST, zone.key, src, metric, path, "indisponivel", ""))


def read_rows(stream, days, series=SERIES, zone=RIO):
    rows = csv.reader(stream, strict=True)
    if tuple(next(rows, ())) != HEADER:
        raise ValueError("Cabeçalho inválido. Use --modelo para obter o formato correto.")
    records = {}
    for row in rows:
        where = f"Linha {rows.line_num}. "
        if len(row) != len(HEADER):
            raise ValueError(where + "Quantidade incorreta de campos.")
        day, host, tz, src, metric, path, state, qty = row
        if day not in days or host != HOST or tz != zone.key:
            raise ValueError(where + "Período, domínio ou fuso incompatível.")
        if src == "ga4" and metric == TOOLS[-1]:
            raise ValueError(where + "O cadastro da ferramenta no GA4 usa generate_lead.")
        if src == "ga4" and metric == "generate_lead":
            metric = TOOLS[-1]
        key = (src, metric, path)
        if key not in series:
            raise ValueError(where + "Fonte, evento ou percurso inesperado.")
        if (day, key) in records:
            raise ValueError(where + "Contagem duplicada. Use uma linha por dia e série.")
        if state == "indisponivel" and not qty:
            value = None
        elif state in ("completa", "parcial") and re.fullmatch(r"0|[1-9][0-9]{0,9}", qty):
            value = int(qty)
        else:
            raise ValueError(where + "Revise a cobertura e a quantidade.")
        records[day, key] = (state, value)
    return records


def reconcile(records, days):
    def get(day, key):
        return records.get((day, key), ("indisponivel", None))

    def complete(day, key):
        state, n = get(day, key)
        return n if state == "completa" else None

    def summarize(week, key):
        cells = [get(day, key) for day in week]
        count = sum(state == "completa" for state, _ in cells)
        known = [n for _, n in cells if n is not None]
        return {"dias_completos": count, "dias_parciais": len(known) - count,
                "dias_indisponiveis": 7 - len(known),
                "observado": sum(known) if known else None,
                "total": sum(known) if count == 7 else None}

    summary, alerts = [], []
    for src, metric, path in SERIES:
        before, current = (summarize(week, (src, metric, path)) for week in (days[:7], days[7:]))
        a, b = before["total"], current["total"]
        summary.append({"fonte": src, "metrica": metric, "contact_path": path,
                        "anterior": before, "recente": current,
                        "variacao_absoluta": b - a if None not in (a, b) else None})
        if path == "total" and None in (a, b):
            alerts.append({"tipo": "cobertura_incompleta", "fonte": src, "metrica": metric})
    for day in days:
        for metric in CONTACTS + TOOLS:
            for path in (("total",) + PATHS if metric in CONTACTS else ("total",)):
                ga, ph = (complete(day, (src, metric, path)) for src in ANALYTICS)
                if None not in (ga, ph) and ga != ph:
                    alerts.append({"tipo": "divergencia_analitica", "data": day,
                                   "metrica": metric, "contact_path": path, "ga4": ga, "posthog": ph})
        protocols = complete(day, ("banco", "protocolos_unicos", "total"))
        for src in ANALYTICS:
            for metric in CONTACTS:
                total = complete(day, (src, metric, "total"))
                parts = [complete(day, (src, metric, p)) for p in PATHS]
                if total is not None and (sum(x for x in parts if x is not None) > total or
                                          (None not in parts and sum(parts) != total)):
                    raise ValueError(f"{day} {src} {metric}. Percursos incompatíveis com o total.")
                if total and (None in parts or parts[-1]):
                    alerts.append({"tipo": "percurso_incompleto", "data": day,
                                   "fonte": src, "metrica": metric})
                if metric == "commercial_request_saved" and None not in (protocols, total) and total != protocols:
                    alerts.append({"tipo": "conferir_cobertura_de_confirmacoes", "data": day,
                                   "fonte": src, "eventos": total, "protocolos": protocols})
    return {"dominio": HOST, "fuso": RIO.key, "anterior": [days[0], days[6]],
            "recente": [days[7], days[13]], "series": summary, "alertas": alerts}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv", nargs="?", help="Contagens agregadas no formato do modelo")
    parser.add_argument("--modelo", action="store_true", help="Imprime um CSV vazio para preencher")
    parser.add_argument("--fim", type=date.fromisoformat, help="Último dia, inclusive. Padrão de ontem no Rio")
    args = parser.parse_args()
    if bool(args.csv) == args.modelo:
        parser.error("Escolha um arquivo CSV ou --modelo.")
    try:
        today = datetime.now(RIO).date()
        days = window(args.fim or today - timedelta(days=1), today)
        if args.modelo:
            template(days, sys.stdout)
            return
        with open(args.csv, encoding="utf-8-sig", newline="") as stream:
            output = reconcile(read_rows(stream, days), days)
        print(json.dumps(output, ensure_ascii=False, indent=2))
    except (OSError, csv.Error, UnicodeError, OverflowError):
        parser.error("Confira o arquivo, a data e o formato CSV UTF-8.")
    except ValueError as exc:
        parser.error(str(exc))


if __name__ == "__main__":
    main()
