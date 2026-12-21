#!/usr/bin/env python3
"""RC8 acceptance checks: destinations, disclosure, SEO and protected assets."""
import json, re, hashlib, unittest
from pathlib import Path
from urllib.parse import urlsplit, unquote
from html import unescape
from html.parser import HTMLParser
from xml.etree import ElementTree as ET
R=Path(__file__).resolve().parents[1]; S=R/'site'
class Doc(HTMLParser):
    def __init__(self,s): super().__init__(); self.tags=[]; self.feed(s)
    def handle_starttag(self,t,a): self.tags.append((t,dict(a)))
class Universe(unittest.TestCase):
    def test_local_links_and_fragments_across_all_pages(self):
        errors=[]
        for p in S.rglob('*.html'):
            for tag,a in Doc(p.read_text()).tags:
                if tag!='a' or 'href' not in a: continue
                u=urlsplit(a['href'])
                if u.scheme or u.netloc or not u.path: continue
                target=S/u.path.lstrip('/') if u.path.startswith('/') else p.parent/u.path
                if target.is_dir(): target/= 'index.html'
                elif not target.exists() and target.with_suffix('.html').exists(): target=target.with_suffix('.html')
                if not target.exists(): errors.append((str(p.relative_to(S)),a['href']))
                elif u.fragment and target.suffix=='.html':
                    ids={b.get('id') for _,b in Doc(target.read_text()).tags}
                    if target == S/'meu-treino/index.html':
                        # The local diary routes by fragment instead of DOM IDs.
                        app=(S/'meu-treino/app.js').read_text()
                        self.assertIn('location.hash.slice(1)', app)
                        routes=re.search(r"const pages=\[([^]]+)\]",app)
                        ids.update(re.findall(r"'(\w+)'",routes[1]))
                    if unquote(u.fragment) not in ids: errors.append((str(p.relative_to(S)),a['href']))
        self.assertEqual(errors,[])
    def test_radar_is_reachable_from_the_editorial_hub_and_its_generator(self):
        from build_editorial import hub
        pages = {'rendered': (S/'conteudos/index.html').read_text(), 'generated': hub()}
        for name, source in pages.items():
            with self.subTest(source=name):
                science = re.search(r'<section[^>]*id="ciencia"[^>]*>(.*?)</section>', source, re.S)
                self.assertIsNotNone(science)
                links = re.findall(r'<a href="/radar-performance/">(.*?)</a>', science[1], re.S)
                self.assertEqual(len(links), 1)
                expected = 'Como comparar séries com a mesma carga' if name == 'rendered' else 'Radar Performance'
                self.assertIn(expected, re.sub(r'<[^>]+>', '', links[0]))

    def test_indexable_sitemap_matches_robots_and_canonical(self):
        ns={'s':'http://www.sitemaps.org/schemas/sitemap/0.9'}
        urls=[e.text for e in ET.parse(S/'sitemap.xml').findall('.//s:loc',ns)]
        expected_count = 62
        self.assertEqual(len(urls), expected_count); self.assertEqual(len(urls),len(set(urls)))
        for url in urls:
            p=S/urlsplit(url).path.lstrip('/')
            p=(p/'index.html') if p.is_dir() else p if p.exists() else p.with_suffix('.html')
            tags=Doc(p.read_text()).tags
            self.assertFalse(any(t=='meta' and a.get('name')=='robots' and 'noindex' in a.get('content','') for t,a in tags),url)
            self.assertIn(('link',{'rel':'canonical','href':url}),tags)
        held=json.loads((R/'docs/INDEXABILITY_RC8.json').read_text())['held_routes']
        self.assertEqual(len(held),39)
        for route in held:
            self.assertNotIn('https://landerrio.com.br'+route,urls)
            self.assertRegex((S/route.lstrip('/')/'index.html').read_text(),r'name="robots" content="noindex,follow"')
    def test_structured_data_is_consistent_with_page(self):
        paths=list((S/'marcas').glob('*/index.html'))+[S/'marcas/index.html',S/'conteudos/index.html']
        paths += [S/'conteudos'/a['slug']/'index.html' for a in json.loads((R/'content/articles.json').read_text())['articles']]
        paths=[p for p in paths if p.parent.name!='alpha-laboratory']
        for p in paths:
            text=p.read_text(); url='https://landerrio.com.br/'+p.parent.relative_to(S).as_posix()+'/'
            blocks=re.findall(r'<script type="application/ld\+json">(.*?)</script>',text,re.S)
            self.assertTrue(blocks,str(p))
            nodes=[n for raw in blocks for n in json.loads(raw).get('@graph',[])]
            page=next(n for n in nodes if n['@type'] in ('WebPage','CollectionPage','Article'))
            self.assertEqual(page['url'],url)
            crumb=next(n for n in nodes if n['@type']=='BreadcrumbList')['itemListElement']
            self.assertEqual(crumb[-1]['item'],url)
            self.assertEqual([c['position'] for c in crumb],list(range(1,len(crumb)+1)))
            self.assertFalse(any(n['@type'] in ('Product','Offer','AggregateRating') for n in nodes))
    def test_review_dates_match_the_visible_guides(self):
        from datetime import date

        guides = sorted((S / 'conteudos').glob('*/index.html'))
        reviewed = 0
        for guide in guides:
            source = guide.read_text()
            if 'Texto atualizado em ' not in source:
                continue
            reviewed += 1
            with self.subTest(guide=guide.parent.name):
                label = re.search(r'Texto atualizado em <time datetime="([^"]+)">([^<]+)</time>', source)
                self.assertIsNotNone(label)
                day = date.fromisoformat(label[1])
                self.assertEqual(label[2], day.strftime('%d/%m/%Y'))
                blocks = re.findall(r'<script type="application/ld\+json">(.*?)</script>', source, re.S)
                nodes = [node for block in map(json.loads, blocks) for node in block.get('@graph', [block])]
                article, = [node for node in nodes if node.get('@type') == 'Article']
                self.assertEqual(article['dateModified'], label[1])
        self.assertEqual(reviewed, len(guides))
        self.assertGreater(reviewed, 0)

    def test_caderno_article_matches_the_visible_headline_and_sources(self):
        entries = sorted((S / 'enciclopedia/cadernos').glob('*/index.html'))
        self.assertTrue(entries)
        for entry in entries:
            with self.subTest(entry=entry.parent.name):
                source = entry.read_text()
                schema = re.search(r'<script type="application/ld\+json">(.*?)</script>', source, re.S)
                nodes = json.loads(schema[1])['@graph']
                page, = [node for node in nodes if node['@type'] == 'WebPage']
                articles = [node for node in nodes if node['@type'] == 'Article']
                self.assertEqual(len(articles), 1)
                article = articles[0]
                self.assertEqual(page['mainEntity'], {'@id': article['@id']})
                self.assertEqual(article['mainEntityOfPage'], {'@id': page['@id']})
                self.assertNotEqual(article['@id'], page['@id'])
                headline = re.search(r'<h1[^>]*>(.*?)</h1>', source, re.S)[1]
                self.assertEqual(article['headline'], unescape(re.sub(r'<[^>]+>', '', headline)))
                references = re.search(r'<section class="sources"[^>]*>(.*?)</section>', source, re.S)[1]
                urls = [attrs['href'] for tag, attrs in Doc(references).tags if tag == 'a']
                self.assertTrue(urls)
                self.assertEqual(article['citation'], urls)

    def test_encyclopedia_hubs_are_websites_for_social_sharing(self):
        expected = {'index.html': 'CollectionPage', 'cadernos/index.html': 'CollectionPage',
                    'metodologia/index.html': 'AboutPage'}
        for filename, kind in expected.items():
            with self.subTest(page=filename):
                source = (S / 'enciclopedia' / filename).read_text()
                tags = [a['content'] for t, a in Doc(source).tags
                        if t == 'meta' and a.get('property') == 'og:type']
                self.assertEqual(tags, ['website'])
                scripts = re.findall(r'<script type="application/ld\+json">(.*?)</script>', source, re.S)
                types = {node['@type'] for data in map(json.loads, scripts)
                         for node in data.get('@graph', [data])}
                self.assertIn(kind, types)
                self.assertNotIn('Article', types)

    def test_approved_hero_photo_title_and_destinations_are_preserved(self):
        fixture=R/'docs/fixtures/rc9-approved-home.html'
        self.assertEqual(hashlib.sha256(fixture.read_bytes()).hexdigest(),'a9392ff31ec63f2542ab431af452ee36c796699c78dd2716fd889847bcd50618')
        before=fixture.read_text()
        after=(S/'index.html').read_text()
        extract=lambda s:re.search(r'<section\b[^>]*id="inicio"[^>]*>.*?</section>',s,re.S)[0]
        old,new=extract(before),extract(after)
        self.assertIn('/assets/flagship-hero-mobile-rc2.avif', old)
        self.assertIn('/assets/flagship-hero-mobile-rc2.avif', new)
        # The previous hero stays available in the archive. Test all four new variants.
        for filename, digest in {'origem.webp': 'f1fcc66c83affb5d8946410e197104e8238eea357d7366967bb7ff299502477c',
                  'origem-768.webp': '99886014e1ab8310fcfbe24597ea197e9b583686b1ef458d6ae38de2412a5187'}.items():
            self.assertEqual(hashlib.sha256((S/'assets/maison'/filename).read_bytes()).hexdigest(), digest)
        images = {
            "treino-1320.avif": "ece4de8e8efea2bc64ce93ebc6f05567b0b1ceca7febc09da7c7a9c2222a72c8",
            "treino-1320.webp": "67fcd9b1fd558cd05f59a7bfdef39cb6e064d2f069490a1dc988f58704c5a88f",
            "treino-840.avif": "dad457ff81b117a74a12c481f64521f2264576f11a720598b2bfb9434ab91aee",
            "treino-840.webp": "30e5911216686a7738d69f88c7a5347346dbbcee4500170ca313fc5aa5495c49"
}
        picture = re.search(r'<picture.*?</picture>', new, re.S)[0]
        for filename, digest in images.items():
            self.assertIn('/assets/maison/' + filename, picture)
            self.assertEqual(hashlib.sha256((S/'assets/maison'/filename).read_bytes()).hexdigest(), digest)
        self.assertIn('fetchpriority="high"', picture)
        sources = [(t,a) for t,a in Doc(picture).tags if t in ('img','source')]
        self.assertEqual([t for t,_ in sources], ['source','img'])
        source, img = [a for t,a in sources]
        preload, = [a for t,a in Doc(after).tags if t=='link' and a.get('as')=='image' and a.get('rel')=='preload']
        self.assertEqual(preload['imagesrcset'],source['srcset'])
        self.assertEqual(source['type'],preload['type'])
        self.assertEqual(source['type'],'image/avif')
        self.assertEqual(preload['imagesizes'],source['sizes'])
        self.assertEqual(source['sizes'],img['sizes'])
        self.assertEqual((img['width'],img['height']),('1320','1056'))
        self.assertEqual(img['fetchpriority'],'high')
        self.assertNotEqual(img.get('loading'), 'lazy')
        self.assertIn('Good Vito',img['alt'])
        self.assertEqual(preload['href'],'/assets/maison/treino-1320.avif')
        self.assertEqual(img['src'],'/assets/maison/treino-1320.webp')
        self.assertEqual(img['srcset'],source['srcset'].replace('.avif','.webp'))
        self.assertIn('id="mais-cenas"',new)
        self.assertNotIn('maison/origem.webp',after)
        headline = re.search(r'<h1.*?>(.*?)</h1>', new, re.S)[1]
        self.assertEqual(re.sub(r'<[^>]+>', '', headline).strip(), 'Você escolhe o objetivo. A gente entrega.')
        hero_links=[a for t,a in Doc(new).tags if t=='a' and a.get('data-placement')=='hero']
        self.assertEqual(len(hero_links), 3)
        *routes, primary = hero_links
        self.assertEqual(primary.get('data-profile'), 'geral')
        self.assertIn('data-wa', primary)
        self.assertTrue(primary['href'].startswith('https://wa.me/5521920043538?text='))
        self.assertEqual({a.get('data-profile'): a.get('href') for a in routes},
                         {'atacado': '/atacado/', 'varejo': '/varejo/'})
        self.assertTrue(all('data-wa' not in a and 'target' not in a for a in routes))
    def test_directory_without_javascript_has_all_destinations(self):
        text=(S/'marcas/index.html').read_text(); tags=Doc(text).tags
        cards=[a for t,a in tags if t=='a' and 'data-brand' in a]
        self.assertEqual(len(cards),16); self.assertTrue(all('hidden' not in a for a in cards))
        for slug in ('king-pharma','alpha-pharma'):
            card, = [a for a in cards if a['data-brand']==slug]
            self.assertEqual(card['data-category'],'verificacao')
            self.assertEqual(card['href'],f'/marcas/{slug}/')
        self.assertIn('data-enhanced hidden',text)
    def test_brand_lists_match_the_visible_navigation(self):
        names={b['slug']:b['name'] for b in json.loads((R/'content/brands.json').read_text())['brands']}
        self.assertEqual(len(names),16)
        for path in ('index.html','marcas/index.html'):
            with self.subTest(path=path):
                text=(S/path).read_text()
                cards=[a for t,a in Doc(text).tags if t=='a' and 'data-brand' in a]
                self.assertCountEqual([a['data-brand'] for a in cards],names.keys())
                blocks=re.findall(r'<script type="application/ld\+json">(.*?)</script>',text,re.S)
                listing, = [n for raw in blocks for n in json.loads(raw).get('@graph',[]) if n['@type']=='ItemList']
                self.assertEqual(listing['numberOfItems'],len(cards))
                items=listing['itemListElement']
                self.assertEqual(len(items),len(cards))
                for position,(card,item) in enumerate(zip(cards,items),1):
                    self.assertEqual(item['position'],position)
                    self.assertEqual(item['name'],names[card['data-brand']])
                    self.assertEqual(item['url'],'https://landerrio.com.br'+card['href'])
    def test_brands_are_unique_specific_and_sourced(self):
        brands=json.loads((R/'content/brands.json').read_text())['brands']
        self.assertEqual(len({b['slug'] for b in brands}),16)
        self.assertEqual(len({b['summary'] for b in brands}),16)
        self.assertEqual(sum(len(b['faqs']) for b in brands),53)
        for b in brands:
            if b['indexable']: self.assertTrue(b['sources'])
            self.assertGreaterEqual(len(b['knowledge']),1)
            page=(S/'marcas'/b['slug']/'index.html').read_text()
            if b['slug'] == 'indufar':
                # A página publicada em 18/12 foi revisada fora do gerador.
                questions = re.findall(r'<summary>([^<>]+)</summary>', page)
                self.assertEqual(questions, ['A Indufar mudou a fórmula?',
                    'O código da caixa substitui a leitura do frasco?',
                    'Qual aplicativo devo usar, AuthNow ou ScanVoyage Next?',
                    'A embalagem antiga é falsa?', 'Como consultar a Indufar sobre um lote?'])
                self.assertIn('https://www.indufar.com.py/blog/76', page)
                self.assertIn('70862', page)
            else:
                for faq in b['faqs']: self.assertIn(faq['question'],page)
            self.assertNotRegex(page,r'https://wa.me|"@type"\s*:\s*"Offer"')
    def test_preview_harness_is_not_in_release(self):
        self.assertFalse((S/'__qa').exists())
if __name__=='__main__': unittest.main(verbosity=2)
