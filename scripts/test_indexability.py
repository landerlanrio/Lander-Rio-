#!/usr/bin/env python3
"""Regression scenarios for accidental visibility and sitemap changes."""
import json
import tempfile
import unittest
from datetime import date
from pathlib import Path
from xml.etree import ElementTree
from urllib.parse import urlsplit
from urllib.robotparser import RobotFileParser
from audit_indexability import (
    ROOT, Page, inspect, netlify_headers, header_directives, sitemap_urls, audit, unreachable_pages,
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
        # The hub added the Cadernos collection on 2026-11-18 (3648d7e).
        for path in (ROOT / 'site').rglob('*sitemap*.xml'):
            with self.subTest(sitemap=path.name):
                for entry in ElementTree.parse(path).getroot():
                    if entry.findtext('{*}loc') == 'https://landerrio.com.br/enciclopedia/':
                        stamp = entry.findtext('{*}lastmod')
                        if stamp is not None:
                            self.assertGreaterEqual(date.fromisoformat(stamp[:10]), date(2026, 11, 18))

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

    def test_scoped_netlify_headers(self):
        text = '/*\n  X-Robots-Tag: googlebot: noindex\n/private/*\n  X-Robots-Tag: none\n'
        self.assertEqual(netlify_headers(text, '/'), ['googlebot: noindex'])
        self.assertEqual(netlify_headers(text, '/private/a'), ['googlebot: noindex', 'none'])

    def test_undeclared_pages_and_duplicate_sitemap_fail(self):
        with tempfile.TemporaryDirectory() as d:
            site = Path(d)
            (site / 'index.html').write_text(self.text)
            (site / 'new.html').write_text(self.text)
            (site / 'robots.txt').write_text('User-agent: *\nAllow: /\n')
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
