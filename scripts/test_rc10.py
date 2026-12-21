"""Regression gates for recovered analytics, privacy and portable preview."""
import hashlib,json,re,tempfile,unittest
from pathlib import Path
from build_private_review import build
R=Path(__file__).resolve().parents[1];S=R/'site'
class RC10(unittest.TestCase):
 def test_google_bridge_matches_reconciled_production_or_versioned_replacement(self):
  production = json.loads((R/'docs/PRODUCTION_RECONCILIATION_RC10.json').read_text())
  expected_intent = production['ga4_intent_sha256']
  overlay_path = S/'manifest-digital-flagship-2026-rc14.1.json'
  if overlay_path.is_file():
   overlay = json.loads(overlay_path.read_text())
   self.assertEqual(overlay['replaces_sha256'], {'assets/ga4-intent.js': expected_intent})
   self.assertEqual(overlay['version'], 'digital-flagship-2026-rc14.1')
   expected_intent = overlay['files']['assets/ga4-intent.js']
   self.assertNotEqual(expected_intent, production['ga4_intent_sha256'])
  commercial = S/'manifest-commercial-capture-20261122.json'
  if commercial.is_file():
   replacement = json.loads(commercial.read_text())
   self.assertEqual(replacement['replaces_sha256']['assets/ga4-intent.js'], expected_intent)
   self.assertEqual(replacement['version'], 'commercial-capture-20261122')
   expected_intent = replacement['files']['assets/ga4-intent.js']
  self.assertEqual(hashlib.sha256((S/'assets/ga4-config.js').read_bytes()).hexdigest(), production['ga4_config_sha256'])
  # Preserve the historical overlay chain and independently pin the reviewed bridge.
  self.assertEqual(expected_intent, 'c1040793c1b100753bf369afcfee864f94676d1a266499aeae5408566ce353e1')
  # Preserve the historical digest after removing the retired actions.
  # Only the version and contact_path block differ from that earlier bridge.
  intent = (S/'assets/ga4-intent.js').read_bytes()
  self.assertEqual(hashlib.sha256(intent).hexdigest(), '10dae35b085a7b90c9662e52cf9c1efc86077120f9d47314d5e1bcfe502e2596')
  # A versão ativa adicionou somente a posição do botão flutuante à lista.
  self.assertEqual(intent.count(b"'mobile-sticky','floating','fallback'"), 1)
  intent = intent.replace(b"'mobile-sticky','floating','fallback'", b"'mobile-sticky','fallback'", 1)
  self.assertEqual(hashlib.sha256(intent).hexdigest(), '4ad7cca1f4767b285ea1d72168ea6c6c27ced60d5c397a454e59bc714fa83039')
  self.assertNotIn(b'rest-challenge', intent)
  contact = (
   b"  if(event==='whatsapp_open_click'||event==='commercial_request_saved'){\n"
   b"   params.contact_path=['direct','after_utility'].includes(data.contact_path)?data.contact_path:'unknown';\n"
   b"  }\n"
  )
  self.assertEqual(intent.count(contact), 1)
  prior = intent.replace(contact, b'', 1).replace(b"measurement_version:'web-20261217-v3'", b"measurement_version:'intent-0.3.2'", 1)
  self.assertEqual(hashlib.sha256(prior).hexdigest(),
                   '86d71ec0197ede9fd7a609d5ae45ade493f2c0d9665d41c999a9126c9d76c357')
 def test_google_scripts_are_singletons_and_ordered(self):
  tracked=[]
  for p in S.rglob('*.html'):
   s=p.read_text()
   if '/assets/ga4-intent.js' not in s:continue
   tracked.append(p)
   for n in ['measurement-v23-2','ga4-config','ga4-intent']:self.assertEqual(s.count('/assets/'+n+'.js'),1,str(p))
   self.assertLess(s.index('/assets/measurement-v23-2.js'),s.index('/assets/ga4-config.js'))
   self.assertLess(s.index('/assets/ga4-config.js'),s.index('/assets/ga4-intent.js'))
  self.assertIn(S/'conteudos/calistenia-rio-de-janeiro/index.html', tracked)
  self.assertEqual(len(tracked),55)
  self.assertEqual(len(set(tracked)),55)
 def test_private_preview_strips_collection_and_stays_noindex(self):
  with tempfile.TemporaryDirectory() as d:
   build(Path(d))
   for p in Path(d).rglob('*.html'):
    s=p.read_text();self.assertNotRegex(s,r'<script[^>]+src="/assets/(ga4-|measurement-|performance-rc9)')
    self.assertIn('noindex,nofollow',s)
 def test_csp_preserves_only_captured_google_destinations(self):
  captured=json.loads((R/'docs/PRODUCTION_RECONCILIATION_RC10.json').read_text())['csp']
  self.assertIn('Content-Security-Policy: '+captured,(S/'_headers').read_text())
  self.assertNotIn("script-src *",captured);self.assertNotIn("'unsafe-eval'",captured)
 def test_article_reachable_sourced_and_has_no_sales_links(self):
  route='/conteudos/descanso-entre-series-hipertrofia/'
  for p in ['index.html','conteudos/index.html','sitemap.xml']:self.assertIn(route,(S/p).read_text())
  s=(S/route.lstrip('/')/'index.html').read_text()
  self.assertIn('10.3389/fspor.2024.1429789',s)
  self.assertIn('não estabelece um teto universal',s)
  self.assertNotIn('wa.me',s)
if __name__=='__main__':unittest.main(verbosity=2)
