#!/usr/bin/env python3
"""Operação manual em release/. Python 3.10+, Node 24 e Netlify CLI autenticada.
Sem opções valida localmente. Para envio exige --publicar e versão de base conferida. Não roda GitHub Actions. Não grava dados de clientes.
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
import time
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'site'
STATE = ROOT / '.lr-operacao'
ID = '1632727b-a57d-4edb-85f7-9fc99bc98842'
BASE = '6b2a8a3a0d812a444e91a939'
NAME = 'lander-rio-oficial'
HOST = 'https://landerrio.com.br'
VERSION = 'lander-rio-20261222-mensuracao-v1'
REVISION = VERSION
DASH = 'https://app.netlify.com/projects/' + NAME + '/deploys/'
GAME = '466dbd38cde6c2dad5d0eafaffe110f0cf9a362c00e118cb83336fff1e98fea5'
OFF = '<!-- LANDER RIO / Snake Rush desativado web2 -->'
FUNCTIONS = {'commercial-health','commercial-lead','lander-news','lander-news-refresh'}
SERVER = {
    'news/covers.mjs': '4f556db6595ab2acd56b2a5d3fe8ce282a7182fe0658d52162c779de77419a73',
    'news/edition.mjs': '4193fb8d253ad73f774273808f17f2a7a0e50786334440b1ed2f67e5ba109acb',
    'netlify/functions/lander-news-refresh.mjs': 'bda5003cedc31642f2c7f85baad4aec6a755e31d725f5f93601c0b34eabb35c1',
    'netlify/functions/lander-news.mjs': '502658caa7632f37ed8c67e19c614d65a51837882b5570a1c9cf7458294d6a51',
    'news/rss.mjs': 'dd0d3ea7905ad5d419f81ebba97b9402b16ab716c302dde3875b722d436019df',
    'package.json': 'c1241ebe5bd06bb7c9b33724b2adea5bef9a2694ea8b31fb030f22f20e871a3b',
    'package-lock.json': '0569984b5919d19a4897696adc0580e623e78725631cf5f04faca5b7a7ff9708',

    'netlify/functions/commercial-health.mjs': '72bbc9d988cb9fc93adc711f5ed7e18442b7f3951ecc42a82bfd07f0d6acbc28',
    'netlify/functions/commercial-lead.mjs': '811b5fb48334b5a54db2eb68f20ee18de6307ddcf21ad67ccfb9fd5e7d47bc0f',
    'commercial-capture/core.mjs': '455ae7afda3fc339c4b5b8440da5cfdcdae86995d821bb71402008632d58eb2f',
    'commercial-capture/edge-bridge.mjs': '43899a9ceca96de5fce3dbd9ac55b60481d9ca276d972c5be9e0d862154d8f38',
    'commercial-capture/production-edge.mjs': 'bdcd49c93656940ab5f59135d8bd89444625415e3bc9ea3e87a89ef9300bf364',
    'commercial-capture/staging-edge.mjs': '95b2b4eec93120ad31e87e22ac626217b04f17506aa230a3c7dbe9b858b54f2f',
    'commercial-capture/supabase-store.mjs': '30e3742fe3edb0fabf1bee5068d7ac51ab55f8c3cdb2eae1d427fd5c4f89595d',
    'netlify.toml': '926fe121eca8957a71f7bbaac9ed76b5df45808892c1a435d826342b75a0d9d5'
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
    check(sha(mf.read_bytes())=='710742a4900d4d4f7ec025056dfa56fee7c4605e6ac8180e2b4cfb079bbd5f5d', 'O manifesto não corresponde à versão conferida.')
    expected = {'site/'+n: h for n,h in meta['files'].items()}
    expected.update(SERVER)
    # The checkout also includes SQL, tests and operator tools outside the publish directory.
    # Validate every deployable byte and reject extra function entry points.
    actual = {}
    for d in (SITE, ROOT/'netlify', ROOT/'commercial-capture', ROOT/'netlify.toml', ROOT/'news', ROOT/'package.json', ROOT/'package-lock.json'):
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

def pages(host, fetch=None):
    for page in ('/calculadoras/','/calculadoras/style.css','/calculadoras/math.js','/calculadoras/app.js','/assets/lander-news/section.js','/assets/lander-news/module.css','/release.json','/manifest-local.json','/sitemap.xml','/assets/measurement-v23-2.js',
                 '/assets/commercial-request.js','/assets/commerce-v23-1.js','/assets/canais-contato.css',
                 '/assets/equipe.js','/assets/equipe.css','/dieta/app-v21.js','/meu-treino/app.js',
                 '/assets/ga4-config.js','/assets/commerce-v21.js','/assets/ga4-intent.js','/conteudos/como-ler-ficha-treino/','/conteudos/rir-o-que-significa/',
                 '/conteudos/descanso-entre-series-hipertrofia/','/meu-treino/sw.js','/meu-treino/summary.js','/autenticidade/','/conteudos/calistenia-rio-de-janeiro/','/','/atacado/','/varejo/','/contato/','/conteudos/',
                 '/meu-treino/','/ferramentas/','/treino/','/dieta/','/ferramentas/ficha-de-treino-pdf/','/marcas/indufar/','/marcas/king-pharma/','/marcas/alpha-pharma/','/marcas/'):
        data = (fetch or get)(host+page)
        path = SITE / page.lstrip('/')
        if page.endswith('/'):
            path /= 'index.html'
            # A Netlify injeta o trecho logo antes de fechar body.
            data = data.replace(OFF.encode(),b'')
            hit = re.search(rb'<!-- LANDER RIO / Snake Rush / entrada v3\..*?(?=</body>)',data,re.S)
            if hit and sha(hit.group().strip())==GAME:
                data = data[:hit.start()] + data[hit.end():]
        check(data == path.read_bytes(), 'Conteúdo remoto diferente em '+page)

def record(lock, **info):
    tmp = lock.with_suffix('.tmp')
    with tmp.open('x') as file:
        json.dump(info, file)
        file.flush()
        os.fsync(file.fileno())
    tmp.replace(lock)

def deploy(prod=False, lock=None):
    r = cli('deploy','--prod' if prod else '--draft','--site',ID,
            '--dir','site','--functions','netlify/functions','--no-build','--json','--message',REVISION)
    key = r['deploy_id']
    check(r['site_id']==ID and re.fullmatch('[0-9a-f]{24}',key) and key!=BASE, 'Resposta de deploy inesperada.')
    if lock is not None:
        record(lock, **read(lock), received=key, verified=False)
    print('Painel', DASH+key)
    d = api('getDeploy',deploy_id=key)
    context = 'production' if prod else 'deploy-preview'
    check(d['site_id']==ID and d['id']==key and d['state']=='ready' and
          d['context']==context and bool(d.get('published_at'))==prod, 'Verifique o estado e o contexto do deploy.')
    fns = {f.get('n') or f.get('name'):f.get('d') or f.get('digest') for f in d.get('available_functions',[])}
    check(set(fns)==FUNCTIONS and all(fns.values()), 'Inventário das funções incompleto.')
    if prod:
        schedules = d.get('function_schedules')
        check(isinstance(schedules,list) and len(schedules)==1 and isinstance(schedules[0],dict)
              and schedules[0].get('name')=='lander-news-refresh' and schedules[0].get('cron')=='17 * * * *',
              'Agenda de atualização não confirmada no recibo. Conferir o painel sem reenviar.')
    host = HOST if prod else 'https://'+key+'--'+NAME+'.netlify.app'
    if not prod:
        check(d['deploy_ssl_url'].rstrip('/')==host,'Origem de prévia inesperada.')
    print('Endereço',host)
    pages(host)
    return key,fns

def check_news():
    from urllib.error import HTTPError
    try:
        status=json.loads(get(HOST+'/api/lander-news'))
    except HTTPError as exc:
        if exc.code==503:
            raise Stop('A publicação já foi tentada. Fonte de notícias indisponível (503). Conferir logs, sem reenviar.')
        raise Stop('A publicação já foi tentada. Rota de notícias retornou HTTP '+str(exc.code)+'. Não reenviar.')
    except (ValueError, OSError):
        raise Stop('A publicação já foi tentada. Resposta da rota de notícias inválida. Não reenviar.')
    from urllib.parse import urlsplit
    hosts={'www.esportelandia.com.br', 'www.olimpiadatododia.com.br', 'webrun.com.br', 'www.fitnessbrasil.com.br', 'fitnessvolt.com', 'correrporprazer.com'}
    now = time.time_ns() // 1000000
    check(isinstance(status,dict) and status.get('language')=='pt-BR' and status.get('version')==2
          and type(status.get('checkedAt')) is int and now-172800000<=status['checkedAt']<=now+60000
          and all(type(status.get(field)) is bool for field in ('stale','partial'))
          and isinstance(status.get('items'),list) and 0<len(status['items'])<=30 and all(
              isinstance(row,dict) and all(isinstance(row.get(k),str) and row[k].strip()
              for k in ('title','description','link')) and
              urlsplit(row.get('link','')).netloc in hosts and urlsplit(row['link']).scheme=='https'
              for row in status['items']),'Publicação tentada. Verifique a edição em português antes de qualquer nova ação.')
    return dict(checkedAt=status['checkedAt'], stale=status['stale'] or now-status['checkedAt']>7200000,
                partial=status['partial'], count=len(status['items']))

def verificar_dependencias():
    check((ROOT/'node_modules/saxes/saxes.js').is_file(),'Dependências ausentes. Rode npm ci --ignore-scripts primeiro.')
    result=subprocess.run(['node','-e',"Promise.all([import('./netlify/functions/lander-news.mjs'),import('./netlify/functions/lander-news-refresh.mjs')]).then(([a,b])=>{if(typeof a.default!=='function'||a.config.path!=='/api/lander-news'||typeof b.default!=='function'||b.config.schedule!=='17 * * * *')process.exit(1)})"],cwd=ROOT,timeout=15)
    check(result.returncode==0,'Não foi possível carregar o serviço de notícias.')

def publish(prod):
    digest = local()
    lock = STATE / ('publicacao-'+REVISION+'.json')
    check(not lock.exists(), 'Tentativa anterior registrada. Confira o painel antes de nova ação.')
    current(BASE)
    health()
    if not prod:
        raise Stop('Prévia local apenas. Nenhum deploy de rascunho.')
    check(local()==digest,'Pacote alterado.')
    current(BASE)
    verificar_dependencias()
    STATE.mkdir(exist_ok=True,mode=0o700)
    with lock.open('x') as fp:
        json.dump(dict(base=BASE,manifest=digest),fp)
    print('Uma tentativa de publicação. Em caso de dúvida confira a base em',DASH+BASE,flush=True)
    key, live = deploy(True,lock)
    check(set(live)==FUNCTIONS,'Funções incompletas.')
    current(key)
    health()
    news=check_news()
    current(key)
    record(lock,base=BASE,manifest=digest,production=key,verified=True,news=news)
    print('Versão e rotas confirmadas.',key)
    if news['partial'] or news['stale']:
        print('Atenção. Edição parcial ou antiga. Conferir próxima renovação do News sem reenviar.')

def main():
    args=argparse.ArgumentParser()
    args.add_argument('--local',action='store_true')
    args.add_argument('--publicar',action='store_true')
    cfg=args.parse_args()
    if cfg.local or not cfg.publicar:
        local()
        return
    publish(True)

if __name__=='__main__':
    try: main()
    except Stop as e: sys.exit(str(e))
