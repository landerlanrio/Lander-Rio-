#!/usr/bin/env python3
"""Operação manual em release/. Python 3.10+, Node 24 e Netlify CLI autenticada.
Sem opções valida localmente. --previa cria a prévia. Não roda GitHub Actions. Não grava dados de clientes.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'site'
STATE = ROOT / '.lr-operacao'
ID = '1632727b-a57d-4edb-85f7-9fc99bc98842'
BASE = '6b24e8077421c411f83a0156'
NAME = 'lander-rio-oficial'
HOST = 'https://landerrio.com.br'
VERSION = 'lander-rio-20261220-canais-medicao-v1'
DASH = 'https://app.netlify.com/projects/' + NAME + '/deploys/'
GAME = '466dbd38cde6c2dad5d0eafaffe110f0cf9a362c00e118cb83336fff1e98fea5'
OFF = '<!-- LANDER RIO / Snake Rush desativado web2 -->'
FUNCTIONS = {'commercial-health','commercial-lead'}
SERVER = {
    'netlify/functions/commercial-health.mjs': '72bbc9d988cb9fc93adc711f5ed7e18442b7f3951ecc42a82bfd07f0d6acbc28',
    'netlify/functions/commercial-lead.mjs': '811b5fb48334b5a54db2eb68f20ee18de6307ddcf21ad67ccfb9fd5e7d47bc0f',
    'commercial-capture/core.mjs': '455ae7afda3fc339c4b5b8440da5cfdcdae86995d821bb71402008632d58eb2f',
    'commercial-capture/edge-bridge.mjs': '43899a9ceca96de5fce3dbd9ac55b60481d9ca276d972c5be9e0d862154d8f38',
    'commercial-capture/production-edge.mjs': 'bdcd49c93656940ab5f59135d8bd89444625415e3bc9ea3e87a89ef9300bf364',
    'commercial-capture/staging-edge.mjs': '95b2b4eec93120ad31e87e22ac626217b04f17506aa230a3c7dbe9b858b54f2f',
    'commercial-capture/supabase-store.mjs': '30e3742fe3edb0fabf1bee5068d7ac51ab55f8c3cdb2eae1d427fd5c4f89595d',
    'netlify.toml': '69bf90c0f8e2175d49ee08aef4bec57cbd25acd9940de9727c006640448e40cb'
}

class Stop(Exception):
    pass

def check(ok, why):
    if not ok:
        raise Stop(why)

def sha(data):
    return hashlib.sha256(data).hexdigest()

def read(path):
    return json.loads(path.read_bytes())

def local():
    mf = SITE / 'manifest-local.json'
    meta, release = read(mf), read(SITE / 'release.json')
    check(meta['version'] == release['version'] == release['release'] == VERSION
          and release['site_id'] == ID, 'Versão ou projeto inesperado.')
    expected = {'site/'+n: h for n,h in meta['files'].items()}
    expected.update(SERVER)
    # The checkout also includes SQL, tests and operator tools outside the publish directory.
    # Validate every deployable byte and reject extra function entry points.
    actual = {}
    for d in (SITE, ROOT/'netlify', ROOT/'commercial-capture', ROOT/'netlify.toml'):
        for f in (d, *d.rglob('*')):
            check(not f.is_symlink(), 'Link simbólico fora do escopo.')
            if d == ROOT/'commercial-capture' and f.relative_to(ROOT).as_posix() not in SERVER:
                continue
            if f.is_file() and f != mf:
                actual[f.relative_to(ROOT).as_posix()] = sha(f.read_bytes())
    check(actual == expected, 'Falha de integridade em site, configuração ou funções.')
    print(f'{len(actual)} arquivos conferidos.')
    return sha(mf.read_bytes())

def cli(*args):
    exe = shutil.which('netlify')
    check(exe, 'Instale a Netlify CLI e autentique com netlify login.')
    env = dict(os.environ, CI='true', NO_COLOR='1', NETLIFY_SITE_ID=ID,
               NETLIFY_CLI_TELEMETRY_DISABLED='1')
    for k in ('NETLIFY_API_HOST','NETLIFY_API_URL','NETLIFY_API_PROTOCOL','DEBUG'):
        env.pop(k, None)
    p = subprocess.run([exe,*args], cwd=ROOT, env=env, capture_output=True,
                       stdin=subprocess.DEVNULL, timeout=600)
    check(p.returncode == 0, 'Falha da CLI em '+args[0]+'. Confira login e painel. Nenhuma repetição automática.')
    return json.loads(p.stdout)

def api(method, **data):
    return cli('api', method, '--data', json.dumps(data, ensure_ascii=True))

def current(expected):
    site = api('getSite',site_id=ID)
    active = site['published_deploy']
    check(site['id']==ID and site['name']==NAME and site['ssl_url'].rstrip('/')==HOST,
          'Projeto ou domínio inesperado.')
    check(active['id']==expected and active['state']=='ready' and not active.get('locked'),
          'Produção mudou ou está bloqueada. Revise o deploy ativo antes de prosseguir.')

def get(url):
    with urlopen(url, timeout=25) as resp:
        check(resp.status == 200 and resp.url==url, 'Resposta inesperada em '+url)
        return resp.read()

def health():
    h = json.loads(get(HOST+'/api/commercial/health'))
    check(h.get('environment')=='production' and h.get('storage_ready') is True
          and h.get('crm_sync_enabled') is False and h.get('outbound_enabled') is False,
          'Verifique a configuração comercial em produção.')

def pages(host):
    for page in ('/release.json','/manifest-local.json','/sitemap.xml','/assets/measurement-v23-2.js',
                 '/assets/commercial-request.js','/assets/commerce-v23-1.js','/assets/canais-contato.css',
                 '/assets/ga4-intent.js','/conteudos/como-ler-ficha-treino/','/conteudos/rir-o-que-significa/',
                 '/conteudos/descanso-entre-series-hipertrofia/','/meu-treino/sw.js','/meu-treino/summary.js','/autenticidade/','/conteudos/calistenia-rio-de-janeiro/','/','/atacado/','/varejo/','/contato/','/conteudos/',
                 '/meu-treino/','/ferramentas/','/treino/','/dieta/','/ferramentas/ficha-de-treino-pdf/','/marcas/indufar/','/marcas/king-pharma/','/marcas/alpha-pharma/','/marcas/'):
        data = get(host+page)
        path = SITE / page.lstrip('/')
        if page.endswith('/'):
            path /= 'index.html'
            # A Netlify injeta o trecho logo antes de fechar body.
            data = data.replace(OFF.encode(),b'')
            hit = re.search(rb'<!-- LANDER RIO / Snake Rush / entrada v3\..*?(?=</body>)',data,re.S)
            if hit and sha(hit.group().strip())==GAME:
                data = data[:hit.start()] + data[hit.end():]
        check(data == path.read_bytes(), 'Conteúdo remoto diferente em '+page)

def deploy(prod=False):
    r = cli('deploy','--prod' if prod else '--draft','--site',ID,
            '--dir','site','--functions','netlify/functions','--no-build','--json','--message',VERSION)
    key = r['deploy_id']
    check(r['site_id']==ID and re.fullmatch('[0-9a-f]{24}',key) and key!=BASE, 'Resposta de deploy inesperada.')
    print('Painel', DASH+key)
    d = api('getDeploy',deploy_id=key)
    context = 'production' if prod else 'deploy-preview'
    check(d['site_id']==ID and d['id']==key and d['state']=='ready' and
          d['context']==context and bool(d.get('published_at'))==prod, 'Verifique o estado e o contexto do deploy.')
    fns = {f.get('n') or f.get('name'):f.get('d') or f.get('digest') for f in d.get('available_functions',[])}
    check(set(fns)==FUNCTIONS and all(fns.values()), 'Inventário das funções incompleto.')
    host = HOST if prod else 'https://'+key+'--'+NAME+'.netlify.app'
    if not prod:
        check(d['deploy_ssl_url'].rstrip('/')==host,'Origem de prévia inesperada.')
    print('Endereço',host)
    pages(host)
    return key,fns

def publish(prod):
    digest = local()
    lock = STATE / ('publicacao-'+VERSION+'.json')
    check(not lock.exists(), 'Tentativa anterior registrada. Confira o painel antes de nova ação.')
    current(BASE)
    health()
    draft, fns = deploy()
    check(local()==digest,'O pacote mudou durante a prévia.')
    current(BASE)
    print('Prévia verificada. As variáveis comerciais são exclusivas de produção.')
    if not prod:
        return
    STATE.mkdir(exist_ok=True,mode=0o700)
    with lock.open('x') as fp:
        json.dump(dict(base=BASE,draft=draft,manifest=digest),fp)
    print('Uma tentativa de publicação. Em caso de dúvida confira a base em',DASH+BASE,flush=True)
    key, live = deploy(True)
    check(live==fns,'Os hashes das funções diferem da prévia. Revise a produção.')
    current(key)
    health()
    lock.write_text(json.dumps(dict(base=BASE,draft=draft,manifest=digest,production=key)))
    print('Produção verificada.',key)

def gamehash(code):
    return sha(code.replace('\r\n','\n').strip().encode())

def snippet(restore):
    receipt = STATE/('publicacao-'+VERSION+'.json')
    expected = read(receipt)['production'] if receipt.exists() else BASE
    current(expected)
    backup = STATE/'snake-rush-original.json'
    rows = api('listSiteSnippets', site_id=ID)
    marker = lambda s: s==OFF if restore else gamehash(s)==GAME
    matches = [(obj,field) for obj in rows for field in ('general','goal') if marker(obj.get(field) or '')]
    check(len(matches)==1,'Nenhum trecho único e idêntico ao previsto. Não alterei os snippets.')
    item, field = matches[0]
    check(item.get('site_id',ID)==ID and isinstance(item['id'],int),'Origem do snippet não confirmada.')
    args = dict(site_id=ID,snippet_id=item['id'])
    body = {k:item[k] for k in ('title','general','general_position','goal','goal_position') if k in item}
    check(not body.get('goal' if field=='general' else 'general') and
          len(body.get('title') or '')<160, 'Snippet compartilhado ou não reconhecido.')
    if restore:
        saved = read(backup)
        check(saved['site_id']==ID and saved['id']==item['id'] and saved['field']==field
              and gamehash(saved['original'])==GAME,'Backup incompatível.')
        body[field] = saved['original']
    else:
        STATE.mkdir(exist_ok=True,mode=0o700)
        saved = dict(site_id=ID,id=item['id'],field=field,original=body[field])
        if backup.exists():
            check(read(backup)==saved,'Backup diferente. Preservado sem alterações.')
        else:
            with backup.open('x') as fp:
                json.dump(saved,fp)
        body[field] = OFF
    before = api('getSiteSnippet',**args)
    check(all(before.get(k)==item.get(k) for k in body),'Snippet alterado durante a verificação.')
    api('updateSiteSnippet',body=body,**args)
    after = api('getSiteSnippet',**args)
    check(after.get(field)==body[field],'Não foi possível confirmar o snippet. Confira o painel e o backup.')
    print('Snippet confirmado no painel. Confira a home após a propagação. Mantenha .lr-operacao fora da pasta pública.')

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group()
    for key,helptext in [('local','Confere integridade sem rede.'), ('previa','Cria uma prévia na Netlify.'),('publicar','Cria prévia, confere e publica uma vez. Consome créditos de produção.'),
                          ('desativar-jogo','Guarda e desativa unicamente a entrada oficial do jogo.'),
                          ('restaurar-jogo','Restaura a entrada guardada na pasta .lr-operacao.')]:
        group.add_argument('--'+key, action='store_true',help=helptext)
    args = parser.parse_args()
    if args.local or not any(vars(args).values()):
        local()
    elif args.restaurar_jogo or args.desativar_jogo:
        snippet(args.restaurar_jogo)
    else:
        publish(args.publicar)

if __name__=='__main__':
    try:
        main()
    except Stop as exc:
        sys.exit(str(exc))
    except Exception as exc:
        sys.exit(f'Falha ({type(exc).__name__}). Confira arquivos, conexão, CLI e painel antes de repetir. '+DASH)
