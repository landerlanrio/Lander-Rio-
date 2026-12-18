"""Contagens exclusivamente sintéticas. Nenhuma consulta externa."""
import csv
import io
import unittest
from datetime import date

if __package__:
    from . import reconciliar_atendimento as app
else:
    import reconciliar_atendimento as app


class Reconciliation(unittest.TestCase):
    def setUp(self):
        self.days = app.window(date(2026, 1, 5), date(2026, 1, 6))

    def row(self, d=0, src="ga4", event="whatsapp_open_click", path="total", state="completa", n=1):
        return [self.days[d], app.HOST, app.RIO.key, src, event, path, state, str(n)]

    def run_report(self, rows):
        stream = io.StringIO()
        writer = csv.writer(stream)
        writer.writerow(app.HEADER)
        writer.writerows(rows)
        stream.seek(0)
        return app.reconcile(app.read_rows(stream, self.days), self.days)

    def test_closed_windows_across_year(self):
        data = self.run_report([])
        self.assertEqual(data["anterior"], ["2025-12-23", "2025-12-29"])
        self.assertEqual(data["recente"], ["2025-12-30", "2026-01-05"])
        with self.assertRaises(ValueError):
            app.window(date(2026, 1, 6), date(2026, 1, 6))

    def test_blank_template_is_not_zero(self):
        stream = io.StringIO()
        app.template(self.days, stream)
        stream.seek(0)
        records = app.read_rows(stream, self.days)
        self.assertEqual(len(records), 14 * len(app.SERIES))
        for entry in app.reconcile(records, self.days)["series"]:
            self.assertIsNone(entry["anterior"]["total"])
            self.assertIsNone(entry["recente"]["observado"])
            self.assertIsNone(entry["variacao_absoluta"])

    def test_zero_and_partial_coverage(self):
        rows = [self.row(i, n=0) for i in range(12)]
        rows.append(self.row(12, state="parcial", n=5))
        visits = self.run_report(rows)["series"][0]
        self.assertEqual(visits["anterior"]["total"], 0)
        self.assertEqual(visits["recente"], {"dias_completos": 5, "dias_parciais": 1,
                                             "dias_indisponiveis": 1, "observado": 5, "total": None})
        self.assertIsNone(visits["variacao_absoluta"])

    def test_week_delta_is_per_source_and_path(self):
        rows = [self.row(i, src, path=path, n=(1 if i < 7 else 2) if path in ("total", "direct") else 0)
                for i in range(14) for src in app.ANALYTICS for path in ("total",) + app.PATHS]
        report = self.run_report(rows)
        totals = [s for s in report["series"] if s["metrica"] == "whatsapp_open_click"
                  and s["contact_path"] == "total"]
        self.assertEqual([s["recente"]["total"] for s in totals], [14, 14])
        self.assertEqual([s["variacao_absoluta"] for s in totals], [7, 7])
        self.assertFalse(any(a["tipo"] == "divergencia_analitica" for a in report["alertas"]))

    def test_daily_differences_do_not_cancel(self):
        rows = [self.row(), self.row(src="posthog", n=0), self.row(1, n=0), self.row(1, src="posthog")]
        alerts = self.run_report(rows)["alertas"]
        self.assertEqual(sum(a["tipo"] == "divergencia_analitica" for a in alerts), 2)
        self.assertTrue(any(a["tipo"] == "percurso_incompleto" for a in alerts))

    def test_excludes_partial_and_absent_comparisons(self):
        rows = [self.row(), self.row(src="posthog", state="parcial", n=0), self.row(1)]
        alerts = self.run_report(rows)["alertas"]
        self.assertFalse(any(a["tipo"] == "divergencia_analitica" for a in alerts))

    def test_no_double_count_or_inferred_direct(self):
        report = self.run_report([self.row(n=4), self.row(path="unknown", n=4)])
        self.assertEqual(report["series"][0]["anterior"]["observado"], 4)
        self.assertIsNone(report["series"][1]["anterior"]["observado"])
        for rows in ([self.row(), self.row()], [self.row(), self.row(path="direct", n=2)],
                     [self.row(n=4)] + [self.row(path=p) for p in app.PATHS]):
            with self.assertRaises(ValueError):
                self.run_report(rows)

    def test_registration_saved_and_received_are_independent(self):
        rows = [self.row(event="generate_lead", n=5),
                self.row(event="commercial_request_saved", n=2),
                self.row(src="banco", event="protocolos_unicos", n=4),
                self.row(src="whatsapp", event="conversas_recebidas", n=3)]
        report = self.run_report(rows)
        values = {s["metrica"]: s["anterior"]["observado"] for s in report["series"]
                  if s["anterior"]["observado"] is not None}
        self.assertEqual(values, {"utility_registration_confirmed": 5, "commercial_request_saved": 2,
                                  "protocolos_unicos": 4, "conversas_recebidas": 3})
        self.assertTrue(any(a["tipo"] == "conferir_cobertura_de_confirmacoes" for a in report["alertas"]))

    def test_rejects_invalid_scope_or_values(self):
        for idx, wrong in enumerate(["2026-01-06", "teste.local", "UTC", "outro", "cta_interaction",
                                     "organic", "ok", "-2"]):
            row = self.row()
            row[idx] = wrong
            with self.assertRaises(ValueError):
                self.run_report([row])
        for row in (self.row(n=""), self.row(n=1.5), self.row(state="indisponivel", n=0),
                    self.row(event="utility_registration_confirmed"), self.row(src="posthog", event="generate_lead"),
                    self.row(src="banco", event="protocolos_unicos", path="direct"),
                    self.row() + ["campo_invalido"]):
            with self.assertRaises(ValueError):
                self.run_report([row])
        with self.assertRaises(ValueError):
            app.read_rows(io.StringIO("data,contato\n"), self.days)


if __name__ == "__main__":
    unittest.main()
