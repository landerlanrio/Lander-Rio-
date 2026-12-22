#!/usr/bin/env python3
"""Regression contracts for real, brand-specific destinations and attributed data."""
import json, re, unittest
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
ROOT=Path(__file__).resolve().parents[1]
SITE=ROOT/'site'
DATA=json.loads((ROOT/'content/brands.json').read_text())['brands']
REVIEW_PROFILES={'king-pharma':'King Pharma','alpha-pharma':'Alpha Pharma Healthcare'}
class Document(HTMLParser):
    def __init__(self,text):super().__init__();self.tags=[];self.feed(text)
    def handle_starttag(self,tag,attrs):self.tags.append((tag,dict(attrs)))
class Brands(unittest.TestCase):
    def test_every_gallery_card_reaches_its_own_brand(self):
        expected={b['slug'] for b in DATA}
        self.assertEqual(len(expected),16)
        for path in ['index.html','marcas/index.html']:
            links=[a for t,a in Document((SITE/path).read_text()).tags if t=='a' and 'data-brand' in a]
            self.assertCountEqual([a['data-brand'] for a in links],expected)
            self.assertEqual(len({a['href'] for a in links}),16)
            for a in links:
                self.assertEqual(a['href'],'/marcas/'+a['data-brand']+'/')
                self.assertTrue((SITE/a['href'].lstrip('/')/'index.html').is_file())
    def test_review_profiles_are_distinct_and_withheld_from_search(self):
        sitemap=(SITE/'sitemap.xml').read_text()
        for slug,name in REVIEW_PROFILES.items():
            with self.subTest(slug=slug):
                url=f'https://landerrio.com.br/marcas/{slug}/'
                source=(SITE/'marcas'/slug/'index.html').read_text()
                tags=Document(source).tags
                self.assertEqual([a.get('content') for t,a in tags if t=='meta' and a.get('name')=='robots'],['noindex,follow'])
                self.assertEqual([a.get('href') for t,a in tags if t=='link' and a.get('rel')=='canonical'],[url])
                self.assertNotIn(url,sitemap)
                self.assertEqual(sum(t=='h1' for t,a in tags),1)
                self.assertIn(f'<h1 id="brand-title">{name}</h1>',source)
                self.assertEqual([a.get('data-brand') for t,a in tags if t=='figure' and 'data-brand' in a],[slug])
                self.assertEqual([a['src'] for t,a in tags if t=='img' and '/logos/' in a.get('src','')],[f'/assets/logos/{slug}.webp'])
                self.assertIn('<h3>Catálogo em verificação</h3>',source)
                self.assertIn('não indica parceria oficial',source)
                self.assertNotRegex(source,r'wa\.me|data-wa\b|"@type"\s*:\s*"(?:Product|Offer|AggregateRating)"')
    def test_review_profiles_include_sourced_cards_and_work_without_scripts(self):
        from build_review_profiles import render
        version=json.loads((SITE/'release.json').read_text())['version']
        directory=(SITE/'marcas/index.html').read_text()
        for slug,domain in [('king-pharma','kingpharma.com.mx'),('alpha-pharma','www.alpha-pharma.com')]:
            with self.subTest(slug=slug):
                b=next(b for b in DATA if b['slug']==slug)
                page=(SITE/'marcas'/slug/'index.html').read_text()
                self.assertFalse(b['indexable'])
                self.assertEqual(render(page,b,version),page)
                self.assertIn(b['summary'],directory)
                self.assertIn('data-search="'+b['search']+'"',directory)
                self.assertNotIn('Ver o que falta verificar',page)
                self.assertEqual(page.count('class="ba-product-group"'),3)
                self.assertEqual(page.count('class="ba-product"'),6)
                self.assertEqual(page.count('<details><summary>'),4)
                self.assertEqual([p['source'] for p in b['products']],list(range(1,7)))
                tags=Document(page).tags
                linked=[a['href'] for t,a in tags if t=='a' and a.get('class')=='ba-source-ref']
                self.assertEqual(linked,[f'#fonte-{n}' for n in range(1,7)])
                for n,source in enumerate(b['sources'],1):
                    self.assertEqual(urlsplit(source['url']).hostname,domain)
                    self.assertIn(f'<li id="fonte-{n}"><a href="{source["url"]}"',page)
                self.assertEqual(len(set(s['url'] for s in b['sources'])),len(b['sources']))

    def test_indufar_lot_guidance_points_to_manufacturer(self):
        from build_universe import profile

        index = next(i for i, brand in enumerate(DATA) if brand['slug'] == 'indufar')
        brand = DATA[index]
        question = 'Como consultar a Indufar sobre um lote?'
        urls = ('https://www.indufar.com.py/contacto', 'https://www.indufar.com.py/blog/62')
        rendered = (SITE / 'marcas/indufar/index.html').read_text()
        for page in (profile(brand, index, DATA), rendered):
            self.assertIn(question, page)
            for url in urls:
                # Each source is linked directly in the guidance and listed in the bibliography.
                self.assertEqual(sum(tag == 'a' and attrs.get('href') == url
                                     for tag, attrs in Document(page).tags),
                                 4 if url.endswith('contacto') and page == rendered else 2)
            graph = json.loads(re.search(r'<script type="application/ld\+json">(.+?)</script>',
                                         page, re.S).group(1))['@graph']
            modified = '2026-12-18' if page == rendered else brand['verified_on']
            self.assertEqual(graph[0]['dateModified'], modified)
            self.assertIn(f'<time datetime="{modified}">', page)
            if page == rendered:
                self.assertEqual(page.count(f'<time datetime="{modified}">'), 2)
                self.assertGreaterEqual(page.count('href="https://www.indufar.com.py/blog/76"'), 3)
            else:
                self.assertIn(f'<time datetime="{brand["verified_on"]}">', page)
            self.assertNotIn('wa.me', page)

    def test_all_original_routes_still_exist(self):
        original=json.loads((SITE/'manifest-v23-10.json').read_text())['files']
        for name in original:
            if name.endswith('.html'):self.assertTrue((SITE/name).is_file(),name)
    def test_profiles_match_their_brand_and_own_logo(self):
        for b in DATA:
            s=(SITE/'marcas'/b['slug']/'index.html').read_text();d=Document(s)
            title = 'T.G. 15 mg <br><em>Nova embalagem</em>' if b['slug'] == 'indufar' else b['name']
            if b['slug'] == 'indufar':
                self.assertIn('<h2 id="about-title">Indufar CISA</h2>',s)
            self.assertIn('<h1 id="brand-title">'+title+'</h1>',s)
            self.assertIn(b['image']['src'],s)
            self.assertEqual(sum(t=='h1' for t,a in d.tags),1)
            self.assertNotIn('Esta página mantém uma referência de navegação',s)
            self.assertNotIn('wa.me',s)
            ids=[a['id'] for t,a in d.tags if 'id' in a]
            self.assertEqual(len(ids),len(set(ids)))
            for t,a in d.tags:
                if a.get('href','').startswith('#'):self.assertIn(a['href'][1:],ids)
    def test_product_references_have_an_attributed_source(self):
        total=0
        for b in DATA:
            for p in b['products']:
                total+=1;self.assertGreaterEqual(p['source'],1);self.assertLessEqual(p['source'],len(b['sources']))
                self.assertEqual(urlsplit(b['sources'][p['source']-1]['url']).scheme,'https')
        self.assertEqual(total,74)
    def test_unknown_catalogs_are_explicit_and_not_conflated(self):
        pending={b['slug'] for b in DATA if not b['products']}
        self.assertEqual(pending,{'zphc','alpha-x-prime','synedica'})
        for slug in pending:self.assertIn('Catálogo em verificação',(SITE/'marcas'/slug/'index.html').read_text())
    def test_logo_binary_provenance_is_unchanged(self):
        import hashlib
        evidence=json.loads((ROOT/'docs/LOGOS_RC5_ASSETS.json').read_text())
        for asset in evidence['assets']:
            for output in asset['outputs']:
                self.assertEqual(hashlib.sha256((SITE/output['path']).read_bytes()).hexdigest(),output['sha256'])
    def test_new_routes_are_in_sitemap(self):
        s=(SITE/'sitemap.xml').read_text()
        for b in DATA:self.assertEqual(('https://landerrio.com.br/marcas/'+b['slug']+'/') in s,b['indexable'])
if __name__=='__main__':unittest.main(verbosity=2)
