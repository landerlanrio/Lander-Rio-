#!/usr/bin/env python3
"""Read-only public reconciliation; GET only, no browser, secrets, or submissions."""
import hashlib, json, re, subprocess
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import Request, build_opener, HTTPRedirectHandler

MAIN = '8777957e1d4b0a5ffa8e7e523b9e3e32a7568b1d'
CANDIDATE = '5d2f0ba6690a6abf03cb4fc4bcb75c4cf949d661'
ORIGINS = {
    'production': 'https://landerrio.com.br',
    'immutable': 'https://6b161c1eb685b5a7e2ac1da1--lander-rio-oficial.netlify.app',
    'staging': 'https://6b14a21ab7a117158725c5a3--lander-rio-commercial-hml-20261122.netlify.app',
}
FILES = {
    '/treino/':'site/treino/index.html',
    '/dieta/':'site/dieta/index.html',
    '/ferramentas/':'site/ferramentas/index.html',
    '/ferramentas/custo-da-proteina/':'site/ferramentas/custo-da-proteina/index.html',
    '/conteudos/diario-de-treino-como-registrar/':'site/conteudos/diario-de-treino-como-registrar/index.html',
    '/conteudos/planejar-compras-refeicoes-semana/':'site/conteudos/planejar-compras-refeicoes-semana/index.html',
    '/enciclopedia/cadernos/hipertrofia-regional/':'site/enciclopedia/cadernos/hipertrofia-regional/index.html',
    '/assets/landerlan-tools.css':'site/assets/landerlan-tools.css',
    '/assets/prumo-v1.js':'site/assets/prumo-v1.js',
    '/assets/commerce-v21.js':'site/assets/commerce-v21.js',
    '/sitemap.xml':'site/sitemap.xml',
    '/enciclopedia/sitemap-enciclopedia.xml':'site/enciclopedia/sitemap-enciclopedia.xml',
    '/robots.txt':'site/robots.txt',
    '/assets/ga4-intent.js':'site/assets/ga4-intent.js',
    '/assets/measurement-v23-2.js':'site/assets/measurement-v23-2.js',
}
def sha(data): return hashlib.sha256(data).hexdigest()
def git_bytes(ref, path):
    p = subprocess.run(['git','show',ref+':'+path],capture_output=True)
    return p.stdout if p.returncode == 0 else None
def articles(value):
    if isinstance(value, list):
        for item in value: yield from articles(item)
    elif isinstance(value, dict):
        t=value.get('@type',[])
        if isinstance(t,str): t=[t]
        if any(x in ('Article','BlogPosting','NewsArticle','TechArticle','ScholarlyArticle') for x in t): yield value
        for item in value.values():
            if isinstance(item,(dict,list)): yield from articles(item)
def dates_valid(v):
    if not isinstance(v,str): return False
    try: return date.fromisoformat(v[:10]) <= date(2026,12,7) and bool(re.fullmatch(r'\d{4}-\d{2}-\d{2}(?:T.+)?',v))
    except ValueError: return False
class Page(HTMLParser):
    def __init__(self, raw):
        super().__init__(convert_charrefs=True)
        self.current=None; self.nodes=[]; self.times=[]; self.canonicals=[]; self.h1=0; self.title=''; self.in_title=False
        self.feed(raw.decode('utf-8',errors='replace'))
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if tag=='script' and a.get('type')=='application/ld+json': self.current=''
        if tag=='time': self.times.append(a.get('datetime'))
        if tag=='title': self.in_title=True
        if tag=='h1': self.h1+=1
        if tag=='link' and a.get('rel')=='canonical': self.canonicals.append(a.get('href'))
    def handle_data(self, text):
        if self.current is not None: self.current+=text
        if self.in_title: self.title+=text
    def handle_endtag(self, tag):
        if tag=='script' and self.current is not None:
            try: self.nodes.extend(articles(json.loads(self.current)))
            except (ValueError,TypeError): pass
            self.current=None
        if tag=='title': self.in_title=False
def self_test():
    p=Page(b'<title>test</title><h1>a</h1><time datetime="2026-11-14">14/11/2026</time><script type="application/ld+json">{"@graph":[{"@type":"Article","dateModified":"2026-11-14"}]}</script>')
    assert len(p.nodes)==1 and p.nodes[0]['dateModified']=='2026-11-14'
    assert p.times==['2026-11-14'] and p.title=='test' and p.h1==1
    assert dates_valid('2026-11-14') and not dates_valid('2026-02-30') and not dates_valid('2026-12-08') and not dates_valid(None)
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None
def probe(item):
    name,origin,route,path=item
    row={'target':name,'route':route}
    try:
        assert urlsplit(origin).scheme=='https' and origin in ORIGINS.values()
        req=Request(origin+route+'?__lrqa=5d2f0ba',headers={'User-Agent':'LanderRio-ReadOnlyQA/1.0','Cache-Control':'no-cache','Accept-Encoding':'identity'},method='GET')
        try: response=build_opener(NoRedirect()).open(req,timeout=12)
        except HTTPError as e: response=e
        with response:
            body=response.read(2_000_001); status=response.status; hdr=response.headers
        if len(body)>2_000_000: raise ValueError('response too large')
        row.update(status=status,sha256=sha(body),age=hdr.get('Age'),x_robots_tag=hdr.get('X-Robots-Tag'))
        for label,ref in [('main',MAIN),('candidate',CANDIDATE)]:
            expected=git_bytes(ref,path)
            row[label+'_exact']=status==200 and expected is not None and body==expected
        if status==200 and path.endswith('.html'):
            page=Page(body)
            row.update(title=page.title[:140],canonical=page.canonicals,h1=page.h1,brand_current=('LANDERLAN RIO' in page.title.upper()),times=page.times,article_dates=[{k:n.get(k) for k in ('datePublished','dateModified')} for n in page.nodes])
    except Exception as e: row['error']=type(e).__name__
    return row

def main():
    self_test()
    print('LOCAL SELF TESTS: PASS')
    gaps=[]
    for file in sorted(Path('site').rglob('*.html')):
        p=Page(file.read_bytes())
        for n in p.nodes:
            missing=[k for k in ('datePublished','dateModified') if not dates_valid(n.get(k))]
            if missing: gaps.append({'path':str(file),'missing_or_invalid':missing,'has_machine_time':any(dates_valid(t) for t in p.times)})
    print('ARTICLE_DATE_GAPS '+json.dumps(gaps,ensure_ascii=False,separators=(',',':')))
    with ThreadPoolExecutor(max_workers=4) as pool:
        rows=list(pool.map(probe,[(name,origin,route,path) for name,origin in ORIGINS.items() for route,path in FILES.items()]))
    for row in rows: print('HTTP_QA '+json.dumps(row,ensure_ascii=False,separators=(',',':')))
    for name in ORIGINS:
        subset=[r for r in rows if r['target']==name]
        print('SUMMARY '+json.dumps({'target':name,'checked':len(subset),'http_200':sum(r.get('status')==200 for r in subset),'exact_main':sum(r.get('main_exact',False) for r in subset),'exact_candidate':sum(r.get('candidate_exact',False) for r in subset),'errors':sum('error' in r for r in subset)}))
    print('READ ONLY: differences are observations, not a passing promotion gate; no deployment or forms submitted.')
if __name__=='__main__': main()
