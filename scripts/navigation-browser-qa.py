"""Replay a pinned site tree, blocking analytics and external I/O, and exercise the native menu."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import unquote, urlsplit
import json, mimetypes, os, traceback
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser()
parser.add_argument('--site',type=Path,default=Path('site'))
parser.add_argument('--output',type=Path,required=True)
parser.add_argument('--live-fixture',type=Path,help='Snapshot of public home for exact Netlify-injected widget')
parser.add_argument('--chromium',default=os.getenv('LR_CHROME'))
parser.add_argument('--engine',action='append',choices=['chromium','webkit','firefox'])
parser.add_argument('--quick',action='store_true')
parser.add_argument('--baseline',action='store_true')
parser.add_argument('--all-native-headers',action='store_true')
args=parser.parse_args()
site=args.site.resolve(); out=args.output.resolve(); out.mkdir(parents=True,exist_ok=True)
fixture=''
if args.live_fixture:
    html=args.live_fixture.read_text()
    fixture=html[html.index('<!-- LANDER RIO / Snake Rush / entrada v3.'):html.index('</body>')]
origin='https://landerrio.com.br'
paths=['/atacado/','/varejo/','/marcas/','/enciclopedia/','/conteudos/','/ferramentas/','/sobre/','/equipe/','/politica-editorial/','/contato/']
mobile=[(320,568),(375,667),(390,844),(430,932)]
viewports=mobile+[(768,1024),(1024,768),(1440,900),(1920,1080),(430,360),(844,390)]
def serve(route):
    u=urlsplit(route.request.url)
    if u.hostname!='landerrio.com.br' or route.request.method not in ('GET','HEAD'):
        return route.abort()
    p=(site/unquote(u.path.lstrip('/'))).resolve()
    if not p.is_relative_to(site): return route.abort()
    if p.is_dir(): p=p/'index.html'
    if not p.is_file(): return route.fulfill(status=404,body='Not found')
    b=p.read_bytes()
    if p.suffix=='.html' and fixture:
        b=b.replace(b'</body>',fixture.encode()+b'</body>',1)
    return route.fulfill(body=b,content_type=mimetypes.guess_type(p)[0] or 'application/octet-stream')
def run(engine):
    errors=[]; records=[]
    with sync_playwright() as pw:
        opts=dict(executable_path=args.chromium,args=['--no-sandbox']) if engine=='chromium' and args.chromium else {}
        if engine=='firefox':opts['firefox_user_prefs']={'gfx.webrender.force-disabled':True,'gfx.webrender.software':False}
        browser=getattr(pw,engine).launch(timeout=15000,**opts)
        def context(w,h,js=True):
            touch=w<=600 or h<=430
            mobile_device={'webkit':'iPhone 13','chromium':'Pixel 7'}.get(engine) if touch else None
            profile=dict(pw.devices[mobile_device]) if mobile_device in pw.devices else {}
            profile.pop('default_browser_type',None)
            profile.update(viewport={'width':w,'height':h},device_scale_factor=1,has_touch=touch,java_script_enabled=js,service_workers='block')
            ctx=browser.new_context(**profile)
            ctx.route('**/*',serve)
            p=ctx.new_page(); p.set_default_timeout(3500)
            p.on('pageerror',lambda e:errors.append({'at':p.url,'message':str(e)}))
            return ctx,p
        def go(p,path):
            res=p.goto(origin+path,wait_until='domcontentloaded')
            assert res.status==200,(path,res.status)
        def press(p,l,w):
            if p.evaluate("matchMedia('(pointer:coarse)').matches"):l.tap()
            else:l.click()
        def op(p,w,use_js=True):
            l=p.locator('#site-menu > summary')
            press(p,l,w); p.locator('#site-menu[open] .lr-menu-sheet').wait_for(state='visible')
            if use_js and not args.baseline:
                p.wait_for_function("document.querySelector('.lr-menu-sheet').style.getPropertyValue('--lr-menu-available-height') !== ''")
            return l
        def probe(p):
            return p.evaluate("""()=>{
              const m=document.querySelector('.lr-menu-sheet'),b=document.querySelector('#lr-privacy');
              const r=m.getBoundingClientRect(),n=b?.getBoundingClientRect();
              return {menuBottom:r.bottom,menuTop:r.top,menuHeight:r.height,bannerTop:n?.top??null,
              scrollHeight:m.scrollHeight,clientHeight:m.clientHeight,
              snakeHidden:!document.querySelector('#lr-snake-rush-entry')||getComputedStyle(document.querySelector('#lr-snake-rush-entry')).visibility==='hidden'};
            }""")
        for w,h in ([(320,568)] if args.quick else viewports):
            ctx,p=context(w,h)
            try:
                go(p,'/'); op(p,w); rect=probe(p)
                if (w,h) in [(320,568),(430,360),(1440,900)]:
                    p.screenshot(path=str(out/f'{engine}-{w}x{h}-menu.png'))
                if args.baseline:
                    covered=p.evaluate("""()=>Array.from(document.querySelectorAll('#site-menu nav a,#site-menu nav button')).filter(a=>{
                      const r=a.getBoundingClientRect(), sheet=a.closest('nav').getBoundingClientRect(), y=(r.top+r.bottom)/2;
                      return r.width && y>=sheet.top && y<=Math.min(innerHeight,sheet.bottom) &&
                        !!document.elementFromPoint((r.left+r.right)/2,y)?.closest('#lr-privacy');
                    }).map(a=>a.textContent.trim())""")
                    records.append(dict(kind='baseline',w=w,h=h,covered=covered,**rect)); continue
                assert rect['snakeHidden'] and rect['menuHeight']>=55,rect
                if rect['bannerTop'] is not None:assert rect['menuBottom']<=rect['bannerTop']-5,rect
                link=p.locator('#site-menu a[href="/contato/"]')
                press(p,link,w);p.wait_for_url('**/contato/'); assert p.url.endswith('/contato/')
                p.go_back(wait_until='domcontentloaded');assert p.url==origin+'/'
                if w<=430 or h<=430:
                    go(p,'/');cycles=2 if args.quick else 20
                    for _ in range(cycles):
                        toggle=op(p,w);press(p,toggle,w);assert not p.locator('#site-menu').evaluate('m=>m.open')
                    op(p,w);p.locator('#site-menu a[href="/contato/"]').focus();p.keyboard.press('Escape')
                    assert p.locator('#site-menu > summary').evaluate('s=>s===document.activeElement')
                    assert not p.locator('#site-menu').evaluate('m=>m.open')
                else:cycles=0
                records.append(dict(kind='viewport',w=w,h=h,cycles=cycles,**rect))
            finally:ctx.close()
        if not args.baseline:
            ctx,p=context(320,568)
            try:
                for path in paths:
                    go(p,'/');op(p,320);a=p.locator(f'#site-menu a[href="{path}"]')
                    with p.expect_navigation(wait_until='domcontentloaded') as nav: a.tap()
                    assert nav.value.status==200,(path,nav.value.status);assert urlsplit(p.url).path==path,p.url
                    records.append(dict(kind='link',path=path,http=nav.value.status))
                go(p,'/'); summary=p.locator('#site-menu > summary')
                summary.focus(); p.keyboard.press('Enter')
                p.locator('#site-menu[open] .lr-menu-sheet').wait_for(state='visible')
                p.keyboard.press('Tab')
                assert p.locator('#site-menu a').first.evaluate('a=>a===document.activeElement'), p.evaluate('document.activeElement.outerHTML.slice(0, 300)')
                p.keyboard.press('Escape');assert summary.evaluate('s=>s===document.activeElement')
                records.append(dict(kind='keyboard',ok=True))
                op(p,320);p.locator('#site-menu .search-toggle').tap()
                assert p.locator('#search-dialog').evaluate('d=>d.open')
                assert p.locator('#site-query').evaluate('e=>document.activeElement===e')
                p.locator('#site-query').fill('ficha')
                assert p.locator('.search-links a[href="/treino/"]').is_visible()
                assert not p.locator('.search-links a[href="/dieta/"]').is_visible()
                p.locator('#site-query').fill('sem resultados 9dz')
                assert p.locator('.search-links a:visible').count()==0
                p.keyboard.press('Escape'); p.wait_for_function("document.querySelector('#site-menu > summary') === document.activeElement")
                assert not p.locator('#search-dialog').evaluate('d=>d.open')
                op(p,320)
                axe=Path(__file__).parent/'browser-qa'/'axe.min.js'
                if axe.is_file():
                    p.add_script_tag(path=str(axe))
                    violations=p.evaluate("""async()=> (await axe.run('.lr-header',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>({id:v.id,target:v.nodes.map(n=>n.target)}))""")
                    assert not violations,violations
                    records.append(dict(kind='axe',violations=violations))
                records.append(dict(kind='search',focusRestored=True))
                go(p,'/enciclopedia/');nav=p.locator('#ency-nav')
                p.locator('.ency-menu-toggle').tap()
                assert nav.locator('a[href="/ferramentas/"]').is_visible()
                nav.locator('a[href="/ferramentas/"]').tap();p.wait_for_url('**/ferramentas/')
                records.append(dict(kind='encyclopedia',ok=True))
            finally:ctx.close()
            ctx,p=context(320,568,False)
            try:
                go(p,'/');op(p,320,False)
                p.get_by_role('link',name='Consultar o índice de conteúdos').tap()
                p.wait_for_url('**/conteudos/')
                records.append(dict(kind='no-js',fallback='/conteudos/'))
            finally:ctx.close()
            if args.all_native_headers and engine=='chromium':
                pairs=[]
                for f in site.rglob('*.html'):
                    if 'id="site-menu"' in f.read_text(errors='replace'):
                        path='/'+f.relative_to(site).as_posix()
                        if path.endswith('/index.html'):path=path[:-len('index.html')]
                        pairs.append(path)
                ctx,p=context(320,568)
                try:
                    for path in sorted(pairs):
                        go(p,path);op(p,320); rect=probe(p)
                        if rect['bannerTop'] is not None:assert rect['menuBottom']<=rect['bannerTop']-5,(path,rect)
                        link=p.locator('#site-menu a').last
                        expected=link.evaluate('a=>a.href')
                        with p.expect_navigation(wait_until='domcontentloaded') as action:link.tap()
                        assert action.value.status==200 and p.url==expected,(path,p.url,expected)
                    records.append(dict(kind='native-headers',count=len(pairs)))
                finally:ctx.close()
        browser.close()
    return dict(engine=engine,results=records,errors=errors)
with ThreadPoolExecutor(max_workers=3) as pool:
    jobs={name:pool.submit(run,name) for name in (args.engine or ['chromium','webkit','firefox'])}
    failed=False
    for name,job in jobs.items():
        try:
            r=job.result(); (out/f'{name}.json').write_text(json.dumps(r,ensure_ascii=False,indent=2))
            print(name,len(r['results']),'checks',len(r['errors']),'page errors',flush=True)
            failed |= bool(r['errors'])
        except Exception as e:
            failed=True; print(name,type(e).__name__,e,flush=True); traceback.print_exc()
    raise SystemExit(1 if failed else 0)
