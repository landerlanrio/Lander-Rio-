"""Testes isolados. Dados sintéticos e deploy simulado a partir do pacote local."""
from datetime import date
from email.message import Message
import io
import unittest
from unittest.mock import patch
from urllib.parse import urlsplit

if __package__:
    from . import monitor_mensuracao as app
else:
    import monitor_mensuracao as app


class Counts(unittest.TestCase):
    def setUp(self):
        self.days = app.rec.window(date(2026, 2, 6), date(2026, 2, 7))[-7:]
        self.data = {(d, key): ("completa", 2) for d in self.days
                     for key in (app.VIEWS, app.VISITS, app.NATIVE)}

    def alerts(self):
        return [row["tipo"] for row in app.compare(self.data, self.days)["alertas"]]

    def test_even(self):
        self.assertEqual(self.alerts(), [])

    def test_unavailable_is_not_zero(self):
        self.data.pop((self.days[-2], app.VIEWS))
        self.data[self.days[-1], app.VIEWS] = ("parcial", 0)
        self.assertEqual(self.alerts(), ["cobertura_incompleta"])
        self.assertIsNone(app.compare(self.data, self.days)["comparacoes"][0]["totais_7d"])

    def test_low_volume(self):
        self.data[self.days[-1], app.VIEWS] = ("completa", 0)
        self.assertFalse(self.alerts())
        self.data[self.days[-2], app.VIEWS] = ("completa", 0)
        self.assertEqual(self.alerts(), ["possivel_interrupcao_2d"])

    def test_discrepancy_native_posthog(self):
        self.data[self.days[-1], app.NATIVE] = ("completa", 3)
        self.data[self.days[-1], app.VISITS] = ("completa", 0)
        self.assertEqual(self.alerts(), ["possivel_interrupcao_1d"])

    def test_both_stopped(self):
        for key in self.data:
            if key[0] in self.days[-2:]:
                self.data[key] = ("completa", 0)
        self.assertEqual(self.alerts(), ["sem_sinal_nas_duas_fontes_2d"])
        self.data = {k: ("completa", 0) for k in self.data}
        self.assertEqual(self.alerts(), ["sem_sinal_nas_duas_fontes_7d"])

    def test_significant_gap(self):
        for d in self.days:
            self.data[d, app.VIEWS] = ("completa", 1)
        self.assertEqual(self.alerts(), ["divergencia_7d"])

    def test_contract_and_rejection(self):
        stream = io.StringIO()
        app.rec.template(self.days, stream, app.SERIES, app.ZONE)
        csv = stream.getvalue()
        records = app.rec.read_rows(io.StringIO(csv), self.days, app.SERIES, app.ZONE)
        self.assertEqual(len(records), 7 * len(app.SERIES))
        self.assertIn("generate_lead", app.compare(records, self.days)["comparacoes"][-1]["par"])
        for invalid in (csv.replace("page_view", "outro"), csv.replace("America/Rio_Branco", "UTC"),
                        csv + csv.splitlines()[1], csv.replace("quantidade", "quantidade,valor")):
            with self.assertRaises(ValueError):
                app.rec.read_rows(io.StringIO(invalid), self.days, app.SERIES, app.ZONE)


class SimulatedDeploy(unittest.TestCase):
    def setUp(self):
        self.site = app.publicar.SITE
        self.csp = (self.site / "_headers").read_text().split("Content-Security-Policy: ")[1].splitlines()[0]
        self.replaced = None

    def open(self, url, timeout):
        self.assertEqual(urlsplit(url).netloc, app.rec.HOST)
        path = urlsplit(url).path
        file = self.site / path.lstrip("/")
        if path.endswith("/"):
            file /= "index.html"
        resp = io.BytesIO(b"invalid" if self.replaced == path else file.read_bytes())
        resp.status, resp.url = 200, url
        resp.headers = Message()
        if self.csp:
            resp.headers["Content-Security-Policy"] = self.csp
        if path.endswith(".js"):
            resp.headers["Content-Type"] = "application/javascript"
        return resp

    def run_simulation(self):
        with patch.object(app, "build_opener", return_value=self):
            return app.production()

    def test_exact_match_and_mismatch(self):
        self.assertTrue(self.run_simulation()["ok"])
        for self.replaced in ("/assets/ga4-intent.js", "/contato/"):
            report = self.run_simulation()
            self.assertFalse(report["ok"])
            self.assertEqual(report["rota"], self.replaced)

    def test_missing_policy(self):
        self.csp = None
        self.assertIn("CSP", self.run_simulation()["motivo"])

    def test_refuses_redirects_and_hides_errors(self):
        self.assertIsNone(app.NoRedirect().redirect_request(None, None, 301, "", {}, "https://example.org"))
        with patch.object(self, "open", side_effect=OSError("CANARY")):
            report = self.run_simulation()
            self.assertFalse(report["ok"])
            self.assertNotIn("CANARY", str(report))


if __name__ == "__main__":
    unittest.main()
