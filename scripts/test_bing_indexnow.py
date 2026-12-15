"""Testes inteiramente offline."""
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import bing_indexnow as ix


def html(path, content='Treino'):
    return (f'<title>Guia</title><meta name="description" content="Guia de treino">'
            f'<link rel="canonical" href="{ix.SITE}{path}"><main><nav>Menu</nav>'
            f'{content}<script>v1</script><footer>Rodapé</footer></main>').encode()


class DeltaTest(unittest.TestCase):
    def setUp(self):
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


if __name__ == '__main__':
    unittest.main()
