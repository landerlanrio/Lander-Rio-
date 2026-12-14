"""Exercita somente dublês. Executar ao lado de publicar.py com o pacote completo."""
import json, tempfile, unittest
from unittest.mock import patch
from pathlib import Path
import publicar as p

class Local(unittest.TestCase):
    def setUp(self):
        root = Path(__file__).resolve().parents[1]
        if not (root/'site').is_dir():
            root = root / 'web1/release'
        self.dir = tempfile.TemporaryDirectory()
        self.addCleanup(self.dir.cleanup)
        self.calls = []
        self.active = p.BASE
        self.fail = None
        self.game = 'codigo de teste'
        self.row = dict(id=3,site_id=p.ID,title='Snake Rush',general=self.game,general_position='footer',goal='')
        self.stub = patch.multiple(p,ROOT=root,SITE=root/'site',STATE=Path(self.dir.name)/'.lr-operacao',
                                   VERSION=p.read(root/'site/release.json')['version'],GAME=p.gamehash(self.game),
                                   cli=self.cli,get=self.web)
        self.stub.start()
        self.addCleanup(self.stub.stop)
    def cli(self,cmd,*args):
        if cmd=='deploy':
            self.assertIn(p.ID,args)
            self.assertIn('--no-build',args)
            self.assertIn('--functions',args)
            prod = '--prod' in args
            self.calls.append('prod' if prod else 'preview')
            if prod:
                self.active='2'*24
            elif self.fail=='parallel':
                self.active='9'*24
            return dict(site_id=p.ID,deploy_id='2'*24 if prod else '1'*24)
        self.assertEqual(cmd,'api')
        op,_,raw=args
        data=json.loads(raw)
        if op=='getSite':
            return dict(id=p.ID,name=p.NAME,ssl_url=p.HOST,published_deploy=dict(id=self.active,state='ready'))
        if op=='getDeploy':
            key=data['deploy_id']
            live=key=='2'*24
            return dict(id=key,site_id=p.ID,state='ready',context='production' if live else 'deploy-preview',
                        published_at='ok' if live else None,deploy_ssl_url='https://'+key+'--'+p.NAME+'.netlify.app',
                        available_functions=[] if self.fail=='functions' else [dict(n=n,d='1'*64) for n in p.FUNCTIONS])
        if op=='listSiteSnippets':
            return [self.row.copy(),dict(id=14,general='outro')]
        if op=='getSiteSnippet':
            return self.row.copy()
        if op=='updateSiteSnippet':
            self.assertEqual(data['site_id'],p.ID)
            self.assertEqual(data['snippet_id'],3)
            self.calls.append('snippet')
            self.row.update(data['body'])
            return self.row.copy()
        raise AssertionError(op)
    def web(self,url):
        if url.endswith('/api/commercial/health'):
            return json.dumps(dict(environment='production',storage_ready=self.fail!='health',crm_sync_enabled=False,outbound_enabled=False))
        path = url.split('/',3)[3]
        if self.fail=='bad' and path=='sitemap.xml':
            return b'bad'
        return (p.SITE/(path+'index.html' if not path or path.endswith('/') else path)).read_bytes()
    def test_no_prod(self):
        p.publish(False)
        self.assertEqual(self.calls,['preview'])
    def test_one_prod(self):
        p.publish(True)
        with self.assertRaises(p.Stop):
            p.publish(True)
        self.assertEqual(self.calls,['preview','prod'])
    def test_failures(self):
        for f in ['bad','functions','parallel','health']:
            self.active=p.BASE
            self.fail=f
            with self.assertRaises(p.Stop):
                p.publish(True)
            self.assertNotIn('prod',self.calls)
    def test_snippet(self):
        p.snippet(False)
        self.assertEqual(self.row['general'],p.OFF)
        p.snippet(True)
        self.assertEqual(self.row['general'],self.game)
        self.row['general']+=' extra'
        with self.assertRaises(p.Stop):
            p.snippet(False)
        self.assertEqual(self.calls,['snippet','snippet'])
    def test_changed_backend(self):
        with patch.dict(p.SERVER,{'netlify.toml':'0'*64}):
            with self.assertRaises(p.Stop):
                p.publish(True)
        self.assertEqual(self.calls,[])

if __name__=='__main__':
    unittest.main()
