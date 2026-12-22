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
  self.assertEqual(expected_intent, 'c1040793c1b100753bf369afcfee864f94676d1a266499aeae5408566ce353e1')
  # Pin the reviewed replacements independently of the generated manifest.
  self.assertEqual(hashlib.sha256((S/'assets/ga4-config.js').read_bytes()).hexdigest(), '97230bdcfdd416e703152121abd8c9d7b7f551a535f6551e4235696804ab9f07')
  self.assertEqual(hashlib.sha256((S/'assets/measurement-v23-2.js').read_bytes()).hexdigest(), '19bc567cd48a34526d43d0d1b961d3d7d53d60bceff0d8615ad550ab6898b277')
  self.assertEqual(hashlib.sha256((S/'assets/ga4-intent.js').read_bytes()).hexdigest(), 'a40e12a79ff4ec72df5c136f95df761834a404322224c5bc0880fe9e82d23eee')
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
  # The active News revision adds exactly six approved image paths.
  images='https://www.olimpiadatododia.com.br/wp-content/uploads/ https://correrporprazer.com/wp-content/uploads/ https://fitnessvolt.com/wp-content/uploads/ https://www.esportelandia.com.br/thumbor/ https://webrun.com.br/wp-content/uploads/ https://www.fitnessbrasil.com.br/wp-content/uploads/'
  expected=captured.replace("img-src 'self' data:", "img-src 'self' data: "+images)
  self.assertEqual(re.findall(r'Content-Security-Policy: (.+)',(S/'_headers').read_text()),[expected])
  self.assertNotIn("script-src *",captured);self.assertNotIn("'unsafe-eval'",captured)
 def test_article_reachable_sourced_and_has_no_sales_links(self):
  route='/conteudos/descanso-entre-series-hipertrofia/'
  for p in ['index.html','conteudos/index.html','sitemap.xml']:self.assertIn(route,(S/p).read_text())
  s=(S/route.lstrip('/')/'index.html').read_text()
  self.assertIn('10.3389/fspor.2024.1429789',s)
  self.assertIn('não estabelece um teto universal',s)
  self.assertNotIn('wa.me',s)
if __name__=='__main__':unittest.main(verbosity=2)
