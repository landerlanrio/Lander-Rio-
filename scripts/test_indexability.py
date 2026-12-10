#!/usr/bin/env python3
"""Regression scenarios for accidental visibility and sitemap changes."""
import json
import tempfile
import unittest
from unittest.mock import patch
from datetime import date
from pathlib import Path
from xml.etree import ElementTree
from urllib.parse import urlsplit
from urllib.robotparser import RobotFileParser
from audit_indexability import (
    ROOT, Page, inspect, netlify_headers, header_directives, sitemap_urls, sitemap_declarations, audit, unreachable_pages,
)


class Indexability(unittest.TestCase):
    def setUp(self):
        self.row = {'path': 'index.html', 'canonical': 'https://landerrio.com.br/', 'indexable': True}
        self.text = '<link rel="canonical" href="https://landerrio.com.br/"><meta name="robots" content="index,follow">'
        self.robots = RobotFileParser(); self.robots.parse(['User-agent: *', 'Allow: /'])

    def check_page(self, text=None, headers=None, row=None, sitemap=None, status=200, final_url=None):
        return inspect(row or self.row, text or self.text, headers or [], status,
                       self.robots, sitemap if sitemap is not None else {self.row['canonical']}, final_url)['errors']

    def test_encyclopedia_lastmod_covers_the_cadernos_publication(self):
        # Editorial collection added on 2026-11-18 (3648d7e).
        site = ROOT / 'site'
        stamps = []
        for path in (site / 'sitemap.xml', site / 'enciclopedia/sitemap-enciclopedia.xml'):
            with self.subTest(sitemap=path.name):
                entries = [entry for entry in ElementTree.parse(path).getroot()
                           if entry.findtext('{*}loc') == 'https://landerrio.com.br/enciclopedia/']
                self.assertEqual(len(entries), 1)
                stamp = entries[0].findtext('{*}lastmod')
                self.assertIsNotNone(stamp)
                self.assertGreaterEqual(date.fromisoformat(stamp[:10]), date(2026, 11, 18))
                stamps.append(stamp)
        self.assertEqual(len(set(stamps)), 1)

    def test_educational_tools_hub_uses_current_brand(self):
        html = (ROOT / 'site/ferramentas/index.html').read_text(encoding='utf-8')
        self.assertNotIn('LANDER RIO', html)
        self.assertNotIn('LANDER. RIO', html)
        self.assertIn('Ferramentas de treino e alimentação grátis | LANDERLAN RIO</title>', html)
        self.assertEqual(html.count('<strong>LANDERLAN<span> RIO</span></strong>'), 2)
        self.assertIn('class="landerlan-tools-hub"', html)
        self.assertIn('/assets/landerlan-tools.css?v=20261206-hub', html)
        self.assertIn('href="https://landerrio.com.br/ferramentas/" rel="canonical"', html)
        self.assertIn('content="index,follow" name="robots"', html)
        for route in ('/treino/', '/dieta/'):
            with self.subTest(route=route):
                self.assertIn(f'href="{route}"', html)
        self.assertIn('Não substituem avaliação e acompanhamento profissional.', html)
        css = (ROOT / 'site/assets/landerlan-tools.css').read_text(encoding='utf-8')
        self.assertIn('.landerlan-tools-hub .lr-wordmark strong span{color:#D6A84A!important}', css)

    def test_baseline_is_allowed(self):
        self.assertEqual(self.check_page(), [])

    def test_noindex_injected_into_indexable_page_is_blocked(self):
        self.assertIn('unexpected_noindex', self.check_page(self.text + '<meta name="googlebot" content="NOINDEX">'))

    def test_none_directive_and_header_override_are_blocked(self):
        self.assertIn('unexpected_noindex', self.check_page(headers=['googlebot: none']))
        self.assertIn('unexpected_noindex', self.check_page(headers=['noindex, nofollow']))
        self.assertEqual(self.check_page(headers=['otherbot: noindex']), [])

    def test_intentional_noindex_cannot_be_removed(self):
        row = {**self.row, 'indexable': False}
        self.assertIn('intentional_noindex_removed', self.check_page(row=row, sitemap=set()))
        self.assertEqual(self.check_page(text=self.text.replace('index,follow', 'noindex,follow'), row=row, sitemap=set()), [])

    def test_canonical_and_redirect_changes_are_blocked(self):
        self.assertIn('canonical_mismatch', self.check_page(self.text.replace('landerrio.com.br/', 'landerrio.com.br/other/')))
        self.assertIn('unexpected_redirect', self.check_page(final_url='https://landerrio.com.br/other/'))

    def test_sitemap_and_http_failures_are_not_passes(self):
        self.assertIn('sitemap_policy_mismatch', self.check_page(sitemap=set()))
        self.assertIn('unexpected_http_status', self.check_page(status=503))

    def test_robots_block_is_detected(self):
        self.robots = RobotFileParser()
        self.robots.parse(['User-agent: *', 'Disallow: /'])
        self.assertIn('indexable_page_blocked_by_robots', self.check_page())

    def test_confirmation_pages_keep_their_crawl_exclusions(self):
        robots = RobotFileParser()
        robots.parse((ROOT / 'site/robots.txt').read_text().splitlines())
        for section in ('business-desk', 'radar-performance'):
            with self.subTest(section=section):
                self.assertTrue(robots.can_fetch('Googlebot', f'/{section}/'))
                self.assertFalse(robots.can_fetch('Googlebot', f'/{section}/recebido/'))

    def test_scoped_netlify_headers(self):
        text = '/*\n  X-Robots-Tag: googlebot: noindex\n/private/*\n  X-Robots-Tag: none\n'
        self.assertEqual(netlify_headers(text, '/'), ['googlebot: noindex'])
        self.assertEqual(netlify_headers(text, '/private/a'), ['googlebot: noindex', 'none'])

    def test_undeclared_pages_and_duplicate_sitemap_fail(self):
        with tempfile.TemporaryDirectory() as d:
            site = Path(d)
            (site / 'index.html').write_text(self.text)
            (site / 'new.html').write_text(self.text)
            (site / 'robots.txt').write_text('User-agent: *\nAllow: /\nSitemap: https://landerrio.com.br/sitemap.xml\n')
            (site / '_headers').write_text('/*\n  X-Content-Type-Options: nosniff\n')
            (site / 'sitemap.xml').write_text('<urlset><url><loc>https://landerrio.com.br/</loc></url><url><loc>https://landerrio.com.br/</loc></url></urlset>')
            result = audit(site, {'origin': 'https://landerrio.com.br', 'baseline_commit': 'fixture', 'pages': [self.row]})
            self.assertEqual(result['status'], 'FAIL')
            self.assertEqual(len(result['errors']), 2)

    def test_orphan_with_an_inlink_from_an_unreachable_page(self):
        graph = {'/': {'/conteudos/'}, '/conteudos/': set(),
                 '/recebido/': {'/radar/'}, '/radar/': set()}
        intended = {'/', '/conteudos/', '/radar/'}
        self.assertEqual(unreachable_pages('/', graph, intended), ['/radar/'])
        graph['/conteudos/'].add('/radar/')
        self.assertEqual(unreachable_pages('/', graph, intended), [])

    def test_links_exclude_nofollow_and_resolve_relative_fragments(self):
        page = Page('<a href="/radar/#intro">Radar</a><a href="../other/">Other</a>'
                    '<a href="/hidden/" rel="NoFoLLoW noopener">Hidden</a>')
        self.assertEqual(page.links, {'/radar/#intro', '../other/'})

    def test_audit_reachability_and_page_nofollow(self):
        origin = 'https://landerrio.com.br'
        rows = [self.row, {'path': 'radar/index.html', 'canonical': origin + '/radar/', 'indexable': True}]
        with tempfile.TemporaryDirectory() as d:
            site = Path(d)
            (site / 'radar').mkdir()
            (site / 'radar/index.html').write_text('<link rel="canonical" href="' + origin + '/radar/">')
            (site / 'robots.txt').write_text('User-agent: *\nSitemap: https://landerrio.com.br/sitemap.xml\n')
            (site / '_headers').write_text('')
            (site / 'sitemap.xml').write_text('<urlset>' + ''.join('<url><loc>' + r['canonical'] + '</loc></url>' for r in rows) + '</urlset>')
            policy = {'origin': origin, 'baseline_commit': 'fixture', 'pages': rows}
            for extra, expected in [('', 'FAIL'), ('<a href="radar/#intro">Radar</a>', 'PASS'),
                                    ('<a rel="nofollow" href="radar/">Radar</a>', 'FAIL'),
                                    ('<meta name="robots" content="nofollow"><a href="radar/">Radar</a>', 'FAIL')]:
                with self.subTest(extra=extra):
                    (site / 'index.html').write_text(self.text + extra)
                    result = audit(site, policy)
                    self.assertEqual(result['status'], expected)
                    if expected == 'FAIL':
                        self.assertIn({'unreachable_from_home': [origin + '/radar/']}, result['errors'])

    def test_legacy_redirects_only_cover_known_training_pages(self):
        lines = (ROOT / 'site/_redirects').read_text().splitlines()
        rules = [line.split() for line in lines if line.startswith('/performance-lab/')]
        self.assertEqual(rules, [['/performance-lab/', '/treino/', '301!']])

    def test_legal_aliases_override_existing_html_files(self):
        site = ROOT / 'site'
        rules = [line.split() for line in (site / '_redirects').read_text().splitlines()
                 if line.strip() and not line.lstrip().startswith('#')]
        for route in ('/privacidade', '/termos'):
            with self.subTest(route=route):
                alias = route + '.html'
                self.assertEqual([r for r in rules if r[0] in (alias, route)],
                                 [[alias, route, '301!']])
                page = Page((site / alias.lstrip('/')).read_text())
                self.assertEqual(page.canonicals, ['https://landerrio.com.br' + route])

    def sitemap_fixture(self, site):
        (site / 'index.html').write_text(self.text)
        (site / '_headers').write_text('/*\n  X-Content-Type-Options: nosniff\n')
        (site / 'robots.txt').write_text('User-agent: *\nAllow: /\nSitemap: https://landerrio.com.br/sitemap.xml\n')
        (site / 'sitemap.xml').write_text('<urlset><url><loc>https://landerrio.com.br/</loc></url></urlset>')
        (site / 'editorial-sitemap.xml').write_text((site / 'sitemap.xml').read_text())
        return {'origin': 'https://landerrio.com.br', 'baseline_commit': 'fixture', 'pages': [self.row]}

    def test_sitemap_declaration_parsing_and_missing_primary(self):
        self.assertEqual(sitemap_declarations('  sItEmAp : https://landerrio.com.br/sitemap.xml # note\n# Sitemap: ignored'), {'https://landerrio.com.br/sitemap.xml'})
        with tempfile.TemporaryDirectory() as d:
            site = Path(d)
            policy = self.sitemap_fixture(site)
            self.assertEqual(audit(site, policy)['status'], 'PASS')
            (site / 'robots.txt').write_text('User-agent: *\nAllow: /\nSitemap: https://example.com/sitemap.xml\n')
            result = audit(site, policy)
            self.assertEqual(result['status'], 'FAIL')
            self.assertTrue(any('missing_sitemap_declaration' in error for error in result['errors']))
            self.assertTrue(any('unknown_sitemap_declarations' in error for error in result['errors']))

    def test_sitemap_xml_rejects_invalid_root_and_missing_loc(self):
        for xml in ('<html><loc>https://landerrio.com.br/</loc></html>',
                    '<sitemapindex><sitemap><loc>https://landerrio.com.br/sitemap.xml</loc></sitemap></sitemapindex>',
                    '<urlset><url/></urlset>', '<urlset><url><loc> </loc></url></urlset>',
                    '<urlset><url><loc>a</loc><loc>b</loc></url></urlset>'):
            with self.subTest(xml=xml), self.assertRaises(ValueError):
                sitemap_urls(xml)
        self.assertEqual(sitemap_urls('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"><url><loc>https://landerrio.com.br/</loc><image:image><image:loc>https://landerrio.com.br/image.jpg</image:loc></image:image></url></urlset>'), ['https://landerrio.com.br/'])

    def test_local_auxiliary_sitemap_duplicates_and_unapproved_urls(self):
        with tempfile.TemporaryDirectory() as d:
            site = Path(d)
            policy = self.sitemap_fixture(site)
            (site / 'editorial-sitemap.xml').write_text('<urlset><url><loc>https://landerrio.com.br/private/</loc></url><url><loc>https://landerrio.com.br/private/</loc></url></urlset>')
            result = audit(site, policy)
            self.assertEqual(result['status'], 'FAIL')
            issue = next(error['auxiliary_sitemap_mismatch'] for error in result['errors'] if 'auxiliary_sitemap_mismatch' in error)
            self.assertEqual(issue['duplicates'], 1)
            self.assertEqual(issue['unapproved'], ['https://landerrio.com.br/private/'])

    def test_live_auxiliary_sitemap_missing_url_or_http_error(self):
        with tempfile.TemporaryDirectory() as d:
            site = Path(d)
            policy = self.sitemap_fixture(site)
            origin = policy['origin']
            control = {origin + '/robots.txt': (200, (site / 'robots.txt').read_text(), [], origin + '/robots.txt'),
                       origin + '/sitemap.xml': (200, (site / 'sitemap.xml').read_text(), [], origin + '/sitemap.xml'),
                       origin + '/': (200, self.text, [], origin + '/')}
            aux_url = origin + '/editorial-sitemap.xml'
            scenarios = [(200, (site / 'editorial-sitemap.xml').read_text(), [], aux_url),
                         (200, '<urlset/>', [], aux_url),
                         (503, '', [], aux_url),
                         (200, (site / 'editorial-sitemap.xml').read_text(), [], origin + '/other.xml')]
            for index, response in enumerate(scenarios):
                with self.subTest(response=index):
                    with patch('audit_indexability.fetch', side_effect=lambda url: {**control, aux_url: response}[url]) as fetch_mock:
                        result = audit(site, policy, live=True)
                    self.assertIn(aux_url, [call.args[0] for call in fetch_mock.call_args_list])
                    self.assertEqual(result['status'], 'PASS' if index == 0 else 'FAIL')
                    if index == 1:
                        self.assertTrue(any('auxiliary_sitemap_mismatch' in error for error in result['errors']))
                    elif index > 1:
                        self.assertTrue(any('auxiliary_sitemap_http' in error for error in result['errors']))

    def test_auxiliary_sitemaps_exclude_noindex_pages(self):
        site = ROOT / 'site'
        policy = json.loads((ROOT / 'content/indexability-policy.json').read_text())
        pages = {row['canonical']: row for row in policy['pages']}
        headers = (site / '_headers').read_text()
        auxiliary = sorted(path for path in site.rglob('*sitemap*.xml')
                           if path != site / 'sitemap.xml')
        self.assertTrue(auxiliary, 'Expected at least one auxiliary sitemap to check')
        for path in auxiliary:
            for url in sitemap_urls(path.read_text()):
                with self.subTest(sitemap=path.relative_to(site).as_posix(), url=url):
                    self.assertIn(url, pages, 'Auxiliary sitemap URL must be in the reviewed inventory')
                    row = pages[url]
                    self.assertTrue(row['indexable'], 'Auxiliary sitemap includes a held/noindex page')
                    page = Page((site / row['path']).read_text())
                    route = urlsplit(url).path
                    directives = set(page.directives + header_directives(netlify_headers(headers, route)))
                    self.assertFalse(directives & {'noindex', 'none'},
                                     'Auxiliary sitemap includes a page with a noindex directive')


if __name__ == '__main__':
    unittest.main(verbosity=2)
