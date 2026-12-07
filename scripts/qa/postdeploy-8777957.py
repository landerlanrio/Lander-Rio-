#!/usr/bin/env python3
"""Read-only public post-deploy verification; no credentials, no POST, no analytics."""
import hashlib, json, re, sys
from pathlib import Path
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.error import HTTPError
from urllib.parse import urlsplit, urljoin
from html.parser import HTMLParser
from concurrent.futures import ThreadPoolExecutor
from xml.etree import ElementTree as ET

SITE=Path('site')
OUT=Path('postdeploy-evidence')
OUT.mkdir(exist_ok=True)
OFFICIAL='https://landerrio.com.br'
PERMALINK='https://6b160dec776bf051a8bd01df--lander-rio-oficial.netlify.app'
HOSTS={urlsplit(x).hostname for x in (OFFICIAL,PERMALINK)}
HEADERS={'User-Agent':'LanderRio-ReadOnlyQA/1.0','Cache-Control':'no-cache, no-store, max-age=0','Pragma':'no-cache','Accept-Encoding':'identity'}
class SafeRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if urlsplit(newurl).scheme!='https' or urlsplit(newurl).hostname not in HOSTS:
            return None
        return super().redirect_request(req,fp,code,msg,headers,newurl)
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None
def fetch(url, follow=True):
    assert urlsplit(url).scheme=='https' and urlsplit(url).hostname in HOSTS
    try:
        r=build_opener(SafeRedirect() if follow else NoRedirect()).open(Request(url,headers=HEADERS,method='GET'),timeout=15)
    except HTTPError as e:r=e
    with r:
        data=r.read(2_000_001)
        if len(data)>2_000_000:raise ValueError('response too large')
        return r.status,r.geturl(),dict(r.headers.items()),data
def sha(data): return hashlib.sha256(data).hexdigest()
class Document(HTMLParser):
    def __init__(self,body):
        super().__init__(convert_charrefs=True)
        self.title=[]; self.in_title=False; self.canonical=[]; self.css=[]; self.scripts=[]; self.fields=[]; self.forms=[]; self.robots=[]; self.ids=[]; self.links=[]
        self.feed(body.decode('utf-8'))
    def handle_starttag(self,t,a):
        a=dict(a)
        if t=='title':self.in_title=True
        if t=='link':
            if a.get('rel')=='canonical':self.canonical.append(a.get('href'))
            if a.get('rel')=='stylesheet':self.css.append(a.get('href'))
        if t=='script' and a.get('src'):self.scripts.append(a['src'])
        if t=='meta' and a.get('name','').lower() in ('robots','googlebot'):self.robots.append(a.get('content',''))
        if t=='form':self.forms.append((a.get('id'),a.get('name'),a.get('action'),a.get('method')))
        if t in ('input','select','textarea'):self.fields.append((t,a.get('id'),a.get('name'),a.get('type'),a.get('required') is not None or 'required' in a,a.get('value')))
        if a.get('id'):self.ids.append(a['id'])
        if t=='a' and a.get('href'):self.links.append(a['href'])
    def handle_endtag(self,t):
        if t=='title':self.in_title=False
    def handle_data(self,d):
        if self.in_title:self.title.append(d)
def contains_all(expected,actual):
    from collections import Counter
    return not (Counter(expected)-Counter(actual))
def html_check(expected,actual):
    a,b=Document(expected),Document(actual)
    checks={'title':a.title==b.title,'canonical':a.canonical==b.canonical,
            'stylesheets_preserved':contains_all(a.css,b.css),'scripts_preserved':contains_all(a.scripts,b.scripts),
            'forms_preserved':contains_all(a.forms,b.forms),'fields_preserved':contains_all(a.fields,b.fields),
            'ids_preserved':contains_all(a.ids,b.ids),'links_preserved':contains_all(a.links,b.links),
            'robots_preserved':a.robots==b.robots,
            'brand_updated':b'LANDERLAN RIO' in actual and b'/assets/landerlan-tools.css?v=20261206' in actual}
    return checks, ''.join(b.title)
FILES={
 'site/treino/index.html':'/treino/', 'site/dieta/index.html':'/dieta/',
 'site/assets/landerlan-tools.css':'/assets/landerlan-tools.css',
 'site/assets/commerce-v21.js':'/assets/commerce-v21.js',
 'site/sitemap.xml':'/sitemap.xml',
 'site/enciclopedia/sitemap-enciclopedia.xml':'/enciclopedia/sitemap-enciclopedia.xml',
 'site/manifest-landerlan-tools-20261206.json':'/manifest-landerlan-tools-20261206.json',
 'site/manifest-home-resize-local-20261206.json':'/manifest-home-resize-local-20261206.json',
 'site/manifest-indexacao-reconciliacao-20261206.json':'/manifest-indexacao-reconciliacao-20261206.json',
 'site/robots.txt':'/robots.txt',
 'site/assets/ga4-intent.js':'/assets/ga4-intent.js',
 'site/assets/ga4-config.js':'/assets/ga4-config.js',
 'site/assets/measurement-v23-2.js':'/assets/measurement-v23-2.js',
 'site/assets/training-v21.js':'/assets/training-v21.js',
 'site/dieta/app-v21.js':'/dieta/app-v21.js'
}
def check_file(item):
    origin,filename,route=item
    expected=Path(filename).read_bytes()
    url=origin+route+'?__lrqa=8777957e1d4b'
    result={'origin':origin,'route':route,'expected_sha256':sha(expected)}
    try:
        status,final,h,actual=fetch(url)
        actual_hash=sha(actual)
        headers={k.lower():v for k,v in h.items()}
        result.update(status=status,final=final,sha256=actual_hash,exact=actual_hash==sha(expected),
                      response_headers={k:headers.get(k) for k in ('content-type','cache-control','etag','age','x-robots-tag','x-nf-request-id')})
        valid_route=(urlsplit(final).hostname==urlsplit(origin).hostname and urlsplit(final).path==route)
        if filename.endswith('.html') and status==200:
            checks,title=html_check(expected,actual)
            result.update(title=title,structural_checks=checks)
            result['pass']=valid_route and all(checks.values())
        else:
            result['pass']=status==200 and valid_route and result['exact']
        if status==200 and filename.endswith('.html'):
            label='official' if origin==OFFICIAL else 'permalink'
            (OUT/(label+'-'+route.strip('/')+'.html')).write_bytes(actual)
    except Exception as e:result.update({'pass':False,'error':type(e).__name__+': '+str(e)[:250]})
    return result
with ThreadPoolExecutor(max_workers=4) as pool:
    rows=list(pool.map(check_file,[(o,f,r) for o in (OFFICIAL,PERMALINK) for f,r in FILES.items()]))
def probe(route,expected,location=None,follow=False):
    rec={'route':route,'expected_status':expected}
    try:
        st,final,h,b=fetch(OFFICIAL+route,follow)
        headers={k.lower():v for k,v in h.items()}
        rec.update(status=st,final=final,location=headers.get('location'))
        rec['pass']=st in expected and (location is None or urlsplit(urljoin(OFFICIAL+route,headers.get('location',''))).path==location)
    except Exception as e:rec.update({'pass':False,'error':str(e)[:200]})
    return rec
routes=[probe('/',[200]),probe('/atacado/',[200]),probe('/varejo/',[200]),probe('/conteudos/',[200]),probe('/enciclopedia/',[200]),probe('/radar-performance/',[200]),probe('/performance-lab/',[301],'/treino/'),probe('/privacidade.html',[301],'/privacidade'),probe('/termos.html',[301],'/termos'),probe('/performance-lab/lrqa-inexistente-8777957/',[404]),probe('/lrqa-inexistente-8777957/',[404])]
health={}
try:
    st,final,h,b=fetch(OFFICIAL+'/api/commercial/health')
    d=json.loads(b)
    health={'status':st,'environment':d.get('environment'),'project':d.get('supabase_project_id'),'storage_ready':d.get('storage_ready'),'crm_sync_enabled':d.get('crm_sync_enabled'),'outbound_enabled':d.get('outbound_enabled'),'version':d.get('version'),'capture_path':d.get('capture_path')}
    health['pass']=st==200 and health['environment']=='production' and health['project']=='artcokrtuqppgtawuczq' and health['storage_ready'] is True and health['crm_sync_enabled'] is False and health['outbound_enabled'] is False and health['capture_path']=='/api/commercial/lead'
except Exception as e:health={'pass':False,'error':str(e)[:200]}
report={'source_commit':'8777957e1d4b0a5ffa8e7e523b9e3e32a7568b1d','deploy_id':'6b160dec776bf051a8bd01df','files':rows,'routes':routes,'health':health,'read_only':True,'html_limit':'Exact hashes recorded; structural comparison tolerates additional platform-injected markup and does not prove arbitrary changed HTML bytes are identical.'}
report['pass']=all(x['pass'] for x in rows+routes+[health])
(OUT/'report.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
print(json.dumps(report,indent=2,ensure_ascii=False))
sys.exit(0 if report['pass'] else 1)
