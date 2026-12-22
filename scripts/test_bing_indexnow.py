"""Testes inteiramente offline."""
from contextlib import redirect_stdout
from io import StringIO
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import bing_indexnow as ix
from audit_bing_coverage import coverage


def html(path, content='Treino'):
    return (f'<title>Guia</title><meta name="description" content="Guia de treino">'
            f'<link rel="canonical" href="{ix.SITE}{path}"><main><nav>Menu</nav>'
            f'{content}<script>v1</script><footer>Rodapé</footer></main>').encode()


class ManifestTransformationTest(unittest.TestCase):
    def setUp(self):
        self.served = ix.RADAR_FORM_SERVED + b'<input name="website"></form>Editorial'
        self.source = self.served.replace(ix.RADAR_FORM_SERVED, ix.RADAR_FORM_SOURCE)
        self.expected = ix.digest(self.source)

    def test_exact_original_always_matches(self):
        self.assertTrue(ix.matches_manifest('/', self.source, self.expected))

    def test_exact_netlify_processing_only_on_radar(self):
        self.assertTrue(ix.matches_manifest(ix.RADAR, self.served, self.expected))
        self.assertFalse(ix.matches_manifest('/dieta/', self.served, self.expected))

    def test_changed_or_duplicate_content_fails(self):
        for data in (self.served.replace(b'Editorial', b'Alterado'),
                     self.served.replace(b'name="website"', b'name="other"'),
                     self.served + ix.RADAR_FORM_SERVED):
            with self.subTest(data=data):
                self.assertFalse(ix.matches_manifest(ix.RADAR, data, self.expected))


class DeltaTest(unittest.TestCase):
    def setUp(self):
        # Não misturar recibos fictícios dos testes com o log operacional.
        self.enterContext(redirect_stdout(StringIO()))
        deny = patch.object(ix, 'build_opener', side_effect=AssertionError('Rede bloqueada'))
        deny.start()
        self.addCleanup(deny.stop)
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.state = Path(tmp.name) / 'state.json'
        self.files = {'/robots.txt': b'User-agent: *\nAllow: /', '/' + ix.KEY + '.txt': ix.KEY.encode()}
        self.headers = {}
        self.paths = ['/', '/treino/', '/dieta/']
        self.mount()
        for name, callback in [('download', self.get), ('notify', None)]:
            stub = patch.object(ix, name, side_effect=callback)
            setattr(self, name, stub.start())
            self.addCleanup(stub.stop)
        self.notify.return_value = 200
        ix.run(self.state, submit=True)
        self.notify.assert_not_called()

    def mount(self):
        self.files['/sitemap.xml'] = ('<urlset>' + ''.join(
            f'<url><loc>{ix.SITE}{p}</loc></url>' for p in self.paths) + '</urlset>').encode()
        for path in self.paths:
            self.files[path] = html(path)

    def get(self, path):
        if path == '/manifest-local.json':
            hashes = {p[1:] + ('index.html' if p.endswith('/') else ''): ix.digest(raw)
                      for p, raw in self.files.items()}
            return json.dumps({'files': hashes}).encode(), ''
        return self.files[path], self.headers.get(path, '')

    def test_radar_snapshot_requires_reviewed_form_and_matching_bytes(self):
        self.paths.append(ix.RADAR)
        self.mount()
        self.files[ix.RADAR] = html(ix.RADAR).replace(
            b'<main>', b'<main>' + ix.RADAR_FORM_SOURCE + b'</form>')
        expected, _ = ix.snapshot(self.get, {})

        def processed(path):
            raw, tags = self.get(path)
            return raw.replace(ix.RADAR_FORM_SOURCE, ix.RADAR_FORM_SERVED), tags

        state, changes = ix.snapshot(processed, {})
        self.assertEqual((state, changes), (expected, []))
        self.assertEqual(ix.snapshot(processed, state['pages']), (expected, []))

        def corrupted(path):
            raw, tags = processed(path)
            return (raw + b' ' if path == ix.RADAR else raw), tags

        with self.assertRaisesRegex(ValueError, 'Divergência no manifesto'):
            ix.snapshot(corrupted, {})
        self.notify.assert_not_called()

    def test_calistenia_new_route_is_not_a_change_until_edited(self):
        self.assertIn(ix.CALISTHENICS, ix.REVIEWED_CONTENT)
        self.paths.append(ix.CALISTHENICS)
        self.mount()
        signature = ix.fingerprint(self.files[ix.CALISTHENICS], '', ix.SITE + ix.CALISTHENICS)
        with patch.dict(ix.REVIEWED_CONTENT, {ix.CALISTHENICS: signature}):
            ix.run(self.state, submit=True)
            self.notify.assert_not_called()
        self.files[ix.CALISTHENICS] = html(ix.CALISTHENICS, 'Atualização editorial')
        ix.run(self.state, submit=True)
        ix.run(self.state, submit=True)
        self.notify.assert_called_once_with([ix.SITE + ix.CALISTHENICS])

    def test_noise_and_private_paths(self):
        self.paths += ['/meu-treino/', '/marcas/', '/conteudos/peptideos-o-que-sao/',
                       '/treino/?x=1', '/treino/#top', '/radar-performance/recebido/']
        self.mount()
        self.files['/'] = html('/').replace(b'v1', b'v2').replace(b'Menu', b'Menu novo')
        ix.run(self.state, submit=True)
        self.notify.assert_not_called()

    def test_real_changes_and_deduplication(self):
        self.paths.append('/ferramentas/')
        self.mount()
        self.files['/'] = html('/', 'Novo conteúdo')
        self.files['/dieta/'] = html('/dieta/').replace(b'Guia', b'Guia novo')
        before = self.state.read_bytes()
        ix.run(self.state)
        self.assertEqual(before, self.state.read_bytes())
        self.notify.assert_not_called()
        self.notify.return_value = 202
        ix.run(self.state, submit=True)
        self.assertEqual(json.loads(self.state.read_bytes())['receipt']['status'], 202)
        ix.run(self.state, submit=True)
        self.notify.assert_called_once_with([ix.SITE + path for path in ['/', '/dieta/', '/ferramentas/']])

    def test_reject_unsupported_changes(self):
        for key, content in [('/robots.txt', b'User-agent: bingbot\nDisallow: /treino/'),
                             ('/' + ix.KEY + '.txt', b'wrong'),
                             ('/treino/', html('/dieta/')),
                             ('/treino/', b'<meta name="robots" content="noindex">' + html('/treino/')),
                             ('/treino/', b'<meta name="bingbot" content="none">' + html('/treino/')),
                             ('/treino/', b'<link rel="canonical" href="/">' + html('/treino/'))]:
            with self.subTest(key=key), patch.dict(self.files, {key: content}):
                with self.assertRaises(ValueError):
                    ix.run(self.state, submit=True)
        self.headers['/'] = 'bingbot: noindex'
        self.files['/'] = html('/', 'Mudou')
        with self.assertRaises(ValueError):
            ix.run(self.state, submit=True)
        self.notify.assert_not_called()

    def test_bulk_guard(self):
        self.paths = sorted(ix.PATHS)
        self.mount()
        with self.assertRaises(ValueError):
            ix.run(self.state, submit=True)
        self.notify.assert_not_called()

    def test_uncertain_response_blocks_resend(self):
        self.files['/'] = html('/', 'Novo')
        self.notify.side_effect = TimeoutError
        with self.assertRaises(TimeoutError):
            ix.run(self.state, submit=True)
        with self.assertRaises(ValueError):
            ix.run(self.state, submit=True)
        self.notify.assert_called_once()

    def test_only_the_public_radar_article_is_new(self):
        denied = ['/radar-performance/recebido/', '/radar-performance/arquivo/',
                  '/radar-performance/?utm_source=teste', '/radar-performance/#leitura',
                  '/ferramentas/exercicios-em-3d/', '/meu-treino/', '/minha-performance/',
                  '/enciclopedia/guias/treino/', '/enciclopedia/substancias/exemplo/',
                  '/conteudos/peptideos-o-que-sao/', '/conteudos/nova-pauta/',
                  '/marcas/exemplo/', '/business-desk/recebido/', '/90/', '/contato/']
        self.paths += denied + [ix.RADAR]
        self.mount()
        self.download.reset_mock()
        self.files['/sitemap.xml'] = self.files['/sitemap.xml'].replace(
            b'</urlset>', b'<url><loc>https://outro.invalid/radar-performance/</loc></url></urlset>')
        ix.run(self.state, submit=True)
        self.notify.assert_called_once_with([ix.SITE + ix.RADAR])
        self.assertEqual(set(json.loads(self.state.read_bytes())['pages']),
                         {'/', '/dieta/', '/treino/', ix.RADAR})
        self.assertFalse(set(denied) & {call.args[0] for call in self.download.call_args_list})

    def test_new_scope_is_not_an_edit_and_other_changes_survive(self):
        self.paths.append(ix.RADAR)
        self.mount()
        signature = ix.fingerprint(self.files[ix.RADAR], '', ix.SITE + ix.RADAR)
        self.files['/'] = html('/', 'Mudou de fato')
        with patch.dict(ix.REVIEWED_CONTENT, {ix.RADAR: signature}):
            ix.run(self.state, submit=True)
            self.notify.assert_called_once_with([ix.SITE + '/'])
            self.assertIn(ix.RADAR, json.loads(self.state.read_bytes())['pages'])
            self.files[ix.RADAR] = html(ix.RADAR, 'Séries comparáveis')
            self.notify.reset_mock()
            ix.run(self.state, submit=True)
            ix.run(self.state, submit=True)
            self.notify.assert_called_once_with([ix.SITE + ix.RADAR])
            # Voltar ao texto revisado também é uma mudança quando já há histórico.
            self.files[ix.RADAR] = html(ix.RADAR)
            self.notify.reset_mock()
            ix.run(self.state, submit=True)
            self.notify.assert_called_once_with([ix.SITE + ix.RADAR])

    def test_radar_only_ignores_form_text_not_editorial_fields(self):
        def signature(path, text):
            return ix.fingerprint(text, '', ix.SITE + path)
        source = html(ix.RADAR, 'Artigo<form>Enviar</form>Conclusão')
        before = signature(ix.RADAR, source)
        self.assertEqual(before, signature(ix.RADAR, source.replace(b'Enviar', b'Assinar')))
        for token in (b'Artigo', 'Conclusão'.encode(), b'<title>Guia', b'content="Guia'):
            with self.subTest(token=token):
                self.assertNotEqual(before, signature(ix.RADAR, source.replace(token, token + b' novo')))
        normal = html('/dieta/', '<form>Texto</form>Guia')
        self.assertNotEqual(signature('/dieta/', normal),
                            signature('/dieta/', normal.replace(b'Texto', b'Novo')))

    def test_radar_still_checks_robots_headers_canonical_and_html(self):
        self.paths.append(ix.RADAR)
        self.mount()
        source = self.files[ix.RADAR]
        before = self.state.read_bytes()
        for data, header in [
            (source, 'Bingbot: NOINDEX'),
            (source.replace(b'Treino', b'<form><meta name="msnbot" content="none"></form>X'), ''),
            (html('/'), ''), (source + b'<main>Segundo</main>', ''),
            (source.replace(b'</main>', b'<form></main>'), ''),
            (source.replace(b'Treino', b'<form>Somente cadastro</form>'), ''),
        ]:
            with self.subTest(data=data, header=header), patch.dict(self.files, {ix.RADAR: data}), \
                    patch.dict(self.headers, {ix.RADAR: header}), self.assertRaises(ValueError):
                ix.run(self.state, submit=True)
        with patch.dict(self.files, {'/robots.txt': b'User-agent: bingbot\nDisallow: /radar-performance/'}):
            with self.assertRaisesRegex(ValueError, 'Bingbot bloqueado'):
                ix.run(self.state, submit=True)
        self.assertEqual(before, self.state.read_bytes())
        self.notify.assert_not_called()

    def test_missing_approval_in_sitemap_gives_no_fetch_or_notification(self):
        self.files[ix.RADAR] = html(ix.RADAR)
        self.download.reset_mock()
        ix.run(self.state, submit=True)
        self.assertNotIn(ix.RADAR, [c.args[0] for c in self.download.call_args_list])
        self.notify.assert_not_called()

    def test_corruption_and_publication_swap_preserve_state(self):
        self.paths.append(ix.RADAR)
        self.mount()
        before = self.state.read_bytes()

        def corrupt(path):
            return (b'adulterado', '') if path == ix.RADAR else self.get(path)

        self.download.side_effect = corrupt
        with self.assertRaisesRegex(ValueError, 'Divergência no manifesto'):
            ix.run(self.state, submit=True)
        reads = 0

        def swap(path):
            nonlocal reads
            data, tags = self.get(path)
            if path == '/manifest-local.json':
                reads += 1
                if reads == 2:
                    data += b' '
            return data, tags

        self.download.side_effect = swap
        with self.assertRaisesRegex(ValueError, 'Publicação alterada'):
            ix.run(self.state, submit=True)
        self.assertEqual(before, self.state.read_bytes())
        self.notify.assert_not_called()

    def test_invalid_sitemap_and_full_batch_are_blocked(self):
        for paths in [['/', '/', ix.RADAR], [ix.RADAR], ['/', '/treino/', '/dieta/']]:
            self.paths = paths
            self.mount()
            for p in paths:
                self.files[p] = html(p, 'Reescrito')
            with self.subTest(paths=paths), self.assertRaises(ValueError):
                ix.run(self.state, submit=True)
        self.notify.assert_not_called()

    def test_exact_batch_limit(self):
        self.assertEqual(ix.MAX_BATCH, 10)
        extra = sorted(ix.PATHS - set(self.paths))
        self.paths.extend(extra[:11])
        self.mount()
        with self.assertRaisesRegex(ValueError, 'Lote amplo'):
            ix.run(self.state, submit=True)
        self.notify.assert_not_called()
        self.paths.pop()
        self.mount()
        ix.run(self.state, submit=True)
        self.notify.assert_called_once_with([ix.SITE + path for path in extra[:10]])

    def reviewed_publication(self):
        self.paths = sorted(ix.PATHS)
        self.mount()
        changed = ix.REVIEW_GUIDES | ix.REVIEW_TOOLS | ix.REVIEW_OTHER
        for p in changed:
            self.files[p] = html(p, 'Texto revisado')
        pages, _ = ix.snapshot(self.get, {})
        signature = ix.digest('\n'.join(
            p + ' ' + pages['pages'][p]['content'] for p in sorted(changed)).encode())
        mock = patch.object(ix, 'REVIEW_DIGEST', signature)
        mock.start()
        self.addCleanup(mock.stop)
        # Radar ainda não estava no estado anterior. A referência vem de REVIEWED_CONTENT.
        previous = {p: {'file': ix.digest(html(p)), 'content': ix.fingerprint(html(p), '', ix.SITE + p)}
                    for p in self.paths if p not in (ix.RADAR, ix.CALISTHENICS)}
        self.files[ix.CALISTHENICS] = html(ix.CALISTHENICS)
        reference = ix.fingerprint(self.files[ix.CALISTHENICS], '', ix.SITE + ix.CALISTHENICS)
        baseline = patch.dict(ix.REVIEWED_CONTENT, {ix.CALISTHENICS: reference})
        baseline.start()
        self.addCleanup(baseline.stop)
        ix.save(self.state, {'schema': 1, 'pages': previous})

    def test_reviewed_release_resumes_without_losing_or_repeating_changes(self):
        self.reviewed_publication()
        self.notify.return_value = 202
        before = self.state.read_bytes()
        ix.run(self.state)
        self.assertEqual(self.state.read_bytes(), before)
        self.notify.assert_not_called()
        for n, group in enumerate([ix.REVIEW_GUIDES, ix.REVIEW_TOOLS, ix.REVIEW_OTHER], 1):
            ix.run(self.state, submit=True)
            self.assertEqual(self.notify.call_count, n)
            expected = [ix.SITE + p for p in sorted(group)]
            self.assertEqual(self.notify.call_args.args[0], expected)
            self.assertLessEqual(len(expected), 10)
            self.assertEqual(json.loads(self.state.read_bytes())['receipt']['urls'], expected)
        ix.run(self.state, submit=True)
        self.assertEqual(self.notify.call_count, 3)
        self.assertEqual(set(json.loads(self.state.read_bytes())['pages']), ix.PATHS)

    def test_review_requires_exact_paths_and_all_fingerprints(self):
        self.reviewed_publication()
        before = self.state.read_bytes()
        for p, value in [('/treino/', 'Revisão inesperada'), ('/dieta/', 'Treino'),
                         ('/', 'Outra mudança na home'), ('/ferramentas/', 'Ferramentas diferentes'),
                         ('/enciclopedia/', 'Alteração extra')]:
            with self.subTest(p=p), patch.dict(self.files, {p: html(p, value)}), self.assertRaisesRegex(ValueError, 'Lote amplo'):
                ix.run(self.state, submit=True)
        self.notify.assert_not_called()
        self.assertEqual(before, self.state.read_bytes())

    def test_live_review_requires_the_exact_22_content_signatures(self):
        self.reviewed_publication()
        ix.run(self.state, submit=True)
        before = self.state.read_bytes()
        for p in ix.REVIEW_GUIDES | ix.REVIEW_TOOLS | ix.REVIEW_OTHER:
            with self.subTest(p=p), patch.dict(self.files, {p: html(p, 'Edição posterior')}), self.assertRaisesRegex(ValueError, 'Lote amplo'):
                ix.run(self.state, submit=True)
        self.assertEqual(self.notify.call_count, 1)
        self.assertEqual(before, self.state.read_bytes())

    def prepare_resume(self):
        # Primeira etapa concluída. A edição seguinte muda dois textos adiados.
        self.reviewed_publication()
        initial = self.state.read_bytes()
        ix.run(self.state, submit=True)
        self.notify.assert_called_once_with([ix.SITE + p for p in sorted(ix.REVIEW_GUIDES)])
        self.notify.reset_mock()
        self.files['/'] = html('/', 'Edição do LANDER NEWS')
        self.files['/dieta/'] = html('/dieta/', 'Arredondamento para 50 g')
        current, _ = ix.snapshot(self.get, {})
        reviewed = ix.REVIEW_GUIDES | ix.REVIEW_TOOLS | ix.REVIEW_OTHER
        signature = ix.digest('\n'.join(
            p + ' ' + current['pages'][p]['content'] for p in sorted(reviewed)).encode())
        self.enterContext(patch.object(ix, 'RESUME_DIGEST', signature))
        return initial

    def test_resume_allows_only_eight_then_four_without_repeating_guides(self):
        self.prepare_resume()
        before = self.state.read_bytes()
        ix.run(self.state)
        self.assertEqual(self.state.read_bytes(), before)
        self.notify.assert_not_called()
        for group in (ix.REVIEW_TOOLS, ix.REVIEW_OTHER):
            ix.run(self.state, submit=True)
            self.notify.assert_called_once_with([ix.SITE + p for p in sorted(group)])
            self.notify.reset_mock()
        ix.run(self.state, submit=True)
        self.notify.assert_not_called()

    def test_resume_cannot_start_the_initial_batch(self):
        before = self.prepare_resume()
        self.state.write_bytes(before)
        with self.assertRaisesRegex(ValueError, 'Lote amplo'):
            ix.run(self.state, submit=True)
        self.notify.assert_not_called()
        self.assertEqual(self.state.read_bytes(), before)

    def test_resume_blocks_unreviewed_changes_and_preserves_state(self):
        self.prepare_resume()
        before = self.state.read_bytes()
        for path in ix.PATHS:
            with self.subTest(path=path), patch.dict(self.files, {path: html(path, 'Alteração extra')}):
                with self.assertRaisesRegex(ValueError, 'Lote amplo'):
                    ix.run(self.state, submit=True)
        self.notify.assert_not_called()
        self.assertEqual(self.state.read_bytes(), before)

    def test_resume_uncertain_reply_keeps_only_eight_pending(self):
        self.prepare_resume()
        self.notify.side_effect = TimeoutError
        with self.assertRaises(TimeoutError):
            ix.run(self.state, submit=True)
        pending = json.loads(self.state.read_bytes())['pending']
        self.assertEqual(pending, [ix.SITE + p for p in sorted(ix.REVIEW_TOOLS)])
        with self.assertRaisesRegex(ValueError, 'incerto'):
            ix.run(self.state, submit=True)
        self.notify.assert_called_once()

    def test_reviewed_release_uncertain_reply_keeps_pending(self):
        self.reviewed_publication()
        self.notify.side_effect = TimeoutError
        with self.assertRaises(TimeoutError):
            ix.run(self.state, submit=True)
        with self.assertRaisesRegex(ValueError, 'incerto'):
            ix.run(self.state, submit=True)
        self.assertEqual(self.notify.call_count, 1)
        self.assertEqual(json.loads(self.state.read_bytes())['pending'],
                         [ix.SITE + p for p in sorted(ix.REVIEW_GUIDES)])

    def test_pending_survives_http_error_and_blocks_all_reads(self):
        self.paths.append(ix.RADAR)
        self.mount()
        self.notify.return_value = 429
        with self.assertRaisesRegex(ValueError, 'HTTP 429'):
            ix.run(self.state, submit=True)
        saved = self.state.read_bytes()
        self.assertEqual(json.loads(saved)['pending'], [ix.SITE + ix.RADAR])
        self.download.reset_mock()
        with self.assertRaisesRegex(ValueError, 'incerto'):
            ix.run(self.state, submit=True)
        self.download.assert_not_called()
        self.assertEqual(saved, self.state.read_bytes())
        self.notify.assert_called_once()

    def test_no_local_submission_or_existing_state_overwrite(self):
        local = (self.state.parent, self.state.parent)
        before = self.state.read_bytes()
        self.download.reset_mock()
        with self.assertRaisesRegex(ValueError, 'não pode ser enviada'):
            ix.run(self.state, submit=True, local=local)
        with self.assertRaisesRegex(ValueError, 'referência existente'):
            ix.run(self.state, local=local)
        self.assertEqual(before, self.state.read_bytes())
        self.download.assert_not_called()
        self.notify.assert_not_called()

    def test_no_network_or_state_changes_in_offline_coverage(self):
        root = self.state.parent
        self.paths += [ix.RADAR, '/conteudos/novo-tema/', '/marcas/']
        self.mount()
        self.files['/_headers'] = b'/*\n  X-Content-Type-Options: nosniff\n'
        items = []
        for path in self.paths:
            name = path[1:] + 'index.html'
            canonical = ix.SITE + path
            items.append({'path': name, 'canonical': canonical, 'indexable': True})
        links = ''.join(f'<a href="{p}">Artigo</a>' for p in self.paths)
        self.files['/'] = html('/', links)
        self.files['/robots.txt'] += b'\nSitemap: ' + ix.SITE.encode() + b'/sitemap.xml\n'
        for path in list(self.files) + ['/manifest-local.json']:
            target = root / (path[1:] + ('index.html' if path.endswith('/') else ''))
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(self.get(path)[0])
        policy = {'origin': ix.SITE, 'baseline_commit': 'teste', 'pages': items}
        before = self.state.read_bytes()
        self.download.reset_mock()
        result = coverage(root, policy)
        self.assertIn(ix.RADAR, result['monitoradas'])
        self.assertEqual(result['revisar_sem_incluir'], ['/conteudos/novo-tema/'])
        self.assertEqual(result['fora_do_escopo'], ['/marcas/'])
        self.assertIn('/conteudos/', result['ausentes_do_sitemap'])
        self.assertNotIn('/conteudos/novo-tema/', ix.PATHS)
        (root / '_headers').write_text('/radar-performance/\n  X-Robots-Tag: bingbot: noindex\n')
        with self.assertRaisesRegex(ValueError, 'Divergência no manifesto de cabeçalhos'):
            coverage(root, policy)
        self.files['/_headers'] = (root / '_headers').read_bytes()
        (root / 'manifest-local.json').write_bytes(self.get('/manifest-local.json')[0])
        with self.assertRaisesRegex(ValueError, 'Indexação bloqueada'):
            coverage(root, policy)
        self.assertEqual(before, self.state.read_bytes())
        self.download.assert_not_called()
        self.notify.assert_not_called()


class TransportTest(unittest.TestCase):
    def test_http_redirect_mime_status_and_size_are_checked_without_network(self):
        for status, url, mime, size in [
            (301, ix.SITE + '/', 'text/html', 10),
            (200, ix.SITE + '/outra/', 'text/html', 10),
            (200, ix.SITE + '/', 'application/json', 10),
            (200, ix.SITE + '/', 'text/html', 2_000_001),
        ]:
            with self.subTest(status=status, url=url, mime=mime, size=size), \
                    patch.object(ix, 'build_opener') as opener:
                response = opener.return_value.open.return_value.__enter__.return_value
                response.status, response.url = status, url
                response.read.return_value = b'x' * size
                response.headers.get_content_type.return_value = mime
                with self.assertRaises(ValueError):
                    ix.download('/')
                self.assertIs(opener.call_args.args[0], ix.NoRedirect)
        self.assertIsNone(ix.NoRedirect().redirect_request())


if __name__ == '__main__':
    unittest.main()

